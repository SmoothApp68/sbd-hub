// v2/js/construction.js — la chaîne de construction d'un programme, côté PUR.
//
// Extraite d'app.js (PR 1 « création de programme », 11/12/2026) : la chaîne
//   enchainerPuisRaccourcir(fondreLesVoisins(Generateur.generer(catalogue, entree)))
// était écrite trois fois. Elle l'est ici UNE fois (`construireLeProgramme`) ; app.js l'appelle.
// Aucun DOM, aucun réseau, aucune écriture. Les dépendances qui vivaient dans l'IIFE d'app.js passent en paramètre :
//   ctx = { cible, declaree, priorites, catalogue, refusPaires, structureDe }
//     cible       — `Moteur.cibleDuProgramme(…)` (null : aucune durée déclarée, rien à raccourcir)
//     declaree    — la durée de séance DÉCLARÉE en minutes, même avec « J'ai de la marge » (null : aucune) : ce que le remplissage peut occuper
//     priorites   — `Profil.prioritesDe(profil)`
//     catalogue   — le catalogue indexé { slug : fiche }
//     refusPaires — les paires que la personne a séparées ([séance, slug, slug])
//     supersets, refusStables — le droit d'enchaîner (« oui », « non », `null`) et les paires séparées, `Profil.supersetsPourConstruire` ([slug, slug, raison?])
//     structureDe — rt → la structure de la séance TELLE QU'ELLE SERA CRÉÉE (les repos de `routineDeduite` ; avec une limite de temps, les chauffes du coach)
//     parSerie    — le temps par série mesuré sur la personne (lu par l’app), seulement avec une limite de temps ; `null` : la valeur par défaut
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
  // 188-2 : les exercices d'une priorité sont EXEMPTÉS (`exemptsDesPriorites`) — leurs séries ne sont jamais coupées, le temps
  // se prend sur les autres ; s'il ne reste qu'eux, la cible n'est pas tenue et l'aperçu montre la durée réelle
  // (`lectureDuProgramme` la lit sur la structure écrite, jamais sur la cible).
  //
  // 66D : une ligne garde son `groupe_superset` ; une paire dont le raccourci retire un membre redevient une série
  // classique (§5 quater.5).
  // Les deux places que la table a prévues pour s'enchaîner (`paire`, un seul banc).
  function grouperLesPaires(rt, ctx, ecartee) {
    var ex = rt.exercices, groupes = ex.map(function (l) { return Number(l.groupe_superset) || 0; }), n = Math.max.apply(null, groupes.concat([0]));
    var sortie = ex.map(function (l) { return Object.assign({}, l); });
    for (var i = 0; i + 1 < sortie.length; i++) {
      var a = sortie[i], b = sortie[i + 1];
      if (!a.paire || a.paire !== b.paire || a.groupe_superset || b.groupe_superset || ecartee(a.exercise_slug, b.exercise_slug)) continue;
      a.groupe_superset = b.groupe_superset = ++n;
    }
    return Object.assign({}, rt, { exercices: (ctx.Generateur || racine.THGenerateur).sansPaireInterdite(ctx.catalogue, sortie) });
  }
  // Les paires que le coach ne pose pas dans CETTE séance : les séparées et les mouvements en priorité (`Generateur.separationsDesPaires`), et une paire habituelle que la personne
  // a séparée (266, `refusPaires`).
  function pairesEcartees(ctx, nom) {
    var separation = (ctx.Generateur || racine.THGenerateur).separationsDesPaires(ctx.catalogue, ctx.refusStables, ctx.priorites);
    return function (x, y) {
      return !!separation(x, y) || liste(ctx.refusPaires).some(function (p) { return p[0] === nom && ((p[1] === x && p[2] === y) || (p[1] === y && p[2] === x)); });
    };
  }
  // Un superset, c'est au moins deux lignes qui se suivent : un exercice resté seul dans son groupe (son partenaire est parti, ou a changé de place) redevient une série classique.
  function sansOrphelin(lignes) {
    return lignes.map(function (l, k) {
      var g = l.groupe_superset, voisin = function (x) { return !!x && x.groupe_superset === g; };
      if (g === null || g === undefined || voisin(lignes[k - 1]) || voisin(lignes[k + 1])) return l;
      var n = Object.assign({}, l, { groupe_superset: null });
      delete n.superset_habituel;
      return n;
    });
  }
  // Les zones en priorité dont cet exercice porte un muscle principal.
  function zonesPrioritaires(ctx, slug) {
    var prim = liste((ctx.catalogue[slug] || {}).muscles_primaires);
    return racine.THSemaine.ZONES.filter(function (z) {
      return contient(liste(ctx.priorites), z.cle) && z.muscles.some(function (m) { return contient(prim, m); });
    }).map(function (z) { return z.cle; });
  }
  // Les zones qu'aucun exercice de la semaine ne travaille en direct ; une priorité a sa propre phrase (`phraseDesPriorites`).
  function zonesSansExercice(routines, catalogue, priorites) {
    return racine.THSemaine.ZONES.filter(function (z) {
      return !contient(liste(priorites), z.cle) && !routines.some(function (rt) { return rt.exercices.some(function (l) {
        return liste((catalogue[l.exercise_slug] || {}).muscles_primaires).some(function (m) { return contient(z.muscles, m); });
      }); });
    }).map(function (z) { return z.cle; });
  }
  // Une place facultative (`Generateur.PLACES_FACULTATIVES`) saute ENTIÈRE quand sa séance déborde, avant les enchaînements et avant toute coupe : elle ne coûte ni une série ni un
  // superset aux autres. Un muscle en priorité n'en a pas besoin : `servirLesPriorites` lui donne déjà ses séries, elle les compterait deux fois.
  function sansLesFacultatives(routines, retirer) {
    return routines.map(function (rt) { return Object.assign({}, rt, { exercices: rt.exercices.filter(function (l) { return !contient(racine.THGenerateur.PLACES_FACULTATIVES, l.motif) || !retirer(rt, l); }) }); });
  }
  function raccourcirLeProgramme(routinesDuProgramme, ctx) {
    var cible = ctx.cible;
    if (cible === null) return routinesDuProgramme;
    var Generateur = ctx.Generateur || racine.THGenerateur, Moteur = ctx.Moteur || racine.THMoteur;
    // La semaine en cours de coupe : les séances déjà raccourcies, puis celles qui restent. Une coupe se juge sur elle (`THCibles.gardienDeLaSemaine`), jamais sur la séance seule.
    var semaine = racine.THModele.copieProfonde(routinesDuProgramme);
    return routinesDuProgramme.map(function (rt, rang) {
      // 188-2 — jamais une priorité (la personne l'a choisie) : exemptée.
      // 24/12/2026 — ni l'exercice d'équilibre (65 ans et plus) : sans muscle, il passait pour du cardio de fin et partait le premier. Il reste aussi quand la
      // durée maximum reprend les séries des priorités.
      var equilibre = Generateur.exercicesDEquilibre(rt.exercices.map(function (l) { return l.exercise_slug; }));
      var exemptes = Generateur.protegesDesPriorites(
        rt.exercices.map(function (l) { return l.exercise_slug; }), ctx.priorites, ctx.catalogue).concat(equilibre);
      // 23/12/2026 — le temps manque : les deux places que la table a prévues pour s'enchaîner se groupent AVANT toute coupe. « Non » : le raccourci ne groupe rien.
      var ferme = ctx.supersets === 'non', ecartee = pairesEcartees(ctx, rt.nom);
      if (!ferme && Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie) > cible * 60) rt = grouperLesPaires(rt, ctx, ecartee);
      var options = { sansSuperset: ferme, parSerie: ctx.parSerie, separation: ecartee, opposes: function (x, y) { return Generateur.opposes(x, y, ctx.catalogue); } };
      semaine[rang] = racine.THModele.copieProfonde(rt);
      var r = Moteur.raccourcirRoutine(ctx.structureDe(rt), cible, exemptes,
        Object.assign({}, options, racine.THCibles.gardienDeLaSemaine(semaine, rang, ctx.catalogue, exemptes)));
      // 23/12/2026 — LA DURÉE MAXIMUM GAGNE : la coupe a tout pris ailleurs et la séance déborde encore. Elle reprend alors les séries des
      // priorités (mêmes planchers), sur ce qui reste, et l'aperçu le dit (`phraseDesPriorites`).
      if (!r.tient && exemptes.length > equilibre.length) {
        var encore = Moteur.raccourcirRoutine(r.exercices, cible, equilibre,
          Object.assign({}, options, racine.THCibles.gardienDeLaSemaine(semaine, rang, ctx.catalogue, equilibre)));
        if (ctx.coupees) rt.exercices.forEach(function (l, j) {
          if (exemptes.indexOf(l.exercise_slug) < 0 || !encore.exercices[j] || encore.exercices[j].tr >= r.exercices[j].tr) return;
          zonesPrioritaires(ctx, l.exercise_slug).forEach(function (z) { ctx.coupees[z] = true; });
        });
        r = { exercices: encore.exercices, journal: r.journal.concat(encore.journal), tient: encore.tient };
      }
      // Le raccourci numérote ses supersets sur la STRUCTURE (groupes renumérotés dans l'ordre) : ici, chaque superset neuf prend un numéro libre parmi les LIGNES de la séance.
      var groupesNeufs = {}, dernierGroupe = rt.exercices.reduce(function (n, l) { return Math.max(n, Number(l.groupe_superset) || 0); }, 0);
      r.journal.forEach(function (t) { if (t.quoi === 'superset' && !groupesNeufs[t.groupe]) groupesNeufs[t.groupe] = ++dernierGroupe; });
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
          if (t.quoi === 'superset' && (t.i === j || t.j === j)) nl.groupe_superset = groupesNeufs[t.groupe];
          if (t.quoi === 'repos' && t.i === j) nl.repos_raccourci_s = t.apres;
        });
        if (tr > 0) lignes.push(nl);
      });
      lignes = sansOrphelin(lignes);
      return Object.assign({ nom: rt.nom, exercices: lignes }, rt.hybride ? { hybride: rt.hybride } : {});
    });
  }

  // 25/12/2026 — LES PAIRES DU COACH, PUIS LA COUPE : une seule chaîne pour un programme neuf et pour celui d'un historique. Les muscles opposés d'abord (`Generateur.associer` :
  // « Oui », dans toutes les séances ; pas de réponse, tant que la séance dépasse), puis le raccourci, qui enchaîne deux petits exercices sans rapport s'il manque encore du temps
  // (`Moteur.raccourcirRoutine`, étape 4). « Non » (un débutant et 65 ans et plus sans « Oui » compris : `Profil.supersetsPourConstruire`) : aucune paire. Une table déjà bâtie
  // en supersets (la calisthénie) garde les siens. Rend les routines.
  // `ctx.pairesApres` : les paires d'opposés se posent plus tard (`construireDansLOrdre`, la priorité d'abord).
  function enchainerPuisRaccourcir(routines, ctx) {
    if (!ctx.pairesApres && !dejaEnSupersets(routines)) routines = fondreLesVoisins(enchainerLesOpposes(routines, ctx, false));
    return fondreLesVoisins(raccourcirLeProgramme(routines, ctx));
  }
  // `garder` : les paires déjà posées restent, le coach en cherche d'autres.
  function enchainerLesOpposes(routines, ctx, garder) {
    return (ctx.Generateur || racine.THGenerateur).associer({ routines: routines, structures: routines.map(ctx.structureDe), cible_min: ctx.cible, parSerie: ctx.parSerie, catalogue: ctx.catalogue,
      refus_paires: ctx.refusPaires, supersets: ctx.supersets, refus_stables: ctx.refusStables, priorites: ctx.priorites, garder: garder }).routines;
  }
  function dejaEnSupersets(routines) {
    return routines.some(function (rt) { return rt.exercices.some(function (l) { return l.groupe_superset !== null && l.groupe_superset !== undefined && !l.superset_habituel; }); });
  }

  // LA chaîne du gabarit : générer la semaine, régler son volume (`THCibles`, selon `programme.volume` de la spécialité), servir les priorités, fondre, raccourcir, fondre.
  // 23/12/2026 — les priorités de zone se servent UNE fois, sur la semaine réglée, pour tous les buts : ni le générateur ni les cibles ne les lisent plus.
  // Le temps à remplir : la cible du raccourci ; sans elle (« J'ai de la marge »), la durée déclarée ; sans durée, le défaut du remplissage.
  // `construireAvecFaits` rend aussi les faits de la construction (`ecarts` : les cibles pas tenues ; `repere` : les muscles sous le repère bas ; `priorites` : ce que
  // chaque priorité a reçu), jamais une alerte ; `construireLeProgramme` rend les seules routines.
  // 24/12/2026 — la promesse des séries passe avant le jour pur : si des jours purs (pousser / tirer / jambes) laissent un muscle plus bas sous sa plage que des jours
  // mêlés (priorité, séance courte), le programme garde ses jours mêlés.
  // 31/12/2026 — peu de tractions, et une aide derrière : une seule place. Une limite de temps qui a séparé la paire refait la semaine avec l'aide seule, aux reps du but.
  function construireAvecFaits(catalogue, entree, ctx) {
    var G = ctx.Generateur || racine.THGenerateur, r = construireLaSemaine(catalogue, entree, ctx);
    if (racine.THModele.specialiteDe((entree || {}).objectif).programme.gabarit === 'calisthenie') return r;   // sa table pose la sienne
    if (ctx.cible && G.paireRompue(catalogue, entree || {}, r.routines)) r = construireLaSemaine(catalogue, Object.assign({}, entree, { aideSeule: true }), ctx);
    return r;
  }
  function construireLaSemaine(catalogue, entree, ctx) {
    var pur = construireUne(catalogue, entree, ctx), cibles = racine.THCibles.ciblesPour(entree || {});
    if (!cibles || !pur.routines.some(function (rt) { return liste(rt.exercices).some(function (l) { return l.jourPur; }); })) return pur;
    var sous = function (rts) {
      var r = {};
      racine.THCibles.ecartsDe(rts, cibles, catalogue).forEach(function (x) { if (x.valeur < x.min - EPS) r[x.groupe] = x.valeur; });
      return r;
    };
    var manques = sous(pur.routines);
    if (!Object.keys(manques).length) return pur;
    var mele = construireUne(catalogue, Object.assign({}, entree, { joursMeles: true }), ctx), avec = sous(mele.routines);
    return Object.keys(manques).some(function (g) { return !(g in avec) || avec[g] > manques[g] + EPS; }) ? mele : pur;
  }
  // 25/12/2026 — UN MUSCLE EN PRIORITÉ ET DES PAIRES : dans quel ordre ? Les paires d'abord sauvent des séries à toute la semaine ; mais retirer un exercice déjà enchaîné rallonge
  // la séance, et la priorité ne trouve plus sa place (« Bras » en 30 min ne gagnait rien). La priorité d'abord la sert, puis les paires reprennent le temps. La semaine se construit
  // dans les deux ordres ; le second gagne quand il donne plus de séries à la priorité, sans qu'un autre muscle passe sous le repère bas ni qu'une barre perde une série.
  function construireUne(catalogue, entree, ctx) {
    var pairesDabord = construireDansLOrdre(catalogue, entree, ctx, false), cibles = racine.THCibles.ciblesPour(entree || {});
    if (!cibles || !pairesDabord.paires.length || !Object.keys(cibles.groupes).some(racine.THCibles.choisisPar(entree))) return pairesDabord;
    var prioriteDabord = construireDansLOrdre(catalogue, entree, ctx, true);
    return sertMieuxLaPriorite(prioriteDabord.routines, pairesDabord.routines, cibles, entree, ctx) ? prioriteDabord : pairesDabord;
  }
  function sertMieuxLaPriorite(a, b, cibles, entree, ctx) {
    var Cibles = racine.THCibles, G = ctx.Generateur || racine.THGenerateur, cat = ctx.catalogue, parA = Cibles.seriesParGroupe(a, cibles, cat), parB = Cibles.seriesParGroupe(b, cibles, cat);
    var directes = function (rts) {
      return racine.THSemaine.ZONES.reduce(function (t, z) { return t + (liste(entree.priorites).indexOf(z.cle) >= 0 ? Cibles.seriesDirectes(rts, z.cle, cat) : 0); }, 0);
    };
    var auxBarres = function (rts) {
      return rts.reduce(function (t, rt) { return rt.exercices.reduce(function (n, l) { return n + (G.estBarreLourde(l.exercise_slug, cat) ? l.series : 0); }, t); }, 0);
    };
    return directes(a) > directes(b) && auxBarres(a) >= auxBarres(b) &&
      Object.keys(parA).every(function (g) { return parA[g] >= Math.min(parB[g], racine.THModele.PLANCHER_DE_SERIES) - EPS; });
  }
  // 30/12/2026 (accord d'Aurélien, remplace le 23/12 « il ne coupe pas les grands mouvements ») — LA LIMITE DE TEMPS TIENT. Quand la coupe des petits exercices
  // (`raccourcirLeProgramme`) ne suffit pas, le coach retire dans cet ordre : 1. du repos aux séries qui ne sont pas lourdes (`REPOS_SERRE_S`) ; 2. des séries (jamais sous
  // `SERIES_LOURDES_MIN` en lourd, `SERIES_MIN` ailleurs) ; 3. un exercice, celui qui coûte le moins à la semaine par minute gagnée. Restent toujours : le premier de la séance,
  // chaque grande barre au moins un jour, un exercice pour chaque gros groupe (`THCibles.PLAGES[…].gros`), et les jours que la fiche du but demande (`programme.jourDeBarre`).
  // Seulement pour un programme que le coach construit : les séances d'une personne ne perdent jamais un exercice ainsi.
  // Coachs (Barbell Logic, Tony Gentilcore, Jeremy Ethier) ; repos : 2 min ou plus chez l'entraîné (Iversen 2021, avis d'experts). L'ordre exact est une convention.
  var REPOS_SERRE_S = 120, SERIES_LOURDES_MIN = 3, SERIES_MIN = 2;
  function joursParBarre(rts, ctx) {
    var G = ctx.Generateur || racine.THGenerateur, n = {};
    rts.forEach(function (rt) { racine.THModele.GRANDES_BARRES.forEach(function (b) {
      if (rt.exercices.some(function (l) { return G.familleDeBarre(l.exercise_slug, ctx.catalogue) === b; })) n[b] = (n[b] || 0) + 1;
    }); });
    return n;
  }
  var SERIES_PLUS = 4;
  // Deux passages quand il y a des priorités : le premier les protège, le second (`origine` : la semaine d'avant le premier) leur prend aussi, et rend ce que le premier avait retiré en trop.
  function resserrerLaSemaine(depart, entree, ctx, exemptes, prioritesProtegees, origine) {
    var reference = origine || depart;
    var M = racine.THModele, Cibles = racine.THCibles, G = ctx.Generateur || racine.THGenerateur, Moteur = ctx.Moteur || racine.THMoteur, cat = ctx.catalogue, plancher = M.PLANCHER_DE_SERIES;
    var fiche = M.specialiteDe(entree.objectif).programme, demandes = fiche.jourDeBarre || {}, oublies = liste(fiche.petitsSiPresse);
    var minutes = function (rt) { return Math.round(Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie) / 60); };
    var secondes = function (rt) { return Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie); };
    if (!reference.some(function (rt) { return minutes(rt) > ctx.cible; })) return depart;
    var rts = M.copieProfonde(depart), groupes = {}, joursAvant = joursParBarre(depart, ctx);
    var porte = function (l, g) { return Cibles.PLAGES[g].muscles.some(function (m) { return contient(liste((cat[l.exercise_slug] || {}).muscles_primaires), m); }); };
    var servi = function (R, g) { return R.some(function (rt) { return rt.exercices.some(function (l) { return porte(l, g); }); }); };
    Object.keys(Cibles.PLAGES).forEach(function (g) {
      if (Cibles.PLAGES[g].lo > 0 && !contient(oublies, g)) groupes[g] = { muscles: Cibles.PLAGES[g].muscles, min: 0, max: 0 };
    });
    var gros = Object.keys(groupes).filter(function (g) { return Cibles.PLAGES[g].gros && servi(depart, g); });
    var principaux = {};
    Cibles.PRINCIPAUX.forEach(function (g) { principaux[g] = { muscles: Cibles.PLAGES[g].muscles, min: 0, max: 0 }; });
    var joursPerdus = function (R) { var jours = joursParBarre(R, ctx); return Object.keys(demandes).filter(function (b) { return (jours[b] || 0) < Math.min(demandes[b], joursAvant[b] || 0); }).length; };
    // Ce qui manque à la semaine : les séries sous le repère bas, deux fois plus sous la moitié du repère, deux fois plus pour un gros groupe ; un jour de barre demandé coûte plus que tout.
    var manque = function (R) {
      var v = Cibles.seriesParGroupe(R, { groupes: groupes }, cat);
      return Object.keys(groupes).reduce(function (a, g) {
        return a + (Cibles.PLAGES[g].gros ? 2 : 1) * (Math.max(0, plancher - v[g]) + 2 * Math.max(0, plancher / 2 - v[g]));
      }, 0) + 1000 * joursPerdus(R);
    };
    // Les muscles des priorités, comptés comme partout (la moitié pour un muscle qui aide) : retirer un développé enlève aussi aux triceps.
    var choisis = {};
    liste(entree.priorites).forEach(function (z) {
      var zone = racine.THSemaine.ZONES.filter(function (x) { return x.cle === z; })[0];
      Object.keys(Cibles.PLAGES).forEach(function (g) { if (zone && Cibles.PLAGES[g].muscles.some(function (m) { return contient(zone.muscles, m); })) choisis[g] = { muscles: Cibles.PLAGES[g].muscles, min: 0, max: 0 }; });
    });
    // Un déséquilibre déjà là ne se répare pas en retirant : seul celui que la coupe ajoute coûte (sinon un développé partait pour une minute de trop).
    var desequilibre = fiche.equilibre ? Cibles.manqueDesRapports(depart, cat) : 0;
    var volumeChoisi = Cibles.seriesParGroupe(depart, { groupes: choisis }, cat);
    // En plus de `manque` : ce qu'une priorité choisie perd, et l'équilibre tirage / poussée quand la fiche l'exige (`programme.equilibre`, I303).
    var prix = function (R) {
      var v = Cibles.seriesParGroupe(R, { groupes: choisis }, cat);
      return manque(R) + 2 * Object.keys(choisis).reduce(function (a, g) { return a + Math.max(0, volumeChoisi[g] - v[g]); }, 0) + 2 * liste(entree.priorites).reduce(function (a, z) { return a + Math.max(0, Cibles.seriesDirectes(depart, z, cat) - Cibles.seriesDirectes(R, z, cat)); }, 0) +
        (fiche.equilibre ? 50 * Math.max(0, Cibles.manqueDesRapports(R, cat) - desequilibre) : 0);
    };
    var sousLeRepere = function (R) { var v = Cibles.seriesParGroupe(R, { groupes: principaux }, cat); return Object.keys(principaux).filter(function (g) { return v[g] < plancher - EPS; }); };
    // Un grand muscle sous le repère bas compte pour un, sans aucun exercice direct pour deux.
    var grandsEnManque = function (R) { return sousLeRepere(R).length + Object.keys(principaux).filter(function (g) { return !servi(R, g); }).length; };
    var seriesChoisies = function (R) { return liste(entree.priorites).reduce(function (a, z) { return a + Cibles.seriesDirectes(R, z, cat); }, 0); };
    var prioritesServies = function (R) { return liste(entree.priorites).filter(function (z) { return Cibles.seriesDirectes(R, z, cat) > 0; }).length; };
    var garde = function (R) { var j = joursParBarre(R, ctx); return Object.keys(joursAvant).every(function (b) { return j[b] > 0; }); };
    var avec = function (k, lignes) { return rts.map(function (rt, i) { return i === k ? Object.assign({}, rt, { exercices: sansOrphelin(lignes) }) : rt; }); };
    var ligneA = function (k, i, plus) { return rts[k].exercices.map(function (l, j) { return j === i ? Object.assign({}, l, plus) : l; }); };
    var deBase = function (l) { var e = cat[l.exercise_slug] || {}; return Moteur.estPolyarticulaire({ slug: l.exercise_slug, prim: liste(e.muscles_primaires), sec: liste(e.muscles_secondaires), stab: liste(e.muscles_stabilisateurs) }); };
    var nombreDe = function (R, slug) { return R.reduce(function (n, rt) { return n + rt.exercices.filter(function (l) { return l.exercise_slug === slug; }).length; }, 0); };
    // Une barre qui revient un autre jour de la semaine peut descendre à `SERIES_MIN` séries lourdes : mieux vaut deux jours courts qu'un jour de barre en moins.
    var aUnAutreJour = function (R, l) { return joursParBarre(R, ctx)[G.familleDeBarre(l.exercise_slug, cat)] > 1; };
    // Faire tenir une séance qui vient de recevoir un exercice : une série de moins, la moins chère à chaque fois, jamais sous les minimums ; `null` si ça ne suffit pas.
    var tasser = function (R, k, limite) {
      while (minutes(R[k]) > limite) {
        var moins = null;
        R[k].exercices.forEach(function (l, i) {
          if (l.reculs > 0 || l.series <= (l.lourd ? SERIES_LOURDES_MIN : SERIES_MIN)) return;
          var T = R.map(function (rt, n) { return n !== k ? rt : Object.assign({}, rt, { exercices: rt.exercices.map(function (x, j) { return j === i ? Object.assign({}, x, { series: x.series - 1, raccourcie: true }) : x; }) }); }), p = prix(T);
          if (!moins || p < moins.p - EPS) moins = { p: p, rts: T };
        });
        if (!moins) return null;
        R = moins.rts;
      }
      return R;
    };
    var moinsBon = function (a, b) { for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > EPS) return a[i] > b[i]; return false; };
    rts.forEach(function (_, k) {
      if (minutes(rts[k]) <= ctx.cible) return;
      ctx.structureDe(rts[k]).forEach(function (x, i) {
        var l = rts[k].exercices[i];
        if (l && x.slug === l.exercise_slug && !l.lourd && x.groupe == null && x.repos > REPOS_SERRE_S) rts = avec(k, ligneA(k, i, { repos_raccourci_s: REPOS_SERRE_S }));
      });
      // 31/12/2026 — les petits d'abord, `rang` : 0, une série d'un exercice qui n'est pas une grande barre, une isolation, ou un mouvement de base dont un autre de la séance travaille
      // les mêmes muscles (`double`) ; 1, une série plus légère d'une grande barre ; 2, le squat, le couché et le soulevé lourds, ou un mouvement de base entier ;
      // 3, ce qui ferait passer un grand muscle (`THCibles.PRINCIPAUX`) sous le repère bas, ou lui prendrait son dernier exercice : une isolation peut être la seule à le tenir, ou coûter une série à une priorité ; 4, le dernier exercice d'une priorité, ou la troisième série d'une barre qui revient un autre jour ; 5, un jour de barre que le but demande.
      var double = function (l) { return liste((cat[l.exercise_slug] || {}).muscles_primaires).every(function (m) { return rts[k].exercices.some(function (x) { return x !== l && contient(liste((cat[x.exercise_slug] || {}).muscles_primaires), m); }); }); };
      var rang = function (l, retire) { var barre = G.estBarreLourde(l.exercise_slug, cat); return l.lourd || retire && deBase(l) && (barre || !double(l)) ? 2 : barre ? 1 : 0; };
      while (minutes(rts[k]) > ctx.cible) {
        var mieux = null, enManque = grandsEnManque(rts), perdus = joursPerdus(rts), choisies = seriesChoisies(rts), servies = prioritesServies(rts), base = prix(rts), t0 = secondes(rts[k]);
        var essayer = function (lignes, i, retire) {
          var R = avec(k, lignes), gain = (t0 - secondes(R[k])) / 60, l = rts[k].exercices[i];
          if (gain <= 0 || !garde(R)) return;
          var note = [joursPerdus(R) > perdus ? 5 : prioritesServies(R) < servies || !retire && l.lourd && l.series <= SERIES_LOURDES_MIN ? 4 : grandsEnManque(R) > enManque || seriesChoisies(R) < choisies ? 3 : rang(l, retire), Math.round((prix(R) - base) / gain * 100) / 100, retire, -M.seriesDeLaLigne(l), -i];
          if (!mieux || moinsBon(mieux.note, note)) mieux = { note: note, rts: R };
        };
        rts[k].exercices.forEach(function (l, i) {
          if (contient(exemptes, l.exercise_slug)) return;
          if (l.reculs > 0) {
            var sans = Object.assign({}, l, { reculs: l.reculs - 1, raccourcie: true });
            if (!sans.reculs) { delete sans.reculs; delete sans.reps_recul; }
            essayer(rts[k].exercices.map(function (x, j) { return j === i ? sans : x; }), i, 0);
          } else if (l.series > (l.lourd && !aUnAutreJour(rts, l) ? SERIES_LOURDES_MIN : SERIES_MIN)) essayer(ligneA(k, i, { series: l.series - 1, raccourcie: true }), i, 0);
          if (i > 0 && rts[k].exercices.length > 2) essayer(rts[k].exercices.filter(function (x, j) { return j !== i; }), i, 1);
        });
        // Les priorités sont encore protégées : un jour de barre demandé ne part pas à leur place, le passage suivant leur prend d'abord une série.
        if (!mieux || prioritesProtegees && mieux.note[0] === 5) break;
        rts = mieux.rts;
      }
    });
    if (prioritesProtegees) return rts;   // la suite se juge une fois tout retiré : remettre un exercice avant bloquait le second passage
    // Une priorité ou un gros groupe a tout perdu, séance après séance : son exercice reprend la place la moins utile de la semaine. Une priorité peut céder UN de ses exercices, jamais le dernier.
    var priorites = liste(entree.priorites).filter(function (z) { return Cibles.seriesDirectes(rts, z, cat) > 0; });
    var debout = (ctx.Generateur || racine.THGenerateur).exercicesDEquilibre(rts.reduce(function (t, rt) { return t.concat(rt.exercices.map(function (l) { return l.exercise_slug; })); }, []));
    liste(entree.priorites).filter(function (z) { return Cibles.seriesDirectes(depart, z, cat) > 0; }).map(function (z) {
      return { porte: function (l) { return Cibles.travaille(l.exercise_slug, z, cat); } };
    }).concat(gros.map(function (g) { return { porte: function (l) { return porte(l, g); } }; })).forEach(function (x0) {
      if (rts.some(function (rt) { return rt.exercices.some(x0.porte); })) return;
      var mieux = null;
      depart.forEach(function (rt) { rt.exercices.forEach(function (l0) {
        if (!x0.porte(l0)) return;
        var l = Object.assign({}, l0, { groupe_superset: null, series: Math.min(l0.series, SERIES_MIN) });
        if (!l.lourd) l.repos_raccourci_s = Math.min(l.repos_raccourci_s || REPOS_SERRE_S, REPOS_SERRE_S);
        rts.forEach(function (rt2, k) {
          // À la fin, sans rien retirer ; à la fin, une barre qui a un autre jour dans la semaine descendue à `SERIES_MIN` ; ou à la place d'un exercice ou de deux, jamais du premier.
          var essais = [rt2.exercices.concat(l), rt2.exercices.map(function (y) { return aUnAutreJour(rts, y) && y.series > SERIES_MIN ? Object.assign({}, y, { series: SERIES_MIN, raccourcie: true }) : y; }).concat(l)];
          var cede = rt2.exercices.map(function (x, i) { return i > 0 && !contient(debout, x.exercise_slug) ? i : -1; }).filter(function (i) { return i > 0; });
          cede.forEach(function (i) { cede.forEach(function (n) {
            if (n >= i) essais.push(rt2.exercices.map(function (y, j) { return j === i ? l : y; }).filter(function (y, j) { return j === i || j !== n; }));
          }); });
          essais
            .forEach(function (lignes) {
              var R = tasser(avec(k, lignes), k, Math.max(ctx.cible, minutes(rt2)));
              if (!R || !garde(R) || !priorites.every(function (z) { return Cibles.seriesDirectes(R, z, cat) > 0; }) || gros.some(function (h) { return servi(rts, h) && !servi(R, h); })) return;
              var m = prix(R);
              if (!mieux || m < mieux.m - EPS) mieux = { m: m, rts: R };
            });
        });
      }); });
      if (mieux) rts = mieux.rts;
    });
    // 31/12/2026 — un grand muscle est resté sous le repère bas : un petit exercice de la séance laisse sa place aux séries qui lui manquent. Le moins cher de ces échanges, et seulement s'il règle le manque.
    for (;;) {
      var echange = null, manque0 = grandsEnManque(rts), choisies0 = seriesChoisies(rts), jours0 = joursPerdus(rts);
      rts.forEach(function (rt, k) { rt.exercices.forEach(function (l, i) {
        if (l.lourd || l.reculs > 0 || !sousLeRepere(rts).some(function (g) { return porte(l, g); })) return;
        rt.exercices.forEach(function (x, j) {
          if (j === i || j === 0 || x.lourd || contient(exemptes, x.exercise_slug)) return;
          for (var n = l.series + 1; n <= SERIES_PLUS; n++) {
            var R = avec(k, ligneA(k, i, { series: n }).filter(function (y, m) { return m !== j; }));
            if (R[k].exercices.length < 2 || minutes(R[k]) > ctx.cible || !garde(R) || grandsEnManque(R) >= manque0 || seriesChoisies(R) < choisies0 || joursPerdus(R) > jours0) continue;
            var p = prix(R);
            if (!echange || p < echange.p - EPS) echange = { p: p, rts: R };
          }
        });
      }); });
      if (!echange) break;
      rts = echange.rts;
    }
    // Ce qui a été retiré en trop revient, tant qu'il y a des minutes : d'abord un grand muscle resté sous le repère bas (jusqu'à `SERIES_PLUS` séries), puis un mouvement de base parti en entier,
    // une série d'une grande barre, une autre série, et en dernier un petit exercice parti en entier. Puis le repos.
    rts.forEach(function (rt, k) {
      for (;;) {
        var mieux = null, manquants = sousLeRepere(rts), base = prix(rts);
        rts[k].exercices.forEach(function (l, i) {
          var o = reference[k].exercices.filter(function (x) { return x.exercise_slug === l.exercise_slug; })[0];
          var sert = !l.lourd && !(l.reculs > 0) && l.series < SERIES_PLUS && manquants.some(function (g) { return porte(l, g); });
          if (!o || l.series >= o.series && !sert) return;
          var R = avec(k, ligneA(k, i, { series: l.series + 1 }));
          if (minutes(R[k]) > ctx.cible || l.series >= o.series && prix(R) > base + EPS) return;
          var note = [sert ? 0 : 2, l.lourd ? 0 : 1, prix(R), l.series, i];
          if (!mieux || moinsBon(mieux.note, note)) mieux = { note: note, rts: R };
        });
        reference[k].exercices.forEach(function (o, i) {
          if (o.facultatif || nombreDe(rts, o.exercise_slug) >= nombreDe(reference, o.exercise_slug) || rts[k].exercices.some(function (l) { return l.exercise_slug === o.exercise_slug; })) return;
          var l = Object.assign({}, o, { groupe_superset: null, raccourcie: true, series: Math.min(o.series, o.lourd ? SERIES_LOURDES_MIN : SERIES_MIN) });
          delete l.reculs; delete l.reps_recul;
          if (!l.lourd) l.repos_raccourci_s = Math.min(l.repos_raccourci_s || REPOS_SERRE_S, REPOS_SERRE_S);
          var avant = reference[k].exercices.slice(0, i).map(function (x) { return x.exercise_slug; }), place = rts[k].exercices.filter(function (x) { return contient(avant, x.exercise_slug); }).length;
          var R = avec(k, rts[k].exercices.slice(0, place).concat(l, rts[k].exercices.slice(place)));
          if (minutes(R[k]) > ctx.cible || prix(R) > base + EPS) return;
          var note = [manquants.some(function (g) { return porte(l, g); }) ? 0 : deBase(l) ? 1 : 3, l.lourd ? 0 : 1, prix(R), l.series, i];
          if (!mieux || moinsBon(mieux.note, note)) mieux = { note: note, rts: R };
        });
        if (!mieux) break;
        rts = mieux.rts;
      }
      var reposees = rts[k].exercices.map(function (l) {
        var o = reference[k].exercices.filter(function (x) { return x.exercise_slug === l.exercise_slug; })[0], n = Object.assign({}, l);
        if (o && o.repos_raccourci_s === undefined) delete n.repos_raccourci_s;
        if (o && n.series === o.series && !o.raccourcie) delete n.raccourcie;
        return n;
      });
      if (minutes(avec(k, reposees)[k]) <= ctx.cible) rts = avec(k, reposees);
    });
    return rts;
  }
  // Ce que `resserrerLaSemaine` a fait, pour l'aperçu : les exercices partis de la semaine, et les zones qui n'ont plus d'exercice direct. `null` : rien n'est parti.
  function faitsDuResserrement(avant, apres, ctx) {
    var slugs = function (rts) { return rts.reduce(function (t, rt) { return t.concat(rt.exercices.map(function (l) { return l.exercise_slug; })); }, []); };
    var restent = slugs(apres), partis = slugs(avant).filter(function (x, i, t) { return t.indexOf(x) === i && !contient(restent, x); });
    var vides = zonesSansExercice(avant, ctx.catalogue, []);
    return { cible: ctx.cible, partis: partis, sans: zonesSansExercice(apres, ctx.catalogue, []).filter(function (z) { return !contient(vides, z); }),
      moins: seriesDeLaSemaine(apres) < seriesDeLaSemaine(avant) };
  }
  function seriesDeLaSemaine(rts) {
    return rts.reduce(function (t, rt) { return t + rt.exercices.reduce(function (n, l) { return n + (l.facultatif || l.role === 'cardio' ? 0 : racine.THModele.seriesDeLaLigne(l)); }, 0); }, 0);
  }
  function construireDansLOrdre(catalogue, entree, ctx, prioriteDabord) {
    var Generateur = ctx.Generateur || racine.THGenerateur, Cibles = racine.THCibles, e = entree || {};
    var routines = Generateur.generer(catalogue, entree), faits = null, tableDepart = routines;
    var cible = typeof ctx.cible === 'number' ? ctx.cible : null, declaree = Number(ctx.declaree) > 0 ? Number(ctx.declaree) : null;
    var cibles = Cibles.ciblesPour(e);
    var aRemplir = cible !== null ? cible : declaree;
    // Un socle ne se remplit que d'un temps DÉCLARÉ : sans durée, la table telle quelle.
    if (cibles && !cibles.sansRemplissage && (cibles.mode !== 'socle' || aRemplir !== null)) {
      var r = Cibles.remplir(routines, cibles, { catalogue: catalogue, entree: e, dureeMin: aRemplir, structureDe: ctx.structureDe, parSerie: ctx.parSerie });
      routines = r.routines;
      if (cibles.mode === 'cibles') faits = { ecarts: r.ecarts, journal: r.journal };
    }
    var Moteur = ctx.Moteur || racine.THMoteur;
    var dureeDe = typeof ctx.structureDe === 'function' ? function (rt) { return Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie); } : null;
    var servir = function (rts, entreeDe) { return Cibles.servirLesPriorites(rts, { catalogue: catalogue, entree: entreeDe, dureeDe: dureeDe }); };
    // La priorité que rien n'a pu servir garde sa place facultative, telle quelle : choisir un muscle ne doit jamais en donner moins que ne rien choisir.
    var aServir = {}, s = servir(sansLesFacultatives(routines, function (rt, l) { var zs = zonesPrioritaires(ctx, l.exercise_slug); zs.forEach(function (z) { aServir[z] = true; }); return zs.length > 0; }), e);
    var sansSerie = Object.keys(aServir).filter(function (z) { return !(Cibles.seriesDirectes(s.routines, z, catalogue) > 0); });
    if (sansSerie.length) s = Object.assign(servir(routines, Object.assign({}, e, { priorites: e.priorites.filter(function (z) { return !contient(sansSerie, z); }) })), { manques: s.manques });
    if (Object.keys(s.servies).length || s.manques.length) faits = Object.assign({}, faits, { priorites: { servies: s.servies, manques: s.manques } });
    routines = s.routines;
    // 24/12/2026 (B11-4) — le temps déclaré au-delà de la table, en Force : un ou deux exercices d'assistance par séance. Sans durée, la table seule.
    var enPlus = null;
    if (aRemplir !== null && dureeDe) {
      enPlus = Cibles.servirLAssistance(routines, { catalogue: catalogue, entree: e, budgetS: aRemplir * 60, dureeDe: dureeDe });
      routines = enPlus.routines;
    }
    routines = fondreLesVoisins(routines);
    if (cible !== null) routines = sansLesFacultatives(routines, function (rt) { return Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie) > cible * 60; });
    var avantCoupe = routines, natifs = dejaEnSupersets(routines);
    var coupees = {};
    var finie = enchainerPuisRaccourcir(routines, Object.assign({}, ctx, { coupees: coupees, pairesApres: prioriteDabord }));
    if (Object.keys(coupees).length) faits = Object.assign({}, faits, { priorites: Object.assign({ servies: {}, manques: [] }, faits && faits.priorites, { coupees: Object.keys(coupees), minutes: cible }) });
    var regard = { catalogue: catalogue, entree: e, cibles: cibles, budgetS: aRemplir === null ? null : aRemplir * 60,
      // Les paires se posent après : la séance se mesure avec celles que ses exercices permettront.
      dureeDe: dureeDe, enchainer: prioriteDabord ? function (rt) { return enchainerLesOpposes([rt], ctx, true)[0]; } : null,
      exemptes: Generateur.protegesDesPriorites(finie.reduce(function (t, rt) { return t.concat(rt.exercices.map(function (l) { return l.exercise_slug; })); }, []), ctx.priorites, ctx.catalogue) };
    finie = Cibles.equilibrerLaSemaine(finie, regard);
    if (cibles && (cibles.mode !== 'socle' || aRemplir !== null)) finie = Cibles.servirLeRepereBas(finie, regard);
    if (prioriteDabord) finie = fondreLesVoisins(enchainerLesOpposes(finie, ctx, true));
    finie = Cibles.ordonnerLesSeances(finie, regard);
    finie = finie.map(function (rt) { return Object.assign({}, rt, { exercices: sansOrphelin(rt.exercices) }); });
    if (cible !== null) {
      var avantDeResserrer = finie, equilibre = Generateur.exercicesDEquilibre(finie.reduce(function (t, rt) { return t.concat(rt.exercices.map(function (l) { return l.exercise_slug; })); }, []));
      finie = resserrerLaSemaine(finie, e, ctx, regard.exemptes.concat(equilibre), regard.exemptes.length > 0);
      // La limite gagne aussi sur une priorité, en dernier (la même règle que `raccourcirLeProgramme`).
      if (regard.exemptes.length) finie = resserrerLaSemaine(finie, e, ctx, equilibre, false, avantDeResserrer);
      if (finie !== avantDeResserrer) {
        finie = Cibles.ordonnerLesSeances(finie, regard).map(function (rt) { return Object.assign({}, rt, { exercices: sansOrphelin(rt.exercices) }); });
        var perdues = liste(e.priorites).filter(function (z) { return Cibles.seriesDirectes(finie, z, catalogue) < Cibles.seriesDirectes(avantDeResserrer, z, catalogue); });
        if (perdues.length) {
          perdues = perdues.concat(liste(faits && faits.priorites && faits.priorites.coupees)).filter(function (z, i, t) { return t.indexOf(z) === i; });
          faits = Object.assign({}, faits, { priorites: Object.assign({ servies: {}, manques: [] }, faits && faits.priorites, { coupees: perdues, minutes: cible }) });
        }
        faits = Object.assign({}, faits, { limite: faitsDuResserrement(avantDeResserrer, finie, ctx) });
      }
    }
    s.manques.forEach(function (x) { if (x.cause === 'plein') x.series = Cibles.seriesDirectes(finie, x.zone, catalogue); });
    // Une zone que la suite a fini par servir (repère bas) a reçu des séries : rien à dire.
    if (faits && faits.priorites) faits.priorites.manques = faits.priorites.manques.filter(function (x) {
      return x.cause === 'seche' || x.cause === 'plein' || !(Cibles.seriesDirectes(finie, x.zone, catalogue) > Cibles.seriesDirectes(s.routines, x.zone, catalogue));
    });
    if (faits && faits.ecarts) faits.ecarts = Cibles.ecartsDe(finie, cibles, catalogue);
    // La phrase des priorités coupées se décide sur la semaine FINIE, à la durée que lit `phraseDuDepassement` : jamais « j'ai gardé ta limite » devant une séance qui la dépasse.
    if (faits && faits.priorites && faits.priorites.coupees) faits.priorites.depasse = finie.some(function (rt) { return Math.round(Moteur.dureeEstimee(ctx.structureDe(rt), ctx.parSerie) / 60) > cible; });
    if (cibles) faits = Object.assign({}, faits, { repere: repereBas(finie, cibles, aRemplir, catalogue, entree, ctx) });
    // 23/12/2026 — sans table de volume (Force, Forme), un muscle que la limite de temps fait passer sous le repère bas se dit aussi.
    else if (cible !== null) faits = Object.assign({}, faits, { coupe: perdusSousLeRepere(avantCoupe, finie, catalogue), cible: cible });
    if (enPlus && enPlus.groupes) {
      // `plusLongue` : la séance la plus longue, en minutes ; `null` sans limite de temps, où la construction ne compte pas les chauffes.
      faits = Object.assign({}, faits, { temps: { groupes: enPlus.groupes, minutes: aRemplir, plusLongue: cible === null ? null : Math.round(Math.max.apply(null, finie.map(dureeDe)) / 60) } });
    }
    // Un but qui met son temps aux barres (la fiche porte une assistance, la Force) : les muscles que la semaine ne travaille pas en direct se disent.
    if (Generateur.assistanceDe(catalogue, e)) faits = Object.assign({}, faits, { sans: zonesSansExercice(finie, catalogue, e.priorites) });
    var absentes = isolationsAbsentes(tableDepart, finie, e);
    if (absentes.length) faits = Object.assign({}, faits, { isolations: { absentes: absentes, minutes: aRemplir } });
    var plein = reglageSansEffet(finie, cibles, aRemplir, catalogue, entree, ctx);
    if (plein) faits = Object.assign({}, faits, { reglage: plein });
    // En dernier : il prend la place qui reste, il n'en prend à aucun exercice.
    finie = avecLeCardio(finie, Generateur.cardioDuProgramme(catalogue, e), aRemplir, ctx, catalogue);
    return { routines: finie, faits: faits, paires: natifs ? [] : Generateur.pairesDuCoach(finie) };
  }
  // 26/12/2026 (maquette validée par Aurélien) — LE CARDIO FACULTATIF : à la fin de chaque séance où il tient dans la durée déclarée, chauffes comprises
  // (`ctx.structureDite` : la séance telle que sa carte la dira) ; sans durée déclarée, partout ; sinon nulle part, et rien ne se dit.
  // Il tient quand la durée DITE ne dépasse pas la limite, comme `phraseDuDepassement`. `avec` : les séances déjà complétées de leur cardio (`null` = pas celle-là). Rend leurs
  // rangs. La même règle pour un programme déjà là (« Ma semaine »).
  function placesDuCardio(avec, minutes, dureeDe) {
    return avec.map(function (_, i) { return i; }).filter(function (i) { return !!avec[i] && (minutes === null || Math.round(dureeDe(avec[i]) / 60) <= minutes); });
  }
  // Jamais à la place d'un exercice, ni quand une séance porte déjà du cardio (les siennes, gardées).
  function avecLeCardio(routines, ligne, minutes, ctx, catalogue) {
    var structure = ctx.structureDite || ctx.structureDe;
    if (!ligne || (minutes !== null && typeof structure !== 'function')) return routines;
    if (routines.some(function (rt) { return rt.exercices.some(function (l) { return racine.THModele.estExerciceSortie(catalogue[l.exercise_slug]); }); })) return routines;
    var avec = routines.map(function (rt) { return rt.exercices.length ? Object.assign({}, rt, { exercices: rt.exercices.concat(Object.assign({}, ligne)) }) : null; });
    var places = placesDuCardio(avec, minutes, function (rt) { return (ctx.Moteur || racine.THMoteur).dureeEstimee(structure(rt), ctx.parSerie); });
    return routines.map(function (rt, i) { return places.indexOf(i) >= 0 ? avec[i] : rt; });
  }
  // 23/12/2026 — « DES EXERCICES EN PLUS ? » : la durée que chaque exercice ajoute à la séance qui le reçoit, en minutes entières. La MÊME estimation que
  // partout (`Moteur.dureeEstimee` sur la structure de `ctx.structureDe`), lue sur le programme que le générateur bâtit AVEC l'exercice, moins celui d'avant :
  // jamais « 3 min » écrit à la main. `null` quand l'estimation n'est pas fiable (aucune séance n'a reçu l'exercice, ou la durée ne grandit pas).
  // `cles` : des clés de `Modele.ISOLATIONS_EN_PLUS`. Rend `{ cle: minutes | null }`.
  function dureesDesIsolations(catalogue, entree, ctx, cles) {
    var Generateur = ctx.Generateur || racine.THGenerateur, M = ctx.Moteur || racine.THMoteur, sortie = {};
    var base = Generateur.generer(catalogue, Object.assign({}, entree, { isolations: [] }));
    var duree = function (rt) { return M.dureeEstimee(ctx.structureDe(rt), ctx.parSerie); };
    liste(cles).forEach(function (cle) {
      sortie[cle] = null;
      var avec = Generateur.generer(catalogue, Object.assign({}, entree, { isolations: [cle] }));
      for (var i = 0; i < avec.length && i < base.length; i++) {
        if (liste(avec[i].exercices).length > liste(base[i].exercices).length) {
          var d = duree(avec[i]) - duree(base[i]);
          sortie[cle] = d > 0 ? Math.max(1, Math.round(d / 60)) : null;
          break;
        }
      }
    });
    return sortie;
  }
  // 23/12/2026 — LES MUSCLES SOUS LE REPÈRE BAS de la semaine finie (`Modele.PLANCHER_DE_SERIES`), et ce qui les y amène TOUS, vérifié en reconstruisant : une séance de plus, sinon
  // un quart d'heure de plus par séance. Pas de minutes à qui a dit « C'est mon maximum » (`ctx.cible`). Aucun remède ne suffit : `remede` vaut `null`, l'écran n'en dit pas.
  // Rend `{ minutes, debutant, sous: [groupes], sansExercice: [groupes], remede: 'seance' | 'minutes' | null }`.
  var MINUTES_DE_PLUS = 15;
  function repereBas(routines, cibles, minutes, catalogue, entree, ctx) {
    var Cibles = racine.THCibles;
    var bas = Cibles.ecartsDe(routines, cibles, catalogue).filter(function (x) { return x.valeur < racine.THModele.PLANCHER_DE_SERIES - EPS; }).map(function (x) { return x.groupe; });
    // Sans exercice : ni dans la semaine, ni dans les motifs du groupe avec ce matériel. Une semaine trop courte n'est pas un manque de matériel.
    var possible = function (g) { return Cibles.unExerciceExiste(Cibles.motifsDuGroupe(g), catalogue, entree); };
    var r = { minutes: minutes, debutant: racine.THProfil.estDebutant(entree), sous: bas.filter(possible), sansExercice: bas.filter(function (g) { return !possible(g); }), remede: null };
    if (!r.sous.length || ctx.sansRemede) return r;
    var suffit = function (e, c) {
      var autre = construireAvecFaits(catalogue, Object.assign({}, entree, e), Object.assign({}, ctx, c, { sansRemede: true }));
      var encore = autre.faits.repere.sous.concat(autre.faits.repere.sansExercice);
      return !encore.some(function (g) { return r.sous.indexOf(g) >= 0; });
    };
    if (routines.length < 6 && suffit({ jours: routines.length + 1 }, {})) r.remede = 'seance';
    else if (typeof ctx.cible !== 'number' && minutes !== null && suffit({}, { declaree: minutes + MINUTES_DE_PLUS })) r.remede = 'minutes';
    return r;
  }
  // 23/12/2026 — « Changer de format » (delta 2026-12-23-format-de-semaine) : chaque format ouvert, construit comme le programme lui-même, et ce qu'il donne.
  // `lignes` : par muscle (but à cibles) les séries et les passages ; sans cibles (Forme), le haut et le bas du corps et leurs passages.
  // `null` s'il n'y a pas de choix. Rien n'est écrit.
  function comparerLesFormats(catalogue, entree, ctx) {
    var G = ctx.Generateur || racine.THGenerateur, Cibles = racine.THCibles;
    var ouverts = G.formatsDe(entree);
    if (!ouverts) return null;
    return ouverts.map(function (f) {
      var e = Object.assign({}, entree, { format: f.cle });
      var routines = construireAvecFaits(catalogue, e, Object.assign({}, ctx, { sansRemede: true })).routines.filter(function (rt) { return rt.exercices.length; });
      var cibles = Cibles.ciblesPour(e);
      var lignes = cibles ? Cibles.tableauDeLaSemaine(routines, cibles, catalogue) : partiesDuCorps(routines, catalogue);
      var bas = cibles ? racine.THModele.PLANCHER_DE_SERIES : null;
      return { cle: f.cle, nom: f.nom, desc: f.desc, conseille: f.conseille, pourquoi: f.pourquoi, lignes: lignes,
        sous: bas === null ? [] : lignes.filter(function (x) { return x.series < bas - EPS; }),
        uneFois: lignes.filter(function (x) { return x.fois < 2; }),
        seances: routines.map(function (rt) { return { nom: rt.nom, exercices: rt.exercices.map(function (l) { return l.exercise_slug; }) }; }) };
    });
  }
  function partiesDuCorps(routines, catalogue) {
    var S = racine.THSemaine;
    return [['haut', 'Haut du corps'], ['bas', 'Bas du corps']].map(function (p) {
      var fois = routines.filter(function (rt) {
        return rt.exercices.some(function (l) {
          var f = catalogue[l.exercise_slug], g = f && S.zoneDuMuscle((f.muscles_primaires || [])[0]);
          return !!g && g.etage === p[0];
        });
      }).length;
      return { cle: p[0], nom: p[1], series: null, fois: fois };
    });
  }

  // 23/12/2026 — LE RÉGLAGE « À FOND » QUI NE TIENT PAS DANS LE TEMPS CHOISI : au moins la moitié des muscles restent sous la plage demandée SANS une série de plus que le réglage
  // du milieu. Le remède est vérifié en reconstruisant, comme `repereBas` : un quart d'heure de plus par séance (jamais à qui a dit « C'est mon maximum »), sinon une séance de plus.
  // Rend `{ minutes, enPlus: séries de plus que le réglage du milieu, remede, avecRemede: séries de plus qu'aujourd'hui }`, ou `null` : rien à dire.
  function reglageSansEffet(routines, cibles, minutes, catalogue, entree, ctx) {
    if (!cibles || cibles.reglage !== 'charge' || minutes === null || ctx.sansRemede) return null;
    var groupes = Object.keys(cibles.groupes);
    var lire = function (rts) {
      return { par: racine.THCibles.seriesParGroupe(rts, cibles, catalogue),
               total: rts.reduce(function (t, rt) { return rt.exercices.reduce(function (n, l) { return n + l.series; }, t); }, 0) };
    };
    var batir = function (e, c) { return lire(construireAvecFaits(catalogue, Object.assign({}, entree, e), Object.assign({}, ctx, c, { sansRemede: true })).routines); };
    var ici = lire(routines), milieu = batir({ reglage: 'standard' }, {});
    var muets = groupes.filter(function (g) { return ici.par[g] < cibles.groupes[g].min - EPS && ici.par[g] <= milieu.par[g] + EPS; });
    if (muets.length * 2 < groupes.length) return null;
    var r = { minutes: minutes, enPlus: Math.max(0, ici.total - milieu.total), remede: null, avecRemede: 0 };
    var essayer = function (cle, e, c) {
      var v = batir(e, c);
      if (r.remede || muets.filter(function (g) { return v.par[g] > ici.par[g] + EPS; }).length * 2 <= muets.length || v.total <= ici.total) return;
      r.remede = cle; r.avecRemede = v.total - ici.total;
    };
    if (typeof ctx.cible !== 'number') essayer('minutes', {}, { declaree: minutes + MINUTES_DE_PLUS });
    if (!r.remede && routines.length < 6) essayer('seance', { jours: routines.length + 1 }, {});
    return r;
  }
  // Les séances seules : les remèdes (`repereBas`, `reglageSansEffet`) ne sont que des phrases de l'aperçu, et chacun reconstruit la semaine. Personne ne les lit ici : rien à essayer.
  function construireLeProgramme(catalogue, entree, ctx) { return construireAvecFaits(catalogue, entree, Object.assign({}, ctx, { sansRemede: true })).routines; }

  // Les groupes qui comptaient au moins `PLANCHER_DE_SERIES` avant la coupe et n'y sont plus après.
  function sousLeRepere(routines, catalogue) {
    var Cibles = racine.THCibles, min = racine.THModele.PLANCHER_DE_SERIES, groupes = {};
    Object.keys(Cibles.PLAGES).forEach(function (g) { groupes[g] = { muscles: Cibles.PLAGES[g].muscles, min: min, max: Infinity }; });
    return Cibles.ecartsDe(routines, { groupes: groupes }, catalogue).filter(function (x) { return x.valeur < min - EPS; }).map(function (x) { return x.groupe; });
  }
  function perdusSousLeRepere(avant, apres, catalogue) {
    var deja = sousLeRepere(avant, catalogue);
    return sousLeRepere(apres, catalogue).filter(function (g) { return deja.indexOf(g) < 0; });
  }

  // La limite de temps déclarée, dépassée par la plus longue séance de l'aperçu : la durée vraie, ce que le raccourci ne coupe pas (`Moteur.raccourcirRoutine`, étapes 6 et 7),
  // et ce qui la ferait tenir. `null` : tout tient.
  // `seances` : [{ nom, sec }] ; `cible` en minutes (`Moteur.cibleDuProgramme`, `null` sans limite) ; `remede` : `{ cle, valeur }`, le premier des essais (`remedesAEssayer`, `dureesAEssayer`) qui tient, ou `null`.
  // `construit` : un programme que le coach a bâti (`resserrerLaSemaine` a déjà tout retiré) ; sinon, les séances de la personne, dont aucun exercice ne part ainsi.
  function phraseDuDepassement(seances, cible, remede, construit) {
    var M = racine.THModele, enMin = M.dureeEnMinutes;
    if (typeof cible !== 'number') return null;
    var pire = null;
    liste(seances).forEach(function (x) { if (!pire || x.sec > pire.sec) pire = x; });
    if (!pire || Math.round(pire.sec / 60) <= cible) return null;
    var r = remede, quoi = !r ? '' : r.cle === 'minutes' ? ' Avec ' + enMin(r.valeur) + ' par séance, tout tient : règle-le dans Profil › Mon coach, puis refais ton programme.'
      : ' Avec ' + r.valeur + ' séances par semaine, tout tient en ' + enMin(cible) + ' : ça se choisit dans « Refaire mon programme ».';
    return 'Tu as dit ' + enMin(cible) + ' au maximum, mais ' + pire.nom + ' prend environ ' + enMin(pire.sec / 60) +
      ', séries de chauffe comprises. ' + (construit ? 'Je ne peux pas retirer plus.' : 'Je n\u2019ai pas coupé plus : je garde les grands mouvements et un exercice par muscle.') + quoi;
  }
  // 30/12/2026 (maquette validée par Aurélien) — ce que la limite de temps a coûté, dit devant : les exercices partis, une zone restée sans exercice direct, les jours des grandes barres
  // quand la fiche du but les demande, les séries, et ce que donnerait la durée du dessus (`plus` : `{ minutes, series }`, compté en construisant, ou `null`). `null` : rien n'est parti.
  // `x` : { limite (`faits.limite`), routines (l'aperçu tel qu'il est), objectif, catalogue, nommer, plus }.
  var NOMS_DITS = 2;
  function phraseDeLaLimite(x) {
    var f = x.limite, M = racine.THModele, Moteur = racine.THMoteur, enMin = M.dureeEnMinutes;
    if (!f || !(f.moins || f.partis.length)) return null;
    var la = {}; x.routines.forEach(function (rt) { rt.exercices.forEach(function (l) { la[l.exercise_slug] = true; }); });
    var partis = f.partis.filter(function (sl) { return !la[sl]; }), gros = partis, petits = 0;
    if (partis.length > NOMS_DITS) {
      gros = partis.filter(function (sl) { var e = x.catalogue[sl] || {}; return Moteur.estPolyarticulaire({ slug: sl, prim: liste(e.muscles_primaires), sec: liste(e.muscles_secondaires), stab: liste(e.muscles_stabilisateurs) }); }).slice(0, NOMS_DITS);
      petits = partis.length - gros.length;
    }
    var noms = gros.map(x.nommer);
    if (petits) noms.push(petits + (gros.length ? ' autre' + (petits > 1 ? 's' : '') : ' exercices'));
    var sans = f.sans.filter(function (z) { return contient(zonesSansExercice(x.routines, x.catalogue, []), z); });
    var phrases = ['Pour tenir en ' + enMin(f.cible) + ', j\u2019ai retiré ' + (noms.length ? M.enumerer(noms) : 'des séries') +
      (sans.length ? '\u00a0: il ne reste rien de direct pour ' + M.enumerer(sans.map(function (z) { return (z === 'dos' ? 'le ' : 'les ') + nommerLesZones([z]); })) : '') + '.'];
    if (M.specialiteDe(x.objectif).programme.jourDeBarre) {
      var jours = joursParBarre(x.routines, { catalogue: x.catalogue }), parNombre = {};
      racine.THModele.GRANDES_BARRES.forEach(function (b) { if (jours[b]) (parNombre[jours[b]] = parNombre[jours[b]] || []).push('le ' + M.NOM_DE_BARRE[b]); });
      var dits = Object.keys(parNombre).sort().reverse().map(function (n) { return M.enumerer(parNombre[n]) + ' ' + n + '\u00a0fois'; });
      if (dits.length) phrases.push('Par semaine, je garde ' + dits.join(', ') + '.');
    }
    var series = seriesDeLaSemaine(x.routines);
    phrases.push('Tu fais ' + series + '\u00a0séries par semaine.' + (x.plus && x.plus.series > series ? ' En ' + enMin(x.plus.minutes) + ', tu en ferais ' + x.plus.series + '.' : ''));
    return phrases.join(' ');
  }
  // La durée du Profil juste au-dessus de la limite, et les séries du programme qu'elle donnerait ; `null` au-delà de la dernière. Construit UN programme.
  function enPlusDeTemps(catalogue, entree, ctx) {
    var minutes = racine.THProfil.DUREES.filter(function (m) { return m > ctx.cible; })[0];
    if (!minutes) return null;
    return { minutes: minutes, series: seriesDeLaSemaine(construireLeProgramme(catalogue, entree, Object.assign({}, ctx, { cible: minutes, declaree: minutes }))) };
  }
  // 30/12/2026 — « Des exercices en plus ? » : la semaine construite avec le plus court d'entre eux tient-elle dans la limite sans que le coach retire autre chose
  // (`faits.limite`) ? `minutes` : `dureesDesIsolations`, par clé. Sans limite, toujours. Construit UN programme.
  function placeDansLaLimite(catalogue, entree, ctx, minutes) {
    if (typeof ctx.cible !== 'number') return true;
    var m = minutes || {}, court = Object.keys(m).filter(function (k) { return m[k] > 0; }).sort(function (a, b) { return m[a] - m[b]; })[0];
    if (!court) return true;
    var faits = construireAvecFaits(catalogue, Object.assign({}, entree, { isolations: [court] }), ctx).faits;
    return !(faits && faits.limite);
  }
  // 24/12/2026 — CE QUI FERAIT TENIR LA LIMITE, vérifié en reconstruisant, comme `repereBas` et `reglageSansEffet` : un remède qui ne suffit pas ne se dit pas. D'abord ce qui
  // garde sa limite : une séance de plus ; sinon, la première durée du Profil où tout tient. Enchaîner des exercices n'en est pas un (25/12/2026) : quand le temps manque, le coach
  // a déjà posé toutes les paires permises. Rend les ESSAIS dans cet ordre, `[{ remede: { cle: 'seance' | 'minutes', valeur }, tient }]` : `tient()` construit UN programme,
  // le premier qui tient est le remède. L'aperçu les joue un par un, entre deux dessins : il ne fige pas.
  function remedesAEssayer(catalogue, entree, ctx) {
    var jours = Number(entree.jours) + 1, batir = function (e, c) {
      return construireLeProgramme(catalogue, Object.assign({}, entree, e), Object.assign({}, ctx, c));
    };
    var essais = [];
    if (jours <= 6) essais.push({ remede: { cle: 'seance', valeur: jours }, tient: function () { return tientEn(batir({ jours: jours }, {}), ctx.cible, ctx); } });
    return essais.concat(dureesAEssayer(function (n) { return batir({}, { cible: n, declaree: n }); }, ctx));
  }
  function tientEn(routines, minutes, ctx) {
    return routines.every(function (rt) { return Math.round((ctx.Moteur || racine.THMoteur).dureeEstimee(ctx.structureDe(rt), ctx.parSerie) / 60) <= minutes; });
  }
  // Les durées du Profil au-dessus de la limite, de la plus courte à la plus longue, chacune avec le programme que `batir(minutes)` rend (gabarit, ou séances de la personne réassemblées).
  function dureesAEssayer(batir, ctx) {
    return racine.THProfil.DUREES.filter(function (m) { return m > ctx.cible; }).map(function (m) {
      return { remede: { cle: 'minutes', valeur: m }, tient: function () { return tientEn(batir(m), m, ctx); } };
    });
  }

  // UNE phrase (voix du coach : un fait, jamais une alerte) pour l'aperçu : les muscles sous le repère bas, et le remède seulement s'il est vérifié. Entre le repère et la plage
  // visée, rien ne se dit. `null` : rien à dire. Les noms viennent de `THCibles`, les faits de `repereBas`.
  function phraseDesEcarts(faits, seances) {
    var r = faits && faits.repere;
    if (!r && faits && faits.coupe && faits.coupe.length) {
      var perdus = racine.THCibles.avecArticle(faits.coupe);
      return 'Pour tenir ' + racine.THModele.dureeEnMinutes(faits.cible) + ', ' + perdus + (faits.coupe.length === 1 && perdus.indexOf('le ') === 0 ? ' a' : ' ont') +
        ' moins de ' + racine.THModele.PLANCHER_DE_SERIES + ' séries par semaine.';
    }
    if (!r) return null;
    var M = racine.THModele, Cibles = racine.THCibles, phrases = [], min = M.PLANCHER_DE_SERIES;
    if (r.sansExercice.length) phrases.push('Avec ton matériel, je n\u2019ai pas d\u2019exercice pour : ' + M.enumerer(r.sansExercice.map(Cibles.nomDuGroupe)) + '.');
    if (r.sous.length) {
      var noms = Cibles.avecArticle(r.sous), un = r.sous.length === 1 && noms.indexOf('le ') === 0;
      phrases.push(r.debutant ? 'Tu commences : je garde peu d\u2019exercices, d\u2019abord ceux qui font travailler plusieurs muscles.' : 'En ' + seances + (r.minutes !== null ? ' \u00d7 ' + r.minutes + '\u00a0min' : ' séances') + ', je sers d\u2019abord les exercices qui font travailler plusieurs muscles.');
      phrases.push(noms.charAt(0).toUpperCase() + noms.slice(1) + (un ? ' a' : ' ont') + ' moins de ' + min + ' séries par semaine.');
      if (r.remede) phrases.push('Avec ' + (r.remede === 'seance' ? 'une séance de plus' : MINUTES_DE_PLUS + '\u00a0min de plus par séance') + ', ' + (un ? 'il en a' : 'ils en ont') + ' au moins ' + min + '.');
    }
    return phrases.length ? phrases.join(' ') : null;
  }

  // 24/12/2026 (B11-4) — ce que devient le temps déclaré, pour un but à assistance (Force) : les exercices ajoutés, puis le temps qui reste quand la plus longue séance finit
  // `TEMPS_LIBRE_DIT` minutes ou plus avant [K]. Des faits : jamais « ça monte ton max ». `null` : rien à dire.
  var TEMPS_LIBRE_DIT = 10;
  function phraseDuTemps(faits) {
    var t = (faits && faits.temps) || { groupes: [], plusLongue: null }, sans = (faits && faits.sans) || [];
    var M = racine.THModele, n = t.groupes.length, phrases = [];
    if (n) phrases.push('Il reste du temps après tes séries lourdes : j\u2019ajoute ' + (n === 1 ? 'un exercice' : 'des exercices') + ' pour ' + racine.THCibles.avecArticle(t.groupes) + '.');
    if (t.plusLongue !== null && t.minutes - t.plusLongue >= TEMPS_LIBRE_DIT) phrases.push('Ta plus longue séance prend environ ' + M.dureeEnMinutes(t.plusLongue) + ' : je n\u2019ajoute pas de séries pour remplir le temps.');
    if (sans.length) phrases.push('Sans exercice direct : ' + nommerLesZones(sans) + '. Ton temps va d\u2019abord aux barres ; choisis-les en priorité si tu en veux.');
    return phrases.length ? phrases.join(' ') : null;
  }

  // Un des écarts laisse-t-il un muscle sous le repère bas de la semaine (`Modele.PLANCHER_DE_SERIES`) ? L'aperçu le dit alors sans rien déplier.
  function unMuscleSousLePlancher(faits) {
    return !!faits && Array.isArray(faits.ecarts) && faits.ecarts.some(function (x) { return !!x.texte && x.valeur < racine.THModele.PLANCHER_DE_SERIES - 1e-9; });
  }

  // Le réglage « À fond » que le temps choisi ne laisse pas passer : le fait et le remède vérifié (jamais la cause : le temps, ou le repère par muscle et par séance). `null` : rien à dire.
  function phraseDuReglage(faits, seances) {
    var r = faits && faits.reglage;
    if (!r) return null;
    var P = racine.THProfil, nom = function (cle) { return '\u00ab\u00a0' + P.libelleDe(P.VOLUMES, cle) + '\u00a0\u00bb'; };
    var deplus = function (n) { return n + ' série' + (n > 1 ? 's' : '') + ' de plus'; };
    return 'En ' + seances + ' \u00d7 ' + r.minutes + '\u00a0min, ' + nom('charge') + ' donne ' + (r.enPlus ? 'seulement ' + deplus(r.enPlus) : 'autant de séries') + ' par semaine que ' + nom('standard') +
      '.' + (r.remede ? ' Avec ' + (r.remede === 'seance' ? 'une séance de plus' : MINUTES_DE_PLUS + '\u00a0min de plus par séance') + ', tu en as ' + r.avecRemede + ' de plus.' : '');
  }

  // 23/12/2026 — « Des exercices en plus ? » : un exercice coché que la semaine finie n'a pas se dit. `cause` : 'temps' (le générateur l'avait posé, la durée l'a retiré) ou
  // 'materiel' (il ne l'a jamais trouvé). Rend `[{ cle, cause }]`.
  function isolationsAbsentes(avant, finie, entree) {
    var G = racine.THGenerateur;
    var a = function (rts, d) { return rts.some(function (rt) { return liste(rt.exercices).some(function (l) { return contient(G.MOTIFS[d.famille], l.exercise_slug); }); }); };
    return racine.THModele.ISOLATIONS_EN_PLUS.filter(function (d) { return contient(liste(entree.isolations), d.cle) && !a(finie, d); })
      .map(function (d) { return { cle: d.cle, cause: a(avant, d) ? 'temps' : 'materiel' }; });
  }
  function phraseDesIsolations(faits) {
    var r = faits && faits.isolations;
    if (!r) return null;
    var M = racine.THModele, noms = function (cause) {
      return M.enumerer(r.absentes.filter(function (x) { return x.cause === cause; }).map(function (x) {
        return M.ISOLATIONS_EN_PLUS.filter(function (d) { return d.cle === x.cle; })[0].libelle.toLowerCase(); }));
    };
    var temps = noms('temps'), materiel = noms('materiel');
    return [temps ? 'Pas mis dans ton programme : ' + temps + '. ' + (r.minutes !== null ? M.dureeEnMinutes(r.minutes) + ' par séance ne suffisent pas pour les ajouter.' : 'Tes séances sont déjà pleines.') : null,
      materiel ? 'Avec ton matériel, je n\u2019ai pas d\u2019exercice en plus pour : ' + materiel + '.' : null].filter(Boolean).join(' ');
  }

  // CE QUE L'APERÇU DIT DU PROGRAMME (23/12/2026), deux listes, jamais une phrase qui en cache une autre :
  //   devant   : un choix de la personne qui n'a pas pu être suivi (le nombre de séances, une priorité, un exercice en plus, « À fond ») ou un muscle sous le repère bas ;
  //   explique : pourquoi la semaine est faite ainsi, rangé sous « Comment il est construit ».
  function annonces(catalogue, entree, faits, seances) {
    var G = racine.THGenerateur, ecarts = phraseDesEcarts(faits, seances), sous = unMuscleSousLePlancher(faits);
    var semaine = G.phraseDuPlus65(catalogue, entree) || G.phraseDeLaSemaineDeCalisthenie(entree, seances) || G.phraseDeLaSemaineDeForme(entree) || G.phraseDuDebutantAccessoires(catalogue, entree) || G.phraseDuDebutantSeances(catalogue, entree);
    var moins = seances < entree.jours;   // moins de séances que demandé
    return {
      devant: [moins ? semaine : null, phraseDesPriorites(faits), phraseDesIsolations(faits), sous ? ecarts : phraseDuReglage(faits, seances)].filter(Boolean),
      explique: [moins ? null : semaine, sous ? null : ecarts, phraseDuTemps(faits), G.phraseDesLonguesSeances65(entree)].filter(Boolean)
    };
  }

  // Une priorité de zone qui n'a reçu AUCUNE série de plus se dit (23/12/2026) : un fait et sa cause, jamais un silence. `null` : rien à dire.
  function nommerLesZones(cles) {
    return racine.THModele.enumerer(cles.map(function (c) { return racine.THModele.NOM_DE_BARRE[c] || c === 'tractions' && c || racine.THSemaine.ZONES.filter(function (z) { return z.cle === c; })[0].libelle.toLowerCase(); }));
  }
  // 25/12/2026 — LE PROGRAMME REPARTI DE SES SÉANCES : une priorité qui n'y ajoute rien se dit aussi, avec sa cause (`Generateur.completer(...).priorites`). Une phrase par cause.
  var CAUSES_AVEC_HISTORIQUE = {
    seche: 'en sèche, je garde toutes tes séries, je n\u2019en ajoute pas.',
    absente: 'tes séances n\u2019en travaillent pas assez régulièrement pour que je sache combien de séries ajouter, alors je n\u2019ajoute rien.',
    haut: 'tu fais déjà autant de séries que dans tes plus grosses semaines, je n\u2019en ajoute pas.',
    place: 'je pars de tes séances et je n\u2019ai pas trouvé de place pour une série de plus.'
  };
  function phrasesDesPrioritesAvecHistorique(priorites) {
    return Object.keys(CAUSES_AVEC_HISTORIQUE).map(function (cause) {
      var zones = liste(priorites).filter(function (x) { return x.cause === cause; }).map(function (x) { return x.zone; });
      return zones.length ? 'Priorité ' + nommerLesZones(zones) + ' : ' + CAUSES_AVEC_HISTORIQUE[cause] : null;
    }).filter(Boolean);
  }
  var MANQUES_DE_LA_BARRE = { debutant: 'en début de parcours, elle avance déjà à chaque séance, je n\u2019ajoute pas de série.', but: 'avec ton but, je ne fais pas monter une barre seule.',
    absente: 'elle n\u2019est pas dans ces séances.', plein: 'ta semaine en compte déjà beaucoup, je n\u2019ajoute pas de série.' };
  function phraseDesPriorites(faits) {
    var p = faits && faits.priorites, coupees = (p && p.coupees) || [], nommer = nommerLesZones;
    var enSeche = (p ? p.manques : []).filter(function (x) { return x.cause === 'seche'; }), manques = (p ? p.manques : []).filter(function (x) { return x.cause !== 'seche'; });
    var coupe = !coupees.length ? null : 'Priorité ' + nommer(coupees) + ' : ' + (p.depasse ? 'j\u2019ai déjà retiré des séries.'
      : 'tout ne tient pas en ' + racine.THModele.dureeEnMinutes(p.minutes) + ', j\u2019ai gardé ta limite et retiré des séries.');
    if (enSeche.length) coupe = (coupe ? coupe + ' ' : '') + 'Priorité ' + nommer(enSeche.map(function (x) { return x.zone; })) + ' : en sèche, je garde toutes tes séries, je n\u2019en ajoute pas.';
    if (!manques.length) return coupe;
    var noms = nommer(manques.map(function (x) { return x.zone; }));
    var tete = (coupe ? coupe + ' ' : '') + 'Priorité ' + noms + ' : ';
    var barre = MANQUES_DE_LA_BARRE[manques[0].cause];
    if (manques.length === 1 && barre && racine.THModele.BARRES.indexOf(manques[0].zone) >= 0) return tete + barre;
    var toutes = function (c) { return manques.every(function (x) { return x.cause === c; }); };
    return tete + (toutes('materiel') ? 'je n\u2019ai pas trouvé d\u2019exercice à ajouter.' : toutes('complet') ? 'je n\u2019ai rien ajouté, tes séances sont déjà pleines.'
      : toutes('plein') ? 'ta semaine compte déjà ' + racine.THModele.enumerer(manques.map(function (x) { return String(x.series); })) + ' séries, je n\u2019en ajoute pas.' + (manques.every(function (x) { return x.enTete; }) ? ' Je les place en début de séance.' : '')
      : 'je n\u2019ai pas ajouté de série, le reste de ta semaine n\u2019aurait plus tenu.');
  }

  // ══ LE VALIDATEUR DE CONSTRUCTION (PR 2 « création de programme », LISTE-FINALE-CONTROLES) ═══════════════════════════════
  //
  // LECTURE SEULE : `valider(programme, ctx)` rend des FAITS, ne corrige rien et n'est appelé par aucun écran (le test seul
  // l'exécute ; la PR 4 le câblera après le raccourci). Un fait : { id, statut, etiquette, texte, routine?, muscle? }.
  //   statut   : 'bloquant' (la construction est à corriger) · 'affiche' (un fait à montrer, jamais une alerte) · 'test' (le test seul le lit)
  //   etiquette: 'S' sourcé (source lue) · 'C' consensus de coachs · 'K' convention de l'app — jamais « la science » pour C ou K.
  // `ctx` : { catalogue, entree, structureDe? } ; `entree` est celle de `Generateur.generer` (objectif, jours, materiel, priorites,
  // faits, barre_traction, joursSeances…). Les seuils se LISENT (Generateur.PAR_SEANCE, Equilibres.RAPPORTS) : aucune table recopiée.
  //
  // Registre : I300 plancher · I301 plafond par séance · I302 plafond par semaine · I303 tirage/poussée ·
  // I306 durée · I308 fréquence · I309 variété · I310 matériel · I311 un exercice par mouvement · I312 ordre · I313 supersets ·
  // I314 séances = jours · I317 espacement · I318 couverture · I320 reps du rôle. (I305, I307, I315, I316, I319 : supprimés ou méthode ; I304 « zone ménagée » : RETIRÉ le 18/12/2026, la zone à ménager n'existe plus, numéro jamais réutilisé.)
  var PLANCHER_SEMAINE = racine.THModele.PLANCHER_DE_SERIES;   // K ; jamais une exigence Force sur un muscle non servi
  var PLAFOND_SEMAINE = racine.THModele.PLAFONDS_DE_SERIES.semaine;   // K : borne usuelle ; 22 avec une priorité, 26 en spécialisation (`Modele.PLAFONDS_DE_SERIES`, la même source que la construction par cibles)
  var PLAFOND_PRIORITE = racine.THModele.PLAFONDS_DE_SERIES.priorite, PLAFOND_SPECIALISATION = racine.THModele.PLAFONDS_DE_SERIES.specialisation;
  var DUREE_MIN_S = 30 * 60;         // K : décision d'Aurélien (aucune source) ; affichée, jamais une fusion de séances
  var VARIETE_A_PARTIR_DE = 8;       // C : à partir de 8 séries d'un muscle dans la semaine, au moins 2 gestes
  var EPS = 1e-9;

  function liste(x) { return Array.isArray(x) ? x : []; }
  function contient(l, x) { return liste(l).indexOf(x) >= 0; }
  function seriesDe(l) { return racine.THModele.seriesDeLaLigne(l); }
  function arrondi(x) { return racine.THModele.nombre(x, 1); }

  // LE COMPTAGE UNIQUE : `Semaine.sommeDesSeries` (poids de `Semaine.musclesDeComptage`) × les séries de la ligne, reculs compris.
  function volumeDe(routines, cat) {
    var S = racine.THSemaine, parSeance = [], semaine = {};
    liste(routines).forEach(function (rt) {
      var v = S.sommeDesSeries(liste(rt && rt.exercices).map(function (l) { return { exo: (cat || {})[l.exercise_slug], n: seriesDe(l) }; }));
      parSeance.push(v);
      Object.keys(v).forEach(function (m) { semaine[m] = (semaine[m] || 0) + v[m]; });
    });
    return { parSeance: parSeance, semaine: semaine };
  }

  // Les muscles « en priorité » : les muscles principaux des zones prioritaires (`Semaine.ZONES`, comme `exemptsDesPriorites`).
  function musclesPrioritaires(priorites) {
    var out = [];
    racine.THSemaine.ZONES.forEach(function (z) { if (contient(priorites, z.cle)) z.muscles.forEach(function (m) { out.push(m); }); });
    return out;
  }
  function nomDuMuscle(m) { return racine.THSemaine.libelleMuscle(m) || m; }

  function valider(programme, ctx, opts) {
    var G = ctx.Generateur || racine.THGenerateur, M = ctx.Moteur || racine.THMoteur, E = racine.THEquilibres, Mo = racine.THModele;
    var cat = ctx.catalogue, e = ctx.entree || {}, routines = liste(programme), faits = [];
    var objectif = e.objectif, calisthenie = Mo.specialiteDe(objectif).programme.gabarit === 'calisthenie';
    var priorites = liste(e.priorites), prioMuscles = musclesPrioritaires(priorites);
    var v = volumeDe(routines, cat);
    var pousse = function (id, statut, etiquette, texte, extra) { faits.push(Object.assign({ id: id, statut: statut, etiquette: etiquette, texte: texte }, extra || {})); };

    // I300 — plancher ~4 séries par semaine pour un muscle SERVI (une place principale dans le programme). Affiché ; bloquant sur un muscle en priorité.
    var servis = {};
    routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
      liste(((cat || {})[l.exercise_slug] || {}).muscles_primaires).forEach(function (m) { servis[m] = true; }); }); });
    G.MUSCLES_SUIVIS.forEach(function (m) {
      if (!servis[m] || (v.semaine[m] || 0) + EPS >= PLANCHER_SEMAINE) return;
      pousse('I300', contient(prioMuscles, m) ? 'bloquant' : 'affiche', 'K',
        nomDuMuscle(m) + ' : ' + arrondi(v.semaine[m] || 0) + ' séries par semaine.', { muscle: m });
    });

    // I301 — au plus PAR_SEANCE séries d'un muscle par séance. Bloquant (construction).
    v.parSeance.forEach(function (vs, i) {
      Object.keys(vs).forEach(function (m) {
        if (vs[m] > G.PAR_SEANCE + EPS) pousse('I301', 'bloquant', 'C', nomDuMuscle(m) + ' : ' + arrondi(vs[m]) + ' séries dans « ' + routines[i].nom + ' ».', { muscle: m, routine: routines[i].nom });
      });
    });

    // I302 — au plus 20 séries par muscle et par semaine (22 avec une priorité, 26 en spécialisation). Affiché, jamais corrigé.
    Object.keys(v.semaine).forEach(function (m) {
      var plafond = e.specialisation && contient(prioMuscles, m) ? PLAFOND_SPECIALISATION : contient(prioMuscles, m) ? PLAFOND_PRIORITE : PLAFOND_SEMAINE;
      if (v.semaine[m] > plafond + EPS) pousse('I302', 'affiche', 'K', nomDuMuscle(m) + ' : ' + arrondi(v.semaine[m]) + ' séries par semaine.', { muscle: m });
    });

    // I303 — tirage/poussée (et chaîne/quadriceps) tenus AVEC la marge du coach : la fonction de « Je corrige » (`Equilibres.rapportsSousLaMarche`).
    // Bloquant sous le seuil lui-même quand la spécialité tient cet équilibre (`programme.equilibre`) ; entre le seuil et sa marge, ou ailleurs, un fait affiché.
    E.rapportsSousLaMarche(routines, cat).forEach(function (r) {
      pousse('I303', Mo.specialiteDe(objectif).programme.equilibre && r.a < r.seuil * r.b - EPS ? 'bloquant' : 'affiche', 'K',
        r.a + ' séries de ' + r.nomA + ' pour ' + r.b + ' de ' + r.nomB + '.', { rapport: r.cle });
    });

    // I306 — durée d'une séance sous 30 min : un fait (« cette séance fait N min »), jamais une fusion de séances.
    if (typeof ctx.structureDe === 'function') routines.forEach(function (rt) {
      var d = M.dureeEstimee(ctx.structureDe(rt), ctx.parSerie);
      if (d < DUREE_MIN_S) pousse('I306', 'affiche', 'K', 'Cette séance fait ' + Math.round(d / 60) + ' min.', { routine: rt.nom, duree_s: d });
    });

    // I308 — la fréquence, un fait : « N séances » pour un muscle qui a au moins PLANCHER séries (jamais bloquant).
    Object.keys(v.semaine).forEach(function (m) {
      if (v.semaine[m] + EPS < PLANCHER_SEMAINE) return;
      var n = v.parSeance.filter(function (vs) { return (vs[m] || 0) >= 1 - EPS; }).length;
      if (n) pousse('I308', 'affiche', 'S', nomDuMuscle(m) + ' : ' + n + (n > 1 ? ' séances' : ' séance') + '.', { muscle: m, seances: n });
    });

    // I309 — variété de gestes : à partir de 8 séries d'un muscle, au moins 2 exercices (pas en calisthénie, pas à 65 ans et plus).
    if (!calisthenie && !e.plus65) Object.keys(v.semaine).forEach(function (m) {
      if (v.semaine[m] + EPS < VARIETE_A_PARTIR_DE) return;
      var slugs = {};
      routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
        if (liste(((cat || {})[l.exercise_slug] || {}).muscles_primaires).indexOf(m) >= 0) slugs[l.exercise_slug] = true; }); });
      if (Object.keys(slugs).length < 2) pousse('I309', 'affiche', 'C', nomDuMuscle(m) + ' : un seul exercice pour ' + arrondi(v.semaine[m]) + ' séries.', { muscle: m });
    });

    // I310 — le matériel : chaque exercice est faisable (la table de `Profil.equipementsDe`, via `Generateur.faisable`).
    var faisable = G.faisable(cat, e.materiel, e.faits || {}, e.barre_traction);
    routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
      if (!faisable(l.exercise_slug)) pousse('I310', 'bloquant', 'logique', l.exercise_slug + ' n’est pas faisable avec ce matériel.', { routine: rt.nom });
    }); });

    // I311 — un exercice par mouvement et par séance : jamais deux frères (`Modele.freresDe`) dans la même séance. Sauf l'aide posée derrière un exercice dont la personne tient peu de reps
    // (`aideDe`, 31/12/2026) : deux séries du vrai geste, puis le même avec une aide, c'est une seule place.
    routines.forEach(function (rt) {
      var aide = function (a, b) { return liste(rt.exercices).some(function (l) { return !!l.aideDe && (l.exercise_slug === a && l.aideDe === b || l.exercise_slug === b && l.aideDe === a); }); };
      var slugs = liste(rt.exercices).map(function (l) { return l.exercise_slug; });
      slugs.forEach(function (sl, i) {
        var freres = Mo.freresDe(cat, sl);
        slugs.forEach(function (autre, j) { if (j > i && autre !== sl && contient(freres, autre) && !aide(sl, autre)) pousse('I311', 'bloquant', 'C', sl + ' et ' + autre + ' sont le même mouvement.', { routine: rt.nom }); });
      });
    });

    // I312 — l'ordre : aucune isolation (I) ou tronc (T) avant un exercice principal (P) de la séance. Affiché (`ranger` le garantit déjà).
    routines.forEach(function (rt) {
      var lignes = liste(rt.exercices), vuPetit = false;
      lignes.forEach(function (l) {
        if (l.role === 'I' || l.role === 'T') vuPetit = true;
        else if (l.role === 'P' && vuPetit) pousse('I312', 'affiche', 'C', l.exercise_slug + ' vient après une isolation.', { routine: rt.nom });
      });
    });

    // I313 — jamais de superset sur le squat ni le développé couché (les autres paires : V7 à V10 existants).
    routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l, k, lignes) {
      if (l.groupe_superset !== null && l.groupe_superset !== undefined && G.tientUnePlaceSeule(lignes, k))
        pousse('I313', 'bloquant', 'S', l.exercise_slug + ' est en superset.', { routine: rt.nom });
    }); });

    // I314 — autant de séances que de jours, jamais une séance vide (sauf plafond annoncé : au-delà de JOURS_MAX).
    var jours = G.bornerJours(e.jours);
    if (e.jours !== undefined && routines.length !== jours && !calisthenie)
      pousse('I314', 'bloquant', 'logique', routines.length + ' séances pour ' + jours + ' jours.');
    routines.forEach(function (rt) { if (!liste(rt.exercices).length) pousse('I314', 'bloquant', 'logique', '« ' + rt.nom + ' » est vide.', { routine: rt.nom }); });

    // I317 — l'espacement : deux séances de jambes lourdes sur des jours qui se suivent. Force et Les deux seulement, jamais à 5 séances ou plus.
    if ((objectif === 'force' || objectif === 'les_deux') && routines.length >= 2 && routines.length < 5) {
      var jj = G.joursDuProgramme(routines.length, e);
      if (jj) routines.forEach(function (rt, i) {
        var k = (i + 1) % routines.length;
        if (k !== i && G.aDesJambesLourdes(rt) && G.aDesJambesLourdes(routines[k]) && G.ecartDeJours(jj[i], jj[k]) < 2 && routines.length > 2)
          pousse('I317', 'affiche', 'S', '« ' + rt.nom + ' » et « ' + routines[k].nom + ' » : jambes lourdes sur deux jours de suite.', { routine: rt.nom });
      });
    }

    // I318 — la couverture : une jambe, un tirage, une poussée dans la semaine (pas en calisthénie sans jambes, ni quand une priorité bras ou épaules est déclarée).
    if (!calisthenie && !contient(priorites, 'bras') && !contient(priorites, 'epaules')) {
      var a = { jambe: false, tirage: false, poussee: false };
      routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
        var f = (cat || {})[l.exercise_slug] || {};
        if (liste(f.muscles_primaires).some(function (m) { return m === 'quadriceps' || m === 'ischio_jambiers' || m === 'fessiers'; })) a.jambe = true;
        if (G.estTirage(f)) a.tirage = true;
        if (G.estPoussee(l.exercise_slug, cat)) a.poussee = true;
      }); });
      if (routines.length) Object.keys(a).forEach(function (k) { if (!a[k]) pousse('I318', 'affiche', 'C', 'Aucun exercice de ' + (k === 'jambe' ? 'jambes' : k === 'tirage' ? 'tirage' : 'poussée') + ' dans la semaine.'); });
    }

    // I320 — les reps dans la zone du rôle (3 à 20 ; un principal jamais au-delà de 12) : pour le TEST seulement, jamais affiché.
    if (opts && opts.avecTests) routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
      if (l.reps === null || l.reps === undefined) return;
      var haut = l.role === 'P' ? 12 : 20;
      if (l.reps < G.sousLeMaximumDit(3, l.exercise_slug, e) || l.reps > haut)   // un maximum dit de 3 tractions : 1 rep est ce qu'il permet
        pousse('I320', 'test', 'S', l.exercise_slug + ' : ' + l.reps + ' reps pour le rôle ' + l.role + '.', { routine: rt.nom });
    }); });

    return faits;
  }

  var api = {
    fondreLesVoisins: fondreLesVoisins,
    raccourcirLeProgramme: raccourcirLeProgramme, phraseDeLaLimite: phraseDeLaLimite, enPlusDeTemps: enPlusDeTemps, placeDansLaLimite: placeDansLaLimite,
    enchainerPuisRaccourcir: enchainerPuisRaccourcir,
    construireLeProgramme: construireLeProgramme,
    sertMieuxLaPriorite: sertMieuxLaPriorite,
    comparerLesFormats: comparerLesFormats, construireAvecFaits: construireAvecFaits, dureesDesIsolations: dureesDesIsolations, phraseDesEcarts: phraseDesEcarts, phraseDuTemps: phraseDuTemps, phraseDuDepassement: phraseDuDepassement, remedesAEssayer: remedesAEssayer, dureesAEssayer: dureesAEssayer, phraseDesPriorites: phraseDesPriorites, phrasesDesPrioritesAvecHistorique: phrasesDesPrioritesAvecHistorique, annonces: annonces, phraseDuReglage: phraseDuReglage, unMuscleSousLePlancher: unMuscleSousLePlancher,
    volumeDe: volumeDe, placesDuCardio: placesDuCardio, avecLeCardio: avecLeCardio,
    valider: valider
  };

  racine.THConstruction = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
