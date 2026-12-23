/** @jest-environment node */
//
// v2/service-worker.js — la garde et le désempoisonnement (chantier 20).
//
// CONFIGURATION DISCRIMINANTE (CADRAGE-V2 §2 quater) : **la réponse redirigée**.
// Elle est un 200, elle est `ok`, son type est normal, son corps est le bon
// octet pour octet. `redirected` est la SEULE propriété qui la distingue d'une
// réponse saine — mesuré au chantier 19 :
//
//     /index.html → { status: 200, ok: true, type: 'basic', redirected: true }
//     /           → { status: 200, ok: true, type: 'basic', redirected: false }
//
// Sur une réponse NON redirigée — c'est-à-dire sur un serveur qui ne
// canonicalise pas, ou hors ligne — la garde et son absence sont
// INDISTINGUABLES. C'est exactement pourquoi le défaut a survécu au chantier 18,
// dont le banc coupait le serveur.

const SW = require('../../v2/service-worker.js');

// `redirected` est en lecture seule sur une Response construite : le seul moyen
// d'obtenir en Node l'objet que le navigateur produit derrière un 308 est de
// masquer l'accesseur. Tout le reste de la réponse est réel.
function marquer(r) {
  Object.defineProperty(r, 'redirected', { value: true, configurable: true });
  const cloner = r.clone.bind(r);
  // Dans un navigateur, le clone d'une réponse redirigée est redirigé lui aussi.
  // Sans ça, le double mentirait : une mise en cache de `reponse.clone()` sans
  // désempoisonnement passerait pour propre, et le banc validerait le défaut.
  Object.defineProperty(r, 'clone', { value: () => marquer(cloner()), configurable: true });
  return r;
}

function redirigee(corps, init) {
  return marquer(new Response(corps, init));
}

const COQUILLE = '<!doctype html><html lang="fr"><body><div id="vue"></div></body></html>';

describe('utilisable — la garde', () => {
  test('REJETTE la réponse redirigée, qui est par ailleurs parfaitement valide', () => {
    const r = redirigee(COQUILLE, { status: 200, statusText: 'OK' });

    // Tout ce qu'un test pressé regarderait dit « bonne réponse » :
    expect(r.ok).toBe(true);
    expect(r.status).toBe(200);
    expect(r.type).not.toBe('error');

    // …et pourtant elle rend l'app inaccessible si on la sert à une navigation.
    expect(SW.utilisable(r)).toBe(false);
  });

  test('ACCEPTE la même réponse sans la marque — la garde ne rejette pas tout', () => {
    const r = new Response(COQUILLE, { status: 200, statusText: 'OK' });
    expect(r.redirected).toBe(false);
    expect(SW.utilisable(r)).toBe(true);
  });

  test('rejette l’absence : undefined, null, une entrée de cache manquante', () => {
    expect(SW.utilisable(undefined)).toBe(false);
    expect(SW.utilisable(null)).toBe(false);
  });

  test('rejette ce qui n’est pas un 200 plein : 206 partiel, 304, 404, 500', () => {
    for (const status of [206, 304, 404, 500]) {
      const r = new Response(status === 304 ? null : COQUILLE, { status });
      expect(SW.utilisable(r)).toBe(false);
    }
  });

  test('rejette les types opaques : `error` et `opaqueredirect`', () => {
    // Ces types ne se construisent pas en Node ; `utilisable` est un prédicat
    // pur, on lui donne la forme exacte que le navigateur produit.
    const erreur = { ok: false, status: 0, redirected: false, type: 'error' };
    const opaque = { ok: false, status: 0, redirected: false, type: 'opaqueredirect' };
    expect(SW.utilisable(erreur)).toBe(false);
    expect(SW.utilisable(opaque)).toBe(false);

    // Le piège : un `opaqueredirect` qu'on aurait cru bon parce qu'on ne
    // regarde que le type.
    const menteur = { ok: true, status: 200, redirected: false, type: 'opaqueredirect' };
    expect(SW.utilisable(menteur)).toBe(false);
  });
});

describe('desempoisonner — la reconstruction', () => {
  test('retire la marque et rend le corps IDENTIQUE, octet pour octet', async () => {
    const sale = redirigee(COQUILLE, {
      status: 200,
      statusText: 'OK',
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Repere': 'garde' }
    });

    const propre = await SW.desempoisonner(sale);

    expect(propre.redirected).toBe(false);
    expect(SW.utilisable(propre)).toBe(true);
    expect(propre.status).toBe(200);
    expect(propre.statusText).toBe('OK');
    expect(propre.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(propre.headers.get('X-Repere')).toBe('garde');

    // Le corps : comparé en octets, pas en texte — c'est la garantie qui compte.
    const attendus = new Uint8Array(await new Response(COQUILLE).arrayBuffer());
    const obtenus = new Uint8Array(await propre.arrayBuffer());
    expect(obtenus.length).toBe(attendus.length);
    expect(Array.from(obtenus)).toEqual(Array.from(attendus));
  });

  test('laisse passer TELLE QUELLE une réponse saine — pas de copie inutile', async () => {
    const saine = new Response(COQUILLE, { status: 200 });
    const rendue = await SW.desempoisonner(saine);
    expect(rendue).toBe(saine); // la même instance, corps non consommé
  });

  test('laisse passer l’absence sans lever — le gestionnaire doit rester sans piège', async () => {
    await expect(SW.desempoisonner(null)).resolves.toBeNull();
    await expect(SW.desempoisonner(undefined)).resolves.toBeUndefined();
  });
});

describe('la coquille mise en cache à l’installation', () => {
  test('les indispensables font partie du SHELL — sinon l’installation échouerait toujours', () => {
    for (const url of SW.INDISPENSABLES) expect(SW.SHELL).toContain(url);
  });

  // 56-1 (la forge) — hors ligne, l'app garde ses polices : chaque fichier de
  // `v2/fonts/` est dans la coquille, et chaque police que la feuille de style
  // appelle aussi. Une police oubliée ici retomberait sur la police système,
  // sans bruit, à la première séance sans réseau.
  test('les polices de la feuille de style sont toutes dans la coquille, servies par l’app', () => {
    const fs = require('fs');
    const path = require('path');
    const V2 = path.join(__dirname, '../../v2');
    const fichiers = fs.readdirSync(path.join(V2, 'fonts')).filter((f) => /\.woff2$/.test(f));
    const css = fs.readFileSync(path.join(V2, 'styles.css'), 'utf8');
    const appelees = Array.from(css.matchAll(/url\(\s*["']?([^"')]+\.woff2)["']?\s*\)/g)).map((m) => m[1]);
    expect(fichiers.length).toBe(8);   // 95 : + Archivo (variable), la police de « Ton année »
    expect(appelees.slice().sort()).toEqual(fichiers.map((f) => '/fonts/' + f).sort());
    for (const f of fichiers) expect(SW.SHELL).toContain('./fonts/' + f);
    expect(fs.existsSync(path.join(V2, 'fonts/OFL.txt'))).toBe(true);
    // Aucune police en ligne : ni Google Fonts, ni autre origine.
    expect(css).not.toMatch(/fonts\.googleapis|fonts\.gstatic|@import/);
  });

  test('la trappe de sortie reste courte et tapable à la main', () => {
    expect(SW.CHEMIN_SORTIE).toBe('/__sw-off');
    expect(SW.CHEMIN_SORTIE.startsWith('/')).toBe(true);
  });

  test('la page de sortie est construite en mémoire, sans rien fetcher', () => {
    const page = SW.PAGE_SORTIE(['3 cache(s) de l’application', 'service worker désinscrit'], false);
    expect(page).toContain('Données effacées');
    expect(page).toContain('3 cache(s) de l’application');
    expect(page).toContain('service worker désinscrit');
    // Aucune ressource externe : la page doit s'afficher quand tout est cassé.
    expect(page).not.toMatch(/<script|<link[^>]+href|src=/i);
  });

  test('elle AVERTIT quand des données locales sont parties, et se tait sinon', () => {
    expect(SW.PAGE_SORTIE(['1 cache(s)'], true)).toContain('pas encore monté');
    expect(SW.PAGE_SORTIE(['1 cache(s)'], false)).not.toContain('pas encore monté');
  });
});

// ── LA TRAPPE EFFACE TOUT, ET ELLE REND TOUJOURS LA MAIN (chantier 35, D4) ──
//
// CONFIGURATION DISCRIMINANTE : **une base IndexedDB qui reste BLOQUÉE**. Une
// page de l'app encore ouverte tient une connexion ; `deleteDatabase` part alors
// en `blocked` et n'appelle NI `onsuccess` NI `onerror` — jamais. Un `await`
// dessus ferait pendre la trappe, c'est-à-dire la seule sortie d'un appareil
// cassé (règle en tête de `service-worker.js`).
//
// Avec une base qui répond, la version avec délai et la version sans sont
// INDISTINGUABLES. Le seul banc qui les sépare est celui-ci.
describe('la trappe /__sw-off', () => {
  const vraiCaches = global.caches;
  const vraiIDB = global.indexedDB;
  const vraiSelf = global.self;
  let efface;

  const papierCaches = (noms) => ({
    keys: async () => noms.slice(),
    delete: async (n) => { efface.caches.push(n); return true; }
  });
  // `mode` : 'ok' répond, 'bloquee' ne répond JAMAIS, 'erreur' échoue.
  const papierIDB = (bases, mode) => ({
    databases: bases === null ? undefined : async () => bases.map((n) => ({ name: n })),
    deleteDatabase: (nom) => {
      const d = {};
      // 'muette' : le navigateur ne rappelle JAMAIS — le pire cas, celui que
      // seul le délai peut dénouer. 'bloquee' : il appelle `onblocked`, et la
      // trappe doit rendre TOUT DE SUITE sans attendre le délai.
      if (mode !== 'muette') {
        setTimeout(() => {
          if (mode === 'bloquee') { if (d.onblocked) d.onblocked(); return; }
          efface.bases.push(nom);
          if (mode === 'erreur') { if (d.onerror) d.onerror(); }
          else if (d.onsuccess) d.onsuccess();
        }, 0);
      }
      return d;
    }
  });

  beforeEach(() => {
    efface = { caches: [], bases: [], desinscrit: 0 };
    global.self = { registration: { unregister: async () => { efface.desinscrit++; return true; } } };
  });
  afterEach(() => {
    global.caches = vraiCaches; global.indexedDB = vraiIDB; global.self = vraiSelf;
  });

  test('elle efface les caches ET les bases, se désinscrit, et le dit', async () => {
    global.caches = papierCaches(['trainhub-v2-030', 'trainhub-v2-032']);
    global.indexedDB = papierIDB(['trainhub-v2'], 'ok');
    const page = await (await SW.seDesinstaller()).text();
    expect(efface.caches).toEqual(['trainhub-v2-030', 'trainhub-v2-032']);
    expect(efface.bases).toEqual(['trainhub-v2']);
    expect(efface.desinscrit).toBe(1);
    expect(page).toContain('2 cache(s)');
    expect(page).toContain('trainhub-v2');
    expect(page).toContain('file d’envoi');
    expect(page).toContain('pas encore monté');
  });

  test('⚠️ UNE BASE MUETTE POUR TOUJOURS NE FAIT PAS PENDRE LA TRAPPE', async () => {
    global.caches = papierCaches(['trainhub-v2-032']);
    global.indexedDB = papierIDB(['trainhub-v2'], 'muette');
    const debut = Date.now();
    const page = await (await SW.seDesinstaller()).text();
    // Elle rend, et elle rend en QUELQUES SECONDES — pas « un jour ». Le
    // plafond est absolu : mesuré contre `DELAI_IDB`, il suivrait un délai
    // porté à une heure et ne prouverait plus rien.
    expect(Date.now() - debut).toBeLessThan(8000);
    expect(SW.DELAI_IDB).toBeLessThanOrEqual(5000);
    expect(efface.desinscrit).toBe(1);
    // Et elle ne ment pas : la base est nommée comme NON effacée.
    expect(page).toContain('NON effacées');
    expect(page).toContain('ferme les autres onglets');
    expect(page).not.toContain('pas encore monté');
  }, 15000);

  // ⚠️ `onblocked` EST LE CAS RÉEL — un autre onglet de Trainbase tient la base.
  // Le navigateur le SIGNALE : la trappe doit rendre tout de suite, sans faire
  // patienter l'utilisateur le temps du délai devant un écran vide.
  test('une base signalée `blocked` rend TOUT DE SUITE, sans attendre le délai', async () => {
    global.caches = papierCaches([]);
    global.indexedDB = papierIDB(['trainhub-v2'], 'bloquee');
    const debut = Date.now();
    const page = await (await SW.seDesinstaller()).text();
    expect(Date.now() - debut).toBeLessThan(SW.DELAI_IDB);
    expect(efface.bases).toEqual([]);
    expect(page).toContain('NON effacées');
  }, 15000);

  // CPT-6 (23/12/2026) — les photos et le pouls ne sont que sur le téléphone, et ne peuvent pas empêcher l'app de s'ouvrir.
  test('elle laisse les photos de progression et le pouls, et le dit', async () => {
    global.caches = papierCaches([]);
    global.indexedDB = papierIDB(['trainhub-v2', 'trainhub-photos-u1', 'trainhub-pouls-u1'], 'ok');
    const page = await (await SW.seDesinstaller()).text();
    expect(efface.bases).toEqual(['trainhub-v2']);
    expect(page).toContain('photos de progression');
  });

  test('ouvrir le lien n’efface rien : la page demande, avec un vrai bouton', () => {
    const page = SW.PAGE_CONFIRMATION();
    expect(page).toContain('<form method="post" action="/__sw-off">');
    expect(page).toContain('Ne rien effacer');
    expect(page).toContain('Ce qui n’est pas encore envoyé sera perdu');
  });

  test('seul le bouton de cette page efface', () => {
    global.self = { location: { origin: 'https://app.test' } };
    const ok = { method: 'POST', referrer: 'https://app.test/__sw-off' };
    expect(SW.sortieConfirmee(ok)).toBe(true);
    expect(SW.sortieConfirmee(Object.assign({}, ok, { method: 'GET' }))).toBe(false);
    ['', 'https://ailleurs.test/__sw-off', 'https://app.test/profil', 'about:client'].forEach((referrer) => {
      expect(SW.sortieConfirmee({ method: 'POST', referrer })).toBe(false);
    });
  });

  test('caches en échec : elle répond quand même, et efface le reste', async () => {
    global.caches = { keys: async () => { throw new Error('quota'); }, delete: async () => true };
    global.indexedDB = papierIDB(['trainhub-v2'], 'ok');
    const page = await (await SW.seDesinstaller()).text();
    expect(page).toContain('effacement partiel');
    expect(efface.bases).toEqual(['trainhub-v2']);
    expect(efface.desinscrit).toBe(1);
  });
});

// ── LE BANC DE PAPIER ───────────────────────────────────────────────────────
//
// `installer`, `servirCoquille` et `servirRessource` lisent `caches` et `fetch`
// dans la portée globale. On leur donne donc un cache de papier et un réseau de
// papier — et on les fait jouer sans navigateur, en CI, à chaque `npm test`.
// Le banc navigateur (`tests/banc/sw-navigation.js`) reste la preuve ; celui-ci
// est le filet qui tourne tous les jours.

function clef(c) { return typeof c === 'string' ? c : c.url; }

function cacheDePapier(entrees) {
  const magasin = new Map(Object.entries(entrees || {}));
  return {
    magasin: magasin,
    match: async (c) => magasin.get(clef(c)),
    put: async (c, r) => { magasin.set(clef(c), r); }
  };
}

// Un réseau qui CANONICALISE, comme Cloudflare Pages : tout ce qu'il rend est
// marqué `redirected`. C'est la configuration discriminante, au banc de papier.
function reseauDePapier(options) {
  const o = options || {};
  const journal = [];
  const faux = async (cible) => {
    const url = clef(cible);
    journal.push(url);
    if (o.muet) throw new TypeError('Failed to fetch');
    if (o.manquants && o.manquants.indexOf(url) !== -1) return new Response('', { status: 404 });
    if (o.partiels && o.partiels.indexOf(url) !== -1) {
      // 200 ≠ ok : un 206 est `ok`, et pourtant ce n'est pas un fichier entier.
      return redirigee('morceau', { status: 206, statusText: 'Partial Content' });
    }
    return redirigee('contenu de ' + url, { status: 200, statusText: 'OK' });
  };
  faux.journal = journal;
  return faux;
}

function installerBanc(cache, reseau) {
  global.caches = { open: async () => cache };
  global.fetch = reseau;
}

describe('installer — reprise et revalidation (17/12/2026)', () => {
  const vraiFetch = global.fetch;
  afterEach(() => { global.fetch = vraiFetch; delete global.caches; });
  const propre = (url) => new Response('contenu de ' + url, { status: 200 });
  function reseauQuiNote() {
    const vus = [];
    const faux = async (cible, init) => { vus.push({ url: clef(cible), init }); return propre(clef(cible)); };
    faux.vus = vus;
    return faux;
  }

  test('un nom de cache ESTAMPÉ peut reprendre, la valeur de repli du dépôt jamais', () => {
    expect(SW.peutReprendre('trainhub-v2-0123456789')).toBe(true);
    expect(SW.peutReprendre('trainhub-v2-a1b2c3d4e5')).toBe(true);
    expect(SW.peutReprendre('trainhub-v2-310')).toBe(false);
    expect(SW.peutReprendre(SW.CACHE_V2)).toBe(false);          // le littéral du dépôt n'est pas estampé
    expect(SW.peutReprendre('trainhub-v2-0123456789x')).toBe(false);
    expect(SW.peutReprendre('trainhub-v2-ABCDEF0123')).toBe(false);
  });
  test('les fichiers sont REVALIDÉS (no-cache), jamais rechargés en plein (reload)', async () => {
    const cache = cacheDePapier();
    const reseau = reseauQuiNote();
    installerBanc(cache, reseau);
    await SW.installer(false);
    expect(reseau.vus.length).toBe(SW.SHELL.length);
    reseau.vus.forEach((v) => expect([v.url, v.init && v.init.cache]).toEqual([v.url, 'no-cache']));
  });
  test('reprise : seul ce qui manque se télécharge', async () => {
    const cache = cacheDePapier();
    SW.SHELL.slice(0, SW.SHELL.length - 3).forEach((u) => cache.magasin.set(u, propre(u)));
    const reseau = reseauQuiNote();
    installerBanc(cache, reseau);
    await SW.installer(true);
    expect(reseau.vus.map((v) => v.url)).toEqual(SW.SHELL.slice(-3));
    expect(cache.magasin.size).toBe(SW.SHELL.length);
  });
  test('reprise : une entrée présente mais INVALIDE (redirigée) est retéléchargée', async () => {
    const cache = cacheDePapier();
    SW.SHELL.forEach((u) => cache.magasin.set(u, propre(u)));
    const mauvaise = './js/app.js';
    cache.magasin.set(mauvaise, redirigee('empoisonnée', { status: 200, statusText: 'OK' }));
    const reseau = reseauQuiNote();
    installerBanc(cache, reseau);
    await SW.installer(true);
    expect(reseau.vus.map((v) => v.url)).toEqual([mauvaise]);
    expect(cache.magasin.get(mauvaise).redirected).toBe(false);
  });
  test('sans reprise (cache non estampé), tout se télécharge même si le cache est plein', async () => {
    const cache = cacheDePapier();
    SW.SHELL.forEach((u) => cache.magasin.set(u, propre(u)));
    const reseau = reseauQuiNote();
    installerBanc(cache, reseau);
    await SW.installer();            // CACHE_V2 du dépôt : non estampé
    expect(reseau.vus.length).toBe(SW.SHELL.length);
  });
  test('l’installation reste échec fermé : un fichier qui manque ET n’est pas en cache fait échouer', async () => {
    const cache = cacheDePapier();
    SW.SHELL.filter((u) => u !== './js/app.js').forEach((u) => cache.magasin.set(u, propre(u)));
    installerBanc(cache, reseauDePapier({ manquants: ['./js/app.js'] }));
    await expect(SW.installer(true)).rejects.toThrow(/coquille incomplète/);
  });
});

describe('installer — ce qui entre dans le cache', () => {
  const vraiFetch = global.fetch;
  afterEach(() => { global.fetch = vraiFetch; delete global.caches; });

  test('DÉSEMPOISONNE à l’entrée : aucune entrée mise en cache n’est redirigée', async () => {
    const cache = cacheDePapier();
    installerBanc(cache, reseauDePapier());

    await SW.installer();

    expect(cache.magasin.size).toBe(SW.SHELL.length);
    for (const [url, r] of cache.magasin) {
      expect([url, r.redirected]).toEqual([url, false]);
      expect([url, SW.utilisable(r)]).toEqual([url, true]);
    }
  });

  test('un indispensable MANQUANT fait échouer l’installation — elle sera retentée', async () => {
    const cache = cacheDePapier();
    installerBanc(cache, reseauDePapier({ manquants: ['./js/app.js'] }));

    await expect(SW.installer()).rejects.toThrow(/coquille incomplète/);
  });

  test('un indispensable PRÉSENT mais INVALIDE fait échouer l’installation aussi', async () => {
    // L'état trouvé sur l'appareil au chantier 19 : le cache se croyait complet.
    // Une entrée présente ne suffit pas ; elle doit être servable.
    const cache = cacheDePapier();
    installerBanc(cache, reseauDePapier({ partiels: ['./index.html'] }));

    await expect(SW.installer()).rejects.toThrow(/coquille incomplète/);
    expect(cache.magasin.has('./index.html')).toBe(true); // présente, et pourtant refusée
  });

  test('⚠️ TOUT fichier de la coquille manquant fait échouer l’installation — config.js, client.js… (échec fermé)', async () => {
    // Avant « Démarrage sans page blanche », seuls index.html et app.js étaient exigés : un cache sans config.js
    // était déclaré installé, et l'app hors ligne plantait en page blanche.
    for (const url of ['./js/config.js', './js/client.js', './icons/icon-512.png', './js/secours.js']) {
      const cache = cacheDePapier();
      installerBanc(cache, reseauDePapier({ manquants: [url] }));
      await expect(SW.installer()).rejects.toThrow(/coquille incomplète.*/);
    }
  });

  test('un script servi en text/html (portail captif, repli de l’hébergeur) refuse l’installation', async () => {
    const cache = cacheDePapier();
    const reseau = async (cible) => {
      const url = clef(cible);
      if (url === './js/config.js') {
        return new Response('<html>portail</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
      return redirigee('contenu de ' + url, { status: 200, statusText: 'OK' });
    };
    installerBanc(cache, reseau);
    await expect(SW.installer()).rejects.toThrow(/config\.js/);
    expect(cache.magasin.has('./js/config.js')).toBe(false);   // jamais mis en cache
  });

  test('config.js, client.js et l’écran de secours sont dans la coquille', () => {
    for (const u of ['./js/config.js', './js/client.js', './js/secours.js']) expect(SW.SHELL).toContain(u);
  });
});

describe('typeCoherent / utilisable — le type doit correspondre au fichier', () => {
  const html = () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
  const js = () => new Response('var a=1', { status: 200, headers: { 'Content-Type': 'text/javascript' } });
  test('un .js en text/html n’est pas utilisable, un .js en javascript l’est', () => {
    expect(SW.utilisable(html(), 'https://x.test/js/config.js')).toBe(false);
    expect(SW.utilisable(js(), 'https://x.test/js/config.js')).toBe(true);
  });
  test('une page HTML reste utilisable comme page ; sans url on ne juge pas le type', () => {
    expect(SW.utilisable(html(), './index.html')).toBe(true);
    expect(SW.utilisable(html(), './')).toBe(true);
    expect(SW.utilisable(html())).toBe(true);
  });
  test('servirRessource ne sert pas un .js empoisonné en cache : le réseau reprend la main', async () => {
    const cache = cacheDePapier();
    cache.magasin.set('https://x.test/js/config.js', html());
    global.caches = { open: async () => cache };
    const vraiFetch = global.fetch;
    global.fetch = async () => js();
    try {
      const r = await SW.servirRessource({ url: 'https://x.test/js/config.js', clone: () => null });
      expect(await r.text()).toBe('var a=1');
    } finally { global.fetch = vraiFetch; delete global.caches; }
  });
});

describe('servirCoquille — le réseau est la porte de sortie', () => {
  const vraiFetch = global.fetch;
  afterEach(() => { global.fetch = vraiFetch; delete global.caches; });

  test('coquille SAINE en cache : servie telle quelle, sans toucher au réseau', async () => {
    const saine = new Response(COQUILLE, { status: 200 });
    const cache = cacheDePapier({ './index.html': saine });
    const reseau = reseauDePapier();
    installerBanc(cache, reseau);

    const rendue = await SW.servirCoquille({ url: 'https://t.test/semaine/2026-08-24' });

    expect(rendue).toBe(saine);
    expect(reseau.journal).toEqual([]); // le réseau qui PEND ne peut pas nous bloquer
  });

  test('coquille EMPOISONNÉE en cache : le réseau reprend la main', async () => {
    // Le défaut du chantier 19, en une assertion : l'entrée est là, elle est
    // 200, elle est `ok` — et la servir rendrait l'app inaccessible.
    const sale = redirigee(COQUILLE, { status: 200 });
    const cache = cacheDePapier({ './index.html': sale });
    const reseau = reseauDePapier();
    installerBanc(cache, reseau);

    const rendue = await SW.servirCoquille({ url: 'https://t.test/' });

    expect(rendue).not.toBe(sale);
    expect(reseau.journal[0]).toBe('https://t.test/');   // la page d'abord ; la coquille se refait derrière (23/12/2026)
  });

  test('coquille ABSENTE : le réseau est tenté', async () => {
    const cache = cacheDePapier();
    const reseau = reseauDePapier();
    installerBanc(cache, reseau);

    const rendue = await SW.servirCoquille({ url: 'https://t.test/' });

    expect(rendue.status).toBe(200);
    expect(reseau.journal[0]).toBe('https://t.test/');
  });

  test('rien en cache ET réseau muet : une ERREUR EXPLICITE, jamais une attente sans issue', async () => {
    const cache = cacheDePapier();
    installerBanc(cache, reseauDePapier({ muet: true }));

    const rendue = await SW.servirCoquille({ url: 'https://t.test/' });

    expect(rendue.type).toBe('error'); // Response.error(), pas une promesse pendante
  });
});

describe('servirRessource — servir vite, revalider derrière', () => {
  const vraiFetch = global.fetch;
  afterEach(() => { global.fetch = vraiFetch; delete global.caches; });

  const souffler = () => new Promise((r) => setTimeout(r, 0));

  // ⚠️ 117 (audit du 16/10, 06 #8) — UN CACHE, UNE VERSION : un fichier de la coquille ne se met plus à jour par la
  // bande (il versait la version suivante dans le cache de celle en place). Il était remplacé ici : c'était le défaut.
  test('⚠️ DISCRIMINANT — un fichier de la COQUILLE : rendu tout de suite, et ni le réseau ni le cache ne bougent', async () => {
    const saine = new Response('ancien', { status: 200 });
    const cache = cacheDePapier({ 'https://t.test/js/app.js': saine });
    const reseau = reseauDePapier();
    installerBanc(cache, reseau);

    const req = { url: 'https://t.test/js/app.js' };
    const rendue = await SW.servirRessource(req);
    expect(rendue).toBe(saine); // pas d'attente du réseau

    await souffler();
    expect(reseau.journal).toEqual([]);
    expect(cache.magasin.get('https://t.test/js/app.js')).toBe(saine);
  });

  test('chaque fichier de SHELL est reconnu comme coquille ; un fichier hors coquille ne l’est pas', () => {
    SW.SHELL.forEach((p) => expect([p, SW.estDeLaCoquille('https://t.test' + p.replace(/^\./, ''))]).toEqual([p, true]));
    expect(SW.estDeLaCoquille('https://t.test/fonts/OFL.txt')).toBe(false);
  });

  test('hors de la coquille : rendu tout de suite, et la revalidation ne repollue pas le cache', async () => {
    const saine = new Response('ancien', { status: 200 });
    const cache = cacheDePapier({ 'https://t.test/fonts/OFL.txt': saine });
    installerBanc(cache, reseauDePapier());

    const req = { url: 'https://t.test/fonts/OFL.txt' };
    const rendue = await SW.servirRessource(req);
    expect(rendue).toBe(saine); // pas d'attente du réseau

    await souffler();
    const relue = cache.magasin.get('https://t.test/fonts/OFL.txt');
    expect(relue).not.toBe(saine);           // remplacée par la version fraîche
    expect(relue.redirected).toBe(false);    // et désempoisonnée
  });

  test('entrée de la coquille empoisonnée : le réseau répond, et la coquille se refait par l’installation (jamais par la bande)', async () => {
    const sale = redirigee('vieux', { status: 200 });
    const cache = cacheDePapier({ 'https://t.test/styles.css': sale });
    installerBanc(cache, reseauDePapier());

    const rendue = await SW.servirRessource({ url: 'https://t.test/styles.css' });
    expect(rendue).not.toBe(sale);

    await SW.refaireLaCoquille();
    expect(cache.magasin.get('https://t.test/styles.css')).toBe(sale);   // la réponse servie n'est pas rangée telle quelle
    expect(cache.magasin.get('./styles.css').redirected).toBe(false);
  });
});

describe('les pages publiques — jamais la coquille', () => {
  const vraiSelf = global.self;
  beforeAll(() => { global.self = { location: { origin: 'https://x.test' } }; });
  afterAll(() => { global.self = vraiSelf; });
  // Module NEUF : les tests de la trappe ont posé `retire`, qui rend le gestionnaire muet pour tout (le test serait creux).
  let neuf;
  beforeAll(() => { jest.isolateModules(() => { neuf = require('../../v2/service-worker.js'); }); });
  const navigation = (chemin) => {
    const appels = [];
    neuf.repondre({ request: { url: 'https://x.test' + chemin, method: 'GET', mode: 'navigate' }, respondWith: (p) => { appels.push(1); p.catch(() => null); } });
    return appels.length;
  };
  test('/confidentialite, /mentions-legales, /sante (et leur .html) : le service worker ne répond pas', () => {
    ['/confidentialite', '/mentions-legales', '/sante', '/suppression-compte', '/confidentialite.html', '/mentions-legales.html', '/sante.html', '/suppression-compte.html']
      .forEach((c) => expect(navigation(c)).toBe(0));
  });
  test('TÉMOIN : une vue de l’app (/semaine/…) reçoit toujours la coquille', () => {
    expect(navigation('/semaine/2026-09-07')).toBe(1);
  });
});

describe('les données ne se mettent jamais en cache (/api/, Supabase, Edge Functions)', () => {
  const vraiSelf = global.self;
  beforeAll(() => { global.self = { location: { origin: 'https://x.test' } }; });
  afterAll(() => { global.self = vraiSelf; });
  let neuf;
  beforeAll(() => { jest.isolateModules(() => { neuf = require('../../v2/service-worker.js'); }); });
  const reponses = (url, methode) => {
    let n = 0;
    neuf.repondre({ request: { url, method: methode || 'GET', mode: 'cors' }, respondWith: (p) => { n++; p.catch(() => null); } });
    return n;
  };
  test('le pont du widget, une fonction Edge et Supabase vont au réseau : le service worker ne répond pas', () => {
    expect(reponses('https://x.test/api/widget?j=abc')).toBe(0);
    expect(reponses('https://x.test/functions/v1/demander-coach')).toBe(0);
    expect(reponses('https://x.supabase.co/rest/v1/profiles')).toBe(0);
  });
  test('TÉMOIN : un fichier ordinaire du même domaine reçoit toujours sa réponse', () => {
    expect(reponses('https://x.test/styles.css')).toBe(1);
  });
});
