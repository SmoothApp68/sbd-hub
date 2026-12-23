/**
 * @jest-environment node
 *
 * 23/12/2026 — 5 séances (hors débutant) : haut, bas, poussée, tirage, jambes.
 */
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur'].forEach((f) => require(path.join('../../v2/js', f)));
const G = globalThis.THGenerateur;

describe('cinq séances : haut, bas, poussée, tirage, jambes', () => {
  test('les noms et l’ordre', () => {
    expect(G.GABARITS[5].map((s) => s[0])).toEqual(['Haut', 'Bas', 'Poussée', 'Tirage', 'Jambes']);
  });
  test('pectoraux, dos, bras et jambes reviennent deux fois : les places de la semaine', () => {
    const motifs = G.GABARITS[5].map((s) => s[1].map((p) => p[0]));
    const fois = (liste) => motifs.filter((m) => liste.some((x) => m.indexOf(x) >= 0)).length;
    expect(fois(['couche', 'incline'])).toBe(2);
    expect(fois(['curl'])).toBe(2);
    expect(fois(['triceps'])).toBe(2);
    expect(fois(['squat', 'charniere'])).toBe(2);
    expect(motifs[0]).not.toContain('ecarte');
  });
  test('quatre séances ne changent pas', () => {
    expect(G.GABARITS[4].map((s) => s[0])).toEqual(['Haut A', 'Bas A', 'Haut B', 'Bas B']);
  });
});
