/** @jest-environment node */
//
// 30/09/2026 — la ré-entrée du même utilisateur ne relit plus le disque.
//
// LE CONSTAT (séance du 29/09, journaux Supabase) : le SDK émet `SIGNED_IN` à
// chaque déverrouillage du téléphone → `entrer(session)` relisait la séance,
// la file et les paris depuis le disque. Un pari posé pendant la lecture
// disparaissait de la file, pour toujours (il n'est posé qu'une fois).
//
// Le bac exécute les VRAIES fonctions d'entrée de `app.js` — `entrer`,
// `reentrer`, `entrerVraiment` et les trois lectures du disque —, avec un
// cache de papier qui compte ce qu'on lui lit. Tout le reste est un bouchon.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

function extraire(nom) {
  const re = new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm');
  const m = APP.match(re);
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}

function bac() {
  const lectures = [];
  const journal = { syncs: 0, vidanges: 0, rendus: 0 };
  const lire = (quoi, valeur) => () => { lectures.push(quoi); return Promise.resolve(valeur); };
  const cache = {
    lireTout: (m) => { lectures.push('tout:' + m); return Promise.resolve([]); },
    lireBrouillon: (c) => { lectures.push('brouillon:' + c); return Promise.resolve(null); },
    lireAttente: lire('attente', []),
    lireMeta: (c) => { lectures.push('meta:' + c); return Promise.resolve(null); },
    // D1 — `chargerSeanceLocale` lit par `lireLeLocal` : les mêmes deux lectures (brouillon, file) ; et le verrou de l'écrivain.
    lireLeLocal: () => {
      lectures.push('brouillon:seance'); lectures.push('attente');
      return Promise.resolve({ seance: null, attente: [], seanceLue: true, fileLue: true });
    },
    devenirEcrivain: () => Promise.resolve(true)
  };
  const vue = { hidden: true };
  const ctx = {
    console: { warn: () => {} },
    racine: { location: { pathname: '/' } }, doc: { activeElement: null },
    Cache: Object.assign(cache, { ignorerLeDisque: () => {}, peutEnvoyer: () => true }),
    seanceLue: false, fileLue: false, generation: 0, generationValide: () => true, Attente: require('../../v2/js/attente.js'), brouillonRetenu: false,
    local: {}, seance: null, attente: [], consignesSauvees: null, brouillonLocal: null,
    sessionActive: null, profil: null, etat: null, verificationSeance: null,
    entreeEnCours: null, entreeEnCoursPour: null, entreeFaitePour: null, departs: 0, finsDeSession: 0, entreeEnCoursDepuis: 0,
    Auth: { sessionPersistee: () => ctx.__s }, oublierLaMemoireDuCompte: () => { journal.oublis = (journal.oublis || 0) + 1; ctx.seance = null; },
    // 70 — le lien de récupération : aucun ici (sa règle a ses tests et son banc, [E70]).
    renduPour: null, ouvrirRecuperationSiDue: () => {},
    annuaireNeuf: () => ({}), CLE_SALLES: 'salles-perso', poserSallesPerso: () => {}, CLE_INSOLITES: 'insolites', relireInsolites: () => {}, CLE_CONSIGNES: 'consignes', CLE_BROUILLON: 'brouillon-routine',
    // 71 — le récap de fin de séance est protégé comme les écrans d'édition.
    // 244 — la vue du groupe aussi (`ecranTenu`, la garde unique de fin d'entrée).
    vues: { detail: vue, routine: vue, seance: vue, questionnaire: vue, recap: vue, groupe: vue, ami: vue, invitation: vue },
    Corps: () => require('../../v2/js/corps.js'), profil: null,
    // 244 — le profil d'une personne, une fois lu.
    social: { ami: null },
    Seance: { verifierColonnes: () => {} },
    Routeur: { analyser: () => ({ vue: 'liste', params: {} }), interditAvecSession: () => false, estVueDuJeu: () => false,
               RACINE: 'liste', PROFIL: 'profil' },
    // 60-2a — le questionnaire : rien à ouvrir ici (sa règle a ses tests), mais la
    // ré-entrée ne doit jamais reprendre la main sur lui.
    premiereLecture: () => 'attente', lectureDuCompte: {}, ouvrirQuestionnaireSiDu: () => false, invitationEnAttente: () => null, fermerQuestionnaire: () => {}, envoiProfil: null,
    Sync: { deciderEtat: () => ({}) },
    Rendu: { message: () => {} },
    sortie: { apresNavigation: () => {} },
    $: () => ({}),
    texteErreur: String,
    garantirProprietaire: () => Promise.resolve(),
    rangerSeances: () => {}, indexerParSeance: () => {}, recalculerEtats: () => {},
    lireModeRPE: () => {}, lireSourdine: () => {},
    reparerIdentifiantsManquants: () => Promise.resolve(),
    reparerFileHorsBornes: () => Promise.resolve(),
    reparerFileRefusResolus: () => Promise.resolve(),
    reparerFileSchema: () => Promise.resolve(),
    chargerProfilLocal: () => Promise.resolve(), lireLesAppareilsARetirer: () => Promise.resolve(), accorderLesNotifications: () => {}, appareilsARetirer: null,
    chargerProfil: () => Promise.resolve(), lirePremierProfil: () => Promise.resolve(),
    resoudreSeanceEnCoursDistante: () => Promise.resolve(),
    allerA: () => {}, montrer: () => {},
    rendreRoute: () => { journal.rendus++; },
    rendreEtatSync: () => {},
    synchroniser: () => { journal.syncs++; return Promise.resolve(); },
    vidanger: () => { journal.vidanges++; },
    // 155 — la relecture des routines au retour : hors du sujet ici (son banc est routines-ecran).
    relireRoutinesAuRetour: () => Promise.resolve(false),
    // L'outil de rejeu (développement) : rien demandé ici.
    lireLiensALOuverture: () => {}, rejeuDemande: null, ouvrirRejeu: () => {}, apresSynchroAnnee: () => {}, appliquerLeLancement: () => Promise.resolve(), jouerLeFilmDemande: () => Promise.resolve(), ouvrirLePartage: () => Promise.resolve(), suivreLaMontre: () => {}, reprendreLaPageDeFin: () => Promise.resolve(), direLaSeanceTermineeAilleurs: () => {}
  };
  vm.createContext(ctx);
  ['idDeSession', 'entrer', 'reentrer', 'entrerVraiment', 'onEcrit', 'ecranTenu', 'chargerCache',
   'adopterLaLecture', 'chargerSeanceLocale', 'chargerBrouillonLocal']
    .forEach((n) => vm.runInContext(extraire(n), ctx));
  const session = (id, jeton) => ({ user: { id }, access_token: jeton || 'j' });
  const entrer = (s) => { ctx.__s = s; return vm.runInContext('entrer(__s)', ctx); };
  return { ctx, lectures, journal, session, entrer };
}

// Ce qui, relu en pleine séance, écrase la mémoire.
const DANGEREUSES = ['brouillon:seance', 'attente', 'tout:predictions', 'tout:series'];

describe('la ré-entrée du même utilisateur', () => {
  test('témoin — la première entrée lit la séance, la file et les paris depuis le disque', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    DANGEREUSES.forEach((l) => expect(b.lectures).toContain(l));
    expect(b.ctx.entreeFaitePour).toBe('u1');
  });

  // 30/12/2026 — le profil se demande AVANT l'historique, et rien ne l'attend.
  test('⚠️ DISCRIMINANT — la première entrée demande le profil avant de synchroniser, et ne l’attend pas', async () => {
    const b = bac(), ordre = [], sync = b.ctx.synchroniser;
    b.ctx.lirePremierProfil = () => { ordre.push('profil'); return new Promise(() => {}); };   // il ne répondra jamais
    b.ctx.synchroniser = () => { ordre.push('historique'); return sync(); };
    await b.entrer(b.session('u1'));
    expect(ordre).toEqual(['profil', 'historique']);
    expect(b.journal.vidanges).toBe(1);
  });

  test('⚠️ DISCRIMINANT — une seconde entrée du même compte ne relit RIEN de ce qui écrase la mémoire', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.lectures.length = 0;
    await b.entrer(b.session('u1', 'jeton-neuf'));
    DANGEREUSES.forEach((l) => expect(b.lectures).not.toContain(l));
    // Aucune lecture de la séance, de la file, des paris, ni de l'historique.
    expect(b.lectures.filter((l) => /^(tout|brouillon):|^attente$/.test(l))).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — la mémoire posée entre-temps n’est pas écrasée', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    // Ce que la séance a posé depuis : une série validée, un pari en file.
    b.ctx.seance = { id: 's1', exercices: [{ series: [{ id: 'x', validee_a: 'maintenant' }] }] };
    b.ctx.attente = [{ cle: 'predictions:p1' }];
    b.ctx.local.predictions = [{ id: 'p1' }];
    await b.entrer(b.session('u1'));
    expect(b.ctx.seance && b.ctx.seance.id).toBe('s1');
    expect(b.ctx.attente).toEqual([{ cle: 'predictions:p1' }]);
    expect(b.ctx.local.predictions).toEqual([{ id: 'p1' }]);
  });

  test('elle met la session à jour (le jeton), synchronise et vide la file', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    const avant = { syncs: b.journal.syncs, vidanges: b.journal.vidanges };
    const neuve = b.session('u1', 'jeton-neuf');
    await b.entrer(neuve);
    expect(b.ctx.sessionActive).toBe(neuve);
    expect(b.journal.syncs).toBe(avant.syncs + 1);
    expect(b.journal.vidanges).toBe(avant.vidanges + 1);
  });

  test('un écran en cours d’édition n’est pas redessiné par la ré-entrée', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.ctx.vues.seance = { hidden: false };
    const rendus = b.journal.rendus;
    await b.entrer(b.session('u1'));
    expect(b.journal.rendus).toBe(rendus);
  });

  // 23/12/2026 (revue des écrans, L30) — le nom d'une guilde tapé dans les premières secondes s'effaçait à la fin de la synchronisation.
  test('un champ où l’on écrit tient l’écran ; vide, ou une case cochée, non', async () => {
    const rejoue = async (actif) => {
      const b = bac();
      await b.entrer(b.session('u1'));
      b.ctx.doc.activeElement = actif;
      const rendus = b.journal.rendus;
      await b.entrer(b.session('u1'));
      return b.journal.rendus > rendus;
    };
    expect(await rejoue({ tagName: 'INPUT', type: 'text', value: 'Les Forgerons' })).toBe(false);
    expect(await rejoue({ tagName: 'TEXTAREA', value: 'Belle séance' })).toBe(false);
    expect(await rejoue({ tagName: 'INPUT', type: 'text', value: '' })).toBe(true);
    expect(await rejoue({ tagName: 'INPUT', type: 'checkbox', value: 'on' })).toBe(true);
  });

  test('⚠️ 71 — le récap de fin de séance ouvert n’est pas remplacé par la ré-entrée', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.ctx.vues.recap = { hidden: false };
    const rendus = b.journal.rendus;
    await b.entrer(b.session('u1'));
    expect(b.journal.rendus).toBe(rendus);
  });

  test('⚠️ 244 — la vue du groupe ouverte (sans route) n’est remplacée ni par la ré-entrée ni par la fin d’une entrée complète', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.ctx.vues.groupe = { hidden: false };
    const rendus = b.journal.rendus;
    await b.entrer(b.session('u1'));
    expect(b.journal.rendus).toBe(rendus);
    // Entrée complète (un autre compte ; ici sans séance en cache, son premier écran n'est pas un `rendreRoute`) :
    // la fin de la synchronisation ne repeint pas non plus.
    await b.entrer(b.session('u2'));
    expect(b.journal.rendus).toBe(rendus);
  });

  test('⚠️ 244 — le profil d’une personne, LU, n’est pas recréé par la fin d’une entrée ; pas encore lu, il est relu', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.ctx.vues.ami = { hidden: false };
    const rendus = b.journal.rendus;
    // En chargement (ou en erreur) : la fin de l'entrée le relit, comme avant.
    b.ctx.social.ami = { etat: 'charge', pseudo: 'joseph' };
    await b.entrer(b.session('u1'));
    expect(b.journal.rendus).toBe(rendus + 1);
    // Lu (« Se comparer » ouvert, une phrase de refus vue) : ni la ré-entrée ni la fin d'une entrée complète ne le recréent.
    b.ctx.social.ami = { etat: 'ok', pseudo: 'joseph', sous: 'exercice', compare: true };
    await b.entrer(b.session('u1'));
    await b.entrer(b.session('u2'));
    expect(b.journal.rendus).toBe(rendus + 1);
  });
});

describe('ce qui reste une entrée complète', () => {
  test('⚠️ DISCRIMINANT — un AUTRE compte relit tout', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.lectures.length = 0;
    await b.entrer(b.session('u2'));
    DANGEREUSES.forEach((l) => expect(b.lectures).toContain(l));
    expect(b.ctx.entreeFaitePour).toBe('u2');
  });

  test('après une sortie (déconnexion, jeton disparu), le même compte repart du disque', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    b.ctx.entreeFaitePour = null;   // ce que font `deconnecter` et le rappel sans session
    b.lectures.length = 0;
    await b.entrer(b.session('u1'));
    DANGEREUSES.forEach((l) => expect(b.lectures).toContain(l));
  });

  // P0 (28/11/2026) — par la seule fonction qui vide l'état du compte (« Quitter » et la session finie seule).
  test('`deconnecter` et le rappel sans session remettent bien la marque à zéro', () => {
    expect(extraire('deconnecter')).toMatch(/viderEtatDuCompte\('quitter', uid, null, portee, effacer\)/);
    expect(extraire('sessionTerminee')).toMatch(/viderEtatDuCompte\('session'\)/);
    expect(extraire('viderEtatDuCompte')).toMatch(/if \(pour === 'session' \|\| pour === 'quitter'\) \{[\s\S]*?entreeFaitePour = null/);
    // 70 — le rappel reçoit aussi l'événement (`PASSWORD_RECOVERY`).
    const rappel = APP.match(/Auth\.surChangement\(function \(session, evenement\) \{[\s\S]*?\n    \}\);/);
    expect(rappel && rappel[0]).toMatch(/if \(Auth\.sessionPersistee\(\)\) return;\s*sessionTerminee\(\);/);
  });

  test('deux entrées simultanées au démarrage partagent la même promesse (garde existante)', async () => {
    const b = bac();
    const p1 = b.entrer(b.session('u1'));
    const p2 = b.entrer(b.session('u1'));
    expect(p2).toBe(p1);
    await p1;
  });
});

// 24/12/2026 (R44-1) — l'app se rouvre, le jeton est refusé PENDANT que l'entrée lit le disque : cette entrée ne vaut plus rien.
describe('R44-1 — la session finit pendant une entrée', () => {
  // Ce que fait `viderEtatDuCompte('session')`.
  const finir = (b) => { b.ctx.finsDeSession++; b.ctx.sessionActive = null; b.ctx.entreeFaitePour = null; };

  test('⚠️ DISCRIMINANT — pendant les lectures du disque : l’entrée ne se dit pas faite, ne dessine rien, et le même compte qui revient entre vraiment', async () => {
    const b = bac();
    let lacher; b.ctx.reparerFileSchema = () => new Promise((r) => { lacher = r; });
    const p1 = b.entrer(b.session('u1'));
    while (!lacher) await new Promise((r) => setImmediate(r));
    finir(b);
    lacher(); await p1;
    expect([b.ctx.entreeFaitePour, b.ctx.sessionActive, b.journal.rendus, b.journal.syncs, b.journal.oublis]).toEqual([null, null, 0, 0, 1]);
    b.ctx.reparerFileSchema = () => Promise.resolve();
    b.lectures.length = 0;
    await b.entrer(b.session('u1', 'neuf'));
    DANGEREUSES.forEach((l) => expect(b.lectures).toContain(l));
    expect(b.ctx.entreeFaitePour).toBe('u1');
    expect(b.journal.rendus).toBeGreaterThan(0);
  });

  test('⚠️ DISCRIMINANT — le même compte se reconnecte AVANT la fin de l’entrée morte : il attend son tour, il n’est pas absorbé', async () => {
    const b = bac();
    let lacher; b.ctx.synchroniser = () => { b.journal.syncs++; return b.journal.syncs === 1 ? new Promise((r) => { lacher = r; }) : Promise.resolve(); };
    const p1 = b.entrer(b.session('u1'));
    while (!lacher) await new Promise((r) => setImmediate(r));
    finir(b);
    const neuve = b.session('u1', 'neuf');
    const p2 = b.entrer(neuve);
    expect(p2).not.toBe(p1);
    lacher(); await p1; await p2;
    expect(b.ctx.sessionActive).toBe(neuve);
    expect(b.ctx.entreeFaitePour).toBe('u1');
    expect([b.journal.syncs, b.journal.vidanges]).toEqual([2, 1]);   // l'entrée morte n'a rien envoyé
  });

  test('une ré-entrée dont la session finit ne redessine rien et n’envoie rien', async () => {
    const b = bac();
    await b.entrer(b.session('u1'));
    const avant = [b.journal.rendus, b.journal.vidanges];
    b.ctx.synchroniser = () => { finir(b); return Promise.resolve(); };
    await b.entrer(b.session('u1'));
    expect([b.journal.rendus, b.journal.vidanges]).toEqual(avant);
  });

  test('toute fin de session se compte, à un seul endroit', () => {
    expect(APP.match(/finsDeSession\+\+/g)).toHaveLength(1);
    expect(extraire('viderEtatDuCompte')).toMatch(/if \(pour === 'session' \|\| pour === 'quitter'\) \{[\s\S]*?finsDeSession\+\+/);
  });
});

// 244 (relecture) — la clé du banc `THApp.entreeEnCours` n'existe que sous la garde de développement : en production,
// la surface exposée de `THApp` ne change pas.
describe('244 — entreeEnCours, seulement sous la garde', () => {
  test('la seule pose de THApp.entreeEnCours est précédée de « if (garde.active) »', () => {
    const poses = APP.split('\n').filter((l) => /THApp\.entreeEnCours\s*=/.test(l));
    expect(poses).toHaveLength(1);
    expect(poses[0]).toMatch(/^\s*if \(garde\.active\) racine\.THApp\.entreeEnCours\s*=/);
  });
});
