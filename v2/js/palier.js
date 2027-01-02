// v2/js/palier.js — de la séance-exercice brute au palier.
//
// Module PUR : aucune dépendance au DOM, au réseau, au cache, au catalogue.
// Il applique, DANS CET ORDRE, MOTEUR-PROGRESSION-V2 §4 (types) · §4.1 (chauffe
// probable) · §5 (montée / rampe) · §6 (descente de fin) · §7 (palier).
//
// PORTAGE, PAS RÉÉCRITURE. La référence exécutable est `banc_etage1.py`, qui a
// servi à valider l'enchaînement sur les cinq profils. Chaque écart de lecture
// entre ce fichier et le Python est un défaut de portage, pas une amélioration.
//
// ⚠️ LA CIRCULARITÉ DU §7.3 EST LE PIÈGE PRINCIPAL. Le §4.1 situe la chauffe
// probable « avant la première série au palier » ; le palier se calcule après
// exclusion de la chauffe. Chacun a besoin de l'autre. Résolution en DEUX
// PASSES : un palier PROVISOIRE sur les séries brutes situe la frontière, puis
// le palier DÉFINITIF se calcule après exclusions. Le palier provisoire ne sort
// jamais de ce calcul — il n'est ni rendu, ni affiché, ni stocké.
//
// Ce module ne prescrit RIEN. Il ne calcule aucune cible, n'émet aucune
// suggestion et ne compare aucune séance à une autre. Il décrit une séance
// passée : quelle charge a été tenue, et par quelles séries.

(function (racine) {
  'use strict';

  // §4.1 — choix produit, pas un résultat mesuré. Placé nettement en dessous de
  // l'écart d'une montée en charge (2 à 5 %) pour ne jamais confondre les deux.
  var SEUIL_CHAUFFE_PROBABLE = 0.75;

  // §5.2 — 8 séances avant de conclure, puis 60 % / 35 %. Choix produit : la
  // distribution est continue, pas bimodale.
  var SEUIL_SEANCES_ETAT = 8;
  var SEUIL_MONTE = 0.60;
  var SEUIL_NE_MONTE_PAS = 0.35;

  // §4 — les TROIS tags que le moteur écarte du palier, et le rôle que chacun
  // porte. UNE SEULE TABLE : `analyser` et `serieDeTravail` la lisent tous les
  // deux. Écrire la règle à deux endroits, c'est se donner deux voix pour le
  // même verdict — la famille de défauts que l'audit v1 a cataloguée, et le
  // banc de mutation l'a attrapée ici avant qu'elle ne serve.
  var CHAUFFE = 'echauffement';
  var DEGRESSIVE = 'degressive';
  var ECHEC = 'echec';
  // 185 (v2_116) — « Non, ne compte pas » : un quatrième rôle écarté du palier, déclaré par la personne (`sets.hors_calcul`).
  var HORS_CALCUL = 'hors_calcul';
  // 186 (v2_117, décision d'Aurélien du 29/10/2026) — HORS PALIER : une série qui reste une série de travail faite (un record
  // possible, le maximum estimé) mais qui ne décide JAMAIS de la charge de travail — ni le palier, ni l'habitude, ni les crans
  // voisins, ni l'exploration qu'un test lirait. Deux portes : la personne la dit (type `test`), ou le single (cf. `horsPalierAuto`).
  var HORS_PALIER = 'hors_palier';
  var TEST = 'test';
  // 193-1 (v2_120, MOTEUR §9.28) — « SÉRIE DE RECUL » : déclarée, une série de travail FAITE (volume, records, maximum estimé) qui ne
  // vote JAMAIS : ni pour le palier, ni pour l'habitude, ni pour les crans voisins, ni comme test. Le palier se lit sur la ou les
  // grosses séries. Un rôle à elle (et non `hors_palier`) : le « Pourquoi » et la charge des reculs la distinguent d'un test.
  var RECUL = 'recul';

  var ROLE_DU_TAG = {};
  ROLE_DU_TAG[CHAUFFE] = 'chauffe';
  ROLE_DU_TAG[DEGRESSIVE] = 'degressive';   // §6.3 — descente choisie, déclarée
  ROLE_DU_TAG[ECHEC] = 'echec';             // §6.3 — descente subie, déclarée
  ROLE_DU_TAG[HORS_CALCUL] = 'hors_calcul'; // 185 — « Non, ne compte pas » : jamais une série de travail
  ROLE_DU_TAG[RECUL] = 'recul';             // 193-1 — « Série de recul » : déclarée, ne vote pour rien
  ROLE_DU_TAG[TEST] = HORS_PALIER;          // 186 — « Série de test » : déclarée, hors palier (un record possible)

  // 152 — UNE SÉRIE `echec` À 1 REP OU PLUS EST UNE SÉRIE DE TRAVAIL À FOND, pas un tag
  // qui écarte : la lecture est UNE (`THModele.estAEchec`, chargé avant ce module). À
  // 0 rep (ou reps vides) elle reste le rôle `echec`, ignoré comme avant.
  function aEchec(s) {
    return !!racine.THModele && racine.THModele.estAEchec(s);
  }

  function roleDuTag(s) {
    // 185 — la marque `hors_calcul` PRIME sur tout type : une série « Non, ne compte pas » ne vote jamais, quel que soit son tag.
    if (s && s.hors_calcul === true) return ROLE_DU_TAG[HORS_CALCUL];
    if (aEchec(s)) return null;
    return Object.prototype.hasOwnProperty.call(ROLE_DU_TAG, s && s.type_serie)
      ? ROLE_DU_TAG[s.type_serie] : null;
  }

  // ── 186 — LE SINGLE HORS PALIER (MOTEUR §9.2, décision d'Aurélien du 29/10/2026) ───────────────────────────────────────────
  //
  // Une série de 1 ou 2 reps à au moins +15 % de la charge de travail, quand la zone vise 5 reps ou plus, ne dit rien de la charge
  // qu'on tient en séries : c'est un test de max, un single de fin de séance (190 kg × 1 après 150 kg × 5). Elle reste une série
  // de travail FAITE (record possible, maximum estimé, volume) ; elle ne vote ni pour le palier, ni pour l'habitude, ni pour le
  // cran voisin (`chargesDe` lit les votantes). C'est ce qui rendait A4 (« ta barre ne permet pas un plus petit cran », sept
  // séances) : le 190 kg × 1 était le cran « déjà utilisé » juste au-dessus du palier.
  //
  // ⚠️ « LA ZONE VISE 5 REPS OU PLUS » SE LIT SUR LA SÉANCE, PAS SUR UNE CONSIGNE. Ce module ne connaît pas la zone (il est pur et
  // précède la consigne : la zone se déduit de l'habitude, qui se déduit du palier — une circularité). Toute zone a un haut d'au
  // moins 5 reps ; la seule absence de zone est l'habitude sous 3 reps (les maximaux, §9.1.2). Le garde-fou est donc : la charge
  // de travail de la séance se tient sur 3 reps ou plus. Une séance de doubles et de singles n'a pas de « charge de travail
  // en séries » dont un single puisse s'écarter.
  //
  // La charge de travail W est le palier des SEULES séries de 3 reps et plus (les candidates ne s'y comptent pas : à deux séries,
  // `150 × 5, 190 × 1`, le §7.2 rendrait 190 — la majorité d'une série).
  //
  // ⚠️ MAIS PAS UN TEST QUE LE COACH A PROPOSÉ. Sur une charge légère, un cran vaut plus de 15 % (7,5 kg × 1 après 5 kg × 17 : +50 %,
  // un cran de 2,5 kg — la tentative du §7.5 que 180 garde pour exploration, A-F-01), et un test d'un gros cran de machine (9 → 11,5 kg,
  // +28 %) raté à 2 reps est un test raté, pas un single (§9.7 bis). Le single hors palier est donc AU-DELÀ DE DEUX CRANS du matériel
  // (`options.cran`, le pas du matériel : le moteur le donne ; sans lui, 2,5 kg, le plus petit pas du dépôt) : 190 kg après 150 kg
  // (+40 kg pour un cran de 2,5), jamais 152,5 ni 155. Deux crans restent un test (Franc teste deux crans).
  var SEUIL_HORS_PALIER = 0.15;
  var REPS_HORS_PALIER_MAX = 2;
  var REPS_CHARGE_DE_TRAVAIL_MIN = 3;
  var CRAN_PAR_DEFAUT = 2.5;
  var CRANS_HORS_PALIER = 2;
  function horsPalierAuto(travail, cran) {
    var liste = travail || [];
    var base = liste.filter(function (s) { return nombre(s.reps) !== null && nombre(s.reps) >= REPS_CHARGE_DE_TRAVAIL_MIN; });
    if (!base.length) return [];
    var W = calculerPalier(base);
    if (W === null || !(W > 0)) return [];
    var c = nombre(cran);
    if (c === null || !(c > 0)) c = CRAN_PAR_DEFAUT;
    return liste.filter(function (s) {
      var r = nombre(s.reps), kg = nombre(s.charge_kg);
      return r !== null && r >= 1 && r <= REPS_HORS_PALIER_MAX && kg !== null &&
             kg >= W * (1 + SEUIL_HORS_PALIER) - 1e-9 && kg - W > CRANS_HORS_PALIER * c + 1e-9;
    });
  }

  var ETAT_MONTE = 'monte';
  var ETAT_NE_MONTE_PAS = 'ne_monte_pas';
  var ETAT_INDETERMINE = 'indetermine';

  // ── LES RAISONS D'UNE ABSENCE DE PALIER ──────────────────────────────────
  //
  // ⚠️ « PAS DE PALIER PAR NATURE » ET « PAS DE PALIER CETTE FOIS » NE SONT PAS
  // LA MÊME CHOSE, et le moteur doit pouvoir les distinguer — c'est la réserve
  // notée au chantier 24, levée ici.
  //
  //   · `sans-charge`   — l'exercice n'a pas de charge PAR NATURE (`reps`,
  //                       `temps`). Une planche n'aura jamais de palier en kg,
  //                       et il n'y a rien à réessayer demain.
  //   · `hors-moteur`   — `distance_temps` est exclu du moteur (CADRAGE §2 ter) :
  //                       aucun palier, aucune cible, aucune suggestion, jamais.
  //   · les deux autres — l'absence est CIRCONSTANCIELLE : ce jour-là, rien n'a
  //                       été retenu. Demain, peut-être.
  var SANS_CHARGE = 'sans-charge';
  var HORS_MOTEUR = 'hors-moteur';
  var AUCUNE_SERIE = 'aucune-serie-de-travail';
  var TOUT_CHAUFFE = 'tout-ecarte-par-la-chauffe';

  // Les mesures du catalogue qui ne portent PAS de charge. `charge_reps` est la
  // seule que le moteur sait juger ; une mesure inconnue n'est pas supposée
  // sans charge — on ne devine pas, on laisse l'enchaînement décider.
  var MESURES_SANS_CHARGE = { reps: true, temps: true };

  // ── Lecture des séries ───────────────────────────────────────────────────

  function nombre(v) { return racine.THModele.nombreFini(v); }

  // `charger()` du Python écarte les lignes sans charge NI reps. Ce n'est pas
  // un détail de lecture de CSV : une série sans charge ne peut pas voter pour
  // une charge. Les exercices mesurés en durée ou en distance (gainage,
  // randonnée, natation) n'ont donc aucun palier — et c'est correct, ils n'en
  // ont pas. ZÉRO est une valeur, pas une absence : une tentative à 0 rep
  // existe en base, elle est lue.
  function utilisable(s) {
    return !!s && nombre(s.charge_kg) !== null && nombre(s.reps) !== null;
  }

  // §1.2 — AUCUNE lecture de séries sans tri explicite sur le rang. L'ordre
  // d'arrivée d'une requête n'est pas l'ordre de la séance, et tout ce qui
  // suit — première série, dernière série, avant-dernière — n'a de sens que
  // trié.
  //
  // ⚠️ ET QUAND LE RANG MANQUE, L'ORDRE REÇU FAIT FOI (20/09/2026). Une série
  // qui n'est pas encore en base n'a pas de rang : il se calcule à l'écriture.
  // Le départage tombait alors sur `localeCompare` de l'identifiant — un UUID
  // tiré au hasard à la création de la ligne —, et le constat de fin de bloc
  // lisait la séance du jour dans un ordre qu'aucun geste de l'utilisateur
  // n'avait produit : au squat du 20/09, `120 → 130 → 130 → 130` (5, 4, 4 au
  // palier) s'est lu « 4-5-4 ». Le même dégât qu'au soulevé hex du 21 août
  // (§1.2 de la spec), par l'autre bout.
  //
  // Le tri de JavaScript est STABLE : à rangs égaux, l'ordre du tableau
  // survit, et c'est celui de l'écran. Un départage « pour la forme » n'est pas
  // de la stabilité — c'est du hasard rendu déterministe.
  function trier(series) {
    return (series || []).filter(utilisable).slice().sort(function (a, b) {
      var ra = nombre(a.rang), rb = nombre(b.rang);
      if (ra === null) ra = 0;
      if (rb === null) rb = 0;
      return ra - rb;
    });
  }

  // §4 — le tag prime TOUJOURS.
  //
  // `echec` NE VOTE PAS, comme le dit le tableau du §4. `banc_etage1.py`
  // n'écartait que `warmup` et `dropset` : c'était un oubli du banc, arbitré le
  // 11/09/2026, et `v2-atelier/banc/banc_etage1.py` porte la correction.
  //
  // La mesure tranche : sur les 97 séance-exercices contenant un `echec`,
  // **93 ont cet échec au-dessus de la plus lourde série de travail** — c'est
  // la définition même d'un échec, on charge plus que ce qu'on tient (le §6.4
  // le mesure à 105 %). Le laisser voter remonte donc le palier au-dessus de la
  // réalité de façon systématique. Cas réel, séance du 28/08/2026 :
  // `92×1, [echec] 100×0, 92×1` donnait « palier 100 × 0 » — l'app affirmait
  // qu'on avait tenu 100 kg le jour où l'on avait échoué à 100 kg. Elle dit
  // maintenant 92 × 1, ce qui est vrai. Coût mesuré : 0,1 point de taux de
  // reconnaissance au plus, sur les cinq profils.
  function serieDeTravail(s) { return roleDuTag(s) === null; }

  // ── §7.2 — le palier ─────────────────────────────────────────────────────
  //
  // La charge la plus lourde tenue sur la MAJORITÉ des séries, avec un plancher
  // de 3. `k >= min(3, arrondi_sup(n / 2))`.
  //
  //   n = 2 -> 1 requise · n = 3 -> 2 · n = 4 -> 2 · n >= 5 -> 3
  //
  // Sans le plancher, la charge la plus lourde d'une séance à deux séries
  // ferait palier ; sans la majorité, une exploration à une rep le ferait.
  //
  // ⚠️ ZÉRO N'EST PAS UNE CHARGE, ET IL NE VOTE PAS. `max(0, 0, 0)` vaut 0, la
  // règle de majorité trouve trois séries « à cette charge », et le palier
  // sortait VALIDE À ZÉRO KILO — un plateau sur rien. Aucune ligne de la base
  // ne déclenche ce chemin aujourd'hui (`charge_kg = 0` : zéro ligne sur les
  // 26 132 séries de travail, toutes mesures), mais un import peut en produire
  // à tout moment : un export Hevy écrit `0` là où la base écrit `NULL`.
  //
  // Une charge NÉGATIVE, elle, vote : −20 kg d'assistance est une charge, et
  // elle est plus lourde que −10. 124 séries en base, toutes en `charge_reps`.
  //
  // 25/12/2026 — SAUF sur une machine dont le plateau vide pèse déjà lourd (`Modele.plateauDejaLourd`, la presse inclinée) : `zeroCompte`, donné par le moteur ; 0 y vote.
  function calculerPalier(series, zeroCompte) {
    var liste = series || [];
    if (!liste.length) return null;
    var n = liste.length;
    var requis = Math.min(3, Math.ceil(n / 2));

    var compte = new Map();
    liste.forEach(function (s) {
      var kg = nombre(s.charge_kg);
      if (kg === 0 && zeroCompte !== true) return;
      compte.set(kg, (compte.get(kg) || 0) + 1);
    });

    var meilleur = null;
    compte.forEach(function (k, kg) {
      if (k >= requis && (meilleur === null || kg > meilleur)) meilleur = kg;
    });
    return meilleur;
  }

  // ── Découpage en séance-exercices ────────────────────────────────────────
  //
  // Une séance-exercice = (une séance, un exercice). C'est l'unité de tout ce
  // qui suit : le palier est la charge de travail D'UN EXERCICE DANS UNE
  // SÉANCE, jamais d'une séance entière.
  function decouperParExercice(series) {
    var paquets = new Map();
    trier(series).forEach(function (s) {
      if (!s.exercise_slug) return;
      var l = paquets.get(s.exercise_slug);
      if (l) l.push(s); else paquets.set(s.exercise_slug, [s]);
    });
    var sortie = [];
    paquets.forEach(function (liste, slug) { sortie.push({ slug: slug, series: liste }); });
    return sortie;
  }

  // Le corpus entier, séance par séance. `series` porte `session_id`.
  function seanceExercices(series) {
    var parSeance = new Map();
    (series || []).forEach(function (s) {
      if (!s || !s.session_id) return;
      var l = parSeance.get(s.session_id);
      if (l) l.push(s); else parSeance.set(s.session_id, [s]);
    });
    var sortie = [];
    parSeance.forEach(function (liste, sessionId) {
      decouperParExercice(liste).forEach(function (se) {
        sortie.push({ sessionId: sessionId, slug: se.slug, series: se.series });
      });
    });
    return sortie;
  }

  // ── §5.1 / §5.2 — l'état d'un exercice ───────────────────────────────────
  //
  // « Monte en charge » est une propriété MESURÉE PAR EXERCICE, pas une règle
  // globale : la fréquence va de 0 % (rowing debout barre) à 91 % (hip thrust
  // machine). Une règle globale casserait sur la moitié du catalogue.
  //
  // ⚠️ LES SÉRIES HORS CHAUFFE — UNE NOTION À PART, PAS LA SÉRIE DE TRAVAIL
  // (consolidation, PR 7). Tout ce qui n'est pas une chauffe : le travail, et
  // AUSSI les dégressives et les échecs. Le Python du §5.1 compte ainsi —
  // contrairement à `analyser`, qui les écarte —, et c'est la référence qui a
  // produit les chiffres de « monte en charge » : on la porte telle quelle.
  // La série de travail (`THModele.estTravail`, PR 6) est une autre notion ;
  // celle-ci ne sert qu'à `etatsExercices`, et son nom ne peut pas la faire
  // passer pour l'autre.
  function seriesHorsChauffe(series) {
    // 193-1 — ni la série de recul : elle n'est pas une série de montée, et une séance à reculs ne dilue pas la part « monte ».
    return (series || []).filter(function (s) { return s.type_serie !== CHAUFFE && s.type_serie !== RECUL && s.autre_machine !== true; });
  }

  function etatsExercices(listeSeanceExercices) {
    var stats = new Map();
    (listeSeanceExercices || []).forEach(function (se) {
      var horsChauffe = seriesHorsChauffe(se.series);
      if (horsChauffe.length < 3) return;
      var st = stats.get(se.slug) || { monte: 0, total: 0 };
      st.total += 1;
      var suivantes = horsChauffe.slice(1).map(function (s) { return nombre(s.charge_kg); });
      if (nombre(horsChauffe[0].charge_kg) < Math.max.apply(null, suivantes)) st.monte += 1;
      stats.set(se.slug, st);
    });

    var etats = {};
    stats.forEach(function (st, slug) {
      var part = st.monte / st.total;
      var etat;
      // Moins de 8 séances : AUCUNE hypothèse. Un exercice mal classé fausse
      // tous ses paliers, et 48 exercices du catalogue sont des essais uniques.
      if (st.total < SEUIL_SEANCES_ETAT) etat = ETAT_INDETERMINE;
      else if (part >= SEUIL_MONTE) etat = ETAT_MONTE;
      else if (part <= SEUIL_NE_MONTE_PAS) etat = ETAT_NE_MONTE_PAS;
      else etat = ETAT_INDETERMINE;
      etats[slug] = { etat: etat, part: part, total: st.total };
    });
    return etats;
  }

  // ── L'enchaînement complet, §4 -> §7 ─────────────────────────────────────
  //
  // Rend une DESCRIPTION, jamais une mutation : les séries reçues ne sont pas
  // touchées. Chaque série sort avec son rôle, et le palier avec les meilleures
  // reps qui y ont été tenues.
  function analyser(seriesBrutes, etatExercice, options) {
    var series = trier(seriesBrutes);
    var roles = new Map();
    var mesure = (options && options.mesure) || null;
    // 245 (A12, MOTEUR §4.1) — UNE AIDE (`exercises.charge = 'assistance'`) se note en négatif : « −30 kg » est plus facile que
    // « −20 kg ». Le seuil relatif de 75 % compare des charges et n'a aucun sens à l'envers (la série de travail elle-même passait
    // en `chauffe_probable`). Sur une aide, seules les étiquettes font une chauffe, comme au poids du corps.
    var uneAide = !!(options && options.charge === 'assistance');

    // ⚠️ LA MESURE TRANCHE AVANT TOUT LE RESTE, et elle doit donc être DONNÉE.
    // La déduire des séries — « aucune ne porte de charge » — confondrait une
    // planche avec un développé couché dont personne n'a saisi les kilos
    // (84 séries en base sont dans ce cas). L'appelant a le catalogue ; le
    // moteur ne devine pas la nature d'un exercice à partir d'un jour.
    // 268 (C) — une charge portée (fermier, traîneau, pincé) sort du moteur comme le cardio : pas de répétitions, pas de palier.
    if (mesure === 'distance_temps' || mesure === 'charge_distance' || mesure === 'charge_temps') return sortie(series, roles, null, HORS_MOTEUR, []);
    if (MESURES_SANS_CHARGE[mesure]) return sortie(series, roles, null, SANS_CHARGE, []);

    // §4 — le tag prime. Une chauffe taguée est une chauffe, point.
    var travail = [];
    series.forEach(function (s) {
      var tag = roleDuTag(s);
      if (tag) roles.set(s, tag); else travail.push(s);
    });

    // 186 — le single hors palier sort du travail AVANT toute frontière de chauffe, palier provisoire ou définitif : il ne vote pour rien.
    var horsPalier = horsPalierAuto(travail, options && options.cran);
    if (horsPalier.length) {
      horsPalier.forEach(function (s) { roles.set(s, HORS_PALIER); });
      travail = travail.filter(function (s) { return horsPalier.indexOf(s) < 0; });
    }

    if (!travail.length) return sortie(series, roles, null, AUCUNE_SERIE, []);

    var plusLourde = Math.max.apply(null, travail.map(function (s) { return nombre(s.charge_kg); }));

    // ── PASSE 1 — palier PROVISOIRE, sans aucune exclusion (§7.3) ──────────
    // Il ne sert qu'à situer la frontière de chauffe. Il ne sort pas d'ici.
    // Le plateau vide ne vote pas quand il n'est que l'échauffement de cette séance : les mêmes 75 % que toute chauffe (§4.2), son poids compris (`THModele.PLATEAU_VIDE_KG`).
    // 0, 0, 100 kg : 100 est la charge de travail ; 0, 0, 5 kg : le plateau vide a fait le travail.
    var vide = racine.THModele && racine.THModele.PLATEAU_VIDE_KG;
    var zeroCompte = !!(options && options.zeroCompte) && vide > SEUIL_CHAUFFE_PROBABLE * (vide + plusLourde);
    var palierProvisoire = calculerPalier(travail, zeroCompte);
    var indexPalier = travail.length;
    if (uneAide) {
      // 245 — aucune frontière de chauffe par les 75 % : depuis une aide, aucune série n'est une chauffe probable (la condition `!uneAide` l'écarte).
      indexPalier = 0;
    } else if (palierProvisoire !== null) {
      for (var i = 0; i < travail.length; i++) {
        if (nombre(travail[i].charge_kg) === palierProvisoire) { indexPalier = i; break; }
      }
    } else {
      // 180 (A-F-01, 28/10/2026, décision d'Aurélien) — SANS CHARGE RÉPÉTÉE, LA FRONTIÈRE EST LA PREMIÈRE SÉRIE DE TRAVAIL
      // PROBABLE (plus de 75 % de la plus lourde). Elle valait « toutes les séries » : une série légère APRÈS la
      // plus lourde (5 kg × 17 après 7,5 kg × 1) était lue comme une chauffe, et la seule série qui restait, une
      // exploration ratée, devenait le palier (MOTEUR §7.5 : « elle ne change jamais le palier du jour »). Une
      // montée de chauffe (20, 60, 100, 140, 180) reste une chauffe : elle précède la première série lourde.
      for (var j = 0; j < travail.length; j++) {
        if (nombre(travail[j].charge_kg) > SEUIL_CHAUFFE_PROBABLE * plusLourde) { indexPalier = j; break; }
      }
    }

    // §4.1 — chauffe probable : <= 75 % de la plus lourde ET AVANT la première
    // série au palier. Les deux conditions comptent : une série légère APRÈS le
    // palier est une descente de fin, pas une chauffe.
    travail.forEach(function (s, k) {
      if (!uneAide && k < indexPalier && nombre(s.charge_kg) <= SEUIL_CHAUFFE_PROBABLE * plusLourde) {
        roles.set(s, 'chauffe_probable');
      }
    });

    var retenues = travail.filter(function (s) { return !roles.has(s); });
    if (!retenues.length) return sortie(series, roles, null, TOUT_CHAUFFE, []);

    // ── §5.2 / §5.4 — la rampe ne vote pas si l'exercice « monte » ─────────
    // Elle reste une série de travail entière (volume, tonnage, historique) :
    // la seule chose qu'elle ne fait pas, c'est juger le palier du jour.
    //
    // ⚠️ ELLE SE JUGE CONTRE LE PALIER PROVISOIRE, JAMAIS CONTRE LA PLUS LOURDE
    // DES SÉRIES SUIVANTES (§5.2, corrigé le 19/09/2026). La plus lourde peut
    // être une EXPLORATION (§7.5) — une charge tentée une fois, précisément ce
    // que le palier refuse de valider. La prendre pour repère écartait une série
    // tenue AU palier. Couché du 15/09/2026, constaté sur appareil :
    // `125×4, 125×5, 130×3` -> la première était écartée parce que plus légère
    // que 130 ; il ne restait que deux séries, et le §7.2 gardait la plus lourde.
    // « Palier 130 », le jour où 130 n'avait été tenu qu'une fois. C'est 125.
    //
    // PAS DE PALIER PROVISOIRE, PAS DE RAMPE. Sans charge tenue sur la majorité,
    // il n'existe aucun repère contre lequel juger la première série, et on n'en
    // invente pas un. Ce sont les pyramides : le moteur s'y tait, et c'est voulu
    // (§7.3 — le taux de reconnaissance mesuré passe de 93-98 % à 90-92 %, parce
    // que l'ancien chiffre comptait ces faux paliers).
    //
    // UN SEUL CALCUL, DEUX USAGES (`CADRAGE-V2` §2 undecies) : `palierProvisoire`
    // vient de situer la frontière de chauffe du §4.1 juste au-dessus. Le
    // recalculer ici donnerait deux voix au même verdict.
    //
    // ⚠️ `retenues.length >= 2` a été RETIRÉ, pas oublié : la garde est désormais
    // impliquée. `travail[indexPalier]` porte exactement `palierProvisoire` et
    // n'est jamais marqué chauffe probable (celle-ci ne marque que `k <
    // indexPalier`) — il est donc toujours dans `retenues`. Si `retenues` n'avait
    // qu'un élément, ce serait lui, et `< palierProvisoire` serait faux. Une
    // garde qui ne peut pas tomber est morte, et ce fichier en a déjà enterré une
    // (cf. `meilleureSerie`).
    var etat = (etatExercice && etatExercice.etat) || ETAT_INDETERMINE;
    if (etat === ETAT_MONTE && palierProvisoire !== null &&
        nombre(retenues[0].charge_kg) < palierProvisoire) {
      roles.set(retenues[0], 'rampe');
      retenues = retenues.slice(1);
    }

    // ── §6.3 / §6.5 — descente de fin NON TAGUÉE ──────────────────────────
    // Le tag a déjà tranché les deux autres mécanismes plus haut. Ici seulement
    // la déduction : si l'avant-dernière a tenu le compte de reps AU PALIER,
    // la descente est un choix et ne vote pas ; sinon c'est de la fatigue et
    // elle reste. Le compte de référence se prend AU PALIER (§6.5) — le
    // prendre sur toutes les séries laisserait la série de montée le gonfler.
    if (retenues.length >= 3) {
      var derniere = retenues[retenues.length - 1];
      var avant = retenues[retenues.length - 2];
      if (nombre(derniere.charge_kg) < nombre(avant.charge_kg)) {
        var sansDerniere = retenues.slice(0, -1);
        var palierRef = calculerPalier(sansDerniere, zeroCompte);
        var repsRef = null;
        if (palierRef !== null) {
          sansDerniere.forEach(function (s) {
            if (nombre(s.charge_kg) !== palierRef) return;
            var r = nombre(s.reps);
            if (repsRef === null || r > repsRef) repsRef = r;
          });
        }
        // 180 (A-F-01, 28/10/2026) — UNE DESCENTE NE SE DÉDUIT QUE D'UN PALIER RÉEL : une charge tenue sur au moins deux séries
        // d'avant la dernière. Sans cela, 4 kg × 9, 6 kg × 1, 4 kg × 5 faisait de la tentative à 6 kg × 1 le « palier » (le
        // plus lourd gagne à deux voix) et de la reprise à 4 kg une « descente choisie » : un palier à 1 rep, qui nourrissait
        // la règle de bord. Ici la charge répétée (4 kg) reste le palier, la tentative une exploration.
        var repetee = false;
        if (palierRef !== null) {
          var nbRef = 0;
          sansDerniere.forEach(function (s) { if (nombre(s.charge_kg) === palierRef) nbRef++; });
          repetee = nbRef >= 2;
        }
        if (repetee && repsRef !== null && nombre(avant.reps) >= repsRef) {
          roles.set(derniere, 'descente_choisie');
          retenues = sansDerniere;
        }
      }
    }

    // ── §7.2 — palier DÉFINITIF, sur les seules séries retenues ───────────
    // `retenues` est ici l'ensemble qui VOTE : il comprend les séries que le
    // §7.5 reclassera en exploration juste après. C'est aussi l'ensemble sur
    // lequel se calcule la meilleure série — cf. `meilleureSerie`.
    var votantes = retenues.slice();
    var palier = calculerPalier(retenues, zeroCompte);

    // §7.5 — toute série plus lourde que le palier est une EXPLORATION. Elle
    // est conservée et affichée, elle nourrit l'estimation du maximum, mais
    // elle ne valide rien : on a tenté le poids du dessus pour voir.
    retenues.forEach(function (s) {
      if (palier !== null && nombre(s.charge_kg) > palier) roles.set(s, 'exploration');
      else if (!roles.has(s)) roles.set(s, 'travail');
    });

    return sortie(series, roles, palier, null, votantes);
  }

  // ── §9.17 — LE POIDS DU CORPS : UNE CHARGE QUI NE BOUGE PAS ──────────────
  //
  // Un exercice mesuré en `reps` (tractions, dips, pompes, extension du dos,
  // relevés…) n'a pas de charge en base — `charge_kg` y est NULL — et il suit
  // pourtant la consigne des charges, LA CHARGE VALANT 0 : le poids du corps.
  // C'est ce que fait cette fonction : elle rend la même description que
  // `analyser`, avec un palier de 0 et des séries à 0, et c'est ce contrat que
  // `consignePour` lit comme n'importe quel autre (« même fonction, pas une
  // copie »).
  //
  // ⚠️ ELLE N'EST PAS `analyser` AVEC DES ZÉROS, et c'est tout son objet. La
  // chaîne générique juge la chauffe sur la CHARGE (« ≤ 75 % de la plus lourde,
  // avant le palier ») et le palier sur la majorité d'une charge non nulle : à
  // zéro partout, `calculerPalier` rend `null` (« zéro n'est pas une charge »,
  // plus haut), aucune série n'est « au palier » et toutes sortent en chauffe
  // probable (0 ≤ 0,75 × 0). Sans charge, il n'y a ni rampe, ni chauffe
  // probable, ni descente choisie à deviner : seuls les TAGS de la personne
  // écartent une série (chauffe, dégressive, échec), tout le reste est du
  // travail, et le palier est 0 dès qu'une série de travail existe.
  //
  // Les séries rendues sont des COPIES à `charge_kg: 0` : l'entrée n'est jamais
  // modifiée, et rien de ce que cette description produit ne s'écrit en base —
  // une série d'un exercice en `reps` garde sa charge vide (`validerSerie`
  // n'écrit que les champs du gabarit).
  function analyserPoidsDuCorps(seriesBrutes) {
    var zero = (seriesBrutes || []).map(function (s) {
      var copie = {};
      for (var k in s) if (Object.prototype.hasOwnProperty.call(s, k)) copie[k] = s[k];
      copie.charge_kg = 0;
      return copie;
    });
    var series = trier(zero);
    var roles = new Map();
    var travail = [];
    series.forEach(function (s) {
      var tag = roleDuTag(s);
      if (tag) roles.set(s, tag); else travail.push(s);
    });
    if (!travail.length) return sortie(series, roles, null, AUCUNE_SERIE, []);
    travail.forEach(function (s) { roles.set(s, 'travail'); });
    return sortie(series, roles, 0, null, travail);
  }

  // ── §7 bis.5 — LA MEILLEURE SÉRIE ───────────────────────────────────────
  //
  // GRANDEUR DISTINCTE DU PALIER, et les deux sont vraies. Le palier est la
  // charge tenue sur la majorité des séries : c'est la grandeur du moteur, elle
  // décide de la suite. La meilleure série est ce qui a été fait de mieux ce
  // jour-là : c'est ce qu'on lit dans un journal. Ne pas en faire une seule.
  //
  // « La charge la plus lourde tenue sur AU MOINS LA MOITIÉ des reps de la
  // série la plus longue. » Aucune formule.
  //
  // Le garde-fou des reps est tout le mécanisme : il retient une dernière série
  // plus lourde à reps pleines — 127,6 × 10 après trois 122,6 × 10, qui est une
  // performance — et il écarte une exploration à 140 × 1 quand on travaille à
  // 10 reps, qui n'en est pas une.
  //
  // Elle se calcule sur les séries qui ONT VOTÉ pour le palier, explorations
  // comprises : ce sont les séries de travail retenues par le §7, après les
  // exclusions des §4, §4.1, §5 et §6. Une exploration reste une série faite ;
  // c'est le compte de reps qui décide si elle vaut d'être montrée.
  function meilleureSerie(votantes) {
    var liste = votantes || [];
    if (!liste.length) return null;

    var repsMax = null;
    liste.forEach(function (s) {
      var r = nombre(s.reps);
      if (r !== null && (repsMax === null || r > repsMax)) repsMax = r;
    });
    if (repsMax === null) return null;
    var seuil = repsMax / 2;

    var charge = null;
    liste.forEach(function (s) {
      if (nombre(s.reps) < seuil) return;
      var kg = nombre(s.charge_kg);
      if (kg !== null && (charge === null || kg > charge)) charge = kg;
    });
    if (charge === null) return null;

    // À charge égale, les MEILLEURES reps. Pas de second test du seuil ici : la
    // charge vient d'être choisie PARMI les séries qui le passent, donc au moins
    // une série à cette charge le passe, et une série plus courte à la même
    // charge ne peut pas être le maximum. Le banc de mutation l'a montré — le
    // garde-fou qui s'y trouvait était inkillable, donc mort.
    var reps = null;
    liste.forEach(function (s) {
      if (nombre(s.charge_kg) !== charge) return;
      var r = nombre(s.reps);
      if (reps === null || r > reps) reps = r;
    });
    return { charge: charge, reps: reps };
  }

  // 245 (I131, CLAUDE.md §4 ter) — sur un exercice dont la charge est `assistance`, `analyser` ne rend aucune série au rôle
  // `chauffe_probable` (MOTEUR §4.1). Le plan ne porte pas les rôles du palier : l'invariant se vérifie ICI, sur le modèle d'I87
  // dans `faits`, et rend la liste des erreurs (vide si tenu).
  function verifierI131(seriesBrutes, etatExercice, options) {
    var o = Object.assign({}, options || {}, { charge: 'assistance' });
    var r = analyser(seriesBrutes, etatExercice, o);
    var erreurs = [];
    (r.series || []).forEach(function (d, i) {
      if (d.role === 'chauffe_probable') erreurs.push('I131 — une aide ne classe aucune chauffe probable : série ' + (i + 1));
    });
    return erreurs;
  }

  function sortie(series, roles, palier, erreur, votantes) {
    var decrites = series.map(function (s) {
      return { serie: s, role: roles.get(s) || null };
    });
    var retenues = decrites.filter(function (d) { return d.role === 'travail'; })
      .map(function (d) { return d.serie; });

    // Les meilleures reps AU PALIER — « j'ai fait 122,5 × 6 ». Jamais la série
    // la plus lourde, qui peut être une exploration à une rep ou une rampe.
    var reps = null;
    if (palier !== null) {
      retenues.forEach(function (s) {
        if (nombre(s.charge_kg) !== palier) return;
        var r = nombre(s.reps);
        if (reps === null || r > reps) reps = r;
      });
    }

    return {
      palier: palier, reps: reps, erreur: erreur || null,
      // Deux grandeurs distinctes, jamais fusionnées : `palier`/`reps` pour le
      // moteur, `meilleure` pour le journal.
      meilleure: meilleureSerie(votantes),
      series: decrites, retenues: retenues, votantes: (votantes || []).slice()
    };
  }

  // ── §17.3 / §17.4 / §9.2 — la validation d'un palier ─────────────────────
  //
  // Porté ici parce que la RECETTE du §6.1 du banc l'exige telle quelle. Rien
  // d'autre ne s'en sert dans ce commit : aucune cible n'est calculée, aucune
  // consigne n'est émise. La cible est une ENTRÉE de ces fonctions.

  // §17.3 — trois crans, bandes FERMÉES : facile < 8 · dur 8 à 9,5 · max = 10.
  //
  // Le 9,5 dans `dur` est le seul arbitrage réel, et il est mesuré : le classer
  // en `max` fait basculer trois séance-exercices de « palier tenu » à « palier
  // non tenu » alors que les reps visées étaient faites. Le cran `max` veut dire
  // « plus rien en réserve » ; à 9,5 il reste quelque chose.
  function cranEffort(rpe) {
    var v = nombre(rpe);
    if (v === null) return null;
    if (v < 8) return 'facile';
    if (v <= 9.5) return 'dur';
    return 'max';
  }

  // §17.3 — LE RESSENTI, LU SUR LES MÊMES TROIS CRANS (19/09/2026).
  //
  // La saisie v2 pose un ressenti en reps restantes, EXCLUSIF du RPE : une
  // série porte l'un ou l'autre, jamais les deux (`definirEffort`, seance.js).
  // C'est la voie NORMALE, pas un cas de bord — sur 28 768 séries, 288
  // seulement portent un RPE. Un moteur qui ne lit que le RPE lit donc 99 % des
  // séries comme si personne n'y avait mis d'effort.
  //
  // La frontière est la même que celle des bandes du RPE : trois reps en
  // réserve ou plus, c'est un RPE de 7 ou moins, donc `facile` ; « reste 0 » ne
  // laisse plus rien, comme un RPE de 10, donc `max`. Entre les deux, `dur` —
  // et `reste_2` comme `reste_1` y tombent, ce que le RPE distinguerait.
  //
  // ⚠️ LES QUATRE VALEURS SONT NOMMÉES ICI, ET C'EST UNE SECONDE LISTE APRÈS
  // `THSeance.RESSENTIS`. Assumé, et voici pourquoi le §2 undecies ne s'y
  // oppose pas :
  //   · `palier.js` charge AVANT `seance.js` (index.html, 328 puis 331) : il ne
  //     pourrait lire `RESSENTIS` qu'en différé, à l'appel ;
  //   · c'est le SEUL module de la v2 sans aucune dépendance — une seule touche
  //     à `racine`, l'export tout en bas — et c'est ce qui le rend testable
  //     seul. Faire dépendre le moteur du modèle de l'écran de SAISIE
  //     inverserait la flèche : l'écran lit le moteur, pas l'inverse.
  //
  // Ce que le §2 undecies interdit vraiment, ce n'est pas que deux listes
  // existent, c'est qu'elles DÉRIVENT en silence. Un test l'en empêche : chaque
  // valeur de `THSeance.RESSENTIS` doit trouver un cran ici, sinon il tombe.
  var CRAN_DU_RESSENTI = {
    reste_3_plus: 'facile',
    reste_3_5: 'facile',     // 23/12/2026 (v2_168) : les trois réponses FINES de la recherche de charge sont de la réserve « 3 ou + » pour tout le reste
    reste_6_9: 'facile',
    reste_10_plus: 'facile',
    reste_2: 'dur',
    reste_1: 'dur',
    reste_0: 'max'
  };

  // ── LE POINT UNIQUE : une SÉRIE donne un cran ────────────────────────────
  //
  // Tout ce qui a besoin du cran passe par ici — `repsComptees` juste en
  // dessous, et demain le niveau validé (§9.2) et la preuve « effort facile »
  // du réglage Franc (§9.8). Deux lectures de l'effort finiraient par se
  // contredire sur la même série, et c'est exactement la famille de défauts que
  // l'audit v1 a cataloguée.
  //
  // ⚠️ LE RPE L'EMPORTE quand une série porte les deux. Ça ne DOIT pas arriver
  // — `definirEffort` met l'autre à `null` — mais une ligne importée ou une
  // écriture concurrente peut le produire, et le silence serait pire que
  // l'arbitrage. Le RPE gagne parce qu'il est plus précis : il sépare 8 de 9,5
  // là où « reste 2 » et « reste 1 » tombent dans le même cran.
  function cranDeSerie(serie) {
    if (!serie) return null;
    // 152 : « à l'échec » (1 rep et +) = plus rien en réserve, comme `reste_0` — le même cran, la même conséquence (68B).
    var c = cranBrut(serie);
    // « Au max » disparaît (20/11/2026, MOTEUR §9.30, I251) : l'exemption de la série « Au max » demandée à fond est retirée. Une série notée à fond
    // est à fond ; ce qui ne punit pas celui qui a fait la capacité prévue, c'est la capacité tenue du moteur (`Moteur.capaciteTenue`, I252).
    return c;
  }
  function cranBrut(serie) {
    // 152 : « à l'échec » (1 rep et +) = plus rien en réserve, comme `reste_0` — le même cran, la même conséquence (68B).
    if (aEchec(serie)) return 'max';
    var parRPE = cranEffort(serie.rpe);
    if (parRPE !== null) return parRPE;
    // `hasOwnProperty` et pas une lecture directe : `ressenti` vient de la base,
    // et `constructor` ou `__proto__` y rendraient une valeur qui n'est pas un
    // cran. Même garde que `roleDuTag` et `gabaritDe`.
    return Object.prototype.hasOwnProperty.call(CRAN_DU_RESSENTI, serie.ressenti)
      ? CRAN_DU_RESSENTI[serie.ressenti] : null;
  }

  // 154 (MOTEUR §9.26, l'effort visé) — LA RÉSERVE D'UNE SÉRIE, en reps, bornée de 0 à 3 : « à l'échec » et `reste_0` → 0,
  // `reste_N` → N, `reste_3_plus` → 3, un RPE → 10 − RPE (borné). `null` : rien de noté. Le RPE l'emporte, comme dans
  // `cranDeSerie` ; ce n'est qu'une autre lecture du même effort, au même endroit.
  // La GRILLE DE SAISIE : son haut (`reste_3_plus`) est le haut de la grille de réserve ; `PRUDENCE.reserve.grilleMax` (moteur.js) vaut ce haut, relié par
  // `tests/unit/v2-reserve-une-source.test.js` (ce module est pur et ne dépend pas du moteur).
  // 23/12/2026 (v2_168, coach en direct PR 3) : trois réponses de plus, posées PENDANT la recherche de charge seulement (`reste_3_5`, `reste_6_9`, `reste_10_plus`) ;
  // pour tout lecteur de la grille elles valent « 3 ou + » (le haut de la grille), comme `reste_3_plus` : rien d'autre ne change. `reste_3_plus` garde son sens (3 ou
  // plus, peut-être 10) pour l'historique et les séries hors recherche. Seul le calage lit la valeur fine (`resteFinDeSerie`).
  var RESERVE_DU_RESSENTI = { reste_0: 0, reste_1: 1, reste_2: 2, reste_3_plus: 3, reste_3_5: 3, reste_6_9: 3, reste_10_plus: 3 };
  var RESERVE_HAUT_DE_GRILLE = RESERVE_DU_RESSENTI.reste_3_plus;
  // La réserve FINE (en reps, milieu de la case ; « 10 ou + » est un plancher) : lue par le calage seulement. Un RPE reste borné à la grille ; `null` : rien de noté.
  var RESTE_FIN_DU_RESSENTI = { reste_0: 0, reste_1: 1, reste_2: 2, reste_3_plus: 3, reste_3_5: 4, reste_6_9: 7.5, reste_10_plus: 12 };
  // 02/01/2027 — CE QU'UNE RÉPONSE PERMET DE DIRE, au moins et au plus : « 3 ou + » veut dire 3, ou 10. Lu pour vérifier une prévision (`THBilan.verdictDePrevision`) : une
  // réponse large ne tranche que si ses deux bouts disent pareil. Un RPE est un nombre, lu tel quel (jamais borné à la grille). `null` : rien de noté.
  var BORNES_DU_RESSENTI = { reste_0: [0, 0], reste_1: [1, 1], reste_2: [2, 2], reste_3_plus: [3, Infinity], reste_3_5: [3, 5], reste_6_9: [6, 9], reste_10_plus: [10, Infinity] };
  function bornesDeReserve(serie) {
    if (!serie) return null;
    if (aEchec(serie)) return [0, 0];
    var rpe = nombre(serie.rpe);
    if (rpe !== null) return [Math.max(0, 10 - rpe), Math.max(0, 10 - rpe)];
    return Object.prototype.hasOwnProperty.call(BORNES_DU_RESSENTI, serie.ressenti) ? BORNES_DU_RESSENTI[serie.ressenti].slice() : null;
  }
  // Ce que la personne a répondu, en mots (« il t'en restait 3 à 5 ») : jamais le milieu de la case. `null` : rien de noté.
  var MOTS_DU_RESSENTI = { reste_0: '0', reste_1: '1', reste_2: '2', reste_3_plus: '3 ou +', reste_3_5: '3 à 5', reste_6_9: '6 à 9', reste_10_plus: '10 ou +' };
  function motDeReserve(ressenti) { return Object.prototype.hasOwnProperty.call(MOTS_DU_RESSENTI, ressenti) ? MOTS_DU_RESSENTI[ressenti] : null; }
  function resteFinDeSerie(serie) {
    if (!serie) return null;
    if (aEchec(serie)) return 0;
    var rpe = nombre(serie.rpe);
    if (rpe !== null) return Math.min(RESERVE_HAUT_DE_GRILLE, Math.max(0, 10 - rpe));
    return Object.prototype.hasOwnProperty.call(RESTE_FIN_DU_RESSENTI, serie.ressenti) ? RESTE_FIN_DU_RESSENTI[serie.ressenti] : null;
  }
  function reserveDeSerie(serie) {
    if (!serie) return null;
    if (aEchec(serie)) return 0;
    var rpe = nombre(serie.rpe);
    if (rpe !== null) return Math.min(RESERVE_HAUT_DE_GRILLE, Math.max(0, 10 - rpe));
    return Object.prototype.hasOwnProperty.call(RESERVE_DU_RESSENTI, serie.ressenti)
      ? RESERVE_DU_RESSENTI[serie.ressenti] : null;
  }

  // §17.4, révisé le 11/10/2026 (74) — UNE SÉRIE À FOND COMPTE SES REPS. On
  // n'enlève pas une rep réellement faite : le niveau validé, le test,
  // l'échelle, l'observation d'un pari, le bilan se lisent sur les reps faites.
  // Ce qui empêche une série à fond de faire MONTER la consigne suivante n'est
  // pas ici : ce sont les plafonds de `consigneDExercice` (moteur.js), qui
  // comparent au calcul prudent (`repsPrudentes`, ci-dessous).
  //
  // ⚠️ ELLE PREND LA SÉRIE, ET PLUS `(reps, rpe)` — changé le 19/09/2026. Le
  // cran se lit sur DEUX champs qui s'excluent, et l'arbitrage entre eux (le
  // RPE l'emporte) ne peut se faire qu'en les voyant tous les deux. Deux
  // paramètres positionnels ne le permettaient pas sans en ajouter un
  // troisième — qu'on finirait par passer dans le mauvais ordre, en silence,
  // puisque `nombre()` rend `null` sur tout ce qu'il ne comprend pas. Un objet,
  // une forme, et l'appel ne peut plus se tromper.
  function repsComptees(serie) {
    return nombre(serie && serie.reps);
  }

  // §17.4 (74) — LE CALCUL PRUDENT, la règle de 68B : une série marquée `max`
  // (RPE 10 ou `reste_0`, sans distinction — « plus rien en réserve ») compte
  // une rep de moins. Il ne décide plus seul : le moteur le calcule à côté des
  // reps faites, et ses plafonds s'en servent pour ne pas monter sur une série
  // à fond. ⚠️ C'EST SON SEUL ENDROIT (garde « une notion, un module »).
  function repsPrudentes(serie) {
    var r = nombre(serie && serie.reps);
    if (r === null) return null;
    return cranDeSerie(serie) === 'max' ? r - 1 : r;
  }

  var api = {
    SEUIL_CHAUFFE_PROBABLE: SEUIL_CHAUFFE_PROBABLE,
    SEUIL_SEANCES_ETAT: SEUIL_SEANCES_ETAT,
    SEUIL_MONTE: SEUIL_MONTE,
    SEUIL_NE_MONTE_PAS: SEUIL_NE_MONTE_PAS,
    ETAT_MONTE: ETAT_MONTE,
    ETAT_NE_MONTE_PAS: ETAT_NE_MONTE_PAS,
    ETAT_INDETERMINE: ETAT_INDETERMINE,
    // Les raisons d'une absence, nommées : un appelant qui veut distinguer
    // « par nature » de « cette fois » compare à une constante, pas à un texte.
    SANS_CHARGE: SANS_CHARGE,
    HORS_MOTEUR: HORS_MOTEUR,
    AUCUNE_SERIE: AUCUNE_SERIE,
    TOUT_CHAUFFE: TOUT_CHAUFFE,
    MESURES_SANS_CHARGE: MESURES_SANS_CHARGE,
    CHAUFFE: CHAUFFE, DEGRESSIVE: DEGRESSIVE, ECHEC: ECHEC, HORS_CALCUL: HORS_CALCUL, HORS_PALIER: HORS_PALIER, RECUL: RECUL,
    horsPalierAuto: horsPalierAuto, SEUIL_HORS_PALIER: SEUIL_HORS_PALIER,
    ROLE_DU_TAG: ROLE_DU_TAG,
    roleDuTag: roleDuTag,
    trier: trier,
    utilisable: utilisable,
    serieDeTravail: serieDeTravail,
    calculerPalier: calculerPalier,
    decouperParExercice: decouperParExercice,
    seanceExercices: seanceExercices,
    etatsExercices: etatsExercices,
    seriesHorsChauffe: seriesHorsChauffe,
    analyser: analyser,
    verifierI131: verifierI131,
    analyserPoidsDuCorps: analyserPoidsDuCorps,
    meilleureSerie: meilleureSerie,
    cranEffort: cranEffort,
    // Exportée pour le test anti-dérive SEUL : il l'énumère pour vérifier
    // qu'aucun ressenti du moteur n'a disparu de l'écran. Rien d'autre ne la
    // lit — on passe par `cranDeSerie`, qui arbitre.
    CRAN_DU_RESSENTI: CRAN_DU_RESSENTI,
    cranDeSerie: cranDeSerie,
    reserveDeSerie: reserveDeSerie,
    bornesDeReserve: bornesDeReserve,
    resteFinDeSerie: resteFinDeSerie, motDeReserve: motDeReserve,
    RESTE_FIN_DU_RESSENTI: RESTE_FIN_DU_RESSENTI,
    repsComptees: repsComptees,
    repsPrudentes: repsPrudentes
  };

  racine.THPalier = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
