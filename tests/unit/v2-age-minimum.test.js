/** @jest-environment node */
// 24/12/2026 (M71) — l'âge minimum : un nombre, lu partout ; une date déjà enregistrée n'est ni bloquée ni effacée.
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const M = require('../../v2/js/mentions.js');
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
const JOUR = new Date(2026, 11, 24);

describe('une seule source', () => {
  test('la page Santé et la case de l’inscription disent l’âge de profil.js', () => {
    expect(M.SANTE).toContain(Profil.PHRASE_AGE_MINIMUM);
    expect(lire('index.html')).toContain('J’ai ' + Profil.AGE_MINIMUM + ' ans ou plus');
    expect(lire('js/mentions.js')).not.toMatch(/AGE_MINIMUM = /);
  });
});

describe('la saisie', () => {
  test('18 ans aujourd’hui : oui ; 18 ans demain : non, avec la phrase de la page', () => {
    expect(Profil.naissanceValide('2008-12-24', JOUR)).toBe('2008-12-24');
    expect(Profil.naissanceValide('2008-12-25', JOUR)).toBe(null);
    expect(Profil.refusDeNaissance('2008-12-25', JOUR)).toBe(Profil.PHRASE_AGE_MINIMUM);
    expect(Profil.refusDeNaissance('2030-01-01', JOUR)).toBe('Une date de naissance plausible.');
    expect(Profil.refusDeNaissance('', JOUR)).toBe('Une date de naissance plausible.');
  });
});

describe('un compte qui a déjà une date de moins de 18 ans', () => {
  const p = { id: 'u1', date_naissance: '2010-05-12' };
  test('elle se lit comme avant, et le questionnaire ne la réécrit ni ne l’efface', () => {
    expect(Profil.age(p.date_naissance, JOUR)).toBe(16);
    expect(Profil.preparerChamps(p, { date_naissance: p.date_naissance, taille_cm: 170 }, JOUR)).toEqual({ taille_cm: 170 });
  });
  test('la feuille du Profil garde une date pas touchée', () => {
    expect(lire('js/app.js')).toMatch(/gardee \? null : Profil\.refusDeNaissance/);
  });
});
