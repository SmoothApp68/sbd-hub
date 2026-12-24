// v2/js/insolites.js — les succès insolites (delta du 24/12/2026) : quand on gagne, dans quel ordre on le raconte, les heures au compteur, les titres à porter.
//
// Pur : ni horloge, ni écran, ni base, ni réseau. Les textes et les dessins vivent dans `insolites-textes.js`, la lecture d'une séance dans `faits.js`
// (`lectureDesInsolites`). Zéro point, zéro XP : `jeu.js` ne lit rien d'ici. Le coach non plus, et rien d'ici ne lit le coach (garde d'architecture).
//
// Une SÉRIE LUE `x`, du travail fait (`Modele.compteAuVolume`) :
//   slug, exo (rang de l'exercice dans la séance), mots (le nom replié, coupé aux espaces), equipement, famille (de mouvement), barre (une des quatre familles de
//   `Modele.BARRES`), bas / haut (l'étage d'un muscle principal ; abdos et bas du dos : ni l'un ni l'autre), pectoraux, mollets (muscle principal), muscu, dehors,
//   charge, elastique, reps, duree (s), distance (m), heure (0 à 23, à la validation), petitsDisques (la charge demande un disque de 1,25 kg de chaque côté)
// Une SÉANCE LUE `s` :
//   id, jour (« AAAA-MM-JJ », au début), semaine (1 lundi … 7 dimanche), heure (0 à 23, au début), minutes (null : illisible ou plus de 5 h), salle (ou null),
//   activite, muscu, machinePrise, heureRattrapee, anniversaire (« MM-JJ » ou null), series: [x]
// Un GAIN (`public.insolites`, v2_194) : { cle, gagne_le, lu }. Gagné reste gagné : une ligne ne se retire ni ne se redate jamais, seul `lu` change.
(function (racine) {
  'use strict';

  // Les médailles d'avant ce jour donnent leur titre sans annonce ; un récap de groupe d'avant ne donne pas « Haltère ego ».
  var JOUR_DE_SORTIE = '2026-12-24';

  var PAYS = ['bulgare', 'roumain', 'russe', 'nordique', 'turc', 'cubain', 'coreen', 'coreens', 'copenhague', 'spanish', 'german'];
  var ANIMAUX = { ours: 'ours', crabe: 'crabe', cobra: 'cobra', pigeon: 'pigeon', grenouille: 'grenouille', frog: 'grenouille', papillon: 'papillon', araignee: 'araignee',
    oiseau: 'oiseau', bird: 'oiseau', chien: 'chien', dog: 'chien', chat: 'chat', cat: 'chat', vache: 'vache', crevette: 'crevette', gorilla: 'gorille', donkey: 'ane',
    bug: 'insecte', inchworm: 'ver' };
  // Rangés « sans matériel » au catalogue, mais il y a quelque chose à ranger après.
  var OBJETS = ['anneaux', 'sangles', 'ballon', 'roue', 'rouleau', 'corde', 'cordes', 'box', 'lest', 'leste', 'lestes', 'lestees', 'gilet', 'harnais', 'parallettes', 'pneu',
    'traineau', 'baton', 'serviette', 'souple', 'pince', 'haies'];

  function mot(x, liste) { return x.mots.some(function (m) { return liste.indexOf(m) >= 0; }); }
  function debut(x, liste) { return liste.every(function (l, k) { return x.mots[k] === l; }); }
  function suite(x, liste) { return x.mots.some(function (m, i) { return liste.every(function (l, k) { return x.mots[i + k] === l; }); }); }
  function si(oui, jeton) { return oui ? [jeton === undefined ? 1 : jeton] : []; }
  function distincts(series, donne) { var vus = {}; series.forEach(function (x) { donne(x).forEach(function (j) { vus[j] = true; }); }); return Object.keys(vus).length; }
  function date(s) { return s.jour.slice(5); }
  function mois(s) { return s.jour.slice(5, 7); }
  // Né un 29 février : le 28, les années sans 29.
  function jourDeLAnniversaire(s) {
    var an = Number(s.jour.slice(0, 4)), bissextile = (an % 4 === 0 && an % 100 !== 0) || an % 400 === 0;
    return s.anniversaire === '02-29' && !bissextile ? '02-28' : s.anniversaire;
  }

  // Une règle se dit de deux façons.
  //   Par série : `donne(x)` (des jetons, comptés une fois chacun, ou un nombre, additionné) et `seuil` ; `cumul` : « en tout », sur tout l'historique, sinon dans la
  //     séance ; `quand(s)` : une condition de plus sur la séance.
  //   Par séance : `juge(s, avant)` ; `histoire` : elle lit les séances d'avant. `demande(x)` et `minimum` : ce qu'il faut pouvoir faire, pour ranger selon le matériel.
  //   `salle` : seulement en salle. `ailleurs` : gagnée par un autre chemin (`gagneEnGroupe`).
  // Un nouvel insolite = une règle ici, un texte, une place dans `ORDRE`, un cas gagné et un cas refusé (`v2-insolites`).
  var REGLES = {
    // ── visibles ──
    passeport: { cumul: true, seuil: 3, donne: function (x) { return si(mot(x, PAYS), x.slug); } },
    menagerie: { cumul: true, seuil: 3, donne: function (x) { return x.mots.filter(function (m) { return ANIMAUX.hasOwnProperty(m); }).map(function (m) { return ANIMAUX[m]; }); } },
    revue_de_presse: { cumul: true, seuil: 3, donne: function (x) { return si(mot(x, ['presse']), x.slug); } },
    tapis_volant: { cumul: true, seuil: 5000, donne: function (x) { return mot(x, ['tapis']) ? x.distance || 0 : 0; } },
    galere: { seuil: 1, donne: function (x) { return si(debut(x, ['rameur'])); } },
    ascenseur: { seuil: 1, donne: function (x) { return si(debut(x, ['escaliers'])); } },
    quatre_barres: { cumul: true, seuil: 4, donne: function (x) { return si(x.barre, x.barre); } },
    legende_urbaine: { minimum: 1, demande: function (x) { return si(x.muscu && x.bas && !x.haut); }, juge: function (s) {
      var l = s.series.filter(function (x) { return x.muscu && (x.bas || x.haut); });   // abdos et bas du dos ne sont ni en haut ni en bas : ils ne changent rien
      return l.length > 0 && l.every(function (x) { return x.bas && !x.haut; });        // un burpee, un thruster, un arraché sont les deux : pas « rien que pour les jambes »
    } },
    mains_poches: { minimum: 3, demande: function (x) { return si(x.muscu && x.equipement === 'aucun', x.slug); }, juge: function (s) {
      return s.series.every(function (x) { return x.equipement === 'aucun' && !x.charge && !x.elastique && !mot(x, OBJETS); }) &&
        distincts(s.series, function (x) { return si(x.muscu, x.slug); }) >= 3;
    } },
    chaise: { seuil: 1, donne: function (x) { return si(debut(x, ['chaise'])); } },
    corde_a_ton_arc: { cumul: true, seuil: 2, donne: function (x) { return si(mot(x, ['corde', 'cordes']), x.slug); } },
    ding_dong: { seuil: 1, donne: function (x) { return si(x.equipement === 'kettlebell'); } },
    un_seul_voyage: { seuil: 1, donne: function (x) { return si(mot(x, ['fermier'])); } },
    decollage: { seuil: 1, donne: function (x) {
      return si((debut(x, ['traction']) || debut(x, ['tractions'])) && !mot(x, ['negatives', 'scapulaires', 'isometriques']) && x.reps >= 1);
    } },
    longue_minute: { seuil: 60, donne: function (x) { return mot(x, ['gainage']) ? x.duree || 0 : 0; } },
    indecision: { seuil: 1, donne: function (x) { return si(mot(x, ['burpee', 'burpees'])); } },
    haltere_ego: { ailleurs: true },
    ca_roule: { seuil: 3, donne: function (x) { return si(x.equipement === 'poulie', x.slug); } },
    vite_fait: { seuil: 3, donne: function (x) { return si(x.muscu, x.slug); }, quand: function (s) { return s.minutes !== null && s.minutes >= 10 && s.minutes <= 30; } },
    table_de_cinq: { minimum: 1, demande: function (x) { return si(x.muscu); }, juge: function (s) {
      var par = {};
      s.series.forEach(function (x) { if (x.reps === 5) { var k = x.slug + ' ' + (x.charge || 0); par[k] = (par[k] || 0) + 1; } });
      return Object.keys(par).some(function (k) { return par[k] >= 5; });
    } },
    ciel_ouvert: { seuil: 1, donne: function (x) { return si(x.dehors && (['marche', 'course', 'velo'].indexOf(x.famille) >= 0 || mot(x, ['sprint']))); } },
    double_vie: { histoire: true, salle: true, juge: function (s, avant) {
      var salles = avant.map(function (a) { return a.salle; }).filter(Boolean);
      return !!s.salle && salles.length > 0 && salles[salles.length - 1] !== s.salle && salles.indexOf(s.salle) >= 0;
    } },
    cent_pompes: { cumul: true, seuil: 100, donne: function (x) { return debut(x, ['pompes']) && !mot(x, ['scapulaires']) ? x.reps || 0 : 0; } },
    squat_legal: { cumul: true, seuil: 100, donne: function (x) { return x.muscu && !x.mollets && mot(x, ['squat', 'squats']) ? 1 : 0; } },
    boomerang: { seuil: 1, donne: function (x) { return si(x.equipement === 'elastique' || x.elastique || mot(x, ['elastique', 'elastiques'])); } },
    // ── à deviner ──
    bof: { seuil: 1, donne: function (x) { return si(x.famille === 'shrug'); } },
    bricolage: { seuil: 1, donne: function (x) { return si(x.famille === 'curl_marteau'); } },
    heures_sup: { juge: function (s) { return s.heureRattrapee === true; } },
    bonjour_bonsoir: { seuil: 1, donne: function (x) { return si(x.famille === 'good_morning' && (x.heure >= 18 || x.heure < 4)); } },
    comme_un_lundi: { seuil: 1, donne: function (x) { return si(x.pectoraux); }, quand: function (s) { return s.semaine === 1; } },
    salle_attente: { salle: true, juge: function (s) { return s.machinePrise === true; } },
    trois_sept: { minimum: 1, demande: function (x) { return si(x.muscu); }, juge: function (s) {
      var n = 0, exo = null;
      return s.series.some(function (x) { n = x.reps !== 7 ? 0 : x.exo === exo ? n + 1 : 1; exo = x.exo; return n >= 3; });
    } },
    introuvables: { seuil: 1, donne: function (x) { return si(x.petitsDisques); } },
    leve_tot: { juge: function (s) { return !s.activite && s.heure >= 4 && s.heure < 7; } },
    couche_tard: { juge: function (s) { return !s.activite && (s.heure >= 22 || s.heure < 4); } },
    // ── surprises du calendrier ──
    fete_du_travail: { juge: function (s) { return s.muscu && date(s) === '05-01'; } },
    faire_le_pont: { seuil: 1, donne: function (x) { return si(debut(x, ['pont', 'fessier'])); }, quand: function (s) { return mois(s) === '05'; } },
    chat_noir: { juge: function (s) { return s.muscu && s.semaine === 5 && s.jour.slice(8) === '13'; } },
    bonne_resolution: { juge: function (s) { return date(s) === '01-01'; } },
    souffler: { juge: function (s) { return s.muscu && !!s.anniversaire && date(s) === jourDeLAnniversaire(s); } },
    hors_saison: { seuil: 1, donne: function (x) { return si(suite(x, ['pull', 'over'])); }, quand: function (s) { return mois(s) === '07' || mois(s) === '08'; } },
    double_file: { juge: function (s) { return date(s) === '12-24' || date(s) === '12-25'; } }
  };
  var CLES = Object.keys(REGLES);

  // La blague du récap : la première de cette liste parmi les gains de la séance. Les surprises, puis (`null`) une marche d'heures, puis du plus rare au plus
  // courant (combien des huit vrais comptes l'ont déjà fait, au 24/12/2026 ; à égalité, « à deviner » d'abord). Une convention.
  var ORDRE = ['souffler', 'bonne_resolution', 'double_file', 'fete_du_travail', 'faire_le_pont', 'hors_saison', 'chat_noir', null,
    'salle_attente', 'menagerie', 'chaise', 'un_seul_voyage', 'double_vie', 'bonjour_bonsoir', 'galere', 'mains_poches', 'indecision', 'revue_de_presse', 'corde_a_ton_arc',
    'table_de_cinq', 'heures_sup', 'trois_sept', 'leve_tot', 'passeport', 'tapis_volant', 'cent_pompes', 'quatre_barres', 'ding_dong', 'vite_fait', 'ciel_ouvert', 'couche_tard',
    'haltere_ego', 'squat_legal', 'boomerang', 'ascenseur', 'legende_urbaine', 'bricolage', 'comme_un_lundi', 'introuvables', 'decollage', 'longue_minute', 'ca_roule', 'bof'];
  // `gains` : des clés d'insolites et de marches (« compteur_12 »). La plus haute marche d'abord.
  function dansLOrdre(gains) {
    var rang = function (k) { var i = ORDRE.indexOf(k); return i >= 0 ? i : ORDRE.indexOf(null); };
    return gains.slice().sort(function (a, b) { return rang(a) - rang(b) || heuresDe(b) - heuresDe(a); });
  }

  // Un compteur avance séance par séance : la même règle sert à « gagné maintenant » et à « déjà fait un jour ».
  // Rend vrai si CETTE séance apporte quelque chose et que le seuil est atteint.
  function avance(etat, r, s) {
    var apporte = false;
    if (!r.cumul || !etat.jetons) { etat.jetons = {}; etat.somme = 0; }
    s.series.forEach(function (x) {
      var a = r.donne(x);
      if (typeof a === 'number') { if (a > 0) { etat.somme += a; apporte = true; } } else a.forEach(function (j) { etat.jetons[j] = true; apporte = true; });
    });
    return apporte && Math.max(etat.somme, Object.keys(etat.jetons).length) >= r.seuil;
  }

  // CE QUE LA SÉANCE GAGNE. `avant` : une fonction qui rend les séances terminées commencées avant elle, de la plus ancienne à la plus récente, appelée seulement si une
  // règle en a besoin ; `null` quand ce téléphone n'a pas encore lu tout l'historique du compte : les règles qui le lisent attendent (un cumul, la prochaine séance
  // qui y ajoute quelque chose ; « Double vie », le prochain retour d'une autre salle). `acquis` : `{ cle: … }`.
  function gagnes(s, avant, acquis) {
    var lues = null;
    if (!s.series.length) return [];   // une séance sans une seule série faite ne gagne rien
    return CLES.filter(function (cle) {
      var r = REGLES[cle], etat = {}, histoire = r.cumul || r.histoire;
      if (acquis[cle] || r.ailleurs || (histoire && !avant) || (r.quand && !r.quand(s))) return false;
      if (r.cumul && !avance({}, { donne: r.donne, seuil: 0 }, s)) return false;   // rien dans cette séance : l'historique ne se relit pas
      if (histoire && !lues) lues = avant();
      if (r.juge) return r.juge(s, lues || []);
      if (r.cumul) lues.forEach(function (a) { avance(etat, r, a); });
      return avance(etat, r, s);
    });
  }

  // « DÉJÀ FAIT LE … » : pour chaque règle, le jour de la première séance qui la remplit. `toutes` : de la plus ancienne à la plus récente.
  function dejaFaits(toutes) {
    var jours = {}, etats = {};
    toutes.forEach(function (s, i) {
      if (!s.series.length) return;
      CLES.forEach(function (cle) {
        var r = REGLES[cle];
        if (jours[cle] || r.ailleurs || (r.quand && !r.quand(s))) return;
        if (r.juge ? r.juge(s, r.histoire ? toutes.slice(0, i) : []) : avance(etats[cle] = etats[cle] || {}, r, s)) jours[cle] = s.jour;
      });
    });
    return jours;
  }

  // POSSIBLE AVEC CE MATÉRIEL. `fiches` : les exercices permis (`Profil.estHorsDeMaSalle`, `Profil.ecartesDe`), lus comme des séries faites, chiffres au large.
  function possibles(fiches, enSalle) {
    return CLES.filter(function (cle) {
      var r = REGLES[cle], f = r.demande || r.donne, vus = {}, nombre = false;
      if (r.salle && !enSalle) return false;
      if (!f) return true;
      fiches.forEach(function (x) { var a = f(x); if (typeof a === 'number') nombre = nombre || a > 0; else a.forEach(function (j) { vus[j] = true; }); });
      return nombre || Object.keys(vus).length >= (r.minimum || r.seuil);
    });
  }

  // LE GROUPE (« Haltère ego ») : la personne et au moins un autre membre ont fait une série. `membres` : ceux du récap du groupe (`{ moi, series }`).
  function gagneEnGroupe(membres) {
    var faits = (membres || []).filter(function (m) { return !!m && Number(m.series) >= 1; });
    return faits.some(function (m) { return m.moi === true; }) && faits.some(function (m) { return m.moi !== true; });
  }

  // LES HEURES. `seances` : `faits.heuresParSeance`, `[{ id, jour, ms }]`, de la plus ancienne à la plus récente. Rend le total et chaque marche, avec sa séance.
  var MARCHES = [1, 5, 12, 24, 35, 100, 168, 365, 730, 1000, 1607], HEURE = 3600000, MARCHE = 'compteur_';
  function heuresDe(cle) { return String(cle).indexOf(MARCHE) === 0 ? Number(cle.slice(MARCHE.length)) : 0; }
  function compteur(seances) {
    var total = 0, marches = [];
    seances.forEach(function (s) {
      var avant = total;
      total += s.ms;
      MARCHES.forEach(function (h) { if (avant < h * HEURE && total >= h * HEURE) marches.push({ cle: MARCHE + h, heures: h, jour: s.jour, id: s.id }); });
    });
    return { heures: Math.floor(total / HEURE), marches: marches };
  }

  // LES TITRES. `parType` : `{ lourde: 12, … }` (`faits.repartitionDesMedailles`) ; `insolites` : combien sont gagnés (surprises comprises, heures non). Des conventions.
  var TITRE = 'titre_', TITRE_COLLECTION = TITRE + 'insolites_', TITRE_COUTEAU = TITRE + 'couteau';
  var SEUILS = { lourde: 10, force: 10, serie: 10, reps: 10, corps: 10, distance: 10, temps: 5, allure: 5, marche: 5, etages: 5, aide: 5 };
  var COUTEAU = { types: 5, medailles: 3 }, COLLECTION = [5, 10, 15];
  var TYPES = Object.keys(SEUILS);
  var A_PORTER = TYPES.map(function (k) { return TITRE + k; }).concat(TITRE_COUTEAU, COLLECTION.map(function (k) { return TITRE_COLLECTION + k; }));
  function titres(parType, insolites) {
    var n = function (k) { return parType[k] || 0; };
    return TYPES.filter(function (k) { return n(k) >= SEUILS[k]; }).map(function (k) { return TITRE + k; })
      .concat(TYPES.filter(function (k) { return n(k) >= COUTEAU.medailles; }).length >= COUTEAU.types ? [TITRE_COUTEAU] : [])
      .concat(COLLECTION.filter(function (k) { return insolites >= k; }).map(function (k) { return TITRE_COLLECTION + k; }));
  }
  // LE TITRE PORTÉ, la seule fonction qui choisit : celui que la personne a choisi (`profiles.titre_actif`, si c'est la clé d'un titre connu : la v1 y rangeait les
  // siens), sinon celui du niveau, sinon rien. Elle ne vérifie pas qu'il est gagné : sur un téléphone neuf, le nom clignoterait en attendant la lecture.
  function titrePorte(profil, titreDuNiveau) {
    var choisi = profil && profil.titre_actif;
    return A_PORTER.indexOf(choisi) >= 0 ? choisi : titreDuNiveau || null;
  }

  // ── Les gains, une liste de lignes `{ cle, gagne_le, lu }` qu'on remplace, jamais qu'on modifie ──
  function parCle(lignes) { var r = {}; (lignes || []).forEach(function (l) { if (l && l.cle) r[l.cle] = l; }); return r; }
  function nombre(lignes) { return (lignes || []).filter(function (l) { return REGLES.hasOwnProperty(l.cle); }).length; }
  // Les cartes à retourner, la plus récente d'abord. Un titre n'a pas de carte : ouvrir l'écran Titres suffit.
  function faceCachee(lignes) {
    var g = parCle((lignes || []).filter(function (l) { return !l.lu && l.cle.indexOf(TITRE) !== 0; }));
    return dansLOrdre(Object.keys(g)).map(function (k, i) { return { k: k, i: i }; })
      .sort(function (a, b) { return g[a.k].gagne_le === g[b.k].gagne_le ? a.i - b.i : g[a.k].gagne_le < g[b.k].gagne_le ? 1 : -1; }).map(function (e) { return e.k; });
  }
  function titresNouveaux(lignes) { return (lignes || []).filter(function (l) { return !l.lu && l.cle.indexOf(TITRE) === 0; }).map(function (l) { return l.cle; }); }

  // À « TERMINER » : les lignes neuves. `seance` : la séance lue ; `avant` : comme pour `gagnes` ; `heures` : les séances du compteur, celle-ci comprise, ou `null` tant
  // que tout l'historique n'est pas lu ; `lignes` : les gains qu'on a. Une marche franchie par une séance d'AVANT (la sortie, un import) se pose déjà lue, sans annonce.
  function aLaFin(o) {
    var s = o.seance, acquis = parCle(o.lignes);
    return gagnes(s, o.avant, acquis).map(function (cle) { return { cle: cle, gagne_le: s.jour, lu: false }; })
      .concat((o.heures ? compteur(o.heures).marches : []).filter(function (m) { return !acquis[m.cle]; })
        .map(function (m) { return { cle: m.cle, gagne_le: m.jour, lu: m.id !== s.id }; }));
  }
  // Le compte des médailles se fait par fenêtres d'un mois au plus, de la première séance à aujourd'hui (bornes comprises, « AAAA-MM-JJ ») ; le mois de la sortie se
  // coupe à son jour. `avant` : la fenêtre est toute d'avant la sortie.
  function fenetres(premier, dernier) {
    var r = [], de = premier, veille = new Date(Date.parse(JOUR_DE_SORTIE) - 24 * HEURE).toISOString().slice(0, 10);
    while (de && dernier && de <= dernier) {
      var fin = de.slice(0, 7) + '-31', an = Number(de.slice(0, 4)), m = Number(de.slice(5, 7));
      if (de < JOUR_DE_SORTIE && fin >= JOUR_DE_SORTIE) fin = veille;
      if (fin > dernier) fin = dernier;
      r.push({ de: de, a: fin, avant: fin < JOUR_DE_SORTIE });
      de = fin === veille ? JOUR_DE_SORTIE : m === 12 ? (an + 1) + '-01-01' : an + '-' + ('0' + (m + 1)).slice(-2) + '-01';
    }
    return r;
  }
  // Le compte fini, les titres neufs. `avant`, `tout` : `{ type: n }`. Atteint avec les seules médailles d'avant la sortie : posé déjà lu.
  function titresNeufs(o) {
    var acquis = parCle(o.lignes), anciens = titres(o.avant, 0);
    return titres(o.tout, nombre(o.lignes)).filter(function (k) { return !acquis[k]; })
      .map(function (k) { return { cle: k, gagne_le: o.jour, lu: anciens.indexOf(k) >= 0 }; });
  }
  // Retourner des cartes : `{ lignes, lues }`, `lues` : celles qui changent.
  function lire(lignes, cles) {
    var lues = [];
    var neuves = (lignes || []).map(function (l) {
      if (l.lu || cles.indexOf(l.cle) < 0) return l;
      var x = Object.assign({}, l, { lu: true });
      lues.push(x);
      return x;
    });
    return { lignes: neuves, lues: lues };
  }
  function ajouter(lignes, neuves) {
    var g = parCle(lignes);
    return (lignes || []).concat((neuves || []).filter(function (l) { return !g[l.cle]; }));
  }
  // DEUX TÉLÉPHONES. L'union des deux côtés : la date de la base gagne, une carte lue d'un côté est lue. `aPoser` : ce que la base n'a pas, ou n'a pas encore « lu », hors
  // de ce qui attend déjà dans la file (`enFile`, des lignes).
  function fondre(lignes, deLaBase, enFile) {
    var ici = parCle(lignes), base = parCle(deLaBase), attend = {};
    (enFile || []).forEach(function (l) { attend[l.cle] = Math.max(attend[l.cle] || 0, l.lu ? 2 : 1); });
    var toutes = Object.keys(Object.assign({}, base, ici)).map(function (k) {
      var b = base[k], i = ici[k];
      return { cle: k, gagne_le: (b || i).gagne_le, lu: !!((b && b.lu) || (i && i.lu)) };
    });
    return { lignes: toutes, aPoser: toutes.filter(function (l) { return (!base[l.cle] || (l.lu && !base[l.cle].lu)) && (attend[l.cle] || 0) < (l.lu ? 2 : 1); }) };
  }

  // ── Prêt à dessiner ──
  // LA COLLECTION. `textes` : `Textes.INSOLITES` ; `permis` : `possibles(…)`, ou `null` (matériel inconnu : tout) ; `faits` : `dejaFaits(…)`.
  // Une case : `{ cle, etat, le, fait }`. `etat` : `gagne` (retournée), `cachee` (gagné, pas retourné), `non`. `fait`, seulement si elle n'est pas gagnée : le jour où
  // c'est arrivé ; pour un secret, seulement `true` : ni sa condition ni sa date ne sortent d'ici. Ce que le matériel ne permet pas passe dans `autres`, hors du compte.
  function collection(o) {
    var g = parCle(o.lignes), faits = o.faits || {};
    var cases = o.textes.map(function (t) {
      var l = g[t.cle], secret = t.famille === 'secret';
      return { cle: t.cle, famille: t.famille, etat: !l ? 'non' : l.lu ? 'gagne' : 'cachee', le: l ? l.gagne_le : null, fait: l || !faits[t.cle] ? null : secret ? true : faits[t.cle] };
    });
    var permise = function (c) { return c.etat !== 'non' || !o.permis || o.permis.indexOf(c.cle) >= 0; };
    var groupe = function (famille) {
      var liste = cases.filter(function (c) { return c.famille === famille && permise(c); });
      return { n: liste.filter(function (c) { return c.etat !== 'non'; }).length, sur: liste.length, cases: liste };
    };
    var visibles = groupe('visible'), secrets = groupe('secret'), surprises = cases.filter(function (c) { return c.famille === 'surprise'; });
    return { n: visibles.n + secrets.n, sur: visibles.sur + secrets.sur, aRetourner: faceCachee(o.lignes), visibles: visibles, secrets: secrets,
      surprises: surprises.filter(function (c) { return c.etat === 'gagne'; }), resteDesSurprises: surprises.some(function (c) { return c.etat === 'non'; }),
      autres: cases.filter(function (c) { return c.famille !== 'surprise' && !permise(c); }) };
  }
  // AU COMPTEUR : l'union des marches écrites et des marches calculées, de la plus haute à la plus basse. `null` sans une heure de musculation. Le jour vient des séances,
  // comme le total : un import de trois ans date la première heure d'il y a trois ans. La ligne écrite ne le dit que si les séances ne le disent plus (effacées).
  function auCompteur(seances, lignes) {
    var c = compteur(seances), g = parCle(lignes), jour = {}, comptees = seances.filter(function (s) { return s.ms > 0; });
    c.marches.forEach(function (m) { jour[m.cle] = m.jour; });
    var marches = MARCHES.map(function (h) { var k = MARCHE + h; return { cle: k, heures: h, le: jour[k] || (g[k] ? g[k].gagne_le : null) }; }).filter(function (m) { return m.le; });
    if (!marches.length) return null;
    return { heures: c.heures, depuis: comptees.length ? comptees[0].jour : null, marches: marches.reverse(), finies: marches.length === MARCHES.length };
  }
  // LES TITRES : les gagnés, puis « Pas encore ». `types` : `{ type: n }`, ou `null` tant que le compte n'est pas fini : pas de « Pas encore » alors. Un type sans aucune
  // médaille ne se montre pas, le couteau suisse seulement une fois gagné. `manque` : `{ medailles, type }` ou `{ insolites }`.
  function titresAMontrer(o) {
    var g = parCle(o.lignes);
    var manque = function (k) {
      if (!o.types || k === TITRE_COUTEAU) return null;
      if (k.indexOf(TITRE_COLLECTION) === 0) return { insolites: Number(k.slice(TITRE_COLLECTION.length)) };
      var type = k.slice(TITRE.length);
      return o.types[type] ? { medailles: SEUILS[type], type: type } : null;
    };
    return A_PORTER.filter(function (k) { return g[k]; }).map(function (k) { return { cle: k, manque: null }; })
      .concat(A_PORTER.filter(function (k) { return !g[k] && manque(k); }).map(function (k) { return { cle: k, manque: manque(k) }; }));
  }

  var api = { JOUR_DE_SORTIE: JOUR_DE_SORTIE, REGLES: REGLES, CLES: CLES, ORDRE: ORDRE, MARCHES: MARCHES, SEUILS: SEUILS, COLLECTION: COLLECTION, A_PORTER: A_PORTER,
    dansLOrdre: dansLOrdre, gagnes: gagnes, dejaFaits: dejaFaits, possibles: possibles, gagneEnGroupe: gagneEnGroupe, compteur: compteur, titres: titres, titrePorte: titrePorte,
    nombre: nombre, faceCachee: faceCachee, titresNouveaux: titresNouveaux, aLaFin: aLaFin, fenetres: fenetres, titresNeufs: titresNeufs, lire: lire, ajouter: ajouter, fondre: fondre,
    collection: collection, auCompteur: auCompteur, titresAMontrer: titresAMontrer };
  racine.THInsolites = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
