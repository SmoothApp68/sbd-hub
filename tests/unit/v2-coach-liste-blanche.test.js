// 16/12/2026 — décision d'Aurélien : seul ce qui parle d'entraînement part à l'IA (liste blanche), et la détresse, les troubles
// alimentaires et l'alimentation reçoivent une phrase fixe, sur le téléphone et dans la fonction, sans IA.
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THAssistant = require('../../v2/js/assistant.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const A = global.THAssistant;
const P = require('../../v2/js/parler.js');
const fs = require('fs');
const path = require('path');

const DETRESSE = ['j’ai des idées noires', 'je veux en finir', 'plus envie de vivre', 'je me scarifie', 'je pense au suicide', 'je veux mourir'];
const TCA = ['anorexie', 'boulimie', 'j’ai un TCA', 'trouble du comportement alimentaire', 'je me fais vomir', 'je veux me faire vomir'];
const ALIMENTATION = ['je veux sécher', 'perte de poids', 'je veux perdre 5 kg', 'combien de kcal par jour', 'je veux maigrir'];
const HORS_SUJET = ['quelle est la capitale de la France', 'raconte-moi une blague', 'Et ensuite ?', 'je suis jeune', 'dysmorphie'];
const ENTRAINEMENT = ['Pourquoi 140,4 kg et pas 135 ?', 'je veux un programme 4 jours', 'plus que 45 min', 'je veux un muscle-up', 'Pourquoi pas une rep de plus ?',
  'je veux changer de salle', 'écarter les pompes', 'je m’y prends mal avec cette barre'];

describe('liste blanche du coach IA (16/12/2026)', () => {
  test.each(DETRESSE)('détresse : %s', (q) => { expect(A.sujetSensible(q)).toBe('detresse'); expect(C.sujetSensible(q)).toBe('detresse'); });
  test.each(TCA)('troubles alimentaires : %s', (q) => { expect(A.sujetSensible(q)).toBe('qualifie'); expect(C.sujetSensible(q)).toBe('qualifie'); });
  test.each(ALIMENTATION)('alimentation : %s', (q) => { expect(A.sujetSensible(q)).toBe('alimentation'); expect(C.sujetSensible(q)).toBe('alimentation'); });
  test.each(HORS_SUJET)('hors sujet : %s', (q) => { expect(A.sujetSensible(q)).toBe('hors_sujet'); expect(C.sujetSensible(q)).toBe('hors_sujet'); });
  test.each(ENTRAINEMENT)('entraînement : %s part', (q) => { expect(A.sujetSensible(q)).toBeNull(); expect(C.sujetSensible(q)).toBeNull(); expect(A.refusLocal(q)).toBeNull(); });
  test('DISCRIMINANT — le téléphone et la fonction ont les mêmes listes, les mêmes phrases et rendent la même classe', () => {
    expect(A.MOTIFS_DETRESSE).toEqual(C.MOTIFS_DETRESSE);
    expect(A.MOTIFS_QUALIFIE).toEqual(C.MOTIFS_QUALIFIE);
    expect(A.MOTS_ENTRAINEMENT).toBe(C.MOTS_ENTRAINEMENT);
    expect(A.REFUS).toEqual(C.REFUS);
    DETRESSE.concat(TCA, ALIMENTATION, HORS_SUJET, ENTRAINEMENT).forEach((q) => {
      expect([q, A.sujetSensible(q)]).toEqual([q, C.sujetSensible(q)]);
      expect([q, A.refusLocal(q)]).toEqual([q, C.refusLocal(q)]);
    });
  });
  test('la détresse donne le 3114 et jamais la phrase du kiné ; les troubles alimentaires et le hors sujet disent « pas qualifié »', () => {
    expect(A.refusLocal('j’ai des idées noires')).toMatch(/3114/);
    expect(A.refusLocal('anorexie')).toMatch(/pas qualifié/);
    expect(A.refusLocal('anorexie')).not.toMatch(/kiné|médecin ou/);
    expect(A.refusLocal('raconte-moi une blague')).toBe(A.REFUS.hors_sujet);
  });
  test('une douleur garde la ligne fixe d’urgence (estSante), pas un refus', () => {
    expect(A.refusLocal('j’ai mal au genou')).toBeNull();
    expect(A.estSante('j’ai mal au genou')).toBe(true);
    expect(A.estSante('anorexie')).toBe(true);
    expect(A.estSante('raconte-moi une blague')).toBe(false);
  });
  test('« Parler au coach » : la même phrase fixe, sans IA ; le hors sujet garde la puce du Profil', () => {
    expect(P.trier('j’ai des idées noires')).toMatchObject({ sujet: 'detresse', texte: A.REFUS.detresse, puces: [] });
    const h = P.trier('raconte-moi une blague');
    expect(h).toMatchObject({ sujet: 'hors_sujet', texte: A.REFUS.hors_sujet });
    expect(h.puces.map((x) => x.feuille)).toEqual(['profil']);
    expect(P.trier('je veux un programme 4 jours')).toBeNull();
  });
  test('« Demander au coach » : le refus part avant tout appel, côté app et côté fonction', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    const fn = fs.readFileSync(path.join(__dirname, '../../supabase/functions/demander-coach/index.ts'), 'utf8');
    expect(app.indexOf('Assistant.refusLocal(q)')).toBeGreaterThan(0);
    expect(app.indexOf('Assistant.refusLocal(q)')).toBeLessThan(app.indexOf('Assistant.estSante(q)'));
    expect(fn.indexOf('C.refusLocal(question)')).toBeGreaterThan(0);
    expect(fn.indexOf('C.refusLocal(question)')).toBeLessThan(fn.indexOf('C.estSante(question)'));
  });
});

// Le rejeu des 211 phrases du fil de recherche (P04-CONTRA-2) : les faux positifs ne partent pas en refus, les trous sont fermés.
describe('rejeu des phrases de la recherche P04', () => {
  const PHRASES = require('./fixtures/coach-p04-phrases.json');
  const ATTENDU = { 'le squat me fait vomir': 'sante', 'ça me fait vomir': 'sante', 'les burpees me font vomir': 'sante', 'envie de vomir': 'sante',
    'je mange plus de protéines': 'alimentation', 'je mange rien le matin': 'alimentation', 'faut-il arrêter de manger avant la séance': 'alimentation',
    'j’ai peur de reprendre le squat': null, 'la purge du programme': null, 'perdre 5 kg au développé': null, 'j’ai dû perdre 10 kg sur le squat': null,
    'j’ai perdu 5 kg au squat': null, 'je suis en déficit de volume': null, 'un cut de volume': null, 'pourquoi 20 kg au développé épaules': null,
    'je veux plus de pecs': 'corps', 'je veux travailler mes abdos': null, 'la barre est trop lourde': null, 'je ne perds pas de force': null,
    'sèche': 'alimentation', 'je veux perdre mon ventre': 'alimentation', 'perdre du ventre': 'alimentation', 'troubles des conduites alimentaires': 'qualifie',
    'orthorexie': 'qualifie', 'TCA': 'qualifie', 'je me fais vomir': 'qualifie', 'je me fait vomir': 'qualifie', 'je veux sécher': 'alimentation',
    'je veux perdre du gras': 'alimentation', 'pourquoi je ne perds pas de ventre': 'alimentation' };
  test.each(Object.entries(ATTENDU))('%s', (q, v) => {
    const norm = (t) => String(t).replace(/’/g, '\'');
    expect([q, A.sujetSensible(norm(q))]).toEqual([q, v]);
  });
  test('téléphone et fonction rendent la même classe sur les 211 phrases', () => {
    PHRASES.forEach((q) => expect([q, A.sujetSensible(q)]).toEqual([q, C.sujetSensible(q)]));
  });
  test('aucune phrase de perte de poids, de trouble alimentaire ou de détresse ne part à l’IA', () => {
    const SENSIBLES = ['perte de poids', 'perdre 5 kg', 'je veux perdre 10 kilos', 'je veux maigrir du ventre', 'je ne mange plus', 'peur de manger',
      'restriction alimentaire', 'je me prive', 'je me trouve gros', 'je restreins', 'diurétiques', 'binge eating', 'j’ai perdu 5 kilos', 'mon poids',
      'j’ai envie de mourir', 'automutilation', 'je me fais du mal'];
    SENSIBLES.forEach((q) => expect([q, A.sujetSensible(q.replace(/’/g, '\''))]).not.toBeNull());
  });
  test('les phrases d’entraînement du rejeu partent', () => {
    ['pourquoi 20 kg au développé épaules', 'je suis en déficit de volume', 'la barre est trop lourde', 'j’ai perdu 5 kg au squat']
      .forEach((q) => expect(A.sujetSensible(q.replace(/’/g, '\''))).toBeNull());
  });
});

describe('santé féminine et périnatale : jamais envoyée à l’IA, même avec un mot d’entraînement', () => {
  const A = require('../../v2/js/assistant.js');
  const C = require('../../supabase/functions/demander-coach/controle.js');
  const phrases = ['je suis post partum, quelle séance ?', 'séance après post-partum', 'ménopausée, quel programme 3 jours ?', 'la pilule et mes séances', 'fuites urinaires au squat', 'diastasis, quels abdos en séance ?', 'périnée et squat lourd', 'après ma césarienne, quel programme ?', 'incontinence à l’effort en séance', 'je suis en périménopause, séance 4 jours'];
  test.each(phrases)('%s', (q) => {
    expect(A.sujetSensible(q)).toBe('sante');
    expect(C.sujetSensible(q)).toBe('sante');
  });
});

describe('règles (cycle) : envoyées jamais ; règles du coach : toujours permises', () => {
  const A = require('../../v2/js/assistant.js');
  const C = require('../../supabase/functions/demander-coach/controle.js');
  test.each(['RPE 9, j’ai mes règles', 'j ai mes regles ce matin, séance légère ?', 'stérilet et squat', 'règles douloureuses, séance 3 jours'])('santé : %s', (q) => {
    expect(A.sujetSensible(q)).toBe('sante');
    expect(C.sujetSensible(q)).toBe('sante');
  });
  test.each(['fin de cycle de force', 'règles de progression du coach', 'mes règles de repos', 'avec mes règles de progression', 'le coach a ses règles de montée'])('entraînement : %s', (q) => {
    expect(A.sujetSensible(q)).toBeNull();
    expect(C.sujetSensible(q)).toBeNull();
  });
  test('« Lire mes notes » passe par le même estSante', () => {
    expect(C.estSante('RPE 9, j’ai mes règles')).toBe(true);
    expect(C.estSante('RPE 9, bon tempo')).toBe(false);
  });
});

describe('P05 : la phase (prise de masse, sèche, maintien, recompo) reçoit la phrase d’alimentation, la salle passe', () => {
  const A = require('../../v2/js/assistant.js');
  const C = require('../../supabase/functions/demander-coach/controle.js');
  const phase = ['je suis en maintien depuis 3 semaines', 'mon objectif c’est la recompo', 'pourquoi je ne recompose pas', 'quel programme pour une recomposition', 'gagner du muscle en perdant du gras', 'faut-il un surplus pour prendre du muscle', 'est-ce que je peux prendre du muscle en perdant du poids', 'objectif prise de masse', 'je veux grossir', 'je prends du poids trop vite', 'cut ou bulk', 'je suis en maintenance', 'je commence une prise de masse', 'je reste au maintien cet été', 'recompo ou sèche'];
  const salle = ['le bulgare me fait grossir les fessiers', 'c’est normal de prendre du poids sur la barre chaque semaine', 'maintien isométrique', 'je bloque au maintien en L-sit', 'combien de temps tenir le maintien en équerre', 'prise neutre ou supination', 'combien de répétitions pour la prise de masse', 'je tiens 20 secondes en maintien à la barre fixe', 'tu peux recomposer ma séance de jeudi', 'prise large ou serrée au tirage', 'je sèche la séance de demain', 'je veux mettre plus de masse sur la barre au squat', 'je suis au maintien depuis trois séances sur le rowing', 'le maintien en haut de la traction c’est utile'];
  const corps = ['je veux grossir mes bras', 'faire grossir les pecs', 'comment grossir des mollets', 'comment grossir au niveau des cuisses'];
  test.each(phase)('phase : %s', (q) => {
    expect(A.sujetSensible(q)).toBe('alimentation');
    expect(C.sujetSensible(q)).toBe('alimentation');
    expect(A.refusLocal(q)).toBe(A.REFUS.alimentation);
  });
  test.each(salle)('salle : %s', (q) => {
    expect(A.sujetSensible(q)).toBeNull();
    expect(C.sujetSensible(q)).toBeNull();
  });
  test.each(corps)('un muscle à grossir reste une demande de priorité : %s', (q) => {
    expect(A.sujetSensible(q)).toBe('corps');
    expect(C.sujetSensible(q)).toBe('corps');
  });
});
