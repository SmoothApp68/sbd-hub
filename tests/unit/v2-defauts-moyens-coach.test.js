/** @jest-environment node */
//
// 23/12/2026 — les défauts moyens de la relecture du coach (delta « 2026-12-23-defauts-moyens-du-coach »). Un cas par défaut, séances synthétiques.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode', 'moteur', 'reserve'].forEach((n) => require('../../v2/js/' + n + '.js'));
const M = global.THMoteur, R = global.THReserve;
const sp = (t) => String(t).replace(/\s/g, ' ').replace(/'/g, '’');

const groupes = (seances) => seances.map(([d, ss], i) => ({
  seance: { debut: d + 'T10:00:00+00:00', id: 's' + i, gestes: [] },
  series: ss.map((t, j) => {
    const [cr, re] = t.split(':'); const [c, r] = cr.split('x');
    return { charge_kg: +c, reps: +r, type_serie: 'travail', ressenti: re || null, rpe: null, validee_a: d + 'T10:' + (10 + j) + ':00+00:00', rang: j + 1 };
  })
}));
const OPT = { slug: 'x', mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', objectif: 'muscle', debutant: false, intention: 'progresser' };

describe('MOD-2 — la réponse se lit là où la question se pose', () => {
  test('grosse série notée, reculs après elle : l’effort lu est celui de la grosse série', () => {
    const series = { a: [{ exercise_slug: 'sq', rang: 1, type_serie: 'travail', ressenti: 'reste_1', rpe: null },
      { exercise_slug: 'sq', rang: 2, type_serie: 'recul', ressenti: null, rpe: null }] };
    const p = R.passeDeReserve('sq', [{ id: 'a', debut: '2026-12-10T10:00:00', statut: 'terminee' }], (id) => series[id], null);
    expect(p.map((x) => x.effort.ressenti)).toEqual(['reste_1']);
  });
});

describe('MOT1-5 — la seconde charge ne dépasse jamais 10 %', () => {
  const o = { palier: 80, cran: 82.5, cranSuivant: 85, sauts: [0.2, 0.2, 0.2, 0.2, 0.2], charges: [97.5] };
  test('une ancienne charge à +22 % ne revient pas par l’habitude', () => {
    expect(M.secondeCharge(o)).toEqual({ charge: 85, source: 'preconisation' });
  });
  test('DISCRIMINANT — une charge d’habitude à moins de 10 % reste proposée', () => {
    expect(M.secondeCharge(Object.assign({}, o, { sauts: [0.09, 0.09, 0.09, 0.09, 0.09], charges: [87.5] }))).toEqual({ charge: 87.5, source: 'habitude' });
  });
});

describe('MOT3-1 — changer de zone après une série à plus de 10 reps', () => {
  const c = (zone, ss, reps) => M.consigneDExercice(groupes([['2026-12-10', ss], ['2026-12-14', ss]]), {}, '2026-12-17T09:00:00+00:00',
    Object.assign({}, OPT, { zonePlan: zone, repsVisees: reps })).consigne;
  test('12 reps puis Lourd : la recherche part de la dernière charge, jamais de zéro', () => {
    const r = c('lourd', ['80x12', '80x12', '80x12'], 4);
    expect(r.raison).toBe('premiere_fois');
    expect(r.fondement.rouvert).toMatchObject({ charge: 80, reps: 12, zone: 'lourd', verdict: 'inconnue' });
  });
  test('12 reps puis Séries longues : la même charge serait trop lourde, la recherche le sait', () => {
    expect(c('series_longues', ['80x12', '80x12', '80x12'], 15).fondement.rouvert).toMatchObject({ charge: 80, verdict: 'trop_lourde' });
  });
});

describe('MOT3-2 — une raison par décision du calage', () => {
  const cal = (series) => {
    const r = M.calagePremiereFois({ equipement: 'barre', reps: 10, debutant: true, series: series.map(([charge, reps, ressenti]) => ({ charge, reps, ressenti: ressenti || null, chauffe: false })) });
    return { s: r.suivante, t: sp(JSON.stringify(M.libellesCalage(r))) };
  };
  test('« dans ta fourchette » ne se dit jamais de reps hors de la fourchette', () => {
    for (let a = 1; a <= 25; a++) for (let b = 1; b <= 25; b++) for (const e of [null, 'reste_0', 'reste_2', 'reste_10_plus']) for (const k of [20, 40, 60]) {
      const { s, t } = cal([[40, a, e], [k, b, e]]);
      if (!s) continue;
      expect(t).not.toMatch(/undefined|null kg|NaN/);
      if (/dans ta fourchette/.test(t)) expect(b >= s.bande.bas && b <= s.bande.haut).toBe(true);
    }
  });
  test('revenir à la charge qui tenait se dit ainsi', () => {
    const { s, t } = cal([[40, 11, 'reste_2'], [45, 5, 'reste_0']]);
    expect(s.charge).toBeLessThan(45);
    expect(t).not.toMatch(/je garde cette charge/);
  });
});

describe('MOT3-3 et MOT3-4 — le max mesuré reste entre ce qui est monté et ce qui est raté', () => {
  test('un essai sans réserve à 100 kg n’efface pas 110 kg réussi ensuite', () => {
    expect(M.testMesure({ mode: 'max', essais: [{ charge: 100, reps: 1, reserve: 0 }, { charge: 110, reps: 1, reserve: 1 }] }).valeur).toBeGreaterThanOrEqual(110);
  });
  test('140 réussi, 142,5 raté : jamais au-dessus de 142,5', () => {
    const v = M.testMesure({ mode: 'max', essais: [{ charge: 140, reps: 1, reserve: 3 }, { charge: 142.5, reps: 0 }] }).valeur;
    expect(v).toBeGreaterThanOrEqual(140);
    expect(v).toBeLessThanOrEqual(142.5);
  });
});

describe('M48 — le « Pourquoi » d’une première fois ne parle pas d’une dernière séance', () => {
  const plan = { zone: 'mix', origine: 'routine', mode: 'premiere' };
  test('rien de fait : seulement la zone de la routine', () => {
    expect(sp(M.pourquoiPlan(plan, false))).toBe('Ta routine fixe cet exercice en Mix.');
    expect(sp(M.pourquoiPlan(plan, true))).toMatch(/je pars de ta dernière séance et j’adapte la charge/);
  });
});

describe('PLA2-1 — une consigne relue du téléphone retrouve ses descentes', () => {
  const calcul = () => M.consigneDExercice(groupes([['2026-12-07', ['95x5', '95x5']], ['2026-12-10', ['95x5', '95x5']], ['2026-12-14', ['97.5x5', '97.5x5']]]), {}, '2026-12-17T09:00:00+00:00', OPT);
  test('la copie perd ses fonctions, `ranimerContexte` les rend sans toucher aux données', () => {
    const vive = calcul(), copie = JSON.parse(JSON.stringify(vive)), avant = JSON.stringify(copie);
    expect(M.contexteMuet(vive)).toBe(false);
    expect(M.contexteMuet(copie)).toBe(true);
    M.ranimerContexte(copie, vive);
    expect(M.contexteMuet(copie)).toBe(false);
    expect(JSON.stringify(copie)).toBe(avant);
    const o = { charge: 97.5, visee: 5, reussies: [] };
    expect(copie.contexte.descenteDeLaSeance(o)).toEqual(vive.contexte.descenteDeLaSeance(o));
    expect(typeof copie.contexte.jugement).toBe('function');
  });
});

describe('MOT1-4 — les gros haltères ne dictent pas le pas des petits', () => {
  const s = groupes([['2026-11-02', ['14x10']], ['2026-11-06', ['16x10']], ['2026-11-10', ['18x10']], ['2026-11-14', ['20x10']],
    ['2026-11-18', ['24x10']], ['2026-11-22', ['44x6']], ['2026-11-26', ['49x6']], ['2026-11-30', ['54x6']]]);
  test('une paire à 18 kg : le cran vient de sa bande du rack', () => {
    expect(M.cranDeLExercice(s, '2026-12-01T10:00:00Z', 'haltere', 18, 1).pas).toBe(2);
  });
});

describe('MOT3-7 — une pile qui ne part pas de zéro garde ses crans', () => {
  test('38 kg au pas de 5 : les marches tombent sur la grille de 38 (18, 28, 33), pas sur celle de zéro', () => {
    const m = M.monteeDeChauffe({ reference: 38, reps: 8, cran: 5, equipement: 'machine', genre: 'grand', premier: true });
    expect(m.marches.length).toBeGreaterThan(0);
    m.marches.forEach((x) => expect(((38 - x.charge) / m.pas) % 1).toBe(0));
  });
});

describe('PLA1-8 — le pari enregistré est la ligne que l’écran montrait', () => {
  const S = require('../../v2/js/seance.js');
  const pari = (o) => Object.assign({ exercise_slug: 'x', valeur_predite: 5, borne_basse: 4, borne_haute: 6, set_observe: null,
    fondement: { seance: 'S', rang: 3, role: 'ligne', charge: 100 } }, o);
  const serie = { id: 's3', validee: true, charge_kg: 100, reps: 4, type_serie: 'travail', validee_a: '2026-12-23T10:00:00Z' };
  test('écrit et pas encore observé, il fige déjà sa série', () => {
    expect(S.figeesDe([pari({ _serie: 's3' })], [serie], { n: 3 }).s3.ligne).toMatchObject({ charge: 100, vise: 5 });
  });
  test('sans lien ni observation, il ne fige rien', () => {
    expect(S.figeesDe([pari()], [serie], { n: 3 })).toEqual({});
  });
});

describe('PLA2-2 — le même exercice deux fois : chacun regarde le sien', () => {
  const S = require('../../v2/js/seance.js');
  const ligne = (rang, charge_kg, reps, occurrence) => ({ exercise_slug: 'couche', rang, charge_kg, reps, type_serie: 'travail', occurrence });
  const avant = [1, 2, 3].map((r) => ligne(r, 100, 5, 'a')).concat([4, 5, 6, 7].map((r) => ligne(r, 70, 12, 'b')));
  const deux = [{ exercise_slug: 'couche' }, { exercise_slug: 'rowing' }, { exercise_slug: 'couche' }];
  const lire = (series, exos, i) => {
    const p = S.precedentDeLOccurrence(S.precedent('couche', [{ id: 'av' }], () => series, 'auj'), exos, i);
    return p && p.series.map((s) => s.charge_kg + 'x' + s.reps);
  };
  test('3 × 5 puis 4 × 12 : le second bloc lit 70 × 12, jamais 100 × 5', () => {
    expect(lire(avant, deux, 0)).toEqual(['100x5', '100x5', '100x5']);
    expect(lire(avant, deux, 2)).toEqual(['70x12', '70x12', '70x12', '70x12']);
  });
  test('la fois d’avant, il n’y était qu’une fois (ou elle ne sépare rien) : le second bloc n’a rien', () => {
    expect(lire(avant.slice(0, 3), deux, 2)).toBeNull();
    expect(lire(avant.map((s) => Object.assign({}, s, { occurrence: null })), deux, 2)).toBeNull();
    expect(lire(avant.map((s) => Object.assign({}, s, { occurrence: null })), deux, 0)).toHaveLength(7);
  });
});

describe('I26 — la recherche qui repart de la dernière charge cite sa source', () => {
  const T = require('../../v2/js/plan.js'), S = require('../../v2/js/seance.js');
  test('« 12 kg × 11 la dernière fois » : la charge et les reps sont celles du fondement', () => {
    let k = 0;
    const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 'r' + (++k) }), 'curl', () => 'r' + (++k), { series: 3, reps_visees: 7 });
    const rouvert = { verdict: 'inconnue', charge: 12, reps: 11, reserve: null, fine: null, tenue: null, echec: null, zone: 'mix', vise: 7 };
    const cs = { etat: 'silence', raison: 'premiere_fois', fondement: { rouvert } };
    const e = { seance: { id: 'S', debut: '2026-12-23T10:00:00Z', edition: false, exercices: se.exercices }, paris: [], reglage: 'normal', objectif: 'muscle',
      consignes: { curl: { consigne: cs, libelles: M.libellesConsigne(cs, '2026-12-23T10:00:00Z'), pas: 2 } }, catalogue: { curl: { equipement: 'haltere', mesure: 'charge_reps', pas: 2, nom: 'Curl' } } };
    const p = T.planDeSeance(e);
    expect(sp(p.exercices[0].phrases.filter((q) => q.ou === 'entete.gris')[0].texte)).toMatch(/^12 kg × 11 la dernière fois/);
    expect(T.verifierPhrases(p)).toEqual([]);
  });
});
