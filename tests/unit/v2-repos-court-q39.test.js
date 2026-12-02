/** @jest-environment node */
//
// Q39 (02/12/2026) — « REPOS COURT » : UNE définition, `Moteur.reposCourt(reel, cible, grand)`.
// Sur un gros mouvement, moins de 120 s est court quel que soit le réglage (Q39 A, la physiologie) ; sinon moins de 75 % de la cible.
// Avant : la ligne du repos d'un gros mouvement qui stagne (`reposAConseiller`) disait « court » à 90 s ou moins, quelle que soit la
// cible ; la réaction sous un raté (cas A) disait « court » sous 75 % de la cible (ou de 120 s). Deux verdicts pour un même repos.

process.env.TZ = 'Europe/Paris';
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');

// Les deux anciennes définitions, gardées comme témoins du défaut.
const ancienneFatigue = (reel) => reel > 0 && reel <= 90;
const ancienRate = (reel, cible) => reel < (cible > 0 ? cible : 120) * 0.75;

const fatigue = (reel, cible) => M.reposAConseiller({ grand: true, stagne: true, chutes: [0.4, 0.4, 0.4], reposS: reel, reposCible: cible });
// Le cas A (repos court) ou B (repos normal) d'un raté d'une rep.
const rate = (reel, cible, grand) => M.reactionAuRate({ grand: grand === true, niveau: 'serie', role: 'travail', charge: 80, reps: 9, vise: 10, bas: 8, haut: 12, rang: 1, derniere: false,
  reglage: 'normal', objectif: 'les_deux', barre: true, materiel: 'barre', pas: 2.5, chauffeValidee: true, reposReel: reel, reposCible: cible }).cas;

describe('Q39 — un seul « repos court »', () => {
  test('la fonction : 75 % de la cible, ou 120 s sans cible ; sans mesure, jamais', () => {
    expect(M.reposCourt(100, null)).toBe(true);     // 60 s de repos + 40 s de série : « court » (l'exemple de la décision)
    expect(M.reposCourt(119, undefined)).toBe(true);
    expect(M.reposCourt(120, null)).toBe(false);
    expect(M.reposCourt(134, 180)).toBe(true);
    expect(M.reposCourt(135, 180)).toBe(false);
    expect(M.reposCourt(null, 180)).toBe(false);
    expect(M.reposCourt(0, 180)).toBe(false);
  });

  test('⚠️ le défaut : 80 s avec une cible de 60 s — l’ancienne ligne du repos disait « court », l’ancien raté « normal »', () => {
    expect(ancienneFatigue(80)).toBe(true);
    expect(ancienRate(80, 60)).toBe(false);          // deux verdicts, un même repos
    // Maintenant, une même fonction : sur un gros mouvement, 80 s est court (< 120 s) quel que soit le réglage.
    expect(fatigue(80, 60)).toBe(true);
    expect(rate(80, 60, true)).toBe('A');
    // Sur un petit mouvement, 80 s pour 60 s réglées n'est pas court (≥ 75 % de la cible) : le raté d'avant, inchangé.
    expect(rate(80, 60)).toBe('B');
  });

  test('le cas du banc EQ1882 : un squat réglé à 75 s, reposé 75 s — la ligne du repos parle toujours', () => {
    expect(M.reposCourt(75, 75, true)).toBe(true);
    expect(fatigue(75, 75)).toBe(true);
    expect(M.reposCourt(75, 75)).toBe(false);       // hors gros mouvement : la cible fait foi
  });

  test('⚠️ le défaut, dans l’autre sens : 150 s avec une cible de 240 s — l’ancien raté disait « court », l’ancienne ligne non', () => {
    expect(ancienneFatigue(150)).toBe(false);
    expect(ancienRate(150, 240)).toBe(true);
    expect(fatigue(150, 240)).toBe(true);
    expect(rate(150, 240)).toBe('A');
  });

  test('sans cible : 100 s est court pour les deux (avant : ni l’un ni l’autre)', () => {
    expect(fatigue(100, null)).toBe(true);
    expect(rate(100, null)).toBe('A');
  });

  test('la ligne et le raté s’accordent sur toute la grille', () => {
    [null, 60, 90, 120, 180, 240].forEach((cible) => {
      for (let reel = 30; reel <= 300; reel += 5) {
        expect(fatigue(reel, cible)).toBe(rate(reel, cible, true) === 'A');
      }
    });
  });

  test('témoin : un repos nettement long reste « normal » partout', () => {
    expect(fatigue(240, 180)).toBe(false);
    expect(rate(240, 180)).toBe('B');
    expect(fatigue(180, null)).toBe(false);
  });
});
