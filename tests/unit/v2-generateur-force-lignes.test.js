/** @jest-environment node */
//
// 193-2 (commit 2) — LA LIGNE PORTE SES RECULS ET SA ZONE jusqu'à la routine, et les places liées (la même barre, deux zones) se
// remplacent ENSEMBLE. Jamais deux lignes d'une même barre qui se séparent en silence.
const fs = require('fs');
const path = require('path');

const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-193-2-programmes-force.json'), 'utf8'));
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
const R = require('../../v2/js/routines.js');
const G = require('../../v2/js/generateur.js');

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  Object.keys(F.catalogue_ajouts).forEach((slug) => {
    const [equipement, primaires, secondaires, mouvement] = F.catalogue_ajouts[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice(), mouvement };
  });
  return c;
};
const clone = (o) => JSON.parse(JSON.stringify(o));
const BASE = { materiel: 'salle_complete', anciennete: '3_a_5_ans', phase: 'maintien', priorites: [], ecartes: [], faits: {} };
const entree = (o) => Object.assign(clone(BASE), o);
const SQUAT = 'squat_barre';

describe('routineDeduite : reculs et zone', () => {
  const deduite = (exercices) => ({ nom: 'Séance', exercices });

  test('une grosse série et ses reculs : 1 série de travail puis N séries `recul`, aux reps du recul', () => {
    const r = R.routineDeduite(deduite([{ exercise_slug: SQUAT, series: 1, reps: 4, reculs: 3, reps_recul: 6 }]), { exercices: [] });
    const s = r.exercices[0].series;
    expect(s.map((x) => x.type_serie)).toEqual(['travail', 'recul', 'recul', 'recul']);
    expect(s.map((x) => x.reps_visees)).toEqual([4, 6, 6, 6]);
  });

  test('la zone du jour part sur la ligne de l’exercice ; sans zone, la clé n’existe pas', () => {
    const avec = R.routineDeduite(deduite([{ exercise_slug: SQUAT, series: 5, reps: 4, zone: 'lourd' }]), { exercices: [] });
    expect(avec.exercices[0].zone).toBe('lourd');
    const sans = R.routineDeduite(deduite([{ exercise_slug: SQUAT, series: 5, reps: 4 }]), { exercices: [] });
    expect('zone' in sans.exercices[0]).toBe(false);
  });

  test('la charge de départ ne va jamais sur un recul', () => {
    const r = R.routineDeduite(deduite([{ exercise_slug: SQUAT, series: 1, reps: 4, reculs: 2, reps_recul: 6, charge_cible_kg: 100 }]),
      { exercices: [] });
    expect(r.exercices[0].series.map((x) => x.charge_cible_kg || null)).toEqual([100, null, null]);
  });

  test('sans reculs ni zone, la structure est celle d’avant', () => {
    const r = R.routineDeduite(deduite([{ exercise_slug: SQUAT, series: 3, reps: 8 }]), { exercices: [] });
    expect(r.exercices[0].series.map((x) => x.type_serie)).toEqual(['travail', 'travail', 'travail']);
    expect('zone' in r.exercices[0]).toBe(false);
  });
});

describe('les places liées se remplacent ensemble', () => {
  const cat = catalogue();
  const e = entree({ objectif: 'force', jours: 4 });
  const prog = () => G.generer(cat, clone(e));
  // 266 : en Force, la 2e exposition du squat est sa version à pause — la barre et sa pause se comptent ensemble, la barre d'abord (le lourd).
  const PAUSES = { squat_barre: 'squat_avec_pause_barre', developpe_couche_barre: 'developpe_couche_avec_pause' };
  const places = (rs, slug) => {
    const o = [];
    rs.forEach((rt, i) => rt.exercices.forEach((x, k) => { if (x.exercise_slug === slug || x.exercise_slug === PAUSES[slug]) o.push([i, k]); }));
    return o.sort((a, b) => Number(!!rs[a[0]].exercices[a[1]].lourd ? 0 : 1) - Number(!!rs[b[0]].exercices[b[1]].lourd ? 0 : 1));
  };

  test('lieesDe : une barre à deux zones donne deux places ; une ligne sans lien, elle seule', () => {
    const rs = prog();
    const p = places(rs, SQUAT);
    expect(p.length).toBe(2);
    expect(G.lieesDe(rs, p[0][0], p[0][1]).length).toBe(2);              // depuis la barre : sa pause est liée aussi (266)
    expect(G.lieesDe(rs, p[1][0], p[1][1])).toEqual([[p[1][0], p[1][1]]]);   // depuis la pause : elle seule (266)
    const seule = rs.map((rt, i) => rt.exercices.map((x, k) => (!x.lien ? [i, k] : null)).filter(Boolean)).filter((l) => l.length)[0][0];
    expect(G.lieesDe(rs, seule[0], seule[1])).toEqual([seule]);
  });

  test('remplacePar : les deux places du squat prennent le même remplaçant, chacune garde sa zone', () => {
    const rs = prog();
    const p = places(rs, SQUAT);
    const zones = p.map(([i, k]) => rs[i].exercices[k].zone);
    expect(new Set(zones).size).toBe(2);
    const neuf = G.remplacePar(cat, rs, e, p[0][0], p[0][1], 'presse_a_cuisses');
    expect(places(neuf, SQUAT)).toEqual([]);
    const q = places(neuf, 'presse_a_cuisses');
    expect(q.length).toBe(2);
    expect(q.map(([i, k]) => neuf[i].exercices[k].zone).sort()).toEqual(zones.slice().sort());
    expect(rs.length).toBe(neuf.length);
  });

  test('remplacer la barre remplace aussi sa pause ; remplacer la pause (266) ne change qu’elle : la barre reste', () => {
    const rs = prog();
    const p = places(rs, SQUAT);                                         // [la barre (lourd), sa pause]
    expect(places(G.remplacePar(cat, rs, e, p[0][0], p[0][1], 'presse_a_cuisses'), 'presse_a_cuisses').length).toBe(2);
    const neuf = G.remplacePar(cat, rs, e, p[1][0], p[1][1], 'presse_a_cuisses');
    expect(places(neuf, 'presse_a_cuisses').length).toBe(1);
    expect(neuf[p[0][0]].exercices[p[0][1]].exercise_slug).toBe(SQUAT);
  });

  test('neVeuxPas : les deux places changent ensemble, avec le même remplaçant, et l’écarté est écarté', () => {
    const rs = prog();
    const p = places(rs, SQUAT);
    const res = G.neVeuxPas(cat, rs, e, p[0][0], p[0][1]);
    expect(res.ecartes).toContain(SQUAT);
    expect(places(res.routines, SQUAT)).toEqual([]);
    const nouveaux = p.map(([i, k]) => res.routines[i].exercices[k].exercise_slug);
    expect(nouveaux[0]).toBe(nouveaux[1]);
    expect(nouveaux[0]).not.toBe(SQUAT);
  });

  test('rien n’est modifié en place', () => {
    const rs = prog();
    const avant = JSON.stringify(rs);
    const p = places(rs, SQUAT);
    G.remplacePar(cat, rs, e, p[0][0], p[0][1], 'presse_a_cuisses');
    G.neVeuxPas(cat, rs, e, p[0][0], p[0][1]);
    expect(JSON.stringify(rs)).toBe(avant);
  });

  test('un remplaçant garde la zone de sa place sur ses DEUX places liées (18/12/2026 : plus de zone à ménager qui la change)', () => {
    const rs = G.generer(cat, clone(e));
    const p = places(rs, SQUAT);
    expect(p.length).toBe(2);
    const zonesAvant = p.map(([i, k]) => rs[i].exercices[k].zone);
    expect(zonesAvant).toContain('lourd');
    const neuf = G.remplacePar(cat, rs, e, p[0][0], p[0][1], 'souleve_de_terre_roumain_barre');
    const q = places(neuf, 'souleve_de_terre_roumain_barre').filter(([i, k]) => neuf[i].exercices[k].lien);
    expect(q.length).toBe(2);
    expect(q.map(([i, k]) => neuf[i].exercices[k].zone)).toEqual(zonesAvant);
    q.forEach(([i, k]) => expect(neuf[i].exercices[k]).not.toHaveProperty('menage'));
  });
});

describe('193-2 (commit 4) — l’aperçu dit le programme de famille', () => {
  const cat = catalogue();
  const nommer = (s) => s;
  const dit = (objectif, jours, o) => {
    const e = entree(Object.assign({ objectif, jours }, o || {}));
    const rs = G.generer(cat, clone(e));
    return { e, rs, p: G.phrasesDeLApercu(rs, e, nommer, rs.length) };
  };

  test('Force 4 jours : combien de fois chaque barre, la zone de chaque jour, la semaine allégée, la fréquence', () => {
    const { p } = dit('force', 4);
    expect(p.famille).toEqual([
      'Dans la semaine : squat 2 fois, couché 3 fois, soulevé 1 fois lourd.',
      'Chaque jour a sa zone : la même barre passe de Lourd à Mix ou à Hypertrophie.',
      'Ta deuxième séance de squat et de couché se fait avec une pause\u00a0: marque un temps d’arrêt en bas. Même mouvement, plus de contrôle au point le plus dur\u00a0; retire-la si tu préfères la barre.',
      'Une décharge toutes les 5 semaines\u00a0: moins de séries, des barres un peu plus légères.',
      'Même volume à tous les niveaux\u00a0: le coach l\u2019ajuste ensuite.']);
  });

  test('Les deux 4 jours : la zone du jour est dite, aucun recul d’office (18/12/2026)', () => {
    const { p } = dit('les_deux', 4);
    expect(p.famille[0]).toBe('Dans la semaine : squat 2 fois, couché 2 fois, soulevé 1 fois lourd.');
    expect(p.famille[1]).toMatch(/Chaque jour a sa zone/);
    expect(p.famille.join(' ')).not.toMatch(/reculs/);
  });

  test('Les deux 2 jours : chaque barre une fois, et l’en-tête le dit', () => {
    const { p } = dit('les_deux', 2);
    expect(p.famille[0]).toBe('Dans la semaine : squat 1 fois, couché 1 fois, soulevé 1 fois lourd.');
    expect(p.famille).toContain('Avec 2 séances, chaque barre passe une fois.');
    expect(p.famille.join(' ')).not.toMatch(/Fréquence/);
  });

  test('Muscle, Forme, débutant, maison sans barre : aucune phrase de famille', () => {
    expect(dit('muscle', 4).p.famille).toEqual([]);
    expect(dit('forme', 3).p.famille).toEqual([]);
    expect(dit('force', 3, { anciennete: 'moins_1_an' }).p.famille).toEqual([]);
    expect(dit('les_deux', 3, { materiel: 'maison_minimal' }).p.famille).toEqual([]);
  });

  test('les phrases ne sont pas plus faibles qu’un fait : pas d’ordre, pas de « palier », pas de « bravo »', () => {
    ['force', 'les_deux'].forEach((o) => [2, 3, 4, 5, 6].forEach((j) => {
      dit(o, j).p.famille.forEach((t) => expect(t).not.toMatch(/palier|bravo|il faut|tu dois|assidu|la science|les études/i));
    }));
  });

  test('mentionsDeLigne : la zone du jour avec ses reps, avant le reste ; une place sans zone n’en dit rien', () => {
    const { e, rs } = dit('les_deux', 4);
    const lourde = rs[0].exercices.find((x) => x.zone === 'lourd');
    expect(G.mentionsDeLigne(lourde, e)).toEqual(['zone Lourd (3-5)']);
    const hyper = rs[0].exercices.find((x) => x.zone === 'hypertrophie');
    expect(G.mentionsDeLigne(hyper, e)).toEqual(['zone Hypertrophie (9-12)']);
    const libre = rs[0].exercices.find((x) => !x.zone);
    expect(G.mentionsDeLigne(libre, e).join(' ')).not.toMatch(/zone/);
  });

  test('pourquoi : les reculs comptent dans les séries d’une zone du radar', () => {
    const { rs } = dit('les_deux', 4);
    // Bas A : squat 1 + 2 reculs (quadriceps 3), roumain 3 + leg curl 3 (fessiers et ischios 6), mollets 3 — les huit groupes (17/12/2026)
    expect(G.pourquoi(cat, rs[1])).toBe('Fessiers et ischios 6 · Quadriceps 3 · Mollets 3 séries');
  });
});

describe('28/11/2026 — une place lourde prend une barre, même devant l’historique (L343)', () => {
  const cat = catalogue();
  const lourdes = (rs) => rs.reduce((a, rt) => a.concat(rt.exercices.filter((x) => x.lourd)), []);
  test('« hack squat 12 séances, squat à la barre 2 » : la grosse place du squat reste à la barre', () => {
    const e = entree({ objectif: 'force', jours: 4, faits: { hack_squat_machine: 12, squat_barre: 2 } });
    const rs = G.generer(cat, clone(e));
    const sq = lourdes(rs).filter((x) => x.motif === 'squat');
    expect(sq.length).toBeGreaterThan(0);
    sq.forEach((x) => { expect(x.exercise_slug).toBe(SQUAT); expect(x.zone).toBe('lourd'); });
    lourdes(rs).forEach((x) => expect(cat[x.exercise_slug].equipement).toBe('barre'));
  });
  test('sans barre disponible (écartée), la place se replie comme avant : aucune place ne disparaît', () => {
    const e = entree({ objectif: 'force', jours: 4, faits: { hack_squat_machine: 12 }, ecartes: [SQUAT] });
    const rs = G.generer(cat, clone(e));
    expect(rs.some((rt) => rt.exercices.some((x) => x.motif === 'squat' && x.exercise_slug !== SQUAT))).toBe(true);
  });
});
