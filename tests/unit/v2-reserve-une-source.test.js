/** @jest-environment node */
//
// 19/12/2026 — cas 15 et 16 de l'audit des branchements : UNE source pour les nombres de réserve (`PRUDENCE.reserve`)
// et UNE part pour « le recul de 5 % au cran » (`RECUL_PART`). Ces gardes lisent le source : réécrire un de ces nombres
// hors de sa source, ou en rouvrir une constante jumelle, fait échouer ce fichier.
process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const sansCommentaires = (t) => t.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');

require('../../v2/js/modele.js');
const Palier = require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const Reserve = require('../../v2/js/reserve.js');

const moteur = sansCommentaires(lire('v2/js/moteur.js'));

describe('15 — les nombres de réserve vivent dans PRUDENCE.reserve', () => {
  test('les clés nommées portent les valeurs d\'avant (octet pour octet)', () => {
    const r = M.PRUDENCE.reserve;
    expect([r.ecartSignal, r.parSeance, r.deRoutine, r.calageUnCran, r.grilleMax]).toEqual([2, 2, 2, 2, 3]);
    expect(M.RESERVE_ECART).toBe(r.ecartSignal);
    expect(M.GARDE_DE_ROUTINE).toBe(r.deRoutine);
  });
  test('les constantes jumelles n\'existent plus', () => {
    ['RESERVE_PAR_SEANCE', 'GROSSE_SERIE_GARDE', 'CALAGE_RESERVE'].forEach((n) => expect(moteur).not.toMatch(new RegExp('\\b' + n + '\\b')));
  });
  test('RESERVE_ECART et GARDE_DE_ROUTINE ne se déclarent plus par un littéral', () => {
    expect(moteur).toMatch(/var RESERVE_ECART = PRUDENCE\.reserve\.ecartSignal;/);
    expect(moteur).toMatch(/var GARDE_DE_ROUTINE = PRUDENCE\.reserve\.deRoutine;/);
  });
  test('le calage lit le bloc, pas « >= 3 » ni « === 2 »', () => {
    expect(moteur).not.toMatch(/reserve >= 3/);
    expect(moteur).not.toMatch(/reserve === 2 \?/);
  });
  test('la garde de la grosse série est la réserve affichée de la ligne Lourd', () => {
    const st = M.structureDeBloc({ zone: 'hypertrophie', grosse_serie: true }, 'squat_barre');
    expect(st.garde).toBe(M.reserveAffichee({ zone: 'lourd', role: 'ligne' }));
  });
  test('palier.js : le haut de la grille de saisie vaut PRUDENCE.reserve.grilleMax (module pur, lien par ce test)', () => {
    expect(Palier.reserveDeSerie({ ressenti: 'reste_3_plus' })).toBe(M.PRUDENCE.reserve.grilleMax);
    expect(Palier.reserveDeSerie({ rpe: 5 })).toBe(M.PRUDENCE.reserve.grilleMax);
    expect(sansCommentaires(lire('v2/js/palier.js'))).not.toMatch(/Math\.min\(3, Math\.max\(0, 10/);
  });
  test('reserve.js ne porte ni table ni plafond de réserve : il lit Palier', () => {
    const src = sansCommentaires(lire('v2/js/reserve.js'));
    expect(src).not.toMatch(/reste_3_plus|Math\.min\(3/);
    expect(Reserve.reserveDe({ ressenti: 'reste_2' })).toBe(2);
    expect(Reserve.reserveDe({ rpe: 6 })).toBe(3);
    expect(Reserve.reserveDe({ rpe: 9.5 })).toBe(0.5);
    expect(Reserve.reserveDe(null)).toBeNull();
  });
  test('aucun autre fichier de v2/js n\'écrit une réserve en dur (garde : N)', () => {
    ['plan', 'rendu', 'app', 'generateur', 'routines', 'reserve'].forEach((f) => {
      expect(sansCommentaires(lire('v2/js/' + f + '.js'))).not.toMatch(/\bgarde\s*:\s*[0-3]\b(?!\s*\))/);
    });
  });
});

describe('16 — le recul de 5 % au cran : une part, une fonction', () => {
  test('une seule constante 0,95 pour le recul ; les trois jumelles ont disparu', () => {
    ['BORD_VAGUE', 'ALLEGER_PART', 'RECUL_APRES_DEUX_ECHECS'].forEach((n) => expect(moteur).not.toMatch(new RegExp('\\b' + n + '\\b')));
    expect(moteur.match(/var RECUL_PART = 0\.95;/g)).toHaveLength(1);
  });
  test('aucun « * 0.95 » ni « (1 - 0.05) » de recul écrit à la main dans le moteur', () => {
    expect(moteur).not.toMatch(/\*\s*0\.95\b/);
    expect(moteur).not.toMatch(/1\s*-\s*0\.05\b/);
  });
  test('« le cran le plus proche » se cherche par UNE fonction (cranSousProcheDe) ; le calage lit la salle par voisineDeLaSalle', () => {
    expect(moteur).not.toMatch(/Math\.abs\(cSuivant - cible5\)/);
    // 25/12/2026 — les 5 % se calculent à UN endroit (`reculDeCinqPourCent`, sur la charge réelle : un lest compte avec le corps) ; tout recul l'appelle.
    expect(moteur.match(/\* RECUL_PART/g)).toHaveLength(1);
    expect(moteur.match(/reculDeCinqPourCent\(/g).length).toBeGreaterThanOrEqual(8);
    const calage = moteur.slice(moteur.indexOf('function cranDuCalage('), moteur.indexOf('function plancherDuCalage('));
    expect(calage).not.toMatch(/l\[i\]/);
    expect(calage).toMatch(/voisineDeLaSalle\(salle, charge, 1\)/);
    expect(calage).toMatch(/voisineDeLaSalle\(salle, charge, -1\)/);
  });
});
