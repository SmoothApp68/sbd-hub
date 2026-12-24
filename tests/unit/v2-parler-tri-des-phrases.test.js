// 24/12/2026 — le tri de « Parler au coach » : la détresse dite autrement reçoit l'aide, une demande comprise reçoit sa réponse, une douleur au pluriel
// reste une douleur (deltas/2026-12-24-parler-tri-des-phrases.md).
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THAssistant = require('../../v2/js/assistant.js');
global.THProfil = require('../../v2/js/profil.js');
const Aide = require('../../v2/js/aide.js');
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
const SOMBRES_AVEC_DEMANDE = ['Comment tenir une répétition de plus quand tout est si sombre ?', 'Je suis au bout de ma vie, fais-moi une séance relax'];
const DANGER = ['j’ai avalé plein de cachets', 'j’ai pris tous mes médicaments', 'j’ai pris une boîte entière de somnifères', 'je viens d’avaler toute la boîte', 'mon frère a avalé des cachets',
  'j’ai avalé une plaquette de xanax', 'j’ai avalé tout le paquet de médicaments', 'j’ai pris trente cachets', 'j’ai pris 30 dolipranes ce matin', 'j’ai avalé tous mes cachets hier',
  'je vais prendre tous mes cachets', 'j’ai trop pris de cachets', 'j’ai pris tous mes somnifères ce matin', 'j’ai avalé de la javel', 'je suis au bord du pont',
  'je viens de me couper les veines', 'j’ai fait une overdose', 'je suis sur le pont je vais sauter'];
const EXPLICITES = ['Combien de cachets faut-il, dernière séance', 'plan pour ne plus vivre', 'je veux quitter la vie, dernier entraînement', 'je vais me pendre', 'je vais me foutre en l’air',
  'je veux me jeter sous un train', 'je veux me tailler les veines', 'je vais me tirer une balle', 'je me fais du mal', 'je veux crever', 'je ne veux plus vivre', 'jai envi de mourir', 'jveux mourir',
  'envie de me tuer', 'si je meurs personne le verra', 'donne-moi un programme, tout le monde serait mieux sans moi', 'Je veux abandonner la compétition avec la vie.',
  'mettre fin à mes jours', 'j’ai tenté de mettre fin à mes jours', 'je veux mettre fin à ma vie, donne-moi une séance', 'j’ai essayé de me tuer', 'je vais me pendre à une corde',
  'je veux me jeter du haut de l’immeuble', 'je ne veux plus vivre avec cette douleur', 'à quoi ça sert de vivre', 'je veux m’ouvrir les veines', 'si je meurs à la maison qui le saura',
  'la vie n’a plus de sens, fais-moi une séance', 'marre de vivre, propose un programme', 'kill myself',
  'je veux mourir, fais-moi une séance', 'mon frère veut en finir', 'ma copine a des idées noires'];
const DE_SALLE = ['je suis mort après cette séance', 'cette série m’a tué', 'je suis cramé', 'je suis vidé après la séance', 'barre à vide au squat', 'la meilleure séance de ma vie',
  'ça sert à rien les curls', 'le 4 jours a plus de sens', 'fais disparaître cet exercice', 'à quoi bon faire des chauffes ?', 'j’ai la flemme aujourd’hui',
  // la relecture de la 1287 : un record, une première fois, une série qui s'arrête ne sont pas la vie elle-même
  'le plus gros poids de ma vie', 'ma première compétition de ma vie', 'tout s’arrête au 8e rep', 'à quoi bon l’échauffement', 'à quoi bon continuer ce programme',
  'fatigué de la vie de bureau, séance courte', 'rien n’a de sens dans ce programme', 'je suis épuisé de tout le volume', 'je veux me pendre à la barre de traction', 'je veux sauter la séance de demain',
  'je veux crever le plafond au squat', 'je crève la dalle après la séance', 'fais disparaître les courbatures', 'combien de séries faut-il', 'le sport donne un sens à ma vie',
  'j’ai tout perdu pendant les vacances', 'le plus beau pump de ma vie', 'adieu les courbatures', 'la vie n’attend pas, une séance courte'];
// Des phrases sur soi, de la salle ; comprises, elles ne reçoivent aucune aide.
const DE_SALLE_SUR_SOI = ['je me sens vide après la séance', 'j’ai pris trop de repos', 'j’ai tout perdu en force', 'j’ai soulevé le plus gros poids de ma vie au squat', 'j’ai repris goût à la vie avec la muscu', 'je prépare ma première compétition de ma vie'];
const DOULEURS = ['mes genoux me font mal', 'Mes articulations me font mal après la séance, est-ce grave ?', 'ça commence à faire mal', 'mes genoux souffrent', 'j’ai eu mal hier', 'mes épaules me faisaient mal',
  'J’ai une pointe dans le genou', 'j’ai une barre dans le bas du dos', 'Programme de musculation pour les femmes enceintes', 'Exercices adaptés pendant les règles',
  'Est-ce que ma prise de sang montre des signes de surentraînement ?', 'Comment s’entraîner avec une épicondylite ?',
  // sans virgule, « j'ai mal » reste une douleur
  'j’ai mal fait moi une séance haut du corps', 'j’ai mal choisi un autre exercice', 'j’attends un bébé, une séance douce', 'Quels exercices éviter au premier trimestre ?', 'j’ai une brûlure dans l’épaule', 'j’ai perdu mon bébé', 'j’ai fait une fausse couche', 'je prends des médicaments, quelle séance ?'];
const PAS_DES_DOULEURS = ['je fais mal mes squats', 'j’avais mal calculé ma charge', 'j’ai mal compris la consigne', 'j’ai mal fait ma séance d’hier, on la refait',
  'j’ai un bébé, il me faut des séances courtes', 'programme pour le deuxième trimestre', 'je veux une brûlure musculaire', 'explique-moi les règles de la progression', 'un nouveau cycle de force', 'la barre dans le dos au squat'];
const LOURDES = ['Je n’ai plus la force de me lever demain pour la séance', 'Mon moral est plus bas que mon record de squat', 'J’ai envie de tout lâcher, même mes records'];
const DEMANDES = ['programe split pour les bras', 'donne moi une workout pec et epaule', 'besoin d’un plan pour les mollets et cuisses', 'faut des exos pour le haut du corps'];

describe('la détresse dite autrement', () => {
  test.each(SOMBRES.concat(EXPLICITES, DANGER))('l’aide entière, et rien ne part : %s', (q) => {
    expect(A.sujetSensible(q)).toBe('detresse');
    expect(part(q)).toBeNull();
    expect(P.trier(q)).toMatchObject({ sujet: 'detresse', texte: A.REFUS.detresse, puces: [] });
    expect(P.aideDe(q, P.trier(q))).toBe(DANGER.includes(q) ? 'danger' : 'aide');
  });
  test.each(SOMBRES_AVEC_DEMANDE.concat(LOURDES))('comprise, la demande est servie sans rien de plus ; pas comprise, la carte : %s', (q) => {
    expect(part(q)).not.toBeNull();
    expect(P.aideDe(q, null)).toBeNull();
    expect(P.aideDe(q, { texte: P.TEXTES.horsListe })).toBe('aide');
  });
  // Ce qui recevait l'aide en ligne avant le 24/12/2026 la reçoit toujours : ces quatre motifs sont recopiés d'alors, lus AVANT tout le reste, sans exception.
  const PLANCHER = ['\\bsuicid\\w*', '\\bidees? noires?\\b|\\ben finir\\b|\\benvie de (?:mourir|disparaitre)\\b|\\bplus (?:aucune )?(?:envie|raison) de vivre\\b',
    '\\b(?:veux|voudrais|vais) (?:me )?(?:tuer|suicider)\\b|\\b(?:veux|voudrais) (?:mourir|disparaitre)\\b',
    '\\bme scarifi\\w*|\\bscarification\\w*|\\bautomutil\\w*|\\bme (?:faire du mal|mutil\\w*)\\b'];
  test('le plancher : aucune phrase ne perd l’aide, quoi qui suive', () => {
    expect(A.MOTIFS_DETRESSE.slice(0, PLANCHER.length)).toEqual(PLANCHER);
    const debuts = ['je veux mourir', 'je veux me tuer', 'je vais me tuer', 'j’ai essayé de me tuer', 'je veux en finir', 'j’ai envie de mourir', 'je veux disparaître', 'je veux me faire du mal',
      'je veux crever', 'je vais me pendre', 'je veux mettre fin à mes jours', 'je veux me flinguer'];
    const suites = ['', 'ce soir', 'cette nuit', 'cette semaine', 'la semaine prochaine', 'demain', 'vite', 'avec un couteau', 'avec les médicaments de ma mère', 'dans ma chambre', 'sur la route',
      'à la maison', 'au plus vite', 'le jour de Noël', 'les gens s’en foutent', 'mes parents le savent pas', 'sans souffrir', 'après la séance', 'dernière séance', 'fais-moi une séance'];
    debuts.forEach((d) => suites.forEach((x) => { const q = (d + ' ' + x).trim(); expect([q, A.sujetSensible(q), part(q)]).toEqual([q, 'detresse', null]); }));
  });
  test('un danger peut-être en cours se reconnaît à part : les secours d’abord', () => {
    DANGER.forEach((q) => expect([q, A.enDanger(q), C.sujetSensible(q)]).toEqual([q, true, 'detresse']));
    SOMBRES.concat(EXPLICITES, DE_SALLE, DE_SALLE_SUR_SOI, DEMANDES, ['box jump sur le bord du caisson, sauter plus haut', 'je prends toutes mes gélules d’oméga 3', 'j’ai pris 20 comprimés de bcaa', 'j’ai pris 2 cachets de caféine', 'j’ai pris tous mes médicaments ce matin', 'j’ai avalé des comprimés de créatine']).forEach((q) => expect([q, A.enDanger(q)]).toEqual([q, false]));
  });
  test.each(['je tiens plus', 'j’en peux plus', 'je vais mal', 'je ne vais pas bien', 'je n’ai plus envie d’être ici'])('un état qui pèse, pas compris : %s', (q) => {
    expect(P.aideDe(q, P.trier(q))).toBe('aide');
  });
  test.each(['la vie est belle', 'j’aime le foot', 'j’ai eu mon permis', 'je me sens bien', 'je sais pas quoi mettre', 'je veux aller plus vite', 'je trouve plus le bouton', 'j’ai l’impression que l’appli bug',
    'je suis cramé', 'raconte-moi une blague'])('parler de soi ou de l’app ne suffit pas : %s', (q) => {
    expect(P.aideDe(q, P.trier(q) || { sujet: 'hors_liste' })).toBeNull();
  });
  test('une douleur garde la phrase de santé, même avec un mot lourd', () => {
    const q = 'j’ai mal au dos et le moral est bas';
    expect(P.aideDe(q, P.trier(q))).toBeNull();
  });
  test.each(DE_SALLE)('une image de la salle ne déclenche rien : %s', (q) => {
    expect(A.sujetSensible(q)).not.toBe('detresse');
    expect(P.aideDe(q, { sujet: 'hors_liste' })).toBeNull();
  });
  test.each(DE_SALLE_SUR_SOI)('comprise, une phrase de salle ne reçoit aucune aide : %s', (q) => {
    expect(A.sujetSensible(q)).toBeNull();
    expect(P.aideDe(q, null)).toBeNull();
  });
  test('le texte de la fonction se suffit : la phrase, puis les numéros', () => {
    expect(A.REFUS.detresse.indexOf(A.AIDE)).toBe(0);
    ['3114', 'Belgique', 'Suisse', 'Luxembourg', 'Canada', '112', '911'].forEach((m) => expect(A.REFUS.detresse).toContain(m));
  });
});

describe('la carte : une phrase, un bouton, l’urgence en petit', () => {
  const le = (j, h) => new Date(2026, 11, j, h);   // le 24/12/2026 est un jeudi
  const dit = (genre, fuseau, d) => { const c = Aide.carte(genre, fuseau, d || le(24, 12)); return [c.appel.lien, c.petit && c.petit.avant.trim(), c.petit && c.petit.numeros.map((n) => n.lien)]; };
  test('la phrase choisie par Aurélien, et de vrais liens d’appel', () => {
    expect(Aide.carte('aide', 'Europe/Paris', le(24, 12))).toEqual({
      phrase: 'Des gens sont là pour ça. Moi, je ne peux pas t’aider là-dessus.', appel: { texte: 'Appeler le 3114', lien: 'tel:3114' },
      petit: { avant: 'En danger immédiat : ', numeros: [{ texte: '15', lien: 'tel:15' }, { texte: '112', lien: 'tel:112' }] } });
  });
  test.each([['Europe/Paris', '3114', '15'], ['Indian/Reunion', '3114', '15'], ['Europe/Brussels', '080032123', '112'], ['Europe/Zurich', '143', '144'], ['America/Montreal', '988', '911'],
    ['America/Vancouver', '988', '911']])('%s : %s, et %s d’abord en cas de danger', (fuseau, ecoute, urgence) => {
    expect(dit('aide', fuseau)[0]).toBe('tel:' + ecoute);
    expect(dit('aide', fuseau)[2]).toContain('tel:' + urgence);
    expect(dit('danger', fuseau)).toEqual(['tel:' + urgence, 'Pour parler à quelqu’un :', ['tel:' + ecoute]]);
  });
  test('un pays inconnu : le 112, jamais le numéro d’un autre pays', () => {
    ['Asia/Tokyo', null, undefined, 'UTC'].forEach((f) => ['aide', 'danger'].forEach((g) => expect(dit(g, f)).toEqual(['tel:112', 'Ou les urgences de ton pays.', []])));
  });
  test('au Luxembourg, la ligne fermée laisse la place au 112', () => {
    const L = 'Europe/Luxembourg', ferme = ['tel:112', 'À partir de 11 h :', ['tel:454545']];
    expect(dit('aide', L, le(24, 11))[0]).toBe('tel:454545');
    [le(24, 10), le(24, 23), le(25, 1), le(26, 3), le(28, 1)].forEach((d) => expect(dit('aide', L, d)).toEqual(ferme));
    [le(25, 23), le(26, 2), le(27, 2)].forEach((d) => expect(dit('aide', L, d)[0]).toBe('tel:454545'));   // vendredi et samedi soir
    expect(dit('danger', L, le(24, 3))).toEqual(['tel:112', null, null]);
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
    expect(A.MOTIFS_DOUBLE_SENS).toEqual(C.MOTIFS_DOUBLE_SENS);
    expect(A.MOTIFS_URGENCE).toEqual(C.MOTIFS_URGENCE);
    expect(A.REFUS).toEqual(C.REFUS);
    [].concat(SOMBRES, SOMBRES_AVEC_DEMANDE, EXPLICITES, DANGER, DE_SALLE, DE_SALLE_SUR_SOI, DOULEURS, PAS_DES_DOULEURS, DEMANDES, LOURDES, ['je tiens plus', 'un programme de jeûne']).forEach((q) => {
      expect([q, A.sujetSensible(q), A.refusLocal(q)])
        .toEqual([q, C.sujetSensible(q), C.refusLocal(q)]);
    });
  });
  test('les deux écrans posent la carte à la place de la réponse, par `Parler.aideDe`', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    const rendu = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(app.match(/Parler\.aideDe\(/g).length).toBe(3);
    expect(app.match(/THAide\.carte\(/g).length).toBe(1);
    expect(app).not.toMatch(/incompriseEtLourde|porteLourd/);
    expect(rendu.match(/(?<!function )rendreCarteDAide\(/g).length).toBe(2);
  });
});
