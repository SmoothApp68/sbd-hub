/** @jest-environment node */
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
// 15/12/2026 — la carte de la décharge prévue : « Décharge » ou « Continuer », le défaut suit la personne.
const M = require('../../v2/js/moteur.js');

const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-11-16', semaines: 4, decharge: true };
// Début de la décharge : 16 nov. + 21 jours = 7 déc.
const JOUR = '2026-12-08';
const force = { objectif: 'force', anciennete: 'plus_5_ans' };
const muscleNovice = { objectif: 'muscle', anciennete: '1_a_3_ans' };

describe('décharge prévue : le défaut', () => {
  test('Continuer pour le muscle sous 3 ans, Décharge pour les autres', () => {
    expect(M.populationDeDecharge(muscleNovice)).toEqual(muscleNovice);
    const c1 = M.invitationDeDecharge([bloc], JOUR, {}, muscleNovice, []);
    const c2 = M.invitationDeDecharge([bloc], JOUR, {}, force, []);
    expect(c1.defaut).toBe('continuer');
    expect(c2.defaut).toBe('decharge');
    expect(c1.etat).toBe('a_choisir');
  });
  test('sans réponse, la décharge s’applique pour Force et pas pour le muscle novice', () => {
    expect(M.blocsLusPourLaDecharge([bloc], force)[0].decharge).toBe(true);
    expect(M.blocsLusPourLaDecharge([bloc], muscleNovice)[0].decharge).toBe(false);
  });
});

describe('décharge prévue : la réponse', () => {
  const cle = M.cleDeDecharge(bloc);
  test('« Continuer » : semaine normale, carte « Annuler »', () => {
    const rep = { [cle]: { r: 'continuer', le: JOUR } };
    expect(M.blocsLusPourLaDecharge([bloc], { ...force, cartes_semaine: rep })[0].decharge).toBe(false);
    const c = M.invitationDeDecharge([bloc], JOUR, rep, force, []);
    expect(c.etat).toBe('passee');
    expect(c.phrase).toMatch(/Semaine normale/);
    expect(c.decharge).toMatch(/Annuler/);
  });
  test('« Décharge » choisie : plus de carte, la décharge reste', () => {
    const rep = { [cle]: { r: 'decharge', le: JOUR } };
    expect(M.blocsLusPourLaDecharge([bloc], { ...muscleNovice, cartes_semaine: rep })[0].decharge).toBe(true);
    expect(M.invitationDeDecharge([bloc], JOUR, rep, muscleNovice, [])).toBeNull();
  });
  test('hors de la semaine de décharge ou après une semaine allégée : aucune carte', () => {
    expect(M.invitationDeDecharge([bloc], '2026-12-01', {}, force, [])).toBeNull();
    expect(M.invitationDeDecharge([bloc], '2026-12-15', {}, force, [])).toBeNull();
    expect(M.invitationDeDecharge([bloc], JOUR, {}, force, ['2026-12-01'])).toBeNull();
  });
  test('la carte ne dit jamais « palier »', () => {
    const c = M.invitationDeDecharge([bloc], JOUR, {}, force, []);
    expect(JSON.stringify(c)).not.toMatch(/palier/i);
  });
});
