// LA PLACE DE L'ACCUEIL (26/12/2026, v2-atelier/specs/deltas/2026-12-26-accueil-une-liste.md) : sous la séance du jour, UNE carte à la fois.
//
// Module PUR : la liste ordonnée des cartes, et laquelle vient. Qui, quand et ce qui suit la réponse de chacune : `.claude/rules/accueil-une-place.md`, dans le même ordre
// (un test compare les deux). `app.js` dit seulement, par clé, ce que chaque carte a à dire. Une carte neuve entre ICI, à son rang : celle qu'elle remplace, ou celle qui la précède.
(function (racine) {
  'use strict';

  // `seance` : la réponse décide de la séance qui vient ; la carte passe devant tout, même sous « Noté… Annuler ». `attente` : elle peut attendre.
  var CARTES = [
    { cle: 'reprise', famille: 'seance' },
    { cle: 'figures', famille: 'seance' },
    { cle: 'niveau', famille: 'attente' },
    { cle: 'bilan', famille: 'attente' },
    { cle: 'questions', famille: 'attente' },
    { cle: 'programme_inscription', famille: 'attente' },
    { cle: 'programme_propose', famille: 'attente' },
    { cle: 'dossier', famille: 'attente' },
    { cle: 'point', famille: 'attente' },
    { cle: 'priorite', famille: 'attente' },
    { cle: 'priorite_descentes', famille: 'attente' },
    { cle: 'priorite_point', famille: 'attente' },
    { cle: 'piste', famille: 'attente' },
    { cle: 'equilibres', famille: 'attente' }
  ];

  // `etat` : `{ enSeance, note: « Noté… Annuler » est affiché, servie: une carte vient d'être répondue, suite: la clé de la carte
  // qui continue celle qu'on vient de répondre }`. `lire(cle)` : ce que la carte a à dire, ou `null`.
  // Rend `{ cle, vue }`, ou `null`. ⚠️ Les cartes se lisent une à une, dans l'ordre, et la lecture S'ARRÊTE à la première : lire le niveau ou un point les note « vus ».
  function choisir(etat, lire) {
    if (etat.enSeance) return null;
    for (var i = 0; i < CARTES.length; i++) {
      // La place a servi : seule la suite de la carte répondue vient encore, sous la note. Les autres ne sont pas même lues.
      if (CARTES[i].famille === 'attente' && (etat.note || etat.servie) && CARTES[i].cle !== etat.suite) continue;
      var vue = lire(CARTES[i].cle);
      if (vue) return { cle: CARTES[i].cle, vue: vue };
    }
    return null;
  }

  var api = { CARTES: CARTES, choisir: choisir };
  racine.THAccueil = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
