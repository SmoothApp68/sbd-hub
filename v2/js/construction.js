// v2/js/construction.js — la chaîne de construction d'un programme, côté PUR.
//
// Extraite d'app.js (PR 1 « création de programme », 11/12/2026) : la chaîne
//   fondreLesVoisins(raccourcirLeProgramme(fondreLesVoisins(Generateur.generer(catalogue, entree))))
// était écrite trois fois. Elle l'est ici UNE fois (`construireLeProgramme`) ; app.js l'appelle.
// Aucun DOM, aucun réseau, aucune écriture. Les dépendances qui vivaient dans l'IIFE d'app.js passent en paramètre :
//   ctx = { cible, priorites, catalogue, refusPaires, structureDe }
//     cible       — `Moteur.cibleDuProgramme(…)` (null : aucune durée déclarée, rien à raccourcir)
//     priorites   — `Profil.prioritesDe(profil)`
//     catalogue   — le catalogue indexé { slug : fiche }
//     refusPaires — les paires que la personne a séparées ([séance, slug, slug])
//     structureDe — rt → la structure de la séance TELLE QU'ELLE SERA CRÉÉE (les repos de `routineDeduite`)
//   `ctx.Generateur` et `ctx.Moteur` (facultatifs) : les modules que l'app tient ; à défaut, les globaux `THGenerateur` / `THMoteur`.
(function (racine) {
  'use strict';

  // Deux lignes voisines du même exercice n'en feraient qu'un bloc à l'écriture (`memeBloc`) : on les fond ICI,
  // pour que l'aperçu montre ce qui sera écrit.
  function fondreLesVoisins(routinesDuProgramme) {
    return routinesDuProgramme.map(function (rt) {
      var sortie = [];
      rt.exercices.forEach(function (l) {
        var avant = sortie[sortie.length - 1];
        // Seulement dans le même superset (ou hors de tout superset) : `memeBloc` ne les joindrait pas sinon.
        // 193-2 — jamais deux lignes qui portent des reculs ou des zones : ce sont deux places (la même barre, deux zones).
        if (avant && avant.exercise_slug === l.exercise_slug && !avant.reculs && !l.reculs && !avant.zone && !l.zone &&
            (avant.groupe_superset || null) === (l.groupe_superset || null)) avant.series += l.series;
        else sortie.push(Object.assign({}, l));
      });
      return Object.assign({ nom: rt.nom, exercices: sortie }, rt.hybride ? { hybride: rt.hybride } : {});
    });
  }

  // « C'est mon maximum », « Moins en ce moment », « Ça varie » + une durée déclarée : chaque séance passe par
  // `raccourcirRoutine`, qui coupe les dernières séries (jamais un muscle). Une seule fois, à l'ouverture : les
  // séries restent ensuite celles de la place, que la personne change ou non l'exercice.
  //
  // R4/R6 (60-5) : les exercices dont la place charge une zone à ménager sont EXEMPTÉS (`exemptsDuRaccourci`) — leurs
  // séries ne sont jamais coupées, le temps se prend sur les autres ; s'il ne reste qu'eux, la cible n'est pas tenue
  // et l'aperçu montre la durée réelle (`lectureDuProgramme` la lit sur la structure écrite, jamais sur la cible).
  //
  // 66D : une ligne garde son `groupe_superset` ; une paire dont le raccourci retire un membre redevient une série
  // classique (§5 quater.5).
  function raccourcirLeProgramme(routinesDuProgramme, ctx) {
    var cible = ctx.cible;
    if (cible === null) return routinesDuProgramme;
    var Generateur = ctx.Generateur || racine.THGenerateur, Moteur = ctx.Moteur || racine.THMoteur;
    return routinesDuProgramme.map(function (rt) {
      // 188-2 — jamais une priorité (la personne l'a choisie) ni une zone à ménager : exemptées.
      var exemptes = Generateur.exemptsDuRaccourci(rt).concat(Generateur.exemptsDesPriorites(
        rt.exercices.map(function (l) { return l.exercise_slug; }), ctx.priorites, ctx.catalogue));
      var r = Moteur.raccourcirRoutine(ctx.structureDe(rt), cible, exemptes);
      var lignes = [];
      rt.exercices.forEach(function (l, j) {
        var tr = r.exercices[j] ? r.exercices[j].tr : l.series;
        // `raccourcie` : cet exercice a perdu des séries pour tenir la durée (l'aperçu ne promet plus « toutes leurs séries »).
        var nl = Object.assign({}, l, { series: tr }, tr < l.series ? { raccourcie: true } : {});
        // 193-2 — les reculs que le raccourci a retirés (étape 3 bis) : le nombre qui reste est celui de la ligne.
        if (l.reculs > 0 && r.exercices[j] && r.exercices[j].rec < l.reculs) {
          nl.raccourcie = true;
          if (r.exercices[j].rec > 0) nl.reculs = r.exercices[j].rec; else { delete nl.reculs; delete nl.reps_recul; }
        }
        // 188-2 — les deux premiers pas de la compression : un superset de plus, un repos d'isolation raccourci.
        r.journal.forEach(function (t) {
          // 266 — une paire que la personne a séparée (« Les séparer », `refusPaires`) ne se regroupe pas en silence par le raccourci.
          var separee = (ctx.refusPaires || []).some(function (p) {
            return p[0] === rt.nom && ((p[1] === t.slug && p[2] === t.avec) || (p[1] === t.avec && p[2] === t.slug));
          });
          if (t.quoi === 'superset' && (t.i === j || t.j === j) && !separee) nl.groupe_superset = t.groupe;
          if (t.quoi === 'repos' && t.i === j) nl.repos_raccourci_s = t.apres;
        });
        if (tr > 0) lignes.push(nl);
      });
      var membres = {};
      lignes.forEach(function (l) {
        if (l.groupe_superset !== null && l.groupe_superset !== undefined) membres[l.groupe_superset] = (membres[l.groupe_superset] || 0) + 1;
      });
      lignes = lignes.map(function (l) {
        var g = l.groupe_superset;
        if (!(g !== null && g !== undefined && membres[g] < 2)) return l;
        var n = Object.assign({}, l, { groupe_superset: null });
        delete n.superset_habituel;      // 266 : un membre retiré par le raccourci, l'autre redevient une série classique
        return n;
      });
      return Object.assign({ nom: rt.nom, exercices: lignes }, rt.hybride ? { hybride: rt.hybride } : {});
    });
  }

  // La fin de la chaîne (fondre → raccourcir → fondre), pour des routines déjà assemblées (voie historique : `associer`).
  function raccourcirEtFondre(routines, ctx) {
    return fondreLesVoisins(raccourcirLeProgramme(routines, ctx));
  }

  // LA chaîne du gabarit : générer, fondre, raccourcir, fondre.
  function construireLeProgramme(catalogue, entree, ctx) {
    var Generateur = ctx.Generateur || racine.THGenerateur;
    return fondreLesVoisins(raccourcirLeProgramme(fondreLesVoisins(Generateur.generer(catalogue, entree)), ctx));
  }

  var api = {
    fondreLesVoisins: fondreLesVoisins,
    raccourcirLeProgramme: raccourcirLeProgramme,
    raccourcirEtFondre: raccourcirEtFondre,
    construireLeProgramme: construireLeProgramme
  };

  racine.THConstruction = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
