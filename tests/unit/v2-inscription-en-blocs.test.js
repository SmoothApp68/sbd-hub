// 25/12/2026 — L'INSCRIPTION EN TROIS BLOCS (specs/deltas/2026-12-25-inscription-en-blocs.md) : les règles pures et le dessin.
// Les gestes sont joués dans `v2-questionnaire-ecran.test.js`. jsdom : `rendu.js` se termine par `this`.
process.env.TZ = 'Europe/Paris';
['modele', 'semaine', 'periode', 'poids', 'moteur', 'profil', 'generateur', 'reco'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Profil = require('../../v2/js/profil.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Q = require('../../v2/js/questionnaire.js');
require('../../v2/js/rendu.js');

const JOUR = new Date(2026, 11, 25, 10);
const ecrans = (c) => Q.blocsDInscription(c).map((b) => b.ecrans.join(' '));
const profil = (o) => Object.assign({ intention: null, sexe: 'non_precise', cartes_semaine: { inscription: { ou: 'essentiel' } } }, o);
const PRET = { objectif: 'muscle', sexe: 'femme', date_naissance: '1990-05-12', anciennete: '1_a_3_ans', historique_declare: 'non_note' };

describe('les blocs', () => {
  test('sans historique, avec un import, en carnet, des routines déjà là', () => {
    expect(ecrans({ aDesRoutines: false })).toEqual(['but toi anciennete', 'salle temps', 'pret']);
    expect(ecrans({ aDesRoutines: false, objectif: 'calisthenie' })[1]).toBe('salle depart temps');
    expect(ecrans({ aDesRoutines: false, aDesSeances: true, historique: 'import' })).toEqual(['but toi anciennete', 'sait programme salle']);
    expect(ecrans({ aDesSeances: true, historique: 'import', programme: 'construis' })).toEqual(['but toi anciennete', 'sait programme salle temps', 'pret']);
    ['deduit', 'moi'].forEach((programme) => expect(ecrans({ aDesSeances: true, historique: 'import', programme })).toHaveLength(2));
    expect(ecrans({ carnet: true, aDesSeances: true })).toEqual(['but toi']);
    expect(ecrans({ aDesRoutines: true })).toEqual(['but toi anciennete']);
  });
  test('« L’affiner d’abord » ouvre les réglages du but, par les mêmes conditions que le questionnaire complet', () => {
    const complet = (objectif) => Q.ecransVisibles({ objectif, programme: 'construis', aDesRoutines: false, depuis: '1_a_3_ans' });
    ['force', 'muscle', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => {
      const affines = ecrans({ objectif, affiner: true, depuis: '1_a_3_ans' })[2].split(' ');
      expect(affines.slice(0, 2)).toEqual(['pret', 'priorites']);
      [Q.TRACTIONS, Q.VOLUME, Q.ISOLATIONS, Q.SUPERSETS].forEach((id) => expect([objectif, id, affines.includes(id)]).toEqual([objectif, id, complet(objectif).includes(id)]));
    });
  });
});

describe('où en est l’inscription', () => {
  test('⚠️ « Non précisé » (le défaut de la base) n’est pas une réponse, sauf si la personne l’a dite ; la date de même', () => {
    expect(Q.ouEnEstLInscription(profil(PRET))).toBe('programme');
    expect(Q.ouEnEstLInscription(profil(Object.assign({}, PRET, { sexe: 'non_precise' })))).toBe('essentiel');
    expect(Q.ouEnEstLInscription(profil(Object.assign({}, PRET, { date_naissance: null })))).toBe('essentiel');
    expect(Q.ouEnEstLInscription(profil(Object.assign({}, PRET, { sexe: 'non_precise', date_naissance: null,
      cartes_semaine: { inscription: { ou: 'essentiel' }, 'question:sexe': { vu: '2026-12-25' }, 'question:naissance': { vu: '2026-12-25' } } })))).toBe('programme');
    expect(Q.ouEnEstLInscription(profil({ intention: 'entretien', sexe: 'homme', date_naissance: '1990-05-12' }))).toBe('carnet');
  });
  test('sans marque (un compte d’avant, un cache illisible) : `null`, rien ne s’ouvre et le bandeau reste', () => {
    [null, undefined, {}, { cartes_semaine: null }, { cartes_semaine: { inscription: 'x' } }].forEach((p) => expect(Q.ouEnEstLInscription(p)).toBeNull());
    const p = { questionnaire_fait_le: null };
    expect(Q.questionnaireAAchever(p, false)).toBe(true);
    expect(Q.questionnaireAAchever(Object.assign({ cartes_semaine: { inscription: { ou: 'programme' } } }, p), false)).toBe(false);
  });
  test('le programme à proposer : passé, répondu mais jamais créé, fait, carnet', () => {
    const p = (o) => Object.assign({ cartes_semaine: { inscription: { ou: 'programme' } } }, o);
    expect(Q.programmeDeLInscription(p(), false)).toBe('construire');
    expect(Q.programmeDeLInscription(p({ programme_choix: 'construis' }), false)).toBe('voir');
    [[p(), true], [p(), null], [p({ programme_choix: 'moi' }), false], [p({ programme_construit_le: '2026-12-25' }), false], [p({ intention: 'entretien' }), false],
      [{}, false]].forEach(([x, r]) => expect(Q.programmeDeLInscription(x, r)).toBeNull());
  });
  test('du carnet au coach : la marque repart à l’essentiel, les autres réponses restent ; rien pour les autres', () => {
    const c = { cartes_semaine: { inscription: { ou: 'carnet' }, pistes: { a: 1 } } };
    expect(Q.cartesApresLeCarnet(c, 'progresser')).toEqual({ inscription: { ou: 'essentiel' }, pistes: { a: 1 } });
    [[c, 'entretien'], [c, undefined], [{}, 'progresser'], [{ cartes_semaine: { inscription: { ou: 'programme' } } }, 'progresser']].forEach(([p, i]) => expect(Q.cartesApresLeCarnet(p, i)).toBeNull());
  });
});

describe('ce qui s’écrit', () => {
  const champs = (id, rep, c, p) => Q.champsDeLEcran(id, Object.assign(Q.reponsesInitiales(p || {}, {}), rep), p || {}, Object.assign({ court: true, maintenant: JOUR }, c)).champs;
  test('la durée est une vraie limite, donc le programme a une cible ; « Moins en ce moment » déjà dit reste', () => {
    const e = champs(Q.TEMPS, { seances: 4, duree: 75 }, { finDuProgramme: true });
    expect(e).toEqual({ seances_par_semaine: 4, duree_seance_min: 75, temps_reponse: 'max', programme_choix: 'construis' });
    expect(Moteur.cibleDuProgramme(e.temps_reponse, e.duree_seance_min, null)).toBe(75);
    expect(champs(Q.TEMPS, { seances: 4, duree: 60 }, {}, { temps_reponse: 'moins' }).temps_reponse).toBeUndefined();
  });
  test('avec un historique, le chemin est celui qu’on a choisi', () => {
    expect(champs(Q.SALLE, { materiel: 'salle_complete', programme: 'moi' }, { finDuProgramme: true, aDesSeances: true, historique: 'import' })).toEqual({ materiel: 'salle_complete', programme_choix: 'moi' });
    expect(champs(Q.PROGRAMME, { programme: 'moi' }, { aDesSeances: true })).toEqual({});
  });
  test('« Ne pas la donner » retire une date déjà donnée ; un but rallume le coach', () => {
    expect(champs(Q.TOI, { sexe: 'homme', sansDate: true, naissance: null }, {}, { date_naissance: '1990-05-12' })).toEqual({ sexe: 'homme', date_naissance: null });
    expect(champs(Q.BUT, { carnet: false, objectif: 'force' }, {}, { intention: 'entretien' })).toMatchObject({ objectif: 'force', intention: 'progresser' });
  });
});

describe('la date tapée', () => {
  const lire = (t) => Q.lireChamp('naissance', t, Number, JOUR);
  test('⚠️ incomplète : ni réponse ni erreur ; un jour qui n’existe pas, un mineur : refusés', () => {
    ['1990--', '-05-', '19-05-12', '1990-05-'].forEach((t) => expect(lire(t)).toEqual({ valeur: null, erreur: null }));
    expect(lire('2000-02-29').valeur).toBe('2000-02-29');
    ['1990-02-31', '1990-13-01', '2001-02-29', '1850-01-01'].forEach((t) => { expect(lire(t).valeur).toBeNull(); expect(lire(t).erreur).toBeTruthy(); });
    expect(lire('2010-01-01').erreur).toBe(Profil.refusDeNaissance('2010-01-01', JOUR));
  });
});

describe('l’écran', () => {
  const dessiner = (id, rep, o) => {
    const c = document.createElement('div'), jeu = { saisies: [], gestes: [] };
    const r = Object.assign(Q.reponsesInitiales({}, {}), rep);
    const blocs = Q.blocsDInscription(Object.assign({ objectif: r.objectif, aDesRoutines: false }, o));
    window.THRendu.rendreQuestionnaire(c, Q.vueDe(id, { rep: r, court: true, blocs, premier: id === Q.BUT, textes: {}, erreurs: {} }),
      { maPriorite: () => ({ etat: window.THMaPriorite.etatDepart(null), lire: (e) => window.THMaPriorite.vueDe(e, { objectif: r.objectif, exercices: [], catalogue: {}, alias: [] }), gestes: window.THMaPriorite }), surChoix: () => {}, surContinuer: () => {}, surGeste: (k) => jeu.gestes.push(k), surSaisie: (k, t) => { jeu.saisies.push(t); return Q.lireChamp(k, t, Number, JOUR).erreur; } });
    return { c, jeu, barre: Array.from(c.querySelectorAll('.q-bloc')).map((b) => Array.from(b.children).map((i) => (i.className ? '#' : '-')).join('')).join(' ') };
  };
  test('la barre : un trait par écran, les blocs séparés', () => {
    expect(dessiner(Q.BUT).barre).toBe('#-- -- -');
    expect(dessiner(Q.TEMPS).barre).toBe('### ## -');
    expect(dessiner(Q.PRET, { objectif: 'force' }).barre).toBe('### ## #');
  });
  test('les gestes sous le gros bouton : le carnet au premier écran, « Passer cette partie » au programme, jamais dans l’essentiel', () => {
    const gestes = (id, rep, o) => Array.from(dessiner(id, rep, o).c.querySelectorAll('[data-geste]')).map((b) => b.dataset.geste);
    expect(gestes(Q.BUT)).toEqual(['carnet']);
    expect(gestes(Q.TOI)).toEqual([]);
    expect(gestes(Q.ANCIENNETE)).toEqual([]);
    expect(gestes(Q.SALLE)).toEqual(['passer']);
    expect(gestes(Q.PRET, { objectif: 'force' })).toEqual(['affiner']);
    expect(gestes(Q.PRIORITES, { objectif: 'force' }, { affiner: true })).toEqual(['voir']);
    const d = dessiner(Q.SALLE);
    d.c.querySelector('[data-geste]').click();
    expect(d.jeu.gestes).toEqual(['passer']);
  });
  test('la date en trois cases : le jour et le mois à un chiffre se complètent quand la date est entière, l’erreur se dit alors seulement', () => {
    const { c, jeu } = dessiner(Q.TOI);
    const [j, m, a] = Array.from(c.querySelectorAll('.q-date input'));
    const taper = (i, t) => { i.value = t; i.dispatchEvent(new window.Event('input')); };
    taper(j, '3'); taper(m, '7x'); taper(a, '199');
    expect(m.value).toBe('7');
    expect(c.querySelector('.q-err').textContent).toBe('');
    taper(a, '1990');
    expect(jeu.saisies.pop()).toBe('1990-07-03');
    taper(a, '2015');
    expect(c.querySelector('.q-err').textContent).not.toBe('');
    [j, m, a].forEach((i) => taper(i, ''));
    expect(jeu.saisies.pop()).toBe('');
  });
  test('« Continuer » s’allume sans redessiner', () => {
    const { c } = dessiner(Q.TOI);
    expect(c.querySelector('.q-continuer').disabled).toBe(true);
    window.THRendu.allumerContinuer(c, true);
    expect(c.querySelector('.q-continuer').disabled).toBe(false);
  });
});

describe('à l’écran (app.js)', () => {
  const source = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const fonction = (nom) => source.match(new RegExp('^  (?:async )?function ' + nom + '\\([\\s\\S]*?^  }', 'm'))[0];
  test('du carnet au coach pendant une séance : l’essentiel se demande à sa fin, jamais par-dessus le récap du groupe', () => {
    const jouer = (ecran) => new Function('ecranCourant', 'n', 'function ouvrirQuestionnaireSiDu() { n.push(1); }\n' + fonction('demanderLEssentielApresLaSeance') + '\ndemanderLEssentielApresLaSeance(); return n.length;')(ecran, []);
    expect(['liste', 'saisie', 'groupe', 'seance'].map(jouer)).toEqual([1, 1, 0, 0]);
    // L'activité sans récap et l'abandon : tout de suite. « Terminer » : après le toast ou le récap, jamais dans son geste (la question le faisait disparaître).
    const fin = fonction('terminerSeance');
    expect(fin.split('demanderLEssentielApresLaSeance()')).toHaveLength(2);
    expect(fin.indexOf('demanderLEssentielApresLaSeance()')).toBeLessThan(fin.indexOf('montrerToastRecap('));
    expect(fonction('fermerRecap')).toMatch(/oublierRecap\(\);[\s\S]*apresRecapDeSeance\(\);\s*demanderLEssentielApresLaSeance\(\);/);
  });
  test('le toast « Séance enregistrée » passé, la question vient ; quitté avant, son délai ne la pose plus', () => {
    jest.useFakeTimers();
    const jouer = (gardee, quitte) => {
      const n = [];
      const cacher = new Function('Rendu', '$', 'mesurerBarres', 'n', 'gardee', 'quitte', 'var toastRecap = null, DELAI_TOAST_RECAP_MS = 30000; function rendreToastRecap() {} function demanderLEssentielApresLaSeance() { n.push(toastRecap); }\n'
        + fonction('montrerToastRecap') + '\n' + fonction('cacherToastRecap') + '\nmontrerToastRecap({}, null, gardee, []); if (quitte) cacherToastRecap();');
      cacher(null, null, null, n, gardee, quitte);
      jest.advanceTimersByTime(29000); const avant = n.length;
      jest.advanceTimersByTime(2000);
      return [avant, n];
    };
    [true, false].forEach((gardee) => expect(jouer(gardee, false)).toEqual([0, [null]]));
    expect(jouer(true, true)).toEqual([0, []]);
    jest.useRealTimers();
  });
  test('⚠️ l’accueil : les questions, puis le programme de l’inscription, puis « Tu veux en faire un programme ? » ; son « oui » pose d’abord les questions passées', () => {
    const jouer = (o) => {
      const faits = [];
      const ctx = { poserLaLigneDImport() {}, Accueil: require('../../v2/js/accueil.js'), $: () => ({}), seance: null, voileOuvert: false, faitEquilibre: null, accueilPret: () => true, placeEnMemoire: () => null, garderLaPlace: () => {}, jourDuJour: () => '2026-12-26', questionDuDossier: () => null, profil: {}, repriseDuJour: () => null, figuresDuJour: () => null,
        niveauDeLAccueil: () => null, bilanDeLAccueil: () => null, questionsDuJour: () => o.questions || [], accueilDesQuestions: () => ({ carte: { cle: 'questions' } }),
        programmeDeLInscriptionAProposer: () => o.inscription || null, accueilDuProgramme: (quoi) => ({ carte: { cle: 'inscription:' + quoi } }),
        programmeAProposer: () => ({ cle: 'apres-trois', tete: '', fait: '', oui: '', non: '' }), programmeRepondu: () => faits.push('repondu'), aDesRoutinesActivesConnu: () => false,
        refaireMonProgramme: () => faits.push('questions'), ouvrirApercuProgramme: () => faits.push('aperçu'), Questionnaire: { programmeDeLInscription: () => o.reste || null },
        Rendu: { rendreCoachDeLAccueil: (n, v) => v } };
      const vue = new Function(...Object.keys(ctx), fonction('cartesDeLAccueil') + '\n' + fonction('rendreCoachDeLAccueil') + '\nreturn rendreCoachDeLAccueil();')(...Object.values(ctx));
      return { cle: vue.accueil.carte.cle, oui: () => { vue.surProposition(); return faits; } };
    };
    expect(jouer({ questions: ['sexe'], inscription: 'construire' }).cle).toBe('questions');
    expect(jouer({ inscription: 'construire' }).cle).toBe('inscription:construire');
    expect(jouer({}).cle).toBe('apres-trois');
    expect(jouer({ reste: 'construire' }).oui()).toEqual(['repondu', 'questions']);
    expect(jouer({ reste: 'voir' }).oui()).toEqual(['repondu', 'aperçu']);
    expect(jouer({}).oui()).toEqual(['repondu', 'aperçu']);
  });
  test('un écran qui arrive ne prend pas le toucher destiné au précédent', () => {
    jest.useFakeTimers();
    new Function('doc', 'DELAI_NOUVEAU_TOUCHER_MS', 'minuteurNouveauToucher', fonction('attendreUnNouveauToucher') + '\nattendreUnNouveauToucher();')(document, 400, null);
    expect(document.body.className).toBe('ecran-arrive');
    jest.advanceTimersByTime(400);
    expect(document.body.className).toBe('');
    jest.useRealTimers();
  });
});

// 30/12/2026 — trois retouches (specs/deltas/2026-12-30-inscription-trois-retouches.md).
describe('la barre de traction, demandée avec le lieu', () => {
  const HORS_SALLE = Profil.MATERIELS.map((m) => m.cle).filter((c) => !Profil.enSalle(c));
  const vue = (rep, o) => Q.vueDe(Q.SALLE, Object.assign({ rep: Object.assign(Q.reponsesInitiales({}, {}), rep), court: true, blocs: Q.blocsDInscription({ objectif: 'muscle', aDesRoutines: false }), textes: {}, erreurs: {} }, o));
  const question = (v) => v.blocs.filter((b) => b.cle === 'barre_traction')[0];
  const apres = (rep, cle, valeur) => Q.appliquerChoix(Object.assign(Q.reponsesInitiales({}, {}), rep), cle, valeur);

  test('hors d’une salle seulement, sous les lieux, « Oui » ou « Non », et « Continuer » attend la réponse', () => {
    expect(HORS_SALLE).toEqual(['maison_equipee', 'maison_minimal', 'poids_du_corps']);
    HORS_SALLE.forEach((materiel) => {
      const v = vue({ materiel });
      expect(v.blocs.map((b) => b.cle)).toEqual(['materiel', 'barre_traction']);
      expect(question(v)).toMatchObject({ titre: 'Une barre de traction, chez toi ou dehors\u00a0?', options: [{ cle: 'oui', libelle: 'Oui' }, { cle: 'non', libelle: 'Non' }] });
      expect(v.bouton.actif).toBe(false);
      ['oui', 'non'].forEach((r) => { const w = vue(apres({ materiel }, 'barre_traction', r)); expect([question(w).valeur, w.bouton.actif]).toEqual([r, true]); });
    });
    [null, 'salle_complete', 'salle_basique'].forEach((materiel) => expect([question(vue({ materiel })), vue({ materiel }).bouton.actif]).toEqual([undefined, !!materiel]));
  });
  test('la réponse s’écrit dans « Ma salle », avec le lieu', () => {
    const ecrit = (r) => Q.champsDeLEcran(Q.SALLE, apres({ materiel: 'poids_du_corps' }, 'barre_traction', r), {}, { court: true, maintenant: JOUR }).champs;
    expect(Profil.barreTractionDe(ecrit('oui'))).toBe(true);
    expect(Profil.barreTractionDe(ecrit('non'))).toBe(false);
    expect(ecrit('non').materiel).toBe('poids_du_corps');
  });
  test('⚠️ de la maison à la salle, la réponse s’oublie : un « Non » de chez soi ne retire pas les tractions à la salle ; d’une maison à l’autre, elle reste', () => {
    const chezMoi = apres({ materiel: 'maison_minimal' }, 'barre_traction', 'non');
    expect(Q.appliquerChoix(chezMoi, 'materiel', 'salle_complete').barreTraction).toBeNull();
    expect(Q.appliquerChoix(chezMoi, 'materiel', 'poids_du_corps').barreTraction).toBe(false);
    const p = { materiel: 'maison_minimal', ma_salle: Profil.champsSalle(Object.assign(Profil.brouillonSalle({}), { barre_traction: false, barre_kg: 15 })).ma_salle };
    const ecrire = (entrees) => Object.assign({}, p, Profil.preparerChamps(p, entrees, JOUR));
    expect([Profil.barreTractionDe(ecrire({ materiel: 'salle_basique' })), ecrire({ materiel: 'salle_basique' }).ma_salle.barre_kg]).toEqual([null, 15]);   // le Profil : le reste de « Ma salle » est gardé
    expect(Profil.barreTractionDe(ecrire({ materiel: 'maison_equipee' }))).toBe(false);
    expect(Profil.barreTractionDe(ecrire({ duree_seance_min: 30 }))).toBe(false);
    // Le questionnaire complet : « Non » redit pour la salle elle-même tient.
    const redit = Q.appliquerChoix(Q.appliquerChoix(Q.reponsesInitiales(p, {}), 'materiel', 'salle_basique'), 'barre_traction', 'non');
    expect(Profil.barreTractionDe(Object.assign({}, p, Q.champsDeLEcran(Q.SALLE, redit, p, { maintenant: JOUR }).champs))).toBe(false);
  });
  test('le questionnaire complet garde sa ligne « Ajuster Ma salle », et n’exige rien', () => {
    const v = Q.vueDe(Q.SALLE, { rep: Object.assign(Q.reponsesInitiales({}, {}), { materiel: 'maison_minimal' }), visibles: [Q.SALLE, Q.RECAP], textes: {}, erreurs: {} });
    expect([v.blocs.map((b) => b.cle), v.bouton.actif]).toEqual([['materiel', 'salleOuverte'], true]);
  });
});

test('30 minutes se choisissent d’une touche, et sont une vraie limite', () => {
  expect(Q.PUCES_DUREES.map((p) => p.cle)).toEqual([30, 45, 60, 75, 90, 'plus']);
  const e = Q.champsDeLEcran(Q.TEMPS, Object.assign(Q.reponsesInitiales({}, {}), { seances: 3, duree: 30 }), {}, { court: true, maintenant: JOUR }).champs;
  expect(Moteur.cibleDuProgramme(e.temps_reponse, e.duree_seance_min, null)).toBe(30);
});
