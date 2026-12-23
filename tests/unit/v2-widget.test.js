/** @jest-environment node */
'use strict';
// WIDGET D'ÉCRAN D'ACCUEIL (17/12/2026, table `widget_apercu`) :
//   · le lien secret (jeton, empreinte = celle de la base, lien) ; · l'aperçu (faits, Voix, mesure, semaine allégée, limite) ;
//   · le pont `functions/api/widget.js` ; · le câblage (un seul coach, rien sans lien, un seul jeton jamais gardé).
const fs = require('fs');
const path = require('path');
const nodeCrypto = require('crypto');
require('../../v2/js/modele.js');
const Widget = require('../../v2/js/widget.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');

describe('le lien secret', () => {
  test('un jeton de 32 octets en base64url : 43 caractères sûrs pour une URL, jamais deux fois le même', () => {
    const a = Widget.jetonAleatoire(nodeCrypto.webcrypto), b = Widget.jetonAleatoire(nodeCrypto.webcrypto);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
  });
  test('l’empreinte est le SHA-256 hexadécimal du jeton en UTF-8, celui que `widget_lire` recalcule', async () => {
    const jeton = 'abcdefghijklmnopqrstuvwxyz0123456789_-AB';
    const attendu = nodeCrypto.createHash('sha256').update(jeton, 'utf8').digest('hex');
    expect(await Widget.empreinte(jeton, nodeCrypto.webcrypto.subtle)).toBe(attendu);
    expect(attendu).toMatch(/^[0-9a-f]{64}$/);   // le CHECK de la base
  });
  test('le lien vise le pont de la même origine', () => {
    expect(Widget.lien('https://sbd-hub.pages.dev/', 'a-b_c')).toBe('https://sbd-hub.pages.dev/api/widget?j=a-b_c');
  });
});

describe('l’âge de l’aperçu', () => {
  const t = new Date('2026-12-17T12:00:00Z');
  test('plus de 6 h : à réécrire ; moins : non ; sans date lisible : à réécrire', () => {
    expect(Widget.estPerime('2026-12-17T05:59:00Z', t)).toBe(true);
    expect(Widget.estPerime('2026-12-17T06:01:00Z', t)).toBe(false);
    expect(Widget.estPerime(null, t)).toBe(true);
  });
});

function ligne(i, type, charge, vise) { return { iSerie: i, type: type, role: type === 'travail' ? 'consigne' : 'hors', charge: charge, vise: vise, validee: false }; }
const PLAN = { exercices: [
  { iExo: 0, slug: 'squat', mesure: 'charge_reps', lignes: [ligne(0, 'chauffe', 60, 5), ligne(1, 'travail', 130, 4), ligne(2, 'travail', 130, 4), ligne(3, 'recul', 110, 6)] },
  { iExo: 1, slug: 'pompes', mesure: 'reps', lignes: [ligne(0, 'travail', null, 12), ligne(1, 'travail', null, 12)] },
  { iExo: 2, slug: 'planche', mesure: 'temps', lignes: [ligne(0, 'travail', null, 45)] },
  { iExo: 3, slug: 'rowing', mesure: 'charge_reps', lignes: [ligne(0, 'travail', null, 8)] },
  { iExo: 4, slug: 'vide', mesure: 'charge_reps', lignes: [ligne(0, 'chauffe', 20, 10)] }
] };
const NOMS = { squat: 'Squat', pompes: 'Pompes', planche: 'Planche', rowing: 'Rowing', vide: 'Vide' };
const base = (plus) => Object.assign({ routine: { nom: 'Force A' }, plan: PLAN, retirees: [], nomDe: (s) => NOMS[s], equipementDe: (s) => (s === 'squat' ? 'barre' : null),
  semaine: { faits: ['2026-12-14'], prevus: [1, 3, 5] } }, plus || {});

describe('l’aperçu', () => {
  test('la routine, le premier exercice (charge × reps, séries) et un résumé par exercice, dits par les formateurs de la Voix', () => {
    const a = Widget.apercu(base());
    expect(a.routine).toBe('Force A');
    expect(a.nbExercices).toBe(4);   // l’exercice qui n’a que des chauffes n’est pas une séance à faire
    expect(a.premier).toEqual({ nom: 'Squat', slug: 'squat', equipement: 'barre', dit: Modele().formatMesure({ charge_kg: 130, reps: 4 }), seriesDites: '3 séries', charge_kg: 130, reps: 4, series: 3 });
    expect(a.exercices[0].resume).toBe(Modele().formatMesure({ charge_kg: 130, reps: 4 }) + ' \u00b7 3 séries');
    expect(a.exercices[0].resume).toMatch(/^130\u00a0kg.*4 · 3 séries$/);
  });
  test('rien en dur : la mesure décide — reps seules, charge inconnue du coach, durée', () => {
    const a = Widget.apercu(base());
    expect(a.exercices[1].resume).toBe('12 reps \u00b7 2 séries');   // des pompes : pas de kg
    expect(a.exercices[2].resume).toBe('1 série');                   // un gainage : le coach ne suit pas, aucun chiffre inventé
    expect(a.exercices[3].resume).toBe('8 reps \u00b7 1 série');     // charge pas encore trouvée : jamais « 0 kg × 8 »
    const p = Widget.apercu(base({ plan: { exercices: [PLAN.exercices[2]] } })).premier;
    expect(p).toEqual({ nom: 'Planche', slug: 'planche', equipement: null, dit: null, seriesDites: '1 série', charge_kg: null, reps: null, series: 1 });
  });
  test('une semaine allégée retire des lignes à l’ouverture : l’aperçu ne les compte pas', () => {
    const a = Widget.apercu(base({ retirees: [{ iExo: 0, iSerie: 3 }, { iExo: 0, iSerie: 2 }] }));
    expect(a.premier.series).toBe(1);
    expect(a.exercices[0].resume).toMatch(/· 1 série$/);
  });
  test('la semaine : des jours faits (dates) et des jours prévus (noms), jamais un compte d’absences', () => {
    const a = Widget.apercu(base());
    expect(a.semaine).toEqual({ faits: ['2026-12-14'], prevus: ['lundi', 'mercredi', 'vendredi'] });
    expect(JSON.stringify(a)).not.toMatch(/manqu|absen|retard/i);
  });
  test('sans séance à proposer, la semaine seule : aucune séance inventée', () => {
    expect(Widget.apercu({ semaine: { faits: [], prevus: [] } })).toEqual({ semaine: { faits: [], prevus: [] } });
  });
  test('la limite de la base (8000 caractères) tient : la liste se raccourcit par la fin, le reste reste', () => {
    const gros = { exercices: Array.from({ length: 400 }, (_, i) => ({ iExo: i, slug: 'x' + i, mesure: 'charge_reps', lignes: [ligne(0, 'travail', 100, 5)] })) };
    const a = Widget.apercu(base({ plan: gros, nomDe: (s) => 'Un exercice au nom assez long ' + s }));
    expect(JSON.stringify(a).length).toBeLessThanOrEqual(Widget.LIMITE);
    expect(a.premier.nom).toMatch(/x0$/);
    expect(a.exercices.length).toBeGreaterThan(1);
  });
});
function Modele() { return global.THModele || require('../../v2/js/modele.js'); }

describe('le pont /api/widget', () => {
  let pont, fetchAvant;
  beforeAll(async () => { pont = await import('../../functions/api/widget.js').catch(() => require('../../functions/api/widget.js')); });
  beforeEach(() => { fetchAvant = global.fetch; });
  afterEach(() => { global.fetch = fetchAvant; });
  const demande = (j) => ({ request: { url: 'https://sbd-hub.pages.dev/api/widget' + (j === undefined ? '' : '?j=' + j) }, env: {} });
  const JETON = 'a'.repeat(43);

  test('un jeton absent, trop court ou trop long : 404 sans appeler la base', async () => {
    global.fetch = jest.fn();
    for (const j of [undefined, 'court', 'x'.repeat(201)]) expect((await pont.onRequestGet(demande(j))).status).toBe(404);
    expect(global.fetch).not.toHaveBeenCalled();
  });
  test('un jeton connu : l’aperçu en JSON, no-store ; l’appel est `widget_lire` avec la clé publique, sans autre table', async () => {
    const apercu = { routine: 'Force A', maj: '2026-12-17T10:00:00Z' };
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => apercu }));
    const r = await pont.onRequestGet(demande(JETON));
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    expect(await r.json()).toEqual(apercu);
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://swwygywahfdenyzotrce.supabase.co/rest/v1/rpc/widget_lire');
    expect(JSON.parse(opts.body)).toEqual({ p_jeton: JETON });
    expect(url).not.toContain(JETON);   // le jeton ne voyage que dans le corps, jamais dans une URL qu'un journal garderait
  });
  test('un jeton inconnu (la fonction rend NULL) : 404', async () => {
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => null }));
    expect((await pont.onRequestGet(demande(JETON))).status).toBe(404);
  });
  test('la base en panne : 502, jamais un faux aperçu', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    expect((await pont.onRequestGet(demande(JETON))).status).toBe(502);
    global.fetch = jest.fn(async () => { throw new Error('réseau'); });
    expect((await pont.onRequestGet(demande(JETON))).status).toBe(502);
  });
  test('les variables d’environnement l’emportent sur les valeurs par défaut', async () => {
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({}) }));
    await pont.onRequestGet({ request: demande(JETON).request, env: { SUPABASE_URL: 'https://autre.exemple/', SUPABASE_CLE_PUBLIQUE: 'cle-x' } });
    const [url, opts] = global.fetch.mock.calls[0];
    expect(url).toBe('https://autre.exemple/rest/v1/rpc/widget_lire');
    expect(opts.headers.apikey).toBe('cle-x');
  });
  test('les valeurs par défaut sont celles, publiques, de l’app (config.js) : jamais deux copies qui divergent', () => {
    const cfg = lire('v2/js/config.js'), src = lire('functions/api/widget.js');
    expect(src).toContain("'" + /URL: '([^']+)'/.exec(cfg)[1] + "'");
    expect(src).toContain("'" + /CLE_PUBLISHABLE: '([^']+)'/.exec(cfg)[1] + "'");
  });
  test('une autre méthode est refusée ; le jeton n’est jamais écrit dans un journal', async () => {
    expect((await pont.onRequest()).status).toBe(405);
    expect(lire('functions/api/widget.js')).not.toMatch(/console\./);
  });
});

describe('le câblage', () => {
  const app = lire('v2/js/app.js'), don = lire('v2/js/donnees.js'), wid = lire('v2/js/widget.js');
  test('le jeton n’est jamais écrit : seule l’empreinte part en base, et le lien ne survit pas à la feuille', () => {
    expect(don).toMatch(/upsert\(\{ user_id: userId, jeton_hash: jetonHash/);
    expect(don).not.toMatch(/jeton:/);
    expect(app).toMatch(/ouvrirFeuilleProfil\(function \(\) \{ etatWidget\.lien = null; etatWidget\.versAndroid = null; \}\)/);
    expect(app).not.toMatch(/localStorage[^\n]*lien/i);
  });
  test('un seul coach : l’aperçu est le plan de `planDeSeance` dans l’état isolé, sur la séance que la carte « Prochaine séance » propose', () => {
    expect(/function calculerLApercuDuWidget\(\)[\s\S]*?\n  \}\n/.exec(app)[0]).toMatch(/laSeanceDAujourdhui\(\)/);
    const f = /function apercuDeLaRoutine\(routine\)[\s\S]*?\n  \}\n/.exec(app)[0];
    expect(f).toMatch(/avecEtatDeRejeu\(/);
    expect(f).toMatch(/Plan\.planDeSeance\(entreesDuPlan\(\)\)/);
    expect(f).toMatch(/Plan\.lignesARetirer\(plan\)/);
  });
  test('sans lien, rien n’est écrit ; à la fin d’une séance toujours, à l’ouverture au-delà de 6 h', () => {
    const f = /async function publierLApercuDuWidget[\s\S]*?\n  \}\n/.exec(app)[0];
    expect(f.indexOf('etat.existe')).toBeGreaterThan(-1);
    expect(f.indexOf('if (!etat.existe) return false')).toBeLessThan(f.indexOf('ecrireApercuDuWidget'));
    expect(app).toMatch(/publierLApercuDuWidget\(false\)/);
    expect(app).toMatch(/publierLApercuDuWidget\(true\)/);
    expect(don).toMatch(/\.update\(\{ payload: payload \|\| \{\}, maj: new Date\(\)\.toISOString\(\) \}\)\.eq\('user_id', userId\)/);   // un update : sans ligne, aucune ligne n'est créée
  });
  test('APP4-5 : des routines pas encore lues ne font jamais un aperçu « sans séance » ; restées inconnues, rien n’est écrit', async () => {
    const corps = /async function routinesDuWidgetLues\(\)[\s\S]*?\n  \}\n\n  \/\/ Écrit[\s\S]*?async function publierLApercuDuWidget[\s\S]*?\n  \}\n/.exec(app)[0];
    const essai = async (apresLecture) => {
      const ecrits = [];
      const f = new Function('etatRoutines', 'chargerRoutines', 'userId', 'profil', 'Donnees', 'etatWidget', 'Widget', 'calculerLApercuDuWidget',
        corps + 'return publierLApercuDuWidget;');
      const etat = { code: 'jamais' };
      const publier = f(etat, async () => { etat.code = apresLecture; }, () => 'moi', {}, { etatDuWidget: async () => ({ existe: true, maj: null }),
        ecrireApercuDuWidget: async () => { ecrits.push(etat.code); } }, {}, Widget, () => ({}));
      return { rendu: await publier(true), ecrits: ecrits };
    };
    expect(await essai('ok')).toEqual({ rendu: true, ecrits: ['ok'] });
    expect(await essai('echec')).toEqual({ rendu: false, ecrits: [] });
    expect(/async function creerLeLienDuWidget[\s\S]*?\n  \}\n/.exec(app)[0]).toMatch(/routinesDuWidgetLues\(\)/);
  });
  test('l’app Android reçoit le lien par une adresse que seul son paquet ouvre, et l’enveloppe annoncée porte le widget', () => {
    expect(Widget.versAndroid('a-b_c')).toBe('intent://widget?j=a-b_c#Intent;scheme=trainbase;package=app.trainbase;end');
    const annonce = Number(/ENVELOPPE = "(\d+)"/.exec(lire('android/app/src/main/java/app/trainbase/LauncherActivity.java'))[1]);
    expect(annonce).toBeGreaterThanOrEqual(Widget.ENVELOPPE);
    const manifeste = lire('android/app/src/main/AndroidManifest.xml');
    expect(manifeste).toMatch(/android:scheme="trainbase" android:host="widget"/);
    expect(manifeste).toMatch(/android:allowBackup="false"/);
  });
  test('le widget lit les mêmes noms de champs et de jours que l’app écrit', () => {
    const java = lire('android/app/src/main/java/app/trainbase/Apercu.java');
    const a = Widget.ajuster(Widget.apercu(base()), [{ le: '2026-12-18' }]);
    ['routine', 'premier', 'exercices', 'nbExercices', 'semaine', 'suite'].forEach((k) => { expect(a).toHaveProperty(k); expect(java).toContain('"' + k + '"'); });
    ['nom', 'slug', 'equipement', 'dit', 'seriesDites'].forEach((k) => { expect(a.premier).toHaveProperty(k); expect(java).toContain('"' + k + '"'); });
    expect(/JOURS = \{([^}]*)\}/.exec(java)[1].replace(/["\s]/g, '').split(',')).toEqual(Modele().JOURS_DEPUIS_LUNDI.slice(0, 7));
  });
  test('trop long : ce sont les listes des jours qui viennent qui se raccourcissent d’abord', () => {
    const liste = (n) => Array.from({ length: n }, (_, i) => ({ nom: 'Un exercice au nom assez long ' + i, resume: '100 kg' }));
    const a = Widget.ajuster({ routine: 'A', exercices: liste(20), semaine: { faits: [], prevus: [] } }, [{ le: '2026-12-18', routine: 'B', exercices: liste(200) }]);
    expect(JSON.stringify(a).length).toBeLessThanOrEqual(Widget.LIMITE);
    expect(a.exercices).toHaveLength(20);
    expect(a.suite[0].exercices.length).toBeGreaterThan(1);
  });
  test('le module est chargé et mis en cache comme les autres', () => {
    expect(lire('v2/index.html')).toContain('<script defer src="/js/widget.js"></script>');
    expect(lire('v2/service-worker.js')).toContain("'./js/widget.js'");
  });
  test('aucun nombre, aucun mot de séance écrit à la main dans le module', () => {
    expect(wid).not.toMatch(/'\s*kg\b|"\s*kg\b/);
  });
});
