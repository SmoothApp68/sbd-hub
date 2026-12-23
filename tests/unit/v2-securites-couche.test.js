/** @jest-environment node */
'use strict';
// T02 Q42 C (23/12/2026) — les sécurités au couché : une table, trois lecteurs ; le rappel seulement le jour où la charge prévue dépasse la plus lourde déjà faite.
process.env.TZ = 'Europe/Paris';
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const Plan = require('../../v2/js/plan.js');
const Faits = require('../../v2/js/faits.js');

const fiche = (slug, mouvement, equipement) => ({ slug, nom: slug, mouvement, equipement, charge: 'externe', mesure: 'charge_reps' });
const index = {
  plat: fiche('plat', 'developpe_couche', 'barre'), prise_serree: fiche('prise_serree', 'developpe_couche', 'barre'),
  incline: fiche('incline', 'developpe_incline', 'barre'), machine: fiche('machine', 'developpe_couche', 'machine'),
  militaire: fiche('militaire', 'developpe_epaules', 'barre'), squat: fiche('squat', 'squat', 'barre')
};

describe('la table', () => {
  test('le couché à la barre, plat et incliné : la même entrée, sourcée', () => {
    const c = Modele.consigneDeSecurite(index, 'plat');
    expect(c.lignes.join(' ')).toMatch(/juste sous ton point le plus bas.*pouces autour de la barre/);
    expect(c.source).toMatch(/pas une étude/);
    expect(Modele.consigneDeSecurite(index, 'incline').cle).toBe(c.cle);
  });
  test('ni la machine, ni le militaire ; le squat a sa fiche mais aucun rappel', () => {
    expect(Modele.consigneDeSecurite(index, 'machine')).toBeNull();
    expect(Modele.consigneDeSecurite(index, 'militaire')).toBeNull();
    expect(Modele.consigneDeSecurite(index, 'squat').rappel).toBeNull();
  });
});

describe('la charge la plus lourde du mouvement', () => {
  const serie = (charge, type) => ({ type_serie: type || 'travail', charge_kg: charge, reps: 5, validee_a: '2026-10-01T10:00:00Z' });
  test('le plus haut des frères, avant cette séance ; null si jamais fait', () => {
    const seances = [{ id: 'a', debut: '2026-10-01T10:00:00Z', statut: 'terminee' }, { id: 'b', debut: '2026-11-01T10:00:00Z', statut: 'terminee' }];
    const series = [['a', 'plat', 100], ['a', 'prise_serree', 110], ['b', 'plat', 130]].map(([sid, slug, kg], i) =>
      Object.assign(serie(kg), { id: 's' + i, session_id: sid, exercise_slug: slug }));
    const c = { seances, series, catalogue: () => index, seriesDe: (id) => series.filter((x) => x.session_id === id) };
    const f = Faits.creer();
    const slugs = Modele.memeGesteQue(index, 'plat');
    expect(f.chargeLaPlusLourde(c, slugs, '2026-10-20T10:00:00Z')).toBe(110);
    expect(f.chargeLaPlusLourde(c, slugs, '2026-12-01T10:00:00Z')).toBe(130);
    expect(f.chargeLaPlusLourde(c, ['incline'], '2026-12-01T10:00:00Z')).toBeNull();
  });
});

// SEQ-6 (23/12/2026) — la même barre, venue d'une routine ou choisie en cours de séance : la fiche s'ouvre dans les deux cas.
describe('la fiche d’un mouvement qui entre en cours de séance', () => {
  const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const extraire = (n) => APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'))[0];
  async function entrer(avant, apres, o) {
    const j = [], ex = (l) => l.map((s) => ({ exercise_slug: s, series: [] }));
    const ctx = { Modele, feuille: null, seance: { exercices: ex(apres) }, enEdition: () => !!(o && o.edition), catalogueIndexe: () => index,
      jamaisFait: (s) => !((o && o.faits) || []).includes(s), fermerVoile: () => j.push('ferme'), rendreFeuille: () => j.push(ctx.feuille.fiches.map((f) => f.cle)),
      ouvrirVoile: () => j.push('ouvre'), $: () => null, ligneDePlusPourAjout: async () => j.push('ligne') };
    const vm = require('vm');
    vm.createContext(ctx);
    ['fichesDeSecurite', 'ouvrirLaFicheDeSecurite', 'apresLEntreeDUnExercice'].forEach((n) => vm.runInContext(extraire(n), ctx));
    ctx.avant = ex(avant);
    await vm.runInContext("apresLEntreeDUnExercice(avant, '" + apres[apres.length - 1] + "')", ctx);
    return j;
  }
  const cle = (s) => Modele.consigneDeSecurite(index, s).cle;
  test('⚠️ DISCRIMINANT — le premier couché à la barre mis à la place d’une machine : la fiche, après la ligne de plus', async () => {
    expect(await entrer(['machine'], ['plat'])).toEqual(['ligne', 'ferme', [cle('plat')], 'ouvre']);
    expect((await entrer([], ['squat']))[2]).toEqual([cle('squat')]);
  });
  test('⚠️ DISCRIMINANT — un couché déjà connu dans la séance, un incliné jamais fait qui y entre : sa fiche s’ouvre, comme au départ d’une routine', async () => {
    expect((await entrer(['plat'], ['plat', 'incline'], { faits: ['plat', 'prise_serree'] }))[2]).toEqual([cle('incline')]);
  });
  test('rien si le mouvement a déjà été fait, s’il était déjà dans la séance, sans fiche, ni en correction', async () => {
    expect(await entrer(['machine'], ['plat'], { faits: ['prise_serree'] })).toEqual(['ligne']);
    expect(await entrer(['plat'], ['plat', 'prise_serree'])).toEqual(['ligne']);
    expect(await entrer(['plat'], ['plat', 'militaire'])).toEqual(['ligne']);
    expect(await entrer(['machine'], ['plat'], { edition: true })).toEqual(['ligne']);
  });
  test('tout chemin d’entrée passe par là : remplacer, ajouter, une marche, le groupe', () => {
    ['remplacerDansLaSeance', 'repondreMarche', 'ajouterExerciceDuGroupe', 'rendreCatalogue'].forEach((n) => expect([n, /apresLEntreeDUnExercice/.test(extraire(n))]).toEqual([n, true]));
  });
});

describe('le rappel, posé par le plan', () => {
  function decor(o) {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'plat', id, { series: 3 });
    if (o.validee) se.exercices[0].series[0] = Object.assign({}, se.exercices[0].series[0], { type_serie: o.validee, charge_kg: 125, reps: 5, validee_a: '2026-11-03T10:05:00Z' });
    const K = { etat: 'progression', zone: 'lourd', palier: 125, niveau: 5, n: 3, ligne: { charge: 125, vise: 5 }, haut: null, fondement: { date: '2026-10-26T17:00:00.000Z', reps: [5, 5, 5] } };
    const c = Modele.consigneDeSecurite(index, 'plat');
    const e = { seance: { id: 'S1', debut: '2026-11-03T10:00:00+00:00', edition: !!o.edition, exercices: se.exercices },
      consignes: { plat: { consigne: K, libelles: M.libellesConsigne(K, '2026-11-03T10:00:00+00:00'), compteur: { compteur: o.compteur || 0, meilleur: { charge: 125, reps: 5 }, blocages: [] }, repli: null } },
      reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: null, programme: { blocs: [], lignes: [] },
      securites: { plat: { rappel: c.rappel, source: c.source, meilleure: o.meilleure } } };
    return { e, x: Plan.planDeSeance(e).exercices[0], p: Plan.planDeSeance(e) };
  }
  test('charge prévue au-dessus de la plus lourde : le rappel, compté dans la tête', () => {
    const { e, x, p } = decor({ meilleure: 122.5 });
    expect(x.securite.texte).toMatch(/^Ta charge la plus lourde sur ce mouvement : règle les sécurités/);
    expect(x.tete.tiers).toBeNull();
    expect(Plan.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('égale à la plus lourde, ou jamais fait : rien', () => {
    expect(decor({ meilleure: 125 }).x.securite).toBeNull();
    expect(decor({ meilleure: null }).x.securite).toBeNull();
  });
  test('il reste après une chauffe, part après la première série de travail, et se tait en correction', () => {
    expect(decor({ meilleure: 120, validee: 'echauffement' }).x.securite).not.toBeNull();
    expect(decor({ meilleure: 120, validee: 'travail' }).x.securite).toBeNull();
    expect(decor({ meilleure: 120, edition: true }).x.securite).toBeNull();
  });
});
