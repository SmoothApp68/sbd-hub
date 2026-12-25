// DES PERSONNES INVENTÉES, aussi différentes que possible : chacune doit recevoir le film que son année permet, ou les écrans d'avant. Aucun chiffre ne vient de quelqu'un.
// `film` : le film attendu (`charges`, `poids`, ou null : les écrans d'avant) ; `scenes` : ses chapitres.
'use strict';
globalThis.self = globalThis; globalThis.THModele = globalThis.THModele || require('../../../v2/js/modele.js'); globalThis.THBilan = globalThis.THBilan || require('../../../v2/js/bilan.js');
const Bilans = require('../../../v2/js/bilans.js'), F = require('./film-annee.js');
const NOMS = { quadriceps: 'Quadriceps', dos: 'Dos', poitrine: 'Pectoraux', epaules: 'Épaules', fessiers_ischios: 'Fessiers et ischios', bras: 'Bras', tronc: 'Abdos', mollets: 'Mollets' };
const zones = (o) => Object.keys(o).map((cle) => ({ cle, libelle: NOMS[cle], pct: o[cle] }));
const tete = (kg, halteres) => { const objet = Bilans.objetDesTonnes(kg); return { tonnes: { kg, objet, halteres: halteres || 0 }, tete: { mode: 'tonnes', kg, objet, nonComptees: 0 } }; };
const gain = (nom, de, a, reps) => ({ choisi: { slug: 'x', nom, de, a, reps, jourDe: '2026-03-02', jourA: '2026-11-18' } });
const medailles = (n, types) => ({ medaillesAnnee: { total: n, exercices: 4, medailles: [{ types: [{ cle: 'reps' }], exercice: 'Presse à Cuisses', charge: 80, reps: 12, jour: '2026-10-09' }] }, repartition: { total: n, types: types || [] } });
// n séances du même cardio : une heure, tant de mètres, tant de mètres de montée
const sorties = (n, distance, denivele) => Array.from({ length: n }, (x, i) => ({ jour: new Date(Date.UTC(2026, 0, 5 + Math.floor(i * 340 / n))).toISOString().slice(0, 10), secondes: 3600 + 60 * i, distance: distance || 0, denivele: denivele || 0 }));
const p = (cas, film, scenes, sur, bilan) => ({ cas, film, scenes, vue: F.vue(sur, bilan) });
module.exports = [
  p('homme avancé, grosse année à la barre', 'charges', 'ouverture tonnes muscle avance medailles charge plaque', { objectif: 'force' }),
  p('à la barre, et des sorties à vélo : la route au milieu du film des charges', 'charges', 'ouverture tonnes muscle escale avance medailles charge plaque', { objectif: 'force', qui: 'barre.et.velo' }, { cardio: 620, cardioDeTete: { slug: 'cyclisme', nom: 'Cyclisme', seul: true, sorties: sorties(9, 15200) } }),
  p('à la barre, de la nage et des tractions : deux scènes posées', 'charges', 'ouverture tonnes muscle escale avance medailles montee charge plaque', { objectif: 'les_deux', qui: 'nage' }, { tractions: 620, cardio: 90, cardioDeTete: { slug: 'natation', nom: 'Natation', seul: false, sorties: sorties(1, 1800) } }),
  p('à la barre et aux tractions : la montée au milieu du film des charges', 'charges', 'ouverture tonnes muscle avance medailles montee charge plaque', { objectif: 'les_deux', qui: 'barre.et.tractions' }, { tractions: 620 }),
  p('femme, la forme, machines et cardio', 'poids', 'tonnes muscle avance cardio medailles plaque', Object.assign({ objectif: 'forme', sexe: 'femme', qui: 'une.personne', salleAvance: { kind: 'machine', pas: 5, nb: 20 } }, medailles(27, [{ cle: 'reps', n: 18 }, { cle: 'serie', n: 5 }])),
    Object.assign(tete(184300, 31000), { cardio: 2540, cardioDeTete: { slug: 'tapis_roulant', nom: 'Tapis Roulant', seul: true }, charge: null, avance: gain('Tirage Poitrine (Machine)', 35, 50, 12), zones: zones({ dos: 22, fessiers_ischios: 18, quadriceps: 15, poitrine: 12, epaules: 11, bras: 10, tronc: 7, mollets: 5 }) })),
  p('débutante arrivée en novembre, sexe non précisé, sans avancée ni cardio', 'poids', 'tonnes muscle medailles plaque', Object.assign({ objectif: null, sexe: null, qui: '', aujourdhui: '2026-12-24' }, medailles(1)),
    Object.assign(tete(6200), { cardio: 0, charge: null, avance: null, zones: zones({ quadriceps: 60, dos: 40 }) })),
  p('homme, haltères à la maison, nom long', 'poids', 'tonnes muscle avance medailles plaque', Object.assign({ objectif: 'muscle', qui: 'alexandre_de_la_montagne_42', salleAvance: { kind: 'halteres', crans: [12, 14, 16, 18, 20] } }, medailles(9)),
    Object.assign(tete(48700, 48700), { cardio: 0, charge: null, avance: gain('Développé Incliné Prise Neutre Unilatéral (Haltères)', 12, 20, 10), zones: zones({ poitrine: 31, bras: 27, epaules: 22, dos: 20 }) })),
  p('femme, à la barre, première année donc aucune charge à battre', 'poids', 'tonnes muscle avance cardio medailles plaque', Object.assign({ objectif: 'les_deux', sexe: 'femme', qui: 'b' }, medailles(64, [{ cle: 'lourde', n: 40 }, { cle: 'force', n: 12 }])),
    Object.assign(tete(263000), { cardio: 65, cardioDeTete: { slug: 'velo_machine', nom: 'Vélo d’Appartement', seul: true }, charge: null, avance: gain('Hip Thrust (Barre)', 60, 107.5, 8), zones: zones({ fessiers_ischios: 34, quadriceps: 28, dos: 17, epaules: 12, tronc: 9 }) })),
  p('très grosse année aux machines, beaucoup de cardio, pile en 7 kg', 'poids', 'tonnes muscle avance escale medailles plaque', Object.assign({ objectif: 'forme', qui: 'grosse.annee', salleAvance: { kind: 'machine', pas: 7, nb: 16 } }, medailles(212)),
    Object.assign(tete(1874000, 12000), { cardio: 21600, cardioDeTete: { slug: 'randonnee', nom: 'Randonnée', seul: false, sorties: sorties(70, 9000, 480) }, charge: null, avance: gain('Presse à Cuisses', 45, 94, 15), zones: zones({ quadriceps: 40, dos: 25, fessiers_ischios: 20, poitrine: 8, mollets: 4, bras: 2, tronc: 1 }) })),
  p('machines et tractions : la montée au milieu', 'poids', 'tonnes muscle avance medailles montee plaque', Object.assign({ objectif: 'muscle', qui: 'des.tractions', salleAvance: { kind: 'machine', pas: 5, nb: 20 } }, medailles(38)),
    Object.assign(tete(96000), { cardio: 0, tractions: 620, charge: null, avance: gain('Tirage Horizontal (Machine)', 45, 60, 10), zones: zones({ dos: 41, bras: 24, poitrine: 20, epaules: 15 }) })),
  p('juste sous le seuil du film des charges (locomotive)', 'poids', 'tonnes muscle avance plaque', { objectif: 'force', medaillesAnnee: { total: 0, medailles: [] }, repartition: { total: 0, types: [] } }, Object.assign(tete(300000), { cardio: 0 })),
  p('au poids du corps : des reps, pas de tonnes', null, '', { objectif: 'calisthenie' }, { tonnes: { kg: 900, objet: null }, tete: { mode: 'reps', reps: 9400, series: 700 }, avance: null, charge: null }),
  p('au poids du corps, une figure, des records : l’ascension entière', 'tractions', 'ouverture tractions montee figure suite records sommet', Object.assign({ objectif: 'calisthenie', qui: 'sur.la.barre' }, medailles(84, [{ cle: 'corps', n: 50 }])),
    { tonnes: { kg: 9000, objet: null }, tete: { mode: 'reps', reps: 21480, series: 1700 }, tractions: 4620, tractionsDAffilee: { avant: 12, pendant: 18 }, tenues: { front_lever: { nom: 'Front Lever', de: 8, a: 20, jourDe: '2026-01-11', jourA: '2026-11-28' } }, avance: null, charge: null }),
  p('au poids du corps, ni figure ni série qui avance', 'tractions', 'ouverture tractions montee records sommet', Object.assign({ objectif: null, sexe: null, qui: '' }, medailles(70)),
    { tonnes: { kg: 0, objet: null }, tete: { mode: 'reps', reps: 5200, series: 480 }, tractions: 440, tractionsDAffilee: { avant: 0, pendant: 11 }, tenues: { front_lever_groupe: { nom: 'Front Lever Groupé', de: 5, a: 12, jourDe: '2026-01-11', jourA: '2026-11-28' } }, avance: null, charge: null }),
  p('l’échelle la plus courte et beaucoup de records', 'tractions', 'ouverture tractions montee records sommet', Object.assign({ objectif: 'calisthenie' }, medailles(84)),
    { tonnes: { kg: 0, objet: null }, tete: { mode: 'reps', reps: 5200, series: 480 }, tractions: 421, tractionsDAffilee: { avant: 0, pendant: 11 }, tenues: {}, avance: null, charge: null }),
  p('l’échelle la plus courte, une très longue série : plus un barreau pour les records', 'tractions', 'ouverture tractions montee suite records sommet', Object.assign({ objectif: 'calisthenie' }, medailles(84)),
    { tonnes: { kg: 0, objet: null }, tete: { mode: 'reps', reps: 5200, series: 480 }, tractions: 421, tractionsDAffilee: { avant: 12, pendant: 80 }, tenues: {}, avance: null, charge: null }),
  p('trois séances dans l’année', null, '', { objectif: 'muscle', medaillesAnnee: { total: 0, medailles: [] } }, Object.assign(tete(3100), { avance: null, charge: null, zones: zones({ dos: 100 }) })),
  p('petite année, un peu de tapis : une pile plus petite, le compteur en kilos, un tapis toutes les dix minutes', 'poids', 'tonnes muscle cardio medailles plaque', Object.assign({ objectif: 'forme', qui: 'petite.annee' }, medailles(1)),
    Object.assign(tete(4200, 1200), { cardio: 70, cardioDeTete: { slug: 'tapis_roulant', nom: 'Tapis de Course', seul: true, sorties: sorties(1) }, charge: null, avance: null, zones: zones({ dos: 85, epaules: 15 }) }))
];
