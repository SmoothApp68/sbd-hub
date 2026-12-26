// « TA PRIORITÉ » (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite.md).
//
// Module PUR : ce qu'une priorité change dans les séances de la personne, comment on le défait, où elle en est, et les mots. Aujourd'hui : les tractions et les muscles.
// L'app lui donne les routines en service et des faits ; elle montre l'avant / après et écrit (`ecrireDesRoutines`). Rien n'est écrit ici.
//   · `changements(routines, faits)` : ce que « oui » change, séance par séance (`{ seances: [{ routine_id, voulues, op }], fois, manque }`) ;
//   · `retour(routine, op)` : l'inverse, sur la routine d'AUJOURD'HUI ; ce que la personne a changé depuis reste ;
//   · `muscles(routines, etat, voulu, faits)` : les muscles en priorité, ajoutés et retirés d'un même geste ;
//   · `comparer(avant, apres)` : les lignes de l'avant / après, la même lecture pour « Changer » et pour « Arrêter ».
// Voix : « tu » est la personne, « le coach » le coach.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Routines() { return racine.THRoutines; }
  function Semaine() { return racine.THSemaine; }

  var TRACTIONS = 'tractions', NEGATIVE = 'traction_negative';
  var AIDES = ['traction_assistee', 'tractions_elastique'];   // la machine d'abord : son aide se règle en kilos
  var CARTE = 'ta_priorite', CARTE_MUSCLES = 'ta_priorite_muscles';
  // LES AUTRES JOURNAUX (26/12/2026) : tout ce qui change les séances d'un « oui » et se défait d'un « Arrêter » écrit ses `ops` sous sa carte, dans la même forme que les tractions. Une
  // carte de plus s'ajoute ICI, et tous les lecteurs la suivent : l'ordre des « oui », le décalage quand une autre s'arrête, la sortie d'une séance réécrite.
  var AUTRES_JOURNAUX = ['autre_sport'];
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
  function repsDuJour(n, series, reprise) {
    if (!(n >= 1) || n >= FIN) return null;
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
    if ((f.n || 0) >= FIN) return { manque: 'fini' };
    var aide = AIDES.filter(f.possible)[0] || null, protegee = f.protegee === true;
    var descentes = !protegee && f.plus65 !== true && f.possible(NEGATIVE);
    if (!aide && protegee) return { manque: 'aide' };
    return { entieres: !protegee && f.n >= 1 ? repsDuJour(f.n, SERIES, false) : null, aide: aide,
             descentes: descentes && !(f.n >= 1) || (descentes && !aide) };
  }

  // ── Ce que ça change dans les séances ────────────────────────────────────
  function tireALaVerticale(slug, cat) { return slug === NEGATIVE || slug === TRACTIONS || Modele().freresDe(cat, TRACTIONS).indexOf(slug) >= 0; }
  function touche(slug, cat, zones) {
    var prim = liste((cat[slug] || {}).muscles_primaires);
    return Semaine().ZONES.some(function (z) { return zones.indexOf(z.cle) >= 0 && z.muscles.some(function (m) { return prim.indexOf(m) >= 0; }); });
  }
  function uneDe(rt, test) { return liste(rt.exercices).some(function (e) { return !!e && test(e.exercise_slug); }); }
  // Deux séances, le plus loin possible l'une de l'autre dans la semaine : d'abord celles qui tirent à la verticale ; s'il n'y en a qu'une, une autre séance du haut.
  function seancesDuChemin(routines, cat) {
    var n = routines.length;
    var tirent = routines.map(function (rt, i) { return uneDe(rt, function (s) { return tireALaVerticale(s, cat); }) ? i : -1; }).filter(function (i) { return i >= 0; });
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
  // Une ligne telle qu'on la rendra : sans identifiant (la base en donne un neuf), sans champ vide (l'état reste petit).
  function sansVide(o) {
    var out = {};
    Object.keys(o).forEach(function (c) { if (c !== 'id' && c !== 'routine_id' && c !== 'rang' && c !== 'series' && c !== 'routine_sets' && o[c] !== null && o[c] !== undefined) out[c] = o[c]; });
    return out;
  }
  function garder(e) { return Object.assign(sansVide(e), { series: liste(e.series).map(sansVide) }); }
  function rendreLaSerie(s) { return Object.assign(Routines().enSaisie({ type_serie: s.type_serie }), s); }
  function rendre(g) {
    return Object.assign({ repos_cible_s: null, groupe_superset: null, note: null, zone: null }, g, { groupe_superset: null,
      series: g.series.map(rendreLaSerie) });
  }

  // Une ligne sort de la séance (`ex`, changé sur place) et se garde dans `op.avant`, avec sa place et ses supersets.
  function retirerUneLigne(ex, i, op) {
    var l = Routines().liens(ex), lie = [i > 0 && !!l[i - 1], !!l[i]], a = { e: garder(ex[i]), apres: i > 0 ? ex[i - 1].exercise_slug : null };
    var n = ex.filter(function (x) { return x.exercise_slug === ex[i].exercise_slug; }).length - 1;
    if (n) a.n = n;
    if (lie[0] || lie[1]) { a.liens = lie; a.suivi = lie[1] ? ex[i + 1].exercise_slug : null; }
    op.avant.push(a);
    return ex.splice(i, 1)[0];
  }
  function nouvelOp(routineId, rang) { return { r: routineId, o: rang || 0, plus: [], avant: [], reps: [], moins: [] }; }
  // Les séries de travail d'un exercice passent à `cible` reps, jamais plus qu'avant ; les séries plus légères qui suivent restent. Une ligne qui porte sa zone en change aussi : elle
  // passe avant les reps (`Moteur.zoneRetenue`). `op.reps` : `[{ s, a: les nouvelles reps, avant: [celles de chaque série, `null` si elle n'a pas bougé], z: la zone d'avant, za: la nouvelle }]`.
  function visees(e) { return liste(e.series).map(function (s) { return Modele().estTravailHorsRecul(s) && s.reps > 0 ? s.reps : null; }); }
  function baisserLesReps(e, cible, op) {
    var avant = visees(e).map(function (r) { return r !== null && r > cible ? r : null; });
    if (!avant.some(function (r) { return r !== null; })) return e;
    var x = { s: e.exercise_slug, a: cible, avant: avant }, z = e.zone ? racine.THMoteur.zoneDe(cible) : null, neuve = Object.assign({}, e, { series: e.series.map(function (s, i) { return avant[i] === null ? s : Object.assign({}, s, { reps: cible }); }) });
    if (z && z.cle !== e.zone) { x.z = e.zone; x.za = z.cle; neuve.zone = z.cle; }
    op.reps.push(x);
    return neuve;
  }
  // L'inverse, sur la ligne d'aujourd'hui : une série encore à ces reps retrouve les siennes (une série ajoutée depuis, celles de la dernière) ; ce que la personne a changé reste.
  function rendreLesReps(e, x) {
    var derniere = x.avant.filter(function (r) { return r !== null; }).pop(), change = false;
    var series = liste(e.series).map(function (s, i) {
      var r = i < x.avant.length ? x.avant[i] : derniere;
      if (r === null || !Modele().estTravailHorsRecul(s) || s.reps !== x.a) return s;
      change = true;
      return Object.assign({}, s, { reps: r });
    });
    if (!change) return e;
    return Object.assign({}, e, { series: series }, x.za && e.zone === x.za ? { zone: x.z } : {});
  }

  // UNE séance : `principale` porte aussi l'aide quand elle n'avait aucun tirage vertical ; `derniere`, les descentes. Rend `{ voulues, op }`.
  // `op` : `{ r, plus: [slugs posés], avant: [{ e: la ligne d'avant, apres: le slug qu'elle suivait, n: ses jumelles restées, liens: [au précédent, au suivant], suivi: le slug
  // d'après }], moins: [{ s, de, a, series: [{ i: son rang, e: la série enlevée }] }] }`. `separes` : les exercices qui étaient enchaînés aux tractions et ne le sont plus.
  function poserDans(rt, rec, principale, derniere, f) {
    var cat = f.catalogue, ex = liste(rt.exercices).map(function (e) { return Object.assign({}, e, { series: liste(e.series).slice() }); });
    var op = { r: rt.id, o: f.rang || 0, plus: [], avant: [], moins: [] }, separes = [];
    var retirer = function (i) { return retirerUneLigne(ex, i, op); };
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
        ex.splice(iV, 0, Object.assign(ligneNeuve(rec.aide, autant(Math.max(SERIES, deTravail(v).length), REPS_AIDE), v.repos_cible_s, cat[rec.aide]), { groupe_superset: v.groupe_superset }));   // l'aide garde le superset de l'exercice qu'elle remplace
        op.plus.push(rec.aide);
      } else if (rec.aide && (principale || avantT !== null || !rec.entieres)) {
        aPoser.push(ligneNeuve(rec.aide, autant(Math.max(SERIES, avantT || 0), REPS_AIDE), null, cat[rec.aide]));
      }
    }
    if (rec.descentes && (derniere || !rec.aide) && indexDe(ex, NEGATIVE) < 0) aPoser.push(ligneNeuve(NEGATIVE, autant(DESCENTES.series, DESCENTES.reps), null, cat[NEGATIVE]));
    if (rec.entieres) aPoser.unshift(ligneNeuve(TRACTIONS, rec.entieres, REPOS_S));
    // En premier ; en but Force ou Force et muscle, juste après la barre lourde qui ouvre la séance. Un échauffement écrit en tête reste devant.
    var debut = 0;
    while (debut < ex.length && !(cat[ex[debut].exercise_slug] && Semaine().porteDuVolume(cat[ex[debut].exercise_slug]))) debut++;
    if (debut >= ex.length) debut = 0;
    if (f.barreDevant === true && ex[debut] && (cat[ex[debut].exercise_slug] || {}).equipement === 'barre') debut++;
    // Jamais au milieu d'un superset.
    var liens = Routines().liens(ex);
    while (debut > 0 && debut < ex.length && liens[debut - 1]) debut++;
    // Sans traction entière, l'aide se pose à la place des tractions d'avant, sinon en tête elle aussi.
    aPoser.forEach(function (l) { op.plus.push(l.exercise_slug); });
    ex.splice.apply(ex, [rec.entieres || placeT === null ? debut : placeT, 0].concat(aPoser));
    return { voulues: Routines().renumeroter(ex), op: op, separes: separes };
  }

  // La séance déborde du temps de la personne : des séries courtes en moins (isolations), une par une, là où la semaine en souffre le moins ; jamais sous deux séries, jamais
  // un muscle sous le repère bas, jamais sa priorité ni le dos. `f.dureeDe(exercices)` en secondes, `f.limiteS` ou `null`.
  function tenirLaDuree(seances, routines, f) {
    if (!(f.limiteS > 0) || typeof f.dureeDe !== 'function') return;
    var semaine = routines.map(function (rt) {
      var s = seances.filter(function (x) { return x.routine_id === rt.id; })[0];
      return { exercices: liste(s ? s.voulues : rt.exercices).map(function (e) { return { exercise_slug: e.exercise_slug, series: deTravail(e).length }; }) };
    });
    var exemptes = racine.THGenerateur.exemptsDesPriorites(Object.keys(f.catalogue), f.priorites, f.catalogue).concat(AIDES, [TRACTIONS, NEGATIVE]);
    seances.forEach(function (s) {
      var rt = routines.filter(function (r) { return r.id === s.routine_id; })[0], rang = routines.indexOf(rt);
      // Une séance qui débordait déjà ne se répare pas ici : elle ne doit pas grandir.
      var limite = Math.max(f.limiteS, f.dureeDe(rt.exercices)), enlevees = {};
      var degat = racine.THCibles.degatDeLaCoupe(semaine, f.catalogue, exemptes);
      for (var tour = 0; tour < 12 && f.dureeDe(s.voulues) > limite; tour++) {
        var choix = null;
        semaine[rang].exercices.forEach(function (l, i) {
          var fiche = f.catalogue[l.exercise_slug] || {};
          var courte = racine.THMoteur.estIsolation({ prim: liste(fiche.muscles_primaires), sec: liste(fiche.muscles_secondaires), stab: liste(fiche.muscles_stabilisateurs) });
          if (!courte || touche(l.exercise_slug, f.catalogue, ['dos']) || l.series <= SERIES_COURTES_MIN || degat(l, l.series - 1) !== 0) return;
          if (choix === null || l.series >= semaine[rang].exercices[choix].series) choix = i;
        });
        if (choix === null) return;
        var ici = semaine[rang].exercices[choix], ligne = s.voulues[choix];
        var reduite = Routines().retraitDeSeries({ exercices: [ligne] }, [{ exercise_slug: ici.exercise_slug, de: ici.series, a: ici.series - 1 }]);
        if (!reduite) return;
        // La série enlevée se garde telle quelle, avec son rang : « Arrêter » rend 12, 10, 8, 6 et non 12, 10, 8, 8.
        var i = ligne.series.findIndex(function (x) { return reduite[0].series.indexOf(x) < 0; });
        var moins = enlevees[choix];
        if (!moins) { moins = enlevees[choix] = { s: ici.exercise_slug, de: ici.series, a: ici.series, series: [] }; s.op.moins.push(moins); }
        ici.series -= 1; moins.a = ici.series; moins.series.push({ i: i, e: sansVide(ligne.series[i]) });
        s.voulues = s.voulues.map(function (e, k) { return k === choix ? reduite[0] : e; });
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

  // ── « Arrêter » ──────────────────────────────────────────────────────────
  // Ce que `op` a changé aux COMPTES de séries, dans l'ordre où il l'a fait : `monte` (la série de plus d'un muscle), puis `moins` (la durée). `{ s, de, a }`.
  function comptes(op) { return liste(op.monte).concat(liste(op.moins)); }
  // L'inverse de `op` sur la routine d'aujourd'hui : ce que le chemin a posé part, ce qu'il avait pris revient à sa place, une série ajoutée part, une série retirée revient, si
  // personne n'a touché ce compte depuis. Le reste de la routine ne bouge pas. `null` : il n'y a rien à rendre.
  // `suivants` : les changements d'une AUTRE priorité posés après celui-ci et qui restent. Ils disent le compte attendu, et se décalent (écrits sur place : une copie, `defaire`).
  function retour(routine, op, suivants) {
    if (!routine || !op) return null;
    var ex = liste(routine.exercices).slice(), apres = liste(suivants);
    var gardees = [].concat.apply([], apres.map(function (o) { return liste(o.avant); }));   // les lignes qu'une priorité suivante a prises, et qu'elle rendra
    liste(op.plus).forEach(function (s) {   // UNE ligne posée, une ligne reprise : une jumelle de la personne reste
      var i = indexDe(ex, s);
      if (i >= 0) ex.splice(i, 1);
      else apres.forEach(function (o) { o.avant = liste(o.avant).filter(function (a) { return a.e.exercise_slug !== s; }); });
    });
    liste(op.avant).slice().reverse().forEach(function (a) {
      // Une priorité posée après avait remis cet exercice : la ligne d'avant reprend sa place, et l'autre n'a plus rien à retirer (sinon la ligne se perdrait à son arrêt).
      var remise = a && a.e ? apres.filter(function (o) { return liste(o.plus).indexOf(a.e.exercise_slug) >= 0; })[0] : null, ou = remise ? indexDe(ex, a.e.exercise_slug) : -1;
      if (ou >= 0) { ex.splice(ou, 1); remise.plus = remise.plus.filter(function (s) { return s !== a.e.exercise_slug; }); }
      if (!a || !a.e || ex.filter(function (e) { return e.exercise_slug === a.e.exercise_slug; }).length > (a.n || 0)) return;
      var i = a.apres === null ? -1 : indexDe(ex, a.apres);
      var ici = a.apres !== null && i < 0 ? ex.length : i + 1, l = Routines().liens(ex);
      ex.splice(ici, 0, rendre(a.e));
      // Ses supersets reviennent avec elle, si ses voisins sont encore là.
      var avantLui = i >= 0 && !!a.liens && a.liens[0], apresLui = !!a.liens && a.liens[1] && !!ex[ici + 1] && ex[ici + 1].exercise_slug === a.suivi;
      if (ici > 0) l.splice(ici - 1, 1, avantLui, apresLui); else l.unshift(apresLui);
      ex = Routines().appliquerLiens(ex, l);
    });
    ex = Routines().renumeroter(ex);
    comptes(op).reverse().forEach(function (m) {
      var plusTard = [].concat.apply([], apres.map(comptes)).filter(function (x) { return x.s === m.s; });
      var attendu = plusTard.length ? plusTard[plusTard.length - 1].a : m.a;
      var i = ex.findIndex(function (e) { return e.exercise_slug === m.s && deTravail(e).length === attendu; });
      if (i >= 0) ex[i] = defaireUnCompte(ex[i], m, rendreLaSerie);
      else {   // la ligne est chez un changement suivant : elle est défaite là-bas, telle qu'il la rendra
        var g = gardees.filter(function (x) { return x.e.exercise_slug === m.s && deTravail(x.e).length === attendu; })[0];
        if (!g) return;
        g.e = defaireUnCompte(g.e, m, function (x) { return x; });
      }
      plusTard.forEach(function (x) { x.de += m.de - m.a; x.a += m.de - m.a; });
    });
    liste(op.reps).forEach(function (x) {
      var i = ex.findIndex(function (e) { return e.exercise_slug === x.s && rendreLesReps(e, x) !== e; });   // une ligne changée, une ligne rendue
      if (i >= 0) ex[i] = rendreLesReps(ex[i], x);
      gardees.forEach(function (g) { if (g.e.exercise_slug === x.s) g.e = garder(rendreLesReps(g.e, x)); });
    });
    return Routines().signatureDesExercices(ex) === Routines().signatureDesExercices(routine.exercices) ? null : ex;
  }
  // Un compte de séries revient à ce qu'il était : les séries ajoutées partent, les séries retirées reviennent à leur place. `poser` : la forme d'une série rendue (en service, ou gardée au journal).
  function defaireUnCompte(e, m, poser) {
    if (m.a > m.de) return sansLesDernieres(e, m.a - m.de);
    var series = liste(e.series).slice();
    liste(m.series).slice().reverse().forEach(function (x) { series.splice(Math.min(x.i, series.length), 0, poser(x.e)); });
    return Object.assign({}, e, { series: series });
  }
  function sansLesDernieres(e, n) {
    var a = deTravail(e).length, r = a > n ? Routines().retraitDeSeries({ exercices: [e] }, [{ exercise_slug: e.exercise_slug, de: a, a: a - n }]) : null;
    return r ? Object.assign({}, e, { series: r[0].series }) : e;
  }
  function numero(op) { return op.o || 0; }   // l'ordre des « oui », toutes priorités confondues ; un journal d'avant les muscles n'en a pas : il est le premier
  // Une priorité entière se défait : `{ routines, autres }`. `autres` : les changements des autres priorités, décalés quand un compte de séries a bougé sous eux.
  // Le journal peut porter deux étapes d'une même séance (l'aide d'abord, les tractions après la première réussie) : la dernière se défait en premier.
  function defaire(routines, ops, autres) {
    var gardes = Modele().copieProfonde(liste(autres)), ordre = gardes.slice().sort(function (x, y) { return numero(x) - numero(y); });
    var rts = liste(routines).slice();
    liste(ops).slice().sort(function (x, y) { return numero(x) - numero(y); }).reverse().forEach(function (op) {
      var i = rts.findIndex(function (r) { return r.id === op.r; });
      if (i < 0) return;
      var v = retour(rts[i], op, ordre.filter(function (o) { return o.r === op.r && numero(o) > numero(op); }));
      if (v) rts[i] = Object.assign({}, rts[i], { exercices: v });
    });
    return { routines: rts, autres: gardes };
  }
  // Les séances qui ne sont plus les mêmes : `[{ routine_id, voulues }]`, la forme de `changements`.
  function changees(avant, apres) {
    return liste(avant).map(function (r) { return { r: r, n: liste(apres).filter(function (x) { return x.id === r.id; })[0] }; }).filter(function (x) {
      return !!x.n && Routines().signatureDesExercices(x.n.exercices) !== Routines().signatureDesExercices(x.r.exercices);
    }).map(function (x) { return { routine_id: x.r.id, voulues: x.n.exercices }; });
  }
  function retours(routines, ops) { return changees(routines, defaire(routines, ops, []).routines); }

  // ── Les muscles ──────────────────────────────────────────────────────────
  // Deux séries de plus par semaine pour ce muscle : la règle et le choix des exercices sont ceux de la création de programme (`Cibles.servirLesPriorites`), lus sur les séances
  // d'aujourd'hui. `f` : ce que lit `changements`, plus `entree` (`entreeDuProgramme`). Les exercices du chemin des tractions gardent la dose du chemin (`dosees`).
  // Rend `{ manque }`, ou `{ manque: null, seances: [{ routine_id, voulues, op }] }`.
  function servirUnMuscle(routines, zone, f, rang) {
    var cat = f.catalogue, G = racine.THGenerateur;
    var lignes = routines.map(function (rt, r) {
      return { r: r, exercices: liste(rt.exercices).map(function (e, i) {
        var travail = deTravail(e), grosses = travail.filter(function (s) { return Modele().estTravailHorsRecul(s); }).length, lourde = G.estBarreLourde(e.exercise_slug, cat);
        return { exercise_slug: e.exercise_slug, series: grosses, reculs: travail.length - grosses, i: i, role: lourde ? 'P' : 'S', lourd: lourde, motif: G.MOTIFS.charniere.indexOf(e.exercise_slug) >= 0 ? 'charniere' : null,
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
  // Des muscles entrent, d'autres sortent, d'un même geste. `etat` : `cartes_semaine.ta_priorite_muscles`, `{ dos: { le, n, ops } }` ou `{ dos: { non: dossier } }` (choisi,
  // séances laissées telles quelles) ; `voulu` : `{ retirer: [zones], ajouter: [zones] }`. `f` porte aussi `tractions` (le journal du chemin en service), `programme` (les
  // identifiants des séances du programme : un ajout n'en touche pas d'autre), `jour`. Rend `{ routines, etat, tractions, servis: [zones], manques: [{ zone, cause }] }`, sans toucher à ce qu'on lui donne.
  function muscles(routines, etat, voulu, f) {
    var rts = liste(routines).slice(), E = Modele().copieProfonde(etat || {}), T = Modele().copieProfonde(liste(f.tractions)), servis = [], manques = [];
    liste(voulu.retirer).forEach(function (z) {
      var ops = liste((E[z] || {}).ops), restent = Object.keys(E).filter(function (c) { return c !== z && liste(E[c].ops).length; });
      delete E[z];
      if (!ops.length) return;
      var d = defaire(rts, ops, [].concat.apply(T, restent.map(function (c) { return E[c].ops; }))), k = T.length;
      rts = d.routines;
      T = d.autres.slice(0, k);
      restent.forEach(function (c) { E[c].ops = d.autres.slice(k, k + E[c].ops.length); k += E[c].ops.length; });
    });
    liste(voulu.ajouter).forEach(function (z) {
      var siennes = rts.filter(function (r) { return liste(f.programme).indexOf(r.id) >= 0; });
      var s = servirUnMuscle(siennes, z, f, rangSuivant(T, E));
      if (s.manque) { manques.push({ zone: z, cause: s.manque }); return; }
      servis.push(z);
      E[z] = { le: f.jour, n: seriesDuMuscle(siennes, z, f.catalogue), ops: s.seances.map(function (x) { return x.op; }) };
      rts = rts.map(function (r) { var v = s.seances.filter(function (x) { return x.routine_id === r.id; })[0]; return v ? Object.assign({}, r, { exercices: v.voulues }) : r; });
    });
    return { routines: rts, etat: E, tractions: T, servis: servis, manques: manques };
  }
  // Le journal d'un programme que le coach vient de créer : la construction a déjà servi les muscles (`Cibles.servirLesPriorites`, la marque `pour` de chaque ligne), rien ne s'ajoute.
  // `seances` : `[{ id, lignes: les lignes de l'aperçu, exercices: ceux de la routine écrite }]`. Une série que la suite de la construction ou la personne a retirée n'y est plus.
  // Rend `{ zone: { le, n, ops } }`, sans les muscles qui n'ont rien reçu.
  function journalDuProgramme(seances, zones, f) {
    // L'ordre où la construction les sert (`Cibles.servirLesPriorites`), jamais celui du profil : une place neuve est au premier servi.
    var etat = {}, servies = Semaine().ZONES.map(function (z) { return z.cle; }).filter(function (z) { return liste(zones).indexOf(z) >= 0; });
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
  // Les journaux en service hors de « Ta priorité », joints au chemin des tractions pour tout geste qui change les séances (`f.tractions`, `defaire`, `rangSuivant`) :
  // `{ ops, separer(ops décalés) → { tractions, autres: { carte: ops } } }`, l'ordre fait foi.
  function joindre(tractions, cartes) {
    var parts = [{ carte: null, ops: liste(tractions) }].concat(AUTRES_JOURNAUX.map(function (c) { return { carte: c, ops: opsDe(cartes, c) }; }));
    return {
      ops: [].concat.apply([], parts.map(function (p) { return p.ops; })),
      separer: function (ops) {
        var k = 0, sortie = { tractions: [], autres: {} };
        parts.forEach(function (p) {
          var siens = ops.slice(k, k + p.ops.length);
          k += p.ops.length;
          if (p.carte === null) sortie.tractions = siens; else if (p.ops.length) sortie.autres[p.carte] = siens;
        });
        return sortie;
      }
    };
  }
  function opsDe(cartes, carte) { return possede(cartes, carte) && cartes[carte] ? liste(cartes[carte].ops) : []; }
  // `cartes` avec ces journaux (`separer(…).autres`) à la place des leurs.
  function avecLesJournaux(cartes, autres) {
    var sortie = Object.assign({}, cartes);
    Object.keys(autres).forEach(function (c) { sortie[c] = Object.assign({}, sortie[c], { ops: autres[c] }); });
    return sortie;
  }
  // ARRÊTER UN JOURNAL DE PLUS : ses changements sont rendus, ceux des autres (tractions, muscles, autres journaux) restent, à leur nouvelle place.
  // Rend `{ seances: [{ routine_id, voulues }], cartes }`, `cartes` avec ce journal vide ; l'appelant y pose sa réponse.
  function rendreLeJournal(routines, cartes, carte) {
    var sortie = Object.assign({}, cartes), tous = [], poses = [];
    var suivre = function (ops, poser) { poses.push({ de: tous.length, n: ops.length, poser: poser }); tous = tous.concat(ops); };
    var avecOps = function (x, ops) { return Object.assign({}, x, { ops: ops }); };
    [CARTE].concat(AUTRES_JOURNAUX).filter(function (c) { return c !== carte && opsDe(cartes, c).length > 0; }).forEach(function (c) {
      suivre(opsDe(cartes, c), function (ops) { sortie[c] = avecOps(sortie[c], ops); });
    });
    var muscles = (possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES]) || {};
    Object.keys(muscles).forEach(function (z) {
      if (liste(muscles[z].ops).length) suivre(muscles[z].ops, function (ops) { var m = {}; m[z] = avecOps(muscles[z], ops); sortie[CARTE_MUSCLES] = Object.assign({}, sortie[CARTE_MUSCLES], m); });
    });
    var d = defaire(routines, opsDe(cartes, carte), tous);
    poses.forEach(function (p) { p.poser(d.autres.slice(p.de, p.de + p.n)); });
    if (possede(cartes, carte)) sortie[carte] = avecOps(cartes[carte], []);
    return { seances: changees(routines, d.routines), cartes: sortie };
  }
  // Le numéro du prochain « oui » : après tous ceux qui sont en service.
  function rangSuivant(ops, etat) {
    var tous = [].concat.apply(liste(ops), Object.keys(etat || {}).map(function (z) { return liste(etat[z].ops); }));
    return tous.reduce(function (m, o) { return Math.max(m, numero(o)); }, 0) + 1;
  }
  // Les muscles dont une séance changée est encore dans le programme : `{ zone: { le, n, ops } }`. Un programme refait les arrête de lui-même, comme les tractions.
  function musclesEnCours(cartes, routines) {
    var c = possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES] ? cartes[CARTE_MUSCLES] : {}, sortie = {};
    Object.keys(c).forEach(function (z) { if (liste(c[z].ops).some(function (o) { return liste(routines).some(function (r) { return r.id === o.r; }); })) sortie[z] = c[z]; });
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
    if (!s.length || !reps.length) return s.length + (s.length > 1 ? ' séries' : ' série');
    return reps.every(function (r) { return r === reps[0]; }) ? s.length + '\u00a0\u00d7\u00a0' + reps[0] : reps.join(', ');
  }
  function comparer(avant, apres) {
    var a = liste(avant), b = liste(apres), sortie = [];
    b.forEach(function (e, i) {
      var j = indexDe(a, e.exercise_slug), change = j < 0 || fois(a[j]) !== fois(e);
      if (change) sortie.push({ slug: e.exercise_slug, fois: fois(e), avant: j < 0 ? null : fois(a[j]), sens: 'plus', premier: i === 0 });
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
    liste(e.ops).forEach(function (o) { ids[o.r] = true; });
    var siennes = liste(routines).filter(function (r) { return ids[r.id] && uneDe(r, function (s) { return s === TRACTIONS || s === NEGATIVE || AIDES.indexOf(s) >= 0; }); });
    return siennes.length ? Object.assign({}, e, { dossier: Routines().dossierPropre(siennes[0].dossier) }) : null;
  }

  // Les réponses des cartes, une fois ces séances réécrites entières par le coach (changement de format : `ids`) ou le programme refait (`ids` null : toutes). Leur journal
  // décrit des lignes qui n'y sont plus : « Arrêter » toucherait des séances neuves. Rend `cartes` telle quelle quand rien n'y change ; les « non » et les « tard » restent.
  // `fin` : le jour où la dernière séance sort, plus aucune priorité ne court ; le point des 8 semaines recompte à partir de là.
  function sansLesSeances(cartes, ids, jour) {
    var restent = function (ops) { return liste(ops).filter(function (o) { return ids !== null && ids.indexOf(o.r) < 0; }); };
    var autres = {};
    AUTRES_JOURNAUX.forEach(function (k) { var ops = opsDe(cartes, k); if (restent(ops).length < ops.length) autres[k] = restent(ops); });
    if (Object.keys(autres).length) cartes = avecLesJournaux(cartes, autres);
    var e = reponse(cartes), c = (possede(cartes, CARTE_MUSCLES) && cartes[CARTE_MUSCLES]) || {}, sortie = Object.assign({}, cartes), change = false;
    if (e && e.r === 'oui' && restent(e.ops).length < liste(e.ops).length) { sortie[CARTE] = Object.assign({}, e, { ops: restent(e.ops) }); change = true; }
    var muscles = {};
    Object.keys(c).forEach(function (z) {
      var ops = restent(c[z].ops);
      if (ops.length === liste(c[z].ops).length) { muscles[z] = c[z]; return; }
      change = true;
      if (ops.length) muscles[z] = Object.assign({}, c[z], { ops: ops });
    });
    if (!change) return cartes;
    if (possede(cartes, CARTE_MUSCLES)) sortie[CARTE_MUSCLES] = muscles;
    var reste = reponse(sortie), courent = Object.keys(muscles).some(function (z) { return liste(muscles[z].ops).length > 0; });
    if (!courent && !(reste && reste.r === 'oui' && liste(reste.ops).length)) sortie[CARTE] = Object.assign({}, reste, { fin: jour });
    return sortie;
  }

  // Les jours des séances qui portent un exercice du chemin. `parExercice` : `[{ slug, groupes }]`.
  function joursDuChemin(parExercice) {
    var vus = {};
    liste(parExercice).forEach(function (x) { liste(x.groupes).forEach(function (g) { if (deTravail(g).length) vus[racine.THMoteur.jourCivil(g.seance.debut)] = true; }); });
    return Object.keys(vus).sort();
  }

  // Ce qui a bougé depuis `le` (AAAA-MM-JJ) : `parExercice`, `[{ slug, groupes }]`. `aide` : la plus petite aide en kilos de la première et de la dernière séance aidée à la
  // machine (un élastique n'a pas de kilos sûrs) ; `seances` : les séances différentes qui portent un exercice du chemin.
  function suivi(parExercice, le) {
    var vues = {}, aides = [];
    liste(parExercice).forEach(function (x) {
      liste(x.groupes).forEach(function (g) {
        if (racine.THMoteur.jourCivil(g.seance.debut) < le || !deTravail(g).length) return;
        vues[g.seance.id] = true;
        var kg = x.slug === AIDES[0] ? deTravail(g).map(function (s) { return Number(s.charge_kg); }).filter(function (k) { return k < 0; }) : [];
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
    seche: 'en sèche, le coach garde tes séries et n’en ajoute pas.',
    plein: 'ta semaine en compte déjà beaucoup, le coach n’ajoute pas de série.',
    materiel: 'le coach n’a pas trouvé d’exercice à ajouter avec ton matériel.',
    complet: 'tes séances sont déjà pleines, le coach n’ajoute rien.',
    equilibre: 'le coach n’ajoute rien, le reste de ta semaine n’aurait plus tenu.'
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
    CARTE: CARTE, CARTE_MUSCLES: CARTE_MUSCLES, TRACTIONS: TRACTIONS, NEGATIVE: NEGATIVE, AIDES: AIDES, FIN: FIN, REPOS_S: REPOS_S, MANQUES: MANQUES,
    meilleur: meilleur, tient: tient, lestees: lestees, vuEnSeance: vuEnSeance, prochaineEtape: prochaineEtape, repsDuJour: repsDuJour, recette: recette,
    changements: changements, retour: retour, retours: retours, defaire: defaire, changees: changees, muscles: muscles, journalDuProgramme: journalDuProgramme, rangSuivant: rangSuivant, joindre: joindre, avecLesJournaux: avecLesJournaux, rendreLeJournal: rendreLeJournal,
    nouvelOp: nouvelOp, retirerUneLigne: retirerUneLigne, baisserLesReps: baisserLesReps,
    prochainEssai: prochainEssai, essaiOuvert: essaiOuvert, essaiRate: essaiRate, descentes: descentes, faitDesDescentes: faitDesDescentes, joursDuChemin: joursDuChemin,
    pointDesTractions: pointDesTractions, pointDuMuscle: pointDuMuscle, continuer: continuer, essaiDeLaSeance: essaiDeLaSeance, carteDeLEssai: carteDeLEssai, avecLEssai: avecLEssai,
    musclesEnCours: musclesEnCours, musclesSansEffet: musclesSansEffet, seriesDuMuscle: seriesDuMuscle, phraseDesManques: phraseDesManques, comparer: comparer, reponse: reponse, enCours: enCours, sansLesSeances: sansLesSeances, suivi: suivi,
    garderLaLigne: garder, rendreLaLigne: rendre, ligneNeuve: ligneNeuve,
    faitDeLaCarte: faitDeLaCarte, phraseDuTemps: phraseDuTemps, ligneDuProgramme: ligneDuProgramme, etapes: etapes
  };
  racine.THPriorite = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
