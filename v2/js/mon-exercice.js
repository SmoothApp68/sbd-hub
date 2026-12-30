// « MON EXERCICE » (30/12/2026, v2-atelier/specs/deltas/2026-12-30-mon-exercice.md, maquette validée par Aurélien le 30/12/2026).
//
// Un exercice que la personne ajoute parce que le catalogue ne l'a pas. Il se construit à partir d'un exercice du catalogue qui fait travailler
// les mêmes muscles (`ressemble_a`), choisi par elle, jamais deviné. C'est une ligne d'`exercises` à elle (`proprietaire`) :
//   · repris du voisin : ses muscles, son matériel, la façon de noter (`REPRIS`) ;
//   · jamais repris : son mouvement (il n'est le « frère » de personne : aucune charge ne passe de l'un à l'autre, le coach ne le met pas
//     d'office), son échelle, son parent, sa description ;
//   · son nom ne sort pas de son compte : un autre lit « Exercice personnel » (`Modele.nommer`), et l'IA ne le reçoit pas.
// Ce module ne touche ni à l'écran, ni au réseau.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  var NOM_MAX = 60;   // la base accepte 120 caractères ; au-delà de 60, un nom ne tient plus sur une carte de séance
  var REPRIS = ['famille', 'charge', 'mesure', 'muscles_primaires', 'muscles_secondaires', 'muscles_stabilisateurs', 'coef_pdc', 'equipement',
    'habilete', 'schema_mouvement', 'nature', 'hors_salle', 'barre_charge_fixe', 'champs_series', 'type_elastique', 'accent_allonge', 'unilateral'];

  function estPerso(fiche) { return Modele().estPersonnel(fiche); }
  function idDe(uuid) { return Modele().PREFIXE_PERSONNEL + uuid; }

  function nomPropre(texte) { return String(texte === null || texte === undefined ? '' : texte).replace(/\s+/g, ' ').trim(); }
  // `null` : le nom convient. Un nom déjà pris (le catalogue ou un des siens, sans les accents ni la casse) ferait deux lignes identiques dans la recherche.
  function refusDuNom(texte, exercices, slug) {
    var nom = nomPropre(texte), cle = racine.THRoutines.replier(nom);
    if (!cle) return 'Donne-lui un nom.';
    if (nom.length > NOM_MAX) return 'Un nom plus court : ' + NOM_MAX + ' lettres au plus.';
    var pris = (exercices || []).some(function (e) { return e && e.slug !== slug && racine.THRoutines.replier(e.nom) === cle; });
    return pris ? 'Ce nom est déjà dans la liste.' : null;
  }

  // La ligne entière, telle qu'elle vit dans le catalogue de l'appareil et telle qu'elle part en base.
  function construire(o) {
    var fiche = { slug: o.slug, nom: nomPropre(o.nom), proprietaire: o.proprietaire, ressemble_a: o.voisin.slug, actif: true };
    REPRIS.forEach(function (c) { if (o.voisin[c] !== undefined) fiche[c] = Array.isArray(o.voisin[c]) ? o.voisin[c].slice() : o.voisin[c]; });
    return fiche;
  }
  function renommer(fiche, nom) { return Object.assign({}, fiche, { nom: nomPropre(nom) }); }
  function changerDeVoisin(fiche, voisin) {
    return construire({ slug: fiche.slug, nom: fiche.nom, proprietaire: fiche.proprietaire, voisin: voisin });
  }
  // En base, la source du matériel va avec le matériel (les deux, ou aucun).
  function ligneEnBase(fiche) { return Object.assign({}, fiche, { equipement_source: fiche.equipement ? 'manuel' : null }); }

  // Les exercices qu'on peut dire « ressemblants ». `commeLui` : l'exercice corrigé qui a déjà des séries ; elles ne se reliraient plus si la façon de noter changeait.
  function voisinsPossibles(exercices, commeLui) {
    return (exercices || []).filter(function (e) {
      return e && !estPerso(e) && (!commeLui || (e.mesure === commeLui.mesure && e.charge === commeLui.charge && !!e.unilateral === !!commeLui.unilateral &&
        (e.type_elastique || null) === (commeLui.type_elastique || null) && (e.coef_pdc || 0) === (commeLui.coef_pdc || 0)));
    });
  }

  // « Repris de lui : épaules, triceps. Matériel : machine. Tu noteras des kilos et des reps. »
  var NOTE = { charge_reps: 'des kilos et des reps', reps: 'des reps', temps: 'une durée', distance_temps: 'une distance et une durée',
    charge_distance: 'des kilos et une distance', charge_temps: 'des kilos et une durée' };
  function resume(voisin, libelleMateriel) {
    var muscles = [];
    (voisin.muscles_primaires || []).concat(voisin.muscles_secondaires || []).forEach(function (m) {
      var l = racine.THSemaine.libelleMuscle(m).toLowerCase();
      if (muscles.indexOf(l) < 0) muscles.push(l);
    });
    return (muscles.length ? 'Repris de lui\u00a0: ' + muscles.join(', ') + '. ' : '') +
      (voisin.equipement ? 'Matériel\u00a0: ' + libelleMateriel(voisin.equipement).toLowerCase() + '. ' : '') +
      'Tu noteras ' + (NOTE[voisin.mesure] || NOTE.charge_reps) + '.';
  }

  // Le catalogue lu en ligne, fondu avec ce qui n'est pas encore monté : `enAttente` (`{ slug: op }`, la file et les gestes en vol) dit où l'appareil fait foi.
  function fondre(serveur, locaux, enAttente, supprimer) {
    var att = enAttente || {};
    var ici = (locaux || []).filter(function (e) { return e && estPerso(e) && att[e.slug] && att[e.slug] !== supprimer; });
    return (serveur || []).filter(function (e) { return !(e && att[e.slug]); }).concat(ici);
  }

  var api = { NOM_MAX: NOM_MAX, REPRIS: REPRIS, estPerso: estPerso, idDe: idDe, nomPropre: nomPropre, refusDuNom: refusDuNom, construire: construire,
    renommer: renommer, changerDeVoisin: changerDeVoisin, ligneEnBase: ligneEnBase, voisinsPossibles: voisinsPossibles, resume: resume, fondre: fondre };
  racine.THMonExercice = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
