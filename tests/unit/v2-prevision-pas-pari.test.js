/** @jest-environment node */
//
// 31/12/2026 — LE COACH FAIT UNE PRÉVISION, PAS UN PARI (choix d'Aurélien, specs/deltas/2026-12-31-prevision-et-petits-defauts.md). Le mot « pari » reste un nom interne (`paris`, `parier`, la table
// `predictions`, les messages de la garde de développement) ; il ne se lit plus nulle part à l'écran.

const fs = require('fs');
const path = require('path');
const DOSSIER = path.join(__dirname, '../../v2/js');
// Une phrase : un texte entre guillemets où le mot est entouré d'autres mots. Un nom de classe, une clé, un module n'en est pas une.
const PHRASE = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g;
const MOT = /(?:^|[\s«’(])(?:[Pp]aris?|[Pp]arier|[Pp]arié|[Pp]arie|[Mm]isait|[Mm]iser)(?=[\s.,;:»)…]|$|\\u)/;
// Ce qui ne se lit jamais à l'écran : une erreur d'invariant (la garde de développement), un journal de la file d'envoi, un message d'erreur interne.
const INTERNE = /erreurs\.push\(|\berr\(|abandonnée? \(|n\\u2019est pas en base|notes\.push\(|throw \{|pari\(s\) de sa révision|'pari posé '|raisons\.push\('un pari'\)/;
// Le rejeu d'une séance (`?rejeu`), un écran de contrôle qui n'est ouvert à personne d'autre que nous.
const REJEU = /^  function (?:calculerRejeu|controlesRejeu)\(/;
const sansCommentaire = (l) => l.replace(/(^|\s)\/\/.*$/, '');

const phrases = (texte) => { let rejeu = false; return texte.split('\n').reduce((out, l, i) => {
  if (/^  (?:async )?function /.test(l)) rejeu = REJEU.test(l);
  if (rejeu) return out;
  const nue = sansCommentaire(l);
  if (INTERNE.test(nue)) return out;
  (nue.match(PHRASE) || []).forEach((q) => { if (/\s/.test(q) && MOT.test(q.slice(1, -1))) out.push((i + 1) + ' : ' + q); });
  return out;
}, []); };

test('aucun texte affiché ne parle d’un pari du coach', () => {
  const vus = [];
  fs.readdirSync(DOSSIER).filter((f) => /\.js$/.test(f)).forEach((f) => phrases(fs.readFileSync(path.join(DOSSIER, f), 'utf8')).forEach((q) => vus.push(f + ':' + q)));
  expect(vus).toEqual([]);
});
test('la garde voit bien une phrase d’avant, et laisse les noms internes', () => {
  expect(phrases("x = 'Le pari du coach\\u00a0: ' + fin;")).toHaveLength(1);
  expect(phrases("x = 'Je parie sur ' + kg;")).toHaveLength(1);
  expect(phrases("el('p', 'cfb-paris cfb-tenues', k.tenues); a = { paris: [] };")).toEqual([]);
});
