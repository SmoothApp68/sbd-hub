//
// 31/12/2026 — ce que compte la durée d'une séance, dit partout où on la choisit : séries de chauffe dedans, échauffement et étirements en plus.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/moteur.js');
require('../../v2/js/rendu.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Q = require('../../v2/js/questionnaire.js');
require('../../v2/js/generateur.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const sp = (t) => String(t).replace(/\u00a0/g, ' ');
const SUITE = ' de musculation, séries de chauffe comprises. L’échauffement et les étirements s’ajoutent.';
const puces = (rep, quoi) => Q.vueDe('temps', Object.assign({ rep: Object.assign(Q.reponsesInitiales({}, {}), rep), textes: {}, erreurs: {} }, quoi)).blocs.find((b) => b.cle === 'duree');

describe('La phrase sous la durée', () => {
  test('elle porte la durée choisie, et reste vraie sans choix', () => {
    expect(sp(Profil.phraseDeLaDuree(30))).toBe('30 min' + SUITE);
    expect(Profil.phraseDeLaDuree(null)).toBe('Le temps' + SUITE);
  });
  test('⚠️ à l’inscription comme dans « Refaire mon programme »', () => {
    [{ court: true, blocs: Q.blocsDInscription({ objectif: 'muscle', aDesRoutines: false }) }, { refaire: true }].forEach((quoi) => {
      expect(sp(puces({ duree: 45 }, quoi).note)).toBe('45 min' + SUITE);
      expect(puces({ duree: null }, quoi).note).toBe('Le temps' + SUITE);
    });
  });
  test('« Moins en ce moment » : la durée cochée', () => {
    expect(sp(Profil.pucesDeMoins(60, 75, 45).note)).toBe('45 min' + SUITE);
    expect(Profil.pucesDeMoins(null, 75, null).note).toBe('Le temps' + SUITE);
  });
  test('⚠️ une seule écriture de la phrase, lue par la feuille du Profil', () => {
    expect(APP).toContain("note: seances ? null : Profil.phraseDeLaDuree(");
    expect(APP).not.toContain('séries de chauffe comprises. L’échauffement');
  });
  test('⚠️ dessinée sous les puces et sous la liste, une seule fois', () => {
    const n = document.createElement('div');
    window.THRendu.rendreFeuilleChoix(n, { titre: 'Durée d’une séance', options: [{ cle: 30, libelle: '30 min' }], valeur: 30, note: Profil.phraseDeLaDuree(30), surChoix() {}, surAnnuler() {} });
    expect([...n.querySelectorAll('.q-note')].map((x) => sp(x.textContent))).toEqual(['30 min' + SUITE]);
    const moins = Profil.pucesDeMoins(null, 75, 45);
    window.THRendu.rendreFeuilleChoix(n, { titre: 'Mon temps', options: [{ cle: 'moins', libelle: 'Moins', apres: moins }], valeur: 'moins', surChoix() {}, surPuce() {}, surAnnuler() {} });
    expect([...n.querySelectorAll('.q-puces .q-note')].map((x) => sp(x.textContent))).toEqual(['45 min' + SUITE]);
  });
});
