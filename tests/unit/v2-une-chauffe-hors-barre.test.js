/** @jest-environment node */
//
// 23/12/2026 (MOTEUR §9.15 et §9.41, delta « Une seule chauffe hors barre à 9 reps et plus », I323 ; oui d'Aurélien) — presse 200 kg × 10 :
// (26/12/2026 : cette chauffe est à 75 %, 80 au plus, × 5 ; elle était à 70 % au plus × 3) une chauffe au lieu de quatre. La barre, les charges à 8 reps ou moins et les lignes que la personne a posées ne bougent pas.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/semaine.js');
require('../../v2/js/generateur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/faits.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const P = M.propositionDeChauffes;
const presse = (extra) => Object.assign({ equipement: 'machine', reference: 200, cran: 5, reps: 10, premier: true, duCoach: true }, extra || {});
const lg = (e) => P(presse(e)).lignes;

describe('la règle : hors barre, à 9 reps et plus, une seule chauffe quand le coach choisit', () => {
  test('DISCRIMINANT — presse 200 × 10 : 150 × 5 (avant le 23/12 : 65 × 6 · 95 × 6 · 120 × 3 · 150 × 3)', () => {
    expect(lg()).toEqual([[150, 5]]);
  });
  test('DISCRIMINANT — machine, Smith, poulie, haltères, un haltère : une seule, à 80 % au plus (26/12/2026 ; 70 avant), à toute charge', () => {
    ['machine', 'machine_smith', 'poulie', 'haltere', 'haltere_seul'].forEach((equipement) => {
      [14, 20, 40, 60, 100, 160, 250].forEach((reference) => {
        [9, 10, 12, 15, 20].forEach((reps) => {
          const l = lg({ equipement, reference, reps, cran: 2 });
          expect(l.length).toBe(1);
          expect(l[0][0]).toBeGreaterThan(0);
          expect(l[0][0]).toBeLessThanOrEqual(0.80 * reference + 1e-9);
        });
      });
    });
  });
  test('la frontière est celle des bandes de reps : à 8 reps la montée reste, à 9 une seule', () => {
    expect(lg({ reps: 8 }).length).toBeGreaterThan(1);
    expect(lg({ reps: 9 }).length).toBe(1);
  });
  test('la barre ne bouge pas : squat 135 × 10 garde 20 × 10 · 70 × 6 · 100 × 3', () => {
    expect(P({ equipement: 'barre', reference: 135, reps: 10, premier: true, duCoach: true }).lignes).toEqual([[20, 10], [70, 6], [100, 3]]);
  });
  test('sans reps connues, rien ne change : on ne devine pas la bande', () => {
    expect(lg({ reps: null }).length).toBeGreaterThan(1);
  });
  test('DISCRIMINANT — pour tous : proposée à qui a écrit sa routine, en Forme, et demandée par « + Chauffe » (I185)', () => {
    expect(P(presse({ duCoach: false })).lignes).toEqual([[150, 5]]);
    expect(P(presse({ duCoach: false, premier: false, forme: true, deja_sollicite: true })).lignes).toEqual([[130, 5]]);   // le muscle a déjà travaillé : plus petite
    expect(P(presse({ demande: true })).lignes).toEqual([[150, 5]]);
  });
  test('les lignes que la personne a posées sont gardées : 4 lignes, 4 marches, la dernière à 75 %, comme le coach', () => {
    const r = M.chauffesDe({ equipement: 'machine', reference: 200, cran: 5, reps: 10, routine: [null, null, null, null] });
    expect(r.lignes.map((l) => l.charge).filter((c) => c !== null).length).toBe(4);
    expect(r.lignes[3].charge).toBe(150);
  });
  test('la chauffe suit la charge du JOUR : 250 tapés au lieu de 200 → 185, sans marche de plus', () => {
    expect(lg({ reference: 250, referencePlan: 200, referenceSource: 'saisie' })).toEqual([[185, 5]]);
  });
  test('un muscle déjà échauffé : toujours rien hors barre', () => {
    expect(P(presse({ premier: false, deja_sollicite: true })).mode).toBe('rien');
  });
});

describe('« C’est mon maximum » : la même chauffe, et une raison qui dit vrai', () => {
  test('DISCRIMINANT — le Pourquoi ne dit plus « Ton temps est compté » d’une chauffe que tout le monde a', () => {
    const r = P(presse({ tempsMax: true }));
    expect(r.lignes).toEqual([[150, 5]]);
    expect(M.pourquoiDesChauffes(r)).not.toMatch(/temps est compté/);
  });
  test('la barre à 9 reps et plus reste resserrée par le temps, et le dit', () => {
    const r = P({ equipement: 'barre', reference: 135, reps: 10, premier: true, duCoach: true, tempsMax: true });
    expect(r.lignes.length).toBe(1);
    expect(M.pourquoiDesChauffes(r)).toMatch(/Ton temps est compté : une seule\./);
  });
  test('une isolation en tête, temps compté : rien, comme avant', () => {
    expect(P(presse({ tempsMax: true, isolation: true, premierExercice: true, reference: 40 })).mode).toBe('rien');
  });
});

describe('le Pourquoi', () => {
  test('DISCRIMINANT — une chauffe seule se dit telle quelle, avec le geste qui en ajoute (avant : « la dernière chauffe est à … »)', () => {
    expect(sp(M.pourquoiDesChauffes(P(presse())))).toBe('Dans le programme que je t’ai construit, je choisis tes chauffes. Tes séries visent 10 reps : une seule chauffe, à 150 kg, ' +
      '75 % de 200 kg. « + Chauffe » en ajoute une. Ces pourcentages sont un repère de coach, pas une règle prouvée.');
  });
  test('sans reps connues : la phrase commence par une majuscule ; plusieurs chauffes : « la dernière »', () => {
    expect(sp(M.pourquoiDesChauffes(P(presse({ reps: null, reference: 30, cran: 10 }))))).toMatch(/ Une seule chauffe, à 20 kg, 67 % de 30 kg\./);
    expect(sp(M.pourquoiDesChauffes(P({ equipement: 'barre', reference: 135, reps: 4, premier: true })))).toMatch(/: la dernière chauffe est à 120 kg, 89 % de 135 kg\. Ces/);
  });
});

describe('au plan', () => {
  const PRESSE = { nom: 'Presse à cuisses', equipement: 'machine', mesure: 'charge_reps', cran: 5, muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['ischio_jambiers'], muscles_stabilisateurs: [] };
  let n = 0;
  const id = () => 'p' + (++n);
  const jouer = (se, extra, vise) => {
    const k = { etat: 'progression', zone: 'hypertrophie', palier: 200, niveau: vise || 10, n: 3, ligne: { charge: 200, vise: vise || 10 }, haut: null, fondement: {} };
    const e = Object.assign({ seance: { id: 'S1', debut: '2026-10-20T10:00:00+00:00', edition: false, exercices: se.exercices, gestes: se.gestes || [] },
      consignes: { presse: { consigne: k, libelles: M.libellesConsigne(k), pas: 5 } }, catalogue: { presse: PRESSE }, reglage: null, paris: [], suites: {}, chauffesDuCoach: { presse: true } }, extra || {});
    const p = T.planDeSeance(e);
    return { e, p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  };
  const neuve = () => S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'presse', id, { series: 3 });
  const charges = (x) => x.lignes.filter((l) => l.type === 'echauffement').map((l) => (l.fantome ? l.fantome.charge : null));

  test('DISCRIMINANT — le programme du coach pose UNE chauffe (la durée dite lit ce nombre), sans erreur d’invariant', () => {
    const r = jouer(neuve());
    expect(r.x.proposition.mode).toBe('auto');
    expect(r.x.proposition.lignes).toEqual([[150, 5]]);
    expect(r.x.surDemande.lignes).toEqual([[150, 5]]);
    expect(r.erreurs).toEqual([]);
  });
  test('posée par le coach, sa ligne garde la charge proposée ; « + Chauffe » en ajoute une au-dessus, puis dit qu’il n’y a plus de place', () => {
    let se = S.noterGeste(S.insererChauffes(neuve(), 0, jouer(neuve()).x.proposition.lignes, id), { geste: 'chauffes_auto', slug: 'presse', programme: true });
    expect(charges(jouer(se).x)).toEqual([150]);
    const plus = (q) => { const i = id(); return S.noterGeste(S.insererChauffes(q, 0, [[null, null]], () => i), { geste: 'chauffe_plus', slug: 'presse', serie: i }); };
    se = plus(se);
    const r1 = jouer(se);
    expect(charges(r1.x)).toEqual([150, 175]);
    expect(r1.erreurs).toEqual([]);
    const r2 = jouer(plus(se));
    expect(r2.erreurs).toEqual([]);
  });
  test('I323 — deux chauffes hors barre à 10 reps : une erreur ; à 8 reps, non', () => {
    const r = jouer(neuve());
    r.p.exercices[0].proposition.lignes = [[100, 6], [150, 3]];
    r.p.exercices[0].surDemande = null;
    expect(T.verifierPlan(r.p, r.e).erreurs.join('\n')).toMatch(/^I323 — .*compte 2 chauffes hors barre à 10 reps/m);
    const h = jouer(neuve(), null, 8);
    expect(h.x.proposition.lignes.length).toBeGreaterThan(1);
    expect(h.erreurs).toEqual([]);
  });
});
