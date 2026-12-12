// Câblage P1 (12/12/2026) : les jours du calendrier, la fin sans heure d'un import et le côté de la mobilité n'ont qu'une source.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
const M = global.THModele || (typeof window !== 'undefined' ? window.THModele : null) || require('../../v2/js/modele.js');
const JS = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('jours du calendrier : une source, Modele.joursEntre', () => {
  test('un changement d\'heure ne décale rien', () => {
    expect(M.joursEntre(new Date(2026, 2, 28, 23, 0), new Date(2026, 2, 30, 1, 0))).toBe(2);   // nuit du passage à l'heure d'été
    expect(M.joursEntre(new Date(2026, 9, 24, 23, 0), new Date(2026, 9, 26, 1, 0))).toBe(2);   // passage à l'heure d'hiver
    expect(M.joursEntre(new Date(2026, 11, 12, 23, 59), new Date(2026, 11, 13, 0, 1))).toBe(1);
    expect(M.joursEntre(new Date(2026, 11, 13), new Date(2026, 11, 12))).toBe(-1);
  });
  test('plus aucune copie de Date.UTC(an, mois, jour) / 86400000 dans les lecteurs câblés', () => {
    ['routines.js', 'profil.js'].forEach((f) => {
      expect(JS(f)).not.toMatch(/Date\.UTC\([^)]*getFullYear/);
    });
    expect((JS('modele.js').match(/Date\.UTC\(.*getFullYear.*\/ 86400000/g) || []).length).toBe(1);   // numeroDuJourDe, et nulle part ailleurs
    expect(JS('poids.js')).not.toMatch(/Date\.UTC\(p\.date|Date\.UTC\(pts/);
    expect(JS('equilibres.js')).not.toMatch(/Date\.UTC\(db\.getFullYear/);
  });
});

describe('la fin d\'une séance sans heure de fin : une borne, celle du moteur', () => {
  test('importhevy.js lit Moteur.FIN_SANS_HEURE_MAX', () => {
    const s = JS('importhevy.js');
    expect(s).toMatch(/THMoteur\.FIN_SANS_HEURE_MAX/);
    expect(s).not.toMatch(/3 \* 3600 \* 1000/);
  });
});

describe('hors ligne : une lecture', () => {
  test('app.js ne lit navigator.onLine qu\'à un endroit', () => {
    expect((JS('app.js').match(/navigator\.onLine/g) || []).length).toBe(1);
  });
});
