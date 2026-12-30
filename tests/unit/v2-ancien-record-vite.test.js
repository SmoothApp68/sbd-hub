/** @jest-environment node */
//
// « ANCIEN RECORD », LU DEPUIS LA DERNIÈRE SÉANCE (specs/deltas/2026-12-27-ancien-record-lu-par-la-fin.md).
//
// La fiche recalculait les records de TOUTES les séances d'un exercice pour n'en garder que le dernier. Elle part de la dernière et s'arrête à la première
// trouvée. Ce fichier tient les deux moitiés de la promesse : la MÊME réponse qu'en lisant tout, et l'arrêt.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/jeu.js');
require('../../v2/js/bilan.js');
require('../../v2/js/palier.js');
require('../../v2/js/seance.js');
const Faits = require('../../v2/js/faits.js');

const CATALOGUE = {
  barre: { slug: 'barre', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre' },
  halteres: { slug: 'halteres', nom: 'Développé (Haltères)', mesure: 'charge_reps', charge: 'externe', equipement: 'haltere' },
  leste: { slug: 'leste', nom: 'Tractions', mesure: 'charge_reps', charge: 'poids_du_corps', equipement: 'poids_du_corps', coef_pdc: 1 },
  assiste: { slug: 'assiste', nom: 'Tractions assistées', mesure: 'charge_reps', charge: 'assistance', equipement: 'machine', coef_pdc: 1 },
  jamais: { slug: 'jamais', nom: 'Presse', mesure: 'charge_reps', charge: 'externe', equipement: 'machine' },
  duree: { slug: 'duree', nom: 'Gainage', mesure: 'duree', charge: 'aucune', equipement: 'poids_du_corps' }
};
const SLUGS = Object.keys(CATALOGUE);

// Un historique long et inventé, tiré d'un générateur fixe. Dedans : des montées, des retours en arrière, des décharges, des charges égales, des séances au même
// début exact, d'autres importées dans le désordre, des échauffements, des séries vides ; un exercice que rien ne bat jamais (« jamais » descend).
function historique(graine, nbSeances) {
  let x = graine; const alea = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  const seances = [], series = []; let id = 0;
  const niveau = { barre: 80, halteres: 30, leste: 0, assiste: -40, jamais: 200, duree: 0 };
  for (let i = 0; i < nbSeances; i++) {
    const jumelle = i > 0 && alea() < 0.15;
    const debut = jumelle ? seances[i - 1].debut : new Date(Date.UTC(2024, 0, 2 + i * 2, 17, Math.floor(alea() * 60))).toISOString();
    const legere = i % 9 === 8;
    seances.push({ id: 'se' + i, debut, fin: debut, statut: 'terminee', source: alea() < 0.3 ? 'import_hevy' : 'app' });
    SLUGS.forEach((slug) => {
      if (alea() < 0.35) return;
      if (alea() < 0.2) niveau[slug] += slug === 'jamais' ? -2.5 : 2.5;
      if (slug !== 'jamais' && alea() < 0.05) niveau[slug] -= 7.5;
      const charge = slug === 'assiste' ? Math.min(-2.5, niveau[slug]) : Math.max(0, niveau[slug]);
      for (let k = 0; k < 3; k++) {
        series.push({ id: 's' + (++id), session_id: 'se' + i, exercise_slug: slug, rang: k, type_serie: k === 0 && alea() < 0.3 ? 'echauffement' : 'travail',
          charge_kg: slug === 'duree' ? null : alea() < 0.03 ? null : charge * (legere ? 0.9 : 1), reps: slug === 'duree' ? null : 4 + Math.floor(alea() * 7),
          duree_s: slug === 'duree' ? 30 + Math.floor(alea() * 60) : null });
      }
    });
  }
  return { seances, series };
}
function corpusDe(h, ordre) {
  const parSeance = {};
  h.series.forEach((s) => { (parSeance[s.session_id] = parSeance[s.session_id] || []).push(s); });
  return { seances: ordre(h.seances.slice()), series: h.series, exercices: Object.values(CATALOGUE), journal: [], pesees: [{ date: '2024-01-01', poids_kg: 80 }],
    seriesDe: (id) => parSeance[id] || [], catalogue: () => CATALOGUE };
}
// La lecture de référence : toutes les séances, dans l'ordre, la dernière trouvée gagne. Elle passe par les médailles de chaque séance.
function enLisantTout(faits, c, slug) {
  let dernier = null;
  faits.seancesAvecSeries(c).filter((se) => se.series.some((s) => s.exercise_slug === slug))
    .sort((a, b) => String(a.debut).localeCompare(String(b.debut))).forEach((se) => {
      faits.recordsDeLaSeance(c, se).filter((m) => m.slug === slug).forEach((m) => m.records.forEach((r) => {
        if (r.type === 'charge_max' && r.ancien !== null && r.ancien !== undefined) dernier = { ancien: r.ancien, valeur: r.valeur, debut: se.debut };
      }));
    });
  return dernier;
}
const recente = (l) => l.sort((a, b) => b.debut.localeCompare(a.debut));
const melangee = (l) => l.map((s, i) => [((i * 7919) % 104729) % 97, s]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);

describe('« Ancien record » : la même réponse qu’en lisant toutes les séances', () => {
  test.each([[1, 160], [7, 160], [42, 160], [2026, 160]])('historique %i, %i séances, rangées ou dans le désordre', (graine, combien) => {
    const h = historique(graine, combien);
    [recente, melangee].forEach((ordre) => {
      const faits = Faits.creer(), c = corpusDe(h, ordre);
      const vus = SLUGS.map((slug) => { const v = faits.ancienRecordDeLExercice(c, slug); expect({ slug, v }).toEqual({ slug, v: enLisantTout(faits, c, slug) }); return v; });
      expect(vus[SLUGS.indexOf('barre')]).not.toBe(null);
      expect(vus[SLUGS.indexOf('leste')]).not.toBe(null);
      expect(vus[SLUGS.indexOf('jamais')]).toBe(null);
    });
  });

  // Deux séances au même début exact, chacune bat la charge d'avant : la réponse est celle de la dernière dans l'ordre d'origine, dans un sens comme dans l'autre.
  test('deux séances au même début : la même des deux', () => {
    const J = (d) => d + 'T10:00:00.000Z';
    const s = (id, se, kg) => ({ id, session_id: se, exercise_slug: 'barre', type_serie: 'travail', charge_kg: kg, reps: 5 });
    const h = { seances: [{ id: 'a', debut: J('2026-01-05') }, { id: 'b', debut: J('2026-02-02') }, { id: 'c', debut: J('2026-02-02') }].map((x) => Object.assign({ fin: x.debut, statut: 'terminee' }, x)),
      series: [s('1', 'a', 100), s('2', 'b', 110), s('3', 'c', 120)] };
    const valeurs = [(l) => l, (l) => l.reverse()].map((ordre) => {
      const faits = Faits.creer(), c = corpusDe(h, ordre), v = faits.ancienRecordDeLExercice(c, 'barre');
      expect(v).toEqual(enLisantTout(faits, c, 'barre'));
      return v.valeur;
    });
    expect(valeurs).toEqual([120, 110]);
  });
});

test('elle s’arrête à la première trouvée : les séances d’avant ne sont pas relues', () => {
  const debut = (i) => new Date(Date.UTC(2024, 0, 1 + i * 3, 10)).toISOString();
  const h = { seances: [], series: [] };
  for (let i = 0; i < 100; i++) {
    h.seances.push({ id: 'se' + i, debut: debut(i), fin: debut(i), statut: 'terminee' });
    h.series.push({ id: 's' + i, session_id: 'se' + i, exercise_slug: 'barre', type_serie: 'travail', charge_kg: i < 98 ? 60 + i : 100, reps: 5 });
  }
  const espion = jest.spyOn(Modele, 'recordsBattus');
  const v = Faits.creer().ancienRecordDeLExercice(corpusDe(h, recente), 'barre');
  expect(v).toMatchObject({ ancien: 156, valeur: 157, debut: debut(97) });
  expect(espion.mock.calls.length).toBe(3);
  espion.mockRestore();
});
