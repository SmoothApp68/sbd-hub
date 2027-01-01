/** @jest-environment jsdom */
//
// 29/12/2026 — LE COMPTE EST TOUJOURS LE MÊME (.claude/rules/le-compte-est-toujours-le-meme.md). Une réponse, une photo réduite, une demande qui attend
// restent à la personne qui les a demandées. Les vraies fonctions d'app.js, exécutées ; le compte change pendant l'attente.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const APP = lire('app.js');
require('../../v2/js/attente.js');
const Quitter = require('../../v2/js/quitter.js');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[^\\n]*}$', 'm')) ||
    APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('fonction absente : ' + nom);
  return m[0];
}
function bac(etat, noms) {
  const base = Object.assign({ console: { warn() {}, log() {}, error() {} }, JSON, Object, Array, Promise, Date, Math, String, Error, setTimeout,
    texteErreur: String, generation: 1, userId: () => 'A' }, etat);
  const bouchon = () => new Proxy(function () { return Promise.resolve(); }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : bouchon()) });
  const ctx = vm.createContext(new Proxy(base, { has: () => true,
    get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' || k === 'undefined' ? undefined : bouchon()) }));
  ['generationValide', 'compteDuMoment'].concat(noms).forEach((n) => vm.runInContext(extraire(n), ctx));
  return { base, jouer: (code) => vm.runInContext(code, ctx) };
}
const promesse = () => { let ok, non; const p = new Promise((a, b) => { ok = a; non = b; }); return { p, ok, non }; };
const souffler = () => new Promise((r) => setTimeout(r, 5));

describe('quitter : une routine modifiée se garde et se dit', () => {
  const Routines = { brouillonsASignaler: (l) => (l && l.liste) || [] };
  test('⚠️ le brouillon et la demande en attente restent avec le compte ; un brouillon vide ne reste pas', () => {
    const b = bac({ Routines, CLE_BROUILLON: 'routine', CLE_CREATION: 'programme', CLE_APPAREILS_A_RETIRER: 'app', CLE_PROFIL_ENVOI: 'p', CLE_PROFIL: 'q', CLE_FILE_GROUPE: 'g',
      CLE_CONNUES: 'c', CLE_CONSIGNES: 'k', CLE_PAGE_DE_FIN: 'f', Profil: { lireEnAttente: () => null }, Social: { fileDeMessages: () => [] },
      Seance: { TERMINEE: 'terminee' } }, ['gardesDuCompte', 'preparerGardesDuCompte']);
    const cles = JSON.parse(b.jouer('JSON.stringify(gardesDuCompte())')).map((x) => x.magasin + ':' + x.cle);
    expect(cles).toEqual(expect.arrayContaining(['brouillon:routine', 'meta:app']));
    b.base.__v = { 'brouillon:routine': { liste: ['r1'] }, 'meta:app': { le: 'x' } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject(b.base.__v);
    b.base.__v = { 'brouillon:routine': { liste: [] } };
    expect(b.jouer('preparerGardesDuCompte(__v)')['brouillon:routine']).toBe(null);
  });
  test('⚠️ la fenêtre le dit, seule ou avec une séance', () => {
    const vue = (tel, file) => Quitter.fenetreDeSortie(file || [], false, 0, 0, tel);
    expect(vue({ routines: 1 })).toMatchObject({ titre: 'Une routine modifiée, pas encore enregistrée.',
      aide: 'Gardée ici, tu la retrouveras à ta prochaine connexion sur ce téléphone.' });
    expect(vue({ routines: 2 }).titre).toBe('2 routines modifiées, pas encore enregistrées.');
    expect(vue({ routines: 1 }, [{ table: 'sessions', id: 's' }]).aussi).toEqual(['Et une routine modifiée, pas encore enregistrée.']);
    expect(vue({ routines: 0 })).toBe(null);
  });
  test('⚠️ « Quitter » la compte', async () => {
    const j = [];
    expect(await Quitter.quitter({ file: () => [], enLigne: () => false, routines: () => 1, fenetre: async (v) => { j.push(v.titre); return 'rester'; },
      deconnecter: async () => { j.push('quitte'); } })).toBe('reste');
    expect(j).toEqual(['Une routine modifiée, pas encore enregistrée.']);
  });
});

describe('une réponse arrivée après un changement de compte ne s’écrit pas', () => {
  test('⚠️ l’activité : ni l’écran, ni le point ; et la lecture la plus récente gagne', async () => {
    const lues = [], points = [];
    const b = bac({ activite: null, Social: { lignesDActivite: (l) => ({ lignes: l, nonLues: l.length }) }, majPointActivite: (n) => points.push(n),
      Donnees: { socialActivite: () => { const x = promesse(); lues.push(x); return x.p; } } }, ['rendreActivite', 'lireLePointDActivite']);
    const un = b.jouer('rendreActivite()'), point = b.jouer('lireLePointDActivite()');
    b.base.activite = null; b.base.generation++;
    lues[0].ok(['a']); lues[1].ok(['a']); await un; await point;
    expect([b.base.activite, points]).toEqual([null, []]);
    const vieux = b.jouer('rendreActivite()'), neuf = b.jouer('rendreActivite()');
    lues[3].ok(['neuf']); await neuf; lues[2].ok(['vieux', 'v']); await vieux;
    expect([b.base.activite.lignes, points]).toEqual([['neuf'], [1]]);
  });
  test('⚠️ les liens : rien n’est posé', async () => {
    const x = promesse();
    const b = bac({ social: { horloge: 1 }, Donnees: { socialLiens: () => x.p }, recalculerLiens() {} }, ['chargerLiens']);
    const p = b.jouer('chargerLiens()');
    b.base.generation++; b.base.social = { horloge: 0 };
    x.ok(['ami']);
    expect(await p).toBe(null);
    expect(b.base.social).toEqual({ horloge: 0 });
  });
  test('⚠️ une photo réduite pendant le changement n’ouvre rien', async () => {
    const x = promesse(), j = [];
    const b = bac({ etatPhotos: { erreur: '' }, feuilleProfil: null, Photos: () => ({ reduire: () => x.p }), racine: { URL: { createObjectURL: () => 'u' } },
      ouvrirFeuilleProfil: () => j.push('feuille'), rendrePhotosCarnet: () => j.push('rendu') }, ['ajouterUnePhoto']);
    const p = b.jouer('ajouterUnePhoto({})');
    b.base.generation++; x.ok({ blob: 1 }); await p;
    expect([j, b.base.feuilleProfil]).toEqual([[], null]);
    await b.jouer('ajouterUnePhoto({})');
    expect(j).toEqual(['feuille']);
  });
  test('⚠️ le widget : le lien et l’aperçu restent à qui les a demandés', async () => {
    const pret = promesse(), etat = promesse(), j = [];
    const b = bac({ profil: {}, etatWidget: {}, window: { crypto: {}, location: { origin: 'o' } }, routinesDuWidgetLues: () => pret.p,
      calculerLApercuDuWidget: () => 'apercu', repeindreLeWidget() {}, widgetDansLApp: () => false,
      Widget: { jetonAleatoire: () => 'j', empreinte: async () => 'e', lien: () => 'lien', estPerime: () => true },
      Donnees: { etatDuWidget: () => etat.p, poserLienDuWidget: async () => j.push('lien'), ecrireApercuDuWidget: async () => j.push('apercu') } },
    ['creerLeLienDuWidget', 'publierLApercuDuWidget']);
    const neuf = {}, a = b.jouer('creerLeLienDuWidget()'), c = b.jouer('publierLApercuDuWidget()');
    b.base.etatWidget = neuf; pret.ok(true); etat.ok({ existe: true });
    await a; await c;
    expect([j, neuf]).toEqual([[], {}]);
    await b.jouer('creerLeLienDuWidget()');
    expect([j, neuf.lien]).toEqual([['lien'], 'lien']);
  });
  test('⚠️ une séance demandée avant le changement ne commence pas après', async () => {
    const x = promesse(), j = [];
    const b = bac({ sessionActive: {}, horsLigne: () => false, DELAI_AVANT_COMMENCER: 1000, seancesDeLAppareil: () => [], seancesEtrangeres: () => [],
      lireActivite: async () => [], Donnees: { seancesEnCours: () => x.p }, partir: () => j.push('part') }, ['demanderPuisCommencer']);
    const p = b.jouer('demanderPuisCommencer(partir)');
    b.base.generation++; x.ok([]); await p;
    expect(j).toEqual([]);
    await b.jouer('demanderPuisCommencer(partir)');
    expect(j).toEqual(['part']);
  });
});

describe('toutes les fenêtres suivent le compte du téléphone', () => {
  const jouer = (la) => {
    const j = [];
    const b = bac({ sessionActive: { u: 'A' }, idDeSession: (s) => (s ? s.u : null), sessionTerminee: () => j.push('fin'), entrer: (s) => j.push('entre ' + s),
      Auth: { compteDuTelephone: () => la, sessionPersistee: () => 'B' } }, ['suivreLaSessionDuTelephone']);
    return [b.jouer('suivreLaSessionDuTelephone()'), j];
  };
  test('⚠️ plus de compte : elle sort ; un autre : elle le suit ; le même ou illisible : rien', () => {
    expect(jouer(null)).toEqual([true, ['fin']]);
    expect(jouer('B')).toEqual([true, ['fin', 'entre B']]);
    expect(jouer('A')).toEqual([false, []]);
    expect(jouer(undefined)).toEqual([false, []]);
  });
  test('⚠️ relu au retour devant l’écran AVANT de regarder le réseau, et quand le stockage change', () => {
    expect(APP).toMatch(/visibilityState !== 'visible'\) return;\s*if \(suivreLaSessionDuTelephone\(\)\) return;[\s\S]{0,60}if \(horsLigne\(\)\) return;/);
    expect(APP).toMatch(/addEventListener\('storage', function \(e\) \{ if \(!e\.key \|\| Auth\.estCleDeSession\(e\.key\)\) suivreLaSessionDuTelephone\(\)/);
  });
  test('⚠️ `compteDuTelephone` : absent, abîmé et présent ne se confondent pas', () => {
    require('../../v2/js/auth.js');
    const Auth = window.THAuth, avant = globalThis.THClient;
    const cible = typeof window !== 'undefined' ? window : globalThis;
    cible.THClient = globalThis.THClient = Object.assign({}, avant, { CLE_AUTH: 'essai-auth' });
    try {
      localStorage.removeItem('essai-auth'); expect(Auth.compteDuTelephone()).toBe(null);
      localStorage.setItem('essai-auth', '{abîmé'); expect(Auth.compteDuTelephone()).toBe(undefined);
      localStorage.setItem('essai-auth', JSON.stringify({ access_token: 'x', refresh_token: 'y', user: { id: 'A' } })); expect(Auth.compteDuTelephone()).toBe('A');
    } finally { localStorage.removeItem('essai-auth'); cible.THClient = globalThis.THClient = avant; }
  });
});

describe('le retrait des autres appareils va au bout', () => {
  const noms = ['demanderLeRetraitDesAutresAppareils', 'retirerMesAutresAppareils', 'lireLesAppareilsARetirer', 'noteDuMotDePasse', 'noterLeRetrait'];
  const monter = (envoi) => {
    const meta = {}, appels = [];
    const b = bac({ appareilsARetirer: null, retraitEnCours: false, CLE_APPAREILS_A_RETIRER: 'k', accorderLesNotifications: () => {}, PHRASE_APPAREILS_A_RETIRER: 'pas encore', PHRASE_APPAREILS_SANS_NOTE: 'garde ouverte', notifsOuvertes: () => true,
      Push: { abonnementActuel: async () => ({ endpoint: 'ici' }) }, envPush: () => ({}), Cache: { ecrireMeta: async (k, v) => { meta[k] = v; }, lireMeta: async (k) => meta[k] },
      Donnees: { quitterMesAutresAppareilsPush: (...a) => { appels.push(a); return envoi(appels.length); } } }, noms);
    return { b, meta, appels };
  };
  test('⚠️ un échec se dit, reste noté, et l’essai suivant épargne un appareil rallumé depuis', async () => {
    const { b, meta, appels } = monter(async (n) => { if (n === 1) throw new Error('réseau'); });
    await b.jouer('demanderLeRetraitDesAutresAppareils()');
    expect(b.jouer('noteDuMotDePasse()').texte).toBe('pas encore');
    const le = meta.k.le;
    expect(typeof le).toBe('string');
    b.base.appareilsARetirer = null;   // l'app se rouvre
    await b.jouer('lireLesAppareilsARetirer()'); await b.jouer('retirerMesAutresAppareils()');
    expect(appels).toEqual([['A', 'ici', null], ['A', 'ici', le]]);
    expect([meta.k, b.base.appareilsARetirer, b.jouer('noteDuMotDePasse()').texte]).toEqual([null, null, 'Mot de passe changé.']);
  });
  test('⚠️ le téléphone refuse de la noter : l’écran ne promet pas plus, et la note se repose au prochain essai', async () => {
    const { b, meta } = monter(async () => { throw new Error('réseau'); });
    const ecrire = b.base.Cache.ecrireMeta; b.base.Cache.ecrireMeta = async () => { throw new Error('LECTEUR'); };
    await b.jouer('demanderLeRetraitDesAutresAppareils()');
    expect(b.jouer('noteDuMotDePasse()').texte).toBe('garde ouverte');
    b.base.Cache.ecrireMeta = ecrire; await b.jouer('retirerMesAutresAppareils()');
    expect([b.jouer('noteDuMotDePasse()').texte, typeof meta.k.le]).toEqual(['pas encore', 'string']);
  });
  test('⚠️ la demande d’un compte ne part pas pour un autre', async () => {
    const x = promesse(), { b, appels } = monter(async () => {});
    b.base.Push = { abonnementActuel: () => x.p };
    const p = b.jouer('demanderLeRetraitDesAutresAppareils()');
    await souffler(); b.base.generation++; b.base.appareilsARetirer = null; x.ok(null); await p;
    expect(appels).toEqual([]);
  });
});

// ── La garde : une fonction neuve qui attend la base dit comment elle reconnaît son compte, ou pourquoi elle n'en a pas besoin. ──
describe('aucune attente sans garde', () => {
  const RAISONS = {
    executerGesteSocial: 'exécute UN geste de la file ; la vidange vérifie la génération autour',
    envoyerPrediction: 'exécute UNE écriture de la file ; rien n’est posé en mémoire',
    publierScoresGuildeDeLaFile: 'compare `d.moi` au compte présent avant chaque écriture',
    refermerSeancesSauf: 'n’écrit que des séances que la base vient de rendre, sous leur identifiant',
    reprendreLesReductions: 'chaque média porte son `user_id`, relu par `mediaGarde`',
    medaillesDe: 'rend une valeur à son appelant, qui garde', lireActivite: 'rend une valeur', lireObjectifs: 'rend une valeur', sonderPseudo: 'rend une valeur',
    lireLesPhotos: 'rend une valeur', surLaBasePhotos: 'ouvre la base du compte présent à l’appel', jetonCaptcha: 'avant toute session',
    metadonneesDuCompte: 'rend une valeur', rejouerSeance: 'page de diagnostic : rend un texte',
    soumettreEntree: 'avant toute session', soumettreCode: 'avant toute session', renvoyerLeCode: 'avant toute session', demanderReinitialisation: 'avant toute session',
    rendreInvitation: 'page publique d’un lien', rendreFil: 'compare l’objet du fil', supprimerCompte: 'compare le compte présent',
    retirerLeLienDuWidget: 'compare `etatWidget`', annulerLeDernierLien: 'compare le compte présent',
    ouvrirVideoDuFil: 'une feuille fermée avec le compte', supprimerPhotoDuFil: 'une feuille fermée avec le compte',
    ouvrirFeuilleMesMedias: 'une feuille fermée avec le compte', ouvrirRecapGroupe: 'écrit dans SA vue (`v`), fermée avec le compte',
    chercherAmis: 'compare le texte cherché, vidé avec le compte', poserLesSalles: 'l’annuaire public', retirerMaSalle: 'une feuille fermée avec le compte'
  };
  const GARDE = /generation|compteDuMoment|encoreLui|!== ici|ici !==|=== ici|finsDeSession|jeton !==|!== enCours|social\.ami !== a|comm === c|social\.guilde !== g/;
  const ATTEND = /await (Donnees|Push|Auth)\.|Donnees\.\w+\([^\n]*\)\.then|\.reduire\(|surLaBasePhotos/;
  const sans = [];
  APP.split(/\n(?=  (?:async )?function \w+)/).slice(1).forEach((f) => {
    const nom = f.match(/^ {2}(?:async )?function (\w+)/)[1], tete = f.split('\n')[0], fin = f.indexOf('\n  }\n');
    const corps = /}$/.test(tete) || fin < 0 ? tete : f.slice(0, fin);
    if (ATTEND.test(corps) && !GARDE.test(corps)) sans.push(nom);
  });
  test('⚠️ chaque fonction sans garde est inscrite avec sa raison', () => { expect(sans.filter((n) => !RAISONS[n])).toEqual([]); });
  test('une raison sans fonction se retire', () => { expect(Object.keys(RAISONS).filter((n) => !sans.includes(n))).toEqual([]); });
});
