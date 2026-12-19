'use strict';
// Q49 C (16/12/2026) — « ce que tu fais d'ordinaire » : le milieu de la meilleure force estimée de tes 3 dernières séances ; le meilleur jour reste `force`.
const Modele = require('../../v2/js/modele.js');
const Moteur = require('../../v2/js/moteur.js');

const EXO = { slug: 'squat_barre', equipement: 'barre', mesure: 'charge_reps' };
const seance = (jour, charge, reps) => ({ debut: '2026-' + jour + 'T10:00:00Z', series: [{ id: jour, type_serie: 'travail', charge_kg: charge, reps }] });
const recs = (seances) => Modele.recordsDeLExercice(seances, new Date('2026-12-20T10:00:00Z'), { equipement: 'barre', exo: EXO });

describe('force ordinaire (Q49)', () => {
  test('un bon jour isolé : l\u2019ordinaire est le milieu des 3 dernières séances, le meilleur jour reste la force', () => {
    const r = recs([seance('11-12', 140, 5), seance('11-28', 125, 5), seance('12-05', 130, 5), seance('12-12', 127.5, 5)]);
    expect(r.force.charge).toBe(140);
    expect(r.ordinaire).not.toBeNull();
    expect(r.ordinaire.charge).toBe(127.5);
    expect(r.ordinaire.valeur).toBeLessThan(r.force.valeur - 1);
    expect(r.ordinaire.ordinaire).toBe(true);
  });
  test('le coach lit toujours le meilleur point', () => {
    const r = recs([seance('11-12', 140, 5), seance('11-28', 125, 5), seance('12-05', 130, 5), seance('12-12', 127.5, 5)]);
    expect(r.unRM.charge).toBe(140);
  });
  test('moins de 3 séances : rien ne change', () => {
    expect(recs([seance('12-05', 130, 5), seance('12-12', 127.5, 5)]).ordinaire).toBeNull();
  });
  test('régulier (écart sous 1 kg) : un seul chiffre', () => {
    expect(recs([seance('11-28', 130, 5), seance('12-05', 130, 5), seance('12-12', 130, 5)]).ordinaire).toBeNull();
  });
  test('un plancher (1 rep) se dit tel quel, sans ordinaire', () => {
    expect(recs([seance('11-28', 150, 1), seance('12-05', 140, 1), seance('12-12', 145, 1)]).ordinaire).toBeNull();
  });
  test('les mots viennent du formateur unique', () => {
    expect(Modele.MOTS_DE_FORCE.meilleur).toBe('Ton meilleur jour');
    expect(Modele.MOTS_DE_FORCE.ordinaire).toMatch(/ordinaire/);
  });
});
