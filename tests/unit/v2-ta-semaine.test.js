// « Ta semaine » (13/12/2026, maquette validée par Aurélien) : la carte résumé de Séances (silhouette + séries, volume, durée, records + les
// trois zones les plus travaillées) et, sur chaque carte de séance, sa durée et ses records. Le fait : `faits.resumeDeLaSemaine`, la somme
// des `detailDeLaSeance` (aucun second calcul). Le nombre de séances reste un FAIT (« 2 séances »), jamais une absence.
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
const S0 = { id: 'S0', titre: 'Haut R', debut: '2026-12-01T20:00:00Z', fin: '2026-12-01T21:00:00Z', statut: 'terminee' };
const S1 = { id: 'S1', titre: 'Haut R', debut: '2026-12-08T20:00:00Z', fin: '2026-12-08T20:45:00Z', statut: 'terminee' };
const S2 = { id: 'S2', titre: 'Haut A', debut: '2026-12-10T20:00:00Z', fin: '2026-12-10T20:30:00Z', statut: 'terminee' };
const EN_COURS = { id: 'S3', titre: 'Haut R', debut: '2026-12-11T20:00:00Z', fin: null, statut: 'en_cours' };
const t = (id, s, rang, kg, reps) => ({ id, session_id: s, exercise_slug: 'dc', rang, charge_kg: kg, reps, type_serie: 'travail', validee_a: '2026-12-08T20:10:00Z' });
const SERIES = [t('z', 'S0', 1, 80, 8), t('a', 'S1', 1, 85, 8), t('b', 'S1', 2, 85, 8), t('c', 'S2', 1, 80, 8), t('d', 'S3', 1, 90, 5)];
const corpus = { seances: [S0, S1, S2, EN_COURS], series: SERIES, exercices: EXOS, journal: [],
  catalogue: () => Modele.indexerExercices(EXOS), seriesDe: (id) => SERIES.filter((x) => x.session_id === id) };
const faits = () => (Faits.creer ? Faits.creer() : Faits);

describe('le fait : `resumeDeLaSemaine`', () => {
  test('la somme des détails de séance : volume, durée, records ; une séance en cours n’y est pas', () => {
    const f = faits(), c = Object.assign({}, corpus);
    const sem = f.semaineDe(c, new Date('2026-12-09T12:00:00Z'));
    const r = f.resumeDeLaSemaine(c, sem.seances);
    const d1 = f.detailDeLaSeance(c, S1, c.seriesDe('S1')), d2 = f.detailDeLaSeance(c, S2, c.seriesDe('S2'));
    expect(r.volume_kg).toBe(d1.volume_kg + d2.volume_kg);
    expect(r.duree_min).toBe(45 + 30);
    expect(r.records).toBe(d1.records + d2.records);
    expect(Object.keys(r.parSeance).sort()).toEqual(['S1', 'S2']);
    expect(r.parSeance.S1.duree_min).toBe(45);
    expect(r.volume_texte).toBe(Modele.tonnesTexte(r.volume_kg));
  });
  test('une semaine sans séance : rien', () => {
    const r = faits().resumeDeLaSemaine(corpus, []);
    expect(r.volume_kg).toBe(0);
    expect(r.duree_min).toBeNull();
    expect(r.parSeance).toEqual({});
  });
});

describe('l’écran : la carte résumé', () => {
  const vue = (plus) => Object.assign({ series: 34, volume: '12,4 t', duree_min: 220, records: 7,
    zones: [{ libelle: 'Jambes', series: 20 }, { libelle: 'Bras', series: 18.25 }, { libelle: 'Dos', series: 9.5 }, { libelle: 'Tronc', series: 0 }],
    muscles: { pectoraux: 7.5, quadriceps: 20 }, libelles: { pectoraux: 'Pectoraux', quadriceps: 'Quadriceps' }, sexe: 'homme', surChoix: jest.fn() }, plus || {});
  const rendre = (v) => { const c = document.createElement('div'); window.THRendu.rendreResumeSemaine(c, v); return c; };
  test('DISCRIMINANT — la silhouette, TROIS chiffres (le record en violet ; la durée a quitté la carte, Navigation PR 2), les trois zones les plus travaillées', () => {
    const c = rendre(vue());
    expect(c.querySelector('.resume-bh svg')).not.toBeNull();
    expect([...c.querySelectorAll('.resume-l')].map((n) => n.textContent)).toEqual(['séries de travail', 'volume', 'records']);
    expect([...c.querySelectorAll('.resume-v')].map((n) => n.textContent)).toEqual(['34', '12,4 t', '7']);
    expect(c.querySelectorAll('.resume-c.record').length).toBe(1);
    expect(c.querySelector('.resume-top').textContent).toMatch(/Jambes 20 · Bras 18,25 · Dos 9,5/);
    expect(c.querySelector('.resume-top').textContent).not.toMatch(/Tronc/);
  });
  test('sans record, pas de chiffre de record ; la durée n\'est plus sur la carte', () => {
    const c = rendre(vue({ records: 0, duree_min: null }));
    expect([...c.querySelectorAll('.resume-l')].map((n) => n.textContent)).toEqual(['séries de travail', 'volume']);
  });
  test('un toucher ouvre le volume ; une semaine sans séance ne rend rien', () => {
    const v = vue(); const c = rendre(v);
    c.querySelector('.resume-sem').click();
    expect(v.surChoix).toHaveBeenCalledTimes(1);
    expect(rendre(null).children.length).toBe(0);
  });
});

describe('l’écran : la carte de séance', () => {
  test('PR 3 : UNE ligne par séance (nom · date courte · durée · records en pastille), puis « N exercices · N séries de travail » en sous-texte', () => {
    const c = document.createElement('div');
    const resume = { id: 'S1', titre: 'Haut R', nbExercices: 5, nbSeriesTravail: 15, estSortie: false, incomplet: false, apercu: null, duree_min: 62, records: 5 };
    window.THRendu.rendreJours(c, [{ nom: 'Lundi', date: new Date(2026, 11, 7), seances: [{ id: 'S1' }] }], () => resume, () => {}, null, '');
    const haut = c.querySelector('.seance-haut');
    expect([...haut.children].map((n) => n.className)).toEqual(['seance-titre', 'seance-date', 'seance-duree', 'seance-records']);
    expect(haut.querySelector('.seance-date').textContent).toBe('7\u00a0déc.');
    expect(haut.querySelector('.seance-duree').textContent).toBe('62 min');
    expect(haut.querySelector('.seance-records').textContent).toBe('5 records');
    expect(c.querySelector('.seance-meta').textContent).toBe('5 exercices · 15 séries de travail');
    expect(c.querySelector('.jour-tete')).toBeNull();
  });
  test('PR 3 : sans record ni durée, la ligne est le nom et la date ; un aperçu montre DEUX exercices au plus', () => {
    const c = document.createElement('div');
    const resume = { id: 'S2', titre: 'Jambes', nbExercices: 4, nbSeriesTravail: 9, estSortie: false, incomplet: false, duree_min: null, records: 0,
      apercu: { tete: [{ nom: 'Squat', charge: 100, reps: 5 }, { nom: 'Presse', charge: 180, reps: 8 }], autres: 2 } };
    window.THRendu.rendreJours(c, [{ nom: 'Mardi', date: new Date(2026, 11, 8), seances: [{ id: 'S2' }] }], () => resume, () => {}, null, '');
    expect([...c.querySelector('.seance-haut').children].map((n) => n.className)).toEqual(['seance-titre', 'seance-date']);
    expect(c.querySelectorAll('.apercu-exo')).toHaveLength(2);
    expect(c.querySelector('.apercu-autres').textContent).toBe('et 2 autres exercices');
  });
  test('PR 3 : l\'aperçu du modèle est de deux exercices (une seule source)', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/modele.js'), 'utf8');
    expect(src).toContain('var APERCU_MAX = 2;');
  });
});
