/** @jest-environment jsdom */
//
// 26/12/2026 — LA LISTE D'ATTENTE (specs/deltas/2026-12-26-liste-attente.md).
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THProfil = require('../../v2/js/profil.js');
global.THQuestionnaire = require('../../v2/js/questionnaire.js');
const Liste = require('../../v2/js/liste-attente.js');

const plein = { telephone: 'android', email: 'a@gmail.com', depuis: 'commence', frequence: '1', outil: 'aucun', majeur: true };

test('rien ne manque à un formulaire plein ; chaque trou se dit', () => {
  expect(Liste.manques(plein)).toEqual({});
  expect(Object.keys(Liste.manques({ email: '' }))).toEqual(['telephone', 'email', 'depuis', 'frequence', 'outil', 'majeur']);
  expect(Liste.manques(Object.assign({}, plein, { email: 'a@gmail' })).email).toBe('Cette adresse n’est pas complète.');
});
test('18 ans : seule la case cochée compte', () => {
  expect(Liste.manques(Object.assign({}, plein, { majeur: 'oui' })).majeur).toBeTruthy();
});
test('hors Gmail sur Android : un mot, aucun blocage ; iPhone : la phrase sur l’ordre des places', () => {
  expect(Liste.noteEmail('android', 'a@exemple.fr')).toMatch(/Play Store/);
  expect(Liste.noteEmail('android', 'a@gmail.com')).toBe('');
  expect(Liste.noteEmail('iphone', '')).toMatch(/Android/);
  expect(Liste.manques(Object.assign({}, plein, { email: 'a@exemple.fr' }))).toEqual({});
});
test('un échec dit que rien n’est perdu', () => {
  ['liste_pleine', 'TypeError: Failed to fetch', 'autre chose'].forEach((m) => expect(Liste.phraseDErreur({ message: m })).toMatch(/gardées/));
});
test('les clés envoyées tiennent dans ce que la base accepte', () => {
  const sql = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_199_liste_attente.sql'), 'utf8');
  [...Liste.TELEPHONES, ...Liste.FREQUENCES, ...Liste.OUTILS, ...THQuestionnaire.DEPUIS].forEach((o) => expect(o.cle.length).toBeLessThanOrEqual(20));
  expect(sql).toMatch(/length\(telephone\) between 1 and 20/);
  expect(sql).toMatch(/revoke all on public\.liste_attente from public, anon, authenticated/);
  expect(sql).toMatch(/enable row level security/);
});
