/** @jest-environment node */
// Décision du 27/11/2026 (n° 59) — le bandeau « Ton questionnaire n'est pas terminé » et la ligne « Terminer mon questionnaire »
// ne s'affichent que s'il manque une réponse NÉCESSAIRE au chemin de la personne (`Questionnaire.questionnaireAAchever`).
process.env.TZ = 'Europe/Paris';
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

// Un profil au sortir du parcours court : `questionnaire_fait_le` reste vide.
const court = (plus) => Object.assign({ questionnaire_fait_le: null, anciennete: '1_a_3_ans', historique_declare: 'non_note',
  programme_choix: 'construis', seances_par_semaine: 4 }, plus || {});

describe('le bandeau ne parle que d’une réponse utile', () => {
  test('parcours court complet, sans routine : pas de bandeau (avant : toujours)', () => {
    expect(Q.questionnaireAAchever(court(), false)).toBe(false);
  });
  test('parcours court complet, « Garder ce que je fais » ou « Je crée mes routines » : pas de bandeau, les jours ne sont pas nécessaires', () => {
    expect(Q.questionnaireAAchever(court({ programme_choix: 'deduit', seances_par_semaine: null }), false)).toBe(false);
    expect(Q.questionnaireAAchever(court({ programme_choix: 'moi', seances_par_semaine: null }), false)).toBe(false);
  });
  test('débutant : « depuis quand » suffit', () => {
    expect(Q.questionnaireAAchever(court({ anciennete: null, historique_declare: 'debutant' }), false)).toBe(false);
  });
  test('compte qui a déjà ses routines : le programme n’est pas nécessaire', () => {
    expect(Q.questionnaireAAchever(court({ programme_choix: null, seances_par_semaine: null }), true)).toBe(false);
  });
  test('routines pas encore lues (null) : on ne suppose pas un programme manquant', () => {
    expect(Q.questionnaireAAchever(court({ programme_choix: null }), null)).toBe(false);
  });

  test('DISCRIMINANT — « depuis quand » manque : bandeau', () => {
    expect(Q.questionnaireAAchever({ questionnaire_fait_le: null }, false)).toBe(true);
    expect(Q.questionnaireAAchever(court({ anciennete: null, historique_declare: null }), true)).toBe(true);
  });
  test('DISCRIMINANT — « Où sont tes séances notées » manque (ni débutant ni notées) : bandeau', () => {
    expect(Q.questionnaireAAchever(court({ historique_declare: null }), false)).toBe(true);
  });
  test('DISCRIMINANT — sans routine, le programme manque : bandeau', () => {
    expect(Q.questionnaireAAchever(court({ programme_choix: null, seances_par_semaine: null }), false)).toBe(true);
  });
  test('DISCRIMINANT — « Construis-le-moi » sans jours : bandeau', () => {
    expect(Q.questionnaireAAchever(court({ seances_par_semaine: null }), false)).toBe(true);
  });

  test('questionnaire rempli ou profil inconnu : jamais de bandeau', () => {
    expect(Q.questionnaireAAchever({ questionnaire_fait_le: '2026-11-27T09:00:00.000Z' }, false)).toBe(false);
    expect(Q.questionnaireAAchever({}, false)).toBe(false);
    expect(Q.questionnaireAAchever(null, false)).toBe(false);
  });
});

// Décision d'Aurélien du 07/12/2026 (QUESTIONNAIRE §8.z) — « Construis-le-moi » répondu, l'aperçu fermé sans « Créer » :
// aucune routine, aucune `programme_construit_le`. Les réponses sont là (`questionnaireAAchever` se tait), le PROGRAMME reste à finir.
describe('le programme choisi, jamais créé (`programmeAFinir`)', () => {
  // Le cas réel : parcours court terminé sous « Construis-le-moi », jours et durée écrits, rien de construit.
  const carnet = (plus) => court(Object.assign({ duree_seance_min: 60, programme_construit_dossier: null, programme_construit_le: null }, plus || {}));

  test('DISCRIMINANT — construis + aucune routine + pas de date : le programme est à finir (et le questionnaire, lui, ne l’est pas)', () => {
    expect(Q.programmeAFinir(carnet(), false)).toBe(true);
    expect(Q.questionnaireAAchever(carnet(), false)).toBe(false);
  });
  test('vaut aussi après le parcours complet (`questionnaire_fait_le` posé) : l’aperçu se ferme de la même façon', () => {
    expect(Q.programmeAFinir(carnet({ questionnaire_fait_le: '2026-12-01T09:00:00.000Z' }), false)).toBe(true);
  });
  test('une routine active existe : rien', () => {
    expect(Q.programmeAFinir(carnet(), true)).toBe(false);
  });
  test('`programme_construit_le` posé (une routine a été créée puis supprimée) : rien', () => {
    expect(Q.programmeAFinir(carnet({ programme_construit_dossier: 'Mon programme', programme_construit_le: '2026-12-01T09:00:00.000Z' }), false)).toBe(false);
  });
  test('routines pas encore lues (null) : on ne suppose rien', () => {
    expect(Q.programmeAFinir(carnet(), null)).toBe(false);
  });
  test('« Je crée mes routines moi-même », « Garder ce que je fais » ou aucun choix : rien', () => {
    expect(Q.programmeAFinir(carnet({ programme_choix: 'moi' }), false)).toBe(false);
    expect(Q.programmeAFinir(carnet({ programme_choix: 'deduit' }), false)).toBe(false);
    expect(Q.programmeAFinir(carnet({ programme_choix: null }), false)).toBe(false);
  });
  test('profil inconnu ou colonne absente : rien', () => {
    expect(Q.programmeAFinir(null, false)).toBe(false);
    expect(Q.programmeAFinir(court(), false)).toBe(false);               // ligne partielle, sans `programme_construit_le`
  });
});
