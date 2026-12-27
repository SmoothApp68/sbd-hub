// 27/12/2026 — L'IMPORT, FACILE À TROUVER (specs/deltas/2026-12-27-import-facile-a-trouver.md) : S'entraîner avant la première séance, « Juste un carnet », Réglages.
// Le vrai code d'`app.js`, sorti du fichier par son nom. jsdom : `rendu.js` se termine par `this`.
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
['modele', 'semaine', 'periode', 'poids', 'moteur', 'profil', 'generateur', 'reco'].forEach((m) => require('../../v2/js/' + m + '.js'));
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Modele = window.THModele, Semaine = window.THSemaine;
const Q = require('../../v2/js/questionnaire.js');
const Import = require('../../v2/js/importhevy.js');
require('../../v2/js/rendu.js');
const { profilEcran } = require('./aide-profil-ecran.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const f = (nom) => APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
const LIGNE = 'Importer mes séances de Hevy ou Strong', VIDE = 'Aucune séance cette semaine.';

describe('S’entraîner, avant la toute première séance', () => {
  // `carte` : la carte que l'accueil choisit.
  function accueil(o) {
    const noeuds = { 'coach-accueil': document.createElement('div'), 'liste-seances': document.createElement('div') }, ouverts = [];
    const lundi = o.lundi || Semaine.bornesSemaine(new Date()).lundi, dimanche = new Date(lundi.getTime() + 6 * 864e5);
    const ctx = { Accueil: { choisir: () => (o.carte ? { cle: o.carte, vue: {} } : null), montree: () => null }, Rendu: Object.assign({}, window.THRendu, { rendreCoachDeLAccueil: () => {} }), Modele, Semaine, Date,
      $: (id) => noeuds[id], seance: o.seance || null, faitEquilibre: o.note ? { texte: 'Noté.' } : null, cartesDeLAccueil: () => ({}), jourDuJour: () => '2026-12-27', placeEnMemoire: () => null, garderLaPlace() {},
      accueilPret: () => o.pret !== false, local: { seances: o.seances || [] }, semaineCourante: () => ({ bornes: { lundi, dimanche } }),
      Routeur: { IMPORT: 'import' }, allerA: (v) => ouverts.push(v), ouvrirImport: () => ouverts.push('ouvert') };
    vm.createContext(ctx);
    vm.runInContext(['phraseVideDeLaSemaine', 'poserLaLigneDImport', 'ouvrirLImport', 'rendreCoachDeLAccueil'].map(f).join('\n'), ctx);
    const liste = noeuds['liste-seances'];
    liste.textContent = 'avant';
    ctx.rendreCoachDeLAccueil();
    return { ctx, liste, ouverts, dit: liste.textContent.replace('\u203a', '') };
  }
  test('un compte sans séance : la ligne à la place de la phrase ; elle ouvre l’import', () => {
    const a = accueil({});
    expect(a.dit).toBe(LIGNE);
    a.liste.querySelector('button').click();
    expect(a.ouverts).toEqual(['import', 'ouvert']);
  });
  test('la carte du film propose déjà d’importer : la phrase seule ; une autre carte ne la fait pas taire', () => {
    expect(accueil({ carte: 'film' }).dit).toBe(VIDE);
    expect(accueil({ carte: 'programme' }).dit).toBe(LIGNE);
  });
  test('la carte du film arrive après la ligne : la ligne s’en va', () => {
    const a = accueil({});
    a.ctx.Accueil.choisir = () => ({ cle: 'film', vue: {} });
    a.ctx.rendreCoachDeLAccueil();
    expect(a.liste.textContent).toBe(VIDE);
  });
  test('sous une réponse qu’on vient de noter, pendant une séance, ou tant que tout n’est pas lu : la phrase', () => {
    expect(accueil({ note: true }).dit).toBe(VIDE);
    expect(accueil({ seance: { id: 's' } }).dit).toBe(VIDE);
    expect(accueil({ pret: false }).dit).toBe(VIDE);
  });
  test('dès une séance, ou sur une autre semaine : la liste n’est pas touchée', () => {
    expect(accueil({ seances: [{ id: 's' }] }).dit).toBe('avant');
    expect(accueil({ lundi: new Date(2026, 5, 1) }).dit).toBe('avant');
  });
  test('la liste de la semaine se dessine avant la carte, qui décide de la ligne', () => {
    const corps = f('rendreSemaine');
    expect(corps.indexOf('Rendu.rendreJours(')).toBeGreaterThan(0);
    expect(corps.indexOf('rendreCoachDeLAccueil();')).toBeGreaterThan(corps.indexOf('Rendu.rendreJours('));
  });
});

describe('à l’inscription, « Juste un carnet »', () => {
  const vue = (id, rep) => {
    const r = Object.assign(Q.reponsesInitiales({}, {}), rep);
    return Q.vueDe(id, { rep: r, court: true, blocs: Q.blocsDInscription({ carnet: r.carnet, objectif: r.objectif, aDesRoutines: false }), textes: {}, erreurs: {} });
  };
  const laCase = (v) => v.blocs.filter((b) => b.cle === 'importer')[0];
  const CARNET = { carnet: true, sexe: 'homme', sansDate: true };
  test('l’écran « Toi » porte la case, jamais cochée d’avance ; avec le coach, elle reste à l’écran suivant', () => {
    expect(laCase(vue(Q.TOI, CARNET))).toMatchObject({ titre: 'Facultatif', valeur: false, options: [{ libelle: LIGNE }] });
    expect(laCase(vue(Q.TOI, { objectif: 'force', sexe: 'homme', sansDate: true }))).toBeUndefined();
    expect(laCase(vue(Q.ANCIENNETE, { objectif: 'force', depuis: '1_a_3_ans' })).options[0].libelle).toBe(LIGNE);
  });
  test('cochée, le bouton dit « Continuer » et l’écran se quitte par l’import ; décochée, « Commencer »', () => {
    expect(vue(Q.TOI, CARNET).bouton).toEqual({ libelle: 'Commencer', actif: true });
    const r = Q.appliquerChoix(Object.assign(Q.reponsesInitiales({}, {}), CARNET), 'importer', true);
    expect(vue(Q.TOI, r).bouton).toEqual({ libelle: 'Continuer', actif: true });
    expect(Q.versLImport(Q.TOI, r)).toBe(true);
    expect(Q.versLImport(Q.TOI, Q.appliquerChoix(r, 'importer', true))).toBe(false);
  });
  test('le même lecteur à l’ancienneté : jamais pour qui commence, jamais à « Toi » avec le coach', () => {
    expect(Q.versLImport(Q.ANCIENNETE, { notees: 'import', depuis: '1_a_3_ans' })).toBe(true);
    expect(Q.versLImport(Q.ANCIENNETE, { notees: 'import', depuis: Q.COMMENCE })).toBe(false);
    expect(Q.versLImport(Q.TOI, { notees: 'import', objectif: 'force' })).toBe(false);
    expect(Q.versLImport(Q.BUT, { notees: 'import', carnet: true })).toBe(false);
  });
  test('après l’import, l’accueil : jamais « Où tu t’entraînes ? » à qui ne veut pas du coach', () => {
    const jouer = (rep) => {
      const faits = [];
      const ctx = { importDuQuestionnaire: { rep, court: true }, importHevy: null, faits: { seancesDEntrainement: () => [] }, corpus: () => ({}), Questionnaire: Q, aDesRoutinesConnu: () => false,
        Routeur: { RACINE: 'racine' }, allerA: (v) => faits.push(v), rendreSemaine: () => faits.push('semaine'), ouvrirQuestionnaire: (o) => faits.push(o.ecran) };
      vm.createContext(ctx);
      vm.runInContext(f('reprendreLeQuestionnaire'), ctx);
      ctx.reprendreLeQuestionnaire();
      return faits;
    };
    expect(jouer(CARNET)).toEqual(['racine', 'semaine']);
    expect(jouer({ objectif: 'force', depuis: '1_a_3_ans' })).toEqual([Q.SALLE]);
  });
});

describe('Réglages et la feuille de rattachement', () => {
  test('« Mes données » : importer, exporter ; le widget dans « Mon compte », avec la suppression', () => {
    const e = profilEcran({ username: 'a' });
    const lignes = (g) => [].concat(...e.vue.sections.filter((s) => s && s.groupe === g).map((s) => s.lignes)).filter(Boolean).map((l) => l.libelle);
    expect(lignes('Mes données')).toEqual([LIGNE, 'Exporter mes données']);
    expect(lignes('Mon compte')).toContain('Widget d’accueil');
    expect(e.vue.resumes['Mes données']).toBe('Importer de Hevy ou Strong \u00B7 Exporter');
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, e.vue);
    expect(cible.querySelector('.p-gr[data-groupe="Mes données"] .p-sect')).toBeNull();
    expect(cible.querySelector('.p-gr[data-groupe="Mon compte"] #btn-supprimer-compte')).not.toBeNull();
  });
  test('la feuille nomme l’appli d’où vient le fichier', () => {
    expect(Import.titreRattacher('Running (Treadmill)', true)).toBe('« Running (Treadmill) » chez Strong, c’est…');
    expect(Import.titreRattacher('Good Morning (Barre)')).toBe('« Good Morning (Barre) » chez Hevy, c’est…');
    expect(f('lireImport')).toMatch(/imp\.strong = strong;/);
  });
});
