'use strict';
// 23/12/2026 — les défauts restants du social (REN2-5, REN2-9, REN2-11, APP1-8b, XSS-4).
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); const ligne = app.slice(i, app.indexOf('\n', i));
  return /\}$/.test(ligne) ? ligne : app.slice(i, app.indexOf('\n  }\n', i) + 5); };
const Social = require('../../v2/js/social.js');

test('« Sur ses traces » : la réponse d’un ami quitté n’écrit pas sur l’écran suivant, échec compris', async () => {
  const a = { profil: { id: 'lui' } }, social = { ami: a }, attente = []; let dessins = 0;
  const f = new Function('social', 'Traces', 'Donnees', 'faits', 'corpus', 'erreurSociale', 'dessinerAmi', extraire('chargerComparaison') + 'return chargerComparaison;')(
    social, { exercicesADemander: () => [], lire: () => ({ lui: [], moi: [], communs: 1 }) },
    { socialSeriesCommunes: () => new Promise((oui, non) => attente.push({ oui, non })) }, { carnetPartage: () => ({}) }, () => ({ catalogue: () => ({}) }), () => 'raté', () => { dessins++; });
  const p1 = f(a), p2 = f(a); social.ami = {};
  attente[0].oui({}); attente[1].non(new Error('x')); await p1; await p2;
  expect([a.traces, a.message, dessins]).toEqual([undefined, undefined, 0]);
});

test('un commentaire pas supprimé : la raison reste, rien n’est relu', async () => {
  const comm = { liste: [] }, lues = [];
  await new Function('comm', 'Donnees', 'phraseDEchec', 'console', 'texteErreur', 'dessinerCommentaires', 'chargerCommentaires',
    extraire('supprimerCommentaire') + 'return supprimerCommentaire(1);')(
    comm, { supprimerCommentaire: async () => { throw new Error('réseau'); } }, (e, x) => 'Il faut le réseau pour ' + x + '.', { warn() {} }, String, () => {}, async () => { lues.push(1); });
  expect(comm.erreur).toBe('Il faut le réseau pour supprimer ce commentaire.');
  expect(lues).toEqual([]);
});

test('le pseudo « constructor » se suit comme un autre, et un exercice de ce nom se lit', () => {
  const f = new Function('Social', 'poserGesteSocial', 'allerAmi', extraire('personneDeRecherche') + 'return personneDeRecherche;')(Social, () => {}, () => {});
  const vide = { abonnements: [], demandesEnvoyees: [], abonnes: [] };
  expect(f({ pseudo: 'constructor' }, vide).bouton.texte).toBe('Suivre');
  expect(Social.detailParExercice([{ exercise_slug: 'constructor', rang: 1 }])[0].series).toHaveLength(1);
});

test('tant que les séances d’un ami ne sont pas lues, aucun chiffre ; « ← Retour » oublie l’invitation', () => {
  expect(extraire('rendreAmi')).toMatch(/seances: null \}/);
  expect(extraire('vueDeLAmi')).toMatch(/if \(a\.seances\) vue\.mois =/);
  expect(app).toMatch(/\$\('btn-retour-invitation'\)\.addEventListener\('click', sortirDeLInvitation\)/);
});

test('un titre coupé au milieu d’un emoji reste un texte valable (sinon la base refuse la séance pour toujours)', () => {
  require('../../v2/js/modele.js');
  const Modele = global.THModele || require('../../v2/js/modele.js');
  const long = 'a'.repeat(119) + '💪 suite';
  expect(Modele.couperTexte(long, 120)).toBe('a'.repeat(119));
  expect(Modele.couperTexte('a'.repeat(118) + '💪 suite', 120)).toBe('a'.repeat(118) + '💪');
  expect(Modele.couperTexte('court', 120)).toBe('court');
  const seance = fs.readFileSync(path.join(__dirname, '../../v2/js/seance.js'), 'utf8');
  expect(seance).toMatch(/couperTexte\(t, max\)/);
});

describe('le fil quand la lecture échoue', () => {
  const lire = async (ecran, lecture, { garde = null, horsLigne = false } = {}) => {
    const social = { fil: [{ session_id: 'ancien' }], urlsPhotos: {}, jeton: 0, horloge: 1 }, vus = [], ecrits = [];
    const f = new Function('social', 'ecranCourant', 'montrer', 'Routeur', 'ouvrirEcranSocial', 'dessinerFil', 'chargerLiens', 'publierScoresForce', 'lireLePointDActivite', 'Donnees', 'Social', 'medaillesDe', 'texteErreur', 'Cache', 'userId', 'horsLigne', 'Modele', 'console',
      ['rendreFil', 'garderLeFil', 'filGarde', 'erreurSociale', 'phraseDEchec', 'sansReseau', 'phraseDuReseau'].map(extraire).join('\n') + 'async function poserLesSalles() {} var CLE_FIL = "social-fil"; return rendreFil;')(
      social, ecran, () => {}, {}, () => {}, () => vus.push(social.fil && social.fil.map((l) => l.session_id)), async () => {}, async () => {}, () => {},
      { socialFilComplet: lecture }, { filRange: (x) => x, phraseNeRepondPas: Social.phraseNeRepondPas }, async () => [], String,
      { ecrireBrouillon: async (cle, v) => { ecrits.push(v); }, lireBrouillon: async () => garde }, () => 'moi', () => horsLigne,
      { estErreurReseau: (t) => /fetch/.test(t) }, { warn() {} });
    await f();
    return { vus, ecrits, erreur: social.erreurFil, sansReseau: !!social.filSansReseau };
  };
  const neuf = async () => [{ session_id: 'neuf' }];
  const panne = async () => { throw { message: 'upstream', code: '57014' }; }, coupure = async () => { throw new TypeError('Failed to fetch'); };
  const PANNE = 'Le fil ne répond pas pour l’instant. Ce n’est pas ton réseau.';

  test('une relecture réussie remplace le fil sans l’effacer d’abord, et le garde sur l’appareil', async () => {
    const r = await lire('fil', neuf);
    expect(r.vus).toEqual([['ancien'], ['neuf']]);
    expect(r.ecrits).toEqual([{ pour: 'moi', fil: [{ session_id: 'neuf' }] }]);
    expect((await lire('guilde', neuf)).vus).toEqual([null, ['neuf']]);
  });
  test('le serveur en panne : le fil lu reste, et la phrase n’accuse pas le réseau', async () => {
    expect(await lire('fil', panne)).toEqual({ vus: [['ancien'], ['ancien']], ecrits: [], erreur: PANNE, sansReseau: false });
  });
  test('sans réseau : le fil gardé revient, jamais celui d’un autre compte', async () => {
    const garde = (pour) => ({ garde: { pour, fil: [{ session_id: 'garde' }] } });
    expect((await lire('guilde', coupure, garde('moi'))).vus).toEqual([null, ['garde']]);
    expect((await lire('guilde', coupure, garde('autre'))).vus).toEqual([null, null]);
    const r = await lire('guilde', coupure);
    expect(r).toMatchObject({ erreur: 'Il faut le réseau pour voir le fil.', sansReseau: true });
    expect((await lire('guilde', panne, { horsLigne: true })).sansReseau).toBe(true);
  });
  test('la phrase s’accorde avec ce qui manque', () => {
    expect(Social.phraseNeRepondPas('tes amis')).toBe('Tes amis ne répondent pas pour l’instant. Ce n’est pas ton réseau.');
    expect(Social.phraseNeRepondPas('l’activité')).toBe('L’activité ne répond pas pour l’instant. Ce n’est pas ton réseau.');
  });
});

test('au retour du réseau, seul un écran social en panne se relit', () => {
  const jouer = (ecran, etats, voile) => {
    let n = 0;
    new Function('ecranCourant', 'social', 'decouvrir', 'activite', 'invitation', 'voileOuvert', 'reessayerLEcran', extraire('relireLeSocialEnPanne') + 'relireLeSocialEnPanne();')(
      ecran, { erreurFil: null, ami: null, guilde: null, ...etats }, etats.decouvrir || null, null, etats.invitation || null, !!voile, () => { n++; });
    return n;
  };
  expect(jouer('fil', { erreurFil: 'x' })).toBe(1);
  expect(jouer('fil', {})).toBe(0);
  expect(jouer('fil', { erreurFil: 'x' }, true)).toBe(0);
  expect(jouer('decouvrir', { decouvrir: { etat: 'erreur' } })).toBe(1);
  expect(jouer('invitation', { invitation: { etat: 'erreur' } })).toBe(1);
  expect(jouer('guilde', { guilde: { etat: 'ok' } })).toBe(0);
  expect(jouer('liste', { erreurFil: 'x' })).toBe(0);
});

describe('l’écran d’entrée dit qui invite', () => {
  const jouer = async (jeton, lecture, ecran = 'connexion') => {
    const vus = [];
    await new Function('$', 'invitationEnAttente', 'Rendu', 'Donnees', 'ecranCourant', 'Social', 'texteErreur', 'console', 'champsEntree',
      "var invitationLue = null, modeEntree = 'connexion';" + extraire('invitationDeLEntree') + extraire('versLInscription') + extraire('lireLInvitation') + extraire('direQuiInvite') + 'return direQuiInvite();')(
      () => null, () => jeton, { rendreQuiInvite: (c, v) => vus.push(v && v.pseudo), rendreEntree() {} }, { invitationLire: lecture }, ecran, { couleurDuBlason: () => '#fff' }, String, { warn() {} }, () => ({}));
    return vus;
  };
  test('un lien bon : le pseudo ; sans lien, lien mort ou base muette : rien', async () => {
    expect(await jouer('a', async () => ({ pseudo: 'leo', valide: true }))).toEqual([null, 'leo']);
    expect(await jouer(null, async () => { throw new Error('ne doit pas lire'); })).toEqual([null]);
    expect(await jouer('a', async () => null)).toEqual([null]);
    expect(await jouer('a', async () => { throw { code: '42501' }; })).toEqual([null]);
    expect(await jouer('a', async () => ({ pseudo: 'leo', valide: true }), 'fil')).toEqual([null]);
  });
});
