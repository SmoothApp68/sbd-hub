// anim-controles.test.js — les juges de la fabrique. Chaque contrôle attrape un défaut PLANTÉ exprès ; les mesures de
// profondeur passent le TÉMOIN de la leçon 1 (membre enfoncé de 2 à 10 cm : la profondeur croît et reste à ±0,5 cm).
// Lecture seule de v2/.
const path = require('path');
const F = path.join(__dirname, '..', '..', 'v2-atelier', 'animations', 'fabrique');
const M = require(path.join(F, 'maths.js'));
const S = require(path.join(F, 'squelette.js'));
const P = require(path.join(F, 'pose.js'));
const I = require(path.join(F, 'importer.js'));
const X = require(path.join(F, 'voxels.js'));
const K = require(path.join(F, 'controles.js'));
const { assembler } = require(path.join(F, 'assembleur.js'));

jest.setTimeout(120000);
const copie = (o) => JSON.parse(JSON.stringify(o));
const curl = () => copie(I.importerFichier('curl_biceps_haltere').meta);
// applique `f(monde, k)` à chaque pose (départ, fin, images) d'un JSON
function modifier(J, f) {
  const un = (im, k) => { const m = P.depuisImage(im, J.os); f(m, k); return P.versImage(m, J.os); };
  J.depart = un(J.depart, 'depart'); J.fin = un(J.fin, 'fin'); J.images = J.images.map(un); return J;
}
const translater = (os, v) => (m) => os.forEach((o) => { m[o].t = M.add(m[o].t, v); });
const valeur = (J, nom, opt) => K.controler(J, Object.assign({ seulement: [nom] }, opt || {})).controles.find((c) => c.nom === nom || c.nom.startsWith(nom.replace(/_max_.*$/, '')));

describe('le TÉMOIN (leçon 1) : la profondeur ne plafonne pas', () => {
  const V = X.corpsPlein(), R = V.regions.tronc;
  // le voxel le plus profond du tronc, et la direction vers lui depuis la surface la plus proche : sur ce segment, la
  // profondeur vraie d'un point vaut sa distance à la surface (la boule de rayon max centrée là est entièrement dans le corps)
  let c = -1; for (let q = 0; q < R.prof.length; q++) if (R.corpsV[q] && (c < 0 || R.prof[q] > R.prof[c])) c = q;
  const k = c % R.n[2], j = ((c - k) / R.n[2]) % R.n[1], i = (c - k - j * R.n[2]) / (R.n[1] * R.n[2]);
  const centre = [R.o[0] + (i + 0.5) * R.H, R.o[1] + (j + 0.5) * R.H, R.o[2] + (k + 0.5) * R.H];
  let surf = null, best = Infinity;
  for (let q = 0; q < R.corpsV.length; q++) { if (R.corpsV[q]) continue; const kk = q % R.n[2], jj = ((q - kk) / R.n[2]) % R.n[1], ii = (q - kk - jj * R.n[2]) / (R.n[1] * R.n[2]);
    const p = [R.o[0] + (ii + 0.5) * R.H, R.o[1] + (jj + 0.5) * R.H, R.o[2] + (kk + 0.5) * R.H], d = M.len(M.sub(p, centre)); if (d < best) { best = d; surf = p; } }
  const u = M.norm(M.sub(centre, surf)), s0 = M.sub(surf, M.mul(u, R.H / 2));   // la surface, entre le dernier voxel du dehors et le premier du corps

  test('le tronc est assez épais pour planter 10 cm', () => { expect(R.prof[c]).toBeGreaterThan(10.5); });
  test('un point planté à d cm (2 à 10) est lu à ±0,5 cm de d, et la lecture croît', () => {
    let prec = 0;
    for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const lu = X.profondeurRepos(R, M.add(s0, M.mul(u, d)));
      expect(Math.abs(lu - d)).toBeLessThanOrEqual(0.5);
      expect(lu).toBeGreaterThan(prec); prec = lu;
    }
  });
  test('le même témoin dans un corps POSÉ (le tronc penché de 50° du bas du squat) : lecture identique', () => {
    const m = P.depuisImage(I.importerFichier('squat_barre').meta.fin);
    const autres = S.OS.filter((o) => !K.CHAINE.bras_d.includes(o));
    for (const d of [3, 6, 10]) {
      const repos = M.add(s0, M.mul(u, d)), bo = V.regions.tronc.os[c] >= 0 ? V.corps.os[V.regions.tronc.os[c]] : 'thorax';
      const lu = X.profondeurPosee(V, m, M.Commun.appliquer(m[bo], repos), autres);
      expect(Math.abs(lu - d)).toBeLessThanOrEqual(0.5);
    }
  });
  test('un BRAS enfoncé de 2 à 10 cm dans le flanc : la profondeur lue croît avec l\'enfoncement et dépasse 5 cm à 10 cm', () => {
    let prec = -1; const lus = [];
    for (const d of [0, 2, 4, 6, 8, 10]) {
      const J = modifier(curl(), translater(K.CHAINE.bras_d, [0, 0, -d]));
      const lu = valeur(J, 'bras_dans_corps_cm').valeur; lus.push(lu);
      expect(lu).toBeGreaterThanOrEqual(prec - 0.25); prec = lu;
    }
    expect(lus[0]).toBeLessThanOrEqual(0.5); expect(lus[5]).toBeGreaterThan(5);
  });
});

describe('chaque contrôle attrape un défaut planté', () => {
  test('bras dans le corps : propre à 0, attrapé enfoncé de 6 cm', () => {
    expect(valeur(curl(), 'bras_dans_corps_cm').ok).toBe(true);
    const v = valeur(modifier(curl(), translater(K.CHAINE.bras_d, [0, 0, -6])), 'bras_dans_corps_cm');
    expect(v.ok).toBe(false); expect(v.valeur).toBeGreaterThan(2);
  });
  test('jambe dans jambe : propre à 0, attrapé la jambe droite portée de 12 cm vers la gauche', () => {
    expect(valeur(curl(), 'jambe_dans_jambe_cm').ok).toBe(true);
    const v = valeur(modifier(curl(), translater(K.CHAINE.jambe_d, [0, 0, -12])), 'jambe_dans_jambe_cm');
    expect(v.ok).toBe(false);
  });
  test('matériel sous la peau : la barre du squat descendue de 12 cm dans le tronc', () => {
    const J = copie(I.importerFichier('squat_barre').meta);
    expect(valeur(J, 'materiel_sous_la_peau_cm').ok).toBe(true);
    const P2 = J.pistes.barre; [P2.depart, P2.fin].concat(P2.images).forEach((b) => { b[1] -= 12; });
    expect(valeur(J, 'materiel_sous_la_peau_cm').ok).toBe(false);
  });
  test('bornes : coude à 160° (≤ 152), poignet incliné de 30° vers le radius (≤ 25)', () => {
    const tr = I.articuler(I.importer(JSON.stringify(curl())));
    const J = copie(tr.meta), poser = (a) => P.versImage(P.cinematique(a), J.os);
    const plier = (a) => { a = copie(a); a.loc.avbp_d = M.qAxe(S.charniere('coude', 'd'), 145); a.loc.main_d = M.qAxe(M.cross(S.axeAvantBras('d'), [-0.1489, 0.1619, 0.9755]), 30); return a; };
    J.fin = poser(plier(tr.art.fin));
    const r = K.controler(J, { seulement: ['bornes'] }).controles;
    expect(r.find((c) => c.nom === 'coude_flexion_max_deg').ok).toBe(false);
    expect(r.find((c) => c.nom === 'poignet_inclinaison_radiale_max_deg').ok).toBe(false);
    expect(K.controler(curl(), { seulement: ['bornes'] }).ok).toBe(true);
  });
  test('bornes : la hanche du bas de squat (143°) dépasse 130° — la leçon 7 la juge', () => {
    const r = K.controler(I.importerFichier('squat_barre').meta, { seulement: ['bornes'] }).controles.find((c) => c.nom === 'hanche_flexion_max_deg');
    expect(r.valeur).toBeGreaterThan(130); expect(r.ok).toBe(false);
  });
  test('sol : la main d\'appui à plat ne compte pas le maillage que l\'app ne dessine pas (pont_fessier)', () => {
    expect(valeur(I.importerFichier('pont_fessier').meta, 'sol_min_cm').ok).toBe(true);
  });
  test('sol : le corps descendu de 3 cm', () => {
    const tous = (m) => S.OS.forEach((o) => { m[o].t = M.add(m[o].t, [0, -3, 0]); });
    expect(valeur(curl(), 'sol_min_cm').ok).toBe(true);
    expect(valeur(modifier(curl(), tous), 'sol_min_cm').ok).toBe(false);
  });
  test('prise : la barre du squat décalée de 3 cm hors des mains', () => {
    const rec = require(path.join(F, 'recettes', 'squat_barre.js')), J = assembler(rec, { sansCamera: true }).json, opt = { prises: [{ partie: 'barre', mains: ['main_d', 'main_g'] }] };
    expect(valeur(J, 'prise_ecart_max_cm', opt).ok).toBe(true);
    const P2 = J.pistes.barre; [P2.depart, P2.fin].concat(P2.images).forEach((b) => { b[0] += 3; });
    expect(valeur(J, 'prise_ecart_max_cm', opt).ok).toBe(false);
  });
  test('saut d\'os : une main tournée de 40° sur une seule image', () => {
    expect(valeur(curl(), 'saut_os_max_deg').ok).toBe(true);
    const J = modifier(curl(), (m, k) => { if (k === 20) m.main_d.q = M.qMul(m.main_d.q, M.qAxe([1, 0, 0], 40)); });
    expect(valeur(J, 'saut_os_max_deg').ok).toBe(false);
  });
  test('articulation disjointe : un tibia détaché de 1 cm', () => {
    expect(valeur(curl(), 'articulations_disjointes_cm').ok).toBe(true);
    expect(valeur(modifier(curl(), translater(['tibia_d'], [1, 0, 0])), 'articulations_disjointes_cm').ok).toBe(false);
  });
  test('pli du genou (seuil à confirmer : mesuré, montré, jamais un échec) : le talon ramené contre la cuisse est vu hors seuil', () => {
    expect(valeur(curl(), 'pli_genou_cm').horsSeuil).toBe(false);
    const tr = I.articuler(I.importer(JSON.stringify(curl()))), J = copie(tr.meta);
    const a = copie(tr.art.fin); a.loc.tibia_d = M.qAxe(S.charniere('genou', 'd'), 160); J.fin = P.versImage(P.cinematique(a), J.os);
    const v = valeur(J, 'pli_genou_cm'); expect(v.horsSeuil).toBe(true); expect(v.ok).toBe(true); expect(v.info).toBe(true);
  });
});
