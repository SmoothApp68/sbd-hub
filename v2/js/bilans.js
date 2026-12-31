// v2/js/bilans.js — le moteur des bilans de période (chantier 95, BILANS-V1).
//
// UN SEUL MOTEUR, la période en paramètre (année, mois) : mêmes règles, même partage, seule la fenêtre
// change (décision du 14-15/10/2026). Le prompt 95 a codé l'ANNÉE ; le prompt 98 le MOIS
// (`periodeDuMois`, maquette `maquette-saison-mois-v1.html` ; la SAISON a été retirée le 12/12/2026, décision d'Aurélien). Une période :
// `{ type, cle, libelle, debut, fin, precedente: { debut, fin, libelle, en } }`.
//
// LA COMPARAISON dépend de la fenêtre (`comparaisonDe`) : l'année, contre l'année d'avant ou début contre fin ;
// le mois, contre le mois d'avant, et seulement avec au moins 3 semaines de données dans
// la période — sinon les faits seuls.
//
// ⚠️ IL APPELLE CE QUI EXISTE, IL NE LE REFAIT PAS : la série de travail (`Modele.estTravail`), le volume soulevé
// (`Bilan.volumeDetail`), le compte des séries de travail (`Semaine.compteSeriesTravail`), les séries par muscle
// (`Semaine.volumeParMuscle`), l'objet de comparaison du récap
// (`Bilan.comparaison`), la règle « moins pratiqué » et la comparaison à reps égales de « Ton parcours »
// (`Parcours.pratique`, `Parcours.aRepsEgales`). L'entrée est assemblée par le module des faits
// (`faits.js`, `entreeDuBilan`) ; aucun écran n'appelle ce module.
//
// JAMAIS (BILANS-V1) : le nombre de séances, la santé, une comparaison à une autre personne. Le nombre de séances
// d'UN exercice (« ton exercice de l'année ») est un fait de l'exercice, pas un total. Les heures et les jours à la
// salle (97, décision du 15/10/2026) sont un fait de la période, comptés par `faits.tempsALaSalle` et passés dans
// l'entrée (`salle`) : JAMAIS comparés à une autre période (aucun écart, aucune flèche).
//
// L'entrée : `{ periode, aujourdhui: 'AAAA-MM-JJ', seances: [{ id, jour, titre, series }], exercices: [fiche…],
//               pesees: [{ jour, poids }], salle: { jours, minutes } }` — toutes les séances terminées
// jusqu'à la fin de la période (l'avant compte : « la plus lourde de ta vie », la comparaison).
// Pur : aucun accès au DOM, au réseau, au stockage, à l'horloge.

(function (racine) {
  'use strict';

  function Mo() { return racine.THModele; }
  function Se() { return racine.THSemaine; }
  function Po() { return racine.THPoids; }
  function Bi() { return racine.THBilan; }
  function Pa() { return racine.THParcours; }

  // ── Les constantes, une fois ─────────────────────────────────────────────
  // Les quatre barres de l'année, dans l'ordre de l'écran ; les trois grandes du total (les trois premières). Écrites
  // une fois, dans `THModele` (124, audit du 16/10/2026, 06 #16).
  function barres() { return Mo().BARRES; }
  function trois() { return Mo().BARRES.slice(0, 3); }
  // Le profil de l'année : la part des séries de travail par BANDE de reps — les quatre bandes de la table unique
  // (`Modele.bandeDeReps`, MOTEUR §9.51 sexies ; décidé le 12/10/2026, quatre bandes le 16/11/2026). Aucune borne écrite ici.
  // La comparaison : moins de 2 mois de données, aucune ; moins de 12, début contre fin de la période.
  var MOIS_MIN = 2, MOIS_PLEIN = 12;
  // Le poids du jour (BILANS-V1) : `THPoids.poidsAutourDe` (246, rangé dans `poids.js` : 60 j / 45 j), lu à l'appel.
  // L'échelle d'objets de « Ton année » ET du mois (BILANS-V2 delta §1.2 ; le TGV et Ariane 5 depuis le 25/12/2026, delta 2026-12-25-des-objets-selon-le-poids), du plus léger au
  // plus lourd. `masse` en tonnes ; `nom` : le nom de la légende (« un cheval de selle ≈ 0,5 t »). Une seule échelle dans les bilans
  // (le récap de séance garde sa table, `THBilan.OBJETS`). Un objet neuf entre avec son modèle (`bilan-tonnes.js`) ET son film (`/annee/<clé>.js`).
  var ECHELLE = [
    { cle: 'cheval', masse: 0.5, singulier: 'cheval', pluriel: 'chevaux', nom: 'un cheval de selle' },
    { cle: 'voiture', masse: 1.1, singulier: 'citadine', pluriel: 'citadines', nom: 'une citadine hybride' },
    { cle: 'hippopotame', masse: 1.5, singulier: 'hippopotame', pluriel: 'hippopotames', nom: 'un hippopotame' },
    { cle: 'elephant', masse: 6, singulier: 'éléphant', pluriel: 'éléphants', nom: 'un éléphant d’Afrique mâle' },
    { cle: 'autocar', masse: 13, singulier: 'autocar', pluriel: 'autocars', nom: 'un autocar de tourisme à vide' },
    { cle: 'tram', masse: 40, singulier: 'tramway', pluriel: 'tramways', nom: 'un tramway à vide' },
    { cle: 'locomotive', masse: 70, singulier: 'locomotive', pluriel: 'locomotives', nom: 'une locomotive diesel' },
    { cle: 'avion', masse: 170, singulier: 'Boeing 747', pluriel: 'Boeing 747', nom: 'un Boeing 747 à vide' },
    { cle: 'tgv', masse: 380, singulier: 'rame de TGV', pluriel: 'rames de TGV', nom: 'une rame de TGV Duplex' },
    { cle: 'ariane', masse: 780, singulier: 'fusée Ariane 5', pluriel: 'fusées Ariane 5', nom: 'une fusée Ariane 5 au décollage' }
  ];
  // Le plancher de l'équivalence : sous 2 t, aucun objet. La fourchette d'exemplaires : de 4 à 10 (jamais moins de 2).
  // L'écran `charge` de l'année (BILANS-V2 §2 et §8) : au moins 10 séries de travail sur l'exercice dans l'année.
  var SERIES_MIN_CHARGE = 10;
  // L'écran `charge` du MOIS (BILANS-V2 delta §3) : au moins 3 séries de travail sur l'exercice dans le mois.
  var SERIES_MIN_CHARGE_MOIS = 3;
  var OBJET_TONNES_MIN = 2, OBJET_N_MIN = 4, OBJET_N_MAX = 10, OBJET_N_PLANCHER = 2;
  // Le mois : moins de 3 semaines de données dans la période, les faits seulement (décision du 14/10).
  var SEMAINES_MIN = 3;
  // Ce que dit une comparaison « début contre fin », selon la période.
  var DEBUT_DE = { annee: 'en début d’année', mois: 'en début de mois' };

  // ── Les jours ────────────────────────────────────────────────────────────
  var RE_JOUR = /^(\d{4})-(\d{2})-(\d{2})$/;
  function numero(j) {
    var m = RE_JOUR.exec(String(j || ''));
    return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null;
  }
  function deNumero(n) {
    var d = new Date(n * 864e5);
    var deux = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getUTCFullYear() + '-' + deux(d.getUTCMonth() + 1) + '-' + deux(d.getUTCDate());
  }
  function moisDe(j) { return String(j).slice(0, 7); }
  function moisSuivant(m) {
    var a = +m.slice(0, 4), n = +m.slice(5, 7);
    return n === 12 ? (a + 1) + '-01' : a + '-' + (n < 9 ? '0' : '') + (n + 1);
  }
  function dans(j, f) { return !!f && j >= f.debut && j <= f.fin; }
  // Le lundi de la semaine d'un jour (les semaines du bilan commencent le lundi, comme la semaine de l'app).
  function lundiDe(j) { return Mo().lundiDuJour(j); }
  // OÙ EN EST LA PERSONNE À LA FIN DE LA PÉRIODE (24/12/2026, deltas/2026-12-24-la-fin-du-film.md) : lu dans les seuls jours de ses séances. L'app ne sait ni pourquoi quelqu'un
  // ne vient plus, ni s'il s'entraîne ailleurs : ce mot choisit une phrase de fin, il ne s'affiche jamais. Les seuils sont des conventions.
  var ARRIVE_JOURS = 56, LONGTEMPS_JOURS = 84, RECENTES = 8, RETOUR = 6;
  function situationDe(jours, debut, fin) {
    var L = (jours || []).filter(function (j) { return j && j <= fin; }).sort(), ecart = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
    if (!L.length) return null;
    if (ecart(L[0], fin) < ARRIVE_JOURS) return 'arrive';
    if (ecart(L[L.length - 1], fin) >= LONGTEMPS_JOURS) return 'longtemps';
    var de = lundiDe(L[0] > debut ? L[0] : debut), au = lundiDe(fin), S = {};
    L.forEach(function (j) { var l = lundiDe(j); if (l >= de) S[l] = true; });
    var actives = Object.keys(S), recentes = actives.filter(function (l) { return ecart(l, au) < 7 * RECENTES; }).length;
    return actives.length * 2 >= ecart(de, au) / 7 || recentes >= RETOUR ? 'souvent' : 'parfois';
  }
  function deux(x) { return (x < 10 ? '0' : '') + x; }
  function dernierJour(an, mo) { return new Date(Date.UTC(an, mo, 0)).getUTCDate(); }

  // ── Les périodes ─────────────────────────────────────────────────────────
  function periodeDeLAnnee(an) {
    var a = Number(an);
    return { type: 'annee', cle: String(a), libelle: String(a), debut: a + '-01-01', fin: a + '-12-31',
             precedente: { debut: (a - 1) + '-01-01', fin: (a - 1) + '-12-31', libelle: String(a - 1) } };
  }
  // 220 — LES `n` DERNIERS MOIS jusqu'à `jour` (« Ce qui a le plus progressé » de Progression) : une période de type `annee` (même
  // comparaison que l'année : contre les `n` mois d'avant s'il y a 12 mois de données, sinon son début contre sa fin), la même
  // notion « ce qui a le plus avancé » que « Ton année » — `bilanDeLaPeriode(…).avance`. Rien n'est recopié.
  // PR 6 des mots : « N derniers mois » est une FENÊTRE EN JOURS (`THPeriode.fenetres`, 6 mois = 183 jours), jamais « N mois pile »
  // du calendrier : la même fenêtre que la courbe et le Parcours. Les deux fenêtres se touchent, de même longueur.
  var CLE_DES_MOIS = { 3: '3m', 6: '6m', 12: '1a' };
  function periodeDesDerniersMois(n, jour) {
    var P = racine.THPeriode;
    var j = P.jourISO(jour);
    if (!j || !/^\d{4}-\d{2}-\d{2}$/.test(String(jour || ''))) return null;
    var jours = P.JOURS_DE[CLE_DES_MOIS[n]] || Math.round(n * 30.5);
    var f = P.fenetres(jours, P.debutDeJournee(j));
    return { type: 'annee', cle: 'derniers-' + n + '-mois-' + jour, libelle: n + ' derniers mois',
             debut: P.jourISO(f.courante.debut), fin: j,
             precedente: { debut: P.jourISO(f.precedente.debut), fin: P.jourISO(f.precedente.fin), libelle: n + ' mois d’avant' } };
  }
  // Le mois (98) : « octobre 2026 », comparé à septembre.
  function periodeDuMois(cle) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(cle || ''));
    if (!m || +m[2] < 1 || +m[2] > 12) return null;
    var a = +m[1], n = +m[2];
    var pa = n === 1 ? a - 1 : a, pn = n === 1 ? 12 : n - 1;
    var nom = Mo().MOIS_LONGS[n - 1], nomAvant = Mo().MOIS_LONGS[pn - 1];
    return { type: 'mois', cle: cle, libelle: nom + ' ' + a, nom: nom, ce: 'en ' + nom,
             debut: cle + '-01', fin: cle + '-' + deux(dernierJour(a, n)),
             precedente: { cle: pa + '-' + deux(pn), debut: pa + '-' + deux(pn) + '-01',
                           fin: pa + '-' + deux(pn) + '-' + deux(dernierJour(pa, pn)),
                           libelle: nomAvant, en: 'en ' + nomAvant, a: 'à ' + nomAvant } };
  }
  // ── Les nombres ──────────────────────────────────────────────────────────
  function nombre(v) { return Mo().nombreFini(v); }
  function centiemes(x) { return Math.round(Number(x) * 100); }
  // Des parts entières qui font 100 : les plus grands restes (à égalité, l'ordre donné).
  function pourcents(valeurs) {
    var total = valeurs.reduce(function (t, v) { return t + v; }, 0);
    if (!total) return valeurs.map(function () { return 0; });
    var bruts = valeurs.map(function (v) { return v * 100 / total; });
    var ent = bruts.map(Math.floor);
    var reste = 100 - ent.reduce(function (t, v) { return t + v; }, 0);
    bruts.map(function (b, i) { return { i: i, r: b - ent[i] }; })
      .sort(function (a, b) { return b.r - a.r || a.i - b.i; })
      .slice(0, reste).forEach(function (x) { ent[x.i]++; });
    return ent;
  }

  // ── Les zones en pourcents (BILANS-V2 delta §8) ──────────────────────────
  // Les HUIT groupes viennent de `Semaine.repartitionParGroupe` (la répartition des séries : principaux seulement, une série partagée
  // entre ses groupes) : le bilan n'en fait pas un second calcul et ne porte aucun libellé de zone.
  function zonesEnPourcents(groupes) {
    var gardees = (groupes || []).filter(function (g) { return g && g.series > 0; })
      .sort(function (a, b) { return b.series - a.series || (a.groupe < b.groupe ? -1 : 1); });
    var parts = pourcents(gardees.map(function (g) { return g.series; }));
    return gardees.map(function (g, i) { return { cle: g.groupe, libelle: g.libelle, pct: parts[i] }; });
  }

  // ── La variante de l'écran `charge` (BILANS-V2 §8) ────────────────────────
  // Trois scènes validées : la barre, la machine (pile de plaques : machine, poulie) et le poids du corps. Un exercice aux haltères
  // (la charge notée est la paire), lesté (`charge = ajoutee`), assisté, à l'élastique, au Smith, au kettlebell : AUCUNE scène
  // validée, l'exercice est SAUTÉ (on passe au suivant dans l'ordre). Un fait de catalogue : rien n'est jugé ici.
  function varianteDeCharge(exo) {
    if (!exo || exo.charge === 'ajoutee' || exo.charge === 'assistance' || exo.charge === 'elastique') return null;
    if (exo.mesure === 'reps') return 'corps';
    if (exo.mesure !== 'charge_reps') return null;
    if (exo.equipement === 'barre') return 'barre';
    if (exo.equipement === 'machine' || exo.equipement === 'poulie') return 'machine';
    return null;
  }

  // ── L'objet des tonnes (BILANS-V2 delta §1.2) ────────────────────────────
  // Les objets dont le nombre d'exemplaires tombe entre 4 et 10 ; dans un trou de la règle (15–24 t, 130–160 t, au-delà de 1 800 t),
  // celui dont le nombre sort le MOINS de 4–10 (20 t : « ≈ 3 éléphants », pas « ≈ 13 hippopotames ») ; jamais moins de 2
  // exemplaires ; à égalité, le tirage STABLE (`THBilan.fnv1a` de la graine : le compte et la période, jamais le hasard). Sous 2 t,
  // aucun objet. Rend `{ cle, n, masse, singulier, pluriel, legende, phrase }` ; `phrase` = « ≈ 14 Boeing 747 », le « ≈ » compris :
  // l'année, le mois et la plaque lisent LA MÊME phrase.
  function objetDesTonnes(kg, graine) {
    var t = Number(kg) / 1000;
    if (!isFinite(t) || t < OBJET_TONNES_MIN) return null;
    var candidats = ECHELLE.map(function (o) {
      var r = t / o.masse;
      return { o: o, n: Math.round(r), ecart: r < OBJET_N_MIN ? OBJET_N_MIN - r : (r > OBJET_N_MAX ? r - OBJET_N_MAX : 0) };
    }).filter(function (c) { return c.n >= OBJET_N_PLANCHER; });
    var meilleur = Math.min.apply(null, candidats.map(function (c) { return c.ecart; }));
    var egaux = candidats.filter(function (c) { return c.ecart <= meilleur + 1e-9; });
    var c = egaux[Bi().fnv1a(graine) % egaux.length];
    return { cle: c.o.cle, n: c.n, masse: c.o.masse, singulier: c.o.singulier, pluriel: c.o.pluriel,
             legende: c.o.nom + ' ≈ ' + Mo().tonnesTexte(c.o.masse * 1000),
             phrase: '≈ ' + Mo().nombreGroupe(c.n) + ' ' + c.o.pluriel };
  }

  // ── La comparaison : avec quoi, et sur quelles fenêtres ──────────────────
  // `moisDeDonnees` : les mois civils qui ont au moins une série de travail, de la première séance à la fin de la
  // période. Moins de 2 : aucune comparaison. 12 ou plus, et la période précédente a des séries : contre elle. Sinon,
  // si la période a au moins 2 mois de données : son début contre sa fin (la moitié des jours entre sa première et sa
  // dernière série). Sinon : aucune.
  //
  // LE MOIS (98) : contre la période d'avant, seulement si la période a au moins 3 semaines de données
  // (des semaines du lundi qui ont une série de travail) et la période d'avant au moins une série ; sinon, aucune.
  // Jamais « début contre fin » : un mois est trop court pour se couper en deux.
  function comparaisonDe(periode, travail) {
    var tous = {}, ici = {}, semaines = {}, avantAussi = false;
    travail.forEach(function (t) {
      tous[moisDe(t.jour)] = true;
      if (dans(t.jour, periode)) { ici[moisDe(t.jour)] = true; semaines[lundiDe(t.jour)] = true; }
      if (dans(t.jour, periode.precedente)) avantAussi = true;
    });
    var moisDeDonnees = Object.keys(tous).length, moisIci = Object.keys(ici).length;
    if (periode.type !== 'annee') {
      var nSem = Object.keys(semaines).length;
      if (nSem < SEMAINES_MIN || !avantAussi || !periode.precedente) {
        return { mode: 'aucune', moisDeDonnees: moisDeDonnees, semainesDeDonnees: nSem };
      }
      var pr = periode.precedente;
      return { mode: 'precedente', moisDeDonnees: moisDeDonnees, semainesDeDonnees: nSem, avant: pr, apres: periode,
               libelle: pr.libelle, qu: 'qu’' + pr.en, comme: 'comme ' + pr.en,
               par: 'par rapport ' + (pr.a || 'à ' + pr.libelle) };
    }
    if (moisDeDonnees < MOIS_MIN) return { mode: 'aucune', moisDeDonnees: moisDeDonnees };
    if (moisDeDonnees >= MOIS_PLEIN && avantAussi && periode.precedente) {
      return { mode: 'precedente', moisDeDonnees: moisDeDonnees, avant: periode.precedente, apres: periode,
               libelle: periode.precedente.libelle, qu: 'qu’en ' + periode.precedente.libelle,
               comme: 'comme en ' + periode.precedente.libelle };
    }
    if (moisIci < MOIS_MIN) return { mode: 'aucune', moisDeDonnees: moisDeDonnees };
    var nums = travail.filter(function (t) { return dans(t.jour, periode); }).map(function (t) { return numero(t.jour); });
    var d0 = Math.min.apply(null, nums), d1 = Math.max.apply(null, nums);
    var milieu = d0 + Math.floor((d1 - d0) / 2);
    var debut = DEBUT_DE[periode.type] || 'au début';
    return { mode: 'debut_fin', moisDeDonnees: moisDeDonnees,
             avant: { debut: deNumero(d0), fin: deNumero(milieu) }, apres: { debut: deNumero(milieu + 1), fin: deNumero(d1) },
             libelle: debut, qu: 'qu’' + debut, comme: 'comme ' + debut };
  }

  // ── Ce qui a le plus avancé : à reps égales, la fenêtre d'avant contre celle d'après ─────────────────────
  // `travail` : `[{ jour, seance, serie }]` (les séries de travail datées) ; `cmp` : `comparaisonDe` (mode ≠ 'aucune') ; `index` :
  // le catalogue par slug. Rend `{ compares, progressent, gains }`, `gains` du plus au moins avancé. La SEULE règle : « Ton année »
  // (`bilanDeLaPeriode`) et « Tes exercices » de Progression (`ceQuiAvance`, 220) la lisent toutes deux.
  // 24/12/2026 (specs/deltas/2026-12-24-le-progres-lit-les-vraies-series.md) — UNE MONTÉE EN CHARGE N'EST PAS UN POINT DE DÉPART. 100 kg × 6 posé
  // le jour où la personne finit à 160 kg × 5 ne dit pas ce qu'elle savait faire à 6 reps. Deux gardes : à N reps, une période vaut la charge la plus
  // lourde tenue à N reps OU PLUS ; et un gain ne se cite que d'une vraie série (`Modele.vraiesSeries`) que rien de plus long n'a dépassée.
  function tenuAuMoins(cellules) {
    var out = {}, haut = 0;
    Object.keys(cellules).map(Number).sort(function (a, b) { return b - a; }).forEach(function (r) { haut = Math.max(haut, cellules[r]); out[r] = haut; });
    return out;
  }
  function reperesDe(exo, cellules, tenu) {
    var out = {};
    Mo().vraiesSeries(exo, Object.keys(cellules).map(function (r) { return { charge: cellules[r] / 100, reps: Number(r) }; }))
      .forEach(function (s) { if (cellules[s.reps] === tenu[s.reps]) out[s.reps] = true; });
    return out;
  }
  function gainsDe(travail, cmp, index, nomDe) {
    var cel = {};
    travail.forEach(function (t) {
      var p = dans(t.jour, cmp.avant) ? 'A' : (dans(t.jour, cmp.apres) ? 'B' : null);
      if (!p) return;
      var slug = t.serie.exercise_slug, o = cel[slug] || (cel[slug] = { A: {}, B: {}, nA: {}, nB: {}, jA: {}, jB: {} });
      o['n' + p][t.seance] = true;
      if (Mo().estAutreMachine(t.serie)) return;   // 31/12/2026 : faite, mais ses kilos ne se comparent pas
      var c = nombre(t.serie.charge_kg), r = nombre(t.serie.reps);
      if (c === null || c <= 0 || r === null || r < 1 || r > Pa().REPS_CELLULE_MAX) return;
      // Le jour de la meilleure série de chaque côté (`jourDe`, `jourA`) ; à charge égale, le plus ancien.
      var cc = centiemes(c);
      if (cc > (o[p][r] || 0)) { o[p][r] = cc; o['j' + p][r] = t.jour; }
      else if (cc === o[p][r] && t.jour < o['j' + p][r]) o['j' + p][r] = t.jour;
    });
    var compares = 0, progressent = 0, gains = [];
    Object.keys(cel).sort().forEach(function (slug) {
      var fiche = index[slug];
      if (!fiche || fiche.habilete) return;
      var o = cel[slug];
      if (Pa().pratique(Object.keys(o.nA).length, Object.keys(o.nB).length)) return;
      var tA = tenuAuMoins(o.A), tB = tenuAuMoins(o.B), eg = Pa().aRepsEgales(tA, tB);
      if (!eg) return;
      compares++;
      if (eg.etat !== '↑' && eg.etat !== '↗') return;
      progressent++;
      var best = null, rA = reperesDe(fiche, o.A, tA), rB = reperesDe(fiche, o.B, tB);
      eg.communs.forEach(function (r) {
        if (!rA[r] || !rB[r]) return;
        var q = o.B[r] / o.A[r];
        if (!best || q > best.q + 1e-12) best = { q: q, reps: r };
      });
      if (!best || best.q <= 1) return;
      // 245 — aux haltères la charge notée EST la paire (MOTEUR §10.1) : aucun doublement.
      gains.push({ slug: slug, nom: nomDe(slug), reps: best.reps, de: o.A[best.reps] / 100,
                   a: o.B[best.reps] / 100, jourDe: o.jA[best.reps], jourA: o.jB[best.reps],
                   q: best.q, h: eg.h, n: eg.communs.length });
    });
    gains.sort(function (x, y) { return y.q - x.q || (x.slug < y.slug ? -1 : 1); });
    return { compares: compares, progressent: progressent, gains: gains };
  }
  // 220 — LES SLUGS de ce qui a le plus avancé sur une période, sans le reste du bilan (les records, les tonnes, les mois : le bilan
  // entier coûte ~0,45 s sur 627 séances). Même entrée que `bilanDeLaPeriode`, même `comparaisonDe`, même `gainsDe`.
  function ceQuiAvance(e) {
    var periode = e.periode, J = e.aujourdhui;
    var fin = J && J < periode.fin ? J : periode.fin;
    var index = {};
    (e.exercices || []).forEach(function (x) { if (x && x.slug) index[x.slug] = x; });
    var travail = [];
    (e.seances || []).forEach(function (s) {
      if (!s || !s.jour || s.jour > fin) return;
      (s.series || []).forEach(function (x) {
        if (x && x.exercise_slug && Mo().estTravail(x)) travail.push({ jour: s.jour, seance: s.id, serie: x });
      });
    });
    var muscu = travail.filter(function (t) { return Se().estSerieDeMusculation(t.serie, index[t.serie.exercise_slug]); });
    var cmp = comparaisonDe(periode, muscu);
    if (cmp.mode === 'aucune') return [];
    return gainsDe(travail, cmp, index, function (slug) { return slug; }).gains.map(function (g) { return g.slug; });
  }

  // ── Le calcul ────────────────────────────────────────────────────────────
  // LE FAIT DE TÊTE (23/12/2026) : ce qu'une période a produit, dit d'UNE façon par le mois, l'année 2D, l'année 3D et leurs plaques. Des reps
  // enchaînées pour qui s'entraîne surtout au poids du corps (plus de reps sans charge que chargées, BILANS-V2 §2.1), le tonnage sinon. JAMAIS un
  // fait à zéro : un tonnage qui s'arrondit à « 0 t » laisse la place aux reps, et sans reps il n'y a pas de fait (`null`).
  function faitDeTete(reps, tonnes) {
    var enReps = reps && reps.reps > 0 ? { mode: 'reps', reps: reps.reps, series: reps.series } : null;
    if (enReps && reps.poidsDuCorps > reps.chargees) return enReps;
    if (tonnes && Mo().tonnesValeur(tonnes.kg) > 0) return { mode: 'tonnes', kg: tonnes.kg, objet: tonnes.objet, nonComptees: tonnes.nonComptees };
    return enReps;
  }

  function bilanDeLaPeriode(e) {
    var periode = e.periode, J = e.aujourdhui;
    var fin = J && J < periode.fin ? J : periode.fin;
    var exercices = e.exercices || [];
    var index = {};
    exercices.forEach(function (x) { if (x && x.slug) index[x.slug] = x; });
    var nomDe = function (slug) { return index[slug] && index[slug].nom ? index[slug].nom : slug; };
    // LE TONNAGE (12/12/2026) : la charge effective (`Modele.chargeEffective`, la seule formule), séance par séance : le poids du corps est
    // celui de la séance (`Poids.poidsDeLaSeance`, le même que son détail). `nonComptees` : les séries au poids du corps sans poids connu.
    var pesees = (e.pesees || []).map(function (p) { return { date: p.jour, poids_kg: p.poids }; });
    var volumeDe = function (liste) {
      var kg = 0, non = 0, halteres = 0;
      (liste || []).forEach(function (s) {
        var pp = Po().poidsDeLaSeance(pesees, s.jour);
        var d = Bi().volumeDetail(s.series, { fiche: function (slug) { return index[slug] || null; }, poids: pp ? pp.poids : null });
        kg += d.kg; non += d.nonComptees; halteres += d.halteres;
      });
      return { kg: Math.round(kg * 100) / 100, nonComptees: non, halteres: Math.round(halteres * 100) / 100 };
    };

    // Les séances jusqu'à la fin, et leurs séries de travail datées.
    var seances = (e.seances || []).filter(function (s) { return s && s.jour && s.jour <= fin; });
    var travail = [];
    seances.forEach(function (s) {
      (s.series || []).forEach(function (x) {
        if (x && x.exercise_slug && Mo().estTravail(x)) travail.push({ jour: s.jour, seance: s.id, serie: x });
      });
    });
    var ici = seances.filter(function (s) { return s.jour >= periode.debut; });
    var seriesIci = [];
    ici.forEach(function (s) { (s.series || []).forEach(function (x) { if (x) seriesIci.push(x); }); });
    var travailIci = travail.filter(function (t) { return t.jour >= periode.debut; });
    // 119 (audit du 16/10/2026, F4) — LES SÉRIES DE MUSCULATION (`Semaine.estSerieDeMusculation`, la règle du volume) :
    // une période de seules sorties (randonnée, vélo, tapis) est VIDE, et ses semaines ne comptent pas pour la
    // comparaison — sinon une story « 0 t soulevées » s'annonçait pour un mois de randonnées.
    var muscu = travail.filter(function (t) { return Se().estSerieDeMusculation(t.serie, index[t.serie.exercise_slug]); });
    var muscuIci = muscu.filter(function (t) { return t.jour >= periode.debut; });

    var cmp = comparaisonDe(periode, muscu);
    var sortie = { periode: periode, versus: { mode: cmp.mode, moisDeDonnees: cmp.moisDeDonnees, semainesDeDonnees: cmp.semainesDeDonnees,
                                               libelle: cmp.libelle || null },
                   vide: !muscuIci.length };
    sortie.situation = situationDe(seances.map(function (s) { return s.jour; }), periode.debut, fin);

    // Les tonnes, et l'équivalence.
    var vIci = volumeDe(ici), kg = vIci.kg;
    sortie.tonnes = { kg: kg, nonComptees: vIci.nonComptees, halteres: vIci.halteres, objet: objetDesTonnes(kg, (e.compte || '') + '|' + periode.type + ':' + periode.cle),
                      avant: null, ecart: null };
    // Les tonnes de la période d'avant (98) : la seule comparaison que montre le mois.
    if (cmp.mode === 'precedente') {
      sortie.tonnes.avant = volumeDe(seances.filter(function (s) { return dans(s.jour, cmp.avant); })).kg;
      sortie.tonnes.ecart = kg - sortie.tonnes.avant;
    }

    // Les heures et les jours à la salle : le fait tel quel, sans comparaison ; l'équivalence en jours entiers
    // (24 h) à partir d'un jour et demi.
    var sa = e.salle || { jours: 0, minutes: 0 };
    var heures = Math.round(sa.minutes / 60);
    sortie.salle = { jours: sa.jours, heures: heures,
                     joursEntiers: sa.minutes >= 1.5 * 24 * 60 ? Math.round(sa.minutes / (24 * 60)) : null };

    // T03 Q56 B (décision d'Aurélien du 16/12/2026) — les minutes de cardio de la période : un fait, sans comparaison ; `null` sans cardio.
    sortie.cardio = Math.round(seriesIci.reduce(function (t, x) { return t + Se().secondesDeCardio(x, index[x.exercise_slug]); }, 0) / 60) || null;
    // Le cardio que la personne a VRAIMENT fait (24/12/2026) : l'exercice qui a pris le plus de temps, et s'il est le seul. Le film le montre et le nomme.
    var parCardio = {};
    seriesIci.forEach(function (x) { var s = Se().secondesDeCardio(x, index[x.exercise_slug]); if (s) parCardio[x.exercise_slug] = (parCardio[x.exercise_slug] || 0) + s; });
    var cardios = Object.keys(parCardio).sort(function (a, b) { return parCardio[b] - parCardio[a] || (a < b ? -1 : 1); });
    // `sorties` : une par séance, dans l'ordre (des fractionnés d'une même séance font une sortie) ; ses secondes, ses mètres, sa montée. Une mesure qui manque
    // sur une ligne manque pour toute la séance (0) : un total ne se dit jamais incomplet.
    var MESURES = { secondes: 'duree_s', distance: 'distance_m', denivele: 'denivele_m' };
    var sortiesDe = function (slug) {
      return ici.slice().sort(function (a, b) { return a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : 0; }).map(function (s) {
        var lignes = (s.series || []).filter(function (x) { return x && x.exercise_slug === slug && Mo().estTravail(x); }), o = { jour: s.jour };
        Object.keys(MESURES).forEach(function (k) {
          var v = lignes.map(function (x) { return Number(x[MESURES[k]]) || 0; });
          o[k] = v.every(function (n) { return n > 0; }) ? v.reduce(function (t, n) { return t + n; }, 0) : 0;
        });
        return o;
      }).filter(function (o) { return o.secondes || o.distance || o.denivele; });
    };
    sortie.cardioDeTete = cardios.length ? { slug: cardios[0], nom: nomDe(cardios[0]), seul: cardios.length === 1, sorties: sortiesDe(cardios[0]) } : null;

    // Les tractions à la seule force des bras (24/12/2026) : `Modele.estTractionSansAide`, en reps des séries de travail. Le film en fait une échelle.
    sortie.tractions = travailIci.reduce(function (t, x) { return t + (Mo().estTractionSansAide(index[x.serie.exercise_slug], x.serie) ? x.serie.reps || 0 : 0); }, 0);

    // La plus longue série de tractions sans lest, avant la période et pendant ; et chaque tenue de la période : celle de sa première séance, et la plus longue (`jourDe`, `jourA`).
    var daffilee = function (liste) { return liste.reduce(function (m, x) { return !(x.serie.charge_kg > 0) && Mo().estTractionSansAide(index[x.serie.exercise_slug], x.serie) ? Math.max(m, x.serie.reps || 0) : m; }, 0); };
    sortie.tractionsDAffilee = { avant: daffilee(travail.filter(function (x) { return x.jour < periode.debut; })), pendant: daffilee(travailIci) };
    sortie.tenues = {};
    travailIci.slice().sort(function (a, b) { return a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : 0; }).forEach(function (x) {
      var f = index[x.serie.exercise_slug], s = x.serie.duree_s; if (!f || f.mesure !== 'temps' || !(s > 0)) return;
      var h = sortie.tenues[f.slug] = sortie.tenues[f.slug] || { nom: f.nom, jourDe: x.jour, de: 0, jourA: x.jour, a: 0 };
      if (x.jour === h.jourDe) h.de = Math.max(h.de, s); if (s > h.a) { h.a = s; h.jourA = x.jour; }
    });

    // Mois par mois (jusqu'au mois d'aujourd'hui), le plus lourd, le mois en cours.
    var parMois = [], m = moisDe(periode.debut), mFin = moisDe(fin);
    while (m <= mFin) {
      parMois.push({ mois: m, kg: volumeDe(ici.filter(function (s) { return moisDe(s.jour) === m; })).kg });
      m = moisSuivant(m);
    }
    var lourd = null;
    parMois.forEach(function (x) { if (x.kg > 0 && (!lourd || x.kg > lourd.kg)) lourd = x; });
    sortie.mois = { liste: parMois, plusLourd: lourd,
                    enCours: J && J >= periode.debut && J <= periode.fin ? moisDe(J) : null };

    // Reps et séries de travail.
    var reps = 0, bandes = Mo().BANDES_DE_REPS, zones = bandes.map(function () { return 0; });
    travailIci.forEach(function (t) {
      var r = nombre(t.serie.reps);
      if (r === null || r < 1) return;
      reps += r;
      var ib = bandes.indexOf(Mo().bandeDeReps(r));
      if (ib >= 0) zones[ib]++;
    });
    sortie.reps = { reps: reps, series: Se().compteSeriesTravail(seriesIci, exercices) };
    // BILANS-V2 delta §2.1 — LA VARIANTE `reps` DES TONNES : série par série (le lest se lit sur la série), séries de travail, toutes mesures en
    // reps. `poidsDuCorps` : sans charge (`charge_kg` nul ou 0) sur un exercice dont la charge est `aucune` ou `ajoutee` ; `chargees` : avec
    // `charge_kg` > 0, hors exercices `assistance` ; `assistance` et `elastique` ne comptent nulle part. Bascule : `poidsDuCorps > chargees`.
    var repsPdc = 0, repsChargees = 0;
    travailIci.forEach(function (t) {
      var exoR = index[t.serie.exercise_slug];
      if (!Mo().seMesureEnReps(exoR)) return;
      var rr = nombre(t.serie.reps);
      if (rr === null || rr < 1) return;
      var cr = exoR.charge, kgR = nombre(t.serie.charge_kg);
      if (cr === 'assistance' || cr === 'elastique') return;
      if (kgR !== null && kgR > 0) repsChargees += rr;
      else if (!cr || cr === 'aucune' || cr === 'ajoutee') repsPdc += rr;
    });
    sortie.reps.poidsDuCorps = repsPdc;
    sortie.reps.chargees = repsChargees;
    var parts = pourcents(zones);
    // `premier` : la bande la plus fournie, SEULEMENT si elle est seule en tête (à égalité, `premier` est `null` et `egalite` liste
    // les bandes ex æquo : le titre dit alors le fait, jamais un « plutôt »). Les pourcents font 100 (`pourcents`).
    var meilleur = Math.max.apply(null, zones), enTete = bandes.filter(function (c, i) { return zones[i] === meilleur; });
    sortie.profil = meilleur > 0 ? { lourdes: parts[0], moyennes: parts[1], hautes: parts[2], longues: parts[3],
                                     premier: enTete.length === 1 ? enTete[0] : null, egalite: enTete.length > 1 ? enTete : null } : null;

    // Le muscle de l'année et les deux suivants (en séries, la règle du volume).
    sortie.muscles = Se().volumeParMuscle(seriesIci, exercices).slice(0, 3);
    // Les huit groupes en POURCENTS (somme 100), de la plus à la moins travaillée (BILANS-V2 delta §8, `muscle`) : la part des séries
    // de travail, principaux seulement (`Semaine.repartitionParGroupe`, huit groupes), jamais un ordre anatomique fixe.
    sortie.zones = zonesEnPourcents(Se().repartitionParGroupe(seriesIci, exercices));

    // L'exercice de l'année et les deux suivants : ses séances, puis ses reps.
    // 119 (audit du 16/10/2026, F1/F3 ; Aurélien, 16/10 : « Pour l'exercice du mois, le tapis ne devrait pas
    // apparaître ») — SEULS LES EXERCICES MESURÉS EN REPS (`Modele.seMesureEnReps` : `charge_reps`, `reps`), avec au
    // mois montre les reps, il se classe par les reps ; l’année montre les séances puis les reps, elle
    // mois montre les reps, ils se classent par les reps ; l'année montre les séances puis les reps, elle
    // se classe ainsi.
    var exo = {};
    travailIci.forEach(function (t) {
      var slug = t.serie.exercise_slug;
      if (!Mo().seMesureEnReps(index[slug])) return;
      var o = exo[slug] || (exo[slug] = { slug: slug, seances: {}, reps: 0 });
      o.seances[t.seance] = true;
      var r = nombre(t.serie.reps);
      if (r !== null && r > 0) o.reps += r;
    });
    var parReps = periode.type !== 'annee';
    sortie.exercices = Object.keys(exo).filter(function (s) { return exo[s].reps > 0; }).map(function (s) {
      return { slug: s, nom: nomDe(s), seances: Object.keys(exo[s].seances).length, reps: exo[s].reps };
    }).sort(function (a, b) {
      return (parReps ? b.reps - a.reps || b.seances - a.seances : b.seances - a.seances || b.reps - a.reps) ||
        (a.slug < b.slug ? -1 : 1);
    }).slice(0, 3);

    // La séance la plus lourde (à égalité, la première).
    var lourde = null;
    ici.forEach(function (s) {
      var v = volumeDe([s]).kg;
      if (v > 0 && (!lourde || v > lourde.kg)) lourde = { id: s.id, jour: s.jour, titre: s.titre || null, kg: v };
    });
    sortie.seance = lourde;

    // Les barres : la charge la plus lourde (série de travail, au moins 1 rep) d'une fenêtre, la première à égalité.
    // La FENÊTRE seulement ; le choix est `Modele.serieLaPlusLourde` (le même que `faits.meilleureSerieDeTravail`).
    var lourdeDe = function (slug, f) {
      var liste = [];
      travail.forEach(function (t) {
        if (t.serie.exercise_slug !== slug || !f(t.jour) || Mo().estAutreMachine(t.serie)) return;
        liste.push({ charge: nombre(t.serie.charge_kg), reps: nombre(t.serie.reps), jour: t.jour });
      });
      var m = Mo().serieLaPlusLourde(liste);
      return m ? { charge: m.charge, jour: m.jour } : null;
    };
    var avec = cmp.mode !== 'aucune';
    var lignes = [];
    barres().forEach(function (slug) {
      var an = lourdeDe(slug, function (j) { return j >= periode.debut; });
      if (!an) return;
      var vie = lourdeDe(slug, function (j) { return j < periode.debut; });
      var avant = avec ? lourdeDe(slug, function (j) { return dans(j, cmp.avant); }) : null;
      var pdc = Po().poidsAutourDe(e.pesees, an.jour);
      lignes.push({ slug: slug, nom: nomDe(slug), charge: an.charge, jour: an.jour,
                    avant: avant ? avant.charge : null,
                    vie: !!vie && an.charge > vie.charge,
                    pdc: pdc ? { pct: Math.round(an.charge * 100 / pdc.poids), approx: pdc.approx } : null });
    });
    var tete = null;
    lignes.forEach(function (l) { if (!tete || l.charge > tete.charge) tete = l; });
    var total = null;
    var des = function (slug) { return lignes.filter(function (l) { return l.slug === slug; })[0] || null; };
    if (trois().every(des)) {
      var t = 0, ta = 0, tousAvant = true;
      trois().forEach(function (s) { t += des(s).charge; if (des(s).avant === null) tousAvant = false; else ta += des(s).avant; });
      total = { charge: t, avant: avec && tousAvant ? ta : null, ecart: avec && tousAvant ? t - ta : null };
    }
    // Une barre dans l'année, quel que soit l'exercice (un rowing, un curl) : les quatre grandes barres ne disent pas tout.
    sortie.aLaBarre = travailIci.some(function (t) { var x = index[t.serie.exercise_slug]; return !!x && x.equipement === 'barre'; });
    sortie.barres = lignes.length ? { tete: tete, lignes: lignes, total: total } : null;

    // Les records (98) : les NOUVELLES CHARGES MAX de la période — un exercice dont la charge la plus lourde de la
    // période (série de travail, au moins 1 rep) dépasse tout ce qui précède la période. Sans avant, pas de record.
    // Les plus lourdes d'abord ; haltères : la charge notée, la paire, écrite comme partout (06/11).
    //
    // ⚠️ 136 (audit du 16/10/2026, F5) — « ce qui précède » se lit dans la fenêtre du TABLEAU DES RECORDS (MOTEUR §9.23 :
    // 12 mois avant la série pour une machine, une poulie, des haltères, une Smith ; toute la vie ailleurs ; la médaille,
    // elle, se compare toujours à toute la vie), par sa fonction (`Modele.recordsDeLExercice(...).lourde`, ancrée sur le jour du record). Sur toute
    // la vie, une presse à 200 kg en 2024 effaçait le 190 du 10/09/2026 (180 en 11/2025).
    var recs = [], vus = {};
    travailIci.forEach(function (t) { vus[t.serie.exercise_slug] = true; });
    var avantDe = function (slug, jour) {
      var pour = [];
      seances.forEach(function (s) {
        if (s.jour >= periode.debut) return;
        var siennes = (s.series || []).filter(function (x) { return x && x.exercise_slug === slug; });
        if (siennes.length) pour.push({ debut: s.jour, series: siennes });
      });
      var l = Mo().recordsDeLExercice(pour, jour, Mo().optionsDeRecord(index[slug] || null)).lourde;
      return l && l.charge !== null && l.charge > 0 ? { charge: l.charge } : null;
    };
    Object.keys(vus).forEach(function (slug) {
      var ic = lourdeDe(slug, function (j) { return j >= periode.debut; });
      var av = ic ? avantDe(slug, ic.jour) : null;
      if (!ic || !av || ic.charge <= av.charge) return;
      recs.push({ slug: slug, nom: nomDe(slug), charge: ic.charge, avant: av.charge, jour: ic.jour });
    });
    recs.sort(function (a, b) { return b.charge - a.charge || (a.slug < b.slug ? -1 : 1); });
    sortie.records = recs;

    // L'écran `charge` de l'année (BILANS-V2 §8, delta 2026-12-26-la-barre-qui-a-le-plus-progresse) : un exercice qui a PROGRESSÉ sur l'année, sinon
    // rien (pas d'écran). Dans l'ordre : une priorité de la personne ; la barre d'un gros mouvement (`e.grosMouvements`) au plus grand gain ; sinon le premier de `e.ordre`. Un exercice entre s'il a une scène (`varianteDeCharge`) et au moins `SERIES_MIN_CHARGE` séries de travail dans
    // l'année ; il a progressé quand sa plus lourde charge (ou, au poids du corps, son meilleur enchaînement) de l'année dépasse son record
    // d'AVANT l'année — `Modele.recordsDeLExercice` ancré au 1er janvier (le filtre est strict : le 31/12 compte), dans la fenêtre du
    // tableau des records (12 mois pour une machine). Sans record d'avant, aucun constat : l'exercice passe. `vie` : plus que TOUT ce qui précède
    // (« La plus lourde de ta vie. » ne se dit que si c'est vrai). `fenetre` : on avait déjà fait plus que `avant`, au-delà des 12 mois. Rend `{ slug, nom, variante, kg, reps, avant, vie, fenetre, jour }` : `kg` pour la
    // barre et la machine, `reps` (le meilleur enchaînement) pour le poids du corps ; `avant` dans la même unité.
    var lourdeAvant = function (slug) {
      var pour = [];
      seances.forEach(function (s) {
        if (s.jour >= periode.debut) return;
        var siennes = (s.series || []).filter(function (x) { return x && x.exercise_slug === slug; });
        if (siennes.length) pour.push({ debut: s.jour, series: siennes });
      });
      return Mo().recordsDeLExercice(pour, periode.debut, Mo().optionsDeRecord(index[slug] || null)).lourde;
    };
    sortie.charge = null;
    if (periode.type === 'annee') {
      var progresDe = function (slug) {
        var variante = varianteDeCharge(index[slug]);
        if (!variante) return null;
        var siennes = travailIci.filter(function (t) { return t.serie.exercise_slug === slug; });
        if (siennes.length < SERIES_MIN_CHARGE) return null;
        var l = lourdeAvant(slug);
        if (variante === 'corps') {
          // Au poids du corps : le meilleur enchaînement d'une série sans charge ; une charge saisie en fait un exercice lesté, sauté.
          var best = null;
          siennes.forEach(function (t) {
            var c = nombre(t.serie.charge_kg), r = nombre(t.serie.reps);
            if (r === null || r < 1) return;
            if (c !== null && c > 0) { best = false; return; }
            if (best !== false && (!best || r > best.reps || (r === best.reps && t.jour < best.jour))) best = { reps: r, jour: t.jour };
          });
          if (!best || !l || l.charge !== 0 || !(l.reps > 0) || best.reps <= l.reps) return null;
          return { slug: slug, nom: nomDe(slug), variante: variante, kg: null, reps: best.reps, avant: l.reps, vie: true, jour: best.jour };
        }
        var an = lourdeDe(slug, function (j) { return j >= periode.debut; });
        if (!an || !l || !(l.charge > 0) || an.charge <= l.charge) return null;
        var vie = lourdeDe(slug, function (j) { return j < periode.debut; });
        return { slug: slug, nom: nomDe(slug), variante: variante, kg: an.charge, reps: null, avant: l.charge,
                          vie: !vie || an.charge > vie.charge, fenetre: !!vie && vie.charge > l.charge, jour: an.jour };
      };
      var ordre = (e.ordre || []).map(function (slug) { return { slug: slug, x: progresDe(slug) }; }).filter(function (o) { return o.x; });
      var priorite = ordre.filter(function (o) { return (e.priorites || []).indexOf(o.slug) >= 0; })[0];
      // La barre se classe sur le gain que l'écran MONTRE (`kg` contre `avant`), jamais compté plus grand que le progrès à reps égales (`gainsDe`, toute la vie d'avant contre l'année) :
      // un premier essai lourd n'est pas un progrès, et 20 kg de plus au squat passent devant 2,5 kg au couché.
      var progres = {};
      gainsDe(travail, { avant: { debut: '0000-01-01', fin: deNumero(numero(periode.debut) - 1) }, apres: periode }, index, nomDe).gains.forEach(function (g) { progres[g.slug] = g.q; });
      var gain = function (o) { return Math.min(o.x.kg / o.x.avant, progres[o.slug]); };
      var barre = ordre.filter(function (o) { return o.x.variante === 'barre' && progres[o.slug] && (e.grosMouvements || []).indexOf(o.slug) >= 0; })
        .reduce(function (m, o) { return !m || gain(o) > gain(m) ? o : m; }, null);
      var choisie = priorite || barre || ordre[0];
      sortie.charge = choisie ? choisie.x : null;
    }

    // BILANS-V2 delta §3 — L'ÉCRAN `charge` DU MOIS : le PREMIER exercice de `e.ordre` (l'ordre de la période) qui a au moins
    // `SERIES_MIN_CHARGE_MOIS` séries de travail dans le mois. AUCUNE comparaison (ni « avant », ni « de ta vie »). Sa plus lourde charge
    // (série de travail, au moins 1 rep ; `lourdeDe`) ; lesté : la charge ajoutée ; au poids du corps : le meilleur enchaînement d'une série
    // sans charge. Un exercice assisté ou à l'élastique, ou sans rien à dire, est SAUTÉ. Rend `{ slug, nom, variante, kg, reps, jour }`.
    sortie.chargeMois = null;
    if (periode.type === 'mois') {
      (e.ordre || []).some(function (slug) {
        var exo = index[slug];
        if (!exo || exo.charge === 'assistance' || exo.charge === 'elastique' || !Mo().seMesureEnReps(exo)) return false;
        var siennes = travailIci.filter(function (t) { return t.serie.exercise_slug === slug; });
        if (siennes.length < SERIES_MIN_CHARGE_MOIS) return false;
        var plus = lourdeDe(slug, function (j) { return j >= periode.debut; });
        if (plus) {
          var vm = exo.charge === 'ajoutee' ? 'lest' : exo.equipement === 'barre' ? 'barre'
            : (exo.equipement === 'machine' || exo.equipement === 'poulie') ? 'machine' : 'charge';
          sortie.chargeMois = { slug: slug, nom: nomDe(slug), variante: vm, kg: plus.charge, reps: null, jour: plus.jour };
          return true;
        }
        var meilleur = null;
        siennes.forEach(function (t) {
          var cm = nombre(t.serie.charge_kg), rm = nombre(t.serie.reps);
          if (rm === null || rm < 1 || (cm !== null && cm > 0)) return;
          if (!meilleur || rm > meilleur.reps || (rm === meilleur.reps && t.jour < meilleur.jour)) meilleur = { reps: rm, jour: t.jour };
        });
        if (!meilleur) return false;
        sortie.chargeMois = { slug: slug, nom: nomDe(slug), variante: 'corps', kg: null, reps: meilleur.reps, jour: meilleur.jour };
        return true;
      });
    }

    // Ce qui a le plus avancé : à reps égales, la fenêtre d'avant contre celle d'après. La règle « moins pratiqué »
    // de « Ton parcours » écarte un exercice qu'on a délaissé ; la comparaison à reps égales décide de la hausse.
    sortie.avance = null;
    if (avec) {
      var av0 = gainsDe(travail, cmp, index, nomDe), compares = av0.compares, progressent = av0.progressent, gains = av0.gains;
      if (compares) {
        var premier = gains[0] || null;
        var courbe = [];
        if (premier) {
          parMois.forEach(function (pm) {
            var b = null;
            travailIci.forEach(function (t) {
              if (t.serie.exercise_slug !== premier.slug || moisDe(t.jour) !== pm.mois || Mo().estAutreMachine(t.serie)) return;
              var c = nombre(t.serie.charge_kg), r = nombre(t.serie.reps);
              if (c !== null && c > 0 && r !== null && r >= 1 && (b === null || c > b)) b = c;
            });
            if (b !== null) courbe.push([pm.mois, b]);
          });
        }
        // BILANS-V2 §2.3 : l'exercice de l'écran `avance` = le PREMIER gain dans l'ordre de la période (jamais le plus grand rapport) ;
        // si aucun gain n'y est, le plus grand rapport. L'exercice de `charge` est sauté ; s'il est le seul gain, pas d'écran.
        var sansCharge = gains.filter(function (g) { return !sortie.charge || g.slug !== sortie.charge.slug; });
        var choisi = null;
        (e.ordre || []).some(function (slug) {
          var g = sansCharge.filter(function (x) { return x.slug === slug; })[0];
          if (g) choisi = g;
          return !!g;
        });
        if (!choisi) choisi = sansCharge[0] || null;
        sortie.avance = {
          choisi: choisi,
          tete: premier ? Object.assign({ courbe: courbe,
            partout: premier.h === premier.n ? 'toutes' : (premier.n >= 4 && premier.h >= premier.n - 1 ? 'presque' : null) },
            premier) : null,
          suivants: gains.slice(1, 3), progressent: progressent, compares: compares, qu: cmp.qu
        };
      }
    }
    // BILANS-V2 delta §3 — LE PLANCHER DU MOIS : les écrans de contenu sont `records` (`e.nRecords`, lu dans `faits.recordsDuMois`, jamais
    // recompté ici), `charge`, `tonnes` ou `reps`. Aucun → `sousPlancher` : ni story, ni annonce (comme un mois vide). Un mois vide n'est pas « sous le plancher ».
    sortie.tete = faitDeTete(sortie.reps, sortie.tonnes);
    sortie.sousPlancher = false;
    if (periode.type === 'mois' && !sortie.vide) {
      var contenu = (e.nRecords || 0) > 0 || !!sortie.chargeMois || !!sortie.tete;
      sortie.sousPlancher = !contenu;
    }
    sortie.versus.qu = cmp.qu || null;
    sortie.versus.comme = cmp.comme || null;
    sortie.versus.par = cmp.par || null;   // « par rapport à août » : l'écart de tonnes se dit contre QUOI (PR 6 des mots)

    return sortie;
  }

  var api = {
    bilanDeLaPeriode: bilanDeLaPeriode,
    ceQuiAvance: ceQuiAvance,
    periodeDeLAnnee: periodeDeLAnnee,
    periodeDesDerniersMois: periodeDesDerniersMois,
    periodeDuMois: periodeDuMois,
    SEMAINES_MIN: SEMAINES_MIN,
    comparaisonDe: comparaisonDe,
    ECHELLE: ECHELLE,
    objetDesTonnes: objetDesTonnes,
    situationDe: situationDe,
    faitDeTete: faitDeTete,
    varianteDeCharge: varianteDeCharge,
    get BARRES() { return barres(); }
  };
  racine.THBilans = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
