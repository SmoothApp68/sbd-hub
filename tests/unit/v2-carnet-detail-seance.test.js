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
require('../../v2/js/silhouettes.js');
const Faits = require('../../v2/js/faits.js');
require('../../v2/js/rendu.js');

const EXOS = [{ slug: 'dc', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', nature: 'force', muscles_primaires: ['pectoraux'] }];
const LIGNE = { id: 'S1', titre: 'Haut R', debut: '2026-12-10T20:19:00Z', fin: '2026-12-10T21:02:00Z', statut: 'terminee' };
// 12/12/2026 — la médaille se lit par la règle (une par exercice et par séance), plus au journal : la séance S0 pose l'historique (85 × 7) ;
// 85 × 8 et 85 × 9 sont deux bronzes (+1, +2) : la série `b` (plus de reps) garde l'unique médaille.
const LIGNE_0 = { id: 'S0', titre: 'Haut R', debut: '2026-12-01T20:19:00Z', fin: '2026-12-01T21:02:00Z', statut: 'terminee' };
const SERIES = [
  { id: 'w', session_id: 'S1', exercise_slug: 'dc', rang: 1, charge_kg: 55, reps: 8, type_serie: 'echauffement', validee_a: '2026-12-10T20:20:00Z' },
  { id: 'a', session_id: 'S1', exercise_slug: 'dc', rang: 2, charge_kg: 85, reps: 8, type_serie: 'travail', validee_a: '2026-12-10T20:25:00Z' },
  { id: 'b', session_id: 'S1', exercise_slug: 'dc', rang: 3, charge_kg: 85, reps: 9, type_serie: 'travail', validee_a: '2026-12-10T20:29:00Z' }
];
const SERIES_0 = [{ id: 'z', session_id: 'S0', exercise_slug: 'dc', rang: 1, charge_kg: 85, reps: 7, type_serie: 'travail', validee_a: '2026-12-01T20:25:00Z' }];
const TOUTES = SERIES_0.concat(SERIES);
const corpus = (journal, sansHistoire) => {
  const ss = sansHistoire ? SERIES : TOUTES;
  return { seances: sansHistoire ? [LIGNE] : [LIGNE, LIGNE_0], series: ss, exercices: EXOS, journal: journal || [],
    catalogue: () => Modele.indexerExercices(EXOS), seriesDe: (id) => ss.filter((x) => x.session_id === id) };
};
const faits = () => Faits.creer ? Faits.creer() : Faits;

describe('le fait : `detailDeLaSeance`', () => {
  test('durée, séries de travail, volume, et les séries médaillées PAR LA RÈGLE (une par exercice et par séance), le journal n\'est plus lu', () => {
    const j = [{ session_id: 'S1', set_id: 'b', type: 'charge_a_reps', battu_le: '2026-12-10T20:29:00Z' },
               { session_id: 'S1', set_id: 'b', type: 'reps_a_charge', battu_le: '2026-12-10T20:29:00Z' },
               { session_id: 'S1', set_id: 'b', type: 'un_rm_estime', battu_le: '2026-12-10T20:29:00Z' }];
    const d = faits().detailDeLaSeance(corpus(j), LIGNE, SERIES);
    expect(d.duree_min).toBe(43);
    expect(d.series).toBe(2);
    expect(d.volume_kg).toBe(85 * 8 + 85 * 9);
    expect(d.records).toBe(1);
    expect(d.seriesRecord).toEqual({ b: 'Plus de reps · Force estimée · Meilleure série' });
  });
});

describe('l’écran', () => {
  const rendre = (journal, sansHistoire) => {
    const cible = document.createElement('div');
    const blocs = Modele.construireBlocs(SERIES, EXOS);
    window.THRendu.rendreDetail(cible, LIGNE, blocs, { detail: faits().detailDeLaSeance(corpus(journal, sansHistoire), LIGNE, SERIES) });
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
    const c = rendre([], true);   // la première séance de l'exercice : rien à battre, aucune médaille (même avec un journal d'avant)
    const tuiles = [...c.querySelectorAll('.detail-tuiles .recap-tuile span')].map((n) => n.textContent);
    expect(tuiles[3]).toBe('exercice');   // un seul exercice : accordé (L24)
    expect(c.querySelectorAll('.etq-record')).toHaveLength(0);
  });
});

// Carnet (11/12/2026, vérification de #840 sur le compte test) — en Édition d'une séance passée, pas de coach donc pas de cible :
// « 89 » à la place de « 9 » passait sans question. La correction se compare aux reps qu'elle remplace.
describe('corriger une séance passée : la question sans cible', () => {
  const f = () => faits();
  test('DISCRIMINANT — sans cible, 89 au lieu de 9 pose « 89 reps ? Avant : 9. »', () => {
    const q = f().vraisemblanceDeLaSerie({ reps: 89, charge: 85, type: 'travail' }, { repsAvant: 9 });
    expect(q && q.genre).toBe('reps_haut');
    expect(q.texte).toBe('89 reps ? Avant : 9.');
  });
  test('témoin : une correction plausible (9 → 10) ne demande rien ; la cible, quand elle existe, garde la main', () => {
    expect(f().vraisemblanceDeLaSerie({ reps: 10, charge: 85, type: 'travail' }, { repsAvant: 9 })).toBeNull();
    const q = f().vraisemblanceDeLaSerie({ reps: 89, charge: 85, type: 'travail' }, { repsAvant: 9, cible: 8 });
    expect(q.texte).toBe('89 reps ? La cible : 8.');
  });
  test('app.js passe les reps remplacées à la question de la correction', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(src).toMatch(/Object\.assign\(contexteDeVraisemblance\(iExo, iSerie\), \{ repsAvant: avant \}\)/);
  });
});

describe('passe visuelle (11/12/2026) — les chauffes à côté, la comparaison sous les tuiles', () => {
  test('le fait : le travail reste le chiffre principal, la chauffe se compte à part (55 × 8 = 0,44 t)', () => {
    const d = faits().detailDeLaSeance(corpus([]), LIGNE, SERIES);
    expect(d.series).toBe(2);
    expect(d.volume_kg).toBe(85 * 8 + 85 * 9);
    expect(d.chauffes).toEqual({ n: 1, volume_kg: 440, volume_texte: Modele.tonnesTexte(440) });
  });
  test('sans chauffe : n = 0 et rien à afficher', () => {
    const sans = SERIES.filter((x) => x.type_serie !== 'echauffement');
    const d = faits().detailDeLaSeance(corpus([]), LIGNE, sans);
    expect(d.chauffes).toEqual({ n: 0, volume_kg: 0, volume_texte: null });
  });
  test('DISCRIMINANT — l’écran : « + 1 chauffe » sous les séries (le 2 reste 2), « + … en chauffe » sous le volume, la comparaison sous les tuiles', () => {
    const cible = document.createElement('div');
    const blocs = Modele.construireBlocs(SERIES, EXOS);
    window.THRendu.rendreDetail(cible, LIGNE, blocs, { detail: faits().detailDeLaSeance(corpus([]), LIGNE, SERIES) });
    const tuiles = [...cible.querySelectorAll('.detail-tuiles .recap-tuile')];
    expect(tuiles[1].querySelector('b').textContent).toBe('2');
    expect(tuiles[1].querySelector('.tuile-chauffe').textContent).toBe('+ 1 chauffe');
    expect(tuiles[2].querySelector('.tuile-chauffe').textContent).toMatch(/^\+ .* en chauffe$/);
    expect(tuiles[0].querySelector('.tuile-chauffe')).toBeNull();
    expect(cible.querySelector('.detail-comp').textContent).toMatch(/soulev|à peu près|plus/);
  });
});

describe('passe visuelle (11/12/2026) — le bonhomme des muscles de la séance', () => {
  const rendre = (bonhomme) => {
    const cible = document.createElement('div');
    const blocs = Modele.construireBlocs(SERIES, EXOS);
    window.THRendu.rendreDetail(cible, LIGNE, blocs, { bonhomme, detail: faits().detailDeLaSeance(corpus([]), LIGNE, SERIES) });
    return cible;
  };
  test('le fait : les muscles de la séance sont ceux de `Semaine.volumeParMuscle` (deux séries de travail de développé couché)', () => {
    const d = faits().detailDeLaSeance(corpus([]), LIGNE, SERIES);
    expect(d.muscles.pectoraux).toBe(2);
    expect(Object.values(d.muscles).every((n) => n > 0)).toBe(true);
  });
  test('DISCRIMINANT — l’écran : la carte « Tes muscles » sous les tuiles, « de la séance », jamais « de la semaine »', () => {
    const c = rendre({ libelles: window.THSemaine ? window.THSemaine.LIBELLES_MUSCLE : {}, sexe: 'homme', surSexe: () => {} });
    const carte = c.querySelector('.bonhomme');
    expect(carte).not.toBeNull();
    expect(carte.querySelector('.bh-sous').textContent).toBe('Séries de travail de la séance');
    expect(c.querySelector('.detail-tuiles').compareDocumentPosition(carte) & 4).toBeTruthy();   // la carte vient APRÈS les tuiles
  });
  test('sans préférence de silhouette fournie, pas de carte (l’écran ne devine rien)', () => {
    expect(rendre(null).querySelector('.bonhomme')).toBeNull();
  });
});

