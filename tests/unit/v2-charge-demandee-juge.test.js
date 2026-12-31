/** @jest-environment node */
// 31/12/2026 — la charge demandée juge la séance (delta `2026-12-31-la-charge-demandee-juge-la-seance.md`).
['palier', 'modele', 'profil', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const JOUR = 86400000, DEPART = Date.parse('2026-01-01T17:00:00Z');
const RESSENTI = { 0: 'reste_0', 1: 'reste_1', 2: 'reste_2' };
// Une séance par semaine : `[[kg, reps, réserve], …]`.
const seance = (i, series, plus) => {
  const d = new Date(DEPART + i * 7 * JOUR).toISOString();
  return { seance: Object.assign({ debut: d, id: 's' + i }, plus),
    series: series.map(([kg, reps, r], j) => ({ id: 's' + i + '-' + j, charge_kg: kg, reps, type_serie: 'travail', ressenti: RESSENTI[r] || null, validee_a: d, rang: j + 1 })) };
};
function lire(histoire, options) {
  const g = histoire.map((s, i) => Array.isArray(s) ? seance(i, s) : s);
  return M.consigneDExercice(g, {}, new Date(DEPART + g.length * 7 * JOUR).toISOString(), Object.assign({ slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre',
    objectif: 'muscle', debutant: false, intention: 'progresser', seancesSousConsigne: g.map((x) => x.seance.id), zoneEcrite: 'lourd', correction: 'lourd' }, options));
}
const charge = (h, o) => { const k = lire(h, o).consigne; return k.ligne ? k.ligne.charge : null; };
const fois = (kg, reps, r, n) => Array.from({ length: n || 3 }, () => [kg, reps, r]);
const TENUES = [fois(100, 4, 2), fois(100, 4, 2)];

describe('soulever plus ne fait jamais baisser la charge proposée', () => {
  const REPLIS = {
    lourd: [4, [[60, 15], [80, 8], [82.5, 5], [85, 5], [87.5, 5], [90, 4], [92.5, 3], [95, 3]]],
    mix: [7, [[60, 20], [75, 10], [82.5, 8], [85, 8], [90, 7], [92.5, 6]]],
    hypertrophie: [10, [[50, 20], [72.5, 10], [80, 10], [90, 9], [92.5, 9]]],
    series_longues: [15, [[50, 25], [65, 15], [70, 15], [90, 13]]]
  };
  const cas = [];
  Object.keys(REPLIS).forEach((zone) => ['barre', 'haltere', 'machine'].forEach((equipement) => [0, 1, 2].forEach((reps) => cas.push([zone, equipement, reps]))));
  test.each(cas)('⚠️ %s, %s, 100 kg demandés faits à %i rep', (zone, equipement, reps) => {
    const [tenues, replis] = REPLIS[zone];
    const proposees = replis.map(([kg, r]) => charge([fois(100, tenues, 2), fois(100, tenues, 2), [[100, reps, 0]].concat(fois(kg, r, 1, 2))], { equipement, zoneEcrite: zone, correction: zone }));
    proposees.forEach((c, i) => { if (i) expect(c).toBeGreaterThanOrEqual(proposees[i - 1]); });
    expect(proposees[0]).toBeGreaterThanOrEqual(95);   // le repli le plus léger ne devient pas la charge de travail
  });
});

describe('une série légère de fin ne change rien', () => {
  const LEGERES = fois(60, 15, 2, 2);
  test.each([[0, 95], [1, 95], [2, 100], [3, 100]])('⚠️ 100 × %i puis 60 × 15 deux fois : %i kg, comme sans elles', (reps, attendue) => {
    expect(charge(TENUES.concat([[[100, reps, 0]].concat(LEGERES)]))).toBe(attendue);
    expect(charge(TENUES.concat([[[100, reps, 0]]]))).toBe(attendue);
  });
  test('la phrase parle du raté, à 0 rep comme à 1', () => {
    [0, 1].forEach((reps) => {
      expect(lire(TENUES.concat([[[100, reps, 0]].concat(LEGERES)])).libelles.gris.replace(/[\u00a0\u202f]/g, ' ')).toMatch(/100 kg × [01].*je baisse à 95 kg/i);
    });
  });
  test('un repli tenu plus lourd que ce que le raté fait proposer l’emporte', () => {
    // 100 tenu une seule fois : le raté fait repartir de 87,5 ; 92,5 a tenu ce jour-là.
    expect(charge([fois(100, 4, 2), [[100, 1, 0]].concat(fois(92.5, 3, 1, 2))])).toBe(92.5);
  });
});

describe('après plusieurs ratés, la charge continue de descendre', () => {
  // La personne rate ce que le coach demande, puis finit avec des replis.
  const suite = (reps, replis) => {
    const h = TENUES.slice(), dites = [];
    for (let i = 0; i < 4; i++) { const c = charge(h); dites.push(c); h.push([[c, reps, 0]].concat(replis(c))); }
    return dites;
  };
  test.each([
    ['1 rep, replis ratés', 1, (c) => [[Math.round(c * 0.9), 1, 0], [Math.round(c * 0.8), 2, 0]]],
    ['0 rep, replis à 0', 0, (c) => [[Math.round(c * 0.9), 0, 0], [Math.round(c * 0.8), 0, 0]]],
    ['1 rep, fin légère', 1, () => fois(40, 15, 2, 2)]
  ])('⚠️ %s : jamais deux fois la même charge', (nom, reps, replis) => {
    const d = suite(reps, replis);
    d.forEach((c, i) => { if (i) expect(c).toBeLessThan(d[i - 1]); });
  });
  test('le 0 rep se lit à la charge demandée, pas à la plus légère essayée', () => {
    expect(charge(TENUES.concat([[[100, 0], [87.5, 0], [75, 0]]]))).toBe(95);
  });
});

describe('le retour à la charge de travail', () => {
  const RATE = TENUES.concat([[[100, 1, 0]].concat(fois(60, 15, 2, 2))]);
  test.each([[95, 5], [90, 5]])('%i kg réussis (95 proposés) : retour à 100', (kg, reps) => { expect(charge(RATE.concat([fois(kg, reps, 2)]))).toBe(100); });
  test('la charge proposée existe sur la machine (85 et 100 déjà faits) : 70 réussis ne font pas revenir à 100, 85 oui', () => {
    const h = [fois(85, 5, 2), fois(100, 4, 2), fois(100, 4, 2), [[100, 1, 0]]], o = { equipement: 'machine' };
    expect(charge(h, o)).toBe(85);
    expect(charge(h.concat([fois(70, 5, 2)]), o)).toBeLessThan(100);
    expect(charge(h.concat([fois(85, 5, 2)]), o)).toBe(100);
  });
  test('⚠️ 60 kg réussis ne prouvent rien sur 100, après 1 rep comme après 0', () => {
    expect(charge(RATE.concat([fois(60, 8, 2)]))).toBeLessThan(95);
    expect(charge(TENUES.concat([[[100, 0]].concat(fois(60, 15, 2, 2)), fois(60, 8, 2)]))).toBeLessThan(95);
  });
});

describe('ce qui ne change pas', () => {
  const FIN = [[100, 1, 0]].concat(fois(60, 15, 2, 2));
  test('une séance importée n’a rien reçu : elle garde la lecture d’avant', () => {
    expect(charge(TENUES.concat([FIN]), { seancesSousConsigne: ['s0', 's1'] })).toBe(60);
  });
  test('« Sans coach cette fois » ne juge rien', () => {
    const g = TENUES.map((s, i) => seance(i, s)), libre = seance(2, FIN);
    libre.series.forEach((s) => { s.sans_coach = true; });
    expect(charge(g.concat([libre]))).toBe(100);
  });
  // Codex, PR 1463 — ce que la personne a DÉCLARÉ ne juge pas : la séance se lit sur ses séries de travail, comme avant.
  test.each(['test', 'recul', 'hors_calcul', 'degressive', 'echauffement'])('⚠️ une série déclarée « %s » à la charge demandée ne juge pas la séance', (type) => {
    const s = seance(2, FIN);
    s.series[0].type_serie = type;
    expect(charge([seance(0, TENUES[0]), seance(1, TENUES[1]), s])).toBe(60);
  });
  test('s’alléger sans toucher la charge demandée est un choix : le coach suit', () => { expect(charge(TENUES.concat([fois(80, 5, 2)]))).toBe(82.5); });
  test('une charge prise au-dessus de la demande et abandonnée : la charge d’avant reste', () => { expect(charge(TENUES.concat([[[110, 0]].concat(fois(60, 15, 2, 2))]))).toBe(100); });
});

// Relecture de la PR 1463 (R263-1) : une aide est rangée en kilos négatifs, plus d'aide = plus léger.
describe('une machine assistée suit l’aide choisie', () => {
  const o = { equipement: 'machine', zoneEcrite: 'mix', correction: 'mix' }, aide = (kg, reps, r) => fois(-kg, reps, r);
  const T2 = [aide(20, 7, 2), aide(20, 7, 2)];
  test.each([
    ['choisie et réussie', T2.concat([aide(30, 8, 2)])],
    ['après un raté', T2.concat([aide(20, 2, 0), aide(30, 8, 2)])],
    ['après un 0 rep', T2.concat([aide(20, 0), aide(30, 8, 2)])],
    ['dans la séance du raté', T2.concat([[[-20, 2, 0]].concat(fois(-30, 8, 2, 2))])],
    ['quatre séances de suite', T2.concat([aide(30, 8, 2), aide(30, 8, 2), aide(30, 8, 2), aide(30, 8, 2)])]
  ])('⚠️ 30 kg d’aide, %s : le coach ne redemande pas 20', (nom, h) => { expect(lire(h, o).consigne.palier).toBe(-30); });
});

describe('une charge n’apprend un cran que si elle n’en a sauté aucun', () => {
  const vue = (debut, palier, charges, plus) => Object.assign({ debut, palier, votantes: charges.map((c) => ({ charge_kg: c, reps: 5 })) }, plus);
  const AVANT = '2026-02-01T00:00:00Z';
  test('⚠️ une recherche qui saute de 17,5 à 27,5 : le cran suivant est 22,5', () => {
    expect(M.chargeVoisine([vue('2026-01-07T17:00:00Z', 17.5, [17.5, 27.5], { recherche: { trouvee: true, vise: 10 } })], AVANT, 17.5, 'machine', 1)).toBe(22.5);
  });
  test('un seul cran, même pendant une recherche, est une charge de la machine : 24', () => {
    expect(M.chargeVoisine([vue('2026-01-07T17:00:00Z', 17.5, [17.5, 24], { recherche: { trouvee: true, vise: 10 } })], AVANT, 17.5, 'machine', 1)).toBe(24);
  });
  test('un essai fait hors recherche reste une charge de la machine', () => {
    expect(M.chargeVoisine([vue('2026-01-07T17:00:00Z', 60, [60, 67])], AVANT, 60, 'machine', 1)).toBe(67);
  });
  test('⚠️ un repli de la séance n’est pas le cran du dessous ; la charge de travail d’une autre séance, si', () => {
    const rate = vue('2026-01-14T17:00:00Z', 100, [100, 91]);
    expect(M.chargeVoisine([rate], AVANT, 100, 'machine', -1)).toBe(95);
    expect(M.chargeVoisine([vue('2026-01-07T17:00:00Z', 93, [93]), rate], AVANT, 100, 'machine', -1)).toBe(93);
  });
});
