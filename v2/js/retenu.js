// « CE QUE LE COACH A RETENU » (26/12/2026, v2-atelier/specs/deltas/2026-12-26-ce-que-le-coach-a-retenu.md, maquette validée par Aurélien).
//
// Module PUR : la page du Profil (Mon coach) où la personne lit ce que le coach fait d'elle-même sans le lui redemander, et l'efface. Rien n'y est décidé : les habitudes
// viennent de `Moteur.habitudeDesGestes`, les réponses du profil. N'y entre que ce qui AGIT encore.
//   · `lignes(entree)` : `[{ id, rubrique, titre, sous, quoi }]`, dans l'ordre de la page ;
//   · `effacer(ligne, profil, instant)` : ce qui s'écrit au profil ; `remettre(ligne, profil, avant)` : « Annuler », ce geste-là et rien d'autre ;
//   · `oublisDe(cartes)` : ce qui a été effacé, lu par `faits.js` (`cartes_semaine.habitudes_effacees` : `{ mobilite: instant, semaine: instant, chauffes: { exercice: { place: instant } } }`).
// L'historique ne change jamais : une habitude effacée ne compte plus que les séances commencées après.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Moteur() { return racine.THMoteur; }
  function Profil() { return racine.THProfil; }
  function Equilibres() { return racine.THEquilibres; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function objet(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }

  var TITRE = 'Ce que le coach a retenu';
  var AIDE = 'Ce que tu fais d\u2019habitude, et ce que tu m\u2019as dit. Efface une ligne\u00a0: je n\u2019en tiens plus compte.';
  var VIDE = 'Rien pour l\u2019instant';
  var EFFACE = 'Effacé, plus pris en compte';
  var CHAUFFES = 'MES CHAUFFES', ROUTINES = 'MES ROUTINES', ECARTES = 'EXERCICES ÉCARTÉS', REFUS = 'CE QUE J\u2019AI REFUSÉ';
  var RUBRIQUES = [CHAUFFES, ROUTINES, ECARTES, REFUS];
  var CLE = 'habitudes_effacees';

  function oublisDe(cartes) { return objet(objet(cartes)[CLE]); }

  // ── Les lignes ───────────────────────────────────────────────────────────
  function sousDeLaChauffe(etat, place) {
    if (etat === 'toujours') return 'Toujours une chauffe' + (place === 'deja' ? ', même quand le muscle a déjà travaillé' : '');
    return 'Jamais de chauffe' + (place === 'deja' ? ' quand le muscle a déjà travaillé' : '');
  }
  function lignesDesChauffes(e) {
    var out = [];
    Object.keys(objet(e.marquesChauffes)).forEach(function (slug) {
      var m = e.marquesChauffes[slug], premier = Moteur().habitudeDesGestes(m.premier), deja = Moteur().habitudeDesGestes(m.deja);
      var ligne = function (etat, places) {
        out.push({ id: 'chauffe|' + slug + '|' + places[0], rubrique: CHAUFFES, titre: e.nom(slug), sous: sousDeLaChauffe(etat, places[0]), quoi: { type: 'chauffe', slug: slug, places: places } });
      };
      if (premier) ligne(premier, premier === deja ? ['premier', 'deja'] : ['premier']);
      if (deja && deja !== premier) ligne(deja, ['deja']);
    });
    return out;
  }
  // « Garder » est la seule réponse que le coach relit : « Retirer » et « Remplacer » ont déjà changé la routine.
  function lignesDesRoutines(e) {
    var out = [];
    Equilibres().gestesRetenus(e.cartes).forEach(function (x) {
      if (x.r !== 'garder') return;
      var routine = x.role ? null : e.nomDeLaRoutine(x.seule || x.routine_id);
      if (!x.role && !routine) return;   // sa routine n'existe plus : la réponse ne fait plus rien
      var dit = x.role ? Equilibres().ROLES_DITS[x.role] || 'dans mes routines' : 'dans \u00ab\u00a0' + routine + '\u00a0\u00bb';
      out.push({ id: 'geste|' + x.routine_id + '|' + x.slug, rubrique: ROUTINES, titre: e.nom(x.slug), sous: 'Gardé ' + dit, quoi: { type: 'geste', ou: x.routine_id, slug: x.slug } });
    });
    return out;
  }
  // 30/12/2026 — le début de semaine (`Routines.marquesDuDebutDeSemaine`, lu par la prochaine séance).
  function lignesDuDebutDeSemaine(e) {
    return Moteur().habitudeDesGestes(e.marquesDebutDeSemaine) !== 'toujours' ? [] :
      [{ id: 'semaine', rubrique: ROUTINES, titre: 'Début de semaine', sous: 'Toujours la première séance du programme', quoi: { type: 'semaine' } }];
  }
  function lignesDesPaires(e) {
    return liste(e.paires).map(function (p) {
      return { id: 'paire|' + Profil().clePaire(p[0], p[1]), rubrique: ROUTINES, titre: e.nom(p[0]) + ' et ' + Modele().nomParle(e.nom(p[1])), sous: 'Jamais enchaînés', quoi: { type: 'paire', paire: p } };
    });
  }
  function lignesEcartees(e) {
    return liste(e.ecartes).map(function (slug) {
      return { id: 'ecarte|' + slug, rubrique: ECARTES, titre: e.nom(slug), sous: 'Plus proposé', quoi: { type: 'ecarte', slug: slug } };
    });
  }
  // Le nom d'une carte arrêtée : ce qu'elle proposait. `e.joursVises()` : le nombre de jours que le coach proposerait aujourd'hui, ou `null`.
  var NOMS = {
    'tp-horizontal': 'Équilibrer tirage et poussée, à l\u2019horizontale', 'tp-vertical': 'Équilibrer tirage et poussée, à la verticale',
    chaine: 'Équilibrer l\u2019avant et l\u2019arrière des jambes', evitee: 'Répartir une séance dans mes autres séances', priorites: 'Travailler plus mes priorités', temps: 'Changer la durée de mes séances',
    frequence: 'Travailler mes priorités plus souvent', ordre: 'Changer l\u2019ordre de mes séances', cardio_facultatif: 'Ajouter du cardio à mes séances'
  };
  function nomDeLaCarte(cle, e) {
    var b = cle.split('|');
    if (b[0] === 'geste') return b[3] ? 'Mettre ' + Modele().nomParle(e.nom(b[3])) + ' à la place de ' + Modele().nomParle(e.nom(b[1])) : 'Retirer ' + Modele().nomParle(e.nom(b[1])) + ' de mes routines';
    if (/^zero:/.test(cle)) return 'Ajouter du travail\u00a0: ' + racine.THSemaine.libelleMuscle(cle.slice(5)).toLowerCase();
    if (cle === 'jours') {
      var n = e.joursVises();
      return n ? 'Passer à ' + n + ' ' + Modele().pluriel(n, 'séance') + ' par semaine' : 'Changer mon nombre de séances';
    }
    return NOMS[cle] || null;
  }
  function lignesDesRefus(e) {
    var out = [];
    if (e.zonesRaides && Moteur().habitudeDesGestes(e.marquesMobilite) === 'jamais') {
      out.push({ id: 'mobilite', rubrique: REFUS, titre: 'Mobilité en fin de séance', sous: 'Plus proposée', quoi: { type: 'mobilite' } });
    }
    liste(e.cartesArretees).forEach(function (cle) {
      var nom = nomDeLaCarte(cle, e);
      if (nom) out.push({ id: 'carte|' + cle, rubrique: REFUS, titre: nom, sous: 'Plus proposé', quoi: { type: 'carte', cle: cle } });
    });
    liste(e.changementsArretes).forEach(function (slug) {
      out.push({ id: 'variation|' + slug, rubrique: REFUS, titre: 'Changer ' + Modele().nomParle(e.nom(slug)), sous: 'Plus proposé', quoi: { type: 'variation', slug: slug } });
    });
    return out;
  }
  // `entree` : `{ carnet, nom(slug), nomDeLaRoutine(id), joursVises(), cartes, marquesChauffes, marquesMobilite, marquesDebutDeSemaine, zonesRaides, cartesArretees, changementsArretes, paires, ecartes }`.
  // « Juste un carnet » : le coach ne propose plus rien ; restent les exercices écartés et les paires.
  function lignes(entree) {
    var e = entree;
    return ranger((e.carnet ? [] : lignesDesChauffes(e).concat(lignesDuDebutDeSemaine(e), lignesDesRoutines(e))).concat(lignesDesPaires(e), lignesEcartees(e), e.carnet ? [] : lignesDesRefus(e)));
  }
  function ranger(l) {
    return l.sort(function (a, b) {
      return RUBRIQUES.indexOf(a.rubrique) - RUBRIQUES.indexOf(b.rubrique) || (b.id === 'mobilite') - (a.id === 'mobilite') || a.titre.localeCompare(b.titre, 'fr') || (a.id < b.id ? -1 : 1);
    });
  }
  // La page : les lignes, celles qu'on vient d'effacer à leur place. `effacees` : `{ id: ligne }`.
  function page(vivantes, effacees) {
    var toutes = ranger(vivantes.filter(function (l) { return !effacees[l.id]; }).concat(Object.keys(effacees).map(function (id) { return Object.assign({}, effacees[id], { efface: true, sous: EFFACE }); })));
    return RUBRIQUES.map(function (r) { return { titre: r, lignes: toutes.filter(function (l) { return l.rubrique === r; }) }; }).filter(function (r) { return r.lignes.length; });
  }

  // ── Effacer, annuler ─────────────────────────────────────────────────────
  function cartesSans(q, cartes, instant) {
    var c = Object.assign({}, cartes), o = Object.assign({}, oublisDe(cartes));
    if (q.type === 'geste') return Equilibres().reponseAuGeste(c, q.ou, q.slug, null);
    if (q.type === 'carte') { delete c[q.cle]; return c; }
    if (q.type === 'variation') {
      c.variation = Object.assign({}, objet(c.variation));
      Object.keys(c.variation).forEach(function (w) { c.variation[w] = Object.assign({}, c.variation[w]); delete c.variation[w][q.slug]; });
      return c;
    }
    if (q.type === 'mobilite') o.mobilite = instant;
    else if (q.type === 'semaine') o.semaine = instant;
    else {
      o.chauffes = Object.assign({}, objet(o.chauffes));
      o.chauffes[q.slug] = Object.assign({}, objet(o.chauffes[q.slug]));
      q.places.forEach(function (p) { o.chauffes[q.slug][p] = instant; });
    }
    c[CLE] = o;
    return c;
  }
  // `instant` : ISO. Une habitude effacée ne compte plus les séances commencées jusque-là.
  function effacer(ligne, profil, instant) {
    var q = ligne.quoi;
    if (q.type === 'ecarte') return { exercices_ecartes: Profil().ecartesDe(profil).filter(function (s) { return s !== q.slug; }) };
    if (q.type === 'paire') return { supersets: Profil().sansPaireSeparee(profil, q.paire[0], q.paire[1]) };
    return { cartes_semaine: cartesSans(q, objet(profil && profil.cartes_semaine), instant) };
  }
  // `avant` et `apres` : les réponses juste avant et juste après « Effacer » (une réponse donnée depuis reste).
  function remettre(ligne, profil, avant, apres) {
    var q = ligne.quoi;
    if (q.type === 'ecarte') return { exercices_ecartes: Profil().ecartesDe(profil).filter(function (s) { return s !== q.slug; }).concat([q.slug]) };
    if (q.type === 'paire') return { supersets: Profil().avecPaireSeparee(profil, q.paire[0], q.paire[1], q.paire[2]) };
    return { cartes_semaine: Profil().reponsesSansLeGeste(objet(profil && profil.cartes_semaine), objet(avant), objet(apres)) };
  }

  var api = { TITRE: TITRE, AIDE: AIDE, VIDE: VIDE, ECARTES: ECARTES, oublisDe: oublisDe, lignes: lignes, page: page, effacer: effacer, remettre: remettre, CLE: CLE };
  racine.THRetenu = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
