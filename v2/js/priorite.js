// « TA PRIORITÉ » (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite.md).
//
// Module PUR : ce qu'une priorité change dans les séances de la personne, où elle en est, et les mots. Ce qui est écrit et comment on le défait : `journal-seances.js`. Aujourd'hui : les tractions et les muscles.
// L'app lui donne les routines en service et des faits ; elle montre l'avant / après et écrit (`ecrireDesRoutines`). Rien n'est écrit ici.
//   · `changements(routines, faits)` : ce que « oui » change, séance par séance (`{ seances: [{ routine_id, voulues, op }], fois, manque }`) ;
//   · `muscles(routines, cartes, voulu, faits)` : les muscles en priorité, ajoutés et retirés d'un même geste ;
//   · `comparer(avant, apres)` : les lignes de l'avant / après, la même lecture pour « Changer » et pour « Arrêter ».
// Voix : « tu » est la personne, « le coach » le coach.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Routines() { return racine.THRoutines; }
  function JournalSeances() { return racine.THJournalSeances; }
  function Semaine() { return racine.THSemaine; }

  var TRACTIONS = 'tractions', NEGATIVE = 'traction_negative';
  var AIDES = ['traction_assistee', 'tractions_elastique'];   // la machine d'abord : son aide se règle en kilos
  var CARTE = 'ta_priorite', CARTE_MUSCLES = 'ta_priorite_muscles', MUSCLE = 'muscle:';   // `MUSCLE + zone` : son nom dans le journal
  // LA DOSE (coachs : séries d'une rep loin du maximum, puis de l'aide pour faire des reps). Les nombres exacts sont des CONVENTIONS : aucune étude ne les donne.
  var SERIES = 3, REPS_AIDE = 8, REPOS_S = 150, DESCENTES = { series: 2, reps: 3 };
  // Les étapes montrées ; la dernière est la fin du chemin : au-delà, les tractions sont un exercice comme les autres.
  var ETAPES = [1, 3, 6], FIN = 6;
  var JOURS_DU_MEILLEUR = 84;      // douze semaines : un meilleur plus ancien ne dit plus où la personne en est
  var SERIES_COURTES_MIN = 2;      // une série courte retirée pour tenir la durée : jamais sous deux

  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function indexDe(exercices, slug) {
    for (var i = 0; i < exercices.length; i++) if (exercices[i] && exercices[i].exercise_slug === slug) return i;
    return -1;
  }
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravail(s); }); }

  // ── Où en est la personne ────────────────────────────────────────────────
  // Le meilleur FAIT d'affilée : la meilleure série de tractions sans aide des douze dernières semaines ; sans série, le nombre qu'elle a déclaré ; `null` : on ne sait pas.
  // `groupes` : `faits.seancesDeLExercice('tractions')`, `{ seance: { debut }, series }`.
  // `lire(serie)` rend les reps d'une série : celles faites, ou celles qu'elle suppose (`tient`).
  function seriesFaites(groupes, depuis, avant, lire) {
    var sortie = [];
    liste(groupes).forEach(function (g) {
      var d = new Date(g.seance.debut);
      if (!(d >= depuis && d < avant)) return;
      liste(g.series).forEach(function (s) { if (Modele().estTravail(s) && !(Number(s.charge_kg) < 0) && Number(s.reps) > 0) sortie.push(lire(s)); });
    });
    return sortie;
  }
  function leMeilleur(groupes, maintenant, declare, lire) {
    var depuis = new Date(maintenant); depuis.setDate(depuis.getDate() - JOURS_DU_MEILLEUR);
    var vues = seriesFaites(groupes, depuis, new Date(maintenant), lire);
    return vues.length ? Math.max.apply(null, vues) : typeof declare === 'number' ? declare : null;
  }
  function meilleur(groupes, maintenant, declare) { return leMeilleur(groupes, maintenant, declare, function (s) { return Number(s.reps); }); }
  // Ce qu'elle TIENDRAIT d'affilée : les reps faites plus la réserve notée, la lecture du moteur (`lectureDuCorps`). 5 reps avec 3 en réserve : 8, donc hors du chemin.
  // Jamais plus du double de ce qui a été vu : « 1 rep, 5 en réserve » ne dit pas qu'on en tient six (convention). Le chemin décide là-dessus ; l'écran montre ce qui est FAIT.
  function tient(groupes, maintenant, declare) {
    return leMeilleur(groupes, maintenant, declare, function (s) { var r = Number(s.reps); return Math.min(2 * r, r + (racine.THPalier.reserveDeSerie(s) || 0)); });
  }
  // Un exercice lesté de la famille (sa charge s'ajoute au corps) : qui en fait n'a plus besoin du chemin, et le chemin ne le remplace jamais.
  function estLeste(slug, cat) { return Modele().natureDeCharge(cat[slug]) === 'lest'; }
  function lestees(cat) { return Modele().freresDe(cat, TRACTIONS).filter(function (s) { return estLeste(s, cat); }); }
  // A-t-elle réussi une traction sous les yeux du coach ? La carte ne se pose que sur ce fait.
  function vuEnSeance(groupes, maintenant) { return (meilleur(groupes, maintenant, null) || 0) >= 1; }
  function prochaineEtape(n) { return ETAPES.filter(function (e) { return e > (n || 0); })[0] || null; }

  // LES REPS DE CHAQUE SÉRIE, écrites par le chemin (la règle générale « petit max » ne sait pas donner deux nombres) : la première porte la moitié du meilleur, arrondie
  // vers le haut et dite « ou plus », les suivantes la moitié arrondie vers le bas, une au moins. Une reprise repart d'une rep. `null` : hors du chemin.
  function repsDuJour(n, series, reprise, fin) {
    if (!(n >= 1) || n >= (fin || FIN)) return null;
    var tete = reprise ? 1 : Math.ceil(n / 2), suite = reprise ? 1 : Math.max(1, Math.floor(n / 2));
    return Array.from({ length: Math.max(1, series) }, function (_, i) { return i === 0 ? tete : suite; });
  }

  // ── L'essai ──────────────────────────────────────────────────────────────
  // Rien n'a bougé depuis quatre semaines : le coach propose UNE série à une rep de plus, au début d'une séance (coachs : pas plus d'un test par mois ; les nombres exacts sont
  // des CONVENTIONS). Il ne change que la cible de la première série : l'historique se lit comme d'habitude, et le programme reste le même, qu'il passe ou non.
  var ESSAI = { jours: 28, seances: 4 };
  // Ce que CETTE séance (ouverte, ou de l'historique) a répondu : `{ vise }`, `{ refus: true }`, ou `null`.
  function essaiDeLaSeance(seance) {
    var g = liste(seance && seance.gestes).filter(function (x) { return !!x && ['essai_priorite', 'essai_priorite_annule', 'essai_priorite_refus'].indexOf(x.geste) >= 0 && x.slug === TRACTIONS; }).pop();
    return !g || g.geste === 'essai_priorite_annule' ? null : g.geste === 'essai_priorite' ? { vise: g.vise } : { refus: true };
  }
  // Le prochain essai : `{ vise, le: le premier jour possible, manquent: les séances du chemin qu'il faut encore }`, ou `null` (on ne sait pas où elle en est, ou elle est au bout).
  // `f` : `{ groupes, seances, jours, le, depart, maintenant, declare }` : les tractions faites et les jours des séances du chemin (la séance ouverte exclue), les séances passées avec
  // leurs gestes, le début de la priorité (jour), l'instant, le nombre déclaré. Quatre semaines depuis le début, depuis le dernier essai, et depuis que son nombre a bougé (`depart` : celui du début).
  // « Pas aujourd'hui » : reproposé une fois à la séance suivante, puis dans quatre semaines. Une coupure : la reprise d'abord.
  function prochainEssai(f) {
    var M = racine.THMoteur, jour = M.jourCivil, n = meilleur(f.groupes, f.maintenant, f.declare), auj = jour(f.maintenant);
    if (n === null || n >= FIN || !f.le) return null;
    var depuis = f.le, refus = 0;
    liste(f.seances).slice().sort(function (a, b) { return String(a.debut) < String(b.debut) ? -1 : 1; }).forEach(function (s) {
      var e = essaiDeLaSeance(s), j = jour(s.debut);
      if (e === null || j < f.le || new Date(s.debut) >= new Date(f.maintenant)) return;
      refus = e.refus ? refus + 1 : 0;
      if (!e.refus || refus === 2) { depuis = j; refus = 0; }
    });
    var jours = liste(f.jours).filter(function (j) { return j <= auj; }).sort(), dernier = jours[jours.length - 1] || null;
    if (dernier !== null && M.ajouterJours(dernier, M.SEUIL_DE_LA_COUPURE) < auj) return null;
    // Le nombre a-t-il bougé depuis ? La première fois qu'elle a fait ce qu'elle fait de mieux aujourd'hui.
    var tenus = n <= (f.depart || 0) ? [] : liste(f.groupes).filter(function (g) { return repsFaites(g) >= n; }).map(function (g) { return jour(g.seance.debut); }).sort();
    var repere = tenus.length && tenus[0] > depuis ? tenus[0] : depuis;
    return { vise: n + 1, le: M.ajouterJours(repere, ESSAI.jours), manquent: Math.max(0, ESSAI.seances - jours.filter(function (j) { return j >= depuis; }).length) };
  }
  // Peut-il se poser ce jour-là ? `p` : `prochainEssai`.
  function essaiOuvert(p, jour) { return p !== null && !p.manquent && p.le <= jour; }
  // La meilleure série sans aide d'une séance ; 0 : aucune rep.
  function repsFaites(groupe) {
    return liste(groupe && groupe.series).reduce(function (m, s) { return Modele().estTravail(s) && !(Number(s.charge_kg) < 0) ? Math.max(m, Number(s.reps) || 0) : m; }, 0);
  }
  // LE DERNIER ESSAI, si son nombre n'est toujours pas passé : `{ vise, faites, jour }`, sinon `null`. `faites` : le meilleur DEPUIS cet essai, lui compris (2 réussies une semaine
  // plus tard, un jour ordinaire : il est passé). Posé puis jamais fait : ce n'est pas un essai.
  function essaiRate(groupes, seances, le) {
    var posees = liste(seances).filter(function (s) { var e = essaiDeLaSeance(s); return e !== null && e.vise > 0 && racine.THMoteur.jourCivil(s.debut) >= le; })
      .map(function (s) { return { s: s, g: liste(groupes).filter(function (g) { return g.seance.id === s.id; })[0] }; }).filter(function (x) { return !!x.g; })
      .sort(function (a, b) { return String(a.s.debut) < String(b.s.debut) ? 1 : -1; });
    if (!posees.length) return null;
    var vise = essaiDeLaSeance(posees[0].s).vise, faites = liste(groupes).reduce(function (m, g) { return new Date(g.seance.debut) < new Date(posees[0].s.debut) ? m : Math.max(m, repsFaites(g)); }, 0);
    return faites < vise ? { vise: vise, faites: faites, jour: racine.THMoteur.jourCivil(posees[0].s.debut) } : null;
  }
  // Les mots de la bande, au-dessus de la première série. `vises` : les reps du jour sur le chemin ; `null` : la bande est sur l'aide, l'essai s'ajoute devant elle.
  function carteDeLEssai(vise, vises) {
    var nb = '\u00a0';
    return { titre: vises ? 'Un essai de ' + vise + ' d’affilée' + nb + '? Sur ta première série, les autres restent à ' + vises[1] + '.'
                          : vise === 1 ? 'Une traction sans aide avant de commencer' + nb + '?' : 'Un essai de ' + vise + ' tractions sans aide avant de commencer' + nb + '?',
             oui: 'Essayer', non: 'Pas aujourd’hui', vise: vise, pose: 'C’est un essai' + nb + ': s’il ne passe pas, ton programme ne change pas.', annuler: 'Annuler' };
  }
  // Les reps du jour, l'essai posé : la première série seule.
  function avecLEssai(vises, vise) { return [vise].concat(vises.slice(1)); }

  // ── La recette ───────────────────────────────────────────────────────────
  // `f` : `{ n, lestees, protegee, plus65, barre, possible(slug) }`, `n` = `tient`. `manque` : ce qui empêche de choisir les tractions, dit à la personne.
  // Les protégés (65 ans et plus, moins d'un an, but Forme) gardent deux reps en réserve à chaque série : une traction seule est leur maximum, ils n'ont que l'aide.
  function recette(f) {
    if (f.barre === false) return { manque: 'barre' };
    if (f.lestees === true) return { manque: 'lestees' };
    if ((f.n || 0) >= (f.fin || FIN)) return { manque: 'fini' };   // `fin` : une figure demande plus de six tractions (`THFigure`)
    var aide = AIDES.filter(f.possible)[0] || null, protegee = f.protegee === true;
    var descentes = !protegee && f.plus65 !== true && f.possible(NEGATIVE);
    if (!aide && protegee) return { manque: 'aide' };
    return { entieres: !protegee && f.n >= 1 ? repsDuJour(f.n, f.doseDeSeche || SERIES, false, f.fin) : null, aide: aide,
             descentes: descentes && !(f.n >= 1) || (descentes && !aide) };
  }

  // ── Ce que ça change dans les séances ────────────────────────────────────
  function tireALaVerticale(slug, cat) { return slug === NEGATIVE || slug === TRACTIONS || Modele().freresDe(cat, TRACTIONS).indexOf(slug) >= 0; }
  function touche(slug, cat, zones) {
    var prim = liste((cat[slug] || {}).muscles_primaires);
    return Semaine().ZONES.some(function (z) { return zones.indexOf(z.cle) >= 0 && z.muscles.some(function (m) { return prim.indexOf(m) >= 0; }); });
  }
  function uneDe(rt, test) { return liste(rt.exercices).some(function (e) { return !!e && test(e.exercise_slug); }); }
  // Deux séances, le plus loin possible l'une de l'autre dans la semaine : d'abord celles qui tirent à la verticale (ou `test`) ; s'il n'y en a qu'une, une autre séance du haut.
  function seancesDuChemin(routines, cat, test) {
    var n = routines.length;
    var tirent = routines.map(function (rt, i) { return uneDe(rt, test || function (s) { return tireALaVerticale(s, cat); }) ? i : -1; }).filter(function (i) { return i >= 0; });
    var haut = routines.map(function (rt, i) { return tirent.indexOf(i) < 0 && uneDe(rt, function (s) { return touche(s, cat, ['dos', 'poitrine', 'epaules']); }) ? i : -1; })
      .filter(function (i) { return i >= 0; });
    var ecart = function (a, b) { var d = Math.abs(a - b); return Math.min(d, n - d); };
    var premiere = tirent.length ? tirent : haut;
    if (!premiere.length) return [];
    var paires = [];
    premiere.forEach(function (a) { (tirent.length > 1 ? tirent : haut).forEach(function (b) { if (a !== b) paires.push([a, b]); }); });
    // Le tri de paires est stable : à écart égal, la première de la semaine.
    paires = paires.map(function (p) { return p[0] < p[1] || tirent.length === 1 ? p : [p[1], p[0]]; });
    if (!paires.length) return [premiere[0]];
    return paires.slice().sort(function (x, y) { return ecart(y[0], y[1]) - ecart(x[0], x[1]); })[0];
  }

  function serie(reps) { return Routines().enSaisie({ type_serie: 'travail', reps_visees: reps }); }
  // Sans repos repris d'un exercice remplacé : le repos conseillé, celui de toute routine créée (sinon aucun minuteur en séance).
  function ligneNeuve(slug, reps, repos, fiche) {
    var c = fiche || {};
    return { exercise_slug: slug, series: reps.map(serie), repos_cible_s: repos || Routines().reposParDefaut({ prim: liste(c.muscles_primaires), sec: liste(c.muscles_secondaires), stab: liste(c.muscles_stabilisateurs), equipement: c.equipement },
        reps.map(function (r) { return { type_serie: 'travail', reps_visees: r }; })), groupe_superset: null, note: null, zone: null };
  }
  function autant(n, reps) { return Array.from({ length: n }, function () { return reps; }); }

  // En premier ; en but Force ou Force et muscle, juste après la barre lourde qui ouvre la séance. Un échauffement écrit en tête reste devant.
  function enTete(ex, f) {
    var cat = f.catalogue, debut = 0;
    while (debut < ex.length && !(cat[ex[debut].exercise_slug] && Semaine().porteDuVolume(cat[ex[debut].exercise_slug]))) debut++;
    if (debut >= ex.length) debut = 0;
    return f.barreDevant === true && ex[debut] && (cat[ex[debut].exercise_slug] || {}).equipement === 'barre' ? debut + 1 : debut;
  }

  // UNE séance : `principale` porte aussi l'aide quand elle n'avait aucun tirage vertical ; `derniere`, les descentes. Rend `{ voulues, op }`.
  // `op` : `{ r, plus: [slugs posés], avant: [{ e: la ligne d'avant, apres: le slug qu'elle suivait, n: ses jumelles restées, liens: [au précédent, au suivant], suivi: le slug
  // d'après }], moins: [{ s, de, a, series: [{ i: son rang, e: la série enlevée }] }] }`. `separes` : les exercices qui étaient enchaînés aux tractions et ne le sont plus.
  function poserDans(rt, rec, principale, derniere, f) {
    var cat = f.catalogue, ex = liste(rt.exercices).map(function (e) { return Object.assign({}, e, { series: liste(e.series).slice() }); });
    var op = { r: rt.id, o: f.rang || 0, plus: [], avant: [], moins: [] }, separes = [];
    var retirer = function (i) { return JournalSeances().retirerUneLigne(ex, i, op); };
    // Les tractions entières déjà là prennent la dose du chemin ; leurs séries en trop passent à l'aide.
    var iT = indexDe(ex, TRACTIONS), avantT = null, placeT = null;
    if (iT >= 0 && rec.entieres) { avantT = deTravail(ex[iT]).length; retirer(iT); placeT = iT; }
    var a0 = op.avant[0];
    if (a0 && a0.liens) separes = [a0.liens[0] ? a0.apres : null, a0.liens[1] ? a0.suivi : null].filter(Boolean);
    var aide = ex.some(function (e) { return AIDES.indexOf(e.exercise_slug) >= 0; });
    var aPoser = [];
    if (!aide && (rec.aide || rec.descentes)) {
      var iV = -1;
      ex.forEach(function (e, i) { if (iV < 0 && e.exercise_slug !== NEGATIVE && !estLeste(e.exercise_slug, cat) && tireALaVerticale(e.exercise_slug, cat)) iV = i; });
      if (rec.aide && iV >= 0) {
        var v = retirer(iV);
        ex.splice(iV, 0, Object.assign(ligneNeuve(rec.aide, autant(f.doseDeSeche ? deTravail(v).length : Math.max(SERIES, deTravail(v).length), REPS_AIDE), v.repos_cible_s, cat[rec.aide]), { groupe_superset: v.groupe_superset }));   // l'aide garde le superset de l'exercice qu'elle remplace
        op.plus.push(rec.aide);
      } else if (rec.aide && (principale || avantT !== null || !rec.entieres)) {
        aPoser.push(ligneNeuve(rec.aide, autant(f.doseDeSeche || Math.max(SERIES, avantT || 0), REPS_AIDE), null, cat[rec.aide]));
      }
    }
    if (rec.descentes && (derniere || !rec.aide) && indexDe(ex, NEGATIVE) < 0) aPoser.push(ligneNeuve(NEGATIVE, autant(f.doseDeSeche || DESCENTES.series, DESCENTES.reps), null, cat[NEGATIVE]));
    if (rec.entieres) aPoser.unshift(ligneNeuve(TRACTIONS, rec.entieres, REPOS_S));
    var debut = enTete(ex, f);
    // Jamais au milieu d'un superset.
    var liens = Routines().liens(ex);
    while (debut > 0 && debut < ex.length && liens[debut - 1]) debut++;
    // Sans traction entière, l'aide se pose à la place des tractions d'avant, sinon en tête elle aussi.
    aPoser.forEach(function (l) { op.plus.push(l.exercise_slug); });
    ex.splice.apply(ex, [rec.entieres || placeT === null ? debut : placeT, 0].concat(aPoser));
    return { voulues: Routines().renumeroter(ex), op: op, separes: separes };
  }

  // La dernière série de la ligne `i` part, et se garde dans le journal telle quelle, avec son rang : « Arrêter » rend 12, 10, 8, 6 et non 12, 10, 8, 8.
  // `enlevees` : les coupes déjà faites du même geste, par ligne : elles se disent d'un seul compte.
  function couperUneSerie(s, i, enlevees) {
    var ligne = s.voulues[i], n = deTravail(ligne).length, reduite = Routines().retraitDeSeries({ exercices: [ligne] }, [{ exercise_slug: ligne.exercise_slug, de: n, a: n - 1 }]);
    if (!reduite) return false;
    var rang = ligne.series.findIndex(function (x) { return reduite[0].series.indexOf(x) < 0; }), moins = enlevees[i];
    if (!moins) { moins = enlevees[i] = { s: ligne.exercise_slug, de: n, a: n, series: [] }; s.op.moins.push(moins); }
    moins.a = n - 1; moins.series.push({ i: rang, e: JournalSeances().sansVide(ligne.series[rang]) });
    s.voulues = s.voulues.map(function (e, k) { return k === i ? reduite[0] : e; });
    return true;
  }
  function courte(slug, cat) {
    var fiche = cat[slug] || {};
    return racine.THMoteur.estIsolation({ prim: liste(fiche.muscles_primaires), sec: liste(fiche.muscles_secondaires), stab: liste(fiche.muscles_stabilisateurs) });
  }
  // Une série de `zone` laisse sa place à celle qu'on vient de poser (`posees`) : la dernière isolation de la séance, sinon le dernier exercice de ce muscle ; jamais une barre lourde ni
  // le premier exercice, jamais une autre priorité, jamais sous deux séries. Rend `false` quand plus rien ne peut céder.
  function enleverUneSerie(s, zone, posees, f, enlevees) {
    var cat = f.catalogue, gardes = posees.concat(AIDES, [TRACTIONS, NEGATIVE], racine.THGenerateur.protegesDesPriorites(Object.keys(cat), f.priorites, cat)), choix = null;
    s.voulues.forEach(function (e, i) {
      var slug = e.exercise_slug;
      if (!i || gardes.indexOf(slug) >= 0 || !touche(slug, cat, [zone]) || deTravail(e).length <= SERIES_COURTES_MIN || racine.THGenerateur.estBarreLourde(slug, cat)) return;
      if (choix === null || courte(slug, cat) || !courte(s.voulues[choix].exercise_slug, cat)) choix = i;
    });
    return choix !== null && couperUneSerie(s, choix, enlevees);
  }

  // La séance déborde du temps de la personne : des séries courtes en moins (isolations), une par une, là où la semaine en souffre le moins ; jamais sous deux séries, jamais
  // un muscle sous le repère bas, jamais sa priorité ni le dos. `f.dureeDe(exercices)` en secondes, `f.limiteS` ou `null`.
  function tenirLaDuree(seances, routines, f) {
    if (!(f.limiteS > 0) || typeof f.dureeDe !== 'function') return;
    var semaine = routines.map(function (rt) {
      var s = seances.filter(function (x) { return x.routine_id === rt.id; })[0];
      return { exercices: liste(s ? s.voulues : rt.exercices).map(function (e) { return { exercise_slug: e.exercise_slug, series: deTravail(e).length }; }) };
    });
    var exemptes = racine.THGenerateur.protegesDesPriorites(Object.keys(f.catalogue), f.priorites, f.catalogue).concat(AIDES, [TRACTIONS, NEGATIVE], liste(f.dosees));
    seances.forEach(function (s) {
      var rt = routines.filter(function (r) { return r.id === s.routine_id; })[0], rang = routines.indexOf(rt);
      // Une séance qui débordait déjà ne se répare pas ici : elle ne doit pas grandir.
      var limite = Math.max(f.limiteS, f.dureeDe(rt.exercices)), enlevees = {};
      var degat = racine.THCibles.degatDeLaCoupe(semaine, f.catalogue, exemptes);
      for (var tour = 0; tour < 12 && f.dureeDe(s.voulues) > limite; tour++) {
        var choix = null;
        semaine[rang].exercices.forEach(function (l, i) {
          if (!courte(l.exercise_slug, f.catalogue) || s.op.plus.indexOf(l.exercise_slug) >= 0 || touche(l.exercise_slug, f.catalogue, ['dos']) || l.series <= SERIES_COURTES_MIN || degat(l, l.series - 1) !== 0) return;
          if (choix === null || l.series >= semaine[rang].exercices[choix].series) choix = i;
        });
        if (choix === null) return;
        if (!couperUneSerie(s, choix, enlevees)) return;
        semaine[rang].exercices[choix].series -= 1;
      }
    });
  }

  // `f` : `{ n, protegee, plus65, barre, possible, catalogue, priorites, barreDevant, limiteS, dureeDe }`.
  function changements(routines, f) {
    var rec = recette(f), rts = liste(routines);
    if (rec.manque) return { manque: rec.manque, seances: [], fois: 0 };
    var choisies = seancesDuChemin(rts, f.catalogue);
    if (!choisies.length) return { manque: 'seances', seances: [], fois: 0 };
    var seances = choisies.map(function (i, k) {
      var p = poserDans(rts[i], rec, k === 0, k === choisies.length - 1, f);
      return { routine_id: rts[i].id, voulues: p.voulues, op: p.op, separes: p.separes };
    });
    var rang = function (s) { return rts.findIndex(function (r) { return r.id === s.routine_id; }); };
    seances.sort(function (a, b) { return rang(a) - rang(b); });   // l'ordre du programme, celui de l'avant / après
    tenirLaDuree(seances, rts, f);
    // Déjà telle quelle (un second « oui », une séance qui porte déjà le chemin) : rien à écrire.
    seances = seances.filter(function (s) {
      var rt = rts.filter(function (r) { return r.id === s.routine_id; })[0];
      return Routines().signatureDesExercices(s.voulues) !== Routines().signatureDesExercices(rt.exercices);
    });
    return { manque: null, seances: seances, fois: choisies.length };
  }

  // APRÈS UN ESSAI RATÉ : deux séries de descentes lentes, la dernière séance du chemin dans la semaine, juste après les tractions (sinon après l'aide). Un ajout au même journal :
  // « Arrêter » le défait. Rend les séances changées, comme `changements` ; aucune : déjà là, protégé, ou pas possible. `ops` : le journal en service.
  function descentes(routines, ops, f) {
    if (f.protegee === true || f.plus65 === true || !f.possible(NEGATIVE)) return [];
    var rts = liste(routines), siennes = rts.filter(function (r) { return liste(ops).some(function (o) { return o.r === r.id; }) && uneDe(r, function (s) { return s === TRACTIONS || AIDES.indexOf(s) >= 0; }); });
    if (!siennes.length || rts.some(function (r) { return uneDe(r, function (s) { return s === NEGATIVE; }); })) return [];
    var rt = siennes[siennes.length - 1], ex = liste(rt.exercices).slice(), i = indexDe(ex, TRACTIONS), l = Routines().liens(ex);
    if (i < 0) i = ex.findIndex(function (e) { return AIDES.indexOf(e.exercise_slug) >= 0; });
    while (l[i]) i++;   // jamais au milieu d'un superset
    ex.splice(i + 1, 0, ligneNeuve(NEGATIVE, autant(DESCENTES.series, DESCENTES.reps), null, f.catalogue[NEGATIVE]));
    var s = { routine_id: rt.id, voulues: Routines().renumeroter(ex), op: { r: rt.id, o: f.rang || 0, plus: [NEGATIVE], avant: [], moins: [] }, separes: [] };
    tenirLaDuree([s], rts, f);
    return [s];
  }

  // ── Les muscles ──────────────────────────────────────────────────────────
  // Deux séries de plus par semaine pour ce muscle : la règle et le choix des exercices sont ceux de la création de programme (`Cibles.servirLesPriorites`), lus sur les séances
  // d'aujourd'hui. `f` : ce que lit `changements`, plus `entree` (`entreeDuProgramme`). Les exercices du chemin des tractions gardent la dose du chemin (`dosees`).
  // Rend `{ manque }`, ou `{ manque: null, seances: [{ routine_id, voulues, op }] }`.
  function servirUnMuscle(routines, zone, f, rang) {
    var cat = f.catalogue, G = racine.THGenerateur;
    var lignes = routines.map(function (rt, r) {
      return { r: r, exercices: liste(rt.exercices).map(function (e, i) {
        var travail = deTravail(e), grosses = travail.filter(function (s) { return Modele().estTravailHorsRecul(s); }).length, lourde = G.estBarreLourde(e.exercise_slug, cat);
        return { exercise_slug: e.exercise_slug, series: grosses, reculs: travail.length - grosses, i: i, reps: Math.min.apply(null, travail.map(function (s) { return Number(s.reps) || 99; })), role: lourde ? 'P' : 'S', lourd: lourde, motif: G.MOTIFS.charniere.indexOf(e.exercise_slug) >= 0 ? 'charniere' : null,
                 entretien: liste(f.dosees).indexOf(e.exercise_slug) >= 0 };
      }) };
    });
    // Une ligne neuve se dit en reps : un exercice qui se tient (gainage) n'est pas proposé ici.
    var tenus = Object.keys(cat).filter(function (s) { return cat[s].mesure === 'temps'; });
    var entree = Object.assign({}, f.entree, { priorites: [zone], ecartes: liste(f.entree && f.entree.ecartes).concat(tenus) });
    var servie = racine.THCibles.servirLesPriorites(lignes, { catalogue: cat, entree: entree,
      dureeDe: typeof f.dureeDe === 'function' ? function (l) { return f.dureeDe(routines[l.r].exercices); } : null });
    if (servie.manques.length) return { manque: servie.manques[0].cause, seances: [] };
    var seances = [];
    servie.routines.forEach(function (l, r) {
      var rt = routines[r], ex = liste(rt.exercices).slice(), op = { r: rt.id, o: rang, plus: [], avant: [], monte: [], moins: [] };
      l.exercices.forEach(function (x) {
        if (x.i === undefined) return;
        for (var n = lignes[r].exercices[x.i].series, de = deTravail(ex[x.i]).length; n < x.series; n++) {
          ex[x.i] = Object.assign({}, ex[x.i], { series: Routines().ajoutDeSerie({ exercices: [ex[x.i]] }, x.exercise_slug)[0].series });
          if (n + 1 === x.series) op.monte.push({ s: x.exercise_slug, de: de, a: deTravail(ex[x.i]).length });
        }
      });
      l.exercices.filter(function (x) { return x.i === undefined; }).forEach(function (x) {
        var avec = Routines().ajoutDExercice({ exercices: ex }, x.exercise_slug, x.series, { reps: x.reps, cat: cat });
        if (!avec) return;
        ex = avec.map(function (e) { return e.exercise_slug === x.exercise_slug ? ligneNeuve(x.exercise_slug, autant(x.series, x.reps), null, cat[x.exercise_slug]) : e; });
        op.plus.push(x.exercise_slug);
      });
      if (op.plus.length || op.monte.length) seances.push({ routine_id: rt.id, voulues: Routines().renumeroter(ex), op: op });
    });
    tenirLaDuree(seances, routines, f);
    return { manque: null, seances: seances };
  }
  // Les séries directes d'un muscle dans la semaine écrite : le compte que montre la page.
  function seriesDuMuscle(routines, zone, cat) {
    return racine.THCibles.seriesDirectes(liste(routines).map(function (rt) {
      return { exercices: liste(rt.exercices).map(function (e) { return { exercise_slug: e.exercise_slug, series: deTravail(e).length }; }) };
    }), zone, cat);
  }
  // Les exercices des figures en cours gardent la dose de la figure : aucun muscle n'y ajoute ni n'y prend de série.
  function etapesDesFigures(etat, f) {
    return Object.keys(etat).filter(function (z) { return etat[z].etapes; }).reduce(function (l, z) { var c = f.cheminDe(z); return c ? l.concat(racine.THFigure.exercicesDe(c, etat[z].etapes)) : l; }, []);
  }
  // Des muscles entrent, d'autres sortent, d'un même geste. `cartes` : les réponses (`cartes_semaine`), où `ta_priorite_muscles` est `{ dos: { le, n, ops } }` ou `{ dos: { non: dossier } }`
  // (choisi, séances laissées telles quelles) ; `voulu` : `{ retirer: [zones], ajouter: [zones] }`. `f` porte aussi `programme` (les identifiants des séances du programme : un ajout n'en
  // touche pas d'autre), `dossier` (le sien) et `jour`. Rend `{ routines, cartes, servis: [zones], manques: [{ zone, cause }] }`, sans toucher à ce qu'on lui donne.
  function muscles(routines, cartes, voulu, f) {
    var J = JournalSeances(), rts = liste(routines).slice(), servis = [], manques = [], sortent = liste(voulu.retirer), bloquee = null;
    var ecrire = function (c, etat) { var s = Object.assign({}, c); s[CARTE_MUSCLES] = etat; return s; };
    var c = possede(cartes, CARTE_MUSCLES) ? ecrire(cartes, musclesEnCours(cartes, rts)) : cartes;   // un muscle dont plus aucune séance n'est là s'est arrêté de lui-même
    sortent.forEach(function (z) {
      var d = J.arreter(rts, c, MUSCLE + z), etat = Object.assign({}, d.cartes[CARTE_MUSCLES]);
      delete etat[z];
      rts = d.routines; c = ecrire(d.cartes, etat);
    });
    liste(voulu.ajouter).forEach(function (z) {
      var siennes = rts.filter(function (r) { return liste(f.programme).indexOf(r.id) >= 0; }), etat = Object.assign({}, c[CARTE_MUSCLES]);
      var figure = Modele().figureAViser(z), rang = J.rangSuivant(c);
      var s = figure ? racine.THFigure.changements(siennes, f.cheminDe(z), Object.assign({}, f, { rang: rang, aidees: racine.THFigure.AIDEES[z] })) : servirUnMuscle(siennes, z, Object.assign({}, f, { dosees: liste(f.dosees).concat(etapesDesFigures(etat, f)) }), rang);
      if (s.manque && sortent.indexOf(z) >= 0) { bloquee = { zone: z, cause: s.manque, demande: s.demande }; return; }
      if (s.manque) { manques.push({ zone: z, cause: s.manque, demande: s.demande }); return; }
      servis.push(z);
      // `f.garde` : ce qu'une figure garde quand elle passe à la suite (son début, d'où elle partait).
      etat[z] = figure ? Object.assign({ le: f.jour, depart: f.departDe(z) }, f.garde, { etapes: s.etapes, fois: s.fois }, f.quandMeme ? { quandMeme: true } : {}) : { le: f.jour, n: seriesDuMuscle(siennes, z, f.catalogue) };
      c = J.poser(ecrire(c, etat), MUSCLE + z, s.seances.map(function (x) { return x.op; }));
      rts = rts.map(function (r) { var v = s.seances.filter(function (x) { return x.routine_id === r.id; })[0]; return v ? Object.assign({}, r, { exercices: v.voulues }) : r; });
    });
    // Une figure qui passe à la suite sans que la suite se pose : rien ne bouge, l'étape en cours reste.
    if (bloquee) return { routines: liste(routines).slice(), cartes: cartes, servis: [], manques: [bloquee] };
    // Un « Pas maintenant » de ce programme reste noté, quel que soit le geste ; un muscle que la règle n'a pas pu servir l'est aussi. « Servi » se lit dans `servis`, jamais ici.
    var laisses = {};
    musclesSansEffet(cartes, f.dossier).filter(function (z) { return sortent.indexOf(z) < 0; }).forEach(function (z) { laisses[z] = cartes[CARTE_MUSCLES][z]; });
    manques.forEach(function (x) { laisses[x.zone] = x.cause === 'seche' ? { non: f.dossier, attend: 'seche' } : { non: f.dossier }; });
    if (Object.keys(laisses).length) c = ecrire(c, Object.assign(laisses, c[CARTE_MUSCLES]));
    return { routines: rts, cartes: c, servis: servis, manques: manques };
  }
  // Le journal d'un programme que le coach vient de créer : la construction a déjà servi les muscles (`Cibles.servirLesPriorites`, la marque `pour` de chaque ligne), rien ne s'ajoute.
  // `seances` : `[{ id, lignes: les lignes de l'aperçu, exercices: ceux de la routine écrite }]`. Une série que la suite de la construction ou la personne a retirée n'y est plus.
  // Rend `{ zone: { le, n, ops } }`, sans les muscles qui n'ont rien reçu.
  function journalDuProgramme(seances, zones, f) {
    // L'ordre où la construction les sert (`Cibles.servirLesPriorites`), jamais celui du profil : une place neuve est au premier servi.
    var etat = {}, servies = racine.THCibles.clesServies(zones);
    servies.forEach(function (z, k) {
      var ajoutees = 0, ops = [];
      liste(seances).forEach(function (se) {
        var op = { r: se.id, o: k + 1, plus: [], avant: [], monte: [], moins: [] };
        liste(se.lignes).forEach(function (l) {
          if (!l.pour || !l.pour.zones[z]) return;
          var e = liste(se.exercices).filter(function (x) { return x.exercise_slug === l.exercise_slug; })[0], total = e ? deTravail(e).length : 0;
          if (!total) return;
          // Les muscles servis avant celui-ci ont pris leur part ; le reste de ce qui dépasse la base est à lui. Des séries sans marque, en plus de tout cela, sont de la base :
          // les parts se suivent (3 à 4, puis 4 à 5) et la dernière finit au compte écrit, comme si chacune avait été posée d'un « oui ».
          var parts = function (quelles) { return quelles.reduce(function (t, x) { return t + (l.pour.zones[x] || 0); }, 0); }, avant = parts(servies.slice(0, k));
          if (l.pour.base === 0 && avant === 0) { op.plus.push(l.exercise_slug); ajoutees += total; return; }
          var de = Math.min(total, Math.max(l.pour.base, total - parts(servies)) + avant), a = Math.min(total, de + l.pour.zones[z]);
          if (a > de) { op.monte.push({ s: l.exercise_slug, de: de, a: a }); ajoutees += a - de; }
        });
        if (op.plus.length || op.monte.length) ops.push(op);
      });
      if (ops.length) etat[z] = { le: f.jour, n: seriesDuMuscle(seances, z, f.catalogue) - ajoutees, ops: ops };
    });
    return etat;
  }
  // Les muscles dont une séance changée est encore dans le programme : `{ zone: { le, n, ops } }`. Un programme refait les arrête de lui-même, comme les tractions.
  function musclesEnCours(cartes, routines) {
    var c = possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES] ? cartes[CARTE_MUSCLES] : {}, sortie = {};
    Object.keys(c).forEach(function (z) { if (JournalSeances().enService(cartes, MUSCLE + z, routines).length) sortie[z] = c[z]; });
    return sortie;
  }
  // Les muscles choisis dont la personne a laissé les séances telles quelles, dans CE programme (`dossier`).
  function musclesSansEffet(cartes, dossier) {
    var c = possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES] ? cartes[CARTE_MUSCLES] : {};
    return Object.keys(c).filter(function (z) { return possede(c[z], 'non') && c[z].non === dossier; });
  }

  // ── L'avant / après ──────────────────────────────────────────────────────
  // `[{ slug, fois, sens: 'plus' | 'moins', premier }]` : les lignes neuves ou changées, puis celles qui partent, à leur place. « 3 × 1 » lit le nombre de séries et la plus
  // grande des reps ; des reps différentes se disent « 2, 1, 1 ».
  function fois(e) {
    var s = deTravail(e), reps = s.map(function (x) { return x.reps; }).filter(function (r) { return r > 0; });
    var tenues = s.map(function (x) { return Number(x.duree_s) || 0; });
    if (s.length && !reps.length && tenues[0] > 0 && tenues.every(function (d) { return d === tenues[0]; })) return s.length + '\u00a0\u00d7\u00a0' + tenues[0] + '\u00a0s';
    if (!s.length || !reps.length) return s.length + (s.length > 1 ? ' séries' : ' série');
    return reps.every(function (r) { return r === reps[0]; }) ? s.length + '\u00a0\u00d7\u00a0' + reps[0] : reps.join(', ');
  }
  function comparer(avant, apres) {
    var a = liste(avant), b = liste(apres), sortie = [];
    b.forEach(function (e, i) {
      var j = indexDe(a, e.exercise_slug), change = j < 0 || fois(a[j]) !== fois(e);
      if (change) sortie.push({ slug: e.exercise_slug, fois: fois(e), avant: j < 0 ? null : fois(a[j]), sens: 'plus', premier: i === 0 && j !== 0 });   // déjà en premier : ce n'est pas un changement
    });
    a.forEach(function (e) { if (indexDe(b, e.exercise_slug) < 0) sortie.push({ slug: e.exercise_slug, fois: fois(e), avant: null, sens: 'moins', premier: false }); });
    return sortie;
  }

  // ── L'état ───────────────────────────────────────────────────────────────
  // `cartes_semaine.ta_priorite` : `{ r: 'oui', cle, le, n, ops, cedees: [priorités dont les tractions ont pris la place], cedeesServies: [celles dont les séries sont parties] }` ou `{ r: 'tard', le }`. Le chemin est en service tant que la priorité est cochée et qu'une séance changée est
  // encore dans le programme. Une séance réécrite entière garde son identifiant : c'est `sansLesSeances` qui la fait sortir du journal.
  function reponse(cartes) { return possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : null; }
  function enCours(cartes, priorites, routines) {
    var e = reponse(cartes);
    if (!e || e.r !== 'oui' || e.cle !== TRACTIONS || liste(priorites).indexOf(TRACTIONS) < 0) return null;
    var ids = {};
    JournalSeances().lire(cartes, TRACTIONS).forEach(function (o) { ids[o.r] = true; });
    var siennes = liste(routines).filter(function (r) { return ids[r.id] && uneDe(r, function (s) { return s === TRACTIONS || s === NEGATIVE || AIDES.indexOf(s) >= 0; }); });
    return siennes.length ? Object.assign({}, e, { dossier: Routines().dossierPropre(siennes[0].dossier) }) : null;
  }

  // Les réponses des cartes, une fois ces séances réécrites entières par le coach (changement de format : `ids`) ou le programme refait (`ids` null : toutes). Leur journal
  // décrit des lignes qui n'y sont plus : « Arrêter » toucherait des séances neuves. Rend `cartes` telle quelle quand rien n'y change ; les « non » et les « tard » restent.
  // `fin` : le jour où la dernière séance sort, plus aucune priorité ne court ; le point des 8 semaines recompte à partir de là.
  function sansLesSeances(cartes, ids, jour) {
    var J = JournalSeances(), sortie = J.sansLesSeances(cartes, ids), sienne = function (c) { return possede(cartes, c) && sortie[c] !== cartes[c]; };
    if (!sienne(CARTE) && !sienne(CARTE_MUSCLES)) return sortie;
    var court = J.lire(sortie, TRACTIONS).length > 0 || Object.keys(sortie[CARTE_MUSCLES] || {}).some(function (z) { return J.lire(sortie, MUSCLE + z).length > 0; });
    if (!court) sortie[CARTE] = Object.assign({}, reponse(sortie), { fin: jour });
    return sortie;
  }

  // Le programme d'avant revient : les priorités qui y couraient reprennent où elles en étaient (`JournalSeances.retenir`), et le jour de fin posé par `sansLesSeances` ne vaut plus.
  function reprendre(cartes, retenus) {
    var sortie = JournalSeances().remettre(cartes, retenus), siennes = Object.keys(retenus || {}).some(function (q) { return q === TRACTIONS || q.indexOf(MUSCLE) === 0; });
    if (!siennes || !possede(reponse(sortie), 'fin')) return sortie;
    if (sortie === cartes) sortie = Object.assign({}, cartes);
    sortie[CARTE] = Object.assign({}, sortie[CARTE]);
    delete sortie[CARTE].fin;
    return sortie;
  }

  // Les jours des séances qui portent un exercice du chemin. `parExercice` : `[{ slug, groupes }]`.
  function joursDuChemin(parExercice) {
    var vus = {};
    liste(parExercice).forEach(function (x) { liste(x.groupes).forEach(function (g) { if (deTravail(g).length) vus[racine.THMoteur.jourCivil(g.seance.debut)] = true; }); });
    return Object.keys(vus).sort();
  }

  // Ce qui a bougé depuis `le` (AAAA-MM-JJ) : `parExercice`, `[{ slug, groupes }]`. `aide` : la plus petite aide en kilos de la première et de la dernière séance aidée à la
  // machine (un élastique n'a pas de kilos sûrs, une autre machine ne se compare pas) ; `seances` : les séances différentes qui portent un exercice du chemin.
  function suivi(parExercice, le) {
    var vues = {}, aides = [];
    liste(parExercice).forEach(function (x) {
      liste(x.groupes).forEach(function (g) {
        if (racine.THMoteur.jourCivil(g.seance.debut) < le || !deTravail(g).length) return;
        vues[g.seance.id] = true;
        var kg = x.slug === AIDES[0] ? deTravail(g).filter(function (s) { return !Modele().estAutreMachine(s); }).map(function (s) { return Number(s.charge_kg); }).filter(function (k) { return k < 0; }) : [];
        if (kg.length) aides.push({ debut: String(g.seance.debut), kg: Math.min.apply(null, kg.map(Math.abs)) });
      });
    });
    aides.sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
    return { seances: Object.keys(vues).length, aide: aides.length ? { debut: aides[0].kg, fin: aides[aides.length - 1].kg } : null };
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  var PHRASE_DU_FAIT = { un: 'Tu sais faire une traction. Tu veux en enchaîner plusieurs\u00a0?', plusieurs: 'Tu enchaînes %n tractions. Tu veux aller plus loin\u00a0?' };
  function faitDeLaCarte(n) { return n === 1 ? PHRASE_DU_FAIT.un : PHRASE_DU_FAIT.plusieurs.replace('%n', String(n)); }
  function faitDesDescentes(essai) {
    return 'Ton essai de ' + essai.vise + (essai.vise > 1 ? ' d’affilée' : '') + (essai.faites ? '\u00a0: ' + essai.faites + ' pour l’instant' : '\u00a0: pas encore') +
      '. Le coach te propose d’ajouter des descentes lentes, une fois par semaine.';
  }
  // LE POINT DES 8 SEMAINES, un fait par priorité. `c` (tractions) : `{ n, avant, depuisLePoint, aide: { debut, fin } | null }`, `avant` = le nombre au départ, ou au dernier point.
  function pointDesTractions(c, semaines) {
    var quand = c.depuisLePoint ? 'au dernier point' : 'au départ', n = c.n || 0, a = c.avant || 0, nb = '\u00a0';
    var fait = n === 0 ? 'pas encore une sans aide' : a === 0 && n === 1 ? 'la première est faite' : 'tu en fais ' + n + (n > 1 ? ' d’affilée' : '') +
      (n === a ? ', comme ' + quand : a === 0 ? ', et aucune ' + quand : ', contre ' + a + ' ' + quand);
    var aide = n <= a && c.aide && c.aide.fin < c.aide.debut ? ' L’aide est passée de ' + Modele().kgTexte(c.aide.debut) + ' à ' + Modele().kgTexte(c.aide.fin) + '.' : '';
    if (n >= FIN) return 'Tu fais ' + n + ' tractions d’affilée' + (a && a < n ? ', contre ' + a + ' ' + quand : '') + '. C’est le bout de ce chemin' + nb + ': elles avancent maintenant comme tes autres exercices.';
    return semaines + ' semaines sur tes tractions' + nb + ': ' + fait + '.' + aide;
  }
  // `c` (un muscle) : `{ nom, compte: « 2 exercices sur 3 avancent » ou null, series, avant }`.
  function pointDuMuscle(c, semaines) {
    var series = c.series + ' séries par semaine' + (c.avant !== c.series ? ', contre ' + c.avant + ' avant' : '');
    return semaines + ' semaines avec ' + c.nom + ' en priorité\u00a0: ' + (c.compte ? c.compte.charAt(0).toLowerCase() + c.compte.slice(1) + ', avec ' : '') + series + '.';
  }
  // Les reps de son passage le plus lourd dans ces séances, ou `null`.
  function repsLourdes(routines, barre) {
    var reps = [];
    liste(routines).forEach(function (r) { liste(r.exercices).forEach(function (e) { if (e.exercise_slug === barre) deTravail(e).forEach(function (s) { if (s.reps > 0) reps.push(s.reps); }); }); });
    return reps.length ? Math.min.apply(null, reps) : null;
  }
  // `c` (une barre) : `{ nom, etat, valeur, seche }`, ce que `Point` lit d'elle (`etat` null : pas assez de séances pour comparer). Pas montée : le coach conseille de retirer ce qu'il avait
  // ajouté, sans dire que ces séries n'ont servi à rien (huit semaines ne le prouvent pas).
  function pointDeLaBarre(c, semaines) {
    var tete = semaines + ' semaines avec ton ' + c.nom + ' en priorité\u00a0: ';
    if (!c.etat) return tete + 'pas assez de séries lourdes pour comparer.';
    if (c.seche && c.etat === 'egal') return tete + 'ta série lourde tient, ' + c.valeur + '. En sèche, c’est le but.';
    return tete + (c.etat === 'avance' ? 'ta série lourde a monté, ' + c.valeur + '.' : 'ta série lourde n’a pas encore monté, ' + c.valeur + '. Je te conseille de retirer les séries en plus et de garder le reste.');
  }
  // Ce que la feuille d'une barre ajoute : ce qui ne bouge pas, et quand on regarde. `autres` : les autres gros mouvements des séances. Aucun kilo promis.
  function phraseDeLaBarre(nom, autres, semaines) {
    var siens = liste(autres).map(function (n, i) { return (i ? 'ton ' : 'Ton ') + n; });
    return (siens.length ? Modele().enumerer(siens) + (siens.length > 1 ? ' gardent toutes leurs séries. ' : ' garde toutes ses séries. ') : '') + 'Dans ' + semaines + ' semaines, je regarde avec toi si ton ' + nom + ' a monté.';
  }
  // LE CHOIX GARDÉ, SES SÉANCES PLUS TARD : `{ non: dossier, attend: 'seche' | 'seance' }`. La raison finie, l'accueil montre ce qu'on peut ajouter, une fois.
  function enAttente(cartes, priorites, finies) {
    var c = possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES] ? cartes[CARTE_MUSCLES] : {};
    return liste(priorites).filter(function (z) { return !!c[z] && liste(finies).indexOf(c[z].attend) >= 0; });
  }
  // Répondu : un muscle ou une barre redevient un choix sans effet ; les tractions, dont l'état vit dans leur propre réponse, sortent d'ici.
  function sansAttente(cartes, cles) {
    if (!possede(cartes, CARTE_MUSCLES)) return cartes;
    var etat = Object.assign({}, cartes[CARTE_MUSCLES]), sortie = Object.assign({}, cartes);
    liste(cles).forEach(function (z) { if (z === TRACTIONS) delete etat[z]; else etat[z] = { non: etat[z].non }; });
    sortie[CARTE_MUSCLES] = etat;
    return sortie;
  }
  function faitDeLAttente(noms, seche) {
    return (seche ? 'Ta sèche est finie. ' : 'Ta séance est finie. ') + 'Tu avais choisi ' + Modele().enumerer(noms) + ' en priorité\u00a0: tu veux voir tes séances avec\u00a0?';
  }
  // Le bouton qui garde tout comme c'est.
  function continuer(n) { var e = prochaineEtape(n); return e === null ? 'Garder ces séances' : e === 1 ? 'Continuer' : 'Continuer vers ' + e; }
  var MANQUES = {
    barre: 'Il faut une barre de traction. Tu peux dire que tu en as une dans Profil, «\u00a0Matériel\u00a0».',
    aide: 'Il faut une machine à tractions assistées ou un élastique pour commencer.',
    lestees: 'Tu fais déjà des tractions lestées\u00a0: elles avancent comme tes autres exercices.',
    seances: 'Il faut d’abord une séance du haut du corps dans ton programme.',
    fini: 'Tu peux déjà en enchaîner environ six\u00a0: tes tractions avancent comme tes autres exercices.'
  };
  // Ce que la feuille dit du temps : `avant` et `apres`, la plus longue séance touchée, en minutes ; `declaree`, la durée que la personne a donnée (ou `null`).
  function phraseDuTemps(c) {
    var M = Modele(), plus = Math.round(c.apres - c.avant);
    var tete = c.nombre === 1 ? 'Une séance change.' : c.nombre === 2 ? 'Deux séances changent.' : c.nombre + ' séances changent.';
    if (c.fois === 1) tete += ' Une seule fois par semaine\u00a0: le coach n’a pas trouvé de deuxième séance du haut.';
    var temps = plus >= 1 ? ' Compte environ ' + M.dureeEnMinutes(plus) + ' de plus.' : plus <= -1 ? ' Compte environ ' + M.dureeEnMinutes(-plus) + ' de moins.' : '';
    if (c.coupees) temps += ' Le coach enlève aussi des séries courtes pour gagner du temps.';
    if (c.declaree && c.apres > c.declaree + 0.5) temps += ' La plus longue ferait environ ' + M.dureeEnMinutes(Math.round(c.apres)) + ', pour ' + M.dureeEnMinutes(c.declaree) + ' prévues.';
    else if (c.declaree) temps += ' Tu restes dans tes ' + M.dureeEnMinutes(c.declaree) + '.';
    return tete + temps;
  }
  var MANQUES_DU_MUSCLE = {
    seche: 'en sèche, je garde tes séries et je n’en ajoute pas. Quand ta sèche est finie, je te montre ce que je peux ajouter.',
    plein: 'ta semaine en compte déjà beaucoup, je n’ajoute pas de série.',
    materiel: 'je n’ai pas trouvé d’exercice à ajouter avec ton matériel.',
    complet: 'tes séances sont déjà pleines, je n’ajoute rien.',
    equilibre: 'je n’ajoute rien, le reste de ta semaine n’aurait plus tenu.',
    but: 'avec ton but, je mets en priorité le muscle, pas la barre.',
    debutant: 'au début, tes barres montent déjà à chaque séance, je garde ton choix sans ajouter de série.',
    absente: 'aucune de tes séances n’en contient. Mets-le d’abord dans une séance.',
    // Une figure.
    demande: 'je te demande juste après où tu en es.',
    barre: 'il faut une barre de traction. Tu peux dire que tu en as une dans Profil, «\u00a0Matériel\u00a0».',
    aide: 'il faut une machine à tractions assistées ou un élastique pour commencer.',
    seances: 'il faut d’abord une séance du haut du corps dans ton programme.',
    figure: 'je n’ai pas trouvé d’étape à te proposer.'
  };
  // `manques` : `[{ nom, cause }]`.
  function phraseDesManques(manques) {
    return liste(manques).map(function (m) { return m.nom + '\u00a0: ' + MANQUES_DU_MUSCLE[m.cause]; }).join(' ');
  }
  function ligneDuProgramme(n) {
    var e = prochaineEtape(n);
    return e === null ? '6 d’affilée, c’est fait' : e === 1 ? 'vers ta première' : 'vers ' + e + ' d’affilée';
  }
  // Les étapes de la page : `{ titre, sous, etat: 'faite' | 'ici' | 'apres' }`.
  function etapes(n) {
    var ici = prochaineEtape(n);
    return ETAPES.map(function (e) {
      var fait = (n || 0) >= e;
      return { titre: e === 1 ? '1 traction' : e + ' d’affilée', etat: fait ? 'faite' : e === ici ? 'ici' : 'apres',
               sous: fait ? 'Fait' : e === ici ? 'Tu y travailles' : e === FIN ? 'Ensuite, un exercice comme les autres' : 'Ensuite' };
    });
  }

  var api = {
    CARTE: CARTE, CARTE_MUSCLES: CARTE_MUSCLES, MUSCLE: MUSCLE, TRACTIONS: TRACTIONS, NEGATIVE: NEGATIVE, AIDES: AIDES, FIN: FIN, REPOS_S: REPOS_S, MANQUES: MANQUES,
    meilleur: meilleur, tient: tient, lestees: lestees, vuEnSeance: vuEnSeance, prochaineEtape: prochaineEtape, repsDuJour: repsDuJour, recette: recette,
    changements: changements, muscles: muscles, ligneNeuve: ligneNeuve, autant: autant, touche: touche, enTete: enTete, seancesDuChemin: seancesDuChemin, tenirLaDuree: tenirLaDuree, couperUneSerie: couperUneSerie, enleverUneSerie: enleverUneSerie, journalDuProgramme: journalDuProgramme,
    prochainEssai: prochainEssai, essaiOuvert: essaiOuvert, essaiRate: essaiRate, descentes: descentes, faitDesDescentes: faitDesDescentes, joursDuChemin: joursDuChemin,
    pointDesTractions: pointDesTractions, pointDuMuscle: pointDuMuscle, pointDeLaBarre: pointDeLaBarre, phraseDeLaBarre: phraseDeLaBarre, repsLourdes: repsLourdes, enAttente: enAttente, sansAttente: sansAttente, faitDeLAttente: faitDeLAttente, continuer: continuer, essaiDeLaSeance: essaiDeLaSeance, carteDeLEssai: carteDeLEssai, avecLEssai: avecLEssai,
    musclesEnCours: musclesEnCours, musclesSansEffet: musclesSansEffet, fois: fois, seriesDuMuscle: seriesDuMuscle, phraseDesManques: phraseDesManques, comparer: comparer, reponse: reponse, enCours: enCours, sansLesSeances: sansLesSeances, reprendre: reprendre, suivi: suivi,
    faitDeLaCarte: faitDeLaCarte, phraseDuTemps: phraseDuTemps, ligneDuProgramme: ligneDuProgramme, etapes: etapes
  };
  racine.THPriorite = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
