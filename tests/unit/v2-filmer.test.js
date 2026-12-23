/** @jest-environment jsdom */
// 23/12/2026 — l'essai « Filmer » (specs/deltas/2026-12-23-onglet-filmer.md) : ce que l'app lit d'une série filmée, le cadrage, et l'onglet
// qui n'existe que sur le téléphone où l'essai est allumé.
const fs = require('fs');
const path = require('path');
const L = require('../../v2/filmer/lecture.js');
const P = require('../../v2/filmer/placements.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');

// Un corps de face, en part d'une image carrée : buste de 0,2, bras de 0,24, chevilles à 0,85.
function corps(o) {
  const d = Object.assign({ epaule: 0.4, main: 0.16, large: 0.08, vu: 0.9, x: 0.5 }, o);
  const p = Array.from({ length: 33 }, () => ({ x: d.x, y: 0.5, visibility: d.vu }));
  const poser = (g, y) => { p[g] = { x: d.x + d.large, y, visibility: d.vu }; p[g + 1] = { x: d.x - d.large, y, visibility: d.vu }; };
  poser(11, d.epaule); poser(13, (d.epaule + d.main) / 2); poser(15, d.main); poser(23, d.epaule + 0.2); poser(25, 0.75); poser(27, d.pieds || 0.85);
  return p;
}
// Des tractions : les épaules montent de `aller` puis redescendent, mains fixes.
function tractions(allers, retouche) {
  const out = []; let t = 0;
  const image = (e) => { const p = corps({ epaule: e }); out.push({ t, p: retouche ? retouche(p, t) : p }); t += 1 / 15; };
  for (let i = 0; i < 20; i++) image(0.4);
  allers.forEach((a) => { for (let i = 0; i < 30; i++) image(0.4 - a * Math.sin(Math.PI * i / 30)); for (let i = 0; i < 12; i++) image(0.4); });
  return out;
}

describe('la lecture d’une série', () => {
  test('compte les rép, la première et la dernière, et leur trajet relatif', () => {
    const r = L.lire('tirer_haut', tractions([0.18, 0.18, 0.17, 0.14]), 1);
    expect(r.lu).toBe(true);
    expect(r.reps).toHaveLength(4);
    expect(r.reps[3].aller / r.reps[0].aller).toBeCloseTo(0.14 / 0.18, 1);
    expect(r.reps[0].fin - r.reps[0].debut).toBeGreaterThan(1.5);
    expect(r.reps[0].fin).toBeLessThan(r.reps[1].debut + 0.2);
  });
  test('un point qui saute sur une image ne fait pas une rép', () => {
    const r = L.lire('tirer_haut', tractions([0.18, 0.18], (p, t) => (Math.abs(t - 0.6) < 0.03 ? corps({ epaule: 0.1 }) : p)), 1);
    expect(r.reps).toHaveLength(2);
  });
  test('un corps caché, personne à l’image, une seule rép : « pas lu », rien n’est inventé', () => {
    expect(L.lire('tirer_haut', tractions([0.18, 0.18], (p) => p.map((q) => ({ ...q, visibility: 0.2 }))), 1)).toMatchObject({ lu: false, raison: 'cache', reps: [] });
    expect(L.lire('tirer_haut', tractions([0.18, 0.18], () => null), 1)).toMatchObject({ lu: false, raison: 'personne' });
    expect(L.lire('tirer_haut', tractions([0.18]), 1)).toMatchObject({ lu: false, raison: 'reps' });
    expect(L.lire(null, tractions([0.18, 0.18]), 1)).toMatchObject({ lu: false, raison: 'exercice' });
  });
  test('une vidéo coupée au milieu d’une rép ne la compte pas', () => {
    const im = tractions([0.18, 0.18, 0.18]);
    expect(L.lire('tirer_haut', im.slice(0, im.length - 22), 1).reps).toHaveLength(2);
  });
  test('la série est finie douze secondes après la dernière rép, jamais avant une rép', () => {
    const im = tractions([0.18, 0.18]), fin = im[im.length - 1].t, calme = (s) => im.concat(Array.from({ length: s * 15 }, (_, i) => ({ t: fin + i / 15, p: corps() })));
    expect(L.finie('tirer_haut', calme(6), 1)).toBe(false);
    expect(L.finie('tirer_haut', calme(14), 1)).toBe(true);
    expect(L.finie('tirer_haut', Array.from({ length: 900 }, (_, i) => ({ t: i / 15, p: corps() })), 1)).toBe(false);
  });
});

describe('le cadrage : une consigne, seulement ce que l’image montre', () => {
  const presse = P.de({ mouvement: 'developpe_epaules', equipement: 'barre' }), squat = P.de({ mouvement: 'squat', equipement: 'barre' });
  test.each([
    ['bien placé', corps({ main: 0.42 }), presse, 'bon'],
    ['personne', null, presse, 'personne'],
    ['pile de côté avec une barre', corps({ main: 0.42, large: 0.02 }), presse, 'cote'],
    ['pas de place au-dessus de la tête', corps({ main: 0.24, epaule: 0.22 }), presse, 'haut'],
    ['les pieds coupés', corps({ main: 0.5, pieds: 1.02 }), squat, 'pieds'],
    ['le corps caché', corps({ main: 0.42, vu: 0.2 }), presse, 'cache'],
    ['sur le bord', corps({ main: 0.42, x: 0.99 }), presse, 'bord']
  ])('%s', (_, p, vue, cle) => { expect(L.placement(p, 1, vue).cle).toBe(cle); });
  test('pile de côté, le sens du décalage suit la place conseillée', () => {
    expect(P.phrase('cote', presse)).toMatch(/l’avant\.$/);
    expect(P.phrase('cote', squat)).toMatch(/l’arrière\.$/);
  });
  test('chaque fiche dit sa lecture, sa place et si elle a été essayée ; la barre ne se filme jamais pile de côté', () => {
    Object.keys(P.PLACEMENTS).forEach((k) => {
      const v = P.PLACEMENTS[k];
      expect(L.LECTURES[v.lecture]).toBeTruthy();
      expect(['mesure', 'deduit']).toContain(v.preuve);
      expect(v.ou).toMatch(/ m, /);
      if (v.barre) { expect(v.biais).toBeGreaterThan(0); expect(Math.abs(v.angle - 90)).toBeGreaterThanOrEqual(30); }
      expect(P.schema(v).querySelector('.tel')).toBeTruthy();
    });
    expect(P.de({ mouvement: 'curl', equipement: 'barre' })).toBe(P.AUTRE);
  });
});

describe('l’onglet dans la fiche', () => {
  const app = lire('js/app.js');
  const source = app.slice(app.indexOf('  function essaiFilmer('), app.indexOf('  // 271 — LA VUE 3D DU MOUVEMENT.'));
  const jouer = (allume, seance) => {
    const relais = {}, racine = { location: { assign: jest.fn() } };
    const stockageSur = (n) => (n === 'localStorage' ? { getItem: () => allume } : { setItem: (k, v) => { relais[k] = v; } });
    const f = new Function('stockageSur', 'seance', 'Routeur', 'racine', 'Modele', source + 'return essaiFilmer;')(stockageSur, seance, require('../../v2/js/routeur.js'), racine, { mouvementDe: (i, s) => i[s].mouvement });
    return { geste: f('squat_barre', { nom: 'Squat (Barre)', equipement: 'barre' }, { squat_barre: { mouvement: 'squat' } }), relais, racine };
  };
  test('éteint : rien ; allumé : la page à part, avec où revenir', () => {
    expect(jouer(null, null).geste).toBeNull();
    const x = jouer('1', null); x.geste();
    expect(x.racine.location.assign).toHaveBeenCalledWith('/filmer/');
    expect(JSON.parse(x.relais['th-v2-filmer-exercice'])).toEqual({ slug: 'squat_barre', nom: 'Squat (Barre)', mouvement: 'squat', equipement: 'barre', retour: '/exercice/squat_barre' });
    const y = jouer('1', { exercices: [{ exercise_slug: 'squat_barre', groupe_superset: null }] }); y.geste();
    expect(JSON.parse(y.relais['th-v2-filmer-exercice']).retour).toBe('/saisie');
  });
  test('jamais sur un exercice en superset dans la séance', () => {
    expect(jouer('1', { exercices: [{ exercise_slug: 'squat_barre', groupe_superset: 1 }] }).geste).toBeNull();
  });
});

describe('rien ne sort du téléphone', () => {
  const page = lire('filmer/index.html'), entetes = lire('_headers');
  test('la page ne parle qu’à ce site, et elle seule ouvre la caméra', () => {
    expect(page).toMatch(/connect-src 'self' blob:;/);
    expect(page).not.toMatch(/https?:\/\//);
    expect(lire('index.html')).not.toMatch(/wasm-unsafe-eval|filmer/);
    expect(entetes.split('/filmer/*')[0]).toMatch(/Permissions-Policy: camera=\(\)/);
    expect(entetes).toMatch(/\/filmer\/\*\n {2}! Permissions-Policy\n {2}Permissions-Policy: camera=\(self\), microphone=\(\)/);
  });
  test('la bibliothèque ne porte plus son envoi de statistiques', () => {
    expect(lire('filmer/vision.mjs')).not.toMatch(/play\.googleapis|clearcut/i);
    expect(lire('filmer/filmer.js')).not.toMatch(/supabase|XMLHttpRequest|sendBeacon/i);
  });
  test('le service worker ne touche pas à cette page ; les vidéos partent avec le compte', () => {
    const sw = require('../../v2/service-worker.js');
    ['/filmer/', '/filmer/modele.task'].forEach((u) => {
      const repondre = jest.fn();
      sw.repondre({ request: { url: self.location.origin + u, method: 'GET', mode: 'navigate' }, respondWith: repondre });
      expect(repondre).not.toHaveBeenCalled();
    });
    expect(lire('js/app.js')).toMatch(/if \(surLeDisque && racine\.indexedDB\) \{ try \{ racine\.indexedDB\.deleteDatabase\('trainbase-filmer'\)/);
  });
});
