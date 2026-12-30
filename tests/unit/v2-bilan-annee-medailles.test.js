/** @jest-environment node */
//
// BILANS-V2 §8 (PR « Ton année en 3D », commit 3) — LES MÉDAILLES DE L'ANNÉE (`faits.medaillesDeLAnnee`), LE PAS D'UNE PILE (`faits.pasDeLaPile`,
// pur) et LA SALLE DES SCÈNES (`faits.salleDeLaScene` : disques présents, barre, crans d'haltères). Des fixtures SYNTHÉTIQUES.

process.env.TZ = 'Europe/Paris';

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
require('../../v2/js/bilans.js');
const Bilans = global.THBilans;
const Faits = require('../../v2/js/faits.js');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', mouvement: 'squat', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: [] },
  { slug: 'rowing_barre', nom: 'Rowing (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'curl_halteres', nom: 'Curl (Haltères)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['biceps'], muscles_secondaires: [] },
  { slug: 'rowing_haltere', nom: 'Rowing Un Bras (Haltère)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'developpe_couche_un_bras_haltere', nom: 'Développé couché un bras (haltère)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'presse', nom: 'Presse (Machine)', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'tirage_poulie', nom: 'Tirage (Poulie)', equipement: 'poulie', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'dips_lestes', nom: 'Dips lestés', equipement: 'aucun', charge: 'ajoutee', mesure: 'charge_reps', muscles_primaires: ['triceps'], muscles_secondaires: [] },
  { slug: 'presse_smith', nom: 'Développé (Smith)', equipement: 'machine_smith', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'tractions_assistees', nom: 'Tractions assistées', equipement: 'machine', charge: 'assistance', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);
const ANNEE = Bilans.periodeDeLAnnee(2026);
const AUJ = new Date(2026, 11, 31, 12);

let n = 0;
// Une séance : `[jour, [[slug, charge, reps]…], statut?]`.
function seance(jour, series, statut) {
  const id = 's' + (++n);
  return { id, jour, statut: statut || 'terminee', series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x[0],
    charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 })) };
}
function chaqueSemaine(de, a, fn) {
  const out = [];
  let k = 0;
  for (let d = new Date(de + 'T12:00:00Z'); d <= new Date(a + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7)) out.push(seance(d.toISOString().slice(0, 10), fn(k++, d.toISOString().slice(0, 10))));
  return out;
}
function corpusDe(seances) {
  const sc = [], series = [];
  seances.slice().sort((a, b) => (a.jour < b.jour ? 1 : -1)).forEach((s) => {
    sc.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', statut: s.statut });
    s.series.forEach((x) => series.push(x));
  });
  return { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id),
           catalogue: () => INDEX, journal: [] };
}

// ═══ Les médailles ═══════════════════════════════════════════════════════════
describe('faits.medaillesDeLAnnee — une médaille = une série médaillée (§8)', () => {
  test('une série qui bat DEUX records est UNE médaille ; le total compte les séries', () => {
    const f = Faits.creer();
    const s = chaqueSemaine('2025-01-02', '2025-12-25', () => [['developpe_couche_barre', 60, 5]])
      .concat([seance('2026-03-05', [['developpe_couche_barre', 62.5, 5]]), seance('2026-03-12', [['developpe_couche_barre', 60, 5]])]);
    const c = corpusDe(s);
    const seanceDuRecord = c.seances.find((x) => x.debut.slice(0, 10) === '2026-03-05');
    const lues = f.recordsDeLaSeance(c, { id: seanceDuRecord.id, debut: seanceDuRecord.debut, series: c.seriesDe(seanceDuRecord.id) });
    expect(lues).toHaveLength(1);
    expect(lues[0].records.length).toBeGreaterThanOrEqual(2);   // charge à reps ET charge max : la même série
    expect(f.medaillesDeLAnnee(c, ANNEE, AUJ, {}).total).toBe(1);
  });
  test('la période : une médaille de 2025 ne compte pas ; la séance en cours non plus ; sans record, 0', () => {
    const f = Faits.creer();
    const base = chaqueSemaine('2024-01-04', '2024-12-26', () => [['developpe_couche_barre', 60, 5]]);
    const s = base.concat([seance('2025-12-30', [['developpe_couche_barre', 70, 5]]),
      seance('2026-05-01', [['developpe_couche_barre', 75, 5]], 'en_cours')]);
    expect(f.medaillesDeLAnnee(corpusDe(s), ANNEE, AUJ, {})).toEqual({ total: 0, exercices: 0, medailles: [] });
  });

  // 2026 : de quoi remplir les trois du premier plan, dans un autre ordre que celui des exercices.
  //   squat      : le `charge` de l'année (≥ 10 séries, un record de 130 contre 110 en 2025) — plus gros écart (20), EXCLU
  //   militaire  : le gain d'`avance` — un 80 contre 55 (écart 25), EXCLU
  //   presse     : 2025 : 100 → 2026 : 120 (écart 20)
  //   rowing     : 2025 : 60 → 2026 : 72 (écart 12)
  //   couché     : 2025 : 60 → 2026 : 62,5 puis 70 (écarts 2,5 puis 7,5 : UNE médaille au premier plan, la plus grosse)
  //   curl       : 2025 : 20 → 2026 : 26 (écart 6) : le quatrième : hors du premier plan
  function annee() {
    const s = chaqueSemaine('2025-01-02', '2025-12-25', (k) => [
      ['squat_barre', 100, 5], ['squat_barre', 110, 3], ['developpe_militaire_barre', 50, 5], ['developpe_militaire_barre', 55, 3],
      ['developpe_couche_barre', 60, 5], ['presse', 100, 10], ['rowing_barre', 60, 8], ['curl_halteres', 20, 10],
      ['rowing_haltere', 30, 8], ['tirage_poulie', 40, 10]]);
    const deux = chaqueSemaine('2026-01-01', '2026-12-24', (k) => [
      ['squat_barre', k === 2 ? 130 : 105, k === 2 ? 3 : 5], ['squat_barre', 108, 3], ['developpe_militaire_barre', k === 4 ? 80 : 55, k === 4 ? 3 : 5],
      ['developpe_militaire_barre', 55, 3], ['developpe_couche_barre', k === 10 ? 62.5 : (k === 20 ? 70 : 60), 5],
      ['presse', k === 6 ? 120 : 100, 10], ['rowing_barre', k === 8 ? 72 : 60, 8], ['curl_halteres', k === 12 ? 26 : 20, 10],
      ['rowing_haltere', 30, k === 5 ? 11 : 8], ['tirage_poulie', 40, k === 9 ? 11 : 10]]);
    return s.concat(deux);
  }
  const AUTRES = { priorites: ['squat_barre', 'developpe_militaire_barre'], compte: 'u' };

  test('l’exercice de `charge` (squat) et celui d’`avance` (militaire) sont exclus du premier plan', () => {
    const f = Faits.creer(), c = corpusDe(annee());
    const b = f.bilanDePeriode(c, ANNEE, AUJ, AUTRES);
    expect(b.charge.slug).toBe('squat_barre');
    expect(b.avance.choisi.slug).toBe('developpe_militaire_barre');
    const m = f.medaillesDeLAnnee(c, ANNEE, AUJ, AUTRES);
    expect(m.medailles.map((x) => x.slug)).not.toContain('squat_barre');
    expect(m.medailles.map((x) => x.slug)).not.toContain('developpe_militaire_barre');
  });
  test('UN calcul : le total est celui de `medaillesDeLaListe` sur `recordsDeLaSeance`, et de `repartitionDesMedailles`', () => {
    const f = Faits.creer(), c = corpusDe(annee());
    const m = f.medaillesDeLAnnee(c, ANNEE, AUJ, AUTRES);
    const entrees = [];
    c.seances.forEach((se) => { if (se.debut >= '2026') f.recordsDeLaSeance(c, { id: se.id, debut: se.debut, series: c.seriesDe(se.id) }).forEach((x) => entrees.push(x)); });
    const par = f.medaillesDeLaListe(entrees);
    expect(m.total).toBe(par.total);
    expect(m.exercices).toBe(par.parExercice.length);
    expect(m.total).toBe(f.repartitionDesMedailles(c, '2026-01-01', '2026-12-31').total);
    expect(m.total).toBeGreaterThanOrEqual(7);
  });
  test('les trois du premier plan : les plus gros gains RELATIFS `(valeur − ancien) ÷ ancien`, un exercice une seule fois', () => {
    const f = Faits.creer();
    const m = f.medaillesDeLAnnee(corpusDe(annee()), ANNEE, AUJ, AUTRES);
    // Les gains : rowing haltère 8 → 11 reps (+38 %), curl 20 → 26 (+30 %), presse et rowing barre (+20 %, la plus récente : le rowing).
    // Relatif : le curl passe devant la presse, que l'écart brut (20 kg contre 6) mettait devant.
    expect(m.medailles.map((x) => [x.slug, x.types[0].cle, Math.round(x.ecart * 100)])).toEqual([
      ['rowing_haltere', 'reps', 38], ['curl_halteres', 'lourde', 30], ['rowing_barre', 'lourde', 20]]);
    expect(m.medailles[0]).toMatchObject({ charge: 30, reps: 11, ancien: 8 });
    expect(new Set(m.medailles.map((x) => x.slug)).size).toBe(m.medailles.length);
  });
  test('DISCRIMINANT (BLM-1) — une tenue au premier plan : aucune rep, aucune charge, jamais « poids du corps × 0 »', () => {
    const c = corpusDe([seance('2025-05-01', [['dips_lestes', null, null]]), seance('2026-05-01', [['dips_lestes', null, null]])]);
    const fiche = Modele.indexerExercices(CATALOGUE.concat([{ slug: 'gainage', nom: 'Gainage', equipement: 'aucun', mesure: 'duree', muscles_primaires: ['abdominaux'], muscles_secondaires: [] }]));
    c.catalogue = () => fiche;
    c.series.forEach((x, i) => { x.exercise_slug = 'gainage'; x.duree_s = c.seances.find((q) => q.id === x.session_id).debut < '2026' ? 45 : 60; });
    const m = Faits.creer().medaillesDeLAnnee(c, ANNEE, AUJ, { compte: 'u', categoriesPrincipales: [Modele.categorieDActivite(fiche.gainage)] });
    expect(m.medailles).toHaveLength(1);
    expect(m.medailles[0]).toMatchObject({ slug: 'gainage', charge: null, reps: null, duree: 60, ancien: 45 });
  });
  test('une catégorie hors objectif compte au total mais n’a pas de place au premier plan ; un objectif qui la porte la garde', () => {
    const f = Faits.creer(), c = corpusDe(annee());
    const avec = f.medaillesDeLAnnee(c, ANNEE, AUJ, AUTRES);
    const index = Modele.indexerExercices(CATALOGUE.map((x) => (x.slug === 'curl_halteres' ? Object.assign({}, x, { nature: 'cardio', mesure: 'distance_temps' }) : x)));
    const horsObjectif = Object.assign({}, c, { catalogue: () => index });
    const sans = Faits.creer().medaillesDeLAnnee(horsObjectif, ANNEE, AUJ, AUTRES);
    expect(avec.medailles.map((x) => x.slug)).toContain('curl_halteres');
    expect(sans.medailles.map((x) => x.slug)).not.toContain('curl_halteres');
    expect(sans.total).toBe(avec.total);
    // Forme : les sorties sont le programme, elles restent aux médailles.
    const forme = Faits.creer().medaillesDeLAnnee(horsObjectif, ANNEE, AUJ, Object.assign({}, AUTRES, { categoriesPrincipales: Modele.categoriesPrincipalesDe(['forme']) }));
    expect(forme.medailles.map((x) => x.slug)).toContain('curl_halteres');
  });
  test('la forme : types, exercice, charge, reps, jour, ancien ; les types sont ceux de la règle', () => {
    const f = Faits.creer();
    const m = f.medaillesDeLAnnee(corpusDe(annee()), ANNEE, AUJ, AUTRES);
    expect(m.medailles[1]).toMatchObject({ slug: 'curl_halteres', exercice: 'Curl (Haltères)', charge: 26, reps: 10, ancien: 20, jour: '2026-03-26' });
    m.medailles.forEach((x) => { expect(x.types.length).toBeGreaterThan(0); expect(x).not.toHaveProperty('niveau'); });
  });
  test('l’exclusion suit le bilan : d’autres priorités, d’autres exclus (le rowing devient `charge`, un des deux gros écarts revient)', () => {
    const f = Faits.creer(), c = corpusDe(annee());
    const autres = { priorites: ['rowing_barre'], compte: 'u' };
    const b = f.bilanDePeriode(c, ANNEE, AUJ, autres);
    expect(b.charge.slug).toBe('rowing_barre');
    const slugs = f.medaillesDeLAnnee(c, ANNEE, AUJ, autres).medailles.map((x) => x.slug);
    expect(slugs).not.toContain('rowing_barre');
    expect(slugs).not.toContain(b.avance.choisi.slug);
    expect(slugs).not.toContain(b.avance.choisi.slug);
  });
  test('mémorisée AVEC le bilan : le même objet tant que le corpus, le jour et les priorités ne changent pas', () => {
    const f = Faits.creer(), c = corpusDe(annee());
    const a = f.medaillesDeLAnnee(c, ANNEE, AUJ, AUTRES);
    expect(f.medaillesDeLAnnee(c, ANNEE, AUJ, AUTRES)).toBe(a);
    // D'autres priorités : un autre bilan, donc un autre calcul.
    const b = f.medaillesDeLAnnee(c, ANNEE, AUJ, { priorites: ['curl_halteres'], compte: 'u' });
    expect(b).not.toBe(a);
  });
});

// ═══ Le pas d'une pile ═══════════════════════════════════════════════════════
// 19/12/2026 : la scène lit le MÊME cran que le coach (`Moteur.cranDeLExercice`), plus un `pasDeLaPile` à elle (le mode des écarts entre TOUTES les charges).
describe('faits.salleDeLaScene — le pas d’une pile est celui du coach (la plus lourde charge de chaque séance)', () => {
  const f = Faits.creer();
  const BASIC_FIT = { ma_salle: { barre_kg: 20, disques_absents: [] } };
  const pasDe = (seances, slug) => f.salleDeLaScene(corpusDe(seances), BASIC_FIT, slug || 'presse', [100], AUJ).pas;
  test('les crans de la plus lourde charge de chaque séance : le pas de la personne', () => {
    const l = (cran) => [0, 1, 2, 3, 4, 5].map((i) => seance('2026-0' + (i + 1) + '-10', [['presse', 60 + i * cran, 10]]));
    expect(pasDe(l(5))).toBe(5);
    expect(pasDe(l(2.5))).toBe(2.5);
    expect(pasDe(l(7.5))).toBe(7.5);
  });
  test('⚠️ DISCRIMINANT — des chauffes tapées à la main (60 % arrondi à 5) ne changent pas le cran d’une pile de 7,5', () => {
    const l = [0, 1, 2, 3, 4, 5].map((i) => { const w = 60 + i * 7.5; return seance('2026-0' + (i + 1) + '-10', [['presse', Math.round(w * 0.5 / 5) * 5, 10], ['presse', Math.round(w * 0.75 / 5) * 5, 8], ['presse', w, 10]]); });
    expect(pasDe(l)).toBe(7.5);
  });
  test('un historique pauvre dit le repli du matériel : moins de 3 écarts répétés', () => {
    const l = [60, 65, 70].map((v, i) => seance('2026-0' + (i + 1) + '-10', [['presse', v, 10]]));
    expect(pasDe(l)).toBe(5);
    expect(pasDe([])).toBe(5);
    expect(pasDe([], 'tirage_poulie')).toBe(2.5);
  });
});

// ═══ La salle d'une scène ════════════════════════════════════════════════════
describe('faits.salleDeLaScene — la salle d’une scène (barre, disques présents, pas de la pile, crans d’haltères)', () => {
  const f = Faits.creer();
  const BASIC_FIT = { ma_salle: { barre_kg: 20, disques_absents: [25, 15, 1, 0.5, 0.25] } };
  const vide = corpusDe([]);
  test('la barre : sa masse et les disques PRÉSENTS de la salle, du plus lourd au plus léger (Basic-Fit)', () => {
    const s = f.salleDeLaScene(vide, BASIC_FIT, 'squat_barre', [140, 145], AUJ);
    expect(s).toEqual({ kind: 'barre', barre: 20, disques: [20, 10, 5, 2.5, 1.25], place: 'debout' });
  });
  test('les disques viennent de la salle : un autre profil, d’autres disques ; sans salle, ceux par défaut', () => {
    expect(f.salleDeLaScene(vide, { ma_salle: { barre_kg: 15, disques_absents: [25, 20, 15, 1, 0.5, 0.25] } }, 'squat_barre', [100], AUJ))
      .toEqual({ kind: 'barre', barre: 15, disques: [10, 5, 2.5, 1.25], place: 'debout' });
    const defaut = f.salleDeLaScene(vide, {}, 'squat_barre', [100], AUJ);
    expect(defaut.barre).toBe(20);
    expect(defaut.disques).toEqual([20, 10, 5, 2.5, 1.25]);
  });
  test('le lest : les disques présents, sans barre', () => {
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'dips_lestes', [20, 30], AUJ)).toEqual({ kind: 'lest', disques: [20, 10, 5, 2.5, 1.25] });
  });
  test('une machine : le pas de l’historique de la FENÊTRE du matériel (12 mois), et le nombre de plaques qu’il faut', () => {
    // Il y a plus de 12 mois : des écarts de 10 (hors fenêtre) ; récemment : des écarts de 2,5.
    const vieux = [40, 50, 60, 70, 80, 90, 100].map((v, i) => seance('2024-0' + (i + 1) + '-10', [['presse', v, 10]]));
    const recent = [100, 102.5, 105, 107.5, 110].map((v, i) => seance('2026-0' + (i + 1) + '-10', [['presse', v, 10]]));
    const s = f.salleDeLaScene(corpusDe(vieux.concat(recent)), BASIC_FIT, 'presse', [105, 110], AUJ);
    expect(s).toEqual({ kind: 'machine', pas: 2.5, nb: 44 });   // 110 ÷ 2,5
  });
  test('machine sans historique : le repli du matériel (5 kg une machine, 2,5 une poulie)', () => {
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'presse', [100], AUJ)).toEqual({ kind: 'machine', pas: 5, nb: 20 });
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'tirage_poulie', [50], AUJ)).toEqual({ kind: 'machine', pas: 2.5, nb: 20 });
  });
  test('des haltères : le rack numérote la PAIRE notée (+2 jusqu’à 20 kg, +4 au-delà) et garde les charges notées', () => {
    const s = f.salleDeLaScene(vide, {}, 'curl_halteres', [20, 30], AUJ);
    expect(s.kind).toBe('halteres');
    expect(s.paire).toBe(true);
    expect(s.crans).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 30]);   // 30 est noté : il y est, même hors du pas de 4
  });
  test('des haltères déclarés (par haltère) : la paire = 2 × la tranche déclarée', () => {
    const s = f.salleDeLaScene(vide, { ma_salle: { halteres: { max: 20, pas: 5 } } }, 'curl_halteres', [30], AUJ);
    expect(s.crans).toEqual([10, 20, 30]);   // 5, 10, 15 par haltère → 10, 20, 30 la paire (jusqu'à 30)
  });
  test('un seul haltère noté (elle l’a dit) : l’haltère tenu, +1 jusqu’à 10 kg puis +2 ; sinon, à un bras, les deux ensemble (30/12/2026)', () => {
    expect(f.salleDeLaScene(vide, {}, 'developpe_couche_un_bras_haltere', [14], AUJ).paire).toBe(true);
    const s = f.salleDeLaScene(vide, { reglages_exercices: { developpe_couche_un_bras_haltere: { halteres: 'un' } } }, 'developpe_couche_un_bras_haltere', [14], AUJ);
    expect(s.paire).toBe(false);
    expect(s.crans).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14]);
  });
  test('14/12/2026 : le rowing haltère se note en paire (+2 jusqu’à 20 kg)', () => {
    const s = f.salleDeLaScene(vide, {}, 'rowing_haltere', [14], AUJ);
    expect(s.paire).toBe(true);
    expect(s.crans.slice(0, 7)).toEqual([2, 4, 6, 8, 10, 12, 14]);
  });
  test('aucune scène : aide, Smith ; exercice inconnu : null', () => {
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'tractions_assistees', [20], AUJ)).toEqual({ kind: null });
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'presse_smith', [60], AUJ)).toEqual({ kind: null });
    expect(f.salleDeLaScene(vide, BASIC_FIT, 'inconnu', [60], AUJ)).toBeNull();
  });
});
