/** @jest-environment node */
//
// 31/12/2026 (Aurélien) — les chauffes comptent dans la limite de temps, à la création comme le jour venu. À 5 reps et moins, la montée reste entière ; à 6 et plus, elle se réduit,
// sa dernière chauffe ne bouge pas. Delta : 2026-12-31-chauffes-et-limite-de-temps.
process.env.TZ = 'Europe/Paris';
['modele', 'semaine', 'palier', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THMoteur: M } = globalThis;
const base = (kg, reps, x) => Object.assign({ equipement: 'barre', reference: kg, e1rm: kg * 1.2, reps, premier: true, duCoach: true, tempsMax: true }, x);
const kilos = (e) => M.propositionDeChauffes(e).lignes.map((l) => l[0]);
const posees = (e, n) => M.chauffesDe(Object.assign({}, e, { coach: true, routine: new Array(n).fill(null) })).lignes.map((l) => l.charge);

describe('la limite de temps et les chauffes', () => {
  test('⚠️ 5 reps et moins : la même montée qu\'un jour sans limite, au 1er exercice du muscle comme ensuite', () => {
    [60, 100, 150, 190].forEach((kg) => [1, 3, 5].forEach((reps) => [{}, { premier: false, deja_sollicite: true, dejaTravaille: true }].forEach((x) => {
      expect(kilos(base(kg, reps, x))).toEqual(kilos(base(kg, reps, Object.assign({ tempsMax: false }, x))));
    })));
  });
  test('⚠️ 6 à 8 reps : la moitié de la montée, la dernière ne bouge pas ; deux chauffes ou moins restent', () => {
    [60, 100, 150, 190].forEach((kg) => [6, 8].forEach((reps) => {
      const entiere = kilos(base(kg, reps, { tempsMax: false })), reduite = kilos(base(kg, reps));
      expect(reduite.length).toBe(entiere.length > 2 ? Math.ceil(entiere.length / 2) : entiere.length);
      expect(reduite[reduite.length - 1]).toBe(entiere[entiere.length - 1]);
    }));
    expect(kilos(base(150, 6))).toEqual([90, 125]);
  });
  test('9 reps et plus : une seule, vers 70 %, jamais la plus légère de la montée (150 kg donnait 70 kg)', () => {
    expect(kilos(base(150, 10))).toEqual([100]);
    [100, 150, 190].forEach((kg) => { const k = kilos(base(kg, 10)); expect(k).toHaveLength(1); expect(k[0] / kg).toBeGreaterThan(0.6); });
  });
  test('⚠️ les lignes posées dans la séance reçoivent les charges annoncées', () => {
    ['barre', 'machine'].forEach((equipement) => [60, 100, 150, 190].forEach((kg) => [3, 5, 6, 8, 10, 12].forEach((reps) => {
      const e = base(kg, reps, { equipement }), k = kilos(e);
      expect([equipement, kg, reps, posees(e, k.length)]).toEqual([equipement, kg, reps, k]);
    })));
  });
  test('« maximum », « moins » et « ça varie » posent une limite ; « de la marge » et le silence, non', () => {
    expect(['max', 'moins', 'varie', 'marge', null, undefined].map(M.aUneLimiteDeTemps)).toEqual([true, true, true, false, false, false]);
  });
  test('⚠️ sans charge connue, le programme compte la montée qui sera posée à une charge courante', () => {
    [[5, 100, false], [8, 100, false], [10, 100, false], [4, 130, true]].forEach(([reps, kg, sol]) => {
      const e = base(null, reps, { sol });
      expect(M.chauffesSansCharge(e)).toBe(kilos(Object.assign({}, e, { reference: kg, e1rm: null })).length);
    });
    expect(M.chauffesSansCharge(base(null, 4))).toBe(3);
    expect(M.chauffesSansCharge(base(null, 4, { sol: true }))).toBeGreaterThan(M.chauffesSansCharge(base(null, 4, { sol: true, reps: 10 })));
  });
});
