// Séries par muscle quand il y a peu de séances (23/12/2026, specs/deltas/2026-12-23-series-quand-peu-de-seances.md).
const fs = require('fs');
const path = require('path');
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction-par-cibles', 'construction'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THModele: Modele, THCibles: Cibles, THConstruction: C, THMoteur: Moteur, THSemaine: Semaine, THGenerateur: G } = global;
const cat = Modele.indexerExercices(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8')));
const structureDe = (rt) => Moteur.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset || null, repos_cible_s: null,
  series: Array.from({ length: (l.series || 0) + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
const batir = (o, c) => {
  const e = Object.assign({ jours: 3, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [] }, o);
  const ctx = Object.assign({ cible: null, declaree: 60, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe }, c);
  return Object.assign({ e, ctx }, C.construireAvecFaits(cat, e, ctx));
};
const volume = (rts) => {
  const v = Semaine.sommeDesSeries([].concat(...rts.map((rt) => rt.exercices.map((l) => ({ exo: cat[l.exercise_slug], n: (l.series || 0) + (l.reculs || 0) })))), { compose: true });
  return Object.fromEntries(Object.keys(Cibles.PLAGES).map((g) => [g, Math.max(...Cibles.PLAGES[g].muscles.map((m) => v[m] || 0))]));
};
const etages = (slug) => (cat[slug].muscles_primaires || []).map((m) => { const z = Semaine.zoneDuMuscle(m); return z ? z.etage : null; });
const phrase = (p) => C.phraseDesEcarts(p.faits, p.routines.length);
const MIN = Modele.PLANCHER_DE_SERIES;
const CAS = [];
['muscle', 'les_deux'].forEach((objectif) => ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [2, 3, 4, 5, 6].forEach((jours) => [45, 60, 90].forEach((min) => CAS.push([objectif, anciennete, jours, min])))));

describe('un ajout reste dans un jour qui travaille cette partie du corps', () => {
  test.each(['muscle', 'les_deux'])('%s, 4 séances, tous les temps : rien du haut dans un jour de jambes', (objectif) => {
    [45, 60, 75, 90].forEach((min) => {
      const p = batir({ objectif, jours: 4 }, { declaree: min }), jambes = p.routines.filter((rt) => /^Bas/.test(rt.nom));
      expect(jambes.length).toBe(2);
      jambes.forEach((rt) => expect(rt.exercices.filter((l) => etages(l.exercise_slug).every((x) => x === 'haut')).map((l) => rt.nom + ' ' + l.exercise_slug)).toEqual([]));
    });
  });
  test('Muscle, 5 et 6 séances : le jour « Jambes » ne reçoit plus de rowing', () => {
    [5, 6].forEach((jours) => batir({ jours }).routines.filter((rt) => /^(Bas|Jambes)/.test(rt.nom)).forEach((rt) =>
      expect(rt.exercices.filter((l) => etages(l.exercise_slug).every((x) => x === 'haut'))).toEqual([])));
  });
});

describe('le repère bas d’abord', () => {
  test('3 × 45 min : les mollets passent à 4, pris à un muscle qui reste près de sa plage', () => {
    const v = volume(batir({}, { declaree: 45, cible: 45 }).routines);
    expect(v.mollets).toBeGreaterThanOrEqual(MIN);
  });
  test('un échange ne fait passer aucun muscle sous le repère, n’allonge aucune séance, ne touche ni ancre ni priorité', () => {
    let gestes = 0;
    CAS.forEach(([objectif, anciennete, jours, min]) => {
      const p = batir({ objectif, anciennete, jours }, { declaree: min, cible: min }), cibles = Cibles.ciblesPour(p.e);
      if (!cibles) return;
      const duree = (rt) => Moteur.dureeEstimee(structureDe(rt));
      // On retire des séries à une isolation, comme une coupe : la fonction doit réparer sans abîmer.
      const abimee = JSON.parse(JSON.stringify(p.routines));
      abimee.forEach((rt) => rt.exercices.forEach((l) => { if (/mollets/.test(l.exercise_slug)) l.series = 2; }));
      const avant = volume(abimee), copie = JSON.parse(JSON.stringify(abimee));
      const apres = Cibles.servirLeRepereBas(copie, { catalogue: cat, entree: p.e, cibles, budgetS: min * 60, dureeDe: duree, exemptes: [] }), v = volume(apres);
      if (JSON.stringify(apres) !== JSON.stringify(abimee)) gestes++;
      Object.keys(v).forEach((g) => {
        if (avant[g] >= MIN) expect(v[g]).toBeGreaterThanOrEqual(MIN);
        // Près de sa plage, ou mieux servi (par rapport à elle) que le moins bien servi des muscles qui montent.
        if (v[g] < avant[g]) expect(v[g]).toBeGreaterThanOrEqual(Math.min(cibles.groupes[g].min - 2, cibles.groupes[g].min * Math.min(...Object.keys(v).filter((h) => v[h] > avant[h]).map((h) => MIN / cibles.groupes[h].min))) - 1e-9);
      });
      apres.forEach((rt, i) => {
        expect(duree(rt)).toBeLessThanOrEqual(Math.max(min * 60, duree(abimee[i])) + 1e-6);
        abimee[i].exercices.filter((l) => l.role === 'P').forEach((l) => expect(rt.exercices.find((x) => x.exercise_slug === l.exercise_slug && x.role === 'P').series).toBe(l.series));
      });
    });
    expect(gestes).toBeGreaterThan(5);
  });
});

describe('un muscle choisi en priorité', () => {
  const ZONES = { epaules: ['deltoide_lateral', 'deltoide_posterieur'], fessiers_ischios: ['fessiers', 'ischio_jambiers'], bras: ['biceps', 'triceps'] };
  const TOUS = [];
  ['muscle', 'les_deux'].forEach((objectif) => ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [2, 3, 4, 5, 6].forEach((jours) => [45, 60, 75, 90].forEach((min) => Object.keys(ZONES).forEach((zone) => TOUS.push([objectif, anciennete, jours, min, zone]))))));
  test('n’a jamais moins de séries que sans la priorité, quels que soient le but, le niveau, les séances et le temps', () => {
    const fautes = [];
    TOUS.forEach(([objectif, anciennete, jours, min, zone]) => {
      const e = { objectif, anciennete, jours }, c = { declaree: min, cible: min, sansRemede: true };
      const sans = volume(batir(e, c).routines), avec = volume(batir(Object.assign({ priorites: [zone] }, e), c).routines);
      ZONES[zone].forEach((g) => { if (avec[g] < sans[g] - 1e-9) fautes.push([objectif, anciennete, jours, min, g, sans[g], avec[g]].join(' ')); });
    });
    expect(fautes).toEqual([]);
  });
  test.each([['les_deux', 4, 'bras', 'triceps'], ['les_deux', 4, 'epaules', 'deltoide_posterieur'], ['les_deux', 3, 'bras', 'triceps']])('%s, %i × 45 min, priorité %s : %s reste dans sa plage, la place vient d’un autre muscle, qui garde au moins 4 séries', (objectif, jours, zone, g) => {
    const p = batir({ objectif, jours, priorites: [zone] }, { declaree: 45, cible: 45 }), v = volume(p.routines), base = volume(batir({ objectif, jours }, { declaree: 45, cible: 45 }).routines);
    expect(v[g]).toBeGreaterThanOrEqual(Cibles.ciblesPour(p.e).groupes[g].min);
    Object.keys(v).forEach((h) => { if (v[h] < base[h]) expect(v[h]).toBeGreaterThanOrEqual(Math.min(base[h], MIN)); });
    p.routines.forEach((rt) => rt.exercices.forEach((l) => expect(l.series).toBeLessThanOrEqual(5)));
  });
});

describe('ce que l’aperçu dit', () => {
  test('entre le repère bas et la plage visée : rien', () => {
    const p = batir({ jours: 4 }, { declaree: 45, cible: 45 });
    expect(Math.min(...Object.values(volume(p.routines)))).toBeGreaterThanOrEqual(MIN);
    expect(p.faits.ecarts.some((x) => x.valeur < x.min)).toBe(true);
    expect(phrase(p)).toBeNull();
  });
  test('la phrase cite exactement les muscles sous le repère, et son remède est vrai', () => {
    let dites = 0, remedes = 0;
    CAS.forEach(([objectif, anciennete, jours, min]) => {
      const p = batir({ objectif, anciennete, jours }, { declaree: min }), r = p.faits && p.faits.repere;
      if (!r) return;
      const sous = Object.entries(volume(p.routines)).filter(([g, v]) => v < MIN && p.faits.repere && v < Cibles.ciblesPour(p.e).groupes[g].min - 0.5).map(([g]) => g).sort();
      expect(r.sous.concat(r.sansExercice).sort()).toEqual(sous);
      if (!r.sous.length) return;
      dites++;
      r.sous.forEach((g) => expect(phrase(p)).toContain(Cibles.nomDuGroupe(g)));
      if (!r.remede) return;
      remedes++;
      const autre = volume(batir({ objectif, anciennete, jours: jours + (r.remede === 'seance' ? 1 : 0) }, { declaree: min + (r.remede === 'minutes' ? 15 : 0) }).routines);
      r.sous.forEach((g) => expect(autre[g]).toBeGreaterThanOrEqual(MIN));
    });
    expect(dites).toBeGreaterThan(3); expect(remedes).toBeGreaterThan(1);
  });
  test('« C’est mon maximum » : jamais des minutes de plus', () => {
    CAS.forEach(([objectif, anciennete, jours, min]) => expect(phrase(batir({ objectif, anciennete, jours }, { declaree: min, cible: min })) || '').not.toMatch(/min de plus/));
  });
  test('une semaine trop courte n’est pas un manque de matériel', () => {
    expect(phrase(batir({ objectif: 'les_deux', jours: 2 }, { declaree: 45, cible: 45 })) || '').not.toMatch(/matériel/);
    const sans = Object.fromEntries(Object.entries(cat).filter(([s]) => !Cibles.motifsDuGroupe('mollets').some((m) => (G.MOTIFS[m] || []).includes(s))));
    const e = { jours: 3, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [] };
    const p = C.construireAvecFaits(sans, e, { cible: null, declaree: 60, priorites: [], catalogue: sans, refusPaires: [], structureDe });
    expect(phrase(p)).toMatch(/Avec ton matériel, je n’ai pas d’exercice pour : mollets\./);
  });
  test('les mots : un fait, jamais un reproche ni « suffisant »', () => {
    CAS.forEach(([objectif, anciennete, jours, min]) => expect(phrase(batir({ objectif, anciennete, jours }, { declaree: min })) || '').not.toMatch(/suffi|trop bas|attention|bravo|tu dois|il faut|undefined|null/i));
  });
});

describe('un muscle à plancher de séries directes en garde une (M01b)', () => {
  test.each(['muscle', 'les_deux'])('%s, plus d’un an, 2 à 6 séances, 45 à 90 min : toujours une ligne de triceps', (objectif) => {
    const sans = [];
    [2, 3, 4, 5, 6].forEach((jours) => [45, 60, 90].forEach((min) => ['1_a_3_ans', '3_a_5_ans'].forEach((anciennete) => {
      if (objectif === 'muscle' && jours === 2 && min === 45) return;   // douze lignes, aucune place pour une isolation : comme avant
      const p = batir({ objectif, jours, anciennete }, { declaree: min, cible: min === 45 ? 45 : null });
      if (!p.routines.some((rt) => rt.exercices.some((l) => (cat[l.exercise_slug].muscles_primaires || []).includes('triceps')))) sans.push([jours, min, anciennete]);
    })));
    expect(sans).toEqual([]);
  });
});
