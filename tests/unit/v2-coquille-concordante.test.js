/** @jest-environment node */
// 23/12/2026 — UNE COQUILLE, UNE SEULE VERSION. Pendant une publication, l'hébergeur sert un mélange d'anciens et de nouveaux fichiers : le service
// worker les rangeait ensemble et l'app ne démarrait plus. Ici, la vraie chaîne : l'outil de déploiement marque une copie de `v2/`, et le service
// worker publié s'installe devant un réseau de papier qui sert cette copie, un fichier d'avant, ou un fichier réécrit en chemin.
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const E = require('../../v2-atelier/outils/estamper-sw.js');
const V2 = path.join(__dirname, '../../v2');

let publie, SW;
const vraiFetch = global.fetch;
beforeAll(() => {
  publie = fs.mkdtempSync(path.join(os.tmpdir(), 'coquille-'));
  fs.cpSync(V2, publie, { recursive: true });
  E.estamper(publie, { minifier: false });
  SW = require(path.join(publie, 'service-worker.js'));
});
afterAll(() => { fs.rmSync(publie, { recursive: true, force: true }); });
afterEach(() => { global.fetch = vraiFetch; delete global.caches; });

const TYPES = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8' };
const fichier = (url) => { const u = String(url.url || url).replace(/^\.\//, '').replace(/^https:\/\/t\.test\//, ''); return u || 'index.html'; };
const lire = (racine, f) => fs.readFileSync(path.join(racine, f));
// `servir(fichier, essai)` rend les octets ; `null` : ceux de la publication.
function monter(servir) {
  const boites = new Map(), essais = {};
  const boite = (nom) => {
    if (!boites.has(nom)) boites.set(nom, new Map());
    const m = boites.get(nom), cle = (c) => (typeof c === 'string' ? c : c.url);
    return { match: async (c) => (m.has(cle(c)) ? m.get(cle(c)).clone() : undefined), put: async (c, r) => { m.set(cle(c), r); }, delete: async (c) => m.delete(cle(c)) };
  };
  global.caches = { open: async (n) => boite(n), keys: async () => [...boites.keys()], delete: async (n) => boites.delete(n) };
  global.fetch = async (url) => {
    const f = fichier(url);
    essais[f] = (essais[f] || 0) + 1;
    const corps = (servir && servir(f, essais[f])) || lire(publie, f);
    return new Response(corps, { status: 200, headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  };
  return { boites, essais, coquille: () => boites.get(SW.CACHE_V2) };
}
const VITE = { attentes: [0, 0] };
const ancien = (f) => lire(V2, f);   // le même fichier sans la marque de cette publication

test('l’outil marque la page, les scripts et la feuille de style, et le service worker connaît chaque marque', () => {
  const sw = lire(publie, 'service-worker.js').toString();
  const table = JSON.parse(sw.match(/^const EMPREINTES = (\{.*\});$/m)[1]);
  const code = SW.SHELL.filter((u) => u === './' || (/\.(js|css|html)$/.test(u) && !/vendor\//.test(u)));
  const vendor = SW.SHELL.filter((u) => /vendor\//.test(u));
  const volee = Object.keys(table).filter((u) => !SW.SHELL.includes(u));
  expect(Object.keys(table).filter((u) => SW.SHELL.includes(u)).sort()).toEqual(code.concat(vendor).sort());
  // tout le code de l'app est couvert : aucun script ni style publié sans empreinte
  const publies = fs.readdirSync(publie, { recursive: true }).map(String).filter((f) => /\.(js|css)$/.test(f) && f !== 'service-worker.js');
  expect(publies.filter((f) => !table['./' + f])).toEqual([]);
  expect(volee).toEqual(expect.arrayContaining(['./js/bilan3d.js', './bilan/tonnes.css', './vendor/three.min.js']));
  expect(vendor.length).toBeGreaterThan(0);
  vendor.forEach((u) => { expect(table[u]).toMatch(/^sha256:[0-9a-f]{64}$/); expect(lire(publie, fichier(u)).equals(lire(V2, fichier(u)))).toBe(true); });
  code.forEach((u) => expect(lire(publie, fichier(u)).toString().trimEnd()).toMatch(new RegExp('coquille:' + table[u] + '(\\*/|-->)$')));
  // un script marqué reste un script : la marque est un commentaire
  code.filter((u) => /\.js$/.test(u)).forEach((u) => expect(() => new vm.Script(lire(publie, fichier(u)).toString())).not.toThrow());
});
test('⚠️ une page publiée qui vérifie un script (`integrity`) le reçoit intact : sinon le navigateur le refuse et l’app ne démarre plus', () => {
  const page = lire(publie, 'index.html').toString();
  const verifies = [...page.matchAll(/src="\/([^"]+)"[^>]*integrity="(sha\d+)-([^"]+)"/g)];
  expect(verifies.length).toBeGreaterThan(0);
  verifies.forEach((m) => expect(require('crypto').createHash(m[2]).update(lire(publie, m[1])).digest('base64')).toBe(m[3]));
});
test('rejouer l’outil ne change ni les fichiers ni le numéro ; un fichier inchangé garde ses octets quand un autre change', () => {
  const copie = fs.mkdtempSync(path.join(os.tmpdir(), 'coquille2-'));
  try {
    fs.cpSync(publie, copie, { recursive: true });
    expect(E.estamper(copie, { minifier: false })).toBe(SW.CACHE_V2);
    expect(lire(copie, 'js/app.js').equals(lire(publie, 'js/app.js'))).toBe(true);
    fs.appendFileSync(path.join(copie, 'js/faits.js'), '\n// une ligne de plus\n');
    expect(E.estamper(copie, { minifier: false })).not.toBe(SW.CACHE_V2);
    expect(lire(copie, 'js/app.js').equals(lire(publie, 'js/app.js'))).toBe(true);
  } finally { fs.rmSync(copie, { recursive: true, force: true }); }
});
test('la publication est complète : elle s’installe du premier coup, sans rien redemander', async () => {
  const b = monter();
  await SW.installer(undefined, VITE);
  expect(b.coquille().size).toBe(SW.SHELL.length);
  expect(b.essais['js/app.js']).toBe(1);
  expect(b.boites.has(SW.CACHE_REFUS)).toBe(false);
});
test('⚠️ DISCRIMINANT — des fichiers d’une autre version : rien ne s’installe, l’ancienne version reste', async () => {
  const b = monter((f) => (/^(index\.html|js\/deraille\.js)$/.test(f) ? ancien(f) : null));
  await expect(SW.installer(undefined, VITE)).rejects.toThrow(/coquille incomplète.*index\.html/);
  expect(b.coquille().has('./js/deraille.js')).toBe(false);
});
test('la publication se termine pendant l’installation : le fichier se redemande, et la coquille est bonne', async () => {
  const b = monter((f, essai) => (f === 'js/deraille.js' && essai < 3 ? ancien(f) : null));
  await SW.installer(undefined, VITE);
  expect(b.essais['js/deraille.js']).toBe(3);
  expect(await b.coquille().get('./js/deraille.js').clone().text()).toMatch(/coquille:/);
});
test('un fichier coupé en route n’entre pas', async () => {
  monter((f) => (f === 'js/app.js' ? lire(publie, f).subarray(0, 5000) : null));
  await expect(SW.installer(undefined, VITE)).rejects.toThrow(/app\.js/);
});
test('⚠️ PAS DE FAUSSE ALERTE : la page complétée ou recompactée en chemin garde sa marque, et s’installe', async () => {
  const b = monter((f) => (f === 'index.html' ? lire(publie, f).toString().replace('</body>', '<script defer src="https://mesure.test/x.js"></script></body>') + '\n<!-- ajouté -->' :
    f === 'styles.css' ? '\ufeff' + lire(publie, f).toString().replace(/\n/g, '\r\n') : null));
  await SW.installer(undefined, VITE);
  expect(b.coquille().size).toBe(SW.SHELL.length);
});
test('⚠️ JAMAIS BLOQUÉ POUR TOUJOURS : des marques effacées en chemin depuis plus d’une heure laissent passer la version', async () => {
  const b = monter((f) => (/\.css$/.test(f) ? ancien(f) : null)), t0 = 1e12;
  await expect(SW.installer(undefined, { ...VITE, maintenant: t0 })).rejects.toThrow(/styles/);
  await expect(SW.installer(undefined, { ...VITE, maintenant: t0 + SW.REFUS_MAX_MS - 1 })).rejects.toThrow(/styles/);
  await SW.installer(undefined, { ...VITE, maintenant: t0 + SW.REFUS_MAX_MS + 1 });
  expect(b.coquille().size).toBe(SW.SHELL.length);
  expect(b.boites.has(SW.CACHE_REFUS)).toBe(false);   // la publication suivante repart de zéro
});
test('⚠️ une marque d’une AUTRE version n’est jamais tolérée, même longtemps après un premier refus', async () => {
  const autre = () => lire(publie, 'js/faits.js').toString().replace(/coquille:[0-9a-f]{10}/, 'coquille:0123456789');
  monter((f) => (f === 'js/faits.js' ? autre() : null));
  await expect(SW.installer(undefined, { ...VITE, maintenant: 1e12 })).rejects.toThrow(/faits/);
  await expect(SW.installer(undefined, { ...VITE, maintenant: 1e12 + 5 * SW.REFUS_MAX_MS })).rejects.toThrow(/faits/);
});
test('un script de `vendor/` d’une autre version n’entre pas : la page le refuserait', async () => {
  monter((f) => (f === 'vendor/supabase.js' ? 'self.ancien = 1;' : null));
  await expect(SW.installer(undefined, VITE)).rejects.toThrow(/supabase/);
});
test('⚠️ « Réessayer » a effacé le cache pendant l’installation : elle échoue, elle ne se croit pas complète', async () => {
  const b = monter((f) => { if (f === 'index.html') b.boites.delete(SW.CACHE_V2); return null; });
  await expect(SW.installer(undefined, VITE)).rejects.toThrow(/coquille incomplète/);
});
test('une réfection refusée ne laisse pas la page devant une coquille à trous', async () => {
  const b = monter((f) => (f === 'js/app.js' ? 'coupé' : null));
  const vrai = global.setTimeout;
  global.setTimeout = (fn) => vrai(fn, 0);
  try { await SW.refaireLaCoquille(); } finally { global.setTimeout = vrai; }
  expect(b.coquille().size).toBeGreaterThan(0);
  expect(b.coquille().has('./')).toBe(false);
  expect(b.coquille().has('./index.html')).toBe(false);
});
test('⚠️ hors de la coquille (bilans, 3D) : un script d’une autre version se sert, mais ne se garde pas', async () => {
  const attente = () => new Promise((r) => setTimeout(r, 30));
  let autre = true;
  const b = monter((f) => (f === 'js/bilan3d.js' && autre ? '/*coquille:0123456789*/' : null));
  const req = { url: 'https://t.test/js/bilan3d.js' };
  expect(await (await SW.servirRessource(req, { waitUntil: () => {} })).text()).toBe('/*coquille:0123456789*/');
  await attente();
  expect(b.coquille().has(req.url)).toBe(false);
  autre = false;
  await SW.servirRessource(req, { waitUntil: () => {} });
  await attente();
  expect(await b.coquille().get(req.url).clone().text()).toBe(lire(publie, 'js/bilan3d.js').toString());
  autre = true;   // la publication d'après, pendant que cette version sert encore : la relecture en arrière-plan n'écrase rien
  await SW.servirRessource(req, { waitUntil: () => {} });
  await attente();
  expect(await b.coquille().get(req.url).clone().text()).not.toBe('/*coquille:0123456789*/');
});
test('le dépôt, sans l’outil : rien à vérifier (local, bancs)', () => {
  expect(fs.readFileSync(path.join(V2, 'service-worker.js'), 'utf8')).toMatch(/^const EMPREINTES = null;$/m);
});

describe('« Réessayer » répare', () => {
  const secours = (o) => {
    const j = { effaces: [], recharge: 0 };
    const racine = { setTimeout, console, location: { origin: 'https://t.test' }, THApp: {},
      fetch: async () => { if (!o.reseau) throw new TypeError('muet'); return new Response('x', { status: 200, headers: { 'content-type': o.type || 'application/javascript' } }); },
      navigator: { serviceWorker: { getRegistration: async () => o.inscription || null } },
      caches: { keys: async () => ['trainhub-v2-017ddcc60b', 'autre-chose'], delete: async (n) => { j.effaces.push(n); return true; } } };
    const src = fs.readFileSync(path.join(V2, 'js/secours.js'), 'utf8').replace(/typeof self !== 'undefined' \? self : globalThis/, '__racine');
    vm.runInNewContext(src, { __racine: racine, module: undefined, Promise, Date });
    return racine.THSecours.reparer(() => { j.recharge++; }).then(() => j);
  };
  test('le cache des fichiers de l’app se vide, lui seul, puis la page se recharge', async () => {
    expect(await secours({ reseau: true })).toEqual({ effaces: ['trainhub-v2-017ddcc60b'], recharge: 1 });
  });
  test('une nouvelle version s’installe : on l’attend, on n’efface rien ; si elle échoue, on répare', async () => {
    const sw = (fin) => { const n = { state: 'installing', addEventListener: (_, f) => setTimeout(() => { n.state = fin; f(); }, 5) }; return { installing: n }; };
    expect(await secours({ reseau: true, inscription: sw('activated') })).toEqual({ effaces: [], recharge: 1 });
    expect(await secours({ reseau: true, inscription: sw('redundant') })).toEqual({ effaces: ['trainhub-v2-017ddcc60b'], recharge: 1 });
  });
  test('sans réseau, ou derrière la page d’un portail de wifi : rien ne se vide, la page se recharge', async () => {
    expect(await secours({ reseau: false })).toEqual({ effaces: [], recharge: 1 });
    expect(await secours({ reseau: true, type: 'text/html' })).toEqual({ effaces: [], recharge: 1 });
  });
  test('l’écran de secours ne touche jamais à la base de l’appareil ni à l’inscription du service worker', () => {
    const code = fs.readFileSync(path.join(V2, 'js/secours.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    expect(code).not.toMatch(/indexedDB|localStorage|unregister|deleteDatabase/);
  });
});

test('la coquille vidée se refait derrière la page servie par le réseau, une seule fois à la fois', async () => {
  const b = monter();
  const attendus = [];
  const event = { waitUntil: (p) => attendus.push(p) };
  const [page] = await Promise.all([SW.servirCoquille({ url: 'https://t.test/' }, event), SW.servirRessource({ url: 'https://t.test/js/app.js' }, event)]);
  expect(page.status).toBe(200);
  expect(attendus.length).toBe(1);
  await attendus[0];
  expect(b.coquille().size).toBe(SW.SHELL.length);
});

describe('la nouvelle version prend la main pendant qu’une page s’ouvre', () => {
  // Le vrai `activer`, dans un bac à lui ; `noms` : les caches présents au passage.
  const passage = async (noms) => {
    const envoyes = [], ecoutes = {};
    const self = { location: { origin: 'https://t.test' }, addEventListener: (t, f) => { ecoutes[t] = f; }, skipWaiting: () => {},
      clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m) => envoyes.push(m) }] } };
    const caches = { keys: async () => noms.concat(SW.CACHE_V2), delete: async () => true };
    vm.runInNewContext(lire(publie, 'service-worker.js').toString(), { self, caches, Date, Promise, URL, Map, Set, console, module: undefined });
    let fini; ecoutes.activate({ waitUntil: (p) => { fini = p; } });
    await fini;
    return envoyes;
  };
  // Le vrai `secours.js` ; `suite(page)` joue l'ordre des faits.
  const page = (suite) => {
    const ecoutes = {}, j = { recharge: 0 };
    const sur = (t, f) => { (ecoutes[t] = ecoutes[t] || []).push(f); };
    const racine = { console, setTimeout, addEventListener: () => {}, THApp: {}, location: { origin: 'https://t.test', reload: () => { j.recharge++; } },
      document: { readyState: 'interactive', addEventListener: sur }, navigator: { serviceWorker: { addEventListener: sur } } };
    const horloge = { t: 1000 };
    const src = fs.readFileSync(path.join(V2, 'js/secours.js'), 'utf8').replace(/typeof self !== 'undefined' \? self : globalThis/, '__racine');
    vm.runInNewContext(src, { __racine: racine, module: undefined, Promise, Date: { now: () => horloge.t } });
    suite({ a: (t) => { horloge.t = t; }, scriptsFinis: () => ecoutes.DOMContentLoaded.forEach((f) => f()), message: (d) => ecoutes.message.forEach((f) => f({ data: d })) });
    return j.recharge;
  };
  test('le service worker dit l’heure du passage aux pages présentes ; à la première installation, rien', async () => {
    const m = await passage(['trainhub-v2-ancienne', 'autre-chose']);
    expect(m.length).toBe(1);
    expect(m[0]).toEqual({ type: 'version', quand: expect.any(Number) });
    expect(await passage([])).toEqual([]);
    expect(await passage(['autre-chose'])).toEqual([]);
  });
  test('⚠️ DISCRIMINANT — passage pendant l’ouverture : la page se recharge, que le message arrive avant ou après la fin des scripts', () => {
    expect(page((p) => { p.message({ type: 'version', quand: 1000 }); })).toBe(1);
    expect(page((p) => { p.a(1200); p.scriptsFinis(); p.a(1300); p.message({ type: 'version', quand: 1100 }); })).toBe(1);
  });
  test('⚠️ une page déjà ouverte n’est jamais rechargée ; un autre message non plus', () => {
    expect(page((p) => { p.a(1200); p.scriptsFinis(); p.a(9000); p.message({ type: 'version', quand: 8000 }); })).toBe(0);
    expect(page((p) => { p.message({ type: 'repos', geste: 'passer' }); p.message(null); })).toBe(0);
  });
});

test('⚠️ un fichier hors de la coquille (le film, les bilans) se redemande au réseau : la copie d’avant que le navigateur garde quatre heures ne sert jamais', async () => {
  const d = monter(), reseau = global.fetch, url = 'https://t.test/annee/film.css', table = JSON.parse(lire(publie, 'service-worker.js').toString().match(/^const EMPREINTES = (\{.*\});$/m)[1]);
  // le navigateur de trainbase.dev : sans consigne, il rend la version d'avant sans rien demander
  global.fetch = async (r, o) => (o && /^(no-cache|reload|no-store)$/.test(o.cache) ? reseau(r) : new Response('/* avant */\n/*coquille:0123456789*/', { status: 200, headers: { 'content-type': 'text/css' } }));
  const rendu = await (await SW.servirRessource({ url: url }, { waitUntil: () => {} })).text();
  expect(rendu).toContain('coquille:' + table['./annee/film.css']);
  await new Promise((r) => setTimeout(r, 20));
  // une image n'a pas de marque : c'est la relecture en arrière-plan qui l'amène à jour
  const image = { url: 'https://t.test/annee/nuages.webp' }, cache = await caches.open(SW.CACHE_V2);
  await cache.put(image, new Response('avant', { status: 200, headers: { 'content-type': 'image/webp' } }));
  expect(await (await SW.servirRessource(image, { waitUntil: () => {} })).text()).toBe('avant');
  await new Promise((r) => setTimeout(r, 20));
  expect((await (await cache.match(image)).arrayBuffer()).byteLength).toBe(lire(V2, 'annee/nuages.webp').length);
  expect(d.essais['annee/nuages.webp']).toBe(1);
});
