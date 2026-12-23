// v2/js/construction.js — la chaîne de construction d'un programme, côté PUR.
//
// Extraite d'app.js (PR 1 « création de programme », 11/12/2026) : la chaîne
//   fondreLesVoisins(raccourcirLeProgramme(fondreLesVoisins(Generateur.generer(catalogue, entree))))
// était écrite trois fois. Elle l'est ici UNE fois (`construireLeProgramme`) ; app.js l'appelle.
// Aucun DOM, aucun réseau, aucune écriture. Les dépendances qui vivaient dans l'IIFE d'app.js passent en paramètre :
//   ctx = { cible, declaree, priorites, catalogue, refusPaires, structureDe }
//     cible       — `Moteur.cibleDuProgramme(…)` (null : aucune durée déclarée, rien à raccourcir)
//     declaree    — la durée de séance DÉCLARÉE en minutes, même avec « J'ai de la marge » (null : aucune) : ce que le remplissage peut occuper
//     priorites   — `Profil.prioritesDe(profil)`
//     catalogue   — le catalogue indexé { slug : fiche }
//     refusPaires — les paires que la personne a séparées ([séance, slug, slug])
//     supersets, refusStables — le choix (« oui », « non », `null`) et les paires séparées de `profiles.supersets` ([slug, slug, raison?])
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
  // 188-2 : les exercices d'une priorité sont EXEMPTÉS (`exemptsDesPriorites`) — leurs séries ne sont jamais coupées, le temps
  // se prend sur les autres ; s'il ne reste qu'eux, la cible n'est pas tenue et l'aperçu montre la durée réelle
  // (`lectureDuProgramme` la lit sur la structure écrite, jamais sur la cible).
  //
  // 66D : une ligne garde son `groupe_superset` ; une paire dont le raccourci retire un membre redevient une série
  // classique (§5 quater.5).
  function grouperLesPaires(rt, ctx) {
    var G = ctx.Generateur || racine.THGenerateur, separation = G.separationsDesPaires(ctx.catalogue, ctx.refusStables);
    var ex = rt.exercices, groupes = ex.map(function (l) { return Number(l.groupe_superset) || 0; }), n = Math.max.apply(null, groupes.concat([0]));
    var sortie = ex.map(function (l) { return Object.assign({}, l); });
    for (var i = 0; i + 1 < sortie.length; i++) {
      var a = sortie[i], b = sortie[i + 1];
      if (!a.paire || a.paire !== b.paire || a.groupe_superset || b.groupe_superset) continue;
      if (separee(ctx, rt.nom, a.exercise_slug, b.exercise_slug) || separation(a.exercise_slug, b.exercise_slug)) continue;
      a.groupe_superset = b.groupe_superset = ++n;
    }
    return Object.assign({}, rt, { exercices: G.sansPaireInterdite(ctx.catalogue, sortie) });
  }
  // 266 — une paire que la personne a séparée (« Les séparer », `refusPaires`) ne se regroupe jamais en silence.
  function separee(ctx, nom, x, y) {
    return liste(ctx.refusPaires).some(function (p) { return p[0] === nom && ((p[1] === x && p[2] === y) || (p[1] === y && p[2] === x)); });
  }
  function raccourcirLeProgramme(routinesDuProgramme, ctx) {
    var cible = ctx.cible;
    if (cible === null) return routinesDuProgramme;
    var Generateur = ctx.Generateur || racine.THGenerateur, Moteur = ctx.Moteur || racine.THMoteur;
    // La semaine en cours de coupe : les séances déjà raccourcies, puis celles qui restent. Une coupe se juge sur elle (`THCibles.gardienDeLaSemaine`), jamais sur la séance seule.
    var semaine = racine.THModele.copieProfonde(routinesDuProgramme);
    return routinesDuProgramme.map(function (rt, rang) {
      // 188-2 — jamais une priorité (la personne l'a choisie) : exemptée.
      var exemptes = Generateur.exemptsDesPriorites(
        rt.exercices.map(function (l) { return l.exercise_slug; }), ctx.priorites, ctx.catalogue);
      // 23/12/2026 — le temps manque et la personne n'a pas répondu à « Enchaîner des exercices ? » : les deux places que la table a prévues pour s'enchaîner (`paire`, un seul
      // banc) se groupent AVANT toute coupe. Une réponse : le raccourci ne groupe rien (Oui : les seules paires d'`associer` ; Non : aucune).
      var repondu = ctx.supersets === 'oui' || ctx.supersets === 'non';
      if (!repondu && Moteur.dureeEstimee(ctx.structureDe(rt)) > cible * 60) rt = grouperLesPaires(rt, ctx);
      semaine[rang] = racine.THModele.copieProfonde(rt);
      var r = Moteur.raccourcirRoutine(ctx.structureDe(rt), cible, exemptes,
        Object.assign({ sansSuperset: repondu }, racine.THCibles.gardienDeLaSemaine(semaine, rang, ctx.catalogue, exemptes)));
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
          if (t.quoi === 'superset' && (t.i === j || t.j === j) && !separee(ctx, rt.nom, t.slug, t.avec)) nl.groupe_superset = t.groupe;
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

  // LA chaîne du gabarit : générer la semaine, régler son volume (`THCibles`, selon `programme.volume` de la spécialité), servir les priorités, fondre, raccourcir, fondre.
  // 23/12/2026 — les priorités de zone se servent UNE fois, sur la semaine réglée, pour tous les buts : ni le générateur ni les cibles ne les lisent plus.
  // Le temps à remplir : la cible du raccourci ; sans elle (« J'ai de la marge »), la durée déclarée ; sans durée, le défaut du remplissage.
  // `construireAvecFaits` rend aussi les faits de la construction (`reduites`, `ecarts` : les cibles que le temps ou les séances n'ont pas tenues ; `priorites` : ce que
  // chaque priorité a reçu), jamais une alerte ; `construireLeProgramme` rend les seules routines.
  function construireAvecFaits(catalogue, entree, ctx) {
    var Generateur = ctx.Generateur || racine.THGenerateur, Cibles = racine.THCibles, e = entree || {};
    var routines = Generateur.generer(catalogue, entree), faits = null;
    var cible = typeof ctx.cible === 'number' ? ctx.cible : null, declaree = Number(ctx.declaree) > 0 ? Number(ctx.declaree) : null;
    var cibles = Cibles.ciblesPour(e);
    var aRemplir = cible !== null ? cible : declaree;
    // Un socle ne se remplit que d'un temps DÉCLARÉ : sans durée, la table telle quelle.
    if (cibles && (cibles.mode !== 'socle' || aRemplir !== null)) {
      var r = Cibles.remplir(routines, cibles, { catalogue: catalogue, entree: e, dureeMin: aRemplir, structureDe: ctx.structureDe });
      routines = r.routines;
      if (cibles.mode === 'cibles') faits = { reduites: r.reduites, ecarts: r.ecarts, journal: r.journal };
    }
    var s = Cibles.servirLesPriorites(routines, { catalogue: catalogue, entree: e });
    if (Object.keys(s.servies).length || s.manques.length) faits = Object.assign({}, faits, { priorites: { servies: s.servies, manques: s.manques } });
    routines = fondreLesVoisins(s.routines);
    // 23/12/2026 — « Enchaîner des exercices ? » = Oui : le coach propose des paires sur les séances bâties (priorités servies), AVANT le raccourci (comme la voie historique).
    var journalDesSupersets = [];
    if (e.supersets === 'oui') {
      var assoc = Generateur.associer({ routines: routines, structures: routines.map(ctx.structureDe), cible_min: null, catalogue: catalogue,
        supersets: 'oui', refus_stables: ctx.refusStables || [] });
      routines = fondreLesVoisins(assoc.routines);
      journalDesSupersets = assoc.journal;
    }
    var finie = fondreLesVoisins(raccourcirLeProgramme(routines, ctx)), Moteur = ctx.Moteur || racine.THMoteur;
    finie = Cibles.equilibrerLaSemaine(finie, { catalogue: catalogue, entree: e, budgetS: aRemplir === null ? null : aRemplir * 60,
      dureeDe: function (rt) { return Moteur.dureeEstimee(ctx.structureDe(rt)); },
      exemptes: Generateur.exemptsDesPriorites(finie.reduce(function (t, rt) { return t.concat(rt.exercices.map(function (l) { return l.exercise_slug; })); }, []), ctx.priorites, ctx.catalogue) });
    if (faits && faits.ecarts) faits.ecarts = Cibles.ecartsDe(finie, cibles, catalogue);
    return { routines: finie, faits: faits, supersets: journalDesSupersets };
  }
  // 23/12/2026 — « DES EXERCICES EN PLUS ? » : la durée que chaque exercice ajoute à la séance qui le reçoit, en minutes entières. La MÊME estimation que
  // partout (`Moteur.dureeEstimee` sur la structure de `ctx.structureDe`), lue sur le programme que le générateur bâtit AVEC l'exercice, moins celui d'avant :
  // jamais « 3 min » écrit à la main. `null` quand l'estimation n'est pas fiable (aucune séance n'a reçu l'exercice, ou la durée ne grandit pas).
  // `cles` : des clés de `Modele.ISOLATIONS_EN_PLUS`. Rend `{ cle: minutes | null }`.
  function dureesDesIsolations(catalogue, entree, ctx, cles) {
    var Generateur = ctx.Generateur || racine.THGenerateur, M = ctx.Moteur || racine.THMoteur, sortie = {};
    var base = Generateur.generer(catalogue, Object.assign({}, entree, { isolations: [] }));
    var duree = function (rt) { return M.dureeEstimee(ctx.structureDe(rt)); };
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
  function construireLeProgramme(catalogue, entree, ctx) { return construireAvecFaits(catalogue, entree, ctx).routines; }

  // UNE phrase (voix du coach : un fait, jamais une alerte) pour l'aperçu : les groupes restés SOUS leur plage faute de séances, les trois plus
  // éloignés nommés avec leur compte et leur plage, et l'alternative d'une séance de plus. `null` : rien à dire. Aucun autre texte ne se compose ici :
  // les noms et les nombres viennent des écarts de `THCibles.remplir`.
  // Le nom d'un groupe de cible : `THCibles.nomDuGroupe` (UNE table, dans `construction-par-cibles.js`), jamais recopié ici.
  function phraseDesEcarts(faits, seances) {
    var tous = faits && Array.isArray(faits.ecarts) ? faits.ecarts.filter(function (x) { return x.texte; }) : [];
    // Un groupe qu'aucun exercice ne porte ne se répare pas avec une séance de plus : la phrase dit le matériel (23/12/2026).
    var sansExercice = tous.filter(function (x) { return x.faute === 'materiel'; }), sous = tous.filter(function (x) { return x.faute !== 'materiel'; });
    var materiel = sansExercice.length ? 'Avec ton matériel, je n\u2019ai pas d\u2019exercice pour : ' + racine.THModele.enumerer(sansExercice.map(function (x) { return racine.THCibles.nomDuGroupe(x.groupe); })) + '.' : null;
    if (!sous.length) return materiel;
    var n = racine.THModele.nombre;
    var pires = sous.slice().sort(function (a, b) { return (b.min - b.valeur) - (a.min - a.valeur); }).slice(0, 3).map(function (x) {
      return racine.THCibles.nomDuGroupe(x.groupe) + ' ' + n(x.valeur, 1) + ' sur ' + n(x.min, 1) + ' à ' + n(x.max, 1);
    });
    var alt = sous[0].alternative;
    return (materiel ? materiel + ' ' : '') + 'Avec ' + seances + ' séances, ' + (sous.length === 1 ? 'un muscle reste sous sa plage (' : sous.length + ' muscles restent sous leur plage (') + pires.join(', ') +
      ' séries par semaine).' + (alt ? ' Avec ' + alt + ', l\u2019écart se resserre.' : '');
  }

  // Un des écarts laisse-t-il un muscle sous le repère bas de la semaine (`Modele.PLANCHER_DE_SERIES`) ? L'aperçu le dit alors sans rien déplier.
  function unMuscleSousLePlancher(faits) {
    return !!faits && Array.isArray(faits.ecarts) && faits.ecarts.some(function (x) { return !!x.texte && x.valeur < racine.THModele.PLANCHER_DE_SERIES - 1e-9; });
  }

  // Une priorité de zone qui n'a reçu AUCUNE série de plus se dit (23/12/2026) : un fait et sa cause, jamais un silence. `null` : rien à dire.
  function phraseDesPriorites(faits) {
    var manques = faits && faits.priorites ? faits.priorites.manques : [];
    if (!manques.length) return null;
    var noms = racine.THModele.enumerer(manques.map(function (x) {
      return racine.THSemaine.ZONES.filter(function (z) { return z.cle === x.zone; })[0].libelle.toLowerCase();
    }));
    var tete = 'Priorité ' + noms + ' : ';
    if (manques[0].cause === 'seche') return tete + 'en sèche, je garde toutes tes séries, je n\u2019en ajoute pas.';
    var toutes = function (c) { return manques.every(function (x) { return x.cause === c; }); };
    return tete + (toutes('materiel') ? 'je n\u2019ai pas trouvé d\u2019exercice à ajouter.' : toutes('plein') ? 'je n\u2019ai pas ajouté de série, ta semaine en a déjà son maximum.'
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
  function seriesDe(l) { return (Number(l && l.series) || 0) + (Number(l && l.reculs) || 0); }
  function arrondi(x) { return racine.THModele.nombre(x, 1); }

  // LE COMPTAGE UNIQUE : `Semaine.sommeDesSeries` (poids de `Semaine.musclesPonderes`) × les séries de la ligne, reculs compris.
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
      var d = M.dureeEstimee(ctx.structureDe(rt));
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

    // I311 — un exercice par mouvement et par séance : jamais deux frères (`Modele.freresDe`) dans la même séance.
    routines.forEach(function (rt) {
      var slugs = liste(rt.exercices).map(function (l) { return l.exercise_slug; });
      slugs.forEach(function (sl, i) {
        var freres = Mo.freresDe(cat, sl);
        slugs.forEach(function (autre, j) { if (j > i && autre !== sl && contient(freres, autre)) pousse('I311', 'bloquant', 'C', sl + ' et ' + autre + ' sont le même mouvement.', { routine: rt.nom }); });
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
    routines.forEach(function (rt) { liste(rt.exercices).forEach(function (l) {
      if (l.groupe_superset !== null && l.groupe_superset !== undefined && (l.motif === 'squat' || l.motif === 'couche'))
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
      if (l.reps < 3 || l.reps > haut) pousse('I320', 'test', 'S', l.exercise_slug + ' : ' + l.reps + ' reps pour le rôle ' + l.role + '.', { routine: rt.nom });
    }); });

    return faits;
  }

  var api = {
    fondreLesVoisins: fondreLesVoisins,
    raccourcirLeProgramme: raccourcirLeProgramme,
    raccourcirEtFondre: raccourcirEtFondre,
    construireLeProgramme: construireLeProgramme, construireAvecFaits: construireAvecFaits, dureesDesIsolations: dureesDesIsolations, phraseDesEcarts: phraseDesEcarts, unMuscleSousLePlancher: unMuscleSousLePlancher, phraseDesPriorites: phraseDesPriorites,
    volumeDe: volumeDe,
    valider: valider
  };

  racine.THConstruction = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
