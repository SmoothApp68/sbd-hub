/** @jest-environment node */
//
// 59-1 — LA GARDE DE PUBLICATION : le dossier publié ne contient que l'app.
//
// Cloudflare Pages publie `v2/` EN ENTIER : tout fichier posé là est servi
// publiquement. Le relevé de sécurité 59-0 y a trouvé les specs (avec des
// données d'entraînement nominatives et le plan de la base), les maquettes et
// le banc. Ils vivent désormais dans `v2-atelier/`.
//
// Cette garde dit ce qui a le DROIT d'être dans `v2/` — une liste blanche, pas
// une liste noire : un fichier nouveau, quel qu'il soit, fait échouer le test
// avec son nom. L'élargir est un geste conscient, dans une PR qui le justifie.

const fs = require('fs');
const path = require('path');

const V2 = path.join(__dirname, '../../v2');

// Ce qui a le droit d'être publié : l'app, et rien d'autre.
const FICHIERS = ['index.html', 'service-worker.js', 'styles.css', 'manifest.webmanifest', '_headers', '_redirects',
  // 19/11/2026 — les pages PUBLIQUES de politique, lisibles sans compte à une adresse stable (Garmin, Google Play) :
  // générées depuis THMentions.pages par v2-atelier/outils/pages-publiques.js, gardées par v2-pages-publiques.test.js.
  // Des noms EXACTS, pas de joker ; hors coquille du service worker (jamais en cache).
  'confidentialite.html', 'mentions-legales.html', 'sante.html', 'suppression-compte.html'];
const DOSSIERS = {
  js: /^[a-z0-9-]+\.js$/,                         // l'app
  fonts: /^([a-z0-9-]+\.woff2|OFL\.txt)$/,        // les polices servies et leur licence
  // le SDK, versé localement (aucun CDN) ; 271 — three.js r128 et son GLTFLoader (examples/js), avec leur licence MIT,
  // injectés à la demande par `THMouvement` (jamais par index.html). Des noms EXACTS : pas de joker.
  // 11/12/2026 — three r160 et son GLTFLoader à côté (« Ton année » en 3D : chargés SEULEMENT dans les documents d'écran du bilan, jamais
  // dans l'app ; `mouvement.js` reste en r128).
  vendor: /^(supabase\.js|three\.min\.js|GLTFLoader\.js|three-r160\.min\.js|GLTFLoader-r160\.js|LICENSE-three\.txt|mediabunny\.js|LICENSE-mediabunny\.txt)$/,
  // 11/12/2026 — « Ton année » en 3D : les huit objets 3D des tonnes (CC0, 1024 px) et la feuille de style de chacun des six documents-écrans
  // Winter Arc (12/12/2026) : un document-écran sans WebGL, `texte` (23/12/2026 : lu aussi par les reps enchaînées).
  // (`iframe.srcdoc` bâti par `bilan3d.js` ; aucun style en ligne, la CSP les refuse). Des noms EXACTS, chargés à la demande à l'ouverture
  // de la story de l'année, jamais dans la coquille du service worker.
  bilan: /^((ariane|autocar|avion|cheval|elephant|hippo|loco|tgv|tram|voiture)\.glb|(tonnes|muscle|avance|medailles|charge|plaque|texte|poids|mensurations)\.css)$/,
  // 271 — les animations du mouvement : le corps (Z-Anatomy adapté, CC BY-SA 4.0) et un JSON par slug du catalogue
  // (`THMouvement.CATALOGUE`, garde dans v2-mouvement.test.js : ni fichier orphelin, ni slug sans fichier).
  mouvements: /^(corps-glb|[a-z0-9]+(_[a-z0-9]+)*(--[a-z0-9]+(_[a-z0-9]+)*)?)\.json$/,
  // les icônes du manifeste ; et celle de l'écran d'accueil de l'iPhone (134, I-15 : opaque, 180 × 180)
  icons: /^(icon-(\d+|maskable-\d+)|badge-96|apple-touch-icon)\.png$/,
  // 23/12/2026 — le lien entre le site et l'app Android (`app.trainbase`) : lu par Android, jamais par l'app ; hors coquille du
  // service worker. Un nom EXACT, à une adresse imposée. Contenu gardé par android-lien-site.test.js.
  // 23/12/2026 — l'image du widget Android par exercice (rendu de l'animation, donc CC BY-SA 4.0 comme elle) : lue par le widget seul, hors coquille.
  widget: /^[a-z0-9]+(_[a-z0-9]+)*\.webp$/,
  // 26/12/2026 — la même image, recadrée sur les muscles, dans la liste des exercices de Programme ; à la demande, hors coquille.
  vignettes: /^[a-z0-9]+(_[a-z0-9]+)*\.webp$/,
  // 23/12/2026 — l'essai « Filmer » : une page à part et le modèle qui lit le mouvement (MediaPipe, Apache 2.0). Des noms EXACTS, hors
  // coquille, chargés seulement par cette page.
  filmer: /^(index\.html|filmer\.(css|js)|placements\.js|lecture\.js|vision\.mjs|moteur\.(js|wasm)|modele\.task|LICENSE-mediapipe\.txt)$/,
  // 26/12/2026 — les quatre images de la fin d'un bloc (la barre et la pile de machine viennent du film de l'année) ; à la demande, hors coquille.
  blocs: /^(barre|halteres|machine|medaille)\.webp$/,
  // 24/12/2026 — le film de l'année : ses scènes, sa statue (homme, femme) et sa feuille de style. Des noms EXACTS, chargés à la demande par
  // `annee-film.js` dans un document à part, jamais dans la coquille du service worker.
  annee: /^((formes|objets|film|barres|heros|son|masse|masse-son|hiver|hiver-decor|hiver-son|ascension(-decor|-son)?|escale(-montagne|-route|-lac|-son)?|sommets|montage|signature|figure(-homme|-femme)?|avion|locomotive|tgv|ariane|statue-(homme|femme)|depart|lecteur|ecran-(ouverture|tonnes|muscle|avance|pile|medailles|charge|plaque))\.js|film\.css|(nuages|sommet-[a-z]+)\.webp)$/,
  // 24/12/2026 — l'annuaire des salles : la liste officielle (Data ES, Licence Ouverte 2.0), chargée quand on ouvre « Ta salle », jamais dans la coquille.
  // Fabriquée par `v2-atelier/outils/salles-officielles.js`.
  salles: /^france\.json$/,
  // 26/12/2026 — la page d'arrivée et l'aperçu du lien dans une messagerie (deltas/2026-12-26-partage-et-arrivee.md). Hors coquille.
  arrivee: /^(film\.webp|apercu\.jpg)$/,
  '.well-known': /^assetlinks\.json$/
};

function publiables(chemin) {
  const parts = chemin.split('/');
  if (parts.length === 1) return FICHIERS.indexOf(parts[0]) >= 0;
  if (parts.length === 2 && DOSSIERS[parts[0]]) return DOSSIERS[parts[0]].test(parts[1]);
  return false;
}

function tout(dossier, prefixe) {
  const out = [];
  fs.readdirSync(dossier, { withFileTypes: true }).forEach((e) => {
    const rel = prefixe ? prefixe + '/' + e.name : e.name;
    if (e.isDirectory()) {
      const dedans = tout(path.join(dossier, e.name), rel);
      // Un dossier vide se signale aussi : il n'a rien à faire là.
      if (!dedans.length) out.push(rel + '/');
      dedans.forEach((x) => out.push(x));
    } else out.push(rel);
  });
  return out;
}

describe('59-1 — le dossier publié ne contient que l’app', () => {
  const publies = tout(V2, '');

  test('⚠️ tout fichier de v2/ est sur la liste blanche — sinon il est nommé ici', () => {
    expect(publies.filter((f) => !publiables(f))).toEqual([]);
  });

  test('l’app est bien là (la liste blanche n’est pas vide par accident)', () => {
    FICHIERS.forEach((f) => expect([f, publies.indexOf(f) >= 0]).toEqual([f, true]));
    ['js/app.js', 'js/faits.js', 'vendor/supabase.js', 'icons/icon-192.png'].forEach((f) =>
      expect([f, publies.indexOf(f) >= 0]).toEqual([f, true]));
  });

  test('ni specs, ni maquettes, ni banc dans v2/ — ils vivent dans v2-atelier/', () => {
    ['specs', 'maquettes', 'banc'].forEach((d) => {
      expect([d, fs.existsSync(path.join(V2, d))]).toEqual([d, false]);
      expect([d, fs.existsSync(path.join(V2, '../v2-atelier', d))]).toEqual([d, true]);
    });
  });

  test('⚠️ le service worker ne met en cache que des fichiers de la liste, qui existent', () => {
    const src = fs.readFileSync(path.join(V2, 'service-worker.js'), 'utf8');
    const m = /const SHELL = \[([\s\S]*?)\];/.exec(src);
    expect(m).not.toBeNull();
    const sansCommentaires = m[1].split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
    const shell = (sansCommentaires.match(/'[^']*'/g) || []).map((x) => x.slice(1, -1));
    expect(shell.length).toBeGreaterThan(20);
    const fautes = shell.filter((e) => e !== './').map((e) => e.replace(/^\.\//, ''))
      .filter((f) => !publiables(f) || !fs.existsSync(path.join(V2, f)));
    expect(fautes).toEqual([]);
    // `_headers` et `_redirects` sont la configuration de l'hébergeur : jamais servis, jamais en cache.
    expect(shell.filter((e) => /_headers|_redirects/.test(e))).toEqual([]);
  });

  test('la garde voit vraiment un intrus', () => {
    expect(publiables('specs/MOTEUR-PROGRESSION-V2.md')).toBe(false);
    expect(publiables('maquettes/x.html')).toBe(false);
    expect(publiables('js/sous/x.js')).toBe(false);
    expect(publiables('js/notes.md')).toBe(false);
    expect(publiables('.DS_Store')).toBe(false);
    expect(publiables('confidentialite.html')).toBe(true);
    expect(publiables('credits.html')).toBe(false);
    expect(publiables('confidentialite/index.html')).toBe(false);
    expect(publiables('js/app.js')).toBe(true);
    // 271 — vendor/ et mouvements/ : des noms exacts, pas un joker
    expect(publiables('vendor/three.min.js')).toBe(true);
    expect(publiables('vendor/three.js')).toBe(false);
    expect(publiables('vendor/three-r160.min.js')).toBe(true);
    expect(publiables('vendor/GLTFLoader-r160.js')).toBe(true);
    expect(publiables('vendor/three-r175.min.js')).toBe(false);
    expect(publiables('bilan/avion.glb')).toBe(true);
    expect(publiables('bilan/avion.gltf')).toBe(false);
    expect(publiables('bilan/dragon.glb')).toBe(false);
    expect(publiables('bilan/sous/avion.glb')).toBe(false);
    expect(publiables('bilan/tonnes.css')).toBe(true);
    expect(publiables('bilan/autre.css')).toBe(false);
    expect(publiables('bilan-annee.css')).toBe(false);
    expect(publiables('annee/ecran-tonnes.js')).toBe(true);
    expect(publiables('annee/donnees.js')).toBe(false);
    expect(publiables('vendor/meshopt_decoder.js')).toBe(false);
    expect(publiables('vendor/README.md')).toBe(false);
    expect(publiables('mouvements/squat_barre.json')).toBe(true);
    expect(publiables('mouvements/corps-glb.json')).toBe(true);
    expect(publiables('mouvements/tapis_roulant--plat.json')).toBe(true);   // 272 : une version
    expect(publiables('mouvements/tapis_roulant--.json')).toBe(false);
    expect(publiables('mouvements/a---b.json')).toBe(false);
    expect(publiables('mouvements/x.js')).toBe(false);
    expect(publiables('mouvements/sous/x.json')).toBe(false);
    expect(publiables('mouvements/_essai_materiel.json')).toBe(false);
    expect(publiables('mouvements/Squat.json')).toBe(false);
    expect(publiables('mouvements/corps.glb')).toBe(false);
    expect(publiables('.well-known/assetlinks.json')).toBe(true);
    expect(publiables('.well-known/autre.json')).toBe(false);
  });
});

describe('59-1 — les en-têtes de sécurité (`v2/_headers`, Cloudflare Pages)', () => {
  const texte = fs.readFileSync(path.join(V2, '_headers'), 'utf8');
  const toutes = texte.split('\n').filter((l) => l.trim() && !/^\s*#/.test(l));
  // 23/12/2026 — l'essai « Filmer » a SES règles, après celle de tous les chemins : la caméra pour cette page seule.
  const coupe = toutes.indexOf('/filmer/*');
  const lignes = toutes.slice(0, coupe);

  test('la seule autre règle est celle de la page « Filmer » : la caméra, et rien d’autre', () => {
    expect(toutes.slice(coupe).filter((l) => !/^\s/.test(l))).toEqual(['/filmer/*', '/filmer/moteur.wasm', '/filmer/modele.task']);
    expect(toutes.slice(coupe).filter((l) => /^\s/.test(l) && !/Cache-Control/.test(l)).map((l) => l.trim())).toEqual([
      '! Permissions-Policy', 'Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=()']);
  });

  test('une seule règle, sur tous les chemins, et les cinq en-têtes', () => {
    expect(lignes[0]).toBe('/*');
    const entetes = lignes.slice(1).map((l) => l.trim());
    expect(entetes).toEqual([
      "Content-Security-Policy: frame-ancestors 'none'",
      'X-Frame-Options: DENY',
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      // 24/12/2026 — la position : « Autour de moi » (l'annuaire des salles), sur un toucher, pour la page de l'app seulement.
      'Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()'
    ]);
    // Cloudflare : un en-tête appartient à la règle qui le précède s'il est INDENTÉ.
    lignes.slice(1).forEach((l) => expect(/^\s+\S/.test(l)).toBe(true));
  });

  test('la CSP de la page reste dans index.html, telle quelle', () => {
    const index = fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
    expect(index).toMatch(/<meta http-equiv="Content-Security-Policy"[\s\S]*default-src 'self'/);
  });

  test('l’app n’utilise aucune des permissions refusées (caméra, micro, paiement) ; la position ne se demande qu’à un endroit', () => {
    const js = fs.readdirSync(path.join(V2, 'js')).map((f) => fs.readFileSync(path.join(V2, 'js', f), 'utf8')).join('\n');
    expect(js).not.toMatch(/getUserMedia|mediaDevices|PaymentRequest|watchPosition/);
    expect(js.match(/getCurrentPosition/g)).toHaveLength(1);
  });
});
