// anim-fabrique.test.js — poseur + IK + assembleur : trois animations refabriquées DE ZÉRO (recettes), comparées image par
// image à celles de l'app. Lecture seule de v2/.
const path = require('path');
const F = path.join(__dirname, '..', '..', 'v2-atelier', 'animations', 'fabrique');
const M = require(path.join(F, 'maths.js'));
const S = require(path.join(F, 'squelette.js'));
const P = require(path.join(F, 'pose.js'));
const I = require(path.join(F, 'importer.js'));
const { deuxOs } = require(path.join(F, 'ik.js'));
const { poser } = require(path.join(F, 'poseur.js'));
const { assembler } = require(path.join(F, 'assembleur.js'));
const { comparer } = require(path.join(F, 'comparer.js'));
const { camera } = require(path.join(F, 'cadrage.js'));
const { lireCorps } = require(path.join(F, 'corps.js'));

describe('fabrique · IK à deux os', () => {
  const bras = { racine: S.centre('epaule'), haut: S.centre('coude'), bout: S.centre('poignet'), axe: S.charniere('coude'), origine: S.centre('epaule'), borne: [-12, 160] };
  test('le poignet atteint sa cible, la flexion est une rotation PURE autour de la charnière, le coude va vers le pôle', () => {
    for (const cible of [[20, 120, 30], [30, 140, 20], [-5, 100, 40], [10, 150, 35]]) {
      const s = deuxOs(Object.assign({ cible, pole: [-1, -0.5, 0.3] }, bras));
      expect(s.atteint).toBeLessThan(1e-6);
      const W = M.add(M.qRot(s.qBas, M.sub(S.centre('poignet'), S.centre('coude'))), M.add(bras.origine, M.qRot(s.qHaut, M.sub(S.centre('coude'), S.centre('epaule')))));
      expect(M.len(M.sub(W, cible))).toBeLessThan(1e-6);
      const rel = M.qMul(M.qInv(s.qHaut), s.qBas), tw = M.torsion(rel, S.charniere('coude'));
      expect(M.qAngleDe(tw.balancement)).toBeLessThan(1e-6);
      const E = M.add(bras.origine, M.qRot(s.qHaut, M.sub(S.centre('coude'), S.centre('epaule'))));
      const ax = M.norm(M.sub(cible, bras.origine)), perp = M.sub(M.sub(E, bras.origine), M.mul(ax, M.dot(M.sub(E, bras.origine), ax)));
      expect(M.dot(M.norm(perp), M.norm(M.sub([-1, -0.5, 0.3], M.mul(ax, M.dot([-1, -0.5, 0.3], ax)))))).toBeGreaterThan(0.999);
    }
  });
  test('hors d\'atteinte : le bras tendu, et l\'écart est rendu', () => {
    const s = deuxOs(Object.assign({ cible: [0, 138, 120], pole: [-1, 0, 0] }, bras));
    expect(s.atteint).toBeGreaterThan(40);
  });
  test('le poseur retrouve une pose de l\'app par ses cibles (IK du bras sur le poignet et la main de squat_barre)', () => {
    const tr = I.articuler(I.importerFichier('squat_barre')), a = tr.art.depart, m = P.cinematique(a);
    const W = M.appliquer(m.main_d, S.centre('poignet', 'd')), E = M.appliquer(m.avbp_d, S.centre('coude', 'd')), A = M.appliquer(m.bras_d, S.centre('epaule', 'd'));
    const ax = M.norm(M.sub(W, A)), pole = M.sub(M.sub(E, A), M.mul(ax, M.dot(M.sub(E, A), ax)));
    const r = poser({ racine: a.racine, rachis: a.loc.thorax, omoplates: { d: a.loc.omoplate_d }, bras: { d: { ik: { poignet: W, pole, main: m.main_d.q } } } });
    const m2 = P.cinematique(r.art);
    expect(M.len(M.sub(M.appliquer(m2.main_d, S.centre('poignet', 'd')), W))).toBeLessThan(0.01);
    expect(M.len(M.sub(M.appliquer(m2.avbp_d, S.centre('coude', 'd')), E))).toBeLessThan(0.3);   // le coude de l'app : charnière à 0,7° près
    expect(M.qAngle(m2.main_d.q, m.main_d.q)).toBeLessThan(0.01);
  });
});

// seuils : la pire articulation, toutes images confondues, et les poses figées départ / fin
const REFERENCES = { squat_barre: { pire: 6, figees: 3.5 }, developpe_couche_barre: { pire: 11, figees: 10.5 }, curl_biceps_haltere: { pire: 16, figees: 1.5 } };
describe('fabrique · trois animations refabriquées de zéro', () => {
  for (const [cle, seuil] of Object.entries(REFERENCES)) {
    test(cle + ' : format 8 complet, aucune note du poseur, proche de l\'animation de l\'app', () => {
      const rec = require(path.join(F, 'recettes', cle + '.js'));
      const tr = assembler(rec, { sansCamera: true });
      expect(tr.notes).toEqual([]);
      const J = JSON.parse(tr.texte), A = I.importerFichier(cle).meta;
      expect(J.format).toBe('trainhub-mouvement/8');
      expect(J.os).toEqual(A.os);
      expect(J.images.length).toBe(A.boucle.N);
      expect(J.boucle).toEqual(A.boucle);
      expect(Object.keys(J.pistes)).toEqual(Object.keys(A.pistes));
      expect(J.materiel).toEqual(A.materiel);
      J.images.forEach((im) => im.forEach((b) => { expect(b.length).toBe(7); b.forEach((x) => expect(Number.isFinite(x)).toBe(true)); }));
      const c = comparer(A, J);
      expect(c.pire).toBeLessThan(seuil.pire);
      c.parImage.filter((x) => x.lieu === 'depart' || x.lieu === 'fin').forEach((x) => expect(x.pire_deg).toBeLessThan(seuil.figees));
      // les _mi viennent du modèle : l'import du JSON fabriqué n'a aucun résidu
      const re = I.articuler(I.importer(tr.texte)).residus;
      expect(re.centre_cm).toBeLessThan(0.06); expect(re.mi_deg).toBeLessThan(0.03);   // arrondis du fichier
    }, 60000);
  }
  test('le cadrage de la fabrique est celui de l\'app (curl_biceps_haltere : caméra automatique à 1 cm près)', () => {
    const A = I.importerFichier('curl_biceps_haltere').meta, cam = camera(lireCorps(), A);
    expect(Math.abs(cam.dist - A.camera.dist)).toBeLessThanOrEqual(1);
    expect(M.len(M.sub(cam.cible, A.camera.cible))).toBeLessThanOrEqual(1);
  }, 60000);
});
