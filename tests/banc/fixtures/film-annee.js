// Une année INVENTÉE qui a toutes les scènes du film : aucun chiffre ne vient de quelqu'un.
'use strict';
const OBJET = { cle: 'avion', n: 5, masse: 170, singulier: 'Boeing 747', pluriel: 'Boeing 747', legende: 'un Boeing 747 à vide ≈ 170 t', phrase: '≈ 5 Boeing 747' };
const LOCOMOTIVE = { cle: 'locomotive', n: 6, masse: 70, singulier: 'locomotive', pluriel: 'locomotives', legende: 'une locomotive diesel ≈ 70 t', phrase: '≈ 6 locomotives' };
const SALLE = { kind: 'barre', barre: 20, disques: [20, 10, 5, 2.5, 1.25] };
const PILE = { kind: 'machine', pas: 5, nb: 20 };
const ZONES = [['quadriceps', 'Quadriceps', 24], ['dos', 'Dos', 20], ['poitrine', 'Pectoraux', 18], ['epaules', 'Épaules', 14], ['fessiers_ischios', 'Fessiers et ischios', 10], ['bras', 'Bras', 8], ['tronc', 'Abdos', 4], ['mollets', 'Mollets', 2]].map(([cle, libelle, pct]) => ({ cle, libelle, pct }));
const WINTER = { debut: '2026-12-10', mois: 11, phrase: 'Une barre à la fois.', mouvements: [{ slug: 'squat_barre', nom: 'Squat (Barre)', depart: { mesure: '100 kg × 3' }, arrivee: { mesure: '105 kg × 3' } }] };
function bilan(sur) {
  return Object.assign({ vide: false, aLaBarre: true, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' }, reps: { reps: 0, series: 0 }, barres: { charge: {} },
    tonnes: { kg: 812400, objet: OBJET }, tete: { mode: 'tonnes', kg: 812400, objet: OBJET, nonComptees: 0 }, zones: ZONES,
    avance: { choisi: { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', de: 60, a: 72.5, reps: 8, jourDe: '2026-02-03', jourA: '2026-11-20' } },
    charge: { slug: 'squat_barre', nom: 'Squat (Barre)', variante: 'barre', kg: 110, reps: null, avant: 90, vie: true } }, sur || {});
}
function vue(sur, surBilan) {
  return Object.assign({ trois_d: true, objectif: 'les_deux', aujourdhui: '2027-01-01', qui: 'banc', sexe: 'homme', bilan: bilan(surBilan), salleAvance: Object.assign({ place: 'banc' }, SALLE), salleCharge: Object.assign({ place: 'debout' }, SALLE),
    medaillesAnnee: { total: 48, exercices: 12, medailles: [{ types: [{ cle: 'lourde' }], exercice: 'Squat (Barre)', charge: 110, reps: 3, jour: '2026-11-27' }] },
    repartition: { total: 48, types: [{ cle: 'serie', libelle: 'Meilleure série', n: 21 }, { cle: 'force', libelle: 'Force estimée', n: 15 }] } }, sur || {});
}
module.exports = { vue, bilan, OBJET, LOCOMOTIVE, SALLE, PILE, ZONES, WINTER };
