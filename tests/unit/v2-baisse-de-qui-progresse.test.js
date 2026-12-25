/** @jest-environment node */
//
// 24/12/2026 (specs/deltas/2026-12-24-baisse-de-qui-progresse.md) — LE COACH NE BAISSE PAS LA CHARGE DE QUI PROGRESSE : une rep gagnée sur n'importe quelle série est un gain, et une séance demandée dans une
// autre zone n'est pas une séance ratée dans celle d'aujourd'hui. Les cas de la relecture de nuit (NCO-1, NCO-2, NCO-3). Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const jour = (i) => new Date(Date.UTC(2026, 8, 1 + i * 4, 17)).toISOString();
// `h` : `[[charge, [reps…], réserve]]`.
const consigne = (h, extra) => {
  const g = h.map(([kg, reps, r], i) => ({ seance: { id: 'H' + i, debut: jour(i) }, series: reps.map((n, k) => ({ id: i + '-' + k, session_id: 'H' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail',
    charge_kg: kg, reps: n, rpe: null, ressenti: r === undefined ? null : 'reste_' + r, validee_a: new Date(Date.parse(jour(i)) + k * 18e4).toISOString() })) }));
  return M.consigneDExercice(g, {}, jour(h.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'muscle', debutant: false,
    anciennete: '1_3_ans', seancesSousConsigne: h.map((_, i) => 'H' + i) }, extra || {})).consigne;
};
const recul = (h, extra) => (consigne(h, extra).fondement || {}).recul || null;
const MACHINE = { equipement: 'machine', pas: 5 };

describe('une rep gagnée sur n’importe quelle série est un gain', () => {
  const avant = [[80, [12, 12, 12]], [80, [12, 12, 12]]];
  test('⚠️ DISCRIMINANT — 82,5 kg × 8, 8, 6 puis 8, 7, 6 puis 8, 8, 8 : la meilleure séance à cette charge, elle reste', () => {
    const c = consigne(avant.concat([[82.5, [8, 8, 6]], [82.5, [8, 7, 6]], [82.5, [8, 8, 8]]]));
    expect((c.fondement || {}).recul || null).toBeNull();
    expect(c.ligne.charge).toBe(82.5);
  });
  test('⚠️ DISCRIMINANT — machine, 25 kg × 7, 7, 5 puis 7, 7, 6 puis 7, 7, 7 sans marge : le gros cran avance, il reste', () => {
    const base = [[20, [12, 12, 12]], [20, [12, 12, 12]], [25, [7, 7, 5], 0], [25, [7, 7, 6], 0], [25, [7, 7, 7], 0]];
    expect(recul(base, MACHINE)).toBeNull();
    expect(recul(base.concat([[25, [7, 7, 6], 0], [25, [7, 7, 7], 0]]), MACHINE)).toMatchObject({ cause: 'hors_zone', depuis: 25 });   // il n'avance plus : égaler n'est pas dépasser
  });
  test('à nombre de séries égal : une quatrième série n’est pas une rep gagnée, une série de moins ne cache pas un gain', () => {
    expect(recul(avant.concat([[82.5, [8, 8, 6]], [82.5, [8, 8, 6, 6]]]))).toMatchObject({ cause: 'hors_zone' });
    expect(recul(avant.concat([[82.5, [8, 7, 6, 6]], [82.5, [8, 7, 7]]]))).toBeNull();
  });
});

describe('une séance se juge dans la zone où elle a été demandée', () => {
  const trois = [[25, [8, 8, 8]], [25, [8, 8, 8]], [25, [8, 8, 8]]], mix = { H0: ['mix'], H1: ['mix'], H2: ['mix'] };
  const lignes = [{ exercise_slug: 'x', zone: 'mix', corrigee_a: new Date(Date.parse(jour(0)) - 864e5).toISOString() }, { exercise_slug: 'x', zone: 'hypertrophie', corrigee_a: new Date(Date.parse(jour(3)) - 864e5).toISOString() }];
  const h = trois.concat([[25, [8, 8, 8]]]);
  test('⚠️ DISCRIMINANT — trois séances réussies en 6-8, la zone passe à 9-12, une séance à 8 : la charge reste (la zone lue dans les paris)', () => {
    expect(recul(h, Object.assign({ correction: 'hypertrophie', zonesRecues: Object.assign({ H3: ['hypertrophie'] }, mix) }, MACHINE))).toBeNull();
    expect(recul(h.map((x) => [80, x[1]]), { correction: 'hypertrophie', zonesRecues: Object.assign({ H3: ['hypertrophie'] }, mix) })).toBeNull();       // à la barre aussi
  });
  test('⚠️ DISCRIMINANT — sans pari connu, la zone choisie ce jour-là le dit', () => {
    expect(recul(h, Object.assign({ correction: 'hypertrophie', correctionsDeZone: lignes }, MACHINE))).toBeNull();
  });
  test('la suite repart au changement : deux séances sans gain DANS la nouvelle zone baissent, et la phrase ne compte que celles-là', () => {
    const r = recul([0, 1, 2, 3, 4].map(() => [80, [8, 8, 8]]), { correction: 'hypertrophie', zonesRecues: Object.assign({ H3: ['hypertrophie'], H4: ['hypertrophie'] }, mix) });
    expect(r).toMatchObject({ cause: 'hors_zone', depuis: 80, seances: 2 });
  });
});

describe('l’app lit la zone reçue dans les paris de consigne', () => {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const bloc = app.slice(app.indexOf('  var zonesDuCompte = {'), app.indexOf('  // ── MOTEUR §14.4 (49-U14) — L\'ESCALIER : CE QUE'));
  test('les paris du compte et ceux de l’appareil, par exercice et par séance ; un pari d’un autre module ou sans zone ne dit rien', () => {
    const pari = (s, zone, plus) => Object.assign({ module: M.MODULE_CONSIGNE, exercise_slug: 'x', session_id: s, zone }, plus || {});
    const ctx = { Moteur: M, local: { parisLegers: [pari('A', 'mix'), pari('A', 'mix'), pari('B', 'volume'), pari('C', null), pari('D', 'mix', { module: 'escalier' }), pari('E', 'mix', { exercise_slug: 'y' }),
      pari('H', undefined, { borne_basse: 6 })],   // une copie d'avant le 25/12/2026 : sans zone, elle ne dit rien
      // La réaction à une série ratée a remplacé la fourchette (3 à 5) : la zone demandée reste Mix.
      predictions: [6, 3].map((bas) => ({ module: M.MODULE_CONSIGNE, exercise_slug: 'x', borne_basse: bas, fondement: { seance: 'F', zone: 'mix' } })) } };
    vm.createContext(ctx); vm.runInContext(bloc, ctx);
    expect(JSON.parse(vm.runInContext("JSON.stringify(zonesRecues('x'))", ctx))).toEqual({ A: ['mix'], B: ['volume'], F: ['mix'] });
    ctx.local = { parisLegers: [pari('G', 'series_longues')], predictions: [] };   // une synchronisation remplace la liste : rien d'avant ne reste
    expect(JSON.parse(vm.runInContext("JSON.stringify(zonesRecues('x'))", ctx))).toEqual({ G: ['series_longues'] });
  });
  test('la synchronisation la descend', () => {
    const donnees = fs.readFileSync(path.join(__dirname, '../../v2/js/donnees.js'), 'utf8');
    expect(donnees.slice(donnees.indexOf('  function seancesAvecPari()'), donnees.indexOf('  function parisEscalier()'))).toContain('zone:fondement->>zone');
  });
});

describe('le récap de fin : trois tractions à 0 rep ne sont pas du cardio', () => {
  ['semaine', 'bilan', 'seance'].forEach((f) => require('../../v2/js/' + f + '.js'));
  const faits = require('../../v2/js/faits.js').creer();
  const T = { slug: 'tractions', nom: 'Tractions', mesure: 'reps', categorie: 'force', nature: 'poids_du_corps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [], stabilisateurs: [] };
  test('⚠️ DISCRIMINANT — la ligne « cardio » reste vide', () => {
    // Le récap lit les séries de la SÉANCE (`Seance.toutesLesSeries`), jamais celles du corpus.
    const recap = (reps) => {
      const series = [reps, reps, reps].map((n, i) => ({ id: 't' + i, rang: i + 1, type_serie: 'travail', charge_kg: null, reps: n, validee_a: jour(0) }));
      const se = { id: 'S', debut: jour(0), fin: jour(1), exercices: [{ exercise_slug: 'tractions', series }] };
      return faits.recapDeLaSeance({ seances: [se], series: [], exercices: [T], catalogue: () => ({ tractions: T }), seriesDe: () => [] }, se);
    };
    expect(recap(5).exercices).toBe(1);   // la fixture passe bien par le récap
    expect(recap(0).exercices).toBe(0);
    expect(recap(0).cardio).toEqual([]);
  });
});
