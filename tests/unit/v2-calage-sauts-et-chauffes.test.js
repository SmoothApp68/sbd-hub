/** @jest-environment node */
//
// 18/12/2026 (MOTEUR « Delta du 18/12/2026 — la recherche de charge du débutant ») — UNE règle de chauffes : la montée par sauts d'environ 25 % du débutant
// nourrit `Moteur.chauffesDuCalage` (delta du 15/12/2026), elle n'en crée pas une autre. Rejouée ici sur la montée réelle du calage.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');

describe('la montée du débutant et les chauffes du calage', () => {
  test('DISCRIMINANT — 20, 25, 32,5 faciles puis 42,5 à 8 reps : les trois premières sont proposées en chauffe', () => {
    const series = [];
    let charge = 20;
    // « 3 ou + » tant que la charge est loin du 10 reps (40 kg), puis 8 reps à 42,5.
    for (let i = 0; i < 6 && series.length < 4; i++) {
      const loin = charge < 40;
      series.push({ charge, reps: loin ? 10 : 8, chauffe: false });
      const r = M.calagePremiereFois({ equipement: 'barre', debutant: true, reps: 10, prochain: 'travail',
        series: series.map((x, k) => Object.assign({}, x, { ressenti: x.reps === 10 ? 'reste_3_plus' : 'reste_1' })) });
      charge = r && r.suivante ? r.suivante.charge : charge;
    }
    expect(series.map((x) => x.charge)).toEqual([20, 25, 32.5, 42.5]);
    const c = M.chauffesDuCalage({ cible: 10, series });
    expect(c.iRatee).toBe(3);
    expect(c.indices).toEqual([0, 1, 2]);
  });
});
