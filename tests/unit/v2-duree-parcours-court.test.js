/** @jest-environment node */
// 01/12/2026 — la durée d'une séance se demande dans le PARCOURS COURT, sous « Construis-le-moi » (QUESTIONNAIRE-COACH-V2, Lot 5 n° 1, delta).
// Avant : le parcours court n'avait pas l'écran « Ton temps » ; ni `duree_seance_min` ni `temps_reponse` n'étaient écrits,
// `Moteur.cibleDuProgramme` rendait `null` et rien ne raccourcissait le programme (séances de 15 à 67 min dans une même semaine).
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
const Moteur = require('../../v2/js/moteur.js');
const Q = require('../../v2/js/questionnaire.js');

const MAINTENANT = new Date('2026-12-01T08:00:00Z');
const ctx = { court: true, maintenant: MAINTENANT };
const vue = (rep) => Q.vueDe('programme', { rep: rep, court: true, aDesSeances: false });
const construis = (rep) => vue(rep).blocs[0].options.filter((o) => o.cle === 'construis')[0];

// Rejoue le parcours court d'un compte neuf jusqu'au profil écrit : chaque écran écrit ses champs par `champsDeLEcran`.
function jouer(choix) {
  let profil = { questionnaire_fait_le: null };
  let rep = Q.reponsesInitiales(profil, {});
  const ecrire = (id) => { profil = Object.assign({}, profil, Q.champsDeLEcran(id, rep, profil, ctx).champs); };
  rep = Q.appliquerChoix(rep, 'depuis', '1_a_3_ans'); rep = Q.appliquerChoix(rep, 'notees', 'non'); ecrire('anciennete');
  rep = Q.appliquerChoix(rep, 'materiel', 'salle_complete'); ecrire('salle');
  rep = Q.appliquerChoix(rep, 'objectif', 'muscle'); ecrire('but');
  rep = Q.appliquerChoix(rep, 'programme', 'construis');
  rep = Q.appliquerChoix(rep, 'seances', 4);
  choix(rep, (r) => { rep = r; });
  return { profil: () => { const lu = rep; rep = lu; ecrire('programme'); return profil; }, rep: () => rep };
}

describe('parcours court → « Construis-le-moi » → une durée choisie', () => {
  test('« Construis-le-moi » ouvre les jours PUIS la durée, juste dessous (45 · 60 · 75 · 90 · Plus), aucune pré-cochée', () => {
    let rep = Q.reponsesInitiales({}, {});
    rep = Q.appliquerChoix(rep, 'programme', 'construis');
    const apres = construis(rep).apres;
    expect(apres.titre).toBe('Combien de jours par semaine, réalistement ?');
    const duree = apres.suite[0];
    expect(duree.cle).toBe('duree');
    expect(duree.titre).toBe('Combien de temps par séance ?');
    expect(duree.options.map((o) => o.cle)).toEqual([45, 60, 75, 90, 'plus']);
    expect(duree.valeur).toBeNull();                                          // pas de durée inventée
    expect(vue(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'programme', 'moi')).blocs[0].options.some((o) => o.apres)).toBe(false);
  });

  test('« Continuer » attend les jours ET la durée, comme il attend les jours', () => {
    let rep = Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'programme', 'construis');
    expect(Q.ecranPret('programme', rep, true)).toBe(false);
    rep = Q.appliquerChoix(rep, 'seances', 4);
    expect(Q.ecranPret('programme', rep, true)).toBe(false);                  // les jours seuls ne suffisent plus
    rep = Q.appliquerChoix(rep, 'duree', 60);
    expect(Q.ecranPret('programme', rep, true)).toBe(true);
    expect(Q.ecranPret('programme', rep, false)).toBe(true);                  // le complet a ses écrans « Ton temps » et 8b
    // « Plus » sans minutes tapées : pas une réponse
    let plus = Q.appliquerChoix(Q.appliquerChoix(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'programme', 'construis'), 'seances', 4), 'duree', 'plus');
    expect(Q.ecranPret('programme', plus, true)).toBe(false);
    plus = Object.assign({}, plus, { duree: Q.lireChamp('duree', '110', Number, MAINTENANT).valeur });
    expect(Q.ecranPret('programme', plus, true)).toBe(true);
  });

  test('DISCRIMINANT — la durée choisie s’écrit : `duree_seance_min` ET `temps_reponse = max`, comme l’écran « Ton temps »', () => {
    const j = jouer((rep, poser) => poser(Q.appliquerChoix(rep, 'duree', 75)));
    const p = j.profil();
    expect(p.programme_choix).toBe('construis');
    expect(p.seances_par_semaine).toBe(4);
    expect(p.duree_seance_min).toBe(75);
    expect(p.temps_reponse).toBe('max');
    // la même écriture que l'écran « Ton temps » avec « C'est mon maximum »
    const temps = Q.champsDeLEcran('temps', Object.assign(Q.reponsesInitiales({}, {}), { temps: 'max', duree: 75 }), {}, {}).champs;
    expect(temps).toEqual({ temps_reponse: 'max', duree_seance_min: 75 });
  });

  test('DISCRIMINANT — le profil a une durée, donc le programme a une cible (`Moteur.cibleDuProgramme`)', () => {
    const p = jouer((rep, poser) => poser(Q.appliquerChoix(rep, 'duree', 60))).profil();
    expect(Moteur.cibleDuProgramme(p.temps_reponse, p.duree_seance_min, p.intention)).toBe(60);
  });

  test('sans durée choisie : rien n’est écrit (avant : jamais rien) et la cible reste `null`', () => {
    const p = jouer(() => {}).profil();
    expect(p.duree_seance_min).toBeUndefined();
    expect(p.temps_reponse).toBeUndefined();
    expect(Moteur.cibleDuProgramme(p.temps_reponse, p.duree_seance_min, p.intention)).toBeNull();
  });

  test('un `temps_reponse` déjà répondu (« Moins en ce moment ») est gardé ; une durée déjà au profil pré-remplit la rangée', () => {
    const profil = { temps_reponse: 'moins', duree_seance_min: 45, seances_par_semaine: 3 };
    let rep = Q.reponsesInitiales(profil, {});
    rep = Q.appliquerChoix(rep, 'programme', 'construis');
    expect(construis(rep).apres.suite[0].valeur).toBe(45);
    rep = Q.appliquerChoix(rep, 'duree', 60);
    const champs = Q.champsDeLEcran('programme', rep, profil, ctx).champs;
    expect(champs.duree_seance_min).toBe(60);
    expect(champs.temps_reponse).toBeUndefined();                             // « moins » est déjà là
  });

  test('« Je crée mes routines » : aucune durée demandée ni écrite', () => {
    let rep = Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'programme', 'moi');
    rep = Q.appliquerChoix(rep, 'duree', 60);
    expect(Q.champsDeLEcran('programme', rep, {}, ctx).champs).toEqual({ programme_choix: 'moi' });
  });

  test('le bandeau « questionnaire pas terminé » ne change pas : la durée n’y entre pas (décision n° 59)', () => {
    const p = { questionnaire_fait_le: null, anciennete: '1_a_3_ans', historique_declare: 'non_note', programme_choix: 'construis', seances_par_semaine: 4 };
    expect(Q.questionnaireAAchever(p, false)).toBe(false);
  });
});
