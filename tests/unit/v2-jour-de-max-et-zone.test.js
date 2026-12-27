/** @jest-environment node */
//
// 27/12/2026 — UN JOUR DE MAX NE DIT PAS QUE LA ZONE EST DÉJÀ TRAVAILLÉE (specs/deltas/2026-12-27-un-jour-de-max-n-ouvre-pas-la-zone.md). Le VRAI chemin (`consigneDExercice`), séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const seance = (id, jour, series) => ({ seance: { id, debut: jour + 'T17:00:00+00:00', gestes: [] },
  series: series.map(([type_serie, charge_kg, reps, ressenti], k) => ({ type_serie, charge_kg, reps, ressenti: ressenti || null, rang: k + 1, validee_a: jour + 'T17:' + (10 + k) + ':00+00:00' })) });
const SIX = seance('S0', '2026-12-02', [['travail', 112.5, 6], ['travail', 112.5, 6], ['travail', 112.5, 5]]);
const DIX = seance('S0', '2026-12-02', [['travail', 100, 10], ['travail', 100, 10], ['travail', 100, 9]]);
const MAX = seance('S1', '2026-12-10', [['echauffement', 20, 10], ['test', 152.5, 1, 'reste_2'], ['test', 165, 1, 'reste_0'], ['recul', 130, 6], ['recul', 130, 6]]);
const lire = (groupes, o) => M.consigneDExercice(groupes, {}, '2026-12-13T17:00:00+00:00', Object.assign({ slug: 'squat_barre', mesure: 'charge_reps', equipement: 'barre', objectif: 'muscle',
  zonePlan: 'hypertrophie', zoneEcrite: 'hypertrophie', zonesRecues: { S1: ['hypertrophie'] } }, o || {}));
const dit = (r) => [r.consigne.etat, r.libelles.jaune[0], r.libelles.gris];

describe('la première séance dans une zone, après un jour de max qui l’avait reçue', () => {
  test('⚠️ DISCRIMINANT — la consigne est celle d’avant le max, jamais « trop lourd » pour une charge que la personne vient de dépasser', () => {
    const sans = dit(lire([SIX])), avec = dit(lire([SIX, MAX]));
    expect(sans[0]).toBe('nouvelle_zone');
    expect(avec).toEqual(sans);
    expect(avec.join(' ')).not.toMatch(/trop lourd|Je cherche ta charge/);
  });
  test('la zone déjà travaillée garde sa progression', () => {
    const avec = dit(lire([DIX, MAX]));
    expect(avec[0]).toBe('progression');
    expect(avec).toEqual(dit(lire([DIX])));
  });
  test('⚠️ DISCRIMINANT — une vraie séance de la zone compte toujours : la nouvelle zone ne se rouvre pas', () => {
    const travail = seance('S1', '2026-12-10', [['travail', 100, 9], ['travail', 100, 9], ['travail', 100, 9]]);
    expect(dit(lire([SIX, travail]))[0]).toBe('progression');
    expect(dit(lire([SIX, travail]))[1]).toMatch(/^100\skg/);
  });
});
