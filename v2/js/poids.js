// v2/js/poids.js — le poids de corps.
//
// Module PUR : aucune dépendance au DOM, au réseau, au cache. Ce qui décide —
// quelle pesée est la dernière, sur quoi porte une variation, où tombe un point
// sur la courbe — vit ici et se teste sans navigateur.
//
// COLONNES RELEVÉES AU SCHÉMA, pas supposées (table `body_weight_log`) :
//   id uuid · user_id uuid · date date · poids_kg numeric · source text
//   · created_at timestamptz · masse_grasse_pct numeric (nullable)
// `masse_grasse_pct` : saisie facultative depuis le 17/12/2026 (carnet corporel), lue en `graisse` ; un fait, jamais commenté.
//
// ⚠️ `date` est une colonne DATE, pas un timestamp : elle arrive en
// « AAAA-MM-JJ ». `new Date('2026-08-30')` la lit en UTC — sous un fuseau
// négatif, le 30 août deviendrait le 29. On lit donc les composantes une à une
// et on construit une date LOCALE à minuit, comme le routeur le fait déjà pour
// les lundis de semaine.
//
// RIEN N'EST JUGÉ ICI. Pas d'objectif, pas de poids cible, pas de seuil, pas de
// commentaire sur la variation — donc rien qui puisse porter une couleur de
// verdict. Une pesée est un fait (CADRAGE-V2 §3.1 bis).

(function (racine) {
  'use strict';

  var RE_JOUR = /^(\d{4})-(\d{2})-(\d{2})/;

  // Marge intérieure de la courbe : sans elle, le disque du dernier point est
  // rogné par le bord du cadre.
  var MARGE = 6;

  // L'arrondi SYMÉTRIQUE vit dans le formateur unique (`modele.js`, PR 7) :
  // le même pour les écarts de poids et pour tous les nombres affichés.
  function arrondi(v, decimales) { return racine.THModele.arrondi(v, decimales); }

  function depuisJour(v) {
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    var m = RE_JOUR.exec(String(v == null ? '' : v));
    if (!m) return null;
    var an = +m[1], mois = +m[2] - 1, jour = +m[3];
    var d = new Date(an, mois, jour, 0, 0, 0, 0);
    if (d.getFullYear() !== an || d.getMonth() !== mois || d.getDate() !== jour) return null;
    return d;
  }

  // Lignes brutes -> pesées triées de la PLUS ANCIENNE à la plus récente.
  // Une ligne sans date lisible ou sans poids fini est écartée : elle ne peut
  // ni se placer sur une courbe, ni entrer dans une variation.
  function normaliser(lignes) {
    var out = [];
    (lignes || []).forEach(function (l) {
      if (!l) return;
      var d = depuisJour(l.date);
      // `Number(null)` vaut ZÉRO, pas NaN : sans ce test explicite, une pesée
      // sans poids entrerait dans la série à 0 kg et écraserait toute l'échelle
      // de la courbe. La colonne est NOT NULL au schéma — une garde qui
      // fabrique un 0 reste pire que pas de garde du tout.
      if (l.poids_kg === null || l.poids_kg === undefined || l.poids_kg === '') return;
      var p = Number(l.poids_kg);
      if (!d || !isFinite(p)) return;
      out.push({ date: d, poids: p, source: l.source || null, graisse: graisseValide(l.masse_grasse_pct) });
    });
    out.sort(function (a, b) { return a.date - b.date; });
    return out;
  }

  // ── Le bloc de sommaire ─────────────────────────────────────────────────
  //
  // La variation se mesure depuis la PESÉE PRÉCÉDENTE, datée, et non « sur
  // trois mois ». C'est un écart avec la maquette, et il est mesuré : sur les
  // données réelles, UNE SEULE pesée tombe dans les 90 derniers jours et quatre
  // dans les 365 — 93 des 114 sont en 2024, avec un trou de 233 jours. Une
  // ligne « sur 3 mois » serait donc vide pour le seul compte qui a des pesées.
  // L'écart avec la pesée précédente existe dès qu'il y a deux mesures, il dit
  // lui-même sur quelle durée il porte, et il n'invente rien.
  function resume(lignes) {
    var liste = normaliser(lignes);
    if (!liste.length) return null;
    var derniere = liste[liste.length - 1];
    var avant = liste.length > 1 ? liste[liste.length - 2] : null;
    return {
      poids: arrondi(derniere.poids),
      date: derniere.date,
      nb: liste.length,
      variation: avant
        ? { valeur: arrondi(derniere.poids - avant.poids), depuis: avant.date }
        : null
    };
  }

  // ── Périodes de la courbe ───────────────────────────────────────────────
  //
  // « Tout » par défaut : c'est la seule des trois qui montre quelque chose sur
  // un suivi irrégulier, et c'est le trajet complet qui répond à « où j'en
  // suis ». Les deux autres restent offertes pour un suivi dense.
  var PERIODES = [
    // MOTEUR §9.51 ter : « 3 mois » et « 1 an » sont des MOIS CIVILS (le lendemain du même jour il y a 3 / 12 mois, `THPeriode`), plus des
    // nombres de jours (90, 365) : le même « 12 mois » que le social, le moteur et la fiche.
    { cle: '3mois', libelle: '3 mois', mois: 3 },
    { cle: '1an', libelle: '1 an', mois: 12 },
    { cle: 'tout', libelle: 'Tout', mois: null }
  ];
  var PERIODE_DEFAUT = 'tout';

  function periodeDe(cle) {
    for (var i = 0; i < PERIODES.length; i++) if (PERIODES[i].cle === cle) return PERIODES[i];
    return PERIODES[PERIODES.length - 1];
  }

  // La fenêtre est ancrée sur AUJOURD'HUI, pas sur la dernière pesée : « les
  // trois derniers mois » veut dire les trois derniers mois, même si on ne
  // s'est pas pesé depuis. Une fenêtre ancrée sur la dernière mesure dirait
  // toujours qu'on vient de se peser.
  function filtrer(lignes, jours, aujourdhui) {
    var liste = normaliser(lignes);
    if (!jours) return liste;
    var ref = aujourdhui instanceof Date ? aujourdhui : new Date();
    var debut = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - jours + 1, 0, 0, 0, 0);
    return liste.filter(function (p) { return p.date >= debut; });
  }

  // La même fenêtre, en MOIS CIVILS (`PERIODES`) : de minuit le lendemain du même jour il y a `mois` mois à aujourd'hui. `mois` nul : tout.
  function filtrerParMois(lignes, mois, aujourdhui) {
    var liste = normaliser(lignes);
    if (!mois) return liste;
    var P = racine.THPeriode;
    var ref = aujourdhui instanceof Date ? aujourdhui : new Date();
    var debut = P.debutDeJournee(P.debutDeFenetreDeMois(P.jourISO(ref), mois));
    return liste.filter(function (p) { return p.date >= debut; });
  }

  // ── La courbe ───────────────────────────────────────────────────────────
  //
  // LES POINTS SONT ESPACÉS PAR LA DATE, jamais par leur rang. Mesuré sur les
  // données réelles : 93 des 114 pesées tombent en 2024, sept en 2025, quatre
  // en 2026, et l'écart le plus long vaut 233 jours. Espacées uniformément, ces
  // pesées raconteraient un suivi régulier qui n'a jamais existé — la courbe
  // mentirait sur le temps, qui est justement son axe.
  //
  // Prend la sortie de `filtrer` (des pesées déjà normalisées et triées).
  // L'échelle verticale est celle de la FENÊTRE, pas zéro : un poids de corps
  // varie de deux kilos sur cent, et une échelle depuis zéro l'aplatirait en
  // ligne droite. Elle décrit, elle ne compare à rien.
  function courbe(pesees, largeur, hauteur) {
    var liste = pesees || [];
    var L = Number(largeur) > 0 ? Number(largeur) : 300;
    var H = Number(hauteur) > 0 ? Number(hauteur) : 104;
    if (!liste.length) {
      return { points: [], min: null, max: null, debut: null, fin: null, largeur: L, hauteur: H };
    }

    var min = liste[0].poids, max = liste[0].poids;
    liste.forEach(function (p) {
      if (p.poids < min) min = p.poids;
      if (p.poids > max) max = p.poids;
    });

    var t0 = liste[0].date.getTime();
    var t1 = liste[liste.length - 1].date.getTime();
    var etendue = t1 - t0;
    var amplitude = max - min;
    var haut = MARGE, bas = H - MARGE;
    var gauche = MARGE, droite = L - MARGE;

    var points = liste.map(function (p) {
      var x = etendue > 0
        ? gauche + ((p.date.getTime() - t0) / etendue) * (droite - gauche)
        : (gauche + droite) / 2;
      var y = amplitude > 0
        ? bas - ((p.poids - min) / amplitude) * (bas - haut)
        : (haut + bas) / 2;
      return { x: arrondi(x, 2), y: arrondi(y, 2), date: p.date, poids: p.poids };
    });

    return {
      points: points, min: min, max: max,
      debut: liste[0].date, fin: liste[liste.length - 1].date,
      largeur: L, hauteur: H
    };
  }

  // Les dernières pesées, la plus récente d'abord, avec l'écart depuis celle
  // qui la précède dans le temps. Un fait par ligne, aucune appréciation.
  function dernieres(pesees, combien) {
    var liste = pesees || [];
    var n = Math.max(0, Math.round(Number(combien) || 0)) || liste.length;
    var out = [];
    for (var i = liste.length - 1; i >= 0 && out.length < n; i--) {
      out.push({
        date: liste[i].date, poids: arrondi(liste[i].poids), source: liste[i].source, graisse: graisseValide(liste[i].graisse),
        ecart: i > 0 ? arrondi(liste[i].poids - liste[i - 1].poids) : null
      });
    }
    return out;
  }

  // MOTEUR §9.23 (55-1) — LE RAPPORT AU POIDS : la charge de travail divisée
  // par la pesée la plus récente, si elle a MOINS DE 14 JOURS (au jour du
  // calendrier) ; au centième. `null` sinon — sans charge, sans pesée, ou
  // pesée trop vieille : l'écran dit alors « Pèse-toi pour voir ce rapport. »
  var RAPPORT_JOURS = 14;

  // 246 — LE SEUL « POIDS À UNE DATE » : la DERNIÈRE pesée dont le jour civil est ≤ `jour`, et d'au plus
  // `opt.jours` jours (14 par défaut : `ecart >= jours` → `null`). Jamais interpolée, jamais une pesée postérieure.
  // Tout calcul qui a besoin « du poids de ce jour-là » lit cette fonction ; l'AFFICHAGE daté (`resume`) est une
  // autre chose. Écart en jours civils (Date.UTC des composantes locales : pas de décalage d'heure).
  function poidsALaDate(lignes, jour, opt) {
    var jours = opt && Number(opt.jours) > 0 ? Number(opt.jours) : RAPPORT_JOURS;
    var liste = normaliser(lignes);
    var j = jour instanceof Date ? jour : (depuisJour(jour) || new Date(jour));
    if (!(j instanceof Date) || isNaN(j.getTime())) return null;
    for (var i = liste.length - 1; i >= 0; i--) {
      var p = liste[i];
      var ecart = racine.THModele.joursEntre(p.date, j);
      if (ecart < 0) continue;
      if (ecart >= jours) return null;
      return { poids: p.poids, date: p.date };
    }
    return null;
  }

  function rapportAuPoids(charge, lignes, jour) {
    var c = Number(charge);
    if (charge === null || charge === undefined || !isFinite(c) || c <= 0) return null;
    var p = poidsALaDate(lignes, jour, { jours: RAPPORT_JOURS });
    if (!p) return null;
    return { rapport: Math.round(c / p.poids * 100) / 100, pesee: { date: p.date, poids: p.poids } };
  }

  // 23/12/2026 — LA DERNIÈRE PESÉE CONNUE ce jour-là, quel que soit son âge (jamais postérieure : un rejeu ne voit pas l'avenir) ; `null` sans
  // pesée. Pour ce qui se trompe peu avec un poids ancien et beaucoup sans poids : le cran d'un lest, le poids rond du tonnage vu par les amis.
  function dernierPoidsConnu(lignes, jour) {
    var p = poidsALaDate(lignes, jour, { jours: Infinity });
    return p ? p.poids : null;
  }

  // 246 — LA SEULE INTERPOLATION, pour le bilan (« Ton année » : un bilan regarde en arrière, décision d'Aurélien du
  // 05/11/2026). Tout autre lecteur du poids à une date lit `poidsALaDate`. Déplacée de `bilans.js` (95, BILANS-V1)
  // sans changer de code ni de contrat. `pesees` : `[{ jour, poids }]` ; rend `{ poids, approx }` ou `null` : deux
  // pesées qui encadrent le jour, à 60 j au plus chacune (interpolées) ; sinon la plus proche à 45 j, « ≈ ».
  var JOURS_ENCADRE = 60, JOURS_PROCHE = 45;
  var RE_JOUR_STRICT = /^(\d{4})-(\d{2})-(\d{2})$/;
  function numeroDeJour(j) {
    var m = RE_JOUR_STRICT.exec(String(j || ''));
    return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null;
  }
  function nombreFini(v) { return racine.THModele.nombreFini(v); }
  function poidsAutourDe(pesees, jour) {
    var n = numeroDeJour(jour);
    if (n === null) return null;
    var avant = null, apres = null, proche = null;
    (pesees || []).forEach(function (p) {
      var k = numeroDeJour(p && p.jour), v = nombreFini(p && p.poids);
      if (k === null || v === null || v <= 0) return;
      var d = k - n;
      if (d <= 0 && -d <= JOURS_ENCADRE && (!avant || k > avant.k)) avant = { k: k, v: v };
      if (d >= 0 && d <= JOURS_ENCADRE && (!apres || k < apres.k)) apres = { k: k, v: v };
      if (Math.abs(d) <= JOURS_PROCHE && (!proche || Math.abs(d) < Math.abs(proche.k - n) ||
          (Math.abs(d) === Math.abs(proche.k - n) && k < proche.k))) proche = { k: k, v: v };
    });
    if (avant && apres) {
      var v = avant.k === apres.k ? avant.v : avant.v + (apres.v - avant.v) * (n - avant.k) / (apres.k - avant.k);
      return { poids: v, approx: false };
    }
    if (proche) return { poids: proche.v, approx: true };
    return null;
  }

  // 23/12/2026 — LE POIDS D'UNE SÉANCE, pour son tonnage (décision d'Aurélien, REGLES-DE-COMPTAGE §4) : la pesée LA PLUS PROCHE en date, avant ou
  // après la séance, quel que soit son âge (à égalité, celle d'avant). Ne pas compter une série se trompe de 100 %, un poids ancien de quelques
  // pour cent. `null` : aucune pesée. `loin` : la date de cette pesée quand elle est à `RAPPORT_JOURS` (14) jours ou plus de la séance (l'écran
  // la dit) ; `null` sinon. `lignes` : celles de `body_weight_log`.
  function poidsDeLaSeance(lignes, jour) {
    var j = depuisJour(jour);
    if (!j) return null;
    var M = racine.THModele, n = M.numeroDuJourDe(j), lu = null, ecart = Infinity;
    normaliser(lignes).forEach(function (p) {   // de la plus ancienne à la plus récente : à égalité, celle d'avant reste
      var d = Math.abs(M.numeroDuJourDe(p.date) - n);
      if (p.poids > 0 && d < ecart) { lu = p; ecart = d; }
    });
    return lu ? { poids: lu.poids, loin: ecart >= RAPPORT_JOURS ? lu.date : null } : null;
  }

  // ── 246 · LA TENDANCE (un fait, dit une fois) ───────────────────────────────
  //
  // Semaines civiles LUNDI-DIMANCHE, jour local (le même jour que `normaliser`). On remonte depuis la semaine en
  // cours — qui ne compte que si elle a déjà ≥ 2 pesées, sinon on part de la dernière semaine complète — tant que
  // chaque semaine a ≥ 2 pesées : au moins 4 semaines, au plus 12, sinon `null` (aucun point inventé). UNE semaine à une seule
  // pesée ne coupe plus la suite (T02 Q45 A, décision d'Aurélien du 16/12/2026) si une semaine pleine la précède ; une semaine
  // sans pesée la coupe toujours. La pente est
  // celle des MOINDRES CARRÉS sur toutes les pesées de ces semaines (x = jours depuis la première, y = kg), en
  // kg par semaine ; `erreur` est l'erreur-type de cette pente (s / √Σ(x − x̄)², n − 2 degrés, × 7) : avec ±1 kg de
  // bruit d'un matin à l'autre, 8 pesées sur 4 semaines ne donnent la pente qu'à ±0,3 kg/semaine près.
  var TENDANCE_MIN = 4, TENDANCE_MAX = 12, PESEES_PAR_SEMAINE = 2, SEMAINES_A_UNE_PESEE = 1;
  function numeroDeLundi(d) {
    var jourSemaine = racine.THModele.rangDansLaSemaine(d);                   // lundi = 0
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - jourSemaine) / 864e5);
  }
  function tendanceDuPoids(lignes, aujourdhui) {
    var liste = normaliser(lignes);
    var ref = aujourdhui instanceof Date ? aujourdhui : (depuisJour(aujourdhui) || new Date());
    if (isNaN(ref.getTime())) return null;
    var courante = numeroDeLundi(ref);
    var parSemaine = {};
    liste.forEach(function (p) {
      var w = (numeroDeLundi(p.date) - courante) / 7;           // 0 = cette semaine, −1 = la précédente…
      if (w > 0) return;                                         // une pesée datée d'après aujourd'hui n'entre pas
      (parSemaine[w] = parSemaine[w] || []).push(p);
    });
    var depart = (parSemaine[0] || []).length >= PESEES_PAR_SEMAINE ? 0 : -1;
    var n = 0, tolerees = 0;
    for (var k = 0; k < TENDANCE_MAX; k++) {
      var pesees = (parSemaine[depart - k] || []).length;
      if (pesees >= PESEES_PAR_SEMAINE) n = k + 1;               // une semaine à une pesée n'est gardée que devant une semaine pleine
      else if (pesees === 0 || ++tolerees > SEMAINES_A_UNE_PESEE) break;
    }
    if (n < TENDANCE_MIN) return null;
    var pts = [];
    for (var i = n - 1; i >= 0; i--) pts = pts.concat(parSemaine[depart - i]);
    pts.sort(function (a, b) { return a.date - b.date; });
    var xs = pts.map(function (p) { return racine.THModele.joursEntre(pts[0].date, p.date); });
    var m = pts.length, mx = 0, my = 0;
    xs.forEach(function (x, k) { mx += x; my += pts[k].poids; });
    mx /= m; my /= m;
    var sxx = 0, sxy = 0;
    xs.forEach(function (x, k) { sxx += (x - mx) * (x - mx); sxy += (x - mx) * (pts[k].poids - my); });
    if (!(sxx > 0)) return null;
    var pente = sxy / sxx, ssr = 0;
    xs.forEach(function (x, k) {
      var r = pts[k].poids - (my + pente * (x - mx));
      ssr += r * r;
    });
    var s = m > 2 ? Math.sqrt(ssr / (m - 2)) : 0;
    return { kgParSemaine: pente * 7, erreur: s / Math.sqrt(sxx) * 7, semaines: n, pesees: m };
  }

  // La seule phrase de la tendance. Un sens n'est dit que si |pente| ≥ 0,1 ET |pente| ≥ 2 × erreur ; « Stable » si la
  // pente est petite ET bien mesurée ; sinon « Pas de sens net ». Un fait : ni jugement, ni invitation.
  function phraseDeTendance(t) {
    if (!t) return null;
    var a = Math.abs(t.kgParSemaine), e = Number(t.erreur) || 0, E = 1e-9;
    var fin = ' sur les ' + t.semaines + ' dernières semaines.';
    if (a >= 0.1 - E && a >= 2 * e - E) {
      return racine.THModele.kgTexte(t.kgParSemaine, { decimales: 1, fixe: true, plus: true }) + ' par semaine en moyenne,' + fin;
    }
    if (a < 0.1 && 2 * e < 0.2) return 'Stable' + fin;
    return 'Pas de sens net' + fin;
  }
  // La petite ligne de dessous : de quoi est faite la tendance.
  function noteDeTendance(t) {
    if (!t) return null;
    var M = racine.THModele;
    return 'Calculée sur ' + (t.pesees >= 2 ? 'tes ' + t.pesees + ' ' + M.pluriel(t.pesees, 'pesée') : 'ta pesée') + ' de ' +
      (t.semaines >= 2 ? 'ces ' + t.semaines + ' ' + M.pluriel(t.semaines, 'semaine') : 'la semaine') + '.';
  }

  // ── La pesée qu'on ÉCRIT (60-2a, QUESTIONNAIRE-COACH-V2 §3, écran « Toi ») ──
  //
  // Jusqu'ici une pesée ne se LISAIT que (Hevy, l'import) ; le questionnaire en
  // pose une, et les règles qui disent QUAND vivent ici, pures.
  //
  // `body_weight_log.poids_kg` : 20 < p < 400, un CHECK de la base (relevé par
  // Claude.ai le 07/10/2026). Un refus serveur serait un 23514, que la file
  // classe DÉFINITIF : on refuse avant, ici, à la précision d'une pesée (le
  // dixième de kilo).
  var POIDS_MIN = 20, POIDS_MAX = 400;
  // Aucune mesure du corps avant ce jour (pesée tapée, mensuration, import) : une année tapée « 24 » est une faute de frappe.
  var MESURES_DEPUIS = '1990-01-01';
  var PHRASE_TROP_ANCIEN = 'Une date à partir de ' + MESURES_DEPUIS.slice(0, 4) + '.';
  // Carnet corporel (17/12/2026) — la masse grasse SAISIE par la personne (d'après sa balance), en pourcentage. Bornes du CHECK de
  // la base (`masse_grasse_pct > 3 AND < 70`). Un fait lu, jamais jugé ni commenté ; absente = `null`.
  var GRAISSE_MIN = 3, GRAISSE_MAX = 70;
  function graisseValide(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    n = arrondi(n, 1);   // la valeur ÉCRITE est comparée : 69,96 s'écrit 70, que la base refuse
    return n > GRAISSE_MIN && n < GRAISSE_MAX ? n : null;
  }

  // Le poids d'un nombre déjà lu (`Modele.lireNombre`, côté écran), ou `null`.
  function poidsValide(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    n = arrondi(n, 1);
    return n > POIDS_MIN && n < POIDS_MAX ? n : null;
  }

  // La pesée À ÉCRIRE, ou `null`. « Écrite seulement si la valeur diffère de la
  // dernière pesée, ou s'il n'y en a aucune » : confirmer son poids ne fait pas
  // une pesée de plus. `jour` : « AAAA-MM-JJ », le jour de la personne (le
  // fuseau de l'appareil, jamais l'UTC) ; passé, parce qu'un module pur ne lit
  // pas l'horloge.
  function peseeAEcrire(lignes, poids, jour) {
    var p = poidsValide(poids);
    if (p === null || !RE_JOUR.test(String(jour || ''))) return null;
    var derniere = resume(lignes);
    if (derniere && derniere.poids === p) return null;
    return { date: String(jour).slice(0, 10), poids_kg: p };
  }

  // 92 — LA PESÉE DU PROFIL (ligne « Poids », ECRAN-PROFIL §2.4) : un poids et un jour, tapés. Mêmes bornes que
  // le questionnaire (`poidsValide`, jamais recopiées) ; le jour est celui du champ, par défaut le jour de la
  // personne, jamais après lui. Contrairement au questionnaire, une valeur égale à la dernière pesée S'ÉCRIT :
  // ici la personne pèse, elle ne confirme pas. `poids` : le nombre déjà lu (`Modele.lireNombre`), ou `null`.
  // Rend `{ pesee }` (la forme de `poserPesee`) ou `{ erreur }`, la phrase à poser dans la feuille.
  function peseeDuProfil(poids, jour, aujourdhui, graisse) {
    var p = poidsValide(poids);
    if (p === null) return { erreur: 'Un poids entre ' + POIDS_MIN + ' et ' + racine.THModele.kgTexte(POIDS_MAX) + '.' };
    var j = String(jour || '').slice(0, 10);
    var m = RE_JOUR.exec(j);
    var d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
    if (!d || d.getUTCDate() !== +m[3] || d.getUTCMonth() !== +m[2] - 1) return { erreur: 'Une date valide.' };
    if (j < MESURES_DEPUIS) return { erreur: PHRASE_TROP_ANCIEN };
    if (RE_JOUR.test(String(aujourdhui || '')) && j > String(aujourdhui).slice(0, 10)) {
      return { erreur: 'Une date passée ou aujourd’hui.' };
    }
    // La masse grasse est facultative : vide = pas de valeur ; tapée hors bornes = refus (jamais ignorée en silence).
    var g = null;
    if (graisse !== null && graisse !== undefined && String(graisse).trim() !== '') {
      g = graisseValide(graisse);
      if (g === null) return { erreur: 'Un pourcentage de masse grasse entre ' + GRAISSE_MIN + ' et ' + GRAISSE_MAX + ', ou laisse vide.' };
    }
    var pesee = { date: j, poids_kg: p };
    if (g !== null) pesee.masse_grasse_pct = g;
    return { pesee: pesee };
  }

  // Les pesées du serveur, PLUS celles que la file n'a pas encore envoyées.
  // `Sync.remplacer` écraserait une pesée posée hors ligne au premier rafraîchis-
  // sement réussi : la liste du serveur ne la connaît pas encore. Une pesée en
  // attente REMPLACE celle que le serveur a pour le même jour — la file la
  // fusionnera dessus (unicité `user_id, date`) —, sinon la courbe porterait
  // deux points ce jour-là. `enAttente` : `{ [id]: true }`, ce que
  // `Attente.protegees` rend pour cette table.
  function fondreEnAttente(distantes, locales, enAttente) {
    var gardees = (locales || []).filter(function (l) { return l && l.id && enAttente && enAttente[l.id]; });
    var jours = {};
    gardees.forEach(function (l) { jours[l.date] = true; });
    return (distantes || []).filter(function (d) { return !(d && jours[d.date]); }).concat(gardees);
  }

  var api = {
    RAPPORT_JOURS: RAPPORT_JOURS,
    rapportAuPoids: rapportAuPoids,
    poidsALaDate: poidsALaDate,
    poidsAutourDe: poidsAutourDe,
    poidsDeLaSeance: poidsDeLaSeance,
    dernierPoidsConnu: dernierPoidsConnu,
    tendanceDuPoids: tendanceDuPoids, PESEES_PAR_SEMAINE: PESEES_PAR_SEMAINE, TENDANCE_MIN: TENDANCE_MIN,
    phraseDeTendance: phraseDeTendance,
    noteDeTendance: noteDeTendance,
    JOURS_ENCADRE: JOURS_ENCADRE,
    JOURS_PROCHE: JOURS_PROCHE,
    MARGE: MARGE,
    PERIODES: PERIODES,
    PERIODE_DEFAUT: PERIODE_DEFAUT,
    POIDS_MIN: POIDS_MIN, POIDS_MAX: POIDS_MAX, GRAISSE_MIN: GRAISSE_MIN, GRAISSE_MAX: GRAISSE_MAX, graisseValide: graisseValide,
    poidsValide: poidsValide,
    peseeAEcrire: peseeAEcrire,
    peseeDuProfil: peseeDuProfil, MESURES_DEPUIS: MESURES_DEPUIS, PHRASE_TROP_ANCIEN: PHRASE_TROP_ANCIEN,
    fondreEnAttente: fondreEnAttente,
    depuisJour: depuisJour,
    normaliser: normaliser,
    resume: resume,
    periodeDe: periodeDe,
    filtrerParMois: filtrerParMois,
    filtrer: filtrer,
    courbe: courbe,
    dernieres: dernieres
  };

  racine.THPoids = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
