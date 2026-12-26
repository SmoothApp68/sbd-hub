/** @jest-environment node */
//
// 26/12/2026 (specs/deltas/2026-12-26-phrase-qui-n-arrete-rien.md) — après une série à fond, l'état du calcul prudent vient avec ses charges ; et une
// phrase que la règle ne sait pas rédiger n'empêche jamais la séance de s'ouvrir.

['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const DEPART = Date.UTC(2026, 2, 2, 17);
const LE = (i) => new Date(DEPART + i * 7 * 86400000).toISOString();
const lire = (zone, seances) => M.consigneDExercice(seances.map((l, i) => ({ seance: { id: 'S' + i, debut: LE(i), routine_id: 'R', gestes: [] },
  series: l.map(([kg, reps, r], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps, ressenti: r || null, validee_a: LE(i) })) })),
{}, LE(seances.length), { slug: 'x', mesure: 'charge_reps', equipement: 'haltere', reglage: 'franc', intention: 'progresser', edition: false, objectif: 'force', debutant: false,
  anciennete: '1_3_ans', seancesSousConsigne: seances.map((_, i) => 'S' + i), zonePlan: zone, correction: zone, zonesDeRoutine: { R: zone },
  zonesRecues: Object.fromEntries(seances.map((_, i) => ['S' + i, [zone]])) });
const dit = (r) => r.libelles.gris.replace(/[\u00a0\u202f]/g, ' ');

describe('après une série à fond, une consigne qui n’a que sa ligne haute', () => {
  test('⚠️ DISCRIMINANT — le calcul prudent met toute la séance à cette charge : rien n’est « en plus », l’état et la phrase restent ceux des reps faites', () => {
    // l'essai à 17 kg raté fait dire « ta zone s'étire » au calcul prudent ; sa ligne n'était pas reprise, et la phrase lisait une ligne vide
    const r = lire('mix', [[[15, 8], [15, 8]], [[17, 2], [15, 6]], [[13, 8], [13, 8]], [[15, 7, 'reste_0'], [13, 7]]]);
    expect(r.consigne).toMatchObject({ etat: 'rejoint', n: 2, ligne: null, haut: { charge: 15, vise: 7, k: 2 } });
    expect(dit(r)).toBe('Ta dernière série à 13 kg passe à 15 kg.');
    expect(r.libelles.panne).toBeUndefined();
  });
  test('⚠️ DISCRIMINANT — le calcul prudent garde une série dessous : elle a sa ligne, et la phrase dit vrai', () => {
    const r = lire('mix', [[[13, 8], [13, 6]], [[13, 8], [13, 8]], [[15, 7, 'reste_0'], [13, 6]]]);
    expect(r.consigne).toMatchObject({ etat: 'attend', n: 2, ligne: { charge: 13 }, haut: { charge: 15, vise: 7, k: 1 } });
    expect(dit(r)).toMatch(/^Ta série restée à 13 kg passera à 15 kg quand/);
  });
});

describe('une phrase qui ne sait pas se rédiger n’empêche jamais la séance de s’ouvrir', () => {
  // la panne est posée le temps d'un calcul : dans le mot du jour (la phrase grise), puis dans une phrase du plan
  const enPanne = (objet, nom, fn) => { const vrai = objet[nom]; objet[nom] = () => { throw new TypeError('phrase en panne'); }; try { return fn(); } finally { objet[nom] = vrai; } };
  const SEANCES = [[[15, 8], [15, 8]], [[15, 8], [15, 7]]];

  test('⚠️ DISCRIMINANT — la phrase grise : les charges restent, la phrase manque, la panne se garde avec son endroit', () => {
    const sain = lire('mix', SEANCES);
    const r = enPanne(globalThis.THModele, 'quand', () => lire('mix', SEANCES));
    expect(sain.libelles.panne).toBeUndefined();
    expect(sain.libelles.gris).not.toBe('');
    expect(r.consigne).toEqual(sain.consigne);
    expect(r.libelles).toMatchObject({ jaune: sain.libelles.jaune, gris: '', panne: { message: 'phrase en panne', pile: expect.stringContaining('.js:') } });
  });
  test('⚠️ DISCRIMINANT — le plan s’ouvre, garde ses lignes et son en-tête, et la vérification le rapporte', () => {
    const r = lire('mix', SEANCES);
    let n = 0; const id = () => 's' + (++n);
    const se = S.ajouterExercice(S.creer({ id: 'J', userId: 'u', idSerie: id }), 'x', id, { series: 2 });
    const plan = () => T.planDeSeance({ seance: { id: 'J', debut: LE(2), edition: false, exercices: se.exercices }, reglage: 'franc', paris: [], suites: {},
      consignes: { x: Object.assign({}, r, { nonLues: [{ debut: LE(1), jour: '2026-03-09', cause: 'sans_coach' }] }) } });
    const sain = plan().exercices[0];
    const casse = enPanne(M, 'pourquoiNonLues', plan);
    const x = casse.exercices[0];
    expect(sain.pannes).toBe(null);
    expect(x.lignes.map((l) => [l.charge, l.reps])).toEqual(sain.lignes.map((l) => [l.charge, l.reps]));
    expect(x.entete.jaune).toEqual(sain.entete.jaune);
    expect(x.pannes).toEqual([{ message: 'phrase en panne', pile: expect.stringContaining('.js:') }]);
    expect(T.verifierPhrases(casse).map((e) => e.cause)).toContain('phrase_en_panne');
  });
});
