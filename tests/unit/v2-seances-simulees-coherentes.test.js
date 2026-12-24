/** @jest-environment node */
//
// 24/12/2026 — SIX INCOHÉRENCES RELEVÉES EN REJOUANT DES MOIS DE SÉANCES (delta 2026-12-24-seances-simulees-coherentes). Le vrai chemin : le moteur, `planDeSeance`,
// `verifierPlan`, `verifierPhrases`. Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const groupe = (series, i) => ({ seance: { id: 'H' + i, debut: jour(i) }, series: series.map(([c, r, e], j) => ({ id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1,
  type_serie: 'travail', charge_kg: c, reps: r, rpe: null, ressenti: e ? 'reste_' + e : null, validee_a: new Date(Date.parse(jour(i)) + j * 180000).toISOString() })) });
const options = (n) => ({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans',
  seancesSousConsigne: Array.from({ length: n }, (_, i) => 'H' + i), correction: 'mix' });
const calcul = (h) => M.consigneDExercice(h.map(groupe), {}, jour(h.length), options(h.length));
const fois3 = (s) => [s, s, s];
const TENUE = fois3([40, 8, '1']), LEGERE = fois3([37.5, 8, '1']);

// Un plan : `exos` = [{ slug, consigne, contexte, fiche, series: [{ charge_kg, reps, faite, vise, type }] }].
function plan(exos, extra) {
  let k = 0; const id = () => 's' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  exos.forEach((x, i) => {
    se = S.ajouterExercice(se, x.slug, id, { series: x.series.length });
    x.series.forEach((q, j) => {
      const s = se.exercices[i].series[j];
      Object.assign(s, { reps_visees: q.vise, type_serie: q.type || 'travail' });
      if (q.faite) Object.assign(s, { charge_kg: q.charge_kg, reps: q.reps, ressenti: q.ressenti || null, validee_a: new Date(Date.parse(jour(20)) + (i * 10 + j + 1) * 180000).toISOString() });
    });
  });
  const consignes = {}, catalogue = {};
  exos.forEach((x) => {
    consignes[x.slug] = { consigne: x.consigne, contexte: x.contexte || { cran: null, haut: null }, pas: 2.5, libelles: M.libellesConsigne(x.consigne, jour(20)) };
    catalogue[x.slug] = Object.assign({ nom: x.slug, equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'], muscles_stabilisateurs: [] }, x.fiche || {});
  });
  const e = Object.assign({ seance: { id: 'S', debut: jour(20), edition: false, exercices: se.exercices, gestes: [] }, consignes, catalogue, reglage: 'normal', objectif: 'muscle', debutant: false, paris: [], suites: {} }, extra || {});
  const p = T.planDeSeance(e);
  return { p, erreurs: T.verifierPlan(p, e).erreurs, phrases: T.verifierPhrases(p) };
}

describe('La zone choisie par la personne reste dite après un raté (I27)', () => {
  test.each([['3 reps sur 8', fois3([40, 3, '0'])], ['0 rep', fois3([40, 0])]])('⚠️ %s, une séance plus légère, puis le retour', (_, rate) => {
    const c = calcul([TENUE, TENUE, rate, LEGERE]).consigne;
    expect(c.etat).toBe('retour_jour_sans');
    expect(c.zone).toBe('mix');
    expect(c.fondement.correction).toBeTruthy();
    expect(c.fondement.effortVise).toBeUndefined();   // le fondement reste minimal
  });
});

describe('L’annonce dit la séance qu’elle a lue (I167)', () => {
  test.each([['un raté de loin', fois3([40, 3, '0'])], ['un 0 rep', fois3([40, 0])]])('⚠️ %s : la séance plus légère du jour rend la charge, et l’annonce est datée d’elle', (_, rate) => {
    const h = [TENUE, TENUE, rate], n = h.length, du = calcul(h);
    const s = M.suiteDExercice(h.map(groupe), groupe(LEGERE, n), {}, jour(n + 1), options(n + 1));
    expect(s.apres.consigne.etat).toBe('retour_jour_sans');
    expect(s.apres.consigne.fondement.jourSans.lue).toBe(jour(n));
    let k = 0; const id = () => 's' + (++k);
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 3 });
    LEGERE.forEach(([c, r], i) => { se = S.valider(S.modifierSerie(se, 0, i, { charge_kg: c, reps: r }), 0, i, new Date(Date.parse(jour(n)) + (i + 1) * 240000)); });
    const e = { seance: { id: 'S', debut: jour(n), edition: false, exercices: se.exercices, gestes: [] }, consignes: { x: du }, reglage: 'normal', objectif: 'muscle', paris: [], debutant: false,
      suites: { x: { consigne: s.apres.consigne, cranSuivant: s.cranSuivant } }, catalogue: { x: { nom: 'X', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] } } };
    const p = T.planDeSeance(e), c = p.exercices[0].constat;
    expect(c.chargeRepetee).toBe(true);
    expect(c.suiteDate).toBe(c.jourDuConstat);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
});

describe('La recherche de charge ne redemande pas une charge restée à 0 rep (I156)', () => {
  const recherche = (plafondZero) => plan([{ slug: 'x', consigne: { etat: 'silence', raison: 'premiere_fois', fondement: plafondZero ? { plafondZero } : {} },
    series: [{ charge_kg: 35, reps: 4, vise: 4, faite: true }, { charge_kg: 45, reps: 1, vise: 4, faite: true }, { vise: 4 }, { vise: 4 }] }], { habituelles: { x: 37.5 } });
  test('⚠️ 42,5 kg à 0 rep deux séances plus tôt : la suivante est 40, pas 42,5', () => {
    expect(recherche(null).p.exercices[0].calage.suivante.charge).toBe(42.5);
    const r = recherche({ charge: 42.5, reste: 2, n: 1, mord: false });
    expect(r.p.exercices[0].calage.suivante).toMatchObject({ charge: 40, bornee: true });
    expect(r.erreurs).toEqual([]);
  });
  test('« Tenter » : la personne a décidé, la borne se retire', () => {
    expect(recherche({ charge: 42.5, reste: 2, n: 1, mord: false, tente: true }).p.exercices[0].calage.suivante.charge).toBe(42.5);
  });
});

describe('La carte de la forme du jour ne se pose pas là où le coach se tait (I118)', () => {
  const rate = (slug) => ({ slug, consigne: { etat: 'progression', zone: 'mix', palier: 40, n: 3, ligne: { charge: 40, vise: 8 }, haut: null }, series: [6, 5, 5].map((r) => ({ charge_kg: 40, reps: r, vise: 8, faite: true })) });
  const suivant = (slug, consigne) => ({ slug, consigne, series: [{ vise: 8 }, { vise: 8 }, { vise: 8 }] });
  test('⚠️ l’exercice dont on cherche la charge la laisse au suivant', () => {
    const r = plan([rate('a'), rate('b'), suivant('c', { etat: 'silence', raison: 'premiere_fois', fondement: {} }), suivant('d', rate('d').consigne)]);
    expect(r.p.exercices[2].calage).toBeTruthy();
    expect(r.p.exercices.map((x) => !!x.carteForme)).toEqual([false, false, false, true]);
    expect(r.erreurs).toEqual([]);
  });
});

describe('Les chauffes', () => {
  const E = { equipement: 'barre', reference: 105, reps: 8, e1rm: null, forme: true, premier: false, deja_sollicite: true };
  test('⚠️ en Forme, « + Chauffe » donne la montée de la proposition (I185)', () => {
    const p = M.propositionDeChauffes(E), d = M.propositionDeChauffes(Object.assign({}, E, { demande: true }));
    expect([p.raison, d.raison]).toEqual(['forme', 'demande']);
    expect(d.lignes).toEqual(p.lignes);
  });
  test('hors Forme, la demande sur un muscle déjà sollicité reste la montée courte', () => {
    const o = Object.assign({}, E, { forme: false });
    const court = M.propositionDeChauffes(Object.assign({}, o, { demande: true })), long = M.propositionDeChauffes(Object.assign({}, o, { demande: true, deja_sollicite: false }));
    expect(court.lignes.length).toBeLessThan(long.lignes.length);
  });
  test('⚠️ des haltères de 4 en 4 : 16 kg avant 23 kg est la plus proche, l’invariant lit le pas de la montée (I245)', () => {
    const r = M.propositionDeChauffes({ equipement: 'haltere', reference: 23, reps: 2, cran: 4, premier: true, e1rm: null });
    expect(r.pas).toBe(4);
    expect(r.lignes[r.lignes.length - 1][0]).toBe(16);
  });
});

describe('Chaque charge dite a sa source (I26)', () => {
  const fondement = { date: jour(18), reps: [8, 8, 7], seance: [], habitude: { valeur: 3, seances: 3 } };
  test('⚠️ `attend`, la première série ratée : « passera à 57,5 kg » reste vraie quand la dernière ligne redescend à 55 kg', () => {
    const r = plan([{ slug: 'x', consigne: { etat: 'attend', zone: 'lourd', palier: 57.5, niveau: 3, n: 2, ligne: { charge: 55, vise: 6 }, haut: { charge: 57.5, vise: 3, k: 1 },
      fondement: Object.assign({}, fondement, { reps: [3], palierPrecedent: 55, seuil: 4 }) }, series: [{ charge_kg: 55, reps: 4, ressenti: 'reste_0', vise: 6, faite: true }, { vise: 6 }] }]);
    const x = r.p.exercices[0];
    expect(x.phrases.filter((q) => q.ou === 'entete.gris').map((q) => q.texte.replace(/[\u00a0\u202f]/g, ' '))).toEqual(['Ta série restée à 55 kg passera à 57,5 kg quand tu y feras 4 reps.']);
    expect(x.lignes[1].charge).toBe(55);
    expect(r.phrases).toEqual([]);
  });
  test('⚠️ un recul fait après un 0 rep : la réaction cite encore la charge ratée', () => {
    const r = plan([{ slug: 'x', consigne: { etat: 'progression', zone: 'lourd', palier: 87.5, n: 1, ligne: { charge: 87.5, vise: 5 }, haut: null },
      series: [{ charge_kg: 97.5, reps: 0, vise: 5, faite: true }, { charge_kg: 72.5, reps: 7, vise: 8, faite: true, type: 'recul', ressenti: 'reste_0' }, { vise: 8, type: 'recul' }] }]);
    expect(r.phrases).toEqual([]);
  });
});
