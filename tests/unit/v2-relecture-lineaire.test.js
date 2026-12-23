/** @jest-environment node */
// 23/12/2026 — le travail d'une consigne ne double plus à chaque séance relue (delta `2026-12-23-une-relecture-une-fois.md`).
// On compte les séries LUES par le moteur, pas des millisecondes : le même nombre sur toutes les machines. La mesure en temps, processeur ralenti, est dans `tests/banc/vitesse.js --a-fond`.
const P = require('../../v2/js/palier.js');
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const Palier = globalThis.THPalier || P;

const JOUR = 86400000, DEPART = Date.parse('2024-01-01T10:00:00Z');
// La barre stagne sept séances puis monte, trois séries par séance ; `ressenti` : l'effort noté partout.
const histoire = (n, ressenti) => Array.from({ length: n }, (_, i) => {
  const d = new Date(DEPART + i * 3 * JOUR).toISOString();
  return { seance: { debut: d, id: i }, series: [7, 6, 5].map((r, j) => ({ charge_kg: 60 + 5 * (Math.floor(i / 7) % 6), reps: r - (i % 3 === 0 ? 1 : 0), type_serie: 'travail', ressenti, validee_a: d, rang: j + 1 })) };
});
function lectures(n, ressenti) {
  const espion = jest.spyOn(Palier, 'repsComptees');
  const g = histoire(n, ressenti);
  M.consigneDExercice(g, {}, new Date(DEPART + n * 3 * JOUR).toISOString(),
    { slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', objectif: 'muscle', debutant: false, seancesSousConsigne: g.map((_, i) => i) });
  const appels = espion.mock.calls.length;
  espion.mockRestore();
  return appels;
}

describe('une relecture ne se calcule qu’une fois', () => {
  test('l’espion voit les lectures (sinon les tests d’après ne prouvent rien)', () => {
    expect(lectures(10, null)).toBeGreaterThan(100);
  });
  test('⚠️ simulation 1048 : finir ses séries à 0 ne coûte pas plus que les finir avec de la marge', () => {
    [10, 20, 40, 300].forEach((n) => expect(lectures(n, 'reste_0')).toBeLessThan(lectures(n, 'reste_2') * 3));
  });
  test('le travail par séance d’historique reste borné : 300 séances', () => {
    expect(lectures(300, 'reste_0') / 300).toBeLessThan(2000);   // relevé : 1 142 ; avant la correction : 13 731
  });
});

describe('la mémoire ne change aucun résultat', () => {
  // Le même moteur, sans sa mémoire : chaque relecture recalculée.
  const source = require('fs').readFileSync(require.resolve('../../v2/js/moteur.js'), 'utf8');
  const GARDE = 'if (relue !== true || relectures === null) return consigneDeLaSeanceDeCalcul';
  const module2 = { exports: {} };
  const monde = {};   // le moteur se pose aussi sur l'objet global : ici sur un autre
  ['THPalier', 'THModele', 'THProfil', 'THPeriode'].forEach((k) => { monde[k] = globalThis[k]; });
  new Function('module', 'exports', 'require', 'self', 'window', 'globalThis', source.replace(GARDE, 'if (true) return consigneDeLaSeanceDeCalcul'))(module2, module2.exports, require, monde, monde, monde);
  const SANS = module2.exports;
  const alea = (() => { let x = 7; return () => { x = (x + 0x6D2B79F5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  function tirage(k) {
    const n = 3 + Math.floor(alea() * 9), reps = [4, 7, 10, 15][Math.floor(alea() * 4)], part0 = alea();
    let d = DEPART, kg = 20 + 5 * Math.floor(alea() * 18);
    const g = [];
    for (let i = 0; i < n; i++) {
      d += JOUR * (2 + Math.floor(alea() * 6));
      g.push({ seance: { debut: new Date(d).toISOString(), id: i, gestes: [] }, series: [0, 1, 2].map((j) => ({
        charge_kg: kg, reps: alea() < 0.06 ? 0 : Math.max(1, reps + Math.floor(alea() * 5) - 2 - j), type_serie: 'travail',
        ressenti: alea() < part0 ? 'reste_0' : alea() < 0.5 ? 'reste_2' : null, validee_a: new Date(d + j * 200000).toISOString(), rang: j + 1 })) });
      if (alea() < 0.25) kg += 5;
    }
    return [g, {}, new Date(d + 3 * JOUR).toISOString(), { slug: 'x', mesure: 'charge_reps', reglage: ['prudent', 'normal', 'franc'][k % 3], equipement: ['barre', 'haltere', 'machine'][k % 3 === 0 ? 1 : k % 2],
      objectif: 'muscle', debutant: k % 4 === 0, protegee: k % 7 === 0, seancesSousConsigne: g.map((_, i) => i) }];
  }
  test('le moteur sans mémoire est bien un autre moteur', () => {
    expect(source.split(GARDE)).toHaveLength(2);
    expect(SANS.consigneDExercice).not.toBe(M.consigneDExercice);
  });
  test('250 historiques au hasard : consigne, phrases et compteur identiques', () => {
    for (let k = 0; k < 250; k++) {
      const a = tirage(k);
      const dit = (moteur) => { const r = moteur.consigneDExercice(...a); return JSON.stringify([r.consigne, r.libelles, r.compteur]); };
      expect(dit(M)).toBe(dit(SANS));
    }
  });
});
