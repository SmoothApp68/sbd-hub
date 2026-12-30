/** @jest-environment node */
// 30/12/2026 — Mon coach : changer « Séances par semaine » ou « Durée d'une séance » propose de refaire le programme quand il en suit une autre
// (delta `2026-12-30-seance-et-refaire-mon-programme.md`). Avant, le réglage changeait et le programme restait, sans un mot.
const fs = require('fs'), path = require('path'), vm = require('vm');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/generateur.js');
const Profil = require('../../v2/js/profil.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (n) => APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'))[0];
const sec = (t) => t.replace(/\u00a0/g, ' ');

function bac(o) {
  const j = { ecrits: [], ferme: 0, refaire: 0, vues: [] };
  const ctx = {
    Profil, Moteur, Modele, Parler: { PHRASE_PRE: 'pre' }, Reco: { vue: () => null }, seance: o.seance || null, ecranCourant: o.ecran || 'profil',
    profil: Object.assign({ seances_par_semaine: 2, duree_seance_min: 45, temps_reponse: 'max', intention: 'progresser' }, o.profil),
    routinesDuProgramme: () => ({ routines: Array(o.n === undefined ? 2 : o.n).fill({}), coach: o.coach !== false }),
    optionsNombre: () => [], valeurProfil: () => null, defObjet: (c, v) => ({ [c]: v }), $: () => null,
    ecrireProfil: (c) => { j.ecrits.push(c); Object.assign(ctx.profil, c); }, fermerVoile: () => { j.ferme++; }, refaireMonProgramme: () => { j.refaire++; },
    ouvrirFeuilleProfil: () => ctx.feuilleProfil(null), feuilleProfil: null,
    Rendu: { rendreFeuilleChoix: (c, v) => j.vues.push(v), rendreFeuilleConfirmer: (c, v) => { ctx.question = v; } }
  };
  vm.createContext(ctx);
  vm.runInContext(extraire('ouvrirRythmeProfil'), ctx);
  return { ctx, j, choisir: (cle, v) => { vm.runInContext(`ouvrirRythmeProfil('${cle}')`, ctx); j.vues[0].surChoix(v); return ctx.question; } };
}

test('⚠️ DISCRIMINANT — 2 séances au programme, 3 visées : c’est écrit, puis la question ; « Refaire » ouvre les écrans, « Garder » ferme', () => {
  const b = bac({}), q = b.choisir('seances_par_semaine', 3);
  expect(b.j.ecrits).toEqual([{ seances_par_semaine: 3 }]);
  expect([q.titre, sec(q.aide), q.libelle, q.libelleAnnuler]).toEqual(['Tu vises maintenant 3 séances', 'Ton programme, lui, en a toujours 2. Le refaire pour 3 séances ?', 'Refaire mon programme', 'Garder mon programme']);
  expect(b.j.ferme).toBe(0);
  q.surAnnuler(); expect([b.j.ferme, b.j.refaire]).toEqual([1, 0]);
  q.surConfirmer(); expect(b.j.refaire).toBe(1);
});
test('la durée : la même question, avec celle d’avant ; sans durée d’avant, aucun nombre inventé', () => {
  const q = bac({}).choisir('duree_seance_min', 60);
  expect([sec(q.titre), sec(q.aide)]).toEqual(['Tu vises maintenant 60 min', 'Ton programme, lui, est toujours fait pour 45 min. Le refaire pour 60 min ?']);
  expect(sec(bac({ profil: { duree_seance_min: null } }).choisir('duree_seance_min', 60).aide)).toBe('Ton programme, lui, n’a pas changé. Le refaire pour 60 min ?');
});
test.each([
  ['le programme a déjà ce nombre', {}, 'seances_par_semaine', 2],
  ['un nombre que le programme ne sait pas construire', {}, 'seances_par_semaine', 7],
  ['ses propres séances, pas celles du coach', { coach: false }, 'seances_par_semaine', 3],
  ['une séance ouverte', { seance: {} }, 'seances_par_semaine', 3],
  ['depuis « Parler au coach », qui répond lui-même', { ecran: 'parler' }, 'seances_par_semaine', 3],
  ['« Juste un carnet »', { profil: { intention: 'entretien' } }, 'seances_par_semaine', 3],
  ['« J’ai de la marge » : la durée ne limite pas le programme', { profil: { temps_reponse: 'marge' } }, 'duree_seance_min', 60],
  ['la même durée', {}, 'duree_seance_min', 45]
])('aucune question : %s', (n, o, cle, v) => {
  const b = bac(o);
  expect(b.choisir(cle, v)).toBeUndefined();
  expect([b.j.ecrits.length, b.j.ferme]).toEqual([1, 1]);
});
