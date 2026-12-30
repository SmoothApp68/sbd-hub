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
  ['liste_pleine', 'liste_trop_vite', 'TypeError: Failed to fetch', 'autre chose'].forEach((m) => expect(Liste.phraseDErreur({ message: m })).toMatch(/restent à l’écran/));
  expect(Liste.phraseDErreur({ message: 'liste_pleine' })).not.toBe(Liste.phraseDErreur({ message: 'liste_trop_vite' }));
});
const SQL = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_200_liste_attente.sql'), 'utf8');

test('la base n’accepte que les valeurs proposées à l’écran, les mêmes des deux côtés', () => {
  [['telephone', Liste.TELEPHONES], ['depuis', THQuestionnaire.DEPUIS], ['frequence', Liste.FREQUENCES], ['outil', Liste.OUTILS]].forEach(([colonne, options]) => {
    const liste = SQL.match(new RegExp('check \\(' + colonne + ' in \\(([^)]*)\\)\\)'))[1];
    expect(liste.split(',').map((v) => v.trim().replace(/'/g, ''))).toEqual(options.map((o) => o.cle));
  });
});
test('table fermée, et une adresse ne change que depuis l’écran qui l’a inscrite', () => {
  expect(SQL).toMatch(/revoke all on public\.liste_attente from public, anon, authenticated/);
  expect(SQL).toMatch(/enable row level security/);
  expect(SQL).toMatch(/where liste_attente\.cle = excluded\.cle;/);
  expect(SQL).not.toMatch(/set cle =/);
  expect(SQL).toMatch(/cron\.schedule\('liste-attente-purge'/);
});
test('la promesse est la même partout : invité, puis prévenu à l’ouverture, puis effacé', () => {
  const lis = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
  const ecran = lis('js/liste-attente.js');
  expect(ecran).toContain('On cherche des testeurs : tes réponses nous aident à les choisir. Et dans tous les cas, on t’écrit dès que l’app ouvre à tout le monde.');
  expect(ecran).toContain('Surveille tes mails, indésirables compris : on t’écrit si on te choisit, et quand l’app ouvre à tout le monde.');
  expect(ecran).toContain('à t’inviter et à te prévenir à l’ouverture à tous. Effacés après ce message, au plus tard dans 12 mois.');
  expect(lis('confidentialite.html')).toMatch(/à t’inviter et à te prévenir à l’ouverture à tous[^<]*effacées après ce message d’ouverture, au plus tard dans 12 mois/);
});
