// Carnet (11/12/2026) — LE DÉTAIL D'UNE SÉANCE (maquette « Détail d'une séance », écran 6, validée par Aurélien) : l'heure de début et
// de fin, quatre tuiles (durée, séries, volume, records — les exercices quand aucun record), « RECORD » sur la série médaillée au journal.
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
const Faits = require('../../v2/js/faits.js');
require('../../v2/js/rendu.js');

const EXOS = [{ slug: 'dc', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', nature: 'force', muscles_primaires: ['pectoraux'] }];
const LIGNE = { id: 'S1', titre: 'Haut R', debut: '2026-12-10T20:19:00Z', fin: '2026-12-10T21:02:00Z', statut: 'terminee' };
const SERIES = [
  { id: 'w', session_id: 'S1', exercise_slug: 'dc', rang: 1, charge_kg: 55, reps: 8, type_serie: 'echauffement', validee_a: '2026-12-10T20:20:00Z' },
  { id: 'a', session_id: 'S1', exercise_slug: 'dc', rang: 2, charge_kg: 85, reps: 8, type_serie: 'travail', validee_a: '2026-12-10T20:25:00Z' },
  { id: 'b', session_id: 'S1', exercise_slug: 'dc', rang: 3, charge_kg: 85, reps: 9, type_serie: 'travail', validee_a: '2026-12-10T20:29:00Z' }
];
const corpus = (journal) => ({ seances: [LIGNE], series: SERIES, exercices: EXOS, journal: journal || [],
  catalogue: () => Modele.indexerExercices(EXOS), seriesDe: () => SERIES });
const faits = () => Faits.creer ? Faits.creer() : Faits;

describe('le fait : `detailDeLaSeance`', () => {
  test('durée, séries de travail, volume, et les séries médaillées du journal (une par série)', () => {
    const j = [{ session_id: 'S1', set_id: 'b', type: 'charge_a_reps', battu_le: '2026-12-10T20:29:00Z' },
               { session_id: 'S1', set_id: 'b', type: 'reps_a_charge', battu_le: '2026-12-10T20:29:00Z' },
               { session_id: 'S1', set_id: 'b', type: 'un_rm_estime', battu_le: '2026-12-10T20:29:00Z' }];
    const d = faits().detailDeLaSeance(corpus(j), LIGNE, SERIES);
    expect(d.duree_min).toBe(43);
    expect(d.series).toBe(2);
    expect(d.volume_kg).toBe(85 * 8 + 85 * 9);
    expect(d.records).toBe(1);
    expect(d.seriesRecord).toEqual({ b: true });
  });
});

describe('l’écran', () => {
  const rendre = (journal) => {
    const cible = document.createElement('div');
    const blocs = Modele.construireBlocs(SERIES, EXOS);
    window.THRendu.rendreDetail(cible, LIGNE, blocs, { detail: faits().detailDeLaSeance(corpus(journal), LIGNE, SERIES) });
    return cible;
  };
  test('DISCRIMINANT — l’heure de fin, les quatre tuiles, « RECORD » sur la série médaillée seulement', () => {
    const c = rendre([{ session_id: 'S1', set_id: 'b', type: 'charge_a_reps', battu_le: '2026-12-10T20:29:00Z' }]);
    expect(c.querySelector('.detail-meta').textContent).toMatch(/→/);
    const tuiles = [...c.querySelectorAll('.detail-tuiles .recap-tuile span')].map((n) => n.textContent);
    expect(tuiles).toEqual(['durée', 'séries', 'volume', 'record']);
    expect(c.querySelectorAll('.etq-record')).toHaveLength(1);
  });
  test('sans record : la 4e tuile dit les exercices, jamais « 0 record »', () => {
    const c = rendre([]);
    const tuiles = [...c.querySelectorAll('.detail-tuiles .recap-tuile span')].map((n) => n.textContent);
    expect(tuiles[3]).toBe('exercices');
    expect(c.querySelectorAll('.etq-record')).toHaveLength(0);
  });
});
