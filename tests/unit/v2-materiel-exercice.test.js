/** @jest-environment node */
//
// 15/12/2026 (v2_164, PR C2a) — « TON MATÉRIEL » : ce que la personne dit d'un exercice (la paire ou un haltère, une pile ou deux câbles) est lu par la fiche,
// le moteur (`equipementEffectif`) et la grille. Aucune série n'est réécrite.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
const Modele = global.THModele;
const Moteur = global.THMoteur;

const exo = (slug, equipement, extra) => Object.assign({ slug, equipement, mesure: 'charge_reps', nature: 'force' }, extra || {});

describe('Modele.materielDeLExercice', () => {
  test('haltères : la paire par défaut, un seul pour la liste du catalogue ; ce qui est dit l\'emporte', () => {
    const paire = exo('developpe_incline_haltere', 'haltere');
    expect(Modele.materielDeLExercice(paire, null)).toMatchObject({ champ: 'halteres', actuel: 'paire', choisi: null, resume: 'les deux haltères ensemble' });
    const un = exo('developpe_couche_un_bras_haltere', 'haltere');
    expect(Modele.materielDeLExercice(un, null)).toMatchObject({ actuel: 'un', choisi: null });
    expect(Modele.materielDeLExercice(un, { halteres: 'paire' })).toMatchObject({ actuel: 'paire', choisi: 'paire' });
    expect(Modele.materielDeLExercice(paire, { halteres: 'un' })).toMatchObject({ actuel: 'un', choisi: 'un', resume: 'un seul haltère' });
  });
  test('poulie : une pile ou deux câbles', () => {
    expect(Modele.materielDeLExercice(exo('ecartes_poulie', 'poulie'), null)).toMatchObject({ champ: 'cables', actuel: 2, choisi: null, resume: 'total des deux câbles' });
    expect(Modele.materielDeLExercice(exo('tirage_poitrine_poulie', 'poulie'), null)).toMatchObject({ actuel: 1, resume: 'une pile' });
    expect(Modele.materielDeLExercice(exo('tirage_poitrine_poulie', 'poulie'), { cables: 2 })).toMatchObject({ actuel: 2, choisi: 2 });
  });
  test('ailleurs, rien à demander', () => {
    expect(Modele.materielDeLExercice(exo('squat', 'barre'), null)).toBeNull();
    expect(Modele.materielDeLExercice(exo('presse', 'machine'), null)).toBeNull();
    expect(Modele.materielDeLExercice(null, null)).toBeNull();
    expect(Modele.materielDeLExercice(exo('x', 'haltere', { charge: 'assistance' }), null)).toBeNull();
  });
  test('la grille lit le réglage', () => {
    const e = exo('ecartes_poulie', 'poulie');
    expect(Modele.grilleDe(e, false, null).aide).toBe('kg, total des deux câbles');
    expect(Modele.grilleDe(e, false, { cables: 1 }).aide).toBe('kg, une pile');
  });
});

describe('Moteur.equipementEffectif lit le réglage', () => {
  test('un haltère dit « un seul » devient haltere_seul ; dit « paire », il redevient haltere', () => {
    const paire = exo('developpe_incline_haltere', 'haltere');
    expect(Moteur.equipementEffectif(paire)).toBe('haltere');
    expect(Moteur.equipementEffectif(paire, { halteres: 'un' })).toBe('haltere_seul');
    const un = exo('developpe_couche_un_bras_haltere', 'haltere');
    expect(Moteur.equipementEffectif(un)).toBe('haltere_seul');
    expect(Moteur.equipementEffectif(un, { halteres: 'paire' })).toBe('haltere');
  });
  test('le lest et la barre ne bougent pas', () => {
    expect(Moteur.equipementEffectif(exo('squat', 'barre'), { halteres: 'un' })).toBe('barre');
    expect(Moteur.equipementEffectif(exo('dips', 'poids_du_corps', { charge: 'ajoutee' }), { halteres: 'un' })).toBe('lest');
  });
});
