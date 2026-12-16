//
// 15/12/2026 — la zone d'un exercice remplacé en séance (MOTEUR « Delta du 15/12/2026 — la zone d'un exercice remplacé »).
// Cas réel : hack squat à la place du squat barre (ligne en Lourd), proposé en 9-12 par la déduction de son historique.
//
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
const Moteur = global.THMoteur || (typeof window !== 'undefined' ? window.THMoteur : null);
const Seance = global.THSeance || (typeof window !== 'undefined' ? window.THSeance : null);

const base = { zone: 'lourd', frere: true, isolation: false, slug: 'hack_squat_machine', barre: false, correction: false };

describe('Moteur.zoneDuRemplacant', () => {
  test('un frère à la machine reprend la ligne, plafonné à Mix (le cas du hack squat)', () => {
    expect(Moteur.zoneDuRemplacant(base)).toBe('mix');
  });
  test('un frère à la barre garde le Lourd de la ligne', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { barre: true }))).toBe('lourd');
  });
  test('une zone plus haute que Lourd est reprise telle quelle, machine ou barre', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { zone: 'hypertrophie' }))).toBe('hypertrophie');
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { zone: 'mix' }))).toBe('mix');
  });
  test('rien à poser : correction explicite, isolation, poids du corps, pas un frère, ligne sans zone', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { correction: true }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { isolation: true }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { slug: 'tractions' }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { frere: false }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { zone: null }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { zone: 'n_importe_quoi' }))).toBeNull();
    expect(Moteur.zoneDuRemplacant(null)).toBeNull();
  });
});

describe('Seance.remplacerExercice porte la zone posée', () => {
  const seance = { id: 's1', exercices: [{ exercise_slug: 'squat_barre', zone_plan: 'lourd', series: [{ id: 'a', type_serie: 'travail' }] }] };
  test('avec une zone : le remplaçant la reçoit ; sans : Automatique (comme avant)', () => {
    const avec = Seance.remplacerExercice(seance, 0, 'hack_squat_machine', () => 'n1', 'mix');
    expect(avec.exercices[0].exercise_slug).toBe('hack_squat_machine');
    expect(avec.exercices[0].zone_plan).toBe('mix');
    const sans = Seance.remplacerExercice(seance, 0, 'hack_squat_machine', () => 'n2');
    expect(sans.exercices[0].zone_plan).toBeNull();
  });
});

describe('Moteur.zoneDuRemplacant : l\'unilatéral plafonne à Mix, même à la barre', () => {
  test('un frère unilatéral reprend Lourd plafonné à Mix (fente bulgare, squat une jambe)', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { unilateral: true }))).toBe('mix');
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { barre: true, unilateral: true }))).toBe('mix');
  });
  test('sans le champ ou à faux, rien ne change : la barre garde le Lourd', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { barre: true }))).toBe('lourd');
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { barre: true, unilateral: false }))).toBe('lourd');
  });
  test('une zone déjà sous Lourd est reprise telle quelle', () => {
    expect(Moteur.zoneDuRemplacant(Object.assign({}, base, { zone: 'hypertrophie', unilateral: true }))).toBe('hypertrophie');
  });
});

describe('Seance.remplacerExercice pose les reps visées du remplaçant', () => {
  const seance = { id: 's1', exercices: [{ exercise_slug: 'squat_barre', zone_plan: 'lourd', series: [
    { id: 'a', type_serie: 'echauffement' }, { id: 'b', type_serie: 'travail', reps_visees: 3 }, { id: 'c', type_serie: 'recul', reps_visees: 5 }] }] };
  test('toutes les lignes hors chauffe portent la visée donnée, jamais celle de l\'ancien exercice', () => {
    const r = Seance.remplacerExercice(seance, 0, 'hack_squat_machine', () => 'n', 'mix', 6).exercices[0].series;
    expect(r.map((s) => s.reps_visees)).toEqual([null, 6, 6]);
    expect(r.map((s) => s.type_serie)).toEqual(['echauffement', 'travail', 'recul']);
  });
  test('sans visée (ou non entière) : rien n\'est posé, comme avant', () => {
    [undefined, null, 'x', 0].forEach((v) => {
      const r = Seance.remplacerExercice(seance, 0, 'hack_squat_machine', () => 'n', 'mix', v).exercices[0].series;
      expect(r.every((s) => s.reps_visees === null)).toBe(true);
    });
  });
});
