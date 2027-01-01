// 74 — « SANS MARGE » COMPTE SES REPS (MOTEUR §17.4, révisé le 11/10/2026).
//
// Une série à fond compte ses reps, partout ; après elle, le coach ne monte
// pas, et ne recule pas à cause d'elle : quatre plafonds contre le calcul
// prudent (68B : une rep de moins à fond), dans `consigneDExercice`.
//
// La référence : `fixtures/cas-74-reel.json`, 79 séance-exercices notés
// à fond, et leur consigne attendue (`aujourdhui_74`) ; dates et identifiants inventés (23/12/2026). Le même fichier porte
// celle de `main` avant la règle (`aujourdhui_main`) : `verif74.js` le
// vérifiait au commit 1 (0 écart).
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const P = require('../../v2/js/palier.js');
const D = require('./fixtures/cas-74-reel.json');

// Le harnais de `verif74.js`, tel quel : les séries du fichier, en groupes de
// l'app, et la consigne trois jours après la séance.
function consigneDuCas(c) {
  const x = calculDuCas(c);
  const r = x.k;
  return { etat: r.etat, zone: r.zone, palier: r.palier, niveau: r.niveau, ligne: r.ligne,
           haut: r.haut && { charge: r.haut.charge, vise: r.haut.vise, k: r.haut.k } };
}
// La consigne brute du cas, avec sa référence de dates et son réglage : de
// quoi rédiger l'en-tête et la feuille « Pourquoi ».
function calculDuCas(c) {
  const ss = D.exercices[c.cle].seances.map((g) => ({
    seance: { id: g.id, debut: g.debut, fin: g.fin },
    series: g.series.map(([rang, type, ch, reps, rpe, res, dl]) => ({
      id: g.id + rang, rang, type_serie: type, charge_kg: ch, reps, rpe, ressenti: res, douleur: dl, validee_a: g.debut
    }))
  }));
  const mesure = ss.some((g) => g.series.some((s) => s.type_serie === 'travail' && s.charge_kg !== null))
    ? 'charge_reps' : 'reps';
  const avant = new Date(new Date(ss[c.jusqua].seance.debut).getTime() + 86400000 * 3).toISOString();
  const reglage = c.cle.startsWith('franc') ? 'franc' : 'normal';
  const k = M.consigneDExercice(ss.slice(0, c.jusqua + 1), null, avant, { mesure, reglage }).consigne;
  return { k, avant, reglage };
}
const esp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const phrasesDuCas = (c) => {
  const x = calculDuCas(c);
  return { gris: esp(M.libellesConsigne(x.k, x.avant).gris), etat: esp(M.pourquoiConsigne(x.k, x.reglage, x.avant).etat),
           tout: esp(JSON.stringify([M.libellesConsigne(x.k, x.avant), M.pourquoiConsigne(x.k, x.reglage, x.avant)])) };
};
const cas = (cle, jusqua) => D.cas.filter((c) => c.cle === cle && c.jusqua === jusqua)[0];

describe('74 — la concordance sur les 79 séance-exercices réels', () => {
  test('le fichier : 79 cas, chacun noté à fond sur sa dernière séance', () => {
    expect(D.cas).toHaveLength(79);
    D.cas.forEach((c) => {
      const g = D.exercices[c.cle].seances[c.jusqua];
      expect([c.cle, g.series.some((s) => s[4] === 10 || s[5] === 'reste_0')]).toEqual([c.cle, true]);
    });
  });

  // 149 (23/10/2026, décision d'Aurélien, 13 h 10) — EN FRANC, UNE SÉANCE SUFFIT à la carte du lest : le cas
  // `franc|releve_de_genoux_suspendu#7` (réglage franc, poids du corps, 12 reps à la dernière séance seulement) passe de
  // `etirement_reps` à `carte_lest`. Le fichier de référence ne se retouche pas ; l'écart est nommé ici, à sa valeur
  // exacte — un autre écart, ou celui-ci autrement, fait échouer le test.
  // 152 (23/10/2026, décision d'Aurélien) — UNE SÉRIE `echec` À 1 REP OU PLUS EST UNE SÉRIE DE TRAVAIL À FOND : elle entre
  // dans le palier. Deux cas du fichier portent une telle série (squat #14 : 130 × 1 à l'échec ; militaire #9 n'en porte pas
  // lui-même mais son historique, oui) ; leurs consignes bougent, à leur valeur exacte. Le fichier de référence ne se retouche pas.
  const ECHEC_152 = {
    'franc|squat_barre#14': { etat: 'progression', zone: 'lourd', palier: 130, niveau: 1, ligne: { charge: 130, vise: 2 }, haut: null },
    'franc|developpe_militaire_barre#9': { etat: 'nouvelle_zone', zone: 'volume', palier: 52.5, niveau: 9, ligne: { charge: 47.5, vise: 10 }, haut: null }
  };
  const FRANC_149 = {
    'franc|releve_de_genoux_suspendu#7': { etat: 'carte_lest', zone: 'volume', palier: 0, niveau: 12,
      ligne: { charge: 0, vise: 12 }, haut: null }
  };
  // 154 (24/10/2026, décision d'Aurélien) — L'EFFORT VISÉ : une dernière série dont la réserve notée est SOUS la visée
  // (MOTEUR §9.26) ne fait plus monter sur sa foi. Trois cas du fichier perdent leur test (`test_propose` → `progression`,
  // sans ligne haute) ; le fichier de référence ne se retouche pas, les écarts sont nommés à leur valeur exacte.
  const EFFORT_154 = {
    // 169 (25/10/2026, décision d'Aurélien) — LA SORTIE : la séance d'avant (01/09, 122,5 × 5, 5, 5 à RPE 9,5) finissait déjà
    // au haut de la zone avec R < V ; le 08/09 aussi (RPE 10) : la garde a eu lieu, le test est posé (125 × 3), un seul cran.
    'franc|developpe_couche_barre#35': { etat: 'test_propose', zone: 'lourd', palier: 122.5, niveau: 5, ligne: { charge: 122.5, vise: 5 }, haut: { charge: 125, vise: 3, k: 1 } },
    // 20/11/2026 (« Capacité tenue », MOTEUR §9.26 delta, I252) — `franc|squat_barre#24` RETROUVE sa référence (`aujourdhui_74`, test 115 × 3) : sa dernière
    // série retenue, 105 × 8 à RPE 10, tient sa capacité (8 + 0 ≥ 5 + 1) ; la garde de 154 n'a plus lieu. Le double cran vient des reps (+3 au-dessus du haut).
    'normal|kickbacks_poulie#9': { etat: 'progression', zone: 'series_longues', palier: 15, niveau: 20, ligne: { charge: 15, vise: 20 }, haut: null }
  };
  // 175 (28/10/2026, décision d'Aurélien du 26/10) — LE GROS CRAN (MOTEUR §9.7 bis) : un test dont le cran dépasse
  // (haut − bas) × 2,5 % se valide au plancher, et son « Si ça passe » vise ce plancher (et non le bas de la zone). Trois cas du
  // fichier perdent leurs reps visées au test ; le fichier de référence ne se retouche pas, les écarts sont nommés à leur valeur exacte.
  const GROS_175 = {
    'franc|elevation_laterale_poulie#6': { etat: 'test_propose', zone: 'series_longues', palier: 4.6, niveau: 16, ligne: { charge: 4.6, vise: 17 }, haut: { charge: 6.8, vise: 13, k: 1 } },
    'franc|developpe_couche_incline_haltere#9': { etat: 'test_propose', zone: 'volume', palier: 64, niveau: 11, ligne: { charge: 64, vise: 12 }, haut: { charge: 72, vise: 8, k: 1 } },
    'franc|curl_marteau_haltere#9': { etat: 'test_propose', zone: 'volume', palier: 32, niveau: 12, ligne: { charge: 32, vise: 12 }, haut: { charge: 36, vise: 8, k: 1 } }
  };
  // 180 (28/10/2026, décision d'Aurélien, MOTEUR §7.5, audit A-F-01) — SANS CHARGE RÉPÉTÉE, LA FRONTIÈRE DE CHAUFFE EST LA PREMIÈRE
  // SÉRIE PROBABLE DE TRAVAIL : une série plus légère APRÈS la plus lourde n'est pas une chauffe. La pyramide du squat du 22/04/2026
  // (60 × 10, 80 × 5, 100 × 2, 80 × 5, 60 × 10) gardait 100 × 2 pour palier — une exploration devenue la charge de travail, parce que
  // les séries qui suivaient avaient été jetées comme chauffes. Elle garde 80 (deux séries), et le 100 × 2 est l'exploration.
  // 186 (29/10/2026, décision d'Aurélien, MOTEUR §9.2) — LE SINGLE HORS PALIER : une série de 1 ou 2 reps à +15 % et plus de la charge de
  // travail (et à plus de deux crans) ne décide pas de la charge ; elle n'est plus l'exploration que la consigne teste. Deux cas du
  // fichier portent une telle série à l'échec — couché #9 : 140 × 1 après 120 × 5 (+17 %) ; militaire #9 : 70 × 2 après 52,5 × 10 (+33 %).
  // Le couché garde son test à 125 × 3 mais ne le lit plus comme le retest d'un test à 140 : `test_propose` au lieu de
  // `retest_un_cran` ; le militaire (nouvelle zone Volume) reporte 50 × 10, la charge réellement tenue à 10 reps, et non 47,5.
  // Le fichier de référence ne se retouche pas ; les écarts sont nommés à leur valeur exacte.
  const HORS_PALIER_186 = {
    'franc|developpe_couche_barre#9': { etat: 'test_propose', zone: 'lourd', palier: 120, niveau: 5, ligne: { charge: 120, vise: 5 }, haut: { charge: 125, vise: 3, k: 1 } },
    'franc|developpe_militaire_barre#9': { etat: 'nouvelle_zone', zone: 'volume', palier: 52.5, niveau: 9, ligne: { charge: 50, vise: 10 }, haut: null }
  };
  // 25/11/2026 (« Les chutes », MOTEUR §9.2 ter, décision d'Aurélien, seuil −2) — LE PLANCHER DE LA DERNIÈRE SÉRIE : une dernière série à −2 reps ou plus sur des séries stables ne descend jamais
  // la visée sous le niveau des séries d'avant, et la fois suivante garde SANS test (une fois, Franc : les trois cas sont en Franc). Le fichier de référence ne se retouche pas.
  //   incline #9 : 64 × 12, 11, 10 (−2) → tenue 64 × 12 (le test à 72 kg saute) ; curl poignets #13 : 20 × 20, 20, 15 (−5) → 20 × 20 (au lieu de 17) ; adduction #12 : 73 × 20, 20, 15 → 73 × 20 (au lieu de 17).
  const CHUTES_2511 = {
    'franc|developpe_couche_incline_haltere#9': { etat: 'tenue_apres_chute', zone: 'volume', palier: 64, niveau: 11, ligne: { charge: 64, vise: 12 }, haut: null },
    'franc|curl_poignets_paumes_vers_le_haut_assis#13': { etat: 'progression', zone: 'series_longues', palier: 20, niveau: 16, ligne: { charge: 20, vise: 20 }, haut: null },
    'franc|adduction_hanche#12': { etat: 'tenue_apres_chute', zone: 'series_longues', palier: 73, niveau: 16, ligne: { charge: 73, vise: 20 }, haut: null }
  };
  const FRONTIERE_180 = {
    'normal|squat_barre#9': { etat: 'progression', zone: 'volume', palier: 80, niveau: 5, ligne: { charge: 80, vise: 6 }, haut: null }
  };
  // 13/12/2026 (règle 3, zones 9-12 : quatre zones, le 8 en Mix, Séries longues dès 13) — la LECTURE de ces 22 séance-exercices réels change : les reps
  // gardent leur sens, les bornes bougent (8-10 → 9-12, 15-20 → 13-20, `volume` lu hypertrophie). Les charges ne bougent que par l'état (garde au lieu de
  // progression sous le plancher de la chute, `rejoint`/`attend` sans ligne quand une seule série reste dessous). Le fichier de référence ne se retouche pas ;
  // chaque écart est nommé à sa valeur exacte. Prend le pas sur les autres tables ci-dessus (elles décrivent l'ancienne géométrie).
  // 14/12/2026 (réserve unique, PRUDENCE.reserve) : le réglage Franc ne retire plus 1 de réserve à la série de travail (seul l'écart du test le fait) ;
  // une série « sans marge » ne tient plus la visée affichée (1 en Hypertrophie / Séries longues) : la ligne GARDE sa charge au lieu de proposer le test.
  const RESERVE_14_12 = {
    'franc|developpe_couche_incline_haltere#9': {"etat":"progression","zone":"hypertrophie","palier":64,"niveau":11,"ligne":{"charge":64,"vise":12},"haut":null},
    'franc|curl_poignets_paumes_vers_le_haut_assis#9': {"etat":"progression","zone":"series_longues","palier":20,"niveau":15,"ligne":{"charge":20,"vise":16},"haut":null},
    'franc|developpe_militaire_barre#9': {"etat":"nouvelle_zone","zone":"hypertrophie","palier":52.5,"niveau":9,"ligne":{"charge":50,"vise":9},"haut":null},
    'franc|adduction_hanche#12': {"etat":"progression","zone":"series_longues","palier":73,"niveau":16,"ligne":{"charge":73,"vise":20},"haut":null},
    'franc|curl_marteau_haltere#9': {"etat":"progression","zone":"hypertrophie","palier":32,"niveau":12,"ligne":{"charge":32,"vise":12},"haut":null},
    'franc|rowing_divergent_un_bras_machine#0': {"etat":"progression","zone":"hypertrophie","palier":73,"niveau":12,"ligne":{"charge":73,"vise":12},"haut":null},
    'franc|rowing_divergent_un_bras_machine#3': {"etat":"progression","zone":"hypertrophie","palier":79,"niveau":12,"ligne":{"charge":79,"vise":12},"haut":null}
  };
  // 26/12/2026 — deux cas (`developpe_couche_haltere` #10 et #13) en sont sortis : ils y figuraient sans leur ligne (« attend », toute la séance à la charge du test), le trou du
  // point 4 ; ils retrouvent la référence d'origine, au mot près.
  const ZONES_13_12 = {
    'franc|extension_jambes#7': {etat: 'etend', zone: 'mix', palier: 59, niveau: 8, ligne: {charge: 59, vise: 8}, haut: {charge: 66, vise: 7, k: 2}},
    'normal|squat_barre#9': {etat: 'progression', zone: 'hypertrophie', palier: 80, niveau: 5, ligne: {charge: 80, vise: 6}, haut: null},
    'franc|elevation_laterale_poulie#6': {etat: 'test_propose', zone: 'series_longues', palier: 4.6, niveau: 16, ligne: {charge: 4.6, vise: 17}, haut: {charge: 6.8, vise: 11, k: 1}},
    'franc|developpe_couche_haltere#14': {etat: 'garde', zone: 'hypertrophie', palier: 92, niveau: 9, ligne: {charge: 92, vise: 10}, haut: {charge: 100, vise: 9, k: 1}},
    'franc|souleve_de_terre_barre#24': {etat: 'nouvelle_zone', zone: 'hypertrophie', palier: 145, niveau: 10, ligne: {charge: 145, vise: 9}, haut: null},
    'franc|developpe_couche_barre#23': {etat: 'nouvelle_zone', zone: 'mix', palier: 100, niveau: 8, ligne: {charge: 100, vise: 6}, haut: null},
    'franc|developpe_couche_incline_haltere#9': {etat: 'tenue_apres_chute', zone: 'hypertrophie', palier: 64, niveau: 11, ligne: {charge: 64, vise: 12}, haut: null},
    'franc|developpe_couche_incline_haltere#19': {etat: 'progression', zone: 'mix', palier: 92, niveau: 6, ligne: {charge: 92, vise: 7}, haut: null},
    'franc|developpe_couche_incline_haltere#20': {etat: 'garde', zone: 'mix', palier: 80, niveau: 8, ligne: {charge: 80, vise: 8}, haut: {charge: 84, vise: 6, k: 1}},
    'franc|curl_poignets_paumes_vers_le_haut_assis#9': {etat: 'test_propose', zone: 'series_longues', palier: 20, niveau: 15, ligne: {charge: 20, vise: 16}, haut: {charge: null, vise: 13, k: 1}},
    'franc|curl_poignets_paumes_vers_le_haut_assis#12': {etat: 'test_propose', zone: 'series_longues', palier: 20, niveau: 20, ligne: {charge: 20, vise: 20}, haut: {charge: null, vise: 13, k: 1}},
    'franc|curl_poignets_paumes_vers_le_haut_assis#13': {etat: 'garde', zone: 'series_longues', palier: 20, niveau: 16, ligne: {charge: 20, vise: 17}, haut: {charge: 25, vise: 12, k: 1}},
    'franc|developpe_militaire_barre#9': {etat: 'nouvelle_zone', zone: 'hypertrophie', palier: 52.5, niveau: 9, ligne: {charge: 52.5, vise: 9}, haut: null},
    'franc|tractions#9': {etat: 'carte_lest', zone: 'mix', palier: 0, niveau: 8, ligne: {charge: 0, vise: 8}, haut: null},
    'franc|extension_mollets_debout_machine#10': {etat: 'rejoint', zone: 'series_longues', palier: 140.4, niveau: 15, ligne: {charge: 130.4, vise: 15}, haut: {charge: 140.4, vise: 15, k: 3}},
    'franc|extension_mollets_debout_machine#12': {etat: 'garde', zone: 'series_longues', palier: 140.4, niveau: 16, ligne: {charge: 140.4, vise: 17}, haut: {charge: 150.4, vise: 13, k: 1}},
    'franc|releve_de_genoux_suspendu#7': {etat: 'carte_lest', zone: 'hypertrophie', palier: 0, niveau: 12, ligne: {charge: 0, vise: 12}, haut: null},
    'franc|curl_marteau_haltere#9': {etat: 'test_propose', zone: 'hypertrophie', palier: 32, niveau: 12, ligne: {charge: 32, vise: 12}, haut: {charge: 36, vise: 7, k: 1}},
    'franc|rowing_divergent_un_bras_machine#0': {etat: 'test_propose', zone: 'hypertrophie', palier: 73, niveau: 12, ligne: {charge: 73, vise: 12}, haut: {charge: null, vise: 9, k: 1}},
    'franc|rowing_divergent_un_bras_machine#3': {etat: 'test_propose', zone: 'hypertrophie', palier: 79, niveau: 12, ligne: {charge: 79, vise: 12}, haut: {charge: null, vise: 9, k: 1}}
  };
  // 13/12/2026 (C6, I68 amendé) — UN TEST N'EST PROPOSÉ QUE S'IL EST TENABLE : à 4,6 kg × 16, le test à 6,8 kg (+48 %, 18 reps d'écart) : 16 − 18 < plancher (8). Aucun test : les reps montent (17). Deux cas réels sur 79 ; le fichier
  // de référence ne se retouche pas. Prend le pas sur les tables ci-dessus.
  const TENABLE_C6 = {
    'franc|elevation_laterale_poulie#6': { etat: 'progression', zone: 'series_longues', palier: 4.6, niveau: 16, ligne: { charge: 4.6, vise: 17 }, haut: null },
    // Le cas réel d'Aurélien : développé incliné haltères 64 × 11 → 72 kg (+12,5 %, 5 reps d'écart) : 11 − 5 = 6 reps à 64 kg, sous le plancher du test (7).
    // Avant, `tenue_apres_chute` (garde de la chute) ; le test n'est plus proposé : les reps montent d'abord (12), aucune ligne haute. Attendu inversé.
    'franc|developpe_couche_incline_haltere#9': { etat: 'progression', zone: 'hypertrophie', palier: 64, niveau: 11, ligne: { charge: 64, vise: 12 }, haut: null }
  };
  // 23/12/2026 — AU POIDS DU CORPS, la première série décide et les bornes sont celles du but : la consigne de ces cas est tenue par
  // `v2-poids-du-corps-bornes.test.js`, plus par cette table (le fichier de référence ne se retouche pas).
  // 27/12/2026 — LA GARDE « À FOND » NE DURE QU'UNE SÉANCE (`gardeAFond`) : la charge avait déjà été faite à fond la fois d'avant, la rep de plus revient. Ces cas seulement.
  const UNE_SEANCE_2712 = {
    'franc|developpe_couche_haltere#11': { etat: 'progression', zone: 'hypertrophie', palier: 88, niveau: 10, ligne: { charge: 88, vise: 11 }, haut: null },
    'franc|developpe_couche_haltere#12': { etat: 'attend', zone: 'hypertrophie', palier: 92, niveau: 8, ligne: { charge: 88, vise: 10 }, haut: { charge: 92, vise: 9, k: 2 } },
    'franc|developpe_couche_barre#34': { etat: 'garde', zone: 'lourd', palier: 122.5, niveau: 5, ligne: { charge: 122.5, vise: 5 }, haut: { charge: 125, vise: 4, k: 1 } },
    'franc|tirage_poitrine_bras_tendus_poulie#10': { etat: 'progression', zone: 'series_longues', palier: 36, niveau: 10, ligne: { charge: 36, vise: 11 }, haut: null },
    'franc|developpe_militaire_barre#10': { etat: 'progression', zone: 'hypertrophie', palier: 52.5, niveau: 10, ligne: { charge: 52.5, vise: 11 }, haut: null }
  };
  // 27/12/2026 — LA CHARGE NOUVELLE DÈS LA PREMIÈRE SÉRIE (delta 2026-12-27-charge-nouvelle-des-la-premiere-serie) : un essai passé, ou le haut de la zone, change la charge de TOUTES les séries.
  const CHARGE_NOUVELLE_2712 = {
    'franc|developpe_couche_haltere#10': { etat: 'progression', zone: 'hypertrophie', palier: 88, niveau: 10, ligne: { charge: 88, vise: 11 }, haut: null },
    'franc|developpe_couche_haltere#12': { etat: 'progression', zone: 'hypertrophie', palier: 92, niveau: 8, ligne: { charge: 92, vise: 9 }, haut: null },
    'franc|developpe_couche_haltere#13': { etat: 'progression', zone: 'hypertrophie', palier: 92, niveau: 10, ligne: { charge: 92, vise: 11 }, haut: null },
    'franc|presse_a_cuisses#22': { etat: 'progression', zone: 'hypertrophie', palier: 275.7, niveau: 12, ligne: { charge: 295.7, vise: 12 }, haut: null },
    'franc|souleve_de_terre_barre#9': { etat: 'progression', zone: 'lourd', palier: 140, niveau: 5, ligne: { charge: 145, vise: 5 }, haut: null },
    'franc|developpe_couche_barre#9': { etat: 'progression', zone: 'lourd', palier: 120, niveau: 5, ligne: { charge: 125, vise: 3 }, haut: null },
    'franc|developpe_couche_barre#34': { etat: 'progression', zone: 'lourd', palier: 122.5, niveau: 5, ligne: { charge: 125, vise: 3 }, haut: null },
    'franc|developpe_couche_barre#35': { etat: 'progression', zone: 'lourd', palier: 122.5, niveau: 5, ligne: { charge: 125, vise: 3 }, haut: null },
    'franc|squat_barre#36': { etat: 'progression', zone: 'lourd', palier: 125, niveau: 5, ligne: { charge: 130, vise: 5 }, haut: null },
    'franc|squat_barre#37': { etat: 'progression', zone: 'lourd', palier: 130, niveau: 4, ligne: { charge: 130, vise: 5 }, haut: null },
    'franc|developpe_couche_incline_haltere#20': { etat: 'progression', zone: 'mix', palier: 80, niveau: 8, ligne: { charge: 84, vise: 6 }, haut: null },
    'franc|extension_mollets_debout_machine#10': { etat: 'progression', zone: 'series_longues', palier: 140.4, niveau: 15, ligne: { charge: 140.4, vise: 15 }, haut: null },
    'franc|extension_mollets_debout_machine#12': { etat: 'progression', zone: 'series_longues', palier: 140.4, niveau: 16, ligne: { charge: 150.4, vise: 13 }, haut: null },
    'franc|hack_squat_machine#9': { etat: 'progression', zone: 'hypertrophie', palier: 122.6, niveau: 10, ligne: { charge: 127.6, vise: 10 }, haut: null },
    'franc|ecarte_machine#11': { etat: 'progression', zone: 'series_longues', palier: 107, niveau: 12, ligne: { charge: 107, vise: 13 }, haut: null }
  };
  // 31/12/2026 — SOUS UN GROS CRAN, LES REPS DÉJÀ FAITES RESTENT (delta 2026-12-31-les-reps-suivent-l-effort) : 50 kg × 15 fait, la série restée à 50 kg vise 15, plus 12. Un cas sur 79.
  const REPS_QUI_RESTENT_3112 = {
    'franc|extensions_une_jambe#9': { etat: 'etend', zone: 'hypertrophie', palier: 50, niveau: 15, ligne: { charge: 50, vise: 15 }, haut: { charge: 54.6, vise: 11, k: 2 } }
  };
  // 31/12/2026 — « ME POUSSER » NE PERD PLUS SA MONTÉE APRÈS UNE FIN À −2 (delta 2026-12-31-me-pousser-monte-et-la-charge-ratee-ne-revient-pas). La séance d'avant (122,5 × 5, 4, 4, 3) demande maintenant
  // 125 kg dès la première série : 125 × 2 y est donc un raté à la charge nouvelle, et la règle du 27/12 (« première série ratée, l'ancienne ») rend 122,5. Un cas sur 79.
  const ME_POUSSER_3112 = {
    'franc|developpe_couche_barre#33': { etat: 'progression', zone: 'lourd', palier: 125, niveau: 2, ligne: { charge: 122.5, vise: 4 }, haut: null }
  };
  const auCorps = (r) => !!r && r.palier === 0;
  test('0 écart avec `aujourdhui_74` (état, zone, palier, niveau, ligne, haut)', () => {
    const attendu = (c) => ME_POUSSER_3112[c.cle + '#' + c.jusqua] || REPS_QUI_RESTENT_3112[c.cle + '#' + c.jusqua] || CHARGE_NOUVELLE_2712[c.cle + '#' + c.jusqua] || UNE_SEANCE_2712[c.cle + '#' + c.jusqua] || TENABLE_C6[c.cle + '#' + c.jusqua] || RESERVE_14_12[c.cle + '#' + c.jusqua] || ZONES_13_12[c.cle + '#' + c.jusqua] || CHUTES_2511[c.cle + '#' + c.jusqua] || HORS_PALIER_186[c.cle + '#' + c.jusqua] || FRONTIERE_180[c.cle + '#' + c.jusqua] || GROS_175[c.cle + '#' + c.jusqua] || EFFORT_154[c.cle + '#' + c.jusqua] || ECHEC_152[c.cle + '#' + c.jusqua] || FRANC_149[c.cle + '#' + c.jusqua] || c.aujourdhui_74;
    const ecarts = D.cas
      .map((c) => ({ c, r: consigneDuCas(c) }))
      .filter(({ c, r }) => !auCorps(r) && JSON.stringify(r) !== JSON.stringify(attendu(c)))
      .map(({ c, r }) => c.cle + '#' + c.jusqua + ' : ' + JSON.stringify(r));
    expect(ecarts).toEqual([]);
  });

  // Le témoin : la règle change bien quelque chose — sans elle, le calcul de
  // `main` diffère de la référence sur la majorité des cas.
  test('témoin : `aujourdhui_main` et `aujourdhui_74` diffèrent sur 53 cas', () => {
    const differents = D.cas.filter((c) => JSON.stringify(c.aujourdhui_main) !== JSON.stringify(c.aujourdhui_74));
    expect(differents).toHaveLength(53);
  });

  // Retouche 74 (12/10/2026) — la limite 2 vaut aussi pour un test sans charge
  // chiffrée : c'est un cran au-dessus, plus lourd que tout ce qui a été fait.
  test('limite 2 : un test « au cran du dessus » sans charge est plus lourd — curl poignets 12/09, rowing divergent 10/10', () => {
    const curl = cas('franc|curl_poignets_paumes_vers_le_haut_assis', 11);
    const rowing = cas('franc|rowing_divergent_un_bras_machine', 5);
    expect(D.exercices[curl.cle].seances[11].debut.slice(0, 10)).toBe('2025-07-12');
    expect(D.exercices[rowing.cle].seances[5].debut.slice(0, 10)).toBe('2025-08-09');
    expect(consigneDuCas(curl)).toMatchObject({ etat: 'progression', haut: null, ligne: { charge: 20, vise: 16 } });
    expect(consigneDuCas(rowing)).toMatchObject({ etat: 'progression', haut: null, ligne: { charge: 81.3, vise: 12 } });
  });
});

describe('74 — les exemples du MOTEUR §17.4', () => {
  test('couché 01/09/2026, test 125 × 3 à RPE 10 : plus d’étirement à 122,5 ; déjà 125 à fond la fois d’avant, l’essai s’installe sur toutes les séries (27/12/2026)', () => {
    const c = cas('franc|developpe_couche_barre', 34);
    expect(D.exercices[c.cle].seances[34].debut.slice(0, 10)).toBe('2025-07-01');
    const r = consigneDuCas(c);
    expect([r.etat, r.ligne]).toEqual(['progression', { charge: 125, vise: 3 }]);
    expect(c.aujourdhui_main.etat).toBe('etirement');
  });

  test('soulevé 10/01/2026, 160 × 3 à RPE 10 : le test est gardé à 160 × 3 (plus de retest à 145)', () => {
    const c = cas('franc|souleve_de_terre_barre', 13);
    const r = consigneDuCas(c);
    expect([r.etat, r.haut]).toEqual(['garde', { charge: 160, vise: 3, k: 1 }]);
    expect(c.aujourdhui_main.haut).toEqual({ charge: 145, vise: 3, k: 1 });
  });

  test('couché 08/09/2026, 122,5 × 6, 5, 5 à RPE 10 : niveau 5 (68B : 4), la charge nouvelle posée par la sortie (169)', () => {
    const c = cas('franc|developpe_couche_barre', 35);
    const r = consigneDuCas(c);
    // 169 : le niveau reste 5 ; le test, lui, est posé par la sortie de la garde (deux séances de suite au haut, R < V).
    expect([r.niveau, r.ligne]).toEqual([5, { charge: 125, vise: 3 }]);
    expect(c.aujourdhui_main.niveau).toBe(4);
  });
});

describe('74 — les plafonds, sur une ligne de 80 kg en zone Volume', () => {
  const se = (j, series) => ({ debut: '2026-09-' + j + 'T17:00:00+00:00', palier: 80, series });
  const p = (kg, r, rpe) => ({ charge_kg: kg, reps: r, rpe: rpe === undefined ? null : rpe, role: 'palier' });
  const ex = (kg, r, rpe) => ({ charge_kg: kg, reps: r, rpe: rpe === undefined ? null : rpe, role: 'exploration' });
  const H = [se('01', [p(80, 10), p(80, 10), p(80, 10)]), se('08', [p(80, 10), p(80, 10), p(80, 10)])];
  const pour = (derniere) => M.consigneApresAFond(H.concat([se('15', derniere)]), '2026-09-20T17:00:00+00:00',
    { reglage: 'normal', equipement: 'barre', correction: null });

  test('80 × 10, 10, 10 à fond : 80 × 10 visé (pas 11), niveau 10', () => {
    const k = pour([p(80, 10, 10), p(80, 10, 10), p(80, 10, 10)]);
    expect([k.etat, k.niveau, k.ligne]).toEqual(['progression', 10, { charge: 80, vise: 10 }]);
  });

  test('témoins : sans effort noté, ou à RPE 9,5, la rep de plus — les plafonds ne jouent que sur une série à fond', () => {
    expect(pour([p(80, 10), p(80, 10), p(80, 10)]).ligne).toEqual({ charge: 80, vise: 11 });
    expect(pour([p(80, 10, 9.5), p(80, 10, 9.5), p(80, 10, 9.5)]).ligne).toEqual({ charge: 80, vise: 11 });
  });

  test('une charge plus légère n’est pas plafonnée : 100 × 3 à fond ne ramène pas la visée de 80 kg × 10', () => {
    expect(pour([p(80, 10), p(80, 10), p(80, 10), ex(100, 3, 10)]).ligne).toEqual({ charge: 80, vise: 11 });
  });

  test('le calcul prudent n’existe qu’à un endroit : `repsPrudentes`, et `repsComptees` rend les reps faites', () => {
    expect(P.repsPrudentes({ reps: 10, rpe: 10 })).toBe(9);
    expect(P.repsComptees({ reps: 10, rpe: 10 })).toBe(10);
  });
});

// Retouche 74 (12/10/2026) — la feuille « Pourquoi » dit les reps faites.
describe('74 — les phrases : plus aucun « compté », « sans marge » pour un test fait à fond', () => {
  // Les cinq cas réels qui disaient « compté N » après la règle 74. La forme
  // du test fait à fond : « Ton test : {charge} × {reps}, sans marge. », puis la
  // suite en phrase séparée — sans « à RPE 10 ».
  const CINQ = [
    ['franc|presse_a_cuisses', 19, 'Ton test : 285,7 kg × 12, sans marge. '],
    ['franc|presse_a_cuisses', 22, 'Tu as fait 295,7 kg × 12, sans marge : assez pour ta zone, '],
    ['franc|developpe_couche_barre', 13, 'Ton test : 125 kg × 4, sans marge. '],
    ['franc|extensions_une_jambe', 9, 'Ton test : 54,6 kg × 12, sans marge. '],
    ['franc|leg_curl_allonge_machine', 9, 'Ton test : 50 kg × 12, sans marge. ']
  ];

  test('les cinq cas réels : « Ton test : {charge} × {reps}, sans marge. » puis la suite, plus « compté N »', () => {
    CINQ.forEach(([cle, j, debut]) => {
      const p = phrasesDuCas(cas(cle, j));
      expect([cle, j, p.etat.startsWith(debut)]).toEqual([cle, j, true]);
      expect([cle, j, /compté/.test(p.tout)]).toEqual([cle, j, false]);
    });
    expect(esp(phrasesDuCas(cas('franc|presse_a_cuisses', 19)).etat)).toBe('Ton test : 285,7 kg × 12, sans marge. ' +
      'Dans ta zone : il gagne une série. La nouvelle charge gagne tes séries une par séance, de la dernière à la première.');
  });

  test('sur les 79 cas, aucune phrase de test ne dit « à RPE 10 »', () => {
    const avec = D.cas.filter((c) => /Ton test[^"]*à RPE/.test(phrasesDuCas(c).tout)).map((c) => c.cle + '#' + c.jusqua);
    expect(avec).toEqual([]);
  });

  test('sur les 79 cas, aucune phrase ne dit « compté »', () => {
    const avec = D.cas.filter((c) => /compté/.test(phrasesDuCas(c).tout)).map((c) => c.cle + '#' + c.jusqua);
    expect(avec).toEqual([]);
  });

  // L'adduction du 15/09 (cas 12) : 73 × 20, 20, 15 à RPE 10. Le calcul prudent y voit une chute (19, 19, 14), pas les reps faites (−5, 25 %) : la phrase ne dit jamais
  // « je ne compte pas » d'une ligne qui compte la dernière série. 25/11/2026 (§9.2 ter) : la dernière série à −5 sur des séries stables ne descend pas la visée sous
  // celle des séries d'avant : 73 × 20 (avant : 73 × 17), « la dernière sans marge » et « tu restes ».
  test('l’adduction (cas 12) : plus « Je ne compte pas la dernière série » pour une ligne qui la compte', () => {
    const c = cas('franc|adduction_hanche', 12);
    expect(consigneDuCas(c)).toMatchObject({ etat: 'progression', niveau: 16, ligne: { charge: 73, vise: 20 } });
    const p = phrasesDuCas(c);
    expect(p.gris).toBe('73 kg × 15, sans marge. Je garde 73 kg la prochaine fois.');
    expect(p.tout).not.toMatch(/Je ne (la )?compte pas/);
  });
});
