// v2/js/jeu.js — le jeu V1 (JEU-V1.md) : la série de semaines et ses gels,
// les sept muscles, l'XP et le niveau global, les succès, les titres, les
// cadres, le plus proche.
//
// ⚠️ UN SEUL FIL, SANS BOUCLE (JEU-V1 §1). Les faits (`faits.js`,
// `faitsDuJeu`) nourrissent le coach ET le jeu ; le jeu ne lit jamais le
// coach (ni plan, ni consigne, ni pari) et le coach ne lit jamais le jeu. La
// garde d'architecture le prouve à la lecture du source.
//
// ⚠️ LE JEU NE CALCULE PAS DE NOUVEAU FAIT (§1.2). La série de travail, la
// sortie, le volume d'un exercice, la zone d'un muscle, le lundi d'une séance
// ont chacun leur définition (`modele.js`, `semaine.js`) : ce module les
// APPELLE, il ne les recopie pas.
//
// Tout se recalcule depuis l'historique ; rien n'est stocké — les gels non
// plus, leur règle est une fonction pure des semaines.
//
// Pur : ni horloge (le jour arrive dans `entree.aujourdhui`), ni DOM, ni
// réseau, ni stockage. La référence est `tests/unit/fixtures/jeu_ref.py` ; ses
// tolérances sont reprises à l'identique (`+ 1e-9` dans les arrondis par
// défaut, arrondi à 6 décimales des points et des parts faites).

(function (racine) {
  'use strict';

  // ── Les constantes de la spec, nommées une fois ─────────────────────────

  // §3 — l'ordre du jeu. Ni celui de `Semaine.ZONES`, ni celui du radar : il
  // fait l'ordre des `muscle-*` dans les succès, celui de `prochains` et le
  // départage du plus proche. Les six premiers sont les clés des zones.
  var ORDRE_DES_MUSCLES = ['poitrine', 'dos', 'epaules', 'bras', 'jambes', 'tronc', 'cardio'];
  var CARDIO = 'cardio';
  var SECONDES_PAR_MINUTE = 60;
  // Les points d'une série dans une zone : le POIDS de son muscle (65, REGLE-VOLUME §1 bis — principal 1, secondaire
  // ½, stabilisateur ¼), lu par `Semaine.musclesPonderes`. Aucune table ici.

  // §3 — le niveau n d'un muscle coûte 3 n² points, plafond 50 (7 500 points).
  var COUT_NIVEAU = 3, NIVEAU_MAX_MUSCLE = 50, PLAFOND_MUSCLE = 7500;

  // §4 — l'XP et le niveau global.
  // XP d'une médaille : or > argent > bronze. Avant la bascule du jeu (`DATE_BASCULE_DU_JEU`), toute médaille valait 20 : l'acquis reste.
  var XP_RECORD = 20, XP_MEDAILLE = { or: 30, argent: 20, bronze: 8 }, XP_SEMAINE = 165, POIDS_XP = 0.5;
  var XP_DU_PLAFOND = 40000;
  var NIVEAU_MAX = 100;
  var PLAFOND = ORDRE_DES_MUSCLES.length * PLAFOND_MUSCLE + POIDS_XP * XP_DU_PLAFOND;  // 72 500
  var K_NIVEAU = PLAFOND / (NIVEAU_MAX * NIVEAU_MAX);                                     // 7,25
  var PAS_OMEGA = PLAFOND / 10;                                                           // 7 250

  // §2 — les gels : à 12, puis tous les 26 semaines actives ; deux au plus.
  var PREMIER_GEL = 12, PAS_GEL = 26, GELS_MAX = 2;

  // §5 — rareté → points, et son rang (pour les cadres).
  var RARETES = {
    commun: { points: 10, rang: 0 },
    rare: { points: 25, rang: 1 },
    exceptionnel: { points: 50, rang: 2 },
    majeur: { points: 100, rang: 3 }
  };
  // Les catégories, dans l'ordre de `succes.ids` et de `prochains`.
  var PALIERS = [
    { cle: 'seances', paliers: [[10, 'commun'], [50, 'commun'], [100, 'rare'], [250, 'rare'], [500, 'exceptionnel'],
      [1000, 'majeur']] },
    { cle: 'serie', paliers: [[4, 'commun'], [12, 'commun'], [26, 'rare'], [52, 'exceptionnel'], [104, 'majeur']] },
    // Recalibrés ×0,4 à la bascule des médailles (la règle par ligne du tableau en fait moins) ; les anciens seuils (10, 50, 100, 250,
    // 500, 1000, 2500) sont plus hauts : un palier obtenu reste acquis.
    { cle: 'records', paliers: [[4, 'commun'], [20, 'commun'], [40, 'rare'], [100, 'rare'], [200, 'exceptionnel'],
      [400, 'exceptionnel'], [1000, 'majeur']] },
    { cle: 'rando', paliers: [[50, 'commun'], [100, 'rare'], [250, 'exceptionnel'], [500, 'majeur']] },
    { cle: 'decouverte', paliers: [[10, 'commun'], [25, 'commun'], [50, 'rare'], [100, 'exceptionnel']] }
  ];
  var PALIERS_MUSCLE = [[10, 'commun'], [20, 'commun'], [30, 'rare'], [40, 'exceptionnel'], [50, 'majeur']];
  var PALIERS_TOUS = [[10, 'commun'], [20, 'rare'], [30, 'exceptionnel'], [40, 'exceptionnel'], [50, 'majeur']];
  var RANDONNEE = 'randonnee', METRES_PAR_KM = 1000;
  var SORTIE_M = 20000, SUCCES_SORTIE = 'rando-sortie-20', RARETE_SORTIE = 'rare';
  // 153 (D, JEU §5) — LES CAPS DE DISTANCE : des succès (une série de travail d'AU MOINS cette distance), à côté de la
  // grande sortie. `sport` : la clé de `entree.distances` (`faits.faitsDuJeu`, la plus grande distance par sport — le
  // jeu ne lit pas les séries) ; course = course à pied ET tapis. Dans l'ordre de `succes.ids`.
  var CAPS_DE_DISTANCE = [
    { id: 'course-5', sport: 'course', m: 5000, rarete: 'commun', libelle: 'Premier 5 km de course' },
    { id: 'course-10', sport: 'course', m: 10000, rarete: 'rare', libelle: 'Premier 10 km de course' },
    { id: 'course-semi', sport: 'course', m: 21097, rarete: 'exceptionnel', libelle: 'Premier semi de course' },
    { id: 'course-marathon', sport: 'course', m: 42195, rarete: 'majeur', libelle: 'Premier marathon' },
    { id: 'nage-1', sport: 'nage', m: 1000, rarete: 'commun', libelle: 'Premier 1 km de nage' },
    { id: 'nage-2', sport: 'nage', m: 2000, rarete: 'rare', libelle: 'Premier 2 km de nage' },
    { id: 'velo-50', sport: 'velo', m: 50000, rarete: 'commun', libelle: 'Première sortie de 50 km à vélo' },
    { id: 'velo-100', sport: 'velo', m: 100000, rarete: 'rare', libelle: 'Première sortie de 100 km à vélo' }
  ];
  // LES CAPS RONDS (273) — UN SEUL FIL, deux règles selon le matériel. Une BARRE DROITE (catalogue `equipement = 'barre'`,
  // hors barre EZ) se charge en plaques : 60 kg (une plaque : la barre et deux disques de 20), puis +40 (un disque de plus
  // de chaque côté) — 60, 100, 140, 180… Tout le reste (haltères au TOTAL de la paire, machines, poulies, kettlebells,
  // Smith) : un cap tous les 50 kg. Les charges viennent de `entree.maximums` (une par exercice chargé pratiqué, la
  // plus lourde série de travail ; chauffes et reculs exclus) ; l'id d'un succès reste `cap-<slug>-<kg>`.
  var CAP_PLAQUE_PREMIER = 60, CAP_PLAQUE_PAS = 40, CAP_ROND_PAS = 50, RARETE_CAP = 'commun';
  var EZ = /(^|_)ez($|_)/;
  // Les caps d'un exercice jusqu'à une charge : `{ plaque: bool, caps: [kg…] }`.
  function estALaPlaque(exo, slug) { return !!exo && exo.equipement === 'barre' && !EZ.test(String(slug || '')); }
  function capsJusqua(plaque, charge) {
    var out = [], premier = plaque ? CAP_PLAQUE_PREMIER : CAP_ROND_PAS, pas = plaque ? CAP_PLAQUE_PAS : CAP_ROND_PAS;
    for (var k = premier; k <= charge + EPS_PLANCHER; k += pas) out.push(k);
    return out;
  }

  // §6 — les titres (le plus petit des sept niveaux) et les cadres.
  var TITRES = [[10, 'equilibre'], [20, 'polyvalent'], [30, 'athlete'], [40, 'accompli'], [50, 'complet']];
  var COLLECTIONNEUR = 'collectionneur', SUCCES_COLLECTIONNEUR = 50;
  var CADRES = ['vitrine', 'niveau', 'or', 'grave'];          // du plus bas au plus haut
  var SUCCES_VITRINE = 10, TITRE_GRAVE = 'athlete';

  // Les tolérances de la référence.
  var EPS_PLANCHER = 1e-9, EPS_DEPARTAGE = 1e-12;
  function plancher(x) { return Math.floor(x + EPS_PLANCHER); }
  function arrondi6(x) { return Math.round(x * 1e6) / 1e6; }

  function possede(objet, cle) { return !!objet && Object.prototype.hasOwnProperty.call(objet, cle); }

  // « AAAA-MM-JJ » en date LOCALE — jamais `toISOString()` : en UTC, un lundi
  // 00:00 à Paris serait le dimanche.
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function jourLocal(d) { return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); }

  // ── §2 La série de semaines et les gels ──────────────────────────────────
  //
  // Les semaines avancent de lundi en lundi par `decalerSemaine` (dates
  // locales), jamais de 7 × 24 h : au changement d'heure, le lundi suivant
  // tomberait à 01:00 ou le dimanche à 23:00.
  function semaines(entree, Semaine) {
    var actives = {}, lundis = [];
    (entree.seances || []).forEach(function (s) {
      if (!s || !s.debut) return;                      // une séance sans début lisible est ignorée
      var b = Semaine.bornesSemaine(s.debut);
      if (!b) return;
      var cle = jourLocal(b.lundi);
      if (!possede(actives, cle)) { actives[cle] = true; lundis.push(b.lundi); }
    });
    if (!lundis.length) {
      return { actives: 0, serie: 0, meilleure: 0, reserve: 0, gelsGagnes: 0, gelsUtilises: [], prochainGel: PREMIER_GEL };
    }
    lundis.sort(function (a, b) { return a.getTime() - b.getTime(); });
    var semaineDuJour = Semaine.bornesSemaine(entree.aujourdhui).lundi;
    var derniere = lundis[lundis.length - 1];
    var fin = derniere.getTime() > semaineDuJour.getTime() ? derniere : semaineDuJour;

    var serie = 0, meilleure = 0, reserve = 0, gagnes = 0, utilises = [];
    for (var lundi = lundis[0]; lundi.getTime() <= fin.getTime(); lundi = Semaine.decalerSemaine(lundi, 1).lundi) {
      var cle = jourLocal(lundi);
      if (possede(actives, cle)) {
        serie += 1;
        var gagne = serie === PREMIER_GEL || (serie > PREMIER_GEL && (serie - PREMIER_GEL) % PAS_GEL === 0);
        if (gagne && reserve < GELS_MAX) { reserve += 1; gagnes += 1; }
      } else if (lundi.getTime() < semaineDuJour.getTime()) {
        // Ni la semaine d'aujourd'hui ni les suivantes ne sont manquées.
        if (reserve > 0 && serie > 0) { reserve -= 1; utilises.push(cle); }
        else serie = 0;
      }
      meilleure = Math.max(meilleure, serie);
    }
    var prochain;
    if (reserve >= GELS_MAX) prochain = null;
    else if (serie < PREMIER_GEL) prochain = PREMIER_GEL - serie;
    else prochain = PAS_GEL - (serie - PREMIER_GEL) % PAS_GEL;
    return { actives: lundis.length, serie: serie, meilleure: meilleure, reserve: reserve, gelsGagnes: gagnes,
             gelsUtilises: utilises, prochainGel: prochain };
  }

  // ── §3 Les muscles ───────────────────────────────────────────────────────

  function niveauDuMuscle(points) {
    return Math.min(NIVEAU_MAX_MUSCLE, plancher(Math.sqrt(points / COUT_NIVEAU)));
  }

  function muscles(entree, Modele, Semaine) {
    var catalogue = entree.catalogue || {};
    var points = {};
    ORDRE_DES_MUSCLES.forEach(function (m) { points[m] = 0; });
    (entree.series || []).forEach(function (s) {
      if (!Modele.estTravail(s)) return;
      var exo = possede(catalogue, s.exercise_slug) ? catalogue[s.exercise_slug] : null;
      if (!exo) return;
      // Cardio : une sortie sans muscle principal, à la minute, rien aux zones.
      if (Modele.estExerciceSortie(exo) && !Semaine.porteDuVolume(exo)) {
        points[CARDIO] += (s.duree_s || 0) / SECONDES_PAR_MINUTE;
        return;
      }
      // Une fois par zone, la plus forte contribution — jamais additionnées. `musclesPonderes` rend les
      // principaux, puis les secondaires, puis les stabilisateurs : le premier muscle vu dans une zone est le plus
      // lourd (le biceps ½ du rowing l'emporte sur l'avant-bras ¼).
      var parZone = {}, zones = [];
      Semaine.musclesPonderes(exo).forEach(function (x) {
        var z = Semaine.zoneDuMuscle(x.muscle);   // le JEU garde les six zones d'avant (`large`) : ses niveaux et succès sont écrits
        if (!z || possede(parZone, z.large)) return;
        parZone[z.large] = x.poids;
        zones.push(z.large);
      });
      zones.forEach(function (z) { points[z] += parZone[z]; });
    });
    var out = {};
    ORDRE_DES_MUSCLES.forEach(function (m) {
      var n = niveauDuMuscle(points[m]);
      out[m] = { points: arrondi6(points[m]), niveau: n,
                 prochain: n >= NIVEAU_MAX_MUSCLE ? null : arrondi6(COUT_NIVEAU * (n + 1) * (n + 1) - points[m]) };
    });
    return out;
  }

  // ── §5 Les succès ────────────────────────────────────────────────────────

  function compteurs(entree, sem, Modele) {
    var metres = 0, sortie = false, records = 0, xp = 0;
    (entree.series || []).forEach(function (s) {
      if (!Modele.estTravail(s) || s.exercise_slug !== RANDONNEE) return;
      metres += s.distance_m || 0;
      if ((s.distance_m || 0) > SORTIE_M) sortie = true;
    });
    // Une série médaillée compte une fois, quel que soit le nombre de types battus ; son niveau (`Modele.niveauDesRecords`, la fonction
    // unique) se lit sur TOUTES les lignes de la série — le journal ne porte pas de colonne `niveau`.
    var parSerie = {}, ordre = [];
    (entree.journal || []).forEach(function (l) {
      if (!l || !l.set_id) return;
      if (!possede(parSerie, l.set_id)) { parSerie[l.set_id] = []; ordre.push(l.set_id); }
      parSerie[l.set_id].push(l);
    });
    ordre.forEach(function (id) {
      var ls = parSerie[id];
      records += 1;
      xp += Modele.avantLaBasculeDuJeu(ls[0].battu_le) ? XP_RECORD : (XP_MEDAILLE[Modele.niveauDesRecords(ls)] || XP_MEDAILLE.bronze);
    });
    return {
      valeurs: { seances: (entree.seances || []).length, serie: sem.meilleure, records: records,
                 rando: metres / METRES_PAR_KM, decouverte: entree.exercicesFaits || 0 },
      xpRecords: xp,
      sortie: sortie
    };
  }

  function plusPetitNiveau(mus) {
    return Math.min.apply(null, ORDRE_DES_MUSCLES.map(function (m) { return mus[m].niveau; }));
  }

  function succes(entree, sem, mus, comptes) {
    var liste = [];
    var gagner = function (id, rarete) { liste.push({ id: id, rarete: rarete }); };
    PALIERS.forEach(function (cat) {
      cat.paliers.forEach(function (p) {
        if (comptes.valeurs[cat.cle] >= p[0]) gagner(cat.cle + '-' + p[0], p[1]);
      });
    });
    if (comptes.sortie) gagner(SUCCES_SORTIE, RARETE_SORTIE);
    CAPS_DE_DISTANCE.forEach(function (c) {
      var d = entree.distances && possede(entree.distances, c.sport) ? entree.distances[c.sport] : 0;
      if (d >= c.m) gagner(c.id, c.rarete);
    });
    ORDRE_DES_MUSCLES.forEach(function (m) {
      PALIERS_MUSCLE.forEach(function (p) {
        if (mus[m].niveau >= p[0]) gagner('muscle-' + m + '-' + p[0], p[1]);
      });
    });
    var mini = plusPetitNiveau(mus);
    PALIERS_TOUS.forEach(function (p) { if (mini >= p[0]) gagner('tous-' + p[0], p[1]); });
    // Les caps ronds : les maximums reçus, dans leur ordre ; aucune liste de barres ici.
    (entree.maximums || []).forEach(function (x) {
      var charge = (x && x.charge) || 0, exo = entree.catalogue ? entree.catalogue[x.slug] : null;
      capsJusqua(estALaPlaque(exo, x.slug), charge).forEach(function (k) { gagner('cap-' + x.slug + '-' + k, RARETE_CAP); });
    });
    return liste;
  }

  // ── §6 Titres et cadres ──────────────────────────────────────────────────

  function titresEtCadres(liste, mus) {
    var mini = plusPetitNiveau(mus);
    var titres = TITRES.filter(function (t) { return mini >= t[0]; }).map(function (t) { return t[1]; });
    var titre = titres.length ? titres[titres.length - 1] : null;
    if (liste.length >= SUCCES_COLLECTIONNEUR) {
      titres.push(COLLECTIONNEUR);
      if (titre === null) titre = COLLECTIONNEUR;
    }
    var rangMax = liste.reduce(function (r, s) { return Math.max(r, RARETES[s.rarete].rang); }, -1);
    var cadres = [];
    if (liste.length >= SUCCES_VITRINE) cadres.push('vitrine');
    if (rangMax >= RARETES.rare.rang) cadres.push('niveau');
    if (rangMax >= RARETES.exceptionnel.rang) cadres.push('or');
    if (titres.indexOf(TITRE_GRAVE) >= 0) cadres.push('grave');
    var cadre = cadres.reduce(function (haut, c) {
      return haut === null || CADRES.indexOf(c) > CADRES.indexOf(haut) ? c : haut;
    }, null);
    return { titres: titres, titre: titre, cadres: cadres, cadre: cadre };
  }

  // ── §7 Le plus proche ────────────────────────────────────────────────────

  function prochains(mus, comptes, sem) {
    var out = [];
    ORDRE_DES_MUSCLES.forEach(function (m) {
      var n = mus[m].niveau;
      if (n >= NIVEAU_MAX_MUSCLE) return;
      var bas = COUT_NIVEAU * n * n, haut = COUT_NIVEAU * (n + 1) * (n + 1), p = mus[m].points;
      out.push({ type: 'muscle', cle: m, cible: n + 1, reste: arrondi6(haut - p),
                 fait: arrondi6(Math.max(0, (p - bas) / (haut - bas))) });
    });
    PALIERS.forEach(function (cat) {
      var valeur = comptes.valeurs[cat.cle], precedent = 0, cible = null;
      for (var i = 0; i < cat.paliers.length; i++) {
        if (valeur >= cat.paliers[i][0]) precedent = cat.paliers[i][0];
        else { cible = cat.paliers[i][0]; break; }
      }
      if (cible === null) return;
      // La série : le palier au-dessus de la MEILLEURE, compté sur la série EN COURS.
      var courant = cat.cle === 'serie' ? sem.serie : valeur;
      out.push({ type: 'categorie', cle: cat.cle, cible: cible, reste: arrondi6(cible - courant),
                 fait: arrondi6(Math.max(0, (courant - precedent) / (cible - precedent))) });
    });
    var meilleur = null;
    out.forEach(function (x) {
      if (meilleur === null || x.fait > meilleur.fait + EPS_DEPARTAGE) meilleur = x;
    });
    return { liste: out, plusProche: meilleur };
  }

  // ── L'état du jeu (§8) ───────────────────────────────────────────────────

  function etatDuJeu(entree) {
    var Modele = racine.THModele, Semaine = racine.THSemaine;
    var sem = semaines(entree, Semaine);
    var mus = muscles(entree, Modele, Semaine);
    var comptes = compteurs(entree, sem, Modele);
    var liste = succes(entree, sem, mus, comptes);

    var ptsSucces = liste.reduce(function (t, s) { return t + RARETES[s.rarete].points; }, 0);
    var xpRecords = comptes.xpRecords;
    var xpSemaines = XP_SEMAINE * sem.actives;
    var xp = xpRecords + xpSemaines + ptsSucces;

    var reserve = 0;
    ORDRE_DES_MUSCLES.forEach(function (m) { reserve += Math.min(mus[m].points, PLAFOND_MUSCLE); });
    reserve += POIDS_XP * xp;
    var niveau = Math.min(NIVEAU_MAX, plancher(Math.sqrt(reserve / K_NIVEAU)));
    var omega = null, prochain;
    if (niveau >= NIVEAU_MAX) {
      omega = plancher((reserve - PLAFOND) / PAS_OMEGA);
      prochain = PLAFOND + (omega + 1) * PAS_OMEGA - reserve;
    } else {
      prochain = K_NIVEAU * (niveau + 1) * (niveau + 1) - reserve;
    }

    var tc = titresEtCadres(liste, mus);
    var pro = prochains(mus, comptes, sem);
    return {
      semaines: sem,
      muscles: mus,
      xp: { records: xpRecords, semaines: xpSemaines, succes: ptsSucces, total: xp },
      niveau: { reserve: arrondi6(reserve), niveau: niveau, omega: omega, prochain: arrondi6(prochain) },
      succes: { nombre: liste.length, points: ptsSucces, ids: liste.map(function (s) { return s.id; }) },
      titres: tc.titres, titre: tc.titre, cadres: tc.cadres, cadre: tc.cadre,
      prochains: pro.liste, plusProche: pro.plusProche
    };
  }

  // ── §9.5 Ce que les écrans lisent (64B) ──────────────────────────────────
  //
  // Tirés des MÊMES tables que `etatDuJeu` : un écran ne refait ni la
  // description d'un succès, ni la vitrine, ni l'apport d'une séance.

  function raretePoints(rarete) { return { rarete: rarete, points: RARETES[rarete].points }; }

  // `{ categorie, cle, palier, rarete, points }` — `cle` : la clé du muscle ou
  // le slug du cap, `null` ailleurs. Un identifiant que le jeu ne donne pas : `null`.
  function descriptionDuSucces(id) {
    if (typeof id !== 'string') return null;
    var d = function (categorie, cle, palier, rarete) {
      var r = raretePoints(rarete);
      return { categorie: categorie, cle: cle, palier: palier, rarete: r.rarete, points: r.points };
    };
    if (id === SUCCES_SORTIE) return d('sortie', null, SORTIE_M / METRES_PAR_KM, RARETE_SORTIE);
    var cd = CAPS_DE_DISTANCE.filter(function (c) { return c.id === id; })[0];
    if (cd) {
      var dd = d('distance', cd.id, cd.m / METRES_PAR_KM, cd.rarete);
      dd.libelle = cd.libelle;
      return dd;
    }
    var m = /^muscle-([a-z_]+)-(\d+)$/.exec(id);
    if (m) {
      if (ORDRE_DES_MUSCLES.indexOf(m[1]) < 0) return null;
      var pm = PALIERS_MUSCLE.filter(function (p) { return String(p[0]) === m[2]; })[0];
      return pm ? d('muscle', m[1], pm[0], pm[1]) : null;
    }
    m = /^tous-(\d+)$/.exec(id);
    if (m) {
      var pt = PALIERS_TOUS.filter(function (p) { return String(p[0]) === m[1]; })[0];
      return pt ? d('tous', null, pt[0], pt[1]) : null;
    }
    m = /^cap-(.+)-(\d+)$/.exec(id);
    if (m) {
      var k = Number(m[2]);
      // Valide pour l'une ou l'autre règle (100 est à la fois la deuxième plaque et le deuxième cap de 50).
      var rond = k >= CAP_ROND_PAS && k % CAP_ROND_PAS === 0;
      var plaque = k >= CAP_PLAQUE_PREMIER && (k - CAP_PLAQUE_PREMIER) % CAP_PLAQUE_PAS === 0;
      if (String(k) !== m[2] || !(rond || plaque)) return null;
      return d('cap', m[1], k, RARETE_CAP);
    }
    m = /^([a-z]+)-(\d+)$/.exec(id);
    if (m) {
      var cat = PALIERS.filter(function (c) { return c.cle === m[1]; })[0];
      var p = cat ? cat.paliers.filter(function (x) { return String(x[0]) === m[2]; })[0] : null;
      return p ? d(cat.cle, null, p[0], p[1]) : null;
    }
    return null;
  }

  // La vitrine (§9.3) : au plus trois succès, les plus rares ; à rareté égale,
  // celui qui vient le plus tard dans `succes.ids`. Le plus rare d'abord.
  var TAILLE_VITRINE = 3;
  function vitrine(etat) {
    var ids = (etat && etat.succes && etat.succes.ids) || [];
    return ids.map(function (id, i) {
      var desc = descriptionDuSucces(id);
      return { id: id, i: i, rang: desc ? RARETES[desc.rarete].rang : -1 };
    }).filter(function (x) { return x.rang >= 0; }).sort(function (a, b) {
      return b.rang - a.rang || b.i - a.i;
    }).slice(0, TAILLE_VITRINE).map(function (x) { return x.id; });
  }

  // Ce qu'une séance ajoute (§9.4) : deux états du jeu, sans elle puis avec
  // elle. L'Ω n'entre pas dans `niveau` (il ne se montre qu'au Profil).
  function apport(avant, apres) {
    var deja = {};
    avant.succes.ids.forEach(function (id) { deja[id] = true; });
    var muscles = [], points = 0;
    ORDRE_DES_MUSCLES.forEach(function (m) {
      var de = avant.muscles[m].niveau, a = apres.muscles[m].niveau;
      if (a > de) muscles.push({ cle: m, de: de, a: a });
      points += apres.muscles[m].points - avant.muscles[m].points;
    });
    var nAvant = avant.niveau.niveau, nApres = apres.niveau.niveau;
    return {
      xp: apres.xp.total - avant.xp.total,
      niveau: nApres > nAvant ? { de: nAvant, a: nApres } : null,
      muscles: muscles,
      succes: apres.succes.ids.filter(function (id) { return !possede(deja, id); }),
      points: arrondi6(points)
    };
  }

  // Les tables, en lecture (une copie) : les écrans Succès et Déblocages disent
  // les paliers, les raretés, les titres et les cadres sans les recopier.
  function tables() {
    var copie = function (paliers) {
      return paliers.map(function (p) { return { palier: p[0], rarete: p[1], points: RARETES[p[1]].points }; });
    };
    return {
      raretes: Object.keys(RARETES).map(function (r) { return { rarete: r, points: RARETES[r].points }; }),
      categories: PALIERS.map(function (c) { return { cle: c.cle, paliers: copie(c.paliers) }; }),
      sortie: { id: SUCCES_SORTIE, km: SORTIE_M / METRES_PAR_KM, rarete: RARETE_SORTIE },
      distances: CAPS_DE_DISTANCE.map(function (c) { return { id: c.id, km: c.m / METRES_PAR_KM, rarete: c.rarete, libelle: c.libelle }; }),
      muscles: copie(PALIERS_MUSCLE),
      tous: copie(PALIERS_TOUS),
      cap: { plaque: { premier: CAP_PLAQUE_PREMIER, pas: CAP_PLAQUE_PAS }, rond: { pas: CAP_ROND_PAS }, rarete: RARETE_CAP },
      titres: TITRES.map(function (t) { return { niveau: t[0], cle: t[1] }; }),
      collectionneur: { cle: COLLECTIONNEUR, succes: SUCCES_COLLECTIONNEUR },
      cadres: CADRES.slice(),
      vitrine: { succes: SUCCES_VITRINE },
      grave: { titre: TITRE_GRAVE },
      gels: { premier: PREMIER_GEL, pas: PAS_GEL, max: GELS_MAX },
      niveauMaxMuscle: NIVEAU_MAX_MUSCLE,
      niveauMax: NIVEAU_MAX
    };
  }

  // La part faite du niveau en cours (0 à 1), pour les jauges : le niveau
  // global (pleine à 100 — l'Ω ne se montre qu'au Profil) et chaque muscle
  // (pleine à 50). Le coût d'un niveau reste ici.
  function jauges(etat) {
    var part = function (p, bas, haut) { return arrondi6(Math.min(1, Math.max(0, (p - bas) / (haut - bas)))); };
    var n = etat.niveau.niveau, r = etat.niveau.reserve;
    var muscles = {};
    ORDRE_DES_MUSCLES.forEach(function (m) {
      var x = etat.muscles[m];
      muscles[m] = x.niveau >= NIVEAU_MAX_MUSCLE ? 1
        : part(x.points, COUT_NIVEAU * x.niveau * x.niveau, COUT_NIVEAU * (x.niveau + 1) * (x.niveau + 1));
    });
    return {
      niveau: n >= NIVEAU_MAX ? 1 : part(r, K_NIVEAU * n * n, K_NIVEAU * (n + 1) * (n + 1)),
      muscles: muscles
    };
  }

  // ── Les lectures des vues (64B, JEU-V1 §9.2) ─────────────────────────────
  //
  // Ce que l'accueil, Succès et Déblocages montrent, décidé ICI : un écran ne
  // trie pas « le plus proche » et ne compte pas les succès d'une catégorie.

  // Les trois entrées de `prochains` dont `fait` est le plus grand ; à égalité,
  // l'ordre de la liste (la première est `plusProche`).
  var NB_PLUS_PROCHES = 3;
  function lesPlusProches(etat) {
    return (etat.prochains || []).map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
      if (Math.abs(b.x.fait - a.x.fait) > EPS_DEPARTAGE) return b.x.fait - a.x.fait;
      return a.i - b.i;
    }).slice(0, NB_PLUS_PROCHES).map(function (e) { return e.x; });
  }

  // Par catégorie de §5, dans l'ordre de la vue Succès : `{ cle, obtenus, total, prochain }` — `total` et
  // `prochain` à `null` quand ils n'ont pas de sens (les caps ronds n'ont pas de total ; une catégorie complète
  // n'a pas de prochain). La randonnée compte la grande sortie (quatre paliers + la sortie).
  function parCategorie(etat) {
    var a = {};
    etat.succes.ids.forEach(function (id) { a[id] = true; });
    var compte = function (prefixe, paliers) {
      var obtenus = paliers.filter(function (p) { return possede(a, prefixe + p[0]); }).length;
      return { obtenus: obtenus, prochain: obtenus >= paliers.length ? null : paliers[obtenus][0] };
    };
    var out = PALIERS.map(function (c) {
      var r = compte(c.cle + '-', c.paliers);
      var sortie = c.cle === 'rando' ? 1 : 0;
      return { cle: c.cle, obtenus: r.obtenus + (sortie && possede(a, SUCCES_SORTIE) ? 1 : 0),
               total: c.paliers.length + sortie, prochain: r.prochain };
    });
    var muscles = 0;
    ORDRE_DES_MUSCLES.forEach(function (m) { muscles += compte('muscle-' + m + '-', PALIERS_MUSCLE).obtenus; });
    out.push({ cle: 'muscle', obtenus: muscles, total: ORDRE_DES_MUSCLES.length * PALIERS_MUSCLE.length, prochain: null });
    var tous = compte('tous-', PALIERS_TOUS);
    out.push({ cle: 'tous', obtenus: tous.obtenus, total: PALIERS_TOUS.length, prochain: tous.prochain });
    out.push({ cle: 'distance', obtenus: etat.succes.ids.filter(function (id) {
      return CAPS_DE_DISTANCE.some(function (c) { return c.id === id; });
    }).length, total: CAPS_DE_DISTANCE.length, prochain: null });
    out.push({ cle: 'cap', obtenus: etat.succes.ids.filter(function (id) {
      var d = descriptionDuSucces(id);
      return !!d && d.categorie === 'cap';
    }).length, total: null, prochain: null });
    return out;
  }

  // Les titres et les cadres, obtenus ou non, et lequel est affiché. Pour le premier titre de muscles non obtenu :
  // le muscle le plus bas (le premier dans l'ordre du jeu, à égalité) et son niveau.
  function titresEtCadresDetailles(etat) {
    var mini = null;
    ORDRE_DES_MUSCLES.forEach(function (m) {
      if (mini === null || etat.muscles[m].niveau < mini.niveau) mini = { cle: m, niveau: etat.muscles[m].niveau };
    });
    var premierManque = true;
    var titres = TITRES.map(function (t) {
      var obtenu = etat.titres.indexOf(t[1]) >= 0;
      var manque = !obtenu && premierManque ? mini : null;
      if (!obtenu) premierManque = false;
      return { cle: t[1], niveau: t[0], obtenu: obtenu, affiche: etat.titre === t[1], manque: manque };
    });
    titres.push({ cle: COLLECTIONNEUR, succes: SUCCES_COLLECTIONNEUR, obtenu: etat.titres.indexOf(COLLECTIONNEUR) >= 0,
                  affiche: etat.titre === COLLECTIONNEUR, manque: null });
    var cadres = CADRES.map(function (c) {
      return { cle: c, obtenu: etat.cadres.indexOf(c) >= 0, affiche: etat.cadre === c };
    });
    return { titres: titres, cadres: cadres };
  }

  // ── Le carnet de jalons (273, lecture seule) ─────────────────────────────
  //
  // Une liste datée, du plus récent au plus ancien, de trois sortes de lignes — jamais la régularité (ni un compte de
  // séances, ni une série de semaines) : les CAPS (la date est celle de la première série qui les a atteints, `paliers`
  // de chaque maximum : la plus lourde série à chaque fois qu'elle a été dépassée), les RECORDS DE CHARGE des trois
  // grandes barres (le journal des records), et — quand #611 sera là — les changements de niveau. Rien n'est stocké.
  //   cap    : { sorte, id, slug, kg, plaques (nombre ou null), charge, reps, date }
  //   record : { sorte, slug, charge, reps (ou null), date }
  // Les trois grandes barres : les trois premières de `Modele.BARRES` (squat, couché, soulevé) — aucune liste ici.
  var NB_GRANDES_BARRES = 3;
  function instantDe(d) { var t = Date.parse(d); return isNaN(t) ? null : t; }
  function plaquesDuCap(exo, slug, kg) {
    return estALaPlaque(exo, slug) && kg >= CAP_PLAQUE_PREMIER ? Math.round((kg - CAP_PLAQUE_PREMIER) / CAP_PLAQUE_PAS) + 1 : null;
  }
  // `en_plus` : des lignes déjà faites par l'appelant (le niveau, que le jeu ne calcule pas) : `{ sorte: 'niveau', libelle, date }`.
  function carnet(entree, enPlus) {
    var lignes = (enPlus || []).slice(), grandes = racine.THModele.BARRES.slice(0, NB_GRANDES_BARRES);
    (entree.maximums || []).forEach(function (x) {
      if (!x) return;
      var exo = entree.catalogue ? entree.catalogue[x.slug] : null;
      var paliers = x.paliers || [];
      capsJusqua(estALaPlaque(exo, x.slug), x.charge || 0).forEach(function (k) {
        var p = null;
        for (var i = 0; i < paliers.length; i++) if (paliers[i].charge >= k - EPS_PLANCHER) { p = paliers[i]; break; }
        if (!p) return;
        lignes.push({ sorte: 'cap', id: 'cap-' + x.slug + '-' + k, slug: x.slug, kg: k, plaques: plaquesDuCap(exo, x.slug, k),
                      charge: p.charge, reps: p.reps, date: p.date });
      });
    });
    (entree.journal || []).forEach(function (l) {
      if (!l || l.type !== 'charge_max' || grandes.indexOf(l.exercise_slug) < 0) return;
      var c = Number(l.charge !== null && l.charge !== undefined ? l.charge : l.valeur);
      if (!isFinite(c) || c <= 0) return;
      var r = Number(l.reps);
      lignes.push({ sorte: 'record', slug: l.exercise_slug, charge: c, reps: isFinite(r) && r > 0 ? r : null, date: l.battu_le });
    });
    return lignes.map(function (l, i) { return { l: l, i: i, t: instantDe(l.date) }; }).sort(function (a, b) {
      if (a.t !== b.t) return a.t === null ? 1 : b.t === null ? -1 : b.t - a.t;
      if (a.l.sorte !== b.l.sorte) return a.l.sorte === 'record' ? -1 : 1;
      return (b.l.kg || b.l.charge) - (a.l.kg || a.l.charge) || a.i - b.i;
    }).map(function (e) { return e.l; });
  }

  var api = {
    etatDuJeu: etatDuJeu,
    carnet: carnet,
    plaquesDuCap: plaquesDuCap,
    lesPlusProches: lesPlusProches,
    parCategorie: parCategorie,
    titresEtCadresDetailles: titresEtCadresDetailles,
    descriptionDuSucces: descriptionDuSucces,
    vitrine: vitrine,
    apport: apport,
    tables: tables,
    jauges: jauges,
    ORDRE_DES_MUSCLES: ORDRE_DES_MUSCLES
  };

  racine.THJeu = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
