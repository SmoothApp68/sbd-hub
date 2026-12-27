// DES PERSONNES INVENTÉES, TRÈS DIFFÉRENTES, pour le film du Winter Arc (24/12/2026) : chacune donne ses séries (jour, exercice, charge, reps), et `faits.filmDeWinterArc` fait le reste,
// comme dans l'app. Lu par `tests/unit/v2-film-du-winter-arc.test.js` et par `tests/banc/film-annee.js`. Aucune donnée d'une vraie personne.
'use strict';
global.self = global;
const JS = '../../../v2/js/', Modele = require(JS + 'modele.js');
['semaine', 'bilan', 'profil', 'palier', 'moteur', 'seance', 'periode', 'poids', 'parcours', 'bilans'].forEach((f) => require(JS + f + '.js'));
const Faits = require(JS + 'faits.js'), Film = require(JS + 'annee-film.js');
const ex = (slug, nom, equipement, mouvement, sur) => Object.assign({ slug, nom, equipement, mouvement, mesure: 'charge_reps', nature: 'musculation', muscles_primaires: ['pectoraux'], muscles_secondaires: [] }, sur);
const CATALOGUE = [
  ex('militaire', 'Développé Militaire (Barre)', 'barre', 'developpe_epaules'), ex('couche', 'Développé Couché (Barre)', 'barre', 'developpe_couche'), ex('squat', 'Squat (Barre)', 'barre', 'squat'),
  ex('souleve', 'Soulevé de Terre (Barre)', 'barre', 'souleve_de_terre'), ex('smith', 'Squat (Smith Machine)', 'machine_smith', 'squat'),
  ex('incline', 'Développé Incliné (Haltère)', 'haltere', 'developpe_incline'), ex('curl', 'Curl Biceps (Haltère)', 'haltere', 'curl_biceps'), ex('developpe_couche_un_bras_haltere', 'Exercice à un Bras (Haltère)', 'haltere', 'rowing'),
  ex('tirage', 'Tirage Vertical (Poulie)', 'poulie', 'tirage_vertical'), ex('presse', 'Presse à Cuisses (Machine)', 'machine', 'presse'), ex('swing', 'Swing (Kettlebell)', 'kettlebell', 'hinge'),
  ex('tractions', 'Tractions', 'aucun', 'tirage_vertical', { mesure: 'reps' }), ex('tractions_lestees', 'Tractions Lestées', 'aucun', 'tirage_vertical', { charge: 'ajoutee', coef_pdc: 1 }),
  ex('dips_lestes', 'Dips Lestés', 'aucun', 'dips_torse', { charge: 'ajoutee', coef_pdc: 1 }), ex('pompes', 'Pompes', 'aucun', 'developpe_couche', { mesure: 'reps' }), ex('gainage_disque', 'Crunch Lesté (Disque)', 'disque', 'crunch')];
const INDEX = Modele.indexerExercices(CATALOGUE);
// `avant` et `depuis` : [[slug, charge, reps], …], une séance chacun ; le contrat part le 9 décembre
// `fois` : la séance d'après le départ, refaite autant de fois, trois jours plus tard à chaque fois
function corpus(avant, depuis, pesees, fois) {
  const seances = [], series = [];
  [[14, 17, 20, 23].slice(0, fois || 1).map((j) => ['2026-12-' + j, depuis]), [['2026-11-12', avant]]].flat().forEach(([jour, L], k) => { if (!L.length) return; seances.push({ id: 's' + k, debut: jour + 'T17:00:00Z', fin: jour + 'T18:00:00Z', statut: 'terminee' });
    L.forEach((x, i) => series.push({ id: 's' + k + '-' + i, session_id: 's' + k, exercise_slug: x[0], charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 })); });
  return { seances, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [], pesees: pesees || [{ date: '2026-11-10', poids_kg: 80 }] };
}
function filmDe(p) {
  const slugs = [...new Set(p.avant.concat(p.depuis).map((x) => x[0]))].concat(p.aussi || []);
  return Faits.creer().filmDeWinterArc(corpus(p.avant, p.depuis, p.pesees, p.fois), p.profil || {}, { debut: '2026-12-09', mouvements: slugs, phrase: p.phrase || '' }, p.jour || '2027-01-02');
}
const PERSONNES = [
  { nom: 'deux barres', phrase: 'Tenir trois séances par semaine, même entre Noël et le jour de l’an', avant: [['militaire', 40, 6], ['couche', 80, 4]], depuis: [['militaire', 45, 6], ['couche', 80, 6]] },
  { nom: 'quatre matériels', avant: [['incline', 36, 8], ['tirage', 45, 10], ['tractions', null, 7], ['souleve', 120, 5]], depuis: [['incline', 44, 7], ['tirage', 55, 9], ['tractions', null, 10], ['souleve', 120, 8]] },
  { nom: 'poids du corps et lest', avant: [['tractions_lestees', 10, 6], ['dips_lestes', 10, 8], ['pompes', null, 12], ['gainage_disque', 5, 12]], depuis: [['tractions_lestees', 15, 5], ['dips_lestes', 10, 11], ['pompes', null, 20], ['gainage_disque', 10, 12]] },
  { nom: 'le reste de la salle', avant: [['smith', 50, 8], ['swing', 16, 15], ['presse', 100, 10], ['developpe_couche_un_bras_haltere', 20, 10]], depuis: [['smith', 60, 8], ['swing', 20, 15], ['presse', 100, 12], ['developpe_couche_un_bras_haltere', 20, 12]] },
  { nom: 'une seule chose, aux haltères', avant: [['curl', 20, 9]], depuis: [['curl', 20, 12]] },
  { nom: 'rien n’a avancé', avant: [['squat', 100, 5]], depuis: [['squat', 95, 5]], fois: 3 }, { nom: 'une barre tenue, l’autre pas', avant: [['squat', 100, 5], ['couche', 80, 5]], depuis: [['squat', 95, 5], ['couche', 80, 5]], fois: 4 },
  { nom: 'haltères tenus, avec sa phrase', phrase: 'Tenir trois séances par semaine, même entre Noël et le jour de l’an', avant: [['incline', 44, 8]], depuis: [['incline', 44, 8]] }, { nom: 'pile tenue', avant: [['tirage', 55, 9]], depuis: [['tirage', 55, 9]] },
  { nom: 'rien avant', avant: [], depuis: [['squat', 60, 8]], fois: 2 }, { nom: 'rien avant, au poids du corps', avant: [], depuis: [['pompes', null, 15]], fois: 3 }
];
PERSONNES.forEach((p) => { const f = Film.faitsDuWinterArc(filmDe(p)); f.tete.note = ''; p.faits = f; });
module.exports = { PERSONNES, corpus, filmDe, Faits, Film };
