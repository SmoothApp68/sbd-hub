// v2/js/equilibres.js — « Ta semaine et tes équilibres » : le socle des cartes de la semaine et les cartes d'équilibre
// (chantier 188-1, MOTEUR §9.27).
//
// Le coach voit chaque séance, jamais la semaine ni le programme. Ce module lit le PROGRAMME ET L'HISTORIQUE ensemble et
// rend des cartes : un fait (« 1 série de tirage pour 1,8 de poussée »), le repère d'une pratique de coach, les causes en
// faits (« D'où ça vient ») et, pour chacune, une proposition. Rien ne s'applique sans un geste, rien ne s'écrit ici.
//
// ⚠️ DOCTRINE (non négociable)
//   · Un FAIT, jamais un reproche : pas de « tu as manqué », pas de total de séances, pas de série de semaines, pas de durée
//     d'absence. Une séance de la routine non faite n'est nommée QUE si elle explique l'écart (elle porte le muscle).
//   · Il ne réagit qu'à UNE HABITUDE, jamais à un accident : l'écart doit être tenu sur N des 8 dernières semaines non nulles.
//     Les semaines à zéro séance sont exclues de tout calcul.
//   · Le repère est une pratique de coach, jamais un risque de blessure.
//   · AUCUN NOMBRE FIXE de séries ni d'exercices : la structure vient de la routine (de la personne ou du coach) et de la
//     séance en cours, et elle peut bouger en plus ou en moins. Rien ici ne suppose « 3 séries » ou « 5 exercices ».
//   · Les FAITS ne changent jamais selon le réglage ; le réglage décide QUAND le coach parle (habitude, nombre de cartes,
//     silence). La sécurité (fatigue, douleur, saisie aberrante) n'en dépend pas.
//   · Aucune cause devinée : une séance sans geste (`sessions.gestes = []`) ne donne ni « J'ai peu de temps » ni « Machine
//     prise » ; seul ce qui se lit (un exercice qui n'a pas eu lieu, un remplaçant du même mouvement) se déduit.
//
// ⚠️ PUR : aucune lecture du DOM, du réseau, du stockage, de l'horloge (`entree.jour`), aucune écriture. Les modules qu'il
// lit (`THModele`, `THSemaine`, `THGenerateur`, `THMoteur`) sont pris À L'APPEL.
//
// L'entrée : `{ jour: 'AAAA-MM-JJ', reglage: 'prudent'|'normal'|'franc', intention, catalogue: {slug: fiche},
//   seances: [{ id, debut, fin, routine_id, gestes }], series: [{ session_id, exercise_slug, type_serie, douleur, rang, … }],
//   routines: [{ id, nom, jours, exercices: [{ exercise_slug, series: [{ type_serie }] }] }], programmeDuCoach: bool,
//   seancesParSemaine, dureeSeanceMin, sansSuperset (« Non » aux exercices enchaînés), periodesAllegees: [{ debut, fin }]  (188-2 : les jours, le temps, la fréquence, l'ordre),
//   priorites: [clé], volume: { muscle: placeDeVolume }, ecartes: [slug], cartes: { cle: { r, le, refus } } }`.

(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Semaine() { return racine.THSemaine; }
  function Generateur() { return racine.THGenerateur; }
  function Moteur() { return racine.THMoteur; }
  function Routines() { return racine.THRoutines; }

  // ── LES RÉGLAGES : ce qui décide QUAND le coach parle (jamais ce qu'il constate) ─────────────────────────────
  //   habitude : sur 8 semaines non nulles, combien l'écart doit être tenu ;
  //   cartes   : combien de cartes à la fois ;
  //   silence  : semaines de silence après « Pas maintenant » (doublées après deux refus de suite).
  var REGLAGES = {
    prudent: { habitude: 6, cartes: 1, silence: 12 },
    normal:  { habitude: 5, cartes: 2, silence: 8 },
    franc:   { habitude: 4, cartes: 3, silence: 4 }
  };
  var REGLAGE_PAR_DEFAUT = 'normal';
  var SEMAINES_HABITUDE = 8;

  // ── LES SEUILS (conventions de l'app, 29/10/2026) ───────────────────────────────────────────────────────────────────
  var SEUIL_TIRAGE = 0.60;          // tirage / poussée, à l'horizontale et à la verticale
  var SEUIL_CHAINE = 0.40;          // chaîne postérieure / quadriceps
  var MARGE_DU_COACH = 1;           // 27/11/2026 : un programme que le coach refait doit passer le seuil AVEC une série de marge (une série sautée par semaine ne rallume pas la carte)
  var SEMAINES_FENETRE = 12;        // les 12 dernières semaines non nulles
  var SEMAINES_MIN = 4;             // au moins 4 semaines…
  var SEANCES_MIN = 12;             // … et 12 séances, sinon rien
  var SEMAINES_ZERO = 4;            // un muscle principal à 0 série sur 4 semaines
  var PART_PRIORITE = 0.5;          // une priorité à moins de la moitié du mouvement le plus travaillé
  var FOIS_MIN = 2;                 // une cause est une habitude : au moins 2 fois…
  var PART_MIN = 0.25;              // … et au quart des occasions

  // L'ordre des familles de cartes : les jours > le temps > les équilibres et la fréquence > l'ordre. Les jours et le
  // temps arrivent en 188-2 : l'ordre est prévu ici.
  // 16/11/2026 (§9.27 quater) — les gestes de la routine viennent après le temps : un fait de la personne, concret, avant les équilibres.
  var ORDRE_DES_FAMILLES = ['jours', 'temps', 'gestes', 'equilibre', 'frequence', 'ordre'];

  // ── 188-2 : LES JOURS, LE TEMPS, LA FRÉQUENCE, L'ORDRE (MOTEUR §9.27 bis) ────────────────────────────────────
  var JOURS_COURTS_MAX = 4;         // prévu ≤ 4 jours : la médiane et l'habitude ; 5 ou 6 et plus : la même séance sautée, ou la médiane
  var SAUTS_MIN = 4;                // 5-6 jours : la même séance de la routine a sauté au moins 4 fois sur 8 semaines…
  var ECART_MEDIANE_LONG = 1.5;     // … ou la médiane est ≤ prévu − 1,5
  var ECART_MEDIANE_COURT = 1;      // ≤ 4 jours : la médiane est inférieure (ou supérieure) d'au moins 1 jour au prévu
  var SEMAINES_MIN_JOURS = 6;       // la carte « Jours » : l'habitude se lit sur au moins 6 semaines d'entraînement (20/11/2026)
  var SEMAINES_DE_SUITE = 3;        // … et ne parle qu'après 3 semaines FINIES de suite sous le programme, au moins 1 jour chacune
  var PART_ECOURTEE = 0.75;         // une séance est écourtée sous 75 % des séries prévues par sa routine, ou par « J'ai peu de temps »
  var PART_DES_SEANCES = 0.5;       // la carte du temps : au moins la moitié des séances des 8 dernières semaines
  var ARRONDI_MINUTES = 5;          // la durée proposée : la médiane réelle des séances écourtées, arrondie aux 5 minutes
  var SEUIL_FREQUENCE = 1.5;        // une priorité faite moins de 1,5 fois par semaine en moyenne (convention de l'app ; Pelland 2026 donne le sens, la force croît avec la fréquence à rendements décroissants, mais aucun seuil)
  var TIERS = 2 / 3;                // le dernier tiers d'une séance (Simão 2012)

  // Les muscles principaux (l'épaule arrière et le côté compris) : un à 0 série sur 4 semaines fait une carte.
  var MUSCLES_PRINCIPAUX = ['pectoraux', 'grand_dorsal', 'deltoide_lateral', 'deltoide_posterieur', 'biceps', 'triceps',
                            'quadriceps', 'ischio_jambiers', 'fessiers'];
  var SOUS_CHAINE = ['ischio_jambiers', 'fessiers', 'bas_du_dos'];

  // Les mesures de rapport : la clé, le titre, les deux côtés (celui qui manque d'abord) et leurs noms.
  var RAPPORTS = [
    { cle: 'tp-horizontal', titre: 'Tirage et poussée, à l’horizontale', a: 'tirH', b: 'pousH', seuil: SEUIL_TIRAGE,
      nomA: 'tirage', nomB: 'poussée', majA: 'Tirage', majB: 'Poussée', repere: 'tp' },
    { cle: 'tp-vertical', titre: 'Tirage et poussée, à la verticale', a: 'tirV', b: 'pousV', seuil: SEUIL_TIRAGE,
      nomA: 'tirage', nomB: 'poussée', majA: 'Tirage', majB: 'Poussée', repere: 'tp' },
    { cle: 'chaine', titre: 'Chaîne postérieure et quadriceps', a: 'post', b: 'quad', seuil: SEUIL_CHAINE,
      nomA: 'chaîne postérieure', nomB: 'quadriceps', majA: 'Postérieure', majB: 'Quadriceps', repere: 'chaine' }
  ];

  // ── Les petits outils ───────────────────────────────────────────────────────────────────────────────────────────
  function liste(x) { return Array.isArray(x) ? x : []; }
  function contient(l, x) { return liste(l).indexOf(x) >= 0; }
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function cleDeJour(d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }
  function dateDe(v) {
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      var p = v.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]);
    }
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  function lundiDe(v) {
    var d = dateDe(v);
    return d ? cleDeJour(Semaine().bornesSemaine(d).lundi) : null;
  }
  // Le nombre de semaines entières entre deux jours (`a` avant `b`), par le calendrier : ni l'heure ni l'horloge.
  function semainesEntre(a, b) {
    var da = dateDe(a), db = dateDe(b);
    if (!da || !db) return null;
    return Math.floor(Modele().joursEntre(da, db) / 7);
  }
  function nb(v, d) { return Modele().nombreTexte(v, d === undefined ? 1 : d); }
  function minuscule(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function de(nom) { return /^[aeiouyéèêàâîôûh]/i.test(nom) ? 'd’' + nom : 'de ' + nom; }
  function libelleDuMuscle(m) { return minuscule(Semaine().libelleMuscle(m)); }
  function nomDe(e, slug) { return Modele().nommer(e.catalogue || {}, slug); }
  function reglageDe(e) {
    return Object.prototype.hasOwnProperty.call(REGLAGES, e && e.reglage) ? e.reglage : REGLAGE_PAR_DEFAUT;
  }

  // ── Le classement d'un exercice : tirage / poussée (horizontal, vertical), chaîne postérieure, quadriceps ─────────
  // Tirage et poussée : les définitions du générateur (`estTirage`, `estPoussee`), lues ici, pas recopiées. Le sens vient
  // du `schema_mouvement` (`Modele.sensDuMouvement`). La chaîne postérieure (soulevés, RDL, hip thrust, leg curl) : un
  // principal ischio-jambiers, ou fessiers / bas du dos sans quadriceps ; les quadriceps : un principal quadriceps sans
  // ischio-jambiers (le squat, la presse, l'extension).
  function classesDe(slug, cat) {
    var f = (cat || {})[slug];
    if (!f) return {};
    var G = Generateur(), prim = liste(f.muscles_primaires), sens = Modele().sensDuMouvement(f), c = {};
    if (G.estTirage(f)) {
      if (sens === 'horizontal') c.tirH = true;
      if (sens === 'vertical') c.tirV = true;
    } else if (G.estPoussee(slug, cat)) {
      if (sens === 'horizontal') c.pousH = true;
      if (sens === 'vertical') c.pousV = true;
    }
    var ischio = contient(prim, 'ischio_jambiers'), quad = contient(prim, 'quadriceps');
    if (ischio || (!quad && prim.some(function (m) { return contient(SOUS_CHAINE, m); }))) c.post = true;
    else if (quad) c.quad = true;
    return c;
  }

  // ── PR 6 des mots — LES DATES DES SEMAINES D'ENTRAÎNEMENT ─────────────────────────────────────────────────────────
  // « Tes 12 dernières semaines » compte des semaines NON NULLES (`prep.semaines`) : avec une pause, elles couvrent plus que 12 semaines
  // du calendrier. Le texte dit donc ses DATES : du lundi de la plus ancienne au dimanche de la plus récente, plafonné à `jour` (J).
  // La plage montre un trou sans le commenter (VOIX principe 5 : aucune phrase sur une pause). `ws` : les semaines, la plus récente d'abord.
  function plageDesSemaines(ws, jour) {
    if (!ws || !ws.length) return null;
    var debut = ws[ws.length - 1].lundi, dim = ws[0].lundi;
    var d = new Date(Date.UTC(+dim.slice(0, 4), +dim.slice(5, 7) - 1, +dim.slice(8, 10) + 6));
    var fin = cleDeJour(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    if (jour && jour < fin) fin = String(jour).slice(0, 10);
    return { debut: debut, fin: fin };
  }
  function quandDesSemaines(ws, jour) {
    var p = plageDesSemaines(ws, jour);
    return p ? Modele().libelleDePeriode({ genre: 'fenetre', debut: p.debut, fin: p.fin }, jour || null) : '';
  }

  // ── La préparation : les semaines non nulles et ce que chacune contient ─────────────────────────────────────────
  // Une séance compte si elle a au moins une série de musculation (`Semaine.estSeanceDeMusculation`) : une marche seule
  // ne fait pas une semaine d'entraînement. Les séries comptées sont les séries de travail qui portent du volume.
  function preparer(e) {
    var cat = e.catalogue || {}, S = Semaine(), M = Modele();
    var parSeance = {};
    liste(e.series).forEach(function (s) {
      if (s && s.session_id) (parSeance[s.session_id] || (parSeance[s.session_id] = [])).push(s);
    });
    var jourMax = e.jour || null;
    var lundiMax = jourMax ? lundiDe(jourMax) : null;
    var semaines = {};
    liste(e.seances).forEach(function (s) {
      if (!s || !s.id || !s.debut) return;
      var series = parSeance[s.id] || [];
      if (!S.estSeanceDeMusculation(series, cat)) return;
      var lundi = lundiDe(s.debut);
      if (!lundi || (lundiMax && lundi > lundiMax)) return;
      var w = semaines[lundi] || (semaines[lundi] = { lundi: lundi, seances: [], comptes: { tirH: 0, pousH: 0, tirV: 0, pousV: 0, post: 0, quad: 0 },
                                                      series: [], parSlug: {}, joursSet: {}, complete: lundiMax ? lundi < lundiMax : true });
      var jourCivil = cleDeJour(dateDe(s.debut));
      w.joursSet[jourCivil] = true;
      var travail = series.filter(function (x) { return S.estSerieDeMusculation(x, cat[x.exercise_slug]); });
      var slugs = {};
      travail.forEach(function (x) {
        var c = classesDe(x.exercise_slug, cat);
        Object.keys(c).forEach(function (k) { w.comptes[k] += 1; });
        w.parSlug[x.exercise_slug] = (w.parSlug[x.exercise_slug] || 0) + 1;
        slugs[x.exercise_slug] = true;
      });
      w.series = w.series.concat(travail);
      // 188-2 : l'ordre des exercices dans la séance (par le rang de leur première série de travail), le nombre de séries de
      // travail, la durée réelle et si la séance tombe dans une période allégée (ni comptée ni jugée).
      var rangs = {}, ordreDes = [];
      travail.forEach(function (x, j) {
        var r = typeof x.rang === 'number' ? x.rang : j;
        if (!(x.exercise_slug in rangs) || r < rangs[x.exercise_slug]) rangs[x.exercise_slug] = r;
      });
      ordreDes = Object.keys(rangs).sort(function (a, b) { return rangs[a] - rangs[b] || (a < b ? -1 : 1); });
      var seance = { id: s.id, debut: s.debut, fin: s.fin || null, ms: s.fin ? Modele().dureeDeSeanceMs(s.debut, s.fin, s.gestes) : null, statut: s.statut || null, routine_id: s.routine_id || null, routine_tenue: Modele().routineTenue(s), lundi: lundi, jour: jourCivil, slugs: slugs,
                     gestes: liste(s.gestes).filter(function (g) { return g && /^(raccourci|machine_prise|remplacement|ajout_serie|retrait)$/.test(g.geste); }), series: series, nTravail: travail.length, prevu: liste(s.prevu), ordre: ordreDes,
                     allegee: s.decharge === true || Moteur().dansPeriodes(e.periodesAllegees, jourCivil),
                     // Second lot de la reprise (23/12/2026) : le coach a retiré des séries à cette séance (`reprise_series`).
                     reprise: liste(s.gestes).some(function (g) { return g && g.geste === 'reprise_series'; }) };
      w.seances.push(seance);
    });
    // `volumeParMuscle` lit le catalogue en LISTE de fiches portant leur `slug` : dressée une fois.
    var fiches = Object.keys(cat).map(function (k2) { return Object.assign({ slug: k2 }, cat[k2]); });
    var nz = Object.keys(semaines).sort().reverse().map(function (k) {
      var w = semaines[k];
      w.jours = Object.keys(w.joursSet).length;
      w.volume = {};
      S.volumeParMuscle(w.series, fiches).forEach(function (v) { w.volume[v.muscle] = v.series; });
      return w;
    });
    return { e: e, cat: cat, semaines: nz, M: M };
  }

  // La fenêtre qui commence à la k-ième semaine non nulle (0 = la plus récente) : jusqu'à 12 semaines, valide à partir de
  // 4 semaines et 12 séances. `apres` (un lundi) : les semaines antérieures ou égales sont écartées — une carte acceptée
  // repart de zéro (voir `habitudeDe`).
  function fenetreA(prep, k) {
    var ws = prep.semaines.slice(k, k + SEMAINES_FENETRE);
    var n = ws.reduce(function (t, w) { return t + w.seances.length; }, 0);
    var c = { tirH: 0, pousH: 0, tirV: 0, pousV: 0, post: 0, quad: 0 };
    ws.forEach(function (w) { Object.keys(c).forEach(function (x) { c[x] += w.comptes[x]; }); });
    return { semaines: ws, nbSeances: n, comptes: c, valide: ws.length >= SEMAINES_MIN && n >= SEANCES_MIN };
  }

  // L'écart d'un rapport dans la fenêtre k : sous le seuil, avec de quoi comparer (un côté opposé non nul).
  function ecartDeRapport(prep, r, k) {
    var f = fenetreA(prep, k);
    if (!f.valide) return null;
    var a = f.comptes[r.a], b = f.comptes[r.b];
    if (!(b > 0)) return null;
    return { a: a, b: b, ratio: a / b, ecart: a / b < r.seuil, fenetre: f };
  }

  // Un muscle principal à 0 série sur les 4 dernières semaines non nulles de la fenêtre k.
  function ecartDeZero(prep, muscle, k) {
    var f = fenetreA(prep, k);
    if (!f.valide) return null;
    var ws = prep.semaines.slice(k, k + SEMAINES_ZERO);
    if (ws.length < SEMAINES_ZERO) return null;
    var zero = ws.every(function (w) { return !(w.volume[muscle] > 0); });
    return { ecart: zero, fenetre: f };
  }

  // ── Les priorités : séries par semaine de chaque priorité, et le couché pour comparer ───────────────────────────
  function barreDe(slug, cat) {
    var G = Generateur();
    return G.familleDeBarre ? G.familleDeBarre(slug, cat) : null;
  }
  function mouvementsSuivis(prep) {
    var M = Modele(), barres = M.BARRES.slice();
    return { barres: barres, tractions: ['tractions'].concat(M.freresDe(prep.cat, 'tractions')) };
  }
  // Séries (de la fenêtre k) par mouvement suivi : les quatre barres (la barre et ses variantes à la barre) et les tractions.
  function seriesParMouvement(prep, k) {
    var f = fenetreA(prep, k), suivis = mouvementsSuivis(prep), sortie = {}, cat = prep.cat;
    suivis.barres.forEach(function (b) { sortie[b] = 0; });
    sortie.tractions = 0;
    f.semaines.forEach(function (w) {
      Object.keys(w.parSlug).forEach(function (slug) {
        var b = barreDe(slug, cat);
        if (b) sortie[b] += w.parSlug[slug];
        if (suivis.tractions.indexOf(slug) >= 0) sortie.tractions += w.parSlug[slug];
      });
    });
    return { f: f, parMouvement: sortie, semaines: f.semaines.length };
  }
  function seriesParZone(prep, k, zone) {
    var f = fenetreA(prep, k), t = 0, z = Semaine().ZONES.filter(function (x) { return x.cle === zone; })[0];
    if (!z) return null;
    f.semaines.forEach(function (w) { z.muscles.forEach(function (m) { t += w.volume[m] || 0; }); });
    return t;
  }
  // Les priorités à la traîne dans la fenêtre k : un exercice prioritaire (barre ou tractions) à moins de la moitié des
  // séries du mouvement le plus travaillé. Rend `null` sans fenêtre valide ni priorité d'exercice.
  function prioritesATraine(prep, k) {
    var prio = liste(prep.e.priorites);
    var sm = seriesParMouvement(prep, k);
    if (!sm.f.valide || !sm.semaines) return null;
    var exercices = prio.filter(function (c) { return c === 'tractions' || contient(Modele().BARRES, c); });
    if (!exercices.length) return null;
    var plus = Object.keys(sm.parMouvement).reduce(function (m, c) { return sm.parMouvement[c] > sm.parMouvement[m] ? c : m; }, Object.keys(sm.parMouvement)[0]);
    var traine = exercices.filter(function (c) {
      return c !== plus && sm.parMouvement[plus] > 0 && sm.parMouvement[c] < PART_PRIORITE * sm.parMouvement[plus];
    });
    return { sm: sm, exercices: exercices, plus: plus, traine: traine };
  }

  // ── L'habitude : l'écart tenu sur N des 8 dernières semaines non nulles ────────────────────────────────────────
  // Pour chacune des 8 dernières semaines non nulles (k = 0 à 7), la carte est évaluée avec SA fenêtre (les 12 semaines non
  // nulles qui finissent là). `apres` : le lundi de la dernière réponse « oui » (carte acceptée, ou périmée par une autre) —
  // les semaines qui ne sont pas strictement après sont écartées : la carte repart de zéro.
  function habitudeDe(prep, evaluer, apres) {
    var tenu = 0;
    for (var k = 0; k < SEMAINES_HABITUDE; k++) {
      var w = prep.semaines[k];
      if (!w) break;
      if (apres && w.lundi <= apres) continue;
      if (evaluer(k)) tenu++;
    }
    return { tenu: tenu, sur: SEMAINES_HABITUDE };
  }

  // ── Le silence : « Pas maintenant » ────────────────────────────────────────────────────────────────────────────
  function reponseDe(e, cle) {
    var r = e.cartes && typeof e.cartes === 'object' ? e.cartes[cle] : null;
    return r && typeof r === 'object' ? r : null;
  }
  // Le silence d'une carte, en semaines : celui du réglage, DOUBLÉ après deux « Pas maintenant » de suite (`refus` ≥ 2).
  function silenceDe(reglage, rep) {
    var base = REGLAGES[reglage].silence;
    return rep && rep.refus >= 2 ? base * 2 : base;
  }
  function enSilence(e, reglage, cle) {
    var rep = reponseDe(e, cle);
    if (!rep || rep.r !== 'non') return false;
    if (estArretee(rep, e)) return true;
    var s = semainesEntre(rep.le, e.jour);
    return s !== null && s < silenceDe(reglage, rep);
  }
  // 26/12/2026 — UNE CARTE REFUSÉE 4 FOIS SANS UN « OUI » S'ARRÊTE (`Moteur.habitudeDesGestes`), jusqu'à « Effacer » au Profil. `e` : `{ profilDesRefus, programmeRefaitLe }`.
  // `profilDesRefus` (le but et le matériel du moment, `contexteDesRefus`) est écrit avec chaque refus : le but, le matériel ou le programme changé, les refus d'avant ne valent plus.
  function contexteDesRefus(objectif, materiel) { return [objectif || '', materiel || ''].join('|'); }
  function refusEncoreValable(rep, e) {
    return !(rep.pour !== undefined && rep.pour !== e.profilDesRefus) && !(e.programmeRefaitLe && e.programmeRefaitLe > rep.le);
  }
  function estArretee(rep, e) {
    if (!rep || rep.r !== 'non' || rep.pour === undefined || !refusEncoreValable(rep, e)) return false;
    var marques = [];
    for (var i = 0; i < rep.refus; i++) marques.push('-');
    return Moteur().habitudeDesGestes(marques) === 'jamais';
  }
  function cartesArretees(e) {
    return Object.keys(e.cartes || {}).filter(function (cle) { return estArretee(reponseDe(e, cle), e); }).sort();
  }
  // La valeur à écrire dans `profiles.cartes_semaine[cle]` pour une réponse. « Pas maintenant » de suite : `refus` monte ;
  // un « oui » le remet à zéro. Pur : rend la nouvelle réponse, l'appelant écrit (par la file, comme `marche_reponses`). `e` : voir `estArretee` (sans lui, le refus ne
  // peut pas arrêter la carte).
  function reponse(cartes, cle, r, jour, e) {
    var avant = cartes && typeof cartes === 'object' ? cartes[cle] : null;
    if (r !== 'non') return { r: 'oui', le: jour, refus: 0 };
    var suite = avant && avant.r === 'non' && refusEncoreValable(avant, e || { profilDesRefus: avant.pour });
    var rep = { r: 'non', le: jour, refus: suite ? Math.max(1, Number(avant.refus) || 1) + 1 : 1 };
    if (e) rep.pour = e.profilDesRefus;
    return rep;
  }
  // ── Le programme : ce que les routines prévoient ──────────────────────────────────────────────────────────────
  function seriesDeTravailDe(exo) {
    return liste(exo && exo.series).filter(function (s) { return Modele().estTravailPrevuAvecReculs(s); }).length;
  }
  // ⚠️ CE QUE LA ROUTINE PRÉVOYAIT CE JOUR-LÀ (FAI-3 et FAI-4, 23/12/2026) : `[{ slug, n }]`, les séries de MUSCULATION de chaque exercice,
  // dans l'ordre de la routine — comptées comme celles de la séance (`Semaine.estSerieDeMusculation` : ni le tapis, ni le vélo). Écrit AVEC
  // la séance au démarrage (`sessions.prevu`) : une routine changée après ne rejuge jamais une séance passée. `null` sans routine.
  function prevuDeLaRoutine(routine, cat) {
    if (!routine) return null;
    var S = Semaine(), par = {}, ordre = [];
    liste(routine.exercices).forEach(function (x) {
      var slug = x && x.exercise_slug;
      if (!slug) return;
      var n = liste(x.series).filter(function (s) { return S.estSerieDeMusculationPrevue(s, (cat || {})[slug]); }).length;
      if (!n) return;
      if (!par[slug]) { par[slug] = { slug: slug, n: 0 }; ordre.push(par[slug]); }
      par[slug].n += n;
    });
    return ordre;
  }
  // Séries de travail PAR SEMAINE que les routines prévoient pour une classe (`tirH`…) ou un muscle (poids 1, ½, ¼).
  function prevuPourClasse(prep, cle) {
    var t = 0;
    liste(prep.e.routines).forEach(function (r) {
      liste(r.exercices).forEach(function (x) {
        if (classesDe(x.exercise_slug, prep.cat)[cle]) t += seriesDeTravailDe(x);
      });
    });
    return t;
  }
  // `routines` : facultatif, une autre liste que celle du programme (la conséquence d'un retrait, §9.27 quater).
  function prevuPourMuscle(prep, muscle, routines) {
    var lignes = [];
    liste(routines || prep.e.routines).forEach(function (r) {
      liste(r.exercices).forEach(function (x) {
        var f = prep.cat[x.exercise_slug];
        if (f) lignes.push({ exo: f, n: seriesDeTravailDe(x) });
      });
    });
    return Math.round((Semaine().sommeDesSeries(lignes)[muscle] || 0) * 100) / 100;
  }

  // ── L'exercice candidat d'un côté : le plus fait de l'historique, jamais un écarté ─────
  function candidat(prep, predicat) {
    var e = prep.e, compte = {}, dernier = {};
    liste(e.series).forEach(function (s) {
      if (!s || !s.exercise_slug) return;
      if (!Modele().estTravail(s) || !predicat(s.exercise_slug)) return;
      compte[s.exercise_slug] = (compte[s.exercise_slug] || 0) + 1;
      var seance = liste(e.seances).filter(function (x) { return x && x.id === s.session_id; })[0];
      var d = seance && seance.debut ? String(seance.debut) : '';
      if (!dernier[s.exercise_slug] || d > dernier[s.exercise_slug]) dernier[s.exercise_slug] = d;
    });
    var ecartes = liste(e.ecartes);
    var slugs = Object.keys(compte).filter(function (x) { return ecartes.indexOf(x) < 0; });
    slugs.sort(function (a, b) { return compte[b] - compte[a] || (dernier[a] < dernier[b] ? 1 : dernier[a] > dernier[b] ? -1 : 0) || (a < b ? -1 : 1); });
    return slugs[0] || null;
  }
  // ── LES CAUSES, EN FAITS (« D'où ça vient ») ───────────────────────────────────────────────────────────────────
  // `cote` : `{ predicat(slug), nomA, nomB, classeB }` — le côté qui manque, son nom, et l'autre côté.
  function causesDe(prep, cote, c, ctx) {
    var e = prep.e, causes = [];
    var f = ctx.fenetre, ids = {};
    f.semaines.forEach(function (w) { w.seances.forEach(function (s) { ids[s.id] = s; }); });
    var seances = Object.keys(ids).map(function (k) { return ids[k]; });
    var routines = liste(e.routines);
    var nom = function (slug) { return nomDe(e, slug); };
    var exoManque = function (slug) { return cote.predicat(slug); };

    // Les séances d'une routine dans la fenêtre.
    var seancesDe = function (routineId) { return seances.filter(function (s) { return s.routine_id === routineId; }); };
    // Un remplaçant déduit : un exercice du même mouvement, présent dans la séance et absent de la routine.
    var remplacantDeduit = function (s, r, slug) {
      var freres = Modele().freresDe(prep.cat, slug);
      var horsRoutine = Object.keys(s.slugs).filter(function (x) { return !liste(r.exercices).some(function (y) { return y.exercise_slug === x; }); });
      var trouves = horsRoutine.filter(function (x) { return contient(freres, x); });
      return trouves.length === 1 ? trouves[0] : null;
    };

    // (a) Ce que les routines prévoient.
    if (!e.programmeDuCoach && routines.length && c.prevu) {
      var pa = c.prevu.a, pb = c.prevu.b;
      if (c.kind === 'rapport' && (pa > 0 || pb > 0)) {
        var cible = cibleAjout(prep, cote);
        causes.push({ texte: 'Tes routines prévoient ' + nb(pa) + ' ' + Modele().pluriel(pa, 'série') + ' de ' + cote.nomA + ' pour ' + nb(pb) + ' de ' +
          cote.nomB + ' par semaine.', proposition: pa < pb * ctx.seuil || pa === 0 ? cible : null });
      } else if (c.kind === 'zero') {
        if (pa === 0) {
          causes.push({ texte: 'Aucune de tes routines ne prévoit de série ' + de(cote.nomA) + '.', proposition: cibleAjout(prep, cote) });
        } else {
          causes.push({ texte: 'Tes routines prévoient ' + nb(pa) + ' ' + Modele().pluriel(pa, 'série') + ' ' + de(cote.nomA) + ' par semaine.', proposition: null });
        }
      }
    }

    // (b) Les exercices sautés et leur place dans la séance ; (c) les gestes ; (g) les remplacements.
    var saute = [], raccourcis = [], machines = [], remplaces = [], retraits = [];
    routines.forEach(function (r) {
      var sr = seancesDe(r.id);
      if (!sr.length) return;
      var exos = liste(r.exercices);
      exos.forEach(function (x, i) {
        var slug = x.exercise_slug;
        if (!exoManque(slug)) return;
        var n = sr.length, ncsautes = 0, nRacc = 0, nMach = 0, nMachRemp = 0, nRetrait = 0;
        var remp = {};
        sr.forEach(function (s) {
          if (s.slugs[slug]) return;
          // 16/11/2026 — la cause d'une absence : UNE lecture des gestes (`gesteDeLExercice`), la même que « la routine apprend
          // de tes gestes » (§9.27 quater) ; jamais un second décompte.
          var g = gesteDeLExercice(s, slug);
          if (g && g.geste === 'raccourci') { nRacc++; return; }
          if (g && g.geste === 'machine_prise') { if (g.vers) nMachRemp++; else nMach++; return; }
          if (g && g.geste === 'remplacement') { remp[g.vers] = (remp[g.vers] || 0) + 1; return; }
          if (g && g.geste === 'retrait') { nRetrait++; return; }
          var d = s.gestes.length ? null : remplacantDeduit(s, r, slug);
          if (d) { remp[d] = (remp[d] || 0) + 1; return; }
          ncsautes++;
        });
        if (ncsautes >= FOIS_MIN && ncsautes >= PART_MIN * n) saute.push({ r: r, slug: slug, i: i, k: ncsautes, n: n, total: exos.length });
        if (nRacc >= FOIS_MIN && nRacc >= PART_MIN * n) raccourcis.push({ r: r, slug: slug, i: i, k: nRacc, n: n });
        if (nMach >= FOIS_MIN) machines.push({ r: r, slug: slug, k: nMach });
        Object.keys(remp).forEach(function (v) {
          if (remp[v] >= FOIS_MIN && !exoManque(v)) remplaces.push({ r: r, slug: slug, vers: v, k: remp[v] });
        });
        if (nRetrait >= FOIS_MIN) retraits.push({ r: r, slug: slug, k: nRetrait });
      });
    });
    var avantDe = function (r, i) { return i >= 2 && liste(r.exercices)[1] ? r.exercices[1].exercise_slug : null; };
    saute.forEach(function (s) {
      var place = s.i === s.total - 1 ? 'en dernier' : 'en ' + (s.i + 1) + 'ᵉ position';
      var avant = avantDe(s.r, s.i);
      causes.push({ texte: nom(s.slug) + ' est ' + place + ' dans « ' + s.r.nom + ' »' + (s.n > s.k ? ', tu l’as fait ' + (s.n - s.k) + ' fois.' : '.'),
        proposition: avant ? { type: 'deplacer', libelle: 'Le placer plus tôt dans « ' + s.r.nom + ' »', routine_id: s.r.id, slug: s.slug, avant: avant } : null });
    });
    raccourcis.forEach(function (s) {
      var avant = avantDe(s.r, s.i);
      causes.push({ texte: '« J’ai peu de temps » a retiré ' + nom(s.slug) + ' ' + s.k + ' fois.',
        proposition: avant ? { type: 'deplacer', libelle: 'Le placer plus tôt dans « ' + s.r.nom + ' »', routine_id: s.r.id, slug: s.slug, avant: avant } : null });
    });
    machines.forEach(function (s) {
      causes.push({ texte: '« Machine prise » : ' + s.k + ' fois sur ' + nom(s.slug) + ', sans remplaçant.',
        proposition: { type: 'remplacer', libelle: 'Un remplaçant pour ' + nom(s.slug), routine_id: s.r.id, slug: s.slug } });
    });
    remplaces.forEach(function (s) {
      causes.push({ texte: nom(s.slug) + ' a été remplacé par ' + nom(s.vers) + ' ' + s.k + ' fois.',
        proposition: { type: 'remplacer', libelle: 'Remplacer ' + nom(s.slug) + ' dans « ' + s.r.nom + ' »', routine_id: s.r.id, slug: s.slug } });
    });
    retraits.forEach(function (s) {
      causes.push({ texte: nom(s.slug) + ' a été retiré à la main ' + s.k + ' fois.', proposition: null });
    });

    // (d) La séance qui porte l'exercice en écart, quand d'autres se font plus souvent. Où il est et ce qui a été fait : jamais un compte
    // de ce qui ne l'a pas été (27/12/2026).
    var semainesOu = function (r) { return semainesFaites(seancesDe(r.id)); };
    routines.forEach(function (r) {
      var porte = liste(r.exercices).filter(function (x) { return exoManque(x.exercise_slug); });
      if (!porte.length) return;
      var nonFaites = f.semaines.length - semainesOu(r);
      if (nonFaites < FOIS_MIN || nonFaites < PART_MIN * f.semaines.length) return;
      var plusFaites = routines.filter(function (x) { return semainesOu(x) > semainesOu(r); });
      var noms = porte.slice(0, 2).map(function (x) { return nom(x.exercise_slug); });
      var propose = [];
      var ex = porte.filter(function (x) { return !!ajoutPropose(prep, x.exercise_slug); })[0];
      var ajout = ex ? ajoutPropose(prep, ex.exercise_slug) : null;
      if (ajout) {
        propose.push(propositionAjouter(ajout));
        propose.push({ type: 'fusionner', libelle: 'Fusionner ' + ajout.nomRoutine + ' et ' + r.nom, routine_id: ajout.routine_id, autre_id: r.id });
      }
      causes.push({ texte: Modele().enumerer(noms) + ' ' + (noms.length > 1 ? 'sont' : 'est') + ' dans ' + entreGuillemets(r) + '.' +
        (plusFaites.length && plusFaites.length <= ROUTINES_DITES ? ' Tu as fait plus souvent ' + Modele().enumerer(plusFaites.map(entreGuillemets)) + '.' : ''),
        proposition: propose[0] || null, autres: propose.slice(1) });
    });

    // (f) Des séries ajoutées en séance d'un côté plus que de l'autre.
    var ajA = 0, ajB = 0;
    seances.forEach(function (s) {
      s.gestes.forEach(function (g) {
        if (!g || g.geste !== 'ajout_serie') return;
        if (cote.predicat(g.slug)) ajA += g.n || 1;
        else if (cote.predicatB && cote.predicatB(g.slug)) ajB += g.n || 1;
      });
    });
    if (cote.predicatB && ajB >= FOIS_MIN && ajB > ajA) {
      causes.push({ texte: 'En séance, tu as ajouté ' + ajB + ' ' + Modele().pluriel(ajB, 'série') + ' de ' + cote.nomB + ' et ' + ajA + ' de ' + cote.nomA + '.', proposition: null });
    }
    return causes;
  }

  var ROUTINES_DITES = 3;   // au-delà, une phrase ne nomme plus chaque séance
  function entreGuillemets(r) { return '«\u00a0' + r.nom + '\u00a0»'; }
  function semainesFaites(ss) {
    var v = {};
    ss.forEach(function (s) { v[s.lundi] = true; });
    return Object.keys(v).length;
  }

  // ── 224 — L'AJOUT PAR UNE CARTE : LA ROUTINE, LA PLACE, LES SÉRIES ET LEURS REPS (MOTEUR §9.27, amendé 224) ─────────────────
  // UNE fonction (`ajoutPropose`), lue par les trois chemins qui ajoutent un exercice : la carte d'un côté qui manque
  // (`cibleAjout`), la cause « séance non faite » et le 2ᵉ jour de la fréquence (`ajoutPourFrequence`). L'écriture
  // (`Routines.ajoutDExercice`) relit la même place (`Routines.placeDAjout`) : le texte de la carte dit ce qui sera écrit.
  var SERIES_D_AJOUT = 2;   // « commencer petit » : 2 séries de travail — une convention de coachs, pas une règle prouvée ; la charge reste au moteur

  // Le côté d'un exercice : `bas` s'il travaille (en principal) un muscle des jambes, `haut` si ses principaux sont ailleurs,
  // `null` sans muscle principal ou pour le tronc seul (il va dans l'un comme dans l'autre).
  function coteDeLexercice(fiche) {
    var prim = liste(fiche && fiche.muscles_primaires), S = Semaine();
    if (!prim.length) return null;
    var zones = prim.map(function (m) { var z = S.zoneDuMuscle(m); return z ? z.cle : null; });
    if (prim.some(function (m) { var z = S.zoneDuMuscle(m); return z && z.etage === 'bas'; })) return 'bas';
    return zones.every(function (z) { return z === 'tronc'; }) ? null : 'haut';
  }
  // Les reps visées d'un nouvel exercice : la médiane des reps de ses séries de travail dans sa DERNIÈRE séance où il en a. Aucune
  // rep dans l'historique : `null` (aucune carte « ajouter » n'écrit une ligne sans reps).
  function repsHabituelles(prep, slug) { return repsDeLaDerniereFois(prep.e, slug); }
  // `e` : `{ seances, series }`, tout l'historique. Lue aussi par la création de programme (`Generateur.completer`), pour un exercice que les séances récentes n'ont pas.
  function repsDeLaDerniereFois(e, slug) {
    var M = Modele(), dernier = null, debuts = {}, parSeance = {};
    liste(e.seances).forEach(function (x) { if (x && x.id) debuts[x.id] = x.debut ? String(x.debut) : ''; });
    liste(e.series).forEach(function (x) {
      if (!x || x.exercise_slug !== slug || !M.estTravail(x) || !(Number(x.reps) >= 1)) return;
      (parSeance[x.session_id] || (parSeance[x.session_id] = [])).push(Number(x.reps));
    });
    Object.keys(parSeance).forEach(function (id) {
      if (dernier === null || (debuts[id] || '') > (debuts[dernier] || '')) dernier = id;
    });
    if (dernier === null) return null;
    var v = parSeance[dernier].sort(function (a, b) { return a - b; });
    var m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
    return Math.max(1, Math.round(m));
  }
  // Les séances de la fenêtre préparée (pour la fréquence d'une routine).
  function seancesDePrep(prep) {
    var out = [];
    liste(prep.semaines).forEach(function (w) { w.seances.forEach(function (x) { out.push(x); }); });
    return out;
  }
  // La durée ajoutée par un ajout (décision 165, 09/12/2026) : l'estimation de la routine AVEC l'exercice, telle que `Routines.ajoutDExercice`
  // l'écrirait (2 séries, ses reps, sa place), moins celle d'avant — la MÊME fonction que la durée de la routine (`Moteur.dureeEstimee`
  // sur `Moteur.structureDeRoutine`). `null` quand l'estimation n'est pas fiable : une routine vide, un exercice sans fiche au
  // catalogue, une ligne au temps dont la mesure ne dit pas le temps (la durée serait ignorée). On n'invente jamais un « +N min ».
  function dureeDeLAjout(r, slug, reps, cat) {
    var M = Moteur(), exercices = liste(r.exercices);
    if (!exercices.length || !cat[slug]) return null;
    for (var i = 0; i < exercices.length; i++) if (!exercices[i] || !cat[exercices[i].exercise_slug]) return null;
    var apres = Routines().ajoutDExercice(r, slug, SERIES_D_AJOUT, { reps: reps, cat: cat });
    if (!apres) return null;
    // Une durée cible encore au vocabulaire de la base (`duree_cible_s`, jamais passée par `enSaisie`) n'est pas lue par la structure.
    var brute = exercices.some(function (x) { return liste(x.series).some(function (t) { return !!t && t.duree_cible_s > 0 && !(t.duree_s > 0); }); });
    if (brute) return null;
    var avantS = M.structureDeRoutine(exercices, cat), apresS = M.structureDeRoutine(apres, cat);
    var ignoree = function (e) { return e.duree > 0 && M.dureeEstimee([e]) === M.dureeEstimee([Object.assign({}, e, { duree: 0 })]); };
    if (avantS.some(ignoree) || apresS.some(ignoree)) return null;
    var delta = M.dureeEstimee(apresS) - M.dureeEstimee(avantS);
    return delta > 0 ? { ajoute_s: delta, apres_s: M.dureeEstimee(apresS) } : null;
  }
  // LA ROUTINE (règle 1, amendée le 09/12/2026, décision 165) : parmi celles qui n'ont pas l'exercice NI un de ses frères (le même
  // `mouvement` : jamais un squat de plus dans une séance qui a déjà du squat, `Modele.freresDe`), du bon côté (jamais un exercice du
  // haut dans une routine sans exercice du haut, et inversement) ; celle qui travaille déjà un de ses muscles principaux d'abord ;
  // à égalité, la plus fréquentée ; à égalité encore, la plus COURTE une fois l'ajout fait (`dureeDeLAjout`, seulement si toutes les
  // routines à égalité ont une estimation fiable) ; sinon la première de la liste. Le « +N min » (`a.minutes`) est celui de la routine
  // choisie, `null` si l'estimation n'est pas fiable. `portent(r)` : en plus, les routines qui portent déjà le mouvement (la fréquence)
  // sont écartées. Aucune routine du bon côté, ou aucune rep connue : `null`.
  // `pour` (27/12/2026, la séance qu'on ne fait jamais) : `{ routines, reps }`, les seules routines possibles et les reps de la ligne quand
  // l'exercice n'a jamais été fait. Une séance du bon côté d'abord ; aucune n'est faite : celles qui le sont. Une séance est d'un côté quand la moitié
  // au moins de ses exercices l'est : une presse déjà ajoutée au haut n'en fait pas une séance du bas (l'ajout suivant irait toujours au même endroit).
  function ajoutPropose(prep, slug, portent, pour) {
    var e = prep.e, cat = prep.cat, fiche = slug ? cat[slug] : null;
    if (!fiche) return null;
    var cote = coteDeLexercice(fiche), prim = liste(fiche.muscles_primaires);
    if (prim.some(function (m) { return liste(e.sansAjout).indexOf(m) >= 0; })) return null;   // retiré exprès (« Mon sport d'abord ») : on ne propose pas de le remettre
    var reps = repsHabituelles(prep, slug);
    if (reps === null && pour) reps = pour.reps;
    if (reps === null) return null;
    var seances = seancesDePrep(prep);
    var freres = {};
    Modele().freresDe(cat, slug).forEach(function (sl) { freres[sl] = true; });
    var candidates = liste(pour ? pour.routines : e.routines).filter(function (r) {
      if (liste(r.exercices).some(function (y) { return y.exercise_slug === slug || freres[y.exercise_slug] === true; })) return false;
      if (portent && portent(r)) return false;
      return true;
    });
    var duBonCote = candidates.filter(function (r) {
      if (cote === null) return true;
      var cotes = liste(r.exercices).map(function (y) { return coteDeLexercice(cat[y.exercise_slug]); }).filter(Boolean);
      var n = cotes.filter(function (c) { return c === cote; }).length;
      return n > 0 && (!pour || n * 2 >= cotes.length);
    });
    if (!pour || duBonCote.length) candidates = duBonCote;
    if (!candidates.length) return null;
    var famille = function (r) {
      return liste(r.exercices).some(function (y) {
        var g = cat[y.exercise_slug];
        return !!g && liste(g.muscles_primaires).some(function (m) { return prim.indexOf(m) >= 0; });
      }) ? 1 : 0;
    };
    var f = function (r) { return semainesFaites(seances.filter(function (s) { return s.routine_id === r.id; })); };
    var rangees = candidates.map(function (r, i) { return { r: r, i: i, fam: famille(r), f: f(r), d: dureeDeLAjout(r, slug, reps, cat) }; })
      .sort(function (a, b) { return b.fam - a.fam || b.f - a.f || a.i - b.i; });
    var egales = rangees.filter(function (x) { return x.fam === rangees[0].fam && x.f === rangees[0].f; });
    var choix = rangees[0];
    if (egales.length > 1 && egales.every(function (x) { return x.d !== null; })) {
      choix = egales.slice().sort(function (a, b) { return a.d.apres_s - b.d.apres_s || a.i - b.i; })[0];
    }
    var choisie = choix.r;
    var place = Routines().placeDAjout(choisie, slug, cat);
    var a = { routine_id: choisie.id, nomRoutine: choisie.nom, slug: slug, series: SERIES_D_AJOUT, reps: reps, apres: place.apres, avant: place.avant,
              minutes: choix.d ? Math.max(1, Math.round(choix.d.ajoute_s / 60)) : null };
    a.libelle = libelleDAjout(prep, a);
    a.demande = demandeDAjout(prep, a);
    return a;
  }
  // Ce que le geste fera, dit avant le geste (voix du coach, I26) : l'exercice, ses séries et ses reps, la routine, la place.
  function lieuDAjout(nom, a) { return a.apres ? ', après ' + nom(a.apres) : (a.avant ? ', avant ' + nom(a.avant) : ', en dernier'); }
  function libelleDAjout(prep, a) {
    var nom = function (sl) { return nomDe(prep.e, sl); };
    // 09/12/2026 (décision 165) : le temps que l'ajout met à la routine choisie, par le formateur unique ; rien sans estimation fiable.
    var duree = a.minutes ? ' (+' + Modele().dureeEnMinutes(a.minutes) + ')' : '';
    return 'Ajouter ' + nom(a.slug) + ', ' + a.series + ' × ' + a.reps + ', à « ' + a.nomRoutine + ' »' + lieuDAjout(nom, a) + duree + '.';
  }
  // La même chose, demandée par le coach au-dessus du bouton « Ajouter » (« Mon parcours », 26/12/2026).
  function demandeDAjout(prep, a) {
    var nom = function (sl) { return nomDe(prep.e, sl); };
    return 'J’ajoute ' + nom(a.slug) + ', ' + a.series + ' × ' + a.reps + ', à «\u00a0' + a.nomRoutine + '\u00a0»' + lieuDAjout(nom, a) + '\u00a0?' +
      (a.minutes ? ' ' + Modele().dureeEnMinutes(a.minutes) + ' de plus.' : '');
  }
  // Le « Fait : … » dit la même chose, au présent (`catalogue` : le catalogue indexé par slug).
  function faitDAjout(catalogue, a) {
    var nom = function (sl) { return Modele().nommer(catalogue, sl); };
    return 'Fait : ' + nom(a.slug) + ', ' + a.series + ' × ' + a.reps + ', est dans « ' + a.nomRoutine + ' »' + lieuDAjout(nom, a) + '.';
  }
  // Une proposition `ajouter` complète, dans la forme que les cartes et l'écriture lisent.
  function propositionAjouter(a) {
    return { type: 'ajouter', libelle: a.libelle, demande: a.demande, routine_id: a.routine_id, nomRoutine: a.nomRoutine, slug: a.slug, series: a.series,
             reps: a.reps, apres: a.apres, avant: a.avant, minutes: a.minutes };
  }

  // La proposition « ajouter » du côté qui manque : l'exercice le plus fait de ce côté, dans la routine choisie par `ajoutPropose`.
  // `null` sans candidat, sans routine du bon côté ou sans reps connues.
  function cibleAjout(prep, cote) {
    var slug = candidat(prep, cote.predicat);
    if (!slug) return null;
    var a = ajoutPropose(prep, slug);
    return a ? propositionAjouter(a) : null;
  }

  // ── « Je corrige » : seulement si la correction corrige (27/11/2026, MOTEUR §9.27) ─────────────────────────────────
  // UNE fonction. `refait` : les routines que « Je corrige » produirait (`e.refait`, à la demande, jamais écrites) ; une ligne porte
  // `series` (un nombre, ou la liste des séries d'une routine) et `reculs`. Le rapport se lit comme la carte (`classesDe`, le seuil du
  // rapport), avec `MARGE_DU_COACH` : `(a − marge) / b < seuil` est « sous ». Rien de refait, ou un rapport inconnu : on ne promet pas.
  function seriesDeLaLigne(x) {
    if (Array.isArray(x && x.series)) return seriesDeTravailDe(x);
    return racine.THModele.seriesDeLaLigne(x);
  }
  // Un programme calculé à la demande (`refait` : celui de « Je corrige » ; `neuf` : celui que le coach bâtirait de zéro), une fois par analyse ; `null` sans réponse.
  function programmeALaDemande(prep, cle) {
    var lus = prep.programmes || (prep.programmes = {});
    if (lus[cle] === undefined) {
      var brut = null;
      try { brut = typeof prep.e[cle] === 'function' ? prep.e[cle]() : prep.e[cle]; } catch (err) { brut = null; }
      lus[cle] = Array.isArray(brut) && brut.length ? brut : null;
    }
    return lus[cle];
  }
  function correctionCorrige(prep, r) {
    var refait = r ? programmeALaDemande(prep, 'refait') : null;
    return !!refait && !rapportSousLaMarche(refait, prep.cat, r);
  }
  function sertLeMuscle(prep, programme, muscle) {
    return liste(programme).some(function (rt) { return liste(rt && rt.exercices).some(function (x) {
      return liste((prep.cat[x.exercise_slug] || {}).muscles_primaires).indexOf(muscle) >= 0 && seriesDeLaLigne(x) > 0;
    }); });
  }
  // Un muscle à zéro que le coach laisserait encore à zéro aujourd'hui (but, temps, matériel, renfort) : son choix, pas un manque de la personne. Sans programme neuf à lire, on ne sait
  // pas : la carte parle. Un exercice qu'elle a retiré elle-même n'est pas concerné, le programme neuf le contient.
  function zeroVouluParLeCoach(prep, c) {
    var neuf = c.kind === 'zero' && c.coach ? programmeALaDemande(prep, 'neuf') : null;
    return !!neuf && !sertLeMuscle(prep, neuf, c.muscle);
  }

  // UNE lecture du rapport sur des routines (la carte « Je corrige » ET le validateur de construction, `construction.js`) :
  // `(a − marge) / b < seuil` est « sous », seulement quand le côté b existe. `routines` : des lignes `{ exercise_slug, series, reculs }`.
  function sommesDuRapport(routines, cat, r) {
    var a = 0, b = 0;
    liste(routines).forEach(function (rt) {
      liste(rt && rt.exercices).forEach(function (x) {
        var c = classesDe(x.exercise_slug, cat);
        if (c[r.a]) a += seriesDeLaLigne(x);
        if (c[r.b]) b += seriesDeLaLigne(x);
      });
    });
    return { a: a, b: b };
  }
  function rapportSousLaMarche(routines, cat, r) {
    var s = sommesDuRapport(routines, cat, r);
    // 23/12/2026 — autant de séries de chaque côté (2 et 2, une semaine courte) n'est jamais un manque : la marge ne sert qu'au côté qui en a moins.
    return s.b > 0 && s.a < s.b && (s.a - MARGE_DU_COACH) / s.b < r.seuil;
  }
  // Les rapports sous la marge d'un programme : `[{ cle, a, b, seuil, nomA, nomB }]` (a, b : les séries comptées).
  function rapportsSousLaMarche(routines, cat) {
    return RAPPORTS.filter(function (r) { return rapportSousLaMarche(routines, cat, r); }).map(function (r) {
      var s = sommesDuRapport(routines, cat, r);
      return { cle: r.cle, a: s.a, b: s.b, seuil: r.seuil, nomA: r.nomA, nomB: r.nomB };
    });
  }

  // ── Les constats et les cartes ─────────────────────────────────────────────────────────────────────────────────
  function phraseDuRapport(r, a, b) {
    if (a > 0) return '1 série de ' + r.nomA + ' pour ' + nb(b / a) + ' de ' + r.nomB + '.';
    return 'Aucune série de ' + r.nomA + ' pour ' + b + ' de ' + r.nomB + '.';
  }
  function repereDe(r) {
    return 'Repère de l’app, non démontré : viser ' + (r.repere === 'tp'
      ? 'un volume de tirage proche de celui de poussée.'
      : 'une chaîne postérieure qui ne reste pas très loin du volume des quadriceps.');
  }
  // La tendance sur l'année, quand elle existe : le rapport il y a six mois et il y a un an, sur une fenêtre valide.
  function tendanceDe(prep, r, ratioMaintenant) {
    var M = Modele();
    var lundiRef = prep.semaines[0] ? prep.semaines[0].lundi : null;
    if (!lundiRef) return null;
    var essais = [['il y a un an', 52], ['il y a six mois', 26]];
    for (var i = 0; i < essais.length; i++) {
      var cible = null;
      for (var j = 0; j < prep.semaines.length; j++) {
        if (semainesEntre(prep.semaines[j].lundi, lundiRef) >= essais[i][1]) { cible = j; break; }
      }
      if (cible === null) continue;
      var ec = ecartDeRapport(prep, r, cible);
      if (ec) return 'Sur l’année : ' + M.nombreFixe(ec.ratio, 2) + ' ' + essais[i][0] + ', ' + M.nombreFixe(ratioMaintenant, 2) + ' aujourd’hui.';
    }
    return null;
  }

  function constatDeRapport(prep, r) {
    var e = prep.e, ec = ecartDeRapport(prep, r, 0);
    if (!ec) return null;
    var c = { cle: r.cle, famille: 'equilibre', kind: 'rapport', titre: r.titre, ecart: ec.ecart, a: ec.a, b: ec.b, ratio: ec.ratio,
              seuil: r.seuil, nomA: r.nomA, nomB: r.nomB, fenetre: ec.fenetre };
    c.fait = phraseDuRapport(r, ec.a, ec.b);
    c.barre = { a: Math.round(100 * ec.a / (ec.a + ec.b)), b: 100 - Math.round(100 * ec.a / (ec.a + ec.b)) };
    c.etiquettes = { a: r.majA + ' · ' + ec.a + ' ' + Modele().pluriel(ec.a, 'série'), b: r.majB + ' · ' + ec.b + ' ' + Modele().pluriel(ec.b, 'série') };
    c.repere = repereDe(r);
    c.tendance = ec.ecart ? tendanceDe(prep, r, ec.ratio) : null;
    // Le programme du coach : le prévu et le fait. Le prévu, par semaine, sur les semaines de la fenêtre.
    var pa = prevuPourClasse(prep, r.a), pb = prevuPourClasse(prep, r.b);
    c.prevu = { a: pa, b: pb };
    if (e.programmeDuCoach && (pa + pb) > 0 && pb > 0) {
      var nsem = ec.fenetre.semaines.length;
      var prevuTotalA = pa * nsem, prevuTotalB = pb * nsem;
      c.coach = { malConstruit: pa / pb < r.seuil };
      c.fait = pa > 0
        ? 'Ton programme prévoit 1 série de ' + r.nomA + ' pour ' + nb(pb / pa) + ' de ' + r.nomB + '.'
        : 'Ton programme ne prévoit aucune série de ' + r.nomA + '.';
      if (!c.coach.malConstruit && ec.a > 0) c.fait += ' Tu en as fait 1 pour ' + nb(ec.b / ec.a) + '.';
      c.etiquettes = {
        a: r.majA + ' · ' + ec.a + ' ' + Modele().pluriel(ec.a, 'série') + ' ' + Modele().pluriel(ec.a, 'faite') + ' sur ' + prevuTotalA + ' ' + Modele().pluriel(prevuTotalA, 'prévue'),
        b: r.majB + ' · ' + ec.b + ' sur ' + prevuTotalB
      };
    }
    return c;
  }

  function constatDeZero(prep, muscle) {
    var ec = ecartDeZero(prep, muscle, 0);
    if (!ec) return null;
    var nom = libelleDuMuscle(muscle), prevu = prevuPourMuscle(prep, muscle);
    // Le programme du coach n'en prévoit pas : c'est le coach qui l'a laissé à zéro, la phrase le dit et ne reproche rien à la personne (comme `constatDeRapport`).
    var duCoach = !!prep.e.programmeDuCoach && !(prevu > 0);
    return { cle: 'zero:' + muscle, famille: 'equilibre', kind: 'zero', titre: 'Un muscle sans série', ecart: ec.ecart, muscle: muscle,
             nomA: nom, fenetre: ec.fenetre,
             coach: duCoach ? { malConstruit: true } : undefined,
             fait: duCoach ? 'Ton programme ne prévoit aucune série pour ' + Semaine().muscleAvecArticle(muscle) + '.' : '0 série pour ' + Semaine().muscleAvecArticle(muscle) + ' sur tes ' + SEMAINES_ZERO + ' dernières semaines d’entraînement (' +
               quandDesSemaines(prep.semaines.slice(0, SEMAINES_ZERO), prep.e.jour) + ').',
             repere: 'Repère de l’app, non démontré : garder des séries chaque semaine sur chaque muscle principal.',
             prevu: { a: prevu, b: 0 } };
  }

  // ── 27/12/2026 — LA SÉANCE QU'ON NE FAIT JAMAIS (delta 2026-12-27-la-seance-qu-on-ne-fait-jamais) ─────────────────────────────
  // Des muscles sans série parce que les séances du programme qui les portent n'ont pas été faites : UNE cause, UNE carte (`evitee`), au
  // lieu d'une par muscle. Le coach conseille un exercice de ces séances dans une séance faite presque chaque semaine ; un fait et un
  // conseil, jamais un compte d'absences. La cause étant connue, la carte n'attend pas l'habitude (5 semaines sur 8).
  // `zeros` : les constats `zero` en écart. Rend `null` quand aucun n'a cette cause. Sans exercice à conseiller, la carte dit le fait seul, avec l'habitude des autres.
  function constatDeLaSeanceEvitee(prep, zeros, apres) {
    var e = prep.e, cat = prep.cat, M = Modele(), S = Semaine();
    var finies = prep.semaines.filter(function (w) { return w.complete; }).slice(0, SEMAINES_ZERO);
    if (!zeros.length || finies.length < SEMAINES_ZERO) return null;
    var debut = finies[finies.length - 1].lundi, routines = liste(e.routines);
    var recentes = prep.semaines.filter(function (w) { return w.lundi >= debut; });   // les 4 semaines finies, et celle en cours
    var tenues = [];
    recentes.forEach(function (w) { tenues = tenues.concat(w.seances); });
    var semainesOu = function (r) { return semainesFaites(tenues.filter(function (x) { return x.routine_tenue === r.id; })); };
    var porte = function (r, muscle) { return liste(r.exercices).some(function (x) { return contient((cat[x.exercise_slug] || {}).muscles_primaires, muscle) && seriesDeTravailDe(x) > 0; }); };
    var evitee = function (r) { return semainesOu(r) === 0 && !!r.creee && lundiDe(r.creee) <= debut; };
    var muscles = zeros.map(function (c) { return c.muscle; }).filter(function (m) {
      var ou = routines.filter(function (r) { return porte(r, m); });
      return ou.length > 0 && ou.every(evitee) && !recentes.some(function (w) { return w.volume[m] > 0; });
    });
    if (!muscles.length) return null;
    var evitees = routines.filter(function (r) { return muscles.some(function (m) { return porte(r, m); }); });
    // Les séances faites, elles-mêmes (pas une autre « à la place ») : celles d'au moins trois semaines sur quatre, sinon les plus fréquentes.
    var fois = function (r) { return semainesFaites(tenues.filter(function (x) { return x.routine_id === r.id; })); };
    var faites = routines.filter(function (r) { return fois(r) > 0; }), plancher = Math.min(SEMAINES_ZERO - 1, Math.max.apply(null, [0].concat(faites.map(fois))));
    var choix = conseilDeLaSeanceEvitee(prep, muscles, evitees, faites.filter(function (r) { return fois(r) >= plancher; }));
    // Le muscle dit : ceux que l'exercice conseillé travaille ; l'avant et l'arrière de la cuisse sans série se disent « tes cuisses ».
    var dits = choix ? muscles.filter(function (m) { return contient(cat[choix.slug].muscles_primaires, m); }) : muscles;
    var CUISSE = ['quadriceps', 'ischio_jambiers'];
    if (CUISSE.every(function (m) { return contient(muscles, m); }) && dits.some(function (m) { return contient(CUISSE, m); })) {
      dits = ['cuisses'].concat(choix ? [] : dits.filter(function (m) { return !contient(CUISSE, m); }));
    }
    // « en 4 semaines » : quatre semaines qui se suivent, jusqu'à la semaine dernière. Après une coupure : « semaines d'entraînement ».
    var deSuite = semainesEntre(debut, finies[0].lundi) === SEMAINES_ZERO - 1 && semainesEntre(finies[0].lundi, lundiDe(e.jour)) <= 1;
    var singulier = dits.length === 1 && dits[0] !== 'cuisses' && S.estAuSingulier(dits[0]);
    var c = { cle: 'evitee', famille: 'equilibre', kind: 'evitee', titre: dits.length > 1 || dits[0] === 'cuisses' ? 'Des muscles sans série' : 'Un muscle sans série', ecart: true, muscles: muscles,
              fenetre: zeros[0].fenetre, repere: zeros[0].repere,
              fait: M.majuscule(M.enumerer(dits.map(function (m) { return m === 'cuisses' ? 'tes cuisses' : S.tonMuscle(m); }))) + (singulier ? ' n’a' : ' n’ont') +
                ' eu aucune série en ' + SEMAINES_ZERO + '\u00a0semaines' + (deSuite ? '' : ' d’entraînement') + '.' };
    c.causes = [{ texte: (e.programmeDuCoach ? 'Ton programme travaille ' : 'Tes routines travaillent ') + M.enumerer(muscles.map(S.tonMuscle)) + ' dans ' + nommerLesSeances(evitees) + '.' +
      (faites.length && faites.length <= ROUTINES_DITES ? ' Ces semaines-là, tu as fait ' + M.enumerer(faites.map(entreGuillemets)) + '.' : ''), proposition: null }];
    if (choix) {
      var p = propositionAjouter(choix);
      p.cle = 'ajouter|' + choix.routine_id + '|' + choix.slug + '|';
      p.demande = (faites.length <= ROUTINES_DITES ? 'Si tu restes sur ' + M.enumerer(faites.map(entreGuillemets)) + ', je te conseille' : 'Je te conseille') +
        ' d’ajouter ' + M.nomParle(nomDe(e, choix.slug)) + ' à «\u00a0' + choix.nomRoutine + '\u00a0».';
      p.libelle = 'Oui, l’ajouter';
      p.oui = p.libelle;
      p.precision = choix.series + '\u00a0×\u00a0' + choix.reps + (choix.minutes ? '. Environ ' + M.dureeEnMinutes(choix.minutes) + ' de plus, sans séance en plus.' : ', sans séance en plus.');
      c.propositions = [p];
      c.court = c.fait + ' ' + p.demande;
      // La cause est connue : le conseil n'attend pas l'habitude, seulement quatre semaines neuves après une réponse (ou un programme refait).
      c.habitudeOk = !(apres && debut <= apres);
    }
    c.garni = true;
    // Elle vient moins que prévu : la carte des jours d'abord (refaire le programme sur ses vrais jours). Tant que cette carte n'a pas ses six semaines,
    // le coach attend ; ensuite c'est elle qui décide (`analyser` : elle parle, il attend ; elle se tait, il parle).
    var prevu = joursPrevus(prep), jours = M.mediane(finies.map(function (w) { return w.jours; }));
    c.vientMoins = prevu !== null && jours <= prevu - (prevu <= JOURS_COURTS_MAX ? ECART_MEDIANE_COURT : ECART_MEDIANE_LONG);
    // Les autres cartes de la même cause se taisent : un rapport dont tout le côté absent est dans ces séances.
    c.rapports = RAPPORTS.filter(function (r) {
      var ou = routines.filter(function (rt) { return liste(rt.exercices).some(function (x) { return !!classesDe(x.exercise_slug, cat)[r.a]; }); });
      return ou.length > 0 && ou.every(function (rt) { return contient(evitees, rt); });
    }).map(function (r) { return r.cle; });
    return c;
  }
  // La barre EST le but : une priorité de la personne, ou la Force (`programme.barreEnPriorite`, sans volume visé par muscle). Une presse ne remplace pas
  // son squat : le coach conseille la barre elle-même, déjà faite, ou un exercice pour les autres muscles. « Les deux » vise aussi du volume : une presse y sert.
  function barresDuBut(prep) {
    var e = prep.e, cat = prep.cat, G = Generateur(), programme = Modele().specialiteDe(e.objectif).programme || {};
    return function (x) {
      return !!cat[x.exercise_slug] && (contient(e.priorites, x.exercise_slug) || (G.estBarreLourde(x.exercise_slug, cat) && ((programme.barreEnPriorite === true && !programme.volume) || contient(e.priorites, G.familleDeBarre(x.exercise_slug, cat)))));
    };
  }
  // Trois séances au plus, puis « … et 3 autres séances ».
  function nommerLesSeances(rs) {
    return Modele().enumerer(rs.length <= ROUTINES_DITES ? rs.map(entreGuillemets) : rs.slice(0, ROUTINES_DITES - 1).map(entreGuillemets).concat([(rs.length - ROUTINES_DITES + 1) + ' autres séances']));
  }
  // L'exercice conseillé : la première ligne de ces séances (la plus importante) qui travaille un muscle sans série, jamais un exercice écarté ni un
  // muscle retiré exprès. À la barre, seulement si la personne l'a déjà fait. Rend la forme de `ajoutPropose`, ou `null`.
  function conseilDeLaSeanceEvitee(prep, muscles, evitees, faites) {
    var e = prep.e, cat = prep.cat, lignes = [];
    if (!faites.length) return null;
    evitees.forEach(function (r) { liste(r.exercices).forEach(function (x) { if (cat[x.exercise_slug]) lignes.push(x); }); });
    var duBut = lignes.filter(barresDuBut(prep));
    var remplace = function (slug) {
      return !duBut.some(function (b) { return b.exercise_slug === slug; }) &&
        duBut.some(function (b) { return liste(cat[b.exercise_slug].muscles_primaires).some(function (m) { return contient(cat[slug].muscles_primaires, m); }); });
    };
    for (var i = 0; i < lignes.length; i++) {
      var x = lignes[i], slug = x.exercise_slug, f = cat[slug];
      if (!liste(f.muscles_primaires).some(function (m) { return contient(muscles, m); }) || contient(e.ecartes, slug) || !Semaine().porteDuVolume(f)) continue;
      if (remplace(slug) || (f.equipement === 'barre' && repsHabituelles(prep, slug) === null)) continue;
      var a = ajoutPropose(prep, slug, null, { routines: faites, reps: repsDeLaLigne(x) });
      if (a) return a;
    }
    return null;
  }
  // Les reps écrites sur une ligne de routine : celles de sa première série de travail, ou `null` (une série au temps, une ligne sans reps).
  function repsDeLaLigne(x) {
    var s = liste(x && x.series).filter(function (t) { return Modele().estTravailPrevuAvecReculs(t) && Number(t.reps) >= 1; })[0];
    return s ? Number(s.reps) : null;
  }

  function constatDesPriorites(prep) {
    var t = prioritesATraine(prep, 0);
    if (!t) return null;
    var e = prep.e, M = Modele();
    var nsem = t.sm.semaines;
    // Le nom d'une priorité : le catalogue pour la ligne ; le nom court des barres (squat, couché, soulevé, militaire) pour
    // la phrase et la comparaison.
    var nomLigne = function (c) { return c === 'tractions' ? 'Tractions' : nomDe(e, c); };
    var nomCourt = function (c) { return c === 'tractions' ? 'tractions' : M.NOM_DE_BARRE[c]; };
    var duMouvement = function (c) { return c === 'tractions' ? 'des tractions' : 'du ' + nomCourt(c); };
    var lignes = [];
    liste(e.priorites).forEach(function (c) {
      if (c === 'tractions' || contient(M.BARRES, c)) {
        lignes.push({ libelle: nomLigne(c), par: t.sm.parMouvement[c] / nsem, cle: c });
      } else {
        var z = Semaine().ZONES.filter(function (x) { return x.cle === c; })[0];
        var v = z ? seriesParZone(prep, 0, c) : null;
        if (z && v !== null) lignes.push({ libelle: z.libelle + ' (toutes)', par: v / nsem, cle: c });
      }
    });
    var couche = M.BARRES[1];
    var refPar = t.sm.parMouvement[t.plus] / nsem;
    var pourComparer = !contient(liste(e.priorites), couche) && t.sm.parMouvement[couche] > 0
      ? { libelle: 'Pour comparer\u00a0: ' + nomCourt(couche), par: t.sm.parMouvement[couche] / nsem } : null;
    var traine = t.traine;
    var noms = traine.map(nomCourt);
    var c = { cle: 'priorites', famille: 'equilibre', kind: 'priorites', titre: 'Tes priorités, faites ou non', ecart: traine.length > 0,
              lignes: lignes.map(function (l) { return { libelle: l.libelle, texte: nb(l.par) + ' ' + Modele().pluriel(l.par, 'série') + ' / sem.' }; }),
              fenetre: t.sm.f, traine: traine };
    if (pourComparer) c.lignes.push({ libelle: pourComparer.libelle, texte: nb(pourComparer.par) + ' ' + Modele().pluriel(pourComparer.par, 'série') + ' / sem.', gris: true });
    c.fait = traine.length
      ? 'Tu as choisi ' + Modele().enumerer(noms) + ' comme ' + Modele().pluriel(traine.length, 'priorité') + ' : ' +
        (traine.length > 1 ? 'chacune compte' : 'elle compte') + ' moins de la moitié des séries ' + duMouvement(t.plus) + ' (' +
        nb(refPar) + ' par semaine).'
      : '';
    c.repere = '';
    return c;
  }

  // Les causes et les propositions d'un constat en écart.
  function garnir(prep, c) {
    if (c.garni) return c;      // 188-2 : les causes et propositions viennent avec la mesure
    var e = prep.e, cat = prep.cat;
    var ctx = { fenetre: c.fenetre, seuil: c.seuil || 1 };
    var cote = null;
    if (c.kind === 'rapport') {
      var r = RAPPORTS.filter(function (x) { return x.cle === c.cle; })[0];
      cote = { predicat: function (slug) { return !!classesDe(slug, cat)[r.a]; }, predicatB: function (slug) { return !!classesDe(slug, cat)[r.b]; },
               nomA: r.nomA, nomB: r.nomB };
    } else if (c.kind === 'zero') {
      cote = { predicat: function (slug) {
        var f = cat[slug];
        return !!f && liste(f.muscles_primaires).indexOf(c.muscle) >= 0;
      }, nomA: c.nomA, nomB: '' };
    }
    var causes = [];
    var props = [];
    if (c.kind === 'priorites') {
      c.traine.forEach(function (cle) {
        var routine = liste(e.routines).filter(function (r) {
          return liste(r.exercices).some(function (y) { return barreDe(y.exercise_slug, cat) === cle || (cle === 'tractions' && y.exercise_slug === 'tractions'); });
        })[0];
        var exo = routine ? liste(routine.exercices).filter(function (y) { return barreDe(y.exercise_slug, cat) === cle || (cle === 'tractions' && y.exercise_slug === 'tractions'); })[0] : null;
        if (!exo) return;
        var fiche = cat[exo.exercise_slug];
        var zones = Semaine();
        var prioM = liste(fiche && fiche.muscles_primaires).filter(function (m) {
          var z = zones.zoneDuMuscle(m);
          return (z && contient(e.priorites, z.cle)) || contient(e.priorites, cle);
        });
        // MOTEUR §14.6 : la place pour une série de plus, la règle existante (`Moteur.placePourExercice`), lue telle quelle.
        var volume = typeof e.volume === 'function' ? e.volume() : e.volume;
        var place = volume ? Moteur().placePourExercice(volume, fiche ? fiche.muscles_primaires : null, prioM) : false;
        if (!place) return;
        props.push({ type: 'serie', cle: 'serie|' + routine.id + '|' + exo.exercise_slug, libelle: 'Ajouter une série de ' + minuscule(nomDe(e, exo.exercise_slug)) + ' à ta routine ?',
                     routine_id: routine.id, slug: exo.exercise_slug, question: true });
      });
      c.causes = [];
      c.propositions = props;
      return c;
    }
    causes = causesDe(prep, cote, c, ctx);
    // Le programme du coach, sous le seuil de lui-même ou sans série pour un muscle : corriger, seulement si le programme refait corrige.
    var rapport = RAPPORTS.filter(function (x) { return x.cle === c.cle; })[0];
    if (e.programmeDuCoach && c.coach && c.coach.malConstruit &&
        (c.kind === 'zero' ? sertLeMuscle(prep, programmeALaDemande(prep, 'refait'), c.muscle) : correctionCorrige(prep, rapport))) {
      props.push({ type: 'corriger', cle: 'corriger', libelle: 'Je corrige ton programme ?', question: true, refait: true });
    }
    causes.forEach(function (x) {
      [x.proposition].concat(x.autres || []).forEach(function (p) {
        if (!p) return;
        var cle = p.type + '|' + (p.routine_id || '') + '|' + (p.slug || '') + '|' + (p.autre_id || '');
        p.cle = cle;
        if (props.some(function (q) { return q.cle === cle; })) return;
        props.push(p);
      });
    });
    c.causes = causes.map(function (x) { return { texte: x.texte, proposition: x.proposition ? x.proposition.cle || null : null }; });
    c.propositions = props.slice(0, 3);
    return c;
  }

  // ══ 188-2 — LES JOURS, LE TEMPS, LA FRÉQUENCE, L'ORDRE ═════════════════════════════════════════════════════════
  //
  // Les mêmes règles que les équilibres : un fait, jamais un reproche ; une HABITUDE (jamais un accident) ; les semaines à
  // zéro et la semaine en cours (pas finie) exclues ; la structure vient de la routine et peut bouger en plus ou en moins ;
  // chaque carte a ses causes en faits et sa proposition, qui passe par le chemin existant (générateur pré-rempli, Profil,
  // éditeur de routine). Rien ne s'écrit ici.

  // Les 8 dernières semaines non nulles ET FINIES (la semaine en cours n'est pas une semaine entière), sans celles qu'une
  // carte acceptée a fait repartir de zéro (`apres`, un lundi).
  function huitSemaines(prep, apres) {
    return prep.semaines.filter(function (w) { return w.complete && (!apres || w.lundi > apres); }).slice(0, SEMAINES_HABITUDE);
  }
  function apresDe(e, cle) {
    var rep = reponseDe(e, cle);
    var apres = rep && rep.r === 'oui' ? lundiDe(rep.le) : null;
    var refait = e.programmeRefaitLe ? lundiDe(e.programmeRefaitLe) : null;
    if (refait && (!apres || refait > apres)) apres = refait;
    return apres;
  }
  function moyenne(v) { return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
  function placeDe(r, slug) {
    var i = liste(r.exercices).map(function (x) { return x.exercise_slug; }).indexOf(slug);
    return i < 0 ? null : (i + 0.5) / r.exercices.length;
  }
  // Une habitude déjà jugée : { tenu, sur } posé sur la mesure, et `habitudeOk` quand la règle porte son propre seuil.
  function habitudeDe8(semaines, evaluer) {
    var tenu = 0;
    semaines.forEach(function (w) { if (evaluer(w)) tenu++; });
    return { tenu: tenu, sur: SEMAINES_HABITUDE };
  }

  // ── Les JOURS : le prévu et le réel ──────────────────────────────────────────────────────────────────────────
  // Le prévu : le nombre de jours du programme (les jours posés sur ses routines), sinon, pour un programme du coach, son
  // nombre de séances. JAMAIS `profiles.seances_par_semaine` (20/11/2026 : comparer au nombre déclaré, c'était une alerte
  // trois semaines sur quatre) : sans jours posés ni programme du coach, la carte « Jours » se tait.
  function joursPrevus(prep) {
    var e = prep.e, routines = liste(e.routines), set = {}, any = false;
    routines.forEach(function (r) { liste(r.jours).forEach(function (j) { set[j] = true; any = true; }); });
    if (any) return Object.keys(set).length;
    if (e.programmeDuCoach && routines.length) return routines.length;
    return null;
  }
  // Les 3 dernières semaines FINIES (le calendrier, pas la liste des semaines non nulles) ont chacune au moins 1 jour et moins
  // de `prevu` jours : une semaine à zéro rompt la suite (la carte est repoussée de 3 semaines, jamais déclenchée sur un creux de vie).
  function troisSemainesSousLeProgramme(prep, prevu, apres) {
    var ref = prep.e.jour ? lundiDe(prep.e.jour) : null;
    if (!ref) return false;
    var d = dateDe(ref), parLundi = {};
    prep.semaines.forEach(function (w) { parLundi[w.lundi] = w; });
    for (var k = 1; k <= SEMAINES_DE_SUITE; k++) {
      var l = cleDeJour(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7 * k));
      var w = parLundi[l];
      if (!w || !w.complete || (apres && l <= apres) || !(w.jours >= 1) || !(w.jours < prevu)) return false;
    }
    return true;
  }
  function constatDesJours(prep, apres) {
    var e = prep.e, prevu = joursPrevus(prep);
    if (prevu === null) return null;
    var ws = huitSemaines(prep, apres);
    if (ws.length < SEMAINES_MIN_JOURS) return null;
    var jours = ws.map(function (w) { return w.jours; });
    var med = Modele().mediane(jours), moy = moyenne(jours);
    var routines = liste(e.routines);
    // La même séance de la routine, sautée : les semaines (parmi les 8) sans aucune séance de cette routine.
    var sauts = routines.map(function (r) {
      var n = ws.filter(function (w) { return !w.seances.some(function (s) { return s.routine_tenue === r.id; }); }).length;
      return { r: r, n: n };
    }).filter(function (x) { return routines.length > 1 && x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
    var sens = null, tenu = 0, parLaSeance = null;
    if (prevu <= JOURS_COURTS_MAX) {
      if (med <= prevu - ECART_MEDIANE_COURT) sens = 'moins';
      else if (med >= prevu + ECART_MEDIANE_COURT) sens = 'plus';
      if (sens === 'moins') tenu = jours.filter(function (j) { return j <= prevu - 1; }).length;
      if (sens === 'plus') tenu = jours.filter(function (j) { return j >= prevu + 1; }).length;
    } else {
      // 5 jours et plus : une rotation sans trou ne déclenche rien (une fenêtre à 85 % d'assiduité fait tomber la médiane).
      var mmax = sauts.length ? sauts[0].n : 0;
      if (mmax >= SAUTS_MIN || med <= prevu - ECART_MEDIANE_LONG) sens = 'moins';
      // FAI-9 (23/12/2026) — quand la médiane tient le programme, c'est la séance rare qui parle : la phrase dit CE fait, jamais la médiane.
      if (sens && med > prevu - ECART_MEDIANE_LONG) parLaSeance = sauts[0];
      tenu = sens ? SEMAINES_HABITUDE : 0;   // la règle porte son propre seuil : l'habitude est jugée
    }
    // Le sens « moins » ne parle qu'après 3 semaines finies de suite sous le programme (le sens « plus » ne change pas).
    if (sens === 'moins' && !troisSemainesSousLeProgramme(prep, prevu, apres)) sens = null;
    var c = { cle: 'jours', famille: 'jours', kind: 'jours', titre: 'Ta semaine prévue et ta semaine réelle', ecart: !!sens,
              prevu: prevu, reel: moy, mediane: med, sens: sens, fenetre: { semaines: ws } };
    if (!sens) return c;
    c.habitude = { tenu: tenu, sur: SEMAINES_HABITUDE };
    if (prevu > JOURS_COURTS_MAX) c.habitudeOk = true;
    // Moins de jours que prévu : au moins un jour de moins (5 prévus, une séance sautée une semaine sur deux : médiane 4,5 → 4 jours).
    var viseeBrute = sens === 'moins' ? Math.min(Math.round(med), prevu - 1) : Math.round(med);
    var visee = Generateur().bornerJours(viseeBrute);
    c.vers = visee;
    if (visee === prevu) { c.ecart = false; return c; }
    // Le chiffre dit est celui du bouton (26/12/2026) : la médiane peut valoir 1,5, et « la plupart en ont eu 2 » n'être vrai que de deux semaines sur huit.
    // Le programme est le sujet ; jamais « tu » sujet d'un écart, ni le compte des semaines manquées.
    c.fait = 'Ton programme a ' + prevu + ' ' + Modele().pluriel(prevu, 'jour') + '. ' + (parLaSeance
      ? '« ' + parLaSeance.r.nom + ' » ' + (parLaSeance.n < ws.length ? 'est dans ' + (ws.length - parLaSeance.n) : 'n’est dans aucune') + ' de tes ' + ws.length + ' dernières semaines d’entraînement.'
      : 'Sur tes ' + ws.length + ' dernières semaines d’entraînement, c’était plutôt ' + visee + '.');
    var causes = [];
    if (sens === 'moins') {
      causes.push({ texte: 'Un programme en ' + visee + ' ' + Modele().pluriel(visee, 'jour') +
        (parLaSeance ? ' répartirait son travail sur les autres séances.' : ' tiendrait sur la semaine que tu fais.'), proposition: null });
    } else {
      causes.push({ texte: 'Un programme en ' + visee + ' ' + Modele().pluriel(visee, 'jour') + ' donnerait une place aux jours que tu fais en plus.', proposition: null });
    }
    c.causes = causes.map(function (x) { return { texte: x.texte, proposition: null }; });
    c.propositions = [{ type: 'refaire_jours', cle: 'refaire_jours|' + visee, libelle: 'Refaire mon programme sur ' + visee + ' ' + Modele().pluriel(visee, 'jour'),
                        jours: visee, refait: true }];
    c.libelleRefus = 'Garder ' + prevu + ' ' + Modele().pluriel(prevu, 'jour');
    // La réponse que ce refus écrirait dit la suite : un silence plus long, ou plus de question du tout.
    var refusSuivant = reponse(e.cartes, 'jours', 'non', e.jour, e);
    c.repere = 'Je ne compte que les semaines où tu t’es entraîné. Si tu gardes ' + prevu + ' ' + Modele().pluriel(prevu, 'jour') +
      (estArretee(refusSuivant, e) ? ', je ne te le demande plus.' : ', je ne repose pas la question avant ' + silenceDe(reglageDe(e), refusSuivant) + ' semaines.');
    c.garni = true;
    return c;
  }

  // ── Le TEMPS : les séances écourtées ───────────────────────────────────────────────────────────────────────────
  // Écourtée : moins de 75 % des séries que sa routine prévoyait quand elle a commencé (`prevuDeLaRoutine`, gardé sur la séance ; une
  // séance d'avant le 23/12/2026 ne le porte pas : elle n'est pas jugée), ou « J'ai peu de temps ». Une séance plus longue
  // que prévu ne compte jamais. Les séances d'une période allégée sont écartées (ni comptées ni jugées), et celles où le coach a lui-même retiré
  // des séries pour une reprise aussi (`reprise`) : faire ce que le coach demandait n'est pas écourter.
  function ecourteeOuNon(s) {
    if (s.allegee || s.reprise) return null;
    var raccourci = s.gestes.some(function (g) { return g && g.geste === 'raccourci'; });
    if (raccourci) return true;
    var prevu = s.prevu.reduce(function (t, x) { return t + x.n; }, 0);
    if (!(prevu > 0)) return null;      // rien à comparer : ni écourtée, ni comptée
    return s.nTravail < PART_ECOURTEE * prevu;
  }
  function minutesDe(s) {
    if (s.ms === null) return null;
    var m = s.ms / 60000;
    return m >= Modele().BORNES_DE_DUREE_DE_SEANCE.min && m <= Modele().BORNES_DE_DUREE_DE_SEANCE.max ? m : null;
  }
  function constatDuTemps(prep, apres) {
    var e = prep.e, ws = huitSemaines(prep, apres);
    if (ws.length < SEMAINES_MIN) return null;
    var comptees = [], ecourtees = [];
    ws.forEach(function (w) {
      w.seances.forEach(function (s) {
        var ec = ecourteeOuNon(s);
        if (ec === null) return;
        comptees.push(s);
        if (ec) ecourtees.push(s);
      });
    });
    if (!comptees.length) return null;
    var semainesEc = {};
    ecourtees.forEach(function (s) { semainesEc[s.lundi] = true; });
    var c = { cle: 'temps', famille: 'temps', kind: 'temps', titre: 'Le temps de tes séances', ecart: false,
              fenetre: { semaines: ws }, nEcourtees: ecourtees.length, nSeances: comptees.length };
    c.habitude = { tenu: Object.keys(semainesEc).length, sur: SEMAINES_HABITUDE };
    // Au moins la moitié des séances ; le nombre de semaines suit le réglage (`parle`).
    if (!(ecourtees.length >= PART_DES_SEANCES * comptees.length)) return c;
    var durees = ecourtees.map(minutesDe).filter(function (m) { return m !== null; });
    if (durees.length < FOIS_MIN) return c;
    var propose = Math.round(Modele().mediane(durees) / ARRONDI_MINUTES) * ARRONDI_MINUTES;
    if (propose < Modele().BORNES_DE_DUREE_DE_SEANCE.min) return c;
    c.ecart = true;
    c.minutes = propose;
    c.fait = (Number(e.dureeSeanceMin) > 0 ? 'Ta durée est réglée sur ' + Number(e.dureeSeanceMin) + ' min. ' : '') +
      // « Depuis le 17 août » : une DATE, jamais « depuis 8 semaines » (R-DEPUIS).
      (ws.length ? Modele().libelleDePeriode({ genre: 'jour', debut: plageDesSemaines(ws, e.jour).debut }, e.jour || null).replace(/^le /, 'Depuis le ') + ', ' : 'Parmi tes séances, ') +
      (comptees.length >= 2 ? ecourtees.length + ' de tes ' + comptees.length + ' séances ont été écourtées.'
        : (ecourtees.length ? 'Ta séance a été écourtée.' : 'Ta séance n’a pas été écourtée.'));
    // Ce qui saute dans les séances écourtées : les exercices prévus absents, ou ramenés à moins de séries.
    var manques = {};
    ecourtees.forEach(function (s) {
      s.prevu.forEach(function (x, i) {
        var fait = s.series.filter(function (y) { return y && y.exercise_slug === x.slug && Modele().estTravail(y); }).length;
        if (fait < x.n) {
          var m = manques[x.slug] || (manques[x.slug] = { n: 0, place: 0 });
          m.n++; m.place += (i + 0.5) / s.prevu.length;
        }
      });
    });
    // Les plus sautés d'abord ; à égalité, les plus tardifs dans la séance (ce sont eux qui tombent quand le temps manque).
    var qui = Object.keys(manques).filter(function (sl) { return manques[sl].n >= FOIS_MIN; })
      .sort(function (a, b) { return manques[b].n - manques[a].n || (manques[b].place / manques[b].n) - (manques[a].place / manques[a].n) || (a < b ? -1 : 1); }).slice(0, 2);
    var causes = [];
    if (qui.length) {
      var enFin = qui.every(function (sl) { return manques[sl].place / manques[sl].n >= TIERS; });
      causes.push({ texte: (enFin ? 'Ce sont les derniers exercices qui sautent : ' : 'Ce qui saute le plus : ') +
        Modele().enumerer(qui.map(function (sl) { return nomDe(e, sl); })) + '.' });
    }
    causes.push({ texte: 'Un programme bâti pour ' + propose + ' min garderait l’essentiel, au lieu d’être coupé à la fin.' });
    c.causes = causes.map(function (x) { return { texte: x.texte, proposition: null }; });
    var declare = Number(e.dureeSeanceMin) > 0 ? Number(e.dureeSeanceMin) : null;
    c.propositions = [{ type: 'duree', cle: 'duree|' + propose, libelle: 'Régler mes séances sur ' + propose + ' min', minutes: propose }];
    c.libelleRefus = declare ? 'Garder ' + declare + ' min' : 'Garder comme ça';
    c.reperes = [
      propose + ' min : la durée réelle de tes séances écourtées. Pour tenir dedans, je ' +
        (e.sansSuperset ? 'raccourcis d’abord ' : 'groupe d’abord des exercices en supersets, puis je raccourcis ') +
        'les repos des isolations, puis je retire une série aux exercices secondaires (jamais sous 2), et seulement ensuite une isolation en double. ' +
        'Jamais une priorité ni un grand mouvement (squat, soulevé, poussée, tirage).',
      'Une séance longue ne déclenche rien ; seule une séance écourtée compte. Les décharges ne comptent pas.'
    ];
    c.repere = c.reperes.join(' ');
    c.garni = true;
    return c;
  }

  // ── La FRÉQUENCE : combien de fois par semaine chaque priorité ─────────────────────────────────────────────────
  // Une priorité d'exercice (une des quatre barres, ou les tractions) : le nombre de séances de la semaine qui la portent.
  // Les muscles prioritaires ne sont pas des mouvements : la règle porte sur des mouvements (Pelland 2026 : le sens, la force sur un
  // mouvement ; Schoenfeld 2019 : à volume égal la fréquence compte peu pour l'hypertrophie).
  function famillesDeMouvement(prep, cle) {
    var cat = prep.cat, M = Modele();
    var slugs = Object.keys(cat).filter(function (sl) {
      return cle === 'tractions' ? (sl === 'tractions' || M.freresDe(cat, 'tractions').indexOf(sl) >= 0) : barreDe(sl, cat) === cle;
    });
    return slugs;
  }
  // Une charnière plus légère que le soulevé : une chaîne postérieure polyarticulaire qui n'est pas du soulevé (RDL, hip thrust).
  function estCharniereLegere(slug, cat, soulevees) {
    if (soulevees.indexOf(slug) >= 0) return false;
    var f = cat[slug];
    if (!f || !classesDe(slug, cat).post) return false;
    return Moteur().estPolyarticulaire({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) });
  }
  function constatDeFrequence(prep, apres) {
    var e = prep.e, M = Modele(), cat = prep.cat, ws = huitSemaines(prep, apres);
    if (ws.length < SEMAINES_MIN) return null;
    var exercices = liste(e.priorites).filter(function (c) { return c === 'tractions' || contient(M.BARRES, c); });
    if (!exercices.length) return null;
    var DEAD = M.BARRES[2];
    var lignes = [], lents = [], hab = {};
    exercices.forEach(function (cle) {
      var slugs = famillesDeMouvement(prep, cle);
      var soulevees = cle === DEAD ? slugs : [];
      var parSemaine = ws.map(function (w) {
        var avec = w.seances.filter(function (s) { return slugs.some(function (sl) { return s.slugs[sl]; }); });
        var n = avec.length;
        // L'exception du soulevé : un 2ᵉ jour (sans soulevé) qui porte une charnière plus légère complète la fréquence.
        var charniere = 0;
        if (cle === DEAD) {
          charniere = w.seances.filter(function (s) {
            return !slugs.some(function (sl) { return s.slugs[sl]; }) &&
              Object.keys(s.slugs).some(function (sl) { return estCharniereLegere(sl, cat, soulevees); });
          }).length;
        }
        return { n: n, charniere: charniere, total: n + charniere };
      });
      var moy = moyenne(parSemaine.map(function (x) { return x.total; }));
      var libelle = cle === 'tractions' ? 'Tractions' : nomDe(e, cle);
      var ligne = { libelle: libelle, texte: nb(moy) + ' ' + Modele().pluriel(moy, 'fois') + ' / sem.', cle: cle };
      lignes.push(ligne);
      if (moy < SEUIL_FREQUENCE) lents.push({ cle: cle, moy: moy, parSemaine: parSemaine, slugs: slugs });
      hab[cle] = parSemaine;
    });
    var c = { cle: 'frequence', famille: 'frequence', kind: 'frequence', titre: 'Tes priorités, combien de fois par semaine',
              ecart: lents.length > 0, lignes: lignes, fenetre: { semaines: ws }, lents: lents.map(function (x) { return x.cle; }) };
    if (!c.ecart) return c;
    // L'habitude : les semaines où au moins une priorité en retard a été faite une fois ou moins.
    c.habitude = habitudeDe8(ws, function (w) {
      var i = ws.indexOf(w);
      return lents.some(function (x) { return x.parSemaine[i].total < 2; });
    });
    var nomsLents = lents.map(function (x) { return x.cle === 'tractions' ? 'tractions' : M.NOM_DE_BARRE[x.cle]; });
    var deadLent = lents.some(function (x) { return x.cle === DEAD; });
    c.fait = '';
    c.repere = 'Une revue de 2026 (Pelland) trouve un effet réel de la fréquence sur la force et faible sur l’hypertrophie ; la part due aux séries en plus et celle due à la pratique ne se séparent pas. Pour le muscle, la fréquence d’au moins deux fois par semaine reste le repère courant (Schoenfeld, 2016). ' +
      (lents.length === lignes.length && lents.length > 1 ? 'Tes ' + (lents.length === 3 ? 'trois ' : '') + 'priorités reviennent une fois ou moins.'
        : lents.length === 1 ? 'Ta priorité ' + nomsLents[0] + ' revient une fois ou moins.' : 'Tes priorités ' + Modele().enumerer(nomsLents) + ' reviennent une fois ou moins.');
    var causes = [];
    if (deadLent) {
      causes.push({ texte: 'Sur le soulevé, une fois par semaine suffit si un autre jour porte une charnière plus légère (RDL, hip thrust). Je te propose cette variante, jamais un second soulevé lourd.' });
    }
    var props = [];
    var ajouts = [];
    lents.forEach(function (x) {
      var cible = ajoutPourFrequence(prep, x.cle, x.slugs, x.cle === DEAD);
      if (cible) ajouts.push(cible);
    });
    if (ajouts.length === 1) {
      var a = ajouts[0];
      var pa = propositionAjouter(a);
      pa.cle = 'ajouter|' + a.routine_id + '|' + a.slug + '|';
      props.push(pa);
    } else if (ajouts.length) {
      props.push({ type: 'repartir', cle: 'repartir', libelle: 'Ajouter un 2e passage à mes priorités', ajouts: ajouts.map(propositionAjouter),
                   details: ajouts.map(function (x) { return libelleDAjout(prep, x); }) });
    }
    c.causes = causes.map(function (x) { return { texte: x.texte, proposition: null }; });
    c.propositions = props;
    c.garni = true;
    return c;
  }
  // Où mettre le 2ᵉ jour : la routine choisie par `ajoutPropose` (le bon côté, la famille, la plus faite) qui ne porte pas déjà ce
  // mouvement ; ce qu'on y met : le mouvement le plus fait de l'historique (ou, pour le soulevé, une charnière plus légère), jamais
  // un écarté ni un « J'ai mal ». 224 : 2 séries et leurs reps, comme toute carte qui ajoute.
  function ajoutPourFrequence(prep, cle, slugs, charniere) {
    var e = prep.e, cat = prep.cat;
    var predicat = charniere ? function (sl) { return estCharniereLegere(sl, cat, slugs); } : function (sl) { return slugs.indexOf(sl) >= 0; };
    var slug = candidat(prep, predicat);
    if (!slug && charniere) {
      slug = Object.keys(cat).sort().filter(function (sl) { return estCharniereLegere(sl, cat, slugs) && liste(e.ecartes).indexOf(sl) < 0; })[0] || null;
    }
    if (!slug) return null;
    var portent = function (r) { return liste(r.exercices).some(function (y) { return slugs.indexOf(y.exercise_slug) >= 0; }); };
    return ajoutPropose(prep, slug, portent);
  }

  // ── L'ORDRE : où se place une priorité dans la séance ──────────────────────────────────────────────────────────
  function estGros(slug, cat) {
    var f = cat[slug];
    // 191 — DEUX NOTIONS, pas une. « Grand mouvement » (`Moteur.estGrandMouvement`) : ce que la compression protège (barre ou poids du
    // corps). « Polyarticulaire » (`Moteur.estPolyarticulaire`) : ce que l'ORDRE met en premier — la science de l'ordre (Simão 2012,
    // Nunes 2021) classe par priorité, pas par type de mouvement ; notre choix : polyarticulaire avant isolation, quel que soit le matériel : une presse ou un développé haltères passent avant
    // leurs isolations. La carte de l'ordre lit donc la fonction polyarticulaire, jamais une définition à elle ni `estGrandMouvement`.
    return !!f && Moteur().estPolyarticulaire({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) });
  }
  // Les exercices qu'une priorité désigne : ses mouvements (une barre, les tractions) ou, pour un muscle, les exercices qui le
  // travaillent en principal.
  function cibleDOrdre(prep, cle) {
    var M = Modele(), cat = prep.cat;
    if (cle === 'tractions' || contient(M.BARRES, cle)) return { cle: cle, slugs: famillesDeMouvement(prep, cle) };
    var z = Semaine().ZONES.filter(function (x) { return x.cle === cle; })[0];
    if (!z) return null;
    var slugs = Object.keys(cat).filter(function (sl) { return liste(cat[sl].muscles_primaires).some(function (m) { return contient(z.muscles, m); }); });
    return { cle: cle, slugs: slugs, zone: z };
  }
  // Le cas d'un exercice : un gros mouvement ; une isolation d'un muscle qui travaille aussi dans les gros mouvements du jour
  // (synergiste) ; une isolation sans lien (mollets, abdos).
  function casDOrdre(prep, slug, seancesDe) {
    if (estGros(slug, prep.cat)) return 'gros';
    var prim = liste(prep.cat[slug].muscles_primaires);
    var avec = seancesDe.filter(function (s) {
      return s.ordre.some(function (sl) {
        if (sl === slug || !estGros(sl, prep.cat)) return false;
        var f = prep.cat[sl];
        return prim.some(function (m) { return contient(f.muscles_primaires, m) || contient(f.muscles_secondaires, m); });
      });
    }).length;
    return avec >= PART_MIN * seancesDe.length && avec > 0 ? 'synergiste' : 'sans_lien';
  }
  function constatDOrdre(prep, apres) {
    var e = prep.e, cat = prep.cat, ws = huitSemaines(prep, apres);
    if (ws.length < SEMAINES_MIN) return null;
    var cibles = liste(e.priorites).map(function (c) { return cibleDOrdre(prep, c); }).filter(Boolean);
    if (!cibles.length) return null;
    var items = [], vus = 0;
    cibles.forEach(function (ci) {
      // Une priorité-mouvement : sa première occurrence dans la séance ; un muscle : chacun de ses exercices, à part.
      var unites = ci.zone ? ci.slugs.map(function (sl) { return [sl]; }) : [ci.slugs];
      unites.forEach(function (groupe) {
        var positions = [], parSemaine = ws.map(function () { return []; }), seancesDe = [];
        ws.forEach(function (w, i) {
          w.seances.forEach(function (s) {
            if (s.ordre.length < 3) return;
            var places = s.ordre.map(function (sl, j) { return groupe.indexOf(sl) >= 0 ? j : -1; }).filter(function (j) { return j >= 0; });
            if (!places.length) return;
            var f = (places[0] + 0.5) / s.ordre.length;
            positions.push(f); parSemaine[i].push(f); seancesDe.push(s);
          });
        });
        if (positions.length < FOIS_MIN) return;
        // Un muscle : seuls les exercices vraiment faits (au moins l'habitude minimale) sont jugés.
        vus++;
        var moy = moyenne(positions);
        if (moy < TIERS) return;
        var slug = ci.zone ? groupe[0] : candidat(prep, function (sl) { return groupe.indexOf(sl) >= 0; }) || groupe[0];
        // Une priorité-mouvement (une barre, les tractions) est un gros mouvement ; un muscle se juge exercice par exercice.
        items.push({ cle: ci.cle, slug: slug, cas: ci.zone ? casDOrdre(prep, slug, seancesDe) : 'gros', moy: moy,
                     parSemaine: parSemaine.map(function (l) { return l.length ? moyenne(l) : null; }), n: positions.length });
      });
    });
    if (!vus) return null;
    if (!items.length) return { cle: 'ordre', famille: 'ordre', kind: 'ordre', titre: 'L’ordre dans tes séances', ecart: false, fenetre: { semaines: ws },
      calme: 'Bien placées · tes priorités ne sont pas rejetées en fin de séance.' };
    items = items.sort(function (a, b) { return b.moy - a.moy || (a.slug < b.slug ? -1 : 1); }).slice(0, 3);
    var c = { cle: 'ordre', famille: 'ordre', kind: 'ordre', titre: 'L’ordre dans tes séances', ecart: true, fenetre: { semaines: ws }, items: items };
    c.habitude = habitudeDe8(ws, function (w) {
      var i = ws.indexOf(w);
      return items.some(function (x) { return x.parSemaine[i] !== null && x.parSemaine[i] >= TIERS; });
    });
    var noms = items.map(function (x) { return nomDe(e, x.slug); });
    c.fait = (noms.length === 1 ? noms[0] + ' arrive' : Modele().enumerer(noms) + ' arrivent') + ' en moyenne dans le dernier tiers de tes séances.';
    c.repere = 'Repère de pratique : placer d’abord ce qu’on veut faire progresser, quand on est frais (Simão, 2012). ' +
      'Une méta-analyse de 11 études (Nunes, 2021) le confirme pour la force : un exercice progresse le plus quand il vient tôt dans la séance ; pour le muscle, l’ordre ne change rien. ' +
      'Une isolation d’un muscle qui travaille aussi dans les gros mouvements du jour passe juste après eux, jamais avant : elle les pré-fatiguerait.';
    var props = [], causes = [];
    items.forEach(function (x) {
      var r = liste(e.routines).filter(function (rt) { var p = placeDe(rt, x.slug); return p !== null && p >= TIERS; })[0];
      var nomX = nomDe(e, x.slug);
      if (!r) { causes.push({ texte: nomX + ' : ' + causeDOrdre(x.cas) + '.' }); return; }
      causes.push({ texte: nomX + ' est en ' + (r.exercices.length - 1 === r.exercices.map(function (y) { return y.exercise_slug; }).indexOf(x.slug) ? 'dernier' : 'fin') +
        ' dans « ' + r.nom + ' » : ' + causeDOrdre(x.cas) + '.' });
      var slugs = r.exercices.map(function (y) { return y.exercise_slug; });
      if (x.cas === 'synergiste') {
        // Juste après le dernier gros mouvement qui précède : on place l'isolation devant l'exercice qui le suit.
        var i = slugs.indexOf(x.slug), dernier = -1;
        slugs.forEach(function (sl, j) { if (j < i && estGros(sl, cat)) dernier = j; });
        if (dernier < 0 || dernier + 1 >= i) return;
        props.push({ type: 'deplacer', cle: 'deplacer|' + r.id + '|' + x.slug + '|apres', libelle: 'La placer juste après les gros mouvements de « ' + r.nom + ' »',
                     routine_id: r.id, slug: x.slug, avant: slugs[dernier + 1] });
      } else {
        if (slugs[0] === x.slug) return;
        props.push({ type: 'deplacer', cle: 'deplacer|' + r.id + '|' + x.slug + '|premier', libelle: 'La mettre en premier dans « ' + r.nom + ' »',
                     routine_id: r.id, slug: x.slug, avant: slugs[0] });
      }
    });
    c.causes = causes.map(function (x) { return { texte: x.texte, proposition: null }; });
    c.propositions = props.slice(0, 3);
    c.garni = true;
    return c;
  }
  function causeDOrdre(cas) {
    return cas === 'gros' ? 'un gros mouvement, mieux placé tôt'
      : cas === 'synergiste' ? 'une isolation d’un muscle que les gros mouvements du jour travaillent aussi'
      : 'une isolation sans lien avec les gros mouvements du jour';
  }

  // ══ « LA ROUTINE APPREND DE TES GESTES » — décidé le 16/11/2026 (MOTEUR §9.27 quater, I208 à I213) ══════════════
  //
  // Un exercice DE LA ROUTINE retiré à la main (`retrait`) dans au moins 3 des 4 dernières séances terminées de cette routine,
  // ou remplacé par le MÊME exercice (`remplacement`, la paire slug → vers) au moins 3 fois sur 4 : le coach le dit et propose
  // d'agir sur un geste. Ne comptent pas : une séance sans routine, une séance allégée (décharge, semaine allégée, forme du
  // jour), « J'ai peu de temps » (`raccourci`), « Machine prise » (`machine_prise`), un exercice ajouté en séance (hors
  // routine), un exercice fait ce jour-là. UN décompte (`gestesRecurrents`), qui lit UNE fonction (`gesteDeLExercice`) —
  // la même que les causes des cartes d'équilibre. Rien n'est écrit ici : la carte porte sa proposition, l'app l'écrit sur
  // un geste par le chemin des routines, et « Annuler » rend la routine ET les réponses.
  var GESTES_FENETRE = 4;      // les 4 dernières séances terminées de la routine
  var GESTES_SEUIL = 3;        // au moins 3 sur 4
  var REPORT_MAX = 6;          // un report ne porte jamais un exercice au-delà de 6 séries de travail (I213)
  var TITRE_DU_COACH = 'Le coach te dit';   // l'identité du coach déjà présente dans l'app (la ligne des avis en séance)
  // I211 — la phrase dit le fait : jamais l'assiduité, jamais une cause devinée.
  var MOTS_INTERDITS_DU_GESTE = /assidu|manqu|oubli|absen|parce que|\bcar\b|fatigu|douleur|\bmal\b|flemme|motivation|semaines? sans|!/i;

  // Le geste qui explique l'absence d'un exercice dans une séance, dans l'ordre : « J'ai peu de temps », « Machine prise »,
  // un remplacement, un retrait à la main. `null` : aucun geste ne l'explique. Ne regarde PAS si l'exercice a été fait
  // (l'appelant le sait : `seance.slugs`).
  function gesteDeLExercice(seance, slug) {
    var gs = liste(seance && seance.gestes);
    var de = function (type) {
      return gs.filter(function (g) { return g && g.geste === type && (type === 'raccourci' ? contient(g.retires, slug) : g.slug === slug); })[0] || null;
    };
    var r = de('raccourci');
    if (r) return { geste: 'raccourci' };
    var m = de('machine_prise');
    if (m) return m.vers ? { geste: 'machine_prise', vers: m.vers } : { geste: 'machine_prise' };
    var p = de('remplacement');
    if (p && p.vers) return { geste: 'remplacement', vers: p.vers };
    if (de('retrait')) return { geste: 'retrait' };
    return null;
  }

  // Les réponses durables : `cartes_semaine.geste_routine[routine_id][slug]` = 'retirer' | 'remplacer' | 'garder'.
  var REPONSES_AU_GESTE = ['retirer', 'remplacer', 'garder'];
  function reponsesAuGeste(cartes) {
    var g = cartes && typeof cartes === 'object' ? cartes.geste_routine : null;
    return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
  }
  function reponseAuGesteDe(cartes, routineId, slug) {
    var r = reponsesAuGeste(cartes)[routineId];
    var v = r && typeof r === 'object' ? r[slug] : null;
    return REPONSES_AU_GESTE.indexOf(v) >= 0 ? v : null;
  }
  // La nouvelle valeur de `cartes_semaine` (une copie) : la réponse posée, ou effacée (`r` nul : la carte peut revenir).
  function reponseAuGeste(cartes, routineId, slug, r) {
    var toutes = Object.assign({}, cartes && typeof cartes === 'object' ? cartes : {});
    var g = Object.assign({}, reponsesAuGeste(toutes));
    var pr = Object.assign({}, g[routineId] && typeof g[routineId] === 'object' ? g[routineId] : {});
    if (REPONSES_AU_GESTE.indexOf(r) >= 0) pr[slug] = r; else delete pr[slug];
    if (Object.keys(pr).length) g[routineId] = pr; else delete g[routineId];
    if (Object.keys(g).length) toutes.geste_routine = g; else delete toutes.geste_routine;
    return toutes;
  }
  // 16/11/2026 — une réponse à un geste est aussi DATÉE : `cartes_semaine[cle] = { r: 'oui', le: jour, refus: 0 }` (« une carte par
  // jour » sur l'accueil la lit), dans la même valeur que `geste_routine`, donc le même `poserProfil`.
  function reponseAuGesteDatee(cartes, cle, routineId, slug, r, jour) {
    var toutes = reponseAuGeste(cartes, routineId, slug, r);
    if (cle && jour) toutes[cle] = reponse(toutes, cle, 'oui', jour);
    return toutes;
  }
  // « Ce que le coach a retenu » (le Profil) : la liste, dans l'ordre des clés.
  function gestesRetenus(cartes) {
    var g = reponsesAuGeste(cartes), sortie = [];
    Object.keys(g).sort().forEach(function (rid) {
      var pr = g[rid] && typeof g[rid] === 'object' ? g[rid] : {};
      Object.keys(pr).sort().forEach(function (slug) {
        if (REPONSES_AU_GESTE.indexOf(pr[slug]) < 0) return;
        // 16/11/2026 (B) — la clé est un rôle (`ouverture`, `travail`, `fin` : tout le programme), une routine seule (`seule:<id>`),
        // ou, avant le 16/11, l'identifiant d'une routine. `routine_id` reste la clé telle quelle (« Effacer » la relit).
        var x = { routine_id: rid, slug: slug, r: pr[slug] };
        if (Object.prototype.hasOwnProperty.call(ROLES_DITS, rid)) x.role = rid;
        else if (/^seule:/.test(rid)) x.seule = rid.slice(6);
        sortie.push(x);
      });
    });
    return sortie;
  }

  // 16/11/2026 (B) — UN EXERCICE COMPTÉ SUR TOUTES SES ROUTINES, AU MÊME RÔLE. Le rôle d'un exercice dans une routine
  // (`Routines.roleDansLaRoutine` : `ouverture`, `travail`, `fin`) regroupe les routines du programme : le tapis en tête de cinq
  // routines est UN groupe, retiré dans trois d'entre elles une seule carte. Deux rôles = deux groupes (« un exercice peut être fait
  // d'une manière différente d'une séance à l'autre », Aurélien) ; une routine sans exercice de volume (rôle `null`) reste seule.
  var ROLES_DITS = { ouverture: 'en début de séance', fin: 'en fin de séance', travail: null };
  var GESTES_SEMAINES_MIN = 2;  // les retraits sur au moins 2 semaines civiles différentes (une semaine de panne ne suffit pas)
  function cleDuRole(role, routineId) { return role ? role : 'seule:' + routineId; }
  function cleDuGeste(slug, cleRole, vers) { return 'geste|' + slug + '|' + cleRole + (vers ? '|' + vers : ''); }
  // « Fait ce jour-là » : UNE fonction, lue par le décompte ET par sa relecture (I208) — au moins une série de TRAVAIL de
  // l'exercice dans la séance (`Modele.estTravail`, cardio compris : un tapis refait dans la séance est fait).
  function exerciceFaitDansLaSeance(series, slug) {
    return liste(series).some(function (x) { return !!x && x.exercise_slug === slug && Modele().estTravail(x); });
  }
  // Les groupes du programme : `{ slug, role, cleRole, routines: [routine] }`, un par (exercice, rôle).
  function groupesDuProgramme(routines, cat) {
    var parCle = {}, ordre = [];
    liste(routines).forEach(function (r) {
      if (!r || !r.id) return;
      var vus = {};
      liste(r.exercices).forEach(function (x) {
        var slug = x && x.exercise_slug;
        if (!slug || vus[slug]) return;
        vus[slug] = true;
        var role = Routines().roleDansLaRoutine(r, slug, cat || {});
        var cr = cleDuRole(role, r.id), k = slug + '|' + cr;
        if (!parCle[k]) { parCle[k] = { slug: slug, role: role, cleRole: cr, routines: [] }; ordre.push(k); }
        parCle[k].routines.push(r);
      });
    });
    return ordre.map(function (k) { return parCle[k]; });
  }
  // La fenêtre et le compte : les 4 dernières séances terminées, non allégées, d'une des routines `ids` ; celles où l'exercice
  // n'a pas été fait et où le geste qui l'explique est un retrait à la main (ou le remplacement par `vers`). Le premier geste qui
  // explique l'absence l'emporte (`gesteDeLExercice` : raccourci, machine prise, remplacement, retrait).
  function decompteDuGroupe(seances, ids, slug, vers) {
    var fen = liste(seances).filter(function (s) {
      return s && contient(ids, s.routine_id) && s.statut !== 'en_cours' && !s.allegee && s.debut;
    }).sort(function (a, b) { return String(b.debut) < String(a.debut) ? -1 : String(b.debut) > String(a.debut) ? 1 : 0; })
      .slice(0, GESTES_FENETRE);
    if (fen.length < GESTES_FENETRE) return null;
    var touchees = fen.filter(function (s) {
      if (exerciceFaitDansLaSeance(s.series, slug)) return false;
      var g = gesteDeLExercice(s, slug);
      if (!g) return false;
      return vers ? g.geste === 'remplacement' && g.vers === vers : g.geste === 'retrait';
    });
    var semaines = {}, par = {};
    touchees.forEach(function (s) { semaines[s.lundi || lundiDe(s.debut)] = true; });
    fen.forEach(function (s) { (par[s.routine_id] || (par[s.routine_id] = { n: 0, k: 0 })).n++; });
    touchees.forEach(function (s) { par[s.routine_id].k++; });
    return { k: touchees.length, n: GESTES_FENETRE, seances: touchees.map(function (s) { return s.id; }), par: par,
             semaines: Object.keys(semaines).length,
             ok: touchees.length >= GESTES_SEUIL && Object.keys(semaines).length >= GESTES_SEMAINES_MIN };
  }
  // LE DÉCOMPTE (I212 : le seul ; la règle par routine en est un cas). `seances` : la forme de `preparer` ; `routines` :
  // `[{ id, nom, exercices }]` ; `cat` : le catalogue indexé. Pour chaque groupe (exercice, rôle) : la fenêtre du groupe ; si les
  // retraits (ou la même paire) tombent dans au moins 2 routines, une carte TRANSVERSALE, de portée les routines du groupe où
  // l'exercice a été retiré à CHACUNE de ses séances de la fenêtre ; sinon, la carte d'UNE routine (sa propre fenêtre, le même
  // seuil). Rend `[{ type, slug, vers?, role, cleRole, transversal, routine_id, routines, parRoutine, k, n, seances }]`.
  function gestesRecurrents(seances, routines, cat) {
    var sortie = [], cles = {};
    var pousser = function (it) {
      var cle = cleDuGeste(it.slug, it.cleRole, it.vers);
      if (cles[cle]) return;
      cles[cle] = true;
      it.cle = cle;
      sortie.push(it);
    };
    var item = function (gr, rts, vers) {
      var ids = rts.map(function (r) { return r.id; });
      var base = { type: vers ? 'remplacement' : 'retrait', slug: gr.slug, role: gr.role, cleRole: gr.cleRole };
      if (vers) base.vers = vers;
      var d = decompteDuGroupe(seances, ids, gr.slug, vers);
      var dans = d ? ids.filter(function (id) { return d.par[id] && d.par[id].k > 0; }) : [];
      if (d && d.ok && dans.length >= 2) {
        var portee = ids.filter(function (id) { return d.par[id] && d.par[id].n > 0 && d.par[id].k === d.par[id].n; });
        pousser(Object.assign(base, { transversal: true, routine_id: portee[0], routines: portee,
          parRoutine: dans.map(function (id) { return { routine_id: id, k: d.par[id].k }; }), k: d.k, n: d.n, seances: d.seances }));
        return;
      }
      ids.forEach(function (id) {
        var d1 = decompteDuGroupe(seances, [id], gr.slug, vers);
        if (d1 && d1.ok) {
          pousser(Object.assign({}, base, { transversal: false, routine_id: id, routines: [id],
            parRoutine: [{ routine_id: id, k: d1.k }], k: d1.k, n: d1.n, seances: d1.seances }));
        }
      });
    };
    groupesDuProgramme(routines, cat).forEach(function (gr) {
      item(gr, gr.routines, null);
      // Les remplaçants vus dans les séances du groupe ; un remplaçant déjà dans une routine en sort (un doublon) : la portée
      // est faite des routines qui ne l'ont pas.
      var ids = gr.routines.map(function (r) { return r.id; }), vers = {};
      liste(seances).forEach(function (s) {
        if (!s || !contient(ids, s.routine_id) || exerciceFaitDansLaSeance(s.series, gr.slug)) return;
        var g = gesteDeLExercice(s, gr.slug);
        if (g && g.geste === 'remplacement' && g.vers && g.vers !== gr.slug) vers[g.vers] = true;
      });
      Object.keys(vers).sort().forEach(function (v) {
        var sans = gr.routines.filter(function (r) { return !liste(r.exercices).some(function (x) { return x && x.exercise_slug === v; }); });
        if (sans.length) item(gr, sans, v);
      });
    });
    return sortie;
  }

  // LE REPORT d'un exercice retiré : ses séries de travail vont sur un AUTRE exercice de la routine qui travaille le même
  // muscle primaire (le premier de la fiche), que la personne fait déjà. Celui qui a déjà le plus de séries, le plus haut
  // dans la routine à égalité, parmi ceux qui ont encore de la place : l'ajout est plafonné à `REPORT_MAX` séries par
  // exercice. Aucune place : `null` (pas de report). La charge ne change pas : les séries ajoutées copient la dernière
  // série de travail de cet exercice (`Routines.retraitDExercice` → `ajoutDeSerie`).
  function reportDuRetrait(cat, r, slug) {
    var exos = liste(r && r.exercices);
    var x = exos.filter(function (y) { return y && y.exercise_slug === slug; })[0];
    var n = x ? seriesDeTravailDe(x) : 0;
    var muscle = liste(cat[slug] && cat[slug].muscles_primaires)[0];
    if (!muscle || n < 1) return null;
    var cands = exos.map(function (y, i) { return { y: y, i: i }; }).filter(function (o) {
      var f = o.y && cat[o.y.exercise_slug];
      return o.y.exercise_slug !== slug && !!f && contient(f.muscles_primaires, muscle);
    }).map(function (o) { return { slug: o.y.exercise_slug, i: o.i, a: seriesDeTravailDe(o.y) }; })
      .filter(function (o) { return o.a >= 1 && o.a < REPORT_MAX; })
      .sort(function (p, q) { return q.a - p.a || p.i - q.i; });
    var c = cands[0];
    if (!c) return null;
    var ajout = Math.min(n, REPORT_MAX - c.a);
    return { vers: c.slug, muscle: muscle, n: n, ajout: ajout, avant: c.a, apres: c.a + ajout };
  }

  function guillemets(nom) { return '« ' + nom + ' »'; }

  // « Garder » vaut pour (exercice, rôle) sur tout le programme (I209) : `geste_routine[cleRole][slug]`. Une réponse d'avant le
  // 16/11/2026, rangée sous l'identifiant d'une routine, vaut encore pour les routines qu'elle nomme.
  function estGarde(cartes, it) {
    if (reponseAuGesteDe(cartes, it.cleRole, it.slug) === 'garder') return true;
    var ids = liste(it.routines).concat(liste(it.parRoutine).map(function (p) { return p.routine_id; }));
    return ids.some(function (id) { return reponseAuGesteDe(cartes, id, it.slug) === 'garder'; });
  }

  // La carte d'un geste récurrent. Ses phrases, ses propositions (le geste, « Garder X ») ; « Pas maintenant » est le bouton
  // commun des cartes (le silence du réglage). Une routine : les mots du 16/11 (« sur tes 4 dernières séances « R » ») ; plusieurs :
  // « …, en début de séance, K fois sur tes 4 dernières séances de ces routines : 2 en « Bas A », 1 en « Bas B ». ».
  function carteDuGeste(prep, item) {
    var e = prep.e, cat = prep.cat;
    var parId = {};
    liste(e.routines).forEach(function (x) { if (x && x.id) parId[x.id] = x; });
    var portee = liste(item.routines).map(function (id) { return parId[id]; });
    if (!portee.length || portee.some(function (x) { return !x; })) return null;
    var r = portee[0];
    var nom = function (sl) { return nomDe(e, sl); };
    var nX = nom(item.slug), nR = guillemets(r.nom || 'ta routine');
    var nomsPortee = portee.map(function (x) { return guillemets(x.nom || 'ta routine'); });
    var dit = item.role ? ROLES_DITS[item.role] : null;
    var c = { cle: item.cle || cleDuGeste(item.slug, item.cleRole, item.vers), famille: 'gestes', kind: 'geste',
              titre: TITRE_DU_COACH, coach: true, ecart: true, habitudeOk: true, garni: true, causes: [], geste: item, report: null };
    var commun = { routine_id: r.id, routines: item.routines.slice(), groupe: item.cleRole, slug: item.slug };
    var ouDit = item.role ? ' ' + (dit ? dit + ' ' : '') + 'dans tes routines' : ' dans ' + nR;
    // `court` : le libellé de l'accueil (la carte y tient en une rangée de boutons à 360 px) ; « Ton parcours » garde le long.
    var garder = Object.assign({ type: 'geste_garder', libelle: 'Garder ' + nX, court: 'Garder',
                   fait: 'Noté : je garde ' + nX + ouDit + ' et je ne te le redemande plus.' }, commun);
    if (item.transversal) {
      var detail = liste(item.parRoutine).map(function (p) { return { k: p.k, nom: (parId[p.routine_id] || {}).nom || '' }; })
        .sort(function (a, b) { return b.k - a.k || (a.nom < b.nom ? -1 : a.nom > b.nom ? 1 : 0); })
        .map(function (p) { return p.k + ' en ' + guillemets(p.nom); }).join(', ');
      var tous = portee.length === liste(item.parRoutine).length;
      var ces = tous && portee.length >= 2 ? 'ces ' + portee.length + ' routines' : Modele().enumerer(nomsPortee);
      var surQuoi = ' ' + item.k + ' fois sur ' + Modele().tesDernieresSeances(item.n);
      var role = dit ? ', ' + dit + ',' : '';
      if (item.type === 'remplacement') {
        var nB0 = nom(item.vers);
        c.fait = 'Tu as remplacé ' + nX + ' par ' + nB0 + role + surQuoi + ' de ces routines : ' + detail + '.';
        c.court = 'Tu as remplacé ' + nX + ' par ' + nB0 + role + surQuoi + ' qui le prévoient.';
        c.phrases = [c.fait, 'Je mets ' + nB0 + ' à sa place dans ' + ces + ' ? Mêmes séries ; la charge repart de ton historique sur ' + nB0 + '.'];
        c.detailAccueil = [detail.charAt(0).toUpperCase() + detail.slice(1) + '.', c.phrases[1]];
        c.propositions = [Object.assign({ type: 'geste_remplacer', vers: item.vers,
          libelle: portee.length >= 2 ? 'Remplacer dans les ' + portee.length + ' routines' : 'Remplacer dans ' + nomsPortee[0],
          court: 'Remplacer',
          fait: 'C’est fait : ' + nB0 + ' à la place de ' + nX + ' dans ' + Modele().enumerer(nomsPortee) + '.' }, commun), garder];
        return c;
      }
      c.fait = 'Tu as retiré ' + nX + role + surQuoi + ' de ces routines : ' + detail + '.';
      c.court = 'Tu as retiré ' + nX + role + surQuoi + ' qui le prévoient.';
      c.phrases = [c.fait, 'Je peux l’enlever de ' + ces + '.'];
      var muscleT = liste(cat[item.slug] && cat[item.slug].muscles_primaires)[0];
      if (muscleT) {
        var avantT = prevuPourMuscle(prep, muscleT);
        var sansT = liste(e.routines).map(function (x) {
          return !contient(item.routines, x.id) ? x : Object.assign({}, x, { exercices: liste(x.exercices).filter(function (y) { return y.exercise_slug !== item.slug; }) });
        });
        var apresT = prevuPourMuscle(prep, muscleT, sansT);
        if (avantT > 0 && apresT < avantT) {
          c.phrases.push(Semaine().libelleMuscle(muscleT) + ' : tes routines prévoient ' + nb(avantT) + ' ' + Modele().pluriel(avantT, 'série') +
            ' par semaine, ' + nb(apresT) + ' sans cet exercice.');
        }
        c.muscle = muscleT;
      }
      c.detailAccueil = [detail.charAt(0).toUpperCase() + detail.slice(1) + '.'].concat(c.phrases.slice(1));
      c.propositions = [Object.assign({ type: 'geste_retirer', report: null,
        libelle: portee.length >= 2 ? 'Retirer des ' + portee.length + ' routines' : 'Retirer de ' + nomsPortee[0],
        court: portee.length >= 2 ? 'Retirer des ' + portee.length : 'Retirer',
        fait: 'C’est fait : ' + nX + ' retiré de ' + Modele().enumerer(nomsPortee) + '.' }, commun), garder];
      return c;
    }
    if (item.type === 'remplacement') {
      var nB = nom(item.vers);
      c.fait = 'Tu as remplacé ' + nX + ' par ' + nB + ' ' + item.k + ' fois sur tes ' + item.n + ' dernières séances ' + nR + '.';
      c.phrases = [c.fait, 'Je mets ' + nB + ' à sa place ? Mêmes séries ; la charge repart de ton historique sur ' + nB + '.'];
      c.propositions = [Object.assign({ type: 'geste_remplacer', libelle: 'Remplacer', vers: item.vers,
                          fait: 'C’est fait : ' + nB + ' à la place de ' + nX + ' dans ' + nR + '.' }, commun), garder];
      return c;
    }
    c.fait = 'Tu as retiré ' + nX + ' ' + item.k + ' fois sur tes ' + item.n + ' dernières séances ' + nR + '.';
    var rep = reportDuRetrait(cat, r, item.slug);
    c.muscle = liste(cat[item.slug] && cat[item.slug].muscles_primaires)[0] || null;
    if (rep) {
      var nV = nom(rep.vers);
      var quoi = rep.ajout === rep.n ? 'ses ' + rep.n + ' ' + Modele().pluriel(rep.n, 'série')
        : rep.ajout + ' de ses ' + rep.n + ' séries';
      c.report = rep;
      c.phrases = [c.fait, 'Je peux l’enlever et mettre ' + quoi + ' pour ' + Semaine().muscleAvecArticle(rep.muscle) + ' sur ' + nV + ', que tu fais déjà : ' +
        rep.apres + ' séries au lieu de ' + rep.avant + '.'];
      c.propositions = [Object.assign({ type: 'geste_retirer', libelle: 'D’accord', report: rep,
                          fait: 'C’est fait : ' + nR + ' sans ' + nX + ', ' + nV + ' à ' + rep.apres + ' séries.' }, commun), garder];
      return c;
    }
    c.phrases = [c.fait, 'Je peux l’enlever de ' + nR + '.'];
    // La conséquence, un fait du programme : ce que les routines prévoient pour son muscle, avant et après (aucune fourchette
    // inventée : la règle de volume n'en publie pas encore).
    var muscle = c.muscle;
    if (muscle) {
      var avant = prevuPourMuscle(prep, muscle);
      var sans = liste(e.routines).map(function (x) {
        return x.id !== r.id ? x : Object.assign({}, x, { exercices: liste(x.exercices).filter(function (y) { return y.exercise_slug !== item.slug; }) });
      });
      var apres = prevuPourMuscle(prep, muscle, sans);
      if (avant > 0 && apres < avant) {
        c.phrases.push(Semaine().libelleMuscle(muscle) + ' : tes routines prévoient ' + nb(avant) + ' ' + Modele().pluriel(avant, 'série') +
          ' par semaine, ' + nb(apres) + ' sans cet exercice.');
      }
    }
    garder = Object.assign({}, garder, { libelle: 'Garder' });
    c.propositions = [Object.assign({ type: 'geste_retirer', libelle: 'Retirer de ' + nR, court: 'Retirer', report: null,
                        fait: 'C’est fait : ' + nR + ' sans ' + nX + '.' }, commun), garder];
    return c;
  }

  // Les cartes des gestes : le décompte, puis la réponse « garder » (I209, par exercice et rôle), puis la carte.
  function cartesDesGestes(prep) {
    var e = prep.e;
    var routinesIds = {};
    liste(e.routines).forEach(function (r) { if (r && r.id) routinesIds[r.id] = true; });
    return gestesRecurrents(seancesDePrep(prep), e.routines, prep.cat).filter(function (it) {
      return liste(it.routines).length && it.routines.every(function (id) { return routinesIds[id]; }) && !estGarde(e.cartes, it);
    }).map(function (it) { return carteDuGeste(prep, it); }).filter(Boolean);
  }

  // 26/12/2026 (delta « chauffes et habitudes ») — LES CHAUFFES ÉCRITES DANS LA ROUTINE QUE LA PERSONNE ENLÈVE : aujourd'hui, et dans 3 des 4 dernières séances de
  // cette routine (aujourd'hui compris ; la fenêtre et le seuil des autres gestes de la routine). Rend les slugs ; `Seance.ecartsRoutine` les met dans la question de fin
  // de séance, seule à changer une routine. Une séance compte si l'exercice y a été fait et si ce jour dit quelque chose d'une habitude. PURE : `c` = `{ seances, seriesDe }`.
  function chauffesEnleveesDeLaRoutine(seance, c) {
    var s0 = seance || {}, vus = {};
    var marque = function (s, slug) { return racine.THSeance.marqueDesChauffes(s.gestes, slug); };
    var enlevee = function (s, slug) { var q = marque(s, slug); return !!q && q.routine && !q.neutre; };
    if (!s0.routine_id) return [];
    return liste(s0.gestes).map(function (g) { return g && g.geste === 'chauffe_retiree' ? g.slug : null; }).filter(function (slug) {
      if (!slug || vus[slug] || !enlevee(s0, slug)) return false;
      vus[slug] = true;
      var avant = liste(c && c.seances).filter(function (s) {
        if (!s || s.id === s0.id || s.routine_id !== s0.routine_id || s.statut === 'en_cours' || s.decharge === true || !(Date.parse(s.debut) < Date.parse(s0.debut))) return false;
        if (racine.THSeance.jourHorsHabitude(s.gestes)) return false;
        var q = marque(s, slug);
        return !(q && q.neutre) && exerciceFaitDansLaSeance(c.seriesDe(s.id), slug);
      }).sort(function (a, b) { return Date.parse(b.debut) - Date.parse(a.debut); }).slice(0, GESTES_FENETRE - 1);
      return avant.length === GESTES_FENETRE - 1 && 1 + avant.filter(function (s) { return enlevee(s, slug); }).length >= GESTES_SEUIL;
    });
  }

  // L'ABSORPTION : une carte de retrait SANS report dont l'exercice est du côté qui MANQUE d'une carte d'équilibre qui parle ne
  // parle pas seule (retirer ce qui manque déjà contredirait la carte) : son fait devient une cause de cette carte. Rien n'est
  // écrit d'office : la carte d'équilibre garde ses propositions, qui s'écrivent sur un geste.
  function cotesQuiManquent(prep, cartes) {
    var cat = prep.cat;
    return liste(cartes).map(function (c) {
      if (c.kind === 'rapport') {
        var r = RAPPORTS.filter(function (x) { return x.cle === c.cle; })[0];
        return r ? { carte: c, manque: function (slug) { return !!classesDe(slug, cat)[r.a]; } } : null;
      }
      if (c.kind === 'evitee') return { carte: c, manque: function (slug) { return !!cat[slug] && c.muscles.some(function (m) { return contient(cat[slug].muscles_primaires, m); }); } };
      if (c.kind === 'zero') return { carte: c, manque: function (slug) { return !!cat[slug] && contient(cat[slug].muscles_primaires, c.muscle); } };
      return null;
    }).filter(Boolean);
  }

  // I211 étendu (20/11/2026) : la garde de lexique vaut pour TOUTES les cartes de « Ta semaine » (jours, temps, fréquence, ordre,
  // équilibres, priorités, gestes), pas seulement celles des gestes. Le coach ne juge, n'explique et ne compte jamais la personne :
  // jamais l'assiduité, une cause devinée, « sauté », un point d'exclamation. Rend la liste des fautes (les gestes sont relus plus haut).
  var MOTS_INTERDITS_DE_LA_SEMAINE = /assidu|manqu|oubli|absen|parce que|\bcar\b|flemme|motivation|semaines? sans|sauté|!/i;
  function verifierLexique(analyse) {
    var fautes = [];
    liste(analyse && analyse.cartes).concat(liste(analyse && analyse.constats)).forEach(function (c) {
      if (!c || c.kind === 'geste') return;
      var textes = [c.fait, c.court, c.repere, c.libelleRefus].concat(liste(c.phrases))
        .concat(liste(c.causes).map(function (x) { return x && x.texte; }))
        .concat(liste(c.propositions).map(function (p) { return p && (p.fait || '') + ' ' + (p.libelle || ''); }));
      textes.forEach(function (t) {
        if (MOTS_INTERDITS_DE_LA_SEMAINE.test(String(t || ''))) fautes.push('I211 : ' + c.cle + ' « ' + t + ' »');
      });
    });
    return fautes;
  }

  // I208, I209, I211, I212, I213, I217, I218, rejoués depuis l'ENTRÉE par une lecture à part (aucun appel au décompte ni aux groupes ;
  // seuls le prédicat « fait ce jour-là » et le rôle, des notions, sont relus par leur fonction) : rend la liste des fautes.
  //   I208 chaque carte a 3 retraits (ou 3 fois la même paire) sur les 4 dernières séances terminées et non allégées de SA fenêtre
  //        (les routines du groupe pour une carte transversale, sa routine sinon), sur 2 semaines civiles au moins, aucun de ces
  //        gestes n'est un raccourci ni une machine prise ;
  //   I209 aucune carte pour un (exercice, rôle) gardé ; I211 aucune phrase d'assiduité ni de cause ;
  //   I213 un report ne porte jamais un exercice au-delà de 6 séries et ajoute ce qu'il dit ;
  //   I217 un regroupement ne mêle jamais deux rôles ; I218 la portée est exactement les routines nommées (et celles où
  //        l'exercice a été retiré à chacune de leurs séances de la fenêtre).
  function verifierGestes(entree, analyse) {
    var e = entree || {}, fautes = [], cat = e.catalogue || {};
    var cartes = liste(analyse && analyse.cartes).concat(liste(analyse && analyse.constats)).filter(function (c) { return c && c.kind === 'geste'; });
    var seriesDe = {};
    liste(e.series).forEach(function (s) { if (s && s.session_id) (seriesDe[s.session_id] || (seriesDe[s.session_id] = [])).push(s); });
    var parId = {};
    liste(e.routines).forEach(function (r) { if (r && r.id) parId[r.id] = r; });
    var roleDe = function (r, slug) {
      if (!r || !liste(r.exercices).some(function (y) { return y.exercise_slug === slug; })) return undefined;
      var x = Routines().roleDansLaRoutine(r, slug, cat);
      return x ? x : 'seule:' + r.id;
    };
    var lundi = lundiDe;
    cartes.forEach(function (c) {
      var g = c.geste || {}, portee = liste(g.routines);
      if (!portee.length || portee.some(function (id) { return roleDe(parId[id], g.slug) === undefined; })) { fautes.push('I208 : ' + c.cle + ' hors routine'); return; }
      if (portee.some(function (id) { return roleDe(parId[id], g.slug) !== g.cleRole; })) fautes.push('I217 : ' + c.cle + ' mêle deux rôles');
      if (c.cle !== 'geste|' + g.slug + '|' + g.cleRole + (g.vers ? '|' + g.vers : '')) fautes.push('I209 : ' + c.cle + ' clé hors (exercice, rôle)');
      // La fenêtre : les routines du même rôle (sans celles qui ont déjà le remplaçant), ou la seule routine de la carte.
      var membres = g.transversal ? Object.keys(parId).filter(function (id) {
        var r = parId[id];
        return roleDe(r, g.slug) === g.cleRole && !(g.vers && liste(r.exercices).some(function (y) { return y.exercise_slug === g.vers; }));
      }) : portee.slice(0, 1);
      var ss = liste(e.seances).filter(function (s) {
        var jour = s && s.debut ? cleDeJour(dateDe(s.debut)) : null;
        return s && membres.indexOf(s.routine_id) >= 0 && s.statut !== 'en_cours' && Modele().vote(s, 'equilibres') && !Moteur().dansPeriodes(e.periodesAllegees, jour) &&
          Semaine().estSeanceDeMusculation(seriesDe[s.id] || [], cat);
      }).sort(function (a, b) { return String(a.debut) < String(b.debut) ? 1 : -1; }).slice(0, GESTES_FENETRE);
      var touche = ss.filter(function (s) {
        if (exerciceFaitDansLaSeance(seriesDe[s.id], g.slug)) return false;
        var gs = liste(s.gestes);
        var autre = gs.some(function (x) { return x && ((x.geste === 'raccourci' && contient(x.retires, g.slug)) || (x.geste === 'machine_prise' && x.slug === g.slug)); });
        if (autre) return false;
        if (g.type !== 'remplacement' && gs.some(function (x) { return x && x.geste === 'remplacement' && x.slug === g.slug && x.vers; })) return false;
        return gs.some(function (x) {
          return x && x.slug === g.slug && (g.type === 'remplacement' ? x.geste === 'remplacement' && x.vers === g.vers : x.geste === 'retrait');
        });
      });
      var semaines = {};
      touche.forEach(function (s) { semaines[lundi(s.debut)] = true; });
      var k = touche.length;
      if (ss.length < GESTES_FENETRE || k < GESTES_SEUIL || Object.keys(semaines).length < GESTES_SEMAINES_MIN || k !== g.k) {
        fautes.push('I208 : ' + c.cle + ' ' + k + ' sur ' + ss.length + ' (' + Object.keys(semaines).length + ' semaine(s))');
      }
      // La portée : les routines où l'exercice a été retiré à CHACUNE de leurs séances de la fenêtre (I218).
      var par = {};
      ss.forEach(function (s) { (par[s.routine_id] || (par[s.routine_id] = { n: 0, k: 0 })).n++; });
      touche.forEach(function (s) { par[s.routine_id].k++; });
      var avecRetrait = Object.keys(par).filter(function (id) { return par[id].k > 0; });
      if (g.transversal) {
        if (avecRetrait.length < 2) fautes.push('I218 : ' + c.cle + ' transversale sur ' + avecRetrait.length + ' routine');
        var attendue = Object.keys(par).filter(function (id) { return par[id].k > 0 && par[id].k === par[id].n; }).sort();
        if (JSON.stringify(attendue) !== JSON.stringify(portee.slice().sort())) fautes.push('I218 : ' + c.cle + ' portée ' + JSON.stringify(portee) + ' pour ' + JSON.stringify(attendue));
      } else if (portee.length !== 1) fautes.push('I218 : ' + c.cle + ' une routine, ' + portee.length + ' dans la portée');
      // Les routines nommées : celles de la portée, aucune autre, dans la proposition et dans son « C'est fait ».
      liste(c.propositions).forEach(function (p) {
        if (p.type === 'geste_garder') return;
        if (JSON.stringify(liste(p.routines).slice().sort()) !== JSON.stringify(portee.slice().sort())) fautes.push('I218 : ' + c.cle + ' la proposition vise ' + JSON.stringify(p.routines));
        Object.keys(parId).forEach(function (id) {
          var cite = String(p.fait || '').indexOf('« ' + parId[id].nom + ' »') >= 0;
          if (cite !== (portee.indexOf(id) >= 0) && (portee.length > 1 || cite)) fautes.push('I218 : ' + c.cle + ' « ' + parId[id].nom + ' » ' + (cite ? 'nommée hors portée' : 'absente'));
        });
      });
      if (reponseAuGesteDe(e.cartes, g.cleRole, g.slug) === 'garder' || portee.some(function (id) { return reponseAuGesteDe(e.cartes, id, g.slug) === 'garder'; })) {
        fautes.push('I209 : ' + c.cle + ' gardé');
      }
      liste(c.phrases).concat([c.fait, c.court]).concat(liste(c.propositions).map(function (p) { return p.fait; })).forEach(function (t) {
        if (MOTS_INTERDITS_DU_GESTE.test(String(t || ''))) fautes.push('I211 : ' + c.cle + ' « ' + t + ' »');
      });
      var r = parId[portee[0]];
      liste(c.propositions).forEach(function (p) {
        var rp = p.report;
        if (!rp) return;
        if (portee.length !== 1) { fautes.push('I213 : ' + c.cle + ' un report sur plusieurs routines'); return; }
        var y = liste(r.exercices).filter(function (x) { return x.exercise_slug === rp.vers; })[0];
        var a = y ? seriesDeTravailDe(y) : -1;
        if (rp.apres > REPORT_MAX || rp.avant !== a || rp.apres !== a + rp.ajout || rp.ajout < 1 || rp.ajout > rp.n) {
          fautes.push('I213 : ' + c.cle + ' ' + JSON.stringify(rp));
        }
      });
    });
    return fautes.concat(verifierLexique(analyse));
  }

  // I213 sur l'écriture : la routine VOULUE d'un retrait (avec ou sans report) contre la routine d'avant. Rien d'autre ne
  // bouge : l'exercice retiré manque, les autres gardent leurs séries ; le report ajoute `ajout` séries au plus jusqu'à 6, des
  // copies de la dernière série de travail (même charge). Rend la liste des fautes (vide : on peut écrire).
  function verifierRetrait(routine, voulues, proposition) {
    var fautes = [], p = proposition || {}, rp = p.report || null;
    var avant = liste(routine && routine.exercices), apres = liste(voulues);
    if (!voulues) return ['I213 : rien à écrire'];
    if (apres.some(function (x) { return x.exercise_slug === p.slug; })) fautes.push('I213 : ' + p.slug + ' encore là');
    var restes = avant.filter(function (x) { return x.exercise_slug !== p.slug; });
    if (restes.length !== apres.length) fautes.push('I213 : ' + apres.length + ' exercices pour ' + restes.length);
    restes.forEach(function (x, i) {
      var y = apres[i];
      if (!y || y.exercise_slug !== x.exercise_slug) { fautes.push('I213 : ordre changé'); return; }
      var sa = liste(x.series), sb = liste(y.series);
      if (!rp || x.exercise_slug !== rp.vers) {
        if (JSON.stringify(sa) !== JSON.stringify(sb)) fautes.push('I213 : ' + x.exercise_slug + ' a changé');
        return;
      }
      var vues = sb.map(function (t) { return JSON.stringify(t); });
      if (!sa.every(function (s) { var k = vues.indexOf(JSON.stringify(s)); if (k < 0) return false; vues[k] = null; return true; })) {
        fautes.push('I213 : ' + x.exercise_slug + ' a perdu une série');
      }
      var ta = sa.filter(function (s) { return Modele().estTravail(s); }), tb = sb.filter(function (s) { return Modele().estTravail(s); });
      if (tb.length !== ta.length + rp.ajout || tb.length > REPORT_MAX) fautes.push('I213 : ' + x.exercise_slug + ' à ' + tb.length + ' séries');
      var charges = {};
      ta.forEach(function (s) { charges[String(s.charge_kg === undefined ? null : s.charge_kg)] = true; });
      if (tb.some(function (s) { return !charges[String(s.charge_kg === undefined ? null : s.charge_kg)]; })) fautes.push('I213 : charge changée sur ' + x.exercise_slug);
    });
    return fautes;
  }

  // ── 16/11/2026 — LA CARTE DU COACH SUR L'ACCUEIL (I214, I215) ─────────────────────────────────────────────────
  // Elle remplace la ligne « Voir mes équilibres » : sous « Prochaine séance », UNE carte, la première qui PARLE de
  // `analyse.cartes` (l'ordre des familles), LE MÊME OBJET que dans « Ton parcours » (I215). « N autres › » : les cartes qui
  // parlent, comptées AVANT le plafond du réglage (sinon jamais en Prudent), moins celle-ci. Aucune carte (I214) : en séance, en
  // « Juste un carnet », avant que les routines soient chargées (son rang, et une carte par jour : `THAccueil`, 26/12/2026) ; jamais une carte de geste sur un exercice qu'une carte de variation de bloc
  // ouverte touche la même semaine (I145-I146 : une voix). Pur : l'écran lit, il ne décide rien.
  var TETE_DE_L_ACCUEIL = TITRE_DU_COACH;
  function enLaissePourLAccueil(analyse, contexte) {
    var x = contexte || {};
    if (!analyse || analyse.etat === 'carnet') return 'carnet';
    if (x.enSeance) return 'seance';
    if (x.routinesPretes !== true) return 'routines';
    return null;
  }
  // Ce que l'accueil dit d'une carte : le fait en UNE phrase, et le détail replié (« Détail »).
  function texteDeLAccueil(c) {
    var detail = [];
    if (c.kind === 'geste') detail = liste(c.phrases).slice(1);
    else {
      if (liste(c.reperes).length) detail = detail.concat(c.reperes);
      else if (c.repere) detail.push(c.repere + (c.tendance ? ' ' + c.tendance : ''));
      liste(c.causes).forEach(function (x) { if (x && x.texte) detail.push(x.texte); });
      liste(c.propositions).forEach(function (p) { liste(p.details).forEach(function (t) { detail.push(t); }); });
    }
    return { fait: c.court || c.fait, detail: c.detailAccueil || detail };
  }
  function carteDeLAccueil(analyse, contexte) {
    if (enLaissePourLAccueil(analyse, contexte)) return null;
    var exclus = liste(contexte && contexte.variations);
    var dispo = liste(analyse.cartes).filter(function (c) {
      return c && !(c.kind === 'geste' && c.geste && contient(exclus, c.geste.slug));
    });
    var c = dispo[0];
    if (!c) return null;
    var t = texteDeLAccueil(c);
    var tous = typeof analyse.nParlent === 'number' ? analyse.nParlent : liste(analyse.cartes).length;
    var horsAccueil = liste(analyse.cartes).length - dispo.length;
    return { carte: c, tete: TETE_DE_L_ACCUEIL, fait: t.fait, precision: (liste(c.propositions)[0] || {}).precision || null, detail: t.detail, autres: Math.max(0, tous - horsAccueil - 1) };
  }
  // I214 et I215, relus à part : rend la liste des fautes.
  function verifierCarteDeLAccueil(analyse, contexte, resultat) {
    var fautes = [];
    if (resultat === null || resultat === undefined) return fautes;
    if (Array.isArray(resultat)) fautes.push('I214 : plusieurs cartes sur l’accueil');
    var x = contexte || {};
    if (!analyse || analyse.etat === 'carnet') fautes.push('I214 : une carte en « Juste un carnet »');
    if (x.enSeance) fautes.push('I214 : une carte en séance');
    if (x.routinesPretes !== true) fautes.push('I214 : une carte avant les routines');
    if (resultat && liste(analyse && analyse.cartes).indexOf(resultat.carte) < 0) fautes.push('I215 : la carte de l’accueil n’est pas celle de « Ton parcours »');
    if (resultat && resultat.carte && resultat.carte.kind === 'geste' && resultat.carte.geste && contient(x.variations, resultat.carte.geste.slug)) {
      fautes.push('I214 : ' + resultat.carte.cle + ' parle avec une carte de variation du bloc');
    }
    return fautes;
  }

  // Après « Pas maintenant » : la fin du silence (le jour où la carte peut revenir), en date absolue. UNE source pour la phrase.
  // `rep` : la réponse ÉCRITE (`reponse(…, 'non', jour)`), dont le `refus` double le silence au 2ᵉ refus de suite (`silenceDe`).
  function finDuSilence(reglage, rep) {
    var r = Object.prototype.hasOwnProperty.call(REGLAGES, reglage) ? reglage : REGLAGE_PAR_DEFAUT;
    var d = rep && dateDe(String(rep.le || '').slice(0, 10));
    if (!d) return null;
    var f = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + 7 * silenceDe(r, rep)));
    return f.getUTCFullYear() + '-' + deux(f.getUTCMonth() + 1) + '-' + deux(f.getUTCDate());
  }
  function phraseDuSilence(reglage, rep, e) {
    if (e && estArretee(rep, e)) return 'Noté. Je ne te le propose plus. C’est écrit dans Profil, Mon coach.';
    var f = finDuSilence(reglage, rep);
    if (!f) return 'Noté.';
    var an = dateDe(String(rep.le).slice(0, 10)).getFullYear();
    var d = Modele().jourDit(f, { annee: an });
    return 'Noté. Je ne t’en reparle pas avant le ' + d + (/\.$/.test(d) ? '' : '.');
  }

  // ── L'ANALYSE ───────────────────────────────────────────────────────────────────────────────────────────────────
  // Rend `{ etat, reglage, quand, constats, cartes, calmes, nParlent }` (16/11/2026 : la ligne de l'écran Séances n'existe plus,
  // la carte de l'accueil se lit par `carteDeLAccueil`) :
  //   · `etat` : 'ok', 'peu' (moins de 4 semaines ou 12 séances : rien à dire), 'carnet' (Juste un carnet : aucune carte, les
  //     constats restent lisibles dans le Parcours) ;
  //   · `constats` : TOUTES les mesures en écart (le fait et son repère), qu'une carte parle ou non — les faits ne changent
  //     pas selon le réglage ;
  //   · `cartes` : celles qui PARLENT — l'écart tenu sur N des 8 semaines, pas en silence, dans l'ordre, au plus `cartes`
  //     du réglage —, avec leurs causes et leurs propositions ;
  //   · `calmes` : les mesures au-dessus des seuils (« Équilibré · rien à signaler »).
  function analyser(entree) {
    var e = entree || {};
    var reglage = reglageDe(e);
    var prep = preparer(e);
    var f0 = fenetreA(prep, 0);
    var carnet = e.intention === 'entretien';
    var sortie = { etat: carnet ? 'carnet' : 'ok', reglage: reglage, constats: [], cartes: [], calmes: [], quand: null, nParlent: 0 };
    // §9.27 quater — les cartes des gestes de la routine ne demandent pas 12 semaines de recul : 4 séances de la routine suffisent.
    // Elles suivent la mécanique des cartes (le silence de « Pas maintenant », le nombre de cartes du réglage, rien en carnet).
    var gestes = cartesDesGestes(prep);
    gestes.forEach(function (c) {
      c.silence = enSilence(e, reglage, c.cle);
      c.parle = !carnet && !c.silence;
    });
    if (!f0.valide) {
      sortie.etat = 'peu';
      // Un carnet se tait aussi ici ; une carte en silence ne s'affiche pas sans le reste de la section.
      var parlentPeu = carnet ? [] : gestes.filter(function (c) { return c.parle; });
      sortie.nParlent = parlentPeu.length;
      sortie.cartes = parlentPeu.slice(0, REGLAGES[reglage].cartes);
      return sortie;
    }
    sortie.quand = 'Tes ' + f0.semaines.length + ' dernières semaines · ' + f0.nbSeances + ' ' + Modele().pluriel(f0.nbSeances, 'séance');
    // PR 6 des mots : la sous-ligne datée (« du 20 juil. au 11 oct. ») — les semaines non nulles, plafonnées à J.
    sortie.quandDates = quandDesSemaines(f0.semaines, e.jour);

    var mesures = [];
    var evaluateurs = {};
    RAPPORTS.forEach(function (r) {
      var c = constatDeRapport(prep, r);
      if (!c) return;
      mesures.push(c);
      evaluateurs[r.cle] = function (k) { var ec = ecartDeRapport(prep, r, k); return !!ec && ec.ecart; };
    });
    MUSCLES_PRINCIPAUX.forEach(function (m) {
      var c = constatDeZero(prep, m);
      if (!c) return;
      mesures.push(c);
      evaluateurs[c.cle] = function (k) { var ec = ecartDeZero(prep, m, k); return !!ec && ec.ecart; };
    });
    var cp = constatDesPriorites(prep);
    if (cp) {
      mesures.push(cp);
      evaluateurs.priorites = function (k) { var t = prioritesATraine(prep, k); return !!t && t.traine.length > 0; };
    }

    // 188-2 : les jours, le temps, la fréquence, l'ordre. Chacun lit l'historique à sa façon (8 semaines finies, sans celles que
    // sa propre acceptation a fait repartir) ; sa mesure porte déjà son habitude.
    [['jours', constatDesJours], ['temps', constatDuTemps], ['frequence', constatDeFrequence], ['ordre', constatDOrdre]].forEach(function (x) {
      var c = x[1](prep, apresDe(e, x[0]));
      if (c) mesures.push(c);
    });

    // La séance qu'on ne fait jamais : sa carte prend la place de celles des muscles qu'elle porte. « Pas maintenant » dit avant à l'une d'elles vaut pour elle.
    var acceptee = apresDe(e, 'evitee');
    var evitee = constatDeLaSeanceEvitee(prep, mesures.filter(function (c) { return c.kind === 'zero' && c.ecart; }), acceptee);
    if (evitee) {
      evitee.refusee = mesures.some(function (c) { return c.kind === 'zero' && contient(evitee.muscles, c.muscle) && enSilence(e, reglage, c.cle); });
      mesures = mesures.filter(function (c) { return !(c.kind === 'zero' && contient(evitee.muscles, c.muscle)); }).concat([evitee]);   // en dernier : elle lit la carte des jours
      evaluateurs.evitee = function (k) { return evitee.muscles.some(function (m) { var ec = ecartDeZero(prep, m, k); return !!ec && ec.ecart; }); };
    }
    var jours = mesures.filter(function (c) { return c.cle === 'jours'; })[0] || null;

    var rangs = {};
    ['evitee', 'zero', 'rapport', 'priorites'].forEach(function (x, i) { rangs[x] = i; });
    var parlent = [];
    // Les gestes : déjà jugés (le seuil est leur habitude), ils rejoignent les constats et, s'ils parlent, l'ordre des familles.
    gestes.forEach(function (c) { sortie.constats.push(c); if (c.parle) parlent.push(c); });
    mesures.forEach(function (c) {
      if (!c.ecart) {
        if (c.calme) sortie.calmes.push({ cle: c.cle, kind: c.kind, titre: c.titre, texte: c.calme });
        else if (c.famille === 'equilibre') sortie.calmes.push({ cle: c.cle, kind: c.kind, titre: c.titre, texte: 'Équilibré · rien à signaler' });
        return;
      }
      var rep = reponseDe(e, c.cle);
      // Une carte acceptée repart de zéro ; un programme REFAIT (`programmeRefaitLe`) fait repartir toutes les cartes : les
      // autres, périmées, ne reviennent qu'avec une habitude neuve.
      var apres = rep && rep.r === 'oui' ? lundiDe(rep.le) : null;
      var refait = e.programmeRefaitLe ? lundiDe(e.programmeRefaitLe) : null;
      if (refait && (!apres || refait > apres)) apres = refait;
      if (c.famille === 'equilibre' && c.habitudeOk === undefined) c.habitude = habitudeDe(prep, evaluateurs[c.cle], apres);
      c.silence = enSilence(e, reglage, c.cle) || c.refusee === true;
      c.parle = !carnet && (c.habitudeOk === true || (!!c.habitude && c.habitude.tenu >= REGLAGES[reglage].habitude)) && !c.silence;
      if (evitee && contient(evitee.rapports, c.cle)) c.parle = false;
      if (c === evitee && (jours ? jours.parle === true : c.vientMoins)) c.parle = false;
      if (c.parle && zeroVouluParLeCoach(prep, c)) c.parle = false;
      sortie.constats.push(c);
      if (c.parle) parlent.push(c);
    });
    // Un muscle sans série : une seule ligne calme quand aucun n'est en écart.
    if (!evitee && !mesures.some(function (c) { return c.kind === 'zero' && c.ecart; }) && mesures.some(function (c) { return c.kind === 'zero'; })) {
      sortie.calmes.push({ cle: 'zero', kind: 'zero', titre: 'Un muscle sans série', texte: 'Aucun sur les ' + SEMAINES_ZERO + ' dernières semaines d’entraînement (' + quandDesSemaines(prep.semaines.slice(0, SEMAINES_ZERO), e.jour) + ').' });
    }
    // Les calmes de zéro par muscle ne se listent pas un par un.
    sortie.calmes = sortie.calmes.filter(function (x) { return !(x.kind === 'zero' && x.cle !== 'zero'); });

    parlent.sort(function (a, b) {
      return ORDRE_DES_FAMILLES.indexOf(a.famille) - ORDRE_DES_FAMILLES.indexOf(b.famille) ||
        rangs[a.kind] - rangs[b.kind] || (a.cle < b.cle ? -1 : 1);
    });
    // 16/11/2026 (B) — l'absorption : un retrait sans report du côté qui manque d'une carte d'équilibre qui parle ne parle pas seul.
    var cotes = cotesQuiManquent(prep, parlent);
    parlent = parlent.filter(function (c) {
      if (c.kind !== 'geste' || !c.geste || c.geste.type !== 'retrait' || c.report) return true;
      var eq = cotes.filter(function (x) { return x.manque(c.geste.slug); })[0];
      if (!eq) return true;
      c.parle = false;
      c.absorbeePar = eq.carte.cle;
      (eq.carte.absorbes || (eq.carte.absorbes = [])).push(c);
      return false;
    });
    // 16/11/2026 — combien parlent AVANT le plafond du réglage (« N autres › » de l'accueil).
    sortie.nParlent = parlent.length;
    sortie.cartes = parlent.slice(0, REGLAGES[reglage].cartes).map(function (c) {
      var g = garnir(prep, c);
      if (liste(g.absorbes).length) {
        // Le fait du geste remplace la cause générique (« X a été retiré à la main N fois. ») de la même lecture.
        var deja = g.absorbes.map(function (a) { return nomDe(e, a.geste.slug) + ' a été retiré à la main'; });
        g.causes = liste(g.causes).filter(function (x) { return !deja.some(function (d) { return String(x.texte).indexOf(d) === 0; }); })
          .concat(g.absorbes.map(function (a) { return { texte: a.fait, proposition: null, geste: a.cle }; }));
      }
      return g;
    });
    return sortie;
  }

  var api = {
    REGLAGES: REGLAGES,
    GESTES_FENETRE: GESTES_FENETRE,
    GESTES_SEUIL: GESTES_SEUIL,
    REPORT_MAX: REPORT_MAX,
    gesteDeLExercice: gesteDeLExercice,
    gestesRecurrents: gestesRecurrents,
    exerciceFaitDansLaSeance: exerciceFaitDansLaSeance,
    GESTES_SEMAINES_MIN: GESTES_SEMAINES_MIN,
    ROLES_DITS: ROLES_DITS,
    reponseAuGeste: reponseAuGeste,
    reponseAuGesteDatee: reponseAuGesteDatee,
    carteDeLAccueil: carteDeLAccueil,
    verifierCarteDeLAccueil: verifierCarteDeLAccueil,
    finDuSilence: finDuSilence,
    phraseDuSilence: phraseDuSilence, enSilence: enSilence,
    reponseAuGesteDe: reponseAuGesteDe,
    gestesRetenus: gestesRetenus, cartesArretees: cartesArretees, contexteDesRefus: contexteDesRefus,
    chauffesEnleveesDeLaRoutine: chauffesEnleveesDeLaRoutine,
    verifierGestes: verifierGestes,
    verifierLexique: verifierLexique,
    verifierRetrait: verifierRetrait,
    ORDRE_DES_FAMILLES: ORDRE_DES_FAMILLES,
    prevuDeLaRoutine: prevuDeLaRoutine,
    SEUIL_TIRAGE: SEUIL_TIRAGE,
    SEUIL_CHAINE: SEUIL_CHAINE,
    MARGE_DU_COACH: MARGE_DU_COACH,
    RAPPORTS: RAPPORTS,
    correctionCorrige: correctionCorrige,
    rapportsSousLaMarche: rapportsSousLaMarche,
    SEMAINES_FENETRE: SEMAINES_FENETRE,
    SEMAINES_MIN: SEMAINES_MIN,
    SEANCES_MIN: SEANCES_MIN,
    SEMAINES_ZERO: SEMAINES_ZERO,
    SEMAINES_HABITUDE: SEMAINES_HABITUDE,
    MUSCLES_PRINCIPAUX: MUSCLES_PRINCIPAUX,
    SEUIL_FREQUENCE: SEUIL_FREQUENCE,
    PART_ECOURTEE: PART_ECOURTEE,
    classesDe: classesDe,
    faitDAjout: faitDAjout,
    ajoutPropose: ajoutPropose,
    repsDeLaDerniereFois: repsDeLaDerniereFois,
    analyser: analyser,
    reponse: reponse,
    silenceDe: silenceDe
  };

  racine.THEquilibres = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
