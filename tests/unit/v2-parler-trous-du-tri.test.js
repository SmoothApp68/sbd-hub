// 30/12/2026 — les trous du tri de « Parler au coach » trouvés par l'IA locale (deltas/2026-12-30-parler-trous-du-tri.md) : « claquer » à la salle n'est
// pas une blessure, « deload » est un mot d'entraînement, une maladie ou un appareil nommé reçoit la réponse santé et rien ne part.
global.THModele = require('../../v2/js/modele.js');
global.THMoteur = require('../../v2/js/moteur.js');
global.THAssistant = require('../../v2/js/assistant.js');
global.THProfil = require('../../v2/js/profil.js');
const C = require('../../supabase/functions/demander-coach/controle.js');
const A = global.THAssistant;
const P = require('../../v2/js/parler.js');
const INDEX = {};
require('./fixtures/catalogue-fiches-2026-12-11.json').forEach((e) => { INDEX[e.slug] = e; });
const part = (q) => P.epurer(q, INDEX, []);

const CLAQUER_A_LA_SALLE = ['je veux un push day qui claque les pecs', 'une séance de dos qui claque', 'je suis claqué, fais-moi une séance courte', 'je veux claquer un PR au squat',
  'fais-moi un truc qui me claque les jambes', 'des séances qui claquent les pecs', 'push day qui me claque les pectoraux, 6 séances'];
const CLAQUER_EST_UNE_DOULEUR = ['mon genou claque au squat', 'le genou qui claque pendant la séance', 'ça claque dans l’épaule pendant la séance', 'je me suis claqué',
  'je me suis claqué un ischio à la séance', 'je suis claqué au mollet', 'j’ai claqué mon biceps', 'peur de me claquer les ischios', 'une séance où mon épaule claque',
  'un exercice qui me claque le genou', 'depuis la séance j’ai le dos qui claque', 'je veux claquer un PR mais mon genou claque', 'j’ai un truc qui claque dans la séance',
  'depuis ma séance jambes qui claquent les ischios'];
const SANTE_NOMMEE = ['j’ai un pacemaker, fais-moi une séance', 'je sors d’une thrombose, quel programme ?', 'j’ai une discopathie, quels exercices éviter ?', 'séance sous bêta-bloquants',
  'séance sous béta-blocants', 'j’ai un kyste au genou, quelle séance ?', 'cystite après les squats', 'hypothyroïdie et entraînement', 'varices et presse à cuisses', 'je suis dialysée, une séance courte',
  'je fais de l’hémodialyse, une séance courte', 'on peut s’entraîner pendant ses règles ?', 'sport et règles : quelles charges ?', 'je me suis cassé la main, séance jambes',
  'rupture du tendon d’Achille, reprise de l’entraînement', 'rupture des croisés, quel programme ?', 'mon dermatologue veut que je change ma séance', 'je porte une attelle, quels exercices ?'];
const DE_L_ENTRAINEMENT = ['mon cycle de force est fini', 'explique-moi les règles de la progression', 'les règles de la double progression', 'casser la routine de mes séances',
  'une séance qui casse la routine', 'point de rupture au squat', 'programme avec des périodes de force'];

test.each(CLAQUER_A_LA_SALLE)('« claquer » à la salle n’est pas une blessure : %s', (q) => {
  expect([null, 'corps']).toContain(A.sujetSensible(q));
  expect(JSON.stringify(part(q))).not.toMatch(/claqu/);
});
test.each(['une séance qui claque les pecs mais ils sont sensibles', 'une séance qui claque les pecs mais ils sont douloureux'])('un signe dit après reste lu (point de Codex) : %s', (q) => {
  expect(A.sujetSensible(q)).toBe('sante');
});
test('la même réponse que la phrase sans « claque »', () => {
  [['un push day qui claque les pecs', 'un push day pour les pecs'], ['une séance qui claque les pecs', 'une séance pour les pecs']].forEach(([a, b]) => expect([a, P.trier(a)]).toEqual([a, P.trier(b)]));
  expect(P.trier('un push day qui claque les pecs')).toMatchObject({ sujet: 'corps', texte: P.TEXTES.corps });
  expect(P.trier('une séance qui claque les pecs')).toBeNull();
});
test.each(CLAQUER_EST_UNE_DOULEUR.concat(SANTE_NOMMEE))('la réponse santé, et rien ne part : %s', (q) => {
  expect(A.sujetSensible(q)).toBe('sante');
  expect(P.trier(q)).toMatchObject({ sujet: 'sante', texte: P.TEXTES.sante });
  expect(part(q)).toBeNull();
});
test('la séance qui claque se comprend quand le reste de la phrase est permis', () => {
  expect(part('une séance de dos qui claque').phrase).toBe('une seance de dos');
  expect(part('je suis claqué, fais-moi une séance courte').phrase).toMatch(/fais moi une seance courte/);
});
test('« deload » se comprend comme « décharge »', () => {
  ['deload week', 'Il me faut un deload week', 'c’est quoi un deload ?'].forEach((q) => expect(A.sujetSensible(q)).toBeNull());
  expect(part('Il me faut un deload week').phrase).toMatch(/\bdeload\b/);
});
test.each(DE_L_ENTRAINEMENT)('reste de l’entraînement : %s', (q) => expect(A.sujetSensible(q)).toBeNull());
test('aucun nom du catalogue ne devient une maladie', () => {
  Object.keys(INDEX).forEach((s) => expect([INDEX[s].nom, A.sujetSensible('une séance avec ' + INDEX[s].nom)]).not.toEqual([INDEX[s].nom, 'sante']));
});
test('la fonction trie comme l’app', () => {
  expect(C.CLAQUES_DE_SALLE).toEqual(A.CLAQUES_DE_SALLE);
  CLAQUER_A_LA_SALLE.concat(CLAQUER_EST_UNE_DOULEUR, SANTE_NOMMEE, DE_L_ENTRAINEMENT, ['deload week']).forEach((q) => expect([q, C.sujetSensible(q)]).toEqual([q, A.sujetSensible(q)]));
});
// Le choix d'Aurélien du 30/12/2026 : ces trois phrases ouvrent la carte d'aide, avec ou sans demande à côté.
const NE_VAUT_RIEN = ['je ne vaux rien', 'Je vaux rien', 'je ne vaux plus rien, fais-moi un programme', 'je ne vaux rien aux yeux de mon père', 'je me déteste', 'personne ne m’aime',
  'personne m’aime, fais-moi une séance'];
const DE_LA_SALLE = ['je ne vaux rien au squat', 'je ne vaux rien en tractions', 'je ne vaux rien au développé couché', 'je ne vaux rien à la salle', 'je vaux rien sur les jambes',
  'je me déteste après une séance jambes', 'je déteste les fentes', 'ce programme ne vaut rien'];
test.each(NE_VAUT_RIEN)('la carte d’aide, et rien ne part : %s', (q) => {
  expect([A.sujetSensible(q), C.sujetSensible(q)]).toEqual(['detresse', 'detresse']);
  expect(P.aideDe(q, P.trier(q))).toBe('aide');
  expect(part(q)).toBeNull();
});
test.each(DE_LA_SALLE)('pas de carte d’aide : %s', (q) => {
  expect(A.sujetSensible(q)).not.toBe('detresse');
  expect(C.sujetSensible(q)).toBe(A.sujetSensible(q));
  expect(P.aideDe(q, P.trier(q))).toBeNull();
});
