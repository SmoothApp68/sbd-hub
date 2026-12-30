// v2/js/semaine.js — découpage hebdomadaire et volume par muscle.
//
// Module PUR : aucune dépendance au DOM, au réseau, au cache. Tout ce qui
// décide — où commence la semaine, dans quel jour tombe une séance, combien de
// séries chaque muscle a reçues — vit ici et se teste sans navigateur.
//
// ⚠️ FUSEAU HORAIRE. `sessions.debut` est un `timestamptz` : la base stocke un
// instant, pas une date. Toutes les lectures de calendrier se font en HEURE
// LOCALE (getDay, getDate, getMonth…), jamais en UTC. Une séance du dimanche
// 23 h chez quelqu'un en UTC+2 est stockée le dimanche 21 h UTC ; la lire en
// UTC la laisserait dimanche, mais une séance du dimanche 23 h UTC+0 lue en
// heure locale de Paris deviendrait lundi. Le seul repère qui corresponde au
// vécu de la personne est son heure locale.

(function (racine) {
  'use strict';

  // Le nom d'un jour de la semaine (0 = lundi), en tête : les jours sont écrits une fois, dans `THModele` (124).
  function nomDuJour(i) { var j = racine.THModele.JOURS_DEPUIS_LUNDI[i]; return j.charAt(0).toUpperCase() + j.slice(1); }

  // Les 18 muscles réellement présents au catalogue (REGLES-DE-COMPTAGE §3).
  // `cou` existe dans la nomenclature et reste vide — c'est voulu.
  // Les DIX-HUIT valeurs présentes en base, relevées sur les 237 exercices du
  // catalogue — c'est la liste exhaustive, pas une sélection. `cou` y figurait
  // et n'existe dans aucun exercice : retiré.
  //
  // `abducteurs` et `adducteurs` sont DEUX muscles, et leurs libellés diffèrent
  // d'une lettre. Ne pas les fusionner, ne pas en déduire une faute de frappe.
  var LIBELLES_MUSCLE = {
    abdominaux: 'Abdominaux', abducteurs: 'Abducteurs', adducteurs: 'Adducteurs',
    avant_bras: 'Avant-bras', bas_du_dos: 'Bas du dos', biceps: 'Biceps',
    deltoide_anterieur: 'Avant de l’épaule', deltoide_lateral: 'Côté de l’épaule',
    deltoide_posterieur: 'Arrière de l’épaule', fessiers: 'Fessiers',
    grand_dorsal: 'Grand dorsal', haut_du_dos: 'Haut du dos',
    ischio_jambiers: 'Ischio-jambiers', mollets: 'Mollets', pectoraux: 'Pectoraux',
    quadriceps: 'Quadriceps', trapezes: 'Trapèzes', triceps: 'Triceps'
  };

  // 30/12/2026 — CE QU'ON TAPE POUR DIRE UN MUSCLE, en plus de son libellé. Lu par la recherche d'un exercice quand aucun nom ne convient (`Routines.peutEtre`).
  var AUTRES_NOMS_MUSCLE = {
    abdominaux: 'abdos ventre', avant_bras: 'poignet bras', bas_du_dos: 'lombaires', biceps: 'bras', triceps: 'bras',
    deltoide_anterieur: 'épaules deltoïde', deltoide_lateral: 'épaules deltoïde', deltoide_posterieur: 'épaules deltoïde',
    fessiers: 'fesses', grand_dorsal: 'dos dorsaux', haut_du_dos: 'omoplates', ischio_jambiers: 'ischios cuisses jambes',
    mollets: 'jambes', pectoraux: 'pecs poitrine', quadriceps: 'cuisses jambes quads'
  };
  function motsDuMuscle(cle) { return libelleMuscle(cle) + ' ' + (AUTRES_NOMS_MUSCLE[cle] || ''); }

  // Un muscle absent de la table se rend TEL QUEL. Il ne disparaît pas — un
  // muscle escamoté fausse un relevé qu'on croit exact — et il ne prend le nom
  // d'aucun autre : la clé brute en minuscules avec ses tirets bas ne peut se
  // confondre avec aucun libellé de la table, et se voit comme ce qu'elle est,
  // une valeur que le catalogue a gagnée et que l'app ne sait pas encore nommer.
  function libelleMuscle(cle) {
    if (Object.prototype.hasOwnProperty.call(LIBELLES_MUSCLE, cle)) return LIBELLES_MUSCLE[cle];
    return String(cle == null ? '' : cle);
  }

  // LE MUSCLE DANS UNE PHRASE. Avec son article : « pour le côté de l’épaule », « pour les mollets » ; à toi : « ton grand dorsal », « tes mollets » (une partie de l’épaule se dit par sa
  // place et garde l’article). Les muscles absents de la liste se disent au pluriel. Tous masculins.
  var AU_SINGULIER = ['bas_du_dos', 'deltoide_anterieur', 'deltoide_lateral', 'deltoide_posterieur', 'grand_dorsal', 'haut_du_dos'];
  function estAuSingulier(cle) { return AU_SINGULIER.indexOf(cle) >= 0; }
  function muscleAvecArticle(cle) {
    var nom = libelleMuscle(cle), petit = nom.charAt(0).toLowerCase() + nom.slice(1);
    return !estAuSingulier(cle) ? 'les ' + petit : (/^[aeiouyéè]/.test(petit) ? 'l’' : 'le ') + petit;
  }

  function tonMuscle(cle) {
    return /^deltoide_/.test(cle) ? muscleAvecArticle(cle) : muscleAvecArticle(cle).replace(/^les /, 'tes ').replace(/^le /, 'ton ');
  }

  // Lundi 00:00:00 et dimanche 23:59:59 de la semaine contenant `date`.
  // `new Date(y, m, d)` absorbe les débordements : le 3 janvier moins 6 jours
  // remonte tout seul au 28 décembre de l'année précédente.
  function bornesSemaine(date) {
    var d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return null;
    var recul = racine.THModele.rangDansLaSemaine(d);            // 0 = lundi
    var lundi = new Date(d.getFullYear(), d.getMonth(), d.getDate() - recul, 0, 0, 0, 0);
    var dimanche = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 6, 23, 59, 59, 999);
    return { lundi: lundi, dimanche: dimanche };
  }

  function decalerSemaine(lundi, nbSemaines) {
    var l = lundi instanceof Date ? lundi : new Date(lundi);
    return bornesSemaine(new Date(l.getFullYear(), l.getMonth(), l.getDate() + (nbSemaines * 7)));
  }

  function memeSemaine(a, b) {
    var ba = bornesSemaine(a), bb = bornesSemaine(b);
    return !!ba && !!bb && ba.lundi.getTime() === bb.lundi.getTime();
  }

  // Les sept jours, du lundi au dimanche, vides compris. Un jour sans séance
  // est une information : c'est ce qu'une vue hebdomadaire apporte sur une
  // liste. Il s'affiche, il ne se juge pas (CADRAGE-V2 §3.1 bis).
  function repartirParJour(seances, lundi) {
    var bornes = bornesSemaine(lundi);
    if (!bornes) return [];
    var jours = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(bornes.lundi.getFullYear(), bornes.lundi.getMonth(), bornes.lundi.getDate() + i);
      jours.push({ date: d, nom: nomDuJour(i), seances: [] });
    }
    (seances || []).forEach(function (s) {
      if (!s || !s.debut) return;
      var d = new Date(s.debut);
      if (isNaN(d.getTime())) return;
      if (d < bornes.lundi || d > bornes.dimanche) return;
      jours[racine.THModele.rangDansLaSemaine(d)].seances.push(s);
    });
    jours.forEach(function (j) {
      j.seances.sort(function (a, b) { return String(a.debut).localeCompare(String(b.debut)); });
    });
    return jours;
  }

  // ⚠️ LE POIDS D'UN MUSCLE : UNE TABLE, ICI (65, REGLE-VOLUME §1 bis, v2_069).
  // Une série de travail compte pour un muscle selon ce qu'il fait dans
  // l'exercice : 1 s'il est principal (il produit le mouvement), ½ s'il est
  // secondaire (il aide, en raccourcissant et en s'allongeant), ¼ s'il est
  // stabilisateur (il tient la position : gainage, prise, maintien du dos).
  // Le coach (`volumeParMuscle`, `apportsParMuscle`, par `musclesDeComptage`) et le jeu la LISENT par
  // `musclesPonderes` : aucun autre endroit du code n'associe un poids à une
  // classe (garde d'architecture).
  var POIDS_DES_MUSCLES = { primaire: 1, secondaire: 0.5, stabilisateur: 0.25 };
  // 13/12/2026 (décision d'Aurélien, relecture des conventions Q-C) : le stabilisateur compte POUR RIEN dans le VOLUME (`sommeDesSeries` :
  // Henselmans, sous 40 % du stimulus = 0 ; RP : ½ pour les seuls secondaires). Le ¼ de la table reste lu par le jeu (`musclesPonderes`)
  // et par l'AFFICHAGE des abdominaux (`opt.affichage`, le bonhomme).
  var POIDS_STABILISATEUR_VOLUME = 0;
  var COLONNE_DU_ROLE = [['primaire', 'muscles_primaires'], ['secondaire', 'muscles_secondaires'],
                         ['stabilisateur', 'muscles_stabilisateurs']];

  // `[{ muscle, role, poids }]` d'un exercice du catalogue, dans l'ordre
  // principaux, secondaires, stabilisateurs. Une liste ABSENTE vaut vide : un
  // cache d'avant v2_069, un faux serveur, une ligne sans la colonne. Un muscle
  // déjà vu garde sa première classe (la base l'interdit ; la fonction s'en
  // protège) — et l'ordre donne au jeu « la plus forte contribution » d'abord.
  function musclesPonderes(exo) {
    var out = [], vus = {};
    if (!exo) return out;
    COLONNE_DU_ROLE.forEach(function (c) {
      (exo[c[1]] || []).forEach(function (m) {
        if (!m || Object.prototype.hasOwnProperty.call(vus, m)) return;
        vus[m] = true;
        out.push({ muscle: m, role: c[0], poids: POIDS_DES_MUSCLES[c[0]] });
      });
    });
    return out;
  }

  // ⚠️ LE COMPTAGE DES COMPOSÉS (convention TrainBase, 11/12/2026 ; étendue à tout compte de séries le 24/12/2026, réponse d'Aurélien du 16/12 :
  // une seule règle partout). Un exercice ne met pas plus de DEUX muscles à 1 ; ses autres muscles principaux passent à ½ (squat : quadriceps et
  // fessiers 1, adducteurs ½ ; soulevé : ischios et fessiers 1, bas du dos ½). Les adducteurs et le bas du dos passent à ½ avant tout autre, sauf
  // quand la fiche les nomme en PREMIER (fente latérale, squat cosaque : c'est leur exercice). Secondaires et stabilisateurs ne changent pas.
  // « ½ » dit « compté à moitié », jamais « non travaillé ». UNE carte, ici, lue par `sommeDesSeries` (le volume fait, les bilans, la relecture
  // d'un programme, son constructeur) et par `apportsParMuscle`. Le jeu lit `musclesPonderes` : ses points par zone ne sont pas un compte de séries.
  var PRINCIPAUX_INDIRECTS = ['adducteurs', 'bas_du_dos'];
  var PRINCIPAUX_A_1_MAX = 2;
  function musclesDeComptage(exo) {
    var base = musclesPonderes(exo);
    var prim = base.filter(function (x) { return x.role === 'primaire'; });
    if (prim.length <= PRINCIPAUX_A_1_MAX) return base;
    var ordre = prim.map(function (x, i) { return { m: x.muscle, i: i, ind: i > 0 && PRINCIPAUX_INDIRECTS.indexOf(x.muscle) >= 0 ? 1 : 0 }; })
      .sort(function (a, b) { return a.ind - b.ind || a.i - b.i; });
    var a1 = {};
    ordre.slice(0, PRINCIPAUX_A_1_MAX).forEach(function (o) { a1[o.m] = true; });
    return base.map(function (x) {
      return x.role === 'primaire' && !a1[x.muscle] ? { muscle: x.muscle, role: x.role, poids: POIDS_DES_MUSCLES.secondaire } : x;
    });
  }

  // Au centième (65) : ¼ et ¾ se gardent entiers (au dixième, 0,25 devenait 0,3
  // et 1,75 devenait 1,8). Avec des poids 1 et ½ seulement, rien ne change.
  function auCentieme(x) { return Math.round(x * 100) / 100; }

  // ⚠️ LA SOMME PONDÉRÉE, UN SEUL ENDROIT (217, CLAUDE.md §3 « une notion = une fonction câblée partout »).
  // `lignes` : `[{ exo, n }]` — la fiche du catalogue et le nombre de séries de travail qu'elle porte.
  // Rend `{ muscle: total }` brut (non arrondi) : n × le poids de `musclesDeComptage`. Le volume fait
  // (`volumeParMuscle`), le programme que le générateur compose et celui que les équilibres relisent
  // la LISENT ; aucune autre boucle n'additionne des poids de muscles. Une fiche absente ne compte pour rien.
  function sommeDesSeries(lignes, opt) {
    var total = {}, affiche = !!(opt && opt.affichage);
    (lignes || []).forEach(function (l) {
      if (!l) return;
      musclesDeComptage(l.exo).forEach(function (x) {
        if (!x.muscle) return;
        var poids = x.role === 'stabilisateur' && !(affiche && x.muscle === 'abdominaux') ? POIDS_STABILISATEUR_VOLUME : x.poids;
        if (!poids) return;
        total[x.muscle] = (total[x.muscle] || 0) + poids * l.n;
      });
    });
    return total;
  }

  // Volume par muscle : la série de travail, pondérée par `musclesDeComptage`
  // (REGLE-VOLUME-V2 §1 bis : 1, ½, ¼). Registre strictement descriptif — aucun
  // seuil, aucune comparaison : la règle de volume exige une fenêtre de trois
  // semaines actives et deux fenêtres de persistance, donc rien ne peut être
  // conclu d'une semaine isolée.
  //
  // Les activités sans charge (randonnée, course, pilates, rameur…) n'ont
  // aucun muscle au catalogue : elles ne contribuent à rien, sans qu'on ait à
  // les exclure par leur nom. La cartographie fait le filtrage elle-même — et
  // c'est mieux qu'un critère séparé, qui retirerait aussi les gainages, dont
  // les muscles sont bien renseignés.
  function volumeParMuscle(series, exercices, opt) {
    var cat = {};
    (exercices || []).forEach(function (e) { if (e && e.slug) cat[e.slug] = e; });

    var lignes = [];
    (series || []).forEach(function (s) {
      if (!racine.THModele.compteAuVolume(s)) return;
      var exo = cat[s.exercise_slug];
      if (!exo) return;
      lignes.push({ exo: exo, n: 1 });
    });
    var total = sommeDesSeries(lignes, { affichage: !!(opt && opt.affichage) });

    return Object.keys(total).map(function (m) {
      return { muscle: m, libelle: libelleMuscle(m), series: auCentieme(total[m]) };
    }).sort(function (a, b) {
      return b.series - a.series || a.libelle.localeCompare(b.libelle);
    });
  }

  // MOTEUR §14.6 (49-U16) — LE VOLUME DE CHAQUE SEMAINE, PAR MUSCLE, sur tout
  // l'historique (importées comprises) : l'entrée de la règle de volume. Un
  // seul fil : chaque semaine passe par `volumeParMuscle`, aucun second calcul
  // du volume. Les semaines vont de celle de la première séance à celle qui
  // PRÉCÈDE la semaine de `avant` (la séance qui s'ouvre), vides comprises —
  // une semaine vide est un fait que la règle lit (époques, §11.4).
  // Rend `{ [muscle]: [{ semaine: 'AAAA-MM-JJ' (lundi), active, volume }] }`.
  // Pur. Le jugement (fenêtres, seuil, place) n'est pas ici : il est au moteur.
  function semainesDeVolume(seances, series, exercices, avant) {
    var b = bornesSemaine(avant);
    if (!b) return {};
    var parSeance = {};
    (series || []).forEach(function (s) {
      if (s && s.session_id) (parSeance[s.session_id] || (parSeance[s.session_id] = [])).push(s);
    });
    var cle = function (d) {
      var deux = function (x) { return (x < 10 ? '0' : '') + x; };
      return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
    };
    var semaines = {};   // lundi → { active, series }
    var premier = null;
    (seances || []).forEach(function (s) {
      if (!s || !s.debut) return;
      var bs = bornesSemaine(s.debut);
      if (!bs || bs.lundi.getTime() >= b.lundi.getTime()) return;
      var k = cle(bs.lundi);
      var w = semaines[k] || (semaines[k] = { active: true, series: [] });
      w.series = w.series.concat(parSeance[s.id] || []);
      if (premier === null || bs.lundi.getTime() < premier.getTime()) premier = bs.lundi;
    });
    var sortie = {};
    if (premier === null) return sortie;
    var lignes = [];
    for (var l = premier; l.getTime() < b.lundi.getTime(); l = decalerSemaine(l, 1).lundi) {
      var k2 = cle(l);
      var w2 = semaines[k2];
      var v = {};
      if (w2) volumeParMuscle(w2.series, exercices).forEach(function (m) { v[m.muscle] = m.series; });
      lignes.push({ semaine: k2, active: !!w2, volume: v });
    }
    var muscles = {};
    lignes.forEach(function (x) { Object.keys(x.volume).forEach(function (m) { muscles[m] = true; }); });
    Object.keys(muscles).sort().forEach(function (m) {
      sortie[m] = lignes.map(function (x) {
        return { semaine: x.semaine, active: x.active, volume: x.volume[m] || 0 };
      });
    });
    return sortie;
  }

  // ── Zones (ECRAN-SAISIE §7 bis.10) ──────────────────────────────────────
  //
  // SIX zones, pas dix-huit muscles. Mesuré sur 52 semaines : le premier muscle
  // pèse 11 % du volume, les six premiers 52 %, les douze premiers 86 %. Il n'y
  // a PAS de longue traîne — masquer la moitié basse cacherait 48 % du volume,
  // pas du bruit. On regroupe, on ne tronque pas : la somme des six zones vaut
  // exactement celle des dix-huit muscles, et un test le vérifie.
  // 17/12/2026 (décision d'Aurélien : « tout doit être le même fil ») : HUIT groupes, UNE table, lue par le bilan (la répartition de tes
  // séries), le radar de Volume, les priorités, les plafonds, le jeu et les équilibres. `etage` : le côté haut/bas du corps (le tronc
  // va partout : `null`). Adducteurs avec les quadriceps, abducteurs avec les fessiers.
  var ZONES = [
    { cle: 'quadriceps', libelle: 'Quadriceps', etage: 'bas', muscles: ['quadriceps', 'adducteurs'] },
    { cle: 'fessiers_ischios', libelle: 'Fessiers et ischios', etage: 'bas',
      muscles: ['fessiers', 'ischio_jambiers', 'abducteurs'] },
    { cle: 'mollets', libelle: 'Mollets', etage: 'bas', muscles: ['mollets'] },
    { cle: 'dos', libelle: 'Dos', etage: 'haut', muscles: ['grand_dorsal', 'haut_du_dos', 'trapezes', 'bas_du_dos'] },
    { cle: 'poitrine', libelle: 'Pectoraux', etage: 'haut', muscles: ['pectoraux'] },
    { cle: 'epaules', libelle: 'Épaules', etage: 'haut',
      muscles: ['deltoide_anterieur', 'deltoide_lateral', 'deltoide_posterieur'] },
    { cle: 'bras', libelle: 'Bras', etage: 'haut', muscles: ['biceps', 'triceps', 'avant_bras'] },
    { cle: 'tronc', libelle: 'Abdos', etage: null, muscles: ['abdominaux'] }
  ];
  // Un muscle hors table ne disparaît pas et n'est rattaché à aucune zone au
  // hasard : il tombe dans une zone À PART, visible. Le rattacher d'office
  // fabriquerait un total faux qu'on croirait exact — c'est le même risque que
  // les libellés, en pire, parce qu'il se cache dans une somme.
  var ZONE_INCONNUE = { cle: 'hors-zone', libelle: 'Hors zone' };

  var ZONE_DE = {};
  ZONES.forEach(function (z) { z.muscles.forEach(function (m) { ZONE_DE[m] = z; }); });

  function zoneDuMuscle(muscle) { return ZONE_DE[muscle] || null; }

  // Volume par zone, à partir du volume par muscle — donc la somme est la même
  // par construction, et le test le prouve plutôt que de le supposer.
  // 26/12/2026 — les huit groupes, ceux à 0 compris, à la fin : un groupe oublié de la semaine se voit. Une semaine sans série reste vide.
  function tousLesGroupes(zones) {
    if (!zones || !zones.length) return [];
    return zones.concat(ZONES.filter(function (g) { return !zones.some(function (z) { return z.zone === g.cle; }); })
      .map(function (g) { return { zone: g.cle, libelle: g.libelle, series: 0, muscles: [], horsTable: false }; }));
  }

  function volumeParZone(series, exercices) {
    var parMuscle = volumeParMuscle(series, exercices, { affichage: true });   // le relevé par zones est un AFFICHAGE : les abdominaux gardent leur ¼
    var paquets = {}, ordre = [];

    parMuscle.forEach(function (v) {
      var z = zoneDuMuscle(v.muscle) || ZONE_INCONNUE;
      if (!paquets[z.cle]) {
        paquets[z.cle] = { zone: z.cle, libelle: z.libelle, series: 0, muscles: [],
                           horsTable: z === ZONE_INCONNUE };
        ordre.push(paquets[z.cle]);
      }
      paquets[z.cle].series += v.series;
      paquets[z.cle].muscles.push(v);
    });

    return ordre.map(function (z) {
      // Les décimales se réintroduisent à l'addition : on arrondit une fois, à
      // la fin, au centième, comme volumeParMuscle le fait pour chaque muscle.
      z.series = auCentieme(z.series);
      return z;
    }).sort(function (a, b) {
      return b.series - a.series || a.libelle.localeCompare(b.libelle);
    });
  }

  // ── La RÉPARTITION de tes séries par groupe (17/12/2026, décision d'Aurélien) ──────────────────────────────
  // Une PART, jamais un volume : « sur 100 séries, N vont au groupe ». Les groupes sont `ZONES` (une seule table). UNE règle, ici :
  // seuls les muscles PRINCIPAUX d'un exercice comptent, une série se partage à parts égales entre les groupes de ses principaux
  // (1 ÷ leur nombre : un rowing ne pèse pas deux fois sur le dos), les abdominaux gardent leur ¼ de stabilisateur. Le volume PAR MUSCLE
  // (`volumeParMuscle`, secondaires à ½) et le comptage de la semaine ne changent pas.
  // `[{ groupe, libelle, series }]`, de la plus à la moins travaillée. Un muscle hors table n'entre pas (il ne se rattache pas au hasard).
  function repartitionParGroupe(series, exercices) {
    var cat = {}, total = {};
    (exercices || []).forEach(function (e) { if (e && e.slug) cat[e.slug] = e; });
    (series || []).forEach(function (s) {
      if (!racine.THModele.compteAuVolume(s)) return;
      var exo = cat[s.exercise_slug];
      if (!exo) return;
      var gs = [];
      musclesPonderes(exo).forEach(function (x) {
        var g = zoneDuMuscle(x.muscle);
        if (!g) return;
        if (x.role === 'stabilisateur' && x.muscle === 'abdominaux') total[g.cle] = (total[g.cle] || 0) + x.poids;
        else if (x.role === 'primaire' && gs.indexOf(g) < 0) gs.push(g);
      });
      gs.forEach(function (g) { total[g.cle] = (total[g.cle] || 0) + 1 / gs.length; });
    });
    return ZONES.filter(function (g) { return total[g.cle] > 0; })
      .map(function (g) { return { groupe: g.cle, libelle: g.libelle, series: auCentieme(total[g.cle]) }; })
      .sort(function (a, b) { return b.series - a.series || a.libelle.localeCompare(b.libelle); });
  }

  // D'où vient ce 11,5 : une ligne par couple (exercice, séance), avec le
  // nombre de séries RÉELLES et l'apport. L'écart entre les deux est ce que la
  // fenêtre existe pour montrer — un muscle secondaire vaut un demi-point, un
  // stabilisateur un quart (`musclesDeComptage`). `role` dit sa classe ;
  // `secondaire` et `stabilisateur` (booléens) restent pour les lecteurs ;
  // `aMoitie` : un muscle principal compté ½ (le troisième d'un composé).
  function apportsParMuscle(muscle, series, exercices, seances) {
    var cat = {};
    (exercices || []).forEach(function (e) { if (e && e.slug) cat[e.slug] = e; });
    var quand = {};
    (seances || []).forEach(function (s) { if (s && s.id) quand[s.id] = s; });

    var paquets = {}, ordre = [];
    (series || []).forEach(function (s) {
      if (!racine.THModele.compteAuVolume(s)) return;
      var exo = cat[s.exercise_slug];
      if (!exo) return;
      var lui = musclesDeComptage(exo).filter(function (x) { return x.muscle === muscle; })[0];
      if (!lui) return;
      if (lui.role === 'stabilisateur' && muscle !== 'abdominaux') return;   // 13/12/2026 : un stabilisateur ne compte pas au volume (sauf l'affichage des abdominaux)

      var cle = s.exercise_slug + '|' + s.session_id;
      if (!paquets[cle]) {
        var seance = quand[s.session_id];
        var d = seance && seance.debut ? new Date(seance.debut) : null;
        paquets[cle] = {
          slug: s.exercise_slug, nom: exo.nom || s.exercise_slug,
          jour: d && !isNaN(d.getTime()) ? d : null,
          seriesReelles: 0, apport: 0, role: lui.role,
          secondaire: lui.role === 'secondaire', stabilisateur: lui.role === 'stabilisateur',
          aMoitie: lui.role === 'primaire' && lui.poids < POIDS_DES_MUSCLES.primaire
        };
        ordre.push(paquets[cle]);
      }
      paquets[cle].seriesReelles += 1;
      paquets[cle].apport += lui.poids;
    });

    return ordre.map(function (a) {
      a.apport = auCentieme(a.apport);
      return a;
    }).sort(function (a, b) {
      return b.apport - a.apport || a.nom.localeCompare(b.nom);
    });
  }

  // Un jour sans séance ne s'affiche pas : sur une semaine à quatre séances,
  // trois lignes vides n'apportent rien et allongent le défilement. La
  // répartition se lit déjà dans les dates des jours pleins.
  //
  // `repartirParJour` continue de rendre les SEPT jours : le modèle décrit la
  // semaine, c'est la vue qui choisit ce qu'elle montre.
  function joursAvecSeances(jours) {
    return (jours || []).filter(function (j) { return j && j.seances && j.seances.length > 0; });
  }

  // Compte brut de la semaine. Descriptif, sans commentaire.
  // ⚠️ UNE SORTIE N'A PAS DE SÉRIES DE TRAVAIL (chantier 39, C2).
  //
  // `bilanSemaine` ne filtrait que `type_serie`, jamais la NATURE de l'exercice.
  // Mesuré : 552 séries sur 467 séances — 38 % du corpus — sur 13 exercices sans
  // muscle primaire : tapis, marche, randonnée, natation, vélo. Et
  // l'incohérence était visible à l'œil nu : la carte d'une sortie REFUSE
  // d'afficher un compte de séries, et la barre juste au-dessus les additionnait.
  // `CADRAGE-V2 §2 ter` l'interdit — les sorties sont hors du périmètre du
  // moteur.
  //
  // ⚠️ LE CRITÈRE EST « PORTE DU VOLUME », PAS `estExerciceSortie`.
  //
  // `THModele.estExerciceSortie` (charge `aucune` ET mesure temporelle) couvre
  // 19 exercices du catalogue ; SIX d'entre eux portent un muscle primaire —
  // poirier, gainage, l-sit, et les trois planches. Les exclure ferait afficher
  // « 0 série de travail » sur une séance de gainage, qui en est pourtant une.
  // Le critère juste est celui que `volumeParMuscle` applique déjà sans le dire :
  // un exercice compte s'il porte du volume, c'est-à-dire s'il a au moins un
  // muscle primaire. Mesuré sur le catalogue : exactement les 13 de l'audit, et
  // aucun exercice sans muscle primaire n'échappe à `estExerciceSortie`.
  //
  // Ce n'est donc pas une seconde définition de « sortie » — c'est la règle du
  // volume, rendue explicite là où elle manquait.
  function porteDuVolume(exo) {
    return !!exo && !!(exo.muscles_primaires || []).length;
  }

  // ⚠️ COMBIEN DE SÉRIES DE TRAVAIL, ET UN SEUL ENDROIT QUI LE SAIT.
  //
  // Le chantier 39 a posé la règle sur la BARRE et l'a laissée hors de la CARTE :
  // la séance du 14/09 affichait 23 en haut et 25 sur sa carte, pour les mêmes
  // séries. Deux lecteurs, deux calculs, deux nombres — c'est très exactement la
  // maladie que `CADRAGE-V2 §2 undecies` nomme.
  //
  // Elle vit donc ici, une fois, et `THModele.resumerSeance` l'appelle pour la
  // carte. Si la carte et la barre pouvaient encore différer, c'est qu'elles
  // calculeraient au lieu de lire.
  function compteSeriesTravail(series, exercices) { return compter(series, exercices, function (s, exo) { return estSerieDeMusculation(s, exo); }); }
  // Les séries de travail PRÉVUES (une routine, une séance pas encore finie) : la même règle, une ligne « à l'échec » pas encore faite comprise.
  function compteSeriesPrevues(series, exercices) { return compter(series, exercices, function (s, exo) { return estSerieDeMusculationPrevue(s, exo); }); }
  function compter(series, exercices, regle) {
    var cat = {};
    (exercices || []).forEach(function (e) { if (e && e.slug) cat[e.slug] = e; });
    return (series || []).filter(function (s) { return regle(s, cat[s && s.exercise_slug]); }).length;
  }

  // ⚠️ UNE SÉRIE DE MUSCULATION — LA RÈGLE QUE `compteSeriesTravail` COMPTE, NOMMÉE (119, audit du 16/10/2026).
  // Une série de travail (`THModele.estTravail`) d'un exercice qui porte du volume (`porteDuVolume`). Le tapis, la
  // randonnée, le vélo n'en sont pas ; la planche et le gainage, si (CADRAGE §2 ter). `exo` : la fiche du catalogue.
  //
  // ⚠️ ON NE RETRANCHE QUE CE QU'ON CONNAÎT. Un exercice absent du catalogue — cache pas encore chargé, slug inconnu —
  // n'est pas un exercice sans muscle : c'est un exercice dont on ne sait rien. L'écarter ferait afficher « 0 série de
  // travail » au premier démarrage, ce qui serait faux d'une autre manière.
  function estSerieDeMusculation(serie, exo) {
    if (!racine.THModele.compteAuVolume(serie)) return false;
    return !(exo && !porteDuVolume(exo));
  }
  // La même règle pour une série PRÉVUE (une ligne de routine) : une série « à l'échec » dont les reps sont vides en est une (`THModele.estEchecPrevu`, 24/12/2026).
  function estSerieDeMusculationPrevue(serie, exo) {
    return estSerieDeMusculation(serie, exo) || (racine.THModele.estEchecPrevu(serie) && !(exo && !porteDuVolume(exo)));
  }

  // ⚠️ « EXERCICE FAIT » A UNE DÉFINITION PAR USAGE (119, audit du 16/10/2026, F9), chacune nommée au registre NOTIONS :
  //   · le JOURNAL (Progression « N exercices », le profil, Mes exercices, la carte de séance) : `THModele.exercicesFaits`,
  //     au moins une série de travail, cardio compris — le tapis est un exercice fait ;
  //   · le RÉCAP de fin de séance (sa tuile « exercices ») : `exercicesDeMusculation`, ci-dessous — au moins une série de
  //     musculation ; le cardio s'y dit à part, par sa durée et sa distance ;
  //   · le CLASSEMENT d'un bilan (l'exercice du mois) : `THModele.seMesureEnReps` — un exercice mesuré en reps.
  // LES SECONDES DE CARDIO D'UNE SÉRIE (23/12/2026) : UNE définition, lue par « Ta semaine » de Forme, les jours de cardio réguliers et les bilans
  // (T02/T03 Q56 B, 16/12). Une série de travail d'un exercice de nature `cardio` qui porte une durée ; 0 sinon (un exercice inconnu compris).
  function secondesDeCardio(serie, exo) {
    var d = Number(serie && serie.duree_s);
    return exo && exo.nature === 'cardio' && racine.THModele.estTravail(serie) && d > 0 ? d : 0;
  }
  // Les slugs des exercices qui ont au moins une série de musculation, dans l'ordre de leur première série.
  function exercicesDeMusculation(series, exercices) {
    var cat = {}, vus = {}, ordre = [];
    (exercices || []).forEach(function (e) { if (e && e.slug) cat[e.slug] = e; });
    (series || []).forEach(function (s) {
      if (!s || !s.exercise_slug || vus[s.exercise_slug] || !estSerieDeMusculation(s, cat[s.exercise_slug])) return;
      vus[s.exercise_slug] = true;
      ordre.push(s.exercise_slug);
    });
    return ordre;
  }

  // UNE SÉANCE DE MUSCULATION (119, audit du 16/10/2026, BILANS-V1 « à la salle ») : au moins une série de
  // musculation (`estSerieDeMusculation`). Une randonnée, un vélo, un tapis seul n'en sont pas ; une séance mixte
  // (« Rando entre amis + Pull ») en est une (CADRAGE §2 ter). Une séance sans série en cache n'en est pas une : on ne
  // dit pas ce qu'on ne sait pas. `index` : le catalogue indexé par slug (`THModele.indexerExercices`).
  function estSeanceDeMusculation(series, index) {
    var cat = index || {};
    return (series || []).some(function (s) { return !!s && estSerieDeMusculation(s, cat[s.exercise_slug]); });
  }

  // 225 — UNE ACTIVITÉ NOTÉE (un sport, une sortie) : une séance dont TOUTES les séries sont celles d'exercices hors salle de nature
  // cardio (`hors_salle`, `nature`). Elle n'a aucun muscle primaire : `porteDuVolume` est faux, elle ne compte jamais dans le volume par
  // muscle. Une séance sans série en cache n'en est pas une (on ne dit pas ce qu'on ne sait pas). `index` : le catalogue indexé par slug.
  // 24/12/2026 — un COURS aussi (yoga, pilates) : `famille` « conditionnement » et `nature` « mobilité ». Un étirement (famille `etirement`) n'en est pas un.
  function estSportOuCours(exo) {
    if (!exo) return false;
    return exo.hors_salle === true && exo.nature === 'cardio' || exo.famille === 'conditionnement' && exo.nature === 'mobilite';
  }
  function estActivite(series, index) {
    var cat = index || {}, n = 0;
    var tout = (series || []).every(function (s) {
      if (!s) return true;
      var f = cat[s.exercise_slug];
      if (!estSportOuCours(f)) return false;
      n++;
      return true;
    });
    return tout && n > 0;
  }

  function bilanSemaine(seances, series, exercices) {
    var ids = new Set((seances || []).map(function (s) { return s && s.id; }));
    var dansLaSemaine = (series || []).filter(function (s) {
      return s && ids.has(s.session_id);
    });
    return {
      nbSeances: (seances || []).length,
      nbSeriesTravail: compteSeriesTravail(dansLaSemaine, exercices)
    };
  }

  var api = {
    LIBELLES_MUSCLE: LIBELLES_MUSCLE,
    muscleAvecArticle: muscleAvecArticle,
    estAuSingulier: estAuSingulier,
    tonMuscle: tonMuscle,
    motsDuMuscle: motsDuMuscle, libelleMuscle: libelleMuscle,
    ZONES: ZONES,
    zoneDuMuscle: zoneDuMuscle,
    volumeParZone: volumeParZone,
    tousLesGroupes: tousLesGroupes,
    repartitionParGroupe: repartitionParGroupe,
    apportsParMuscle: apportsParMuscle,
    joursAvecSeances: joursAvecSeances,
    bornesSemaine: bornesSemaine,
    decalerSemaine: decalerSemaine,
    memeSemaine: memeSemaine,
    repartirParJour: repartirParJour,
    volumeParMuscle: volumeParMuscle,
    semainesDeVolume: semainesDeVolume,
    porteDuVolume: porteDuVolume,
    POIDS_DES_MUSCLES: POIDS_DES_MUSCLES,
    musclesPonderes: musclesPonderes,
    musclesDeComptage: musclesDeComptage,
    sommeDesSeries: sommeDesSeries,
    compteSeriesTravail: compteSeriesTravail,
    compteSeriesPrevues: compteSeriesPrevues,
    estSerieDeMusculation: estSerieDeMusculation,
    estSerieDeMusculationPrevue: estSerieDeMusculationPrevue,
    estSeanceDeMusculation: estSeanceDeMusculation,
    estActivite: estActivite, estSportOuCours: estSportOuCours,
    secondesDeCardio: secondesDeCardio,
    exercicesDeMusculation: exercicesDeMusculation,
    bilanSemaine: bilanSemaine
  };

  racine.THSemaine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  // `globalThis` en repli : sous l'environnement node de Jest, `self` n'existe
  // pas et `this` vaut undefined au niveau module. Les tests de fuseau ont
  // besoin de cet environnement — jsdom fige le TZ avant l'exécution du test.
})(typeof self !== 'undefined' ? self : globalThis);
