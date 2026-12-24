/** @jest-environment node */
//
// 24/12/2026 — v2-atelier/specs/deltas/2026-12-24-force-le-temps-et-forme.md. Tout est lu sur la SORTIE de la chaîne (`Construction.construireAvecFaits`), sur l'extrait du
// vrai catalogue : en Force, le squat deux fois à 2 séances et le temps déclaré qui va à l'assistance des barres ; en Forme, la troisième séance qui refait la première.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let M, Mo, S, C, G, T, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  M = global.THModele; Mo = global.THMoteur; S = global.THSemaine; C = global.THConstruction; G = global.THGenerateur; T = global.THCibles;
  cat = M.indexerExercices(ROWS);
});

const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series }, () => ({ type_serie: 'travail', reps_visees: l.reps || null, duree_s: l.duree_s || null }))
})), cat);
const batir = (o, minutes, sansLimite) => {
  const e = Object.assign({ jours: 3, objectif: 'force', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [] }, o);
  const r = C.construireAvecFaits(cat, e, { cible: sansLimite || !minutes ? null : minutes, declaree: minutes || null, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe });
  return Object.assign({ entree: e }, r);
};
const lignes = (r) => [].concat.apply([], r.routines.map((rt) => rt.exercices));
const slugsDe = (rt) => rt.exercices.map((l) => l.exercise_slug);
const total = (r) => lignes(r).reduce((a, l) => a + l.series, 0);
const duree = (rt) => Mo.dureeEstimee(structureDe(rt), null) / 60;

describe('Force : le temps déclaré va à l\'assistance des barres', () => {
  test('⚠️ DISCRIMINANT — 90 min portent plus de séries que 45, à 2, 3 et 4 séances', () => {
    [2, 3, 4].forEach((jours) => expect(total(batir({ jours }, 90))).toBeGreaterThan(total(batir({ jours }, 45)) + 5));
  });

  test('rien d\'autre ne bouge : chaque exercice de la table garde ses séries, deux ajouts au plus par séance, et la séance tient dans le temps', () => {
    [2, 3, 4, 5, 6].forEach((jours) => ['salle_complete', 'salle_basique', 'maison_equipee'].forEach((materiel) => {
      const table = batir({ jours, materiel }, null), plein = batir({ jours, materiel }, 90);
      table.routines.forEach((rt, r) => {
        rt.exercices.forEach((l) => expect(plein.routines[r].exercices.find((x) => x.exercise_slug === l.exercise_slug)).toMatchObject({ series: l.series, reps: l.reps }));
        expect(plein.routines[r].exercices.length - rt.exercices.length).toBeLessThanOrEqual(2);
        expect(duree(plein.routines[r])).toBeLessThanOrEqual(Math.max(90, duree(rt)));
      });
    }));
  });

  test('dans l\'ordre des coachs : le dos d\'abord ; jamais les bras, les mollets ni l\'élévation latérale', () => {
    const court = batir({ jours: 3 }, 90), t = court.faits.temps.groupes;
    expect(t[0]).toBe('dos');
    expect(t).toEqual(['dos', 'triceps', 'ischio_jambiers', 'quadriceps', 'abdominaux'].filter((g) => t.includes(g)));
  });

  test('un tirage ajouté passe avant les isolations de la séance', () => {
    [2, 3, 4, 5, 6].forEach((jours) => batir({ jours }, 90).routines.forEach((rt) => {
      const rangs = rt.exercices.map((l) => G.ROLES.indexOf(l.role));
      expect(rangs).toEqual(rangs.slice().sort((a, b) => a - b));
    }));
  });

  test('le jour du soulevé lourd, aucun ajout ne charge le bas du dos', () => {
    ['salle_complete', 'salle_basique', 'maison_equipee'].forEach((materiel) => [2, 3, 4, 5, 6].forEach((jours) => {
      const table = batir({ jours, materiel }, null), plein = batir({ jours, materiel }, 90);
      plein.routines.forEach((rt, r) => {
        if (!rt.exercices.some((l) => l.lourd && l.motif === 'charniere')) return;
        rt.exercices.filter((l) => !slugsDe(table.routines[r]).includes(l.exercise_slug)).forEach((l) => expect(G.chargeLeBasDuDos(l.exercise_slug, cat)).toBe(false));
      });
    }));
  });

  test('aucun muscle ne passe le haut de sa plage à cause d\'un ajout', () => {
    ['salle_complete', 'salle_basique', 'maison_equipee'].forEach((materiel) => [2, 3, 4, 5, 6].forEach((jours) => {
      const v = (r) => T.seriesParGroupe(r.routines, { groupes: T.PLAGES }, cat), table = v(batir({ jours, materiel }, null)), plein = v(batir({ jours, materiel }, 90));
      Object.keys(T.PLAGES).forEach((g) => expect(plein[g]).toBeLessThanOrEqual(Math.max(T.PLAGES[g].hi, table[g])));
    }));
  });

  test('une priorité garde tout ce que la table seule lui donnait, et davantage que sans elle', () => {
    [3, 4, 5, 6].forEach((jours) => S.ZONES.forEach((z) => {
      const directes = (priorites, minutes) => lignes(batir({ jours, priorites }, minutes)).filter((l) => cat[l.exercise_slug].muscles_primaires.some((m) => z.muscles.includes(m))).reduce((a, l) => a + l.series, 0);
      expect([jours, z.cle, directes([z.cle], 75) >= directes([z.cle], null), directes([z.cle], 75) > directes([], 75)]).toEqual([jours, z.cle, true, true]);
    }));
  });

  test('le débutant garde sa table, sans durée la table seule, et les autres buts n\'ont pas d\'assistance', () => {
    expect(total(batir({ anciennete: 'moins_1_an' }, 90))).toBe(total(batir({ anciennete: 'moins_1_an' }, null)));
    expect((batir({}, null).faits || {}).temps).toBeUndefined();
    ['muscle', 'les_deux', 'forme'].forEach((objectif) => expect((batir({ objectif }, 75).faits || {}).temps).toBeUndefined());
    expect(G.assistanceDe(cat, { objectif: 'force', jours: 3, materiel: 'poids_du_corps', anciennete: '3_a_5_ans' })).toBeNull();
  });

  test('les muscles sans exercice direct se disent, avec le geste pour en avoir ; une priorité choisie n\'y est pas ; les autres buts n\'en parlent pas', () => {
    const dit = (o, minutes) => { const r = batir(o, minutes); return C.annonces(cat, r.entree, r.faits, r.routines.length).explique.join(' '); };
    expect(dit({ jours: 2 }, 60)).toContain('Sans exercice direct : mollets, épaules et abdos. Ton temps va d’abord aux barres ; choisis-les en priorité si tu en veux.');
    expect(dit({ jours: 2, priorites: ['tronc'] }, 60)).toContain('Sans exercice direct : mollets et épaules.');
    expect(dit({ jours: 2 }, null)).toContain('Sans exercice direct');
    expect(dit({ objectif: 'forme' }, 60)).not.toContain('Sans exercice direct');
  });

  test('la phrase : ce qui est ajouté, puis le temps qui reste ; jamais une promesse de force', () => {
    const f = (temps) => C.phraseDuTemps({ temps });
    expect(f({ groupes: ['dos'], minutes: 60, plusLongue: 58 })).toBe('Il reste du temps après tes séries lourdes : j’ajoute un exercice pour le dos.');
    expect(f({ groupes: ['dos', 'triceps'], minutes: 90, plusLongue: 76 }))
      .toBe('Il reste du temps après tes séries lourdes : j’ajoute des exercices pour le dos et les triceps. Ta plus longue séance prend environ 76 min : je n’ajoute pas de séries pour remplir le temps.');
    expect(f({ groupes: [], minutes: 60, plusLongue: 55 })).toBeNull();
    expect(f({ groupes: [], minutes: 90, plusLongue: null })).toBeNull();
    expect(C.phraseDuTemps(null)).toBeNull();
    const r = batir({}, 90);
    expect(C.annonces(cat, r.entree, r.faits, 3).explique.join(' ')).toContain('Il reste du temps après tes séries lourdes');
  });
});

describe('Force à 2 séances', () => {
  test('le squat passe deux fois : lourd le jour A, à pause et plus léger après le soulevé le jour B ; les ischios et les triceps gardent leurs séries', () => {
    const r = batir({ jours: 2 }, null), B = r.routines[1].exercices;
    expect(slugsDe(r.routines[0])[0]).toBe('squat_barre');
    expect(slugsDe(r.routines[1]).slice(0, 3)).toEqual(['developpe_couche_barre', 'souleve_de_terre_barre', 'squat_avec_pause_barre']);
    expect(B[2].zone).toBe('mix');
    const v = T.seriesParGroupe(r.routines, { groupes: T.PLAGES }, cat);
    ['quadriceps', 'ischio_jambiers', 'triceps', 'dos', 'pectoraux'].forEach((g) => expect(v[g]).toBeGreaterThanOrEqual(M.PLANCHER_DE_SERIES));
  });

  test('le débutant : squat puis couché aux deux séances, le soulevé après eux en une série de 5', () => {
    const r = batir({ jours: 2, anciennete: 'moins_1_an' }, null);
    r.routines.forEach((rt) => expect(rt.exercices.slice(0, 2).map((l) => [l.exercise_slug, l.series, l.reps])).toEqual([['squat_barre', 3, 5], ['developpe_couche_barre', 3, 5]]));
    expect(r.routines[1].exercices[2]).toMatchObject({ exercise_slug: 'souleve_de_terre_barre', series: 1, reps: 5 });
    // Ses barres en séries de 5 portent la zone Lourd, comme à 3 séances (delta 2026-12-24-debutant-en-force-reste-en-lourd).
    lignes(r).forEach((l) => expect(l.zone).toBe(l.role === 'P' ? 'lourd' : undefined));
  });
});

describe('Un même exercice, aux mêmes reps, ne change pas de place d\'une séance à l\'autre (B11-1)', () => {
  test('tous les buts, 2 à 6 séances, débutant ou non : jamais à plus de deux rangs d\'écart', () => {
    const ecarts = [];
    ['force', 'les_deux', 'muscle', 'forme'].forEach((objectif) => ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [2, 3, 4, 5, 6].forEach((jours) => {
      const vus = {};
      batir({ objectif, anciennete, jours }, null).routines.forEach((rt) => rt.exercices.forEach((l, i) => {
        if (l.role !== 'P' && l.role !== 'S') return;
        // La même machine d'une séance à l'autre pour le débutant (Q19, tableau validé par Aurélien le 24/12) : un rang de plus, l'apprentissage du geste d'abord.
        const cle = l.exercise_slug + ' × ' + l.reps + ' ' + (l.zone || '');
        if (vus[cle] !== undefined && Math.abs(vus[cle] - i) > (/^tronc:/.test(l.lien || '') ? 3 : 2)) ecarts.push([objectif, anciennete, jours, cle, vus[cle], i]);
        if (vus[cle] === undefined) vus[cle] = i;
      }));
    })));
    expect(ecarts).toEqual([]);
  });
});

describe('Forme : la troisième séance refait la première', () => {
  const forme = (o, minutes) => batir(Object.assign({ objectif: 'forme', anciennete: '1_a_3_ans' }, o), minutes);

  test('⚠️ DISCRIMINANT — mêmes exercices en A et en C, d\'autres en B, et aucun élastique dans une salle équipée', () => {
    ['1_a_3_ans', 'moins_1_an'].forEach((anciennete) => {
      const r = forme({ anciennete }, 60).routines;
      expect(slugsDe(r[2])).toEqual(slugsDe(r[0]));
      expect(slugsDe(r[1]).filter((s) => slugsDe(r[0]).includes(s))).toEqual([]);
      expect(lignes({ routines: r }).filter((l) => cat[l.exercise_slug].equipement === 'elastique')).toEqual([]);
    });
  });

  test('« Je n\'en veux pas » change l\'exercice partout où il revient', () => {
    const r = forme({}, 60), k = slugsDe(r.routines[0]).indexOf('squat_goblet_haltere');
    const n = G.neVeuxPas(cat, r.routines, r.entree, 0, k);
    expect(lignes(n).map((l) => l.exercise_slug)).not.toContain('squat_goblet_haltere');
    expect(slugsDe(n.routines[2])).toEqual(slugsDe(n.routines[0]));
  });

  test('sans presse, le débutant et les 65 ans et plus gardent le goblet aux trois séances ; les autres font aussi une fente', () => {
    const jambes = (o) => forme(Object.assign({ materiel: 'maison_equipee' }, o), 60).routines.map((rt) => slugsDe(rt)[0]);
    expect(jambes({ anciennete: 'moins_1_an' })).toEqual(['squat_goblet_haltere', 'squat_goblet_haltere', 'squat_goblet_haltere']);
    expect(jambes({ plus65: true })).toEqual(['squat_goblet_haltere', 'squat_goblet_haltere', 'squat_goblet_haltere']);
    expect(jambes({})).toEqual(['squat_goblet_haltere', 'fente_arriere_haltere', 'squat_goblet_haltere']);
  });

  test('65 ans et plus : l\'exercice d\'équilibre reste aux trois séances, même quand le temps manque', () => {
    // 30 min avec une priorité : la durée maximum reprend les séries de la priorité, jamais l'équilibre (EPG-4).
    [30, 45, 60].forEach((minutes) => ['1_a_3_ans', 'moins_1_an'].forEach((anciennete) => [[], ['dos']].forEach((priorites) =>
      expect(forme({ plus65: true, anciennete, priorites }, minutes).routines.map((rt) => rt.exercices.some((l) => l.motif === 'forme_equilibre'))).toEqual([true, true, true]))));
  });
});
