/** @jest-environment node */
//
// 23/12/2026 — LA CRÉATION DE PROGRAMME, ce que la personne reçoit (v2-atelier/specs/deltas/2026-12-23-creation-de-programme.md). Tout est lu sur la SORTIE de la
// chaîne (`Construction.construireLeProgramme`), sur l'extrait du vrai catalogue : une priorité ajoute toujours, « Les deux » suit le temps déclaré,
// une coupe n'abîme pas la semaine, un exercice changé garde sa paire et sa marche, la calisthénie sans barre garde un tirage.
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

const clone = (o) => JSON.parse(JSON.stringify(o));
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, repos_cible_s: null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' }))
})), cat);
const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null,
  faits: {}, priorites: [], ecartes: [] }, o || {});
const programme = (o, cible) => {
  const e = entree(o);
  return C.construireLeProgramme(cat, clone(e), { cible: cible || null, declaree: cible, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe });
};
const lignes = (p) => [].concat.apply([], p.map((rt) => rt.exercices));
const slugs = (p) => lignes(p).map((l) => l.exercise_slug);
const total = (p) => lignes(p).reduce((a, l) => a + l.series + (l.reculs || 0), 0);
const seriesDuGroupe = (p, cle) => {
  const muscles = S.ZONES.find((z) => z.cle === cle).muscles;
  return lignes(p).filter((l) => cat[l.exercise_slug].muscles_primaires.some((m) => muscles.includes(m))).reduce((a, l) => a + l.series, 0);
};

describe('une priorité ajoute toujours du travail à son groupe', () => {
  ['force', 'muscle', 'les_deux', 'forme'].forEach((objectif) => {
    test(objectif + ' : les huit groupes, de 2 à 6 séances, à 60 min', () => {
      const sansEffet = [];
      [2, 3, 4, 5, 6].forEach((jours) => {
        const base = programme({ objectif, jours }, 60);
        S.ZONES.forEach((z) => {
          const avant = seriesDuGroupe(base, z.cle), apres = seriesDuGroupe(programme({ objectif, jours, priorites: [z.cle] }, 60), z.cle);
          if (!(apres > avant)) sansEffet.push([jours, z.cle, avant, apres]);
        });
      });
      expect(sansEffet).toEqual([]);
    });
  });

  test('« Fessiers et ischios » garde un hip thrust à 3 séances (il disparaissait)', () => {
    ['muscle', 'les_deux'].forEach((objectif) =>
      expect(slugs(programme({ objectif, jours: 3, priorites: ['fessiers_ischios'] }, 60)).some((s) => cat[s].mouvement === cat.hip_thrust_barre.mouvement)).toBe(true));
  });

  test('quand rien ne s\'ajoute, la phrase dit pourquoi ; sinon elle se tait', () => {
    const faits = (cause) => ({ priorites: { manques: [{ zone: 'dos', cause }] } });
    expect(C.phraseDesPriorites(faits('seche'))).toBe('Priorité dos : en sèche, je garde toutes tes séries, je n’en ajoute pas.');
    expect(C.phraseDesPriorites(faits('materiel'))).toMatch(/pas trouvé d’exercice à ajouter/);
    expect(C.phraseDesPriorites(faits('complet'))).toBe('Priorité dos : je n’ai rien ajouté, tes séances sont déjà pleines.');
    expect(C.phraseDesPriorites({ priorites: { manques: [{ zone: 'dos', cause: 'plein', series: 24 }] } }))
      .toBe('Priorité dos : ta semaine compte déjà 24 séries, je n’en ajoute pas. Je les place en début de séance.');
    expect(C.phraseDesPriorites({ priorites: { manques: [] } })).toBeNull();
    expect(C.phraseDesPriorites(null)).toBeNull();
  });
});

describe('« Les deux » : un socle, puis des séries jusqu\'au temps déclaré', () => {
  test('90 min portent plus de séries que 45, à 2, 3 et 4 séances', () => {
    [2, 3, 4].forEach((jours) => {
      const n = [45, 60, 90].map((c) => total(programme({ objectif: 'les_deux', jours }, c)));
      expect(n[1]).toBeGreaterThan(n[0]);
      expect(n[2]).toBeGreaterThan(n[1]);
    });
  });
  test('le socle reste, même à 45 min : les trois grandes barres', () => {
    const p = programme({ objectif: 'les_deux', jours: 4 }, 45);
    ['squat', 'developpe_couche', 'souleve_de_terre'].forEach((m) =>
      expect(lignes(p).some((l) => l.role === 'P' && cat[l.exercise_slug].equipement === 'barre' && l.exercise_slug.startsWith(m))).toBe(true));
  });
});

describe('une coupe n\'abîme pas la semaine', () => {
  const l = (exercise_slug, series) => ({ exercise_slug, series, role: 'S' });
  test('`degatDeLaCoupe` : 0 sans dégât, 1 sous le plancher du groupe, 2 pour un rapport aggravé ou une priorité ; la ligne garde ses séries', () => {
    const rts = [{ nom: 'A', exercices: [l('developpe_couche_barre', 4), l('rowing_poulie_assis', 4), l('extension_mollets_debout_machine', 6)] }];
    expect(cat.extension_mollets_debout_machine).toBeDefined();
    const [couche, rowing, mollets] = rts[0].exercices, degat = T.degatDeLaCoupe(rts, cat, []);
    expect(degat(mollets, 5)).toBe(0);
    expect(degat(mollets, 2)).toBe(1);
    expect(degat(rowing, 0)).toBe(2);
    expect(T.degatDeLaCoupe(rts, cat, ['extension_mollets_debout_machine'])(mollets, 5)).toBe(2);
    expect([couche.series, rowing.series, mollets.series]).toEqual([4, 4, 6]);
  });
  test('à 30 min, aucun rapport de tirage sous sa marche en Muscle et en Les deux, en salle', () => {
    ['muscle', 'les_deux'].forEach((objectif) => [3, 4, 5].forEach((jours) => {
      const p = programme({ objectif, jours }, 30);
      expect(global.THEquilibres.rapportsSousLaMarche(p, cat).filter((x) => x.cle !== 'chaine')).toEqual([]);
    }));
  });
});

describe('changer un exercice', () => {
  const ligne = (exercise_slug, g) => ({ exercise_slug, series: 3, groupe_superset: g });
  test('la paire tient quand les muscles principaux diffèrent, se défait sinon ou sur une barre lourde', () => {
    const tient = [ligne('curl_biceps_haltere', 1), ligne('extension_des_triceps_au_dessus_de_la_tete_cable', 1)];
    expect(G.sansPaireInterdite(cat, tient).map((x) => x.groupe_superset)).toEqual([1, 1]);
    const memeMuscle = [ligne('curl_biceps_haltere', 1), ligne('curl_biceps_barre_ez', 1)];
    expect(G.sansPaireInterdite(cat, memeMuscle).map((x) => x.groupe_superset)).toEqual([null, null]);
    const barre = [ligne('squat_barre', 2), ligne('curl_biceps_haltere', 2)];
    expect(G.sansPaireInterdite(cat, barre).map((x) => x.groupe_superset)).toEqual([null, null]);
  });
  test('en calisthénie, le remplaçant d\'une marche reste sur la même échelle', () => {
    const p = entree({ objectif: 'calisthenie', jours: 3, materiel: 'salle_complete', anciennete: 'moins_1_an' });
    const rs = G.generer(cat, p);
    let vus = 0;
    rs.forEach((rt, r) => rt.exercices.forEach((x, k) => {
      const e = cat[x.exercise_slug].echelle;
      if (!e || x.motif === 'cal_figure') return;   // une figure refusée rend sa place, elle ne se remplace pas
      const s = G.neVeuxPas(cat, clone(rs), clone(p), r, k), nouveau = s.routines[r].exercices[k];
      if (s.routines[r].exercices.length < rt.exercices.length) return;   // plus aucune marche libre : la place disparaît
      vus++;
      expect(cat[nouveau.exercise_slug].echelle).toBe(e);
    }));
    expect(vus).toBeGreaterThan(0);
  });
  test('un exercice que le coach ajoute garde sa marque de chauffes en devenant une place', () => {
    expect(G.habiller(cat, { exercise_slug: 'leg_curl_assis', series: 3, reps: 12, chauffes_du_coach: true }, {}).chauffes_du_coach).toBe(true);
    expect(G.habiller(cat, { exercise_slug: 'leg_curl_assis', series: 3, reps: 12 }, {}).chauffes_du_coach).toBeUndefined();
  });
});

describe('le matériel', () => {
  test('sans barre de traction, la calisthénie garde un tirage, et jamais une marche suspendue', () => {
    [2, 3, 4].forEach((jours) => {
      const p = programme({ objectif: 'calisthenie', jours, materiel: 'maison_minimal', anciennete: 'moins_1_an' }), s = slugs(p);
      expect(s.some((x) => /^(rowing|tirage)/.test(x))).toBe(true);
      expect(s.filter((x) => global.THGenerateur.demandeUneBarreFixe(x, cat[x]))).toEqual([]);
    });
  });
  test('au poids du corps, Force, Muscle et Les deux ont un exercice de fessiers ou d\'ischios', () => {
    ['force', 'muscle', 'les_deux'].forEach((objectif) => [2, 3, 4].forEach((jours) =>
      expect(seriesDuGroupe(programme({ objectif, jours, materiel: 'poids_du_corps' }), 'fessiers_ischios')).toBeGreaterThan(0)));
  });
  test('quel que soit le matériel, le but, l\'ancienneté et le temps, les quadriceps et les fessiers ont un exercice (débutant à 3 séances sans matériel : aucun squat)', () => {
    const sans = [];
    ['force', 'muscle', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => [2, 3, 4, 5, 6].forEach((jours) =>
      ['salle_complete', 'maison_minimal', 'poids_du_corps'].forEach((materiel) => ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [null, 30].forEach((cible) => {
        const p = programme({ objectif, jours, materiel, anciennete }, cible);
        ['quadriceps', 'fessiers_ischios'].forEach((z) => { if (!seriesDuGroupe(p, z)) sans.push([objectif, jours, materiel, anciennete, cible, z].join(' ')); });
      })))));
    expect(sans).toEqual([]);
  });
});
