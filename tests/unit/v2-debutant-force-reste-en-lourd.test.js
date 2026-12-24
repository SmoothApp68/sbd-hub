/** @jest-environment node */
//
// 24/12/2026 (T02 Q23 B, décision d'Aurélien du 16/12) — LE DÉBUTANT EN FORCE RESTE SUR SES SÉRIES DE 5 : une barre que son programme écrit en 3 × 5 porte la zone Lourd. Une séance où il fait 8 reps
// fait monter la charge d'un cran ; elle ne le fait plus passer aux séries de 6 à 8. Delta : 2026-12-24-debutant-en-force-reste-en-lourd.md.

process.env.TZ = 'Europe/Paris';
const G = require('./helpers-programmes-de-reference.js');
require('../../v2/js/periode.js');
const M = global.THMoteur;
const COUCHE = global.THModele.BARRES[1];

let n = 0;
const jour = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const S = (kg, reps, ressenti) => [0, 1, 2].map(() => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti, type_serie: 'travail', exercise_slug: COUCHE }));
function consigne(seances, zone) {
  const g = seances.map((series, i) => ({ seance: { id: 'H' + i, debut: jour(i), routine_id: 'R' }, series }));
  const avant = new Date(Date.parse(jour(seances.length - 1)) + 3 * 864e5).toISOString();
  return M.consigneDExercice(g, undefined, avant, Object.assign({ famille: COUCHE, mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', edition: false, debutant: true,
    prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }), seancesSousConsigne: g.map((x) => x.seance.id) },
    zone ? { zonePlan: zone, zonePlanOrigine: 'routine', zonesDeRoutine: { R: zone } } : {})).consigne;
}

describe('le débutant en Force reste sur ses séries de 5', () => {
  test('⚠️ DISCRIMINANT — 5 reps puis 8 reps : la zone de la ligne garde Lourd et la charge monte d\'un cran ; sans elle, « nouvelle zone » à la même charge', () => {
    const faites = () => [S(37.5, 5, 'reste_2'), S(40, 8, 'reste_2')];
    const c = consigne(faites(), 'lourd');
    expect(c.etat).toBe('progression'); expect(c.zone).toBe('lourd'); expect(c.ligne.charge).toBe(42.5);
    expect(consigne(faites(), null).etat).toBe('nouvelle_zone');
  });
  // À 2 séances, le débutant a sa propre table (`FAMILLES_DEBUTANT`, soulevé en 1 × 5) : ses barres portent la même zone.
  test.each([2, 3, 4, 5])('⚠️ DISCRIMINANT — %i séances : l\'aperçu ne promet ni zones qui changent, ni décharge prévue ; la ligne dit sa zone', (jours) => {
    const e = { objectif: 'force', jours, materiel: 'salle_complete', anciennete: 'moins_1_an', phase: 'maintien', priorites: [], ecartes: [], faits: {} };
    const rs = global.THGenerateur.generer(G.catalogue(G.F.catalogue_ajouts), e);
    const barres = [].concat(...rs.map((r) => r.exercices)).filter((l) => l.lien);
    expect(barres.length).toBeGreaterThan(0);
    barres.forEach((l) => { expect(l.zone).toBe('lourd'); expect(global.THGenerateur.mentionsDeLigne(l, e)).toContain('zone Lourd (3-5)'); });
    expect(global.THGenerateur.phrasesDeLApercu(rs, e, (s) => s, rs.length).famille).toEqual([]);
  });
});
