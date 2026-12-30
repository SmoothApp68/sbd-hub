/** @jest-environment node */
//
// 60-2a (commit 5) — LE PROFIL : « MON BUT », « TON TEMPS », « TERMINER MON QUESTIONNAIRE ».
//
// QUESTIONNAIRE-COACH-V2 §6 : les réponses du questionnaire se changent ensuite
// dans Profil, une ligne à la fois, et par la MÊME fonction de préparation des
// champs que le questionnaire (`Profil.preparerChamps`) : un objectif qui change
// date `objectif_depuis`, une réponse inchangée n'écrit rien. Leurs PHRASES D'AIDE,
// retirées en 60-2a (elles promettaient un effet absent), sont revenues avec leurs
// lecteurs (60-2b, ECRAN-PROFIL §4 bis) : une phrase sous le titre de la feuille de
// l'objectif et de celle des priorités, une sous-ligne par réponse de temps qu'une
// règle lit (« moins », « varie » ; ni « maximum » ni « marge »).
//
// ⚠️ L'écran (`rendreProfilEcran`) et les feuilles (`ouvrirReponseProfil`,
// `ouvrirPrioritesProfil`, `ecrireReponse`) se REJOUENT dans un bac `vm` — les
// fonctions d'`app.js`, extraites, avec le vrai `profil.js`.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
require('../../v2/js/modele.js');
require('../../v2/js/moteur.js');   // `Profil.aideObjectif` lit `Moteur.ZONES`
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Profil = require('../../v2/js/profil.js');
const { profilEcran } = require('./aide-profil-ecran.js');
const M = require('../../v2/js/ma-priorite.js'), C = require('../../v2/js/construction-par-cibles.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};

describe('60-2a — les règles pures du Profil : priorités, sections, ligne du questionnaire', () => {
  test('`basculerPriorite` : on ajoute, on retire, deux au plus (la troisième est sans effet)', () => {
    expect(Profil.basculerPriorite(null, 'squat_barre')).toEqual(['squat_barre']);
    expect(Profil.basculerPriorite(['squat_barre'], 'dos')).toEqual(['squat_barre', 'dos']);
    expect(Profil.basculerPriorite(['squat_barre', 'dos'], 'squat_barre')).toEqual(['dos']);
    expect(Profil.basculerPriorite(['squat_barre', 'dos'], 'bras')).toEqual(['squat_barre', 'dos']);
    // 26/12/2026 — UN exercice : un autre prend sa place, le muscle reste.
    expect(Profil.basculerPriorite(['squat_barre', 'dos'], 'tractions')).toEqual(['dos', 'tractions']);
    const trois = ['squat_barre', 'tractions', 'developpe_couche_barre'];     // gardées : on ne peut que retirer
    expect(Profil.basculerPriorite(trois, 'bras')).toEqual(trois);
    expect(Profil.basculerPriorite(trois, 'tractions')).toEqual(['squat_barre', 'developpe_couche_barre']);
  });

  test('`avecPriorite` (« En faire ma priorité ») : un second « oui » ne retire rien', () => {
    expect(Profil.avecPriorite(['tractions'], 'squat_barre')).toEqual(['squat_barre']);   // le bouton ne se montre pas dans ce cas (`Generateur`, `pleines`)
    expect(Profil.avecPriorite(['tractions', 'squat_barre'], 'squat_barre')).toEqual(['tractions', 'squat_barre']);
    expect(Profil.avecPriorite(null, 'squat_barre')).toEqual(['squat_barre']);
  });

  test('`basculerPriorite` ne modifie pas la liste reçue', () => {
    const l = ['squat_barre'];
    Profil.basculerPriorite(l, 'tractions');
    expect(l).toEqual(['squat_barre']);
  });

  test('`resumeDesPriorites` : pas répondu (null), « Rien en particulier » ([]), ou les libellés dans l’ordre choisi', () => {
    expect(Profil.resumeDesPriorites(null)).toBe(null);
    expect(Profil.resumeDesPriorites(undefined)).toBe(null);
    expect(Profil.resumeDesPriorites([])).toBe('Rien en particulier');
    expect(Profil.resumeDesPriorites(['tractions', 'squat_barre'])).toBe('Tractions, Squat');
  });

  test('`sectionBut` : « MON BUT », deux lignes (But d’entraînement, Ta priorité), AUCUNE phrase d’aide', () => {
    const ouverts = [];
    const sec = Profil.sectionBut({ objectif: 'muscle', priorites: ['squat_barre'] }, (c) => ouverts.push(c));
    expect(sec.titre).toBe('MON BUT');
    expect(sec.lignes.map((l) => [l.libelle, l.valeur])).toEqual([['But d’entraînement', 'Muscle'], ['Objectifs en entretien', 'Aucun'], ['Ma priorité', 'Squat']]);   // 225 : une ligne de plus
    expect(sec.aide).toBeUndefined();
    expect(sec.note).toBeUndefined();
    expect(sec.lignes.every((l) => l.sous === undefined)).toBe(true);
    sec.lignes.forEach((l) => l.surChoix());
    expect(ouverts).toEqual(['objectif', 'entretien', 'priorites']);
  });

  test('`sectionBut` sans réponse : les deux lignes sont « à renseigner » (valeur nulle)', () => {
    const sec = Profil.sectionBut({ objectif: null, priorites: null }, () => {});
    expect(sec.lignes.map((l) => l.valeur)).toEqual([null, 'Aucun', null]);
    expect(Profil.sectionBut(null, () => {}).lignes.map((l) => l.valeur)).toEqual([null, 'Aucun', null]);
    // ⚠️ DISCRIMINANT — une figure vit dans sa colonne : la ligne la nomme, seule ou après un muscle, et le chat dit la même chose.
    const Parler = require('../../v2/js/parler.js');
    [[{ priorites: [], figure_visee: 'front_lever' }, 'Front lever'], [{ priorites: ['dos'], figure_visee: 'muscle_up' }, 'Dos, Muscle-up']].forEach(([p, dit]) => {
      expect(Profil.sectionBut(p, () => {}).lignes.filter((l) => l.libelle === 'Ma priorité')[0].valeur).toBe(dit);
      expect(Parler.actionDe({ intention: 'priorites', cle: 'bras' }, { profil: p }).compris.sous).toContain(dit);
    });
  });

  test('`ligneTemps` : « Mon temps », la réponse en toutes lettres, sans phrase', () => {
    const l = Profil.ligneTemps({ temps_reponse: 'marge' }, () => {});
    expect(l.libelle).toBe('Mon temps');
    expect(l.valeur).toBe('J’ai de la marge pour en faire plus');
    expect(l.sous).toBeUndefined();
    expect(Profil.ligneTemps({ temps_reponse: null }, () => {}).valeur).toBe(null);
  });

  test('⚠️ DISCRIMINANT — `ligneQuestionnaire` : seulement quand la colonne est VIDE ; remplie ou inconnue, rien', () => {
    const ouvrir = () => {};
    expect(Profil.ligneQuestionnaire({ questionnaire_fait_le: null }, ouvrir)).toEqual({ libelle: 'Terminer mon questionnaire', surChoix: ouvrir });
    expect(Profil.ligneQuestionnaire({ questionnaire_fait_le: '2026-10-07T10:00:00.000Z' }, ouvrir)).toBe(null);
    expect(Profil.ligneQuestionnaire({ id: 'u1' }, ouvrir)).toBe(null);          // colonne absente : on ne sait pas
    expect(Profil.ligneQuestionnaire(null, ouvrir)).toBe(null);
  });
});

describe('60-2a — l’écran Profil : où sont les sections, ce qu’elles ouvrent', () => {
  const titres = (e) => e.vue.sections.filter(Boolean).map((s) => s.titre);

  test('⚠️ « Mon coach » s’ouvre sur « MON BUT » : tout en découle. Puis ses réglages (le coach, le rythme, la phase), puis « MA SEMAINE »', () => {
    const e = profilEcran({ id: 'u1', intention: 'progresser', rythme_progression: 'normal', questionnaire_fait_le: '2026-10-07T10:00:00.000Z' });
    const t = titres(e);
    expect(t.slice(0, 3)).toEqual(['MON BUT', 'CE QUE FAIT LE COACH', 'MA SEMAINE']);
    expect(e.section('CE QUE FAIT LE COACH').lignes.map((l) => l.libelle)).toEqual(['Le coach', 'Mon rythme', 'Ma phase']);
  });

  test('en « Juste un carnet », « Mon rythme » s’efface, « MON BUT » reste (c’est une réponse, pas un réglage du coach)', () => {
    const e = profilEcran({ id: 'u1', intention: 'entretien', questionnaire_fait_le: '2026-10-07T10:00:00.000Z' });
    expect(e.reglage('Mon rythme')).toBe(null);
    expect(titres(e)).toContain('MON BUT');
  });

  test('« MA SEMAINE » : « Mon temps » vient SOUS la durée d’une séance, sans phrase d’aide', () => {
    const e = profilEcran({ id: 'u1', temps_reponse: 'moins', questionnaire_fait_le: '2026-10-07T10:00:00.000Z' });
    const s = e.section('MA SEMAINE');
    expect(s.lignes.map((l) => l.libelle)).toEqual(['Séances par semaine', 'Durée d’une séance', 'Mon temps']);
    expect(s.lignes[2].valeur).toBe('J’ai moins de temps en ce moment');
    expect(s.lignes[2].sous).toBeUndefined();
    expect(s.aide).toBeUndefined();
  });

  test('chaque ligne ouvre SA feuille', () => {
    const e = profilEcran({ id: 'u1', questionnaire_fait_le: '2026-10-07T10:00:00.000Z' });
    e.section('MON BUT').lignes.forEach((l) => l.surChoix());
    e.section('MA SEMAINE').lignes[2].surChoix();
    expect(e.ouverts).toEqual(['objectif', 'entretien', 'priorites', 'temps_reponse']);
  });

  test('⚠️ DISCRIMINANT — « Terminer mon questionnaire » en tête tant que la colonne est vide ; elle ouvre le questionnaire', () => {
    const e = profilEcran({ id: 'u1', questionnaire_fait_le: null });
    expect(e.vue.questionnaire.libelle).toBe('Terminer mon questionnaire');
    e.vue.questionnaire.surChoix();
    expect(e.questionnairesOuverts).toEqual([true]);
  });

  test('rempli, ou ligne inconnue : pas de ligne en tête', () => {
    expect(profilEcran({ id: 'u1', questionnaire_fait_le: '2026-10-07T10:00:00.000Z' }).vue.questionnaire).toBe(null);
    expect(profilEcran({ id: 'u1' }).vue.questionnaire).toBe(null);
  });

  test('le bandeau d’accueil du profil n’existe plus (`onboarding_completed` ne décide plus rien ici)', () => {
    const e = profilEcran({ id: 'u1', onboarding_completed: false, questionnaire_fait_le: '2026-10-07T10:00:00.000Z' });
    expect(e.vue.accueil).toBeUndefined();
  });
});

describe('60-2a — les feuilles : une réponse du Profil s’écrit comme celle du questionnaire', () => {
  function bac(profil, decor) {
    const ecrits = [];
    const refaits = [];
    const ouvertures = [];
    const vues = { choix: null, priorite: null };
    let rendus = 0;
    const ctx = {
      Profil, Date, Object, Array,
      profil,
      feuilleProfil: null,
      $: () => ({}),
      valeurProfil: (cle) => (ctx.profil ? ctx.profil[cle] : null),
      defObjet: (cle, v) => { const o = {}; o[cle] = v; return o; },
      ecrireProfil: (champs) => { ecrits.push(champs); },
      // 23/12/2026 — changer de but : ce que la feuille lit de l'app (le programme vient-il du coach, un bloc est-il en cours) et « Refaire mon programme »
      Moteur: require('../../v2/js/moteur.js'), local: { blocs: (decor && decor.blocs) || [] },
      routinesDuProgramme: () => ({ routines: decor && decor.suivi ? [{ dossier: decor.suivi }] : [], coach: !!(decor && decor.duCoach) }),
      // 25/12/2026 — « Ma priorité » : ce que `Valider` lit pour savoir s'il faut montrer un avant / après.
      Priorite: require('../../v2/js/priorite.js'), prioriteEnCours: () => (decor && decor.chemin) || null, routinesPretes: () => true,
      MaPriorite: M, Modele: global.THModele, Parler: { PHRASE_PRE: 'pré' }, racine: { THCibles: C }, entreeDuProgramme: () => ({ objectif: 'force', anciennete: '3_a_5_ans' }),
      poserLesMuscles: () => ({ manques: (decor && decor.manques) || [] }), phraseDesManques: (m) => m.map((x) => x.zone + ' : ' + x.cause).join(' '),
      blocDeMaPriorite: (p, etat) => ({ etat, lire: (e) => M.vueDe(e, { objectif: 'muscle', figures: ['muscle_up'], frequences: {}, faits: {}, seances: {}, catalogue: {}, exercices: [], alias: [] }) }), mesurerMaPriorite: () => {}, figureMuette: () => false, rendreLaHauteurDeMaPriorite: () => {}, finirLaSeanceDAbord: (titre, aide) => { ouvertures.push(['seance', titre, aide]); },
      routines: [], reponsesDesCartes: () => (ctx.profil && ctx.profil.cartes_semaine) || {}, Routines: { enService: () => (decor && decor.routines) || [], dossierPropre: (d) => d },
      ouvrirLesMuscles: (l) => { ouvertures.push(['muscles', l]); },
      ouvrirLaPriorite: (n, duProfil) => { ouvertures.push(['avant-apres', duProfil]); }, ouvrirLArretDeLaPriorite: (l) => { ouvertures.push(['arret', l]); },
      refaireMonProgramme: () => { refaits.push(ecrits.length); }, seance: (decor && decor.seance) || null,
      fermerVoile: () => { ctx.ferme = (ctx.ferme || 0) + 1; },
      noterLaSaisieDuVoile: () => {},
      ouvrirFeuilleProfil: () => { ctx.feuilleProfil({}); },
      Rendu: {
        rendreFeuilleChoix: (c, v) => { vues.choix = v; rendus++; },
        rendreFeuilleMaPriorite: (c, v) => { vues.priorite = v; rendus++; }
      }
    };
    vm.createContext(ctx);
    ['ecrireReponse', 'blocsEnCours', 'ouvrirReponseProfil', 'ouvrirPrioritesProfil', 'musclesEnCours', 'aDesSeries', 'estUneBarre', 'prioritesSansEffet', 'musclesLaisses', 'barresSansJournal', 'figuresSansJournal', 'prioritesAMontrer', 'dossierAvecSaFigure', 'leProgrammeSertLaFigure', 'figureARefaire', 'validerLesPriorites', 'dossierDeLaPriorite', 'musclesQuiChangent', 'noterLesPriorites'].forEach((f) => vm.runInContext(extraire(f), ctx));
    return { ctx, ecrits, refaits, ouvertures, vues, ouvrir: (cle) => vm.runInContext('ouvrirReponseProfil(' + JSON.stringify(cle) + ')', ctx),
             ecrire: (e) => { ctx.e = e; vm.runInContext('ecrireReponse(e)', ctx); }, rendus: () => rendus };
  }

  // 24/12/2026 — un but se touche (il montre ce qu'il change), puis « Valider » le prend.
  const prendre = (b, cle) => { b.vues.choix.surChoix(cle); b.vues.choix.surValider(); };

  test('« Objectif » : la feuille des quatre objectifs, sa phrase d’aide, sans « Effacer » ; le choix écrit l’objectif ET sa date', () => {
    const b = bac({ id: 'u1', objectif: null });
    b.ouvrir('objectif');
    const v = b.vues.choix;
    expect(v.titre).toBe('But d’entraînement');
    expect(v.aide).toBe('Ton but règle tes reps, la façon de monter ta charge et la construction de ton programme.');
    expect(v.surEffacer).toBe(null);
    expect(v.options.map((o) => o.libelle)).toEqual(['Force', 'Muscle', 'Force et muscle', 'Forme et santé', 'Calisthénie']);
    v.surChoix('muscle');
    expect(b.ecrits).toEqual([]);                                     // toucher ne prend pas
    b.vues.choix.surValider();
    expect(b.ecrits).toHaveLength(1);
    expect(Object.keys(b.ecrits[0]).sort()).toEqual(['objectif', 'objectif_depuis']);
    expect(b.ecrits[0].objectif).toBe('muscle');
    expect(Number.isNaN(Date.parse(b.ecrits[0].objectif_depuis))).toBe(false);
  });

  test('⚠️ DISCRIMINANT — le MÊME objectif ne réécrit rien (ni valeur ni date) : c’est la fonction du questionnaire', () => {
    const b = bac({ id: 'u1', objectif: 'muscle', objectif_depuis: '2026-09-01T10:00:00.000Z' });
    b.ouvrir('objectif');
    prendre(b, 'muscle');
    expect(b.ecrits).toEqual([]);
    prendre(b, 'force');
    // 23/12/2026 — Muscle → Force change la façon de monter : la feuille le dit d'abord, rien n'est écrit avant le choix.
    expect(b.ecrits).toEqual([]);
    b.vues.choix.surChoix('garder');
    expect(b.ecrits).toHaveLength(1);
    expect(b.ecrits[0].objectif).toBe('force');
  });

  test('⚠️ 23/12 — changer de but ne passe plus en silence : la feuille dit ce qui change, « Garder » écrit le but seul, « Refaire » écrit puis ouvre « Refaire mon programme »', () => {
    const b = bac({ id: 'u1', objectif: 'force', objectif_depuis: '2026-09-01T10:00:00.000Z' }, { duCoach: true });
    b.ouvrir('objectif');
    prendre(b, 'muscle');
    expect(b.ecrits).toEqual([]);                                    // rien avant le choix
    const f = b.vues.choix;
    expect(f.titre).toBe('Tu passes de Force à Muscle.');
    expect(f.aide).toBe('Je fais monter tes reps avant ta charge. Ton programme a été construit pour ton ancien but.');
    expect(f.options.map((o) => o.cle)).toEqual(['refaire', 'garder']);   // un programme du coach : « Refaire » d'abord
    expect(f.reco).toBeUndefined();                                  // aucune source lue : aucune reco
    f.surAnnuler();                                                  // « Annuler » revient à la liste des buts, sans rien écrire
    expect(b.vues.choix.titre).toBe('But d’entraînement');
    expect(b.ecrits).toEqual([]);
    prendre(b, 'muscle');
    b.vues.choix.surChoix('refaire');
    expect(b.ecrits).toHaveLength(1);
    expect(b.ecrits[0].objectif).toBe('muscle');
    expect(b.refaits).toEqual([1]);                                  // le but est écrit AVANT d'ouvrir « Refaire mon programme »
    const g = bac({ id: 'u1', objectif: 'force' });
    g.ouvrir('objectif');
    prendre(g, 'muscle');
    expect(g.vues.choix.options.map((o) => o.cle)).toEqual(['garder', 'refaire']);   // ses propres séances : « Garder » d'abord
    g.vues.choix.surChoix('garder');
    expect(g.ecrits).toHaveLength(1);
    expect(g.refaits).toEqual([]);
  });

  test('⚠️ 23/12 — `Profil.changementDeBut` se LIT sur l’écart des deux fiches : même fiche ou rien de visible → null ; « Juste un carnet » ne promet aucune charge', () => {
    expect(Profil.changementDeBut('force', 'force', { duCoach: true, blocOuvert: true })).toBe(null);
    expect(Profil.changementDeBut(null, 'muscle', {})).toBe(null);                       // sans réponse → Muscle : mêmes reps, même montée
    expect(Profil.changementDeBut('force', 'les_deux', {})).toBe(null);                  // la charge d'abord sur les barres des deux côtés, pas de programme du coach
    const v = Profil.changementDeBut('muscle', 'force', { duCoach: true, blocOuvert: true });
    expect(v.titre).toBe('Tu passes de Muscle à Force.');
    expect(v.lignes).toEqual(['Sur tes barres principales, je monte la charge et je garde les reps.', 'Ton programme a été construit pour ton ancien but.']);
    // 27/12/2026 — ce que devient le bloc dépend du choix : chaque bouton le dit pour lui.
    expect(v.options.map((o) => [o.cle, o.sous])).toEqual([
      ['refaire', 'Je le construis pour ton nouveau but. Tu le vois avant de valider. Ton bloc en cours s’arrête.'],
      ['garder', 'Tes séances restent. Seules mes propositions suivent ton nouveau but. Ton bloc en cours se termine comme prévu. Le suivant suit ton nouveau but.']]);
    // Un programme de force a des phases : le même mot que sur ses écrans.
    expect(Profil.changementDeBut('force', 'muscle', { duCoach: true, blocOuvert: true, enPhase: true }).options.map((o) => o.sous.replace(/^.*ton nouveau but\. (Tu le vois avant de valider\. )?/, ''))).toEqual([
      'Ta phase en cours s’arrête.', 'Ta phase en cours se termine comme prévu. La suivante suit ton nouveau but.']);
    expect(Profil.changementDeBut('muscle', 'force', { duCoach: true }).options.some((o) => /bloc/.test(o.sous))).toBe(false);
    expect(Profil.changementDeBut('muscle', 'force', { blocOuvert: false }).lignes).toEqual(['Sur tes barres principales, je monte la charge et je garde les reps.']);
    const carnet = Profil.changementDeBut('muscle', 'force', { duCoach: true, blocOuvert: true, sansCoach: true });
    expect(carnet.lignes).toEqual(['Ton programme a été construit pour ton ancien but.']);
    expect(carnet.options[1].sous).toBe('Tes séances restent telles quelles.');
    expect(Profil.changementDeBut('muscle', 'force', { sansCoach: true })).toBe(null);
    expect(Profil.changementDeBut(null, 'forme', { duCoach: true }).titre).toBe('Ton but devient Forme et santé.');
    // Une séance ouverte : « Refaire mon programme » ne s'ouvrirait pas, il n'est donc pas proposé.
    expect(Profil.changementDeBut('muscle', 'force', { duCoach: true, sansRefaire: true }).options.map((o) => o.cle)).toEqual(['garder']);
  });

  test('« Mon temps » : les quatre réponses, une phrase pour « moins » et « varie » seulement ; le choix écrit `temps_reponse` seul', () => {
    const b = bac({ id: 'u1', temps_reponse: null });
    b.ouvrir('temps_reponse');
    const v = b.vues.choix;
    expect(v.titre).toBe('Mon temps');
    expect(v.aide).toBe(null);
    expect(v.options.map((o) => o.cle)).toEqual(['max', 'marge', 'moins', 'varie']);
    expect(v.aide).toBe(null);
    const sous = {};
    v.options.forEach((o) => { sous[o.cle] = o.sous === undefined ? null : o.sous; });
    expect(sous).toEqual({
      max: null, marge: null,
      moins: 'Quand ta routine dépasse ta durée visée, je te propose de la raccourcir dès son ouverture.',
      varie: 'Quand ta routine dépasse ta durée visée, sa durée change de couleur dans Programme.'
    });
    v.surChoix('varie');
    expect(b.ecrits).toEqual([{ temps_reponse: 'varie' }]);
  });

  // 26/12/2026 — « Ma priorité » : le bloc garde son état et le rend à « Valider ». `valider(b, touches)` : ouvre, touche, valide si le bouton agit.
  const valider = (b, ...touches) => {
    b.ouvrir('priorites');
    const v = b.vues.priorite, etat = touches.reduce((e, t) => (t === 'rien' ? M.rien(e) : M.toucher(e, t)), v.bloc.etat);
    if (v.pret(etat)) v.surValider(etat);
    return etat;
  };

  test('« Ma priorité » : rien ne s’écrit avant « Valider », et le brouillon repart de ce qui est en base', () => {
    const b = bac({ id: 'u1', priorites: null });
    b.ouvrir('priorites');
    const v = b.vues.priorite;
    expect([v.titre, v.aide, v.pre, v.bloc.etat.liste]).toEqual(['Ma priorité', 'Choisis-en un ou deux, dont un seul exercice ou une seule figure.', null, null]);
    M.toucher(v.bloc.etat, 'dos');
    v.surAnnuler();
    expect([b.ecrits, b.ctx.ferme]).toEqual([[], 1]);
    valider(b, 'dos');
    expect(b.ecrits).toEqual([{ priorites: ['dos'], cartes_semaine: { ta_priorite_muscles: { dos: { non: '' } } } }]);
    expect(b.ouvertures).toEqual([['muscles', ['dos']]]);
  });

  test('⚠️ DISCRIMINANT — « Rien en particulier » est une RÉPONSE : `[]` s’écrit, et vide la liste', () => {
    const b = bac({ id: 'u1', priorites: ['dos'] });
    expect(valider(b, 'rien').liste).toEqual([]);
    expect(b.ecrits).toEqual([{ priorites: [] }]);
  });

  test('⚠️ DISCRIMINANT — les tractions choisies ouvrent l’avant / après ; retirées en chemin, elles ouvrent l’arrêt et rien ne s’écrit avant son oui', () => {
    const a = bac({ id: 'u1', priorites: null });
    valider(a, 'tractions');
    expect([a.ecrits, a.ouvertures]).toEqual([[{ priorites: ['tractions'] }], [['avant-apres', true]]]);
    const b = bac({ id: 'u1', priorites: ['tractions'] }, { chemin: { n: 1 } });
    valider(b, 'rien');
    expect([b.ecrits, b.ouvertures]).toEqual([[], [['arret', []]]]);
    const c = bac({ id: 'u1', priorites: null, intention: 'entretien' });
    valider(c, 'tractions');
    expect(c.ouvertures).toEqual([]);
  });

  test('« Valider » attend un changement : pas répondu reste pas répondu, répondu reste répondu ; une barre d’avant le 26/12, que rien ne servait, se valide telle quelle', () => {
    const a = bac({ id: 'u1', priorites: null });
    valider(a);
    const c = bac({ id: 'u1', priorites: ['tractions'] });
    valider(c);
    expect([a.ecrits, c.ecrits, a.ouvertures, c.ouvertures]).toEqual([[], [], [], []]);
    const b = bac({ id: 'u1', priorites: ['squat_barre'], programme_construit_dossier: 'Ailleurs' });
    valider(b);
    expect(b.ouvertures).toEqual([['muscles', ['squat_barre']]]);
    // La création du programme a pu lui donner ses séries, sans journal : la feuille ne dit pas « pas changé », et « Valider » reste ouvert.
    const d = bac({ id: 'u1', priorites: ['squat_barre'], programme_construit_dossier: 'Force' }, { suivi: 'Force' });
    valider(d);
    expect(d.ouvertures).toEqual([['muscles', ['squat_barre']]]);   // le programme du coach a pu la servir, ou pas : l'avant / après le dit
  });

  test('⚠️ DISCRIMINANT — deux exercices d’un ancien compte : « Valider » attend qu’il n’en reste qu’un', () => {
    const b = bac({ id: 'u1', priorites: ['squat_barre', 'developpe_couche_barre', 'dos'] });
    b.ouvrir('priorites');
    const v = b.vues.priorite, sansDos = M.toucher(v.bloc.etat, 'dos');
    expect([v.pret(v.bloc.etat), v.pret(sansDos), v.pret(M.toucher(sansDos, 'squat_barre'))]).toEqual([false, false, true]);
  });

  test('⚠️ DISCRIMINANT — pendant une séance, le choix est gardé et l’app dit quand elle le montre', () => {
    const b = bac({ id: 'u1', priorites: null }, { seance: { id: 's' } });
    valider(b, 'squat_barre', 'dos');
    expect(b.ecrits[0].priorites).toEqual(['squat_barre', 'dos']);
    expect(b.ecrits[0].cartes_semaine.ta_priorite_muscles).toEqual({ squat_barre: { non: '', attend: 'seance' }, dos: { non: '', attend: 'seance' } });
    expect(b.ouvertures).toEqual([['seance', 'Ma priorité\u00a0: squat, dos', 'C’est noté. Je te montre tes séances quand celle-ci est finie.']]);
    const t = bac({ id: 'u1', priorites: null }, { seance: { id: 's' } });
    valider(t, 'tractions');
    expect([t.ecrits[0].cartes_semaine.ta_priorite_muscles, t.ouvertures.length]).toEqual([{ tractions: { non: '', attend: 'seance' } }, 1]);
    // En sèche, ce qui ne reçoit rien attend la fin de la sèche, pas celle de la séance ; un but qui la refuse n'attend rien.
    const s = bac({ id: 'u1', priorites: null }, { seance: { id: 's' }, manques: [{ zone: 'squat_barre', cause: 'seche' }] });
    valider(s, 'squat_barre', 'dos');
    expect(s.ecrits[0].cartes_semaine.ta_priorite_muscles).toEqual({ squat_barre: { non: '', attend: 'seche' }, dos: { non: '', attend: 'seance' } });
    expect(s.ouvertures[0][2]).toBe('squat_barre : seche C’est noté. Je te montre tes séances quand celle-ci est finie.');
    const n = bac({ id: 'u1', priorites: null }, { seance: { id: 's' }, manques: [{ zone: 'squat_barre', cause: 'but' }] });
    valider(n, 'squat_barre');
    expect([n.ecrits[0].cartes_semaine.ta_priorite_muscles, n.ouvertures[0][2]]).toEqual([{ squat_barre: { non: '' } }, 'squat_barre : but']);
  });
});

describe('60-2b — les phrases d\'aide, écrites une fois dans profil.js', () => {
  test('⚠️ DISCRIMINANT — les phrases sont celles d’ECRAN-PROFIL §4 bis, au mot près', () => {
    expect(Profil.aideObjectif()).toBe('Ton but règle tes reps, la façon de monter ta charge et la construction de ton programme.');
    const o = {};
    Profil.optionsTemps().forEach((x) => { o[x.cle] = x.sous || null; });
    expect(o.moins).toBe('Quand ta routine dépasse ta durée visée, je te propose de la raccourcir dès son ouverture.');
    expect(o.varie).toBe('Quand ta routine dépasse ta durée visée, sa durée change de couleur dans Programme.');
    expect([o.max, o.marge]).toEqual([null, null]);
  });

  test('les libellés et l\'ordre des quatre réponses ne bougent pas (le questionnaire les partage)', () => {
    expect(Profil.optionsTemps().map((x) => [x.cle, x.libelle])).toEqual(Profil.TEMPS_REPONSES.map((x) => [x.cle, x.libelle]));
    expect(Profil.TEMPS_REPONSES.every((x) => x.sous === undefined)).toBe(true);
  });
});
