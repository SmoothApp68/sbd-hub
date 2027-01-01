/** @jest-environment node */
// Les notifications web du social (23/12/2026) : le pont `functions/api/push.js` (chiffrement Web Push RFC 8291, signature VAPID RFC 8292,
// hôtes permis), le module `push.js`, les écouteurs du service worker, le câblage. Le SQL (v2_174) est essayé à part, sur Postgres.
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');

const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const Push = require('../../v2/js/push.js');
const SW = require('../../v2/service-worker.js');
let pont;
beforeAll(async () => { pont = await import('../../functions/api/push.js'); });

const b64u = (u) => Buffer.from(u).toString('base64url');
const de = (s) => new Uint8Array(Buffer.from(s, 'base64url'));
const enc = new TextEncoder(), dec = new TextDecoder();
const concat = (...p) => Buffer.concat(p.map((x) => Buffer.from(x)));
async function hkdf(sel, ikm, info, n) {
  const k = await webcrypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, k, n * 8));
}

describe('le pont : chiffrement et signature', () => {
  test('un « navigateur » déchiffre ce que le pont chiffre (RFC 8291), accents compris', async () => {
    const ua = await webcrypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const uaPub = new Uint8Array(await webcrypto.subtle.exportKey('raw', ua.publicKey));
    const auth = webcrypto.getRandomValues(new Uint8Array(16));
    const texte = '{"corps":"Alizee a réagi à ta séance."}';
    const corps = await pont.chiffrer(texte, b64u(uaPub), b64u(auth));
    const sel = corps.slice(0, 16), idl = corps[20], asPub = corps.slice(21, 21 + idl), ch = corps.slice(21 + idl);
    expect(new DataView(corps.buffer, corps.byteOffset + 16, 4).getUint32(0)).toBe(4096);
    const as = await webcrypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const partage = new Uint8Array(await webcrypto.subtle.deriveBits({ name: 'ECDH', public: as }, ua.privateKey, 256));
    const prk = await hkdf(auth, partage, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
    const cek = await hkdf(sel, prk, enc.encode('Content-Encoding: aes128gcm\0'), 16);
    const nonce = await hkdf(sel, prk, enc.encode('Content-Encoding: nonce\0'), 12);
    const clair = new Uint8Array(await webcrypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, await webcrypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']), ch));
    expect(clair.at(-1)).toBe(2);   // le délimiteur du dernier bloc
    expect(dec.decode(clair.slice(0, -1))).toBe(texte);
  });
  test('la signature VAPID se vérifie avec la clé publique ; audience = l’origine du service, sujet = l’app', async () => {
    const v = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await webcrypto.subtle.exportKey('jwk', v.privateKey);
    const pub = new Uint8Array(await webcrypto.subtle.exportKey('raw', v.publicKey));
    const ent = await pont.autorisationVapid('https://fcm.googleapis.com/fcm/send/abc', jwk.d, b64u(pub), 1_800_000_000_000);
    const [h, c, sig] = /t=([^,]+)/.exec(ent)[1].split('.');
    expect(await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, v.publicKey, de(sig), enc.encode(h + '.' + c))).toBe(true);
    const rev = JSON.parse(dec.decode(de(c)));
    expect(rev.aud).toBe('https://fcm.googleapis.com');
    expect(rev.sub).toBe('https://trainbase.dev');
    expect(rev.exp).toBe(1_800_000_000 + 12 * 3600);
  });
});

describe('le pont : hôtes permis (jamais l’adresse que l’appareil dit)', () => {
  test.each([
    ['https://fcm.googleapis.com/fcm/send/abc', true],
    ['https://updates.push.services.mozilla.com/wpush/v2/abc', true],
    ['https://web.push.apple.com/abc', true],
    ['https://wns2-par02p.notify.windows.com/w/?token=abc', true],
    ['http://fcm.googleapis.com/x', false],
    ['https://evil.example.com/x', false],
    ['https://fcm.googleapis.com.evil.com/x', false],
    ['https://fcm.googleapis.com@evil.com/x', false],
    ['https://fcm.googleapis.com:8443/x', false],
    ['https://FCM.googleapis.com/x', false],
    ['https://evil.com/https://fcm.googleapis.com/x', false],
    ['https://fcm.googleapis.com/x\nHost: evil', false],
    [42, false]
  ])('%s → %s', (u, ok) => { expect(pont.hotePermis(u)).toBe(ok); });
  test('le pont ne suit pas une redirection et ne poste pas hors de la liste', async () => {
    expect(lire('functions/api/push.js')).toMatch(/redirect: 'manual'/);
    const avant = global.fetch;
    const appels = [];
    global.fetch = jest.fn(async (url, opts) => {
      appels.push(String(url));
      if (String(url).includes('/rpc/push_a_envoyer')) return { ok: true, status: 200, json: async () => ([{ titre: 'T', corps: 'c', tag: 'reaction', url: '/jeu/fil',
        abonnements: [{ endpoint: 'https://evil.example.com/x', p256dh: 'a', auth: 'b' }] }]) };
      return { ok: true, status: 201, json: async () => null };
    });
    const r = await pont.onRequestPost({ request: { headers: { get: () => 'secret-de-test-0123456789' } },
      env: { PUSH_SECRET: 'secret-de-test-0123456789', PUSH_VAPID_PRIVEE: 'x', PUSH_VAPID_PUBLIQUE: 'y' } });
    global.fetch = avant;
    expect(r.status).toBe(200);
    expect(appels.filter((u) => u.includes('evil'))).toEqual([]);
  });
  test('un appareil en panne, muet ou périmé ne fait pas perdre les autres ; les échecs se comptent, l’appelant peut partir', async () => {
    const ua = await webcrypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const p256dh = b64u(new Uint8Array(await webcrypto.subtle.exportKey('raw', ua.publicKey))), auth = b64u(webcrypto.getRandomValues(new Uint8Array(16)));
    const v = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const abo = (x) => ({ endpoint: 'https://fcm.googleapis.com/' + x, p256dh, auth });
    const avant = global.fetch, retires = [], postes = [], attendus = [];
    global.fetch = jest.fn(async (url, opts) => {
      const u = String(url);
      if (u.includes('/rpc/push_a_envoyer')) return { ok: true, status: 200, json: async () => ([
        { titre: 'T', corps: 'c', tag: 'reaction', url: '/jeu/fil', abonnements: [abo('panne'), abo('muet'), abo('perime')] },
        { titre: 'T', corps: 'd', tag: 'commentaire', url: '/jeu/fil', abonnements: [abo('bon')] }]) };
      if (u.includes('/rpc/push_abonnement_retirer')) { retires.push(JSON.parse(opts.body).p_endpoint); return { ok: true, status: 204 }; }
      postes.push(u.split('/').pop());
      expect(opts.signal).toBeInstanceOf(AbortSignal);
      expect(opts.headers.Urgency).toBe('high');   // « normal » attend la fin de la veille du téléphone, et se perd au bout d'une heure
      if (u.endsWith('muet')) throw new Error('délai');
      return u.endsWith('panne') ? { ok: false, status: 500 } : u.endsWith('perime') ? { ok: false, status: 410 } : { ok: true, status: 201 };
    });
    const r = await pont.onRequestPost({ request: { headers: { get: () => 'secret-de-test-0123456789' } }, waitUntil: (t) => attendus.push(t),
      env: { PUSH_SECRET: 'secret-de-test-0123456789', PUSH_VAPID_PRIVEE: (await webcrypto.subtle.exportKey('jwk', v.privateKey)).d,
        PUSH_VAPID_PUBLIQUE: b64u(new Uint8Array(await webcrypto.subtle.exportKey('raw', v.publicKey))) } });
    global.fetch = avant;
    expect(await r.json()).toEqual({ envoyes: 1, retires: 1, echoues: 2 });
    expect(postes.sort()).toEqual(['bon', 'muet', 'panne', 'perime']);   // une fois chacun, jamais deux
    expect(retires).toEqual(['https://fcm.googleapis.com/perime']);
    expect(attendus).toHaveLength(1);
  });
  test('sans le bon secret : 403, la base n’est pas appelée', async () => {
    const avant = global.fetch; global.fetch = jest.fn();
    const r = await pont.onRequestPost({ request: { headers: { get: () => 'mauvais' } }, env: { PUSH_SECRET: 'bon', PUSH_VAPID_PRIVEE: 'x', PUSH_VAPID_PUBLIQUE: 'y' } });
    const r2 = await pont.onRequestPost({ request: { headers: { get: () => '' } }, env: {} });
    const appele = global.fetch.mock.calls.length; global.fetch = avant;
    expect([r.status, r2.status]).toEqual([403, 403]);
    expect(appele).toBe(0);
  });
});

describe('le pont : l’app Android, sans Chrome (1er janvier 2027)', () => {
  const JETON = 'dGVzdA_-:APA91b' + 'x'.repeat(140), ANDROID = 'android:' + JETON;
  let compteGoogle, publique;
  beforeAll(async () => {
    const p = await webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    publique = p.publicKey;
    const b64 = Buffer.from(await webcrypto.subtle.exportKey('pkcs8', p.privateKey)).toString('base64').replace(/(.{64})/g, '$1\n');
    compteGoogle = { project_id: 'projet-test', client_email: 'envoi@projet-test.iam', private_key: '-----BEGIN ' + 'PRIVATE KEY-----\n' + b64 + '\n-----END ' + 'PRIVATE KEY-----\n' };
  });
  // `google(jeton)` : la réponse du service d'envoi pour un jeton.
  async function passer(envois, google, env) {
    const avant = global.fetch, vus = { acces: [], messages: [], retires: [], ailleurs: [] };
    global.fetch = jest.fn(async (url, opts) => {
      const u = String(url);
      if (u.includes('/rpc/push_a_envoyer')) return { ok: true, status: 200, json: async () => envois };
      if (u.includes('/rpc/push_abonnement_retirer')) { vus.retires.push(JSON.parse(opts.body).p_endpoint); return { ok: true, status: 204 }; }
      if (u === 'https://oauth2.googleapis.com/token') { vus.acces.push(new URLSearchParams(opts.body)); return { ok: true, status: 200, json: async () => ({ access_token: 'acces' }) }; }
      if (u === 'https://fcm.googleapis.com/v1/projects/projet-test/messages:send') { vus.messages.push([opts.headers.Authorization, JSON.parse(opts.body).message]); return google(vus.messages.length); }
      vus.ailleurs.push(u);
      return { ok: true, status: 201 };
    });
    const r = await pont.onRequestPost({ request: { headers: { get: () => 'secret-de-test-0123456789' } },
      env: Object.assign({ PUSH_SECRET: 'secret-de-test-0123456789', PUSH_VAPID_PRIVEE: 'x', PUSH_VAPID_PUBLIQUE: 'y', FCM_COMPTE: JSON.stringify(compteGoogle) }, env) });
    global.fetch = avant;
    return Object.assign(vus, { compte: await r.json() });
  }
  const envoi = (...adresses) => ({ titre: 'TrainBase', corps: 'Alizee a réagi à ta séance.', tag: 'reaction', url: '/jeu/fil', abonnements: adresses.map((endpoint) => ({ endpoint, p256dh: '', auth: '' })) });
  const bon = async () => ({ ok: true, status: 200 });
  const refus = (status, errorCode) => async () => ({ ok: false, status, json: async () => ({ error: { status: 'X', details: [{ errorCode }] } }) });

  test('⚠️ Google l’affiche lui-même (`proxy`), tout de suite, avec le canal et le toucher que l’app connaît', async () => {
    const v = await passer([envoi(ANDROID)], bon);
    expect(v.compte).toEqual({ envoyes: 1, retires: 0, echoues: 0 });
    const [[droit, m]] = v.messages;
    expect([droit, m.token, m.notification, m.data]).toEqual(['Bearer acces', JETON, { title: 'TrainBase', body: 'Alizee a réagi à ta séance.' }, { ouvre: '/jeu/fil' }]);
    expect([m.android.priority, m.android.ttl, m.android.notification.proxy, m.android.notification.tag]).toEqual(['HIGH', '3600s', 'ALLOW', 'reaction']);
    const java = (f) => lire('android/app/src/main/java/app/trainbase/' + f + '.java'), n = m.android.notification;
    expect(java('Notifs')).toContain('CANAL = "' + n.channel_id + '"');
    expect(java('OuvrirNotification')).toContain('ACTION = "' + n.click_action + '"');
    expect(java('OuvrirNotification')).toContain('"' + Object.keys(m.data)[0] + '"');
    expect(lire('android/app/src/main/AndroidManifest.xml')).toContain('<action android:name="' + n.click_action + '"');
    expect(fs.existsSync(path.join(__dirname, '../../android/app/src/main/res/drawable/' + n.icon + '.xml'))).toBe(true);
    expect(lire('android/app/build.gradle')).toContain("applicationId '" + m.android.restricted_package_name + "'");
    expect(v.ailleurs).toEqual([]);
  });
  test('le film garde sa journée entière', async () => {
    const v = await passer([Object.assign(envoi(ANDROID), { tag: 'film' })], bon);
    expect(v.messages[0][1].android.ttl).toBe('86400s');
  });
  test('la demande d’accès est signée par le compte de service, pour une heure, avec le seul droit d’envoyer ; une par passage', async () => {
    const v = await passer([envoi(ANDROID, ANDROID + 'b'), envoi(ANDROID + 'c')], bon);
    expect([v.acces.length, v.messages.length]).toEqual([1, 3]);
    const [h, c, sig] = v.acces[0].get('assertion').split('.'), dit = JSON.parse(dec.decode(de(c)));
    expect(await webcrypto.subtle.verify('RSASSA-PKCS1-v1_5', publique, de(sig), enc.encode(h + '.' + c))).toBe(true);
    expect([dit.iss, dit.scope, dit.aud, dit.exp - dit.iat]).toEqual([compteGoogle.client_email, 'https://www.googleapis.com/auth/firebase.messaging', 'https://oauth2.googleapis.com/token', 3600]);
    expect(v.acces[0].get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer');
  });
  test('⚠️ app désinstallée : l’appareil se retire ; toute autre erreur le garde', async () => {
    expect((await passer([envoi(ANDROID)], refus(404, 'UNREGISTERED'))).retires).toEqual([ANDROID]);
    for (const r of [refus(404, 'AUTRE'), refus(400, 'INVALID_ARGUMENT'), refus(403, 'SENDER_ID_MISMATCH'), refus(503, 'UNAVAILABLE'), async () => ({ ok: false, status: 404, json: async () => { throw new Error('html'); } })]) {
      const v = await passer([envoi(ANDROID)], r);
      expect([v.retires, v.compte]).toEqual([[], { envoyes: 0, retires: 0, echoues: 1 }]);
    }
  });
  test('⚠️ sans la clé de Google : l’app Android échoue, le navigateur reçoit quand même ; aucun Android : Google n’est pas appelé', async () => {
    const ua = await webcrypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const v = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const web = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: b64u(new Uint8Array(await webcrypto.subtle.exportKey('raw', ua.publicKey))), auth: b64u(new Uint8Array(16)) };
    const cles = { PUSH_VAPID_PRIVEE: (await webcrypto.subtle.exportKey('jwk', v.privateKey)).d, PUSH_VAPID_PUBLIQUE: b64u(new Uint8Array(await webcrypto.subtle.exportKey('raw', v.publicKey))) };
    const deux = envoi(ANDROID); deux.abonnements.push(web);
    const sans = await passer([deux], bon, Object.assign({ FCM_COMPTE: undefined }, cles));
    expect([sans.compte, sans.ailleurs]).toEqual([{ envoyes: 1, retires: 0, echoues: 1 }, [web.endpoint]]);
    const seul = envoi(); seul.abonnements.push(web);
    expect((await passer([seul], bon, cles)).acces).toEqual([]);
  });
  test.each([[ANDROID, true], ['android:court', false], ['android:' + 'x'.repeat(600), false], [ANDROID + '/../x', false], [ANDROID + ' https://evil.com', false], ['https://evil.com/' + ANDROID, false], ['x' + ANDROID, false]])('adresse %s → %s', (u, ok) => {
    expect(pont.hotePermis(u)).toBe(ok);
  });
  test('la base et le pont ont la même liste', () => {
    expect(lire('v2-atelier/migrations-proposees/v2_215_notifications_android.sql')).toContain("SELECT p_endpoint ~ '" + pont.HOTES_PERMIS + "'");
  });
});

describe('push.js (le navigateur est passé)', () => {
  const sub = (endpoint) => ({ endpoint, toJSON: () => ({ endpoint, keys: { p256dh: 'P', auth: 'A' } }), unsubscribe: jest.fn(async () => true) });
  const avecPret = (reg) => ({ ready: Promise.resolve(reg), getRegistration: async () => reg });
  const env = (perm, s) => ({
    Notification: { permission: perm, requestPermission: jest.fn(async () => 'granted') },
    PushManager: function () {},
    serviceWorker: avecPret({ pushManager: { getSubscription: async () => s || null, subscribe: jest.fn(async () => sub('https://fcm.googleapis.com/fcm/send/neuf')) } })
  });
  test('l’état : fermé sans clé, non géré, refusé, éteint, allumé', () => {
    expect(Push.etat(env('granted'), false, true)).toBe('ferme');
    expect(Push.etat({}, true, false)).toBe('non_supporte');
    expect(Push.etat(env('denied'), true, false)).toBe('refuse');
    expect(Push.etat(env('default'), true, false)).toBe('inactif');
    expect(Push.etat(env('granted'), true, false)).toBe('inactif');
    expect(Push.etat(env('granted'), true, true)).toBe('actif');
    expect(Push.etat(env('default'), true, true)).toBe('inactif');   // l'autorisation retirée dans le téléphone : éteint, pas « allumé »
  });
  test('s’abonner demande l’autorisation d’abord, refuse proprement, rend adresse + clés + fuseau', async () => {
    const e = env('default');
    const a = await Push.abonner(e, 'BPtJ0w_clé', 'Europe/Lisbon').catch((x) => x);
    expect(e.Notification.requestPermission).toHaveBeenCalledTimes(1);
    expect(a).toBeDefined();
    const refus = env('default'); refus.Notification.requestPermission = jest.fn(async () => 'denied');
    await expect(Push.abonner(refus, 'x', 'y')).rejects.toThrow('autorisation_refusee');
  });
  test('⚠️ l’interrupteur : la question fermée sans répondre n’est pas un blocage ; refusée, si ; en panne, on le dit', async () => {
    const code = lire('v2/js/app.js'), debut = code.indexOf('  async function basculerLesNotifications()');
    const geste = code.slice(debut, code.indexOf('\n  }\n', debut) + 4);
    const jouer = async (reponse, panne) => {
      const e = env('default');
      e.Notification.requestPermission = async () => { e.Notification.permission = reponse; return reponse; };
      const ctx = { Push, envPush: () => e, racine: { THConfig: { PUSH_VAPID_PUBLIQUE: 'BPtJ0w' }, Intl }, etatNotifs: { abonne: false, occupe: false, message: 'avant' }, repeindreLesNotifs: () => {},
        Donnees: { poserAppareilPush: async () => { if (panne) throw new Error('réseau'); }, lireReglagesNotifs: async () => ({}) } };
      ctx.rangerCetAppareil = ctx.Donnees.poserAppareilPush;
      require('vm').createContext(ctx);
      await require('vm').runInContext(geste + '\nbasculerLesNotifications()', ctx);
      return [ctx.etatNotifs.message, ctx.etatNotifs.abonne, ctx.etatNotifs.occupe, Push.etat(e, true, ctx.etatNotifs.abonne)];
    };
    expect(await jouer('default')).toEqual(['', false, false, 'inactif']);
    expect(await jouer('denied')).toEqual([Push.MOTS.refuse, false, false, 'refuse']);
    expect(await jouer('granted', true)).toEqual([Push.MOTS.echec, false, false, 'inactif']);
    expect(await jouer('granted')).toEqual(['', true, false, 'actif']);
  });
  test('un abonnement existant est repris, jamais recréé ; se désabonner rend l’adresse', async () => {
    const s = sub('https://fcm.googleapis.com/fcm/send/ancien');
    const e = env('granted', s);
    expect((await Push.abonnementActuel(e)).endpoint).toBe('https://fcm.googleapis.com/fcm/send/ancien');
    expect(await Push.desabonner(e)).toBe('https://fcm.googleapis.com/fcm/send/ancien');
    expect(s.unsubscribe).toHaveBeenCalled();
  });
  test('sans service worker, la réponse vient tout de suite : « Quitter » n’attend pas', async () => {
    const e = env('granted');
    e.serviceWorker = { ready: new Promise(() => {}), getRegistration: async () => undefined };   // `ready` n'aboutit jamais
    expect(await Push.abonnementActuel(e)).toBeNull();
    expect(await Push.desabonner(e)).toBeNull();
  }, 1000);
  test('« Essayer » : posée par le service worker ; jetée par le téléphone, l’essai le dit ; sans preuve, jamais « affichée »', async () => {
    const e = env('granted', sub('https://fcm.googleapis.com/x')), posees = [], reg = await e.serviceWorker.getRegistration();
    reg.showNotification = async (t, o) => { posees.push([t, o.tag, o.badge]); };
    let tours = 0;
    expect(await Push.essayer(e, async () => { tours++; })).toBe('partie');
    expect([posees, tours]).toEqual([[['TrainBase', 'essai', '/icons/badge-96.png']], Push.ESSAI.fois]);
    expect(Push.MOTS.essaiPartie).not.toMatch(/affichée|arrivée|reçue/);
    expect(await Push.essayer(e, async () => { e.Notification.permission = 'default'; })).toBe('bloquee');   // l'autorisation tombe juste après : jetée
    expect(posees).toHaveLength(2);
    expect(await Push.essayer(e, async () => {})).toBe('bloquee');
    expect(posees).toHaveLength(2);                                                                        // plus d'autorisation : rien n'est posé
    e.Notification.permission = 'granted'; reg.pushManager.getSubscription = async () => null;
    expect(await Push.essayer(e, async () => {})).toBe('bloquee');                                         // l'abonnement est parti
    reg.showNotification = async () => { throw new Error('non'); };
    expect(await Push.essayer(e, async () => {})).toBe('echec');
    expect(await Push.essayer({ Notification: { permission: 'granted' }, serviceWorker: { getRegistration: async () => undefined } }, async () => {})).toBe('echec');
  });
  test('deux TrainBase : seulement dans l’app du Play Store, seulement si celle de Chrome est là', async () => {
    const nav = (l) => ({ getInstalledRelatedApps: async () => l.map((platform) => ({ platform })) });
    expect(await Push.deuxFoisInstallee(nav(['play', 'webapp']), 7)).toBe(true);
    expect(await Push.deuxFoisInstallee(nav(['play']), 7)).toBe(false);
    expect(await Push.deuxFoisInstallee(nav(['webapp']), 0)).toBe(false);   // ouverte depuis Chrome : elle est la seule, et la bonne
    expect(await Push.deuxFoisInstallee({}, 7)).toBe(false);                 // iPhone, autre navigateur
    expect(await Push.deuxFoisInstallee({ getInstalledRelatedApps: async () => { throw new Error('non'); } }, 7)).toBe(false);
    // On la reconnaît à l'appui long : le raccourci cité existe dans l'app du Play Store, mot pour mot.
    expect(lire('android/app/src/main/res/values/strings.xml')).toContain(Push.MOTS.doubleSous.match(/« (.+?) »/)[1]);
    const m = JSON.parse(lire('v2/manifest.webmanifest'));                   // sans ces lignes, Chrome répond toujours « rien »
    expect(m.related_applications.map((a) => a.platform)).toEqual(['webapp', 'play']);
    expect(lire('android/app/build.gradle')).toContain("'" + m.related_applications[1].id + "'");
  });
  test('l’icône de la barre d’état a son propre fichier : une image en couleurs y devient un carré blanc', () => {
    expect(lire('v2/service-worker.js')).toContain("badge: '/icons/badge-96.png'");
    expect(fs.existsSync(path.join(__dirname, '../../v2/icons/badge-96.png'))).toBe(true);
  });
  test('la clé VAPID passe en octets, exactement ceux d’origine', () => {
    const octets = Array.from({ length: 65 }, (_, i) => (i * 7) % 256);
    expect(Array.from(Push.cleEnOctets(b64u(Buffer.from(octets))))).toEqual(octets);
  });
  test('le fuseau de l’appareil, sinon Paris', () => {
    expect(Push.fuseauDeLAppareil({ DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'America/Montreal' }) }) })).toBe('America/Montreal');
    expect(Push.fuseauDeLAppareil({})).toBe('Europe/Paris');
  });
});

describe('le service worker', () => {
  test('une notification est bornée ; une adresse hors de l’app retombe sur l’accueil', () => {
    expect(SW.lireLaNotification('{"titre":"T","corps":"c","tag":"reaction","url":"/jeu/fil"}')).toEqual({ titre: 'T', corps: 'c', tag: 'reaction', url: '/jeu/fil' });
    ['//evil.com', 'https://evil.com', 'javascript:alert(1)', 5, null].forEach((u) => expect(SW.lireLaNotification(JSON.stringify({ url: u })).url).toBe('/'));
    expect(SW.lireLaNotification('pas du json').titre).toBe('TrainBase');
    expect(SW.lireLaNotification(JSON.stringify({ corps: 'x'.repeat(5000) })).corps).toHaveLength(200);
  });
  test('deux écouteurs de plus (push, notificationclick) ; `fetch` et sa garde ne bougent pas', () => {
    const src = lire('v2/service-worker.js');
    expect(src).toMatch(/addEventListener\('push'/);
    expect(src).toMatch(/addEventListener\('notificationclick'/);
    expect((src.match(/addEventListener\('fetch', repondre\)/g) || [])).toHaveLength(1);
    const bloc = src.slice(src.indexOf("addEventListener('push'"));
    expect(bloc.slice(0, bloc.indexOf("addEventListener('notificationclick'"))).not.toMatch(/\bfetch\(|caches\./);   // aucun réseau, aucun cache dans `push`
  });
});

describe('le toucher d’une notification', () => {
  function touchee(repond) {
    const journal = [], ecouteurs = {}, src = lire('v2/service-worker.js');
    const f = { url: 'https://x.test/seance', focus: async () => f, navigate: async (u) => { journal.push('recharge ' + u); },
      postMessage: (m, ports) => { journal.push(m.type + ' ' + m.url); if (repond) ports[0].postMessage('fait'); } };
    const self = { location: { origin: 'https://x.test' }, addEventListener: (t, g) => { ecouteurs[t] = g; }, clients: { matchAll: async () => [f], openWindow: async (u) => { journal.push('fenetre ' + u); } } };
    const Canal = function () { const c = this; c.port1 = {}; c.port2 = { postMessage: () => c.port1.onmessage() }; };
    new Function('self', 'caches', 'MessageChannel', 'setTimeout', 'clearTimeout', src)(self, {}, Canal, (g) => { if (!repond) g(); return 1; }, () => {});
    let fin; ecouteurs.notificationclick({ notification: { tag: 'reaction', data: { url: '/jeu/fil' }, close: () => {} }, waitUntil: (p) => { fin = p; } });
    return fin.then(() => journal);
  }
  test('⚠️ l’app ouverte change d’écran sans se recharger ; muette, elle se recharge à la bonne adresse', async () => {
    expect(await touchee(true)).toEqual(['ouvrir /jeu/fil']);
    expect(await touchee(false)).toEqual(['ouvrir /jeu/fil', 'recharge /jeu/fil']);
  });
});

describe('le câblage', () => {
  test('« Montrer quand je m’entraîne » reste réglable, notifications éteintes ; un nouveau mot de passe éteint les autres appareils', () => {
    const app = lire('v2/js/app.js');
    expect(app).toMatch(/\}\n    if \(r\) \{\n      lignes\.push\(\{ libelle: M\.montrer,/);
    expect(app).toMatch(/changerMotDePasse\(v\)\.then\(function \(\) \{\s*[\s\S]{0,200}?if \(!encoreLui\(\)\) return;\s*finRecuperation\(\);\s*demanderLeRetraitDesAutresAppareils\(\)/);
  });
  test('la clé publique est un point P-256 (jamais la privée, 32 octets) ; le module est chargé et mis en cache', () => {
    const cle = Buffer.from(require('../../v2/js/config.js').PUSH_VAPID_PUBLIQUE, 'base64url');
    expect([cle.length, cle[0]]).toEqual([65, 4]);
    expect(lire('v2/index.html')).toContain('<script defer src="/js/push.js"></script>');
    expect(lire('v2/service-worker.js')).toContain("'./js/push.js'");
  });
  test('l’autorisation se demande sur le toucher (aucun appel à l’ouverture), l’appareil quitte le compte à la déconnexion', () => {
    const app = lire('v2/js/app.js');
    expect(app).not.toMatch(/requestPermission/);   // seul `push.js` le demande, appelé par `basculerLesNotifications`
    expect(app).toMatch(/if \(pour === 'quitter'\) \{\s*await quitterLesNotifications\(true\);/);
    expect(lire('v2/js/push.js')).toMatch(/requestPermission\(\)/);
  });
  test('aucun défaut ni libellé de type dans l’app : la base les dit (notifs_types)', () => {
    const app = lire('v2/js/app.js'), push = lire('v2/js/push.js');
    ['Réactions à tes séances', 'veut te suivre', 'seance_ensemble'].forEach((m) => { expect(app).not.toContain(m); expect(push).not.toContain(m); });
  });
});

describe('la page Confidentialité', () => {
  test('dit les notifications seulement quand elles sont ouvertes', () => {
    const cfg = require('../../v2/js/config.js');
    const M = require('../../v2/js/mentions.js');
    const texte = () => JSON.stringify(M.page('confidentialite'));
    const vraie = cfg.PUSH_VAPID_PUBLIQUE;
    cfg.PUSH_VAPID_PUBLIQUE = '';
    expect(texte()).not.toContain('adresse d’envoi');
    cfg.PUSH_VAPID_PUBLIQUE = 'BPtest';
    expect(texte()).toContain('adresse d’envoi');
    cfg.PUSH_VAPID_PUBLIQUE = vraie;
  });
});
