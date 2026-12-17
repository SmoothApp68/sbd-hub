/** @jest-environment node */
//
// 17/12/2026 — LES CATÉGORIES D'ACTIVITÉ et LES PAGES « HORS OBJECTIF » du bilan (`Modele.categorieDActivite`, `Modele.categoriesPrincipalesDe`,
// `faits.activitesHorsObjectif`). Décision d'Aurélien : « il y a notre objectif qu'on choisit, et le reste ». Des fixtures SYNTHÉTIQUES.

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

const ANNEE = Bilans.periodeDeLAnnee(2026);
const AUJ = new Date(2026, 11, 31, 12);
const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', nature: 'force', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'randonnee', nom: 'Randonnée', equipement: 'aucun', nature: 'cardio', mesure: 'distance_temps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'velo', nom: 'Vélo', equipement: 'aucun', nature: 'cardio', mesure: 'distance_temps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'tennis', nom: 'Tennis', equipement: 'aucun', nature: 'cardio', mesure: 'temps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'front_lever', nom: 'Front lever', equipement: 'aucun', nature: 'habilete', mesure: 'temps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'poirier', nom: 'Poirier', equipement: 'aucun', nature: 'habilete', mesure: 'temps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'muscle_up', nom: 'Muscle-up', equipement: 'aucun', nature: 'habilete', mesure: 'reps', muscles_primaires: [], muscles_secondaires: [] },
  { slug: 'yoga', nom: 'Yoga', equipement: 'aucun', nature: 'mobilite', mesure: 'temps', muscles_primaires: [], muscles_secondaires: [] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);

let n = 0;
// Une séance : `[jour, [{ slug, charge, reps, duree, distance, denivele }…]]`.
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, statut: 'terminee', series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x.slug, charge_kg: x.charge === undefined ? null : x.charge,
    reps: x.reps === undefined ? null : x.reps, duree_s: x.duree === undefined ? null : x.duree, distance_m: x.distance === undefined ? null : x.distance,
    denivele_m: x.denivele === undefined ? null : x.denivele, type_serie: 'travail', rang: i + 1 })) };
}
function corpusDe(seances) {
  const sc = [], series = [];
  seances.forEach((s) => { sc.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', statut: s.statut }); s.series.forEach((x) => series.push(x)); });
  return { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [] };
}
const f = () => Faits.creer();
const FORCE = { categoriesPrincipales: Modele.categoriesPrincipalesDe(['force']) };

describe('Modele.categorieDActivite — déduite de la nature et de la mesure du catalogue', () => {
  test('les cinq catégories', () => {
    expect(Modele.categorieDActivite(INDEX.squat_barre)).toBe('force');
    expect(Modele.categorieDActivite(INDEX.randonnee)).toBe('sorties');
    expect(Modele.categorieDActivite(INDEX.tennis)).toBe('sports');
    expect(Modele.categorieDActivite(INDEX.front_lever)).toBe('figures');
    expect(Modele.categorieDActivite(INDEX.yoga)).toBe('mobilite');
    expect(Modele.categorieDActivite(null)).toBe('force');
  });
  test('ce qui est principal se lit dans la fiche de spécialité, objectifs en entretien compris', () => {
    expect(Modele.categoriesPrincipalesDe(['force'])).toEqual(['force']);
    expect(Modele.categoriesPrincipalesDe(['calisthenie'])).toEqual(['force', 'figures']);
    expect(Modele.categoriesPrincipalesDe(['forme'])).toEqual(['force', 'sorties', 'sports', 'mobilite']);
    expect(Modele.categoriesPrincipalesDe(['force', 'calisthenie'])).toEqual(['force', 'figures']);
    expect(Modele.categoriesPrincipalesDe(['muscle', 'forme']).sort()).toEqual(['force', 'mobilite', 'sorties', 'sports']);
    expect(Modele.categoriesPrincipalesDe(null)).toEqual(['force']);
  });
});

describe('faits.activitesHorsObjectif — la plus belle chose de chaque catégorie hors objectif, avec sa vraie mesure', () => {
  const s = [
    seance('2026-03-01', [{ slug: 'squat_barre', charge: 100, reps: 5 }]),
    seance('2026-04-10', [{ slug: 'randonnee', duree: 7200, distance: 8000 }]),
    seance('2026-12-15', [{ slug: 'randonnee', duree: 10800, distance: 12000, denivele: 640 }]),
    seance('2026-06-02', [{ slug: 'velo', duree: 3600, distance: 20000 }]),
    seance('2026-05-12', [{ slug: 'tennis', duree: 7800 }]),
    seance('2026-09-02', [{ slug: 'front_lever', duree: 8 }, { slug: 'poirier', duree: 30 }]),
    seance('2026-11-09', [{ slug: 'yoga', duree: 3300 }])
  ];
  test('objectif force : une page par catégorie, la sortie la plus longue en durée (le vélo de 20 km ne bat pas la randonnée de 3 h), la tenue la plus longue pour les figures', () => {
    const r = f().activitesHorsObjectif(corpusDe(s), ANNEE, AUJ, FORCE);
    expect(r.categories.map((x) => x.categorie)).toEqual(['sorties', 'sports', 'figures', 'mobilite']);
    expect(r.categories[0]).toMatchObject({ slug: 'randonnee', jour: '2026-12-15', distance: 12000, duree: 10800, denivele: 640 });
    expect(r.categories[1]).toMatchObject({ slug: 'tennis', duree: 7800 });
    expect(r.categories[2]).toMatchObject({ slug: 'poirier', duree: 30 });
    expect(r.categories[3]).toMatchObject({ slug: 'yoga', duree: 3300 });
  });
  test('le but Forme garde le cardio et la mobilité (le programme) : il ne reste que les figures', () => {
    const r = f().activitesHorsObjectif(corpusDe(s), ANNEE, AUJ, { categoriesPrincipales: Modele.categoriesPrincipalesDe(['forme']) });
    expect(r.categories.map((x) => x.categorie)).toEqual(['figures']);
  });
  test('un objectif en entretien (calisthénie) retire la page des figures', () => {
    const r = f().activitesHorsObjectif(corpusDe(s), ANNEE, AUJ, { categoriesPrincipales: Modele.categoriesPrincipalesDe(['force', 'calisthenie']) });
    expect(r.categories.map((x) => x.categorie)).toEqual(['sorties', 'sports', 'mobilite']);
  });
  test('un plancher écarte l’échauffement : moins de 20 min ou 3 km, pas de page ; rien à montrer, pas de catégorie', () => {
    const peu = [seance('2026-02-02', [{ slug: 'tennis', duree: 600 }, { slug: 'randonnee', duree: 900, distance: 2000 }, { slug: 'yoga', duree: 300 }])];
    expect(f().activitesHorsObjectif(corpusDe(peu), ANNEE, AUJ, FORCE).categories).toEqual([]);
    expect(f().activitesHorsObjectif(corpusDe([]), ANNEE, AUJ, FORCE).categories).toEqual([]);
  });
  test('sans distance saisie, une sortie se dit par sa durée (et sans durée, par sa distance) ; la période est respectée (2025 hors année)', () => {
    const d = [seance('2026-07-07', [{ slug: 'randonnee', duree: 5400 }]), seance('2025-12-30', [{ slug: 'randonnee', duree: 9000, distance: 15000 }])];
    const r = f().activitesHorsObjectif(corpusDe(d), ANNEE, AUJ, FORCE);
    expect(r.categories).toHaveLength(1);
    expect(r.categories[0]).toMatchObject({ slug: 'randonnee', duree: 5400, distance: null });
  });
  test('les figures en reps seulement : le plus de reps', () => {
    const d = [seance('2026-03-03', [{ slug: 'muscle_up', reps: 3 }]), seance('2026-04-03', [{ slug: 'muscle_up', reps: 5 }])];
    expect(f().activitesHorsObjectif(corpusDe(d), ANNEE, AUJ, FORCE).categories[0]).toMatchObject({ categorie: 'figures', slug: 'muscle_up', reps: 5 });
  });
});

describe('la mesure d’une médaille garde la durée et la distance de sa série (fin de « poids du corps × 0 »)', () => {
  test('une sortie qui garde sa place (objectif Forme) se dit par sa distance', () => {
    const s = [seance('2026-01-05', [{ slug: 'squat_barre', charge: 100, reps: 5 }]), seance('2026-04-10', [{ slug: 'randonnee', duree: 7200, distance: 8000 }]),
      seance('2026-12-15', [{ slug: 'randonnee', duree: 10800, distance: 12000 }]), seance('2025-12-15', [{ slug: 'randonnee', duree: 3600, distance: 4000 }])];
    const m = f().medaillesDeLAnnee(corpusDe(s), ANNEE, AUJ, { categoriesPrincipales: Modele.categoriesPrincipalesDe(['forme']) });
    const rando = m.medailles.filter((x) => x.slug === 'randonnee')[0];
    expect(rando).toBeDefined();
    expect(rando.distance).toBeGreaterThan(0);
    expect(rando.duree).toBeGreaterThan(0);
  });
});
