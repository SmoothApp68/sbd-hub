/** @jest-environment node */
//
// 271 — L'ANIMATION DU MOUVEMENT (page d'un exercice, onglet « Comment faire ») : les fichiers servis.
//
// three.js r128 et son GLTFLoader sont versés tels quels depuis le paquet npm three@0.128.0 (build/three.min.js,
// examples/js/loaders/GLTFLoader.js) : leur empreinte est figée ici, comme celle du SDK Supabase — changer une
// bibliothèque est un geste conscient. Le corps (corps-glb.json) est le modèle Z-Anatomy adapté (CC BY-SA 4.0),
// sans texture ni compression meshopt : rien à décoder en WASM, rien à charger en blob:.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const V2 = path.join(__dirname, '../../v2');
const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(V2, f))).digest('hex');

describe('271 — les bibliothèques du mouvement (vendor/)', () => {
  test('three.js r128 et GLTFLoader : les octets du paquet three@0.128.0, au bit près', () => {
    expect(sha256('vendor/three.min.js')).toBe('9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2');
    expect(sha256('vendor/GLTFLoader.js')).toBe('5c15967ba830918a9caea6338712c994c354bccd4edc4569bde411c3ec06a3e6');
  });
  test('la licence MIT accompagne le code (le fichier de licence, et l’en-tête @license de three.min.js conservé)', () => {
    expect(fs.readFileSync(path.join(V2, 'vendor/LICENSE-three.txt'), 'utf8')).toMatch(/The MIT License[\s\S]*three\.js authors/);
    expect(fs.readFileSync(path.join(V2, 'vendor/three.min.js'), 'utf8').slice(0, 200))
      .toMatch(/@license[\s\S]{0,80}Three\.js Authors[\s\S]{0,40}MIT/);
  });
  test('⚠️ index.html ne charge jamais three.js : il est injecté à la demande (THREE commence par « TH »)', () => {
    const index = fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
    expect(index).not.toMatch(/three|GLTFLoader|meshopt/i);
  });
});

describe('271 — le corps et les exercices (mouvements/)', () => {
  const fichiers = fs.readdirSync(path.join(V2, 'mouvements'));

  test('le corps : un glb en base64, sans texture, sans extension à décoder hors quantification', () => {
    const j = JSON.parse(fs.readFileSync(path.join(V2, 'mouvements/corps-glb.json'), 'utf8'));
    const b = Buffer.from(j.b64, 'base64');
    expect(b.slice(0, 4).toString()).toBe('glTF');
    const gltf = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString());
    expect(gltf.images).toBeUndefined();
    expect(gltf.textures).toBeUndefined();
    expect(gltf.extensionsRequired || []).toEqual(['KHR_mesh_quantization']);
    expect(gltf.asset.copyright).toMatch(/Z-Anatomy[\s\S]*CC BY-SA 4\.0/);
  });

  test('le grand dorsal descend des deux côtés jusqu’au bas du dos, en laissant voir au milieu les muscles du bas du dos', () => {
    const corps = require('../../v2-atelier/animations/fabrique/corps.js').lireCorps();
    const m = corps.maillages.muscles, gd = corps.muscles.indexOf('grand_dorsal');
    [1, -1].forEach((cote) => {
      const L = m.sommets.filter((s, i) => m.muscle[i] === gd && s[2] * cote > 0);
      expect(Math.min(...L.map((s) => s[1]))).toBeLessThan(100);        // le dessus du bassin ; il s'arrêtait net à 115 cm
      const bas = L.filter((s) => s[1] < 105).map((s) => Math.abs(s[2]));
      expect(Math.min(...bas)).toBeGreaterThan(4);
    });
    expect(() => require('../../v2-atelier/animations/fabrique/prolonger-grand-dorsal.js').prolonger(path.join(V2, 'mouvements/corps-glb.json'))).toThrow(/déjà prolongé/);
  });

  test('chaque exercice : format 8, clé = nom du fichier, AUCUN muscle (ils viennent du catalogue de l’app)', () => {
    const ex = fichiers.filter((f) => f !== 'corps-glb.json');
    expect(ex.length).toBeGreaterThan(0);
    ex.forEach((f) => {
      const j = JSON.parse(fs.readFileSync(path.join(V2, 'mouvements', f), 'utf8'));
      expect([f, j.format, j.cle]).toEqual([f, 'trainhub-mouvement/8', f.replace(/(--.*)?\.json$/, '')]);   // 272 : `<slug>--<id>.json` = une version du slug
      expect([f, 'muscles' in j, 'roles' in j]).toEqual([f, false, false]);
      expect([f, j.images.length]).toEqual([f, j.boucle.N]);
    });
  });
});

describe('271 — le module de l’app (js/mouvement.js) : le catalogue et les muscles', () => {
  const M = require('../../v2/js/mouvement.js');
  const Semaine = require('../../v2/js/semaine.js');
  const tous = fs.readdirSync(path.join(V2, 'mouvements')).filter((f) => f !== 'corps-glb.json');
  const exos = tous.filter((f) => !f.includes('--'));          // les slugs
  const versionsFichiers = tous.filter((f) => f.includes('--')); // 272 : une version = son fichier `<slug>--<id>.json`

  test('chaque slug du CATALOGUE a son JSON, et aucun JSON n’est orphelin', () => {
    const inscrits = Object.keys(M.CATALOGUE).map((s) => M.CATALOGUE[s]).sort();
    expect(inscrits).toEqual(exos.slice().sort());
    Object.keys(M.CATALOGUE).forEach((s) => expect([s, M.CATALOGUE[s]]).toEqual([s, s + '.json']));
  });

  test('272 — chaque version a son fichier, déclarée par son slug ; aucun fichier de version orphelin', () => {
    const declares = [];
    exos.forEach((f) => {
      const j = JSON.parse(fs.readFileSync(path.join(V2, 'mouvements', f), 'utf8'));
      if (!j.versions) return;
      expect([f, j.versions.length >= 2]).toEqual([f, true]);
      j.versions.forEach((v) => {
        expect([f, v.fichier === f || v.fichier === f.replace(/\.json$/, '') + '--' + v.id + '.json']).toEqual([f, true]);
        expect([v.fichier, tous.includes(v.fichier)]).toEqual([v.fichier, true]);
        if (v.fichier !== f) declares.push(v.fichier);
      });
      expect([f, j.versions.some((v) => v.id === j.version)]).toEqual([f, true]);
    });
    expect(declares.sort()).toEqual(versionsFichiers.sort());
  });

  test('existe / url : une clé du catalogue, rien d’autre (pas de prototype, pas de devinette)', () => {
    expect(M.existe('squat_barre')).toBe(true);
    expect(M.url('squat_barre')).toBe('/mouvements/squat_barre.json');
    ['toString', 'constructor', '__proto__', 'squat', '', null, undefined, 42].forEach((x) => {
      expect([x, M.existe(x), M.url(x)]).toEqual([x, false, null]);
    });
  });

  test('⚠️ chaque clé de muscle de l’app (Semaine.LIBELLES_MUSCLE) a sa table vers le corps 3D, et rien de plus', () => {
    expect(Object.keys(M.MUSCLES_APP).sort()).toEqual(Object.keys(Semaine.LIBELLES_MUSCLE).sort());
    const corps = JSON.parse(fs.readFileSync(path.join(V2, 'mouvements/corps-glb.json'), 'utf8'));
    const b = Buffer.from(corps.b64, 'base64');
    const groupes = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString()).extras.muscles;
    Object.keys(M.MUSCLES_APP).forEach((k) => M.MUSCLES_APP[k].forEach((g) => expect([k, g, groupes.indexOf(g) >= 0]).toEqual([k, g, true])));
  });

  test('les libellés par défaut sont ceux de l’app (l’app passe les siens de toute façon)', () => {
    expect(M.commun.LIBELLES).toEqual(Semaine.LIBELLES_MUSCLE);
  });

  test('les rôles se lisent sur le catalogue ; une clé inconnue n’est jamais devinée', () => {
    const r = M.rolesDuCatalogue({ primaires: ['quadriceps', 'fessiers'], secondaires: [], stabilisateurs: ['bas_du_dos', 'jambes'] });
    expect(r.roles).toEqual({ prim: ['quadriceps', 'fessiers', 'fessier_moyen'], sec: [], stab: ['bas_du_dos'] });
    // tour 9 : le moyen fessier sert les abducteurs et les fessiers ; cité deux fois, il prend le rôle le plus fort (colorer lit prim d'abord)
    const ab = M.rolesDuCatalogue({ primaires: ['abducteurs'], secondaires: ['fessiers'] }).roles;
    expect(ab.prim).toEqual(['abducteurs', 'fessier_moyen']); expect(ab.sec).toEqual(['fessiers', 'fessier_moyen']);
    expect(r.inconnues).toEqual(['jambes']);
    expect(M.rolesDuCatalogue(null).roles).toEqual({ prim: [], sec: [], stab: [] });
  });

  test('aucun innerHTML, aucun attribut style, aucun console : les styles sont des classes de styles.css', () => {
    const src = fs.readFileSync(path.join(V2, 'js/mouvement.js'), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    expect(src).not.toMatch(/\.style\s*(\.|\[|=(?!=))|setAttribute\(\s*['"]style/);
    expect(src).not.toMatch(/console\./);
    const css = fs.readFileSync(path.join(V2, 'styles.css'), 'utf8');
    ['.exo-mouvement', '.thm-vue', '.thm-canevas', '.thm-fige', '.thm-btn', '.thm-leg', '.thm-annonce'].forEach((c) => expect([c, css.indexOf(c) >= 0]).toEqual([c, true]));
  });

  test('index.html le charge avant rendu.js ; la coquille le garde ; rien d’autre du mouvement n’y entre', () => {
    const index = fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
    expect(index.indexOf('/js/mouvement.js')).toBeGreaterThan(0);
    expect(index.indexOf('/js/mouvement.js')).toBeLessThan(index.indexOf('/js/rendu.js'));
    const SW = require('../../v2/service-worker.js');
    expect(SW.SHELL).toContain('./js/mouvement.js');
    expect(SW.SHELL.filter((f) => /mouvements\/|three|GLTF/.test(f))).toEqual([]);
  });

  test('⚠️ la CSP n’a pas bougé pour le mouvement : ni wasm, ni eval ; `blob:` seulement pour les images (les textures des GLB de « Ton année »)', () => {
    const index = fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
    const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(index)[1];
    expect(csp).not.toMatch(/wasm-unsafe-eval|unsafe-eval|unsafe-inline/);
    // 11/12/2026 — `blob:` pour les IMAGES seulement : le GLTFLoader décode les textures d'un GLB par une URL `blob:` (Safari, Firefox). Jamais pour un script, un cadre ou une connexion.
    // 23/12/2026 — plus l'origine Supabase : les photos de séance du fil sont des adresses signées du bucket privé (`urlsPhotos`). Sans elle, le navigateur les bloque toutes.
    const origine = /URL: '(https:\/\/[^']+)'/.exec(fs.readFileSync(path.join(V2, 'js/config.js'), 'utf8'))[1];
    expect(csp).toContain("img-src 'self' data: blob: " + origine + ';');
    // `blob:` aussi en `connect-src` : le GLTFLoader (Chrome) décode une texture par `fetch(blob:)` (ImageBitmapLoader) ; rien d'autre n'y change.
    expect(csp).toMatch(/connect-src 'self' blob: https:\/\/swwygywahfdenyzotrce\.supabase\.co;/);
    expect(csp.replace(/img-src[^;]*;/, '').replace(/media-src[^;]*;/, '').replace(/connect-src[^;]*;/, '')).not.toMatch(/blob:/);   // jamais pour un script, un cadre ou un style ; l'image figée de la vue est un toDataURL
  });
});
