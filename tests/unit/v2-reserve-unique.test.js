/** @jest-environment node */
// « Réserve unique » (14/12/2026, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 ») : UN bloc `PRUDENCE.reserve` donne la réserve visée ;
// le réglage (Prudent / Normal / Franc) n'y change rien ; seul l'écart de la ligne de test (Lourd et Mix) la baisse de 1.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const fs = require('fs');
const path = require('path');
const M = require('../../v2/js/moteur.js');

describe('réserve unique', () => {
  test('le bloc : Lourd et Mix 2, Hypertrophie et Séries longues 1', () => {
    expect(M.PRUDENCE.reserve.zones).toEqual({ lourd: 2, mix: 2, hypertrophie: 1, series_longues: 1 });
    expect(M.PRUDENCE.reserve.ecartTest).toBe(1);
  });
  test.each(['lourd', 'mix', 'hypertrophie', 'series_longues', 'volume'])('%s : la ligne vise la même réserve dans les trois réglages', (zone) => {
    const v = ['prudent', 'normal', 'franc'].map((reglage) => M.reserveVisee({ zone, reglage, role: 'ligne' }));
    expect(new Set(v).size).toBe(1);
    expect(v[0]).toBe(M.PRUDENCE.reserve.zones[zone === 'volume' ? 'hypertrophie' : zone]);
  });
  test('la ligne de test : un de moins en Lourd et en Mix seulement', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'test' })).toBe(1);
    expect(M.reserveVisee({ zone: 'mix', role: 'haut' })).toBe(1);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'test' })).toBe(1);
    expect(M.reserveVisee({ zone: 'series_longues', role: 'test' })).toBe(1);
  });
  test('le plancher des populations protégées (2) reste lu par reserveAffichee', () => {
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', protegee: true })).toBe(2);
  });
  test('aucun test du réglage dans reserveVisee (le source ne lit plus `x.reglage` pour la réserve)', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    const i = src.indexOf('  function reserveVisee(');
    const corps = src.slice(i, src.indexOf('\n  }\n', i));
    expect(corps).not.toMatch(/reglage/);
  });
});
