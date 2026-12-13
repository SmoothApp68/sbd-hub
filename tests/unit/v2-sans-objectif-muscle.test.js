/** @jest-environment node */
// 13/12/2026 — « sans objectif » n'existe plus pour CONSTRUIRE (décision d'Aurélien, 11/12 22 h 51) : un profil sans objectif répondu reçoit un
// programme Muscle. Le profil ne change pas ; une valeur inconnue ou `sans_reponse` en base se lit de même.
const Profil = require('../../v2/js/profil.js');
const fs = require('fs');
const path = require('path');

describe('objectifPourConstruire', () => {
  test('un objectif répondu reste le sien', () => {
    ['force', 'muscle', 'les_deux', 'forme', 'calisthenie'].forEach((o) => expect(Profil.objectifPourConstruire({ objectif: o })).toBe(o));
  });
  test('DISCRIMINANT — pas d’objectif, `sans_reponse` en base, valeur inconnue, profil absent : Muscle', () => {
    [{}, { objectif: null }, { objectif: 'sans_reponse' }, { objectif: 'x' }, null, undefined].forEach((p) => {
      expect(Profil.objectifPourConstruire(p)).toBe('muscle');
    });
  });
  test('`objectifDe` ne devine rien (le profil reste « sans réponse » : rien n’est écrit)', () => {
    expect(Profil.objectifDe({})).toBeNull();
  });
  test('l’entrée du programme lit cette fonction (aucun défaut recopié dans app.js)', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/objectif: Profil\.objectifPourConstruire\(p\)/);
    expect(app).not.toMatch(/objectif: Profil\.objectifDe\(p\),\s*\n\s*phase: Profil\.phaseDe\(p\)/);
  });
});
