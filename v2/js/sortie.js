// v2/js/sortie.js — ce que fait le bouton retour, et ce qu'il ne fait plus.
//
// DÉCISION PRODUIT : au fond de la pile, le retour ne fait RIEN. Pas de
// question, pas de fermeture, pas de double appui. L'app se ferme par le geste
// système — balayage, sélecteur d'applications — comme beaucoup d'apps Android.
//
// Pourquoi la question a disparu : aucune page web ne peut se fermer par
// script. « Quitter » promettait une fermeture immédiate et ne pouvait livrer
// qu'un « appuyez à nouveau » — correct techniquement, déroutant à l'usage : on
// a répondu, et il ne se passe rien. Un seul comportement vaut mieux qu'un
// enchaînement à deux temps ; et l'app ne se ferme jamais par accident, ce qui
// devient critique le jour où il y aura une séance en cours à perdre.
//
// L'ANCRE est conservée — c'est elle qui absorbe le retour. Une entrée
// d'historique de même URL, invisible, posée dès que l'app n'a plus rien
// empilé en dessous, QUELLE QUE SOIT la vue et quelle que soit la façon dont
// on y est arrivé : ouverture directe sur /semaine/… comprise. Elle est
// réinstallée après chaque retour absorbé.
//
// CE QUI A DISPARU : la boîte de confirmation, la levée d'interception, et le
// `back` qui rendait l'ancre au système. Et, du chantier précédent, le
// `history.go(-(profondeur + 2))` qui reculait AU-DELÀ des entrées de l'app —
// c'est lui qui provoquait le redémarrage à froid observé sur device.
//
// History est INJECTÉ, pas capté : c'est ce qui rend le mécanisme testable
// sans navigateur, et ce qui permet d'affirmer par un test qu'aucun recul ne
// dépasse jamais nos propres entrées.

(function (racine) {
  'use strict';

  function creer(deps) {
    var d = deps || {};
    var hist = d.history;                  // History, ou son double de test
    var routeur = d.routeur;               // THRouteur
    var chemin = d.chemin;                 // () -> chemin courant
    var etatHistorique = d.etatHistorique; // () -> history.state courant
    var gardes = d.gardes || function () { return []; };
    var rendre = d.rendre;                 // (route) -> void

    // 23/12/2026 (revue des écrans, F05) — LA POSITION DANS LA PAGE, tenue ici et nulle part ailleurs : { lire() -> px, poser(px) }.
    // Le navigateur, lui, rendait celle de l'entrée où le système venait de nous déposer : fermer une feuille par le retour remontait la
    // séance tout en haut.
    var defilement = d.defilement || { lire: function () { return 0; }, poser: function () {} };
    try { if ('scrollRestoration' in hist) hist.scrollRestoration = 'manual'; } catch (e) { /* le navigateur garde sa façon de faire */ }

    // Nos propres entrées de navigation empilées au-dessus de l'entrée de
    // lancement. L'ancre n'en fait pas partie : elle n'est pas une vue.
    var pile = 0;

    // MOD-6 (23/12/2026) — CHAQUE ENTRÉE PORTE SON NUMÉRO D'ORDRE (`history.state.rang`) : `popstate` ne dit pas dans quel sens on va, et
    // « Avancer » (le bouton, le glissement du bord droit sur iPhone) était pris pour un retour. L'entrée de lancement, sans état, est la 0.
    function rangIci() { var e = etatHistorique(); return e && e.rang > 0 ? e.rang : 0; }
    var rang = rangIci();
    var positions = {};   // rang -> où en était la page quand on l'a quittée

    // L'écran AFFICHÉ : son adresse et sa vue, mis à jour chaque fois qu'un écran s'affiche (navigation, retour, avancée ; M07, L04).
    // Quand une garde refuse un retour, l'entrée qu'on rend porte CETTE adresse, pas celle où le système vient de nous déposer.
    var cheminApp = null, vueApp = null;

    function estAncre(e) { return !!(e && e.ancre === true); }
    function ancreEnPlace() { return estAncre(etatHistorique()); }

    function poserAncre() {
      if (ancreEnPlace()) return false;
      rang += 1;
      hist.pushState({ ancre: true, rang: rang }, '', cheminApp || chemin());
      return true;
    }

    // L'ancre n'a de sens qu'au fond de la pile. Au-dessus, le retour a où
    // revenir, et c'est exactement ce qu'on veut qu'il fasse.
    function maintenir() { if (pile === 0) poserAncre(); }

    // L'app s'affiche là où elle est, sans avoir navigué (le lancement).
    function apresNavigation() {
      cheminApp = chemin();
      maintenir();
    }

    // TOUTE NAVIGATION DE L'APP PASSE ICI. `options.remplacer` : le nouvel écran prend la place de l'ancien (aucun retour ne le rouvre).
    // Un écran neuf s'ouvre en haut ; `options.memeEcran` (une semaine vers une autre) laisse la page où elle est.
    function aller(vue, vers, options) {
      var o = options || {};
      if (vers !== chemin()) {
        if (o.remplacer) {
          var e = { vue: vue, rang: rang };
          if (ancreEnPlace()) e.ancre = true;   // au fond, l'ancre reste l'ancre : elle change seulement d'écran
          hist.replaceState(e, '', vers);
        } else {
          positions[rang] = defilement.lire();
          rang += 1; pile += 1;
          hist.pushState({ vue: vue, rang: rang }, '', vers);
        }
        if (!o.memeEcran) defilement.poser(0);
      }
      cheminApp = vers; vueApp = vue;
      maintenir();
    }

    // Une garde refuse le départ : la profondeur consommée est rendue, avec l'écran affiché. Le retour l'a retirée, on la repose ;
    // « Avancer » nous a posés sur une entrée d'un autre écran, elle devient la nôtre.
    function refuser(ici, avant) {
      var ecart = ici - rang;
      rang = ici;
      if (ecart > 0) { pile = avant + ecart; hist.replaceState({ vue: vueApp, rang: rang }, '', cheminApp || chemin()); return; }
      if (avant === 0) { pile = 0; poserAncre(); return; }
      pile = (ancreEnPlace() ? 0 : Math.max(0, avant + ecart)) + 1;
      rang += 1;
      hist.pushState({ vue: vueApp, rang: rang }, '', cheminApp || chemin());
    }

    function afficher(ici) {
      positions[rang] = defilement.lire();
      rang = ici;
      cheminApp = chemin();
      var route = routeur.analyser(cheminApp);
      vueApp = route.vue;
      rendre(route);
      defilement.poser(positions[ici] || 0);
    }

    // Le bouton retour, le glissement du bord, « Avancer » : le système nous a déjà déplacés, on lit où.
    function surRetour() {
      var ici = rangIci(), ecart = ici - rang;

      // Une garde l'emporte sur tout le reste : elle absorbe le geste et
      // présente sa propre réponse (fermer une feuille, sortir d'un mode…).
      var garde = routeur.premiereGardeBloquante(gardes());
      if (garde) {
        refuser(ici, pile);
        if (typeof garde.afficher === 'function') garde.afficher();
        return;
      }

      if (ecart > 0) { pile += ecart; afficher(ici); return; }

      // On atterrit SUR l'ancre : un retour depuis une vue empilée au-dessus
      // d'elle. Elle est déjà en place sous nos pieds, il n'y a qu'à rendre.
      if (ancreEnPlace()) { pile = 0; afficher(ici); return; }

      // Au-dessus du fond : le retour navigue, normalement.
      if (pile > 0) { pile = Math.max(0, pile + ecart); afficher(ici); return; }

      // Fond de pile : absorbé. L'ancre est réinstallée et rien ne change à
      // l'écran — aucun rendu, l'URL n'a pas bougé, aucune boîte ne s'affiche.
      rang = ici;
      poserAncre();
    }

    return {
      surRetour: surRetour,
      apresNavigation: apresNavigation,
      aller: aller,
      etat: function () { return { pile: pile, ancree: ancreEnPlace() }; }
    };
  }

  var api = { creer: creer };

  racine.THSortie = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
