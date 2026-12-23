/**
 * @jest-environment jsdom
 */
//
// 23/12/2026 (Q64, MOTEUR « Delta du 23/12/2026 ») — « ON REPART EN DOUCEUR ? » : après une coupure de plus d'un an, le coach PROPOSE. « Oui » : 80 % au retour
// (l'exercice retrouvé, inchangé), puis un cran à chaque séance réussie avec au moins 2 reps gardées, exercice par exercice, jusqu'au premier ralentissement (deux séances
// de suite sans monter), relu dans l'historique. « Non » : rien ne change, et la question ne revient pas pour cette coupure. Le niveau n'est jamais touché.

process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);

describe('la coupure de la personne (`Moteur.coupureDuRetour`) : plus d’un an, avant la séance de retour et 4 semaines après', () => {
  const c = (debuts, jour) => M.coupureDuRetour(debuts.map(midi), midi(jour));
  test('avant le retour : 366 jours oui, 365 non', () => {
    expect(c(['2025-11-30', '2025-12-01'], '2026-12-02')).toEqual({ avant: '2025-12-01', retour: null });
    expect(c(['2025-12-01'], '2026-12-01')).toBeNull();
  });
  test('après le retour : encore 28 jours, plus au 29e ; les séances du retour ne la referment pas', () => {
    const h = ['2025-09-01', '2026-12-01', '2026-12-04', '2026-12-08'];
    expect(c(h, '2026-12-01')).toEqual({ avant: '2025-09-01', retour: '2026-12-01' });
    expect(c(h, '2026-12-29')).toEqual({ avant: '2025-09-01', retour: '2026-12-01' });
    expect(c(h, '2026-12-30')).toBeNull();
  });
  test('sans séance, ou sans trou : rien ; une séance à venir ne compte pas', () => {
    expect(c([], '2026-12-01')).toBeNull();
    expect(c(['2026-06-01', '2026-11-20'], '2026-12-01')).toBeNull();
    expect(c(['2025-09-01', '2027-01-01'], '2026-12-01')).toEqual({ avant: '2025-09-01', retour: null });
  });
});

describe('la question : une réponse par coupure (`Profil.repriseAProposer`)', () => {
  const coupure = { avant: '2025-09-01', retour: null };
  const avec = (r, plus) => Object.assign({ cartes_semaine: r ? { reprise_douce: r } : {} }, plus || {});
  test('sans réponse : posée ; « Oui » comme « Non » donnés après la dernière séance d’avant : plus jamais pour cette coupure', () => {
    expect(Profil.repriseAProposer(avec(null), coupure)).toBe(true);
    expect(Profil.repriseAProposer(avec({ r: 'non', le: '2026-12-01' }), coupure)).toBe(false);
    expect(Profil.repriseAProposer(avec({ r: 'oui', le: '2026-12-01' }), coupure)).toBe(false);
  });
  test('une AUTRE coupure repose la question ; « Juste un carnet » : jamais ; sans coupure : jamais', () => {
    expect(Profil.repriseAProposer(avec({ r: 'non', le: '2024-01-10' }), coupure)).toBe(true);
    expect(Profil.repriseAProposer(avec(null, { intention: 'entretien' }), coupure)).toBe(false);
    expect(Profil.repriseAProposer(avec(null), null)).toBe(false);
  });
  test('la prudence porte le jour du « Oui », et rien sinon ; l’ancienneté et le niveau ne bougent pas', () => {
    const p = { anciennete: '3_a_5_ans', objectif: 'muscle' };
    const neutre = Profil.prudenceDuProfil(p, new Date('2026-12-01'));
    expect('douceDepuis' in neutre).toBe(false);
    expect(Profil.prudenceDuProfil(Object.assign({}, p, avec({ r: 'non', le: '2026-12-01' })), new Date('2026-12-01'))).toEqual(neutre);
    const oui = Object.assign({}, p, avec({ r: 'oui', le: '2026-12-01' }));
    expect(Profil.prudenceDuProfil(oui, new Date('2026-12-01'))).toEqual(Object.assign({}, neutre, { douceDepuis: '2026-12-01' }));
    expect(Profil.estDebutant(oui)).toBe(false);
    expect(Profil.ancienneteDuCoach(oui)).toBe('3_a_5_ans');
  });
});

// ══ LA CONSIGNE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Un exercice à 100 kg, la dernière séance avant la coupure le 28/09/2025. Le « Oui » le 30/11/2026, le retour le 01/12, une séance tous les 3 jours.
const OUI = '2026-11-30';
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const trois = (kg, reps, reste) => [[kg, reps, reste], [kg, reps, reste], [kg, reps, reste]];
const AVANT_COUPURE = (reps, kg) => ['2025-09-14', '2025-09-21', '2025-09-28'].map((j, i) => groupe('a' + i, j, trois(kg || 100, reps, null)));
const options = (o) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), o && o.depuis === null ? {} : { douceDepuis: (o && o.depuis) || OUI }) }, (o && o.plus) || {});
const calcul = (histoire, jour, o) => M.consigneDExercice(histoire, null, midi(jour), Object.assign(options(o), { seancesSousConsigne: histoire.map((g) => g.seance.id) }));
// `seances` : pour chaque séance du retour, ce qui a été fait. Rend les consignes : celle de chaque séance, et celle d'après.
function suivre(reps, seances, o) {
  let h = AVANT_COUPURE(reps, o && o.kg), jour = '2026-12-01';
  const sortie = [];
  for (let i = 0; i <= seances.length; i++) {
    const r = calcul(h, jour, o);
    sortie.push(r);
    if (i === seances.length) break;
    h = h.concat([groupe('n' + i, jour, seances[i](r.consigne))]);
    jour = plusJours(jour, 3);
  }
  return sortie;
}
const reussie = (reste) => (k) => trois(k.ligne.charge, k.ligne.vise, reste || 'reste_2');
const manquee = (k) => [[k.ligne.charge, k.ligne.vise - 1, 'reste_0'], [k.ligne.charge, k.ligne.vise - 2, 'reste_0'], [k.ligne.charge, k.ligne.vise - 2, 'reste_0']];
const charges = (l) => l.map((r) => r.consigne.ligne.charge);

describe('« Oui » : 80 % au retour, puis un cran à chaque séance réussie', () => {
  test('DISCRIMINANT — 100 kg × 8 : 80, 82,5, 85, 87,5 kg, toute la ligne, sans test ; sans « Oui » : 80 kg et un test sur la dernière série', () => {
    const oui = suivre(8, [reussie(), reussie(), reussie()]);
    expect(charges(oui)).toEqual([80, 82.5, 85, 87.5]);
    expect(oui.map((r) => r.consigne.haut)).toEqual([null, null, null, null]);
    const non = suivre(8, [reussie()], { depuis: null });
    expect(non[1].consigne.etat).toBe('test_propose');
    expect(non[1].consigne.ligne).toEqual({ charge: 80, vise: 8 });
    expect(non[1].consigne.haut.charge).toBe(82.5);
  });
  test('les reps DEMANDÉES suffisent : 100 kg × 6 (zone 6-8) remonte aussi séance par séance, aux mêmes reps', () => {
    const l = suivre(6, [reussie(), reussie()]);
    expect(l.map((r) => [r.consigne.ligne.charge, r.consigne.ligne.vise])).toEqual([[80, 6], [82.5, 6], [85, 6]]);
  });
  test('toute spécialité, toute zone : une machine en Hypertrophie ; « 3 ou plus » : un cran, jamais deux', () => {
    const l = suivre(10, [reussie('reste_3_plus'), reussie('reste_3_plus')], { plus: { equipement: 'machine', zone: 'hypertrophie', reglage: 'franc' } });
    expect(charges(l)).toEqual([80, 85, 90]);
  });
  test('moins de 2 reps gardées, ou réserve non notée : la charge ne monte pas d’office', () => {
    for (const reste of ['reste_1', 'reste_0', null]) {
      const k = suivre(8, [(c) => trois(c.ligne.charge, c.ligne.vise, reste)])[1].consigne;
      expect([reste, k.ligne.charge]).toEqual([reste, 80]);
      expect(k.fondement.parSeance).toBeUndefined();
    }
  });
  test('le premier ralentissement — deux séances de suite sans monter — rend la règle ordinaire, pour cet exercice, définitivement', () => {
    const juste = reussie('reste_1');
    const l = suivre(8, [reussie(), reussie(), juste, juste, juste, reussie(), reussie()]);
    // 80 au retour, 82,5, puis 85 trois fois (1 seule rep gardée : le coach garde la charge) : deux séances de suite sans monter.
    expect(charges(l).slice(0, 5)).toEqual([80, 82.5, 85, 85, 85]);
    expect(l.map((r) => r.consigne.fondement.repriseDouce === true)).toEqual([true, true, true, true, true, false, false, false]);
    // Ensuite, 2 reps gardées ne font plus monter d'office : la double progression, avec son test.
    expect(l.slice(5).map((r) => r.consigne.fondement.parSeance)).toEqual([undefined, undefined, undefined]);
    expect(l[5].consigne.ligne.charge).toBe(85);
  });
  test('un seul échec ne l’arrête pas ; aucun recul imposé (le recul après deux échecs reste celui du débutant en Force)', () => {
    const l = suivre(8, [reussie(), manquee, manquee]);
    expect(l[2].consigne.fondement.repriseDouce).toBe(true);
    expect(l[2].consigne.ligne.charge).toBe(82.5);
    expect(l[3].consigne.fondement.reculApresDeuxEchecs).toBeUndefined();
    expect(l[3].consigne.ligne.charge).toBe(82.5);
  });
  test('répondu après la séance de retour : la suite compte depuis la réponse ; un « Oui » de plus d’un an ne change plus rien', () => {
    expect(charges(suivre(8, [reussie(), reussie()], { depuis: '2026-12-02' }))).toEqual([80, 82.5, 85]);
    expect(suivre(8, [reussie()], { depuis: '2025-10-01' })[1].consigne.fondement.repriseDouce).toBeUndefined();
  });
  test('ni aide ni poids du corps : la règle d’avant', () => {
    const aide = suivre(8, [reussie()], { kg: -30, plus: { equipement: 'machine' } });
    expect(aide[1].consigne.fondement.parSeance).toBeUndefined();
  });
  test('la phrase et le « Pourquoi » disent ce qui se passe, jamais l’absence ni sa durée', () => {
    const l = suivre(8, [reussie()]);
    expect(esp(l[1].libelles.gris)).toBe('Mardi : 80 kg × 8, 8, 8. Un cran de plus : 82,5 kg × 8.');
    const retour = esp(M.pourquoiConsigne(l[0].consigne, 'normal', midi('2026-12-01')).etat);
    expect(retour).toBe('Exercice retrouvé : je pars à 80 % de ta charge de travail, 80 kg × 8, sans rep de plus. Je prends plus bas que ta dernière séance : ' +
      'ta charge remonte ensuite d’un cran à chaque séance réussie, jusqu’à ce que ça ralentisse. En général, la force revient vite.');
    const suite = esp(M.pourquoiConsigne(l[1].consigne, 'normal', midi('2026-12-04')).etat);
    expect(suite).toBe('Tes reps sont faites, et il t’en restait 2 : un cran de plus, 82,5 kg × 8. Ta charge monte comme ça à chaque séance réussie, jusqu’à ce que ça ralentisse.');
    expect([retour, suite].join(' ')).not.toMatch(/absen|coupure|pause|depuis un an|mois/i);
  });
  test('le débutant en Force profite de la même phrase : « pas encore au haut de ta zone » était faux', () => {
    const h = [groupe('a', '2026-11-28', trois(60, 5, 'reste_2'))];
    const k = M.consigneDExercice(h, null, midi('2026-12-01'), { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'lourd', debutant: true,
      prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }), seancesSousConsigne: ['a'] }).consigne;
    expect(esp(M.pourquoiConsigne(k, 'normal', midi('2026-12-01')).etat)).toBe('Tes reps sont faites, et il t’en restait 2 : un cran de plus, 62,5 kg × 5.');
  });
});

describe('le plan : la réserve affichée ne descend pas sous 2, et les invariants tiennent', () => {
  const CAT = { x: { slug: 'x', nom: 'X', equipement: 'machine', charge: 'machine', mesure: 'charge_reps', prim: ['quadriceps'], sec: ['fessiers'], muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], muscles_stabilisateurs: [] } };
  const plan = (r, jour, prudence) => {
    let n = 0;
    const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++n) }), 'x', () => 's' + (++n), { series: 3 });
    const e = { seance: { id: 'S', debut: midi(jour), edition: false, exercices: se.exercices }, consignes: { x: r }, catalogue: CAT, paris: [], suites: {}, reglage: 'normal', objectif: 'muscle', debutant: false, prudence };
    const p = T.planDeSeance(e);
    return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  };
  test('DISCRIMINANT — en Hypertrophie (1 en réserve d’habitude), la reprise en douceur affiche 2 ; après elle, 1', () => {
    const o = { plus: { equipement: 'machine', zone: 'hypertrophie' } };
    const l = suivre(10, [reussie(), reussie()], o), pru = options(o).prudence;
    l.forEach((r, i) => {
      const v = plan(r, plusJours('2026-12-01', 3 * i), pru);
      expect([i, v.erreurs]).toEqual([i, []]);
      expect([i, v.x.reserveAffichee]).toEqual([i, 2]);
    });
    const sans = suivre(10, [reussie(), reussie()], Object.assign({ depuis: null }, o));
    const v = plan(sans[1], '2026-12-04', options(Object.assign({ depuis: null }, o)).prudence);
    expect(v.erreurs).toEqual([]);
    expect(v.x.reserveAffichee).toBe(1);
  });
});

describe('l’écran', () => {
  const PHRASE = 'Je pars plus léger qu’avant, et ta charge monte d’un cran à chaque séance réussie, jusqu’à ce que ça ralentisse. Ton niveau ne change pas.';
  const f = (nom) => APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
  // La carte de l'accueil, sa réponse et « Annuler », sur le vrai code de l'app ; `ecrits` : ce qui part par la file du profil.
  function accueil(o) {
    const noeud = document.createElement('div'), ecrits = [];
    const ctx = { Profil, Moteur: M, Modele: window.THModele, Rendu, console, Equilibres: { carteDeLAccueil: () => null }, Date,
      seance: o.seance || null, profil: o.profil, niveauSeancesCompletes: o.complet !== false, niveauProfilLu: true, faitEquilibre: null, garde: { active: false },
      faits: { debutsDesSeances: () => o.debuts }, corpus: () => ({}), $: () => noeud, jourDuJour: () => M.jourCivil(new Date()),
      reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, pisteDuJour: () => null, equilibres: () => null, contexteDeLAccueil: () => ({}),
      afficherParcours() {}, pasMaintenantEquilibre() {}, texteErreur: String,
      poserProfil: async (champs) => { ctx.profil = Object.assign({}, ctx.profil, champs); ecrits.push(champs); } };
    ctx.repeindreLesEquilibres = () => ctx.rendreCoachDeLAccueil();
    vm.createContext(ctx);
    vm.runInContext(APP.match(/^  var ACCUEIL_DE_LA_REPRISE = [\s\S]*?^  };/m)[0] + ['noterLaReponse', 'repriseDuJour', 'repondreALaReprise', 'rendreCoachDeLAccueil'].map(f).join('\n'), ctx);
    ctx.rendreCoachDeLAccueil();
    return { noeud, ecrits, ctx };
  }
  const debuts = [new Date(Date.now() - 500 * 864e5).toISOString()];
  test('la carte : le titre, la phrase, deux gestes ; ni la durée ni l’existence de l’absence', () => {
    const { noeud } = accueil({ profil: { cartes_semaine: {} }, debuts });
    expect(noeud.querySelector('.avis-nom').textContent).toBe('On repart en douceur ?');
    expect(noeud.querySelector('.coach-fait').textContent).toBe(PHRASE);
    expect([...noeud.querySelectorAll('.eq-actions button')].map((b) => b.textContent)).toEqual(['Oui', 'Non, comme d’habitude']);
    expect(noeud.textContent).not.toMatch(/absen|coupure|pause|longtemps|\bans?\b|mois/i);
  });
  test('« Oui » et « Non » s’écrivent datés dans `cartes_semaine`, à côté des autres réponses ; « Annuler » les retire', async () => {
    const jour = M.jourCivil(new Date());
    for (const [i, r, dit] of [[0, 'oui', 'Noté : on repart en douceur.'], [1, 'non', 'Noté : on repart comme d’habitude.']]) {
      const { noeud, ecrits, ctx } = accueil({ profil: { cartes_semaine: { autre: { r: 'oui', le: '2025-01-01' } } }, debuts });
      noeud.querySelectorAll('.eq-actions button')[i].click();
      await Promise.resolve();
      expect(ecrits).toEqual([{ cartes_semaine: { autre: { r: 'oui', le: '2025-01-01' }, reprise_douce: { r, le: jour } } }]);
      expect(noeud.textContent).toContain(dit);
      noeud.querySelector('[data-annuler-equilibre]').click();
      await new Promise((ok) => setTimeout(ok, 0));
      expect(ctx.profil.cartes_semaine).toEqual({ autre: { r: 'oui', le: '2025-01-01' } });
      expect(noeud.querySelector('.avis-nom').textContent).toBe('On repart en douceur ?');
    }
  });
  test('jamais en séance, jamais sur une liste de séances incomplète, jamais sans coupure', () => {
    expect(accueil({ profil: {}, debuts, seance: { id: 'S' } }).noeud.hidden).toBe(true);
    expect(accueil({ profil: {}, debuts, complet: false }).noeud.hidden).toBe(true);
    expect(accueil({ profil: {}, debuts: [new Date(Date.now() - 5 * 864e5).toISOString()] }).noeud.hidden).toBe(true);
  });
  test('sans historique — sous « Ta charge habituelle ? », une ligne, les 28 premiers jours seulement', () => {
    const jour = (n) => new Date(Date.now() - n * 864e5).toISOString();
    expect(M.sansHistorique([], new Date())).toBe(true);
    expect(M.sansHistorique([jour(27), jour(3)], new Date())).toBe(true);
    expect(M.sansHistorique([jour(28), jour(3)], new Date())).toBe(false);
    const carte = (debutsCarte) => {
      const ctx = { Modele: window.THModele, Moteur: M, Date, faits: { debutsDesSeances: () => debutsCarte }, corpus: () => ({}), carteEnAttente: () => false,
        planDeLExercice: () => ({ slug: 'x', calage: { demandeHabituelle: true, saisieEnLigne: true, libelles: { question: 'Ta charge habituelle ?', pour: 'Pour 8 reps environ', passer: 'Je ne sais pas' } } }) };
      vm.createContext(ctx);
      vm.runInContext(f('habituelleDe'), ctx);
      return ctx.habituelleDe(0);
    };
    expect(carte([]).reprise).toBe('Tu reprends après une longue pause ? Prends nettement moins qu’avant : je m’ajuste à ce que tu fais.');
    expect(carte([jour(40)]).reprise).toBeNull();
    const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(RENDU).toMatch(/if \(hab\.reprise\) b\.appendChild\(el\('div', 'consigne-dit habituelle-pour habituelle-reprise', hab\.reprise\)\);/);
  });
});
