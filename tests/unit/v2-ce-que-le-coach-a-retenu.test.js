/** @jest-environment jsdom */
// 26/12/2026 — « CE QUE LE COACH A RETENU » (v2-atelier/specs/deltas/2026-12-26-ce-que-le-coach-a-retenu.md) : l'arrêt d'une carte refusée 4 fois, la page, « Effacer », « Annuler ».
['modele', 'palier', 'semaine', 'moteur', 'profil', 'seance', 'poids', 'faits', 'routines', 'generateur', 'equilibres', 'retenu', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const E = window.THEquilibres, R = window.THRetenu, F = window.THFaits, S = window.THSeance;

const ctx = (pour, refait) => ({ profilDesRefus: pour || 'muscle|salle', programmeRefaitLe: refait || null });
const refuser = (cartes, cle, jours, e) => jours.reduce((c, j) => Object.assign({}, c, { [cle]: E.reponse(c, cle, 'non', j, e || ctx()) }), cartes);
const JOURS = ['2026-01-05', '2026-04-05', '2026-08-05', '2026-12-05'];

describe('une carte refusée 4 fois sans un « oui » s’arrête', () => {
  const arretees = (cartes, e) => E.cartesArretees(Object.assign({ cartes }, e || ctx()));
  test('DISCRIMINANT — 3 refus : elle reviendra ; 4 : arrêtée ; un « oui » entre deux recommence le compte', () => {
    expect(arretees(refuser({}, 'jours', JOURS.slice(1)))).toEqual([]);
    const quatre = refuser({}, 'jours', JOURS);
    expect(arretees(quatre)).toEqual(['jours']);
    const c = refuser({}, 'jours', JOURS.slice(0, 2));
    c.jours = E.reponse(c, 'jours', 'oui', '2026-06-01', ctx());
    expect(arretees(refuser(c, 'jours', JOURS.slice(2)))).toEqual([]);
  });
  test('le but, le matériel ou le programme changé : les refus d’avant ne valent plus, le compte repart', () => {
    const c = refuser({}, 'jours', JOURS);
    expect(arretees(c, ctx('force|salle'))).toEqual([]);
    expect(arretees(c, ctx(null, '2026-12-10'))).toEqual([]);
    expect(E.reponse(c, 'jours', 'non', '2026-12-20', ctx('force|salle')).refus).toBe(1);
    expect(E.reponse(c, 'jours', 'non', '2026-12-20', ctx(null, '2026-12-10')).refus).toBe(1);
  });
  test('des refus d’avant cette règle (sans le but ni le matériel) gardent leur silence daté : le prochain fait l’arrêt', () => {
    const vieux = { temps: { r: 'non', le: '2026-10-01', refus: 4 } };
    expect(arretees(vieux)).toEqual([]);
    expect(arretees({ temps: E.reponse(vieux, 'temps', 'non', '2026-12-20', ctx()) })).toEqual(['temps']);
  });
  test('la phrase dit l’arrêt au 4e, une date avant', () => {
    const dit = (n) => E.phraseDuSilence('normal', refuser({}, 'jours', JOURS.slice(0, n)).jours, ctx());
    expect(dit(3)).toMatch(/^Noté\. Je ne t’en reparle pas avant le /);
    expect(dit(4)).toBe('Noté. Je ne te le propose plus. C’est écrit dans Profil, Mon coach.');
  });
});

const NOMS = { presse: 'Leg press', curl: 'Curl (Barre)', tapis: 'Tapis de course', hack: 'Hack squat', marteau: 'Curl marteau', triceps: 'Extension triceps', rowing: 'Rowing assis' };
const quatre = (m) => Array(4).fill(m);
const entree = (x) => Object.assign({ carnet: false, nom: (s) => NOMS[s] || s, nomDeLaRoutine: (id) => (id === 'r1' ? 'Haut' : null), joursVises: () => 3, cartes: {}, marquesChauffes: {},
  marquesMobilite: [], zonesRaides: true, cartesArretees: [], changementsArretes: [], paires: [], ecartes: [] }, x);
const lues = (x) => R.lignes(entree(x)).map((l) => [l.rubrique, l.titre, l.sous].join(' · '));
const PLEINE = { marquesChauffes: { presse: { premier: quatre('+'), deja: quatre('+') }, curl: { premier: quatre('-'), deja: [] }, tapis: { premier: ['-', '-', '-'], deja: [] } },
  cartes: { geste_routine: { fin: { tapis: 'garder', hack: 'retirer' }, 'seule:r1': { curl: 'garder' }, 'seule:partie': { curl: 'garder' } } },
  paires: [['marteau', 'triceps']], ecartes: ['hack'], marquesMobilite: quatre('-'), cartesArretees: ['jours', 'inconnue'], changementsArretes: ['rowing'] };

describe('les lignes : seulement ce qui agit encore, rubrique par rubrique', () => {
  test('la page de la maquette', () => {
    expect(lues(PLEINE)).toEqual([
      'MES CHAUFFES · Curl (Barre) · Jamais de chauffe',
      'MES CHAUFFES · Leg press · Toujours une chauffe',
      'MES ROUTINES · Curl (Barre) · Gardé dans «\u00a0Haut\u00a0»',
      'MES ROUTINES · Curl marteau et Extension triceps · Jamais enchaînés',
      'MES ROUTINES · Tapis de course · Gardé en fin de séance',
      'EXERCICES ÉCARTÉS · Hack squat · Plus proposé',
      'CE QUE J’AI REFUSÉ · Mobilité en fin de séance · Plus proposée',
      'CE QUE J’AI REFUSÉ · Changer Rowing assis · Plus proposé',
      'CE QUE J’AI REFUSÉ · Passer à 3 séances par semaine · Plus proposé']);
  });
  test('une habitude quand le muscle a déjà travaillé le dit ; la mobilité sans zone raide n’a rien à dire', () => {
    expect(lues({ marquesChauffes: { presse: { premier: [], deja: quatre('+') }, curl: { premier: quatre('+'), deja: quatre('-') } }, marquesMobilite: quatre('-'), zonesRaides: false })).toEqual([
      'MES CHAUFFES · Curl (Barre) · Jamais de chauffe quand le muscle a déjà travaillé',
      'MES CHAUFFES · Curl (Barre) · Toujours une chauffe',
      'MES CHAUFFES · Leg press · Toujours une chauffe, même quand le muscle a déjà travaillé']);
  });
  test('« Juste un carnet » : les exercices écartés et les paires, rien d’autre', () => {
    expect(R.lignes(entree(Object.assign({}, PLEINE, { carnet: true }))).map((l) => l.quoi.type)).toEqual(['paire', 'ecarte']);
  });
  test('chaque carte que le coach peut arrêter a un nom', () => {
    const cles = ['cardio_facultatif', 'tp-horizontal', 'tp-vertical', 'chaine', 'zero:mollets', 'priorites', 'jours', 'temps', 'frequence', 'ordre', 'geste|tapis|fin', 'geste|tapis|fin|curl'];
    expect(R.lignes(entree({ cartesArretees: cles })).length).toBe(cles.length);
  });
});

describe('« Effacer », puis « Annuler »', () => {
  const profil = () => ({ exercices_ecartes: ['hack', 'curl'], supersets: { choix: 'oui', refus: [['marteau', 'triceps']] },
    cartes_semaine: Object.assign({}, PLEINE.cartes, refuser({}, 'jours', JOURS), { variation: { b1: { rowing: 'garder', curl: 'garder' }, b2: { rowing: 'garder' } }, autre: { r: 'oui' } }) });
  test('DISCRIMINANT — chaque ligne effacée ne laisse rien ; « Annuler » la rend, et garde ce qui a été répondu entre-temps', () => {
    R.lignes(entree(PLEINE)).forEach((l) => {
      const p = profil(), champs = R.effacer(l, p, '2026-12-26T10:00:00Z'), apres = Object.assign({}, p, champs);
      expect(apres).not.toEqual(p);
      const depuis = champs.cartes_semaine ? Object.assign({}, apres, { cartes_semaine: Object.assign({}, apres.cartes_semaine, { depuis: { r: 'non' } }) }) : apres;
      const rendu = Object.assign({}, depuis, R.remettre(l, depuis, p.cartes_semaine, champs.cartes_semaine));
      if (champs.cartes_semaine) { expect(rendu.cartes_semaine.depuis).toEqual({ r: 'non' }); delete rendu.cartes_semaine.depuis; }
      rendu.exercices_ecartes.sort(); p.exercices_ecartes.sort();
      expect(rendu).toEqual(p);
    });
  });
  test('l’exercice écarté sort de la liste, la paire peut de nouveau s’enchaîner, la carte revient', () => {
    const de = (type) => R.lignes(entree(PLEINE)).find((l) => l.quoi.type === type), p = profil();
    expect(R.effacer(de('ecarte'), p).exercices_ecartes).toEqual(['curl']);
    expect(R.effacer(de('paire'), p).supersets).toEqual({ choix: 'oui', refus: [] });
    expect(E.cartesArretees(Object.assign({ cartes: R.effacer(de('carte'), p).cartes_semaine }, ctx()))).toEqual([]);
    expect(R.effacer(de('variation'), p).cartes_semaine.variation).toEqual({ b1: { curl: 'garder' }, b2: {} });
  });
  test('DISCRIMINANT — une habitude de chauffe effacée ne compte plus que les séances d’après, à sa place seulement', () => {
    const s = (i, place) => ({ id: place + i, debut: '2026-12-0' + i + 'T10:00:00Z', statut: 'terminee', gestes: [{ geste: 'chauffes_refusees', slug: 'curl', place }] });
    const seances = [1, 2, 3, 4].map((i) => s(i, 'premier')).concat([5, 6, 7, 8].map((i) => s(i, 'deja')));
    const c = { seances, series: [], seriesDe: (id) => [{ id: 't' + id, session_id: id, exercise_slug: 'curl', type_serie: 'travail', charge_kg: 30, reps: 10, validee_a: '2026-12-01' }], catalogue: () => ({}) };
    const marques = (oublis) => F.creer().marquesDesChauffes(c, F.creer().exercicesAuxChauffesDites(c), '2026-12-26T10:00:00Z', oublis);
    expect(marques()).toEqual({ curl: { premier: quatre('-'), deja: quatre('-') } });
    const [ligne] = R.lignes(entree({ marquesChauffes: { curl: { premier: quatre('-'), deja: [] } } }));
    const ecrit = R.effacer(ligne, {}, '2026-12-03T11:00:00Z').cartes_semaine;
    expect(marques(R.oublisDe(ecrit))).toEqual({ curl: { premier: ['-'], deja: quatre('-') } });
  });
  test('la ligne effacée reste à sa place dans la page, le temps d’« Annuler »', () => {
    const l = R.lignes(entree(PLEINE)), curl = l[0];
    const page = R.page(l.slice(1), { [curl.id]: curl });
    expect(page[0].lignes.map((x) => [x.titre, x.sous, !!x.efface])).toEqual([['Curl (Barre)', 'Effacé, plus pris en compte', true], ['Leg press', 'Toujours une chauffe', false]]);
    expect(R.page([], {})).toEqual([]);
  });
});

test('le rendu : une ligne, son geste nommé ; vide, une phrase', () => {
  const cible = document.createElement('div'), touches = [];
  const vue = (rubriques) => window.THRendu.rendreRetenu(cible, { aide: R.AIDE, vide: R.VIDE, pre: null, rubriques });
  vue([{ titre: 'EXERCICES ÉCARTÉS', lignes: [{ id: 'ecarte|hack', titre: 'Hack squat', sous: 'Plus proposé', bouton: 'Effacer', surClic: () => touches.push(1) }] }]);
  const b = cible.querySelector('[data-retenu="ecarte|hack"] button');
  b.click();
  expect([b.textContent, b.getAttribute('aria-label'), touches]).toEqual(['Effacer', 'Effacer\u00a0: Hack squat', [1]]);
  document.body.appendChild(cible); b.focus();
  vue([{ titre: 'EXERCICES ÉCARTÉS', lignes: [{ id: 'ecarte|hack', titre: 'Hack squat', sous: 'Effacé, plus pris en compte', efface: true, bouton: 'Annuler', surClic: () => {} }] }]);
  expect(document.activeElement.textContent).toBe('Annuler');   // le doigt reste sur sa ligne
  vue([]);
  expect(cible.textContent).toBe(R.AIDE + 'Rien pour l’instant');
});

test('les gestes de la mobilité survivent à l’écriture, avec leur jour neutre et rien d’autre', () => {
  expect(S.gestesPropres([{ geste: 'mobilite_refusee', neutre: true, x: 1 }, { geste: 'mobilite_ajoutee' }])).toEqual([{ geste: 'mobilite_refusee', neutre: true }, { geste: 'mobilite_ajoutee' }]);
});
