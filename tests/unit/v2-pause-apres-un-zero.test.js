/** @jest-environment node */
//
// 23/12/2026 (delta « retour de pause après un 0 rep ») — UNE PAUSE N'EFFACE PAS UNE CHARGE RATÉE. La consigne de reprise repartait de la dernière charge avec des
// reps, même quand la dernière séance d'avant la pause était restée à 0 rep plus léger : 70 kg × 0, une pause, puis « 80 kg × 8 ».

process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur', 'bilan'].forEach((m) => require('../../v2/js/' + m + '.js'));
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/plan.js');
const sp = (t) => String(t == null ? '' : t).replace(/[\u00a0\u202f]/g, ' ');

const OPT = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false, debutant: false };
const trois = (kg, reps) => [0, 1, 2].map((rang) => ({ charge_kg: kg, reps, rang, type_serie: reps ? 'travail' : 'echec', rpe: null, ressenti: null, exercise_slug: 'squat' }));
const apres = (liste, jours) => {
  const h = liste.map((series, i) => ({ seance: { id: 'P' + i, debut: new Date(Date.UTC(2026, 2, 1 + i * 4, 18)).toISOString() },
    series: series.map((s, j) => Object.assign({ id: 'p' + i + '_' + j }, s)) }));
  const avant = new Date(Date.parse(h[h.length - 1].seance.debut) + jours * 864e5).toISOString();
  return M.consigneDExercice(h, undefined, avant, OPT).consigne;
};
const HUIT = [trois(80, 8), trois(80, 8), trois(80, 8)];
const PAUSES = [20, 30, 45, 100];

describe('La reprise après une séance à 0 rep', () => {
  test('80 × 0, 75 × 0, 70 × 0 puis une pause : 67,5 kg, la même charge que sans pause', () => {
    const sans = apres([...HUIT, trois(80, 0), trois(75, 0), trois(70, 0)], 4);
    PAUSES.forEach((j) => {
      const k = apres([...HUIT, trois(80, 0), trois(75, 0), trois(70, 0)], j);
      expect([j, k.etat, k.ligne.charge]).toEqual([j, 'zero_rep', sans.ligne.charge]);
      expect(k.ligne.vise).toBeLessThanOrEqual(8);   // sans rep de plus
      expect(sp(M.libellesConsigne(k).gris)).toBe('70 kg × 0 : pas encore. Je baisse à 67,5 kg.');
    });
  });
  test('la charge ratée est celle de travail : jamais redemandée au retour', () => {
    PAUSES.forEach((j) => expect(apres([...HUIT, trois(80, 0)], j).ligne.charge).toBeLessThan(80));
  });
  test('une charge ratée AU-DESSUS de la charge de travail ne la dément pas : la reprise parle seule', () => {
    const k = apres([...HUIT, trois(85, 0)], 30);
    expect([k.etat, k.ligne.charge]).toEqual(['reprise_courte', 80]);
  });
  test('une reprise déjà plus légère que la charge ratée ne reçoit pas une seconde baisse', () => {
    const k = apres([...HUIT, trois(80, 0)], 100);
    // La plus légère des deux (24/12, DCO-2), jamais l'une sur l'autre : la baisse du zéro seule, la même que sans pause.
    expect([k.etat, k.ligne.charge]).toEqual(['zero_rep', apres([...HUIT, trois(80, 0)], 4).ligne.charge]);
    expect(k.ligne.charge).toBeLessThanOrEqual(apres(HUIT, 104).ligne.charge);
  });
  test('sans 0 rep, la reprise ne change pas', () => {
    expect(apres(HUIT, 30).etat).toBe('reprise_courte');
    expect(apres(HUIT, 30).ligne).toMatchObject({ charge: 80, vise: 8 });
  });
});
