/** @jest-environment node */
//
// 95 — LE MOTEUR DES BILANS DE PÉRIODE (`v2/js/bilans.js`, BILANS-V1) et son entrée (`faits.js`, `entreeDuBilan`,
// `bilanDePeriode`, `faitsDuJeuDeLaPeriode`). Des fixtures SYNTHÉTIQUES : l'année pleine, l'année incomplète, moins de
// 2 mois, une pesée encadrante, la pesée proche avec « ≈ », l'absence de pesée, les haltères en total.

process.env.TZ = 'Europe/Paris';

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
const Poids = require('../../v2/js/poids.js');
const Parcours = require('../../v2/js/parcours.js');
const Bilans = require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');
const Jeu = require('../../v2/js/jeu.js');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps',
    muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps',
    muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', equipement: 'barre', mesure: 'charge_reps',
    muscles_primaires: ['ischio_jambiers'], muscles_secondaires: ['fessiers'] },
  { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', equipement: 'barre', mesure: 'charge_reps',
    muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: [] },
  { slug: 'developpe_couche_halteres', nom: 'Développé Couché (Haltère)', equipement: 'haltere', mesure: 'charge_reps',
    muscles_primaires: ['pectoraux'], muscles_secondaires: [] }
];

// Une séance : `[jour, [[slug, charge, reps, type?]…], titre?]` → l'entrée du moteur.
let n = 0;
function seance(jour, series, titre) {
  const id = 's' + (++n);
  return { id, jour, titre: titre || null, series: series.map((x, i) => ({ id: id + '-' + i, session_id: id,
    exercise_slug: x[0], charge_kg: x[1], reps: x[2], type_serie: x[3] || 'travail', rang: i + 1 })) };
}
// Une séance par semaine (le jeudi) de `de` à `a`, avec `fn(semaine)` → ses séries.
function chaqueSemaine(de, a, fn) {
  const out = [];
  let k = 0;
  for (let d = new Date(de + 'T12:00:00Z'); d <= new Date(a + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7)) {
    out.push(seance(d.toISOString().slice(0, 10), fn(k++)));
  }
  return out;
}
const ANNEE = Bilans.periodeDeLAnnee(2026);
const bilan = (seances, autres) => Bilans.bilanDeLaPeriode(Object.assign({ periode: ANNEE, aujourdhui: '2026-12-31',
  seances, exercices: CATALOGUE, pesees: [], paris: [] }, autres || {}));

// ── L'année pleine : 2025 et 2026, chaque semaine ───────────────────────────
const PLEINE = chaqueSemaine('2025-01-02', '2025-12-25', (k) => [
  ['squat_barre', 120, 5], ['squat_barre', 120, 3], ['developpe_couche_barre', 100, 5], ['developpe_couche_barre', 90, 8],
  ['souleve_de_terre_barre', 160, 3], ['developpe_militaire_barre', 60, 5],
  ['developpe_couche_halteres', 40, 6], ['developpe_couche_halteres', 35, 10], ['squat_barre', 60, 5, 'echauffement']
]).concat(chaqueSemaine('2026-01-01', '2026-12-24', (k) => [
  ['squat_barre', k > 40 ? 140 : 130, 5], ['squat_barre', 140, 3], ['developpe_couche_barre', 100, 5],
  ['developpe_couche_barre', 92.5, 8], ['souleve_de_terre_barre', k === 20 ? 170 : 165, 3],
  ['developpe_militaire_barre', 60, 5], ['developpe_couche_halteres', 50, 6], ['developpe_couche_halteres', 36, 10]
]));

describe('95 — l’année pleine (2026 contre 2025)', () => {
  const b = bilan(PLEINE);
  test('la comparaison se fait contre 2025', () => {
    expect(b.versus.mode).toBe('precedente');
    expect(b.versus.libelle).toBe('2025');
    expect(b.versus.moisDeDonnees).toBe(24);
  });
  test('les tonnes, l’objet de l’échelle, mois par mois', () => {
    const ici = PLEINE.filter((s) => s.jour >= '2026-01-01');
    const kg = Bilan.volumeDetail([].concat(...ici.map((s) => s.series))).kg;
    expect(b.tonnes.kg).toBe(kg);
    // BILANS-V2 §1.2 : `elephants` n'existe plus ; l'objet vient de l'échelle (≈ 4 à 10 exemplaires, jamais moins de 2).
    expect(b.tonnes.elephants).toBeUndefined();
    expect(b.tonnes.objet.n).toBe(Math.round(kg / 1000 / b.tonnes.objet.masse));
    expect(b.tonnes.objet.phrase).toBe('≈ ' + Modele.nombreGroupe(b.tonnes.objet.n) + ' ' + b.tonnes.objet.pluriel);
    expect(b.mois.liste).toHaveLength(12);
    expect(b.mois.plusLourd.kg).toBe(Math.max(...b.mois.liste.map((m) => m.kg)));
    expect(b.mois.enCours).toBe('2026-12');
  });
  test('reps et séries de travail (jamais une chauffe)', () => {
    expect(b.reps.series).toBe(52 * 8);
    expect(b.reps.reps).toBe(52 * (5 + 3 + 5 + 8 + 3 + 5 + 6 + 10));
  });
  test('le profil : QUATRE bandes (5 ou moins, 6 à 8, 9 à 12, 13 et plus) — des parts qui font 100', () => {
    expect([b.profil.lourdes, b.profil.moyennes, b.profil.hautes, b.profil.longues]).toEqual([63, 25, 12, 0]);
    expect(b.profil.premier).toBe('lourdes');
    expect(b.profil.egalite).toBeNull();
  });
  test('le profil : les 13 reps et plus ont leur bande ; chaque série est rangée par `Modele.bandeDeReps`', () => {
    const s = chaqueSemaine('2026-01-01', '2026-03-26', () => [['squat_barre', 100, 5], ['squat_barre', 100, 8], ['developpe_couche_barre', 60, 12],
      ['developpe_couche_barre', 60, 12], ['developpe_couche_barre', 60, 13], ['developpe_couche_barre', 60, 20]]);
    const p = bilan(s).profil;
    expect([p.lourdes, p.moyennes, p.hautes, p.longues]).toEqual([17, 17, 33, 33]);
    expect(p.lourdes + p.moyennes + p.hautes + p.longues).toBe(100);
    expect(p.premier).toBeNull();
    expect(p.egalite).toEqual(['hautes', 'longues']);
  });
  test('le muscle et l’exercice de l’année', () => {
    expect(b.muscles[0].muscle).toBe('pectoraux');
    // À séances égales, le plus de reps.
    expect(b.exercices[0]).toEqual({ slug: 'developpe_couche_halteres', nom: 'Développé Couché (Haltère)', seances: 52, reps: 52 * 16 });
    expect(b.exercices[1]).toEqual({ slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', seances: 52, reps: 52 * 13 });
    expect(b.exercices).toHaveLength(3);
  });
  test('les barres : la plus lourde, de ta vie, le total et son écart à 2025', () => {
    expect(b.barres.tete).toMatchObject({ slug: 'souleve_de_terre_barre', charge: 170, vie: true, avant: 160 });
    const couche = b.barres.lignes.find((l) => l.slug === 'developpe_couche_barre');
    expect(couche).toMatchObject({ charge: 100, avant: 100, vie: false });
    expect(b.barres.total).toEqual({ charge: 140 + 100 + 170, avant: 120 + 100 + 160, ecart: 30 });
  });
  test('ce qui a le plus avancé : les haltères, la charge notée est déjà la paire (245 : aucun doublement)', () => {
    expect(b.avance.tete).toMatchObject({ slug: 'developpe_couche_halteres', reps: 6, de: 40, a: 50 });
    expect(b.avance.suivants[0]).toMatchObject({ slug: 'squat_barre', reps: 3, de: 120, a: 140 });
    // Le soulevé et le militaire n'ont qu'un nombre de reps : pas comparables à reps égales.
    expect(b.avance.compares).toBe(3);
    expect(b.avance.progressent).toBe(3);
  });
  test('sans pesée : aucun % du poids de corps', () => {
    b.barres.lignes.forEach((l) => expect(l.pdc).toBeNull());
  });
  test('⚠️ jamais le nombre de séances de l’année, ni la durée', () => {
    expect(JSON.stringify(Object.keys(b))).not.toMatch(/seances|temps|duree|assiduite/);
  });
});

describe('95 — l’année incomplète : début contre fin', () => {
  const s = chaqueSemaine('2026-03-05', '2026-10-29', (k) => [['squat_barre', 100 + (k > 17 ? 10 : 0), 5],
    ['squat_barre', 90 + (k > 17 ? 10 : 0), 8], ['developpe_couche_barre', 80, 5]]);
  const b = bilan(s, { aujourdhui: '2026-11-15' });
  test('moins de 12 mois de données : le début de l’année contre sa fin', () => {
    expect(b.versus.mode).toBe('debut_fin');
    expect(b.versus.qu).toBe('qu’en début d’année');
    expect(b.mois.liste).toHaveLength(11);
    expect(b.mois.enCours).toBe('2026-11');
  });
  test('le squat avance, le couché ne bouge pas', () => {
    expect(b.avance.tete).toMatchObject({ slug: 'squat_barre', de: 90, a: 100, reps: 8 });
    expect(b.avance.compares).toBe(1);   // le couché, à une seule fourchette, ne se compare pas
    expect(b.barres.lignes.find((l) => l.slug === 'squat_barre')).toMatchObject({ charge: 110, avant: 100, vie: false });
  });
});

describe('95 — moins de 2 mois de données : les faits seulement', () => {
  const s = chaqueSemaine('2026-10-01', '2026-10-29', () => [['squat_barre', 100, 5], ['developpe_couche_barre', 80, 5],
    ['souleve_de_terre_barre', 120, 5]]);
  const b = bilan(s, { aujourdhui: '2026-10-30' });
  test('aucune comparaison, nulle part', () => {
    expect(b.versus.mode).toBe('aucune');
    expect(b.avance).toBeNull();
    b.barres.lignes.forEach((l) => expect(l.avant).toBeNull());
    expect(b.barres.total).toEqual({ charge: 300, avant: null, ecart: null });
    expect(b.tonnes.kg).toBe(5 * 5 * 300);
  });
});

describe('95 — le poids du jour', () => {
  test('deux pesées qui encadrent la perf (60 j au plus de chaque côté) : interpolées, sans « ≈ »', () => {
    expect(Poids.poidsAutourDe([{ jour: '2026-05-01', poids: 100 }, { jour: '2026-06-30', poids: 94 }], '2026-05-31'))
      .toEqual({ poids: 97, approx: false });
  });
  test('la pesée du jour même', () => {
    expect(Poids.poidsAutourDe([{ jour: '2026-05-31', poids: 98 }], '2026-05-31')).toEqual({ poids: 98, approx: false });
  });
  test('⚠️ une pesée à plus de 60 j n’encadre pas : la plus proche à 45 j au plus, avec « ≈ »', () => {
    expect(Poids.poidsAutourDe([{ jour: '2026-03-01', poids: 90 }, { jour: '2026-06-20', poids: 96 }], '2026-06-01'))
      .toEqual({ poids: 96, approx: true });
  });
  test('rien à 45 j ni de pesées encadrantes : pas de %', () => {
    expect(Poids.poidsAutourDe([{ jour: '2026-03-01', poids: 90 }, { jour: '2026-09-20', poids: 96 }], '2026-06-01')).toBeNull();
    expect(Poids.poidsAutourDe([], '2026-06-01')).toBeNull();
  });
  test('dans le bilan : le % du jour de la perf', () => {
    const b = bilan(PLEINE, { pesees: [{ jour: '2026-05-01', poids: 100 }, { jour: '2026-06-01', poids: 100 }] });
    const sdt = b.barres.lignes.find((l) => l.slug === 'souleve_de_terre_barre');
    expect(sdt.jour).toBe('2026-05-21');
    expect(sdt.pdc).toEqual({ pct: 170, approx: false });
    const mil = b.barres.lignes.find((l) => l.slug === 'developpe_militaire_barre');
    expect(mil.jour).toBe('2026-01-01');
    expect(mil.pdc).toBeNull();
  });
});

// 29/11/2026 (« Les paris en coulisse ») — le compte du coach n'est plus un écran de période : un seul compte, depuis le début
// (`faits.parisDuCoach`, Profil › À propos de ton coach). Le bilan de période n'en porte plus.
describe('95 — le coach n\u2019est plus un écran de période', () => {
  test('le bilan ne porte plus de `coach`, même avec des paris dans l\u2019entrée', () => {
    const b = bilan(PLEINE, { paris: [{ jour: '2026-09-26', predite: 5, observee: 5 }, { jour: '2026-10-01', predite: 5, observee: 4 }] });
    expect(b.coach).toBeUndefined();
    expect(bilan(PLEINE).coach).toBeUndefined();
  });
});

describe('95 — la règle « moins pratiqué » et les reps égales sont celles de « Ton parcours »', () => {
  test('pratique()', () => {
    expect(Parcours.pratique(10, 4)).toBe('moins');
    expect(Parcours.pratique(2, 6)).toBe('nouveau');
    expect(Parcours.pratique(6, 4)).toBe('peu');
    expect(Parcours.pratique(6, 6)).toBeNull();
  });
  test('un exercice délaissé ne compte pas dans ce qui a le plus avancé', () => {
    const rowing = { slug: 'rowing_barre', nom: 'Rowing (Barre)', equipement: 'barre', mesure: 'charge_reps',
                     muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] };
    const s = PLEINE.concat(chaqueSemaine('2025-01-03', '2025-12-26', () => [['rowing_barre', 60, 10], ['rowing_barre', 70, 6]]))
      .concat(chaqueSemaine('2026-01-03', '2026-02-26', () => [['rowing_barre', 80, 10], ['rowing_barre', 90, 6]]));
    const b = Bilans.bilanDeLaPeriode({ periode: ANNEE, aujourdhui: '2026-12-31', seances: s,
      exercices: CATALOGUE.concat([rowing]), pesees: [], paris: [] });
    expect(b.avance.compares).toBe(3);
    expect(b.avance.tete.slug).toBe('developpe_couche_halteres');
  });
});

describe('95 — l’entrée assemblée par les faits', () => {
  const seances = [], series = [];
  PLEINE.forEach((s) => {
    seances.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', titre: 'Séance ' + s.id });
    s.series.forEach((x) => series.push(x));
  });
  seances.push({ id: 'en-cours', debut: '2026-12-30T17:00:00Z', statut: 'en_cours' });
  const index = Modele.indexerExercices(CATALOGUE);
  const c = { seances, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id),
              catalogue: () => index, journal: [] };
  const f = Faits.creer();
  test('mêmes chiffres que le moteur appelé directement ; la séance en cours n’entre pas', () => {
    const e = f.entreeDuBilan(c, ANNEE, new Date(2026, 11, 31, 12), { pesees: [{ date: '2026-05-21', poids_kg: 100 }] });
    expect(e.seances.find((s) => s.id === 'en-cours')).toBeUndefined();
    expect(e.pesees).toEqual([{ jour: '2026-05-21', poids: 100 }]);
    const b = f.bilanDePeriode(c, ANNEE, new Date(2026, 11, 31, 12), { pesees: [{ date: '2026-05-21', poids_kg: 100 }] });
    expect(b.tonnes).toEqual(bilan(PLEINE).tonnes);
    expect(b.seance.titre).toMatch(/^Séance s/);
    expect(f.bilanDePeriode(c, ANNEE, new Date(2026, 11, 31, 12), { pesees: [{ date: '2026-05-21', poids_kg: 100 }] })).toBe(b);
  });
  test('les faits du jeu au début et à la fin de la période', () => {
    const j = f.faitsDuJeuDeLaPeriode(c, ANNEE, new Date(2026, 11, 31, 12));
    expect(j.debut.seances.every((s) => s.debut < '2026-01-01')).toBe(true);
    // Comme `faitsDuJeu` sur tout le corpus : la séance en cours y entre (le jeu la lit ainsi).
    expect(j.fin.seances.length).toBe(105);
    const a = Jeu.etatDuJeu(j.debut), b = Jeu.etatDuJeu(j.fin);
    expect(b.niveau.niveau).toBeGreaterThanOrEqual(a.niveau.niveau);
  });
  test('le record de charge d’une barre est celui de la table (`recordsDeLExercice(...).lourde`)', () => {
    const b = f.bilanDePeriode(c, ANNEE, new Date(2026, 11, 31, 12), {});
    const sdt = f.seancesDuSlug(c, 'souleve_de_terre_barre');
    const lourde = Modele.recordsDeLExercice(sdt, new Date(2026, 11, 31), Modele.optionsDeRecord(index.souleve_de_terre_barre)).lourde;
    expect(b.barres.tete.charge).toBe(lourde.charge);
  });
});

describe('97 — les heures et les jours à la salle (BILANS-V1, 15/10/2026)', () => {
  // Heure de Paris : 23:30 UTC le 14 octobre est le 15 octobre à Paris.
  const seances = [
    { id: 'a', debut: '2026-03-02T17:00:00Z', fin: '2026-03-02T18:30:00Z', statut: 'terminee' },   // 1 h 30
    { id: 'b', debut: '2026-03-02T19:00:00Z', fin: '2026-03-02T20:00:00Z', statut: 'terminee' },   // même jour, 1 h
    { id: 'c', debut: '2026-03-05T17:00:00Z', fin: null, statut: 'terminee' },                     // sans fin
    { id: 'd', debut: '2026-03-07T08:00:00Z', fin: '2026-03-07T14:00:00Z', statut: 'terminee' },   // 6 h : pas d'heures
    { id: 'e', debut: '2026-03-09T08:00:00Z', fin: '2026-03-09T13:00:00Z', statut: 'terminee' },   // 5 h pile : compte
    { id: 'f', debut: '2026-10-14T23:30:00Z', fin: '2026-10-15T00:30:00Z', statut: 'terminee' },   // le 15 à Paris
    { id: 'g', debut: '2026-03-10T17:00:00Z', statut: 'en_cours' },                                // en cours : rien
    { id: 'h', debut: '2025-12-31T17:00:00Z', fin: '2025-12-31T18:00:00Z', statut: 'terminee' }    // l'année d'avant
  ];
  const f = Faits.creer();
  // 119 — chaque séance porte une série de musculation (la règle « à la salle » depuis le 16/10/2026).
  const indexS = Modele.indexerExercices(CATALOGUE);
  const seriesDe = (id) => [{ id: id + '-1', session_id: id, exercise_slug: 'squat_barre', charge_kg: 100, reps: 5,
                              type_serie: 'travail', rang: 1 }];
  const c = { seances, seriesDe, catalogue: () => indexS };
  test('deux séances le même jour : UN jour ; sans fin : le jour, pas d’heures ; 6 h : le jour, pas d’heures', () => {
    expect(f.tempsALaSalle(c, '2026-01-01', '2026-12-31')).toEqual({ jours: 5, minutes: 90 + 60 + 300 + 60 });
  });
  test('le jour civil de Paris, et la fenêtre de la période', () => {
    expect(f.tempsALaSalle(c, '2026-10-15', '2026-10-15')).toEqual({ jours: 1, minutes: 60 });
    expect(f.tempsALaSalle(c, '2026-10-14', '2026-10-14')).toEqual({ jours: 0, minutes: 0 });
    expect(f.tempsALaSalle(c, '2025-01-01', '2025-12-31')).toEqual({ jours: 1, minutes: 60 });
  });
  test('l’entrée du bilan le porte, borné à aujourd’hui ; le moteur le rend, sans comparaison', () => {
    const e = f.entreeDuBilan({ seances, series: [], seriesDe, catalogue: () => indexS }, ANNEE,
      new Date(2026, 2, 8, 12), {});
    expect(e.salle).toEqual({ jours: 3, minutes: 150 });
    const b = Bilans.bilanDeLaPeriode(Object.assign({}, e, { salle: { jours: 180, minutes: 260 * 60 } }));
    expect(b.salle).toEqual({ jours: 180, heures: 260, joursEntiers: 11 });
  });
});

// ── 119 (audit du 16/10/2026) — les mesures en durée et en distance ─────────
// Aurélien, 16/10 : « Pour l'exercice du mois, le tapis ne devrait pas apparaître. »
const CAT_119 = CATALOGUE.concat([
  { slug: 'tapis_roulant', nom: 'Tapis de Course', equipement: 'machine', charge: 'aucune', mesure: 'distance_temps',
    muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'randonnee', nom: 'Randonnée', equipement: null, charge: 'aucune', mesure: 'distance_temps',
    muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'planche', nom: 'Planche', equipement: null, charge: 'aucune', mesure: 'temps',
    muscles_primaires: ['abdominaux'], muscles_secondaires: [] },
  { slug: 'tractions', nom: 'Tractions', equipement: null, charge: 'corps', mesure: 'reps',
    muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] }
]);
// Une série en durée ou en distance : `[slug, null, null]`, puis ses colonnes.
function seance119(jour, series) {
  const s = seance(jour, series.map((x) => [x[0], x[1], x[2]]));
  s.series.forEach((x, i) => { if (series[i][3]) Object.assign(x, series[i][3]); });
  return s;
}
const OCTOBRE = Bilans.periodeDuMois('2026-10');
const bilan119 = (seances, periode) => Bilans.bilanDeLaPeriode({ periode: periode || OCTOBRE, aujourdhui: '2026-12-31',
  seances, exercices: CAT_119, pesees: [], paris: [] });

describe('119 — F1/F3 : l’exercice du mois, de l’année se mesure en reps, classé par le chiffre affiché', () => {
  // 8 séances : le tapis (10 min, 1 km) et la planche à CHACUNE ; le squat 3 fois (30 reps), le couché 5 fois (10).
  const jours = ['2026-10-01', '2026-10-03', '2026-10-06', '2026-10-08', '2026-10-10', '2026-10-13', '2026-10-15', '2026-10-17'];
  const oct = jours.map((j, k) => seance119(j, [
    ['tapis_roulant', null, null, { duree_s: 600, distance_m: 1000 }],
    ['planche', null, null, { duree_s: 60 }],
    k < 3 ? ['squat_barre', 100, 10] : ['developpe_couche_barre', 80, 2],
    k < 3 ? ['squat_barre', 100, 10] : ['developpe_couche_barre', 80, 2],
    k < 3 ? ['squat_barre', 100, 10] : ['tractions', null, 1]
  ]));
  test('ni le tapis ni la planche : seulement charge × reps et reps seules', () => {
    const slugs = bilan119(oct).exercices.map((x) => x.slug);
    expect(slugs).not.toContain('tapis_roulant');
    expect(slugs).not.toContain('planche');
  });
  test('le mois se classe par ses reps (le chiffre qu’il montre), pas par ses séances', () => {
    expect(bilan119(oct).exercices).toEqual([
      { slug: 'squat_barre', nom: 'Squat (Barre)', seances: 3, reps: 90 },
      { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', seances: 5, reps: 20 },
      { slug: 'tractions', nom: 'Tractions', seances: 5, reps: 5 }
    ]);
  });
  // DISCRIMINANT (le banc de mutation l'a exigé : sans lui, « au moins une rep » suffisait à écarter le tapis, et le
  // filtre de la mesure ne se voyait pas) — une planche dont la série porte des REPS (saisie quand le catalogue
  // manquait, la « pureté des mesures » de l'audit 02) et un exercice inconnu du catalogue : ni l'une ni l'autre.
  test('une durée saisie avec des reps, ou un exercice inconnu : jamais l’exercice du mois', () => {
    const impur = jours.map((j) => seance119(j, [['planche', null, 60], ['inconnu_x', 50, 40], ['squat_barre', 100, 5]]));
    expect(bilan119(impur).exercices.map((x) => x.slug)).toEqual(['squat_barre']);
  });
  test('l’année montre les séances puis les reps, elle se classe ainsi', () => {
    expect(bilan119(oct, ANNEE).exercices.map((x) => x.slug)).toEqual(['developpe_couche_barre', 'tractions', 'squat_barre']);
  });
});

test('le cardio de tête, séance par séance : deux séries d’une séance font une sortie, l’autre cardio n’y entre pas', () => {
  const b = Bilans.bilanDeLaPeriode({ periode: OCTOBRE, aujourdhui: '2026-12-31', exercices: CAT_119.map((x) => (/^(tapis|rando)/.test(x.slug) ? Object.assign({ nature: 'cardio' }, x) : x)), pesees: [], paris: [], seances: [
    seance119('2026-10-04', [['randonnee', null, null, { duree_s: 3600, distance_m: 5000, denivele_m: 300 }], ['randonnee', null, null, { duree_s: 1800, distance_m: 2000, denivele_m: 100 }], ['tapis_roulant', null, null, { duree_s: 600, distance_m: 900 }]]),
    seance119('2026-10-06', [['tapis_roulant', null, null, { duree_s: 600, distance_m: 1000 }], ['squat_barre', 100, 5]]),
    seance119('2026-10-11', [['randonnee', null, null, { duree_s: 7200, distance_m: 9000 }]]),
    seance119('2026-10-18', [['randonnee', null, null, { duree_s: 600, distance_m: 4000, denivele_m: 200 }], ['randonnee', null, null, { distance_m: 2000 }]])] });
  expect(b.cardioDeTete.slug).toBe('randonnee');
  // le 18 : une ligne sans montée, une ligne sans durée ; la séance n'a donc ni l'une ni l'autre, et garde ses kilomètres
  expect(b.cardioDeTete.sorties).toEqual([{ jour: '2026-10-04', secondes: 5400, distance: 7000, denivele: 400 }, { jour: '2026-10-11', secondes: 7200, distance: 9000, denivele: 0 }, { jour: '2026-10-18', secondes: 0, distance: 6000, denivele: 0 }]);
});

// Aurélien, 16/10 : « 22 h sur 22 jours ça paraît peu » — et une randonnée de 5 h comptait « à la salle ».
describe('119 — F2 : « à la salle », seulement les séances de musculation', () => {
  const idx = Modele.indexerExercices(CAT_119);
  const S = (id, debut, heures, series) => ({ seance: { id, debut, fin: new Date(Date.parse(debut) + heures * 3600000).toISOString(),
    statut: 'terminee' }, series: series.map((x, i) => Object.assign({ id: id + i, session_id: id, exercise_slug: x[0],
    type_serie: 'travail', rang: i + 1, charge_kg: null, reps: null }, x[1])) });
  const lot = [
    S('muscu', '2026-10-01T17:00:00Z', 1.5, [['squat_barre', { charge_kg: 100, reps: 5 }]]),
    S('rando', '2026-10-04T08:00:00Z', 4.5, [['randonnee', { duree_s: 16200, distance_m: 14000 }]]),     // une sortie
    S('tapis', '2026-10-05T17:00:00Z', 0.5, [['tapis_roulant', { duree_s: 1800, distance_m: 4000 }]]),   // cardio seul
    S('mixte', '2026-10-11T08:00:00Z', 3, [['randonnee', { duree_s: 7200 }], ['tractions', { reps: 8 }]]), // mixte
    S('gainage', '2026-10-12T17:00:00Z', 0.5, [['planche', { duree_s: 60 }]]),                         // muscu sans charge
    S('chauffes', '2026-10-13T17:00:00Z', 0.5, [['squat_barre', { charge_kg: 60, reps: 5, type_serie: 'echauffement' }]]),
    S('vide', '2026-10-14T17:00:00Z', 1, [])                                                           // rien en cache
  ];
  const c = { seances: lot.map((x) => x.seance), seriesDe: (id) => (lot.find((x) => x.seance.id === id) || { series: [] }).series,
              catalogue: () => idx };
  test('ni la randonnée, ni le tapis seul, ni une séance de chauffes ou sans série ; la séance mixte et le gainage, oui', () => {
    expect(Faits.creer().tempsALaSalle(c, '2026-10-01', '2026-10-31')).toEqual({ jours: 3, minutes: 90 + 180 + 30 });
  });
  test('la règle est nommée : une série de travail d’un exercice qui porte du volume (inconnu : compté)', () => {
    const Se = global.THSemaine;
    expect(Se.estSeanceDeMusculation(lot[1].series, idx)).toBe(false);
    expect(Se.estSeanceDeMusculation(lot[3].series, idx)).toBe(true);
    expect(Se.estSerieDeMusculation({ exercise_slug: 'inconnu', type_serie: 'travail' }, undefined)).toBe(true);
    expect(Se.compteSeriesTravail(lot[3].series, CAT_119)).toBe(1);
  });
});

describe('119 — F4 : un mois de seules sorties est vide', () => {
  const rando = (j) => seance119(j, [['randonnee', null, null, { duree_s: 14400, distance_m: 12000 }]]);
  test('août en randonnées : vide (pas de story « 0 t »), et ses semaines n’ouvrent aucune comparaison', () => {
    const aout = Bilans.periodeDuMois('2026-08');
    const b = bilan119([seance('2026-07-02', [['squat_barre', 100, 5]]), rando('2026-08-02'), rando('2026-08-09'),
      rando('2026-08-16'), rando('2026-08-23')], aout);
    expect(b.vide).toBe(true);
    expect(b.versus.mode).toBe('aucune');
  });
  test('une séance de gainage suffit : le mois n’est pas vide', () => {
    expect(bilan119([seance119('2026-08-05', [['planche', null, null, { duree_s: 60 }]])], Bilans.periodeDuMois('2026-08')).vide)
      .toBe(false);
  });
});


// ═══ BILANS-V2 delta §1.2 et §8 — l'échelle d'objets, les zones en pourcents, les jours des gains (PR « Ton année en 3D », commit 1) ═══
describe('l’échelle d’objets des tonnes (BILANS-V2 §1.2, dix objets, du cheval à la fusée)', () => {
  const objet = (t, graine) => Bilans.objetDesTonnes(t * 1000, graine || 'c|annee:2026');
  test('sous 2 t, aucun objet ; à 2 t, quatre chevaux', () => {
    expect(objet(0)).toBeNull();
    expect(objet(1.99)).toBeNull();
    const o = objet(2);
    expect([o.cle, o.n, o.phrase]).toEqual(['cheval', 4, '≈ 4 chevaux']);
  });
  test('un total dans la fourchette 4 à 10 : l’objet dont le nombre y tombe (jamais moins de 2)', () => {
    // 60 t : l'éléphant en a 10, l'autocar 4,6 ; le tramway n'en a que 1,5 (sous 2 : jamais), le cheval 120 (hors fourchette).
    for (let i = 0; i < 20; i++) {
      const o = objet(60, 'g' + i);
      expect(['elephant', 'autocar']).toContain(o.cle);
      expect(o.n).toBe(o.cle === 'elephant' ? 10 : 5);
    }
    // 300 t : le tramway en a 7,5, la locomotive 4,3 (le tirage choisit entre les deux, jamais un troisième).
    for (let i = 0; i < 20; i++) expect(['tram', 'locomotive']).toContain(objet(300, 'g' + i).cle);
  });
  test('un trou de la règle : le nombre qui sort le MOINS de 4–10, pas un « ≈ 13 hippopotames »', () => {
    const o = objet(20);                          // éléphant : 3,3 ; hippopotame : 13,3
    expect([o.cle, o.n, o.phrase]).toEqual(['elephant', 3, '≈ 3 éléphants']);
    const t = objet(150);                         // tramway : 3,75 ; autocar : 11,5
    expect([t.cle, t.n]).toEqual(['tram', 4]);
  });
  test('les grosses années : l’objet change, le nombre reste de 4 à 10 (25/12/2026 : le TGV et Ariane 5)', () => {
    const o = objet(2595);
    expect([o.cle, o.n, o.phrase]).toEqual(['tgv', 7, '≈ 7 rames de TGV']);
    expect(o.legende).toBe('une rame de TGV Duplex ≈ ' + Modele.tonnesTexte(380000));
    expect([objet(5000).cle, objet(5000).phrase]).toEqual(['ariane', '≈ 6 fusées Ariane 5']);
    // de 160 t à 7 800 t, plus aucune année ne sort de la règle ; au-delà, la fusée, avec son nombre
    for (let t = 160; t <= 7800; t += 20) { const x = objet(t, 'g' + t); expect([t, x.n >= 4 && x.n <= 10]).toEqual([t, true]); }
    expect(objet(11700).phrase).toBe('≈ 15 fusées Ariane 5');
  });
  test('la légende dit l’objet et sa masse, par le formateur unique', () => {
    expect(objet(2).legende).toBe('un cheval de selle ≈ ' + Modele.tonnesTexte(500));
    expect(objet(2).masse).toBe(0.5);
  });
  test('le tirage est STABLE (même graine, même objet) et réellement partagé entre les objets à égalité', () => {
    // 6 t : une citadine (5,5), un hippopotame (4) ; aucun autre n'est dans la fourchette (le cheval en a 12, l'éléphant 1).
    const vus = {};
    for (let i = 0; i < 40; i++) {
      const a = objet(6, 'compte-' + i + '|annee:2026'), b = objet(6, 'compte-' + i + '|annee:2026');
      expect(b).toEqual(a);
      vus[a.cle] = (vus[a.cle] || 0) + 1;
    }
    expect(Object.keys(vus).sort()).toEqual(['hippopotame', 'voiture']);
    expect(objet(6, 'x').n).toBe(objet(6, 'x').cle === 'voiture' ? 5 : 4);
  });
  test('l’année ET le mois lisent le même champ : `tonnes.objet.phrase`, sans éléphant en dur', () => {
    const MOIS = Bilans.periodeDuMois('2026-12');
    const s = [seance('2026-12-03', [['squat_barre', 100, 5], ['squat_barre', 100, 5]])];
    const m = Bilans.bilanDeLaPeriode({ periode: MOIS, aujourdhui: '2026-12-31', seances: s, exercices: CATALOGUE, pesees: [], paris: [] });
    expect(m.tonnes.kg).toBe(1000);
    expect(m.tonnes.objet).toBeNull();
    const gros = [seance('2026-12-03', [['squat_barre', 100, 100], ['squat_barre', 100, 100]])];
    const m2 = Bilans.bilanDeLaPeriode({ periode: MOIS, aujourdhui: '2026-12-31', seances: gros, exercices: CATALOGUE, pesees: [], paris: [] });
    expect(m2.tonnes.kg).toBe(20000);
    expect(m2.tonnes.objet).toEqual(Bilans.objetDesTonnes(20000, '|mois:2026-12'));
    expect(m2.tonnes.objet.phrase).toBe('≈ 3 éléphants');
    expect(m2.tonnes.elephants).toBeUndefined();
  });
});

describe('les zones en pourcents (BILANS-V2 §8, `muscle`)', () => {
  const CAT = CATALOGUE.concat([{ slug: 'etrange', nom: 'Étrange', equipement: 'machine', mesure: 'charge_reps',
    muscles_primaires: ['muscle_inconnu'], muscles_secondaires: [] }]);
  const SERIES = [seance('2026-03-05', [
    ['squat_barre', 100, 5], ['squat_barre', 100, 5], ['squat_barre', 100, 5], ['squat_barre', 100, 5],
    ['developpe_couche_barre', 60, 5], ['developpe_couche_barre', 60, 5], ['developpe_militaire_barre', 40, 5]])];
  const zones = (autres) => bilan(SERIES, Object.assign({ exercices: CAT }, autres || {})).zones;
  test('la somme fait 100, du plus au moins travaillé, avec les libellés de la maquette', () => {
    // Répartition des séries (principaux seulement, 17/12/2026) : squat 4 × quadriceps = 4 ; développé 2 × pectoraux = 2 ; militaire :
    // deltoïde antérieur = 1 (le triceps est secondaire, il ne compte pas) → 7 en tout.
    expect(zones().map((z) => [z.cle, z.libelle, z.pct])).toEqual([
      ['quadriceps', 'Quadriceps', 57], ['poitrine', 'Pectoraux', 29], ['epaules', 'Épaules', 14]]);
    expect(zones().reduce((t, z) => t + z.pct, 0)).toBe(100);
  });
  test('une série à deux groupes principaux se partage : jamais deux fois le même groupe, jamais plus d’une série en tout', () => {
    const CAT2 = [{ slug: 'f', nom: 'F', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: [] },
      { slug: 'r', nom: 'R', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal', 'haut_du_dos'], muscles_secondaires: ['biceps'] }];
    const g = global.THSemaine.repartitionParGroupe(seance('2026-03-05', [['f', 50, 8], ['r', 50, 8]]).series, CAT2);
    expect(g.reduce((t, x) => t + x.series, 0)).toBe(2);
    expect(g.map((x) => [x.groupe, x.series]).sort()).toEqual([['dos', 1], ['fessiers_ischios', 0.5], ['quadriceps', 0.5]]);
  });
  test('une zone inconnue est ignorée : elle ne fausse ni la somme ni l’ordre', () => {
    const avec = SERIES.concat([seance('2026-03-06', [['etrange', 50, 8], ['etrange', 50, 8], ['etrange', 50, 8]])]);
    const z = bilan(avec, { exercices: CAT }).zones;
    expect(z.map((x) => x.cle)).toEqual(['quadriceps', 'poitrine', 'epaules']);
    expect(z.reduce((t, x) => t + x.pct, 0)).toBe(100);
  });
  test('les pourcents sont entiers et font toujours 100 (plus grands restes)', () => {
    const tiers = [seance('2026-03-05', [['squat_barre', 100, 5], ['developpe_couche_barre', 60, 5], ['developpe_militaire_barre', 40, 5]])];
    const z = bilan(tiers, { exercices: CAT }).zones;
    expect(z.every((x) => Number.isInteger(x.pct))).toBe(true);
    expect(z.reduce((t, x) => t + x.pct, 0)).toBe(100);
  });
  test('MUTATION « tri décroissant retiré » : même si `repartitionParGroupe` rend dans le désordre, le bilan trie', () => {
    const vrai = global.THSemaine.repartitionParGroupe;
    global.THSemaine.repartitionParGroupe = () => [
      { groupe: 'tronc', libelle: 'Abdos', series: 1 }, { groupe: 'quadriceps', libelle: 'Quadriceps', series: 6 }, { groupe: 'dos', libelle: 'Dos', series: 3 }];
    try {
      expect(zones().map((z) => [z.cle, z.libelle, z.pct])).toEqual([['quadriceps', 'Quadriceps', 60], ['dos', 'Dos', 30], ['tronc', 'Abdos', 10]]);
    } finally { global.THSemaine.repartitionParGroupe = vrai; }
  });
  test('sans série : aucune zone', () => { expect(bilan([seance('2026-03-05', [])]).zones).toEqual([]); });
});

describe('le jour de chaque côté d’un gain (`jourDe`, `jourA`)', () => {
  // Deux ans, un squat par semaine à 100 × 5 ; une seule meilleure série de chaque côté, au milieu de l'année.
  // (Une 2e cellule de reps — 3 reps, 110 puis 115 — pour que la comparaison à reps égales ait de quoi se tenir.)
  const avecPics = (picsA, picsB) => chaqueSemaine('2025-01-02', '2025-12-25', (k) => [['squat_barre', picsA.indexOf(k) >= 0 ? 110 : 100, 5], ['squat_barre', 100, 3]])
    .concat(chaqueSemaine('2026-01-01', '2026-12-24', (k) => [['squat_barre', picsB.indexOf(k) >= 0 ? 120 : 100, 5], ['squat_barre', 105, 3]]));
  const tete = (s) => bilan(s).avance.tete;
  test('le jour de la meilleure série de chaque côté, jamais le premier ni le dernier de la fenêtre', () => {
    const t = tete(avecPics([20], [30]));
    expect([t.slug, t.reps, t.de, t.a]).toEqual(['squat_barre', 5, 110, 120]);
    expect(t.jourDe).toBe('2025-05-22');   // le jeudi de la semaine 20 de 2025
    expect(t.jourA).toBe('2026-07-30');    // le jeudi de la semaine 30 de 2026
  });
  test('à charge égale, le jour le plus ancien', () => {
    const t = tete(avecPics([30, 20], [40, 30]));
    expect([t.jourDe, t.jourA]).toEqual(['2025-05-22', '2026-07-30']);
  });
});

// 24/12/2026 (specs/deltas/2026-12-24-le-progres-lit-les-vraies-series.md)
describe('ce qui a le plus avancé : une montée en charge n’est pas un point de départ', () => {
  const deux = (avant, apres) => chaqueSemaine('2025-01-02', '2025-12-25', () => avant).concat(chaqueSemaine('2026-01-01', '2026-12-24', () => apres));
  const tete = (avant, apres) => bilan(deux(avant.map((x) => ['squat_barre', x[0], x[1]]), apres.map((x) => ['squat_barre', x[0], x[1]]))).avance.tete;
  test('100 × 6 et 60 × 15 avant 160 × 5 : le départ est 160 kg, jamais la montée', () => {
    const montee = [[60, 15], [100, 6]];
    expect(tete(montee.concat([[160, 5], [190, 1]]), [[100, 15], [180, 6], [180, 5], [200, 1]])).toMatchObject({ reps: 5, de: 160, a: 180 });
  });
  test('15 × 5 alors que 22 × 10 était tenu : à 5 reps rien n’est cité, le progrès se lit à 10', () => {
    expect(tete([[15, 5], [22, 10]], [[25, 5], [25, 10]])).toMatchObject({ reps: 10, de: 22, a: 25 });
  });
  test('la montée seule est plus lourde : aucun progrès', () => {
    expect(tete([[100, 6], [160, 5]], [[140, 6], [160, 5]])).toBeNull();
  });
});
