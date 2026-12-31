/** @jest-environment node */
//
// 30/12/2026 (accord d'Aurélien) — « 30 min au maximum » donnait 42 min en Muscle et 65 en Force : le coach ne retirait jamais un grand mouvement. Il en retire maintenant, dans
// l'ordre du delta 2026-12-30-la-limite-de-temps-tient. Les chauffes comptent ici : le type est « echauffement » (`Moteur.estEchauffement`), « chauffe » n'était compté par personne.
process.env.TZ = 'Europe/Paris';
const ROWS = require('./fixtures/catalogue-reel-extrait.json');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THGenerateur: G, THConstruction: C, THMoteur: Mo, THRoutines: R, THModele: M, THCibles: Ci } = globalThis;
const cat = M.indexerExercices(ROWS);
const structureDe = (rt) => {
  const st = R.routineDeduite({ nom: rt.nom, exercices: rt.exercices.map((l, i) => Object.assign({}, l, { chauffes: G.estBarreLourde(l.exercise_slug, cat) ? 2 : i ? 0 : 1, groupe_superset: l.groupe_superset || null })) },
    { exercices: ROWS, routines: [], existants: [] });
  return Mo.structureDeRoutine(R.renumeroter(st.exercices.map((e) => ({ id: null, exercise_slug: e.exercise_slug, series: e.series.map(R.enSaisie),
    repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset, note: null, zone: e.zone || null }))), cat);
};
const ctx = (e, cible) => ({ cible, declaree: cible, priorites: e.priorites, supersets: e.supersets, refusStables: [], catalogue: cat, refusPaires: [], structureDe, Generateur: G, Moteur: Mo, sansRemede: true });
const entree = (x) => Object.assign({ materiel: 'salle_complete', anciennete: '1_a_3_ans', plus65: null, faits: {}, priorites: [], menager: [], ecartes: [], reglage: 'standard',
  sexe: 'homme', supersets: null, refus_stables: [] }, x);
const batir = (x, cible) => { const e = entree(x); return C.construireAvecFaits(cat, e, ctx(e, cible)); };
const minutes = (r) => r.routines.map((rt) => Math.round(Mo.dureeEstimee(structureDe(rt)) / 60));
const slugs = (r) => r.routines.map((rt) => rt.exercices.map((l) => l.exercise_slug));
const jours = (r, barre) => slugs(r).filter((s) => s.some((x) => G.familleDeBarre(x, cat) === barre)).length;
const servi = (r, g) => slugs(r).some((s) => s.some((x) => Ci.PLAGES[g].muscles.some((m) => (cat[x].muscles_primaires || []).includes(m))));

const BUTS = ['force', 'muscle', 'les_deux', 'forme', 'calisthenie'];
const cas = [];
BUTS.forEach((objectif) => ['salle_complete', 'maison_minimal'].forEach((materiel) => ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => [3, 4].forEach((j) => [30, 45].forEach((cible) =>
  cas.push({ objectif, materiel, anciennete, jours: j, cible }))))));

describe('la limite de temps dite est tenue', () => {
  test('⚠️ DISCRIMINANT — dès 3 séances, aucune séance construite ne dépasse 30 ou 45 min, chauffes comprises', () => {
    expect(cas.map((c) => [c, Math.max(...minutes(batir(c, c.cible)))]).filter(([c, m]) => m > c.cible)).toEqual([]);
  });
  test('chaque semaine garde une poussée, un tirage et un exercice de cuisses qu\'elle avait sans limite', () => {
    const perdus = cas.map((c) => { const avant = batir(c, null), apres = batir(c, c.cible); return [c, ['pectoraux', 'dos', 'quadriceps'].filter((g) => servi(avant, g) && !servi(apres, g))]; });
    expect(perdus.filter((x) => x[1].length)).toEqual([]);
  });
  test('chaque grande barre du programme garde au moins un jour, 2 séances comprises', () => {
    const plus = BUTS.flatMap((objectif) => [2, 3, 4].flatMap((j) => ['1_a_3_ans', '3_a_5_ans'].map((anciennete) => ({ objectif, jours: j, anciennete }))));
    const perdues = plus.map((c) => { const avant = batir(c, null), apres = batir(c, 30); return [c, M.GRANDES_BARRES.filter((b) => jours(avant, b) && !jours(apres, b))]; });
    expect(perdues.filter((x) => x[1].length)).toEqual([]);
  });
  test('Force, 3 séances de 30 min : le squat et le couché deux jours, le soulevé un ; trois séries lourdes, repos entier', () => {
    const r = batir({ objectif: 'force', jours: 3 }, 30);
    expect(['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre'].map((b) => jours(r, b))).toEqual([2, 2, 1]);
    const lignes = [].concat(...r.routines.map((rt) => rt.exercices));
    lignes.filter((l) => l.lourd).forEach((l) => { expect(l.series).toBeGreaterThanOrEqual(3); expect(l.repos_raccourci_s).toBeUndefined(); });
    lignes.forEach((l) => expect(l.series).toBeGreaterThanOrEqual(2));
  });
  test('Force débutant à 2 séances : un tirage reste dans la semaine', () => {
    expect(servi(batir({ objectif: 'force', jours: 2, anciennete: 'moins_1_an' }, 30), 'dos')).toBe(true);
  });
  test('65 ans et plus : l\'exercice d\'équilibre reste, même à 30 min', () => {
    const e = { objectif: 'forme', jours: 3, plus65: true };
    expect(G.exercicesDEquilibre([].concat(...slugs(batir(e, null)))).length).toBeGreaterThan(0);
    expect(G.exercicesDEquilibre([].concat(...slugs(batir(e, 30)))).length).toBeGreaterThan(0);
  });
  test('une priorité garde au moins un exercice', () => {
    const r = batir({ objectif: 'muscle', jours: 3, priorites: ['bras'] }, 30);
    expect(Ci.seriesDirectes(r.routines, 'bras', cat)).toBeGreaterThan(0);
  });
  test('⚠️ DISCRIMINANT (31/12) — les petits d\'abord : en Force à 45 min, le squat garde ses 4 séries lourdes', () => {
    [2, 3, 4].forEach((j) => {
      const a = batir({ objectif: 'force', jours: j }, 45).routines[0].exercices;
      expect([j, a[0].exercise_slug, a[0].lourd, a[0].series]).toEqual([j, 'squat_barre', true, 4]);
    });
  });
  // Les chauffes comptées par la vraie règle, sans charge connue (`Moteur.chauffesSansCharge`), au lieu d'un nombre fixe.
  const chauffesVraies = (rt) => {
    const vus = {};
    return rt.exercices.map((l, i) => {
      const f = cat[l.exercise_slug], prim = f.muscles_primaires || [], premier = !prim.some((m) => vus[m]);
      prim.forEach((m) => { vus[m] = 1; });
      return Mo.chauffesSansCharge({ corps: f.mesure === 'reps', duCoach: true, tempsMax: true, equipement: f.equipement, reps: l.reps, premier, deja_sollicite: !premier, dejaTravaille: !premier, premierExercice: i === 0,
        isolation: !Mo.estPolyarticulaire({ slug: l.exercise_slug, prim, sec: f.muscles_secondaires || [], stab: f.muscles_stabilisateurs || [] }), sol: Mo.SOULEVES_AU_SOL.includes(l.exercise_slug) });
    });
  };
  const structureVraie = (rt) => {
    const n = chauffesVraies(rt), st = R.routineDeduite({ nom: rt.nom, exercices: rt.exercices.map((l, i) => Object.assign({}, l, { chauffes: n[i], groupe_superset: l.groupe_superset || null })) }, { exercices: ROWS, routines: [], existants: [] });
    return Mo.structureDeRoutine(R.renumeroter(st.exercices.map((e) => ({ id: null, exercise_slug: e.exercise_slug, series: e.series.map(R.enSaisie), repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset, note: null, zone: e.zone || null }))), cat);
  };
  test('⚠️ DISCRIMINANT (31/12) — la limite ne fait pas passer un grand muscle sous 4 séries par semaine : les petits partent avant', () => {
    const groupes = {}; Ci.PRINCIPAUX.forEach((g) => { groupes[g] = { muscles: Ci.PLAGES[g].muscles, min: 0, max: 0 }; });
    const vol = (r) => Ci.seriesParGroupe(r.routines, { groupes }, cat);
    const vrai = (x, cible) => { const e = entree(x); return C.construireAvecFaits(cat, e, Object.assign(ctx(e, cible), { structureDe: structureVraie })); };
    // Force et muscle, 2 séances de 45 min : le dos tombait de 5 à 2 séries.
    expect(vol(vrai({ objectif: 'les_deux', jours: 2 }, 45)).dos).toBeGreaterThanOrEqual(4);
    ['force', 'muscle', 'les_deux'].forEach((objectif) => [2, 3, 4].forEach((jours) => {
      const avant = vol(vrai({ objectif, jours }, null)), apres = vol(vrai({ objectif, jours }, 60));
      Ci.PRINCIPAUX.forEach((g) => { if (avant[g] >= 4) expect([objectif, jours, g, apres[g] >= 4]).toEqual([objectif, jours, g, true]); });
    }));
    // Plus court, un nombre fixe de chauffes : les ischios et le dos gardent leurs séries, le premier exercice venu ne les paie pas.
    expect(vol(batir({ objectif: 'force', jours: 2 }, 45)).ischio_jambiers).toBeGreaterThanOrEqual(4);
    expect(vol(batir({ objectif: 'force', jours: 4 }, 30)).dos).toBeGreaterThanOrEqual(4);
  });
  // Relecture du 31/12 (R264) : les tractions en priorité ne comptaient dans aucune coupe (`THCibles.travaille` ne connaissait que les zones et les barres).
  const batirVrai = (x, cible) => { const e = entree(x); return C.construireAvecFaits(cat, e, Object.assign(ctx(e, cible), { structureDe: structureVraie, priorites: e.priorites })); };
  const tractions = { objectif: 'force', jours: 2, priorites: ['tractions'], barre_traction: true };
  const series = (r) => Ci.seriesDirectes(r.routines, 'tractions', cat);
  test('⚠️ DISCRIMINANT (R264-1) — un jour de couché ne part pas avant une série de la priorité', () => {
    ['moins_1_an', '1_a_3_ans'].forEach((anciennete) => {
      const r = batirVrai(Object.assign({}, tractions, { anciennete, depart_calisthenie: { tractions: 5 } }), 60);
      const couches = r.routines.filter((rt) => rt.exercices.some((l) => G.familleDeBarre(l.exercise_slug, cat) === 'developpe_couche_barre')).length;
      expect([anciennete, couches, series(r) >= 2]).toEqual([anciennete, 2, true]);
    });
  });
  test('⚠️ (R264-2) — les tractions en priorité restent : 5 tractions dites, 45 et 60 min, chez soi comme en salle', () => {
    ['salle_complete', 'maison_equipee'].forEach((materiel) => ['1_a_3_ans', '3_a_5_ans'].forEach((anciennete) => [45, 60].forEach((cible) => {
      const r = batirVrai(Object.assign({}, tractions, { materiel, anciennete, depart_calisthenie: { tractions: 5 } }), cible);
      expect([materiel, anciennete, cible, series(r) >= 2]).toEqual([materiel, anciennete, cible, true]);
    })));
  });
  test('(R264-3) — débutant, 2 × 30 min : aucune place pour les tractions, et l\'aperçu sait qu\'elles ont cédé', () => {
    const r = batirVrai(Object.assign({}, tractions, { anciennete: 'moins_1_an', depart_calisthenie: { tractions: 5 } }), 30);
    expect([series(r), r.faits.priorites.coupees]).toEqual([0, ['tractions']]);
    expect(C.phraseDesPriorites(r.faits)).toMatch(/^Priorité tractions : /);
  });
  // Relecture du 31/12 (R264-4 à 6), durées comptées avec les chauffes que la séance posera.
  const dureesVraies = (r) => r.routines.map((rt) => Math.round(Mo.dureeEstimee(structureVraie(rt)) / 60));
  const enForce = (x) => Object.assign({ objectif: 'force', barre_traction: true, depart_calisthenie: { tractions: 5 }, priorites: [] }, x);
  test('⚠️ DISCRIMINANT (R264-4) — débutant, 2 × 30 min : aucune priorité ne fait déborder la séance', () => {
    const vus = ['poitrine', 'mollets', 'bras', 'squat_barre'].map((z) => [z, Math.max(...dureesVraies(batirVrai(enForce({ jours: 2, anciennete: 'moins_1_an', priorites: [z] }), 30)))]);
    expect(vus.filter((v) => v[1] > 30)).toEqual([]);
  });
  test('⚠️ DISCRIMINANT (R264-5) — 2 × 45 min : le squat garde ses deux jours, avec ou sans priorité, et la limite tient', () => {
    const vus = [[], ['bras'], ['fessiers_ischios'], ['squat_barre']].map((priorites) => { const r = batirVrai(enForce({ jours: 2, anciennete: '3_a_5_ans', priorites }), 45);
      return [priorites.join(), jours(r, 'squat_barre'), jours(r, 'developpe_couche_barre'), Math.max(...dureesVraies(r)) <= 45]; });
    expect(vus).toEqual(vus.map((v) => [v[0], 2, 2, true]));
  });
  test('(R264-6) — débutant, 3 × 30 min : le tirage ne prend pas le second jour de squat', () => {
    const r = batirVrai(enForce({ jours: 3, anciennete: 'moins_1_an' }), 30);
    expect([jours(r, 'squat_barre'), jours(r, 'developpe_couche_barre'), servi(r, 'dos'), Math.max(...dureesVraies(r))]).toEqual([2, 2, true, 30]);
  });
  test('une séance passée sous la limite reprend ce qu\'elle a perdu en trop', () => {
    const r = batirVrai(enForce({ jours: 4, anciennete: '3_a_5_ans', priorites: ['souleve_de_terre_barre', 'epaules'] }), 45);
    expect(Math.min(...dureesVraies(r))).toBeGreaterThanOrEqual(40);
  });
  test('sans limite, ou quand tout tient déjà : rien ne change et rien ne se dit', () => {
    expect(batir({ objectif: 'force', jours: 3 }, null).faits.limite).toBeUndefined();
    expect((batir({ objectif: 'force', jours: 3 }, 120).faits || {}).limite).toBeUndefined();
  });
});

describe('ce que l\'aperçu en dit', () => {
  const dire = (r, objectif, plus) => C.phraseDeLaLimite({ limite: r.faits.limite, routines: r.routines, objectif, catalogue: cat, nommer: (s) => cat[s].nom_fr || s, plus: plus || null });
  test('les exercices partis ne sont plus dans l\'aperçu ; une zone vide se dit', () => {
    const r = batir({ objectif: 'les_deux', jours: 2 }, 30), la = [].concat(...slugs(r));
    expect(r.faits.limite.partis.length).toBeGreaterThan(0);
    r.faits.limite.partis.forEach((s) => expect(la).not.toContain(s));
    expect(dire(batir({ objectif: 'force', jours: 3 }, 30), 'force')).toMatch(/je garde le squat et le couché 2\sfois, le soulevé 1\sfois\. Tu fais \d+/);
    expect(dire(r, 'muscle')).toMatch(/^Pour tenir en 30\smin, j’ai retiré /);
    expect(dire(r, 'muscle')).not.toMatch(/je garde/);   // les jours de barre : seulement quand la fiche du but les demande
  });
  test('plus de temps ne se dit que s\'il donne plus de séries', () => {
    const r = batir({ objectif: 'force', jours: 3 }, 30), n = Number(/Tu fais (\d+)/.exec(dire(r, 'force'))[1]);
    expect(dire(r, 'force', { minutes: 45, series: n })).not.toMatch(/ferais/);
    expect(dire(r, 'force', { minutes: 45, series: n + 9 })).toMatch(new RegExp('En 45\\smin, tu en ferais ' + (n + 9) + '\\.$'));
  });
});

describe('« Des exercices en plus ? » lit la limite', () => {
  const place = (x, cible) => { const e = entree(x); return C.placeDansLaLimite(cat, e, ctx(e, cible), { avant_bras: 7 }); };
  test('DISCRIMINANT — le coach a déjà retiré pour tenir : aucune place ; sans limite, ou quand la semaine tient sans rien retirer : la place y est', () => {
    expect(place({ objectif: 'les_deux', jours: 3 }, 30)).toBe(false);
    expect(place({ objectif: 'les_deux', jours: 3 }, null)).toBe(true);
    [60, 90].forEach((cible) => expect(place({ objectif: 'les_deux', jours: 3 }, cible)).toBe(true));
  });
});
