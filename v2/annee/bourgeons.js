// LES BOURGEONS D'UN NUAGE, tirés d'une graine : une image qui se répète, la hauteur en rouge, sa pente sur les deux axes en vert et bleu. La lumière d'une mer de nuages s'y lit d'un coup, sans
// marches. Prise par l'ascension (ascension-decor.js) et par la montagne de l'escale (escale-montagne.js).
function Bourgeons(h) {
  var x, y, i, m = 256, o = new Uint8Array(m * m * 4), H = new Float32Array(m * m);
  [[7, .56], [15, .27], [33, .13], [71, .06]].forEach(function (oc) { var g = oc[0], P = [], a, b; for (a = 0; a < g * g; a++) P.push([h(), h(), .75 + .5 * h()]);
    for (y = 0; y < m; y++) for (x = 0; x < m; x++) { var fx = x / m * g, fy = y / m * g, ix = fx | 0, iy = fy | 0, best = 9; for (a = -1; a < 2; a++) for (b = -1; b < 2; b++) { var q = P[((iy + b + g) % g) * g + (ix + a + g) % g], u = ix + a + q[0] - fx, v = iy + b + q[1] - fy, e = (u * u + v * v) * q[2]; if (e < best) best = e; } H[y * m + x] += oc[1] * (1 - Math.min(1, best * 1.15)); } });
  for (y = 0; y < m; y++) for (x = 0; x < m; x++) { i = y * m + x; var px = H[y * m + (x + 1) % m] - H[y * m + (x + m - 1) % m], py = H[((y + 1) % m) * m + x] - H[((y + m - 1) % m) * m + x], b8 = function (v) { return Math.max(0, Math.min(255, Math.round(127.5 + v * m / 2 / 40 * 127.5))); }; o[4 * i] = Math.min(255, H[i] * 262); o[4 * i + 1] = b8(px); o[4 * i + 2] = b8(py); o[4 * i + 3] = 255; }
  var t = new THREE.DataTexture(o, m, m); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
