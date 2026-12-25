// v2-atelier/outils/objets-bilan.js — les deux objets lourds des ÉCRANS du bilan (v2/bilan/tgv.glb, ariane.glb), fabriqués par ce script : aucune œuvre d'un tiers, aucun logiciel 3D.
// (Le film a les siens, en disques : v2/annee/tgv.js, ariane.js.) Unités : le mètre ; l'avant vers +z, le sol à y = 0, comme les autres modèles.   node v2-atelier/outils/objets-bilan.js
'use strict';
const fs = require('fs'), path = require('path'), SORTIE = path.join(__dirname, '../../v2/bilan');

// un modèle : des surfaces rangées par matière
function modele(matieres) {
  const M = matieres.map((m) => Object.assign({ p: [], n: [], i: [], vus: new Map() }, m)), de = (nom) => M.find((m) => m.nom === nom);
  function triangle(nom, P, N) { const m = de(nom); P.forEach((p, k) => { const cle = p.concat(N[k]).map((x) => x.toFixed(3)).join(' '); if (!m.vus.has(cle)) { m.vus.set(cle, m.p.length / 3); m.p.push(...p); m.n.push(...N[k]); } m.i.push(m.vus.get(cle)); }); }   // un sommet partagé ne s'écrit qu'une fois
  const moins = (a, b) => a.map((x, i) => x - b[i]), croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unite = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  function quad(nom, a, b, c, d, N) { const n = N || Array(4).fill(unite(croix(moins(b, a), moins(d, a)))); triangle(nom, [a, b, c], [n[0], n[1], n[2]]); triangle(nom, [a, c, d], [n[0], n[2], n[3]]); }
  // une surface lisse : f(u, v) -> [x, y, z] ; `nom(u, v)` donne la matière de chaque facette ; la normale est celle de la surface, `sens` la tourne vers le dehors
  function surface(f, nu, nv, nom, sens) {
    const e = 1e-4, N = (u, v) => unite(croix(moins(f(u + e, v), f(u - e, v)), moins(f(u, v + e), f(u, v - e))).map((x) => x * sens));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / nu, b / nv]); if (sens < 0) c.reverse();
      quad(nom((i + .5) / nu, (j + .5) / nv), ...c.map((x) => f(...x)), c.map((x) => N(Math.min(1 - 2 * e, Math.max(2 * e, x[0])), Math.min(1 - 2 * e, Math.max(2 * e, x[1]))))); }
  }
  function boite(nom, l, h, p, x, y, z) { const X = [x - l / 2, x + l / 2], Y = [y - h / 2, y + h / 2], Z = [z - p / 2, z + p / 2], s = (a, b, c) => [X[a], Y[b], Z[c]];
    quad(nom, s(0, 0, 1), s(1, 0, 1), s(1, 1, 1), s(0, 1, 1)); quad(nom, s(1, 0, 0), s(0, 0, 0), s(0, 1, 0), s(1, 1, 0)); quad(nom, s(1, 0, 1), s(1, 0, 0), s(1, 1, 0), s(1, 1, 1)); quad(nom, s(0, 0, 0), s(0, 0, 1), s(0, 1, 1), s(0, 1, 0)); quad(nom, s(0, 1, 1), s(1, 1, 1), s(1, 1, 0), s(0, 1, 0)); quad(nom, s(0, 0, 0), s(1, 0, 0), s(1, 0, 1), s(0, 0, 1)); }
  function ecrire(nom) {
    const vues = [], acces = [], morceaux = []; let o = 0;
    const ajouter = (t, a, type, cible, bornes) => { const b = Buffer.from(t.buffer); vues.push({ buffer: 0, byteOffset: o, byteLength: b.length, target: cible }); morceaux.push(b); o += b.length; acces.push(Object.assign({ bufferView: vues.length - 1, componentType: t instanceof Float32Array ? 5126 : 5125, count: a, type }, bornes)); return acces.length - 1; };
    const prim = M.filter((m) => m.i.length).map((m, k) => { const n = m.p.length / 3, axe = (q) => m.p.filter((x, i) => i % 3 === q), min = [0, 1, 2].map((q) => Math.fround(axe(q).reduce((a, b) => Math.min(a, b)))), max = [0, 1, 2].map((q) => Math.fround(axe(q).reduce((a, b) => Math.max(a, b))));
      return { attributes: { POSITION: ajouter(new Float32Array(m.p), n, 'VEC3', 34962, { min, max }), NORMAL: ajouter(new Float32Array(m.n), n, 'VEC3', 34962) }, indices: ajouter(new Uint32Array(m.i), m.i.length, 'SCALAR', 34963), material: k }; });
    const g = { asset: { version: '2.0', generator: 'objets-bilan.js' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: nom }], meshes: [{ primitives: prim }], bufferViews: vues, accessors: acces, buffers: [{ byteLength: o }],
      materials: M.filter((m) => m.i.length).map((m) => ({ name: m.nom, pbrMetallicRoughness: { baseColorFactor: [...m.couleur, 1], metallicFactor: m.metal || 0, roughnessFactor: m.rugueux }, emissiveFactor: m.lueur || [0, 0, 0] })) };
    let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const bin = Buffer.concat(morceaux), t = Buffer.alloc(12), a = Buffer.alloc(8), b = Buffer.alloc(8);
    t.writeUInt32LE(0x46546C67, 0); t.writeUInt32LE(2, 4); t.writeUInt32LE(28 + j.length + bin.length, 8); a.writeUInt32LE(j.length, 0); a.writeUInt32LE(0x4E4F534A, 4); b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x004E4942, 4);
    fs.writeFileSync(path.join(SORTIE, nom + '.glb'), Buffer.concat([t, a, j, b, bin])); console.log(nom + '.glb', Math.round((28 + j.length + bin.length) / 1024) + ' Ko');
  }
  return { surface, boite, quad, ecrire };
}

// LA RAME : la motrice et son long nez, puis le début d'une voiture à deux étages (une rame entière, 200 m, ne serait qu'un trait à l'écran)
(function tgv() {
  const L = 31, NEZ = 8.5, pas = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const m = modele([{ nom: 'caisse', couleur: [.62, .65, .70], rugueux: .35, metal: .25 }, { nom: 'bleu', couleur: [.03, .09, .27], rugueux: .35 }, { nom: 'vitre', couleur: [.012, .016, .025], rugueux: .12 }, { nom: 'bas', couleur: [.07, .075, .09], rugueux: .7 }, { nom: 'roue', couleur: [.35, .35, .38], rugueux: .4, metal: .8 }, { nom: 'phare', couleur: [1, .95, .8], rugueux: .3, lueur: [1, .9, .65] }]);
  const JOINTS = [18.5];
  const forme = (u, a) => {
    const z = u * L, v = Math.min(1, z / NEZ + .004), serre = Math.min(...JOINTS.map((j) => Math.abs(z - j))) < .12 ? .16 : 0, w = .55 + .9 * Math.pow(Math.sin(v * Math.PI / 2), .8) - serre, haut = 1.5 + 2.8 * pas(v * .95 + .02) - serre, bas = .55, r = w * .45;
    const f = haut - r - bas, c = Math.PI / 2 * r, l = 2 * f + 2 * c + 2 * (w - r); let x = a * l, g = 1; if (x > l / 2) { x = l - x; g = -1; }
    const p = x < f ? [w, bas + x] : x < f + c ? [w - r + r * Math.cos((x - f) / r), haut - r + r * Math.sin((x - f) / r)] : [w - r - (x - f - c), haut]; return [g * p[0], p[1], L / 2 - z];
  };
  const piece = (u, a) => {
    const z = u * L, y = forme(u, a)[1], voiture = z > JOINTS[0] + .3, cote = Math.abs(a - .5) > .2;
    if (JOINTS.some((j) => Math.abs(z - j) < .15)) return 'bas'; if (z > 4.6 && z < 7.2 && Math.abs(a - .5) < .25) return 'vitre'; if (y < .95) return 'bas';
    if (voiture && cote && z % 1.9 > .45 && ((y > 1.45 && y < 2.1) || (y > 2.95 && y < 3.55))) return 'vitre'; if (z > 7.6 && y > 2.6 && cote) return 'bleu'; return y > 2.2 && y < 2.6 && z > 2 && cote ? 'bleu' : 'caisse';
  };
  m.surface(forme, 124, 56, piece, 1);
  m.quad('bas', ...[[-1, .55], [-1, 1.3], [1, 1.3], [1, .55]].map(([s, y]) => [s * 1.3, y === .55 ? .55 : 3.6, -L / 2 + .02]));
  const fond = Array.from({ length: 25 }, (x, i) => forme(1e-6, i / 24)); for (let i = 0; i < 24; i++) m.quad('caisse', fond[i], fond[i + 1], [0, 1, L / 2], [0, 1, L / 2]);
  for (let z = 6; z < L - 2; z += 9) [0, 2.6].forEach((d) => [-1, 1].forEach((c) => { const n = 24, f = (k) => [c * 1.18, .5 + .5 * Math.sin(6.28318 * k / n), L / 2 - z - d + .5 * Math.cos(6.28318 * k / n)]; for (let k = 0; k < n; k++) c > 0 ? m.quad('roue', f(k + 1), f(k), [c * 1.2, .5, L / 2 - z - d], [c * 1.2, .5, L / 2 - z - d]) : m.quad('roue', f(k), f(k + 1), [c * 1.2, .5, L / 2 - z - d], [c * 1.2, .5, L / 2 - z - d]); m.boite('bas', .2, .5, 1.2, c * .9, .5, L / 2 - z - d); }));
  [-1, 1].forEach((c) => m.boite('phare', .34, .2, .3, c * .48, 1.12, L / 2 - .1)); m.ecrire('tgv');
})();

// LA FUSÉE, debout sur sa table de lancement, celle qui la mène au pas de tir sur des rails
(function ariane() {
  const m = modele([{ nom: 'blanc', couleur: [.86, .86, .87], rugueux: .5 }, { nom: 'coiffe', couleur: [.93, .93, .93], rugueux: .4 }, { nom: 'noir', couleur: [.035, .038, .045], rugueux: .5 }, { nom: 'ocre', couleur: [.55, .26, .05], rugueux: .7 }, { nom: 'table', couleur: [.33, .35, .39], rugueux: .6, metal: .4 }, { nom: 'jaune', couleur: [.75, .42, .03], rugueux: .6 }]), H = 3.4;
  const tube = (z, r, bas, haut, pointe, nom, rangs) => m.surface((u, a) => { const y = bas + u * (haut - bas), q = Math.max(0, (y - haut + pointe) / pointe), k = r * Math.sqrt(Math.max(0, 1 - Math.pow(q, 2.1))); return [k * Math.sin(6.28318 * a), H + y, z + k * Math.cos(6.28318 * a)]; }, rangs, 40, nom, -1);
  const cone = (z, r0, r1, bas, haut) => m.surface((u, a) => { const r = r0 + (r1 - r0) * u; return [r * Math.sin(6.28318 * a), H + bas + u * (haut - bas), z + r * Math.cos(6.28318 * a)]; }, 3, 32, () => 'noir', -1);
  tube(0, 2.7, 3, 34, .001, (u) => u > .94 || u < .04 ? 'noir' : u > .2 && u < .24 ? 'ocre' : 'blanc', 50); tube(0, 2.7, 34, 53, 8, (u) => u < .05 ? 'noir' : 'coiffe', 40); cone(0, 1.15, .5, .4, 3.1);
  [-1, 1].forEach((c) => { tube(c * 4.35, 1.55, 1.8, 32, 4, (u) => u > .8 && u < .84 ? 'ocre' : u < .05 ? 'noir' : 'blanc', 50); cone(c * 4.35, 1.5, .8, .1, 1.9); m.boite('noir', .5, .5, 1.2, 0, H + 6, c * 2.8); m.boite('noir', .5, .5, 1.2, 0, H + 27, c * 2.8); });
  m.boite('table', 13, 2.2, 22, 0, 2.2, 0); m.boite('jaune', 13.2, .35, 22.2, 0, 3.25, 0); [-1, 1].forEach((x) => [-1, 1].forEach((z) => { m.boite('noir', 2, 1.2, 5, x * 4.2, .6, z * 6.5); }));
  m.ecrire('ariane');
})();
