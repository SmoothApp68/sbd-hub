/**
 * La fiche d'une routine, en lecture, et Programme pendant une séance (23/12/2026,
 * specs/deltas/2026-12-23-fiche-de-routine.md).
 */
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const S = require('../../v2/js/seance.js');
const Routeur = require('../../v2/js/routeur.js');
const { bac } = require('./aide-bac-app.js');
const Rendu = window.THRendu;

const t = (n, valide) => Array.from({ length: n }, (_, i) => ({ id: 's' + i, type_serie: 'travail', charge_kg: 100, reps: 8,
  validee_a: i < (valide || 0) ? '2026-12-23T10:00:00Z' : null }));
const chauffe = () => ({ type_serie: 'echauffement', charge_kg: 40, reps: 5 });
const ligne = (id, slug, rang, n) => ({ id, exercise_slug: slug, rang, repos_cible_s: 120, series: [chauffe()].concat(t(n)) });
const ROUTINE = () => ({ id: 'r1', nom: 'Bas A', exercices: [ligne('l3', 'mollets', 3, 3), ligne('l1', 'squat', 1, 4), ligne('l2', 'presse', 2, 3)] });
const exo = (slug, id, n, faites) => ({ exercise_slug: slug, routine_exercise_id: id, series: [chauffe()].concat(t(n, faites)) });
const face = (exercices, plus) => S.routineEtSeance(Object.assign({ routine_id: 'r1', exercices, gestes: [] }, plus), ROUTINE());
const resume = (f) => f.lignes.map((x) => [x.ligne.exercise_slug, x.prevues, x.series, x.suite, x.entier, x.retire]);
const COMPLETE = () => [exo('squat', 'l1', 4, 2), exo('presse', 'l2', 3), exo('mollets', 'l3', 3)];

describe('la routine face à la séance : des faits, dans l’ordre de la routine', () => {
  test('séance fidèle : aucun écart, les chauffes ne comptent pas', () => {
    const f = face(COMPLETE());
    expect(resume(f)).toEqual([['squat', 4, 4, null, false, false], ['presse', 3, 3, null, false, false], ['mollets', 3, 3, null, false, false]]);
    expect(f.enPlus).toEqual([]);
    expect(f.lignes[0].faites).toBe(2);
  });
  test('sans séance (la fiche ouverte depuis Programme) : les lignes de la routine, sans planter', () => {
    expect(S.routineEtSeance(null, ROUTINE()).lignes.map((x) => x.ligne.id)).toEqual(['l1', 'l2', 'l3']);
  });
  test('remplacé d’emblée : la suite prend toute la place, et n’est pas « en plus »', () => {
    const f = face([COMPLETE()[0], exo('hack-squat', null, 3), COMPLETE()[2]], { gestes: [{ geste: 'remplacement', slug: 'presse', vers: 'hack-squat' }] });
    expect(resume(f)[1]).toEqual(['presse', 3, 3, 'hack-squat', true, false]);
    expect(f.enPlus).toEqual([]);
  });
  test('remplacé en cours de route : les séries des deux s’additionnent', () => {
    const f = face([COMPLETE()[0], exo('presse', 'l2', 1, 1), exo('hack-squat', null, 2), COMPLETE()[2]],
      { gestes: [{ geste: 'remplacement', slug: 'presse', vers: 'hack-squat' }] });
    expect(resume(f)[1]).toEqual(['presse', 3, 3, 'hack-squat', false, false]);
    expect(f.lignes[1].faites).toBe(1);
  });
  test('retiré, raccourci, ajouté', () => {
    const f = face([exo('squat', 'l1', 2), exo('presse', 'l2', 3), exo('curl', null, 2)]);
    expect(resume(f)[0]).toEqual(['squat', 4, 2, null, false, false]);
    expect(resume(f)[2]).toEqual(['mollets', 3, 0, null, false, true]);
    expect(f.enPlus).toEqual([{ slug: 'curl', series: 2, faites: 0 }]);
  });
  test('rien n’est écrit dans la séance ni dans la routine', () => {
    const s = { routine_id: 'r1', exercices: COMPLETE(), gestes: [] }, r = ROUTINE(), avant = JSON.stringify([s, r]);
    S.routineEtSeance(s, r);
    expect(JSON.stringify([s, r])).toBe(avant);
  });
});

describe('la fiche', () => {
  const boutons = (c) => Array.from(c.querySelectorAll('button'));
  const vue = (plus) => Object.assign({ nom: 'Bas A', apercu: { exercices: 1, series: 4 }, temps: null, enPlus: [],
    lignes: [{ nom: 'Squat', superset: null, series: t(4), repos: 120, derniere: null, jour: null }] }, plus);
  const dessiner = (v) => { const c = document.createElement('div'); Rendu.rendreFicheRoutine(c, v); return c; };
  test('depuis Programme : Démarrer, Modifier, J’ai peu de temps, chacun son geste', () => {
    const appels = [];
    const c = dessiner(vue({ surDemarrer: () => appels.push('d'), surModifier: () => appels.push('m'), surPeuDeTemps: () => appels.push('p') }));
    expect(boutons(c).map((b) => b.textContent)).toEqual(['Démarrer', 'Modifier', 'J’ai peu de temps']);
    boutons(c).forEach((b) => b.click());
    expect(appels).toEqual(['d', 'm', 'p']);
  });
  test('30/12/2026 — le nom ouvre la page de l’exercice, l’image montre le geste ; en séance le nom seul', () => {
    const appels = [], exo = { slug: 'squat_barre', nom: 'Squat', muscles_primaires: ['quadriceps'] };
    const lignes = [Object.assign(vue().lignes[0], { exo })];
    const c = dessiner(vue({ lignes, surExercice: (s) => appels.push('page ' + s), voir: { sexe: 'homme', image: () => '/vignettes/squat_barre.webp', surVoir: (e) => appels.push('geste ' + e.slug) } }));
    c.querySelector('button.fiche-exo').click();
    c.querySelector('.fiche-ligne > .geste-vignette').click();
    expect(appels).toEqual(['page squat_barre', 'geste squat_barre']);
    const enSeance = dessiner(vue({ lignes, surExercice: () => {}, voir: null }));
    expect(enSeance.querySelector('.geste-vignette')).toBeNull();
    expect(enSeance.querySelector('button.fiche-exo').textContent).toBe('Squat');
    // Un exercice absent du catalogue n'a pas de page : son nom reste un texte.
    expect(boutons(dessiner(vue({ surExercice: () => {} })))).toEqual([]);
  });
  test('en séance : aucun bouton, l’avancement et l’écart du jour', () => {
    const jour = { prevues: 4, series: 3, faites: 1, suite: null, entier: false, retire: false };
    const c = dessiner(vue({ telleQuePrevue: true, lignes: [Object.assign(vue().lignes[0], { jour })] }));
    expect(boutons(c)).toEqual([]);
    expect(c.querySelector('.fiche-eti').textContent).toBe('La routine, telle que prévue');
    expect(c.querySelector('.fiche-etat').textContent).toBe('1/3');
    expect(c.querySelector('.fiche-ecart').textContent).toBe('Aujourd’hui : 3 séries au lieu de 4');
    // 23/12/2026 — avant de démarrer, le jour d'une reprise : la même phrase, sans avancement ; rien quand la ligne garde tout.
    const avantDe = (prevision) => { const d = document.createElement('div');
      Rendu.rendreFicheRoutine(d, vue({ lignes: [{ nom: 'Squat', superset: null, series: t(4), repos: 120, derniere: null, jour: null, prevision }] }));
      return [(d.querySelector('.fiche-ecart') || {}).textContent, !!d.querySelector('.fiche-etat')]; };
    expect(avantDe({ series: 2, prevues: 4 })).toEqual(['Aujourd’hui : 2 séries au lieu de 4', false]);
    expect([avantDe({ series: 1, prevues: 1 }), avantDe(null)]).toEqual([[undefined, false], [undefined, false]]);
  });
  test('les mots de l’écart : à la place, prend la suite, retiré ; rien quand la séance suit la routine', () => {
    const dit = (j) => { const e = dessiner(vue({ lignes: [Object.assign(vue().lignes[0], { jour: Object.assign({ prevues: 4, series: 4, faites: 0 }, j) })] }))
      .querySelector('.fiche-ecart'); return e && e.textContent; };
    expect(dit({ suite: 'Presse', entier: true })).toBe('Aujourd’hui : Presse à la place');
    expect(dit({ suite: 'Presse', entier: false })).toBe('Aujourd’hui : Presse prend la suite');
    expect(dit({ retire: true, series: 0 })).toBe('Retiré aujourd’hui');
    expect(dit({})).toBe(null);
  });
});

// 24/12/2026 — ce qui était en boutons permanents se range : le « ＋ » de l'en-tête, le « ⋯ » du dossier.
describe('Programme : le « ＋ » et le menu du dossier', () => {
  const Moteur = require('../../v2/js/moteur.js'), Profil = require('../../v2/js/profil.js');
  function ouvrir(nom, arg, vrais) {
    document.body.innerHTML = '<div id="feuille-seance"><div id="feuille-contenu"></div></div>';
    const gestes = [], note = (x) => () => { gestes.push(x); };
    bac(Object.assign({ Object, Rendu, Moteur, Profil, Routines: require('../../v2/js/routines.js'), $: (id) => document.getElementById(id), routines: [], profil: {},
      local: { exercices: [], seances: [] }, fermerVoile: note('ferme'), ouvrirVoile: () => {}, ouvrirRoutine: (id) => gestes.push('routine ' + id), ouvrirActivite: note('activité'),
      ouvrirSeancesQuiReviennent: note('retrouver'), ouvrirReorganisation: note('ranger'), ouvrirProgramme: (d, x) => gestes.push('programme ' + d + ' ' + x),
      ouvrirRenommerDossier: (d) => gestes.push('nom ' + d), blocEnMonteeDuDossier: () => null, ouvrirEffortDuBloc: (d) => gestes.push('effort ' + d), programmeDuDossier: () => ({}), dossierSuiviMontre: () => null, ligneFormatDeSemaine: () => null }, vrais), [nom])[nom](arg);
    const boutons = [...document.querySelectorAll('.feuille-menu button')];
    return { textes: boutons.map((b) => b.textContent), gestes, toucher: (t) => boutons.filter((b) => b.textContent === t)[0].click() };
  }
  const deux = [Object.assign(ROUTINE(), { id: 'a', nom: 'A' }), Object.assign(ROUTINE(), { id: 'b', nom: 'B' })];
  test('« ＋ » : tout ce qui s’ajoute, puis ranger ; chaque geste ferme la feuille d’abord', () => {
    const f = ouvrir('ouvrirAjouterAuProgramme', undefined, { routines: deux, local: { seances: [{ id: 's' }] } });
    expect(f.textes).toEqual(['Nouvelle routine', 'Ajouter une activité', 'Retrouver mes séances qui reviennent', 'Ranger mes routines']);
    f.textes.forEach(f.toucher);
    expect(f.gestes).toEqual(['ferme', 'routine null', 'ferme', 'activité', 'ferme', 'retrouver', 'ferme', 'ranger']);
  });
  test('« ＋ » sans séance faite ni deuxième routine : rien à retrouver, rien à ranger', () => {
    expect(ouvrir('ouvrirAjouterAuProgramme', undefined, { routines: deux.slice(1) }).textes).toEqual(['Nouvelle routine', 'Ajouter une activité']);
  });
  test('« ⋯ » d’un dossier sans cycle : en faire un programme ; avec un cycle ou en carnet : son nom seulement', () => {
    const f = ouvrir('ouvrirMenuDossier', 'Sèche', { programmeDuDossier: () => ({ creer: true }) });
    expect(f.textes).toEqual(['Faire de ce dossier un programme', 'Renommer le dossier', 'Annuler']);
    f.textes.forEach(f.toucher);
    expect(f.gestes).toEqual(['programme Sèche null', 'nom Sèche', 'ferme']);
    expect(ouvrir('ouvrirMenuDossier', 'Sèche', { programmeDuDossier: () => ({ badge: 'Bloc Mix' }) }).textes).toEqual(['Renommer le dossier', 'Annuler']);
    expect(ouvrir('ouvrirMenuDossier', 'Sèche', {}).textes).toEqual(['Renommer le dossier', 'Annuler']);
  });
  test('« Demander au coach de suivre ce dossier » : sur l’autre dossier seulement ; le dossier suivi le dit, sans rien à toucher', () => {
    const plusieurs = { dossierSuiviMontre: () => 'Sèche', routinesDuDossier: () => [ROUTINE()], suivreLeDossierDuMenu: null };
    const f = ouvrir('ouvrirMenuDossier', 'Force', Object.assign({}, plusieurs, { suivreLeDossierDuMenu: (d) => document.body.setAttribute('data-suivi', d) }));
    expect(f.textes).toEqual(['Demander au coach de suivre ce dossier', 'Renommer le dossier', 'Annuler']);
    f.toucher('Demander au coach de suivre ce dossier');
    expect(document.body.getAttribute('data-suivi')).toBe('Force');
    expect(ouvrir('ouvrirMenuDossier', 'Sèche', plusieurs).textes).toEqual(['Renommer le dossier', 'Annuler']);
    expect(document.querySelector('#feuille-contenu .pc-note').textContent).toBe('Le coach suit ce dossier.');
    expect(ouvrir('ouvrirMenuDossier', 'Vide', Object.assign({}, plusieurs, { routinesDuDossier: () => [] })).textes).toEqual(['Renommer le dossier', 'Annuler']);
  });
  test('« Effort du bloc » : seulement tant que la montée du bloc en cours n’est pas finie', () => {
    const f = ouvrir('ouvrirMenuDossier', 'Force', { blocEnMonteeDuDossier: () => ({ id: 'b1' }) });
    expect(f.textes).toEqual(['Effort du bloc', 'Renommer le dossier', 'Annuler']);
    f.toucher('Effort du bloc');
    expect(f.gestes).toEqual(['effort Force']);
  });
  test('« Format de la semaine » : seulement sur le dossier que le coach a construit, et c’est la ligne du Profil', () => {
    const faits = [], vrais = { profil: { programme_construit_dossier: 'Mon programme' }, ligneFormatDeSemaine: () => ({ libelle: 'Format de la semaine', surChoix: () => faits.push('format') }) };
    const f = ouvrir('ouvrirMenuDossier', 'Mon programme', vrais);
    expect(f.textes).toEqual(['Format de la semaine', 'Renommer le dossier', 'Annuler']);
    f.toucher('Format de la semaine');
    expect(f.gestes).toEqual(['ferme']);          // la feuille du format refuse de s'ouvrir par-dessus une autre
    expect(faits).toEqual(['format']);
    expect(ouvrir('ouvrirMenuDossier', 'Sèche', vrais).textes).toEqual(['Renommer le dossier', 'Annuler']);
  });
});

describe('Programme pendant une séance se consulte', () => {
  function saisie(seance, adresse) {
    document.body.innerHTML = '<section id="vue-saisie"><button id="btn-ajouter-programme"></button><div id="liste-routines"></div></section>';
    const appels = [];
    bac({ Object, racine: { location: { pathname: adresse || '/saisie' } }, rendreSeance: () => appels.push('seance'), seance, routines: [ROUTINE()], Routeur, etatRoutines: { code: 'ok' }, Rendu, doc: document, Routines: require('../../v2/js/routines.js'),
      $: (id) => document.getElementById(id), modeModifier: false, ecranCourant: 'saisie', local: { exercices: [], seances: [] }, dossiersReplies: {},
      tempsDeLaRoutine: () => null, nomsDeLaRoutine: () => 'Squat · Presse', rendreSeanceAReprendre: () => appels.push('reprendre'),
      rendreCartesDeProgramme: () => appels.push('cartes'), ouvrirFicheRoutine: (id) => appels.push('fiche ' + id), dossiersDeProgramme: () => [],
      routinesDuDossier: () => [], programmeDuDossier: () => null, laSeanceDAujourdhui: () => null, demarrerRoutineParId: () => {},
      departSansSeance: () => null
    }, ['rendreSaisie']).rendreSaisie();
    return { appels, cible: document.getElementById('liste-routines'), vue: document.getElementById('vue-saisie') };
  }
  test('séance ouverte : les routines sans « Démarrer », ni carte ; toucher une routine ouvre sa fiche', () => {
    const { appels, cible, vue } = saisie({ id: 's', exercices: [] });
    expect(vue.classList.contains('consultation')).toBe(true);
    expect(cible.querySelector('.demarrer')).toBe(null);
    expect(cible.querySelector('.routine-noms').textContent).toBe('Squat · Presse');
    cible.querySelector('.routine').click();
    expect(appels).toEqual(['reprendre', 'fiche r1']);
  });
  test('sans séance : « Démarrer » et les cartes ; toucher une routine ouvre aussi sa fiche, plus l’éditeur', () => {
    const { appels, cible, vue } = saisie(null);
    expect(vue.classList.contains('consultation')).toBe(false);
    expect(cible.querySelector('.demarrer')).not.toBe(null);
    cible.querySelector('.routine').click();
    expect(appels).toEqual(['reprendre', 'cartes', 'fiche r1']);
  });
  test('à l’adresse de la séance, un rendu de Programme venu d’une lecture ou d’une écriture la redessine, il n’en fait pas sortir', () => {
    expect(saisie({ id: 's', exercices: [] }, '/en-cours').appels).toEqual(['seance']);
    expect(saisie(null, '/en-cours').appels).toEqual(['reprendre', 'cartes']);
  });
  test('la séance a son adresse, sous l’onglet Programme', () => {
    expect(Routeur.EN_COURS).toBe('en-cours');
    expect(Routeur.ongletDe(Routeur.EN_COURS)).toBe(Routeur.SAISIE);
  });
});
