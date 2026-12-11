// v2/js/construction-par-cibles.js — la construction PILOTÉE PAR DES CIBLES DE VOLUME PAR MUSCLE (Muscle seulement), côté PUR.
//
// PR 4a « création de programme » (11/12/2026) : `ciblesPour(entree)`. NON APPELÉ par app.js ni par `generer` : une lecture,
// mesurée, en attendant l'accord d'Aurélien (le branchement est une autre PR). Rien d'écrit, aucun DOM, aucun réseau.
//
// POURQUOI. `generer` choisit une table écrite à la main (`GABARITS`) sans compter les séries par muscle : chaque règle ajoutée
// après coup redéplace un autre muscle (fessiers 16,5 contre quadriceps 10,5 en Muscle 4 j). Ici le volume par muscle est la
// CIBLE, et les places viennent la remplir (PR 4b).
//
// ÉTIQUETAGE (aucune étiquette de source pour une règle C ou K) :
//   · K — TOUTES les plages ci-dessous sont des CONVENTIONS de TrainHub. Les chiffres viennent de blogs d'entraîneurs
//         (Renaissance Periodization, 2020 : MEV, début et fin de la zone « MAV »), qui varient selon la source : aucune étude
//         ne les fixe. Les trois réglages « léger · standard · chargé » (8-10 · 11-13 · 14-18 pour les gros muscles) sont
//         une décision d'Aurélien (11/12), à mesurer.
//   · C — le plafond de 11 séries d'un muscle par SÉANCE (`Generateur.PAR_SEANCE`) est un consensus de coachs, sans source lue.
//   · HYPOTHÈSE de l'agent, aucune source lue : les plages des fessiers (4-14) et des abdominaux (0-12) — elles viennent de la
//         mesure du gabarit actuel (MESURE-3-REGLAGES : fessiers ≤ 14) et non d'un blog ; à valider par Aurélien.
//
// COMPTAGE : séries FRACTIONNAIRES (`Semaine.musclesPonderes` : 1, ½, ¼), jamais recopié ici ; une cible porte sur un GROUPE de
// muscles comptés ensemble (le « dos » = grand dorsal + haut du dos).
//
// PÉRIMÈTRE : le but `muscle` SEULEMENT. Force, Les deux, Forme, calisthénie et `sans_reponse` (menu « force », pas une demande de
// volume) rendent `null` : leur construction est intacte. Débutant et 65 ans et plus : le plafond de 20 s'applique ; AUCUN plafond
// « plus bas » n'est inventé (les sources disent « plus bas » sans chiffre) — exclusion documentée, à décider.
(function (racine) {
  'use strict';

  // ── Les plages (K) : { groupe : { muscles, lo, hi, gros } } ───────────────────────────────────────────────────────────────
  //   lo = début de la plage utile (MEV), hi = fin de la zone usuelle (haut de la MAV). Les gros muscles (pectoraux, dos,
  //   quadriceps) suivent les trois réglages FIXES ci-dessous ; les autres coupent [lo, hi] en trois tiers (léger, standard,
  //   chargé), au demi-série près.
  var PLAGES = {
    pectoraux:         { muscles: ['pectoraux'],                      lo: 10, hi: 20, gros: true },
    dos:               { muscles: ['grand_dorsal', 'haut_du_dos'],    lo: 10, hi: 22, gros: true },
    quadriceps:        { muscles: ['quadriceps'],                     lo: 8,  hi: 18, gros: true },
    ischio_jambiers:   { muscles: ['ischio_jambiers'],                lo: 6,  hi: 16 },
    fessiers:          { muscles: ['fessiers'],                       lo: 4,  hi: 14 },      // HYPOTHÈSE (voir l'en-tête)
    biceps:            { muscles: ['biceps'],                         lo: 8,  hi: 20 },
    triceps:           { muscles: ['triceps'],                        lo: 6,  hi: 14 },
    deltoide_lateral:  { muscles: ['deltoide_lateral'],               lo: 8,  hi: 12 },      // 2 à 3 fois par semaine
    deltoide_posterieur: { muscles: ['deltoide_posterieur'],          lo: 4,  hi: 12 },      // 0 possible si le dos est travaillé en prises serrées
    mollets:           { muscles: ['mollets'],                        lo: 8,  hi: 16 },
    abdominaux:        { muscles: ['abdominaux'],                     lo: 0,  hi: 12 }       // HYPOTHÈSE (voir l'en-tête)
  };
  // Le deltoïde antérieur n'a AUCUNE cible propre : le pressing le travaille assez (RP : 0 à 8 séries). Il se COMPTE, sans objectif.
  var SANS_CIBLE = ['deltoide_anterieur'];

  var REGLAGES = ['leger', 'standard', 'charge'];
  var REGLAGE_DES_GROS = { leger: [8, 10], standard: [11, 13], charge: [14, 18] };   // K, décision d'Aurélien (11/12)
  var PLAFOND = 20;                    // K : séries fractionnaires par muscle et par semaine
  var PLAFOND_PRIORITE = 22;           // K : un muscle en priorité
  var PLAFOND_CHARGE = 18;             // K : « chargé » ne dépasse jamais 18, priorité comprise (décision d'Aurélien, 11/12)
  // (Le plafond de 26 de la spécialisation est reporté à la PR 5 : il reste un fait AFFICHÉ, jamais bloquant.)

  function liste(x) { return Array.isArray(x) ? x : []; }
  function demi(x) { return Math.round(x * 2) / 2; }

  // Le tiers d'une plage pour un réglage : [lo, hi] coupé en trois, au demi près, sans trou entre les réglages.
  function tiers(lo, hi, reglage) {
    var i = REGLAGES.indexOf(reglage), pas = (hi - lo) / 3;
    var a = i === 0 ? lo : demi(lo + pas * i), b = i === 2 ? hi : demi(lo + pas * (i + 1));
    return [a, Math.max(a, b)];
  }

  // Les muscles que les priorités désignent : les muscles des ZONES prioritaires (`Semaine.ZONES`, comme `exemptsDesPriorites`).
  // Une priorité qui n'est pas une zone (une barre, les tractions) ne change pas les cibles : elle choisit des exercices.
  function musclesPrioritaires(priorites) {
    var out = {};
    racine.THSemaine.ZONES.forEach(function (z) {
      if (liste(priorites).indexOf(z.cle) >= 0) z.muscles.forEach(function (m) { out[m] = true; });
    });
    return out;
  }

  // `entree` : { objectif, reglage ('leger'|'standard'|'charge', défaut 'standard'), priorites }.
  // Rend `null` hors du but `muscle`, sinon :
  //   { reglage, plafond, parSeance, groupes: { groupe: { muscles, min, max, cible, plafond, prioritaire } }, sansCible }
  //   min..max : la plage du réglage ; cible : où la construction VISE (le milieu, le haut pour une priorité) ;
  //   plafond : jamais au-delà (20 · 22 avec une priorité · 18 en « chargé »).
  function ciblesPour(entree) {
    var e = entree || {};
    if (e.objectif !== 'muscle') return null;          // PÉRIMÈTRE : Muscle seulement (voir l'en-tête)
    var reglage = REGLAGES.indexOf(e.reglage) >= 0 ? e.reglage : 'standard';
    var prio = musclesPrioritaires(e.priorites);
    var groupes = {};
    Object.keys(PLAGES).forEach(function (g) {
      var p = PLAGES[g];
      var bande = p.gros ? REGLAGE_DES_GROS[reglage].slice() : tiers(p.lo, p.hi, reglage);
      var prioritaire = p.muscles.some(function (m) { return prio[m]; });
      var plafond = reglage === 'charge' ? PLAFOND_CHARGE : prioritaire ? PLAFOND_PRIORITE : PLAFOND;
      var max = Math.min(bande[1], plafond), min = Math.min(bande[0], max);
      // Une priorité vise le HAUT de la plage ; sinon le milieu.
      var cible = prioritaire ? max : demi((min + max) / 2);
      groupes[g] = { muscles: p.muscles.slice(), min: min, max: max, cible: cible, plafond: plafond, prioritaire: prioritaire };
    });
    return { reglage: reglage, plafond: PLAFOND, parSeance: racine.THGenerateur.PAR_SEANCE, groupes: groupes, sansCible: SANS_CIBLE.slice() };
  }

  var api = {
    ciblesPour: ciblesPour,
    PLAGES: PLAGES,
    REGLAGES: REGLAGES,
    REGLAGE_DES_GROS: REGLAGE_DES_GROS,
    PLAFOND: PLAFOND,
    PLAFOND_PRIORITE: PLAFOND_PRIORITE,
    PLAFOND_CHARGE: PLAFOND_CHARGE,
    SANS_CIBLE: SANS_CIBLE
  };

  racine.THCibles = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
