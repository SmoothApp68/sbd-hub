/** @jest-environment node */
//
// 23/12/2026 (specs/deltas/2026-12-23-l-ecran-dit-ce-que-les-lignes-disent.md) — ce que les vies simulées ont relevé : l'en-tête, l'annonce et le « Pourquoi »
// disent la même chose que les lignes, et la garde ne crie plus sur une phrase juste.

process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur', 'bilan'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t == null ? '' : t).replace(/[\u00a0\u202f]/g, ' ');
const jour = (i) => new Date(Date.UTC(2026, 5, 1 + i * 4, 18)).toISOString();
const seances = (liste) => liste.map((s, i) => ({ seance: { id: 'H' + i, debut: jour(i) },
  series: s.map((q, j) => ({ id: 'h' + i + '_' + j, rang: j, type_serie: 'travail', rpe: null, exercise_slug: 'x', charge_kg: q[0], reps: q[1], ressenti: q[2] || null })) }));
const OPT = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', edition: false, debutant: false };
const consigne = (liste, opt) => Object.assign({ avant: jour(liste.length) }, M.consigneDExercice(seances(liste), undefined, jour(liste.length), Object.assign({ reglage: 'normal' }, OPT, opt || {})));

function planDe(c, entrees) {
  let n = 0;
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: () => 's' + (++n) });
  se = S.ajouterExercice(se, 'x', () => 's' + (++n), { series: 3 });
  const e = Object.assign({ seance: { id: 'S1', debut: c.avant, edition: false, exercices: se.exercices }, consignes: { x: c }, reglage: 'normal', paris: [], suites: {} }, entrees || {});
  return { p: T.planDeSeance(e), e };
}

describe('la cible d’avant est celle que l’écran a écrite', () => {
  test('après une séance finie à fond, l’écran a dit moins de reps : « ta cible passe à » se compte depuis là', () => {
    let juges = 0;
    ['normal', 'franc', 'prudent'].forEach((reglage) => {
      for (let a = 5; a <= 9; a++) for (let b = 4; b <= a; b++) for (let d = 5; d <= 9; d++) {
        const debut = [[[60, 7], [60, 7], [60, 7]], [[60, a, 'reste_1'], [60, a, 'reste_0'], [60, b, 'reste_0']]];
        const montree = consigne(debut, { reglage }).consigne;
        const apres = consigne([...debut, [[60, d], [60, d], [60, Math.max(3, d - 1)]]], { reglage }).consigne;
        const cible = apres.fondement && apres.fondement.cibleAvant;
        if (cible === undefined || !montree.ligne || montree.ligne.charge !== 60 || montree.etat === 'nouvelle_zone') continue;   // une zone qui vient de changer part de son bas
        juges++;
        expect([reglage, a, b, d, cible]).toEqual([reglage, a, b, d, montree.ligne.vise]);
      }
    });
    expect(juges).toBeGreaterThan(60);
  });
});

describe('le « Pourquoi » du raté de peu a sa source (I26)', () => {
  test('152,5 kg × 3 puis plus léger : la phrase est dite, aucune alerte', () => {
    const r = (kg, n) => [[kg, n], [kg, n], [kg, n]];
    const { p, e } = planDe(consigne([r(150, 4), r(150, 5), r(152.5, 3), [[152.5, 3], [145, 4], [145, 4]]]));
    expect(esp(p.exercices[0].pourquoi.etat)).toMatch(/152,5 kg × 3, sous ta visée/);
    expect(T.verifierPlan(p, e).erreurs.filter((x) => /^I26/.test(x))).toEqual([]);
  });
});

describe('le test qui passe avant les reps n’est pas une alerte (I68)', () => {
  test('un débutant à 32,5 kg × 5 à qui il en reste « 3 ou + » : le cran se teste, la raison est portée ; sans elle, I68 parle', () => {
    const r = [[32.5, 5, 'reste_3_plus'], [32.5, 5, 'reste_3_plus'], [32.5, 5, 'reste_3_plus']];
    const { p, e } = planDe(consigne([r, r, r], { debutant: true, correction: 'lourd', prudence: { plafond: 0.1, unCran: true, raison: 'debutant' } }));
    const g = p.exercices[0].consigne.fondement.cranGros;
    expect([p.exercices[0].consigne.etat, g.chargeDAbord]).toEqual(['test_propose', true]);
    const i68 = () => T.verifierPlan(p, e).erreurs.filter((x) => /^I68.*intenable/.test(x));
    expect(i68()).toEqual([]);
    delete g.chargeDAbord;
    expect(i68()).toHaveLength(1);
  });
});

describe('le saut de recherche s’arrête à la charge visée (I73)', () => {
  test('la charge visée est portée, et le cran d’avant reste dessous dès qu’il y a plus de deux crans', () => {
    [10, 20, 40, 60].forEach((kg) => [0.25, 0.4, 0.6].forEach((part) => {
      const s = M.sautDeRecherche({ equipement: 'barre', salle: null }, kg, part);
      expect(s.charge).toBeGreaterThanOrEqual(s.cible);
      if (s.crans > M.CALAGE_SAUT_CRANS_MIN) expect(s.precedente).toBeLessThan(s.cible);
    }));
  });
});
