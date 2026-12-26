/** @jest-environment node */
//
// 26/12/2026 — « ÇA NE VA PAS AVEC CET EXERCICE » (specs/deltas/2026-12-26-ca-ne-va-pas.md) : les sorties, ce que le coach met à la place, le programme, et « Annuler ».
global.self = global;
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil'].forEach((f) => require('../../v2/js/' + f + '.js'));
const S = require('../../v2/js/seance.js');
const F = require('../../v2/js/fiches-machines.js');

test('⚠️ toute fiche a un remplaçant, avec sa ligne « comment ça se passe » ; jamais la même machine, jamais une barre', () => {
  Object.keys(F.FICHES).forEach((slug) => {
    const v = F.aLaPlace(slug, () => true);
    expect([slug, typeof v]).toEqual([slug, 'string']);
    expect(F.memesMachines(slug)).not.toContain(v);
  });
  Object.values(F.A_LA_PLACE).forEach((l) => l.forEach((s) => {
    expect([s, typeof F.gesteEnMots(s)]).toEqual([s, 'string']);
    expect(s).not.toMatch(/barre|smith/);
  }));
});
test('le premier de libre ; aucun : `null`, la liste s’ouvre', () => {
  expect(F.aLaPlace('presse_a_cuisses', () => true)).toBe('squat_goblet_haltere');
  expect(F.aLaPlace('presse_cuisses_verticale_machine', (s) => s !== 'squat_goblet_haltere')).toBe('fente_arriere_haltere');
  expect(F.aLaPlace('presse_a_cuisses', () => false)).toBeNull();
  expect(F.aLaPlace('curl_haltere', () => true)).toBeNull();
});
test('les sorties : ni « pourquoi », ni « je », ni « ma » ; « Juste un carnet » ne promet aucune proposition', () => {
  const t = JSON.stringify(F.sorties(false));
  expect(F.sorties(false).map((s) => s.nom)).toEqual(['Elle est prise', 'Absente de ta salle', 'Pas à l’aise dessus']);
  expect(t).not.toMatch(/pourquoi|\bje\b|\bma\b|poids|douleur/i);
  expect(JSON.stringify(F.sorties(true))).not.toMatch(/coach/);
});
test('la case du programme dit ce que chaque séance reçoit', () => {
  const n = (s) => s.toUpperCase();
  expect(F.motsDuProgramme([{ nom: 'A', vers: 'x' }, { nom: 'B', vers: 'x' }], 'x', n).replace(/\u00a0/g, ' ')).toBe('Dans « A » et « B ». Et le coach ne te proposera plus cette machine.');
  expect(F.motsDuProgramme([{ nom: 'A', vers: 'x' }, { nom: 'B', vers: 'y' }, { nom: 'C', vers: null }], 'x', n).replace(/\u00a0/g, ' '))
    .toBe('Dans « A ». Dans « B », ce sera Y. « C » ne change pas. Et le coach ne te proposera plus cette machine.');
});
test('⚠️ « Annuler » : l’exercice, ses séries et sa ligne de routine reviennent, et le geste n’a pas eu lieu', () => {
  const exo = { exercise_slug: 'a', routine_exercise_id: 'r1', repos_cible_s: 90, note: 'n', groupe_superset: null, series: [{ id: '1', type_serie: 'travail', reps_visees: 10 }] };
  const depart = { id: 's', gestes: [{ geste: 'remplacement', slug: 'a', vers: 'b' }], exercices: [exo] };   // un geste d'avant, le même : il reste
  let i = 0;
  let s = S.noterGeste(depart, { geste: 'remplacement', slug: 'a', vers: 'b' });
  s = S.remplacerExercice(s, 0, 'b', () => 'n' + (++i));
  s = S.defaireLeRemplacement(s, 0, exo);
  expect(s.exercices).toEqual([expect.objectContaining(exo)]);
  expect(s.gestes.length).toBe(1);
});
