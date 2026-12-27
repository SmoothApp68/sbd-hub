/**
 * Un essai raté là où la charge passe avant les reps (spécialité Force, barres en Lourd) : les reps du programme restent, l'essai revient
 * quand la personne a de quoi le tenir. Spec : v2-atelier/specs/deltas/2026-12-27-essai-rate-en-force.md.
 */
'use strict';
const path = require('path');
const V2 = path.join(__dirname, '..', '..', 'v2', 'js');
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require(path.join(V2, f + '.js')));
const M = require(path.join(V2, 'moteur.js'));

const COUCHE = 'developpe_couche_barre';
const jour = (n) => new Date(Date.UTC(2026, 9, 1 + n * 4, 17)).toISOString();
const seance = (i, series) => ({
  seance: { id: 'S' + i, debut: jour(i), routine_id: 'R', gestes: [] },
  series: series.map(([kg, reps, ressenti], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: COUCHE, rang: k + 1, type_serie: 'travail', charge_kg: kg, reps: reps, ressenti: ressenti || null, validee_a: jour(i) })),
});
const consigne = (passe, objectif, autres) => M.consigneDExercice(passe, {}, jour(passe.length), Object.assign({
  slug: COUCHE, mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: objectif || 'force', debutant: false,
  anciennete: '1_3_ans', isolation: false, famille: global.THModele.BARRES[1], correction: 'lourd', correctionsDeZone: [],
  prudence: M.prudenceDeMontee({ debutant: false, objectif: objectif || 'force' }), seancesSousConsigne: passe.map((x) => x.seance.id),
}, autres || {}));
const pleine = (e) => [[100, 5, e], [100, 5, e], [100, 5, e]];
// 100 kg × 5 tenus deux fois, puis 102,5 kg essayé à la dernière série et raté.
const passe = (e) => [seance(0, pleine('reste_1')), seance(1, pleine('reste_1')), seance(2, [[100, 5], [100, 5, e], [102.5, 2, 'reste_0']])];
const suite = (e, n) => { const p = passe(e); for (let i = 0; i < n; i++) p.push(seance(3 + i, pleine(e))); return p; };

describe('un essai raté en Force', () => {
  test('les reps du programme restent : 5, jamais 6, 7 ou 8', () => {
    [['reste_0', 0], ['reste_0', 3], ['reste_1', 0], [null, 0], [null, 1]].forEach(([effort, n]) => {
      const k = consigne(suite(effort, n)).consigne;
      expect([k.etat, k.ligne.charge, k.ligne.vise]).toEqual(['etirement', 100, 5]);
    });
  });
  test('la séance d’après n’est jamais un nouvel essai, même avec de la marge', () => {
    [null, 'reste_1', 'reste_2', 'reste_3_plus'].forEach((e) => expect(M.ligneQuiEssaie(consigne(passe(e)).consigne)).toBeNull());
  });
  test('une rep en réserve à la dernière série : l’essai revient', () => {
    const r = consigne(suite('reste_1', 1));
    expect([r.consigne.fondement.monte.cause, M.ligneQuiEssaie(r.consigne).charge]).toEqual(['retest', 102.5]);
    expect(r.libelles.gris.replace(/[\u00a0\u202f]/g, ' ')).toMatch(/On retente 102,5 kg × 3/);
    expect(M.pourquoiConsigne(r.consigne, 'normal').etat.replace(/[\u00a0\u202f]/g, ' ')).toMatch(/^Tu avais de la marge : on retente 102,5 kg × 3\./);
  });
  test('sans effort noté : après deux séances réussies en entier, pas une', () => {
    expect(M.ligneQuiEssaie(consigne(suite(null, 1)).consigne)).toBeNull();
    expect(M.ligneQuiEssaie(consigne(suite(null, 2)).consigne).charge).toBe(102.5);
  });
  test('à fond à chaque fois : pas d’essai, et la phrase ne promet que la marge', () => {
    const r = consigne(suite('reste_0', 5));
    expect(M.ligneQuiEssaie(r.consigne)).toBeNull();
    expect(JSON.stringify(r)).not.toContain('séances réussies en entier');
  });
  test('au second essai raté, il faut deux reps de réserve', () => {
    const deux = suite('reste_1', 1).concat([seance(4, [[100, 5], [100, 5, 'reste_1'], [102.5, 2, 'reste_0']])]);
    expect(M.ligneQuiEssaie(consigne(deux.concat([seance(5, pleine('reste_1'))])).consigne)).toBeNull();
    expect(M.ligneQuiEssaie(consigne(deux.concat([seance(5, pleine('reste_2'))])).consigne).charge).toBe(102.5);
  });
  test('au but Muscle, les reps montent d’abord, comme avant', () => {
    const k = consigne(suite('reste_1', 1), 'muscle').consigne;
    expect(k.fondement.chargeDabord).toBeUndefined();
    expect(k.ligne.vise).toBeGreaterThan(5);
  });
});
