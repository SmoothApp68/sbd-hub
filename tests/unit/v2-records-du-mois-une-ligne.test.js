/** @jest-environment node */
//
// 23/12/2026 — « TES RECORDS » DU MOIS : UN EXERCICE, UNE SEULE LIGNE (delta `2026-12-23-records-du-mois-un-exercice-une-ligne.md`).
// Du vrai chemin : `recordsDuMois` → `medaillesDeLaListe` → `THAnnee.ecrans` (l'écran et la plaque). Des séances inventées.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
['semaine', 'bilan', 'profil', 'palier', 'moteur', 'seance', 'periode', 'poids', 'parcours', 'bilans'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Faits = require('../../v2/js/faits.js');
const Annee = require('../../v2/js/annee.js');

const exo = (slug, nom, equipement, mesure) => ({ slug, nom, equipement, mesure: mesure || 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] });
const CATALOGUE = [exo('presse', 'Presse à cuisses', 'machine'), exo('souleve', 'Soulevé de terre', 'barre'), exo('curl', 'Curl', 'barre'), exo('pompes', 'Pompes', 'aucun', 'reps')];
const INDEX = Modele.indexerExercices(CATALOGUE);
function corpusDe(jours) {
  const seances = [], series = [];
  jours.slice().sort((a, b) => (a[0] < b[0] ? 1 : -1)).forEach(([jour, faites]) => {
    seances.push({ id: jour, debut: jour + 'T17:00:00Z', fin: jour + 'T18:00:00Z', statut: 'terminee' });
    faites.forEach((x, i) => series.push({ id: jour + '-' + i, session_id: jour, exercise_slug: x[0], charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 }));
  });
  return { seances, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [] };
}
const AVANT = ['2026-09-03', '2026-09-10', '2026-09-17'].map((j) => [j, [['presse', 180, 12], ['souleve', 150, 4], ['curl', 30, 10], ['pompes', null, 20]]]);
const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
function lire(jours) {
  const f = Faits.creer(), c = corpusDe(AVANT.concat(jours)), records = f.recordsDuMois(c, '2026-11'), medailles = f.medaillesDeLaListe(records);
  const ecrans = Annee.ecrans({ records, medailles, qui: 'x', aujourdhui: '2026-12-02', bilan: { vide: false, muscles: [], exercices: [], tete: null, chargeMois: null,
    periode: { type: 'mois', cle: '2026-11', nom: 'novembre', libelle: 'novembre 2026', debut: '2026-11-01', fin: '2026-11-30' } } });
  const de = (l) => l.map((x) => [x.n.split(' · ')[0], nb(x.v)]);
  const types = ecrans.find((e) => e.cle === 'records').lignes.map((x) => x.n.split(' · ').slice(1).join(' · '));
  return { records, medailles, types, ecran: de(ecrans.find((e) => e.cle === 'records').lignes), plaque: de(ecrans.find((e) => e.cle === 'plaque').plaque.lignes) };
}

test('deux médailles du même exercice : une ligne, sa meilleure série ; les autres exercices reprennent leur place', () => {
  const r = lire([['2026-11-05', [['presse', 200, 12]]], ['2026-11-12', [['presse', 200, 13], ['souleve', 160, 4]]], ['2026-11-19', [['curl', 30, 11]]]]);
  expect(r.records.map((x) => x.slug)).toEqual(['presse', 'presse', 'souleve', 'curl']);
  expect(r.ecran).toEqual([['Presse à cuisses', '200 kg × 13'], ['Soulevé de terre', '160 kg × 4'], ['Curl', '30 kg × 11']]);
  expect(r.plaque).toEqual(r.ecran);
  expect([r.medailles.total, r.medailles.liste.length]).toEqual([4, 4]);   // rien ne se perd au compte
  // Le type se lit à côté de l'exercice, sur l'écran du mois (la plaque n'a pas la place).
  expect(r.types).toEqual(['Plus de reps · Meilleure série', 'Charge la plus lourde · Force estimée · Meilleure série', 'Plus de reps · Meilleure série']);
});
test('la plus lourde reste, même si une médaille plus légère suit', () => {
  const r = lire([['2026-11-05', [['presse', 200, 12]]], ['2026-11-12', [['presse', 180, 20]]]]);
  expect(r.records).toHaveLength(2);
  expect(r.ecran).toEqual([['Presse à cuisses', '200 kg × 12']]);
});
test('au poids du corps : le plus de reps', () => {
  const r = lire([['2026-11-05', [['pompes', null, 24]]], ['2026-11-12', [['pompes', null, 30]]]]);
  expect(r.records).toHaveLength(2);
  expect(r.ecran).toHaveLength(1);
  expect(r.ecran[0][1]).toMatch(/30/);
});
