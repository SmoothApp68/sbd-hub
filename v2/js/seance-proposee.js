// « LE COACH TE PROPOSE UNE SÉANCE » (25/12/2026, v2-atelier/specs/deltas/2026-12-25-seance-proposee.md).
//
// Module PUR : aucune séance ne se compose ici. Une séance proposée est UNE séance d'une vraie semaine du créateur de programme (`THConstruction`), que l'app construit
// avec le temps et le matériel d'aujourd'hui. Ce module dit quelles zones se proposent (la fiche du but, `seanceSeule`), dans quelle semaine chacune se prend, quelles
// séances de cette semaine lui correspondent (lues sur leurs exercices, jamais sur leur nom), laquelle le coach conseille, et les mots.
// Voix : « tu » est la personne, « le coach » le coach.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Semaine() { return racine.THSemaine; }
  function Deraille() { return racine.THDeraille; }

  // La semaine dont chaque zone sort. Pousser et tirer : celle de 6 séances ; à 3, le jour « pousser » porte un rowing et un curl pour équilibrer la semaine.
  var SEMAINE_DE = { tout: 3, haut: 4, bas: 4, pousser: 6, tirer: 6 };
  var NOMS = { haut: { nom: 'Haut du corps' }, bas: { nom: 'Bas du corps' }, pousser: { nom: 'Pousser', sous: 'pecs, épaules, triceps' },
               tirer: { nom: 'Tirer', sous: 'dos, biceps' }, tout: { nom: 'Tout le corps' } };
  var MUSCLES_POUSSER = ['pectoraux', 'triceps', 'deltoide_anterieur', 'deltoide_lateral'];
  var MUSCLES_TIRER = ['grand_dorsal', 'haut_du_dos', 'trapezes', 'biceps', 'avant_bras', 'deltoide_posterieur'];
  // Des conventions, aucune étude : dites comme telles dans la spec.
  var TEMPS = [30, 45, 60, 90], TEMPS_EN_PLUS = 30, TEMPS_DEFAUT = 60;
  // `EXERCICES_COURT` : ce qu'une séance courte peut compter quand la zone en a trois ou plus à `TEMPS_DEFAUT` (couché et rowing en 30 min) : c'est le temps qui manque, pas le
  // matériel. `TIENT_MIN` : l'écart qu'une durée estimée peut prendre sans que ce soit « plus long ».
  var EXERCICES_MIN = 3, EXERCICES_COURT = 2, TIENT_MIN = 5, SEANCES_AVANT_PROGRAMME = 3, MARGE_ASSISTANCE_MIN = 15, ECART_DIT_MIN = 12;
  var CARTE = 'programme_propose', GESTE = 'seance_proposee';

  function liste(x) { return Array.isArray(x) ? x : []; }
  function primaires(f) { return liste(f && f.muscles_primaires); }
  function touche(f, muscles) { return primaires(f).some(function (m) { return muscles.indexOf(m) >= 0; }); }
  // Le bas dès qu'un muscle principal est en bas (le soulevé de terre charge aussi le dos) ; le tronc va partout.
  function etageDe(f) {
    var e = primaires(f).map(function (m) { var z = Semaine().zoneDuMuscle(m); return z ? z.etage : null; });
    return e.indexOf('bas') >= 0 ? 'bas' : e.indexOf('haut') >= 0 ? 'haut' : null;
  }

  // ── Les zones ─────────────────────────────────────────────────────────────
  // `x` : { objectif (celui qui construit), simple (débutant, ou 65 ans et plus), enCours (un programme en cours) }. Rend [{ cle, nom, sous, jours, avec }] ;
  // `avec` : le but dont la semaine sert, sans les barres du programme (l'assistance), ou `null`.
  function zonesDuBut(x) {
    var f = Modele().specialiteDe(x.objectif).seanceSeule, a = f.assistance;
    var assiste = !!a && (a.quand === 'toujours' || x.enCours);
    return ((x.simple && f.simple) || (x.enCours ? f.programme : f.libre)).map(function (cle) {
      return { cle: cle, nom: f.noms[cle] || NOMS[cle].nom, sous: NOMS[cle].sous || null, jours: SEMAINE_DE[cle], avec: assiste && cle !== 'tout' ? a.avec : null };
    });
  }
  function convient(exercices, zone, catalogue) {
    var fiches = liste(exercices).map(function (e) { return (catalogue || {})[e.exercise_slug]; }), etages = fiches.map(etageDe);
    var haut = etages.indexOf('haut') >= 0, bas = etages.indexOf('bas') >= 0;
    if (zone === 'tout') return haut && bas;
    if (zone === 'bas') return bas && !haut;
    if (!haut || bas) return false;
    if (zone === 'haut') return true;
    var pousse = fiches.some(function (f) { return touche(f, MUSCLES_POUSSER); }), tire = fiches.some(function (f) { return touche(f, MUSCLES_TIRER); });
    return zone === 'pousser' ? pousse && !tire : tire && !pousse;
  }
  // Les séances de cette semaine qui travaillent cette zone.
  function versionsDe(zone, routines, catalogue) {
    return liste(routines).filter(function (rt) { return rt && convient(rt.exercices, zone, catalogue); });
  }
  // Ce qui se propose : `versions` au temps demandé, `reference()` les mêmes à `TEMPS_DEFAUT`. Une zone qui n'a jamais trois exercices n'existe pas avec ce matériel ; une zone
  // qui les a, mais pas dans ce temps, garde ses versions de deux.
  function versionsUtiles(versions, reference) {
    var auMoins = function (l, n) { return liste(l).filter(function (v) { return liste(v.exercices).length >= n; }); };
    var pleines = auMoins(versions, EXERCICES_MIN);
    if (pleines.length) return pleines;
    return auMoins(reference(), EXERCICES_MIN).length ? auMoins(versions, EXERCICES_COURT) : [];
  }
  // L'assistance : la barre des mouvements du programme n'y est pas ; le même mouvement aux haltères ou à la machine y reste.
  function sansLesBarres(rt, catalogue) {
    return Object.assign({}, rt, { exercices: liste(rt.exercices).filter(function (e) {
      return !Modele().estUneBarreDuProgramme((catalogue || {})[e.exercise_slug]);
    }) });
  }
  function tempsDeConstruction(minutes, assistance) { return assistance ? Math.min(TEMPS[TEMPS.length - 1], minutes + MARGE_ASSISTANCE_MIN) : minutes; }

  // ── Un programme en cours ─────────────────────────────────────────────────
  // Une routine faite dans les 28 derniers jours, ou un bloc de semaines ouvert. Une routine abandonnée ne compte pas. `jour` : 'AAAA-MM-JJ'.
  function programmeEnCours(x) {
    var ids = {};
    liste(x.routines).forEach(function (r) { if (r && r.id) ids[r.id] = true; });
    if (liste(x.blocs).some(function (b) { return !!b && !!b.dossier && racine.THMoteur.blocEnCours(x.blocs, b.dossier) === b; })) return true;
    var auj = new Date(x.jour + 'T12:00:00');
    return liste(x.seances).some(function (s) {
      return !!s && !!s.debut && !!ids[Modele().routineTenue(s)] && Modele().joursEntre(new Date(s.debut), auj) <= Modele().JOURS_EN_COURS;
    });
  }
  function tempsPropose(enCours, declare) {
    if (enCours) return TEMPS_EN_PLUS;
    var d = Number(declare) > 0 ? Number(declare) : TEMPS_DEFAUT;
    return TEMPS.reduce(function (a, b) { return Math.abs(b - d) < Math.abs(a - d) ? b : a; });
  }

  // ── Ce que la personne a travaillé ────────────────────────────────────────
  // `seances` : celles de `faits.semaineDuProgramme` ({ jour, slugs }). Rend { frais: { muscle: true } — trop récents pour y revenir de préférence (l'écart de la semaine
  // décalée) —, dernier: { muscle: 'AAAA-MM-JJ' }, jour, etages } : `jour` et `etages`, la dernière séance si elle est fraîche.
  function travailRecent(seances, catalogue, jour, debutant) {
    var ecart = debutant ? Deraille().ECART_DEBUTANT : Deraille().ECART, auj = new Date(jour + 'T12:00:00');
    var r = { frais: {}, dernier: {}, jour: null, etages: {} };
    liste(seances).forEach(function (s) {
      var recent = Modele().joursEntre(new Date(s.jour + 'T12:00:00'), auj) < ecart;
      liste(s.slugs).forEach(function (slug) {
        Deraille().musclesPleins((catalogue || {})[slug]).forEach(function (m) {
          if (!r.dernier[m] || r.dernier[m] < s.jour) r.dernier[m] = s.jour;
          if (recent) r.frais[m] = true;
        });
      });
      if (!recent || (r.jour !== null && r.jour > s.jour)) return;
      if (r.jour !== s.jour) { r.jour = s.jour; r.etages = {}; }
      liste(s.slugs).forEach(function (slug) { var e = etageDe((catalogue || {})[slug]); if (e) r.etages[e] = (r.etages[e] || 0) + 1; });
    });
    // Un seul exercice d'un côté, à côté de plusieurs de l'autre, ne fait pas une séance de ce côté-là.
    if (r.etages.haut && r.etages.bas) {
      if (r.etages.haut === 1 && r.etages.bas > 2) delete r.etages.haut;
      else if (r.etages.bas === 1 && r.etages.haut > 2) delete r.etages.bas;
    }
    return r;
  }

  // ── Le conseil ────────────────────────────────────────────────────────────
  // La PART des séries d'une version qui touche ces muscles : un compte donnerait toujours l'avantage aux petites zones.
  function part(exercices, muscles, catalogue) {
    var total = 0, pris = 0;
    liste(exercices).forEach(function (e) {
      var n = Modele().seriesDeLaLigne(e);
      total += n;
      if (Deraille().musclesPleins((catalogue || {})[e.exercise_slug]).some(function (m) { return muscles[m]; })) pris += n;
    });
    return total ? pris / total : 0;
  }
  function musclesDe(exercices, catalogue) {
    var m = {};
    liste(exercices).forEach(function (e) { Deraille().musclesPleins((catalogue || {})[e.exercise_slug]).forEach(function (x) { m[x] = true; }); });
    return m;
  }
  function grosMouvements(exercices, catalogue) {
    return liste(exercices).filter(function (e) { return Object.keys(racine.THEquilibres.classesDe(e.exercise_slug, catalogue)).length > 0 && primaires((catalogue || {})[e.exercise_slug]).length +
      liste(((catalogue || {})[e.exercise_slug] || {}).muscles_secondaires).length >= 3; }).length;
  }
  // De combien la séance dépasse le temps demandé, à 5 minutes près (`v.minutes`, la durée estimée ; `voulu`, le temps demandé) : 0 quand elle tient.
  function arrondie(minutes) { return Math.max(5, Math.round(minutes / 5) * 5); }
  function depasse(minutes, voulu) {
    var d = voulu > 0 && minutes > 0 ? arrondie(minutes) - voulu : 0;
    return d > TIENT_MIN ? d : 0;
  }
  // `ctx` : { frais, dernier, suivante: [exercices de la prochaine séance], catalogue, voulu }. Les versions, la plus conseillée d'abord : celle qui tient dans le temps
  // demandé (la personne l'a dit, ça passe avant tout), puis moins de muscles travaillés ces derniers
  // jours, puis moins de muscles de la prochaine séance, puis plus de gros mouvements ; à égalité, l'ordre de la semaine.
  function noter(rt, ctx) {
    var cat = ctx.catalogue, aVenir = musclesDe(ctx.suivante, cat), siens = Object.keys(musclesDe(rt.exercices, cat));
    var jours = siens.map(function (m) { return ctx.dernier[m] || ''; }).sort();
    return { rt: rt, depasse: depasse(rt.minutes, ctx.voulu), frais: part(rt.exercices, ctx.frais, cat), aVenir: part(rt.exercices, aVenir, cat), gros: grosMouvements(rt.exercices, cat), dernier: jours[jours.length - 1] || '' };
  }
  function classer(versions, ctx) {
    return liste(versions).map(function (rt, i) { return Object.assign(noter(rt, ctx), { i: i }); }).sort(function (a, b) {
      return (a.depasse - b.depasse) || (a.frais - b.frais) || (a.aVenir - b.aVenir) || (b.gros - a.gros) || (a.i - b.i);
    });
  }
  // La zone conseillée, sa clé ou `null`. `zones` : [{ cle, versions }]. Rien de lu ces derniers temps : tout le corps, s'il se propose. À égalité, la zone travaillée il y a
  // le plus longtemps.
  function zoneConseillee(zones, ctx) {
    var ouvertes = liste(zones).filter(function (z) { return liste(z.versions).length; });
    if (ouvertes.length < 2) return null;
    // Une zone dont rien ne tient dans le temps demandé ne se conseille que si aucune ne tient.
    var tiennent = ouvertes.filter(function (z) { return !classer(z.versions, ctx)[0].depasse; });
    if (tiennent.length) ouvertes = tiennent;
    if (!Object.keys(ctx.dernier).length) return ouvertes.some(function (z) { return z.cle === 'tout'; }) ? 'tout' : ouvertes.length === 1 ? ouvertes[0].cle : null;
    return ouvertes.map(function (z, i) { return Object.assign({ cle: z.cle, rang: i }, classer(z.versions, ctx)[0]); }).sort(function (a, b) {
      return (a.frais - b.frais) || (a.aVenir - b.aVenir) || (a.dernier < b.dernier ? -1 : a.dernier > b.dernier ? 1 : 0) || (a.rang - b.rang);
    })[0].cle;
  }

  // ── Les mots ──────────────────────────────────────────────────────────────
  var LE_COTE = { haut: 'le haut du corps', bas: 'les jambes' };
  function quand(jour, auj) {
    var n = Modele().joursEntre(new Date(jour + 'T12:00:00'), new Date(auj + 'T12:00:00'));
    return n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : 'avant-hier';
  }
  // Un FAIT sous les zones, jamais un reproche ni « tu n'as pas récupéré ». `zone` : la clé ; `recent` : `travailRecent` ; `suite` : { nom, zones (les muscles en commun, dits,
  // ou `null`), etages } de la prochaine séance d'un programme en cours, ou `null`.
  function faitDeLaZone(zone, recent, suite, auj) {
    var dit = [], cote = zone === 'bas' ? 'bas' : zone === 'tout' ? null : 'haut', autre = cote === 'bas' ? 'haut' : 'bas';
    if (recent.jour) {
      var h = !!recent.etages.haut, b = !!recent.etages.bas;
      if (h && b) dit.push('Tu as travaillé tout le corps ' + quand(recent.jour, auj) + '.');
      else if (h || b) {
        var fait = h ? 'haut' : 'bas';
        if (!suite || !cote || fait === cote) dit.push('Tu as travaillé ' + LE_COTE[fait] + ' ' + quand(recent.jour, auj) + (cote && fait !== cote ? ', pas ' + LE_COTE[cote] : '') + '.');
      }
    }
    if (suite) {
      if (suite.zones) dit.push(suite.nom + ', ta prochaine séance, travaille aussi ' + suite.zones + '. Tu choisiras juste après.');
      else if (cote && suite.etages[autre] && !suite.etages[cote]) dit.push((autre === 'bas' ? 'Tes jambes restent tranquilles' : 'Le haut du corps reste tranquille') + ' pour ' + suite.nom + ', ta prochaine séance.');
      else dit.push(suite.nom + ', ta prochaine séance, travaille d’autres muscles.');
    }
    return dit.join(' ');
  }
  function etagesDes(exercices, catalogue) {
    var r = {};
    liste(exercices).forEach(function (e) { var x = etageDe((catalogue || {})[e.exercise_slug]); if (x) r[x] = true; });
    return r;
  }
  // Pourquoi les barres du programme n'y sont pas, et le geste pour les faire quand même.
  function phraseDesBarres(enCours) {
    return 'Sans squat, couché ni soulevé à la barre : ' + (enCours ? 'le coach les garde pour ton programme.' : 'ils sont dans « Tout le corps ».');
  }
  // `minutes` : la durée estimée ; `voulu` : le temps demandé. Plus court ou plus long que demandé : dit, jamais rempli ni caché.
  function introDeLaSeance(n, minutes, voulu, neuve) {
    return n + ' ' + Modele().pluriel(n, 'exercice') + ', environ ' + Modele().dureeEnMinutes(arrondie(minutes)) + '.' +
      (depasse(minutes, voulu) ? ' Plus long que tes ' + Modele().dureeEnMinutes(voulu) + ' : le coach garde les mouvements principaux. Tu peux en retirer.' : '') +
      (voulu - minutes >= ECART_DIT_MIN ? ' C’est tout ce que le coach prévoit pour ces muscles en une séance.' : '') +
      (neuve ? ' Tu fais une première série, le coach t’aide à trouver ta charge.' : '');
  }
  // La question de « Copier la séance » (`Deraille.questionDeLaCopie`), dite pour une séance du coach.
  function motsDeLaQuestion(q) {
    return { titre: 'Et ' + q.nom + ', ta prochaine séance ?', texte: 'Elle travaille aussi ' + q.zones + '.',
      place: 'Celle-ci à la place de ' + q.nom, plus: 'Celle-ci en plus', conseil: 'Conseillé.' };
  }

  // ── « Tu veux en faire un programme ? » ───────────────────────────────────
  function proposees(seances) {
    return liste(seances).filter(function (s) { return !!s && liste(s.gestes).some(function (g) { return !!g && g.geste === GESTE; }); }).length;
  }
  // Une seule fois, après la 3e séance proposée, sans programme en cours. `cartes` : `profiles.cartes_semaine`. `dejaDit` : le compte au « Plus tard » du programme de
  // l'inscription, la même proposition : il en faut trois de plus.
  function carteDuProgramme(x) {
    var n = proposees(x.seances);
    if (x.enCours || (x.cartes || {})[CARTE] || n - (x.dejaDit || 0) < SEANCES_AVANT_PROGRAMME) return null;
    return { cle: CARTE, tete: 'Tu veux en faire un programme ?',
      fait: 'Tu as fait ' + n + ' séances proposées par le coach. Il peut te préparer une semaine du même genre, et te dire chaque fois quoi faire ensuite. Plus tard, c’est dans Profil, « Mon programme ».',
      oui: 'Voir ce programme', non: 'Non merci' };
  }

  // ── Ce que le coach ne sait pas encore d'un compte neuf ───────────────────
  // Les questions de l'inscription, seulement celles sans réponse. Le but seul ne suffit pas à ouvrir l'écran : sans but précis, la semaine se construit déjà.
  function manques(profil) {
    var p = profil || {}, m = ['anciennete', 'materiel'].filter(function (c) { return !p[c]; });
    return m.length && !p.objectif ? ['objectif'].concat(m) : m;
  }

  var api = {
    zonesDuBut: zonesDuBut, versionsDe: versionsDe, versionsUtiles: versionsUtiles, sansLesBarres: sansLesBarres, tempsDeConstruction: tempsDeConstruction,
    programmeEnCours: programmeEnCours, tempsPropose: tempsPropose, TEMPS: TEMPS, TEMPS_DEFAUT: TEMPS_DEFAUT, GESTE: GESTE, CARTE: CARTE,
    travailRecent: travailRecent, classer: classer, zoneConseillee: zoneConseillee, etagesDes: etagesDes,
    faitDeLaZone: faitDeLaZone, phraseDesBarres: phraseDesBarres, introDeLaSeance: introDeLaSeance, motsDeLaQuestion: motsDeLaQuestion,
    carteDuProgramme: carteDuProgramme, proposees: proposees, manques: manques
  };
  racine.THSeanceProposee = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
