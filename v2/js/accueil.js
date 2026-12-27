// LA PLACE DE L'ACCUEIL (26/12/2026, v2-atelier/specs/deltas/2026-12-26-accueil-une-liste.md) : sous la séance du jour, UNE carte à la fois.
//
// Module PUR : la liste ordonnée des cartes, et laquelle vient. Qui, quand et ce qui suit la réponse de chacune : `.claude/rules/accueil-une-place.md`, dans le même ordre
// (un test compare les deux). `app.js` dit seulement, par clé, ce que chaque carte a à dire. Une carte neuve entre ICI, à son rang : celle qu'elle remplace, ou celle qui la précède.
(function (racine) {
  'use strict';

  // `seance` : la réponse décide de la séance qui vient ; la carte passe devant tout, même sous « Noté… Annuler ». `attente` : elle peut attendre, une par jour.
  // `echeance` : elle n'a de sens qu'avant une date proche. Elle passe devant celles qui attendent et sous une note, et ne prend pas la carte du jour : qui revient après une
  // coupure répond d'abord à la reprise, et la carte du jour se serait tue jusqu'à la prochaine ouverture.
  // `ailleurs` : ignorée, elle ne revient pas sur l'accueil (un autre écran la garde).
  var CARTES = [
    { cle: 'reprise', famille: 'seance' },
    { cle: 'figures', famille: 'seance' },
    { cle: 'dossier', famille: 'seance' },
    { cle: 'film', famille: 'echeance' },
    { cle: 'niveau', famille: 'attente' },
    { cle: 'bilan', famille: 'attente' },
    { cle: 'questions', famille: 'attente' },
    { cle: 'programme', famille: 'attente' },
    { cle: 'point', famille: 'attente', ailleurs: true },
    { cle: 'priorite_attendue', famille: 'attente' },
    { cle: 'priorite', famille: 'attente' },
    { cle: 'priorite_descentes', famille: 'attente' },
    { cle: 'priorite_suite', famille: 'attente' },
    { cle: 'priorite_point', famille: 'attente', ailleurs: true },
    { cle: 'piste', famille: 'attente' },
    { cle: 'equilibres', famille: 'attente' }
  ];
  // Des conventions, aucune étude : une carte vue trois jours sans réponse laisse la place une semaine.
  var JOURS_VUE = 3, JOURS_DE_PAUSE = 7;

  function carteDe(cle) { return CARTES.filter(function (c) { return c.cle === cle; })[0] || null; }
  // LA MÉMOIRE DE LA PLACE, propre à l'appareil (une commodité, jamais une réponse) : `{ jour, cle, id, vues: { cle: { id, n, le } } }`. `jour`, `cle`, `id` : la carte du jour ;
  // `vues` : combien de jours chaque carte a été vue, et le dernier. `id` : de quoi elle parle (cet exercice, ce bilan) ; un autre sujet repart de zéro.
  function memoireLue(m) { return m && typeof m === 'object' && m.vues && typeof m.vues === 'object' ? m : { jour: null, cle: null, id: '', vues: {} }; }
  function vueDe(memoire, cle, id) { var v = memoire.vues[cle]; return v && v.id === id ? v : { id: id, n: 0, le: null }; }
  function idDe(vue) { return String(vue.id === undefined || vue.id === null ? '' : vue.id); }
  function enPause(carte, v, jour) {
    if (v.n < JOURS_VUE || v.le === jour) return false;
    return carte.ailleurs === true || jour < racine.THMoteur.ajouterJours(v.le, JOURS_DE_PAUSE);
  }

  // `etat` : `{ enSeance, note: « Noté… Annuler » est affiché, suite: la clé de la carte qui continue celle qu'on vient de répondre, pret: tout ce que les cartes lisent est arrivé,
  // jour, memoire }`. `lire(cle)` : ce que la carte a à dire, ou `null`.
  // Rend `{ cle, vue }`, ou `null`. Répondue, la carte du jour n'a plus rien à dire : la place reste vide jusqu'au lendemain ; « Annuler » la rend.
  // ⚠️ Les cartes se lisent une à une, dans l'ordre, et la lecture S'ARRÊTE à la première : lire le niveau le note « vu ».
  function choisir(etat, lire) {
    if (etat.enSeance) return null;
    var m = memoireLue(etat.memoire), duJour = m.jour === etat.jour ? m : null;
    for (var i = 0; i < CARTES.length; i++) {
      var c = CARTES[i], attente = c.famille === 'attente';
      if (c.famille !== 'seance' && !etat.pret) return null;
      if (attente && etat.note && c.cle !== etat.suite) continue;   // sous la note, seule la suite de la carte répondue
      if (attente && duJour && duJour.cle !== c.cle) continue;
      var vue = lire(c.cle);
      if (!vue || (attente && (duJour ? duJour.id !== idDe(vue) : enPause(c, vueDe(m, c.cle, idDe(vue)), etat.jour)))) continue;
      return { cle: c.cle, vue: vue };
    }
    return null;
  }
  // La mémoire une fois `choix` montré : la même (rien à écrire) si c'est déjà la carte du jour, une carte de la séance qui vient ou à échéance.
  // `suite` : la même clé que `choisir`. Une carte à qui on vient de répondre n'est pas une carte ignorée : les jours vus de ce qui la continue repartent de zéro.
  function montree(memoire, choix, jour, suite) {
    var m = memoireLue(memoire), id = idDe(choix.vue);
    var v = vueDe(m, choix.cle, id), vues = Object.assign({}, m.vues), suit = choix.cle === suite;
    if (carteDe(choix.cle).famille !== 'attente' || (m.jour === jour && !(suit && v.n > 1))) return memoire;
    vues[choix.cle] = { id: id, n: suit || v.n >= JOURS_VUE ? 1 : v.n + 1, le: jour };
    return { jour: jour, cle: choix.cle, id: id, vues: vues };
  }

  var api = { CARTES: CARTES, JOURS_VUE: JOURS_VUE, JOURS_DE_PAUSE: JOURS_DE_PAUSE, choisir: choisir, montree: montree };
  racine.THAccueil = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
