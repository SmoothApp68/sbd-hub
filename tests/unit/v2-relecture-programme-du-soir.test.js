// La relecture du 23/12/2026 au soir : ce que l'app dit et ce qu'elle construit vont ensemble. Détail : specs/deltas/2026-12-23-dire-ce-qui-est-construit.md.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const extrait = require('./fixtures/catalogue-reel-extrait.json');

let G, C, M, cat;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'bilan', 'profil', 'poids', 'palier', 'moteur', 'seance', 'reco', 'routines', 'equilibres'].forEach((m) => require(`../../v2/js/${m}.js`));
  G = require('../../v2/js/generateur.js');
  require('../../v2/js/construction-par-cibles.js');
  C = require('../../v2/js/construction.js');
  M = global.THMoteur;
  cat = Object.fromEntries((Array.isArray(extrait) ? extrait : Object.values(extrait)).map((x) => [x.slug, x]));
  const f = (slug, echelle, rang, o) => { cat[slug] = Object.assign({ slug, nom: slug, echelle, echelle_rang: rang, mesure: 'reps', charge: 'aucune', nature: 'force', equipement: 'aucun',
    muscles_primaires: ['deltoides_anterieurs'], muscles_secondaires: ['triceps'], muscles_stabilisateurs: [] }, o); };
  f('pompes_pike', 'pompes_pike', 1); f('pompes_pike_surelevees', 'pompes_pike', 2);
  f('pompes_genoux', 'pompes', 1); f('pompes', 'pompes', 3); f('pompes_declinees', 'pompes', 4);
  f('dips_negatif', 'dips_torse', 2); f('dips_torse', 'dips_torse', 3);
  f('traction_negative', 'tractions', 2, { muscles_primaires: ['dorsaux'] }); f('tractions', 'tractions', 3, { muscles_primaires: ['dorsaux'] });
  f('drapeau_groupe', 'drapeau', 1, { mesure: 'temps' }); f('drapeau_human_flag', 'drapeau', 2, { mesure: 'temps' });
  ['tractions_elastique', 'tirage_vertical_elastique'].forEach((s) => f(s, null, null, { equipement: 'elastique', muscles_primaires: ['dorsaux'] }));
});

const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', anciennete: '1_a_3_ans', materiel: 'salle_complete', barre_traction: true, priorites: [], ecartes: [], faits: {} }, o);
const cal = (o) => entree(Object.assign({ objectif: 'calisthenie', materiel: 'maison_equipee' }, o));
const slugs = (e) => G.generer(cat, e).reduce((t, rt) => t.concat(rt.exercices.map((l) => l.exercise_slug)), []);

describe('les tractions', () => {
  test('8 tractions, à la maison sans matériel : des tractions, pas l’élastique d’abord ; sans réponse, l’élastique', () => {
    const s = (d) => slugs(entree({ materiel: 'poids_du_corps', depart_calisthenie: d }));
    expect(s({ tractions: 8 })).toContain('tractions');
    expect(s(null)).toContain('tirage_vertical_elastique');
  });
  test('« zéro » se périme dès que ses séances montrent des tractions ; « 8 » reste vrai', () => {
    const e = (n, faites) => entree({ depart_calisthenie: { tractions: n }, marches_faites: faites });
    const vues = { tractions: { reps: 6 } };
    expect(G.tirageDeLaPersonne(cat, e(0, {}))).not.toBeNull();
    expect(G.tirageDeLaPersonne(cat, e(0, vues))).toBeNull();
    expect(G.phraseDesTractions(cat, e(0, vues), G.generer(cat, e(0, vues)))).toBeNull();
    expect(G.tirageDeLaPersonne(cat, e(8, vues))[0]).toBe('tractions');
  });
});

describe('la calisthénie sans barres parallèles', () => {
  const POMPES = { pompes: 20, tractions: 3 };
  test('jamais une barre chargée ; une pompe pike à qui fait des pompes complètes, rien d’inventé à qui part des genoux', () => {
    ['maison_equipee', 'maison_minimal', 'poids_du_corps'].forEach((materiel) => [2, 3, 4, 5, 6].forEach((jours) => {
      const s = slugs(cal({ materiel, jours, depart_calisthenie: POMPES }));
      expect(s).toContain('pompes_pike');
      expect(s.filter((x) => cat[x].equipement === 'barre')).toEqual([]);
      expect(slugs(cal({ materiel, jours, depart_calisthenie: { pompes: 3, tractions: 3 } })).filter((x) => x === 'pompes_pike' || cat[x].equipement === 'barre')).toEqual([]);
    }));
  });
  test('zéro dip ne prouve pas des barres parallèles ; un dip, si', () => {
    const s = (dips) => slugs(cal({ depart_calisthenie: { pompes: 20, dips } }));
    expect(s(0)).not.toContain('dips_negatif');
    expect(s(1)).toContain('dips_torse');
  });
  test('le drapeau : la phrase ne cite que ce que le programme contient, et la poussée travaille sa base', () => {
    [POMPES, { pompes: 20, tractions: 3, dips: 10 }, { pompes: 2, tractions: 3 }, null].forEach((depart_calisthenie) => {
      const e = cal({ figure_visee: 'drapeau', depart_calisthenie }), rts = G.generer(cat, e);
      const pose = rts.some((rt) => rt.exercices.some((l) => cat[l.exercise_slug].echelle === 'pompes_pike'));
      expect(G.avertissementsCalisthenie(e, cat, rts).some((t) => /pompes pike/.test(t))).toBe(pose);
      expect(pose).toBe(!!depart_calisthenie && depart_calisthenie.pompes === 20);
    });
  });
});

describe('ce que l’aperçu dit', () => {
  const structureDe = (rt) => M.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset || null, repos_cible_s: null,
    series: Array.from({ length: (l.series || 0) + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
  const batir = (e, min) => C.construireAvecFaits(cat, e, { cible: min, declaree: min, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe });
  test('6 séances demandées, 4 reçues : c’est dit d’abord, la priorité ensuite', () => {
    const e = cal({ jours: 6, anciennete: 'moins_1_an', phase: 'seche', priorites: ['dos'], depart_calisthenie: { pompes: 20 } }), b = batir(e, 60);
    const t = C.annonces(cat, e, b.faits, b.routines.length).devant;
    expect(t[0]).toMatch(/^Ta semaine compte 4 séances/);
    expect(t[1]).toMatch(/^Priorité dos/);
  });
  test('le nombre choisi est tenu : la phrase explique, rangée sous « Comment il est construit », jamais perdue', () => {
    const e = entree({ objectif: 'forme', jours: 5, dureeMin: 60 }), b = batir(e, 60), t = C.annonces(cat, e, b.faits, b.routines.length);
    expect(b.routines).toHaveLength(5);
    expect(t.explique).toContain(G.phraseDeLaSemaineDeForme(e));
    expect(t.devant).not.toContain(G.phraseDeLaSemaineDeForme(e));
  });
  test('un exercice en plus qui n’a pas tenu se dit ; quand il est là, rien', () => {
    let absents = 0;
    [2, 3, 4, 5, 6].forEach((jours) => [30, 60].forEach((min) => ['abdos', 'avant_bras', 'trapezes'].forEach((cle) => {
      const e = entree({ jours, dureeMin: min, isolations: [cle] }), b = batir(e, min);
      const d = global.THModele.ISOLATIONS_EN_PLUS.filter((x) => x.cle === cle)[0];
      const la = b.routines.some((rt) => rt.exercices.some((l) => G.MOTIFS[d.famille].includes(l.exercise_slug)));
      const dit = C.annonces(cat, e, b.faits, b.routines.length).devant.some((t) => t.includes(d.libelle.toLowerCase()) && /Pas mis dans ton programme|d’exercice en plus pour/.test(t));
      expect([jours, min, cle, dit]).toEqual([jours, min, cle, !la]);
      if (!la) absents++;
    })));
    expect(absents).toBeGreaterThan(0);
  });
  test('l’écran annonce des séries DE PLUS, jamais un total', () => {
    const q = fs.readFileSync(path.join(__dirname, '../../v2/js/questionnaire.js'), 'utf8');
    expect(q).toContain('séries de plus par semaine');
    expect(q).not.toContain('séries par semaine au plus');
  });
});

describe('le poids du corps', () => {
  const opt = { slug: 'dips_torse', mesure: 'reps', equipement: 'aucun', objectif: 'calisthenie', intention: 'progresser', corps: 0, echelle: true, seancesSousConsigne: [] };
  const seance = (i, reps) => ({ seance: { id: 's' + i, debut: new Date(Date.UTC(2026, 10, 2 + i * 4, 17)).toISOString() },
    series: reps.map((r, k) => ({ type: 'travail', charge_kg: 0, reps: r, rang: k + 1, validee_a: new Date(Date.UTC(2026, 10, 2 + i * 4, 17, k * 4)).toISOString() })) });
  const consigne = (...l) => M.consigneDExercice(l.map((r, i) => seance(i, r)), undefined, new Date(Date.UTC(2026, 10, 2 + l.length * 4, 17)).toISOString(), opt).consigne;
  test('l’étiquette et la puce lisent la même fourchette', () => {
    const c = consigne([8, 8, 8]), b = M.fourchetteDeReps(c);
    expect(M.corpsDe(c)).toMatchObject(b);
    expect(M.etiquetteZone(c)).toBe(b.bas + '-' + b.haut + ' reps');
    expect(M.fourchetteDeReps({ zone: 'mix' })).toEqual({ bas: 6, haut: 8 });
    expect(M.fourchetteDeReps(null)).toBeNull();
  });
  test('une série à zéro : la séance n’est plus propre, aucune rep de plus', () => {
    const vise = (r) => consigne([2, 2, 2, 2], r).ligne.vise;
    expect(vise([2, 2, 2, 2])).toBe(3);
    expect(vise([2, 2, 0, 2])).toBe(2);
    expect(vise([2, 2, 1, 2])).toBe(2);
  });
});
