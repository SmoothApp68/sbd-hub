/** @jest-environment node */
//
// 222 — PROGRESSION, UN SEUL FIL : (1) les tonnes et les séries du bloc « mois » du sommaire sont celles de la story
// (`faits.bilanDePeriode`) ; (2) le radar de Volume lit `faits.fenetreDe`, qui rend les mêmes zones
// et le même bilan que l'ancien découpage de `local.*` ; (3) la semaine affichée garde ses chiffres.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
const Periode = require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
const Bilans = require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'] },
  { slug: 'developpe_couche_barre', nom: 'Développé couché', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'] },
  { slug: 'tirage_vertical', nom: 'Tirage', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: ['biceps'] }
];
const seances = [], series = [];
// 120 jours d'historique synthétique, une séance tous les 2 jours, du 1er juillet au 28 octobre 2026.
for (let i = 0; i < 60; i++) {
  const d = new Date(2026, 6, 1 + i * 2, 18, 0, 0);
  const id = 's' + i;
  seances.push({ id, debut: d.toISOString(), fin: new Date(d.getTime() + 3600000).toISOString() });
  CATALOGUE.forEach((e, k) => {
    for (let r = 0; r < 3; r++) {
      series.push({ id: id + '-' + k + '-' + r, session_id: id, exercise_slug: e.slug, type_serie: 'travail',
        charge_kg: 40 + k * 20 + (i % 7), reps: 5 + (r % 3), rang: k * 3 + r + 1 });
    }
  });
}
seances.sort((a, b) => b.debut.localeCompare(a.debut));
const parSeance = {};
series.forEach((s) => { (parSeance[s.session_id] = parSeance[s.session_id] || []).push(s); });
const index = Modele.indexerExercices(CATALOGUE);
const c = { seances, series, exercices: CATALOGUE, seriesDe: (id) => parSeance[id] || [], catalogue: () => index, journal: [] };
const f = Faits.creer();
// La référence : une série suit LA DATE DE SA SÉANCE (jamais `created_at`, la date de l'import) ; une série sans séance n'entre nulle part.
const decouper = (se, sr, fen) => { const g = se.filter((s) => Periode.dans(s.debut, fen)), ids = new Set(g.map((s) => s.id)); return { seances: g, series: sr.filter((x) => ids.has(x.session_id)) }; };

describe('222 — le bloc du mois du sommaire lit la story', () => {
  ['2026-08', '2026-09', '2026-10'].forEach((mois) => {
    test('tonnes et séries de ' + mois + ' : sommaire = story', () => {
      const duMois = [].concat(...f.seancesAvecSeries(c).filter((s) => Bilan.cleMois(s.debut) === mois).map((s) => s.series));
      const story = f.bilanDePeriode(c, Bilans.periodeDuMois(mois), new Date(2026, 10, 2, 12), { pesees: [], paris: [] });
      expect(story.tonnes.kg).toBe(Bilan.volumeDetail(duMois).kg);
      expect(story.reps.series).toBe(Semaine.compteSeriesTravail(duMois, CATALOGUE));
      expect(story.tonnes.kg).toBeGreaterThan(0);
    });
  });
});

describe('222 — le radar de Volume lit le fait', () => {
  [7, 30, 90].forEach((jours) => {
    test('fenêtre de ' + jours + ' jours : mêmes zones et même bilan que l’ancien découpage', () => {
      const fen = Periode.fenetres(jours, new Date(2026, 9, 28, 20));
      ['courante', 'precedente'].forEach((cle) => {
        const d = decouper(seances, series, fen[cle]);
        const fait = f.fenetreDe(c, fen[cle]);
        expect(fait.zones).toEqual(Semaine.volumeParZone(d.series, CATALOGUE));
        expect(fait.bilan).toEqual(Semaine.bilanSemaine(d.seances, d.series, CATALOGUE));
        expect(fait.seances.length).toBe(d.seances.length);
      });
    });
  });
  test('une série suit la date de sa séance, jamais celle de l’import ; une série sans séance n’entre nulle part', () => {
    const fen = Periode.fenetres(30, new Date(2026, 9, 28, 20));
    // Tout l'historique importé le même jour, dans la fenêtre courante, plus une série dont la séance n'existe pas.
    const importees = series.map((s) => Object.assign({}, s, { created_at: '2026-10-27T10:00:00Z' }))
      .concat([Object.assign({}, series[0], { id: 'orpheline', session_id: 'inconnue', created_at: '2026-10-27T10:00:00Z' })]);
    const par = {};
    importees.forEach((s) => { (par[s.session_id] = par[s.session_id] || []).push(s); });
    const apres = Faits.creer(), c2 = Object.assign({}, c, { series: importees, seriesDe: (id) => par[id] || [] });
    ['courante', 'precedente'].forEach((cle) => {
      const ids = apres.fenetreDe(c2, fen[cle]).series.map((s) => s.id).sort();
      expect(ids).toEqual(decouper(seances, series, fen[cle]).series.map((s) => s.id).sort());
      expect(ids.length).toBeGreaterThan(0);
    });
  });
  test('la semaine affichée garde ses zones', () => {
    const lundi = Semaine.bornesSemaine(new Date(2026, 9, 26)).lundi;
    const sem = f.semaineDe(c, lundi);
    expect(sem.zones).toEqual(Semaine.volumeParZone(sem.series, CATALOGUE));
    expect(sem.seances.length).toBeGreaterThan(0);
  });
});
