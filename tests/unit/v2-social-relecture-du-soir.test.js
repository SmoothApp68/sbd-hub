/** @jest-environment jsdom */
'use strict';
// 23/12/2026 — la relecture du soir (SOC-1, 3, 4, 6, 7, 8 ; RJB-3) : les vraies fonctions d'app.js, jouées seules.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'social', 'routines', 'seance', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Social = window.THSocial;
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); const l = app.slice(i, app.indexOf('\n', i));
  return /\}$/.test(l) ? l : app.slice(i, app.indexOf('\n  }\n', i) + 5); };
const jouer = (bac, noms, rendre) => new Function(...Object.keys(bac), noms.map(extraire).join('\n') + '\nreturn ' + rendre + ';')(...Object.values(bac));
const muet = jest.spyOn(console, 'warn').mockImplementation(() => {});
afterAll(() => muet.mockRestore());

test('L41 — signaler depuis un commentaire : « Fermer » et le retour du téléphone ramènent aux commentaires', () => {
  document.body.innerHTML = '<div id="feuille-contenu"></div>';
  const suite = []; let cran = null;
  const bac = { Rendu: window.THRendu, Social, $: (i) => document.getElementById(i), compteDuMoment: () => () => true, fermerVoile: () => suite.push('ferme'), ouvrirVoile() {}, poserCran: (f) => { cran = f; } };
  const ouvrir = jouer(bac, ['ouvrirFeuilleSignalement'], 'ouvrirFeuilleSignalement');
  ouvrir({ pseudo: 'tom' }, { autre: 't', pseudo: 'tom' }, { commentaire: { id: 'c' }, retour: () => suite.push('commentaires') });
  cran();
  expect(suite).toEqual(['ferme', 'commentaires']);
  cran = null;
  ouvrir({ pseudo: 'tom' }, { autre: 't', pseudo: 'tom' });
  expect(cran).toBeNull();
});

describe('« Bloquer » l’auteur d’un message (SOC-1)', () => {
  async function bloquer(lui, socialProfil) {
    document.body.innerHTML = '<div id="feuille-contenu"></div>';
    const vu = { poses: [], suites: 0, fermes: 0 };
    const bac = { compteDuMoment: () => () => true, Rendu: window.THRendu, Social, $: (i) => document.getElementById(i), texteErreur: (e) => String((e && e.message) || e),
      Donnees: { socialSignalerMessage: async () => 'ok', socialProfil }, fermerVoile: () => { vu.fermes++; }, ouvrirVoile() {}, allerA() {}, rendreFil() {}, Routeur: {},
      userId: () => 'moi', poser: async (e) => { vu.poses.push(e.donnees); }, social: {}, Attente: {}, uuid: () => 'u', redessinerSocial() {},
      horsLigne: () => false, Modele: { estErreurReseau: (t) => /fetch/.test(t) } };
    const ouvrir = jouer(bac, ['ouvrirFeuilleSignalement', 'poserGesteSocial', 'phraseDEchec', 'phraseDuReseau', 'sansReseau'], 'ouvrirFeuilleSignalement');
    ouvrir({ pseudo: 'tom' }, { autre: lui, pseudo: 'tom' }, { message: { id: 'm' }, apresBlocage: () => { vu.suites++; } });
    const tour = () => new Promise((r) => setTimeout(r, 0));
    document.querySelector('.signal-motif').click();
    document.getElementById('signal-envoyer').click(); await tour();
    document.getElementById('signal-bloquer').click(); document.getElementById('signal-bloquer').click(); await tour();
    return Object.assign(vu, { texte: document.body.textContent });
  }
  test('il a déjà quitté le groupe : son identifiant se lit par son pseudo, le blocage est posé', async () => {
    const r = await bloquer(null, async (p) => ({ id: 'id-de-' + p }));
    expect(r.poses).toEqual([{ moi: 'moi', geste: Social.GESTES.BLOQUER, autre: 'id-de-tom', pseudo: 'tom' }]);
    expect([r.suites, r.fermes]).toEqual([1, 1]);
  });
  test('encore là : aucune lecture de plus', async () => {
    const r = await bloquer('id-tom', async () => { throw new Error('ne doit pas lire'); });
    expect([r.poses[0].autre, r.suites]).toEqual(['id-tom', 1]);
  });
  test('⚠️ rien n’est posé : la feuille reste ouverte et le dit, la suite ne se joue pas', async () => {
    const hors = await bloquer(null, async () => { throw new TypeError('Failed to fetch'); });
    expect([hors.poses, hors.suites, hors.fermes]).toEqual([[], 0, 0]);
    expect(hors.texte).toContain('tom n’est pas bloqué. Il faut le réseau pour bloquer.');
    const inconnu = await bloquer(null, async () => null);
    expect([inconnu.poses, inconnu.suites]).toEqual([[], 0]);
    expect(inconnu.texte).toContain('tom n’est pas bloqué.');
  });
});

describe('un message envoyé reste à l’écran (SOC-3)', () => {
  function discussion(lire) {
    const grp = { moi: { id: 'g' }, messages: [], file: [], partis: [], horloge: 0, lecture: 0, derniere: 0, envoi: null };
    const vus = [];
    const montrer = () => Social.discussionDuGroupe(grp.messages, grp.file, 'g', grp.partis).map((m) => m.texte + (m.attente ? ' (attend)' : ''));
    const bac = { grp, Social, texteErreur: String, generation: 1, generationValide: () => true, Cache: { peutEnvoyer: () => true }, garderFileGroupe: async () => {}, uuid: () => 'n' + (++bac_n),
      Donnees: { groupeEnvoyer: async () => {}, groupeMessages: lire }, redessinerGroupe: () => vus.push(montrer()) };
    let bac_n = 0;
    return { grp, vus, montrer, f: jouer(bac, ['envoyerMessageGroupe', 'messageRetire', 'envoyerFileGroupe', 'lireLaDiscussion'], '{ envoyer: envoyerMessageGroupe, lire: lireLaDiscussion }') };
  }
  test('⚠️ l’envoi passe, la relecture échoue : la bulle reste, sans « attend »', async () => {
    const d = discussion(async () => { throw new TypeError('Failed to fetch'); });
    await d.f.envoyer('Je commence');
    expect(d.vus).toEqual([['Je commence (attend)'], ['Je commence']]);
  });
  test('une lecture partie AVANT la confirmation ne l’efface pas ; la suivante le contient, une seule bulle', async () => {
    const reponses = [], d = discussion(() => new Promise((r) => reponses.push(r)));
    const ancienne = d.f.lire(), envoi = d.f.envoyer('Je commence');
    await new Promise((r) => setTimeout(r, 0));
    reponses[1]([{ id: 'n1', moi: true, pseudo: 'moi', texte: 'Je commence' }]); await envoi;
    expect([d.montrer(), d.grp.partis]).toEqual([['Je commence'], []]);
    reponses[0]([]); await ancienne;   // la vieille réponse arrive en dernier : elle ne compte plus
    expect(d.montrer()).toEqual(['Je commence']);
  });
  test('une lecture partie avant l’envoi, revenue seule : le message reste', async () => {
    const d = discussion(async () => []);
    d.grp.partis = [{ id: 'x', groupe_id: 'g', texte: 'parti', n: 5 }];
    await d.f.lire();
    expect(d.montrer()).toEqual(['parti']);
  });
});

describe('l’invitation quand le réseau manque (SOC-4)', () => {
  test('la page en panne garde « Réessayer »', () => {
    const surReessayer = () => {};
    const inv = { etat: 'erreur', message: 'm', surReessayer };
    expect(jouer({ invitation: inv, sortirDeLInvitation() {} }, ['vueInvitation'], 'vueInvitation')()).toBe(inv);
  });
  test('« Retour » n’oublie le lien que si l’invitation a été lue', () => {
    const oublis = (etat) => { let n = 0;
      jouer({ invitation: etat && { etat }, oublierInvitationEnAttente: () => { n++; }, ouvrirQuestionnaireSiDu: () => true }, ['sortirDeLInvitation'], 'sortirDeLInvitation')(); return n; };
    expect([oublis('ok'), oublis('erreur'), oublis('charge')]).toEqual([1, 0, 0]);
  });
});

test('une vidéo prête pendant l’envoi d’une photo part dans la foulée (SOC-6)', async () => {
  const file = [{ id: 'photo', user_id: 'moi', session_id: 's', ordre: 0 }], envoyes = [];
  let relancer;
  const Donnees = { maPlaceMedias: async () => null, mesVideos: async () => [], seanceEnLigne: async () => true, plafondDeVideos: () => false,
    envoyerPhotosSeance: async (s, moi, lot) => { for (const m of lot) { envoyes.push(m.id);
      if (m.id === 'photo') { file.push({ id: 'video', genre: 'video', user_id: 'moi', session_id: 's', ordre: 4 }); relancer(true); }
      file.splice(file.findIndex((x) => x.id === m.id), 1); } } };
  relancer = jouer({ Donnees, Cache: { peutEnvoyer: () => true, lireTout: async () => file.slice() }, Video: () => ({ LIMITES: { parPersonne: 20 } }), mediasEnCours: null, mediasARelancer: false,
    mediasDits: [], sessionActive: true, userId: () => 'moi', dessinerFil() {}, texteErreur: String, mediasSansPlace: [] }, ['lireLesMedias', 'envoyerLesMedias', 'envoyerLaFileDesMedias'], 'envoyerLesMedias');
  await relancer(true);
  expect(envoyes).toEqual(['photo', 'video']);
});

test('une personne bloquée quitte aussi le dernier fil gardé (SOC-7)', async () => {
  const garde = { pour: 'moi', fil: [{ session_id: '1', user_id: 'leo', pseudo: 'leo' }, { session_id: '2', user_id: 'alizee', pseudo: 'alizee' }] };
  let ecrit = null;
  const noter = jouer({ social: { confirmes: [], horloge: 0, medailles: {} }, Social, estPublication: () => false, estReaction: () => false, CLE_FIL: 'f', userId: () => 'moi',
    Cache: { lireBrouillon: async () => garde, ecrireBrouillon: async (c, v) => { ecrit = v; } } }, ['noterGesteSocial', 'garderLeFil', 'medaillesDeLaLigne', 'filGarde'], 'noterGesteSocial');
  noter({ donnees: { geste: Social.GESTES.BLOQUER, autre: 'leo', pseudo: 'leo' } });
  await new Promise((r) => setTimeout(r, 0));
  expect(ecrit).toEqual({ pour: 'moi', fil: [garde.fil[1]] });
});

test('les jours restants du défi suivent la semaine de Paris, où que soit le téléphone (SOC-8)', () => {
  expect(Social.joursRestants(new Date('2026-12-20T23:30:00Z'))).toBe('encore 6 jours');   // lundi à Paris, dimanche en Guadeloupe
  expect(Social.joursRestants(new Date('2026-12-20T22:30:00Z'))).toBe('dernier jour');     // dimanche à Paris, lundi à La Réunion
});

test('le serveur en panne n’est jamais dit « le réseau » (RJB-3)', () => {
  const f = jouer({ Social, horsLigne: () => false, Modele: { estErreurReseau: (t) => /fetch/.test(t) } }, ['phraseDEchec', 'phraseDuReseau', 'sansReseau'], 'phraseDEchec');
  expect(f(new Error('upstream'), 'envoyer ton commentaire', 'les commentaires')).toBe('Les commentaires ne répondent pas pour l’instant. Ce n’est pas ton réseau.');
  expect(f(new Error('Failed to fetch'), 'envoyer ton commentaire', 'les commentaires')).toBe('Il faut le réseau pour envoyer ton commentaire.');
  ['envoyerCommentaire', 'supprimerCommentaire', 'messageGroupe', 'vueActivite'].forEach((n) => { expect(extraire(n)).toMatch(/phraseDEchec\(/); expect(extraire(n)).not.toMatch(/phraseDuReseau\(/); });
});
