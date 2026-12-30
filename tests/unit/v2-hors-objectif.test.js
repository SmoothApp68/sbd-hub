/** @jest-environment node */
//
// 17/12/2026 — LES CATÉGORIES D'ACTIVITÉ (`Modele.categorieDActivite`, `Modele.categoriesPrincipalesDe`). Décision d'Aurélien : « il y a notre objectif qu'on choisit, et le reste ». Des fixtures SYNTHÉTIQUES.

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
