// I322 (23/12/2026) — JAMAIS DEUX AVIS CONTRAIRES SUR UNE MÊME SÉRIE : la baisse dite pendant la séance et la charge de la fois d'après sortent du même jugement
// (`jugerLaCharge`, `chargeDuRetourDe`). Avant : « On passe à 25 kg » sous 32,5 kg × 6, puis « La prochaine fois : 32,5 kg ».
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
const Plan = require('../../v2/js/plan.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 7, 17)).toISOString();
const groupes = (seances) => seances.map((s, i) => ({ seance: { id: 'H' + i, debut: jour(i) }, series: s.map(([c, r, re], j) => ({ id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x',
  rang: j + 1, type_serie: 'travail', charge_kg: c, reps: r, rpe: null, ressenti: re === null ? null : 'reste_' + re, validee_a: new Date(Date.parse(jour(i)) + j * 18e4).toISOString() })) }));
const ZONES = { lourd: [3, 5], mix: [6, 8], hypertrophie: [9, 12], series_longues: [13, 20] };
const MATERIELS = { barre: [32.5, 82.5, 140], haltere: [20, 48], machine: [40, 100], poulie: [15, 40] };
const historique = (P, haut, ratee) => [0, 1].map(() => [0, 1, 2].map(() => [P, haut - 1, 1])).concat(ratee ? [[0, 1, 2].map(() => [P, ratee, null])] : []);
const options = (equipement, n) => ({ slug: 'x', mesure: 'charge_reps', equipement, isolation: equipement === 'poulie', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle',
  debutant: false, seancesSousConsigne: Array.from({ length: n }, (_, i) => 'H' + i) });

// La séance du jour par le VRAI plan : `faites` séries de `reps` à fond, puis la réaction.
function seanceDuJour(equipement, P, haut, reps, faites, gestes, effort, ratee, histoire) {
  const h = histoire || historique(P, haut, ratee), n = h.length;
  const d = M.consigneDExercice(groupes(h), {}, jour(n), options(equipement, n));
  let k = 0; const id = () => 's' + (++k);
  let se = Seance.ajouterExercice(Seance.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 4 });
  for (let i = 0; i < faites; i++) {
    se = Seance.modifierSerie(se, 0, i, { charge_kg: P, reps });
    if (effort) se = Seance.definirEffort(se, 0, i, { rpe: null, ressenti: effort });
    se = Seance.valider(se, 0, i, new Date(Date.parse(jour(n)) + (i + 1) * 4 * 60000));
  }
  const e = { seance: { id: 'S', debut: jour(n), edition: false, exercices: se.exercices, gestes: gestes || [] }, consignes: { x: d }, reglage: 'normal', paris: [], objectif: 'muscle',
    catalogue: { x: { nom: 'Exercice', equipement, polyarticulaire: equipement !== 'poulie', muscles_primaires: ['pectoraux'] } } };
  const plan = Plan.planDeSeance(e);
  return { plan, e, x: plan.exercices[0], zone: d.consigne.zone };
}
// `unJour` : la fois d'après n'est qu'une séance plus légère (un jour sans, delta « un jour sans, puis retour à ta charge ») ; la charge de travail reste.
const foisDApres = (...a) => consigneDApres(...a).ligne.charge;
const unJour = (...a) => { const q = consigneDApres(...a).fondement.recul; return !!(q && q.jourSans); };
const consigneDApres = (equipement, P, haut, reps, n, effort, ratee) => {
  const h = historique(P, haut, ratee).concat([Array.from({ length: n }, () => [P, reps, effort ? 0 : null])]);
  return M.consigneDExercice(groupes(h), {}, jour(h.length), options(equipement, h.length)).consigne;
};

// Une charge tenue, un jour sans, la séance plus légère, le retour : le raté d'aujourd'hui est le deuxième à cette charge.
const deuxieme = (P, haut, leger) => historique(P, haut, 6).concat([[0, 1, 2].map(() => [leger, haut - 1, 1])]);

describe('I322 — un seul avis', () => {
  const cas = [];
  Object.keys(ZONES).forEach((z) => Object.keys(MATERIELS).forEach((m) => MATERIELS[m].forEach((P) => cas.push([z, m, P]))));

  test.each(cas)('%s, %s, %s kg : ce que la séance dit est ce que la fois d’après fera', (z, m, P) => {
    const [bas, haut] = ZONES[z];
    let baisses = 0;
    // Effort non noté (la plupart des séries) ou « 0 » en réserve : la phrase de l'écran peut alors être celle du § 9.14 ter, qui garde la charge.
    // `ratee` : la séance d'avant est passée une rep sous la zone (la deuxième fois de suite baisse, I321).
    for (const ratee of [0, bas - 1]) for (const effort of [null, 'reste_0']) for (let reps = haut - 1; reps >= Math.max(1, bas - 5); reps--) {
      const { plan, e, x, zone } = seanceDuJour(m, P, haut, reps, 2, [], effort, ratee);
      expect(zone).toBe(z);
      if (x.message) expect([reps, foisDApres(m, P, haut, reps, 2, effort, ratee) < P]).toEqual([reps, false]);   // « la suite vise N » garde la charge : jamais sous une charge manquée
      expect(Plan.verifierPlan(plan, e).erreurs.filter((s) => /I322|I11[5-9]/.test(s))).toEqual([]);
      if (!x.rate || x.rate.niveau !== 'serie' || !x.rate.charge || x.rate.charge.action !== 'baisse') continue;
      baisses++;
      const apres = foisDApres(m, P, haut, reps, 2, effort, ratee);
      if (x.rate.pourFinir) {
        expect([reps, unJour(m, P, haut, reps, 2, effort, ratee) || apres === P]).toEqual([reps, true]);   // la charge de travail reste : la séance ne dit pas le contraire
        expect(x.rate.phrase).toMatch(/Pour finir aujourd’hui\s: /);
        expect(x.rate.fourchette[0]).toBeGreaterThanOrEqual(bas);        // on finit dans la zone
        expect(x.rate.fourchette[1]).toBeLessThanOrEqual(haut);
      } else {
        expect([reps, x.rate.charge.kg]).toEqual([reps, apres]);        // la charge change : au même endroit
        expect(x.rate.phrase).toMatch(/On passe à /);
        expect(x.rate.fourchette).toEqual([bas, bas + 2]);
      }
    }
    expect(baisses).toBeGreaterThan(0);
  });

  test.each(cas)('⚠️ DISCRIMINANT — %s, %s, %s kg : plus la série était dure, plus le coach allège ; jamais une suite visée sous la zone', (z, m, P) => {
    const [bas, haut] = ZONES[z];
    for (const faites of [1, 2]) for (let reps = haut - 1; reps >= Math.max(1, bas - 5); reps--) {
      const suite = ['reste_0', 'reste_1'].map((effort) => {
        const { x } = seanceDuJour(m, P, haut, reps, faites, [], effort, 0);
        if (x.message && x.message.type === 'a_fond_suite') expect(x.lignes[x.message.iSerie].vise).toBeGreaterThanOrEqual(bas);
        return x.rate && x.rate.charge && x.rate.charge.action === 'baisse' ? x.rate.charge.kg : P;
      });
      if (reps < bas) expect([faites, reps, suite[0] <= suite[1]]).toEqual([faites, reps, true]);
    }
  });

  test('⚠️ DISCRIMINANT — le cas vu en ligne : 32,5 kg × 6 en 9 à 12, effort non noté, la charge était tenue : « Pour finir aujourd’hui : 30 kg », et la fois d’après fait 30, une seule fois ; ratée la fois d’avant aussi, « On passe à 30 kg »', () => {
    const { x } = seanceDuJour('barre', 32.5, 12, 6, 2);
    expect([x.rate.charge.kg, x.rate.pourFinir]).toEqual([30, true]);
    expect([foisDApres('barre', 32.5, 12, 6, 2), unJour('barre', 32.5, 12, 6, 2)]).toEqual([30, true]);
    expect([foisDApres('barre', 32.5, 12, 6, 2, null, 6), unJour('barre', 32.5, 12, 6, 2, null, 6)]).toEqual([30, false]);
    const r2 = seanceDuJour('barre', 32.5, 12, 6, 2, [], null, 0, deuxieme(32.5, 12, 30)).x.rate;
    expect([r2.charge.kg, r2.pourFinir]).toEqual([30, false]);
  });

  test('une rep de moins ne fait pas plonger la charge : 82,5 kg × 9 puis × 8 (avant : 80 puis 70)', () => {
    expect([9, 8, 7].map((r) => seanceDuJour('barre', 82.5, 12, r, 2).x.rate.charge.kg)).toEqual([80, 77.5, 77.5]);
  });

  test('⚠️ DISCRIMINANT — la deuxième séance ratée de suite : la séance lit la première, « On passe à » la charge de la fois d’après', () => {
    const { x } = seanceDuJour('barre', 82.5, 12, 7, 2, [], null, 7);
    expect(x.rate.pourFinir).toBe(false);
    expect(x.rate.charge.kg).toBe(foisDApres('barre', 82.5, 12, 7, 2, null, 7));
  });

  test('la fin de l’exercice dit POURQUOI la charge baisse la fois d’après, même quand la séance l’avait gardée', () => {
    const consigne = (seances, n) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign(options('barre', seances.length), { reglage: 'franc' })).consigne;
    const h = historique(82.5, 5);
    const dit = (jourSeries, avant) => {
      const hh = h.concat(avant || []), a = consigne(hh), b = consigne(hh.concat([jourSeries]));
      return M.annonceDe('suite', { cAvant: a, cApres: b, z: M.zoneParCle(b.zone), reglage: 'franc', fait: jourSeries[0][1], cranSuivant: null }).replace(/\s/g, ' ');
    };
    expect(dit([[82.5, 1, null]])).toBe('La prochaine fois : je baisse une seule fois, à ≈ 77,5 kg × 5, après une séance sous tes 3-5.');
    const deux = [[82.5, 2, null], [82.5, 2, null]];
    expect(dit(deux, [deux])).toMatch(/^La prochaine fois : je baisse à .* × 3, après deux séances de suite sous tes 3-5\.$/);
  });

  test('la garde voit un avis contraire : une baisse « On passe à » sur une charge gardée, une autre charge que celle du retour', () => {
    const a = seanceDuJour('barre', 82.5, 12, 8, 2);
    a.x.rate.pourFinir = false;
    expect(Plan.verifierPlan(a.plan, a.e).erreurs.join(' ')).toMatch(/I322/);
    const b = seanceDuJour('barre', 82.5, 12, 6, 2, [], null, 0, deuxieme(82.5, 12, 77.5));
    expect(Plan.verifierPlan(b.plan, b.e).erreurs.join(' ')).not.toMatch(/I322/);
    b.x.rate.charge = { action: 'baisse', kg: 65 };
    expect(Plan.verifierPlan(b.plan, b.e).erreurs.join(' ')).toMatch(/I322/);
  });

  test('« Prendre X kg » pose la charge ACCEPTÉE sur les lignes qui restent, même si la réaction dirait une autre charge aujourd’hui', () => {
    const { x } = seanceDuJour('barre', 82.5, 12, 8, 2, [{ geste: 'rate_prise', slug: 'x', rang: 1, bouton: 'prendre', kg: 72.5 }]);
    expect(x.rate.charge.kg).toBe(77.5);
    expect(x.lignes.filter((l) => !l.validee).map((l) => l.charge)).toEqual([72.5, 72.5]);
  });
});
