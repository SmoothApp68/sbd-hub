//
// CE QUE LE COACH NE MET PAS D'OFFICE, selon la personne (26/12/2026). Une source, `Modele.pasDOffice` ; detail : specs/deltas/2026-12-26-exercices-selon-le-profil.md.
process.env.TZ = 'Europe/Paris';
const extrait = require('./fixtures/catalogue-reel-extrait.json');
const fiches = require('./fixtures/catalogue-fiches-2026-12-11.json');

let M, P, G, F, cat, tous;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'bilan', 'profil', 'poids', 'palier', 'moteur', 'seance', 'reco', 'routines', 'equilibres'].forEach((m) => require(`../../v2/js/${m}.js`));
  M = global.THModele; P = global.THProfil;
  G = require('../../v2/js/generateur.js');
  require('../../v2/js/construction-par-cibles.js');
  F = require('../../v2/js/fiches-machines.js');
  const parSlug = (l) => Object.fromEntries((Array.isArray(l) ? l : Object.values(l)).map((x) => [x.slug, x]));
  cat = parSlug(extrait); tous = parSlug(fiches);
  const pousser = { muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'], schema_mouvement: 'pousser_vertical' };
  const ajout = (s, charge, echelle, rang, plus) => { cat[s] = Object.assign({ mesure: 'reps', charge, echelle, echelle_rang: rang, muscles_stabilisateurs: [], champs_series: [], nature: 'force', habilete: false, actif: true }, tous[s], plus); };
  ajout('traction_assistee', 'assistance', 'tractions', 1, { muscles_primaires: ['grand_dorsal'], muscles_secondaires: ['biceps'], mesure: 'charge_reps' });
  ajout('dips_torse_assiste', 'assistance', 'dips_torse', 1, Object.assign({ mesure: 'charge_reps' }, pousser));
});
const V65 = { plus65: true }, DEBUTANT = { debutant: true }, AUTRE = {};
const entree = (o) => Object.assign({ jours: 3, objectif: 'muscle', anciennete: '3_a_5_ans', materiel: 'salle_complete', priorites: [], ecartes: [], faits: {} }, o);
const slugs = (e) => G.generer(cat, e).reduce((t, rt) => t.concat(rt.exercices.map((l) => l.exercise_slug)), []);
const ecartes = (e) => slugs(e).filter((s) => M.pasDOffice(s, P.quiPourLeCoach(e), null, !!(e.faits || {})[s]));
const chaque = (f) => ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => ['salle_complete', 'salle_basique', 'maison_equipee', 'maison_minimal'].forEach((materiel) => [2, 3, 4, 5].forEach((jours) => f({ objectif, materiel, jours }))));

test('chaque exercice des propriétés et des relais existe au catalogue ; un relais n’est jamais lui-même écarté pour la même personne', () => {
  const noms = [].concat(...Object.values(M.PROPRIETES), Object.keys(M.RELAIS), ...Object.values(M.RELAIS));
  expect(noms.filter((s) => !tous[s])).toEqual([]);
  [V65, DEBUTANT].forEach((q) => Object.keys(M.RELAIS).filter((s) => M.pasDOffice(s, q)).forEach((s) => expect(M.RELAIS[s].filter((r) => M.pasDOffice(r, q))).toEqual([])));
});
test('pour qui : la bulgare chargée (65 ans et plus, débutant), sans charge (65 ans et plus), la descente seule (65 ans et plus), sauts et gestes techniques (tous)', () => {
  const pour = (s) => [V65, DEBUTANT, AUTRE].map((q) => M.pasDOffice(s, q) !== null);
  expect(pour('split_squat_bulgare')).toEqual([true, true, false]);
  expect(pour('split_squat_bulgare_poids_du_corps')).toEqual([true, false, false]);
  expect(pour('traction_negative')).toEqual([true, false, false]);
  expect(pour('squat_saute')).toEqual([true, true, true]);
  expect(pour('thruster_barre')).toEqual([true, true, true]);
  // ce qui reste proposé à tout âge
  ['fente_arriere_haltere', 'step_up_haltere', 'squat_barre', 'souleve_de_terre_une_jambe', 'equilibre_une_jambe'].forEach((s) => expect(pour(s)[0]).toBe(false));
});
test('déjà fait, choisi ou déclaré : passe toujours', () => {
  expect(M.pasDOffice('split_squat_bulgare', V65, null, true)).toBeNull();
  expect(slugs(entree({ plus65: true, materiel: 'maison_minimal', faits: { split_squat_bulgare: 12 } }))).toContain('split_squat_bulgare');
  expect(G.departDeCalisthenie({ pistol: true }, { qui: V65 }).jambes).toEqual(['pistol_squat']);
});
test('aucun programme neuf ne porte un exercice écarté, et aucun ne perd de séance ni de place vide', () => {
  chaque((o) => [{ plus65: true }, { anciennete: 'moins_1_an' }, { plus65: true, anciennete: 'moins_1_an' }].forEach((q) => {
    const e = entree(Object.assign({}, o, q));
    const trop = ecartes(e).filter((s) => !['tractions', 'rowing_inverse', 'releve_de_genoux_suspendu'].includes(s));   // le poids du corps lourd : en dernier recours, comme avant
    expect([o, q, trop]).toEqual([o, q, []]);
  }));
});
test('la place de la bulgare revient au squat goblet puis à la fente arrière, jamais à un exercice sans charge', () => {
  const e = entree({ plus65: true, materiel: 'maison_minimal', objectif: 'force' });
  expect(slugs(e)).toEqual(expect.arrayContaining(['squat_goblet_haltere', 'fente_arriere_haltere']));
  expect(slugs(e)).not.toContain('step_up');
});
test('calisthénie à 65 ans : une aide au lieu de la descente seule, la fente arrière au lieu de la bulgare ; sans aide possible, jamais une marche plus dure', () => {
  const s = slugs(entree({ plus65: true, objectif: 'calisthenie' }));
  expect(s).toEqual(expect.arrayContaining(['traction_assistee', 'dips_torse_assiste', 'fente_arriere']));
  const c = Object.assign({}, cat); delete c.dips_torse_assiste; delete c.dips_torse_elastique;
  const t = G.generer(c, entree({ plus65: true, objectif: 'calisthenie' })).reduce((x, rt) => x.concat(rt.exercices.map((l) => l.exercise_slug)), []);
  expect(t).not.toContain('dips_torse');
  expect(t).not.toContain('dips_negatif');
  // témoin : avant 65 ans, l'aide aussi (table du 26/12/2026), et la bulgare reste
  expect(slugs(entree({ objectif: 'calisthenie' }))).toEqual(expect.arrayContaining(['traction_assistee', 'dips_torse_assiste', 'split_squat_bulgare_poids_du_corps']));
});
test('la marche suivante : à 65 ans, la descente seule se passe ; jamais jusqu’à une habileté', () => {
  const m = (slug, echelle, rang, plus) => Object.assign({ slug, mesure: 'reps', charge: 'aucune', nature: 'force', echelle, echelle_rang: rang }, plus);
  const I = Object.fromEntries([m('pompes_genoux', 'pompes', 1), m('pompes_negatives', 'pompes', 2), m('pompes', 'pompes', 3),
    m('squat_poids_du_corps', 'squat_poids_du_corps', 1), m('split_squat_bulgare_poids_du_corps', 'squat_poids_du_corps', 2), m('squat_crevette_x', 'squat_poids_du_corps', 3, { nature: 'habilete' })].map((x) => [x.slug, x]));
  const qui = { plus65: true, habiletes: true };
  expect(M.marcheSuivante(I, 'pompes_genoux', {}).cible).toEqual(['pompes_negatives']);
  expect(M.marcheSuivante(I, 'pompes_genoux', { qui }).cible).toEqual(['pompes']);
  expect(M.marcheSuivante(I, 'squat_poids_du_corps', { objectif: 'calisthenie', qui })).toBeNull();
});
test('un changement proposé et l’ordre de « Remplacer » : écarté, il passe après la liste du coach, jamais caché', () => {
  const rang = (date_naissance) => G.rangDuRemplacant(cat, 'presse_a_cuisses', { objectif: 'muscle', date_naissance })('split_squat_bulgare');
  expect(rang('1950-01-01')).toBeGreaterThan(rang('1990-01-01'));
});
test('l’écran « Où tu en es » et le programme lisent la même table', () => {
  expect(G.departDeCalisthenie({}, { qui: V65 })).toEqual({ tractions: ['traction_assistee', 'rowing_inverse'], pompes: ['pompes'], dips: ['dips_torse_assiste'], jambes: ['fente_arriere'] });
  expect(G.departDeCalisthenie({}, { qui: V65, ok: (s) => !/assiste/.test(s) }).tractions[0]).toBe('tractions_elastique');
});
test('chaque relais a sa ligne pour un débutant à la salle', () => {
  [].concat(...Object.values(M.RELAIS)).forEach((s) => expect([s, typeof F.GESTES[s]]).toEqual([s, 'string']));
});
