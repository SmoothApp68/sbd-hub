/** @jest-environment node */
//
// 15/12/2026 (v2_164, décision d'Aurélien) — LE MATÉRIEL DIT EXERCICE PAR EXERCICE : `profiles.reglages_exercices` (jsonb NULL, facultative).
// La validation DOUBLE la contrainte `profiles_reglages_exercices_ok` (un 23514 bloquerait tout le profil) ; ce que la personne a dit l'emporte sur la liste du catalogue.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const Modele = global.THModele;
const Profil = global.THProfil;

const exo = (slug, equipement) => ({ slug, equipement, mesure: 'charge_reps', nature: 'force' });

describe('validation (le double de la contrainte SQL)', () => {
  test('un réglage complet passe, arrondi au centième', () => {
    expect(Profil.reglagesExercicesValides({ elevation_laterale_poulie: { cables: 2, pas: 2.3, appoints: [1.25, 1.1] }, rowing_haltere: { halteres: 'paire' } }))
      .toEqual({ elevation_laterale_poulie: { cables: 2, pas: 2.3, appoints: [1.25, 1.1] }, rowing_haltere: { halteres: 'paire' } });
  });
  test('les cas refusés par la base ne partent jamais', () => {
    const v = (x) => Profil.reglagesExercicesValides({ x }).x;
    expect(v({ cables: 3 })).toBeUndefined();
    expect(v({ pas: -1 })).toBeUndefined();
    expect(v({ halteres: 'deux' })).toBeUndefined();
    expect(v({ truc: 1 })).toBeUndefined();
    expect(v(3)).toBeUndefined();
    expect(Profil.reglagesExercicesValides({ Abc: { cables: 1 } })).toEqual({});
    expect(v({ appoints: [1, 1, 1, 1, 1, 1, 1, 1] }).appoints).toHaveLength(6);
    expect(v({ cables: 2, truc: 1 })).toEqual({ cables: 2 });
    expect(v({ appoints: ['a', 3] }).appoints).toEqual([3]);
  });
  test('l\'écriture : un objet validé part, `null` efface, le reste ne part pas', () => {
    expect(Profil.champsEcrits({ reglages_exercices: { oiseau_poulie: { cables: 2 } } })).toEqual({ reglages_exercices: { oiseau_poulie: { cables: 2 } } });
    expect(Profil.champsEcrits({ reglages_exercices: null })).toEqual({ reglages_exercices: null });
    expect(Profil.champsEcrits({ reglages_exercices: {} })).toEqual({ reglages_exercices: null });
    expect(Profil.champsEcrits({ reglages_exercices: 'x' })).toEqual({});
    expect(Profil.champsEcrits({ reglages_exercices: [1] })).toEqual({});
  });
  test('l\'accesseur : le réglage d\'un exercice, ou rien', () => {
    const p = { reglages_exercices: { oiseau_poulie: { cables: 1 } } };
    expect(Profil.reglageDeLExercice(p, 'oiseau_poulie')).toEqual({ cables: 1 });
    expect(Profil.reglageDeLExercice(p, 'autre')).toBeNull();
    expect(Profil.reglageDeLExercice({}, 'oiseau_poulie')).toBeNull();
    expect(Profil.reglageDeLExercice(null, 'oiseau_poulie')).toBeNull();
  });
});

describe('ce qui est dit l\'emporte sur la liste du catalogue', () => {
  test('poulie : un câble dit sur un écarté, deux câbles dits sur un pushdown', () => {
    expect(Modele.grilleDe(exo('ecartes_poulie', 'poulie')).aide).toBe('kg, total des deux câbles');
    expect(Modele.grilleDe(exo('ecartes_poulie', 'poulie'), false, { cables: 1 }).aide).toBe('kg, une pile');
    expect(Modele.grilleDe(exo('triceps_poulie_haute', 'poulie'), false, { cables: 2 }).aide).toBe('kg, total des deux câbles');
    expect(Modele.grilleDe(exo('triceps_poulie_haute', 'poulie'), false, {}).aide).toBe('kg, une pile');
  });
  test('haltères : un seul dit sur un curl, la paire dite sur un développé un bras', () => {
    expect(Modele.grilleDe(exo('curl_biceps_haltere', 'haltere')).aide).toBe('kg, les deux haltères');
    expect(Modele.grilleDe(exo('curl_biceps_haltere', 'haltere'), false, { halteres: 'un' }).aide).toBe('kg, l’haltère');
    expect(Modele.grilleDe(exo('developpe_couche_un_bras_haltere', 'haltere'), false, { halteres: 'paire' }).aide).toBe('kg, les deux haltères');
    expect(Modele.chargeEstLaPaire(exo('curl_biceps_haltere', 'haltere'), { halteres: 'un' })).toBe(false);
  });
  test('un réglage ne change jamais le matériel d\'un autre exercice ni une barre', () => {
    expect(Modele.grilleDe(exo('squat_barre', 'barre'), false, { cables: 2, halteres: 'paire' }).aide).toBeUndefined();
    expect(Modele.deuxCables(exo('presse', 'machine'), { cables: 2 })).toBe(false);
  });
});
