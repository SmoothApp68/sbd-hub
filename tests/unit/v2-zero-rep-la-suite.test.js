/** @jest-environment node */
//
// 23/12/2026 — 0 REP AU POIDS DU CORPS, LA SUITE (v2-atelier/specs/deltas/2026-12-23-zero-rep-la-suite.md) : la ligne ne se tait plus, la version plus facile
// prend la place des séries et peut rester dans la routine, et une rep se retente quatre semaines plus tard. Profils neutres, dates inventées.

process.env.TZ = 'Europe/Paris';
const Mo = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');


const sp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const fiche = (slug, schema, equipement, charge, o) => Object.assign({ slug, nom: slug, schema_mouvement: schema, equipement, charge, nature: 'force',
  mesure: charge === 'aucune' || charge === 'elastique' ? 'reps' : 'charge_reps', muscles_primaires: ['dos'], muscles_secondaires: [], muscles_stabilisateurs: [] }, o || {});
const ech = (e, r, o) => Object.assign({ echelle: e, echelle_rang: r }, o || {});
const INDEX = {};
[
  fiche('traction_assistee', 'tirer_vertical', 'machine', 'assistance', ech('tractions', 1)),
  fiche('tractions_elastique', 'tirer_vertical', 'elastique', 'assistance', ech('tractions', 1)),
  fiche('traction_negative', 'tirer_vertical', 'aucun', 'aucune', ech('tractions', 2)),
  fiche('tractions', 'tirer_vertical', 'aucun', 'aucune', ech('tractions', 3)),
  fiche('tractions_leste', 'tirer_vertical', 'aucun', 'ajoutee', ech('tractions', 4)),
  fiche('tirage_poitrine_poulie', 'tirer_vertical', 'poulie', 'machine'),
  fiche('pompes_genoux', 'pousser_horizontal', 'aucun', 'aucune', ech('pompes', 1)),
  fiche('pompes_inclinees', 'pousser_horizontal', 'aucun', 'aucune', ech('pompes', 1)),
  fiche('pompes_negatives', 'pousser_horizontal', 'aucun', 'aucune', ech('pompes', 2)),
  fiche('pompes', 'pousser_horizontal', 'aucun', 'aucune', ech('pompes', 3)),
  fiche('chest_press_machine', 'pousser_horizontal', 'machine', 'machine'),
  fiche('pompes_contre_mur', 'pousser_horizontal', 'aucun', 'aucune'),
  fiche('squat_poids_du_corps', 'accroupir', 'aucun', 'aucune', ech('squat_poids_du_corps', 1)),
  fiche('squat_haltere', 'accroupir', 'haltere', 'absolue'),
  fiche('presse_a_cuisses', 'accroupir', 'machine', 'machine'),
  fiche('crunch', 'abdos', 'aucun', 'aucune')
].forEach((x) => { INDEX[x.slug] = x; });
const hors = (materiel) => (s) => materiel.indexOf(INDEX[s].equipement) < 0;
const V = (slug, o) => Mo.versionPlusFacile(INDEX, slug, Object.assign({ sansEchelle: true }, o || {}));

describe('la version plus facile que la personne peut faire', () => {
  test('tractions : l’aide, qui se dose, avant la descente freinée ; jamais la version lestée', () => {
    expect(V('tractions')).toEqual({ slug: 'traction_assistee', origine: 'echelle' });
    expect(V('tractions', { hors: hors(['aucun', 'elastique']) }).slug).toBe('tractions_elastique');
    expect(V('tractions', { hors: hors(['aucun']) }).slug).toBe('traction_negative');
  });
  test('65 ans et plus : jamais de descente freinée', () => {
    expect(V('tractions', { hors: hors(['aucun']), sansNegative: true })).toBeNull();
    expect(V('tractions', { hors: hors(['aucun', 'poulie']), sansNegative: true })).toEqual({ slug: 'tirage_poitrine_poulie', origine: 'reglable' });
  });
  test('à rang égal, celle que la personne tient déjà ; une version elle-même à 0 (exclue) laisse la suivante', () => {
    expect(V('pompes').slug).toBe('pompes_genoux');
    expect(V('pompes', { tenus: { pompes_inclinees: 2 } }).slug).toBe('pompes_inclinees');
    expect(V('pompes', { exclus: (s) => s === 'pompes_genoux' }).slug).toBe('pompes_inclinees');
  });
  test('en bas de l’échelle : ce qui se règle, selon le matériel, sinon un exercice plus facile sans matériel', () => {
    expect(V('pompes_genoux')).toEqual({ slug: 'chest_press_machine', origine: 'reglable' });
    expect(V('pompes_genoux', { hors: hors(['aucun']) })).toEqual({ slug: 'pompes_contre_mur', origine: 'facile' });
  });
  test('DISCRIMINANT — jamais un exercice qui ajoute une charge au corps : le squat à 0 va à la presse, pas au squat avec haltère', () => {
    expect(V('squat_poids_du_corps').slug).toBe('presse_a_cuisses');
    expect(V('squat_poids_du_corps', { hors: hors(['aucun', 'haltere']) })).toBeNull();
  });
  test('rien ne convient, ou pas à 0 rep hors de l’échelle : rien', () => {
    expect(V('crunch')).toBeNull();
    expect(Mo.versionPlusFacile(INDEX, 'pompes_genoux', {})).toBeNull();
  });
  test('la liste relue ne porte aucun lest, aucune barre', () => {
    Object.keys(Mo.REMPLACANTS_A_ZERO).forEach((k) => Mo.REMPLACANTS_A_ZERO[k].forEach((s) => {
      if (INDEX[s]) { expect(INDEX[s].charge).not.toBe('ajoutee'); expect(INDEX[s].equipement).not.toBe('barre'); }
    }));
  });
});

const jour = (i) => new Date(Date.parse('2026-10-01T18:00:00Z') + i * 7 * 86400000).toISOString();
const seancesDe = (H) => H.map((ss, i) => ({ seance: { id: 'H' + i, debut: jour(i) }, series: ss.map((r, j) => ({ id: i + '-' + j, session_id: 'H' + i,
  exercise_slug: 'tractions', rang: j + 1, type_serie: 'travail', charge_kg: null, reps: r, rpe: null, ressenti: null })) }));
const consigneDe = (H, o) => {
  const d = M.consigneDExercice(seancesDe(H), {}, jour(H.length), Object.assign({ slug: 'tractions', mesure: 'reps', equipement: 'poids_du_corps', reglage: 'normal',
    intention: 'progresser', edition: false, objectif: 'muscle', debutant: false, seancesSousConsigne: [], plusFacile: { le: null } }, o || {}));
  d.compteur = d.compteur || { compteur: 0, meilleur: { palier: 0, niveau: 0 }, blocages: [] };
  return d;
};
const gris = (H, o) => sp(M.libellesConsigne(consigneDe(H, o).consigne).gris);

describe('la ligne après une séance toute à 0 rep', () => {
  test('un seul 0 chez qui en faisait : le fait, la dernière fois où ça passait, on réessaie', () => {
    expect(gris([[5, 4, 3], [0, 0, 0]])).toBe('Pas une rep à ta dernière séance. Tes dernières reps, le 1er oct. : 5, 4 et 3. Autant que tu peux proprement, avec 2 en réserve.');
  });
  test('deux de suite, ou jamais une rep : la version plus facile', () => {
    expect(gris([[5, 4, 3], [0, 0, 0], [0, 0]])).toBe('Pas une rep à ta dernière séance. Tes dernières reps, le 1er oct. : 5, 4 et 3. Une version plus facile te donne du travail en attendant.');
    expect(gris([[0, 0, 0]])).toBe('Pas encore une rep à cet exercice. Une version plus facile te donne du travail en attendant.');
  });
  test('rien de plus facile à proposer : la ligne le dit', () => {
    expect(gris([[0, 0, 0]], { plusFacile: null })).toBe('Pas encore une rep à cet exercice. Je n\'ai pas de version plus facile à te proposer.');
  });
  test('DISCRIMINANT — une rep suffit : la consigne ordinaire du poids du corps', () => {
    expect(consigneDe([[1, 0, 0]]).consigne.raison).not.toBe('zero_au_corps');
  });
});

let q = 0;
const id = () => 's' + (++q);
const FIN = jour(3);
const seanceDe = (slug, n) => S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), slug, id, { series: n || 3 });
function entrees(se, H, o) {
  const x = o || {};
  return Object.assign({
    seance: { id: 'S1', debut: FIN, edition: false, exercices: se.exercices, gestes: [] },
    consignes: H ? { tractions: consigneDe(H) } : {}, catalogue: INDEX, reglage: 'normal', objectif: 'muscle', paris: [], suites: {}, phase: 'maintien', debutant: false,
    intention: 'progresser', modes: {}, echelles: {}, marcheReponses: {}, essaisDeMarche: { manuelle: false, routine: 'Dos' }, volume: { dos: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } },
    escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { tractions: 3 }, marches: x.marches || [], remplacants: {},
      dessous: { tractions: { slug: 'traction_assistee', nom: 'Tractions Assistées', origine: 'echelle' } }, aZero: x.aZero ? { tractions: x.aZero } : {} }
  }, x.extra || {});
}
const DURE = { zeros: ['2026-10-08', '2026-10-15'], encore: 2, jamais: false };
const UN = { zeros: ['2026-10-15'], encore: 1, jamais: false };
const plan = (e) => { const p = T.planDeSeance(e); expect(T.verifierPlan(p, e).erreurs).toEqual([]); return p; };

describe('la carte : à la place des séries restantes', () => {
  const H = [[5, 4, 3], [0, 0], [0, 0]];
  test('le détail dit la place, et la routine qui ne bouge pas', () => {
    const c = plan(entrees(seanceDe('tractions'), H, { aZero: DURE })).exercices[0].escalier.carte;
    expect(sp(c.detail)).toBe('Une version plus facile : Tractions Assistées. Je la mets à la place de tes séries restantes de tractions, pour essayer aujourd\'hui. Ta routine ne change pas.');
    expect(c).toMatchObject({ aZero: true, durable: true, cible: 'traction_assistee', bas: 4 });
  });
  test('DISCRIMINANT — aucun nombre dans les cases : un toucher n’écrit pas les reps de la routine ; l’invariant I156 le garde', () => {
    const e = entrees(seanceDe('tractions'), H, { aZero: DURE });
    e.seance.exercices[0].series.forEach((s) => { s.reps_visees = 8; });
    const p = plan(e);
    expect(p.exercices[0].lignes.map((l) => l.prerempli.reps)).toEqual([null, null, null]);
    p.exercices[0].lignes[0].prerempli.reps = 8;
    expect(T.verifierPlan(p, e).erreurs.some((t) => /^I156.*8 reps/.test(t))).toBe(true);
    expect(sp(M.grisCourt(p.exercices[0].consigne, FIN))).toBe('Tes dernières reps, le 1er oct. : 5, 4 et 3.');
  });
  test('une seule séance à 0 : la carte, sans changement durable', () => {
    expect(plan(entrees(seanceDe('tractions'), [[5, 4, 3], [5, 4], [0, 0]], { aZero: UN })).exercices[0].escalier.carte.durable).toBe(false);
  });
  test('DISCRIMINANT — « Pas maintenant » fait attendre ; un essai accepté d’un jour, non', () => {
    const deja = (reponse) => [{ exercice: 'tractions', marche: M.MARCHE_DESSOUS, seance: 'AUTRE', reponse, jour: '2026-10-08' }];
    expect(plan(entrees(seanceDe('tractions'), H, { aZero: DURE, marches: deja('refusee') })).exercices[0].escalier).toBeFalsy();
    expect(plan(entrees(seanceDe('tractions'), H, { aZero: DURE, marches: deja('acceptee') })).exercices[0].escalier).toMatchObject({ aZero: true });
  });
  test('moins de 2 séries restantes : pas de carte', () => {
    expect(plan(entrees(seanceDe('tractions', 1), H, { aZero: DURE })).exercices[0].escalier).toBeFalsy();
  });
});

const faire = (se, iExo, reps) => reps.reduce((s, r, i) => S.valider(S.modifierSerie(s, iExo, i, { reps: r, charge_kg: -30 }), iExo, i, new Date(FIN)), se);
const essaye = (durable) => S.essayerMarche(seanceDe('tractions'), 0, 'traction_assistee', id, { bas: 4, nomDepart: 'Tractions', dessous: true, durable });

describe('la version essayée', () => {
  test('elle prend toutes les séries ; la phrase dit que la charge se règle ; « Annuler » rend le départ', () => {
    const se = essaye(true);
    expect(se.exercices.map((x) => [x.exercise_slug, x.series.length])).toEqual([['traction_assistee', 3]]);
    const x = plan(entrees(se)).exercices[0];
    expect(sp(x.essaiMarche.texte)).toBe('C\'est fait : traction_assistee, 3 séries. La charge se règle série par série. La prochaine fois, je pars de ce que tu auras noté.');
    expect(S.annulerEssaiMarche(se, 0).exercices[0].exercise_slug).toBe('tractions');
  });
  test('tenue : la question de la routine, même dans un programme du coach', () => {
    const f = plan(entrees(faire(essaye(true), 0, [8, 8, 7]))).exercices[0].essaiMarche.fin;
    expect(sp(f.texte)).toBe('traction_assistee : 8, 8 et 7 aujourd\'hui. Je la mets à la place de tractions dans Dos ?');
  });
  test('DISCRIMINANT — après un seul 0, ou pas tenue : aucune question ; et jamais « je remets Tractions »', () => {
    expect(plan(entrees(faire(essaye(false), 0, [8, 8, 7]))).exercices[0].essaiMarche.fin).toBeNull();
    const peu = plan(entrees(faire(essaye(true), 0, [2, 2]))).exercices[0].essaiMarche;
    expect(peu.fin).toBeNull();
    expect(peu.repli).toBeNull();
  });
});

describe('le retour : une rep, quatre semaines plus tard', () => {
  const retour = (o) => ({ extra: { retours: { traction_assistee: Object.assign({ depart: 'tractions', nom: 'Tractions', le: '2026-09-10', refuseLe: null, dansLaRoutine: false }, o || {}) } } });
  const carte = (o, se) => plan(entrees(se || seanceDe('traction_assistee'), null, retour(o))).exercices[0].carteMarche;
  test('la carte, ses mots', () => {
    const c = carte();
    expect([sp(c.titre), sp(c.detail), c.oui, c.non]).toEqual(['Tractions : on retente une rep.', 'Une seule série, avant traction_assistee. Si elle ne passe pas, rien ne change.', 'Essayer une rep', 'Pas maintenant']);
    expect(c.cible).toBe('tractions');
  });
  test('DISCRIMINANT — pas avant quatre semaines, ni après l’essai, ni après un refus ; ni si l’exercice est déjà là', () => {
    expect(carte({ le: '2026-10-08' })).toBeNull();
    expect(carte({ refuseLe: '2026-10-08' })).toBeNull();
    expect(carte({ dansLaRoutine: true })).toBeNull();
    expect(carte({}, S.ajouterExercice(seanceDe('traction_assistee'), 'tractions', id, { series: 1 }))).toBeNull();
  });
  test('« Essayer une rep » : une série avant, la version garde les siennes ; la routine ne l’apprend que si une rep passe', () => {
    const se = S.essayerUneRep(seanceDe('traction_assistee'), 0, 'tractions', id);
    expect(se.exercices.map((x) => [x.exercise_slug, x.series.length])).toEqual([['tractions', 1], ['traction_assistee', 3]]);
    expect(S.exercicesPourLaRoutine(faire(se, 0, [0])).map((x) => x.exercise_slug)).toEqual(['traction_assistee']);
    expect(S.exercicesPourLaRoutine(faire(se, 0, [1])).map((x) => x.exercise_slug)).toEqual(['tractions', 'traction_assistee']);
  });
});

describe('pendant la séance : l’aide reste proposée tant que rien n’est passé', () => {
  const faites = (reps) => reps.reduce((s, r, i) => S.valider(S.modifierSerie(s, 0, i, { reps: r }), 0, i, new Date(FIN)), seanceDe('tractions'));
  const rate = (reps) => plan(entrees(faites(reps), [[10, 10, 9], [10, 10, 9]])).exercices[0].rate;
  test('⚠️ essai en ligne du 23/12 : 0 puis 0, l’élastique reste sous la dernière série', () => {
    expect(rate([0])).toMatchObject({ iSerie: 0, boutons: [{ cle: 'elastique' }] });
    expect(rate([0, 0])).toMatchObject({ iSerie: 1, phrase: '0 au lieu de 10.', boutons: [{ cle: 'elastique' }] });
  });
  test('une machine d’aide : la question du départ parle d’une aide, pas d’une charge', () => {
    const de = (slug) => T.planDeSeance(entrees(seanceDe(slug), null, { extra: { consignes: { [slug]: { consigne: { etat: 'silence', raison: 'premiere_fois' }, compteur: { compteur: 0, meilleur: { palier: 0, niveau: 0 }, blocages: [] } } } } })).exercices[0].calage;
    expect(de('traction_assistee').question).toBe('Ton aide habituelle ?');
    expect(de('chest_press_machine').question).toBe('Ta charge habituelle ?');
  });
  test('DISCRIMINANT — une rep est passée : seule la première série parle', () => {
    expect(rate([10, 0])).toBeFalsy();
    expect(rate([0, 5])).toBeFalsy();
  });
});

describe('au-dessus de 0 : la version plus facile ne se propose jamais à qui est en haut', () => {
  // Quatre séances au même niveau, et le compteur au pas : la carte « Poids du corps × N depuis 4 séances ».
  const stagne = (r) => {
    const H = [0, 1, 2, 3].map(() => [r, r, r]);
    const e = entrees(seanceDe('tractions'), H);
    e.consignes.tractions.compteur = { compteur: 4, meilleur: { palier: 0, niveau: r }, blocages: [] };
    return plan(e).exercices[0];
  };
  test('DISCRIMINANT — entre les bornes, elle se propose ; au haut et au-dessus, jamais', () => {
    const k = M.corpsDe(stagne(6).consigne);
    expect(k.niveau).toBeLessThan(k.haut);
    expect(stagne(6).escalier).toMatchObject({ marche: M.MARCHE_DESSOUS, compteur: 4 });
    [k.haut, k.haut + 1, k.plafond + 3].forEach((r) => expect((stagne(r).escalier || {}).marche).not.toBe(M.MARCHE_DESSOUS));
  });
});
