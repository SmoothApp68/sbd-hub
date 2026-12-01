// anim-import.test.js — la fabrique des animations (v2-atelier/animations/fabrique) : le corps, le squelette déduit, l'import.
// Lecture seule de v2/ : aucun test n'écrit dans l'app.
const fs = require('fs');
const path = require('path');
const F = path.join(__dirname, '..', '..', 'v2-atelier', 'animations', 'fabrique');
const { lireCorps, DOSSIER_MOUVEMENTS } = require(path.join(F, 'corps.js'));
const S = require(path.join(F, 'squelette.js'));
const { deduire } = require(path.join(F, 'deduire-squelette.js'));
const I = require(path.join(F, 'importer.js'));
const M = require(path.join(F, 'maths.js'));

const FICHIERS = fs.readdirSync(DOSSIER_MOUVEMENTS).filter((f) => f.endsWith('.json') && f !== 'corps-glb.json').sort();
const lire = (f) => fs.readFileSync(path.join(DOSSIER_MOUVEMENTS, f), 'utf8');
// les pieds détachés de la cheville dans les fichiers de l'app : 4 relevés par la fabrique le 01/12/2026 (gainage_tape_epaule,
// poirier, poirier_contre_mur, rowing_elastique), recollés au lot C1 (v2-atelier/animations/corrections-C1/pieds.js)
const PIEDS_DETACHES = [];
// 24 animations variées (familles, matériel, mains à plat, un bras, versions, muscle-up à 180° d'épaule)
const VARIEES = ['squat_barre', 'developpe_couche_barre', 'curl_biceps_haltere', 'souleve_de_terre_barre', 'tractions', 'muscle_up_kipping',
  'rowing_poulie_assis', 'pompes', 'presse_a_cuisses', 'hip_thrust_barre', 'tapis_roulant--plat', 'extension_triceps_corde', 'planche_laterale',
  'fente_marchee_haltere', 'crunch_bicyclette', 'dips_triceps', 'elevation_laterale_poulie--deux_bras', 'swing_kettlebell', 'v_up', 'poirier_contre_mur',
  'kickback_fessier_quatre_pattes', 'developpe_militaire_un_bras_haltere', 'leg_curl_allonge_machine', 'releve_de_jambes_suspendu'].map((s) => s + '.json');

describe('fabrique · le corps', () => {
  const corps = lireCorps();
  test('30 os, sept peaux, le noyau en 10 volumes fermés', () => {
    expect(corps.os).toEqual(S.OS);
    expect(Object.keys(corps.maillages).sort()).toEqual(['mains_B', 'mains_D', 'mains_O', 'mains_P_d', 'mains_P_g', 'muscles', 'noyau']);
    expect(Object.keys(corps.volumes).sort()).toEqual(['avant_bras_d', 'avant_bras_g', 'bras_d', 'bras_g', 'jambe_d', 'jambe_g', 'pied_d', 'pied_g', 'tete', 'tronc']);
    const n = corps.maillages.noyau;
    for (const v of Object.values(corps.volumes)) {
      const aretes = new Map();
      v.triangles.forEach((t) => { const [a, b, c] = n.triangles[t]; [[a, b], [b, c], [c, a]].forEach(([x, y]) => { const k = x < y ? x + '_' + y : y + '_' + x; aretes.set(k, (aretes.get(k) || 0) + 1); }); });
      for (const c of aretes.values()) expect(c % 2).toBe(0);   // fermé : chaque arête bordée par un nombre pair de faces
    }
  });
  test('le corps tient debout : du sol (y ≈ 0) à 171 cm', () => {
    const ys = corps.maillages.noyau.sommets.map((s) => s[1]);
    expect(Math.min(...ys)).toBeGreaterThan(-0.5); expect(Math.min(...ys)).toBeLessThan(0.5);
    expect(Math.max(...ys)).toBeCloseTo(171.1, 0);
  });
});

describe('fabrique · le squelette déduit des animations', () => {
  test('la table de squelette.js est celle que donnent les 481 fichiers', () => {
    const r = deduire();
    const cle = { 'tronc>thorax': ['rachis'], 'thorax>tete': ['cou'], 'thorax>omoplate': ['sterno'], 'omoplate>bras': ['epaule'], 'bras>avbp': ['coude'],
      'avbd>main': ['poignet'], 'tronc>cuisse': ['hanche'], 'cuisse>tibia': ['genou'], 'tibia>pied': ['cheville'] };
    for (const [k, v] of Object.entries(r.centres)) {
      const cote = /_g$/.test(k) ? 'g' : 'd', base = k.replace(/_[dg]/g, ''), attendu = S.centre(cle[base][0], cote);
      expect(M.len(M.sub(v.c, attendu))).toBeLessThan(0.02);
      if (base !== 'tibia>pied') expect(v.max).toBeLessThan(0.06);
    }
    for (const [k, ax] of Object.entries(r.charnieres)) {
      const [nom, cote] = k.split('_');
      expect(Math.acos(Math.min(1, M.dot(ax, S.charniere(nom, cote)))) * M.DEG).toBeLessThan(0.2);
    }
  }, 60000);
});

describe('fabrique · import et aller-retour', () => {
  test('ALLER-RETOUR BRUT : importer puis exporter redonne le texte, octet pour octet, sur les 481 animations', () => {
    expect(FICHIERS.length).toBe(481);
    const differents = FICHIERS.filter((f) => { const t = lire(f); return I.exporter(I.importer(t)) !== t; });
    expect(differents).toEqual([]);
  }, 60000);

  test('ALLER-RETOUR ARTICULÉ sur 24 animations variées : ≤ 0,03° et ≤ 0,06 cm par os (arrondis du fichier)', () => {
    for (const f of VARIEES) {
      expect(FICHIERS).toContain(f);
      if (PIEDS_DETACHES.includes(f)) continue;
      const t = lire(f), tr = I.articuler(I.importer(t)), e = I.ecart(t, I.exporter(tr, { articule: true }));
      expect({ f, ok: e.deg <= 0.03 && e.cm <= 0.06 }).toEqual({ f, ok: true });
      expect(tr.residus.torsion_deg).toBeLessThan(0.07);   // avbd = avbp × une torsion pure autour de l'axe de l'avant-bras
      expect(tr.residus.mi_deg).toBeLessThan(0.03);        // les _mi sont à ½ entre parent et enfant
    }
  }, 60000);

  test('le muscle-up (épaule à ~180°) garde la bonne moitié pour epaule_mi', () => {
    const t = lire('muscle_up_kipping.json'), tr = I.articuler(I.importer(t));
    expect(tr.art.images.some((a) => a.miLong && a.miLong.epaule_mi_d)).toBe(true);
    expect(I.ecart(t, I.exporter(tr, { articule: true })).deg).toBeLessThan(0.03);
  });

  test('l\'import voit les pieds détachés de la cheville (et eux seuls au-delà de 0,5 cm)', () => {
    const detaches = FICHIERS.filter((f) => I.articuler(I.importer(lire(f))).residus.centre_cm > 0.5);
    expect(detaches).toEqual(PIEDS_DETACHES);
  }, 60000);

  test('une variante : un os modifié change ce fichier-là et rien d\'autre que ses images', () => {
    const t = lire('curl_biceps_haltere.json'), tr = I.importer(t);
    tr.images[5].tete.t = M.add(tr.images[5].tete.t, [0, 1, 0]); tr.modifie = true;
    const o = JSON.parse(I.exporter(tr)), a = JSON.parse(t);
    expect(o.images[5][2][5]).toBeCloseTo(a.images[5][2][5] + 1, 5);
    for (const k of Object.keys(a)) if (!['images', 'depart', 'fin'].includes(k)) expect(o[k]).toEqual(a[k]);
    expect(Object.keys(o)).toEqual(Object.keys(a));
  });
});
