/** @jest-environment node */
//
// D1 (lot « aucune perte de séance ») — UN SEUL ONGLET ÉCRIT SUR L'APPAREIL.
//
// LE CONSTAT (scénario A) : la file d'envoi (`attente`), le brouillon de séance, le profil à envoyer, la file du groupe
// et la routine en cours d'édition sont chacun UN enregistrement réécrit en entier depuis la mémoire de la page.
// Deux onglets : le dernier qui écrit gagne, la séance de l'autre disparaît du disque (`remplacerTout` vide puis
// réécrit). Aucun `navigator.locks` ne les séparait.
//
// LE BANC : un faux IndexedDB à UN disque partagé par deux « onglets » (deux chargements de `cache.js`), et un faux
// gestionnaire de verrous Web Locks partagé (exclusif, `ifAvailable`, `signal`).

function fauxDisque() {
  const disque = {};
  const magasin = (nom) => (disque[nom] = disque[nom] || new Map());
  const cle = (e) => (e.cle !== undefined ? e.cle : e.id);
  const connexion = () => ({
    objectStoreNames: { contains: () => true },
    createObjectStore() { return { createIndex() {} }; },
    close() {},
    transaction(noms) {
      const ecritures = [];
      const tx = {
        error: null,
        objectStore(nom) {
          const m = magasin(nom);
          const req = (v) => { const r = {}; setTimeout(() => { r.result = v; if (r.onsuccess) r.onsuccess(); }, 0); return r; };
          return {
            put(e) { ecritures.push(() => m.set(cle(e), JSON.parse(JSON.stringify(e)))); },
            delete(c) { ecritures.push(() => m.delete(c)); },
            clear() { ecritures.push(() => m.clear()); },
            get(c) { return req(m.has(c) ? m.get(c) : undefined); },
            getAll() { return req(Array.from(m.values())); },
            count() { return req(m.size); }
          };
        }
      };
      setTimeout(() => { ecritures.forEach((f) => f()); if (tx.oncomplete) tx.oncomplete(); }, 1);
      return tx;
    }
  });
  let premiere = true;
  return {
    disque,
    indexedDB: {
      open() {
        const req = {};
        setTimeout(() => {
          req.result = connexion();
          if (premiere && req.onupgradeneeded) { premiere = false; req.onupgradeneeded({ target: { result: req.result } }); }
          req.onsuccess();
        }, 0);
        return req;
      }
    }
  };
}

// Un gestionnaire de verrous partagé : un verrou exclusif par nom, tenu tant que le rappel n'a pas fini.
function fauxVerrous() {
  const tenus = new Set();
  return {
    tenus,
    request(nom, options, rappel) {
      if (typeof options === 'function') { rappel = options; options = {}; }
      return new Promise((resoudre, rejeter) => {
        const prendre = () => { tenus.add(nom); Promise.resolve(rappel({ name: nom })).then(resoudre, rejeter); };
        if (!tenus.has(nom)) return prendre();
        if (options.ifAvailable) return Promise.resolve(rappel(null)).then(resoudre, rejeter);
        if (options.signal) {
          options.signal.addEventListener('abort', () => { const e = new Error('abandonné'); e.name = 'AbortError'; rejeter(e); });
        }
      });
    }
  };
}

function onglet(f, verrous) {
  jest.resetModules();
  global.indexedDB = f.indexedDB;
  if (verrous) global.navigator = { locks: verrous }; else delete global.navigator;
  delete global.THCache;
  require('../../v2/js/cache.js');
  return global.THCache;
}

const surDisque = (f, m) => Array.from((f.disque[m] || new Map()).keys());

describe('D1 — un seul onglet écrit (Web Locks)', () => {
  afterEach(() => { delete global.indexedDB; delete global.THCache; delete global.navigator; });

  test('⚠️ DISCRIMINANT (scénario A) — le second onglet, à la mémoire périmée, n’efface pas la séance du premier', async () => {
    const f = fauxDisque(), v = fauxVerrous();
    const A = onglet(f, v);
    const aEcrit = A.devenirEcrivain ? await A.devenirEcrivain(20) : undefined;
    await A.ecrireAttente([{ cle: 'seances:S', table: 'seances', id: 'S' }]);
    const B = onglet(f, v);
    // L'onglet B a lu la file AVANT que A n'y pose S : il repart d'une file vide et pose une pesée.
    if (B.devenirEcrivain) await B.devenirEcrivain(20);
    await B.ecrireAttente([{ cle: 'pesees:P', table: 'pesees', id: 'P' }]).catch(() => {});
    expect(surDisque(f, 'attente')).toEqual(['seances:S']);
    expect(aEcrit).toBe(true);
  });

  test('le second onglet se dit lecteur, et SES écritures sont refusées (LECTEUR), brouillon et profil compris', async () => {
    const f = fauxDisque(), v = fauxVerrous();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    await A.ecrireBrouillon('seance', { id: 'S' });
    await A.ecrireMeta('profil-a-envoyer', { x: 1 });
    const B = onglet(f, v);
    expect(await B.devenirEcrivain(20)).toBe(false);
    expect(B.estLecteur()).toBe(true);
    for (const ecrire of [
      () => B.ecrireAttente([]), () => B.ecrireBrouillon('seance', null), () => B.ecrireMeta('profil-a-envoyer', null),
      () => B.remplacerTout('seances', []), () => B.ecrireLot('seances', [{ id: 'x' }])
    ]) {
      await expect(ecrire()).rejects.toMatchObject({ code: 'LECTEUR' });
    }
    expect(surDisque(f, 'brouillon')).toEqual(['seance']);
    expect(surDisque(f, 'meta')).toEqual(['profil-a-envoyer']);
    expect(await B.lireBrouillon('seance')).toEqual({ id: 'S' });   // il lit toujours
  });

  test('un rechargement : le verrou de l’ancienne page tombe, la nouvelle devient écrivain', async () => {
    const f = fauxDisque(), v = fauxVerrous();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    v.tenus.clear();                      // l'ancienne page est morte
    const B = onglet(f, v);
    expect(await B.devenirEcrivain(20)).toBe(true);
    await B.ecrireAttente([{ cle: 'a:1' }]);
    expect(surDisque(f, 'attente')).toEqual(['a:1']);
  });

  test('sans navigator.locks : la page n’écrit pas (pas de repli sans garantie), et le dit', async () => {
    const f = fauxDisque();
    const A = onglet(f, null);
    expect(await A.devenirEcrivain(20)).toBe(false);
    expect(A.estLecteur()).toBe(true);
    await expect(A.ecrireAttente([{ cle: 'a:1' }])).rejects.toMatchObject({ code: 'LECTEUR' });
  });

  test('« Quitter » (viderTout) reste possible depuis une page lecteur : c’est un geste explicite', async () => {
    const f = fauxDisque(), v = fauxVerrous();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    await A.ecrireAttente([{ cle: 'a:1' }]);
    const B = onglet(f, v); await B.devenirEcrivain(20);
    await B.viderTout();
    expect(surDisque(f, 'attente')).toEqual([]);
  });

  test('avant toute décision, les écritures passent (tests et outils) ; la décision est prise par l’app à l’entrée', async () => {
    const f = fauxDisque();
    const A = onglet(f, null);
    await A.ecrireAttente([{ cle: 'a:1' }]);
    expect(surDisque(f, 'attente')).toEqual(['a:1']);
  });
});

// ── Déc. 116 — « Utiliser ici » : la fenêtre qui PERD le verrou passe en lecture, l'autre le prend ────────────────
// Un gestionnaire de verrous qui connaît `steal` : le détenteur voit sa promesse rejetée (AbortError), comme Web Locks.
function verrousAvecSteal() {
  let detenteur = null;
  return {
    request(nom, options, rappel) {
      return new Promise((resoudre, rejeter) => {
        const prendre = () => {
          const moi = { rejeter };
          detenteur = moi;
          Promise.resolve(rappel({ name: nom })).then((v) => { if (detenteur === moi) detenteur = null; resoudre(v); }, rejeter);
        };
        if (!detenteur) return prendre();
        if (options.steal) { const ancien = detenteur; detenteur = null; const e = new Error('volé'); e.name = 'AbortError'; ancien.rejeter(e); return prendre(); }
        if (options.ifAvailable) return Promise.resolve(rappel(null)).then(resoudre, rejeter);
        if (options.signal) options.signal.addEventListener('abort', () => { const e = new Error('abandonné'); e.name = 'AbortError'; rejeter(e); });
      });
    }
  };
}
function fauxCanaux() {
  const ouverts = [];
  return class Canal {
    constructor(nom) { this.nom = nom; this.ecouteurs = []; ouverts.push(this); }
    postMessage(data) {
      ouverts.filter((c) => c !== this && c.nom === this.nom).forEach((c) => setTimeout(() => {
        const ev = { data };
        if (c.onmessage) c.onmessage(ev);
        c.ecouteurs.forEach((f) => f(ev));
      }, 0));
    }
    addEventListener(t, f) { this.ecouteurs.push(f); }
    removeEventListener(t, f) { this.ecouteurs = this.ecouteurs.filter((x) => x !== f); }
  };
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

describe('déc. 116 — « Utiliser ici »', () => {
  afterEach(() => { delete global.indexedDB; delete global.THCache; delete global.navigator; delete global.BroadcastChannel; });

  test('⚠️ la fenêtre dont le verrou est PRIS passe en lecture et refuse toute écriture IndexedDB', async () => {
    const f = fauxDisque(), v = verrousAvecSteal();
    global.BroadcastChannel = undefined;                 // pas de canal : la prise est directe
    const A = onglet(f, v); await A.devenirEcrivain(20);
    await A.ecrireBrouillon('seance', { id: 'S' });
    let perdu = 0; A.surPerteDuVerrou(() => { perdu++; });
    const B = onglet(f, v);
    expect(await B.devenirEcrivain(20)).toBe(false);
    expect(await B.prendreLaMain(50)).toBe(true);
    await attendre(10);
    expect(A.estLecteur()).toBe(true);
    expect(perdu).toBe(1);
    await expect(A.ecrireBrouillon('seance', { id: 'ECRASE' })).rejects.toMatchObject({ code: 'LECTEUR' });
    await expect(A.ecrireAttente([{ cle: 'x:1' }])).rejects.toMatchObject({ code: 'LECTEUR' });
    expect(await B.lireBrouillon('seance')).toEqual({ id: 'S' });
    await B.ecrireAttente([{ cle: 'b:1' }]);
    expect(surDisque(f, 'attente')).toEqual(['b:1']);
  });

  test('le message part, l\u2019autre fenêtre enregistre PUIS rend le verrou, sans attendre les 2 s', async () => {
    const f = fauxDisque(), v = verrousAvecSteal();
    global.BroadcastChannel = fauxCanaux();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    const ordre = [];
    A.avantDeRendre(async () => { ordre.push('enregistre'); await A.ecrireBrouillon('seance', { id: 'S2' }); });
    A.surPerteDuVerrou(() => ordre.push('rendu'));
    const B = onglet(f, v);                               // même BroadcastChannel (global), autre module
    expect(await B.devenirEcrivain(20)).toBe(false);
    const t0 = Date.now();
    expect(await B.prendreLaMain(2000)).toBe(true);
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(ordre).toEqual(['enregistre', 'rendu']);
    expect(await B.lireBrouillon('seance')).toEqual({ id: 'S2' });
    expect(A.estLecteur()).toBe(true);
  });

  test('l\u2019autre fenêtre ne répond pas (page gelée) : `steal` après le délai', async () => {
    const f = fauxDisque(), v = verrousAvecSteal();
    global.BroadcastChannel = fauxCanaux();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    A.avantDeRendre(() => new Promise(() => {}));        // ne finit jamais : la page est gelée
    const B = onglet(f, v); await B.devenirEcrivain(20);
    const t0 = Date.now();
    expect(await B.prendreLaMain(150)).toBe(true);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(140);
    await attendre(10);
    expect(A.estLecteur()).toBe(true);
    await expect(A.ecrireBrouillon('seance', {})).rejects.toMatchObject({ code: 'LECTEUR' });
  });

  test('une écriture refusée est signalée (la carte vibre) ; sans navigator.locks, aucune prise de main possible', async () => {
    const f = fauxDisque(), v = verrousAvecSteal();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    const B = onglet(f, v); await B.devenirEcrivain(20);
    let refus = 0; B.surRefusDEcriture(() => { refus++; });
    await expect(B.ecrireAttente([])).rejects.toMatchObject({ code: 'LECTEUR' });
    expect(refus).toBe(1);
    const C = onglet(f, null);
    await C.devenirEcrivain(20);
    expect(C.peutPrendreLaMain()).toBe(false);
    expect(await C.prendreLaMain(10)).toBe(false);
    expect(C.estLecteur()).toBe(true);
  });
});


// 27/12/2026 — un fichier partagé quand l'app est déjà ouverte : la main se demande, elle ne se prend jamais.
describe('la main demandée sans forcer', () => {
  afterEach(() => { delete global.indexedDB; delete global.THCache; delete global.navigator; delete global.BroadcastChannel; });
  const deux = async (avant) => {
    const f = fauxDisque(), v = verrousAvecSteal();
    global.BroadcastChannel = fauxCanaux();
    const A = onglet(f, v); await A.devenirEcrivain(20);
    A.avantDeRendre(avant);
    const B = onglet(f, v); await B.devenirEcrivain(20);
    return { A, B };
  };

  test('tout est enregistré, puis le verrou est rendu', async () => {
    let force = null;
    const { A, B } = await deux(async (sansForcer) => { force = sansForcer; return true; });
    expect(await B.demanderLaMainSansForcer(500)).toBe(true);
    expect([force, A.estLecteur(), B.estLecteur()]).toEqual([true, true, false]);
  });

  test('⚠️ une saisie ouverte, ou un disque qui refuse : l’autre fenêtre garde la main, et répond tout de suite', async () => {
    for (const avant of [async () => false, async () => { throw new Error('disque'); }]) {
      const { A, B } = await deux(avant);
      const t0 = Date.now();
      expect(await B.demanderLaMainSansForcer(2000)).toBe(false);
      expect(Date.now() - t0).toBeLessThan(1000);
      expect([A.estLecteur(), B.estLecteur()]).toEqual([false, true]);
    }
  });

  test('⚠️ une fenêtre endormie n’est jamais forcée ; réveillée trop tard, elle garde le verrou', async () => {
    let reveiller;
    const { A, B } = await deux(() => new Promise((r) => { reveiller = r; }));
    expect(await B.demanderLaMainSansForcer(60)).toBe(false);
    expect(A.estLecteur()).toBe(false);
    reveiller(true);
    await attendre(20);
    expect([A.estLecteur(), B.estLecteur()]).toEqual([false, true]);
  });
});
