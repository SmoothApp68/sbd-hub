// 23/12/2026 — L'IA est FERMÉE aux comptes `member` : UNE source (`profiles.tier`), relue par le serveur ET par l'écran.
const fs = require('fs');
const path = require('path');
const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

global.window = global;
require('../../v2/js/profil.js');
const Profil = global.THProfil;

describe('accès à l\u2019IA', () => {
  test('fermé par défaut : seul `premium` ouvre', () => {
    expect(Profil.accesALIA({ tier: 'premium' })).toBe(true);
    ['member', '', null, undefined, 'admin', 'Premium'].forEach((t) => expect(Profil.accesALIA({ tier: t })).toBe(false));
    expect(Profil.accesALIA({})).toBe(false);
    expect(Profil.accesALIA(null)).toBe(false);
    expect(Profil.accesALIA(undefined)).toBe(false);
  });

  test('`tier` est LU, jamais écrit : il ne traverse pas la liste blanche des champs écrits', () => {
    expect(Profil.champsEcrits({ tier: 'premium', username: 'x' })).not.toHaveProperty('tier');
    expect(lire('v2/js/donnees.js')).toMatch(/'tier, '/);
  });

  test('le SERVEUR refuse avant le corps et avant l\u2019accord, pour les deux modes', () => {
    const f = lire('supabase/functions/demander-coach/index.ts');
    const iTier = f.indexOf('if (!C.accesOuvert(acces)) return');
    expect(iTier).toBeGreaterThan(0);
    expect(f).toMatch(/erreur: 'acces' \}, 403/);
    expect(iTier).toBeLessThan(f.indexOf('lireBorne(req, C.MAX_CORPS)'));
    expect(iTier).toBeLessThan(f.indexOf("select('assistant_accord_a')"));
    // `comprendre` (mode « Parler au coach ») n'est appelée que depuis le gestionnaire, APRÈS la porte.
    expect(f.indexOf('Deno.serve(')).toBeLessThan(iTier);
    expect(iTier).toBeLessThan(f.indexOf('return await comprendre('));
  });

  test('UNE garde d\u2019accès pour les deux fonctions : `lire-notes` la lit aussi, avant le corps et l\u2019accord (IA-3)', () => {
    const C = require('../../supabase/functions/demander-coach/controle.js');
    expect(C.accesOuvert({ tier: 'premium' })).toBe(true);
    ['member', '', null, undefined, 'Premium'].forEach((t) => expect(C.accesOuvert({ tier: t })).toBe(false));
    expect(C.accesOuvert(null)).toBe(false);
    const n = lire('supabase/functions/lire-notes/index.ts');
    const i = n.indexOf('if (!C.accesOuvert(acces)) return');
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(n.indexOf('lireBorne(req, C.MAX_CORPS)'));
    expect(i).toBeLessThan(n.indexOf("select('notes_ia_accord_a')"));
  });

  test('l\u2019ÉCRAN ferme les cinq portes sans accès (les « pourquoi » du moteur restent pour tous)', () => {
    const a = lire('v2/js/app.js');
    expect((a.match(/Profil\.accesALIA\(profil\)/g) || []).length).toBe(5);
    expect(a).toMatch(/function notesIAPossibles\(\) \{ return notesIAOuvertes\(\) && Profil\.accesALIA\(profil\)/);
    expect(a).toMatch(/assistant: userId\(\) && Profil\.accesALIA\(profil\) \?/);
    expect(a).toMatch(/function ouvrirParler\(\) \{\n    if \(!userId\(\) \|\| seance \|\| !Profil\.accesALIA\(profil\)\) return;/);
  });
});
