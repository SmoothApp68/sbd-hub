/** @jest-environment node */
// Le pic de chaque série (23/12/2026, delta 2026-12-23-montre-retrouvee-seule.md) : la courbe d'une séance inventée, ses coches, ses pics.
const F = require('../../v2/js/pouls-fin.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const TROU = 30;
// Une courbe : pour chaque effort { t, bpm }, trente secondes de montée jusqu'au pic, puis la descente vers 95.
function courbe(efforts, duree, trou) {
  let h = 95; const pts = [];
  for (let t = 0; t <= duree; t++) {
    const e = efforts.find((x) => t > x.t - 30 && t <= x.t);
    h = e ? h + (e.bpm - h) / (e.t - t + 1) : h + (95 - h) * 0.02;
    if (!trou || t < trou[0] || t > trou[1]) pts.push({ t, bpm: Math.round(h) });
  }
  return pts;
}
const pics = (l) => l.map((s) => s.pic && s.pic.bpm);

describe('un pic par série', () => {
  test('le pouls monte encore après la coche : le point est au vrai pic', () => {
    const c = courbe([{ t: 105, bpm: 150 }, { t: 300, bpm: 158 }], 420);
    const r = F.relier(c, [{ t: 97 }, { t: 290 }], TROU);
    expect(r.map((s) => [s.pic.t, s.pic.bpm, s.probable])).toEqual([[105, 150, false], [300, 158, false]]);
  });
  test('cochée une minute en retard : son pic est derrière, pas au moment de la coche', () => {
    expect(pics(F.relier(courbe([{ t: 100, bpm: 150 }], 300), [{ t: 165 }], TROU))).toEqual([150]);
  });
  test('⚠️ une série ne prend jamais le pic de la précédente', () => {
    const c = courbe([{ t: 100, bpm: 165 }, { t: 220, bpm: 140 }], 300);
    expect(pics(F.relier(c, [{ t: 100 }, { t: 220 }], TROU))).toEqual([165, 140]);
  });
  test('⚠️ trois séries cochées d’un coup : les pics dans l’ordre, dits probables (décision d’Aurélien)', () => {
    const c = courbe([{ t: 100, bpm: 140 }, { t: 220, bpm: 150 }, { t: 340, bpm: 145 }], 420);
    const r = F.relier(c, [{ t: 350 }, { t: 353 }, { t: 356 }], TROU);
    expect(r.map((s) => [s.pic.bpm, s.probable, s.ensemble])).toEqual([[140, true, true], [150, true, true], [145, true, true]]);
  });
  test('⚠️ pas assez de pics nets pour des séries cochées d’un coup : aucun n’est donné, et on sait que c’était mesuré', () => {
    const r = F.relier(courbe([{ t: 100, bpm: 150 }], 300), [{ t: 105 }, { t: 108 }], TROU);
    expect(r.map((s) => [s.pic, s.ensemble, s.mesuree])).toEqual([[null, true, true], [null, true, true]]);
  });
  test('⚠️ la montre perdue : « pas mesuré », jamais un chiffre deviné', () => {
    const c = courbe([{ t: 100, bpm: 150 }, { t: 400, bpm: 160 }], 700, [200, 560]);
    const r = F.relier(c, [{ t: 100 }, { t: 400 }], TROU);
    expect(r.map((s) => [s.pic && s.pic.bpm, s.mesuree])).toEqual([[150, true], [null, false]]);
    expect(F.trous(c, TROU, 700)).toEqual([{ debut: 199, fin: 561 }]);
  });
});

describe('les séries d’une vraie séance', () => {
  const D = Date.UTC(2026, 11, 1, 10);
  const s = (rang, slug, t, plus) => Object.assign({ id: String(rang), rang, exercise_slug: slug, type_serie: 'travail', charge_kg: 80, reps: 8, groupe_superset: null,
    validee_a: t === null ? null : new Date(D + t * 1000).toISOString() }, plus);
  const exos = [{ slug: 'a', nom: 'Squat (Barre)', mesure: 'reps_charge' }, { slug: 'b', nom: 'Curl', mesure: 'reps_charge' }, { slug: 'c', nom: 'Mollets', mesure: 'reps_charge' }];
  const mots = { nom: (e) => Modele.nomParle(e.nom), valeur: Modele.formatMesure, aPart: Modele.estTravailOuEssai };
  const blocs = (l) => F.depuisLesBlocs(Modele.construireBlocs(l, exos), D, mots);

  test('chauffe, travail, série pas cochée ; la dégressive prolonge sa série', () => {
    const b = blocs([s(1, 'a', 60, { type_serie: 'echauffement' }), s(2, 'a', 200), s(3, 'a', 230, { type_serie: 'degressive', charge_kg: 60 }), s(4, 'a', null)]);
    expect(b).toHaveLength(1);
    expect(b[0].nom).toBe('Squat');
    expect(b[0].series.map((x) => [x.t, x.fin, x.chauffe, x.rang])).toEqual([[60, 60, true, ''], [200, 230, false, '1']]);
    expect(b[0].series[1].valeur.replace(/\s/g, ' ')).toBe('80 kg × 8');
  });
  test('un superset garde ses lettres, dans l’ordre où il a été fait ; le récit dit l’étendue des pics', () => {
    const g = { groupe_superset: 1 };
    const b = blocs([s(1, 'b', 100, g), s(2, 'c', 160, g), s(3, 'b', 300, g), s(4, 'c', 360, g)]);
    expect(b[0].nom).toBe('Curl + Mollets');
    const r = F.raconter(courbe([{ t: 100, bpm: 130 }, { t: 160, bpm: 138 }, { t: 300, bpm: 131 }, { t: 360, bpm: 141 }], 420), b, TROU);
    expect(r.blocs[0].series.map((x) => x.rang + ' ' + x.pic.bpm)).toEqual(['A1 130', 'B1 138', 'A2 131', 'B2 141']);
    expect([r.blocs[0].bas, r.blocs[0].haut, r.sommet.rang, r.passages.length]).toEqual([130, 141, 'B2', 1]);
  });
  test('un exercice quitté puis repris a deux passages, qui ne se chevauchent pas', () => {
    const b = blocs([s(1, 'a', 100), s(2, 'a', 700), s(3, 'b', 400)]);
    const p = F.raconter(courbe([], 800), b, TROU).passages;
    expect(p.map((x) => x.bloc)).toEqual([0, 1, 0]);
    p.forEach((x, i) => { expect(x.fin).toBeGreaterThan(x.debut); if (i) expect(x.debut).toBeGreaterThanOrEqual(p[i - 1].fin); });
  });
  test('sans aucune série cochée, la courbe reste racontable', () => {
    const r = F.raconter(courbe([], 100), [], TROU);
    expect([r.blocs, r.passages, r.sommet, r.duree]).toEqual([[], [], null, 100]);
  });
});
