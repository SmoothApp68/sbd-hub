/** @jest-environment node */
// 24/12/2026 — UNE QUESTION AJOUTÉE APRÈS COUP SE REPOSE (v2-atelier/specs/deltas/2026-12-24-questions-a-reposer.md).
// La table `Questionnaire.REPOSER` (chaque question a sa fiche), qui la voit et quand, ce qui s'écrit, les mots, et le câblage d'`app.js`.
// À l'écran : `tests/banc/reprise-ecran.js`, scénario H.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/poids.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/reco.js');
const Equilibres = require('../../v2/js/equilibres.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Q = require('../../v2/js/questionnaire.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}
const JOUR = '2026-12-24';
const PROFIL = { objectif: 'muscle', anciennete: '1_3_ans', intention: 'progresser', sexe: 'non_precise', supersets: null, cartes_semaine: {}, questionnaire_fait_le: null };
const profil = (de) => Object.assign({}, PROFIL, de || {});
const carte = (p, de) => Q.questionsAReposer(p, Object.assign({ seances: 10, jour: JOUR }, de || {}));

describe('chaque question du questionnaire a sa fiche', () => {
  test('⚠️ DISCRIMINANT — une question posée sans fiche dans `REPOSER` fait échouer ce test', () => {
    const cles = new Set();
    const etats = [{}, { historique: true, programme: 'construit' }, { programme: 'construit', objectif: 'muscle', temps: 'moins', depuis: '1_3_ans' }, { objectif: 'calisthenie', programme: 'construit' },
      { autre_sport: 'oui', as_sport: 'autre', as_nom: 'zorbing', as_jours: [3], anciennete: '3_a_5_ans' }, { as_sport: 'trail', as_jours: [3], anciennete: '3_a_5_ans' }, { as_sport: 'autre', as_nom: 'judo', as_jours: [3] }];
    const inscription = [Q.BUT, Q.TOI, Q.ANCIENNETE, Q.SALLE, Q.TEMPS, Q.SPORT, Q.PRET];
    Q.ECRANS.concat([Q.SPORT, Q.SEXE, Q.TRACTIONS, Q.SUPERSETS, Q.PRET]).forEach((id) => etats.forEach((x) => [false, true].forEach((court) => {
      if (court && inscription.indexOf(id) < 0) return;
      const v = Q.vueDe(id, { rep: Object.assign(Q.reponsesInitiales({}, {}), x), aDesSeances: !!x.historique, faits: null, court, blocs: Q.blocsDInscription({ objectif: 'calisthenie', programme: 'construis', autreSport: 'oui', aDesSeances: true, affiner: true }), textes: {}, erreurs: {}, profil: {}, catalogue: {} });
      ((v && v.blocs) || []).forEach((b) => (b.champs || [b]).forEach((c) => { if (c.cle) cles.add(/^rec_/.test(c.cle) ? 'recente' : c.cle); }));
    })));
    // Ni des questions : le volet « ma salle » qui s'ouvre, et « Aucune » qui vide les priorités.
    ['salleOuverte', 'aucune'].forEach((k) => cles.delete(k));
    expect(cles.size).toBeGreaterThan(20);
    expect([...cles].filter((k) => !Q.REPOSER[k])).toEqual([]);
  });
  test('une fiche dit quoi faire ; celle qui ne se repose pas dit pourquoi ; aujourd’hui, trois questions vont sur l’accueil', () => {
    Object.keys(Q.REPOSER).forEach((id) => {
      const f = Q.REPOSER[id];
      expect(['accueil', 'refaire', 'jamais']).toContain(f.quand);
      if (f.quand === 'accueil') ['ecran', 'change', f.seule ? 'fait' : 'voix'].forEach((k) => expect(typeof f[k]).toBe('string'));
      else expect(f.pourquoi.length).toBeGreaterThan(8);
    });
    expect(Object.keys(Q.REPOSER).filter((id) => Q.REPOSER[id].quand === 'accueil')).toEqual(['sexe', 'supersets', 'autre_sport']);
  });
});

describe('à qui', () => {
  test('les deux manquent : les deux, dans l’ordre de la table', () => { expect(carte(profil())).toEqual(['sexe', 'supersets']); });
  test.each([
    ['homme ou femme déjà dit', { sexe: 'femme' }, ['supersets']],
    ['le questionnaire terminé : « Non précisé » y est une réponse', { questionnaire_fait_le: '2026-10-01' }, ['supersets']],
    ['« Oui » ou « Non » déjà dit', { supersets: { choix: 'non', refus: [] } }, ['sexe']],
    ['un débutant : jamais les supersets', { anciennete: 'moins_1_an' }, ['sexe']],
    ['Forme : jamais les supersets', { objectif: 'forme' }, ['sexe']],
    ['Calisthénie : jamais les supersets', { objectif: 'calisthenie' }, ['sexe']],
    ['« Juste un carnet » : seulement ce qui change un écran', { intention: 'entretien' }, ['sexe']]
  ])('%s', (nom, de, attendu) => { expect(carte(profil(de))).toEqual(attendu); });
  test('une colonne que la base ne rend pas : on se tait', () => {
    const sans = profil(); delete sans.supersets;
    expect(carte(sans)).toEqual(['sexe']);
    const sansCartes = profil(); delete sansCartes.cartes_semaine;   // la réponse « Plus tard » ne pourrait pas se garder
    expect(carte(sansCartes)).toEqual([]);
    expect(carte(null)).toEqual([]);
  });
});

describe('quand', () => {
  test('après trois séances, pas avant', () => {
    expect(carte(profil(), { seances: 2 })).toEqual([]);
    expect(carte(profil(), { seances: 3 })).toHaveLength(2);
  });
  test('⚠️ « Plus tard » : une seule relance, sept jours après, puis plus jamais', () => {
    const un = Q.questionsRemises({}, ['sexe', 'supersets'], JOUR);
    const p = profil({ cartes_semaine: un });
    expect(carte(p)).toEqual([]);
    expect(carte(p, { jour: '2026-12-30' })).toEqual([]);
    expect(carte(p, { jour: '2026-12-31' })).toEqual(['sexe', 'supersets']);
    const deux = Q.questionsRemises(un, ['sexe', 'supersets'], '2026-12-31');
    expect(carte(profil({ cartes_semaine: deux }), { jour: '2027-06-01' })).toEqual(['autre_sport']);   // la question posée seule prend enfin son tour
    expect(Q.questionManque('sexe', profil({ cartes_semaine: deux }))).toBe(true);   // « À compléter » du Profil la garde
  });
  test('une question vue ne revient jamais ; une autre attend sept jours', () => {
    const p = profil({ cartes_semaine: Q.questionsVues({}, ['sexe'], JOUR) });
    expect(carte(p)).toEqual([]);
    expect(carte(p, { jour: '2026-12-31' })).toEqual(['supersets']);
    expect(Q.questionManque('sexe', p)).toBe(false);
  });
  test('⚠️ la marque ne passe pas pour la réponse du jour à une carte d’équilibre, et garde les autres clés', () => {
    const c = Q.questionsRemises(Q.questionsVues({ autre: { a: 1 } }, ['sexe'], JOUR), ['supersets'], JOUR);
    expect(c).toEqual({ autre: { a: 1 }, 'question:sexe': { vu: JOUR }, 'question:supersets': { tard: JOUR, fois: 1 } });
    expect(Equilibres.repondueLe(c, JOUR)).toBeFalsy();
  });
});

describe('dans le questionnaire', () => {
  test('un écran validé sans réponse compte comme vu ; à l’inscription, un refus est une réponse, la date comprise', () => {
    expect(Q.questionsPassees(Q.TOI, { sexe: 'non_precise' }, {}, JOUR, false)).toEqual({ 'question:sexe': { vu: JOUR } });
    expect(Q.questionsPassees(Q.TOI, { sexe: 'non_precise', sansDate: true }, {}, JOUR, true)).toEqual({ 'question:sexe': { vu: JOUR }, 'question:naissance': { vu: JOUR } });
    expect(Q.questionsPassees(Q.TOI, { sexe: 'homme', naissance: '1990-01-01' }, {}, JOUR, true)).toBeNull();
    expect(Q.questionsPassees(Q.TOI, { sexe: 'homme' }, {}, JOUR, false)).toBeNull();
    expect(Q.questionsPassees(Q.SUPERSETS, {}, {}, JOUR, false)).toEqual({ 'question:supersets': { vu: JOUR } });
    expect(Q.questionsPassees(Q.SUPERSETS, { supersets: 'non' }, {}, JOUR, false)).toBeNull();
  });
  const vue = (id, ids, rep) => Q.vueDe(id, { rep: Object.assign(Q.reponsesAReposer(profil()), rep || {}), faits: null, visibles: ids.map((i) => Q.REPOSER[i].ecran), reposer: true, profil: profil() });
  test('⚠️ rien n’est coché d’avance, « Continuer » attend la réponse, « Je préfère ne pas le dire » en est une', () => {
    const v = vue(Q.SEXE, ['sexe', 'supersets']);
    expect(v.etape).toBe('Question 1 sur 2');
    expect(v.blocs[0].valeur).toBeNull();
    expect(v.blocs[0].options.map((o) => o.libelle)).toEqual(['Homme', 'Femme', 'Je préfère ne pas le dire']);
    expect(v.bouton).toEqual({ libelle: 'Continuer', actif: false });
    expect(v.passer).toBeNull();
    expect(vue(Q.SEXE, ['sexe', 'supersets'], { sexe: 'non_precise' }).bouton.actif).toBe(true);
    expect(Q.champsDeLEcran(Q.SEXE, { sexe: 'femme' }, profil(), {}).champs).toEqual({ sexe: 'femme' });
  });
  test('une seule question : ni rang, ni barre ; « Terminer » ; les supersets se passent pour de bon', () => {
    const v = vue(Q.SUPERSETS, ['supersets']);
    expect([v.etape, v.progression, v.bouton.libelle]).toEqual(['Une question de plus', null, 'Terminer']);
    expect(v.passer).toBe('Passer cette question, ne plus me la poser');
  });
});

describe('les mots', () => {
  test('au singulier, au pluriel, en « Juste un carnet »', () => {
    expect(Q.motsDesQuestions(['sexe', 'supersets'], false).fait).toBe('J’ai 2 questions de plus pour toi. Tes réponses changent tes dessins et ce que je te propose quand tu manques de temps.');
    const une = Q.motsDesQuestions(['sexe'], true);
    expect([une.tete, une.fait]).toEqual(['Pour ton profil', 'J’ai une question de plus pour toi. Ta réponse change tes dessins.']);
  });
  test('« Plus tard » dit la suite, jamais une promesse fausse', () => {
    const un = Q.questionsRemises({}, ['sexe'], JOUR);
    expect(Q.phraseDesQuestionsRemises(['sexe'], un)).toBe('D’accord. Je te la repose dans 7 jours.');
    expect(Q.phraseDesQuestionsRemises(['sexe'], Q.questionsRemises(un, ['sexe'], JOUR))).toBe('D’accord. Tu la retrouves dans ton Profil.');
  });
});

describe('le câblage d’`app.js`', () => {
  const FONCTIONS = ['questionsDuJour', 'avantLesQuestions', 'cartesRemises', 'direLesQuestions', 'remettreLesQuestions', 'ecransDuQuestionnaire', 'contexteDuQuestionnaire', 'continuerLesQuestions', 'champsDeLaQuestion', 'refuserLaQuestion', 'champsDuChoixProfil', 'ligneQuestion', 'defObjet'];
  function bac(de, etat) {
    const poses = [];
    const ctx = Object.assign({
      Questionnaire: Q, Profil, Moteur, Modele, profil: profil(de), seance: null, niveauSeancesCompletes: true, niveauProfilLu: true, etatRoutines: { code: 'ok' },
      faits: { debutsDesSeances: () => new Array(10) }, corpus: () => ({}), jourDuJour: () => JOUR, faitEquilibre: null, placeRepondue: false, questionnaire: null, console, texteErreur: String,
      reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, repeindreLesEquilibres: () => {}, rendreSemaine: () => {}, rendreQuestionnaire: () => {}, vues: { liste: { hidden: false } },
      fermerQuestionnaire: () => { ctx.questionnaire = null; }, facultative: (l) => Object.assign(l, { facultative: true }),
      ligneChoix: (cle, libelle) => ({ libelle, valeur: cle === 'supersets' ? Profil.choixDesSupersets(ctx.profil) : ctx.profil[cle] }),
      poserProfil: (champs) => { poses.push(JSON.parse(JSON.stringify(champs))); Object.assign(ctx.profil, champs); return Promise.resolve(); }
    }, etat || {});
    vm.createContext(ctx);
    vm.runInContext(FONCTIONS.map(extraire).join('\n'), ctx);
    const ouvrir = (ids) => { ctx.questionnaire = { reposer: ids, ecran: Q.REPOSER[ids[0]].ecran, rep: Q.reponsesAReposer(ctx.profil), avant: ctx.avantLesQuestions(ids), repondues: 0 }; return ctx.questionnaire; };
    return { ctx, poses, ouvrir };
  }
  test('⚠️ DISCRIMINANT — silence en séance, sur un profil ou des séances pas encore lus au serveur, sur des routines pas lues', () => {
    expect(bac().ctx.questionsDuJour()).toEqual(['sexe', 'supersets']);
    [{ seance: {} }, { niveauProfilLu: false }, { niveauSeancesCompletes: false }, { etatRoutines: { code: 'jamais' } }, { profil: null }].forEach((e) => expect(bac({}, e).ctx.questionsDuJour()).toEqual([]));
  });
  test('⚠️ chaque question écrit sa réponse ET sa marque ensemble ; « Annuler » rend tout', async () => {
    const b = bac();
    const avant = JSON.parse(JSON.stringify(b.ctx.profil));
    const q = b.ouvrir(['sexe', 'supersets']);
    b.ctx.continuerLesQuestions(false);
    expect(b.poses).toEqual([]);                                    // rien de répondu : « Continuer » n'écrit rien
    q.rep = Object.assign({}, q.rep, { sexe: 'femme' });
    b.ctx.continuerLesQuestions(false);
    expect(b.poses[0]).toEqual({ sexe: 'femme', cartes_semaine: { 'question:sexe': { vu: JOUR } } });
    expect(q.ecran).toBe(Q.SUPERSETS);
    q.rep = Object.assign({}, q.rep, { supersets: 'oui' });
    b.ctx.continuerLesQuestions(false);
    expect(b.poses[1].supersets).toEqual({ choix: 'oui', refus: [] });
    expect(Object.keys(b.poses[1].cartes_semaine)).toEqual(['question:sexe', 'question:supersets']);
    expect(b.ctx.questionnaire).toBeNull();
    expect(b.ctx.faitEquilibre.texte).toBe(Q.QUESTIONS_NOTEES);
    await b.ctx.faitEquilibre.surAnnuler();
    expect(JSON.parse(JSON.stringify(b.ctx.profil))).toEqual(avant);
  });
  test('« Passer » n’écrit que la marque, et le dit sans « Noté »', () => {
    const b = bac({ sexe: 'homme' });
    b.ouvrir(['supersets']);
    b.ctx.continuerLesQuestions(true);
    expect(b.poses).toEqual([{ cartes_semaine: { 'question:supersets': { vu: JOUR } } }]);
    expect(b.ctx.faitEquilibre.texte).toBe(Q.QUESTIONS_ECARTEES);
  });
  test('⚠️ DISCRIMINANT — la ligne du profil et ce qui attend d’être envoyé s’écrivent en UNE fois : l’app fermée entre les deux perdait le geste', () => {
    const ecritures = [], ctx = { Cache: { ecrireMetas: (l) => { ecritures.push(l.map((x) => x[0])); return new Promise(() => {}); } },   // la fin de l'écriture n'arrive jamais : l'app s'est fermée
      CLE_PROFIL: 'profil', CLE_PROFIL_ENVOI: 'profil-a-envoyer', profil: { id: 'A' }, profilAEnvoyer: { sexe: 'femme' }, profilEnvoiLu: true };
    vm.createContext(ctx);
    vm.runInContext(extraire('sauverProfilLocal'), ctx);
    ctx.sauverProfilLocal();
    expect(ecritures).toEqual([['profil', 'profil-a-envoyer']]);
    // L'attente jamais lue ne s'efface pas : seule la ligne s'écrit.
    ctx.profilAEnvoyer = false; ctx.profilEnvoiLu = false;
    ctx.sauverProfilLocal();
    expect(ecritures[1]).toEqual(['profil']);
  });
  test('⚠️ DISCRIMINANT — « Annuler » n’efface pas une autre réponse de carte donnée entre-temps (R95-1)', async () => {
    for (const geste of ['repondre', 'plusTard']) {
      const b = bac({ cartes_semaine: { 'question:sexe': { tard: '2026-01-01', fois: 1 } } });
      if (geste === 'plusTard') b.ctx.remettreLesQuestions(['sexe']);
      else {
        b.ouvrir(['sexe']).rep.sexe = 'homme';
        b.ctx.continuerLesQuestions(false);
        expect(b.ctx.profil.sexe).toBe('homme');
      }
      b.ctx.profil.cartes_semaine = Object.assign({}, b.ctx.profil.cartes_semaine, { decharge_x: { r: 'continuer' } });
      await b.ctx.faitEquilibre.surAnnuler();
      expect(JSON.parse(JSON.stringify(b.ctx.profil.cartes_semaine))).toEqual({ 'question:sexe': { tard: '2026-01-01', fois: 1 }, decharge_x: { r: 'continuer' } });
      expect(b.ctx.profil.sexe).toBe(profil().sexe);
    }
  });
  test('⚠️ remise ou répondue, la place reste vide jusqu’à la prochaine ouverture ; « Annuler » rend la carte', async () => {
    const b = bac();
    b.ctx.remettreLesQuestions(['sexe']);
    expect(b.ctx.placeRepondue).toBe(true);
    await b.ctx.faitEquilibre.surAnnuler();
    expect(b.ctx.placeRepondue).toBe(false);
    b.ouvrir(['supersets']);
    b.ctx.continuerLesQuestions(true);
    expect(b.ctx.placeRepondue).toBe(true);
  });
  test('l’ordre de l’accueil : la reprise et les figures, le fait noté, le niveau, le bilan, les questions, puis la piste et les équilibres', () => {
    const f = extraire('rendreCoachDeLAccueil');
    const rangs = ['figuresDuJour()', 'if (fait)', 'if (placeRepondue)', 'if (niveau)', 'if (bilan)', 'questionsDuJour()', 'programmeDeLInscriptionAProposer()', 'pisteDuJour()'].map((t) => f.indexOf(t));
    expect(rangs.every((r, i) => r >= 0 && (i === 0 || r > rangs[i - 1]))).toBe(true);
  });
  test('⚠️ le Profil : une question sans réponse est vide (elle compte dans « À compléter ») ; « Non précisé » touché en est une', () => {
    const b = bac();
    expect(b.ctx.ligneQuestion('sexe', 'Sexe').valeur).toBeNull();
    const champs = b.ctx.champsDuChoixProfil('sexe', 'non_precise');
    expect(JSON.parse(JSON.stringify(champs))).toEqual({ sexe: 'non_precise', cartes_semaine: { 'question:sexe': { vu: JOUR } } });
    Object.assign(b.ctx.profil, champs);
    expect(b.ctx.ligneQuestion('sexe', 'Sexe').valeur).toBe('non_precise');
    expect(JSON.parse(JSON.stringify(b.ctx.champsDuChoixProfil('sexe', 'homme')))).toEqual({ sexe: 'homme' });
  });
  test('le Profil : la ligne des supersets n’existe pas pour qui n’est pas concerné et n’a rien répondu', () => {
    expect(bac({ objectif: 'forme' }).ctx.ligneQuestion('supersets', 'x')).toBeNull();
    expect(bac({ objectif: 'forme', supersets: { choix: 'non', refus: [] } }).ctx.ligneQuestion('supersets', 'x').valeur).toBe('non');
    // Changer d'avis garde les paires déjà séparées.
    expect(bac({ supersets: { choix: 'non', refus: [['a', 'b']] } }).ctx.champsDuChoixProfil('supersets', 'oui').supersets).toEqual({ choix: 'oui', refus: [['a', 'b']] });
  });
});
