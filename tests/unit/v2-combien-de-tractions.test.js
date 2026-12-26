//
// « Combien de tractions fais-tu d’affilée ? » (23/12/2026, « Oui, on demande ») : une réponse, une colonne (`depart_calisthenie.tractions`),
// un seul lecteur pour le tirage vertical de tous les buts (`Generateur.tirageDeLaPersonne`). Detail : specs/deltas/2026-12-23-combien-de-tractions.md.
process.env.TZ = 'Europe/Paris';
const extrait = require('./fixtures/catalogue-reel-extrait.json');
const fiches = require('./fixtures/catalogue-fiches-2026-12-11.json');

let G, Q, C, cat;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'bilan', 'profil', 'poids', 'palier', 'moteur', 'seance', 'reco', 'routines', 'equilibres'].forEach((m) => require(`../../v2/js/${m}.js`));
  G = require('../../v2/js/generateur.js');
  require('../../v2/js/construction-par-cibles.js');
  C = require('../../v2/js/construction.js');
  require('../../v2/js/autre-sport.js');
  require('../../v2/js/ma-priorite.js');
  Q = require('../../v2/js/questionnaire.js');
  const parSlug = (l) => Object.fromEntries((Array.isArray(l) ? l : Object.values(l)).map((x) => [x.slug, x]));
  cat = parSlug(extrait);
  const plus = parSlug(fiches);
  ['traction_assistee', 'tractions_elastique'].forEach((s) => {
    cat[s] = Object.assign({}, cat.tractions, plus[s], { charge: s === 'traction_assistee' ? 'assistance' : 'corps' });
  });
});

const BUTS = ['muscle', 'les_deux', 'force', 'forme'];
const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', anciennete: '1_a_3_ans', materiel: null, priorites: [], ecartes: [], faits: {} }, o);
const dit = (n) => ({ depart_calisthenie: { tractions: n } });
const structureDe = (rt) => global.THMoteur.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset || null, repos_cible_s: null,
  series: Array.from({ length: (l.series || 0) + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
const slugs = (e) => G.generer(cat, e).reduce((t, rt) => t.concat(rt.exercices.map((l) => l.exercise_slug)), []);

describe('le programme suit la réponse, pour tous les buts', () => {
  test('sans réponse, la liste d’avant : aucune traction d’office', () => {
    expect(G.tirageDeLaPersonne(cat, entree())).toBeNull();
    BUTS.forEach((objectif) => expect(slugs(entree({ objectif }))).not.toContain('tractions'));
  });
  test('3 ou plus : des tractions, même chez un débutant ; 2 ou moins : jamais des tractions seules', () => {
    BUTS.forEach((objectif) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [3, 4, 5].forEach((jours) => {
      const s = (n) => slugs(entree(Object.assign({ objectif, anciennete, jours }, dit(n))));
      expect([objectif, anciennete, jours, s(3).includes('tractions')]).toEqual([objectif, anciennete, jours, true]);
      [0, 1, 2].forEach((n) => expect(s(n)).not.toContain('tractions'));
    })));
  });
  test('zéro : le tirage à la poulie, puis les tractions assistées à la séance suivante', () => {
    const s = slugs(entree(dit(0)));
    expect(s).toContain('tirage_poitrine_poulie');
    expect(s).toContain('traction_assistee');
  });
  test('les tractions en priorité : l’assistée d’abord, avec la série de plus de la priorité', () => {
    const e = entree(Object.assign({ jours: 3, priorites: ['tractions'] }, dit(0)));
    const l = G.generer(cat, e).reduce((t, rt) => t.concat(rt.exercices), []).filter((x) => x.exercise_slug === 'traction_assistee')[0];
    expect(l.prioritaire).toBe(true);
  });
  test('65 ans et plus, zéro : la poulie et la machine d’abord', () => {
    expect(G.tirageDeLaPersonne(cat, entree(Object.assign({ plus65: true }, dit(0)))).slice(0, 2)).toEqual(['tirage_poitrine_poulie', 'tirage_poitrine_machine']);
  });
  test('à la maison avec une barre : l’élastique, sinon la négative, cinq reps au plus ; jamais des tractions seules', () => {
    const e = entree(Object.assign({ materiel: 'maison_minimal', barre_traction: true }, dit(0)));
    const l = G.generer(cat, e).reduce((t, rt) => t.concat(rt.exercices), []);
    expect(l.map((x) => x.exercise_slug)).not.toContain('tractions');
    l.filter((x) => x.exercise_slug === 'traction_negative').forEach((x) => expect(x.reps).toBeLessThanOrEqual(5));
    expect(l.some((x) => ['tractions_elastique', 'tirage_vertical_elastique', 'traction_negative'].includes(x.exercise_slug))).toBe(true);
  });
  test('le programme fini (volume, équilibre) ne remet pas de tractions, et la phrase dit ce qu’il contient', () => {
    BUTS.forEach((objectif) => [0, 8].forEach((n) => {
      const e = entree(Object.assign({ objectif }, dit(n)));
      const rts = C.construireAvecFaits(cat, e, { cible: null, declaree: 60, priorites: [], catalogue: cat, refusPaires: [], structureDe }).routines;
      const s = rts.reduce((t, rt) => t.concat(rt.exercices.map((l) => l.exercise_slug)), []);
      expect([objectif, n, s.includes('tractions')]).toEqual([objectif, n, n === 8]);
      expect(G.phraseDesTractions(cat, e, rts)).toMatch(n ? /^Tu fais 8 tractions d’affilée : je les mets/ : /^Tu fais zéro traction d’affilée : je pars/);
    }));
    expect(G.phraseDesTractions(cat, entree(), [])).toBeNull();
  });
});

describe('la question', () => {
  const ctx = (o) => Object.assign({ refaire: true, objectif: 'muscle', anciennete: '1_a_3_ans', materiel: 'salle_complete', barreTraction: null }, o);
  const vu = (o) => Q.ecransVisibles(ctx(o)).includes(Q.TRACTIONS);
  test('posée à tous les buts, avec ou sans séances ; la calisthénie garde « Où tu en es »', () => {
    BUTS.forEach((objectif) => { expect(vu({ objectif })).toBe(true); expect(vu({ objectif, aDesSeances: true })).toBe(true); });
    expect(vu({ objectif: 'calisthenie' })).toBe(false);
  });
  test('jamais quand elle ne sert à rien : déjà faites, pas de barre, pas de programme à construire', () => {
    expect(vu({ faitDesTractions: true })).toBe(false);
    expect(vu({ barreTraction: false })).toBe(false);
    expect(vu({ materiel: 'maison_minimal' })).toBe(false);
    expect(vu({ materiel: 'maison_minimal', barreTraction: true })).toBe(true);
    expect(vu({ refaire: false, programme: 'moi_meme', aDesRoutines: false })).toBe(false);
  });
  test('elle écrit la même colonne que la calisthénie, sans effacer les autres chiffres ; vide, rien ne change', () => {
    const profil = { depart_calisthenie: { tractions: null, pompes: 20, dips: 4, pistol: null, le: '2026-01-01' } };
    const rep = Q.reponsesInitiales(profil, null);
    expect(Q.champsDeLEcran(Q.TRACTIONS, Object.assign({}, rep), profil, { maintenant: new Date(2026, 11, 23) }).champs).toEqual({});
    const d = Q.champsDeLEcran(Q.TRACTIONS, Object.assign({}, rep, { dep_tractions: 0 }), profil, { maintenant: new Date(2026, 11, 23) }).champs.depart_calisthenie;
    expect(d).toMatchObject({ tractions: 0, pompes: 20, dips: 4 });
  });
  test('déjà faites dans ses séances : la traction, une plus dure ; jamais une aide ni une négative', () => {
    const f = (s) => G.faitDesTractions(cat, { [s]: 3 });
    expect(['tractions', 'tractions_leste', 'traction_assistee', 'traction_negative', 'tirage_poitrine_poulie'].map(f)).toEqual([true, true, false, false, false]);
    expect(G.faitDesTractions(null, {})).toBe(false);
  });
  test('l’écran et le récapitulatif', () => {
    const visibles = Q.ecransVisibles(ctx());
    const v = Q.vueDe(Q.TRACTIONS, { rep: { dep_tractions: 0 }, textes: {}, erreurs: {}, visibles, refaire: true });
    expect(v.titre).toBe('Combien de tractions fais-tu d’affilée ?');
    expect(v.bouton.actif).toBe(true);
    expect(v.blocs[0].champs.map((c) => c.cle)).toEqual(['dep_tractions']);
  });
});
