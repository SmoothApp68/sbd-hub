//
// NAVIGATION PR 2 (20/12/2026, maquette J) — les allègements de S'entraîner et de Programme :
//   · la silhouette de la semaine sur TROIS chiffres (séries, volume, records ; la durée est dans le graphique du Profil) ;
//   · « Aujourd'hui » avec son « ⋯ » (le menu : J'ai peu de temps, Autre routine, séance vide) — voir aussi v2-vivant-accueil ;
//   · « 1 chose à faire dans Programme » (une ligne sur S'entraîner) et le point sur l'onglet Programme : UN nombre, `aFaireDeProgramme` ;
//   · la ligne de synchro ne se montre que s'il y a quelque chose à dire.
require('../../v2/js/modele.js');
require('../../v2/js/rendu.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { extraire } = require('./aide-profil-ecran.js');

const HTML = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

describe('la ligne « N chose(s) à faire dans Programme »', () => {
  test('le rendu : la phrase, un geste ; sans nombre, la ligne se cache', () => {
    const c = document.createElement('div');
    const surChoix = jest.fn();
    window.THRendu.rendreAFaireDeProgramme(c, { libelle: '1 chose à faire dans Programme', surChoix });
    expect(c.hidden).toBe(false);
    expect(c.querySelector('.a-faire-ligne').textContent).toBe('1 chose à faire dans Programme ›');
    c.querySelector('.a-faire-ligne').click();
    expect(surChoix).toHaveBeenCalledTimes(1);
    window.THRendu.rendreAFaireDeProgramme(c, null);
    expect(c.hidden).toBe(true);
    expect(c.children.length).toBe(0);
  });

  function compter(options) {
    const o = Object.assign({ seance: null, code: 'ok', items: [], deraille: null, brouillon: null, carnet: false }, options);
    const ctx = {
      seance: o.seance, etatRoutines: { code: o.code }, profil: {},
      itemsDeFinDeCycle: () => o.items,
      Moteur: { coachSeTait: () => o.carnet, jourCivil: () => '2026-12-20' },
      Deraille: { semaineQuiDeraille: () => o.deraille }, entreeDeLaSemaine: () => ({}),
      Routines: { brouillonsASignaler: () => (o.brouillon ? [].concat(o.brouillon) : []) }, brouillonLocal: null, Date
    };
    vm.createContext(ctx);
    ['cleDeCarteDeCycle', 'cleDeCarteDeBrouillon', 'cartesAFaire', 'cartesAFaireVisibles', 'aFaireDeProgramme'].forEach((f) => vm.runInContext(extraire(f), ctx));
    vm.runInContext('var aFaireTout = ' + (o.tout ? 'true' : 'false') + ';', ctx);
    return o.retour === 'liste' ? ctx : ctx.aFaireDeProgramme();
  }

  test('il compte les cartes « À faire » : une fin de bloc, une semaine qui déraille, un brouillon', () => {
    expect(compter({})).toBe(0);
    expect(compter({ items: [{ dossier: 'A', fin: { x: 1 } }] })).toBe(1);
    expect(compter({ items: [{ dossier: 'A', variations: [{ v: 1 }] }, { dossier: null, bilanTest: { x: 1 } }], deraille: { titre: 't' }, brouillon: { id: 'b' } })).toBe(4);
  });
  test('une ligne « Fait : … » (annulation) n\'est pas une chose à faire', () => {
    expect(compter({ items: [{ dossier: 'A', variations: [], fait: { texte: 'ok' } }] })).toBe(0);
  });
  test('zéro pendant une séance, avant la lecture des routines ; la semaine qui déraille se tait en « Juste un carnet »', () => {
    expect(compter({ seance: { id: 's' }, items: [{ fin: {} }] })).toBe(0);
    expect(compter({ code: 'charge', items: [{ fin: {} }] })).toBe(0);
    expect(compter({ carnet: true, deraille: { titre: 't' } })).toBe(0);
  });
  test('PR 3 : UNE carte à la fois (la première de la liste), « N autres » ouvre le reste ; le nombre reste celui de la liste entière', () => {
    const o = { items: [{ dossier: 'A', fin: { x: 1 } }, { dossier: 'A', variations: [{ v: 1 }] }, { dossier: 'B', variations: [], fait: { texte: 'ok' } }], deraille: { titre: 't' }, brouillon: { id: 'b' }, retour: 'liste' };
    const replie = compter(o);
    expect(replie.aFaireDeProgramme()).toBe(4);
    expect(replie.cartesAFaireVisibles().map((c) => c.cle)).toEqual(['brouillon:b']);
    const ouvert = compter(Object.assign({}, o, { tout: true }));
    expect(ouvert.cartesAFaireVisibles().map((c) => c.cle)).toEqual(['brouillon:b', 'fin:A', 'var:A', 'semaine']);
    // 24/12/2026 — ce que la personne vient d'écrire passe devant ; le reste garde l'ordre d'avant (le bilan, les fins de bloc, la semaine)
    expect(compter(Object.assign({}, o, { items: [{ dossier: null, bilanTest: { x: 1 } }, o.items[0]], retour: 'liste' })).cartesAFaire().map((c) => c.cle))
      .toEqual(['brouillon:b', 'bilan', 'fin:A', 'semaine']);
  });
  test('PR 3 : app.js — les trois cartes et le point lisent la même liste ; le conteneur « autres » existe', () => {
    expect(HTML).toContain('<div id="a-faire-autres" hidden></div>');
    expect(APP).toContain("carteAFaireVisible('semaine')");
    expect(APP).toContain('carteAFaireVisible(cleDeCarteDeBrouillon(b))');
    expect(APP).toContain('var visibles = cartesAFaireVisibles();');
    expect(APP).toContain('function aFaireDeProgramme() { return cartesAFaire().length; }');
  });
  test('index.html : le conteneur sous « Décharger » ; app.js : UNE lecture pour le point et la ligne ; CSS : le point ambre sur l\'onglet', () => {
    expect(HTML).toContain('<div id="a-faire-programme" hidden></div>');
    expect(APP).toContain("tab.classList.toggle('a-faire', n > 0)");
    expect(APP).toContain('Rendu.rendreAFaireDeProgramme(noeud');
    expect(APP).toContain('itemsDeFinDeCycle().filter(function (x) {');   // la même lecture que la liste
    expect(CSS).toContain('.onglet.a-faire::before');
  });
});

describe('la ligne de synchro ne se montre que s\'il y a quelque chose à dire', () => {
  test('« À jour » est caché (le texte reste dans le DOM) ; à envoyer, refusé, hors réseau se voient', () => {
    expect(CSS).toContain('.etat-sync.a-jour{display:none}');
    const c = document.createElement('div');
    window.THRendu.rendreEtat(c, { code: 'a-jour', libelle: 'À jour' });
    expect(c.className).toBe('etat-sync a-jour');
    window.THRendu.rendreEtat(c, { code: 'a-envoyer', libelle: '2 à envoyer' });
    expect(c.className).toBe('etat-sync a-envoyer');
  });
});

describe('la silhouette de la semaine : trois chiffres', () => {
  test('séries, volume, records ; la durée n\'y est plus (elle est dans « Mes chiffres · privé »)', () => {
    const c = document.createElement('div');
    window.THRendu.rendreResumeSemaine(c, { series: 12, volume: '3,4 t', duree_min: 90, records: 2, zones: [], muscles: {}, surChoix: () => {} });
    expect([...c.querySelectorAll('.resume-l')].map((n) => n.textContent)).toEqual(['séries de travail', 'volume', 'records']);
  });
});
