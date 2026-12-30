/** @jest-environment node */
// 30/12/2026 — en calisthénie, une séance ne porte qu'UN rowing : la place des tractions ne prend jamais un tirage horizontal, `cal_rowing` a la sienne
// (specs/deltas/2026-12-30-calisthenie-un-seul-rowing.md). Sur le vrai catalogue.
process.env.TZ = 'Europe/Paris';
['modele', 'profil', 'semaine', 'moteur', 'palier'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
const M = globalThis.THModele, P = globalThis.THProfil;
const CAT = M.indexerExercices(require('./fixtures/catalogue-fiches-2026-12-11.json'));
const AIDES = ['traction_assistee', 'tractions_elastique'];

const generer = (o) => G.generer(CAT, Object.assign({ jours: 3, objectif: 'calisthenie', materiel: 'salle_complete', anciennete: '1_a_3_ans', faits: {}, priorites: [], ecartes: [], depart_calisthenie: null }, o));
const horizontaux = ['rowing_inverse'].concat(M.freresDe(CAT, 'rowing_inverse'));
const rowings = (rt) => rt.exercices.map((l) => l.exercise_slug).filter((s) => horizontaux.includes(s));
const place = (rts, motif) => rts[0].exercices.filter((l) => l.motif === motif).map((l) => l.exercise_slug);

test('65 ans et plus, les deux aides refusées : un tirage vertical dans la place des tractions, un seul rowing', () => {
  const rts = generer({ plus65: true, ecartes: AIDES });
  expect(place(rts, 'cal_tirage')).toEqual(['tirage_poitrine_poulie']);
  expect(place(rts, 'cal_rowing')).toEqual(['rowing_inverse']);
});
test('qui tient déjà le rowing pieds surélevés, sans une traction : pas de second rowing en complément, à tout âge', () => {
  [{}, { plus65: true }, { menager_prudent: true }].forEach((q) => {
    const rts = generer(Object.assign({ faits: { rowing_inverse_pieds_sureleves: 6 }, depart_calisthenie: { tractions: 0 } }, q));
    rts.forEach((rt) => expect(rowings(rt)).toEqual(['rowing_inverse_pieds_sureleves']));
  });
});
test('aucun tirage vertical possible : le rowing garde sa place, celle des tractions reste vide, jamais la descente seule à 65 ans', () => {
  const rts = generer({ plus65: true, materiel: 'poids_du_corps', barre_traction: true, ecartes: AIDES.concat('tirage_vertical_elastique') });
  expect(place(rts, 'cal_tirage')).toEqual([]);
  rts.forEach((rt) => { expect(rowings(rt)).toHaveLength(1); expect(rt.exercices.map((l) => l.exercise_slug)).not.toContain('traction_negative'); });
});
test('jamais deux rowings dans une séance, selon l’âge, le matériel, l’ancienneté et ce qui est refusé', () => {
  const refus = [[], ['traction_assistee'], AIDES, AIDES.concat('traction_negative'), AIDES.concat('tirage_vertical_elastique'), ['rowing_inverse'], ['rowing_inverse', 'tirage_poitrine_poulie']];
  const trop = [];
  P.MATERIELS.forEach((m) => P.ANCIENNETES.forEach((a) => [{}, { plus65: true }, { menager_prudent: true }].forEach((q) => refus.forEach((ecartes) => [3, 5].forEach((jours) => {
    const e = Object.assign({ materiel: m.cle, anciennete: a.cle, ecartes, jours }, q);
    if (generer(e).some((rt) => rowings(rt).length > 1)) trop.push(e);
  })))));
  expect(trop).toEqual([]);
});
test('1 à 4 tractions : les tractions puis leur version aidée, comme avant', () => {
  const slugs = generer({ depart_calisthenie: { tractions: 3 } })[0].exercices.map((l) => l.exercise_slug);
  expect(slugs).toEqual(expect.arrayContaining(['tractions', 'traction_assistee', 'rowing_inverse']));
});
