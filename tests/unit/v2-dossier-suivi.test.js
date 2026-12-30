/**
 * Le dossier que le coach suit (26/12/2026, specs/deltas/2026-12-26-le-coach-suit-un-dossier.md) : une réponse à « quel est ton programme ? », lue par l'accueil et par le coach.
 */
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const Moteur = require('../../v2/js/moteur.js');
const Profil = require('../../v2/js/profil.js');
const Routines = require('../../v2/js/routines.js');
const { bac } = require('./aide-bac-app.js');
const Rendu = window.THRendu;

const R = (id, dossier, rang, plus) => Object.assign({ id, nom: id, dossier, rang, exercices: [] }, plus);
const LISTE = [R('f1', 'Force', 1), R('f2', 'Force', 2), R('n1', 'Neuf', 3), R('n2', 'Neuf', 4), R('x', null, 5), R('c', 'Cardio', 6)];
// 2026-12-01 est un mardi ; le lundi qui suit est le 7.
const jour = (j, h) => new Date(2026, 11, j, h || 18).toISOString();
const S = (routine_id, j, plus) => Object.assign({ routine_id, debut: jour(j), statut: 'terminee' }, plus);
const CREE = { dossier: 'Neuf', quand: jour(1) };
const suivi = (seances, choix, plus) => Routines.dossierSuivi(Object.assign({ routines: LISTE, seances, choix: choix || [CREE], maintenant: new Date(2026, 11, 20, 12), muet: false }, plus));
const dit = (s) => [s.dossier, s.choisi, s.question && s.question.autre];

describe('le choix tient, une séance ne le change pas', () => {
  test('programme créé hier, jamais commencé : c’est lui', () => {
    const s = suivi([S('f1', 1)]);
    expect(dit(s)).toEqual(['Neuf', true, null]);
    expect(s.routines.map((r) => r.id)).toEqual(['n1', 'n2']);
  });
  test('la semaine du choix se finit ailleurs : rien ; une seule séance ensuite : rien ; deux de suite : la question', () => {
    expect(dit(suivi([S('f1', 3), S('f2', 5)]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('f1', 5), S('f2', 8)]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('f1', 7), S('f2', 9)]))).toEqual(['Neuf', true, 'Force']);
  });
  test('l’ordre des séances reçues ne compte pas ; la séance ouverte non plus', () => {
    expect(dit(suivi([S('f2', 9), S('f1', 7)]))).toEqual(['Neuf', true, 'Force']);
    expect(dit(suivi([S('f1', 7), S('f2', 9, { statut: 'en_cours' })]))).toEqual(['Neuf', true, null]);
  });
  test('une séance du dossier suivi, refaite : la question part d’elle-même', () => {
    expect(dit(suivi([S('f1', 7), S('f2', 9), S('n1', 10)]))).toEqual(['Neuf', true, null]);
  });
  test('deux séances de deux autres dossiers, ou il y a plus de quatre semaines : pas de question', () => {
    expect(dit(suivi([S('f1', 7), S('c', 9)]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('f1', 7), S('f2', 9)], null, { maintenant: new Date(2027, 0, 20) }))).toEqual(['Neuf', true, null]);
  });
  test('une séance copiée « à la place de » compte pour son dossier ; une séance libre pour aucun', () => {
    const copie = (id, j) => S(null, j, { gestes: [{ geste: 'a_la_place', routine: id }] });
    expect(dit(suivi([copie('f1', 7), S(null, 8), copie('f2', 9)]))).toEqual(['Neuf', true, 'Force']);
  });
});

describe('le dernier choix gagne', () => {
  test('programme, cycle, réponse : le plus récent ; un dossier disparu rend le choix d’avant', () => {
    const choix = [CREE, { dossier: 'Force', quand: jour(9) }, { dossier: 'Cardio', quand: jour(4) }];
    expect(suivi([], choix).dossier).toBe('Force');
    expect(suivi([], choix, { routines: LISTE.filter((r) => r.dossier !== 'Force') }).dossier).toBe('Cardio');
    expect(suivi([], choix, { routines: LISTE.map((r) => (r.dossier === 'Force' ? Object.assign({}, r, { archivee_a: jour(10) }) : r)) }).dossier).toBe('Cardio');
  });
  test('aucun choix, ou « Juste un carnet » : la dernière séance ; sans séance, le programme créé ; sinon rien', () => {
    expect(dit(suivi([S('n1', 3), S('f1', 8)], []))).toEqual(['Force', false, null]);
    expect(dit(suivi([S('f1', 7), S('f2', 9)], null, { muet: true }))).toEqual(['Force', false, null]);
    expect(dit(suivi([], null, { muet: true }))).toEqual(['Neuf', true, null]);
    expect(suivi([], [])).toEqual({ dossier: null, routines: null, choisi: false, question: null });
  });
});

describe('après la réponse', () => {
  const REPONSE = { dossier: 'Neuf', autres: ['Force'], quand: jour(9, 20) };
  test('« Neuf » : le même dossier ne redemande pas, sauf quatre semaines sans aucune séance de « Neuf »', () => {
    const force = [S('f1', 14), S('f2', 16), S('f1', 40), S('f2', 42)];
    expect(dit(suivi(force.slice(0, 2), [CREE, REPONSE]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi(force, [CREE, REPONSE], { maintenant: new Date(2027, 0, 12) }))).toEqual(['Neuf', true, 'Force']);
    expect(dit(suivi(force.concat(S('n1', 30)), [CREE, REPONSE], { maintenant: new Date(2027, 0, 12) }))).toEqual(['Neuf', true, null]);
  });
  test('un troisième dossier, lui, se demande', () => {
    expect(dit(suivi([S('c', 14), S('c', 16)], [CREE, REPONSE]))).toEqual(['Neuf', true, 'Cardio']);
  });
  test('garder « Neuf » deux fois retient les deux dossiers laissés ; en changer repart du seul qu’on quitte', () => {
    const q = suivi([S('c', 14), S('c', 16)], [CREE, REPONSE]).question;
    expect(Routines.dossiersLaisses(q, 'Neuf')).toEqual(['Force', 'Cardio']);
    expect(Routines.dossiersLaisses(q, 'Cardio')).toEqual(['Neuf']);
    const deux = Object.assign({}, REPONSE, { autres: ['Force', 'Cardio'] });
    expect(dit(suivi([S('f1', 14), S('f2', 16)], [CREE, deux]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('c', 14), S('c', 16)], [CREE, deux]))).toEqual(['Neuf', true, null]);
  });
  test('programme laissé depuis quatre semaines pour deux dossiers en alternance : le coach demande, pour le dernier fait', () => {
    const tard = { maintenant: new Date(2027, 0, 12) };
    expect(dit(suivi([S('n1', 2), S('f1', 40), S('c', 42)], null, tard))).toEqual(['Neuf', true, 'Cardio']);
    expect(dit(suivi([S('n1', 30), S('f1', 40), S('c', 42)], null, tard))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('n1', 2), S('c', 42)], null, tard))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('n1', 2), S('f1', 40), S('x', 42)], null, tard))).toEqual([null, false, null]);
  });
  test('« Sans dossier » ne se demande jamais ; le programme laissé depuis quatre semaines, la dernière séance décide', () => {
    expect(dit(suivi([S('x', 14), S('x', 16)]))).toEqual(['Neuf', true, null]);
    expect(dit(suivi([S('x', 40), S('x', 42)], null, { maintenant: new Date(2027, 0, 12) }))).toEqual([null, false, null]);
  });
  test('un dossier renommé garde sa réponse', () => {
    expect(Routines.reponseRenommee(REPONSE, 'Force', 'Hiver')).toEqual(Object.assign({}, REPONSE, { autres: ['Hiver'] }));
    expect(Routines.reponseRenommee(REPONSE, 'Neuf', 'Hiver').dossier).toBe('Hiver');
    expect(Routines.reponseRenommee(REPONSE, 'Cardio', 'Hiver')).toBe(REPONSE);
    expect(Routines.reponseRenommee(undefined, 'Cardio', 'Hiver')).toBe(undefined);
  });
});

describe('l’accueil et le coach lisent la même réponse (le code de l’app)', () => {
  const il = (j) => new Date(Date.now() - j * 864e5).toISOString();
  function app(plus) {
    const o = Object.assign({ Object, Array, Date, Moteur, Profil, Routines, Deraille: { etatDepuisLignes: () => null, routineDuJour: () => null }, routineDeLaQuestion: () => null,
      AutreSport: require('../../v2/js/autre-sport.js'), catalogueIndexe: () => ({}),
      Modele: window.THModele, routines: LISTE, profil: { programme_construit_dossier: 'Neuf', programme_construit_le: il(20), cartes_semaine: {} }, local: { seances: [], blocs: [] },
      faits: { seancesDEntrainement: (c) => c.seances, seancesTenues: (c) => c.seances, signaturesDesSeances: () => [] }, corpus: () => o.local,
      premiereLecture: () => false, niveauSeancesCompletes: true, etatRoutines: { code: 'ok' }, seance: null, jourDuJour: () => Moteur.jourCivil(new Date()) }, plus);
    return Object.assign(o, bac(o, ['reponsesDesCartes', 'dossierSuivi', 'questionDuDossier', 'choixDuDossier', 'dossierSuiviMontre', 'routinesDuProgramme', 'marquesDuDebutDeSemaine', 'laSeanceDuJour', 'sportDeLaPersonne']));
  }
  const s = (id, j) => ({ routine_id: id, debut: il(j), statut: 'terminee' });
  test('programme neuf jamais fait : l’accueil propose sa première séance, le coach règle ce programme-là', () => {
    const a = app({ local: { seances: [s('f1', 21)], blocs: [] } });
    expect(a.laSeanceDuJour(new Date()).routine.id).toBe('n1');
    expect(a.routinesDuProgramme().routines.map((r) => r.id)).toEqual(['n1', 'n2']);
    expect(a.routinesDuProgramme().coach).toBe(true);
  });
  test('la question ouverte ne change rien ; la réponse « Force » change les deux d’un coup, à la suite de sa dernière séance', () => {
    const a = app({ local: { seances: [s('f2', 4), s('f1', 2)], blocs: [] } });
    expect(a.questionDuDossier()).toEqual({ dossier: 'Neuf', autre: 'Force', ecartes: [] });
    expect(a.laSeanceDuJour(new Date()).routine.id).toBe('n1');
    a.profil.cartes_semaine = { dossier_suivi: a.choixDuDossier('Force', ['Neuf']) };
    expect(a.questionDuDossier()).toBeNull();
    expect(a.laSeanceDuJour(new Date()).routine.id).toBe('f2');
    expect(a.routinesDuProgramme()).toEqual({ routines: LISTE.slice(0, 2), coach: false });
    expect(a.dossierSuiviMontre()).toBe('Force');
  });
  test('un cycle lancé sur un autre dossier est un choix', () => {
    expect(app({ local: { seances: [], blocs: [{ dossier: 'Force', created_at: il(3), statut: 'en_cours' }] } }).laSeanceDuJour(new Date()).routine.id).toBe('f1');
  });
  test('pas de question avant que tout l’historique soit lu ; rien de montré en carnet ni avec un seul dossier', () => {
    const local = { seances: [s('f2', 4), s('f1', 2)], blocs: [] };
    expect(app({ local, niveauSeancesCompletes: false }).questionDuDossier()).toBeNull();
    expect(app({ local, profil: { intention: 'entretien', programme_construit_dossier: 'Neuf', cartes_semaine: {} } }).dossierSuiviMontre()).toBeNull();
    expect(app({ routines: LISTE.slice(2, 5) }).dossierSuiviMontre()).toBeNull();
  });
});

describe('à l’écran', () => {
  test('la carte : la question, ce qu’elle règle, deux boutons de même poids, aucun refus', () => {
    const c = document.createElement('div'), touches = [], m = Routines.carteDuDossier({ dossier: 'Mon programme', autre: 'Force' });
    Rendu.rendreCoachDeLAccueil(c, { accueil: { tete: 'Le coach te demande', fait: m.fait, precision: m.note, detail: [], autres: 0,
      carte: { cle: Routines.CARTE_DU_DOSSIER, egales: true, sansRefus: true, propositions: [{ type: 'a', libelle: 'Force' }, { type: 'b', libelle: 'Mon programme' }] } },
      surProposition: (x, p) => touches.push(p.type) });
    expect(c.querySelector('.coach-fait').textContent).toBe('Tu fais «\u00a0Force\u00a0» en ce moment, et le coach suit «\u00a0Mon programme\u00a0». Lequel doit-il suivre\u00a0?');
    expect(c.querySelector('.reco-note')).toBeNull();
    const b = [...c.querySelectorAll('.eq-actions button')];
    expect(b.map((x) => [x.textContent, x.className])).toEqual([['Force', 'oui'], ['Mon programme', 'oui']]);
    b.forEach((x) => x.click());
    expect(touches).toEqual(['a', 'b']);
  });
  test('Programme : « Suivi par le coach » à côté du bon nom, avec ou sans cycle', () => {
    const compte = (vue) => { const c = document.createElement('div');
      Rendu.rendreListeRoutines(c, LISTE.slice(0, 4), Object.assign({ replies: {}, catalogue: [], temps: () => null }, vue));
      return [...c.querySelectorAll('.dossier-ligne')].map((l) => (l.querySelector('.dossier-compte,.dossier-suivi') || {}).textContent); };
    expect(compte({ suivi: 'Force' })).toEqual(['Suivi par le coach · 2', '2']);
    expect(compte({ suivi: null })).toEqual(['2', '2']);
    expect(compte({ suivi: 'Force', programme: (d) => (d === 'Force' ? { badge: 'Bloc Mix' } : null) })).toEqual(['Suivi par le coach', '2']);
  });
});
