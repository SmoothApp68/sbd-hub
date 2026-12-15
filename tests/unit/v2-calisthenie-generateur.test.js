/** @jest-environment node */
// 195-3 — LE GÉNÉRATEUR « CALISTHÉNIE », SES INVARIANTS (I100 à I104) ET « AU MAX, EN GARDANT 1 ».
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/semaine.js');
const G = require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/palier.js');
const R = require('../../v2/js/routines.js');
const S = require('../../v2/js/seance.js');

const f = (slug, echelle, rang, o) => Object.assign({ slug, nom: slug, echelle, echelle_rang: rang, mesure: 'reps', charge: 'aucune', nature: 'force',
  equipement: 'aucun', muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] }, o || {});
const CAT = {};
[
  f('traction_negative', 'tractions', 2), f('tractions', 'tractions', 3), f('tractions_leste', 'tractions', 4, { charge: 'ajoutee' }),
  f('dips_negatif', 'dips_torse', 2), f('dips_torse', 'dips_torse', 3), f('dips_torse_lestes', 'dips_torse', 4, { charge: 'ajoutee' }),
  f('pompes_inclinees', 'pompes', 1), f('pompes_genoux', 'pompes', 1), f('pompes', 'pompes', 3), f('pompes_declinees', 'pompes', 4),
  f('squat_poids_du_corps', 'squat_poids_du_corps', 1), f('split_squat_bulgare_poids_du_corps', 'squat_poids_du_corps', 2),
  f('pistol_squat', 'squat_poids_du_corps', 3, { nature: 'habilete' }),
  f('pont_fessier', 'pont_fessier', 1), f('pont_fessier_une_jambe', 'pont_fessier', 2),
  f('rowing_inverse', 'rowing_inverse', 1), f('rowing_inverse_pieds_sureleves', 'rowing_inverse', 2),
  f('front_lever_groupe', 'front_lever', 1, { mesure: 'temps', echelle_seuil_s: 15 }), f('front_lever', 'front_lever', 5, { mesure: 'temps' })
].forEach((x) => { CAT[x.slug] = x; });

const entree = (o) => Object.assign({ jours: 3, objectif: 'calisthenie', phase: 'maintien', materiel: 'poids_du_corps', barre_traction: true,
  anciennete: '1_a_3_ans', priorites: [], menager: [], ecartes: [], faits: {}, depart_calisthenie: null }, o || {});
const slugs = (rt) => rt.exercices.map((l) => l.exercise_slug);

describe('195-3 — corps entier, supersets, figure en premier', () => {
  const rts = G.generer(CAT, entree({ depart_calisthenie: { tractions: 3, pompes: 18, dips: 0, pistol: false } }));
  test('trois séances, trois supersets chacune (tirage+jambes, poussée+charnière, tirage+poussée)', () => {
    expect(rts).toHaveLength(3);
    rts.forEach((rt) => {
      const groupes = {};
      rt.exercices.forEach((l) => { if (l.groupe_superset) (groupes[l.groupe_superset] = groupes[l.groupe_superset] || []).push(l); });
      expect(Object.keys(groupes)).toHaveLength(3);
      Object.keys(groupes).forEach((g) => expect(groupes[g]).toHaveLength(2));
    });
  });
  test('la figure est la première ligne de sa séance, jamais deux séances de suite (I101)', () => {
    const avec = (r) => r.map((rt) => slugs(rt).indexOf('front_lever_groupe') >= 0);
    expect(avec(rts)).toEqual([true, false, true]);
    rts.forEach((rt) => { if (avec([rt])[0]) expect(rt.exercices[0].exercise_slug).toBe('front_lever_groupe'); });
    expect(avec(G.generer(CAT, entree({ jours: 4 })))).toEqual([true, false, true, false]);
    expect(avec(G.generer(CAT, entree({ jours: 2 })))).toEqual([true, false]);
    [2, 3, 4, 6].forEach((j) => expect(G.verifierCalisthenie({ catalogue: CAT }, G.generer(CAT, entree({ jours: j })))).toEqual([]));
  });
  test('I101 voit deux séances de suite avec une figure', () => {
    const r = G.generer(CAT, entree({ jours: 4 }));
    r[1].exercices.unshift(Object.assign({}, r[0].exercices[0]));
    expect(G.verifierCalisthenie({ catalogue: CAT }, r).join()).toMatch(/I101 deux séances de suite/);
  });
  test('les marches de départ viennent des quatre chiffres', () => {
    const s = slugs(rts[0]);
    ['tractions', 'pompes', 'dips_negatif', 'split_squat_bulgare_poids_du_corps', 'pont_fessier', 'rowing_inverse'].forEach((x) => expect(s).toContain(x));
    expect(s).toContain('traction_negative');   // « tractions 3 × 3-5 plus des négatives »
  });
  test('la marche faite l\'emporte sur le départ', () => {
    const r = G.generer(CAT, entree({ faits: { pistol_squat: 4, pont_fessier_une_jambe: 2 } }));
    expect(slugs(r[0])).toEqual(expect.arrayContaining(['pistol_squat', 'pont_fessier_une_jambe']));
  });
  test('2 à 6 séances (5 et 6 : 14/12/2026), jamais plus ; 4 au plus sans accès', () => {
    expect(G.generer(CAT, entree({ jours: 2 }))).toHaveLength(2);
    expect(G.generer(CAT, entree({ jours: 6 }))).toHaveLength(6);
    expect(G.generer(CAT, entree({ jours: 7 }))).toHaveLength(6);
    expect(G.generer(CAT, entree({ jours: 4 }))).toHaveLength(4);
  });
});

describe('195-3 — sans barre de traction, kiné', () => {
  test('sans barre : ni tractions ni rowing inversé ni figure suspendue, et la phrase du coach', () => {
    const catalogue = Object.assign({}, CAT, { front_lever_groupe: f('front_lever_groupe', 'front_lever', 1, { mesure: 'temps' }) });
    const r = G.generer(catalogue, entree({ barre_traction: false }));
    const s = r.reduce((a, rt) => a.concat(slugs(rt)), []);
    ['tractions', 'traction_negative', 'rowing_inverse', 'front_lever_groupe'].forEach((x) => expect(s).not.toContain(x));
    expect(G.avertissementsCalisthenie(entree({ barre_traction: false }))).toEqual(['Pour progresser en tirage, il te faut une barre ou des anneaux.']);
    expect(G.avertissementsCalisthenie(entree({ barre_traction: true }))).toEqual([]);
    expect(G.avertissementsCalisthenie(entree({ objectif: 'force', barre_traction: false }))).toEqual([]);
    expect(G.verifierCalisthenie({ catalogue, barre_traction: false }, r)).toEqual([]);
  });
  test('zone coude ou épaule : aucune figure', () => {
    ['coude', 'epaule'].forEach((z) => {
      const r = G.generer(CAT, entree({ menager: [z] }));
      r.forEach((rt) => expect(slugs(rt)).not.toContain('front_lever_groupe'));
      expect(G.verifierCalisthenie({ catalogue: CAT, menager: [z] }, r)).toEqual([]);
    });
    expect(G.generer(CAT, entree({ menager: ['genou'] }))[0].exercices[0].exercise_slug).toBe('front_lever_groupe');
  });
  test('le contrôle voit une figure avec une zone à ménager, quatre figures, une barre absente', () => {
    const r = G.generer(CAT, entree());
    expect(G.verifierCalisthenie({ catalogue: CAT, menager: ['coude'] }, r).join()).toMatch(/I102/);
    const quatre = r.concat(G.generer(CAT, entree({ jours: 2 })));
    expect(G.verifierCalisthenie({ catalogue: CAT }, quatre).join()).toMatch(/I101/);
    expect(G.verifierCalisthenie({ catalogue: CAT, barre_traction: false }, r).join()).toMatch(/I103/);
  });
  test('un exercice écarté descend d\'un rang, jamais ne revient', () => {
    const r = G.generer(CAT, entree({ ecartes: ['pompes_genoux'], depart_calisthenie: { pompes: 10 } }));
    expect(slugs(r[0])).not.toContain('pompes_genoux');
  });
});

describe('195-3 — une figure se tient en secondes : duree_cible_s, jamais reps', () => {
  const ligne = G.generer(CAT, entree())[0].exercices[0];
  test('le générateur écrit `duree_s` (le seuil du catalogue) et pas de reps', () => {
    expect(ligne).toMatchObject({ exercise_slug: 'front_lever_groupe', duree_s: 15, reps: null });
  });
  test('la routine créée porte `duree_cible_s` et aucune reps visée', () => {
    const rt = R.routineDeduite({ nom: 'Corps entier A', exercices: [{ exercise_slug: ligne.exercise_slug, series: ligne.series, reps: ligne.reps,
      duree_s: ligne.duree_s, groupe_superset: null }] }, { exercices: Object.keys(CAT).map((x) => CAT[x]), routines: [], existants: [] });
    const series = rt.exercices[0].series;
    expect(series).toHaveLength(3);
    series.forEach((sr) => { expect(sr.duree_cible_s).toBe(15); expect(sr.reps_visees).toBeNull(); });
  });
  test('la séance qui démarre de la routine descend la durée en cible, et aucune reps visée', () => {
    const rt = R.routineDeduite({ nom: 'A', exercices: [{ exercise_slug: ligne.exercise_slug, series: 3, reps: null, duree_s: 15 }] },
      { exercices: Object.keys(CAT).map((x) => CAT[x]), routines: [], existants: [] });
    const enSaisie = { id: 'R', exercices: rt.exercices.map((e) => Object.assign({}, e, { id: 'RE', series: e.series.map((x) => R.enSaisie(x)) })) };
    let k = 0;
    const se = S.creer({ id: 'S', userId: 'u', idSerie: () => 'i' + (++k), routine: enSaisie });
    se.exercices[0].series.forEach((sr) => { expect(sr.duree_cible_s).toBe(15); expect(sr.reps_visees).toBeNull(); });
  });
  test('une reps ordinaire n\'est pas touchée', () => {
    const rt = R.routineDeduite({ nom: 'A', exercices: [{ exercise_slug: 'pompes', series: 3, reps: 8 }] }, { exercices: Object.keys(CAT).map((x) => CAT[x]), routines: [], existants: [] });
    rt.exercices[0].series.forEach((sr) => { expect(sr.reps_visees).toBe(8); expect(sr.duree_cible_s).toBeNull(); });
  });
});

describe('« Au max » disparaît (20/11/2026, I251) — le programme de calisthénie n’écrit plus aucune marque', () => {
  test('aucune ligne ne porte `au_max`, exercices déjà faits compris (avant : « Au max, en gardant 1 » sur la dernière série)', () => {
    const faits = {}; Object.keys(CAT).forEach((s) => { faits[s] = 4; });
    const r = G.generer(CAT, entree({ faits }));
    r.forEach((rt) => rt.exercices.forEach((l) => expect([l.exercise_slug, l.au_max]).toEqual([l.exercise_slug, undefined])));
    expect(M.auMaxDe).toBeUndefined();
  });
});

describe('195-3 — I100 sur le plan (I104 est retiré avec « Au max », I251)', () => {
  const plan = (o, x) => Object.assign({ objectif: 'calisthenie', exercices: [Object.assign({ slug: 'pistol_squat', lignes: [] }, x)] }, o);
  const carte = { cible: 'pistol_squat', cibleHabilete: true, proposable: true };
  test('I100 : une marche d\'habileté proposée hors calisthénie est refusée', () => {
    const e = [];
    T.verifierCalisthenie(plan({ objectif: 'force' }, { carteMarche: carte }), e);
    expect(e.join()).toMatch(/I100/);
    const ok = [];
    T.verifierCalisthenie(plan({}, { carteMarche: carte }), ok);
    expect(ok).toEqual([]);
  });
  test('une figure ne lève rien dans `verifierCalisthenie` ; un « Au max » est refusé par I251 (`verifierSansAuMax`), pour tout exercice', () => {
    const ok = [];
    T.verifierCalisthenie(plan({}, { figure: { tenues: [] } }), ok);
    expect(ok).toEqual([]);
    const r = T.verifierPlan(plan({}, { figure: { tenues: [] }, propositionAuMax: { reserve: 1 } }), {});
    expect(r.erreurs.some((m) => /^I251/.test(m))).toBe(true);
  });
});

describe('28/11/2026 — la calisthénie respecte les zones à ménager (comme les autres buts)', () => {
  const depart = { tractions: 3, pompes: 18, dips: 0, pistol: true };
  const lignesDe = (rts, motif) => rts.reduce((a, rt) => a.concat(rt.exercices.filter((l) => l.motif === motif)), []);
  test('genou ménagé, « pistol : oui » : ni pistol ni bulgare, la place est marquée ménagée, sans série lourde', () => {
    const r = G.generer(CAT, entree({ menager: ['genou'], depart_calisthenie: depart }));
    const jambes = lignesDe(r, 'cal_jambes');
    expect(jambes.length).toBeGreaterThan(0);
    jambes.forEach((l) => {
      expect(['pistol_squat', 'split_squat_bulgare_poids_du_corps']).not.toContain(l.exercise_slug);
      expect(l.menage).toBe(true);
      expect(l.reps).toBeGreaterThanOrEqual(9);
    });
    // même avec un pistol déjà fait
    const fait = G.generer(CAT, entree({ menager: ['genou'], faits: { pistol_squat: 4 } }));
    lignesDe(fait, 'cal_jambes').forEach((l) => expect(l.exercise_slug).toBe('squat_poids_du_corps'));
  });
  test('sans zone ménagée, le pistol reste (rien ne change)', () => {
    const r = G.generer(CAT, entree({ depart_calisthenie: depart }));
    expect(lignesDe(r, 'cal_jambes').map((l) => l.exercise_slug)).toContain('pistol_squat');
    r.forEach((rt) => rt.exercices.forEach((l) => expect(l.menage).toBe(false)));
  });
  test('genou : seules les jambes sont ménagées ; dos : charnière, tirage, rowing', () => {
    const g = G.generer(CAT, entree({ menager: ['genou'], depart_calisthenie: depart }));
    ['cal_tirage', 'cal_poussee', 'cal_rowing', 'cal_pompes', 'cal_charniere'].forEach((m) => lignesDe(g, m).forEach((l) => expect(l.menage).toBe(false)));
    const d = G.generer(CAT, entree({ menager: ['dos'], depart_calisthenie: depart }));
    ['cal_charniere', 'cal_tirage', 'cal_rowing'].forEach((m) => lignesDe(d, m).forEach((l) => expect(l.menage).toBe(true)));
    lignesDe(d, 'cal_poussee').forEach((l) => expect(l.menage).toBe(false));
  });
  test('hanche : pas de pistol ni de bulgare non plus', () => {
    const r = G.generer(CAT, entree({ menager: ['hanche'], depart_calisthenie: depart }));
    lignesDe(r, 'cal_jambes').forEach((l) => expect(['pistol_squat', 'split_squat_bulgare_poids_du_corps']).not.toContain(l.exercise_slug));
  });
  test('l\'aperçu le dit, avec la phrase des autres buts', () => {
    const e = entree({ menager: ['genou'], depart_calisthenie: depart });
    const r = G.generer(CAT, e);
    const z = G.phrasesDeLApercu(r, e, (x) => x, r.length).zones;
    expect(z).toHaveLength(1);
    expect(z[0]).toMatch(/^Tu ménages ton genou : squat_poids_du_corps, sans série lourde\. Toutes ses séries restent\.$/);
  });
  test('la liste des zones du profil est toujours celle du générateur', () => {
    const e = entree({ menager: ['epaule'], depart_calisthenie: depart });
    const r = G.generer(CAT, e);
    expect(G.phrasesDeLApercu(r, e, (x) => x, r.length).zones.length).toBe(1);
  });
});

describe('28/11/2026 — la zone se lit aussi sur un exercice déjà dans la routine (zonesQueChargeLExercice)', () => {
  test('un pistol squat avec un genou ménagé est vu ; sans la zone, non', () => {
    expect(G.zonesQueChargeLExercice('pistol_squat', ['genou'])).toEqual(['genou']);
    expect(G.zonesQueChargeLExercice('pistol_squat', ['coude'])).toEqual([]);
    expect(G.zonesQueChargeLExercice('pistol_squat', [])).toEqual([]);
  });
  test('toutes les marches des échelles lisent la même table que le générateur', () => {
    expect(G.zonesQueChargeLExercice('split_squat_bulgare_poids_du_corps', ['genou', 'hanche'])).toEqual(['genou', 'hanche']);
    expect(G.zonesQueChargeLExercice('dips_torse', ['epaule', 'genou'])).toEqual(['epaule']);
    expect(G.zonesQueChargeLExercice('pompes_pike', ['epaule'])).toEqual(['epaule']);
    expect(G.zonesQueChargeLExercice('leg_curl_nordique', ['hanche', 'dos'])).toEqual(['hanche', 'dos']);
    expect(G.zonesQueChargeLExercice('rowing_inverse', ['dos'])).toEqual(['dos']);
  });
});


describe('14/12/2026 — calisthénie à 5 et 6 séances : deux jours de figure, une 6e facultative sans figure', () => {
  const rts = (jours, o) => G.generer(CAT, entree(Object.assign({ jours, depart_calisthenie: { tractions: 3, pompes: 18, dips: 0, pistol: false } }, o || {})));
  const avecFigure = (r) => r.map((rt) => slugs(rt).indexOf('front_lever_groupe') >= 0);
  const series = (r, motif) => [].concat.apply([], r.map((rt) => rt.exercices)).filter((l) => l.motif === motif).reduce((a, l) => a + l.series, 0);

  test('5 séances : figure aux séances 1 et 3 seulement (jamais deux de suite), les trois autres sans figure', () => {
    const r = rts(5);
    expect(r.map((rt) => rt.nom)).toEqual(['Haut A', 'Bas A', 'Haut B', 'Bas B', 'Volume haut']);
    expect(avecFigure(r)).toEqual([true, false, true, false, false]);
    expect(G.verifierCalisthenie({ catalogue: CAT }, r)).toEqual([]);
  });
  test('6 séances : les 5 plus une séance facultative sans figure, légère (2 séries)', () => {
    const r = rts(6);
    expect(r.slice(0, 5).map((rt) => rt.nom)).toEqual(rts(5).map((rt) => rt.nom));
    expect(r[5].nom).toMatch(/facultatif/);
    expect(avecFigure(r)).toEqual([true, false, true, false, false, false]);
    r[5].exercices.forEach((l) => expect(l.series).toBe(2));
    expect(G.verifierCalisthenie({ catalogue: CAT }, r)).toEqual([]);
  });
  test('un volume hebdomadaire qui reste dans 8-12 séries par groupe (indicatif, K)', () => {
    [5, 6].forEach((j) => {
      const r = rts(j);
      expect(series(r, 'cal_tirage') + series(r, 'cal_rowing')).toBeLessThanOrEqual(12);
      expect(series(r, 'cal_poussee') + series(r, 'cal_pompes')).toBeLessThanOrEqual(12);
    });
  });
  test('sans accès : moins d’un an, 65 ans et plus, « Me ménager » restent à 4 séances ; rien n’est changé à 4 séances', () => {
    [{ anciennete: 'moins_1_an' }, { plus65: true }, { menager_prudent: true }].forEach((o) => {
      expect(rts(6, o)).toHaveLength(4);
      expect(JSON.stringify(rts(6, o))).toBe(JSON.stringify(rts(4, o)));
    });
    expect(rts(5, { plus65: false, menager_prudent: false })).toHaveLength(5);
  });
  test('la phrase : un fait, seulement quand la semaine construite est plus courte que celle demandée', () => {
    const e = (o) => entree(Object.assign({ jours: 6 }, o || {}));
    expect(G.phraseDeLaSemaineDeCalisthenie(e({ anciennete: 'moins_1_an' }))).toMatch(/4 séances/);
    expect(G.phraseDeLaSemaineDeCalisthenie(e({ plus65: true }))).toMatch(/4 séances/);
    expect(G.phraseDeLaSemaineDeCalisthenie(e())).toBeNull();
    expect(G.phraseDeLaSemaineDeCalisthenie(e({ anciennete: 'moins_1_an', jours: 4 }))).toBeNull();
    expect(G.phraseDeLaSemaineDeCalisthenie(e({ objectif: 'force', anciennete: 'moins_1_an' }))).toBeNull();
    expect(G.phraseDeLaSemaineDeCalisthenie(e({ anciennete: 'moins_1_an' }))).not.toMatch(/attention|il faut|trop/i);
  });
  test('un complément de départ (tractions + négatives) suit sa place dans la semaine longue : UNE fois dans la semaine, à la première séance de tirage', () => {
    const r = rts(5);
    const neg = r.map((rt) => slugs(rt).filter((x) => x === 'traction_negative').length);
    expect(neg).toEqual([1, 0, 0, 0, 0]);
  });
});

describe('v2_162 — une échelle de souplesse n\u2019est jamais la figure du programme', () => {
  test('« Grand Écart Facial » fait plusieurs fois : la figure reste celle des figures', () => {
    const catalogue = Object.assign({}, CAT, {
      ecart_facial_appui_bas: f('ecart_facial_appui_bas', 'ecart_facial', 4, { mesure: 'temps', nature: 'mobilite' }),
      grand_ecart_facial: f('grand_ecart_facial', 'ecart_facial', 7, { mesure: 'temps', nature: 'mobilite' })
    });
    const faits = { grand_ecart_facial: 12, ecart_facial_appui_bas: 9 };
    const r = G.generer(catalogue, entree({ faits }));
    const s = r.reduce((a, rt) => a.concat(slugs(rt)), []);
    expect(s).not.toContain('grand_ecart_facial');
    expect(s).not.toContain('ecart_facial_appui_bas');
    expect(s).toContain('front_lever_groupe');
  });
});
