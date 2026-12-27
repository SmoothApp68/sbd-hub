/**
 * LA CHARGE NOUVELLE SE POSE DÈS LA PREMIÈRE SÉRIE, et l'on revient à celle d'avant selon le rythme choisi (« Me ménager », « Normal », « Me pousser »).
 * Spec : v2-atelier/specs/deltas/2026-12-27-charge-nouvelle-des-la-premiere-serie.md. Les cas sont inventés.
 */
'use strict';
const path = require('path');
const V2 = path.join(__dirname, '..', '..', 'v2', 'js');
['modele', 'palier', 'profil', 'semaine', 'periode'].forEach((f) => require(path.join(V2, f + '.js')));
const M = require(path.join(V2, 'moteur.js')), S = require(path.join(V2, 'seance.js')), T = require(path.join(V2, 'plan.js'));

const jour = (n) => new Date(Date.UTC(2026, 8, 1 + 4 * n, 17)).toISOString();
const dit = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const seance = (i, series) => ({ seance: { id: 'S' + i, debut: jour(i), routine_id: 'R', gestes: [] },
  series: series.map(([kg, reps, ressenti], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps, ressenti: ressenti || null, validee_a: jour(i) })) });
const PROTEGE = { protegee: true }, DEBUTANT = { debutant: true, protegee: true, anciennete: 'moins_1_an' };
function calcul(passe, reglage, autres) {
  const g = passe.map((s, i) => seance(i, s)), o = autres || {};
  return M.consigneDExercice(g, {}, jour(passe.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage, intention: 'progresser', edition: false, objectif: 'muscle', debutant: false,
    anciennete: '1_3_ans', correction: 'hypertrophie', prudence: M.prudenceDeMontee({ debutant: !!o.debutant, objectif: 'muscle' }), seancesSousConsigne: g.map((x) => x.seance.id) }, o));
}
const a = (kg, ...reps) => reps.map((r) => [kg, r]);
const AVANT = a(80, 11, 11, 11), PLEINE = a(80, 12, 12, 12), MONTEE = [AVANT, PLEINE, PLEINE];
const ligne = (passe, reglage, autres) => { const k = calcul(passe, reglage, autres).consigne; return [k.ligne && k.ligne.charge, k.ligne && k.ligne.vise, k.haut]; };

describe('quand la charge monte, elle est sur toutes les séries, au bas de la zone', () => {
  test.each([['prudent', 80, 82.5], ['normal', 82.5, 82.5], ['franc', 82.5, 82.5]])('%s : après une, puis deux séances à 12, 12, 12', (reglage, une, deux) => {
    expect(ligne([AVANT, PLEINE], reglage)).toEqual([une, une === 80 ? 12 : 9, null]);
    expect(ligne(MONTEE, reglage)).toEqual([deux, 9, null]);
  });
  test('une seule série à 12 ne suffit qu’à « Me pousser »', () => {
    expect(['prudent', 'normal', 'franc'].map((r) => ligne([AVANT, a(80, 12, 10, 9)], r)[0])).toEqual([80, 80, 82.5]);
  });
  test('le fait est dans la consigne : la charge d’avant, son niveau, la cause ; la charge nouvelle ne s’écrit qu’une fois, sur la ligne', () => {
    const k = calcul(MONTEE, 'normal').consigne;
    expect(k.fondement.monte).toEqual({ de: 80, niveau: 12, cause: 'haut', ratees: 1, aFond: false });
    expect(M.monteeDe(k)).toMatchObject({ de: 80, vers: 82.5 });
    expect(M.ligneQuiEssaie(k)).toBe(k.ligne);
    expect(M.ligneQuiEssaie(calcul([AVANT], 'normal').consigne)).toBeNull();
  });
});

describe('ce qui allège part de la charge d’avant, jamais des reps de l’essai', () => {
  const k = () => calcul(MONTEE, 'normal').consigne;   // 80 × 12 fait, 82,5 × 9 demandé
  test('la semaine légère : 80 × 10 (deux reps de moins que 12), jamais 80 × 7 ; à la barre principale, −10 % sur 80 et ses reps', () => {
    expect(M.consigneAllegee(k(), 4).ligne).toEqual({ charge: 80, vise: 10 });
    expect(M.consigneAllegee(k(), 4, true, null, true, 2.5).ligne).toEqual({ charge: 70, vise: 12 });
  });
  test('« alléger » un exercice bloqué : une série de moins à 80 × 12', () => {
    const c = k(), p = M.propositionAlleger(c, { cran: 77.5, cinq: 75 }, 3);
    expect(p).toMatchObject({ mode: 'serie', series: 2, vise: 12 });
    expect(M.consigneAlleger(c, p).ligne).toEqual({ charge: 80, vise: 12 });
  });
});

describe('quand on revient : selon le rythme', () => {
  const retour = (reglage, autres) => { const m = M.monteeDe(calcul(MONTEE, reglage, autres).consigne); return [m.ratees, m.aFond]; };
  test('« Me ménager » : une série sous la zone ou à fond ; « Normal » : une série sous la zone ; « Me pousser » : la deuxième', () => {
    expect(['prudent', 'normal', 'franc'].map((r) => retour(r))).toEqual([[1, true], [1, false], [2, false]]);
  });
  test('⚠️ débutant, 65 ans et plus, Forme : toujours à la première, même en « Me pousser »', () => {
    expect([retour('franc', DEBUTANT), retour('franc', PROTEGE)]).toEqual([[1, false], [1, false]]);
  });
  test('la phrase dit le retour de ce rythme', () => {
    const fin = (r) => dit(M.pourquoiConsigne(calcul(MONTEE, r).consigne, r).etat).split('. ').pop();
    expect(fin('prudent')).toBe('Si une série passe sous 9 reps ou va à fond, on revient à 80 kg.');
    expect(fin('normal')).toBe('Si une série passe sous 9 reps, on revient à 80 kg.');
    expect(fin('franc')).toBe('Si deux séries passent sous 9 reps, on revient à 80 kg.');
  });
});

describe('dans la séance', () => {
  function enSeance(faites, reglage, autres, passe, minutes) {
    const o = autres || {}, c = calcul(passe || MONTEE, reglage, o);
    let q = 0; const id = () => 's' + (++q);
    const se = S.ajouterExercice(S.creer({ id: 'J', userId: 'u', idSerie: id }), 'x', id, { series: Math.max(4, faites.length + 1) });
    faites.forEach(([kg, reps, ressenti], i) => Object.assign(se.exercices[0].series[i], { charge_kg: kg, reps, ressenti: ressenti || null, validee_a: new Date(Date.parse(jour(3)) + (10 + (minutes || 4) * i) * 60000).toISOString() }));
    const e = { seance: { id: 'J', debut: jour(3), edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: c }, paris: [], suites: {}, reglage, objectif: 'muscle', debutant: !!o.debutant,
      plus65: false, catalogue: { x: { nom: 'X', equipement: 'barre', mesure: 'charge_reps', pas: 2.5, muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } } };
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    enSeance.plan = p; enSeance.entrees = e;
    enSeance.phrase = p.exercices[0].rate ? dit(p.exercices[0].rate.phrase) : null;
    const r = p.exercices[0].rate;   // une proposition (« Prendre 80 kg »), jamais écrite d'office
    return r && r.charge && r.charge.kg ? r.charge.kg : p.exercices[0].lignes.filter((l) => !l.validee)[0].charge;
  }
  test('la première série sous la zone : tout le monde sauf « Me pousser » se voit proposer la charge d’avant', () => {
    expect(['prudent', 'normal'].map((r) => enSeance([[82.5, 8]], r))).toEqual([80, 80]);
    expect(enSeance([[82.5, 8]], 'franc')).toBe(82.5);
    expect(enSeance([[82.5, 9], [82.5, 8], [82.5, 7]], 'franc')).toBe(80);
  });
  test('⚠️ un débutant en « Me pousser » revient dès la première', () => {
    expect(enSeance([[82.5, 8]], 'franc', DEBUTANT)).toBe(80);
  });
  test('à fond au bas de la zone : seulement « Me ménager » revient', () => {
    expect(['prudent', 'normal', 'franc'].map((r) => enSeance([[82.5, 9, 'reste_0']], r))).toEqual([80, 82.5, 82.5]);
  });
  test('à fond au bas de la zone, en « Normal » : la suite ne vise jamais moins que le bas, là où l’on reviendrait', () => {
    enSeance([[82.5, 9, 'reste_0']], 'normal');
    expect(enSeance.phrase).toBe('Pile sur la cible, sans marge. Même charge : vise 9 reps, garde 1 rep sous le pied.');
  });
  test('sous la zone après un repos trop court : une fois la même charge, avec du repos, au bas de la zone (jamais dessous) ; la suivante revient', () => {
    expect(enSeance([[82.5, 9], [82.5, 8]], 'normal', {}, null, 0.5)).toBe(82.5);
    expect(enSeance.phrase).toBe('8 au lieu de 9. Même charge : vise 9 reps, garde 1 rep sous le pied.');
    expect(enSeance.plan.exercices[0].rate.boutons.map((l) => l.cle)).toEqual(['repos']);
    expect(enSeance([[82.5, 9], [82.5, 8], [82.5, 8]], 'normal', {}, null, 0.5)).toBe(80);
  });
  test('⚠️ revenue d’elle-même à la charge d’avant, puis plus bas : « plus léger que prévu » ne sort pas après coup', () => {
    enSeance([[82.5, 9], [82.5, 7], [80, 8], [75, 10]], 'normal');   // `enSeance` vérifie le plan (I41)
    expect((enSeance.plan.exercices[0].message || {}).type).not.toBe('plus_leger');
  });
  test('I327 voit une charge nouvelle mal posée', () => {
    enSeance([], 'normal');
    const { plan, entrees } = enSeance, k = plan.exercices[0].consigne, vu = (change) => {
      const p = Object.assign({}, plan, { exercices: [Object.assign({}, plan.exercices[0], { consigne: Object.assign({}, k, change) })] });
      return T.verifierPlan(p, entrees).erreurs.filter((x) => /^I327/.test(x)).length;
    };
    expect(vu({})).toBe(0);
    expect(vu({ haut: { charge: 85, vise: 9, k: 1 } })).toBe(1);
    expect(vu({ ligne: { charge: 82.5, vise: 7 } })).toBe(1);
    expect(vu({ fondement: Object.assign({}, k.fondement, { monte: Object.assign({}, k.fondement.monte, { ratees: 2 }) }) })).toBe(1);
  });
  test('0 rep à la charge nouvelle : la charge d’avant, jamais un cran encore plus bas', () => {
    ['prudent', 'normal', 'franc'].forEach((r) => expect([r, enSeance([[82.5, 0]], r)]).toEqual([r, 80]));
  });
});

describe('la séance d’après : la première série décide', () => {
  const RYTHMES = ['prudent', 'normal', 'franc'], apres = (series, r) => ligne(MONTEE.concat([series]), r);
  test.each(RYTHMES)('%s : première série tenue, même si la suite est revenue à 80 kg : on refait 82,5 kg partout', (r) => {
    expect(apres([[82.5, 9], [82.5, 8], [80, 10]], r)).toEqual([82.5, 9, null]);
  });
  test.each(RYTHMES)('%s : première série ratée : 80 kg, et les reps se regagnent', (r) => {
    expect(apres([[82.5, 7], [80, 10], [80, 10]], r)[0]).toBe(80);
    expect(apres(a(82.5, 7, 7, 7), r)).toEqual([80, 12, null]);
    expect(apres(a(82.5, 0, 0, 0), r)[0]).toBe(80);
  });
  test('⚠️ la dernière série très en dessous ne baisse pas la visée : refaire ce que le coach demande ne fait jamais échouer la montée', () => {
    ['normal', 'franc'].forEach((r) => {
      expect(apres(a(82.5, 9, 8, 6), r)).toEqual([82.5, 9, null]);
      expect(apres(a(82.5, 9, 8, 8, 6), r)).toEqual([82.5, 9, null]);
    });
  });
  test('⚠️ essayée d’elle-même en dernière série, à fond et sous la zone : la fois d’après vise quand même le bas de la zone', () => {
    expect(ligne([a(80, 12, 10, 9, 7), [[80, 12], [77.5, 12], [80, 12], [77.5, 12], [82.5, 6, 'reste_0']]], 'normal')).toEqual([82.5, 9, null]);
  });
  test('tenue partout : la charge est installée, une rep de plus', () => {
    expect(apres(a(82.5, 9, 9, 9), 'normal')).toEqual([82.5, 10, null]);
    expect(M.monteeDe(calcul(MONTEE.concat([a(82.5, 9, 9, 9)]), 'normal').consigne)).toBeNull();
  });
});

describe('un gros cran garde sa série d’essai', () => {
  const HALTERES = { equipement: 'haltere' }, P28 = a(28, 12, 12, 12);
  const etat = (passe, r) => { const k = calcul(passe, r || 'normal', HALTERES).consigne; return [k.etat, k.ligne && k.ligne.charge, k.haut && k.haut.charge, k.haut && k.haut.k]; };
  test('28 → 32 kg : proposé, gardé, puis étendu, puis partout', () => {
    expect(etat([P28, P28])).toEqual(['test_propose', 28, 32, 1]);
    expect(etat([P28, P28, [[28, 12], [28, 12], [32, 8]]])).toEqual(['garde', 28, 32, 1]);
    expect(etat([P28, P28, [[28, 12], [28, 12], [32, 10]]])).toEqual(['etend', 28, 32, 2]);
    expect(etat([P28, P28, [[28, 12], [32, 10], [32, 10]]])).toEqual(['rejoint', null, 32, 3]);
  });
  test('raté : la zone s’étire, et ce n’est jamais une charge nouvelle sur toutes les séries', () => {
    const k = calcul([P28, P28, [[28, 12], [28, 12], [32, 3]]], 'normal', HALTERES).consigne;
    expect([k.etat, k.ligne.charge, M.monteeDe(k)]).toEqual(['etirement', 28, null]);
  });
});
