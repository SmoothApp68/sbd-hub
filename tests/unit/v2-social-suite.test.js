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

describe('le fil s’ouvre sur ce qu’on a déjà, et la lecture vient derrière', () => {
  const lire = async (memoire, lecture, { garde = null, horsLigne = false, liens = async () => {}, medailles = async () => ({}), pendant = () => {} } = {}) => {
    const social = { fil: memoire, medailles: {}, urlsPhotos: {}, jeton: 0, horloge: 1 }, vus = [], ecrits = [], demandes = [], publies = [];
    const f = new Function('social', 'ecranCourant', 'montrer', 'Routeur', 'ouvrirEcranSocial', 'dessinerFil', 'chargerLiens', 'publierScoresForce', 'lireLePointDActivite', 'Donnees', 'Social', 'faits', 'corpus', 'texteErreur', 'Cache', 'userId', 'horsLigne', 'Modele', 'console',
      ['rendreFil', 'lireLesPhotos', 'lireLesMedailles', 'medaillesDeLaLigne', 'garderLeFil', 'filGarde', 'erreurSociale', 'phraseDEchec', 'sansReseau', 'phraseDuReseau'].map(extraire).join('\n') + 'function gestesDepuis(n) { return (social.confirmes || []).filter(function (c) { return c.n > n; }).map(function (c) { return c.d; }); } async function poserLesSalles() {} var CLE_FIL = "social-fil"; return rendreFil;')(
      social, 'fil', () => {}, {}, () => {}, () => { vus.push(social.fil && social.fil.map((l) => l.session_id)); pendant(social, vus.length); }, liens, async () => { publies.push(1); }, () => {},
      { socialFilComplet: lecture, socialRecordsSeances: async (ids) => { demandes.push(ids); return medailles(ids); },
        socialRecordsSeance: async (id) => { demandes.push(id); return ['m-' + id]; } }, { filRange: (x) => x, phraseNeRepondPas: Social.phraseNeRepondPas, filAvecGestes: Social.filAvecGestes }, { medaillesDuSocial: (c, l) => l }, () => null, String,
      { ecrireBrouillon: async (cle, v) => { ecrits.push(v); }, lireBrouillon: async () => garde }, () => 'moi', () => horsLigne,
      { estErreurReseau: (t) => /fetch/.test(t) }, { warn() {} });
    await f();
    return { vus, ecrits, demandes, publies, social, erreur: social.erreurFil, sansReseau: !!social.filSansReseau };
  };
  const lent = async () => { await new Promise((r) => setTimeout(r, 5)); return neuf(); };
  const ANCIEN = [{ session_id: 'ancien' }];
  const neuf = async () => [{ session_id: 'neuf' }];
  const panne = async () => { throw { message: 'upstream', code: '57014' }; }, coupure = async () => { throw new TypeError('Failed to fetch'); };
  const PANNE = 'Le fil ne répond pas pour l’instant. Ce n’est pas ton réseau.';

  test('une relecture réussie remplace le fil sans l’effacer d’abord, et le garde sur l’appareil', async () => {
    const r = await lire(ANCIEN, neuf);
    expect(r.vus).toEqual([['ancien'], ['neuf'], ['neuf']]);   // le fil, puis ses médailles
    expect(r.ecrits[0]).toEqual({ pour: 'moi', fil: [{ session_id: 'neuf' }] });
    expect((await lire(null, neuf)).vus).toEqual([null, ['neuf'], ['neuf'], ['neuf']]);   // rien à montrer : posé dès qu'il est lu, puis complété
  });
  test('le serveur en panne : le fil lu reste, et la phrase n’accuse pas le réseau', async () => {
    expect(await lire(ANCIEN, panne)).toMatchObject({ vus: [['ancien'], ['ancien']], ecrits: [], erreur: PANNE, sansReseau: false });
  });
  test('sans réseau : le fil gardé revient, jamais celui d’un autre compte', async () => {
    const garde = (pour) => ({ garde: { pour, fil: [{ session_id: 'garde' }] } });
    expect((await lire(null, coupure, garde('moi'))).vus).toEqual([null, ['garde'], ['garde']]);
    expect((await lire(null, coupure, garde('autre'))).vus).toEqual([null, null]);
    const r = await lire(null, coupure);
    expect(r).toMatchObject({ erreur: 'Il faut le réseau pour voir le fil.', sansReseau: true });
    expect((await lire(null, panne, { horsLigne: true })).sansReseau).toBe(true);
  });
  test('le fil du téléphone se montre pendant que le réseau travaille, puis cède la place d’un seul coup', async () => {
    const etats = [];
    const r = await lire(null, lent, { garde: { pour: 'moi', fil: [{ session_id: 'garde' }] }, pendant: (s) => etats.push(!!s.filDuTelephone) });
    expect(r.vus).toEqual([null, ['garde'], ['neuf'], ['neuf']]);
    expect(etats).toEqual([false, true, false, false]);
  });
  test('les médailles des autres en une lecture, jamais les miennes, et gardées avec le fil', async () => {
    const fil = async () => [{ session_id: 'a' }, { session_id: 'moi', mienne: true }, { session_id: 'b' }];
    const r = await lire(null, fil, { medailles: async () => ({ a: ['or'] }) });
    expect(r.demandes).toEqual([['a', 'b']]);
    expect(r.ecrits.pop().fil).toEqual([{ session_id: 'a', medailles: ['or'] }, { session_id: 'moi', mienne: true }, { session_id: 'b' }]);
    const avant = await lire(null, fil, { medailles: async () => null });   // la base d'avant v2_204 : une par une
    expect(avant.demandes).toEqual([['a', 'b'], 'a', 'b']);
    expect(avant.social.medailles).toEqual({ a: ['m-a'], b: ['m-b'] });
  });
  test('des médailles lentes ou en panne ne retiennent pas le fil, et ne lancent pas une rafale', async () => {
    let finir; const vus = [];
    const lente = lire(ANCIEN, neuf, { medailles: () => new Promise((r) => { finir = r; }), pendant: (s) => vus.push([s.fil[0].session_id, s.filDuTelephone]) });
    await new Promise((r) => setTimeout(r, 5));
    expect(vus).toEqual([['ancien', undefined], ['neuf', false]]);
    finir({}); await lente;
    const garde = { pour: 'moi', fil: [{ session_id: 'neuf', medailles: ['or'] }] };
    const r = await lire(null, lent, { medailles: panne, garde });
    expect(r.demandes).toEqual([['neuf']]);
    expect(r.erreur).toBeNull();
    expect(r.ecrits.map((e) => e.fil)).toEqual([[{ session_id: 'neuf', medailles: ['or'] }]]);   // celles du téléphone restent
  });
  test('les liens en panne seuls : le fil neuf se montre, la phrase parle des amis, et rien ne se publie', async () => {
    const r = await lire(ANCIEN, neuf, { liens: panne });
    expect(r).toMatchObject({ vus: [['ancien'], ['neuf'], ['neuf']], erreur: 'Tes amis ne répondent pas pour l’instant. Ce n’est pas ton réseau.', publies: [] });
    expect((await lire(ANCIEN, neuf)).publies).toEqual([1]);
  });
  test('un autre écran ouvert pendant la lecture : rien ne se pose, rien ne se garde', async () => {
    const r = await lire(null, neuf, { pendant: (s) => { s.jeton++; } });
    expect(r).toMatchObject({ vus: [null], ecrits: [] });
  });
  test('bloquer quelqu’un ou supprimer sa séance pendant la lecture : la relecture ne les ramène pas', async () => {
    const fil = async () => [{ session_id: 'a', user_id: 'leo', pseudo: 'leo' }, { session_id: 'moi', mienne: true }, { session_id: 'b', user_id: 'alizee', pseudo: 'alizee' }];
    const pendant = (s) => { s.confirmes = [{ n: 2, d: { geste: Social.GESTES.BLOQUER, autre: 'leo', pseudo: 'leo' } }]; s.retirees = { moi: true }; };
    const r = await lire(ANCIEN, fil, { pendant });
    expect(r.social.fil.map((l) => l.session_id)).toEqual(['a', 'b']);   // « leo » se retire à l'affichage, par ses gestes
    r.ecrits.forEach((e) => expect(e.fil.map((l) => l.session_id)).toEqual(['b']));
  });
  test('ma séance supprimée quitte le fil lu et celui du téléphone', async () => {
    const social = { fil: [{ session_id: '1' }, { session_id: '2' }], medailles: {} }; let ecrit = null;
    const retirer = new Function('social', 'Cache', 'userId', 'CLE_FIL', ['retirerDuFil', 'garderLeFil', 'medaillesDeLaLigne', 'filGarde'].map(extraire).join('\n') + 'return retirerDuFil;')(
      social, { lireBrouillon: async () => ({ pour: 'moi', fil: [{ session_id: '1' }, { session_id: '2' }] }), ecrireBrouillon: async (c, v) => { ecrit = v; } }, () => 'moi', 'f');
    await retirer('1');
    expect([social.fil, ecrit.fil]).toEqual([[{ session_id: '2' }], [{ session_id: '2' }]]);
    expect(app.match(/supprimerLePouls\(id\);\n    retirerDuFil\(id\);/g)).toHaveLength(2);
  });
  test('la page ne bouge pas sous les yeux : la carte regardée reste à sa hauteur, le haut du fil reste en haut', () => {
    const carte = (id, top) => ({ getAttribute: () => id, getBoundingClientRect: () => ({ top, bottom: top + 100 }) });
    const jouer = (haut, avant, apres) => { let cartes = avant; const sauts = [];
      const repere = new Function('racine', extraire('repereDuFil') + 'return repereDuFil;')({ scrollBy: (x, y) => sauts.push(y) })(
        { getBoundingClientRect: () => ({ top: haut }), querySelectorAll: () => cartes });
      cartes = apres; if (repere) repere(); return sauts; };
    expect(jouer(-300, [carte('a', -250), carte('b', -20)], [carte('n', -250), carte('a', -20), carte('b', 210)])).toEqual([230]);
    expect(jouer(80, [carte('a', 90)], [carte('n', 90), carte('a', 320)])).toEqual([]);
    expect(jouer(-300, [carte('a', -20)], [carte('n', 0)])).toEqual([]);   // la carte est partie : on ne devine pas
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
      "var invitationLue = null, modeEntree = 'connexion';" + extraire('invitationDeLEntree') + extraire('versLInscription') + extraire('lireLInvitation') + extraire('direQuiInvite') + 'function rendreEncartInstaller() {} return direQuiInvite();')(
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

test('« Inviter un ami » répond au toucher, et deux touchers ne font qu’un lien', async () => {
  let crees = 0, finir; const dits = [];
  const f = new Function('Donnees', 'ecranCourant', 'dessinerAmis', 'dits', 'erreurSociale', 'console', 'navigator', 'racine', 'location',
    'var messageInvitation = null, dernierJetonCree = null;' + extraire('inviterUnAmi') + 'return { inviter: inviterUnAmi, dit: function () { return messageInvitation; } };')(
    { invitationCreer: () => { crees++; return new Promise((r, non) => { finir = non; }); } }, 'amis', () => dits.push(1), dits, () => 'panne', console, {}, {}, {});
  const premier = f.inviter(); f.inviter();
  expect([crees, f.dit().texte, dits.length]).toEqual([1, 'Préparation du lien…', 1]);
  finir(new Error('x')); await premier;
  expect(f.dit()).toMatchObject({ texte: 'panne', erreur: true });
  expect(f.dit().enCours).toBeUndefined();   // on peut recommencer
});
