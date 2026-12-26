/** @jest-environment node */
//
// Carnet (10/12/2026, PR « Écrans », maquette validée par Aurélien) — CE QUE L'ÉCRAN MONTRE :
//
//   D3 — la note qu'on a écrite se voit (« TA NOTE · … », jamais rangée sous « Consigne » ni repliée), et le détail d'une séance la montre.
//   D4 — modifier une séance passée ne montre pas le coach : l'Édition a sa propre clé de consignes.
//   D7 — Terminer : la série remplie pas validée se dit EN PREMIER, dans la feuille ; « Ne pas la garder » et TERMINER ne redemande plus.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');   // construireBlocs compte par THSemaine
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}

describe('D4 — l’Édition a sa propre clé de consignes', () => {
  function cle(edition) {
    const ctx = { seance: { id: 's1' }, profil: { intention: 'progresser' }, Profil: { rythmeDe: () => 'normal' }, enEdition: () => edition,
      Seance: { leCoachSeTait: () => false } };
    vm.createContext(ctx);
    vm.runInContext(extraire('intentionDuMoment'), ctx);
    vm.runInContext(extraire('cleConsignes'), ctx);
    return ctx.cleConsignes();
  }
  test('DISCRIMINANT — la même séance rouverte en Édition ne relit pas les consignes figées pendant la séance', () => {
    expect(cle(true)).not.toBe(cle(false));
  });
  test('une séance en cours garde sa clé d’avant (rien ne se défige)', () => {
    expect(cle(false)).toBe('s1|progresser|normal');
  });
});

describe('D3 — la note de l’exercice', () => {
  test('DISCRIMINANT — `construireBlocs` porte la note de l’exercice (le détail d’une séance la montre)', () => {
    const series = [
      { id: 'a', exercise_slug: 'dc', rang: 1, charge_kg: 85, reps: 8, type_serie: 'travail', validee_a: '2026-12-10T20:00:00Z', note: 'Prise un doigt plus large' },
      { id: 'b', exercise_slug: 'dc', rang: 2, charge_kg: 85, reps: 9, type_serie: 'travail', validee_a: '2026-12-10T20:03:00Z', note: 'Prise un doigt plus large' },
      { id: 'c', exercise_slug: 'sq', rang: 3, charge_kg: 100, reps: 5, type_serie: 'travail', validee_a: '2026-12-10T20:10:00Z', note: null },
    ];
    const blocs = Modele.construireBlocs(series, [{ slug: 'dc', nom: 'Développé couché' }, { slug: 'sq', nom: 'Squat' }]);
    expect(blocs[0].exercices[0].note).toBe('Prise un doigt plus large');
    expect(blocs[1].exercices[0].note).toBe(null);
  });
  test('rendu.js : la note de la personne a sa ligne « Ma note », la consigne de routine garde l’encadré', () => {
    // 11/12 — « TA NOTE » seule, la note d'une autre fois dessous dans son encadré daté.
    expect(RENDU).toMatch(/if \(perso\) \{\s*encadre = ligneTaNote\(x, vue\);\s*if \(nsn\)/);
    expect(RENDU).toMatch(/parts\.push\(perso === true \? 'Ma note' : 'Consigne'\)/);
    expect(RENDU).toMatch(/if \(x\.note\) exos\.appendChild\(el\('div', 'note-bloc'/);
  });
  test('app.js : « personnelle » se lit par la règle unique `faits.estUneNote` contre les consignes de la routine', () => {
    expect(APP).toMatch(/notePersonnelle: function \(slug, texte\) \{\s+if \(!routinesPretes\(\)\)[\s\S]{0,160}?return faits\.estUneNote\(texte, consignesDeLExercice\(slug\)\);\s+\}/);
  });
});

describe('D7 — Terminer : la série remplie d’abord', () => {
  test('rendu.js : le bloc des séries remplies vient juste après le titre, avec « Voir la série » et « Ne pas la garder »', () => {
    const i = RENDU.indexOf("var fr = el('div', 'fin-remplies');");
    expect(i).toBeGreaterThan(0);
    expect(RENDU.slice(i, i + 1400)).toMatch(/Ne pas la garder/);
    expect(RENDU.slice(i, i + 1400)).toMatch(/libelleVoirRemplies\(vue\.remplies\)/);
  });
  test('app.js : « Ne pas la garder » est retenu pour la feuille, et TERMINER ne redemande plus', () => {
    expect(APP).toMatch(/surIgnorerRemplies: function \(\) \{ if \(feuille\) feuille\.rempliesIgnorees = true; rendreFeuille\(\); \}/);
    expect(APP).toMatch(/rempliesNonValidees\(seance\)\.length && !\(feuille && feuille\.rempliesIgnorees\)/);
  });
});
