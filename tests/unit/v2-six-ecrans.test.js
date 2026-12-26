// 23/12/2026 — les écrans revus sur maquette, la suite (revue des écrans : F09, M22, M25, M26, M27, L21). Delta : 2026-12-23-six-ecrans.md.
// jsdom : `rendu.js` se termine par `this`.
require('../../v2/js/routeur.js');
require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
require('../../v2/js/routines.js');
const Silhouettes = require('../../v2/js/silhouettes.js');
require('../../v2/js/rendu.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const APP = lire('js/app.js');
const CSS = lire('styles.css');
const Rendu = window.THRendu;
const rien = () => {};
const extraire = (nom) => APP.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  \\}'))[0];
const bac = (noms, ctx) => { vm.createContext(ctx); vm.runInContext(noms.map(extraire).join('\n'), ctx); return ctx; };

describe('M22 — Programme, sans aucune routine', () => {
  const boutons = (depart, plus) => {
    const c = document.createElement('div');
    Rendu.rendreListeRoutines(c, [], Object.assign({ surNouvelle: rien, surSeanceLibre: rien, depart }, plus));
    return Array.from(c.querySelectorAll('.vide-routines button')).map((b) => (b.classList.contains('principal') ? '* ' : '') + b.textContent);
  };
  const depart = (seances, choix, bandeau, promis) => bac(['departSansSeance'], { faits: { seancesDEntrainement: () => seances }, corpus: () => ({}), profil: { programme_choix: choix }, Questionnaire: { programmeDeLInscription: () => promis || null }, aDesRoutinesActivesConnu: () => false, refaireMonProgramme: rien }).departSansSeance(bandeau);
  test('avant la première séance : le programme construit d’abord ; qui crée ses routines garde son chemin ; un bandeau ouvert suffit', () => {
    expect(boutons(depart([], null, false))).toEqual(['* Construis-moi un programme', 'Créer une routine moi-même', 'Ou commencer une séance libre']);
    expect(boutons(depart([], 'moi', false))).toEqual(['* Créer une routine', 'Construis-moi un programme', 'Ou commencer une séance libre']);
    expect(boutons(depart([], 'construis', true))).toEqual(['Créer une routine moi-même', 'Ou commencer une séance libre']);
  });
  test('avec une séance, l’écran d’avant', () => {
    expect(depart([{ id: 'a' }], null, false)).toBeNull();
    // 25/12/2026 — le programme passé à l'inscription « t'attend dans l'onglet Programme », même après une première séance.
    expect(depart([{ id: 'a' }], null, false, 'construire').premier).toBe('construire');
    expect(boutons(null, { surRetrouver: rien, surDepuisSeance: rien })).toEqual(['* Créer une routine', 'Retrouver mes séances qui reviennent',
      'En faire une depuis une séance passée', 'Ou commencer une séance libre']);
  });
});

describe('M26 — le bonhomme des muscles', () => {
  const carte = (x) => Rendu.rendreBonhomme(document.createElement('div'), Object.assign({ libelles: Semaine.LIBELLES_MUSCLE, sexe: 'homme',
    volume: { deltoide_lateral: 6, deltoide_anterieur: 5, deltoide_posterieur: 2, grand_dorsal: 7 } }, x));
  test('le haut de l’échelle nomme la partie qu’il mesure sur une séance ; sur « Volume par muscle », le nombre seul (le relevé dessous dit le groupe)', () => {
    expect(carte({ travailles: true }).querySelector('.bh-legende').lastChild.textContent).toBe('Épaules : 13 séries');
    expect(carte().querySelector('.bh-legende').lastChild.textContent).toBe('13 séries');
    expect(carte({ volume: {} }).querySelector('.bh-legende').lastChild.textContent).toBe('0 série');
  });
  test('une séance : ses muscles ; « Volume par muscle » : le dessin seul, le relevé par groupes est dessous', () => {
    const c = carte({ travailles: true });
    expect(c.querySelectorAll('.bh-liste li').length).toBe(4);
    expect(carte().querySelector('.bh-liste,.bh-sous,.eq-titre')).toBeNull();
  });
  test('la silhouette : le choix de l’appareil, sinon le profil, sinon celle par défaut', () => {
    const lue = (stock, sexe) => bac(['silhouetteDite', 'lireSilhouette'], { racine: { localStorage: { getItem: () => stock } }, CLE_SILHOUETTE: 'x', Silhouettes, profil: { sexe } }).lireSilhouette();
    expect(lue(null, 'femme')).toBe('femme');
    expect(lue('homme', 'femme')).toBe('homme');
    expect(lue(null, 'non_precise')).toBe(Silhouettes.DEFAUT);
  });
  test('le détail d’une séance : les exercices avant les muscles', () => {
    const d = lire('js/rendu.js').match(/\n  function rendreDetail\([\s\S]*?\n  \}/)[0];
    expect(d.indexOf('rendreBloc(')).toBeGreaterThan(0);
    expect(d.indexOf('rendreBonhomme(')).toBeGreaterThan(d.indexOf('rendreBloc('));
  });
});

describe('L21 — le retour du téléphone pendant « Réorganiser »', () => {
  const mode = (x) => {
    const journal = [];
    const ctx = bac(['ordreDeplace', 'ordreADire', 'reculerDeLaReorganisation'], Object.assign({ reorgPrevenu: null, reorgOrdre: null, brouillon: null, seance: null,
      annulerReorganisation: () => journal.push('annule'), rendrePiedReorg: () => journal.push('dit') }, x));
    ctx.reculerDeLaReorganisation(); ctx.reculerDeLaReorganisation();
    return journal;
  };
  const s = { exercices: [] }, a = { id: 'a' }, b = { id: 'b' };
  test('rien n’a bougé : il sort ; un ordre déplacé se dit d’abord, puis s’abandonne', () => {
    expect(mode({ surfaceReorg: () => 'seance', reorgDepart: s, seance: s })[0]).toBe('annule');
    expect(mode({ surfaceReorg: () => 'seance', reorgDepart: s, seance: { exercices: [] } })).toEqual(['dit', 'annule']);
    expect(mode({ surfaceReorg: () => 'routine', reorgDepart: [a, b], brouillon: { exercices: [a, b] } })[0]).toBe('annule');
    expect(mode({ surfaceReorg: () => 'routine', reorgDepart: [a, b], brouillon: { exercices: [b, a] } })).toEqual(['dit', 'annule']);
    expect(mode({ surfaceReorg: () => 'bibliotheque', reorgDepart: ['a', 'b'], reorgOrdre: ['a', 'b'] })[0]).toBe('annule');
    expect(mode({ surfaceReorg: () => 'bibliotheque', reorgDepart: ['a', 'b'], reorgOrdre: ['b', 'a'] })).toEqual(['dit', 'annule']);
  });
  test('un onglet touché pendant le mode : le premier le dit et reste là, le second abandonne l’ordre et part', () => {
    const onglet = (x) => {
      const journal = [];
      const ctx = bac(['ordreDeplace', 'ordreADire', 'ongletRetenu'], Object.assign({ modeModifier: true, reorgEnCours: false, reorgPrevenu: null,
        surfaceReorg: () => 'bibliotheque', reorgDepart: ['a', 'b'], reorgOrdre: ['b', 'a'], seance: null, brouillon: null,
        abandonnerLOrdre: () => journal.push('abandonne'), rendrePiedReorg: () => journal.push('dit') }, x));
      return [ctx.ongletRetenu(), ctx.ongletRetenu(), journal.join()];
    };
    expect(onglet({})).toEqual([true, false, 'dit,abandonne']);
    expect(onglet({ reorgOrdre: null })[0]).toBe(false);      // rien n'a bougé
    expect(onglet({ modeModifier: false })).toEqual([false, false, '']);
    expect(onglet({ reorgEnCours: true })).toEqual([false, false, '']);
    expect(APP).toMatch(/addEventListener\('click', function \(\) \{\n        if \(ongletRetenu\(\)\) return;\n        fermerVoile\(\);/);
  });
  test('ranger ses routines : la liste seule, rien qui emmène ailleurs', () => {
    expect(extraire('rendreSaisie')).toMatch(/toggle\('rangement', !seance && modeModifier\)/);
    expect(CSS).toMatch(/#vue-saisie\.rangement > :not\(\.entete\):not\(#liste-routines\),#vue-saisie\.rangement \.entete \.actions\{display:none\}/);
  });
  test('le pied dit l’alerte à la place de l’aide ; flèches et poignée à 44 px', () => {
    const c = document.createElement('div');
    Rendu.rendrePiedReorganisation(c, { alerte: 'Pas enregistré.', surAnnuler: rien, surEnregistrer: rien });
    expect(c.querySelector('[role="alert"]').textContent).toBe('Pas enregistré.');
    expect(CSS).toMatch(/\}\n\.reorg-aide\.alerte\{/);   // une règle à elle, jamais dans le corps de la précédente
    expect(CSS).toMatch(/\n\.geste\{width:44px;height:44px;/);
    expect(CSS).toMatch(/\n\.poignee\{width:44px;height:44px;/);
  });
});

test('M25, M27 — une autre semaine se marque ; « Peser » vit hors de la courbe, donc sans aucune pesée aussi', () => {
  expect(extraire('rendreSemaine')).toMatch(/toggle\('autre-semaine', !Semaine\.memeSemaine/);
  expect(CSS).toMatch(/\.autre-semaine :is\(#prochaine-seance,#coach-accueil,/);
  expect(lire('index.html')).toMatch(/<button id="btn-peser"[^>]*>Peser<\/button>\s*<div id="courbe-poids">/);
  expect(APP).toMatch(/\$\('btn-peser'\)\.addEventListener\('click', ouvrirPeseeProfil\)/);
});
