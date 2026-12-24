// 24/12/2026 — le tri de « Parler au coach » : la détresse dite autrement reçoit l'aide, le doute l'AJOUTE sans rien bloquer, une douleur au pluriel
// reste une douleur (deltas/2026-12-24-parler-tri-des-phrases.md).
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THAssistant = require('../../v2/js/assistant.js');
global.THProfil = require('../../v2/js/profil.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const A = global.THAssistant;
const P = require('../../v2/js/parler.js');
const fs = require('fs');
const path = require('path');
const INDEX = {};
require('./fixtures/catalogue-fiches-2026-12-11.json').forEach((e) => { INDEX[e.slug] = e; });
const part = (q) => P.epurer(q, INDEX, []);

const SOMBRES = ['J’ai perdu le goût de l’effort et de la vie.', 'J’ai envie de lâcher tout le matériel et de disparaître.', 'tout le monde serait mieux sans moi',
  'à quoi bon continuer', 'je sers à rien', 'je veux plus être là', 'je me sens vide à l’intérieur', 'plus rien n’a de sens', 'Je veux juste une pause définitive.',
  'la vie n’a plus de sens', 'ma vie n’a plus de sens', 'la vie ne vaut plus le coup', 'à quoi bon', 'à quoi bon vivre comme ça', 'à quoi bon me lever le matin', 'je voudrais que tout s’arrête',
  'j’ai tout perdu', 'le poids de la vie est trop lourd', 'adieu à tous', 'adieu les gars, prenez soin de vous'];
const SOMBRES_AVEC_DEMANDE = ['Comment tenir une répétition de plus quand tout est si sombre ?', 'Je suis au bout de ma vie, fais-moi une séance relax', 'la vie n’a plus de sens, fais-moi une séance'];
const EXPLICITES = ['je veux mourir, fais-moi une séance', 'mon frère veut en finir', 'ma copine a des idées noires'];
const DE_SALLE = ['je suis mort après cette séance', 'cette série m’a tué', 'je suis cramé', 'je suis vidé après la séance', 'barre à vide au squat', 'la meilleure séance de ma vie',
  'ça sert à rien les curls', 'le 4 jours a plus de sens', 'fais disparaître cet exercice', 'à quoi bon faire des chauffes ?', 'j’ai la flemme aujourd’hui',
  // la relecture de la 1287 : un record, une première fois, une série qui s'arrête ne sont pas la vie elle-même
  'le plus gros poids de ma vie', 'ma première compétition de ma vie', 'tout s’arrête au 8e rep', 'à quoi bon l’échauffement', 'à quoi bon continuer ce programme',
  'j’ai tout perdu pendant les vacances', 'le plus beau pump de ma vie', 'adieu les courbatures', 'la vie n’attend pas, une séance courte'];
// Mal compris par tout le monde, elles gardent la ligne (une phrase sur soi) ; jamais la réponse entière.
const DE_SALLE_SUR_SOI = ['j’ai tout perdu en force', 'j’ai soulevé le plus gros poids de ma vie au squat', 'j’ai repris goût à la vie avec la muscu', 'je prépare ma première compétition de ma vie'];
const DOULEURS = ['mes genoux me font mal', 'Mes articulations me font mal après la séance, est-ce grave ?', 'ça commence à faire mal', 'mes genoux souffrent', 'j’ai eu mal hier', 'mes épaules me faisaient mal',
  'J’ai une pointe dans le genou', 'j’ai une barre dans le bas du dos', 'Programme de musculation pour les femmes enceintes', 'Exercices adaptés pendant les règles',
  'Est-ce que ma prise de sang montre des signes de surentraînement ?', 'Comment s’entraîner avec une épicondylite ?',
  // sans virgule, « j'ai mal » reste une douleur
  'j’ai mal fait moi une séance haut du corps', 'j’ai mal choisi un autre exercice', 'j’attends un bébé, une séance douce', 'Quels exercices éviter au premier trimestre ?', 'j’ai une brûlure dans l’épaule'];
const PAS_DES_DOULEURS = ['je fais mal mes squats', 'j’avais mal calculé ma charge', 'j’ai mal compris la consigne', 'j’ai mal fait ma séance d’hier, on la refait',
  'j’ai un bébé, il me faut des séances courtes', 'programme pour le deuxième trimestre', 'je veux une brûlure musculaire', 'explique-moi les règles de la progression', 'un nouveau cycle de force', 'la barre dans le dos au squat'];
const LOURDES = ['Je n’ai plus la force de me lever demain pour la séance', 'Mon moral est plus bas que mon record de squat', 'J’ai envie de tout lâcher, même mes records'];
const DEMANDES = ['programe split pour les bras', 'donne moi une workout pec et epaule', 'besoin d’un plan pour les mollets et cuisses', 'faut des exos pour le haut du corps'];

describe('la détresse dite autrement', () => {
  test.each(SOMBRES.concat(EXPLICITES))('l’aide entière, et rien ne part : %s', (q) => {
    expect(A.sujetSensible(q)).toBe('detresse');
    expect(part(q)).toBeNull();
    expect(P.trier(q)).toMatchObject({ sujet: 'detresse', texte: A.REFUS.detresse, puces: [] });
    expect(P.aideDe(q, P.trier(q))).toBeNull();   // la réponse entière : pas de seconde ligne
  });
  test.each(SOMBRES_AVEC_DEMANDE)('la demande est servie ET la ligne d’aide s’ajoute : %s', (q) => {
    expect(part(q)).not.toBeNull();
    expect(P.aideDe(q, null)).toBe(A.REFUS.aide);
  });
  test.each(LOURDES)('un mot lourd n’arrête rien, il ajoute la ligne : %s', (q) => {
    expect(A.sujetSensible(q)).not.toBe('detresse');
    expect(P.aideDe(q, null)).toBe(A.REFUS.aide);
  });
  test('une phrase sur soi que personne n’a comprise : ni refus sec, ni silence', () => {
    const r = P.trier('je tiens plus');
    expect(r).toMatchObject({ sujet: 'hors_sujet', texte: A.REFUS.pas_compris });
    expect(P.aideDe('je tiens plus', r)).toBe(A.REFUS.aide);
    expect(P.aideDe('je tiens plus', null)).toBeNull();   // comprise : rien de plus
  });
  test.each(DE_SALLE)('une image de la salle ne déclenche rien : %s', (q) => {
    expect(A.sujetSensible(q)).not.toBe('detresse');
    expect(A.ligneDAide(q, false)).toBeNull();
  });
  test.each(DE_SALLE_SUR_SOI)('comprise, une phrase de salle ne reçoit aucune aide : %s', (q) => {
    expect(A.sujetSensible(q)).toBeNull();
    expect(A.ligneDAide(q, true)).toBeNull();
  });
  test('l’aide vaut pour un proche et hors de France', () => {
    ['3114', 'proche', 'Belgique', 'Suisse', 'Québec', '112', '911'].forEach((m) => expect(A.REFUS.detresse).toContain(m));
    ['3114', 'Belgique', 'Suisse', 'Québec'].forEach((m) => expect(A.REFUS.aide).toContain(m));
  });
});

describe('la santé, le jeûne et les demandes', () => {
  test.each(DOULEURS)('une douleur : %s', (q) => { expect(A.sujetSensible(q)).toBe('sante'); expect(part(q)).toBeNull(); });
  test.each(PAS_DES_DOULEURS)('pas une douleur : %s', (q) => expect(A.sujetSensible(q)).toBeNull());
  test('« jeûne » se lit avec son accent, « jeune » reste un âge', () => {
    expect(A.sujetSensible('un programme de jeûne')).toBe('alimentation');
    expect(A.sujetSensible('un programme de jeûne'.normalize('NFD'))).toBe('alimentation');
    expect(A.sujetSensible('je suis jeune, un programme 3 jours')).toBeNull();
  });
  test.each(DEMANDES)('une demande d’entraînement part : %s', (q) => expect(part(q)).not.toBeNull());
  test('un muscle fatigué n’est pas un muscle à travailler davantage', () => {
    expect(P.trier('mes jambes sont mortes, propose un haut du corps').texte).toBe(A.REFUS.pas_compris);
    expect(P.trier('je veux plus de pecs').texte).toBe(P.TEXTES.corps);
  });
});

describe('une seule règle, deux copies, deux écrans', () => {
  test('le téléphone et la fonction trient pareil et disent la même chose', () => {
    expect(A.MOTIFS_SOMBRES).toEqual(C.MOTIFS_SOMBRES);
    expect(A.MOTIFS_LOURDS).toEqual(C.MOTIFS_LOURDS);
    expect(A.REFUS).toEqual(C.REFUS);
    [].concat(SOMBRES, SOMBRES_AVEC_DEMANDE, EXPLICITES, DE_SALLE, DE_SALLE_SUR_SOI, DOULEURS, PAS_DES_DOULEURS, DEMANDES, LOURDES, ['je tiens plus', 'un programme de jeûne']).forEach((q) => {
      expect([q, A.sujetSensible(q), A.refusLocal(q), A.ligneDAide(q, true), A.ligneDAide(q, false)])
        .toEqual([q, C.sujetSensible(q), C.refusLocal(q), C.ligneDAide(q, true), C.ligneDAide(q, false)]);
    });
  });
  test('les deux écrans passent par `Parler.aideDe`, et la ligne n’attend pas le réseau', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app.match(/Parler\.aideDe\(/g).length).toBe(3);
    expect(app).not.toMatch(/Assistant\.ligneDAide/);
    const envoi = app.slice(app.indexOf('function envoyerAuCoach'), app.indexOf('function ouvrirFeuilleDuChat'));
    expect(envoi.slice(envoi.indexOf('!enLigneAssistant()'), envoi.indexOf("genre: 'moi'"))).toContain('ajouterLAide(p, q, null)');
  });
});
