/** @jest-environment jsdom */
'use strict';
// 23/12/2026 — la revue des écrans, côté social (M33, M34, M39, M40, M42, M44, L31, L33 à L35).
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/' + f), 'utf8');
const app = lire('js/app.js'), css = lire('styles.css');
const Social = require('../../v2/js/social.js');
['modele', 'semaine', 'palier', 'moteur', 'routines', 'rendu'].forEach((m) => { try { require('../../v2/js/' + m + '.js'); } catch (e) { /* ordre des modules */ } });
const R = () => window.THRendu;
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
let cible;
beforeEach(() => { document.body.innerHTML = '<div id="c"></div>'; cible = document.getElementById('c'); });

describe('les commentaires, ouverts puis fermés', () => {
  function ouvrir(l, fil, liste) {
    const bac = { apres: null, dessins: 0 };
    const f = new Function('bac', '$', 'social', 'userId', 'Modele', 'Social', 'fermerVoile', 'liste',
      'var comm = null; function ouvrirVoile(n, apres) { bac.apres = apres; } function dessinerCommentaires() {} function envoyerCommentaire() {} function dessinerFil() { bac.dessins++; }' +
      'function chargerCommentaires() { comm.liste = liste; }' + extraire('vueCommentaires') + extraire('ouvrirCommentaires') +
      'return { ouvrir: ouvrirCommentaires, vue: vueCommentaires };');
    const o = f(bac, () => ({ classList: { add() {} } }), { fil }, () => 'moi', { quand: () => '' }, Social, () => {}, liste);
    o.ouvrir(l);
    return { bac, vue: o.vue() };
  }
  test('depuis l’Activité : un vrai titre, jamais « undefined »', () => {
    expect(ouvrir({ session_id: 's1', titre: 'Haut A', mienne: true }, null, []).vue.titre).toBe('Ta séance · Haut A');
    expect(ouvrir({ session_id: 's1', titre: null, mienne: false }, null, []).vue.titre).toBe('Séance');
    expect(ouvrir({ session_id: 's1', pseudo: 'leo', titre: 'Bas B' }, null, []).vue.titre).toBe('leo · Bas B');
  });
  test('fermer met le nombre à jour sur la carte et ne relit pas le fil (la position reste)', () => {
    const fil = [{ session_id: 's1', nb_commentaires: 0 }, { session_id: 's2', nb_commentaires: 4 }];
    const { bac } = ouvrir({ session_id: 's1', pseudo: 'leo' }, fil, [{ id: 1 }, { id: 2, supprime: true }, { id: 3, parent_id: 1 }]);
    bac.apres();
    expect(fil.map((x) => x.nb_commentaires)).toEqual([2, 4]);
    expect(bac.dessins).toBe(1);
    expect(extraire('ouvrirCommentaires')).not.toMatch(/rendreFil\(/);
  });
});

test('Se comparer : un échec se dit seul, sans « Chargement… » derrière', () => {
  const vue = (o) => Object.assign({ etat: 'ok', profil: { pseudo: 'leo' }, pseudo: 'leo', periodes: [], chargement: true }, o);
  R().rendreComparaison(cible, vue({ message: 'Il faut le réseau pour voir la comparaison.' }));
  expect(cible.textContent).toContain('Il faut le réseau');
  expect(cible.textContent).not.toContain('Chargement');
  R().rendreComparaison(cible, vue());
  expect(cible.textContent).toContain('Chargement');
});

test('Activité : « Tout lu » qui échoue se dit ; une ligne qui s’ouvre est un bouton, au clavier aussi', () => {
  let ouvertes = 0;
  R().rendreActivite(cible, { etat: 'ok', nonLues: 1, message: 'Il faut le réseau pour tout marquer comme lu.',
    lignes: [{ genre: 'commentaire', pseudo: 'leo', phrase: 'a commenté', quand: '', surProfil() {}, surOuvrir() { ouvertes++; } }] });
  expect(cible.querySelector('.s-erreur').textContent).toContain('tout marquer comme lu');
  const l = cible.querySelector('.s-phrase');
  expect([l.getAttribute('role'), l.tabIndex]).toEqual(['button', 0]);
  l.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
  l.click();
  expect(ouvertes).toBe(2);
});

test('groupe : « Écrire… » est le premier bouton de la rangée qui défile', () => {
  R().rendreGroupeSeance(cible, { groupe: { titre: 'Groupe · 2', pastilles: [], lignes: [], rapides: [{ texte: 'Belle', sur() {} }], max: 140, surMuet() {}, surQuitter() {}, surEcrire() {} } });
  expect([...cible.querySelectorAll('.g-choix button')].map((b) => b.textContent)).toEqual(['Écrire…', 'Belle']);
});

test('une classe, un usage : `.s-choix` reste une rangée, et le bouton « Commenter » n’est pas un commentaire', () => {
  expect((css.match(/^\.s-choix\{[^}]*flex-direction:column/gm) || [])).toHaveLength(0);
  expect(css).toMatch(/\.s-apercu-carte\{display:flex;flex-direction:column/);
  expect(lire('js/rendu.js')).toMatch(/'s-b3 s-commenter'/);
});

test('« Suivre » partout : ni « S’abonner » ni « s’abonner à toi » à l’écran', () => {
  ['js/app.js', 'js/social.js', 'js/rendu.js'].forEach((f) => expect(lire(f)).not.toMatch(/[Ss]’abonner/));
});
