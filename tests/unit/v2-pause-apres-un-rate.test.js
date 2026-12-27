/** @jest-environment node */
//
// 24/12/2026 (delta `2026-12-24-une-pause-n-efface-pas-un-rate.md`) — UNE PAUSE N'EFFACE PAS UN RATÉ, à 1, 2 ou 3 reps comme à 0. Avant : 100 kg × 8 tenu deux séances, un jour à
// 1 rep, deux semaines d'arrêt, et le coach demandait 100 kg × 1, trois fois.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plus = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const groupe = (id, jour, kg, reps) => ({ seance: { id, debut: midi(jour) }, series: reps.map((r, j) => ({ id: id + j, session_id: id, rang: j, charge_kg: kg, reps: r, rpe: null, ressenti: null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
// `seances` : [[kg, reps]…], une tous les 4 jours ; puis la consigne `pause` jours après la dernière.
function consigne(seances, pause, o) {
  const h = seances.map(([kg, reps], i) => groupe('a' + i, plus('2026-10-01', 4 * i), kg, reps)), jour = plus('2026-10-01', 4 * (seances.length - 1) + pause);
  const k = M.consigneDExercice(h, null, midi(jour), Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
    prudence: M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), seancesSousConsigne: h.map((g) => g.seance.id) }, o || {})).consigne;
  return { k, vu: k.ligne ? [k.ligne.charge, k.ligne.vise] : k.etat, dit: esp(M.pourquoiConsigne(k, 'normal', midi(jour)).etat) };
}
const TENU = [[100, [8, 8, 8]], [100, [8, 8, 8]]];

const oui = (nb, pause) => ({ prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), { douceDepuis: plus('2026-10-01', 4 * (nb - 1) + pause - 1) }) });

describe('une pause n’efface pas un raté', () => {
  test('DISCRIMINANT — 100 × 8 tenu deux fois, un jour à 0, 1, 2 ou 3 reps, de 4 à 50 jours d’arrêt : toujours 95 kg × 8 (avant : 100 kg × 1 dès 14 jours)', () => {
    [[0, 0, 0], [1, 1, 1], [2, 1, 1], [3, 2, 2]].forEach((reps) => [4, 12, 14, 30, 50].forEach((p) =>
      expect([reps[0], p, consigne(TENU.concat([[100, reps]]), p).vu]).toEqual([reps[0], p, [95, 8]])));
  });
  test('le retour à la charge d’avant ne se promet que sans pause', () => {
    const r = (p) => consigne(TENU.concat([[100, [1, 1, 1]]]), p);
    expect([r(4).k.fondement.recul.jourSans.retour, r(14).k.fondement.recul.jourSans.retour]).toEqual([true, false]);
    expect(r(4).dit).toBe('À 100 kg, une séance sous tes 6-8 : je baisse à 95 kg × 8 pour cette séance. Le 5 oct., tu tenais 100 kg × 8.');
    expect(r(14).dit).toBe('À 100 kg, une séance sous tes 6-8 : je baisse à 95 kg × 8. La charge remonte de là, un cran à la fois.');
  });
  test('DISCRIMINANT — la longue pause : la même baisse que sans pause ; « On repart en douceur ? » : la charge de la reprise, aux reps tenues avant le jour raté (avant : 80 kg × 1)', () => {
    [[0, 0, 0], [1, 1, 1], [3, 2, 2]].forEach((reps) => {
      const s = TENU.concat([[100, reps]]);
      expect([reps[0], consigne(s, 90).vu]).toEqual([reps[0], [95, 8]]);   // la reprise seule donnerait 97,5 : plus lourd qu'après 20 jours
      expect([reps[0], [35, 56, 100, 400].map((p) => consigne(s, p, oui(3, p)).vu)]).toEqual([reps[0], [[90, 8], [80, 8], [80, 8], [80, 8]]]);
    });
  });
  test('DISCRIMINANT — une charge jamais tenue : la plus légère des deux, la baisse du raté ou la reprise', () => {
    const s = [[80, [8, 8, 8]], [100, [1, 1, 1]]];
    const sans = consigne(s, 4).vu;
    expect(sans[0]).toBeLessThan(90);
    expect([14, 30].map((p) => consigne(s, p).vu)).toEqual([sans, sans]);
    [35, 56, 100].forEach((p) => expect(consigne(s, p, oui(2, p)).vu[0]).toBeLessThanOrEqual(sans[0]));
  });
  test('TÉMOIN — dans la zone, ou juste dessous, la reprise ne change pas', () => {
    expect([14, 90].map((p) => consigne(TENU.concat([[100, [8, 8, 8]]]), p).vu)).toEqual([[100, 8], [97.5, 8]]);
    expect(consigne(TENU.concat([[100, [5, 5, 5]]]), 14).vu).toEqual([100, 5]);
  });
  test('DISCRIMINANT — 0 rep à une charge pas encore installée : la même baisse avec ou sans pause, et le « Pourquoi » dit d’où elle vient', () => {
    const s = [[60, [10, 10, 9]], [60, [0, 0, 0]]], z = { zone: 'hypertrophie' };
    expect([4, 14, 21].map((p) => consigne(s, p, z).vu)).toEqual([[47.5, 9], [47.5, 9], [47.5, 9]]);
    expect(consigne(s, 14, z).dit).toBe('Tes séries à 60 kg sont restées à 0 rep. Je repars plus bas, là où le bas de ta zone passe : 47,5 kg × 9. Je remonte dès que les reps passent.');
  });
});

describe('une pause ouvre une nouvelle suite : les reps d’avant ne mesurent pas celles d’après', () => {
  // `h` : `[[kg, reps, jours depuis la séance d'avant]…]` ; la consigne, 4 jours après la dernière.
  const suite = (h) => {
    let j = 0;
    const g = h.map(([kg, reps, ecart], i) => { j += i ? ecart || 4 : 0; return groupe('p' + i, plus('2026-07-01', j), kg, reps); }), jour = plus('2026-07-01', j + 4);
    return M.consigneDExercice(g, null, midi(jour), { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'hypertrophie', objectif: 'muscle', debutant: false,
      seancesSousConsigne: g.map((x) => x.seance.id) }).consigne;
  };
  const avant = [[80, [12, 12, 12]], [80, [12, 12, 12]], [82.5, [7, 6, 6]], [82.5, [8, 8, 7]]];
  test('DISCRIMINANT — 8 semaines d’arrêt, puis 7, 6, 5 et 8, 7, 6 : qui remonte garde sa charge (avant : « trois séances de suite, je baisse »)', () => {
    const k = suite(avant.concat([[82.5, [7, 6, 5], 56], [82.5, [8, 7, 6]]]));
    expect((k.fondement || {}).recul || null).toBeNull();
    expect(k.ligne.charge).toBe(82.5);
  });
  test('la première séance du retour ne se compare pas à celles d’avant la pause', () => {
    expect((suite(avant.concat([[82.5, [7, 6, 5], 56]])).fondement || {}).recul || null).toBeNull();
  });
  test('sans pause, la même suite baisse ; après la pause, une charge qui n’avance pas baisse aussi, et ne compte que les séances du retour', () => {
    expect(suite(avant.concat([[82.5, [7, 6, 5]], [82.5, [8, 7, 6]]])).fondement.recul).toMatchObject({ cause: 'hors_zone' });
    expect(suite(avant.concat([[82.5, [8, 7, 6], 56], [82.5, [8, 7, 6]]])).fondement.recul).toMatchObject({ cause: 'hors_zone', seances: 2 });
  });
});

describe('la reprise après un raté, séance après séance (DCO-1, DCO-2)', () => {
  // Joue `n` séances de retour comme demandées (« Oui » à la carte), tous les 4 jours ; rend `[[charge, reps]…]`.
  const vies = (seances, pause, n, x) => {
    const g = seances.map(([kg, reps], i) => groupe('v' + i, plus('2026-07-01', 4 * i), kg, reps)), fin = 4 * (seances.length - 1) + pause, dit = [];
    const oui = { prudence: Object.assign(M.prudenceDeMontee({ debutant: !!(x || {}).debutant, objectif: 'muscle' }), { douceDepuis: plus('2026-07-01', fin - 1) }) };
    for (let i = 0; i < n; i++) {
      const jour = plus('2026-07-01', fin + 4 * i);
      const k = M.consigneDExercice(g, null, midi(jour), Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
        seancesSousConsigne: g.map((q) => q.seance.id) }, oui, x || {})).consigne;
      dit.push([k.ligne.charge, k.ligne.vise]);
      g.push(groupe('r' + i, jour, k.ligne.charge, [k.ligne.vise, k.ligne.vise, k.ligne.vise]));
    }
    return dit;
  };
  test('DISCRIMINANT — 100 × 8 tenu deux fois, un raté à 0, 1, 2 ou 3 reps, 30 jours, « Oui » : 90 × 8, puis 100 × 8, puis la charge nouvelle (avant : 100 × 1, puis 82,5)', () => {
    [[0, 0, 0], [1, 1, 1], [2, 1, 1], [3, 2, 2]].forEach((reps) =>
      expect([reps[0], vies(TENU.concat([[100, reps]]), 30, 3)]).toEqual([reps[0], [[90, 8], [100, 8], [102.5, 6]]]));
  });
  test('DISCRIMINANT — « ta charge d’avant, sans rep de plus » : le niveau est celui d’avant le raté, la ligne n’en demande pas plus (I162)', () => {
    const g = TENU.concat([[100, [1, 1, 1]]]).map(([kg, reps], i) => groupe('n' + i, plus('2026-07-01', 4 * i), kg, reps)).concat([groupe('nr', plus('2026-07-01', 38), 90, [8, 8, 8])]);
    const oui = { prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), { douceDepuis: plus('2026-07-01', 37) }) };
    const k = M.consigneDExercice(g, null, midi(plus('2026-07-01', 42)), Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false,
      seancesSousConsigne: g.map((q) => q.seance.id) }, oui)).consigne;
    expect([k.etat, k.ligne.charge, k.ligne.vise, k.niveau]).toEqual(['reprise_courte', 100, 8, 8]);
    expect(M.verbeDeLaConsigne(k).verbe).toBe('garde_cible');
  });
  test('DISCRIMINANT — un débutant aussi : la deuxième séance garde les reps tenues avant le raté', () => {
    vies([[60, [8, 8, 8]], [60, [8, 8, 8]], [60, [2, 2, 1]]], 45, 3, { debutant: true }).forEach(([, reps]) => expect(reps).toBeGreaterThanOrEqual(6));
  });
  test('DISCRIMINANT — une charge jamais tenue : aucune séance du retour ne redemande la charge ratée à ses reps ratées, ni ne passe au-dessus d’elle', () => {
    [[1, 1, 1], [2, 2, 1], [4, 3, 3]].forEach((reps) => [30, 60, 400].forEach((p) =>
      vies([[80, [8, 8, 8]], [100, reps]], p, 3).forEach(([kg, vise]) => { expect(vise).toBeGreaterThanOrEqual(6); expect(kg).toBeLessThan(100); })));
  });
  test('DISCRIMINANT — une pause plus longue ne rend jamais la barre plus lourde, tenue ou non, 0 rep compris (haltères de 2 kg en 2 kg)', () => {
    const z = { zone: 'hypertrophie', equipement: 'haltere' };
    [[[8, [12, 12, 12]], [8, [12, 12, 12]], [8, [4, 4, 4]]], [[14, [12, 12, 12]], [14, [12, 12, 12]], [14, [3, 3, 2]]], [[6, [12, 12, 12]], [8, [2, 2, 2]]], [[8, [12, 12, 12]], [8, [12, 12, 12]], [8, [0, 0, 0]]]].forEach((h) => {
      const kg = [4, 20, 45, 84, 90, 200, 400].map((p) => consigne(h, p, z).vu[0]);
      kg.forEach((c, i) => { if (i) expect([h, kg, c <= kg[i - 1]]).toEqual([h, kg, true]); });
    });
  });
});

describe('troisième relecture : le raté jugé à son jour, la question du débutant, la salle (R53-1, R53-2, R53-3)', () => {
  test('DISCRIMINANT — haltères 12 kg × 8 deux fois, puis 2, 2, 2 : la même charge à 80, 88, 95, 120 et 200 jours (avant : 12 kg × 2 au-delà de 90)', () => {
    const h = [[12, [8, 8, 8]], [12, [8, 8, 8]], [12, [2, 2, 2]]], z = { equipement: 'haltere' };
    [80, 88, 95, 120, 200].forEach((p) => {
      expect([p, consigne(h, p, z).vu]).toEqual([p, [10, 8]]);
      expect([p, consigne(h, p, Object.assign({}, z, oui(3, p))).vu]).toEqual([p, [10, 8]]);
    });
  });
  test('un 0 rep aussi se juge à son jour : la même charge à 80 et à 200 jours', () => {
    const h = TENU.concat([[100, [0, 0, 0]]]);
    expect(consigne(h, 200).vu).toEqual(consigne(h, 80).vu);
  });
  // Le débutant : 60 × 8 deux fois sans effort noté, 30 jours, « Oui » ; la séance du retour monte à la charge d'avant (55 × 8, puis 60 × 6, 6).
  const suite = (series, x) => {
    const g = [[60, [8, 8, 8]], [60, [8, 8, 8]]].map(([kg, reps], i) => groupe('q' + i, plus('2026-07-01', 4 * i), kg, reps));
    const r = groupe('qr', plus('2026-07-01', 34), 60, series.map((q) => q[1]));
    r.series.forEach((q, i) => { q.charge_kg = series[i][0]; q.ressenti = series[i][2] || null; });
    g.push(r);
    return M.consigneDExercice(g, null, midi(plus('2026-07-01', 38)), Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: true, objectif: 'muscle',
      plancherDesChutes: true, seancesSousConsigne: g.map((q) => q.seance.id),
      prudence: Object.assign(M.prudenceDeMontee({ debutant: true, objectif: 'muscle' }), { douceDepuis: plus('2026-07-01', 33) }) }, x || {})).consigne;
  };
  test('DISCRIMINANT — le débutant remonté dans la séance garde une charge à la suivante (avant : « je ne sais pas encore si c’est ta charge »)', () => {
    const k = suite([[55, 8, 'reste_3_plus'], [60, 6], [60, 6]]);
    expect([k.etat, k.ligne && k.ligne.charge]).toEqual(['progression', 60]);
  });
  test('la question revient quand rien n’est remonté dans la séance, et une charge trop légère rouvre toujours', () => {
    expect(suite([[60, 7], [60, 7], [60, 7]]).etat).toBe('silence');
    expect(suite([[55, 8, 'reste_3_plus'], [60, 8, 'reste_3_plus'], [60, 8, 'reste_3_plus']]).fondement.rouvert.verdict).toBe('trop_legere');
  });
  test('DISCRIMINANT — la salle ne fait plus la charge d’avant (30 kg, elle s’arrête à 28) : rien d’impossible n’est proposé, et la reprise finit (avant : 28 kg sans fin)', () => {
    const salle = Profil.salleDeLExercice({ ma_salle: { halteres: [{ jusqua: 10, pas: 1 }, { jusqua: 40, pas: 2 }] } }, 'curl', { curl: { slug: 'curl', equipement: 'haltere', mesure: 'charge_reps' } });
    const joue = (kg) => {
      const g = [0, 1].map((i) => groupe('s' + i, plus('2026-07-01', 4 * i), kg, [10, 10, 10])), vu = [];
      for (let i = 0; i < 3; i++) {
        const jour = plus('2026-07-01', 34 + 4 * i);
        const k = M.consigneDExercice(g, null, midi(jour), { mesure: 'charge_reps', reglage: 'normal', equipement: 'haltere', intention: 'progresser', zone: 'hypertrophie', debutant: false, salle, plancherDesChutes: true,
          seancesSousConsigne: g.map((q) => q.seance.id), prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), { douceDepuis: plus('2026-07-01', 33) }) }).consigne;
        const suivante = ((k.fondement || {}).retrouve || {}).suivante;
        vu.push([k.etat, k.ligne.charge, k.ligne.vise, suivante === undefined ? null : suivante]);
        g.push(groupe('t' + i, jour, k.ligne.charge, [k.ligne.vise, k.ligne.vise, k.ligne.vise]));
      }
      return vu;
    };
    expect(joue(30)).toEqual([['reprise_longue', 28, 10, null], ['progression', 28, 11, null], ['progression', 28, 12, null]]);
    expect(joue(26)[0][3]).toBeNull();
    expect(joue(28)[0]).toEqual(['reprise_longue', 24, 10, 28]);
  });
});
