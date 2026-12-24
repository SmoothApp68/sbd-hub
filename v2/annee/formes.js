// LES FORMES : la même nuée de disques, une cible (place, orientation, couleur) par forme. Tout est tiré d'une graine : le film est identique à chaque lecture.
var Formes = (function () {
  var N = FAITS.disques, graine = 11;
  function semer(n) { graine = n; }
  function hasard() { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }
  var OR = [1, .56, .13], ARGENT = [.80, .87, .97], BRONZE = [.72, .27, .09], ACIER = [.27, .30, .35], NOIR = [.045, .05, .06];
  function vide() { return { p: new Float32Array(N * 4), q: new Float32Array(N * 4), c: new Float32Array(N * 4) }; }
  var Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), Q = new THREE.Quaternion();
  function poser(f, i, x, y, z, s, nx, ny, nz, c, e) {
    f.p[4 * i] = x; f.p[4 * i + 1] = y; f.p[4 * i + 2] = z; f.p[4 * i + 3] = s;
    Q.setFromUnitVectors(Y, v.set(nx, ny, nz).normalize());
    f.q[4 * i] = Q.x; f.q[4 * i + 1] = Q.y; f.q[4 * i + 2] = Q.z; f.q[4 * i + 3] = Q.w;
    f.c[4 * i] = c[0]; f.c[4 * i + 1] = c[1]; f.c[4 * i + 2] = c[2]; f.c[4 * i + 3] = e || 0;
  }
  function mel(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function melanger(t) { for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(hasard() * (i + 1)), x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function aleas() { semer(4242); var r = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) r[i] = hasard(); return r; }
  // groupes : le muscle de chaque disque (-1 : aucun), écrit par l'écran « muscle »
  return { N: N, vide: vide, poser: poser, mel: mel, melanger: melanger, semer: semer, hasard: hasard, aleas: aleas, groupes: new Float32Array(N).fill(-1), OR: OR, ARGENT: ARGENT, BRONZE: BRONZE, ACIER: ACIER, NOIR: NOIR };
})();
