/** @jest-environment jsdom */
//
// 26/12/2026 — LA LISTE D'ATTENTE (specs/deltas/2026-12-26-liste-attente.md).
const fs = require('fs');
const path = require('path');
global.THModele = require('../../v2/js/modele.js');
global.THProfil = require('../../v2/js/profil.js');
global.THQuestionnaire = require('../../v2/js/questionnaire.js');
const Liste = require('../../v2/js/liste-attente.js');

const plein = { telephone: 'android', email: 'a@gmail.com', objectif: 'muscle', depuis: 'commence', frequence: '1', outil: 'aucun', majeur: true };

test('rien ne manque à un formulaire plein ; chaque trou se dit', () => {
  expect(Liste.manques(plein)).toEqual({});
  expect(Object.keys(Liste.manques({ email: '' }))).toEqual(['telephone', 'email', 'objectif', 'depuis', 'frequence', 'outil', 'majeur']);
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
test('l’objectif : les cinq clés de l’app, les mêmes dans la base', () => {
  const v213 = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_213_liste_attente_objectif.sql'), 'utf8');
  const base = v213.match(/check \(objectif in \(([^)]*)\)\)/)[1].split(',').map((v) => v.trim().replace(/'/g, '')).sort();
  expect(Liste.OBJECTIFS.map((o) => o.cle).sort()).toEqual(base);
  expect(THProfil.OBJECTIFS.map((o) => o.cle).sort()).toEqual(base);
});
test('31/12 : le remplissage automatique écrit dans TOUS les champs, l’inscription part quand même, sans champ caché', async () => {
  document.body.innerHTML = '<div id="x"></div>';
  if (!global.crypto || !global.crypto.randomUUID) Object.defineProperty(global, 'crypto', { configurable: true, value: { randomUUID: () => 'cle' } });
  global.scrollTo = () => {};
  const x = document.getElementById('x'), envois = [];
  Liste.ouvrir(x, { verifier() {}, inscrire: (c, r) => { envois.push(r); return Promise.resolve(); }, retirer: () => Promise.resolve(), retour() {} });
  x.querySelectorAll('input:not([type=checkbox])').forEach((c) => { c.value = 'a@gmail.com'; c.dispatchEvent(new Event('input', { bubbles: true })); });
  ['telephone', 'objectif', 'depuis', 'frequence', 'outil'].forEach((q) => x.querySelector('[data-' + q + ']').click());
  x.querySelector('#la-majeur').click();
  x.querySelector('.principal').click();
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  expect(envois).toHaveLength(1);
  expect(envois[0].email).toBe('a@gmail.com');
  expect(envois[0].piege || '').toBe('');
  expect(x.textContent).toContain('Tu es sur la liste.');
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
  ['confidentialite.html', 'js/mentions.js'].forEach((f) => expect(lis(f)).toContain('(téléphone, objectif, ancienneté, séances par semaine, outil de notes, 18 ans ou plus)'));
  expect(lis('confidentialite.html')).toMatch(/à t’inviter et à te prévenir à l’ouverture à tous[^<]*effacées après ce message d’ouverture, au plus tard dans 12 mois/);
});
