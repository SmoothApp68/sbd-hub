// « UN AUTRE SPORT À CÔTÉ » (26/12/2026, v2-atelier/specs/deltas/2026-12-26-un-autre-sport-a-cote.md).
//
// Module PUR : le sport que la personne fait à côté, ce qu'il fatigue, ce que ça change à la séance du jour et à ses séances de jambes, et les mots.
//   · `lire(texte)` : le sport tapé, reconnu dans une liste écrite par nous (hors ligne, toujours la même réponse) ; inconnu, on demande, on ne devine jamais ;
//   · `reponse(cartes)` : `cartes_semaine.autre_sport`, validée ; un seul lecteur de cette forme ;
//   · `seanceDuJour(routines, faits)` : la séance qui attend quand le sport est aujourd'hui ou demain, une fois, jamais deux ;
//   · `changements(routines, faits)` : « Mon sport d'abord », la même forme que `Priorite.changements` ; l'inverse est `Priorite.defaire`.
// Un titre ou un bouton dit « mon », une phrase du coach dit « ton ».
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Priorite() { return racine.THPriorite; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }

  var CARTE = 'autre_sport';
  var JAMBES = 'jambes', HAUT = 'haut', TOUT = 'tout', PEU = 'peu';
  var AUTRE = 'autre', MUSCU = 'muscu', SPORT = 'sport', CHANGE = 'change';

  // Les réponses de l'écran. `faire` : « tu fais du trail ».
  var SPORTS = Object.freeze([
    { cle: 'course', libelle: 'Course à pied', nom: 'course', mon: 'Ma course', faire: 'de la course', zone: JAMBES },
    { cle: 'trail', libelle: 'Trail', nom: 'trail', mon: 'Mon trail', faire: 'du trail', zone: JAMBES },
    { cle: 'velo', libelle: 'Vélo', nom: 'vélo', mon: 'Mon vélo', faire: 'du vélo', zone: JAMBES },
    { cle: 'randonnee', libelle: 'Randonnée', nom: 'randonnée', mon: 'Ma randonnée', faire: 'de la randonnée', zone: JAMBES },
    { cle: 'equipe', libelle: 'Foot, basket, rugby', nom: 'sport d’équipe', mon: 'Mon sport d’équipe', faire: 'un sport d’équipe', zone: JAMBES },
    { cle: 'escalade', libelle: 'Escalade', nom: 'escalade', mon: 'Mon escalade', faire: 'de l’escalade', zone: HAUT },
    { cle: 'natation', libelle: 'Natation', nom: 'natation', mon: 'Ma natation', faire: 'de la natation', zone: HAUT },
    { cle: AUTRE, libelle: 'Autre', nom: 'autre sport', mon: 'Mon sport', faire: 'un autre sport', zone: null }
  ]);
  var FATIGUES = Object.freeze([
    { cle: JAMBES, libelle: 'Les jambes', dit: 'surtout les jambes' },
    { cle: HAUT, libelle: 'Le haut du corps', dit: 'surtout le haut du corps' },
    { cle: TOUT, libelle: 'Tout', dit: 'tout le corps' },
    { cle: PEU, libelle: 'Pas grand-chose', dit: 'pas grand-chose' }
  ]);
  function trouver(table, cle) { return table.filter(function (x) { return x.cle === cle; })[0] || null; }

  // ── Reconnaître un sport tapé ────────────────────────────────────────────
  // Le classement est une CONVENTION (seuls la course et le vélo sont étayés). La réponse de la personne passe devant.
  var CONNUS = {
    jambes: 'course|course à pied|running|footing|jogging|marathon|semi marathon|trail|ultra trail|vélo|cyclisme|VTT|gravel|spinning|BMX|triathlon|duathlon|randonnée|rando|marche|marche nordique|foot|football|futsal|basket|basketball|rugby|handball|hand|hockey|ski|ski de fond|ski de rando|snowboard|patinage|roller|skate|danse|zumba|step|badminton|squash|tennis|padel|volley|volleyball|ultimate|athlétisme|sprint|équitation|cheval|escrime|surf|wingfoil|parkour',
    haut: 'escalade|bloc|grimpe|via ferrata|natation|piscine|crawl|kayak|canoë|paddle|judo|JJB|jiu jitsu|ju jitsu|lutte|grappling|baseball|kitesurf|planche à voile|water polo|pole dance|gymnastique|lancer',
    tout: 'crossfit|hyrox|boxe|boxe thaï|muay thaï|kick boxing|MMA|karaté|taekwondo|krav maga|aviron|rameur|circuit training|HIIT',
    peu: 'yoga|pilates|aquagym|golf|tir à l’arc|tennis de table|ping pong|pétanque|pêche'
  };
  var NOM_MAX = 30;
  function normaliser(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ')
      .replace(/\b(du|de la|de|des|le|la|les|l|d|en|salle|je fais)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var INDEX = [].concat.apply([], Object.keys(CONNUS).map(function (zone) {
    return CONNUS[zone].split('|').map(function (nom) { return { cle: normaliser(nom), nom: nom, zone: zone }; });
  }));
  function distance(a, b) {
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p.push(j);
    for (i = 1; i <= a.length; i++) {
      var c = [i];
      for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0));
      p = c;
    }
    return p[b.length];
  }
  // Le nom écrit par la personne, prêt à être relu : une ligne, court, sans « je fais du ».
  function nomPropre(texte) {
    return String(texte || '').replace(/\s+/g, ' ').trim().replace(/^je fais (du |de la |de l[’']|des )?/i, '').slice(0, NOM_MAX).trim();
  }
  // `{ nom, zone }`, ou `null` : le coach ne connaît pas ce sport. Le nom entier, puis un sport contenu dans la phrase (le plus long), puis une faute de frappe (une lettre dès cinq, deux au-delà de huit).
  function lire(texte) {
    var s = normaliser(texte);
    if (!s) return null;
    var exact = INDEX.filter(function (x) { return x.cle === s; })[0];
    if (exact) return { nom: exact.nom, zone: exact.zone };
    var dedans = INDEX.filter(function (x) { return (' ' + s + ' ').indexOf(' ' + x.cle + ' ') >= 0; }).sort(function (a, b) { return b.cle.length - a.cle.length; })[0];
    if (dedans) return { nom: nomPropre(texte).toLowerCase(), zone: dedans.zone };
    if (s.length < 5) return null;
    var proche = INDEX.filter(function (x) { return x.cle.length >= 5; }).map(function (x) { return { x: x, d: distance(s, x.cle) }; })
      .filter(function (y) { return y.d <= (s.length > 8 ? 2 : 1); }).sort(function (a, b) { return a.d - b.d; })[0];
    return proche ? { nom: proche.x.nom, zone: proche.x.zone } : null;
  }

  // ── La réponse ───────────────────────────────────────────────────────────
  // `cartes_semaine.autre_sport` : `{ non: true, le }`, ou `{ sport, nom, zone, jours, dabord, le, ops, garde, depuis }`.
  //   `nom`, `zone` : pour « Autre » seulement (`zone` : dite par la personne, elle passe devant la liste) ; `jours` : [1…7] (lundi = 1), ou 'change' ;
  //   `dabord` : 'muscu' ou 'sport', absent quand la question ne se pose pas ; `ops` : ce que « Mon sport d'abord » a changé (`depuis` : ce jour-là) ; `garde` : le dossier dont elle a gardé les séances.
  function joursValides(j) {
    if (j === CHANGE) return CHANGE;
    var l = liste(j).filter(function (x, i, t) { return x >= 1 && x <= 7 && x % 1 === 0 && t.indexOf(x) === i; }).sort();
    return l.length ? l : null;
  }
  // `null` : jamais répondu (ou une forme qu'on ne sait pas lire). La zone rendue est celle qui compte : dite, sinon reconnue.
  function reponse(cartes) {
    var c = possede(cartes, CARTE) ? cartes[CARTE] : null;
    if (!c || typeof c !== 'object') return null;
    if (c.non === true) return { non: true };
    var s = trouver(SPORTS, c.sport), jours = joursValides(c.jours);
    if (!s || !jours) return null;
    var lu = s.cle === AUTRE ? lire(c.nom) : null, dite = trouver(FATIGUES, c.zone);
    var zone = s.zone || (dite && dite.cle) || (lu && lu.zone) || null;
    if (!zone) return null;
    return Object.assign({}, c, { mots: motsDe(s, c.nom, lu), jours: jours, zone: zone, dabord: dAbordPossible(zone) && c.dabord === SPORT ? SPORT : MUSCU, ops: liste(c.ops) });
  }
  function motsDe(s, texte, lu) {
    var nom = s.cle !== AUTRE ? s.nom : lu ? lu.nom : nomPropre(texte) || s.nom;
    return { nom: nom, mon: s.mon, ton: s.mon.replace(/^M/, 't'), faire: s.faire };
  }
  // LE BROUILLON DE L'ÉCRAN (`Questionnaire`) : les réponses en cours, une clé par question. `as_jours` : une liste, ou 'change'.
  function brouillon(cartes) {
    var c = possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : {}, r = reponse(cartes);
    return { autre_sport: r === null ? null : r.non ? 'non' : 'oui', as_sport: r && !r.non ? c.sport : null, as_nom: r && !r.non && c.nom ? c.nom : null, as_zone: r && !r.non && c.zone ? c.zone : null,
             as_jours: r && !r.non ? r.jours : [], as_dabord: r && !r.non && c.dabord ? c.dabord : null };
  }
  // Ce que le brouillon dit déjà, sans attendre les jours : `{ mots, zone }`, `zone` à `null` quand le sport tapé est inconnu ; `null` sans sport.
  function sportDuBrouillon(b) {
    var s = trouver(SPORTS, b.as_sport), lu = s && s.cle === AUTRE ? lire(b.as_nom) : null;
    if (!s || (s.cle === AUTRE && !b.as_nom)) return null;
    return { mots: motsDe(s, b.as_nom, lu), zone: s.zone || b.as_zone || (lu && lu.zone) || null, reconnu: !!lu };
  }
  // La carte à écrire, ou `null` : il manque une réponse. `demande` : la question « d'abord » se pose à cette personne. Le journal des séances déjà changées suit la réponse.
  function carteDuBrouillon(b, cartes, jour, demande) {
    if (b.autre_sport === 'non') return { non: true, le: jour };
    var x = sportDuBrouillon(b), jours = joursValides(b.as_jours), avant = possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : {};
    if (b.autre_sport !== 'oui' || !x || !x.zone || !jours) return null;
    var dabord = demande && dAbordPossible(x.zone);
    if (dabord && b.as_dabord !== MUSCU && b.as_dabord !== SPORT) return null;
    var c = { sport: b.as_sport, jours: jours, le: jour };
    if (b.as_sport === AUTRE) { c.nom = nomPropre(b.as_nom); if (b.as_zone) c.zone = b.as_zone; }
    if (dabord) c.dabord = b.as_dabord;
    ['ops', 'depuis', 'garde'].forEach(function (k) { if (possede(avant, k)) c[k] = avant[k]; });
    return c;
  }
  // Un jour touché : ajouté ou retiré ; « Ça change » remplace tout.
  function basculerJour(jours, j) {
    if (j === CHANGE) return jours === CHANGE ? [] : CHANGE;
    var l = liste(jours);
    return l.indexOf(j) >= 0 ? l.filter(function (x) { return x !== j; }) : l.concat(j).sort();
  }
  // « Tout le corps » se traite comme les jambes : ses séances sont les plus longues à récupérer (convention).
  function chargeLesJambes(zone) { return zone === JAMBES || zone === TOUT; }
  function dAbordPossible(zone) { return chargeLesJambes(zone); }

  // ── Les séances que ça concerne ──────────────────────────────────────────
  var MUSCLES_DES_JAMBES = ['quadriceps', 'ischio_jambiers', 'fessiers', 'adducteurs', 'abducteurs'];   // les mollets seuls ne font pas une séance de jambes
  var SERIES_MIN = 4;      // en dessous, la séance ne « charge » pas la zone (convention)
  var JOURS_MAX = 3;       // quatre jours de sport et plus : décaler n'écarte plus rien (essai, delta)
  function musclesDe(zone) {
    if (chargeLesJambes(zone)) return MUSCLES_DES_JAMBES;
    return zone === HAUT ? [].concat.apply([], racine.THSemaine.ZONES.filter(function (z) { return z.etage === 'haut'; }).map(function (z) { return z.muscles; })) : [];
  }
  function travaille(slug, muscles, cat) { return liste((cat[slug] || {}).muscles_primaires).some(function (m) { return muscles.indexOf(m) >= 0; }); }
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravailPrevuAvecReculs(s); }); }
  function seriesPour(routine, muscles, cat) {
    return liste(routine && routine.exercices).reduce(function (n, e) { return n + (travaille(e.exercise_slug, muscles, cat) ? deTravail(e).length : 0); }, 0);
  }
  function seriesParSemaine(routines, zone, cat) { return liste(routines).reduce(function (n, r) { return n + seriesPour(r, musclesDe(zone), cat); }, 0); }
  function seancesChargees(routines, zone, cat) { return liste(routines).filter(function (r) { return seriesPour(r, musclesDe(zone), cat) >= SERIES_MIN; }); }

  // Le sport peut-il décaler une séance de ce programme ? Des jours connus, trois au plus, une séance qui charge la zone et une qui ne la charge pas ; des jours prévus par la
  // personne passent d'abord : le coach ne les déplace pas, la page dit ceux qui tombent mal.
  function peutDecaler(routines, sport, cat) {
    if (!sport || sport.non || sport.zone === PEU || sport.jours === CHANGE || sport.jours.length > JOURS_MAX) return false;
    var n = seancesChargees(routines, sport.zone, cat).length;
    return n > 0 && n < routines.length && !routines.some(function (r) { return joursPrevus(r).length > 0; });
  }
  function joursPrevus(r) { return liste(racine.THDeraille.joursValides(r.jours)); }

  // LA SÉANCE DU JOUR : la moins récemment faite du programme suivi (elle suit l'ordre du programme quand rien n'est décalé, et retrouve une séance décalée au lieu de la perdre). Si
  // elle charge ce que le sport fatigue et que le sport est aujourd'hui ou demain, ou que la même zone a été chargée hier, la plus ancienne qui ne la charge pas passe devant. UNE
  // FOIS : une séance déjà passée par une autre ne se décale plus (sinon des gens n'auraient plus jamais de séance de jambes).
  // `f` : `{ sport, catalogue, jour: 'AAAA-MM-JJ', suivante: l'identifiant de celle qui suit la dernière faite, seances: [{ routine_id, debut }] terminées, dans n'importe quel ordre }`.
  // Rend `{ routine, attend: la séance décalée | null, cause: 'demain' | 'aujourdhui' | 'hier' }`, ou `null` : la règle ne joue pas.
  function seanceDuJour(routines, f) {
    var rts = liste(routines), M = racine.THMoteur, cat = f.catalogue;
    if (!peutDecaler(rts, f.sport, cat)) return null;
    var parId = {}, faites = [];
    rts.forEach(function (r, i) { parId[r.id] = i; });
    liste(f.seances).forEach(function (s) {
      var id = Modele().routineTenue(s), t = s && s.debut ? new Date(s.debut).getTime() : NaN;
      if (possede(parId, id) && !isNaN(t)) faites.push({ i: parId[id], t: t });
    });
    faites.sort(function (a, b) { return a.t - b.t; });
    var ordre = parAnciennete(rts, faites), due = ordre.filter(function (i) { return rts[i].id === f.suivante || !oubliee(i, faites, rts.length); })[0];
    if (due === undefined) return null;
    var rien = { routine: rts[due], attend: null, cause: null }, derniere = faites[faites.length - 1] || null, jourDe = function (x) { return x ? M.jourCivil(new Date(x.t)) : null; };
    if (jourDe(derniere) === f.jour) return rien;   // la séance du jour est faite : c'est la suivante, un jour qu'on ne connaît pas
    var muscles = musclesDe(f.sport.zone), charge = function (i) { return seriesPour(rts[i], muscles, cat) >= SERIES_MIN; };
    if (!charge(due)) return rien;
    var j = Modele().rangDansLaSemaine(new Date(f.jour + 'T12:00:00')) + 1, hier = jourDe(derniere) === M.ajouterJours(f.jour, -1);
    var cause = f.sport.jours.indexOf(j) >= 0 ? 'aujourdhui' : f.sport.jours.indexOf(j % 7 + 1) >= 0 ? 'demain' : hier && charge(derniere.i) ? 'hier' : null;
    if (cause === null || dejaDecalee(rts, faites, due)) return rien;
    var autre = ordre.filter(function (i) { return !charge(i) && !(hier && i === derniere.i) && !oubliee(i, faites, rts.length); })[0];
    return autre === undefined ? rien : { routine: rts[autre], attend: rts[due], cause: cause };
  }
  // De la moins récemment faite à la plus récente ; jamais faites : d'abord, dans l'ordre du programme.
  function parAnciennete(rts, faites) {
    var der = {};
    faites.forEach(function (x) { der[x.i] = x.t; });
    return rts.map(function (_, i) { return i; }).sort(function (a, b) { return (possede(der, a) ? der[a] : 0) - (possede(der, b) ? der[b] : 0) || a - b; });
  }
  // Une séance que la personne ne fait pas (jamais faite après un tour complet, ou plus depuis deux tours) ne revient qu'à sa place dans l'ordre : elle ne bloque pas les autres.
  function oubliee(i, faites, n) {
    var depuis = faites.length;
    for (var k = faites.length - 1; k >= 0; k--) if (faites[k].i === i) { depuis = faites.length - 1 - k; break; }
    return faites.some(function (x) { return x.i === i; }) ? depuis >= 2 * n : faites.length > n;
  }
  function dejaDecalee(rts, faites, due) {
    if (!faites.length) return false;
    var avant = parAnciennete(rts, faites.slice(0, -1));
    return avant.indexOf(due) < avant.indexOf(faites[faites.length - 1].i);
  }

  // Les jours, pour la page : `{ mieux, vont, veille }` (lundi = 1). Le lendemain du sport va ; le jour même et la veille, non.
  function joursPourLaMuscu(jours) {
    var est = function (j) { return jours.indexOf(j < 1 ? 7 : j > 7 ? 1 : j) >= 0; }, s = { mieux: [], vont: [], veille: [] };
    if (!liste(jours).length) return s;
    for (var j = 1; j <= 7; j++) if (!est(j)) (est(j + 1) ? s.veille : est(j - 1) ? s.vont : s.mieux).push(j);
    return s;
  }

  // ── « Mon sport d'abord » ────────────────────────────────────────────────
  // Coachs : lourd, peu, sans aller au bout. Les gros mouvements de jambes gardent leurs séries et passent à 5 reps (barre, presse) ou 6 (le reste) ; des petits exercices de jambes partent,
  // en commençant par la fin de la semaine. Jamais plus d'un tiers des séries de jambes en moins, jamais le dernier exercice direct d'un muscle ni le dernier leg curl (un soulevé ne plie pas le genou), jamais sous trois exercices dans une
  // séance. Le haut, les mollets, le hip thrust et les exercices en priorité ne bougent pas. 5, 6, un tiers et trois sont des CONVENTIONS.
  var REPS_LOURDES = 5, REPS_AUTRES = 6, PART_GARDEE = 2 / 3, EXERCICES_MIN = 3;
  // Squats, soulevés, presse, fentes : gros par nature, même là où le catalogue ne leur donne qu'un muscle. Le hip thrust ne bouge pas : le gros exercice des fessiers, qui ne se fait
  // pas en séries de 5 (maquette validée).
  var GROS = /squat|souleve_de_terre|presse_a_cuisses|fente|step_up/, INTACTS = /hip_thrust/, CURL = /leg_curl/;
  function estGros(slug, fiche) {
    return GROS.test(slug) || racine.THMoteur.estPolyarticulaire({ slug: slug, prim: liste(fiche.muscles_primaires), sec: liste(fiche.muscles_secondaires), equipement: fiche.equipement });
  }
  function repsVisees(slug, fiche) { return fiche.equipement === 'barre' || /presse_a_cuisses/.test(slug) ? REPS_LOURDES : REPS_AUTRES; }
  function seCharge(fiche) { return ['absolue', 'machine', 'ajoutee'].indexOf(fiche.charge) >= 0; }   // sans charge, « plus lourd » ne veut rien dire : ses reps restent

  // `f` : `{ sport, catalogue, protegee: débutant ou 65 ans et plus, priorites, rang }`. Rend `{ manque: null | 'protegee' | 'seances' | 'rien', seances: [{ routine_id, voulues, op }], avant, apres, gardees }`,
  // `avant` et `apres` : les séries de jambes par semaine ; `gardees` : les priorités de la personne dont les exercices de jambes restent tels quels.
  function changements(routines, f) {
    var cat = f.catalogue, P = Priorite(), rts = liste(routines), n = seriesParSemaine(rts, JAMBES, cat), sortie = { manque: null, seances: [], avant: n, apres: n };
    if (f.protegee === true) return Object.assign(sortie, { manque: 'protegee' });
    if (!n) return Object.assign(sortie, { manque: 'seances' });
    var exemptes = racine.THGenerateur.exemptsDesPriorites(Object.keys(cat), f.priorites, cat);
    var deJambes = function (e) { return travaille(e.exercise_slug, MUSCLES_DES_JAMBES, cat); }, libre = function (e) { return deJambes(e) && !INTACTS.test(e.exercise_slug) && exemptes.indexOf(e.exercise_slug) < 0; };
    var plans = rts.map(function (r) { return { id: r.id, ex: liste(r.exercices).slice(), op: P.nouvelOp(r.id, f.rang) }; });
    var seulPour = function (e) {
      return liste(cat[e.exercise_slug].muscles_primaires).some(function (m) {
        return MUSCLES_DES_JAMBES.indexOf(m) >= 0 && !plans.some(function (p) { return p.ex.some(function (x) { return x !== e && (!CURL.test(e.exercise_slug) || CURL.test(x.exercise_slug)) && liste((cat[x.exercise_slug] || {}).muscles_primaires).indexOf(m) >= 0; }); });
      });
    };
    plans.slice().reverse().forEach(function (p) {
      for (var i = p.ex.length - 1; i >= 0; i--) {
        var e = p.ex[i], s = deTravail(e).length;
        if (!s || !libre(e) || estGros(e.exercise_slug, cat[e.exercise_slug]) || p.ex.length <= EXERCICES_MIN || sortie.apres - s < n * PART_GARDEE - 0.01 || seulPour(e)) continue;
        P.retirerUneLigne(p.ex, i, p.op);
        sortie.apres -= s;
      }
    });
    plans.forEach(function (p) {
      p.ex = p.ex.map(function (e) {
        var fiche = cat[e.exercise_slug] || {};
        return libre(e) && estGros(e.exercise_slug, fiche) && seCharge(fiche) ? P.baisserLesReps(e, repsVisees(e.exercise_slug, fiche), p.op) : e;
      });
      if (p.op.avant.length || p.op.reps.length) sortie.seances.push({ routine_id: p.id, voulues: racine.THRoutines.renumeroter(p.ex), op: p.op });
    });
    if (!sortie.seances.length) sortie.manque = 'rien';
    var slugs = [].concat.apply([], rts.map(function (r) { return liste(r.exercices).filter(deJambes).map(function (e) { return e.exercise_slug; }); }));
    sortie.gardees = liste(f.priorites).filter(function (p) { return racine.THGenerateur.exemptsDesPriorites(slugs, [p], cat).length > 0; });
    return sortie;
  }
  // Le journal en service : les changements dont la séance est encore là. `[]` : rien à rendre.
  function enCours(sport, routines) { return sport && sport.ops ? sport.ops.filter(function (o) { return liste(routines).some(function (r) { return r.id === o.r; }); }) : []; }
  // Ce que la réponse demande de faire aux séances : 'poser' (son sport d'abord, rien n'a encore changé), 'rendre' (la muscu repasse d'abord, des séances sont encore allégées), ou `null`.
  // `dossier` : le programme d'aujourd'hui ; si la personne en a gardé les séances, on ne repropose pas.
  function aFaire(sport, routines, dossier) {
    var changees = enCours(sport, routines).length > 0;
    if (!sport || sport.non) return null;
    if (sport.dabord !== SPORT) return changees ? 'rendre' : null;
    return changees || (possede(sport, 'garde') && sport.garde === dossier) ? null : 'poser';
  }
  // Le jour du dernier changement de séances dû au sport : le point des 8 semaines repart après.
  function dernierChangement(cartes) { return (possede(cartes, CARTE) && cartes[CARTE] && cartes[CARTE].depuis) || null; }
  // Les muscles dont des exercices ont été retirés exprès : le coach ne propose pas de les remettre.
  function musclesAlleges(ops, cat) {
    var vus = {};
    liste(ops).forEach(function (o) { liste(o.avant).forEach(function (a) { liste((cat[a.e.exercise_slug] || {}).muscles_primaires).forEach(function (m) { if (MUSCLES_DES_JAMBES.indexOf(m) >= 0) vus[m] = true; }); }); });
    return Object.keys(vus);
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  var NB = '\u00a0';
  function nomDuJour(j) { return Modele().JOURS_DEPUIS_LUNDI[j - 1]; }
  // « mercredi et dimanche » ; `le` : « le mercredi et le dimanche ».
  function joursDits(jours, le) { return jours === CHANGE ? 'ça change' : Modele().enumerer(jours.map(function (j) { return (le ? 'le ' : '') + nomDuJour(j); })); }
  function zoneDite(zone) { return zone === HAUT ? 'le haut du corps' : 'les jambes'; }
  // Sous le nom tapé : « Judo : surtout le haut du corps. »
  function phraseDuSport(nom, zone) { return Modele().majuscule(nom) + NB + ': ' + trouver(FATIGUES, zone).dit + '.'; }
  var PHRASE_INCONNU = 'Le coach ne connaît pas ce sport. Qu’est-ce qu’il te fatigue le plus' + NB + '?';
  // La carte de l'accueil, quand la séance du jour a été décalée.
  function phraseDuDecalage(x, sport) {
    var quoi = x.cause === 'hier' ? (sport.zone === HAUT ? 'Haut du corps' : 'Jambes') + ' hier' : Modele().majuscule(sport.mots.nom) + (x.cause === 'demain' ? ' demain' : ' aujourd’hui');
    return quoi + NB + ': ' + x.attend.nom + ' attend la prochaine fois.';
  }
  function titreDesSeances(zone) { return zone === PEU ? 'Mes séances' : zone === HAUT ? 'Mes séances du haut' : 'Mes séances de jambes'; }
  // Ce que la construction du programme lit à la place du cardio vu dans les séances : `{ jours (lundi = 0), semaines, mots }`, ou `null` (pas de jours dits, ou un sport qui ne charge pas les jambes).
  function commeCardio(sport) {
    if (!sport || sport.jours === CHANGE || !chargeLesJambes(sport.zone)) return null;
    return { jours: sport.jours.map(function (j) { return j - 1; }), semaines: {}, mots: { faire: sport.mots.faire, ton: sport.mots.ton, dur: 'de ' + sport.mots.ton } };
  }
  function lienDuDecalage(x) { return 'Faire ' + x.attend.nom + ' quand même' + NB + '\u203a'; }
  // Ce que le coach fait de la réponse, dit dans l'écran et sur la page.
  function phraseDeLaVeille(zone, jours) {
    if (zone !== PEU && jours === CHANGE) return 'Tes jours changent' + NB + ': évite ' + zoneDite(zone) + ' la veille, quand tu la connais.';
    return zone === PEU ? 'Ça ne change rien à tes séances.' : 'Le coach évite ' + zoneDite(zone) + ' la veille, quand il peut.';
  }
  function phraseDesJours(sport) {
    var x = joursPourLaMuscu(sport.jours === CHANGE ? [] : sport.jours), M = Modele(), t = [];
    if (sport.zone === PEU || sport.jours === CHANGE) return phraseDeLaVeille(sport.zone, sport.jours);
    if (!x.mieux.length && !x.vont.length) return 'Ton sport prend toute la semaine' + NB + ': le coach ne décale rien.';
    var pluriel = function (l) { return l.length > 1; }, meilleurs = x.mieux.length ? x.mieux : x.vont, dits = M.enumerer(meilleurs.map(nomDuJour));
    t.push((pluriel(meilleurs) ? 'Les meilleurs jours' : 'Le meilleur jour') + NB + ': ' + dits + '.');
    if (x.mieux.length && x.vont.length) t.push(M.majuscule(M.enumerer(x.vont.map(nomDuJour))) + (pluriel(x.vont) ? ' vont' : ' va') + ' aussi.');
    if (x.veille.length) t.push(M.majuscule(M.enumerer(x.veille.map(nomDuJour))) + ', c’est la veille de ' + sport.mots.ton + '.');
    return t.join(' ');
  }
  // La suite de la phrase des jours : ce que le coach fait vraiment de ce programme.
  function phraseDuProgramme(routines, sport, cat) {
    if (sport.zone === PEU || sport.jours === CHANGE) return null;
    var rts = liste(routines), autre = sport.zone === HAUT ? 'les jambes' : 'le haut du corps';
    if (peutDecaler(rts, sport, cat)) return 'La veille et le jour même, le coach propose d’abord ' + autre + '.';
    var mal = seancesChargees(rts, sport.zone, cat).filter(function (r) { return joursPrevus(r).some(function (j) { return sport.jours.indexOf(j) >= 0 || sport.jours.indexOf(j % 7 + 1) >= 0; }); });
    if (mal.length) return Modele().enumerer(mal.map(function (r) { return r.nom; })) + (mal.length > 1 ? ' tombent' : ' tombe') + ' ce jour-là ou la veille' + NB + ': à toi de voir si tu changes de jour.';
    return 'Le coach ne décale pas tes séances' + NB + ': choisis plutôt ces jours.';
  }
  function phraseDeLaFeuille(c, sport) {
    var tete = c.seances.length === 1 ? 'Une séance change' : c.seances.length === 2 ? 'Deux séances changent' : c.seances.length + ' séances changent';
    var lourd = c.seances.some(function (s) { return s.op.reps.length > 0; }), moins = c.apres < c.avant ? c.apres + ' séries de jambes par semaine au lieu de ' + c.avant : null;
    return tete + NB + ': ' + [lourd ? 'plus lourd' : null, moins].filter(Boolean).join(', ') + '. Le coach recalcule tes charges.';
  }
  var MANQUES = {
    protegee: 'Le coach garde tes séances comme elles sont' + NB + ': tu as besoin de toutes tes séries pour l’instant.',
    seances: 'Il n’y a pas d’exercice de jambes dans ton programme' + NB + ': rien à changer.',
    rien: 'Tes séances de jambes sont déjà courtes et lourdes' + NB + ': rien à changer.'
  };
  function phraseDesGardees(noms) { return noms.length ? 'Les exercices de ta priorité (' + Modele().enumerer(noms) + ') ne changent pas.' : null; }
  // La ligne de Programme : « À côté : trail, mercredi et dimanche ».
  function ligneDuProgramme(sport) { return { nom: sport.mots.nom, jours: joursDits(sport.jours) }; }
  function questionDuPoint(sport) {
    return sport.jours === CHANGE ? null : 'Ton autre sport (' + sport.mots.nom + '), c’est toujours ' + joursDits(sport.jours, true) + NB + '? Sinon, change-le dans Programme.';
  }

  var api = {
    CARTE: CARTE, SPORTS: SPORTS, FATIGUES: FATIGUES, AUTRE: AUTRE, MUSCU: MUSCU, SPORT: SPORT, CHANGE: CHANGE, JAMBES: JAMBES, HAUT: HAUT, PEU: PEU, NOM_MAX: NOM_MAX, MANQUES: MANQUES, PHRASE_INCONNU: PHRASE_INCONNU,
    brouillon: brouillon, sportDuBrouillon: sportDuBrouillon, carteDuBrouillon: carteDuBrouillon, basculerJour: basculerJour,
    lire: lire, nomPropre: nomPropre, reponse: reponse, joursValides: joursValides, dAbordPossible: dAbordPossible, seanceDuJour: seanceDuJour, joursPourLaMuscu: joursPourLaMuscu, changements: changements,
    titreDesSeances: titreDesSeances, commeCardio: commeCardio, phraseDesGardees: phraseDesGardees, aFaire: aFaire, dernierChangement: dernierChangement, enCours: enCours, musclesAlleges: musclesAlleges, seriesParSemaine: seriesParSemaine, joursDits: joursDits, phraseDuSport: phraseDuSport, phraseDuDecalage: phraseDuDecalage, lienDuDecalage: lienDuDecalage,
    phraseDeLaVeille: phraseDeLaVeille, phraseDesJours: phraseDesJours, phraseDuProgramme: phraseDuProgramme, phraseDeLaFeuille: phraseDeLaFeuille, ligneDuProgramme: ligneDuProgramme, questionDuPoint: questionDuPoint
  };
  racine.THAutreSport = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
