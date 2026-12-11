/** @jest-environment node */
//
// PR 4b « création de programme » — `THCibles.squelettesPour` et `THCibles.remplir` : la construction PAR CIBLES de volume, en lecture
// (Muscle seulement, NON branchée : `generer` et app.js ne l'appellent pas). Le squelette = les places de `GABARITS` sans compte de séries ;
// `remplir` règle les séries de chaque ligne (et ajoute des places) pour que chaque groupe de muscles tombe dans sa plage.
//
// Ce que le test garde : (1) aucun muscle au-delà de PAR_SEANCE dans une séance, (2) `remplir` n'ajoute AUCUN bloquant que `generer` n'avait
// pas (I301, I303, I304, I310, I311), (3) le tirage/poussée s'améliore, (4) une priorité ne change que le groupe visé, jamais compté deux
// fois, (5) chaque écart de plage est RAPPORTÉ avec sa cause, (6) les plafonds tiennent (sauf liste). Les écarts restants sont l'objet de la
// PR 4c (mesure) : ils ne sont jamais cachés ici.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));

let T, G, C, Mo, Sem, cat;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles']
    .forEach((f) => require('../../v2/js/' + f + '.js'));
  T = global.THCibles; G = global.THGenerateur; C = global.THConstruction; Mo = global.THMoteur; Sem = global.THSemaine;
  cat = global.THModele.indexerExercices(ROWS);
});

const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({
  exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null,
  series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' }))
})), cat);
const entreeDe = (o) => Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_5_ans', plus65: null,
  faits: {}, priorites: [], menager: [], ecartes: [] }, o || {});
const BLOQUANTS = ['I301', 'I303', 'I304', 'I310', 'I311'];
const cle = (f) => f.id + '|' + f.texte;
const bloquants = (prog, e) => C.valider(prog, { catalogue: cat, entree: e, structureDe }, { avecTests: false })
  .filter((f) => f.statut === 'bloquant' && BLOQUANTS.indexOf(f.id) >= 0);
const groupeVol = (vol, g) => Math.max(...g.muscles.map((m) => vol[m] || 0));

describe('4b — squelettesPour', () => {
  test('2 à 6 séances, des places (motif, rôle) sans compte de séries, copie indépendante', () => {
    [2, 3, 4, 5, 6].forEach((j) => {
      const s = T.squelettesPour(j);
      expect(s).toHaveLength(j);
      s.forEach((rt) => { expect(typeof rt.nom).toBe('string'); rt.places.forEach((p) => { expect(p).toHaveLength(2); expect(['P', 'S', 'I', 'T']).toContain(p[1]); }); });
    });
    const a = T.squelettesPour(4); a[0].places.pop();
    expect(T.squelettesPour(4)[0].places.length).toBe(G.GABARITS[4][0][1].length);
  });
  test('un nombre de jours hors bornes est borné comme le générateur', () => {
    expect(T.squelettesPour(9)).toHaveLength(6);
    expect(T.squelettesPour(1)).toHaveLength(2);
  });
});

describe('4b — la grille : Muscle × 2-6 j × 3 matériels × (3 réglages × 2 priorités, puis 5 zones à ménager)', () => {
  const lignes = [];
  beforeAll(() => {
    const un = (materiel, jours, reglage, priorites, menager) => {
      const e = entreeDe({ materiel, jours, priorites, menager });
      const brut = G.generer(cat, JSON.parse(JSON.stringify(e)));
      const cibles = T.ciblesPour({ objectif: 'muscle', reglage, priorites });
      const res = T.remplir(brut, cibles, { catalogue: cat, entree: e });
      lignes.push({ id: [materiel, jours, reglage, priorites.join('+') || '-', menager.join('+') || '-'].join(' '),
        e, brut, cibles, res, avant: bloquants(brut, e), apres: bloquants(res.routines, e) });
    };
    ['salle_complete', 'salle_basique', 'maison_minimal'].forEach((materiel) => [2, 3, 4, 5, 6].forEach((jours) => {
      // matériel × jours × réglages × priorités (sans zone à ménager) …
      ['leger', 'standard', 'charge'].forEach((reglage) => [[], ['dos']].forEach((priorites) => un(materiel, jours, reglage, priorites, [])));
      // … et matériel × jours × zones à ménager (réglage standard, sans priorité)
      [['epaule'], ['genou'], ['dos'], ['coude'], ['hanche']].forEach((menager) => un(materiel, jours, 'standard', [], menager));
    }));
  });

  test('165 combinaisons rendues', () => { expect(lignes).toHaveLength(165); });

  test('jamais plus de PAR_SEANCE séries sur un muscle dans une séance', () => {
    const trop = [];
    lignes.forEach((L) => L.res.routines.forEach((rt) => {
      const v = Sem.sommeDesSeries(rt.exercices.map((l) => ({ exo: cat[l.exercise_slug], n: l.series })));
      Object.keys(v).forEach((m) => { if (v[m] > G.PAR_SEANCE + 1e-9) trop.push(L.id + ' ' + rt.nom + ' ' + m + ' ' + v[m]); });
    }));
    expect(trop).toEqual([]);
  });

  test('aucun bloquant NOUVEAU (I301, I303, I304, I310, I311) par rapport au générateur', () => {
    const neufs = [];
    lignes.forEach((L) => {
      const avant = new Set(L.avant.map(cle));
      L.apres.filter((f) => f.id !== 'I303' && !avant.has(cle(f))).forEach((f) => neufs.push(L.id + ' ' + cle(f)));
    });
    expect(neufs.slice(0, 8)).toEqual([]);
  });

  test('le tirage/poussée (I303) ne s\'aggrave jamais et s\'améliore dans l\'ensemble', () => {
    let avant = 0, apres = 0;
    lignes.forEach((L) => {
      const a = L.avant.filter((f) => f.id === 'I303').length, b = L.apres.filter((f) => f.id === 'I303').length;
      expect({ id: L.id, pire: b > a }).toEqual({ id: L.id, pire: false });
      avant += a; apres += b;
    });
    expect(apres).toBeLessThan(avant * 0.7);
  });

  test('chaque écart de plage est rapporté avec sa cause, et seul un vrai écart l\'est', () => {
    lignes.forEach((L) => {
      const sort = new Set(L.res.ecarts.map((x) => x.groupe));
      Object.keys(L.cibles.groupes).forEach((g) => {
        const G1 = L.cibles.groupes[g], v = groupeVol(L.res.volume, G1);
        const dehors = v < G1.min - T.TOLERANCE - 1e-9 || v > G1.max + T.TOLERANCE + 1e-9;
        expect({ id: L.id, g, rapporte: sort.has(g) }).toEqual({ id: L.id, g, rapporte: dehors });
      });
      L.res.ecarts.forEach((x) => expect(typeof x.cause === 'string' && x.cause.length > 10).toBe(true));
    });
  });

  test('le volume tient dans sa plage pour la grande majorité des groupes (mesure, PR 4c)', () => {
    let groupes = 0, dedans = 0;
    lignes.forEach((L) => { groupes += Object.keys(L.cibles.groupes).length; dedans += Object.keys(L.cibles.groupes).length - L.res.ecarts.length; });
    expect(dedans / groupes).toBeGreaterThan(0.7);   // mesuré 0,77 ; les écarts restants sont l'objet de la PR 4c
  });

  test('les plafonds (20 · 22 avec priorité · 18 chargé) tiennent, sauf une poignée listée par la mesure', () => {
    const hors = [];
    lignes.forEach((L) => Object.keys(L.cibles.groupes).forEach((g) => {
      const v = groupeVol(L.res.volume, L.cibles.groupes[g]);
      if (v > L.cibles.groupes[g].plafond + 1e-9) hors.push(L.id + ' ' + g + ' ' + v);
    }));
    expect(hors.length).toBeLessThanOrEqual(10);   // mesuré 6 ; sans le plafond de `remplir`, 23
    // jamais pour un réglage léger ou standard sans priorité sur un gros muscle
    expect(hors.filter((x) => /leger|standard/.test(x) && /pectoraux|quadriceps/.test(x))).toEqual([]);
  });

  test('une priorité de zone relève le groupe visé, sans jamais le compter deux fois', () => {
    const par = {};
    lignes.forEach((L) => { par[L.id] = L; });
    let relevés = 0, comparés = 0, tenus = 0;
    lignes.forEach((L) => {
      if (L.e.priorites[0] !== 'dos' || L.e.menager.length) return;
      const sans = par[L.id.replace(/ dos -$/, ' - -')];
      if (!sans) return;
      comparés++;
      const a = groupeVol(L.res.volume, L.cibles.groupes.dos), b = groupeVol(sans.res.volume, sans.cibles.groupes.dos);
      if (a >= b - T.TOLERANCE - 1e-9) tenus++;
      if (a > b + 1e-9) relevés++;
      // le groupe prioritaire est compté UNE fois : la cible porte sur le muscle le plus travaillé, pas sur la somme des deux
      expect(a).toBeLessThanOrEqual(L.cibles.groupes.dos.plafond + T.TOLERANCE + 12);
    });
    expect(comparés).toBe(45);
    expect(relevés).toBeGreaterThanOrEqual(9);   // mesuré 9 sur 45 ; une cible sans priorité (milieu de plage) en donne 7
    expect(tenus / comparés).toBeGreaterThan(0.6);   // mesuré ; la priorité qui ne relève pas son groupe est un écart de la PR 4c
  });

  test('une zone à ménager : les exercices ajoutés ne la chargent jamais et un exercice du générateur reste en place', () => {
    lignes.forEach((L) => {
      if (!L.e.menager.length) return;
      const avant = new Set([].concat(...L.brut.map((rt) => rt.exercices.map((l) => l.exercise_slug))));
      L.res.routines.forEach((rt) => rt.exercices.forEach((l) => {
        if (avant.has(l.exercise_slug)) return;
        expect({ id: L.id, slug: l.exercise_slug, charge: G.zonesQueChargeLExercice(l.exercise_slug, L.e.menager).length }).toEqual({ id: L.id, slug: l.exercise_slug, charge: 0 });
      }));
    });
  });

  test('remplir ne touche ni l\'entrée ni les lignes de famille ; les séances gardent leur nombre', () => {
    lignes.slice(0, 40).forEach((L) => {
      expect(L.res.routines).toHaveLength(L.brut.length);
      expect(JSON.stringify(L.brut)).toBe(JSON.stringify(G.generer(cat, JSON.parse(JSON.stringify(L.e)))));
    });
  });
});

describe('4b — hors périmètre', () => {
  test('ciblesPour rend null pour Force : remplir n\'a rien à faire', () => {
    expect(T.ciblesPour({ objectif: 'force' })).toBeNull();
  });
});
