/** @jest-environment node */
//
// 27/12/2026 — LE PREMIER ESSAI D'UN DÉBUTANT (specs/deltas/2026-12-27-le-premier-essai.md, maquette validée le 26/12) : hors barre, il choisit une charge facile ; le plus petit cran n'est que le secours.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const fiche = (equipement, extra) => Object.assign({ slug: 'x', nom: 'Exercice', equipement, mesure: 'charge_reps', charge: 'externe', muscles_primaires: ['pectoraux'], muscles_secondaires: [] }, extra || {});
let n = 0; const id = () => 'q' + (++n);
const entree = (f, extra, reps) => {
  const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 3, reps_visees: reps || 10 });
  return Object.assign({ seance: { id: 'S', debut: '2026-12-01T17:00:00.000Z', edition: false, exercices: se.exercices }, consignes: { x: { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: {} }, pas: 5 } },
    catalogue: { x: f }, paris: [], suites: {}, debutant: true }, extra || {});
};
const jouer = (f, extra, reps) => { const e = entree(f, extra, reps), p = T.planDeSeance(e); return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs.filter((m) => /^I7[2-5]/.test(m)) }; };

describe('le premier essai d’un débutant', () => {
  test('⚠️ DISCRIMINANT — poulie : une charge facile à choisir, aucune proposition, la case de la ligne 1 sert de réponse', () => {
    const { x, erreurs } = jouer(fiche('poulie')), l = x.calage.libelles;
    expect([l.titre, l.question, l.pour, l.passer].map(sain)).toEqual(['Essai 1 : 10 reps faciles', 'Prends une charge qui te semble facile.', 'Dans le doute, plus légère. Tape-la dans la case KG, je pars de là.', 'Je ne sais pas : 2,5 kg']);
    expect(x.lignes.map((q) => [!!q.reponseCalage, !!q.calage])).toEqual([[true, false], [false, false], [false, false]]);
    expect(erreurs).toEqual([]);
  });
  test('les reps sont celles de l’exercice', () => expect(sain(jouer(fiche('machine'), {}, 12).x.calage.libelles.titre)).toBe('Essai 1 : 12 reps faciles'));
  test('haltères : la paire', () => {
    const l = jouer(fiche('haltere')).x.calage.libelles;
    expect(sain(l.question)).toBe('Prends deux haltères qui te semblent faciles.');
    expect(sain(l.pour)).toBe('Dans le doute, plus légers. Tape le poids des deux ensemble dans la case KG, je pars de là.');
    expect(sain(l.passer)).toMatch(/^Je ne sais pas : \S+ kg les deux$/);
  });
  test('⚠️ à la barre, rien ne change : la barre vide', () => {
    const { x } = jouer(fiche('barre'));
    expect(x.calage.demandeFacile).toBe(false);
    expect(x.lignes[0].prerempli.charge_kg).toBe(20);
    expect(sain(x.calage.libelles.pourquoi)).toMatch(/^La barre vide, pour commencer\. Tu connais déjà/);
  });
  test('⚠️ « Je ne sais pas » : le plus petit cran, sans reposer la question', () => {
    const { x, erreurs } = jouer(fiche('poulie'), { habituelles: { x: 0 } });
    expect(x.calage.demandeFacile).toBe(false);
    expect(x.lignes[0].prerempli.charge_kg).toBe(2.5);
    expect(sain(x.calage.libelles.pourquoi)).toBe('La charge la plus légère, pour commencer.');
    expect(erreurs).toEqual([]);
  });
  test('un an et plus : sa charge habituelle, ou une charge facile', () => {
    const l = jouer(fiche('poulie'), { debutant: false }).x.calage.libelles;
    expect([l.question, l.pour, l.passer].map(sain)).toEqual(['Ta charge habituelle ?', 'Pour 10 reps environ. Jamais fait ? Mets une charge facile. Tape-la dans la case KG.', 'Je ne sais pas : 2,5 kg']);
  });
  test('une aide : jamais « une charge facile » (moins d’aide, c’est plus dur)', () => {
    const { x } = jouer(fiche('machine', { charge: 'assistance' }));
    expect(x && x.calage ? x.calage.demandeFacile : false).toBe(false);
  });
});
