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

// 24/12/2026 — après une reprise acceptée (« On repart en douceur ? » : « Oui »), chaque séance relit la séance de retour, et le compteur rejoue chaque séance.
const PAUSE = 45;
const enDouceur = (jour, debutant, objectif) => Object.assign(M.prudenceDeMontee({ debutant, objectif }), { douceDepuis: jour });
// `retours` : le rang de chaque séance de retour (une pause avant elle) ; `oui` : chaque pause a reçu un « Oui ».
function lecturesApresReprise(n, retours, oui) {
  const passees = (i) => retours.filter((q) => i >= q).length;
  const g = histoire(n, null).map((x, i) => {
    const d = new Date(Date.parse(x.seance.debut) + passees(i) * PAUSE * JOUR).toISOString();
    return { seance: { debut: d, id: i }, series: x.series.map((s) => Object.assign({}, s, { reps: s.reps - 2, validee_a: d },
      retours.includes(i) ? { charge_kg: s.charge_kg - 20, reps: 5 } : {})) };   // la séance de retour, plus légère et tenue : la reprise a bien eu lieu
  });
  const espion = jest.spyOn(Palier, 'repsComptees');
  const r = M.consigneDExercice(g, {}, new Date(DEPART + (n * 3 + retours.length * PAUSE) * JOUR).toISOString(),
    { slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', objectif: 'force', debutant: true, prudence: Object.assign(enDouceur(null, true, 'force'), { douces: oui ? retours.map((q) => ({ depuis: g[q].seance.debut.slice(0, 10), arret: null })) : [] }), seancesSousConsigne: g.map((_, i) => i) });
  const appels = espion.mock.calls.length;
  espion.mockRestore();
  expect(r.consigne).toBeTruthy();
  return appels;
}
describe('la séance de retour ne se rejoue qu’une fois', () => {
  test('⚠️ simulation 31015 : quarante séances après une reprise (débutant en Force) ne coûtent pas beaucoup plus que sans elle', () => {
    const avec = lecturesApresReprise(65, [25], true), sans = lecturesApresReprise(65, [25], false);
    expect(avec / sans).toBeGreaterThan(1);
    expect(avec / sans).toBeLessThan(1.5);   // relevé : 1,17 ; avant la correction : 3,6
  });
  test('deux reprises dans l’année non plus', () => {
    expect(lecturesApresReprise(65, [25, 40], true) / lecturesApresReprise(65, [25, 40], false)).toBeLessThan(2);   // relevé : 1,56 ; avant la correction : 8,9
  });
});

describe('la mémoire ne change aucun résultat', () => {
  // Le même moteur, sans sa mémoire : chaque relecture recalculée.
  const source = require('fs').readFileSync(require.resolve('../../v2/js/moteur.js'), 'utf8');
  const GARDE = 'if (relue !== true || relectures === null) return consigneDeLaSeanceDeCalcul';
  const GARDE_DU_RETOUR = 'if (relectures === null) return calcul();';
  const module2 = { exports: {} };
  const monde = {};   // le moteur se pose aussi sur l'objet global : ici sur un autre
  ['THPalier', 'THModele', 'THProfil', 'THPeriode'].forEach((k) => { monde[k] = globalThis[k]; });
  new Function('module', 'exports', 'require', 'self', 'window', 'globalThis', source.replace(GARDE, 'if (true) return consigneDeLaSeanceDeCalcul').replace(GARDE_DU_RETOUR, 'if (true) return calcul();'))(module2, module2.exports, require, monde, monde, monde);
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
    expect(source.split(GARDE_DU_RETOUR)).toHaveLength(2);
    expect(SANS.consigneDExercice).not.toBe(M.consigneDExercice);
  });
  test('120 historiques avec une pause et une reprise en douceur, 0 rep compris : consigne, phrases et compteur identiques', () => {
    let reprises = 0;
    for (let k = 0; k < 120; k++) {
      const [g, etat, avant, o] = tirage(k), i = 1 + Math.floor(alea() * (g.length - 1)), pause = 29 + Math.floor(alea() * 90);
      const plusTard = (d) => new Date(Date.parse(d) + pause * JOUR).toISOString();
      const h = g.map((x, j) => j < i ? x : { seance: Object.assign({}, x.seance, { debut: plusTard(x.seance.debut) }), series: x.series.map((s) => Object.assign({}, s, { validee_a: plusTard(s.validee_a), charge_kg: s.charge_kg * 0.9 })) });
      const opt = Object.assign({}, o, { prudence: enDouceur(h[i].seance.debut.slice(0, 10), k % 4 === 0, k % 8 === 0 ? 'force' : 'muscle') });
      const dit = (moteur) => { const r = moteur.consigneDExercice(h, etat, plusTard(avant), opt); return JSON.stringify([r.consigne, r.libelles, r.compteur]); };
      const lu = dit(M);
      if (/"retrouve"/.test(lu)) reprises++;
      expect(lu).toBe(dit(SANS));
    }
    expect(reprises).toBeGreaterThan(10);   // sinon le test ne passe pas par la reprise
  });
  // Deux cas trouvés au hasard et réduits : la consigne de la séance de retour change avec le calcul prudent, et avec une séance d'avant relue (un raté de peu).
  test.each([
    ['le calcul prudent', 'haltere', [['2024-01-07', '45x8/0'], ['2024-02-08', '40x7'], ['2024-02-14', '45x11/0']], 1, '2024-02-17'],
    ['un raté de peu avant la pause', 'barre', [['2024-01-13', '55x3'], ['2024-01-15', '55x3 50x6 50x5'], ['2024-04-16', '45x3'], ['2024-04-21', '45x1'], ['2024-05-13', '55x7 50x6 50x1'], ['2024-05-27', '60x3']], 2, '2024-05-30'],
  ])('la mémoire du retour distingue %s', (_, equipement, seances, retour, avant) => {
    const g = seances.map(([jour, texte], id) => ({ seance: { debut: jour + 'T10:00:00.000Z', id, gestes: [] }, series: texte.split(' ').map((x, j) => {
      const [, kg, reps, reste] = x.match(/^(\d+)x(\d+)(?:\/(\d))?$/);
      return { charge_kg: +kg, reps: +reps, type_serie: 'travail', ressenti: reste ? 'reste_' + reste : null, validee_a: jour + 'T10:00:00.000Z', rang: j + 1 };
    }) }));
    const dit = (moteur) => { const r = moteur.consigneDExercice(g, {}, avant + 'T10:00:00.000Z', { slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement, objectif: 'force', debutant: false,
      prudence: enDouceur(seances[retour][0], false, 'force'), plancherDesChutes: true, seancesSousConsigne: g.map((q) => q.seance.id) }); return JSON.stringify([r.consigne, r.libelles, r.compteur]); };
    expect(dit(M)).toBe(dit(SANS));
  });
  test('une option qui ne s’écrit pas en texte (fonction, Map, Set) ne passe pas par la mémoire', () => {
    const debut = source.indexOf('function optionsDites(o)');
    expect(debut).toBeGreaterThan(0);
    const optionsDites = new Function(source.slice(debut, source.indexOf('function cleDeRelecture', debut)) + 'return optionsDites;')();
    expect(optionsDites({ zone: 'lourd', salle: { max: 50 } })).toBe('{"zone":"lourd","salle":{"max":50}}');
    [() => 1, new Map(), new Set()].forEach((v) => { expect(optionsDites({ zone: 'lourd', x: v })).toBeNull(); expect(optionsDites({ a: { b: v } })).toBeNull(); });
  });
  test('250 historiques au hasard : consigne, phrases et compteur identiques', () => {
    for (let k = 0; k < 250; k++) {
      const a = tirage(k);
      const dit = (moteur) => { const r = moteur.consigneDExercice(...a); return JSON.stringify([r.consigne, r.libelles, r.compteur]); };
      expect(dit(M)).toBe(dit(SANS));
    }
  });
});
