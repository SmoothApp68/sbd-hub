/** @jest-environment node */
//
// 17/12/2026 (décision d'Aurélien, Q19 : « mêmes exercices d'une séance à l'autre ») — le débutant à 3 séances refait quatre gros mouvements sur la MÊME
// machine : presse A/C, développé couché A/C, rowing A/B, tirage vertical B/C. Le reste ne revient pas. 24/12/2026 : la même règle à 2, 4, 5 et 6 séances.
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur'].forEach((f) => require(`../../v2/js/${f}.js`));
const G = global.THGenerateur;
const CAS = require('./fixtures/cas-60-6-generateur.json');
const cat = {};
Object.keys(CAS.catalogue).forEach((s) => { const [e, p, q] = CAS.catalogue[s]; cat[s] = { equipement: e, muscles_primaires: p.slice(), muscles_secondaires: q.slice() }; });
const slugs = (r) => r.map((x) => x.exercices.map((e) => e.exercise_slug));
const gen = (jours, materiel) => G.generer(cat, { objectif: 'muscle', jours, anciennete: 'moins_1_an', materiel });

const M = global.THModele;
const reel = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));
const genReel = (faits) => G.generer(reel, { objectif: 'muscle', jours: 3, anciennete: 'moins_1_an', materiel: 'salle', faits });

describe('le débutant à 3 séances : un tronc commun', () => {
  test('⚠️ DISCRIMINANT — la place « jambes » suit l\'historique : presse, squat à la barre ou hack, en A et en C', () => {
    [[{}, 'presse_a_cuisses'], [{ squat_barre: 12 }, 'squat_barre'], [{ hack_squat_machine: 9 }, 'hack_squat_machine']].forEach(([faits, attendu]) => {
      const [a, , c] = slugs(genReel(faits));
      expect(a).toContain(attendu);
      expect(c).toContain(attendu);
    });
  });
  test('quatre mouvements reviennent sur la même machine', () => {
    const [a, b, c] = slugs(gen(3, 'salle'));
    const commun = (x, y) => x.filter((s) => y.includes(s));
    expect(commun(a, c).length).toBeGreaterThanOrEqual(2);   // presse, développé couché
    expect(commun(a, b).length).toBeGreaterThanOrEqual(1);   // rowing
    expect(commun(b, c).length).toBeGreaterThanOrEqual(1);   // tirage vertical
  });
  test('aucune séance n\'est vide, même sans machine (poids du corps)', () => {
    gen(3, 'poids_du_corps').forEach((rt) => expect(rt.exercices.length).toBeGreaterThan(0));
  });
  test('⚠️ 2 séances : la jambe et le développé couché reviennent sur la même machine', () => {
    const [a, b] = slugs(G.generer(reel, { objectif: 'muscle', jours: 2, anciennete: 'moins_1_an', materiel: 'salle' }));
    expect(a).toContain('presse_a_cuisses');
    expect(b).toContain('presse_a_cuisses');
    expect(a).toContain('chest_press_machine');
    expect(b).toContain('chest_press_machine');
  });
  test('4, 5 et 6 séances : la jambe et le développé couché reviennent sur la même machine', () => {
    [4, 5, 6].forEach((jours) => {
      const tous = slugs(G.generer(reel, { objectif: 'muscle', jours, anciennete: 'moins_1_an', materiel: 'salle' }));
      ['presse_a_cuisses', 'chest_press_machine'].forEach((s) => expect([jours, s, tous.filter((x) => x.includes(s)).length >= 2]).toEqual([jours, s, true]));
    });
  });
});
