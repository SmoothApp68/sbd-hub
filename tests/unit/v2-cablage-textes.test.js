/** @jest-environment node */
//
// Lot « câblage » G2 — des phrases et des bornes écrites UNE fois, lues partout, sans qu'un mot visible change.
//   · les bornes d'un nom de guilde (3 à 24) et d'un message de groupe (1 à 140) vivent dans `social.js` ;
//   · la phrase « Ta routine a changé depuis : je recalcule. » est une constante d'`app.js`.
// Les textes sont épinglés : les changer est une décision de produit, pas un câblage.

global.self = global;
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const Social = require('../../v2/js/social.js');

describe('guilde : les bornes et leurs phrases', () => {
  test('les textes visibles sont ceux d’avant, octet pour octet', () => {
    expect(Social.PHRASE_NOM_GUILDE).toBe('Le nom fait de 3 à 24 caractères.');
    expect(Social.PHRASE_MESSAGE_GROUPE).toBe('Un message fait de 1 à 140 caractères.');
  });
  test('les bornes décident vraiment : 2 et 25 caractères refusés, 3 et 24 acceptés', () => {
    expect(Social.NOM_GUILDE_MIN).toBe(3);
    expect(Social.NOM_GUILDE_MAX).toBe(24);
    expect(Social.nomDeGuilde('ab')).toBeNull();
    expect(Social.nomDeGuilde('abc')).toBe('abc');
    expect(Social.nomDeGuilde('a'.repeat(24))).toBe('a'.repeat(24));
    expect(Social.nomDeGuilde('a'.repeat(25))).toBeNull();
    expect(Social.messageValide('a'.repeat(Social.MESSAGE_MAX))).not.toBeNull();
    expect(Social.messageValide('a'.repeat(Social.MESSAGE_MAX + 1))).toBeNull();
  });
  test('app.js lit les phrases du social et n’écrit plus les bornes', () => {
    const app = lire('v2/js/app.js');
    expect(app).not.toMatch(/Le nom fait de 3 à 24/);
    expect(app).not.toMatch(/Un message fait de 1 à 140/);
    expect(app).toMatch(/Social\.PHRASE_NOM_GUILDE/);
    expect(app).toMatch(/Social\.PHRASE_MESSAGE_GROUPE/);
  });
  test('rendu.js garde son placeholder et son maxLength (il ne lit pas le social) : gardés par ce test', () => {
    const rendu = lire('v2/js/rendu.js');
    expect(rendu).toContain("champ.maxLength = " + Social.NOM_GUILDE_MAX + ";");
    expect(rendu).toContain("'Nom de la guilde (" + Social.NOM_GUILDE_MIN + " à " + Social.NOM_GUILDE_MAX + " caractères)'");
  });
});

describe('app.js : « Ta routine a changé depuis »', () => {
  test('une seule écriture de la phrase, quatre lecteurs', () => {
    const app = lire('v2/js/app.js');
    expect(app.match(/Ta routine a changé depuis : je recalcule\./g)).toHaveLength(1);
    expect(app).toContain("var PHRASE_ROUTINE_CHANGEE = 'Ta routine a changé depuis : je recalcule.';");
    expect(app.match(/(texte: |dire\()PHRASE_ROUTINE_CHANGEE/g)).toHaveLength(4);
  });
});
