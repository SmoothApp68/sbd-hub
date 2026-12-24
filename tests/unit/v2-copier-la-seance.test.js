/** @jest-environment jsdom */
//
// « Copier la séance » (24/12/2026, SOCIAL-V1 delta) : ses exercices, mes charges, sa place dans ma semaine.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
['routeur', 'semaine', 'modele', 'palier', 'moteur', 'generateur', 'routines', 'seance', 'deraille', 'social', 'widget', 'rendu'].forEach((m) => require(`../../v2/js/${m}.js`));
const { THModele: Modele, THSeance: Seance, THRoutines: Routines, THDeraille: Deraille, THWidget: Widget, THRendu: Rendu } = window;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  \\}\\n').exec(APP)[0];

const F = (nom, prim, sec) => ({ nom, mesure: 'charge_reps', muscles_primaires: prim, muscles_secondaires: sec || [], muscles_stabilisateurs: [] });
const CAT = { couche: F('Développé couché', ['pectoraux'], ['triceps']), rowing: F('Rowing', ['grand_dorsal']), curl: F('Curl', ['biceps']),
  squat: F('Squat', ['quadriceps', 'fessiers', 'adducteurs']), presse: F('Presse', ['quadriceps']) };
const X = (slug, n) => ({ exercise_slug: slug, series: Array.from({ length: n }, () => ({ type_serie: 'travail', reps: 8 })) });
const HAUT = { id: 'haut-b', nom: 'Mardi — Haut B', exercices: [X('couche', 4), X('rowing', 4)] };
const question = (copie, plus) => Deraille.questionDeLaCopie(Object.assign({ copie, suivante: HAUT, ensuite: { nom: 'Bas B' }, volume: { pectoraux: 8 }, catalogue: CAT }, plus));

describe('à la place de, ou en plus', () => {
  test('les muscles se croisent : ce que la copie ajoute, et ce qui suivrait', () => {
    const q = question([X('couche', 5), X('rowing', 3)]);
    expect(q.texte).toBe('Ta prochaine séance, Haut B, travaille aussi le dos et les pectoraux. Pectoraux : 8 séries cette semaine, celle-ci en ajoute 5.');
    expect(q).toMatchObject({ routine: 'haut-b', conseil: 'place', place: { libelle: 'À la place de Haut B', sous: 'Ensuite : Bas B.' }, plus: { sous: 'Haut B reste ta prochaine séance.' } });
  });
  test('aucun muscle commun : rien à demander', () => { expect(question([X('squat', 4), X('curl', 3)])).toBeNull(); });
  test('un muscle seulement secondaire (triceps du couché) ne compte pas comme commun', () => {
    expect(question([X('couche', 3)], { suivante: { id: 'b', nom: 'Bras', exercices: [Object.assign(X('curl', 3))] } })).toBeNull();
  });
  test('moins de la moitié de la séance est couverte : le coach conseille « en plus »', () => {
    const suivante = { id: 'h', nom: 'Haut', exercices: [X('couche', 2), X('rowing', 4), X('curl', 3)] };
    expect(question([X('couche', 4)], { suivante }).conseil).toBe('plus');
    expect(question([X('couche', 4), X('rowing', 3)], { suivante }).conseil).toBe('place');
  });
  test('rien de fait cette semaine : aucun « 0 série »', () => {
    expect(question([X('couche', 4)], { volume: {} }).texte).toMatch(/Pectoraux : celle-ci ajoute 4 séries à ta semaine\.$/);
  });
});

describe('le programme avance', () => {
  const R = (id, rang) => ({ id, nom: id, dossier: 'P', rang, archivee_a: null });
  const rs = [R('a', 1), R('b', 2), R('c', 3)];
  const A = { routine_id: 'a', debut: '2026-12-20T10:00:00Z' };
  const copie = (gestes) => ({ routine_id: null, debut: '2026-12-22T10:00:00Z', gestes });
  test('à la place de b : c suit ; en plus : b reste', () => {
    expect(Routines.routineSuivante(rs, [A, copie([{ geste: 'a_la_place', routine: 'b' }])]).routine.id).toBe('c');
    expect(Routines.routineSuivante(rs, [A, copie([])]).routine.id).toBe('b');
  });
  test('le geste part avec la séance, et reste sans routine attachée', () => {
    const s = Seance.noterGeste(Seance.creer({ id: 's', routine: { nom: 'Haut (leo)', exercices: [] } }), { geste: 'a_la_place', routine: 'b', autre: 1 });
    expect(s.gestes).toEqual([{ geste: 'a_la_place', routine: 'b' }]);
    expect(s.routine_id).toBeNull();
    expect(Seance.gestesPropres([{ geste: 'a_la_place' }])).toEqual([]);
    expect(Modele.routineTenue({ routine_id: 'a', gestes: s.gestes })).toBe('a');
    expect(Modele.routineTenue(null)).toBeNull();
  });
});

describe('Découvrir ne rend que des noms', () => {
  const ctx = vm.createContext({ local: { exercices: [{ slug: 'couche', nom: 'Développé couché' }, { slug: 'p1', nom: 'Pull' }, { slug: 'p2', nom: 'Pull' }] },
    seriesDeDepartPour: () => 3, Object });
  vm.runInContext(extraire('exercicesParNom') + extraire('copieDepuisLesNoms'), ctx);
  test('le nom exact, porté par un seul exercice ; le reste est dit, jamais deviné', () => {
    const c = vm.runInContext('copieDepuisLesNoms(["Développé couché", "Pull", "Inconnu"], exercicesParNom())', ctx);
    expect(c.lignes.map((l) => l.exercise_slug)).toEqual(['couche', 'couche', 'couche']);
    expect(Array.from(c.inconnus)).toEqual(['Pull', 'Inconnu']);
  });
});

test('la visée d\'un exercice du plan : charge et reps, reps seules, ou rien', () => {
  const v = (mesure, vise, charge) => Widget.viseeDeLExercice({ mesure, lignes: [{ type: 'echauffement', vise: 5, charge: 20 }, { type: 'travail', vise, charge }] });
  expect(v('charge_reps', 6, 80).replace(/\s/g, ' ')).toBe('80 kg × 6');
  expect(v('reps', 8, null)).toMatch(/^8 reps$/);
  expect(v('duree', null, null)).toBeNull();
});

describe('l\'écran', () => {
  const dessiner = (plus) => {
    const c = document.createElement('div');
    Rendu.rendreApercuDeLaCopie(c, Object.assign({ titre: 'Haut du corps (leo)', intro: 'Ses exercices, tes charges.', inconnus: '', erreur: '', question: null,
      lignes: [{ nom: 'Couché', series: '4 séries', visee: '80 kg × 6' }, { nom: 'Écarté', series: '3 séries', visee: 'première fois', manque: 'poulie', surChanger: jest.fn() }],
      surCommencer: jest.fn(), surGarder: jest.fn(), surAnnuler: jest.fn() }, plus));
    return c;
  };
  test('un exercice absent de ma salle est signalé avec « Changer », les autres montrent ma charge', () => {
    const l = dessiner().querySelectorAll('.copie-ligne');
    expect(l[0].textContent).toBe('Couché4 séries80 kg × 6');
    expect(l[1].textContent).toBe('ÉcartéPas dans ta salle : poulieChanger');
  });
  test('la question, sa réponse choisie, et les deux gestes', () => {
    const choix = [{ libelle: 'À la place de Haut B', sous: 'Conseil du coach.', choisi: true, surChoix: jest.fn() }, { libelle: 'En plus', sous: '', choisi: false, surChoix: jest.fn() }];
    const c = dessiner({ question: { texte: 'Ta prochaine séance…', choix } });
    const r = c.querySelectorAll('[role="radio"]');
    expect(Array.from(r).map((b) => b.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    r[1].click();
    expect(choix[1].surChoix).toHaveBeenCalledTimes(1);
    expect(Array.from(c.querySelectorAll('.feuille-menu button')).map((b) => b.textContent)).toEqual(['Commencer', 'Garder en routine', 'Annuler']);
    expect(dessiner().querySelector('[role="radiogroup"]')).toBeNull();
  });
  test('Découvrir : le bouton seulement si l\'auteur montre des exercices que je connais', () => {
    const c = document.createElement('div');
    const carte = (surCopier) => ({ pseudo: 'tom', couleur: 0, quand: 'hier', titre: 'Dos', legende: '', exercices: [], resume: '', suivi: null, surSuivre: () => {}, surCopier });
    Rendu.rendreDecouvrir(c, { etat: 'ok', cartes: [carte(() => {}), carte(null)] });
    expect(c.querySelectorAll('.s-copier')).toHaveLength(1);
  });
});

test('le geste écrit et le geste lu portent le même nom', () => {
  expect(Seance.gestesPropres([{ geste: Modele.A_LA_PLACE, routine: 'b' }])).toHaveLength(1);
});
