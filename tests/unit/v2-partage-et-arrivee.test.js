/** @jest-environment jsdom */
//
// 26/12/2026 — LE PARTAGE AMÈNE SUR L'APP (specs/deltas/2026-12-26-partage-et-arrivee.md) : deux liens (général, invitation), la page d'arrivée, une porte
// (`THArrivee.peutCreer`), et la signature du film.
const fs = require('fs');
const path = require('path');
global.THRouteur = require('../../v2/js/routeur.js');
const Arrivee = require('../../v2/js/arrivee.js');
const Annee = require('../../v2/js/annee.js');
const Social = require('../../v2/js/social.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');

describe('la page d’arrivée', () => {
  test('sans invitation valable et inscription fermée, aucun compte ne se propose, et la page dit pourquoi', () => {
    [null, { etat: 'lecture' }, { etat: 'morte' }, { etat: 'panne' }].forEach((i) => { const v = Arrivee.vue(false, i); expect(v.creer).toBe(false); expect(v.mot ? v.mot.titre : v.sous).toBeTruthy(); });
    expect(Arrivee.vue(false, null).mot).toBeNull();
    expect(Arrivee.vue(false, null).sous).toMatch(/Demande-lui une invitation/);
    expect(Arrivee.vue(false, { etat: 'panne' }).reessayer).toBe(true);
  });
  test('une invitation valable nomme qui invite et ouvre la porte ; inscription ouverte, tout le monde entre', () => {
    const v = Arrivee.vue(false, { etat: 'valide', pseudo: 'camille' });
    expect(v.titre).toBe('camille t’invite sur TrainBase.'); expect(v.creer).toBe(true); expect(v.mot).toBeNull();
    [null, { etat: 'morte' }].forEach((i) => expect(Arrivee.vue(true, i).creer).toBe(true));
  });
  test('elle s’ouvre à qui découvre, jamais à qui a l’app ou une adresse de l’app', () => {
    const R = THRouteur, o = (x) => Object.assign({ active: true, installee: false, creer: false }, x);
    expect(Arrivee.souvre(R.RACINE, o())).toBe(true);
    expect(Arrivee.souvre(R.RACINE, o({ installee: true }))).toBe(false);
    expect(Arrivee.souvre(R.INVITATION, o({ installee: true }))).toBe(true);
    expect(Arrivee.souvre(R.INVITATION, o({ active: false }))).toBe(false);
    expect(Arrivee.souvre(R.CONNEXION, o())).toBe(false);
    expect(Arrivee.souvre(R.INSCRIPTION, o())).toBe(true);
    expect(Arrivee.souvre(R.INSCRIPTION, o({ creer: true }))).toBe(false);
  });
  test('un pseudo n’est jamais du HTML', () => {
    const c = document.createElement('div'); Arrivee.rendre(c, Arrivee.vue(false, { etat: 'valide', pseudo: '<img src=x>' }), {});
    expect(c.querySelector('h1').textContent).toContain('<img src=x>'); expect(c.querySelectorAll('h1 img').length).toBe(0);
  });
  test('l’aperçu du lien : un titre, une phrase, une image qui existe', () => {
    const page = lire('index.html');
    ['og:title', 'og:description', 'og:image'].forEach((x) => expect(page).toContain('property="' + x + '"'));
    const image = /property="og:image" content="https:\/\/[^/]+\/([^"]+)"/.exec(page)[1];
    expect(fs.existsSync(path.join(__dirname, '../../v2', image))).toBe(true);
  });
});

// 30/12/2026 — dessous, le bouton passait sous le bas d'un petit écran. Les tailles se vérifient dans tests/banc/arrivee-ecran.js (A ter).
describe('le bouton avant les trois lignes', () => {
  const ordre = (ouverte, invitation) => { const c = document.createElement('div'); Arrivee.rendre(c, Arrivee.vue(ouverte, invitation), {}); return Array.from(c.children).map((e) => e.className); };
  test('sans invitation, invitation bonne, déjà servie, pas lue', () => {
    expect(ordre(false, null)).toEqual(['arr-haut', 'entree-marque', 'arr-titre', 'principal arr-liste-seule', 'arr-sous', 'arr-lignes']);
    expect(ordre(false, { etat: 'valide', pseudo: 'nage' })).toEqual(['arr-haut', 'entree-marque', 'arr-titre', 'principal', 'arr-lignes']);
    ['morte', 'panne'].forEach((etat) => expect(ordre(false, { etat })).toEqual(['arr-haut', 'entree-marque', 'arr-titre', 'arr-mot', 'arr-liste', 'arr-lignes']));
  });
});

describe('ce qui part avec le fichier', () => {
  const blob = new Blob(['x'], { type: 'video/mp4' });
  let partages, reponses, demandes, parties;
  const liens = (refus) => ({ general: Social.lienGeneral('https://app.test'), inviter: () => { demandes++; return refus ? Promise.reject(new Error('cinq')) : Promise.resolve('https://app.test/i/J'); }, partie: () => { parties++; } });
  const envoyer = (pour, l) => Annee.envoyerAvecLeLien(blob, 'f.mp4', 'Mon année', 'Mon année 2026 en film.', l, pour);
  beforeEach(() => { partages = []; reponses = []; demandes = parties = 0; navigator.canShare = () => true; navigator.share = (d) => { partages.push(d); const r = reponses.shift(); return r ? Promise.reject(Object.assign(new Error(r), { name: r })) : Promise.resolve(); }; });
  test('en story : le lien général, et aucune invitation ne se crée', async () => {
    expect((await envoyer('tous', liens())).issue).toBe('partage');
    expect(partages[0].text).toBe('Mon année 2026 en film.\nhttps://app.test'); expect(demandes).toBe(0);
  });
  test('à un ami : son invitation, dite partie une fois le fichier parti', async () => {
    await envoyer('ami', liens()); expect(partages[0].text).toMatch(/Je t’invite sur TrainBase :\nhttps:\/\/app\.test\/i\/J$/); expect(parties).toBe(1);
  });
  test('feuille fermée : l’invitation n’est pas partie, elle resservira', async () => {
    reponses = ['AbortError']; expect((await envoyer('ami', liens())).issue).toBe('annule'); expect(parties).toBe(0);
  });
  test('le téléphone veut un second toucher : le même mot repart, puis l’invitation est dite partie', async () => {
    reponses = ['NotAllowedError']; const r = await envoyer('ami', liens()); expect(r.issue).toBe('a_envoyer'); expect(parties).toBe(0);
    expect((await r.envoyer()).issue).toBe('partage'); expect(partages[1].text).toBe(partages[0].text); expect(parties).toBe(1); expect(demandes).toBe(1);
  });
  test('invitation refusée : le fichier part quand même, avec le lien général, et l’écran le saura', async () => {
    const r = await envoyer('ami', liens(true)); expect(r).toMatchObject({ issue: 'partage', sansInvitation: true }); expect(partages[0].text).toMatch(/\nhttps:\/\/app\.test$/); expect(parties).toBe(0);
  });
});

test('la signature du film : aucune adresse de site dans une image, l’app et sa phrase', () => {
  const dossier = path.join(__dirname, '../../v2/annee');
  fs.readdirSync(dossier).filter((f) => /\.js$/.test(f)).forEach((f) => expect([f, /trainbase\.dev'/.test(lire('annee/' + f))]).toEqual([f, false]));
  ['film.js', 'masse.js', 'ascension.js'].forEach((f) => expect(lire('annee/' + f)).toMatch(/Signature\.arrive\([\s\S]*Signature\.grande\(/));
});

test('ce que dit un refus du serveur : l’invitation, ou le contrôle en panne, jamais « l’e-mail n’a pas pu partir »', () => {
  global.THModele = require('../../v2/js/modele.js'); require('../../v2/js/auth.js'); const Auth = global.THAuth;
  expect(Auth.phraseDErreur({ message: 'invitation_requise', status: 403 })).toMatch(/On entre sur invitation/);
  [{ message: 'Error running hook URI: pg-functions://postgres/public/avant_creation_de_compte', code: 'unexpected_failure', status: 500 }, { message: 'Failed to reach hook within maximum time of 2.000000 seconds', code: 'hook_timeout', status: 422 }]
    .forEach((e) => expect(Auth.phraseDErreur(e)).toBe('Ton compte n’a pas pu se créer. Réessaie dans quelques minutes.'));
  expect(Auth.phraseDErreur({ message: 'Error sending confirmation email', code: 'unexpected_failure', status: 500 })).toMatch(/e-mail n’a pas pu partir/);
});
