/** @jest-environment node */
//
// 55-1 — LE BILAN DU MOIS (MOTEUR §9.23, ECRAN-SAISIE §7 bis.14).
//
//   1. la phrase des paris (« Sur 10 paris vérifiés, le coach en a tenu 9. ») ;
//   2. le volume et les séries de travail des mois du fichier (`volumeDetail`, `compteSeriesTravail`) ;
//   3. le mois écoulé, et les routes du bilan et des records.
//
// 26/12/2026 : `bilanDuMois` n'avait plus de lecteur (la story du mois lit `faits.bilanDePeriode`), il est retiré.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
const S = require('../../v2/js/semaine.js');
const B = require('../../v2/js/bilan.js');
const R = require('../../v2/js/routeur.js');
const F = require('./fixtures/cas-55-1-records.json');

const COL = F.colonnes_serie;
const serieDe = (t) => ({ exercise_slug: t[COL.indexOf('slug')], type_serie: t[COL.indexOf('type')],
  charge_kg: t[COL.indexOf('kg')], reps: t[COL.indexOf('reps')] });

describe('§9.23 — le volume et les séries, sur les mois du fichier', () => {
  F.autres.bilan_du_mois.forEach((c) => {
    test(c.mois, () => {
      const series = [].concat(...c.seances.filter((s) => B.cleMois(s.debut) === c.mois).map((s) => s.series.map(serieDe)));
      expect({ series: S.compteSeriesTravail(series), volume_kg: B.volumeDetail(series).kg })
        .toEqual({ series: c.attendu.series, volume_kg: c.attendu.volume_kg });
    });
  });
});

describe('§9.23 — la phrase des paris', () => {
  F.autres.phrase_paris.forEach((c) => {
    test(c.verifies + ' vérifiés, ' + c.tenus + ' tenus', () => {
      expect(B.phraseParis(c.verifies, c.tenus)).toBe(c.attendu);
    });
  });
});

describe('§9.23 — le temps du mois', () => {
  // 124 (audit du 16/10/2026, 04 #13) — la règle « tout ou rien » de l'ancien bilan (`tempsDuMois`) contredisait celle
  // des heures à la salle (97) et n'était plus lue : retirée, avec `exercicesLesPlusFaits`. Le format reste.
  test('124 — l’ancienne règle du temps et les exercices les plus faits sont retirés ; le format du temps reste', () => {
    expect(B.tempsDuMois).toBeUndefined();
    expect(B.exercicesLesPlusFaits).toBeUndefined();
    expect(require('../../v2/js/modele.js').dureeEnMinutes(130)).toBe('2 h 10');
    expect(require('../../v2/js/modele.js').dureeEnMinutes(45)).toBe('45 min');
  });
});

describe('§9.23 — le mois écoulé, et ses routes', () => {
  test('le mois écoulé est celui d\'avant aujourd\'hui, jusqu\'au dernier jour du mois suivant', () => {
    expect(B.moisEcoule(new Date(2026, 9, 6))).toBe('2026-09');
    expect(B.moisEcoule(new Date(2026, 9, 31, 23, 0))).toBe('2026-09');
    expect(B.moisEcoule(new Date(2026, 0, 3))).toBe('2025-12');
    expect(B.moisPrecedent('2026-01')).toBe('2025-12');
    expect(B.moisSuivant('2026-12')).toBe('2027-01');
  });
  test('/progression/mois et /progression/records, avec ou sans mois', () => {
    expect(R.analyser('/progression/mois')).toEqual({ vue: 'mois', params: {} });
    expect(R.analyser('/progression/mois/2026-09')).toEqual({ vue: 'mois', params: { mois: '2026-09' } });
    expect(R.analyser('/progression/records/2026-08')).toEqual({ vue: 'records', params: { mois: '2026-08' } });
    expect(R.analyser('/progression/mois/2026-13').repli).toBe('mois-invalide');
    expect(R.construire('mois', { mois: '2026-09' })).toBe('/progression/mois/2026-09');
    expect(R.construire('records', {})).toBe('/progression/records');
    expect(R.ongletDe('mois')).toBe('profil');
  });
});
