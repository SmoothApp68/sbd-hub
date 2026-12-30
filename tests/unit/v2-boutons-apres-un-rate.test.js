/** @jest-environment node */
//
// 26/12/2026 (specs/deltas/2026-12-26-boutons-apres-un-rate.md) — UN BOUTON SOUS UNE SÉRIE RATÉE CHANGE LA SÉANCE, ou il n'existe pas. Le vrai plan, le vrai
// `repondreRate` d'app.js (lu dans le source et joué avec les vrais gestes de `seance.js`).

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const Modele = require('../../v2/js/modele.js');
const Tours = require('../../v2/js/tours.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const corps = (debut) => { const i = APP.indexOf(debut); expect(i).toBeGreaterThan(0); return APP.slice(i, APP.indexOf('\n  }\n', i) + 4); };

const FACILE = { slug: 'tractions_machine', nom: 'Tractions assistées', origine: 'echelle' };
const CAT = {
  tractions: { nom: 'Tractions', equipement: 'aucun', mesure: 'reps', charge: 'aucune' },
  tractions_machine: { nom: 'Tractions assistées', equipement: 'machine', mesure: 'charge_reps', charge: 'assistance' },
  elevation: { nom: 'Élévation latérale', equipement: 'poulie', mesure: 'charge_reps', charge: 'totale' }
};
Object.keys(CAT).forEach((k) => Object.assign(CAT[k], { pas: 2.5, muscles_primaires: ['grand_dorsal'], muscles_secondaires: [], muscles_stabilisateurs: [] }));

let n = 0;
const id = () => 'id' + (++n);
// Un exercice de 3 séries, la première validée.
function seanceDe(slug, vise, charge, reps) {
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, slug, id, { series: 3 });
  se.exercices[0].series.forEach((s) => { s.reps_visees = vise; });
  se = S.modifierSerie(se, 0, 0, { charge_kg: charge, reps });
  return S.valider(se, 0, 0, new Date(Date.UTC(2026, 10, 3, 10, 5, 0)));
}
function entreesDe(se, slug, vise, charge, dessous) {
  return {
    seance: { id: 'S', debut: '2026-11-03T10:00:00Z', edition: false, exercices: se.exercices, gestes: se.gestes },
    consignes: { [slug]: { consigne: { etat: 'progression', zone: 'hypertrophie', palier: charge, n: 3, ligne: { charge, vise }, haut: null }, contexte: { cran: charge + 2.5, haut: null }, pas: 2.5 } },
    reglage: 'normal', objectif: 'les_deux', paris: [], catalogue: CAT,
    escalier: dessous ? { cartes: [], compteurs: [], noms: {}, marches: [], seriesRoutine: {}, dessous } : undefined
  };
}
// `repondreRate` et ce qu'il appelle, sur une séance vivante.
function jouer(se, e, cle) {
  const essais = [];
  const f = new Function('Seance', 'Moteur', 'Plan', 'uuid', 'essais', 'e0', 'seance0', `
    var seance = seance0, reponseEnCours = false, chrono = null;
    function enEdition() { return false; }
    function planDeLExercice(i) { return Plan.planDeSeance(e0).exercices[i]; }
    function ajusterRepos() {} function demarrerChrono() {}
    async function apresGeste() {}
    async function essayerLaMarche(i, x, carte) { essais.push(carte); seance = Seance.essayerMarche(seance, i, carte.cible, uuid, { bas: carte.bas, nomDepart: carte.nomDepart, dessous: carte.aZero === true }); }
    ${corps('  function placeDesChauffes(')}
    ${corps('  function ajouterUneChauffe(')}
    ${corps('  async function repondreRate(')}
    return repondreRate(0, 0, ${JSON.stringify(cle)}).then(function () { return seance; });`);
  return f(S, M, T, id, essais, e, se).then((apres) => ({ apres, essais }));
}
const boutons = (e) => { const p = T.planDeSeance(e); expect(T.verifierPlan(p, e).erreurs).toEqual([]); return p.exercices[0].rate; };

describe('la version plus facile, au poids du corps', () => {
  test('le bouton dit son nom et la met à la place des séries qui restent', async () => {
    const se = seanceDe('tractions', 8, 0, 3);
    const e = entreesDe(se, 'tractions', 8, 0, { tractions: FACILE });
    const r = boutons(e);
    expect(r.boutons.map((b) => b.texte)).toContain('Essayer Tractions assistées');
    const { apres, essais } = await jouer(se, e, 'elastique');
    expect(essais).toHaveLength(1);
    expect(apres.exercices.map((x) => [x.exercise_slug, x.series.length])).toEqual([['tractions', 1], ['tractions_machine', 2]]);
    expect(apres.exercices[1].essai_marche).toMatchObject({ depart: 'tractions', dessous: true, durable: false });
    // « Annuler » : tout revient, le bouton aussi (aucun `rate_prise` ne l'a caché).
    const rendu = S.annulerEssaiMarche(apres, 1);
    expect(rendu.exercices.map((x) => [x.exercise_slug, x.series.length])).toEqual([['tractions', 3]]);
    expect((rendu.gestes || []).some((g) => g.geste === 'rate_prise')).toBe(false);
  });

  test('sans version faisable, pas de bouton ; la phrase reste', () => {
    const se = seanceDe('tractions', 8, 0, 3);
    const r = boutons(entreesDe(se, 'tractions', 8, 0, null));
    expect(r.phrase).toBeTruthy();
    expect(r.boutons.map((b) => b.cle)).not.toContain('elastique');
  });
});

describe('la série d’approche', () => {
  test('une chauffe se pose juste avant la prochaine série, avec sa charge, plus légère', async () => {
    let se = seanceDe('elevation', 10, 60, 6);
    se = S.definirEffort(se, 0, 0, { ressenti: 'reste_1' });   // l'effort est noté : le coach ne demande pas « Qu'est-ce qui t'a arrêté ? »
    const e = entreesDe(se, 'elevation', 10, 60, null);
    expect(boutons(e).boutons.map((b) => b.cle)).toContain('approche');
    const { apres } = await jouer(se, e, 'approche');
    expect(apres.exercices[0].series.map((s) => [s.type_serie, !!s.validee_a])).toEqual([['travail', true], ['echauffement', false], ['travail', false], ['travail', false]]);
    const e2 = entreesDe(apres, 'elevation', 10, 60, null);
    const p = T.planDeSeance(e2);
    expect(T.verifierPlan(p, e2).erreurs).toEqual([]);
    const l = p.exercices[0].lignes[1];
    expect(l.type).toBe('echauffement');
    expect(l.fantome.charge).toBeGreaterThan(0);
    expect(l.fantome.charge).toBeLessThan(60);
    expect(p.exercices[0].rate.boutons.filter((b) => !b.pris).map((b) => b.cle)).not.toContain('approche');
  });

  test('en superset, c’est la prochaine série dans l’ordre de l’écran, une fois l’autre exercice fait', async () => {
    let se = seanceDe('elevation', 10, 60, 6);
    se = S.ajouterExercice(se, 'tractions', id, { series: 3 });
    se.exercices.forEach((x) => { x.groupe_superset = 1; });
    se = S.valider(S.modifierSerie(se, 1, 0, { charge_kg: 0, reps: 8 }), 1, 0, new Date(Date.UTC(2026, 10, 3, 10, 8, 0)));
    const { apres } = await jouer(se, entreesDe(se, 'elevation', 10, 60, null), 'approche');
    const bloc = Modele.blocsDeSeance(apres, Object.keys(CAT).map((slug) => Object.assign({ slug }, CAT[slug])))[0];
    const lignes = [].concat(...Tours.ordonner(bloc).blocs.map((b) => b.lignes)).map((s) => ({ iExo: s._iExo, iSerie: s._iSerie }));
    expect(S.prochaineSerie(apres, lignes)).toMatchObject({ iExo: 0, iSerie: 1 });
    expect(apres.exercices[0].series[1].type_serie).toBe('echauffement');
  });

  test('« + Chauffe » garde sa place : au-dessus de la première série de travail', () => {
    const se = S.insererChauffes(seanceDe('elevation', 10, 60, 6), 0, [[null, null]], id);
    expect(se.exercices[0].series[0].type_serie).toBe('echauffement');
  });
});

test('« Plus d’aide » ne s’affiche plus : aucun geste ne le suit', () => {
  const se = seanceDe('tractions_machine', 10, -40, 5);
  const r = boutons(entreesDe(se, 'tractions_machine', 10, -40, null));
  expect(r.phrase).toBeTruthy();
  expect(r.boutons.map((b) => b.cle)).not.toContain('plus_d_aide');
  // Le levier existe toujours dans le moteur : c'est bien le plan qui l'écarte.
  expect(M.reactionAuRate({ niveau: 'serie', role: 'travail', charge: -40, corps: true, aide: true, reps: 0, vise: 8, bas: 8, haut: 12, rang: 1, derniere: false, reglage: 'normal', objectif: 'les_deux', materiel: 'machine' }).leviers).toEqual(['plus_d_aide']);
});
