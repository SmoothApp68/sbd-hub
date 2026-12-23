/** @jest-environment jsdom */
//
// 18/12/2026 (décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») — le coach n'écrit plus aucun recul : il le PROPOSE
// (`Moteur.propositionDeReculs`), sur une barre, selon la fiche de spécialité et la population ; « Oui » réécrit l'exercice du brouillon (`Routines.passerEnReculs`),
// « Revenir à des séries égales » le rend (`Routines.revenirAuxSeriesEgales`).
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/routines.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const Rendu = global.THRendu;
const fs = require('fs');
const path = require('path');
const COUCHE = global.THModele.BARRES[1];

const serie = (type, reps) => ({ id: null, type_serie: type, reps, note: null, rpe: null, ressenti: null, validee_a: null });
const trois = (reps) => [serie('travail', reps), serie('travail', reps), serie('travail', reps)];
// une barre faite avant le bloc, dans sa zone : sa charge est connue (M49)
const CONNUE = { groupes: [{ seance: { debut: '2026-12-10T10:00:00Z' }, series: [{ type_serie: 'travail', charge_kg: 100, reps: 4, ressenti: null, validee_a: '2026-12-10T10:10:00Z' }] }], reps: 4 };
const base = (o) => Object.assign({ famille: COUCHE, series: trois(4), nom: 'le couché', objectif: 'les_deux', debutant: false, plus65: false }, o || {});

describe('la proposition : qui la reçoit, selon la fiche et la population', () => {
  test('Les deux, 3 × 4 au couché : proposée, 1 grosse série puis 2 séries à 8 reps (le haut de Mix), la reco « conseille »', () => {
    const p = M.propositionDeReculs(base());
    expect(p).toMatchObject({ etat: 'propose', series: 3, reculs: 2, reps: 4, repsReculs: 8, niveau: 'conseille' });
    expect(p.phrase).toBe('Sur le couché : 1 série lourde de 4, puis 2 séries de 8 reps avec moins de charge.');
    expect(p.reco).toMatch(/choix courant/);
    expect(p.aucunGain).toMatch(/Rien ne montre/);
  });
  test('la grosse série en Mix (6 reps) : les séries légères au haut d’Hypertrophie (12)', () => {
    expect(M.propositionDeReculs(base({ series: trois(6) })).repsReculs).toBe(12);
  });
  test('jamais en Hypertrophie ni au-delà, jamais sous trois séries, jamais sans barre', () => {
    expect(M.propositionDeReculs(base({ series: trois(10) }))).toBeNull();
    expect(M.propositionDeReculs(base({ series: [serie('travail', 4), serie('travail', 4)] }))).toBeNull();
    expect(M.propositionDeReculs(base({ famille: null }))).toBeNull();
  });
  test('Force : proposée aussi (le cas premier), 3 × 5 → 1 × 5 puis 2 × 8', () => {
    expect(M.propositionDeReculs(base({ objectif: 'force', series: trois(5) }))).toMatchObject({ etat: 'propose', niveau: 'conseille', repsReculs: 8 });
  });
  test('jamais pour Muscle, Calisthénie, Forme, sans objectif (même avec Force gardée en entretien), ni pour un débutant ou 65 ans et plus', () => {
    ['muscle', 'calisthenie', 'forme', null, 'sans_reponse'].forEach((objectif) => {
      expect(M.propositionDeReculs(base({ objectif, objectifsEntretien: ['force'] }))).toBeNull();
    });
    expect(M.propositionDeReculs(base({ debutant: true }))).toBeNull();
    expect(M.propositionDeReculs(base({ plus65: true }))).toBeNull();
  });
  test('des reculs déjà là : l’état « en place » propose le retour, jamais un second « Oui »', () => {
    const p = M.propositionDeReculs(base({ series: [serie('travail', 4), serie('recul', 8), serie('recul', 8)] }));
    expect(p).toMatchObject({ etat: 'en_place', reculs: 2, oui: null, retour: 'Revenir à 3 séries égales' });
  });
});

describe('les gestes du brouillon', () => {
  const exo = { exercise_slug: 'developpe_couche_barre', series: trois(4) };
  test('« Oui » : la première série reste la grosse série, les suivantes sont des reculs à 8 reps ; l’original est intact', () => {
    const e = R.passerEnReculs(exo, 8);
    expect(e.series.map((s) => [s.type_serie, s.reps])).toEqual([['travail', 4], ['recul', 8], ['recul', 8]]);
    expect(exo.series.every((s) => s.type_serie === 'travail')).toBe(true);
  });
  test('deux fois de suite, ou sous trois séries : rien (null)', () => {
    expect(R.passerEnReculs(R.passerEnReculs(exo, 8), 8)).toBeNull();
    expect(R.passerEnReculs({ series: [serie('travail', 4), serie('travail', 4)] }, 8)).toBeNull();
  });
  test('« Revenir à des séries égales » rend exactement les séries d’avant', () => {
    const e = R.revenirAuxSeriesEgales(R.passerEnReculs(exo, 8));
    expect(e.series.map((s) => [s.type_serie, s.reps])).toEqual([['travail', 4], ['travail', 4], ['travail', 4]]);
    expect(R.revenirAuxSeriesEgales(exo)).toBeNull();
  });
});

describe('la carte de l’ouverture du bloc', () => {
  const prop = () => M.propositionDeReculs(base());
  const cand = (slug, nom) => ({ slug, nom, routine_id: 'r1', ...CONNUE, proposition: prop() });
  const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
  test('semaine 1 du bloc, aucune réponse : la carte dit ce qui change et sur quelle barre, la reco, le silence', () => {
    const c = M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Le couché')]);
    expect(c).toMatchObject({ bloc: 'b1', etat: 'a_choisir', oui: 'Oui', choisir: null, non: 'Séries égales',
      phrase: '1 série lourde de 4, puis 2 séries de 8 plus légères, sur le couché.', recoCourte: 'Un choix courant pour ton objectif, pas une obligation.' });
    expect(c.reco).toMatch(/choix courant/);
    expect(c.silence).toMatch(/prochain bloc/);
  });
  test('plusieurs barres : « Choisir les exercices » apparaît', () => {
    const c = M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Le couché'), cand('squat', 'Le squat')]);
    expect(c).toMatchObject({ oui: 'Oui', choisir: 'Choisir les exercices', phrase: '1 série lourde de 4, puis 2 séries de 8 plus légères, sur le couché et le squat.' });
  });
  test('rien après la 1re semaine, rien une fois répondu (oui ou non), rien hors bloc en cours, rien sans candidat', () => {
    expect(M.invitationDeReculs([bloc], '2026-12-21', {}, [cand('couche', 'Le couché')])).toBeNull();
    expect(M.invitationDeReculs([bloc], '2026-12-18', { reculs_b1: { r: 'non' } }, [cand('couche', 'Le couché')])).toBeNull();
    expect(M.invitationDeReculs([Object.assign({}, bloc, { statut: 'termine' })], '2026-12-18', {}, [cand('couche', 'Le couché')])).toBeNull();
    expect(M.invitationDeReculs([bloc], '2026-12-18', {}, [])).toBeNull();
  });
  test('des barres aux reps différentes : la phrase ne donne aucun nombre faux', () => {
    const six = { ...cand('squat', 'Squat (Barre)'), proposition: M.propositionDeReculs(base({ series: trois(6) })) };
    expect(M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Développé couché (Barre)'), six]).phrase)
      .toBe('1 série lourde, puis des séries plus légères, sur développé couché et squat.');
  });
  test('« Oui » aujourd’hui : la carte dit ce qui a changé et garde « Annuler » ; le lendemain, plus rien', () => {
    const rep = { reculs_b1: { r: 'oui', le: '2026-12-18', exos: ['couche'], dans: { couche: 'r1' } } };
    const c = M.invitationDeReculs([bloc], '2026-12-18', rep, [], { couche: 'Développé couché (Barre)' });
    expect(c).toMatchObject({ etat: 'choisi', annuler: 'Annuler', phrase: 'Séries plus légères sur développé couché, dès la prochaine séance.' });
    expect(M.invitationDeReculs([bloc], '2026-12-19', rep, [], {})).toBeNull();
    const cible = document.createElement('div'), appels = [];
    Rendu.rendreEscalier(cible, { invitationReculs: c, surReculs: (...a) => appels.push(a) });
    cible.querySelector('.carte-reculs button').click();
    expect(appels).toEqual([['annuler', []]]);
  });
  test('repliée : la question, la phrase, la reco et les deux réponses hors de « En savoir plus » ; « aucun gain » et la réserve dedans', () => {
    const cible = document.createElement('div');
    Rendu.rendreEscalier(cible, { invitationReculs: M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Le couché')]), surReculs: () => {} });
    const plus = cible.querySelector('.carte-reculs details');
    expect(plus.open).toBe(false);
    expect(plus.textContent).toMatch(/Rien ne montre/);
    expect(plus.querySelectorAll('.reculs-pastille').length).toBe(2);
    expect([...cible.querySelectorAll('.ce-gestes button')].filter((b) => plus.contains(b))).toEqual([]);
  });
  test('le bloc suivant redemande (la clé est celle du bloc)', () => {
    const b2 = { id: 'b2', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
    expect(M.invitationDeReculs([b2], '2026-12-18', { reculs_b1: { r: 'non' } }, [cand('couche', 'Le couché')])).not.toBeNull();
  });
  test('la routine : reculsDansLaRoutine réécrit les séries 2 à n de l’exercice choisi, sans toucher les autres', () => {
    const rt = { exercices: [{ exercise_slug: 'couche', rang: 0, series: trois(4) }, { exercise_slug: 'squat', rang: 1, series: trois(4) }] };
    const v = R.reculsDansLaRoutine(rt, 'couche', 8);
    expect(v[0].series.map((s) => s.type_serie)).toEqual(['travail', 'recul', 'recul']);
    expect(v[1].series.map((s) => s.type_serie)).toEqual(['travail', 'travail', 'travail']);
    expect(R.reculsDansLaRoutine(rt, 'absent', 8)).toBeNull();
  });
});

// 19/12/2026 — LES PASTILLES « TA GROSSE SÉRIE, AVEC COMBIEN EN RÉSERVE ? » sur la carte de l'ouverture du bloc et sur la feuille du menu ⋯ (MOTEUR « Delta du 19/12/2026 »).
// Le moteur écrit les mots et les valeurs ; l'écran les pose ; la valeur cochée part avec « Oui », « Non » n'en écrit aucune. L'effet sur la visée : v2-reculs-reserve-grosse-serie.test.js.
describe('les pastilles de réserve de la grosse série', () => {
  const prop = M.propositionDeReculs(base());
  const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
  const inv = () => M.invitationDeReculs([bloc], '2026-12-18', {}, [{ slug: 'couche', nom: 'Le couché', routine_id: 'r1', ...CONNUE, proposition: prop }]);
  test('la carte porte deux pastilles, « 2 » (la visée d’ordinaire) cochée d’office, la question et la reco venues du moteur', () => {
    const cible = document.createElement('div');
    Rendu.rendreEscalier(cible, { invitationReculs: inv(), surReculs: () => {} });
    const p = cible.querySelectorAll('.carte-reculs .reculs-pastille');
    expect([...p].map((b) => b.textContent)).toEqual(['1', '2']);
    expect([...p].map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(cible.textContent).toContain(prop.pastilles.question);
    expect(cible.textContent).toContain(prop.pastilles.reco);
  });
  test('« Oui » emporte la pastille cochée (1) ; sans toucher aux pastilles, 2 ; « Non » n’en porte aucune', () => {
    const appels = [];
    const cible = document.createElement('div');
    Rendu.rendreEscalier(cible, { invitationReculs: inv(), surReculs: (...a) => appels.push(a) });
    cible.querySelector('.ce-alleger').click();
    cible.querySelectorAll('.reculs-pastille')[0].click();
    expect(cible.querySelectorAll('.reculs-pastille')[0].getAttribute('aria-pressed')).toBe('true');
    expect(cible.querySelectorAll('.reculs-pastille')[1].getAttribute('aria-pressed')).toBe('false');
    cible.querySelector('.ce-alleger').click();
    cible.querySelector('.ce-refuser').click();
    expect(appels).toEqual([['oui', ['couche'], 2], ['oui', ['couche'], 1], ['non', []]]);
  });
  test('sans pastilles dans la vue (aucune zone connue), la carte est celle d’avant', () => {
    const cible = document.createElement('div');
    const sans = Object.assign({}, inv(), { pastilles: null });
    Rendu.rendreEscalier(cible, { invitationReculs: sans, surReculs: () => {} });
    expect(cible.querySelector('.reculs-pastille')).toBeNull();
  });
  test('la feuille du menu ⋯ : « Oui » emporte la pastille ; sur des reculs en place, le choix s’écrit au geste (`surReserve`)', () => {
    const cible = document.createElement('div');
    const oui = [], res = [];
    Rendu.rendreFeuilleReculs(cible, Object.assign({}, prop, { surOui: (c) => oui.push(c), surNon: () => {}, surRetour: () => {}, surReserve: (c) => res.push(c) }));
    cible.querySelectorAll('.reculs-pastille')[0].click();
    cible.querySelector('.reculs-oui').click();
    expect(oui).toEqual([1]);
    expect(res).toEqual([]);
    const serie = (t, r) => ({ type_serie: t, reps: r });
    const place = M.propositionDeReculs(base({ series: [serie('travail', 4), serie('recul', 8), serie('recul', 8)], choisie: 1 }));
    const c2 = document.createElement('div');
    Rendu.rendreFeuilleReculs(c2, Object.assign({}, place, { surOui: () => {}, surNon: () => {}, surRetour: () => {}, surReserve: (c) => res.push(c) }));
    expect(c2.querySelectorAll('.reculs-pastille')[0].getAttribute('aria-pressed')).toBe('true');
    c2.querySelectorAll('.reculs-pastille')[1].click();
    expect(res).toEqual([2]);
  });
  test('aucun littéral de phrase de pastille dans rendu.js ; la réponse du bloc range `reserve` (1 ou 2) seulement pour « Oui » ; le menu ⋯ écrit sous `reserve_grosse_<slug>` par la file', () => {
    const rendu = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(rendu).not.toMatch(/avec combien en réserve|Pour ton profil, je vise/);
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/if \(choix === 'oui'\) toutes\[cle\]\.reserve = reserve === 1 \? 1 : 2;/);
    const i = app.indexOf('async function poserReserveGrosse');
    expect(app.slice(i, app.indexOf('\n  }\n', i))).toMatch(/Moteur\.cleDeReserveGrosse\(slug\)[\s\S]*poserProfil\(\{ cartes_semaine: toutes \}\)/);
  });
});

// 19/12/2026 — LA FEUILLE « CHOISIR LES EXERCICES » : plus de cases dans la carte ; une feuille avec une bascule Oui / Non par barre, les mots écrits par le moteur.
describe('la feuille « Choisir les exercices »', () => {
  const cand = (slug, nom) => ({ slug, nom, routine_id: 'r1', ...CONNUE, proposition: M.propositionDeReculs(base()) });
  const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
  const deux = () => M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Le couché'), cand('squat', 'Le squat')]);
  function ouvrir(appels) {
    const cible = document.createElement('div'), feuille = document.createElement('div');
    const fermes = [];
    Rendu.rendreEscalier(cible, { invitationReculs: deux(), surReculs: (...a) => appels.push(a),
      surFeuille: (peindre) => peindre(feuille, () => fermes.push(1)) });
    return { cible, feuille, fermes };
  }
  test('la carte n’a plus de cases : les deux réponses d’abord, « Choisir les exercices » sous « En savoir plus » ; « Oui » prend tous les candidats du moteur', () => {
    const appels = [];
    const { cible } = ouvrir(appels);
    expect(cible.querySelector('input[type=checkbox]')).toBeNull();
    expect([...cible.querySelectorAll('.carte-reculs button:not(.reculs-pastille)')].map((b) => b.textContent)).toEqual(['Oui', 'Séries égales', 'Choisir les exercices']);
    cible.querySelector('.ce-alleger').click();
    expect(appels).toEqual([['oui', ['couche', 'squat'], 2]]);
  });
  test('« Choisir les exercices » ouvre la feuille : titre, phrases du moteur, une bascule par barre, au départ Oui', () => {
    const { cible, feuille } = ouvrir([]);
    cible.querySelector('.ce-moins').click();
    const f = deux().feuille;
    expect(feuille.textContent).toContain(f.titre);
    expect(feuille.textContent).toContain(f.phrase);
    expect(feuille.textContent).toContain(f.rappel);
    const b = [...feuille.querySelectorAll('.reculs-choix-bascule')];
    expect(b.map((x) => x.textContent)).toEqual(['Oui', 'Oui']);
    b[1].click();
    expect(b[1].textContent).toBe('Non');
    expect(b[1].getAttribute('aria-checked')).toBe('false');
  });
  test('« Enregistrer » écrit par le même chemin que « Oui » (réponse « oui » + exercices en Oui + pastille) et ferme', () => {
    const appels = [];
    const { cible, feuille, fermes } = ouvrir(appels);
    expect(cible.querySelectorAll('.reculs-pastille').length).toBe(2);
    cible.querySelectorAll('.reculs-pastille')[0].click();
    cible.querySelector('.ce-moins').click();
    feuille.querySelectorAll('.reculs-choix-bascule')[1].click();
    feuille.querySelector('.reculs-enregistrer').click();
    expect(appels).toEqual([['oui', ['couche'], 1]]);
    expect(fermes.length).toBe(1);
  });
  test('zéro « Oui » : « Enregistrer » est grisé, dit pourquoi, n’écrit rien ; il se rouvre dès qu’une barre revient', () => {
    const appels = [];
    const { cible, feuille, fermes } = ouvrir(appels);
    cible.querySelector('.ce-moins').click();
    const b = [...feuille.querySelectorAll('.reculs-choix-bascule')];
    const enr = feuille.querySelector('.reculs-enregistrer');
    expect(enr.disabled).toBe(false);
    expect(feuille.querySelector('.reculs-aucune').hidden).toBe(true);
    b.forEach((x) => x.click());
    expect(enr.disabled).toBe(true);
    expect(feuille.querySelector('.reculs-aucune').hidden).toBe(false);
    enr.click();
    expect(appels).toEqual([]);
    expect(fermes.length).toBe(0);
    b[0].click();
    expect(enr.disabled).toBe(false);
  });
  test('un seul candidat : ni « Choisir les exercices » ni feuille', () => {
    expect(M.invitationDeReculs([bloc], '2026-12-18', {}, [cand('couche', 'Le couché')]).feuille).toBeNull();
  });
});
