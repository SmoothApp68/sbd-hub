/** @jest-environment node */
//
// PR 2 « création de programme » — le VALIDATEUR DE CONSTRUCTION (`THConstruction.valider`), en lecture seule.
// Contrôles I300 à I320 (LISTE-FINALE-CONTROLES-2026-12-11) rejoués sur la SORTIE FINALE de la chaîne (`construireLeProgramme`, donc
// après le raccourci), sur 1 000 combinaisons : 5 objectifs × 2 à 6 jours × 5 matériels × 2 anciennetés × (brut, 30, 45, 60 min).
//
// Le test a été ROUGE au départ (il dit ce que la construction fait mal) ; les cas connus sont listés ci-dessous en « ÉCARTS
// CONNUS », avec leur cause. Il reste ROUGE si un NOUVEAU bloquant apparaît, et si un écart listé disparaît sans qu'on retire
// son entrée (la liste dit ce qui est). Les écarts se corrigent dans la construction (le chantier « construction par cibles »),
// jamais en les cachant ici.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, C, G, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; C = global.THConstruction; G = global.THGenerateur;
  cat = M.indexerExercices(ROWS);
});

const clone = (o) => JSON.parse(JSON.stringify(o));
// Une structure à repos par DÉFAUT (un compte neuf, sans routine) : la durée du test est celle d'un compte neuf.
const structureDe = (rt, repos) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
  repos_cible_s: repos ? repos(l) : null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' }))
})), cat);
const entreeDe = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null,
  faits: {}, priorites: [], menager: [], ecartes: [] }, o || {});
const ctxDe = (e, cible) => ({ cible, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe: (rt) => structureDe(rt) });
const fabrique = (e, cible) => C.construireLeProgramme(cat, clone(e), ctxDe(e, cible));
const valide = (prog, e, tests) => C.valider(prog, { catalogue: cat, entree: e, structureDe: (rt) => structureDe(rt) }, tests ? { avecTests: true } : undefined);

// ── LES ÉCARTS CONNUS (la construction actuelle) ───────────────────────────────────────────────────────────────────────────────
// { id, quand(combinaison, fait), cause }. Un bloquant hors de cette liste fait échouer le test.
const ECARTS_CONNUS = [
  { id: 'I303', quand: (c) => c.objectif === 'muscle' || c.objectif === 'les_deux',
    cause: 'tirage/poussée sous la marge (0,56 à 0,58) : défaut de table des gabarits Muscle et Les deux ; corrigé par la construction par cibles, pas ici' },
  { id: 'I301', quand: (c, f) => c.materiel === 'maison_minimal' && f.muscle === 'fessiers',
    cause: 'fessiers à 11,5 dans « Bas B » en maison minimale (le repli du matériel empile les fessiers) ; construction par cibles' },
  { id: 'I301', quand: (c) => c.objectif === 'force' || c.objectif === 'les_deux',
    cause: 'une séance de Force ou Les deux qui dépasse 11 sur un muscle : gabarit ; construction par cibles' },
  { id: 'I311', quand: (c) => c.materiel !== 'salle_complete',
    cause: 'avec un matériel réduit le repli prend deux frères dans la même séance (pompes et pompes déclinées, deux rowings, deux soulevés roumains) ; construction par cibles' }
];
const combinaisons = [];
['muscle', 'les_deux', 'force', 'forme', 'calisthenie'].forEach((objectif) => [2, 3, 4, 5, 6].forEach((jours) =>
  ['salle_complete', 'salle_basique', 'maison_equipee', 'maison_minimal', 'poids_du_corps'].forEach((materiel) =>
    ['moins_1_an', '3_5_ans'].forEach((anciennete) => [null, 30, 45, 60].forEach((cible) =>
      combinaisons.push({ objectif, jours, materiel, anciennete, cible }))))));

describe('PR 2 — la grille : la sortie finale de la construction', () => {
  let toutes;
  beforeAll(() => {
    toutes = [];
    combinaisons.forEach((c) => {
      const e = entreeDe(c);
      const prog = fabrique(e, c.cible);
      valide(prog, e, true).forEach((f) => toutes.push({ c, f }));
    });
  });

  test('1 000 combinaisons : aucun bloquant hors des écarts connus', () => {
    const inconnus = toutes.filter(({ c, f }) => f.statut === 'bloquant' &&
      !ECARTS_CONNUS.some((k) => k.id === f.id && k.quand(c, f)));
    expect(inconnus.map(({ c, f }) => f.id + ' ' + JSON.stringify(c) + ' ' + f.texte).slice(0, 10)).toEqual([]);
  });

  test('chaque écart connu se produit encore (la liste dit ce qui est)', () => {
    ECARTS_CONNUS.forEach((k) => {
      const vus = toutes.filter(({ c, f }) => f.statut === 'bloquant' && k.id === f.id && k.quand(c, f));
      expect({ id: k.id, cause: k.cause, vus: vus.length > 0 }).toEqual({ id: k.id, cause: k.cause, vus: true });
    });
  });

  test('les cas connus du diagnostic : fessiers plus au-dessus de 20 en Force à 6 séances depuis le 14/12 (affiché, K), tirage/poussée à 0,56-0,58 (bloquant)', () => {
    // 14/12/2026 : le jour 6 de Force n'a plus ni presse ni hip thrust (FORCE-5-6-JOURS) : les fessiers ne dépassent plus 20 en Force à 6 séances.
    expect(toutes.some(({ c, f }) => c.objectif === 'force' && c.jours === 6 && f.id === 'I302' && f.muscle === 'fessiers')).toBe(false);
    expect(toutes.some(({ c, f }) => c.objectif === 'muscle' && f.id === 'I303' && f.statut === 'bloquant')).toBe(true);
  });

  test('les statuts et les étiquettes sont ceux de la liste finale', () => {
    const attendu = { I300: ['K'], I301: ['C'], I302: ['K'], I303: ['K'], I304: ['S'], I306: ['K'], I308: ['S'], I309: ['C'],
      I310: ['logique'], I311: ['C'], I312: ['C'], I313: ['S'], I314: ['logique'], I317: ['S'], I318: ['C'], I320: ['S'] };
    toutes.forEach(({ f }) => {
      expect(attendu[f.id]).toBeDefined();
      expect(attendu[f.id]).toContain(f.etiquette);
      expect(['bloquant', 'affiche', 'test']).toContain(f.statut);
    });
    // Affichés seulement : jamais bloquants.
    ['I302', 'I306', 'I308', 'I309', 'I312', 'I317', 'I318'].forEach((id) =>
      expect(toutes.filter(({ f }) => f.id === id && f.statut === 'bloquant')).toEqual([]));
    // La grille ne contient aucun mot « la science » pour une règle C ou K.
    toutes.forEach(({ f }) => { if (f.etiquette === 'C' || f.etiquette === 'K') expect(f.texte).not.toMatch(/science/i); });
  });

  test('le validateur est en lecture seule : le programme est le même avant et après', () => {
    const e = entreeDe({ objectif: 'les_deux', jours: 4 });
    const prog = fabrique(e, 45);
    const avant = JSON.stringify(prog);
    valide(prog, e, true);
    expect(JSON.stringify(prog)).toBe(avant);
  });
});

// ── Le validateur n'est pas silencieux : un programme fabriqué pour chaque faute ─────────────────────────────────────────────────
const l = (slug, motif, role, series, reps, extra) => Object.assign({ exercise_slug: slug, motif, role, series, reps }, extra || {});
const ids = (faits) => faits.map((f) => f.id);

describe('PR 2 — chaque contrôle détecte sa faute (mutations)', () => {
  const sain = () => fabrique(entreeDe({ objectif: 'muscle', jours: 4 }), null);
  const e0 = () => entreeDe({ objectif: 'muscle', jours: 4 });

  test('I300 : un muscle servi à 2 séries — affiché ; bloquant s’il est en priorité', () => {
    const prog = [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 2, 8), l('rowing_poulie_assis', 'rowing', 'S', 6, 10),
      l('squat_barre', 'squat', 'P', 6, 8)] }];
    const f = valide(prog, e0()).filter((x) => x.id === 'I300' && x.muscle === 'pectoraux');
    expect(f.map((x) => x.statut)).toEqual(['affiche']);
    const fp = valide(prog, entreeDe({ priorites: ['poitrine'] })).filter((x) => x.id === 'I300' && x.muscle === 'pectoraux');
    expect(fp.map((x) => x.statut)).toEqual(['bloquant']);
  });

  test('I301 : 12 séries de pectoraux dans une séance — bloquant', () => {
    const prog = [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 12, 8)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I301' && x.statut === 'bloquant')).toHaveLength(1);
  });

  test('I302 : 21 séries par semaine (20), 22 avec une priorité (pas à 22, oui à 23), 26 en spécialisation', () => {
    const rts = (n) => [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', n, 8)] }];
    const g = (n, e) => valide([].concat(rts(Math.floor(n / 2)), [{ nom: 'B', exercices: [l('developpe_couche_barre', 'couche', 'P', n - Math.floor(n / 2), 8)] }]), e)
      .filter((x) => x.id === 'I302' && x.muscle === 'pectoraux').length;
    expect(g(20, e0())).toBe(0);
    expect(g(21, e0())).toBe(1);
    expect(g(22, entreeDe({ priorites: ['poitrine'] }))).toBe(0);
    expect(g(23, entreeDe({ priorites: ['poitrine'] }))).toBe(1);
    expect(g(26, entreeDe({ priorites: ['poitrine'], specialisation: true }))).toBe(0);
    expect(g(27, entreeDe({ priorites: ['poitrine'], specialisation: true }))).toBe(1);
  });

  test('I303 : 3 séries de tirage pour 10 de poussée — bloquant en Muscle, affiché en Forme', () => {
    const prog = [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 10, 8), l('rowing_poulie_assis', 'rowing', 'S', 3, 10)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I303').map((x) => x.statut)).toContain('bloquant');
    expect(valide(prog, entreeDe({ objectif: 'forme' })).filter((x) => x.id === 'I303').map((x) => x.statut)).toEqual(expect.not.arrayContaining(['bloquant']));
    // La MÊME fonction que « Je corrige » : la marge d'une série (3 − 1) / 10 < 0,60.
    expect(global.THEquilibres.rapportsSousLaMarche(prog, cat).map((r) => r.cle)).toContain('tp-horizontal');
  });

  test('I304 : un exercice qui charge une zone ménagée, sur une place non marquée — bloquant ; marquée `menage` : accepté', () => {
    const zone = Object.keys(G.CHARGE_ZONE)[0];
    const motif = G.CHARGE_ZONE[zone][0];
    const slug = Object.keys(cat).find((s) => G.zonesQueChargeLExercice(s, [zone]).length);
    const prog = (extra) => [{ nom: 'A', exercices: [l(slug, motif, 'P', 3, 8, extra)] }];
    expect(valide(prog(), entreeDe({ menager: [zone] })).filter((x) => x.id === 'I304')).toHaveLength(1);
    expect(valide(prog({ menage: true }), entreeDe({ menager: [zone] })).filter((x) => x.id === 'I304')).toHaveLength(0);
  });

  test('I306 : une séance de 3 séries tient moins de 30 min — affiché avec la durée réelle', () => {
    const prog = [{ nom: 'A', exercices: [l('curl_biceps_barre_ez', 'biceps', 'I', 3, 10)] }];
    const f = valide(prog, e0()).filter((x) => x.id === 'I306');
    expect(f).toHaveLength(1);
    expect(f[0].statut).toBe('affiche');
    expect(f[0].duree_s).toBeLessThan(30 * 60);
  });

  test('I306 — Force : 4 exercices, 12 séries, repos longs : la durée tient compte des repos PAR EXERCICE', () => {
    const rt = { nom: 'F', exercices: [l('squat_barre', 'squat', 'P', 4, 5), l('developpe_couche_barre', 'couche', 'P', 3, 5),
      l('rowing_penche_barre', 'rowing', 'S', 3, 6), l('souleve_de_terre_roumain_barre', 'jambes_tendues', 'S', 2, 8)] };
    expect(rt.exercices.reduce((n, x) => n + x.series, 0)).toBe(12);
    const court = Mo.dureeEstimee(structureDe(rt));
    const long = Mo.dureeEstimee(structureDe(rt, (x) => (x.role === 'P' ? 300 : 120)));
    expect(long).toBeGreaterThan(court + 5 * 60);      // les repos longs allongent la séance (le validateur lit `dureeEstimee` de la structure écrite)
    const f = C.valider([rt], { catalogue: cat, entree: e0(), structureDe: (r) => structureDe(r, (x) => (x.role === 'P' ? 300 : 120)) })
      .filter((x) => x.id === 'I306');
    expect(f).toHaveLength(Mo.dureeEstimee(structureDe(rt, (x) => (x.role === 'P' ? 300 : 120))) < 30 * 60 ? 1 : 0);
  });

  test('I308 : un fait « N séances » par muscle servi (jamais bloquant)', () => {
    const f = valide(sain(), e0()).filter((x) => x.id === 'I308' && x.muscle === 'pectoraux');
    expect(f).toHaveLength(1);
    expect(f[0].seances).toBeGreaterThanOrEqual(1);
    expect(f[0].statut).toBe('affiche');
  });

  test('I309 : 9 séries de pectoraux sur un seul exercice — affiché ; pas en calisthénie', () => {
    const prog = [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 5, 8)] }, { nom: 'B', exercices: [l('developpe_couche_barre', 'couche', 'P', 4, 8)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I309' && x.muscle === 'pectoraux')).toHaveLength(1);
    expect(valide(prog, entreeDe({ objectif: 'calisthenie' })).filter((x) => x.id === 'I309')).toHaveLength(0);
  });

  test('I310 : un squat à la barre au poids du corps — bloquant', () => {
    const prog = [{ nom: 'A', exercices: [l('squat_barre', 'squat', 'P', 3, 8)] }];
    expect(valide(prog, entreeDe({ materiel: 'poids_du_corps' })).filter((x) => x.id === 'I310')).toHaveLength(1);
    expect(valide(prog, e0()).filter((x) => x.id === 'I310')).toHaveLength(0);
  });

  test('I311 : deux frères dans la même séance — bloquant ; dans deux séances : accepté', () => {
    const a = l('pompes', 'couche', 'P', 3, 10), b = l('pompes_declinees', 'incline', 'S', 3, 10);
    expect(M.freresDe(cat, 'pompes')).toContain('pompes_declinees');
    expect(valide([{ nom: 'A', exercices: [a, b] }], e0()).filter((x) => x.id === 'I311')).toHaveLength(1);
    expect(valide([{ nom: 'A', exercices: [a] }, { nom: 'B', exercices: [b] }], e0()).filter((x) => x.id === 'I311')).toHaveLength(0);
  });

  test('I312 : une isolation avant un principal — affiché', () => {
    const prog = [{ nom: 'A', exercices: [l('curl_biceps_barre_ez', 'biceps', 'I', 3, 10), l('squat_barre', 'squat', 'P', 3, 8)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I312').map((x) => x.statut)).toEqual(['affiche']);
  });

  test('I313 : superset sur le squat ou le développé couché — bloquant ; sur autre chose : accepté', () => {
    const prog = (motif, slug) => [{ nom: 'A', exercices: [l(slug, motif, 'P', 3, 8, { groupe_superset: 0 }), l('rowing_poulie_assis', 'rowing', 'S', 3, 10, { groupe_superset: 0 })] }];
    expect(valide(prog('couche', 'developpe_couche_barre'), e0()).filter((x) => x.id === 'I313')).toHaveLength(1);
    expect(valide(prog('squat', 'squat_barre'), e0()).filter((x) => x.id === 'I313')).toHaveLength(1);
    expect(valide(prog('militaire', 'developpe_militaire_barre'), e0()).filter((x) => x.id === 'I313')).toHaveLength(0);
  });

  test('I314 : 3 séances pour 4 jours, une séance vide — bloquants ; Forme garde le choix de jours (14/12)', () => {
    const un = (nom) => ({ nom, exercices: [l('squat_barre', 'squat', 'P', 3, 8)] });
    expect(valide([un('A'), un('B'), un('C')], entreeDe({ jours: 4 })).filter((x) => x.id === 'I314')).toHaveLength(1);
    expect(valide([un('A'), { nom: 'B', exercices: [] }, un('C'), un('D')], entreeDe({ jours: 4 })).filter((x) => x.id === 'I314')).toHaveLength(1);
    expect(valide([un('A'), un('B'), un('C'), un('D'), un('E')], entreeDe({ jours: 5, objectif: 'forme' })).filter((x) => x.id === 'I314')).toHaveLength(0);   // Forme garde le choix (14/12)
  });

  test('I317 : jambes lourdes deux jours de suite — affiché (Force, moins de 5 séances) ; jamais en hypertrophie ni à 5 séances', () => {
    const lourde = (nom) => ({ nom, exercices: [l('squat_barre', 'squat', 'P', 4, 5, { zone: 'lourd' })] });
    const haut = (nom) => ({ nom, exercices: [l('developpe_couche_barre', 'couche', 'P', 4, 5, { zone: 'lourd' })] });
    const jours = G.joursDuProgramme(4, {});
    const consecutif = jours.findIndex((j, i) => i < 3 && G.ecartDeJours(j, jours[i + 1]) < 2);
    expect(consecutif).toBeGreaterThanOrEqual(0);
    const rts = [haut('H1'), haut('H2'), haut('H3'), haut('H4')];
    rts[consecutif] = lourde('J1'); rts[consecutif + 1] = lourde('J2');
    expect(valide(rts, entreeDe({ objectif: 'force', jours: 4 })).filter((x) => x.id === 'I317')).toHaveLength(1);
    expect(valide(rts, entreeDe({ objectif: 'muscle', jours: 4 })).filter((x) => x.id === 'I317')).toHaveLength(0);
  });

  test('I318 : aucune jambe dans la semaine — affiché ; pas si une priorité bras est déclarée', () => {
    const prog = [{ nom: 'A', exercices: [l('developpe_couche_barre', 'couche', 'P', 4, 8), l('rowing_poulie_assis', 'rowing', 'S', 4, 10)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I318')).toHaveLength(1);
    expect(valide(prog, entreeDe({ priorites: ['bras'] })).filter((x) => x.id === 'I318')).toHaveLength(0);
  });

  test('I320 : 25 reps sur un principal — vu par le TEST seulement (jamais affiché)', () => {
    const prog = [{ nom: 'A', exercices: [l('squat_barre', 'squat', 'P', 3, 25)] }];
    expect(valide(prog, e0()).filter((x) => x.id === 'I320')).toHaveLength(0);
    expect(valide(prog, e0(), true).filter((x) => x.id === 'I320').map((x) => x.statut)).toEqual(['test']);
  });

  test('la constante de séance porte l’étiquette « consensus de coachs », plus un préprint', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/generateur.js'), 'utf8');
    expect(src).not.toMatch(/Remmert, Pelland[^\n]*préprint/);
    expect(src).toMatch(/PAR_SEANCE = 11;[^\n]*consensus de coachs/);
  });
});
