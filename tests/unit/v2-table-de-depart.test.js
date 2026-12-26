/** @jest-environment node */
//
// LA TABLE DE DÉPART AU POIDS DU CORPS (validée par Aurélien le 26/12/2026) et les remplaçants. Detail : specs/deltas/2026-12-26-table-de-depart-au-poids-du-corps.md.
process.env.TZ = 'Europe/Paris';
const fiches = require('./fixtures/catalogue-fiches-2026-12-11.json');
const extrait = require('./fixtures/catalogue-reel-extrait.json');

let M, P, G, C, cat;
beforeAll(() => {
  ['modele', 'semaine', 'periode', 'bilan', 'profil', 'poids', 'palier', 'moteur', 'seance', 'reco', 'routines', 'equilibres'].forEach((m) => require(`../../v2/js/${m}.js`));
  M = global.THModele; P = global.THProfil;
  G = require('../../v2/js/generateur.js');
  C = require('../../v2/js/construction-par-cibles.js');
  const parSlug = (l) => Object.fromEntries((Array.isArray(l) ? l : Object.values(l)).map((x) => [x.slug, x]));
  const reels = parSlug(extrait);
  cat = {};
  Object.values(parSlug(fiches)).forEach((f) => { cat[f.slug] = Object.assign({ muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] }, f, reels[f.slug], f.mouvement ? { mouvement: f.mouvement } : null); });   // le mouvement : la fiche, l'extrait est plus vieux
});
const entree = (o) => Object.assign({ jours: 3, objectif: 'muscle', anciennete: '3_a_5_ans', materiel: 'poids_du_corps', priorites: [], ecartes: [], faits: {} }, o);
const seances = (e) => G.generer(cat, e).map((rt) => rt.exercices.map((l) => l.exercise_slug));
const slugs = (e) => [].concat(...seances(e));
// La version que cette personne reçoit à une place, pour l'exercice que le coach a choisi.
const version = (slug, motif, o, ecartes, session) => {
  const e = entree(o);
  return G.departDeLaPersonne(cat, e).version(slug, motif, () => true, ecartes || [], session || {});
};
const DEBUTANT = { anciennete: 'moins_1_an' }, dit = (pompes) => ({ depart_calisthenie: { pompes } });

test('les exercices de la table existent au catalogue', () => {
  ['pompes_inclinees', 'pompes_genoux', 'pompes', 'pompes_declinees', 'pompes_pike', 'developpe_epaules_elastique', 'squat_poids_du_corps', 'split_squat_bulgare_poids_du_corps', 'planche_laterale', 'hip_thrust_poids_corps', 'pont_fessier']
    .forEach((s) => expect([s, !!cat[s]]).toEqual([s, true]));
});
describe('la version, geste par geste', () => {
  const quatre = (o) => [version('pompes', 'couche', o), version('pompes_declinees', 'incline', o), version('pompes_pike', 'militaire', o), version('squat_poids_du_corps', 'squat', o)];
  test('moins d’un an, sans réponse : le bas', () => expect(quatre(DEBUTANT)).toEqual(['pompes_inclinees', 'pompes_genoux', 'developpe_epaules_elastique', 'squat_poids_du_corps']));
  test('les autres, sans réponse : le milieu', () => expect(quatre({})).toEqual(['pompes', 'pompes_declinees', 'pompes_pike', 'split_squat_bulgare_poids_du_corps']));
  test('30 pompes : le haut ; la place de l’incliné ne redonne pas la même', () => expect(quatre(dit(30)).slice(0, 2)).toEqual(['pompes_declinees', 'pompes']));
  test.each([[7, 'pompes_inclinees'], [8, 'pompes'], [29, 'pompes'], [30, 'pompes_declinees']])('%s pompes : %s', (n, att) => {
    expect(version('pompes', 'couche', dit(n))).toBe(att);
    expect(version('pompes', 'couche', Object.assign({}, DEBUTANT, dit(n)))).toBe(att);   // la réponse passe avant l'ancienneté
  });
  test('la place décide, pas le nom choisi par le coach', () => expect(version('pompes_declinees', 'couche', dit(30))).toBe('pompes_declinees'));
  test('le squat d’une place de leg extension ou de presse reste un squat', () => ['presse', 'quad_iso', 'forme_jambes'].forEach((m) => expect(version('squat_poids_du_corps', m, {})).toBe('squat_poids_du_corps')));
  test('déjà fait : la marche la plus haute déjà faite passe avant tout', () => {
    expect(version('pompes', 'couche', Object.assign({ faits: { pompes_declinees: 10 } }, DEBUTANT))).toBe('pompes_declinees');
    expect(version('pompes', 'couche', { faits: { pompes: 3, pompes_declinees: 1 } })).toBe('pompes');   // l'exercice choisi, déjà fait, ne bouge pas
  });
  test('un essai raté d’une marche haute ne décide pas du départ', () => {
    const rate = { faits: { pompes_une_main: 1 } };
    expect(version('pompes', 'couche', Object.assign({ marches_tenues: {} }, DEBUTANT, rate))).toBe('pompes_inclinees');
    expect(version('pompes', 'couche', Object.assign({ marches_tenues: { pompes_declinees: 2 } }, DEBUTANT, rate))).toBe('pompes_declinees');
  });
  test('65 ans et plus : jamais la tête en bas ni la bulgare d’office ; déjà faites, elles restent', () => {
    const o = { plus65: true };
    expect(version('pompes_pike', 'militaire', o)).toBe('developpe_epaules_elastique');
    expect(version('squat_poids_du_corps', 'squat', o)).toBe('fente_arriere');
    expect(version('pompes_pike', 'militaire', { plus65: true, faits: { pompes_pike: 4 } })).toBe('pompes_pike');
  });
  test('écartée ou déjà dans la séance : la suivante de la même ligne', () => {
    expect(version('pompes', 'couche', DEBUTANT, ['pompes_inclinees'])).toBe('pompes_genoux');
    expect(version('pompes', 'couche', DEBUTANT, [], { pompes_inclinees: true })).toBe('pompes_genoux');
  });
});
describe('les programmes', () => {
  const partout = (f) => ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => ['salle_complete', 'salle_basique', 'maison_equipee', 'maison_minimal', 'poids_du_corps'].forEach((materiel) =>
    ['moins_1_an', '3_a_5_ans'].forEach((anciennete) => [false, true].forEach((plus65) => [2, 3, 4, 5].forEach((jours) => f(entree({ objectif, materiel, anciennete, plus65, jours })))))));
  test('jamais deux fois le même exercice dans une séance, jamais une séance vide', () => partout((e) => seances(e).forEach((s) => {
    expect(s.length).toBeGreaterThan(0);
    expect([e.objectif, e.materiel, e.jours, s.length]).toEqual([e.objectif, e.materiel, e.jours, new Set(s).size]);
  })));
  test('Forme : la planche sur le côté, jamais le gainage RKC ; le RKC d’une routine garde son motif', () => {
    partout((e) => { if (e.objectif === 'forme') expect(slugs(e)).not.toContain('gainage_rkc'); });
    expect(slugs(entree({ objectif: 'forme' }))).toContain('planche_laterale');
    expect(G.habiller(cat, { exercise_slug: 'gainage_rkc', series: 3, reps: 30 }, {}).motif).toBe('forme_gainage');
  });
  test('la salle : pas d’élastique quand une charge fait le même mouvement', () => {
    const e = entree({ materiel: 'salle_complete' }), c = G.departDeLaPersonne(cat, e).candidats(['elevation_laterale_haltere', 'elevation_laterale_elastique']);
    expect(c).toEqual(['elevation_laterale_haltere']);
    expect(G.departDeLaPersonne(cat, entree({})).candidats(['elevation_laterale_haltere', 'elevation_laterale_elastique'])).toHaveLength(2);
    expect(G.departDeLaPersonne(cat, entree({ materiel: 'salle_complete', faits: { elevation_laterale_elastique: 2 } })).candidats(['elevation_laterale_haltere', 'elevation_laterale_elastique'])).toHaveLength(2);
  });
  test('« Je n’en veux pas » jusqu’à la dernière charge : l’élastique prend la place, elle ne disparaît pas', () => {
    const charges = Object.keys(cat).filter((s) => /^elevation_laterale/.test(s) && cat[s].equipement !== 'elastique');
    expect(slugs(entree({ materiel: 'salle_complete', jours: 5, ecartes: charges }))).toContain('elevation_laterale_elastique');
    expect(slugs(entree({ materiel: 'salle_complete', jours: 5 }))).not.toContain('elevation_laterale_elastique');
  });
  test('en salle, des pompes déjà faites ne prennent pas la place de l’incliné chargé', () => {
    const s = slugs(entree({ materiel: 'salle_complete', jours: 5, faits: { pompes: 8 } }));
    expect(s.some((x) => /incline/.test(x) && !/pompes/.test(x))).toBe(true);
  });
  test('le motif d’une version suit sa place', () => {
    const routines = [{ nom: 'A', exercices: [{ exercise_slug: 'pompes_declinees', motif: 'incline', role: 'B', series: 3, reps: 10 }] }];
    expect(G.remplacePar(cat, routines, entree({}), 0, 0, 'pompes_genoux')[0].exercices[0].motif).toBe('incline');
    expect(G.habiller(cat, { exercise_slug: 'developpe_epaules_elastique', series: 3, reps: 12 }, {}).motif).toBe('militaire');
  });
});
describe('Calisthénie : avec une aide', () => {
  const d = (x, o) => G.departDeCalisthenie(x, o);
  test('l’aide faisable, sinon l’élastique ; les deux écartés : la descente ; déjà faite : la descente reste', () => {
    expect(d({}, { ok: (s) => s !== 'traction_assistee' }).tractions[0]).toBe('tractions_elastique');
    expect(d({}, { ecartes: ['traction_assistee', 'tractions_elastique'] }).tractions[0]).toBe('traction_negative');
    expect(d({}, { faits: { traction_negative: 3 } }).tractions[0]).toBe('traction_negative');
  });
  test('65 ans et plus, les deux aides écartées : aucune descente, le rowing inversé reste', () => {
    expect(d({ tractions: 0 }, { qui: { plus65: true }, ecartes: ['traction_assistee', 'tractions_elastique'] }).tractions).toEqual(['rowing_inverse']);
  });
  test('des pompes supposées n’ouvrent pas les piquées ; dites, elles les ouvrent', () => {
    const e = (x) => entree(Object.assign({ objectif: 'calisthenie', materiel: 'poids_du_corps', barre_traction: false, jours: 5 }, x));
    expect(slugs(e({}))).not.toContain('pompes_pike');
    expect(slugs(e(dit(20)))).toContain('pompes_pike');
  });
});
describe('la version plus facile, en descendant', () => {
  const plus65 = { plus65: true, habiletes: true };
  const facile = (slug, qui) => { const v = M.versionPlusFacile(cat, slug, { qui, sansEchelle: true }); return v && v.slug; };
  test('ce que l’exercice a déjà ne compte plus contre la version plus facile', () => {
    expect(facile('pompes_equilibre_mur', plus65)).toBe('pompes_pike_surelevees');
    expect(facile('pistol_squat', plus65)).toBe('split_squat_bulgare_poids_du_corps');
  });
  test('mais monter reste strict : des piquées ne mènent pas à l’équilibre, ni le soulevé une jambe au nordique', () => {
    ['pompes_pike', 'pompes_pike_surelevees', 'souleve_de_terre_une_jambe'].forEach((s) => expect([s, M.marcheSuivante(cat, s, { objectif: 'calisthenie', qui: plus65 })]).toEqual([s, null]));
    expect(M.marcheSuivante(cat, 'pompes_pike', { objectif: 'calisthenie', qui: { habiletes: true } })).not.toBeNull();
  });
  test('hip thrust à 0 rep : deux jambes, puis le pont ; le soulevé de terre n’y gagne rien', () => {
    expect(facile('hip_thrust_une_jambe_poids_corps', {})).toBe('hip_thrust_poids_corps');
    expect(facile('souleve_de_terre_barre', {})).toBeNull();
  });
  test('le nordique n’est pas une « négative » : ses reps ne se bornent pas', () => expect(M.estUneNegative('leg_curl_nordique')).toBe(false));
});
describe('« Remplacer »', () => {
  test('hors d’une salle, pas de barres parallèles, sauf dips dits ou déjà faits', () => {
    expect(P.sansBarresParalleles('poids_du_corps', null, [])).toBe(true);
    expect(P.sansBarresParalleles('poids_du_corps', { dips: 5 }, [])).toBe(false);
    expect(P.sansBarresParalleles('poids_du_corps', { dips: 0 }, [cat.pompes, undefined])).toBe(true);
    expect(P.sansBarresParalleles('poids_du_corps', null, [cat.dips_torse])).toBe(false);
    ['salle_complete', 'salle_basique', null].forEach((m) => expect(P.sansBarresParalleles(m, null, [])).toBe(false));
  });
  test('l’appareil pris : ce qui se fait sur la même barre ou les mêmes barres parallèles passe après', () => {
    const rang = (de, vers, pris) => G.rangDuRemplacant(cat, de, { objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans' }, pris)(vers);
    expect(rang('dips_torse', 'dips_torse_lestes', true)).toBeGreaterThan(rang('dips_torse', 'dips_torse_assiste', true));
    expect(rang('tractions_leste', 'tractions', true)).toBeGreaterThan(rang('tractions_leste', 'tirage_poitrine_poulie', true));
    expect(rang('dips_torse', 'dips_torse_lestes', false)).toBeLessThan(rang('dips_torse', 'dips_torse_lestes', true));
  });
});
