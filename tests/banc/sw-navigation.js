#!/usr/bin/env node
//
// tests/banc/sw-navigation.js — le banc du service worker, en navigateur réel.
//
// ⚠️ CONFIGURATION DISCRIMINANTE (CADRAGE-V2 §2 quater) :
//
//        SERVEUR QUI CANONICALISE · SERVICE WORKER INSTALLÉ · SERVEUR ALLUMÉ
//
// Les trois à la fois. Sur un serveur qui ne redirige pas `/index.html`, ou
// serveur coupé, la garde `redirected` et son absence donnent EXACTEMENT le
// même résultat — c'est pour ça que le défaut a traversé le chantier 18, dont
// le banc ne testait que « serveur coupé ».
//
// Ces scénarios ne tournent pas sous Jest : un service worker demande un vrai
// navigateur, un vrai cycle install/activate et une vraie origine.
//
//   node tests/banc/sw-navigation.js            (tout)
//   node tests/banc/sw-navigation.js 3          (un seul scénario)
//
// Sortie : une ligne par vérification, et un code de retour non nul si l'une
// échoue — pour que la campagne de mutation puisse s'en servir.

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require(path.join(__dirname, '../../node_modules/playwright-core'));
// 59-4 — tout navigateur de test passe par la garde réseau (aucune requête vers la vraie base).
const Garde = require(path.join(__dirname, 'garde-reseau.js'));
const { creer } = require(path.join(__dirname, '../../v2-atelier/banc/serveur-pages.js'));

const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
// 203 — `BANC_RACINE` : rejouer le banc sur un autre dossier publié (la copie minifiée de tests/banc/ouverture.js).
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '../../v2');
// 168 : pas de port fixe — posé à la première écoute, puis gardé (le scénario 7 ré-écoute le même).
let PORT = Number(process.env.BANC_PORT || 0);
let BASE = '';

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// 96 — TOUTE ÉVALUATION EST BORNÉE. Un `page.evaluate` sans limite pend aussi
// longtemps que la page (ou le service worker) ne répond pas : sous charge, le
// banc entier restait suspendu sur une seule. Passé `BORNE_EVAL_MS`, l'évaluation
// est REJETÉE — les appels qui avaient un `.catch` retombent sur leur valeur de
// repli, les autres font échouer le scénario avec un message lisible, au lieu de
// pendre. Ce que chaque évaluation lit ne change pas.
const BORNE_EVAL_MS = 15000;
// Scénario 5 : le plafond d'attente de l'activation du nouveau service worker (86 : 20 s).
const PLAFOND_ACTIVATION_MS = 20000;
function evaluer(cible, fn, arg) {
  let minuteur;
  const borne = new Promise((_, refuser) => {
    minuteur = setTimeout(() => refuser(new Error('évaluation sans réponse en ' + BORNE_EVAL_MS / 1000 + ' s')), BORNE_EVAL_MS);   // plafond (143) : la borne d'une évaluation, l'état gagne dès qu'il vient
  });
  return Promise.race([cible.evaluate(fn, arg), borne]).finally(() => clearTimeout(minuteur));
}
let echecs = 0;

function verifier(nom, condition, detail) {
  const ok = !!condition;
  if (!ok) echecs++;
  console.log('   ' + (ok ? '✅' : '❌') + ' ' + nom + (detail ? '  — ' + detail : ''));
  return ok;
}

// 135 — L'ÉTAT, PAS LA DURÉE. `swPose` : le service worker de la page est actif ET activé, plus rien en
// installation ni en attente, et il contrôle la page — l'installation (la coquille mise en cache) est finie.
// C'est l'état que les 1,5 s fixes d'après `controller !== null` laissaient le temps de venir.
const swPose = (page, ms) => page.waitForFunction(async () => {
  const r = await navigator.serviceWorker.getRegistration();
  return !!r && !!r.active && r.active.state === 'activated' && !r.installing && !r.waiting && !!navigator.serviceWorker.controller;
}, null, { timeout: ms || 20000, polling: 100 }).catch(() => {});

// Attend qu'un état vienne, lu par le banc (un prédicat asynchrone de `waitForFunction` rend une promesse, donc « vrai » tout de suite).
async function jusqua(lireEtat, plafondMs) {
  const fin = Date.now() + plafondMs;
  while (Date.now() < fin) {
    if (await lireEtat()) return true;
    await attendre(200);   // le pas d'une attente d'état
  }
  return false;
}

async function ouvrir(page, chemin) {
  let erreur = null;
  await page.goto(BASE + chemin, { waitUntil: 'domcontentloaded', timeout: 12000 })
    .catch((e) => { erreur = (e.message.split('\n')[0] || '').slice(0, 60); });
  // 135 — la page chargée (`load` : la coquille et ses scripts, servis par le réseau ou le service worker),
  // plus 1,5 s fixes. Une navigation ratée (page d'erreur) n'a rien à attendre : la mesure qui suit le dit.
  if (!erreur) await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
  const vue = await evaluer(page, () => ({
    titre: document.title,
    sections: document.querySelectorAll('section').length
  })).catch(() => ({ titre: null, sections: 0 }));
  return { erreur: erreur, sections: vue.sections, titre: vue.titre };
}

const etatCache = (page) => evaluer(page, async () => {
  const noms = await caches.keys();
  const sortie = { noms: noms, entrees: 0, redirigees: [] };
  for (const nom of noms) {
    const c = await caches.open(nom);
    for (const req of await c.keys()) {
      sortie.entrees++;
      const r = await c.match(req);
      if (r && r.redirected) sortie.redirigees.push(new URL(req.url).pathname);
    }
  }
  return sortie;
}).catch((e) => ({ erreur: String(e).slice(0, 60) }));

async function session(fn, options) {
  const opts = options || {};
  const serveur = creer({ racine: opts.racine || RACINE, canonicalise: opts.canonicalise !== false, statuts: opts.statuts });
  PORT = await require('./verrou.js').ecouter(serveur, PORT); BASE = 'http://127.0.0.1:' + PORT;
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const ctx = await nav.newContext({ viewport: { width: 360, height: 760 } });
  const page = await ctx.newPage();
  try { await fn(page, ctx, serveur); }
  finally { await nav.close(); await new Promise((r) => serveur.close(r)); }
}

// Installe le service worker et attend qu'il contrôle la page.
async function installerSW(page) {
  // La navigation peut ÉCHOUER — c'est même le but au scénario 5, où le service
  // worker installé est celui du chantier 18. Le banc ne doit pas s'arrêter là :
  // c'est la mesure qui suit qui juge, pas le harnais.
  await page.goto(BASE + '/', { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 15000 })
    .catch(() => {});
  await swPose(page);   // 135 — l'installation finie, plus 1,5 s
}

// Un dossier servi qui EST `v2/`, à un fichier près : le service worker. Des
// liens symboliques pour tout le reste — l'app testée reste la vraie app, seul
// le service worker est celui qu'on veut éprouver. Écrire dans ce dossier, c'est
// DÉPLOYER : le serveur relit le fichier à chaque requête.
function racineAvecSW(contenu) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-v2-'));
  for (const entree of fs.readdirSync(RACINE)) {
    if (entree === 'service-worker.js') continue;
    fs.symlinkSync(path.join(RACINE, entree), path.join(dossier, entree));
  }
  fs.writeFileSync(path.join(dossier, 'service-worker.js'), contenu);
  return dossier;
}

const deployer = (dossier, contenu) =>
  fs.writeFileSync(path.join(dossier, 'service-worker.js'), contenu);

const lire = (f) => fs.readFileSync(f, 'utf8');

const SCENARIOS = [
{ n: 1, titre: 'serveur qui canonicalise + SW installé + serveur ALLUMÉ -> la navigation passe',
  run: () => session(async (page) => {
    await installerSW(page);
    const racine = await ouvrir(page, '/');
    verifier('la racine se charge', !racine.erreur && racine.sections > 0,
      racine.erreur || racine.sections + ' sections');
    const vue = await ouvrir(page, '/semaine/2026-08-24');
    verifier('une URL de vue se charge', !vue.erreur && vue.sections > 0,
      vue.erreur || vue.sections + ' sections');
  })},

{ n: 2, titre: 'aucune réponse servie à une navigation ne porte `redirected`',
  run: () => session(async (page) => {
    await installerSW(page);
    // On interroge directement ce que le service worker servirait.
    const verdict = await evaluer(page, async () => {
      const c = await caches.open((await caches.keys())[0]);
      const r = await c.match('/index.html');
      return r ? { existe: true, redirected: r.redirected, status: r.status, ok: r.ok } : { existe: false };
    });
    verifier('la coquille en cache existe', verdict.existe, JSON.stringify(verdict));
    verifier('elle n’est PAS marquée redirigée', verdict.existe && !verdict.redirected,
      'redirected=' + verdict.redirected);
    verifier('et elle reste un 200 valide', verdict.status === 200 && verdict.ok === true,
      'status=' + verdict.status);
  })},

{ n: 3, titre: 'aucune entrée du cache ne porte `redirected` après installation',
  run: () => session(async (page) => {
    await installerSW(page);
    const etat = await etatCache(page);
    verifier('le cache est rempli', etat.entrees > 0, etat.entrees + ' entrées');
    verifier('aucune entrée redirigée', etat.redirigees && etat.redirigees.length === 0,
      (etat.redirigees || []).join(', ') || 'aucune');
  })},

{ n: 4, titre: 'entrée absente, vide ou en erreur -> le réseau est tenté',
  run: () => session(async (page) => {
    await installerSW(page);
    // On empoisonne le cache À LA MAIN avec ce que le chantier 18 y mettait :
    // une réponse 200, `ok`, `basic`, mais redirigée.
    const pose = await evaluer(page, async () => {
      const c = await caches.open((await caches.keys())[0]);
      // `/index.html` tout court serait servi PAR LE SERVICE WORKER depuis le
      // cache, donc propre. On ajoute une chaîne de requête : elle rate le
      // cache, part au réseau, suit le 308 de la canonicalisation, et revient
      // avec la marque. C'est exactement la réponse que le chantier 18 stockait.
      const r = await fetch('/index.html?poison=1');
      await c.put('/index.html', r);
      const relu = await c.match('/index.html');
      return { redirected: relu.redirected, status: relu.status, ok: relu.ok, type: relu.type };
    });
    verifier('cache empoisonné pour le test', pose.redirected === true, JSON.stringify(pose));
    const apres = await ouvrir(page, '/');
    verifier('la navigation passe QUAND MÊME (réseau)', !apres.erreur && apres.sections > 0,
      apres.erreur || apres.sections + ' sections');
    // Et cache entièrement vidé : idem, le réseau prend le relais.
    await evaluer(page, async () => { for (const n of await caches.keys()) await caches.delete(n); });
    const vide = await ouvrir(page, '/semaine/2026-08-24');
    verifier('cache vidé : la navigation passe aussi', !vide.erreur && vide.sections > 0,
      vide.erreur || vide.sections + ' sections');
  })},

{ n: 5, titre: 'sortie de l’état cassé : l’app revient au premier rechargement qui suit l’installation du nouveau service worker',
  // LE SCÉNARIO DU §6 POINT 3 — celui qui manquait. Il ne part PAS du service
  // worker corrigé : il installe celui du chantier 18, CONSTATE que l'app est
  // cassée, déploie la correction, et compte les rechargements.
  //
  // ⚠️ Une page dont la navigation a échoué est une page d'erreur du navigateur :
  // origine opaque, ni `caches` ni `localStorage`. Toute mesure se prend donc
  // AVANT la casse ou APRÈS le retour, jamais pendant.
  run: async () => {
    const CASSE = lire(path.join(__dirname, 'fixtures/sw-chantier-18.js'));
    const CORRIGE = lire(path.join(RACINE, 'service-worker.js'));
    const dossier = racineAvecSW(CASSE);
    await session(async (page) => {
      // Première visite : elle réussit (le service worker n'est pas encore là),
      // et c'est elle qui l'installe. Des données utilisateur sont posées au
      // passage : tout ce chantier vise à ne PAS avoir à les effacer.
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await evaluer(page, () => localStorage.setItem('banc-marqueur', 'données précieuses'));
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 15000 })
        .catch(() => {});
      await swPose(page);   // 135 — l'installation du chantier 18 finie (sa coquille en cache), plus 1,5 s

      const etat = await evaluer(page, async () => {
        const noms = await caches.keys();
        if (!noms.length) return { aucun: true };
        const r = await (await caches.open(noms[0])).match('/index.html');
        return r ? { redirected: r.redirected, status: r.status, ok: r.ok, type: r.type } : { absente: true };
      }).catch((e) => ({ erreur: String(e).slice(0, 60) }));
      verifier('le chantier 18 met en cache une réponse REDIRIGÉE',
        etat.redirected === true, JSON.stringify(etat));

      const casse = await ouvrir(page, '/semaine/2026-08-24');
      verifier('et l’app en devient INACCESSIBLE, réseau présent',
        !!casse.erreur || casse.sections === 0,
        casse.erreur || casse.sections + ' sections — LE BANC NE REPRODUIT PLUS LE DÉFAUT');

      deployer(dossier, CORRIGE);   // ← la correction est mise en ligne

      // On compte les rechargements. Aucun effacement, aucun réglage touché.
      // 86 — le 1er rechargement déclenche la mise à jour du service worker ; le 2ᵉ ne vaut
      // que s'il suit l'ACTIVATION du nouveau (sur téléphone, mettre la coquille en cache
      // prend quelques secondes ; un rechargement trop tôt retombe sur l'ancien). On attend
      // donc cet état, plafond 20 s, au lieu d'un délai fixe.
      const versionCorrigee = (CORRIGE.match(/const CACHE_V2 = '([^']+)'/) || [])[1];
      const nouveauActif = async () => {
        for (const w of page.context().serviceWorkers()) {
          const v = await evaluer(w, () => (typeof CACHE_V2 === 'string' && self.serviceWorker
            && self.serviceWorker.state === 'activated') ? CACHE_V2 : null).catch(() => null);
          if (v && v === versionCorrigee) return true;
        }
        return false;
      };
      let revenue = 0, actif = null;
      for (let i = 1; i <= 4 && !revenue; i++) {
        const v = await ouvrir(page, '/');
        if (!v.erreur && v.sections > 0) { revenue = i; break; }
        if (actif === null) {
          const t0 = Date.now(), fin = t0 + PLAFOND_ACTIVATION_MS;
          actif = false;
          while (Date.now() < fin && !(actif = await nouveauActif())) await attendre(200);   // le pas d'une attente d'état
          // 96 — la mesure, dans le journal : c'est elle qui dit si le plafond est juste.
          console.log('      (activation du nouveau service worker : ' + (actif ? (Date.now() - t0) + ' ms' : 'jamais') +
            ', plafond ' + PLAFOND_ACTIVATION_MS / 1000 + ' s)');
          if (!actif) break;
        }
      }
      verifier('l’app revient au premier rechargement qui suit l’installation du nouveau service worker (2 au plus)',
        revenue > 0 && revenue <= 2,
        revenue ? 'revenue au rechargement n°' + revenue
          : actif === false ? 'le nouveau service worker (' + versionCorrigee + ') n’est jamais devenu actif en 20 s'
            : 'toujours cassée après 4 rechargements');

      const fin = await evaluer(page, async () => {
        const sales = [];
        for (const n of await caches.keys()) {
          const c = await caches.open(n);
          for (const req of await c.keys()) {
            const r = await c.match(req);
            if (r && r.redirected) sales.push(n + new URL(req.url).pathname);
          }
        }
        return { marqueur: localStorage.getItem('banc-marqueur'), sales: sales };
      }).catch((e) => ({ erreur: String(e).slice(0, 60) }));
      verifier('sans que rien n’ait été effacé à la main',
        fin.marqueur === 'données précieuses', 'marqueur = ' + JSON.stringify(fin.marqueur));
      verifier('et le cache est ressorti propre',
        !!fin.sales && fin.sales.length === 0,
        (fin.sales || [fin.erreur]).join(', ') || 'aucune entrée redirigée');
    }, { racine: dossier });
  }},

{ n: 6, titre: 'trappe /__sw-off : elle demande, efface ce qui peut casser l’app, garde les photos, désinscription, réponse servie',
  run: () => session(async (page) => {
    await installerSW(page);
    const avant = await etatCache(page);
    verifier('un cache existe avant', avant.entrees > 0, avant.entrees + ' entrées');

    // ⚠️ LA BASE, PAS SEULEMENT LES CACHES (chantier 35, D4). La trappe ne
    // vidait que les caches ; `trainhub-v2` — séances, séries, brouillon de
    // séance en cours et FILE D'ÉCRITURE — survivait. Or c'est là que se loge ce
    // qui empêche l'app de s'ouvrir. On ferme la connexion avant de tirer la
    // trappe : une base tenue ouverte part en `blocked`, et c'est le scénario
    // que couvre `tests/unit/v2-service-worker.test.js`.
    const bases = await evaluer(page, () => new Promise((res) => {
      const r = indexedDB.open('trainhub-v2', 3);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('seances')) db.createObjectStore('seances', { keyPath: 'id' });
      };
      r.onsuccess = () => { r.result.close(); res('ouverte'); };
      r.onerror = () => res('erreur');
      setTimeout(() => res('delai'), 4000);   // plafond (143) : la borne d'une course (Promise.race), l'état gagne dès qu'il vient
    }));
    verifier('une base locale existe avant', bases === 'ouverte', String(bases));

    // CPT-6 (23/12/2026) — ouvrir le lien n'efface rien ; ce qui n'est que sur le téléphone reste, même après le bouton.
    await evaluer(page, () => new Promise((res) => { const r = indexedDB.open('trainhub-photos-banc', 1); r.onsuccess = () => { r.result.close(); res(); }; r.onerror = () => res(); }));
    const trappe = await ouvrir(page, '/__sw-off');
    const intact = await evaluer(page, async () => ({ caches: (await caches.keys()).length, bases: (await indexedDB.databases()).map((d) => d.name).sort().join(','), bouton: !!document.querySelector('form button') }));
    verifier('ouvrir la trappe n’efface rien, elle demande', intact.caches > 0 && /trainhub-v2/.test(intact.bases) && intact.bouton, JSON.stringify(intact));
    await Promise.all([page.waitForNavigation(), page.click('form button')]);
    const texte = await evaluer(page, () => document.body ? document.body.innerText : '').catch(() => '');
    verifier('la trappe répond', !trappe.erreur, trappe.erreur || 'servie');
    verifier('elle dit ce qu’elle a fait', /service worker/i.test(texte), texte.split('\n')[0]);
    const apres = await evaluer(page, async () => {
      const noms = await caches.keys();
      const detail = {};
      for (const n of noms) detail[n] = (await (await caches.open(n)).keys()).length;
      return { caches: noms.length, detail: detail,
               sw: (await navigator.serviceWorker.getRegistrations()).length,
               controle: !!navigator.serviceWorker.controller };
    });
    verifier('caches vidés', apres.caches === 0,
      apres.caches + ' restant(s) ' + JSON.stringify(apres.detail) +
      ' · contrôlé=' + apres.controle);
    verifier('service worker désinscrit', apres.sw === 0, apres.sw + ' restant(s)');
    const restantes = await evaluer(page, async () => {
      if (typeof indexedDB.databases !== 'function') return 'indisponible';
      return (await indexedDB.databases()).map((d) => d.name).join(',') || 'aucune';
    }).catch((e) => String(e).slice(0, 60));
    verifier('base locale effacée, les photos de progression gardées', restantes === 'trainhub-photos-banc' || restantes === 'indisponible',
      'bases restantes : ' + restantes);
    verifier('et la page dit ce qui est parti',
      /Données effacées/.test(texte) && /cache/.test(texte) && /trainhub-v2/.test(texte),
      texte.replace(/\s+/g, ' ').slice(0, 130));
    const retour = await ouvrir(page, '/');
    verifier('et l’app se relance derrière', !retour.erreur && retour.sections > 0,
      retour.erreur || retour.sections + ' sections');
  })},

{ n: 7, titre: 'NON-RÉGRESSION chantier 18 : serveur COUPÉ -> la coquille est servie',
  run: () => session(async (page, ctx, serveur) => {
    await installerSW(page);
    await new Promise((r) => serveur.close(r));      // le serveur meurt pour de bon
    // 135 — plus de 600 ms ici : `close` ne rend la main qu'une fois toutes les connexions fermées — l'état voulu.
    // `/saisie` et `/routine/nouvelle` sont des URL de NAVIGATION comme les
    // autres : le service worker doit leur servir la coquille. Ajoutées au
    // chantier 21, avec les vues qui les portent.
    for (const chemin of ['/', '/semaine/2026-08-24', '/progression', '/progression/bilans',
                          '/saisie', '/routine/nouvelle']) {
      const v = await ouvrir(page, chemin);
      verifier('hors ligne ' + chemin, !v.erreur && v.sections > 0,
        v.erreur || v.sections + ' sections');
    }
    // 56-1 (la forge) — hors ligne, les polices viennent du cache du service
    // worker : chacune des sept faces se charge, serveur coupé. Une police
    // absente du cache échouerait ici (et l'app retomberait, sans bruit, sur
    // la police système).
    const polices = await evaluer(page, async () => {
      const faces = Array.from(document.fonts).filter((f) => /Barlow/.test(f.family));
      await Promise.all(faces.map((f) => f.load().catch(() => null)));
      return faces.map((f) => f.family.replace(/"/g, '') + ' ' + f.weight + ' ' + f.status);
    }).catch((e) => [String(e).slice(0, 80)]);
    verifier('hors ligne, les sept faces Barlow se chargent depuis le cache',
      polices.length === 7 && polices.every((f) => / loaded$/.test(f)), JSON.stringify(polices));
    await require('./verrou.js').ecouter(serveur, PORT);  // pour le `finally`
  })},

{ n: 8, titre: 'une nouvelle version déployée app ouverte : bandeau, « Recharger » donne la nouvelle, rien n’est effacé (88)',
  run: async () => {
    const ACTUEL = lire(path.join(RACINE, 'service-worker.js'));
    const NOUVEAU = ACTUEL.replace(/const CACHE_V2 = '([^']+)'/, "const CACHE_V2 = '$1-banc-nouvelle'");
    const versionNouvelle = (NOUVEAU.match(/const CACHE_V2 = '([^']+)'/) || [])[1];
    const dossier = racineAvecSW(ACTUEL);
    await session(async (page) => {
      const majVisible = () => evaluer(page, () => { const b = document.getElementById('bandeau-maj');
        return !!b && !b.hidden && getComputedStyle(b).display !== 'none'; }).catch(() => false);
      // Première visite : le service worker s'installe et prend la main. C'est
      // une PREMIÈRE INSTALLATION — rien à annoncer.
      await installerSW(page);
      await evaluer(page, () => localStorage.setItem('banc-marqueur', 'données précieuses'));
      // VOULU (135) : on constate qu'un bandeau N'APPARAÎT PAS après une première installation (`installerSW` a
      // attendu l'installation finie) ; seul un temps laissé au bandeau fautif pour venir le constate.
      await attendre(1000);
      verifier('[maj-premiere-installation] à la première installation, aucun bandeau', !(await majVisible()));
      // Rechargement normal : la page démarre déjà contrôlée.
      await ouvrir(page, '/');
      // 16/11/2026 — sur l'écran de connexion, une nouvelle version recharge SEULE quand rien n'est saisi (`rechargerSiEntree`) :
      // ici une saisie est en cours, donc le bandeau de la règle « elle ne s'impose jamais » reste ce qui est constaté.
      await evaluer(page, () => { window.__sansRechargement = 1; const c = document.getElementById('champ-email'); if (c) c.value = 'saisie@exemple.fr'; });
      verifier('l’app tourne, aucun bandeau', !(await majVisible()));

      deployer(dossier, NOUVEAU);   // ← la nouvelle version est mise en ligne, app ouverte
      // Ce que fait l'app quand elle revient au premier plan : chercher une mise à jour.
      // Borné : une attente sans issue ferait pendre le banc entier (vu sous `tout.js`).
      await evaluer(page, () => Promise.race([
        navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => null),
        new Promise((r) => setTimeout(r, 10000))   // un plafond de la course, pas un délai : `update()` gagne dès qu'il répond
      ])).catch(() => {});
      // 135 — plafond 60 s (20 avant) : le nouveau service worker doit mettre TOUTE la coquille en cache avant
      // d'annoncer la version ; sous charge, c'était l'échec isolé « maj-bandeau » de la nuit du 22/10. Une
      // attente d'état : elle rend la main dès que le bandeau est là.
      await page.waitForFunction(() => { const b = document.getElementById('bandeau-maj');
        return !!b && !b.hidden; }, null, { timeout: 60000 }).catch(() => {});
      verifier('[maj-bandeau] le bandeau « Une nouvelle version est prête. » apparaît',
        await majVisible() && /Une nouvelle version est prête\./.test(
          await evaluer(page, () => document.getElementById('bandeau-maj').textContent)));
      // VOULU (135) : on constate que l'app NE se recharge PAS d'elle-même — seul un temps laissé au rechargement
      // fautif le constate.
      await attendre(1500);
      verifier('[maj-sans-rechargement-impose] et l’app NE se recharge PAS d’elle-même',
        await evaluer(page, () => window.__sansRechargement === 1).catch(() => false));

      await page.click('#btn-maj-recharger', { timeout: 5000 }).catch(() => {});
      await page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
      // 135 — la page rechargée sous la nouvelle version : chargée, contrôlée par un service worker activé.
      await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
      await swPose(page);
      const apres = await evaluer(page, async () => ({
        recharge: window.__sansRechargement === undefined,
        caches: await caches.keys(),
        marqueur: localStorage.getItem('banc-marqueur'),
        sections: document.querySelectorAll('section').length,
        bandeau: !document.getElementById('bandeau-maj').hidden
      })).catch((e) => ({ erreur: String(e).slice(0, 60) }));
      verifier('« Recharger » recharge la page, qui s’affiche',
        apres.recharge && apres.sections > 0, JSON.stringify({ r: apres.recharge, s: apres.sections }));
      verifier('[maj-nouvelle-version] la page rechargée tourne sur la nouvelle version',
        (apres.caches || []).indexOf(versionNouvelle) >= 0, (apres.caches || []).join(', '));
      verifier('le bandeau n’est plus là', apres.bandeau === false);
      verifier('sans que rien n’ait été effacé', apres.marqueur === 'données précieuses',
        'marqueur = ' + JSON.stringify(apres.marqueur));
    }, { racine: dossier });
  }},

{ n: 9, titre: 'une nouvelle version dont l’installation ÉCHOUE : le cache en place reste d’une seule version (117, audit 06 #8)',
  run: async () => {
    // La configuration discriminante : une version installée ; une nouvelle déployée (un script de la coquille
    // change) dont l'installation échoue (un indispensable absent) ; l'app rouverte, toujours sous l'ancienne.
    // Avant le correctif, la mise à jour en arrière-plan versait le NOUVEAU script dans le cache de l'ANCIENNE
    // version : hors ligne, l'ancien `index.html` aurait chargé des scripts d'une autre version.
    const ACTUEL = lire(path.join(RACINE, 'service-worker.js'));
    const versionActuelle = (ACTUEL.match(/const CACHE_V2 = '([^']+)'/) || [])[1];
    // L'échec se FORCE : l'hébergeur répond 200 à tout (le repli de `_redirects`), un fichier absent n'y suffirait
    // pas. La cause importe peu (un réseau qui lâche en pleine installation) : l'installation lève.
    const RATEE = ACTUEL.replace(/const CACHE_V2 = '([^']+)'/, "const CACHE_V2 = '$1-banc-ratee'")
      .replace(/async function installer\([^)]*\) \{/, (m) => m + "\n  throw new Error('banc : installation ratée');");
    verifier('le service worker de la version ratée est bien construit (son installation lève)',
      RATEE !== ACTUEL && /installation ratée/.test(RATEE) && /-banc-ratee/.test(RATEE));
    const dossier = racineAvecSW(ACTUEL);
    // `js/` devient un vrai dossier (des liens, fichier par fichier) pour pouvoir y DÉPLOYER un script modifié.
    fs.unlinkSync(path.join(dossier, 'js'));
    fs.mkdirSync(path.join(dossier, 'js'));
    for (const f of fs.readdirSync(path.join(RACINE, 'js'))) {
      if (f === 'config.js') fs.copyFileSync(path.join(RACINE, 'js', f), path.join(dossier, 'js', f));
      else fs.symlinkSync(path.join(RACINE, 'js', f), path.join(dossier, 'js', f));
    }
    const MARQUE = '// banc-117 : la version suivante';
    await session(async (page) => {
      await installerSW(page);
      await ouvrir(page, '/');
      const lireConfig = () => evaluer(page, async (v) => {
        const c = await caches.open(v);
        const r = await c.match('/js/config.js');
        return r ? r.text() : null;
      }, versionActuelle).catch(() => null);
      const avant = await lireConfig();
      verifier('l’ancienne version est installée, son `config.js` en cache', !!avant && avant.indexOf(MARQUE) < 0);

      // La nouvelle version est mise en ligne : un script de la coquille change, et son installation échouera.
      fs.appendFileSync(path.join(dossier, 'js', 'config.js'), '\n' + MARQUE + '\n');
      deployer(dossier, RATEE);
      await evaluer(page, () => Promise.race([
        navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => null),
        new Promise((r) => setTimeout(r, 8000))   // un plafond de la course, pas un délai : `update()` gagne dès qu'il répond
      ])).catch(() => {});
      // 135 — l'installation de la nouvelle version est FINIE (ratée) : plus rien en installation, plus 2,5 s.
      await page.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration();
        return !!r && !r.installing; }, null, { timeout: 30000, polling: 100 }).catch(() => {});
      // L'app rouverte : toujours sous l'ancienne version, qui sert ses fichiers depuis son cache.
      const vue = await ouvrir(page, '/');
      // VOULU (135) : le défaut cherché est une écriture EN ARRIÈRE-PLAN du service worker dans le cache de la
      // version en place, après les requêtes de la page ; aucun état ne dit « il n'écrira plus » — seul un temps
      // laissé à l'écriture fautive pour venir la constate.
      await attendre(2500);
      const apres = await lireConfig();
      const noms = await evaluer(page, () => caches.keys()).catch(() => []);
      verifier('l’installation de la nouvelle version a échoué : l’ancienne reste en place, l’app s’affiche',
        noms.indexOf(versionActuelle) >= 0 && vue.sections > 0, JSON.stringify({ noms: noms, sections: vue.sections }));
      verifier('[sw-une-version] DISCRIMINANT : le cache de la version en place n’a reçu AUCUN fichier de la suivante',
        !!apres && apres.indexOf(MARQUE) < 0, apres ? 'marque ' + (apres.indexOf(MARQUE) >= 0 ? 'PRÉSENTE' : 'absente') : 'config.js absent');
    }, { racine: dossier });
  }},

{ n: 10, titre: 'pages publiques (/confidentialite, /mentions-legales, /sante) : la page, jamais la coquille, service worker installé',
  run: () => session(async (page) => {
    await installerSW(page);
    for (const c of ['/confidentialite', '/confidentialite.html', '/mentions-legales', '/sante']) {
      const erreur = await page.goto(BASE + c, { waitUntil: 'load', timeout: 12000 }).then(() => null).catch((e) => e.message.slice(0, 60));
      const vue = await evaluer(page, () => ({ h1: (document.querySelector('h1') || {}).textContent || '', sections: document.querySelectorAll('section').length, lang: document.documentElement.lang })).catch(() => ({ h1: '', sections: -1 }));
      verifier(c + ' : la page publique, pas l’app', !erreur && vue.h1 !== '' && vue.sections === 0 && vue.lang === 'fr', erreur || JSON.stringify(vue));
    }
  })},

{ n: 11, titre: 'un script de la coquille ABSENT (config.js en 503, en HTML, ou perdu du cache serveur coupé) : l’écran de secours, jamais une page vide',
  run: async () => {
    // Le défaut : `config.js` n'arrive pas, `THConfig` n'existe pas, `demarrer` levait sans que rien ne s'affiche.
    // Le banc passe par le serveur du banc (PAS par `garde-reseau.js`, qui redemande config.js après un ECONNRESET
    // et masquerait le défaut). Ce qui doit être vrai à chaque fois : une section visible, et c'est « Réessayer ».
    const secours = (page) => evaluer(page, () => {
      const visibles = Array.from(document.querySelectorAll('section')).filter((s) => !s.hidden && getComputedStyle(s).display !== 'none');
      const s = document.getElementById('vue-secours');
      const b = document.getElementById('btn-secours-reessayer');
      return {
        visibles: visibles.map((x) => x.id),
        titre: s ? (s.querySelector('h1') || {}).textContent : null,
        bouton: b ? b.textContent : null,
        onglets: !!document.querySelector('nav.onglets') && getComputedStyle(document.querySelector('nav.onglets')).display !== 'none'
      };
    }).catch((e) => ({ erreur: String(e).slice(0, 80), visibles: [] }));
    const attendreSecours = (page) => page.waitForSelector('#vue-secours', { timeout: 8000 }).catch(() => {});
    const juge = (nom, v) => verifier(nom,
      v.visibles && v.visibles.length === 1 && v.visibles[0] === 'vue-secours' && /pas pu démarrer/.test(v.titre || '') &&
      v.bouton === 'Réessayer' && v.onglets === false, JSON.stringify(v));

    // (a) l'hébergeur répond 503 à config.js, première visite.
    await session(async (page) => {
      await page.goto(BASE + '/', { waitUntil: 'load', timeout: 15000 }).catch(() => {});
      await attendreSecours(page);
      juge('[config-503] config.js en 503 : l’écran « L’app n’a pas pu démarrer » + « Réessayer »', await secours(page));
      const dansCache = await evaluer(page, async () => {
        for (const n of await caches.keys()) { const c = await caches.open(n); if (await c.match('/js/config.js')) return true; }
        return false;
      }).catch(() => null);
      verifier('et le service worker n’a PAS mis une réponse 503 en cache sous config.js', dansCache === false, String(dansCache));
    }, { statuts: { '/js/config.js': 503 } });

    // (b) le repli de l'hébergeur : config.js absent du dossier servi → 200 text/html (le cas du portail captif).
    const dossier = racineAvecSW(lire(path.join(RACINE, 'service-worker.js')));
    fs.unlinkSync(path.join(dossier, 'js'));
    fs.mkdirSync(path.join(dossier, 'js'));
    for (const f of fs.readdirSync(path.join(RACINE, 'js'))) {
      if (f !== 'config.js') fs.symlinkSync(path.join(RACINE, 'js', f), path.join(dossier, 'js', f));
    }
    await session(async (page) => {
      await page.goto(BASE + '/', { waitUntil: 'load', timeout: 15000 }).catch(() => {});
      await attendreSecours(page);
      juge('[config-html] config.js servi en HTML : le même écran de secours', await secours(page));
      await page.waitForTimeout(1500);   // le temps laissé à l'installation du service worker, qui doit REFUSER cette coquille
      const dansCache = await evaluer(page, async () => {
        for (const n of await caches.keys()) { const c = await caches.open(n); if (await c.match('/js/config.js')) return true; }
        return false;
      }).catch(() => null);
      verifier('et la page HTML n’est jamais mise en cache comme config.js (installation refusée)', dansCache === false, String(dansCache));
    }, { racine: dossier });

    // (c) hors ligne : un service worker installé dont le cache a perdu config.js (état d'avant la correction, ou
    // éviction), serveur COUPÉ, rechargement.
    await session(async (page, ctx, serveur) => {
      await installerSW(page);
      const sain = await ouvrir(page, '/');
      verifier('[reference] l’app saine démarre, sans écran de secours',
        !sain.erreur && sain.sections > 0 && !(await secours(page)).titre, sain.erreur || sain.sections + ' sections');
      const perdu = await evaluer(page, async () => {
        let n = 0;
        for (const nom of await caches.keys()) { const c = await caches.open(nom); if (await c.delete('/js/config.js')) n++; }
        return n;
      }).catch(() => 0);
      verifier('config.js est retiré du cache', perdu > 0, String(perdu));
      await new Promise((r) => serveur.close(r));   // le serveur meurt pour de bon
      await page.goto(BASE + '/', { waitUntil: 'load', timeout: 15000 }).catch(() => {});
      await attendreSecours(page);
      juge('[config-perdu-hors-ligne] serveur coupé, config.js perdu : l’écran de secours, pas une page vide', await secours(page));
      await require('./verrou.js').ecouter(serveur, PORT);  // pour le `finally`
    });
  }},

{ n: 12, titre: 'une publication en cours (nouveau service worker, un ancien fichier) : jamais de mélange ; un appareil mélangé se répare par « Réessayer »',
  run: async () => {
    // Le défaut du 23/12/2026, vu en ligne : l'installation tombée pendant la publication rangeait d'anciens fichiers avec les nouveaux.
    const Estampe = require(path.join(__dirname, '../../v2-atelier/outils/estamper-sw.js'));
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-v2-publie-'));
    const suivant = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-v2-suivant-'));
    try {
      fs.cpSync(RACINE, dossier, { recursive: true });
      const A = Estampe.estamper(dossier, { minifier: false });
      fs.cpSync(RACINE, suivant, { recursive: true });
      for (const f of ['deraille.js', 'config.js']) fs.appendFileSync(path.join(suivant, 'js', f), '\n// la version suivante\n');
      const B = Estampe.estamper(suivant, { minifier: false });
      const publier = (f) => fs.copyFileSync(path.join(suivant, f), path.join(dossier, f));
      await session(async (page) => {
        await installerSW(page);
        await evaluer(page, () => new Promise((ok, non) => {
          localStorage.setItem('banc-12', 'gardé');
          const o = indexedDB.open('banc-12', 1);
          o.onupgradeneeded = () => o.result.createObjectStore('x');
          o.onsuccess = () => { const tx = o.result.transaction('x', 'readwrite'); tx.objectStore('x').put('gardé', 'k'); tx.oncomplete = () => { o.result.close(); ok(); }; };
          o.onerror = non;
        }));
        const noms = () => evaluer(page, () => caches.keys()).catch(() => []);
        const active = async () => { const n = await noms(); return n.filter((x) => x === A || x === B); };
        verifier('la version A est installée', (await active()).join() === A, (await active()).join());

        // L'écran d'entrée vide se recharge exprès (`rechargerSurEntree`) : une saisie commencée l'en empêche, comme partout ailleurs dans l'app.
        await evaluer(page, () => { window.__dejaOuverte = true; document.getElementById('champ-email').value = 'a'; });
        publier('js/config.js'); publier('service-worker.js');   // deraille.js est encore l'ancien
        await evaluer(page, () => { navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => null); });
        // VOULU (12) : on constate que RIEN ne s'est activé pendant le mélange ; aucun état ne dit « il ne s'activera pas ».
        await attendre(3000);
        const pendant = await evaluer(page, async (b) => {
          const c = await caches.open(b), r = await navigator.serviceWorker.getRegistration();
          return { deraille: !!(await c.match('/js/deraille.js')), installe: !!r.installing };
        }, B);
        verifier('[sw-melange] DISCRIMINANT : le fichier d’une autre version n’entre pas, l’installation l’attend', !pendant.deraille && pendant.installe && (await noms()).indexOf(A) >= 0, JSON.stringify(pendant));

        publier('js/deraille.js');   // la publication se termine
        await jusqua(async () => (await active()).join() === B, 30000);
        await swPose(page);
        verifier('une page déjà ouverte n’est jamais rechargée par la nouvelle version', await evaluer(page, () => window.__dejaOuverte === true).catch(() => false));
        const vue = await ouvrir(page, '/');
        verifier('la publication finie, la version B s’installe seule et l’app s’affiche', (await active()).join() === B && vue.sections > 0 && !(await page.$('#vue-secours')), (await active()).join());

        // Un appareil mélangé par une version d'avant la garde.
        await evaluer(page, async (b) => {
          const c = await caches.open(b);
          await c.put('/js/deraille.js', new Response('self.THDeraille = {};', { status: 200, headers: { 'content-type': 'application/javascript' } }));
        }, B);
        await page.goto(BASE + '/', { waitUntil: 'load' }).catch(() => {});
        // Sans compte, l'accueil n'appelle pas deraille.js : l'écran de secours se provoque par sa propre porte.
        await evaluer(page, () => { window.THSecours.montrer(new Error('mélange')); });
        await Promise.all([page.waitForNavigation({ waitUntil: 'load', timeout: 15000 }).catch(() => {}), page.click('#btn-secours-reessayer')]);
        const nb = Estampe.coquilleDe(lire(path.join(suivant, 'service-worker.js'))).length;
        const entier = await jusqua(() => evaluer(page, async (o) => {
          const c = await caches.open(o.b), r = await c.match('/js/deraille.js');
          return !!r && (await r.text()).indexOf('la version suivante') > 0 && (await c.keys()).length >= o.n;
        }, { b: B, n: nb }).catch(() => false), 20000);
        verifier('« Réessayer » : l’app revient, la coquille se refait entière et de la bonne version', entier && !(await page.$('#vue-secours')));
        const garde = await evaluer(page, () => new Promise((ok) => {
          const o = indexedDB.open('banc-12', 1);
          o.onsuccess = () => { const q = o.result.transaction('x').objectStore('x').get('k'); q.onsuccess = () => ok([localStorage.getItem('banc-12'), q.result].join()); };
        }));
        verifier('et rien d’autre n’est effacé sur l’appareil', garde === 'gardé,gardé', garde);
      }, { racine: dossier });
    } finally { for (const d of [dossier, suivant]) fs.rmSync(d, { recursive: true, force: true }); }
  }}
];

// Les quatre vérifications d'avant-fusion (CLAUDE.md §4 bis), rattachées aux
// scénarios qui les approchent. Le banc ne REMPLACE pas la vérification sur
// appareil — il dit seulement laquelle est déjà tenue en machine.
const VERIF_6 = [
  { p: 1, sur: [1], texte: 'fenêtre privée, 1re visite → installation → rechargement → l’app s’affiche',
    obligatoire: true },
  { p: 2, sur: [2, 3], texte: 'aucune entrée de cache ne porte `redirected: true`',
    obligatoire: false },
  { p: 3, sur: [5], texte: 'SW cassé en place → l’app revient au 1er rechargement qui suit l’installation du nouveau SW, sans effacer',
    obligatoire: true },
  { p: 4, sur: [7], texte: 'mode avion + rechargement → non-régression du chantier 18',
    obligatoire: false }
];

(async () => {
  await require('./verrou.js').prendre();   // 168
  const seul = Number(process.argv[2]) || null;
  const bilan = {};
  for (const s of SCENARIOS) {
    if (seul && s.n !== seul) continue;
    console.log('\n══ ' + s.n + '. ' + s.titre.toUpperCase() + ' ══');
    const avant = echecs;
    try { await s.run(); }
    catch (e) { echecs++; console.log('   ❌ le scénario a levé : ' + String(e).slice(0, 160)); }
    bilan[s.n] = echecs === avant;
  }

  if (!seul) {
    console.log('\n══ LES QUATRE VÉRIFICATIONS D’AVANT-FUSION (CLAUDE.md §4 bis) ══');
    for (const v of VERIF_6) {
      const tenu = v.sur.every((n) => bilan[n]);
      console.log('   ' + (tenu ? '✅' : '❌') + ' ' + v.p + '. ' + v.texte +
        (v.obligatoire ? '  [OBLIGATOIRE]' : '') +
        '  — scénario' + (v.sur.length > 1 ? 's ' : ' ') + v.sur.join(' + '));
    }
    console.log('   ⚠️ approché en machine. La vérification sur APPAREIL RÉEL reste due.');
  }

  console.log('\n' + (echecs ? '❌ ' + echecs + ' vérification(s) en échec' : '✅ tout passe'));
  process.exit(echecs ? 1 : 0);
})();
