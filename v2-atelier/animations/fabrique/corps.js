'use strict';
// corps.js — lit le corps de l'app (v2/mouvements/corps-glb.json) : un GLB en base 64, glTF 2.0 + KHR_mesh_quantization.
// Rend, pour chaque maillage à peau, les sommets AU REPOS en cm (matrice de liaison appliquée : elle n'est que la
// déquantification), les 4 os et poids de chaque sommet, les triangles, et pour le noyau ses volumes fermés.
// Lecture seule : rien n'est jamais écrit dans v2/.
const fs = require('fs');
const path = require('path');

const RACINE = path.resolve(__dirname, '..', '..', '..');
const DOSSIER_MOUVEMENTS = path.join(RACINE, 'v2', 'mouvements');
const FICHIER_CORPS = path.join(DOSSIER_MOUVEMENTS, 'corps-glb.json');

const CT = { 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function decoderGLB(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('corps : pas un GLB');
  const lj = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.slice(20, 20 + lj).toString('utf8'));
  const lb = buf.readUInt32LE(20 + lj);
  const bin = buf.slice(28 + lj, 28 + lj + lb);
  return { gltf, bin };
}

function accesseur(g, bin, i) {
  const a = g.accessors[i], bv = g.bufferViews[a.bufferView], [sz, fn] = CT[a.componentType], nc = NC[a.type];
  const st = bv.byteStride || sz * nc, o = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = new Array(a.count);
  for (let k = 0; k < a.count; k++) {
    const r = new Array(nc);
    for (let c = 0; c < nc; c++) {
      let v = bin[fn](o + k * st + c * sz);
      if (a.normalized) {
        if (a.componentType === 5122) v = Math.max(v / 32767, -1);
        else if (a.componentType === 5121) v = v / 255;
        else if (a.componentType === 5123) v = v / 65535;
      }
      r[c] = v;
    }
    out[k] = nc === 1 ? r[0] : r;
  }
  return out;
}

// matrice glTF (colonnes) appliquée à un point
function mat4Point(m, v) {
  return [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
}

let cache = null;
function lireCorps(fichier) {
  fichier = fichier || FICHIER_CORPS;
  if (cache && cache.fichier === fichier) return cache.corps;
  const j = JSON.parse(fs.readFileSync(fichier, 'utf8'));
  const { gltf: g, bin } = decoderGLB(Buffer.from(j.b64, 'base64'));
  const os = g.extras.os.slice(), muscles = g.extras.muscles.slice();
  const maillages = {};
  g.nodes.forEach((n) => {
    if (n.mesh === undefined) return;
    const m = g.meshes[n.mesh], p = m.primitives[0], skin = g.skins[n.skin];
    const ibm = accesseur(g, bin, skin.inverseBindMatrices);
    const jointNoms = skin.joints.map((ji) => g.nodes[ji].name);
    const P = accesseur(g, bin, p.attributes.POSITION), J = accesseur(g, bin, p.attributes.JOINTS_0), W = accesseur(g, bin, p.attributes.WEIGHTS_0);
    const I = accesseur(g, bin, p.indices);
    // les matrices de liaison d'une peau sont identiques pour ses 30 os (vérifié à la lecture) : une déquantification
    const m0 = ibm[0];
    ibm.forEach((mm, k) => { for (let c = 0; c < 16; c++) if (Math.abs(mm[c] - m0[c]) > 1e-6) throw new Error('corps : liaison non uniforme, ' + n.name + ' os ' + k); });
    const sommets = P.map((v) => mat4Point(m0, v));
    // os de chaque sommet, par index dans `os` (extras) ; poids renormalisés
    const idx = J.map((jj) => jj.map((k) => os.indexOf(jointNoms[k])));
    const poids = W.map((w) => { const t = w[0] + w[1] + w[2] + w[3] || 1; return w.map((x) => x / t); });
    const tri = [];
    for (let t = 0; t < I.length; t += 3) tri.push([I[t], I[t + 1], I[t + 2]]);
    const res = { nom: n.name, sommets, os: idx, poids, triangles: tri };
    if (p.attributes._MUSCLE !== undefined) res.muscle = accesseur(g, bin, p.attributes._MUSCLE).map((x) => x[0]);
    maillages[n.name] = res;
  });
  const corps = { os, muscles, maillages, repere: g.extras.repere, unite: g.extras.unite };
  corps.volumes = volumesFermes(corps);
  cache = { fichier, corps };
  return corps;
}

// l'os dominant d'un sommet
function osDominant(m, v) { const w = m.poids[v]; let b = 0; for (let k = 1; k < 4; k++) if (w[k] > w[b]) b = k; return m.os[v][b]; }

const FAMILLE = (n) => {
  if (n === 'tete') return 'tete';
  if (/^(bras|epaule_mi|coude_mi|avbp)_/.test(n)) return 'bras_' + n.slice(-1);
  if (/^(avbd|main)_/.test(n)) return 'avant_bras_' + n.slice(-1);
  if (/^(cuisse|tibia|genou_mi)_/.test(n)) return 'jambe_' + n.slice(-1);
  if (/^(pied|cheville_mi)_/.test(n)) return 'pied_' + n.slice(-1);
  return 'tronc';
};

// le noyau : ses composantes connexes, chacune un volume fermé, nommée par la famille de ses os dominants
function volumesFermes(corps) {
  const m = corps.maillages.noyau, N = m.sommets.length, par = Array.from({ length: N }, (_, i) => i);
  const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  m.triangles.forEach(([a, b, c]) => { const ra = f(a); par[f(b)] = ra; par[f(c)] = ra; });
  const comp = new Map();
  for (let v = 0; v < N; v++) { const r = f(v); if (!comp.has(r)) comp.set(r, { sommets: [], triangles: [], vote: {} }); const c = comp.get(r); c.sommets.push(v);
    const fam = FAMILLE(corps.os[osDominant(m, v)]); c.vote[fam] = (c.vote[fam] || 0) + 1; }
  m.triangles.forEach((t, i) => comp.get(f(t[0])).triangles.push(i));
  const vols = {};
  for (const c of comp.values()) {
    const nom = Object.keys(c.vote).sort((a, b) => c.vote[b] - c.vote[a])[0];
    if (vols[nom]) throw new Error('corps : deux volumes ' + nom);
    vols[nom] = { nom, sommets: c.sommets, triangles: c.triangles };
  }
  return vols;
}

module.exports = { lireCorps, decoderGLB, accesseur, osDominant, FAMILLE, RACINE, DOSSIER_MOUVEMENTS, FICHIER_CORPS };
