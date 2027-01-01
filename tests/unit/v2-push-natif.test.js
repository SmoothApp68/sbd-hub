/** @jest-environment node */
// Les notifications reçues directement par l'app Android, sans Chrome (1er janvier 2027) : `push-natif.js` contre une fausse enveloppe qui suit
// `Notifs.java`, le passage d'un chemin à l'autre (`Push.accorder`), et le câblage d'`app.js`. L'envoi : `v2-push.test.js`.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const Natif = require('../../v2/js/push-natif.js');
const Push = require('../../v2/js/push.js');
const passe = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };

// La fausse app : mêmes ordres, mêmes réponses, même mémoire que `Notifs.java`. `o.muette` : elle ouvre le fil puis ne répond plus.
function telephone(o) {
  const tel = Object.assign({ possible: true, permise: false, demandable: true, inscrit: false, jeton: '', pour: '', confirme: '', ordres: [], repond: true, neufs: 0 }, o);
  const ecouteurs = [], minuteurs = [];
  let versPage = null;
  const etat = (id, plus) => JSON.stringify({ notifs: Object.assign({ id, possible: tel.possible, permise: tel.permise, demandable: tel.demandable, inscrit: tel.inscrit, jeton: tel.jeton, pour: tel.pour, change: tel.inscrit && tel.jeton !== tel.confirme }, plus) });
  const port = { addEventListener: (t, f) => { versPage = f; }, start: () => {}, postMessage: (t) => {
    const m = JSON.parse(t); tel.ordres.push(m.notifs);
    if (tel.muette) return;
    if (m.notifs === 'demander' && !tel.permise) { versPage({ data: etat(m.id, { question: true }) }); tel.attend = m.id; return; }
    if (m.notifs === 'inscrire') { if (tel.sansReseau) return versPage({ data: etat(m.id, { erreur: true }) }); Object.assign(tel, { inscrit: true, pour: m.pour, jeton: 'jeton' + (++tel.neufs) }); }
    if (m.notifs === 'confirmer') tel.confirme = m.jeton;
    if (m.notifs === 'oublier') Object.assign(tel, { inscrit: false, jeton: '', pour: '', confirme: '' });
    versPage({ data: etat(m.id, m.notifs === 'essayer' ? { essai: tel.permise ? 'partie' : 'bloquee' } : null) });
  } };
  tel.ouvert = []; tel.etats = 0; tel.chemins = [];
  tel.natif = Natif.creer({ fenetre: { addEventListener: (t, f) => ecouteurs.push(f) }, version: 'version' in tel ? tel.version : 8,
    minuteur: (f, ms) => minuteurs.push({ f, ms }), arreter: (id) => { minuteurs[id - 1] = null; },
    ouvrir: (a) => { tel.ouvert.push(a); }, surEtat: () => { tel.etats++; }, surOuvrir: (c) => { tel.chemins.push(c); },
    retenir: (x) => { tel.retenue = x; }, retenue: () => tel.retenue, installee: () => tel.installee !== false });
  tel.parler = (e) => ecouteurs.forEach((f) => f(Object.assign({ data: etat(0), ports: [port] }, e)));
  tel.dire = (texte) => versPage({ data: texte || etat(0) });
  tel.repondre = (permise) => { tel.permise = permise; versPage({ data: etat(tel.attend) }); };
  tel.temps = (ms) => minuteurs.forEach((m, i) => { if (m && m.ms <= ms) { minuteurs[i] = null; m.f(); } });
  return tel;
}

describe('la conversation avec l’app', () => {
  test('⚠️ une app d’avant, un navigateur, un téléphone sans Google, une app muette : le navigateur, comme avant', async () => {
    const vieille = telephone({ version: 7 }); vieille.parler();
    expect([await vieille.natif.pret(), vieille.natif.la()]).toEqual([false, false]);
    expect(await telephone({ version: 0 }).natif.pret()).toBe(false);
    const sans = telephone({ possible: false }); sans.parler();
    expect(await sans.natif.pret()).toBe(false);
    const muette = telephone(), p = muette.natif.pret(); muette.temps(Natif.OUVERTURE_MS);
    expect(await p).toBe(false);
  });
  test('⚠️ une autre fenêtre ne se fait pas passer pour l’app', async () => {
    const t = telephone(); t.parler({ source: {} }); t.parler({ ports: [] });
    expect(t.natif.la()).toBe(false);
    t.parler(); expect(t.natif.la()).toBe(true);
  });
  test('allumer : la question d’Android s’ouvre, puis le jeton ; l’adresse porte son chemin', async () => {
    const t = telephone(); t.parler();
    const p = t.natif.inscrire('moi'); await passe();
    expect([t.ouvert, t.ordres]).toEqual([[Natif.QUESTION], ['demander']]);
    t.repondre(true);
    expect(await p).toEqual({ endpoint: 'android:jeton1', p256dh: '', auth: '' });
    expect([t.pour, t.natif.change()]).toEqual(['moi', true]);
    await t.natif.confirmer('android:jeton1');
    expect(t.natif.change()).toBe(false);
  });
  test('refusé, sans réponse, sans réseau : rien d’allumé, et le bon mot', async () => {
    const t = telephone(); t.parler();
    let p = t.natif.inscrire('moi'); await passe(); t.repondre(false);
    const e = await p.catch((x) => x);
    expect([e.message, Push.pourquoiRate({ natif: t.natif }, e), t.ordres]).toEqual(['autorisation_refusee', 'sans_reponse', ['demander']]);
    t.demandable = false; p = t.natif.inscrire('moi'); await passe(); t.repondre(false);
    expect(Push.pourquoiRate({ natif: t.natif }, await p.catch((x) => x))).toBe('refuse');
    expect(Push.mot({ natif: t.natif }, 'refuse')).toBe(Push.MOTS.refuseNatif);
    const r = telephone({ permise: true, sansReseau: true }); r.parler();
    expect(Push.pourquoiRate({ natif: r.natif }, await r.natif.inscrire('moi').catch((x) => x))).toBe('echec');
  });
  test('une app qui ne répond plus ne fige pas l’écran', async () => {
    const t = telephone({ muette: true, permise: true }); t.parler();
    const p = t.natif.inscrire('moi'); await passe(); t.temps(120000);
    await expect(p).rejects.toThrow('natif_muet');
  });
  test('une notification touchée change d’écran ; un message illisible est ignoré', () => {
    const t = telephone(); t.parler();
    t.dire('{"notifs":{"ouvrir":"/jeu/fil"}}'); t.dire('{'); t.dire('{"repos":1}'); t.dire('null');
    expect(t.chemins).toEqual(['/jeu/fil']);
  });
  test('le contrat est le même des deux côtés', () => {
    const java = lire('android/app/src/main/java/app/trainbase/Notifs.java');
    const ordres = [...java.matchAll(/case "(\w+)":/g)].map((m) => m[1]).sort();
    expect(ordres).toEqual([...new Set([...lire('v2/js/push-natif.js').matchAll(/demander\('(\w+)'/g)].map((m) => m[1]))].sort());
    ['possible', 'permise', 'demandable', 'inscrit', 'jeton', 'pour', 'change', 'question', 'essai', 'erreur', 'ouvrir', 'id'].forEach((c) => expect(java).toMatch(new RegExp('"' + c + '"|' + c.toUpperCase() + ' = ')));
    expect(lire('android/app/src/main/java/app/trainbase/LauncherActivity.java')).toContain('ENVELOPPE = "' + Natif.ENVELOPPE_MIN + '"');
    expect(Push.MOTS.refuseNatif + Push.MOTS.essaiBloqueeNatif).not.toMatch(/redémarre/);   // ce conseil ne vaut que pour Chrome
  });
});

// Le navigateur de l'app : le même abonnement que dans Chrome. `base` : la table, par adresse.
function appareil(tel, web, base) {
  const a = { web, base: new Set(base), coupe: null, moi: 'moi', ici: true };
  const reg = { pushManager: { getSubscription: async () => a.web && { endpoint: a.web, toJSON: () => ({ endpoint: a.web, keys: { p256dh: 'P', auth: 'A' } }), unsubscribe: async () => { a.web = null; } } } };
  a.env = { natif: tel.natif, compte: a.moi, Notification: { permission: 'granted' }, PushManager: function () {}, serviceWorker: { getRegistration: async () => reg } };
  a.acces = { connu: async (e) => a.base.has(e), encoreLui: () => a.ici,
    poser: async (x) => { if (a.coupe === 'poser') throw new Error('réseau'); a.base.add(x.endpoint); a.pose = x; },
    quitter: async (e) => { if (a.coupe === 'quitter') throw new Error('réseau'); a.base.delete(e); } };
  a.accorder = () => Push.accorder(a.env, 'Europe/Lisbon', a.acces);
  return a;
}
const WEB = 'https://fcm.googleapis.com/fcm/send/web';

describe('⚠️ Android a coupé l’app, puis rend la page sans conversation (vu sur émulateur 14 et 16)', () => {
  const rendue = (o) => telephone(Object.assign({ version: 0, retenue: 'android:a' }, o));
  test('l’adresse est retenue tant que l’app est inscrite, oubliée avec elle', async () => {
    const t = telephone({ permise: true }); t.parler();
    await t.natif.inscrire('moi'); expect(t.retenue).toBe('android:jeton1');
    await t.natif.oublier(); expect(t.retenue).toBe(null);
  });
  test('ni « éteintes », ni un second chemin : l’écran dit où régler', async () => {
    const t = rendue(), a = appareil(t, null, ['android:a']);
    expect([Push.etat(a.env, true, true), Push.etat(a.env, true, false), (await Push.abonnementActuel(a.env)).endpoint]).toEqual(['loin', 'loin', 'android:a']);
    await a.accorder(); expect([[...a.base], t.ordres]).toEqual([['android:a'], []]);
    expect(Push.MOTS.loin).toMatch(/icône de TrainBase/);
  });
  test('ailleurs, rien ne change : dans Chrome, jamais inscrite, ou l’app répond', () => {
    const etat = (t) => Push.etat(appareil(t, null, []).env, true, false);
    expect([etat(rendue({ installee: false })), etat(rendue({ retenue: null }))]).toEqual(['inactif', 'inactif']);
    const la = telephone({ permise: true, inscrit: true, jeton: 'a', retenue: 'android:a' }); la.parler();
    expect([la.natif.loin(), Push.etat(appareil(la, null, []).env, true, true)]).toEqual([false, 'actif']);
    const attend = telephone({ retenue: 'android:a' }); expect(attend.natif.loin()).toBe(false); attend.temps(Natif.OUVERTURE_MS); expect(attend.natif.loin()).toBe(true);
    // Un fil mort : Chrome l'a apporté, l'app n'a jamais parlé au travers (vu sur émulateur après clair, sombre, clair).
    const mort = telephone({ retenue: 'android:a' }); mort.parler({ data: '' }); expect(mort.natif.loin()).toBe(false);
    mort.temps(Natif.OUVERTURE_MS); expect([mort.natif.loin(), mort.natif.adresse().endpoint]).toEqual([true, 'android:a']);
  });
  test('l’app du Play Store désinstallée, celle de Chrome gardée : l’interrupteur revient ; dans le doute, non', async () => {
    const avec = (...p) => Push.seulementParChrome({ getInstalledRelatedApps: async () => p.map((platform) => ({ platform })) });
    expect([await avec('webapp'), await avec('webapp', 'play'), await avec('play'), await avec(), await Push.seulementParChrome({})]).toEqual([true, false, false, false, false]);
    const r = telephone({ version: 0, retenue: 'android:a' }); expect(r.natif.loin()).toBe(true); r.natif.lacher();
    expect([r.natif.loin(), r.natif.adresse(), r.etats]).toEqual([false, null, 1]);
    expect(lire('v2/js/app.js')).toMatch(/if \(pushNatif\.loin\(\)\) Push\.seulementParChrome\(racine\.navigator\)\.then\(function \(oui\) \{ if \(oui && pushNatif\.loin\(\)\) pushNatif\.lacher\(\); \}\);/);
  });
  test('l’icône repasse par l’app, qui garde la page si la conversation tient', () => {
    const java = lire('android/app/src/main/java/app/trainbase/LauncherActivity.java');
    expect(lire('android/app/src/main/AndroidManifest.xml')).toMatch(/android:name="\.LauncherActivity"[^>]*android:launchMode="singleTask"/);
    expect(java).toMatch(/if \(isTaskRoot\(\) \|\| !Intent\.ACTION_MAIN\.equals\(getIntent\(\)\.getAction\(\)\) \|\| !Canal\.de\(this\)\.lancee\(\)\) return true;\s*finish\(\);\s*return false;/);
    // Page perdue : la tâche se vide par la bibliothèque, qui se relance. Sans adresse, elle fermait aussitôt l'écran neuf.
    expect(java).toMatch(/if \(etat == null && pagePerdue\(\)\) \{[\s\S]*?setFlags\(ouverture\.getFlags\(\) & ~Intent\.FLAG_ACTIVITY_NEW_TASK \| Intent\.FLAG_ACTIVITY_CLEAR_TASK\);\s*if \(Intent\.ACTION_MAIN\.equals\(ouverture\.getAction\(\)\)\) ouverture\.setAction\(Intent\.ACTION_VIEW\)\.setData\(Uri\.parse\(getString\(R\.string\.launch_url\)\)\);\s*\}\s*super\.onCreate\(etat\);/);
    expect(java).toMatch(/return !isTaskRoot\(\) && !Canal\.de\(this\)\.lancee\(\) && \(getIntent\(\)\.getFlags\(\) & Intent\.FLAG_ACTIVITY_CLEAR_TASK\) == 0;/);
    const canal = lire('android/app/src/main/java/app/trainbase/Canal.java');
    expect(canal).toMatch(/return lancee && \(!dejaOuverte \|\| dire\("\{\}"\)\);/);
    // Un numéro par écran de Chrome : avec le même, l'ancien écran emportait la conversation du neuf en se fermant.
    expect(canal).toMatch(/if \(ecranNeuf \|\| numero == 0\) numero = 1 \+ new Random\(\)/);
    const lanceur = lire('android/app/src/main/java/app/trainbase/Lanceur.java');
    expect(lanceur).toMatch(/reglages\.launchingBrowser, Canal\.de\(ecran\)\.numero\(neuve\(ecran\)\)/);
    expect(lanceur).not.toMatch(/SessionStore/);
  });
});

describe('⚠️ un appareil, un chemin (`accorder`, à l’ouverture)', () => {
  test('allumé par le navigateur : il passe au direct tout seul, l’ancien se retire ; une seconde ouverture ne refait rien', async () => {
    const t = telephone({ permise: true }); t.parler();
    const a = appareil(t, WEB, [WEB]);
    await a.accorder();
    expect([[...a.base], a.web, a.pose.fuseau]).toEqual([['android:jeton1'], null, 'Europe/Lisbon']);
    const avant = t.ordres.length; a.pose = null; await a.accorder();
    expect([t.ordres.length, a.pose]).toEqual([avant, null]);
  });
  test('rien ne s’allume qui ne l’était pas : jamais allumé, d’un autre compte, ou pas autorisé', async () => {
    for (const [o, web, base] of [[{ permise: true }, null, []], [{ permise: true }, WEB, []], [{ permise: false }, WEB, [WEB]]]) {
      const t = telephone(o); t.parler();
      const a = appareil(t, web, base);
      await a.accorder();
      expect([t.ordres, t.ouvert, [...a.base], a.web]).toEqual([[], [], base, web]);
    }
  });
  test('coupé au milieu : jamais zéro chemin, et l’ouverture suivante finit', async () => {
    const t = telephone({ permise: true }); t.parler();
    const a = appareil(t, WEB, [WEB]);
    a.coupe = 'poser'; await expect(a.accorder()).rejects.toThrow('réseau');
    expect([[...a.base], a.web]).toEqual([[WEB], WEB]);
    a.coupe = 'quitter'; await a.accorder();
    expect([[...a.base].sort(), a.web]).toEqual([['android:jeton1', WEB], WEB]);
    a.coupe = null; await a.accorder();
    expect([[...a.base], a.web]).toEqual([['android:jeton1'], null]);
  });
  test('Google a changé le jeton : le nouveau se range', async () => {
    const t = telephone({ permise: true, inscrit: true, jeton: 'b', confirme: 'a', pour: 'moi' }); t.parler();
    const a = appareil(t, null, ['android:a']);
    await a.accorder();
    expect([a.base.has('android:b'), t.natif.change()]).toEqual([true, false]);
  });
  test('⚠️ Google change le jeton PENDANT le rangement : le neuf reste à ranger, l’ouverture suivante le fait', async () => {
    const t = telephone({ permise: true, inscrit: true, jeton: 'b', confirme: 'a', pour: 'moi' }); t.parler();
    const a = appareil(t, null, []), poser = a.acces.poser;
    a.acces.poser = async (x) => { await poser(x); if (t.jeton === 'b') { t.jeton = 'c'; t.dire(); } };
    await a.accorder();
    expect([[...a.base], t.natif.change()]).toEqual([['android:b'], true]);
    await a.accorder();
    expect([a.base.has('android:c'), t.natif.change()]).toEqual([true, false]);
  });
  test('⚠️ la base a oublié l’adresse directe, le navigateur est rallumé : elle se repose avant que l’autre parte', async () => {
    const t = telephone({ permise: true, inscrit: true, jeton: 'a', confirme: 'a', pour: 'moi' }); t.parler();
    const a = appareil(t, WEB, [WEB]);
    a.coupe = 'poser'; await expect(a.accorder()).rejects.toThrow('réseau');
    expect([[...a.base], a.web]).toEqual([[WEB], WEB]);
    a.coupe = null; await a.accorder();
    expect([[...a.base], a.web]).toEqual([['android:a'], null]);
  });
  test('⚠️ l’appareil d’un autre compte s’oublie avant tout', async () => {
    const t = telephone({ permise: true, inscrit: true, jeton: 'a', confirme: 'a', pour: 'autre' }); t.parler();
    const a = appareil(t, null, []);
    await a.accorder();
    expect([t.ordres, t.inscrit, [...a.base]]).toEqual([['oublier'], false, []]);
  });
  test('⚠️ le compte sort pendant l’attente : rien ne se range pour le suivant', async () => {
    const t = telephone({ permise: true }); t.parler();
    const a = appareil(t, WEB, [WEB]), connu = a.acces.connu;
    a.acces.connu = async (e) => { const r = await connu(e); a.ici = false; return r; };
    await a.accorder();
    expect([t.ordres, [...a.base]]).toEqual([[], [WEB]]);
  });
  test('« Quitter » : les deux chemins tombent, et la base connaît l’adresse à retirer', async () => {
    const t = telephone({ permise: true, inscrit: true, jeton: 'a', confirme: 'a', pour: 'moi' }); t.parler();
    const a = appareil(t, WEB, []);
    expect(await Push.desabonner(a.env)).toBe('android:a');
    expect([t.inscrit, a.web]).toEqual([false, null]);
  });
  test('l’état et l’essai lisent l’app, pas le navigateur', async () => {
    const t = telephone({ permise: true }); t.parler();
    const env = { natif: t.natif, Notification: { permission: 'denied' } };
    expect([Push.etat(env, true, true), await Push.essayer(env, async () => {})]).toEqual(['actif', 'partie']);
    t.permise = false; t.demandable = false; t.dire();
    expect([Push.etat(env, true, true), await Push.essayer(env, async () => {})]).toEqual(['refuse', 'bloquee']);
  });
});

describe('le câblage', () => {
  const app = lire('v2/js/app.js');
  function geste(nom) { const d = app.search(new RegExp('\\n  (async )?function ' + nom + '\\(')) + 1; return app.slice(d, app.indexOf('\n  }\n', d) + 4); }
  function monter() {
    const passages = [], ctx = { console: { warn: () => {} }, Promise, moi: 'a', userId: () => ctx.moi, notifsOuvertes: () => true, horsLigne: () => false, appareilsARetirer: null, envPush: () => ({}), racine: {}, texteErreur: String, Donnees: {},
      compteDuMoment: () => { const m = ctx.moi; return () => ctx.moi === m; }, accordEnVol: { pour: null, fini: Promise.resolve() },
      Push: { fuseauDeLAppareil: () => '', accorder: () => new Promise((ok, non) => passages.push({ pour: ctx.moi, ok, non })) } };
    vm.createContext(ctx); vm.runInContext(geste('accorderLesNotifications'), ctx);
    return { ctx, passages };
  }
  test('⚠️ un passage à la fois ; le compte suivant attend puis a le sien ; raté, le prochain repart', async () => {
    const { ctx, passages } = monter();
    ctx.accorderLesNotifications(); ctx.accorderLesNotifications(); await passe();
    expect(passages.map((p) => p.pour)).toEqual(['a']);
    ctx.moi = 'b'; ctx.accorderLesNotifications(); await passe();
    expect(passages).toHaveLength(1);
    passages[0].non(new Error('réseau')); await passe();
    expect(passages.map((p) => p.pour)).toEqual(['a', 'b']);
    passages[1].ok(); await passe(); ctx.accorderLesNotifications(); await passe();
    expect(passages).toHaveLength(3);
  });
  test('⚠️ un mot de passe vient de changer : l’adresse de cet appareil ne bouge pas avant que les autres soient retirés', async () => {
    const { ctx, passages } = monter();
    ctx.appareilsARetirer = { le: 'x' }; await ctx.accorderLesNotifications();
    expect(passages).toEqual([]);
    expect(geste('retirerMesAutresAppareils')).toMatch(/appareilsARetirer = null;.*accorderLesNotifications\(\)/);
  });
  test('⚠️ « Quitter » depuis Chrome : l’app rouverte sans compte ni propriétaire oublie son adresse ; une session finie seule, un doute ou un compte qui entre, non', async () => {
    const jouer = async (o) => {
      const { ctx } = monter(), ordres = [];
      Object.assign(ctx, { moi: null, pushNatif: { adresse: () => ('adresse' in o ? o.adresse : { endpoint: 'android:a' }), oublier: async () => { ordres.push('oublier'); } },
        Cache: { lireMeta: async () => { if (o.muet) throw new Error('muet'); if (o.entre) ctx.moi = 'b'; return o.proprietaire || null; } }, Auth: { compteDuTelephone: () => ('compte' in o ? o.compte : null) } });
      vm.runInContext(geste('oublierLAppareilSansCompte'), ctx);
      await ctx.accorderLesNotifications();
      return ordres;
    };
    expect(await jouer({})).toEqual(['oublier']);
    for (const o of [{ proprietaire: { userId: 'a' } }, { compte: undefined }, { compte: 'a' }, { muet: true }, { entre: true }, { adresse: null }]) expect(await jouer(o)).toEqual([]);
    expect(geste('sessionTerminee')).toContain('oublierLAppareilSansCompte();');
  });
  test('le module se charge après `push.js`, et sert hors ligne', () => {
    expect(lire('v2/index.html')).toMatch(/js\/push\.js"><\/script>\s*<script defer src="\/js\/push-natif\.js"/);
    expect(lire('v2/service-worker.js')).toContain("'./js/push-natif.js'");
  });
  test('la page Confidentialité dit que Google lit le texte dans l’app Android', () => {
    const t = JSON.stringify(require('../../v2/js/mentions.js').page('confidentialite'));
    expect(t).toMatch(/Dans l’app Android.*Google.*le texte que tu lis à l’écran/);
  });
});
