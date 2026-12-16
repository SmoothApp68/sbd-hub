/** @jest-environment node */
//
// BILANS — « le bilan de l'année se calcule sans erreur » sur des historiques de la FORME de ceux des vrais comptes (16/12/2026) :
// séries sans reps, sans charge, charge nulle, poids du corps, élastique, assisté, lesté, exercice absent du catalogue, séance sans série,
// aucune pesée, aucune priorité, aucun `ma_salle`, un contrat Winter Arc. Rejoue le chemin d'`ouvrirBilan` (app.js) pour une année,
// le 1er janvier suivant, sur plusieurs tirages fixes : rien ne jette, tout se sérialise, la séquence 3D se monte. Des données SYNTHÉTIQUES.

process.env.TZ = 'Europe/Paris';

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
require('../../v2/js/bilans.js');
const Bilans = global.THBilans;
const Faits = require('../../v2/js/faits.js');
const Annee = require('../../v2/js/annee.js');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['dorsaux'], muscles_secondaires: [] },
  { slug: 'curl_halteres', nom: 'Curl (Haltères)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['biceps'], muscles_secondaires: [] },
  { slug: 'presse', nom: 'Presse (Machine)', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'tirage_poulie', nom: 'Tirage (Poulie)', equipement: 'poulie', mesure: 'charge_reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'tractions', nom: 'Tractions', equipement: 'aucun', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'dips_lestes', nom: 'Dips lestés', equipement: 'aucun', charge: 'ajoutee', mesure: 'charge_reps', muscles_primaires: ['triceps'], muscles_secondaires: [] },
  { slug: 'tractions_assistees', nom: 'Tractions assistées', equipement: 'machine', charge: 'assistance', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'gainage', nom: 'Gainage', equipement: 'aucun', mesure: 'duree', muscles_primaires: ['abdominaux'], muscles_secondaires: [] },
  { slug: 'planche_lestee', nom: 'Planche', equipement: 'aucun', mesure: 'duree', muscles_primaires: ['abdominaux'], muscles_secondaires: [] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);
const SLUGS = CATALOGUE.map((x) => x.slug).concat(['exercice_inconnu_du_catalogue']);
const ANNEE = Bilans.periodeDeLAnnee(2026);
const LE_1ER = new Date(2027, 0, 1, 9);

function graine(n) { let s = n >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function historique(g, o) {
  const seances = [], series = [];
  const debut = new Date(Date.UTC(o.depuis, 0, 1)), fin = new Date(Date.UTC(2026, 11, 31));
  let k = 0;
  for (let d = new Date(debut); d <= fin; d.setUTCDate(d.getUTCDate() + 1)) {
    if (g() > o.freq) continue;
    const id = 's' + (++k), jour = d.toISOString().slice(0, 10);
    seances.push({ id, debut: jour + 'T17:00:00Z', fin: jour + 'T18:00:00Z', statut: g() < 0.03 ? 'en_cours' : 'terminee' });
    const n = o.vide && g() < 0.1 ? 0 : 3 + Math.floor(g() * 20);
    for (let i = 0; i < n; i++) {
      const slug = SLUGS[Math.floor(g() * SLUGS.length)], r = g();
      series.push({ id: id + '-' + i, session_id: id, exercise_slug: slug, rang: i + 1,
        type_serie: ['travail', 'travail', 'travail', 'echauffement', 'recul', 'dropset'][Math.floor(g() * 6)],
        charge_kg: r < 0.08 ? null : r < 0.14 ? 0 : Math.round((20 + g() * 150) * 2) / 2,
        reps: g() < 0.07 ? null : g() < 0.03 ? 0 : 1 + Math.floor(g() * 20),
        duree_s: g() < 0.1 ? Math.floor(g() * 120) : null });
    }
  }
  return { seances: seances.reverse(), series };
}
function corpusDe(h, pesees, journal) {
  return { seances: h.seances, series: h.series, exercices: CATALOGUE, seriesDe: (id) => h.series.filter((x) => x.session_id === id),
    catalogue: () => INDEX, journal: journal || [], pesees: pesees || [] };
}

// Le chemin d'`ouvrirBilan` pour une année (app.js), sans le DOM.
function lireLAnnee(c, profil, pesees) {
  const f = Faits.creer();
  const autres = { pesees: pesees || [], priorites: [], compte: 'compte-test' };
  const bilan = f.bilanDePeriode(c, ANNEE, LE_1ER, autres);
  const vue = { bilan, aujourdhui: "2027-01-01", qui: 'x', trois_d: true };
  vue.ors = f.orsDeLaPeriode(c, ANNEE, LE_1ER);
  vue.medaillesAnnee = f.medaillesDeLAnnee(c, ANNEE, LE_1ER, autres);
  vue.winterArc = f.clotureDeWinterArc(c, profil.winter_arc || null, 2026, '2027-01-01');
  const ba = bilan.avance, bc = bilan.charge;
  if (ba && ba.choisi) vue.salleAvance = f.salleDeLaScene(c, profil, ba.choisi.slug, [ba.choisi.de, ba.choisi.a], LE_1ER);
  if (bc) vue.salleCharge = f.salleDeLaScene(c, profil, bc.slug, [bc.avant, bc.kg], LE_1ER);
  return vue;
}

const PROFILS = [
  { nom: 'sans salle ni priorités ni pesée', profil: {}, pesees: [] },
  { nom: 'salle sans disques absents', profil: { ma_salle: { disques_absents: [] } }, pesees: [{ id: 'p1', jour: '2026-03-01', poids_kg: 80 }] },
  { nom: 'contrat Winter Arc', profil: { ma_salle: { disques_absents: [25, 15] }, winter_arc: { debut: '2026-12-14', phrase: '', mouvements: ['squat_barre', 'tractions', 'souleve_de_terre_barre'] } }, pesees: [] }
];

describe('le bilan de 2026 se calcule le 1er janvier sur des historiques de la forme des vrais comptes', () => {
  [[1, { depuis: 2025, freq: 0.5 }], [2, { depuis: 2026, freq: 0.15 }], [3, { depuis: 2024, freq: 0.7, vide: true }], [4, { depuis: 2026, freq: 0.02 }], [5, { depuis: 2026, freq: 0 }]].forEach(([n, o]) => {
    PROFILS.forEach((p) => {
      test('tirage ' + n + ' · ' + p.nom, () => {
        const c = corpusDe(historique(graine(n * 7919), o), p.pesees);
        let vue;
        expect(() => { vue = lireLAnnee(c, p.profil, p.pesees); }).not.toThrow();
        expect(() => JSON.stringify(vue)).not.toThrow();
        let seq;
        expect(() => { seq = Annee.sequence3D(vue); }).not.toThrow();
        expect(Array.isArray(seq)).toBe(true);
        if (vue.bilan.vide) expect(seq).toEqual([]);
        else {
          expect(seq.length).toBeGreaterThan(0);
          expect(() => JSON.stringify(seq.map((e) => [e.cle, e.donnees, e.image]))).not.toThrow();
          expect(JSON.stringify(seq)).not.toMatch(/NaN|undefined|Infinity/);
        }
      });
    });
  });
});
