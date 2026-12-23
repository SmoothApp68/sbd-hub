/** @jest-environment node */
// 14/12/2026 — LA FIGURE VISÉE DANS LE PROGRAMME (tranche B, décision d'Aurélien : bloc de 3 séries, 2 fois par semaine, en tête de séance,
// 48 h entre deux, compté dans le plafond de figure). La marche de l'échelle visée REMPLACE la figure d'habitude, aux mêmes jours.
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');   // le nombre de tenues d'une figure lit la part du max (24/12/2026)
const G = require('../../v2/js/generateur.js');

const f = (slug, echelle, rang, o) => Object.assign({ slug, nom: slug, echelle, echelle_rang: rang, mesure: 'reps', charge: 'aucune', nature: 'force',
  equipement: 'aucun', muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] }, o || {});
const CAT = {};
[
  f('traction_negative', 'tractions', 2), f('tractions', 'tractions', 3),
  f('dips_negatif', 'dips_torse', 2), f('dips_torse', 'dips_torse', 3),
  f('pompes', 'pompes', 3), f('squat_poids_du_corps', 'squat_poids_du_corps', 1), f('pont_fessier', 'pont_fessier', 1),
  f('rowing_inverse', 'rowing_inverse', 1),
  f('front_lever_groupe', 'front_lever', 1, { mesure: 'temps', echelle_seuil_s: 15 }),
  f('tractions_explosives', 'muscle_up', 0), f('muscle_up_elastique', 'muscle_up', 1, { nature: 'habilete' }),
  f('muscle_up_transition', 'muscle_up', 2, { nature: 'habilete' }), f('muscle_up', 'muscle_up', 3, { nature: 'habilete' })
].forEach((x) => { CAT[x.slug] = x; });
const entree = (o) => Object.assign({ jours: 4, objectif: 'calisthenie', phase: 'maintien', materiel: 'poids_du_corps', barre_traction: true,
  anciennete: '1_a_3_ans', priorites: [], ecartes: [], faits: {}, 
  // 23/12/2026 (T02 Q38 B) : la base d'abord ; ces cas parlent d'une personne qui l'a, dite au questionnaire
  depart_calisthenie: { tractions: 12, pompes: 25, dips: 12 } }, o || {});
const slugs = (rt) => rt.exercices.map((l) => l.exercise_slug);

describe('figure visée : placement', () => {
  test('sans figure visée, rien ne change (front lever d’habitude)', () => {
    const r = G.generer(CAT, entree());
    expect(slugs(r[0])[0]).toBe('front_lever_groupe');
  });
  test('muscle-up visé : sa marche remplace la figure, aux mêmes jours (séances 1 et 3 sur 4), en tête, 3 séries de 3', () => {
    const r = G.generer(CAT, entree({ figure_visee: 'muscle_up' }));
    const jours = r.map((rt) => rt.exercices[0].motif === 'cal_figure');
    expect(jours).toEqual([true, false, true, false]);
    const l = r[0].exercices[0];
    expect(l.exercise_slug).toBe('tractions_explosives');   // aucune donnée : la marche la plus facile, jamais le muscle-up complet
    expect(l.series).toBe(3);
    expect(l.reps).toBe(3);
    r.forEach((rt) => expect(slugs(rt)).not.toContain('front_lever_groupe'));
  });
  test('sans donnée, le départ est la marche en reps sans matériel du rang le plus bas, pas l’élastique ni la tenue', () => {
    const cat = Object.assign({}, CAT, {
      muscle_up_elastique: f('muscle_up_elastique', 'muscle_up', 1, { nature: 'habilete', mesure: 'charge_reps', equipement: 'elastique' }),
      soutien_barre_fixe: f('soutien_barre_fixe', 'muscle_up', 1, { nature: 'habilete', mesure: 'temps' }),
      tractions_explosives: f('tractions_explosives', 'muscle_up', 1, { nature: 'habilete' })   // comme en base : les quatre entrées sont au rang 1
    });
    // l'élastique et le soutien passent AVANT dans l'ordre du catalogue : le départ ne les prend pas
    const ordre = {}; ['muscle_up_elastique', 'soutien_barre_fixe', 'tractions_explosives', 'muscle_up_transition', 'muscle_up'].forEach((s) => { ordre[s] = cat[s]; });
    const r = G.generer(Object.assign({}, cat, ordre), entree({ figure_visee: 'muscle_up' }));
    expect(r[0].exercices[0].exercise_slug).toBe('tractions_explosives');
  });
  test('la marche suit ce que la personne a tenu', () => {
    const r = G.generer(CAT, entree({ figure_visee: 'muscle_up', faits: { muscle_up_transition: 12 }, marches_tenues: { muscle_up_transition: 12 } }));
    expect(r[0].exercices[0].exercise_slug).toBe('muscle_up_transition');
  });
  test('jamais de suite ni plus de 3 séances avec figure : les invariants I101 passent', () => {
    [2, 3, 4, 6].forEach((j) => expect(G.verifierCalisthenie({ catalogue: CAT }, G.generer(CAT, entree({ jours: j, figure_visee: 'muscle_up' })))).toEqual([]));
  });
  test('I101 compte le muscle-up visé : deux séances de suite avec lui échouent', () => {
    const r = G.generer(CAT, entree({ figure_visee: 'muscle_up' }));
    r[1].exercices.unshift(Object.assign({}, r[0].exercices[0]));
    expect(G.verifierCalisthenie({ catalogue: CAT }, r).join()).toMatch(/I101 deux séances de suite/);
  });
  test('muet : 65 ans et plus, « Me ménager »', () => {
    [{ plus65: true }, { menager_prudent: true }].forEach((o) => {
      const r = G.generer(CAT, entree(Object.assign({ figure_visee: 'muscle_up' }, o)));
      r.forEach((rt) => expect(slugs(rt).some((s) => /muscle_up|tractions_explosives/.test(s))).toBe(false));
    });
  });
  test('une figure inconnue, ou écartée en entier, ne change rien', () => {
    expect(slugs(G.generer(CAT, entree({ figure_visee: 'inconnue' }))[0])[0]).toBe('front_lever_groupe');
  });
});

// 16/12/2026 — `figure_visee` porte le nom de l'ÉCHELLE (`planche_street`, `drapeau`) : avant, un nom sans exercice de ce nom retombait en silence sur le front lever.
describe('figure visée : la planche et le drapeau (clés d\u2019échelle)', () => {
  const T = (slug, echelle, rang, seuil) => f(slug, echelle, rang, { mesure: 'temps', echelle_seuil_s: seuil });
  const CAT2 = Object.assign({}, CAT);
  [T('grenouille_equilibre', 'planche_street', 1, undefined), T('planche_penchee_street', 'planche_street', 1, 20), T('planche_groupee_street', 'planche_street', 2, 15),
   f('pompes_pike', 'pompes_pike', 1), T('drapeau_groupe', 'drapeau', 1, 10), T('drapeau_human_flag', 'drapeau', 2, undefined)].forEach((x) => { CAT2[x.slug] = x; });
  test('planche visée, sans donnée : la planche penchée (un seuil), jamais la grenouille ni le front lever', () => {
    const r = G.generer(CAT2, entree({ figure_visee: 'planche_street' }));
    expect(slugs(r[0])[0]).toBe('planche_penchee_street');
    expect(slugs(r[0])).not.toContain('front_lever_groupe');
  });
  test('planche visée : la marche tenue gagne', () => {
    const r = G.generer(CAT2, entree({ figure_visee: 'planche_street', faits: { planche_penchee_street: 3, planche_groupee_street: 1 } }));
    expect(slugs(r[0])[0]).toBe('planche_groupee_street');
  });
  test('drapeau visé : la marche du drapeau, pas le front lever', () => {
    const r = G.generer(CAT2, entree({ figure_visee: 'drapeau', faits: { pompes_pike: 3 }, marches_tenues: { pompes_pike: 3 } }));
    expect(slugs(r[0])[0]).toBe('drapeau_groupe');
  });
  test('une échelle absente du catalogue ne change rien (front lever d\u2019habitude)', () => {
    expect(slugs(G.generer(CAT, entree({ figure_visee: 'planche_street' }))[0])[0]).toBe('front_lever_groupe');
  });
});
