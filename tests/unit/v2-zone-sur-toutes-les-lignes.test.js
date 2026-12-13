//
// 12/12/2026 (option B) — LA ZONE EST ÉCRITE SUR TOUTES LES LIGNES DE ROUTINE (hors Lourd et Mix).
// `deduiteDuProgramme` (app.js, le chemin unique générateur → routine) pose la zone que `Moteur.zoneDe` donne aux reps de la ligne ;
// une zone de force n'est jamais déduite, une tenue non plus, une zone du générateur passe telle quelle.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
const Moteur = require('../../v2/js/moteur.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(n) {
  const m = APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + n);
  return m[0];
}
function deduite(ligne) {
  const ctx = { Moteur: Moteur, chargesDeDepartDuQuestionnaire: [] };
  vm.createContext(ctx);
  ['departRecentDe', 'zoneEcriteDeLaLigne', 'deduiteDuProgramme'].forEach((f) => vm.runInContext(extraire(f), ctx));
  ctx.__rt = { nom: 'Haut', exercices: [Object.assign({ exercise_slug: 'x', series: 3 }, ligne)] };
  return vm.runInContext('deduiteDuProgramme(__rt).exercices[0]', ctx);
}

describe('option B : la zone de toutes les lignes', () => {
  test('la zone écrite est celle de Moteur.zoneDe(reps) pour chaque habitude de 9 à 30', () => {
    for (let r = 9; r <= 30; r++) {
      const attendu = Moteur.zoneDe(r).cle;
      expect(deduite({ reps: r }).zone).toBe(attendu);
    }
  });
  test('Lourd et Mix ne sont jamais déduits', () => {
    [3, 4, 5, 6, 7, 8].forEach((r) => {
      if (Moteur.estZoneForce(Moteur.zoneDe(r).cle)) expect(deduite({ reps: r }).zone).toBeUndefined();
    });
  });
  test('une tenue, ou une ligne sans reps : aucune zone', () => {
    expect(deduite({ reps: null, duree_s: 30 }).zone).toBeUndefined();
    expect(deduite({ reps: null }).zone).toBeUndefined();
  });
  test('une zone posée par le générateur passe telle quelle', () => {
    expect(deduite({ reps: 5, zone: 'lourd' }).zone).toBe('lourd');
    expect(deduite({ reps: 10, zone: 'hypertrophie' }).zone).toBe('hypertrophie');
  });
});
