//
// 02/12/2026 (déc. 140, Q22) — UNE SÉRIE RÉCENTE SOUS LA VISÉE NE POSE AUCUNE CHARGE.
// QUESTIONNAIRE-COACH-V2 §3 bis (delta du 02/12/2026) : 140 × 3 pour une place à 6 ou 8 reps donnait une routine
// qui partait à 140 × 8. La série tapée sous la visée de la ligne laisse `charge_cible_kg` absente : le calage
// s'ouvre pour cette barre à la première séance (MOTEUR §9.21, I72). À la visée ou au-dessus : le départ d'avant.
// `deduiteDuProgramme` (app.js) est rejouée dans un bac `vm`, avec la vraie `seriesRecentes` du questionnaire.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/moteur.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Q = require('../../v2/js/questionnaire.js');
const MoteurDuBac = require('../../v2/js/moteur.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(n) {
  const m = APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + n);
  return m[0];
}

// Une place de squat à `reps` reps ; la personne a tapé `kg` × `tapees` au questionnaire.
function ligneDeduite(kg, tapees, reps, extra) {
  const ctx = { Moteur: MoteurDuBac, chargesDeDepartDuQuestionnaire: Q.seriesRecentes({ rec_sq_kg: kg, rec_sq_reps: tapees }) };
  vm.createContext(ctx);
  ['departRecentDe', 'zoneEcriteDeLaLigne', 'deduiteDuProgramme'].forEach((f) => vm.runInContext(extraire(f), ctx));
  ctx.__rt = { nom: 'Bas', exercices: [Object.assign({ exercise_slug: 'squat_barre', series: 3, reps }, extra || {})] };
  return vm.runInContext('deduiteDuProgramme(__rt).exercices[0]', ctx);
}

describe('Q22 : la série récente sous la visée de la place', () => {
  test('140 × 3 sur une place à 6 reps (zone 6-8) : AUCUNE charge, le calage s’ouvre (échoue sur main : 140)', () => {
    expect(ligneDeduite(140, 3, 6).charge_cible_kg).toBeUndefined();
  });
  test('140 × 3 sur une place à 8 reps : aucune charge non plus', () => {
    expect(ligneDeduite(140, 3, 8).charge_cible_kg).toBeUndefined();
  });
  test('TÉMOIN — 140 × 7 sur une place à 6 reps (zone 6-8) : le départ d’avant, 140', () => {
    expect(ligneDeduite(140, 7, 6).charge_cible_kg).toBe(140);
  });
  test('TÉMOIN — à la visée exacte, ou au-dessus : inchangé', () => {
    expect(ligneDeduite(140, 6, 6).charge_cible_kg).toBe(140);
    expect(ligneDeduite(140, 10, 8).charge_cible_kg).toBe(140);
  });
  test('140 × 6 : la visée de la ligne tranche, pas le bas de la zone (140 × 6 → 140 × 8 serait au-dessus de ce qui est fait)', () => {
    expect(ligneDeduite(140, 6, 6).charge_cible_kg).toBe(140);          // place à 6 : tenue
    expect(ligneDeduite(140, 6, 8).charge_cible_kg).toBeUndefined();    // place à 8 : calage
  });
  test('ligne sans reps (une tenue) et barre sans série récente : rien ne change', () => {
    expect(ligneDeduite(140, 3, null, { duree_s: 30 }).charge_cible_kg).toBe(140);
    const ctx = { chargesDeDepartDuQuestionnaire: [] };
    vm.createContext(ctx);
    vm.runInContext(extraire('departRecentDe'), ctx);
    expect(vm.runInContext('departRecentDe("squat_barre", 6)', ctx)).toBeNull();
  });
});
