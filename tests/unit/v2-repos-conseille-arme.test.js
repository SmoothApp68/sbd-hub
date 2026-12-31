/** @jest-environment node */
//
// 02/12/2026 — DÉCISION 126 (Q41) : QUAND AUCUN REPOS N'EST RÉGLÉ, LE MINUTEUR PART AVEC LE REPOS CONSEILLÉ
// (MOTEUR §9.52, I259 amendé). Seulement quand aucun repos n'est réglé ; un repos réglé garde son comportement.
//
//   · le plan : `Plan.reposApres` / `Plan.reposEstConseille` lisent `x.reposConseille.s`, ne calculent rien ;
//   · l'écran (`app.js`) : la barre dit « conseillé », un toucher sur « Passer » l'arrête pour l'exercice.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}

const DEBUT = '2026-12-02T10:00:00+00:00';
const CAT = { developpe_couche_barre: { equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps', 'deltoide_anterieur'] } };
let n = 0;
const id = () => 'id' + (++n);

// Une séance vide, couché ajouté à la main (aucun repos réglé), ou réglé à `repos`.
function monter(repos) {
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'developpe_couche_barre', id, { series: 3 });
  if (repos) se = S.definirReposCible(se, 0, repos);
  const c = { etat: 'progression', zone: 'lourd', palier: 80, niveau: 5, n: 5, ligne: { charge: 80, vise: 5 }, haut: null, fondement: {} };
  const e = { seance: { id: 'S1', debut: DEBUT, edition: false, exercices: se.exercices, gestes: [] },
    consignes: { developpe_couche_barre: { consigne: c, libelles: M.libellesConsigne(c), pas: null } },
    catalogue: CAT, reglage: 'franc', paris: [], suites: {} };
  const plan = T.planDeSeance(e);
  return { plan, x: plan.exercices[0], seance: se, entrees: e };
}
const iTravail = (x) => x.lignes.findIndex((l) => l.type === 'travail');

describe('le plan : aucun repos réglé → le repos conseillé', () => {
  test('séance vide, couché 80 × 5 : le repos après la série de travail est 3:00, conseillé', () => {
    const m = monter(null);
    expect(m.seance.exercices[0].repos_cible_s).toBeNull();
    expect(m.x.reposConseille.s).toBe(150);
    const i = iTravail(m.x);
    expect(T.reposApres(m.x, i, null)).toBe(150);
    expect(T.reposApres(m.x, i, undefined)).toBe(150);
    expect(T.reposEstConseille(m.x, i, null)).toBe(true);
  });
  test('témoin : un repos réglé à 2:00 reste 2:00, jamais « conseillé »', () => {
    const m = monter(120);
    const i = iTravail(m.x);
    expect(m.x.reposConseille.s).toBe(150);
    expect(T.reposApres(m.x, i, 120)).toBe(120);
    expect(T.reposEstConseille(m.x, i, 120)).toBe(false);
  });
  test('un repos réglé à 0 garde son comportement : aucun minuteur, pas de conseil', () => {
    const m = monter(null);
    const i = iTravail(m.x);
    expect(T.reposApres(m.x, i, 0)).toBe(0);
    expect(T.reposEstConseille(m.x, i, 0)).toBe(false);
  });
  test('« Passer » a arrêté le conseil pour l\'exercice : retour à « aucun »', () => {
    const m = monter(null);
    const i = iTravail(m.x);
    expect(T.reposApres(m.x, i, null, true)).toBeNull();
    expect(T.reposEstConseille(m.x, i, null, true)).toBe(false);
  });
  test('sans conseil du plan (silence du coach), rien ne part', () => {
    const m = monter(null);
    const x = Object.assign({}, m.x, { reposConseille: null });
    expect(T.reposApres(x, iTravail(m.x), null)).toBeNull();
    expect(T.reposEstConseille(x, iTravail(m.x), null)).toBe(false);
  });
  test('les chauffes gardent 60 s / 120 s, jamais « conseillé »', () => {
    const m = monter(null);
    const lignes = m.x.lignes;
    const ch = lignes.map((l, i) => (l.type === 'echauffement' ? i : -1)).filter((i) => i >= 0);
    if (ch.length) {
      expect(T.reposApres(m.x, ch[ch.length - 1], null)).toBe(M.REPOS_APRES_CHAUFFES);
      expect(T.reposEstConseille(m.x, ch[0], null)).toBe(false);
    }
    const x = { lignes: [{ type: 'echauffement' }, { type: 'echauffement' }, { type: 'travail' }], reposConseille: { s: 180 } };
    expect(T.reposApres(x, 0, null)).toBe(M.REPOS_ENTRE_CHAUFFES);
    expect(T.reposApres(x, 1, null)).toBe(M.REPOS_APRES_CHAUFFES);
    expect(T.reposEstConseille(x, 1, null)).toBe(false);
  });
  test('I259 : le plan reste propre et rien n\'est écrit (repos_cible_s inchangé)', () => {
    const m = monter(null);
    const avant = JSON.stringify(m.entrees);
    T.planDeSeance(m.entrees);
    expect(JSON.stringify(m.entrees)).toBe(avant);
    expect(T.verifierPlan(m.plan, m.entrees).erreurs).toEqual([]);
  });
});

describe('« Désactiver » n\'est pas « jamais réglé » (décision 126)', () => {
  const exoDe = (se) => se.exercices[0];
  function bacDesactive(se) {
    const m = monter(null);
    const ctx = { Seance: S, Date, conseilArrete: {}, seance: se, Plan: T, planDeLExercice: () => m.x };
    vm.createContext(ctx);
    vm.runInContext(['cleConseil', 'reposDuPlan'].map(extraire).join('\n') + '\nthis.reposDuPlan = reposDuPlan;', ctx);
    return { r: ctx.reposDuPlan(0, iTravail(m.x)), m };
  }
  test('« Désactiver » puis valider une série : rien ne part', () => {
    const m = monter(120);
    const se = S.definirReposCible(m.seance, 0, null);
    expect(exoDe(se).repos_cible_s).toBeNull();
    expect(exoDe(se).repos_desactive).toBe(true);
    expect(bacDesactive(se).r).toEqual({ cible: null, conseille: false });
  });
  test('un exercice jamais réglé : le minuteur part, « conseillé »', () => {
    const m = monter(null);
    expect(exoDe(m.seance).repos_desactive).toBeUndefined();
    expect(bacDesactive(m.seance).r).toEqual({ cible: 150, conseille: true });
  });
  test('désactiver puis régler à 2:00 : le repos réglé revient, sans « conseillé »', () => {
    const m = monter(null);
    let se = S.definirReposCible(m.seance, 0, null);
    se = S.definirReposCible(se, 0, 120);
    expect(exoDe(se).repos_desactive).toBeUndefined();
    expect(bacDesactive(se).r).toEqual({ cible: 120, conseille: false });
  });
  test('le drapeau survit aux gestes suivants de la séance (une note, une série)', () => {
    const m = monter(null);
    let se = S.definirReposCible(m.seance, 0, null);
    se = S.definirNoteExercice(se, 0, 'x');
    expect(exoDe(se).repos_desactive).toBe(true);
  });
});

describe('l\'écran : la barre dit « conseillé », un toucher l\'arrête pour l\'exercice', () => {
  function bac(plan, exo) {
    const dessins = [];
    const ctx = { Seance: S, Date, conseilArrete: {}, chrono: null, sourdine: false,
      seance: { id: 'S1', exercices: [exo] },
      Plan: T, planDeLExercice: () => plan,
      questionDuRepos: () => null, vueDeLaQuestion: () => null, marquerLaQuestion: () => {}, reposUtile: () => true,   // M51 : il reste des séries à faire
      arreterMinuteur: () => {}, assurerMinuteur: () => {}, reveillerAudio: () => {}, mesurerBarres: () => {},
      // 23/12/2026 — hors de l'app Android : le vrai module, sans enveloppe (rien ne part).
      reposNatif: require('../../v2/js/repos-natif.js').creer({ version: 0 }), pageVisible: () => true, motsDuReposNatif: () => ({ texte: '' }), discussionOuverte: () => false, rendrePourquoiLeRepos: () => {}, passerLeRepos: () => {},
      signalerEcheance: () => {}, secondesDeRepos: () => 0, basculerSourdine: () => {},
      $: () => ({ hidden: false }), Rendu: { rendreRepos: (nd, v) => { dessins.push(v); } },
      ajusterRepos: () => {}, eteindreChrono: null };
    vm.createContext(ctx);
    vm.runInContext(['cleConseil', 'reposDuPlan', 'demarrerChrono', 'rendreChrono', 'eteindreChrono', 'appliquerCible']
      .map(extraire).join('\n') + '\nthis.cleConseil = cleConseil; this.reposDuPlan = reposDuPlan; this.demarrerChrono = demarrerChrono; this.eteindreChrono = eteindreChrono; this.appliquerCible = appliquerCible;', ctx);
    return { ctx, dessins };
  }
  const exoSans = { exercise_slug: 'developpe_couche_barre', repos_cible_s: null };
  const unPlan = () => monter(null).x;

  test('valider sans repos réglé : la barre part à 3:00, marquée « conseillé »', () => {
    const x = unPlan(); const { ctx, dessins } = bac(x, exoSans);
    const r = ctx.reposDuPlan(0, iTravail(x));
    expect(r).toEqual({ cible: 150, conseille: true });
    ctx.demarrerChrono(r.cible, 0, exoSans.exercise_slug, iTravail(x), r.conseille);
    expect(ctx.chrono.cible).toBe(150);
    expect(ctx.chrono.conseille).toBe(true);
    expect(dessins[dessins.length - 1]).toEqual(expect.objectContaining({ cible: 150, conseille: true }));
  });
  test('témoin : repos réglé à 2:00 → 2:00, sans « conseillé »', () => {
    const x = unPlan(); const exo = { exercise_slug: 'developpe_couche_barre', repos_cible_s: 120 };
    const { ctx, dessins } = bac(x, exo);
    const r = ctx.reposDuPlan(0, iTravail(x));
    expect(r).toEqual({ cible: 120, conseille: false });
    ctx.demarrerChrono(r.cible, 0, exo.exercise_slug, iTravail(x), r.conseille);
    expect(dessins[dessins.length - 1]).toEqual(expect.objectContaining({ cible: 120, conseille: false }));
  });
  test('ajuster la cible à la main : ce n\'est plus le conseil', () => {
    const x = unPlan(); const { ctx } = bac(x, exoSans);
    const r = ctx.reposDuPlan(0, iTravail(x));
    ctx.demarrerChrono(r.cible, 0, exoSans.exercise_slug, iTravail(x), r.conseille);
    ctx.appliquerCible(195);
    expect(ctx.chrono.conseille).toBe(false);
  });
  test('la rangée du rendu écrit « conseillé » (et seulement alors)', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(src).toMatch(/vue\.conseille \? 'conseillé ' : 'cible '/);
  });
  test('« Passer » sur un repos conseillé arrête le conseil pour l\'exercice (pas pour un autre)', () => {
    const src = extraire('passerLeRepos');
    expect(extraire('rendreChrono')).toMatch(/surPasser: passerLeRepos/);
    expect(src).toMatch(/chrono\.conseille[\s\S]*conseilArrete\[cleConseil\(chrono\.exo\.slug\)\] = true/);
    const x = unPlan(); const { ctx } = bac(x, exoSans);
    ctx.conseilArrete[ctx.cleConseil('developpe_couche_barre')] = true;
    expect(ctx.reposDuPlan(0, iTravail(x))).toEqual({ cible: null, conseille: false });
    expect(ctx.conseilArrete[ctx.cleConseil('curl')]).toBeUndefined();
  });
});
