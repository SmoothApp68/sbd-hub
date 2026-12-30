// « MON SPORT PRINCIPAL » (26/12/2026, v2-atelier/specs/deltas/2026-12-26-mon-sport-principal.md ; né « Un autre sport à côté »).
//
// Module PUR : le sport que la muscu aide, quand ce n'est pas la muscu elle-même : ce qu'il fatigue, ce que ça change à la séance du jour et aux séances de jambes, son renfort, et les mots.
//   · `lire(texte)` : le sport tapé, reconnu dans une liste écrite par nous (hors ligne, toujours la même réponse) ; inconnu, on demande, on ne devine jamais ;
//   · `reponse(cartes)` : `cartes_semaine.autre_sport`, validée ; un seul lecteur de cette forme ;
//   · `seanceDuJour(routines, faits)` : la séance qui attend quand le sport est aujourd'hui ou demain, une fois, jamais deux ;
//   · `changements(routines, faits)` : jambes plus lourdes, moins de séries, un renfort ; la même forme que `Priorite.changements` ; l'inverse est `JournalSeances.arreter` ;
//   · `programme(séances du générateur, faits)` : la même règle sur un programme que le coach construit pour lui, avant de l'écrire.
// Un titre ou un bouton dit « mon », une phrase du coach dit « ton ».
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function JournalSeances() { return racine.THJournalSeances; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }

  var NB = '\u00a0', CARTE = 'autre_sport', JOURNAL = 'sport';   // sa carte, et son nom dans le journal
  var JAMBES = 'jambes', HAUT = 'haut', TOUT = 'tout', PEU = 'peu';
  var AUTRE = 'autre', MUSCU = 'muscu', SPORT = 'sport', CHANGE = 'change', OUI = 'oui', NON = 'non';

  // Les réponses de l'écran. `faire` : « tu fais du trail ».
  var SPORTS = Object.freeze([
    { cle: 'course', libelle: 'Course à pied', nom: 'course', le: 'la course', ton: 'ta course', faire: 'de la course', zone: JAMBES },
    { cle: 'trail', libelle: 'Trail', nom: 'trail', le: 'le trail', ton: 'ton trail', faire: 'du trail', zone: JAMBES },
    { cle: 'velo', libelle: 'Vélo', nom: 'vélo', le: 'le vélo', ton: 'ton vélo', faire: 'du vélo', zone: JAMBES },
    { cle: 'randonnee', libelle: 'Randonnée', nom: 'randonnée', le: 'la randonnée', ton: 'ta randonnée', faire: 'de la randonnée', zone: JAMBES },
    { cle: 'equipe', libelle: 'Foot, basket, rugby', nom: 'sport d’équipe', le: 'le sport d’équipe', ton: 'ton sport d’équipe', faire: 'un sport d’équipe', zone: JAMBES },
    { cle: 'escalade', libelle: 'Escalade', nom: 'escalade', le: 'l’escalade', ton: 'ton escalade', faire: 'de l’escalade', zone: HAUT },
    { cle: 'natation', libelle: 'Natation', nom: 'natation', le: 'la natation', ton: 'ta natation', faire: 'de la natation', zone: HAUT },
    { cle: AUTRE, libelle: 'Autre', nom: 'autre sport', le: null, ton: 'ton sport', faire: 'un autre sport', zone: null }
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
    haut: 'escalade|bloc|grimpe|via ferrata|natation|piscine|crawl|kayak|canoë|paddle|baseball|kitesurf|planche à voile|water polo|pole dance|gymnastique|lancer',
    tout: 'crossfit|hyrox|boxe|boxe thaï|muay thaï|kick boxing|MMA|karaté|taekwondo|krav maga|aviron|rameur|circuit training|HIIT|judo|JJB|jiu jitsu|ju jitsu|lutte|grappling',
    peu: 'yoga|pilates|aquagym|golf|tir à l’arc|tennis de table|ping pong|pétanque|pêche'
  };
  // Un sport qui fait déjà travailler lourd : le coach place ses séances, il ne les règle pas (delta 2026-12-30-mon-plus-gros-jour.md). Reconnu par son nom, quelle que soit la zone dite.
  var DEJA_LOURDS = ['crossfit'];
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
  function lire(texte) { var x = reconnaitre(texte); return x ? { nom: x.nom, zone: x.zone } : null; }
  // `lire`, avec `cle` : le sport de la liste qui a été reconnu (son renfort en dépend).
  function reconnaitre(texte) {
    var s = normaliser(texte);
    if (!s) return null;
    var exact = INDEX.filter(function (x) { return x.cle === s; })[0];
    if (exact) return exact;
    var dedans = INDEX.filter(function (x) { return (' ' + s + ' ').indexOf(' ' + x.cle + ' ') >= 0; }).sort(function (a, b) { return b.cle.length - a.cle.length; })[0];
    if (dedans) return { cle: dedans.cle, nom: nomPropre(texte).toLowerCase(), zone: dedans.zone };
    if (s.length < 5) return null;
    var proche = INDEX.filter(function (x) { return x.cle.length >= 5; }).map(function (x) { return { x: x, d: distance(s, x.cle) }; })
      .filter(function (y) { return y.d <= (s.length > 8 ? 2 : 1); }).sort(function (a, b) { return a.d - b.d; })[0];
    return proche ? proche.x : null;
  }

  // ── La réponse ───────────────────────────────────────────────────────────
  // `cartes_semaine.autre_sport` : `{ non: true, le }` (la muscu est son sport principal ; son sport d'avant peut y rester, pour ne pas le retaper), ou
  // `{ sport, nom, zone, jours, gros_jour, dabord: 'sport', le, ops, garde, depuis, deux }`.
  //   `nom`, `zone` : pour « Autre » seulement (`zone` : dite par la personne, elle passe devant la liste) ; `jours` : [1…7] (lundi = 1), ou 'change' (aucun jour fixe) ;
  //   `gros_jour` : le jour du match ou de la sortie longue, un de ses jours fixes ; facultatif ;
  //   `dabord` : 'sport' ; 'muscu' (une réponse d'avant) se lit « la muscu est mon sport principal » ; absent, ce sport a été dit avant la question : il compte, et elle se pose ;
  //   `ops` : ce qui a changé dans ses séances (`depuis` : ce jour-là) ; `garde` : le dossier dont elle a gardé les séances ;
  //   `deux` : le programme de deux séances construit pour ce sport : `{ neuf: son dossier, dossier: celui d'avant, jours: son nombre de séances d'avant, plus: [exercices de renfort posés],
  //   construit: { dossier, le } du programme d'avant, journaux: ce que les priorités y avaient changé }`.
  function joursValides(j) {
    if (j === CHANGE) return CHANGE;
    var l = liste(j).filter(function (x, i, t) { return x >= 1 && x <= 7 && x % 1 === 0 && t.indexOf(x) === i; }).sort();
    return l.length ? l : null;
  }
  // « Mon plus gros jour » : un des jours fixes, quand il y en a au moins deux et que le sport fatigue quelque chose. Sinon il ne veut rien dire : `null`.
  function grosJour(j, jours, zone) { return demandeLeGrosJour(jours, zone) && jours.indexOf(j) >= 0 ? j : null; }
  function demandeLeGrosJour(jours, zone) { return Array.isArray(jours) && jours.length > 1 && !!zone && zone !== PEU; }
  // `null` : jamais répondu (ou une forme qu'on ne sait pas lire). La zone rendue est celle qui compte : dite, sinon reconnue.
  function reponse(cartes) {
    var c = possede(cartes, CARTE) ? cartes[CARTE] : null;
    if (!c || typeof c !== 'object') return null;
    if (c.non === true || c.dabord === MUSCU) return { non: true };
    var s = trouver(SPORTS, c.sport), jours = joursValides(c.jours);
    if (!s || !jours) return null;
    var lu = s.cle === AUTRE ? lire(c.nom) : null, dite = trouver(FATIGUES, c.zone);
    var zone = s.zone || (dite && dite.cle) || (lu && lu.zone) || null;
    if (!zone) return null;
    return Object.assign({}, c, { mots: motsDe(s, c.nom, lu), jours: jours, gros: grosJour(c.gros_jour, jours, zone), zone: zone, dejaLourd: dejaLourd(s, c.nom), besoins: besoinsDe(s, c.nom), aConfirmer: c.dabord !== SPORT });
  }
  function dejaLourd(s, texte) { var x = s.cle === AUTRE ? reconnaitre(texte) : null; return !!x && DEJA_LOURDS.indexOf(x.cle) >= 0; }
  // `pour` : « Mon renfort pour le trail » ; `titre` : « Mon sport principal : le trail ».
  function motsDe(s, texte, lu) {
    var nom = s.cle !== AUTRE ? s.nom : lu ? lu.nom : nomPropre(texte) || s.nom;
    return { nom: nom, titre: s.le || nom, pour: s.le || 'mon sport', ton: s.ton, faire: s.faire };
  }
  // La carte quand la muscu (re)devient son sport principal. `rendu` : ses séances d'avant sont revenues, il n'y a plus rien à rendre.
  function muscuPrincipale(carte, jour, rendu) {
    var c = Object.assign({}, carte, { non: true, le: jour });
    ['dabord', 'garde'].concat(rendu ? ['deux', 'ops'] : []).forEach(function (k) { delete c[k]; });
    return c;
  }
  // La même carte, son sport gardé : ses séances d'avant sont revenues.
  function sansReglage(carte) {
    var c = Object.assign({}, carte);
    ['garde', 'deux', 'ops'].forEach(function (k) { delete c[k]; });
    return c;
  }
  // Un dossier change de nom : la carte le suit. Rend la même carte si elle ne le cite pas.
  function dossierRenomme(carte, ancien, nouveau) {
    var d = deuxSeances({ autre_sport: carte }), c = carte;
    if (d && (d.neuf === ancien || d.dossier === ancien)) c = Object.assign({}, c, { deux: Object.assign({}, d, { neuf: d.neuf === ancien ? nouveau : d.neuf, dossier: d.dossier === ancien ? nouveau : d.dossier },
      d.construit && d.construit.dossier === ancien ? { construit: Object.assign({}, d.construit, { dossier: nouveau }) } : {}) });
    return c && c.garde === ancien ? Object.assign({}, c, { garde: nouveau }) : c;
  }
  // LE BROUILLON DE L'ÉCRAN (`Questionnaire`) : les réponses en cours, une clé par question. `sport_principal` : 'oui', c'est la muscu ; 'non', un autre sport. `as_jours` : une liste. `as_gros` : son plus gros jour.
  function brouillon(cartes) {
    var c = possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : {}, r = reponse(cartes), s = trouver(SPORTS, c.sport), jours = joursValides(c.jours);
    return { sport_principal: r === null || r.aConfirmer ? null : r.non ? OUI : NON, as_sport: s ? c.sport : null, as_nom: s && c.nom ? c.nom : null, as_zone: s && c.zone ? c.zone : null,
             as_jours: s && Array.isArray(jours) ? jours : [], as_gros: s && Array.isArray(jours) && jours.length > 1 && jours.indexOf(c.gros_jour) >= 0 ? c.gros_jour : null };
  }
  // Ce que le brouillon dit déjà : `{ mots, zone }`, `zone` à `null` quand le sport tapé est inconnu ; `null` sans sport.
  function sportDuBrouillon(b) {
    var s = trouver(SPORTS, b.as_sport), lu = s && s.cle === AUTRE ? lire(b.as_nom) : null;
    if (!s || (s.cle === AUTRE && !b.as_nom)) return null;
    return { mots: motsDe(s, b.as_nom, lu), zone: s.zone || b.as_zone || (lu && lu.zone) || null, reconnu: !!lu, dejaLourd: dejaLourd(s, b.as_nom) };
  }
  // La carte à écrire, ou `null` : il manque une réponse. Aucun jour touché : aucun jour fixe. « Oui » garde ce qui était dit et le journal des séances déjà changées : c'est lui qui les rendra.
  function carteDuBrouillon(b, cartes, jour) {
    var avant = possede(cartes, CARTE) && cartes[CARTE] ? cartes[CARTE] : {}, c;
    if (b.sport_principal === OUI) return muscuPrincipale(avant, jour, false);
    var x = sportDuBrouillon(b);
    if (b.sport_principal !== NON || !x || !x.zone) return null;
    c = { sport: b.as_sport, jours: joursValides(b.as_jours) || CHANGE, dabord: SPORT, le: jour };
    if (b.as_sport === AUTRE) { c.nom = nomPropre(b.as_nom); if (b.as_zone) c.zone = b.as_zone; }
    var gros = grosJour(b.as_gros, c.jours, x.zone);
    if (gros) c.gros_jour = gros;
    ['ops', 'depuis', 'garde', 'deux'].forEach(function (k) { if (possede(avant, k)) c[k] = avant[k]; });
    return c;
  }
  // Un jour touché : ajouté ou retiré.
  function basculerJour(jours, j) {
    var l = liste(jours);
    return l.indexOf(j) >= 0 ? l.filter(function (x) { return x !== j; }) : l.concat(j).sort();
  }
  // Son plus gros jour : un seul ; le retoucher l'enlève.
  function basculerLeGrosJour(gros, j) { return gros === j ? null : j; }
  // « Tout le corps » se traite comme les jambes : ses séances sont les plus longues à récupérer (convention).
  function changeLesSeances(sport) { return !!sport && chargeLesJambes(sport.zone) && !sport.dejaLourd; }
  function chargeLesJambes(zone) { return zone === JAMBES || zone === TOUT; }

  // ── Les séances que ça concerne ──────────────────────────────────────────
  var MUSCLES_DES_JAMBES = ['quadriceps', 'ischio_jambiers', 'fessiers', 'adducteurs', 'abducteurs'];   // les mollets seuls ne font pas une séance de jambes
  var SERIES_MIN = 3;      // en dessous, la séance ne « charge » pas la zone (convention) ; trois séries lourdes d'un soulevé la chargent
  var JOURS_MAX = 3;       // quatre jours de sport et plus : décaler n'écarte plus rien (essai, delta)
  var TOURS_COMPTES = 3;   // celle qui passe devant : une fois de plus au plus que celle qui attend, sur trois tours (essai, delta)
  function musclesDe(zone) {
    if (chargeLesJambes(zone)) return MUSCLES_DES_JAMBES;
    return zone === HAUT ? [].concat.apply([], racine.THSemaine.ZONES.filter(function (z) { return z.etage === 'haut'; }).map(function (z) { return z.muscles; })) : [];
  }
  function travaille(slug, muscles, cat) { return liste((cat[slug] || {}).muscles_primaires).some(function (m) { return muscles.indexOf(m) >= 0; }); }
  function deTravail(e) { return liste(e && e.series).filter(function (s) { return Modele().estTravailPrevuAvecReculs(s); }); }
  function seriesPour(routine, muscles, cat) {
    return liste(routine && routine.exercices).reduce(function (n, e) { return n + (travaille(e.exercise_slug, muscles, cat) ? deTravail(e).length : 0); }, 0);
  }
  function seriesEnTout(routines) { return liste(routines).reduce(function (n, r) { return n + liste(r.exercices).reduce(function (t, e) { return t + deTravail(e).length; }, 0); }, 0); }
  function seriesParSemaine(routines, zone, cat) { return liste(routines).reduce(function (n, r) { return n + seriesPour(r, musclesDe(zone), cat); }, 0); }
  // Un sport du haut ne se gêne pas du bas du dos : sans ça, le soulevé de terre ferait d'une séance de jambes une séance du haut.
  function chargeLaZone(routine, zone, cat) {
    return seriesPour(routine, musclesDe(zone).filter(function (m) { return zone !== HAUT || m !== 'bas_du_dos'; }), cat) >= SERIES_MIN;
  }
  function seancesChargees(routines, zone, cat) { return liste(routines).filter(function (r) { return chargeLaZone(r, zone, cat); }); }

  // Le sport peut-il décaler une séance de ce programme ? Des jours connus, trois au plus, une séance qui charge la zone et une qui ne la charge pas ; des jours prévus par la
  // personne passent d'abord : le coach ne les déplace pas, la page dit ceux qui tombent mal.
  function peutDecaler(routines, sport, cat) {
    if (!sport || sport.non || sport.zone === PEU || sport.jours === CHANGE || sport.jours.length > JOURS_MAX) return false;
    var n = seancesChargees(routines, sport.zone, cat).length;
    return n > 0 && n < routines.length && !routines.some(function (r) { return joursPrevus(r).length > 0; });
  }
  function joursPrevus(r) { return liste(racine.THDeraille.joursValides(r.jours)); }

  // LES JOURS PROTÉGÉS, une seule liste pour la séance du jour, les jours conseillés et la phrase du programme. Ce que le jour `j` (lundi = 1) est pour ce sport :
  // 'aujourdhui' (jour de sport), 'demain' (la veille), 'lendemain', ou `null`. Son plus gros jour dit : lui seul a une veille et un lendemain (30/12/2026) ; sinon chaque jour a sa veille.
  function pourquoiEviter(sport, j) {
    var suivant = j % 7 + 1;
    if (!Array.isArray(sport.jours)) return null;
    if (sport.jours.indexOf(j) >= 0) return 'aujourdhui';
    if (sport.gros ? suivant === sport.gros : sport.jours.indexOf(suivant) >= 0) return 'demain';
    return sport.gros && sport.gros % 7 + 1 === j ? 'lendemain' : null;
  }

  // Son plus gros jour et sa veille : une séance déjà décalée y attend encore. Les autres jours protégés ne la décalent qu'une fois ; sans ça, ils la pousseraient justement sur cette veille.
  function lePlusFort(sport, j) { return !!sport.gros && (j === sport.gros || j % 7 + 1 === sport.gros); }

  // LA SÉANCE DU JOUR : la moins récemment faite du programme suivi (elle suit l'ordre du programme quand rien n'est décalé, et retrouve une séance décalée au lieu de la perdre). Si
  // elle charge ce que le sport fatigue et que le jour est protégé (`pourquoiEviter`), ou que la même zone a été chargée hier, la plus ancienne qui ne la charge pas passe devant. UNE
  // FOIS : une séance déjà passée par une autre ne se décale plus, sauf autour du plus gros jour (sinon des gens n'auraient plus jamais de séance de jambes). Et celle qui passe devant
  // a été faite au plus une fois de plus que celle qui attend sur les derniers tours (pas une de plus un jour ordinaire quand il y a un plus gros jour : cette avance lui est gardée) : sinon, quand une seule séance est libre, c'est toujours elle.
  // `f` : `{ sport, catalogue, jour: 'AAAA-MM-JJ', suivante: l'identifiant de celle qui suit la dernière faite, seances: [{ routine_id, debut }] terminées, dans n'importe quel ordre }`.
  // Rend `{ routine, attend: la séance décalée | null, cause: 'demain' | 'aujourdhui' | 'lendemain' | 'hier' (la même zone, hier) }`, ou `null` : la règle ne joue pas.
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
    var charge = function (i) { return chargeLaZone(rts[i], f.sport.zone, cat); };
    if (!charge(due)) return rien;
    var j = Modele().rangDansLaSemaine(new Date(f.jour + 'T12:00:00')) + 1, hier = jourDe(derniere) === M.ajouterJours(f.jour, -1);
    var cause = pourquoiEviter(f.sport, j) || (hier && charge(derniere.i) ? 'hier' : null);
    var fort = lePlusFort(f.sport, j), marge = f.sport.gros && !fort && cause !== 'lendemain' ? 0 : 1;
    if (cause === null || (!fort && dejaDecalee(rts, faites, due))) return rien;
    var recentes = faites.slice(-TOURS_COMPTES * rts.length), fois = function (i) { return recentes.filter(function (x) { return x.i === i; }).length; };
    var autre = ordre.filter(function (i) { return !charge(i) && fois(i) <= fois(due) + marge && !(hier && i === derniere.i) && !oubliee(i, faites, rts.length); })[0];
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

  // Les jours, pour la page : `{ mieux, vont, veille }` (lundi = 1). Le lendemain du sport va ; le jour même et la veille, non. Son plus gros jour dit, les lendemains des autres jours sont bons.
  function joursPourLaMuscu(sport) {
    var s = { mieux: [], vont: [], veille: [] };
    if (!Array.isArray(sport.jours)) return s;
    for (var j = 1; j <= 7; j++) {
      var quoi = pourquoiEviter(sport, j);
      if (quoi === 'aujourdhui') continue;
      (quoi === 'demain' ? s.veille : quoi === 'lendemain' || (!sport.gros && sport.jours.indexOf(j > 1 ? j - 1 : 7) >= 0) ? s.vont : s.mieux).push(j);
    }
    return s;
  }

  // ── Le renfort ───────────────────────────────────────────────────────────
  // Ce que chaque sport demande : un GESTE, pas un exercice (préparateurs physiques lus ; le lourd et les mollets ont des études pour la course seulement). Un exercice de la famille déjà
  // dans les séances le sert ; sinon le coach en pose UN. `mots` : ce que la page en dit, jamais une promesse, jamais une prévention.
  var FAMILLES = {
    une_jambe: { nom: 'une jambe à la fois', dedans: /^(step_up|fente_(?!laterale|basse|rotation|montee)|split_squat|pistol_squat|presse_a_cuisses_une_jambe|squat_une_jambe|squat_decline_une_jambe)/, reps: 8, cote: true,
      liste: ['step_up_haltere', 'fente_arriere_haltere', 'presse_a_cuisses_une_jambe', 'split_squat_bulgare', 'step_up'], mots: 'Une jambe à la fois, descente lente.' },
    mollets: { nom: 'les mollets', dedans: /^(extension_mollets|presse_mollets|descente_excentrique_mollet)/, reps: 10, cote: false, liste: null, mots: 'Monte haut, redescends lentement.' },
    genou: { nom: 'l’arrière de la cuisse', dedans: /^(leg_curl|glute_ham)/, reps: 10, cote: false,
      liste: ['leg_curl_assis', 'leg_curl_allonge_machine', 'leg_curl_elastique', 'leg_curl_glisse'], mots: 'L’arrière de la cuisse, genou qui plie.' },
    cote: { nom: 'le pas de côté', dedans: /^fente_laterale(?!_profonde)/, reps: 8, cote: true, liste: ['fente_laterale_haltere', 'fente_laterale'], mots: 'Un grand pas de côté, puis reviens.' }
  };
  var BESOINS = { course: ['mollets', 'une_jambe'], trail: ['une_jambe', 'mollets'], randonnee: ['une_jambe', 'mollets'], velo: ['une_jambe', 'mollets'], equipe: ['genou', 'cote'], raquette: ['cote', 'une_jambe'], ski: ['une_jambe'], volley: ['une_jambe'], escrime: ['une_jambe'] };
  // Un sport tapé rejoint sa famille ; les autres (combat, danse…) n'ont pas de renfort écrit : rien ne s'invente.
  var FAMILLE_DU_SPORT = { course: 'running|footing|jogging|marathon|semi marathon|course|course à pied|athlétisme|triathlon|duathlon', trail: 'trail|ultra trail', randonnee: 'randonnée|rando|marche|marche nordique',
    velo: 'vélo|cyclisme|VTT|gravel|spinning|BMX', equipe: 'foot|football|futsal|basket|basketball|rugby|handball|hand|hockey', raquette: 'badminton|squash|tennis|padel', ski: 'ski|ski de fond|ski de rando|snowboard', volley: 'volley|volleyball', escrime: 'escrime' };
  function besoinsDe(s, texte) {
    var x = s.cle === AUTRE ? reconnaitre(texte) : null;
    var famille = x ? Object.keys(FAMILLE_DU_SPORT).filter(function (k) { return FAMILLE_DU_SPORT[k].split('|').some(function (n) { return normaliser(n) === x.cle; }); })[0] : s.cle;
    return (BESOINS[famille] || []).map(function (b) { return { cle: b, machine: famille === 'velo' && b === 'une_jambe' }; });
  }
  // Un exercice neuf commence à deux séries ; dans un programme neuf, l'échange peut coûter trois minutes (conventions).
  var RENFORT_SERIES = 2, RENFORT_MAX = 2, MARGE_S = 180;
  function candidatsPour(besoin) {
    var l = FAMILLES[besoin.cle].liste || racine.THGenerateur.MOTIFS.mollets;
    return besoin.machine ? ['presse_a_cuisses_une_jambe'].concat(l.filter(function (x) { return x !== 'presse_a_cuisses_une_jambe'; })) : l;
  }
  function sertDans(routines, besoin) {
    return [].concat.apply([], liste(routines).map(function (r) { return liste(r.exercices || r.ex).map(function (e) { return e.exercise_slug; }); })).filter(function (x) { return FAMILLES[besoin.cle].dedans.test(x); })[0] || null;
  }
  // Une séance prévue un jour protégé.
  function presDuSport(r, sport) {
    return joursPrevus(r).some(function (j) { return pourquoiEviter(sport, j) !== null; });
  }
  // Pose ce qui manque dans `plans` (changés sur place). D'abord la place des petits exercices de jambes partis, sans plus de séries ni de temps ; sinon l'échange avec un
  // doublon. `f.limite` (secondes) : un programme neuf n'a pas d'avant, il a une durée.
  function poserLeRenfort(plans, rts, f) {
    if (!f.peut) return [];
    var cat = f.catalogue, duree = f.duree, poses = [], series = function (ex) { return ex.reduce(function (n, e) { return n + deTravail(e).length; }, 0); };
    liste(f.sport.besoins).forEach(function (b) {
      if (poses.length >= RENFORT_MAX || sertDans(plans, b)) return;
      var slug = candidatsPour(b).filter(function (x) { return possede(cat, x) && f.peut(x); })[0];
      if (!slug) return;
      var ligne = racine.THPriorite.ligneNeuve(slug, Array.from({ length: RENFORT_SERIES }, function () { return FAMILLES[b.cle].reps; }), null, cat[slug]);
      var essais = plans.map(function (p, i) {
        var ex = p.ex.slice(), ou = placeApresLesJambes(ex, cat);
        ex.splice(ou, 0, ligne);
        var limite = f.limite || duree(rts[i].exercices), d = duree(ex);
        return { p: p, i: i, ex: ex, libre: limite - d, tient: d <= limite && (!!f.limite || series(ex) <= series(rts[i].exercices)), jambes: seriesPour(rts[i], MUSCLES_DES_JAMBES, cat) > 0,
                 pres: presDuSport(rts[i], f.sport) };
      }).filter(function (x) { return x.tient && x.jambes; }).sort(function (x, y) { return x.pres - y.pres || y.libre - x.libre; });
      if (!essais.length) essais = prendreLaPlaceDUnDoublon(plans, rts, b, ligne, f);
      if (!essais.length) return;
      if (possede(essais[0], 'part')) JournalSeances().retirerUneLigne(essais[0].p.ex.slice(), essais[0].part, essais[0].p.op);   // la ligne partie se garde : elle revient avec la muscu
      essais[0].p.ex = essais[0].ex;
      essais[0].p.op.plus.push(slug);
      poses.push(slug);
    });
    return poses;
  }
  // Les séances sont pleines : le renfort échange sa place. Le sport passe d'abord : le renfort prend la place d'un petit exercice dont chaque muscle reste
  // travaillé (un autre exercice direct ; pour le haut du corps, un gros mouvement qui le fait travailler aussi suffit : coachs, peu d'isolation), sinon du second squat, soulevé ou
  // exercice à une jambe. Jamais le premier de la séance, le hip thrust, une priorité, ni ce qui sert déjà un geste de ce sport. Son voisin de superset, resté seul, se fait à part.
  // Des séances GARDÉES (pas de `f.limite`, 26/12/2026) : la même règle, mais seuls partent les petits exercices que le coach a lui-même écrits (`chauffes_du_coach`, sans note de la
  // personne), dans une séance qui a déjà des jambes et d'abord loin du sport, et les séries de jambes de la semaine ne montent pas, ni ne baissent de plus d'un tiers.
  function prendreLaPlaceDUnDoublon(plans, rts, b, ligne, f) {
    var cat = f.catalogue, duree = f.duree, besoins = liste(f.sport.besoins), exemptes = racine.THGenerateur.exemptsDesPriorites(Object.keys(cat), f.priorites, cat), l = [];
    var tous = [].concat.apply([], plans.map(function (p) { return p.ex; })), duHaut = musclesDe(HAUT), garde = !f.limite;
    var deJambes = function (l) { return l.reduce(function (t, ex) { return t + seriesPour({ exercices: ex }, MUSCLES_DES_JAMBES, cat); }, 0); }, jambesAvant = deJambes(rts.map(function (r) { return r.exercices; }));
    var reste = function (m, slug, autres) {
      return autres.some(function (y) {
        var fy = cat[y.exercise_slug] || {};
        return (!CURL.test(slug) || CURL.test(y.exercise_slug)) && liste(fy.muscles_primaires).indexOf(m) >= 0 ||
          duHaut.indexOf(m) >= 0 && estGros(y.exercise_slug, fy) && liste(fy.muscles_secondaires).indexOf(m) >= 0;
      });
    };
    plans.forEach(function (p, k) {
      var auDepart = duree(rts[k].exercices), pres = presDuSport(rts[k], f.sport);
      if (garde && !seriesPour(rts[k], MUSCLES_DES_JAMBES, cat)) return;
      p.ex.forEach(function (e, i) {
        var slug = e.exercise_slug, fiche = cat[slug] || {}, autres = tous.filter(function (x) { return x !== e; }), gros = estGros(slug, fiche), n = deTravail(e).length;
        var sert = besoins.some(function (x) { return FAMILLES[x.cle].dedans.test(slug) && !autres.some(function (y) { return FAMILLES[x.cle].dedans.test(y.exercise_slug); }); });
        if (i === 0 || sert || INTACTS.test(slug) || exemptes.indexOf(slug) >= 0 || sertSaFigure(slug, f) || !liste(fiche.muscles_primaires).length) return;
        if (garde && (gros || e.chauffes_du_coach !== true || e.note)) return;
        var double = gros ? DOUBLES.some(function (re) { return re.test(slug) && (autres.some(function (y) { return re.test(y.exercise_slug); }) || b.cle === 'cote' && re === DOUBLES[2]); })
          : fiche.muscles_primaires.every(function (m) { return reste(m, slug, autres); });
        if (!double) return;
        var ex = sansSonSuperset(p.ex, i);
        ex.splice(placeApresLesJambes(ex, cat), 0, ligne);
        var jambes = garde ? deJambes(plans.map(function (q) { return q === p ? ex : q.ex; })) : 0;
        if (duree(ex) > Math.max(f.limite || 0, auDepart) + MARGE_S || garde && (jambes > jambesAvant + 0.01 || jambes < jambesAvant * PART_GARDEE - 0.01)) return;
        l.push({ p: p, ex: ex, part: i, gros: gros, n: n, pres: garde && pres });
      });
    });
    return l.sort(function (x, y) { return x.gros - y.gros || x.pres - y.pres || x.n - y.n; });
  }
  // Une étape de la figure en priorité, ou sa base (tractions, dips) : `exemptsDesPriorites` ne lit que les muscles et les barres.
  function sertSaFigure(slug, f) {
    return liste(f.priorites).some(function (p) { return racine.THModele.estDeLaFigure(f.catalogue, p, slug); });
  }
  // La séance sans sa ligne `i` ; un voisin de superset resté seul n'est plus lié.
  function sansSonSuperset(lignes, i) {
    var g = lignes[i].groupe_superset, ex = lignes.filter(function (_, k) { return k !== i; });
    if (g === null || g === undefined || ex.filter(function (e) { return e.groupe_superset === g; }).length !== 1) return ex;
    return ex.map(function (e) { return e.groupe_superset === g ? Object.assign({}, e, { groupe_superset: null }) : e; });
  }
  var DOUBLES = [/^(?!split_|pistol_)(.*squat|presse_a_cuisses$)/, /souleve/, /^(split_squat|fente|step_up)/];
  // Après le dernier exercice de jambes, sans couper un superset.
  function placeApresLesJambes(ex, cat) {
    var l = racine.THRoutines.liens(ex), i = ex.length - 1;
    while (i >= 0 && !travaille(ex[i].exercise_slug, MUSCLES_DES_JAMBES, cat)) i--;
    if (i < 0) return ex.length;
    while (l[i]) i++;
    return i + 1;
  }
  // La carte de la page : ce que ses séances ont pour ce sport. `poses` : les exercices que le coach a ajoutés. `manque` : les gestes qu'il n'a pas pu placer.
  function renfortDe(routines, sport, poses) {
    var vus = liste(sport.besoins).map(function (b) { return { b: FAMILLES[b.cle], slug: sertDans(routines, b) }; });
    return { lignes: vus.filter(function (x) { return x.slug !== null; }).map(function (x) {
               var neuf = liste(poses).indexOf(x.slug) >= 0;
               return { slug: x.slug, neuf: neuf, valeur: neuf ? RENFORT_SERIES + NB + '×' + NB + x.b.reps + (x.b.cote ? ' par jambe' : '') : 'Déjà là', mots: neuf ? x.b.mots : null };
             }), manque: vus.filter(function (x) { return x.slug === null; }).map(function (x) { return x.b.nom; }) };
  }
  function motsDuRenfort(slug) { var k = Object.keys(FAMILLES).filter(function (c) { return FAMILLES[c].dedans.test(slug); })[0]; return k ? FAMILLES[k].mots : null; }

  // ── Ses séances de jambes ────────────────────────────────────────────────
  // Coachs : lourd, peu, sans aller au bout. Les gros mouvements de jambes gardent leurs séries et passent à 5 reps (barre, presse) ou 6 (le reste) ; des petits exercices de jambes partent,
  // en commençant par la fin de la semaine. Jamais plus d'un tiers des séries de jambes en moins, jamais le dernier exercice direct d'un muscle ni le dernier leg curl (un soulevé ne plie pas le genou), jamais sous trois exercices dans une
  // séance. Le haut, les mollets, le hip thrust et les exercices en priorité ne bougent pas. 5, 6, un tiers et trois sont des CONVENTIONS.
  var REPS_LOURDES = 5, REPS_AUTRES = 6, PART_GARDEE = 2 / 3, EXERCICES_MIN = 3, MARGE_MAXIMUM_S = 60;
  // Squats, soulevés, presse, fentes : gros par nature, même là où le catalogue ne leur donne qu'un muscle. Le hip thrust ne bouge pas : le gros exercice des fessiers, qui ne se fait
  // pas en séries de 5 (maquette validée).
  var GROS = /squat|souleve_de_terre|presse_a_cuisses|fente|step_up/, INTACTS = /hip_thrust/, CURL = /leg_curl/;
  function estGros(slug, fiche) {
    return GROS.test(slug) || racine.THMoteur.estPolyarticulaire({ slug: slug, prim: liste(fiche.muscles_primaires), sec: liste(fiche.muscles_secondaires), equipement: fiche.equipement });
  }
  function repsVisees(slug, fiche) { return fiche.equipement === 'barre' || /presse_a_cuisses/.test(slug) ? REPS_LOURDES : REPS_AUTRES; }
  function seCharge(fiche) { return ['absolue', 'machine', 'ajoutee'].indexOf(fiche.charge) >= 0; }   // sans charge, « plus lourd » ne veut rien dire : ses reps restent

  // `f` : `{ sport, catalogue, protegee: débutant ou 65 ans et plus, priorites, rang, peut(slug) : le coach peut-il lui proposer cet exercice ?, duree(exercices) : en secondes, maximum: le temps qu'elle a dit être son maximum, en secondes, sinon rien }`. Rend
  // `{ manque: null | 'sport' | 'lourd' | 'protegee' | 'seances' | 'rien', seances: [{ routine_id, voulues, op }], avant, apres, gardees, poses: [exercices de renfort] }`,
  // `avant` et `apres` : les séries de jambes par semaine ; `gardees` : les priorités de la personne dont les exercices de jambes restent tels quels.
  function changements(routines, f) {
    var cat = f.catalogue, J = JournalSeances(), rts = liste(routines), n = seriesParSemaine(rts, JAMBES, cat), sortie = { manque: null, seances: [], avant: n, apres: n, poses: [] };
    if (f.sport.dejaLourd) return Object.assign(sortie, { manque: 'lourd' });
    if (!changeLesSeances(f.sport)) return Object.assign(sortie, { manque: 'sport' });   // le haut du corps : pas assez de preuves pour changer ses séances
    if (f.protegee === true) return Object.assign(sortie, { manque: 'protegee' });
    if (!n) return Object.assign(sortie, { manque: 'seances' });
    var exemptes = racine.THGenerateur.exemptsDesPriorites(Object.keys(cat), f.priorites, cat);
    var deJambes = function (e) { return travaille(e.exercise_slug, MUSCLES_DES_JAMBES, cat); }, libre = function (e) { return deJambes(e) && !INTACTS.test(e.exercise_slug) && exemptes.indexOf(e.exercise_slug) < 0; };
    var plans = rts.map(function (r) { return { id: r.id, ex: liste(r.exercices).slice(), op: J.nouvelOp(r.id, f.rang) }; });
    var seulPour = function (e) {
      return liste(cat[e.exercise_slug].muscles_primaires).some(function (m) {
        return MUSCLES_DES_JAMBES.indexOf(m) >= 0 && !plans.some(function (p) { return p.ex.some(function (x) { return x !== e && (!CURL.test(e.exercise_slug) || CURL.test(x.exercise_slug)) && liste((cat[x.exercise_slug] || {}).muscles_primaires).indexOf(m) >= 0; }); });
      });
    };
    plans.slice().reverse().forEach(function (p) {
      for (var i = p.ex.length - 1; i >= 0; i--) {
        var e = p.ex[i], s = deTravail(e).length;
        if (!s || !libre(e) || estGros(e.exercise_slug, cat[e.exercise_slug]) || p.ex.length <= EXERCICES_MIN || sortie.apres - s < n * PART_GARDEE - 0.01 || seulPour(e)) continue;
        J.retirerUneLigne(p.ex, i, p.op);
        sortie.apres -= s;
      }
    });
    plans.forEach(function (p) {
      p.ex = p.ex.map(function (e) {
        var fiche = cat[e.exercise_slug] || {};
        return libre(e) && estGros(e.exercise_slug, fiche) && seCharge(fiche) ? J.baisserLesReps(e, repsVisees(e.exercise_slug, fiche), p.op) : e;
      });
    });
    sortie.poses = poserLeRenfort(plans, rts, f);
    var jambesDe = function () { return plans.reduce(function (t, p) { return t + seriesPour({ exercices: p.ex }, MUSCLES_DES_JAMBES, cat); }, 0); };
    if (f.maximum > 0) tenirSonMaximum(plans, rts, f, jambesDe, n * PART_GARDEE);
    sortie.apres = jambesDe();
    plans.forEach(function (p) {
      if (p.op.avant.length || p.op.reps.length || p.op.plus.length) sortie.seances.push({ routine_id: p.id, voulues: racine.THRoutines.renumeroter(p.ex), op: p.op });
    });
    if (!sortie.seances.length) sortie.manque = 'rien';
    var slugs = [].concat.apply([], rts.map(function (r) { return liste(r.exercices).filter(deJambes).map(function (e) { return e.exercise_slug; }); }));
    sortie.gardees = liste(f.priorites).filter(function (p) { return racine.THGenerateur.exemptsDesPriorites(slugs, [p], cat).length > 0; });
    return sortie;
  }
  // « C'EST MON MAXIMUM » (30/12/2026) : moins de reps, plus de repos ; une séance réglée peut dépasser son temps. Une série en moins (trois ou plus) aux gros mouvements de jambes dont les
  // reps viennent de changer, en partant de la fin, tant qu'elle dépasse le plus long de sa durée d'avant et de ce maximum, à une minute près. Jamais sous les deux tiers des séries de jambes.
  function tenirSonMaximum(plans, rts, f, jambesDe, plancher) {
    plans.forEach(function (p, k) {
      var limite = Math.max(f.duree(rts[k].exercices), f.maximum) + MARGE_MAXIMUM_S, s = { voulues: p.ex, op: p.op }, enlevees = {};
      for (var i = p.ex.length - 1; i >= 0 && f.duree(s.voulues) > limite; i--) {
        var e = s.voulues[i], alourdi = p.op.reps.some(function (x) { return x.s === e.exercise_slug; });
        if (!alourdi || deTravail(e).filter(Modele().estTravailHorsRecul).length < 3 || deTravail(e).some(function (x) { return !Modele().estTravailHorsRecul(x); }) || jambesDe() - 1 < plancher - 0.01) continue;
        racine.THPriorite.couperUneSerie(s, i, enlevees);
        p.ex = s.voulues;
      }
    });
  }
  // LE PROGRAMME QUE LE COACH CONSTRUIT POUR LUI : la même règle, sur les séances du générateur (`{ nom, exercices: [{ exercise_slug, series: 3, reps: 8, … }] }`), avant de les écrire.
  // Rend `{ routines, poses, jambes, series: par semaine, de jambes et en tout }`. `f.limite` : la durée visée, en secondes ; `f.duree` lit ici une séance du générateur, comme l'aperçu la dira.
  function programme(rts, f) {
    var enSaisie = racine.THRoutines.enSaisie, serie = function (type, reps) { return enSaisie({ type_serie: type, reps_visees: reps }); }, fois = function (n, x) { return Array.from({ length: n || 0 }, x); };
    var prevues = liste(rts).map(function (r, i) {
      return { id: i, exercices: r.exercices.map(function (l) {
        return { exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset, zone: l.zone || null, ligne: l,
                 series: fois(l.series, function () { return serie('travail', l.reps); }).concat(fois(l.reculs, function () { return serie('recul', l.reps_recul); })) };
      }) };
    });
    var enLignes = function (exercices) {
      return exercices.map(function (e) {
        var s0 = e.series[0];
        if (!e.ligne) return { exercise_slug: e.exercise_slug, series: e.series.length, reps: s0.reps, chauffes_du_coach: true, groupe_superset: null };
        return Object.assign({}, e.ligne, { groupe_superset: e.groupe_superset }, e.ligne.reps > 0 && s0 ? { reps: Number(s0.reps), series: e.series.length - (e.ligne.reculs || 0) } : {}, e.ligne.zone ? { zone: e.zone } : {});
      });
    };
    var c = changements(prevues, Object.assign({}, f, { duree: function (ex) { return f.duree({ nom: null, exercices: enLignes(ex) }); } })), routines = liste(rts).map(function (r, i) {
      var x = c.seances.filter(function (y) { return y.routine_id === i; })[0];
      return x ? Object.assign({}, r, { exercices: enLignes(x.voulues) }) : r;
    });
    var total = routines.reduce(function (n, r) { return n + r.exercices.reduce(function (t, l) { return t + (l.series || 0) + (l.reculs || 0); }, 0); }, 0);
    return { routines: routines, poses: c.poses, jambes: c.apres, series: total };
  }
  // DEUX SÉANCES POUR TOUT LE CORPS : proposées à qui en a quatre ou plus, quand son sport prend les jambes. `conseille` : pas avec un seul jour de sport, ni une priorité (un muscle, une barre, une figure).
  var SEANCES_CONSEILLEES = 2, MINUTES_CONSEILLEES = 45, SEANCES_POUR_CHOISIR = 4;
  function choixDesSeances(sport, f) {
    if (!sport || sport.non || f.protegee || !f.dossier || !changeLesSeances(sport) || f.nombre < SEANCES_POUR_CHOISIR) return null;
    return { conseille: !(Array.isArray(sport.jours) && sport.jours.length === 1) && !liste(f.priorites).length };
  }
  // Ce que la réponse demande de faire aux séances : 'poser' (rien n'a encore changé), 'rendre' (des séances sont encore réglées, et la muscu est son sport principal, ou son nouveau sport ne change pas les séances), ou `null`.
  // `sport` : `reponse(cartes)` ; `deux` : son programme de deux séances ; `dossier` : le programme d'aujourd'hui ; si la personne en a gardé les séances, on ne repropose pas.
  function aFaire(sport, changees, dossier, deux) {
    if (!sport) return null;
    var regle = changees || (!!deux && deux.neuf === dossier);
    if (sport.non || (regle && !changeLesSeances(sport))) return regle ? 'rendre' : null;
    return regle || sport.aConfirmer || (possede(sport, 'garde') && sport.garde === dossier) ? null : 'poser';
  }
  function deuxSeances(cartes) { var c = possede(cartes, CARTE) && cartes[CARTE], d = c && c.deux; return d && typeof d === 'object' && d.neuf && d.dossier ? d : null; }
  // Le jour du dernier changement de séances dû au sport : le point des 8 semaines repart après.
  function dernierChangement(cartes) { return (possede(cartes, CARTE) && cartes[CARTE] && cartes[CARTE].depuis) || null; }
  // Les muscles qui ont moins de séries exprès : le coach ne propose pas de les remettre. `tous` : son programme de deux séances.
  function musclesAlleges(ops, cat, tous) {
    if (tous) return MUSCLES_DES_JAMBES.slice();
    var vus = {};
    liste(ops).forEach(function (o) { liste(o.avant).forEach(function (a) { liste((cat[a.e.exercise_slug] || {}).muscles_primaires).forEach(function (m) { if (MUSCLES_DES_JAMBES.indexOf(m) >= 0) vus[m] = true; }); }); });
    return Object.keys(vus);
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  function nomDuJour(j) { return Modele().JOURS_DEPUIS_LUNDI[j - 1]; }
  // « mercredi et dimanche » ; `le` : « le mercredi et le dimanche ».
  function joursDits(jours, le) { return jours === CHANGE ? 'pas de jour fixe' : Modele().enumerer(jours.map(function (j) { return (le ? 'le ' : '') + nomDuJour(j); })); }
  function zoneDite(zone) { return zone === HAUT ? 'le haut du corps' : 'les jambes'; }
  // Sous le nom tapé : « Judo : surtout le haut du corps. »
  function phraseDuSport(nom, zone) { return Modele().majuscule(nom) + NB + ': ' + trouver(FATIGUES, zone).dit + '.'; }
  var PHRASE_INCONNU = 'Le coach ne connaît pas ce sport. Qu’est-ce qu’il te fatigue le plus' + NB + '?';
  // La carte de l'accueil, quand la séance du jour a été décalée.
  function phraseDuDecalage(x, sport) {
    var quoi = x.cause === 'hier' ? (sport.zone === HAUT ? 'Haut du corps' : 'Jambes') + ' hier' : Modele().majuscule(sport.mots.nom) + { demain: ' demain', lendemain: ' hier', aujourdhui: ' aujourd’hui' }[x.cause];
    return quoi + NB + ': ' + x.attend.nom + ' attend la prochaine fois.';
  }
  // Ce que la construction du programme lit à la place du cardio vu dans les séances : `{ jours (lundi = 0), semaines, mots }`, ou `null` (pas de jours dits, ou un sport qui ne charge pas les jambes).
  function commeCardio(sport) {
    if (!sport || sport.jours === CHANGE || !chargeLesJambes(sport.zone)) return null;
    return { jours: sport.jours.map(function (j) { return j - 1; }), semaines: {}, mots: { faire: sport.mots.faire, ton: sport.mots.ton, dur: 'de ' + sport.mots.ton } };
  }
  function lienDuDecalage(x) { return 'Faire ' + x.attend.nom + ' quand même' + NB + '\u203a'; }
  // Ce que le coach fait de la réponse, dit dans l'écran et sur la page.
  function phraseDeLaVeille(zone, jours) {
    if (zone === TOUT && jours === CHANGE) return 'Sans jour fixe' + NB + ': fais ta muscu un jour sans ce sport, quand tu peux.';
    if (zone !== PEU && jours === CHANGE) return 'Sans jour fixe' + NB + ': évite ' + zoneDite(zone) + ' la veille, quand tu la connais.';
    return zone === PEU ? 'Ça ne change rien à tes séances.' : 'Le coach évite ' + zoneDite(zone) + ' la veille, quand il peut.';
  }
  // `routines`, `cat` : son programme. S'il a des séances à placer autour de son plus gros jour, la phrase dit les jours de celles-là ; sinon, les jours de toutes.
  function phraseDesJours(sport, routines, cat) {
    var x = joursPourLaMuscu(sport), M = Modele(), t = [];
    if (sport.zone === PEU || sport.jours === CHANGE) return phraseDeLaVeille(sport.zone, sport.jours);
    if (!x.mieux.length && !x.vont.length) return 'Ton sport prend toute la semaine' + NB + ': le coach ne décale rien.';
    if (sport.gros && sport.zone !== TOUT && x.mieux.length && peutDecaler(liste(routines), sport, cat)) return 'Pour ' + zoneDite(sport.zone) + NB + ': ' + M.enumerer(x.mieux.map(nomDuJour), 'ou') + '.';
    var pluriel = function (l) { return l.length > 1; }, meilleurs = x.mieux.length ? x.mieux : x.vont, dits = M.enumerer(meilleurs.map(nomDuJour)), puis = x.mieux.length ? x.vont : [];
    var tete = (pluriel(meilleurs) ? 'Les meilleurs jours' : 'Le meilleur jour') + NB + ': ' + dits;
    if (sport.gros) return tete + (puis.length ? ', puis ' + M.enumerer(puis.map(nomDuJour)) : '') + '.';   // sa veille se dit avec ce que le coach en fait (`phraseDuProgramme`)
    t.push(tete + '.');
    if (puis.length) t.push(M.majuscule(M.enumerer(puis.map(nomDuJour))) + (pluriel(puis) ? ' vont' : ' va') + ' aussi.');
    if (x.veille.length) t.push(M.majuscule(M.enumerer(x.veille.map(nomDuJour))) + ', c’est la veille.');
    return t.join(' ');
  }
  // La suite de la phrase des jours : ce que le coach fait vraiment de ce programme. Un sport de tout le corps ne laisse pas de zone à conseiller : seules les jambes attendent.
  function phraseDuProgramme(routines, sport, cat) {
    if (sport.zone === PEU || sport.jours === CHANGE) return null;
    var rts = liste(routines), gros = sport.gros ? 'Autour de ' + nomDuJour(sport.gros) + ', ton plus gros jour, ' : null;
    if (peutDecaler(rts, sport, cat)) {
      return (gros || 'La veille et le jour même, ') + (sport.zone === TOUT ? 'tes séances de jambes attendent.' : 'le coach propose d’abord ' + (sport.zone === HAUT ? 'les jambes' : 'le haut du corps') + '.');
    }
    var chargees = seancesChargees(rts, sport.zone, cat), corpsEntier = chargees.length === rts.length;   // tout le corps à chaque séance : le lendemain est conseillé, il ne tombe donc pas mal
    var mal = chargees.filter(function (r) { return joursPrevus(r).some(function (j) { var q = pourquoiEviter(sport, j); return q !== null && !(corpsEntier && q === 'lendemain'); }); });
    if (mal.length) {
      return Modele().enumerer(mal.map(function (r) { return r.nom; })) + (mal.length > 1 ? ' tombent' : ' tombe') + (sport.gros ? ' un jour de sport ou autour de ' + nomDuJour(sport.gros) + ', ton plus gros jour' : ' ce jour-là ou la veille') +
        NB + ': à toi de voir si tu changes de jour.';
    }
    var veille = sport.gros ? joursPourLaMuscu(sport).veille : [];
    if (veille.length) return Modele().majuscule(nomDuJour(veille[0])) + ', c’est la veille de ton plus gros jour. Le coach ne décale pas tes séances.';
    return 'Le coach ne décale pas tes séances' + NB + ': choisis plutôt ces jours.';
  }
  // Un sport qui fait déjà travailler lourd : pourquoi ses séances ne changent pas. `null` pour les autres.
  function phraseDuLourd(sport) { return sport.dejaLourd ? MANQUES.lourd : null; }
  // « Mon plus gros jour », sous le titre de la rangée.
  function aideDuGrosJour(zone) {
    return (zone === HAUT ? 'Ta plus grosse séance' + NB + ': le coach garde le haut de ton corps frais autour, quand il peut.' : 'Match ou sortie longue' + NB + ': le coach garde tes jambes fraîches autour, quand il peut.') + ' Facultatif.';
  }
  function phraseDeLaFeuille(c, sport) {
    var renfort = c.poses.length ? (c.poses.length > 1 ? 'deux exercices' : 'un exercice') + ' de renfort' : null, tete = c.seances.length === 1 ? 'Une séance change' : c.seances.length === 2 ? 'Deux séances changent' : c.seances.length + ' séances changent';
    var lourd = c.seances.some(function (s) { return s.op.reps.length > 0; }), moins = c.apres < c.avant ? c.apres + ' séries de jambes par semaine au lieu de ' + c.avant : null;
    return tete + NB + ': ' + [lourd ? 'plus lourd' : null, moins, renfort].filter(Boolean).join(', ') + '. Le coach recalcule tes charges.';
  }
  var MANQUES = {
    sport: 'Ton sport ne charge pas surtout les jambes' + NB + ': tes séances ne changent pas.',
    lourd: 'Ton sport te fait déjà travailler lourd' + NB + ': le coach place tes séances, il ne les change pas.',
    protegee: 'Le coach garde tes séances comme elles sont' + NB + ': tu as besoin de toutes tes séries pour l’instant.',
    seances: 'Il n’y a pas d’exercice de jambes dans ton programme' + NB + ': rien à changer.',
    rien: 'Tes séances de jambes sont déjà courtes et lourdes' + NB + ': rien à changer.'
  };
  function phraseDesGardees(noms) { return noms.length ? 'Les exercices de ta priorité (' + Modele().enumerer(noms) + ') ne changent pas.' : null; }
  // La ligne de Programme et du Profil : « Trail · mercredi et dimanche ».
  function ligneDuProgramme(sport) { return { nom: sport.mots.nom, jours: sport.jours === CHANGE ? null : joursDits(sport.jours) }; }
  function questionDuPoint(sport) {
    return sport.jours === CHANGE ? null : 'Ton sport principal (' + sport.mots.nom + '), c’est toujours ' + joursDits(sport.jours, true) + NB + '? Sinon, change-le dans Programme.';
  }

  var api = {
    CARTE: CARTE, JOURNAL: JOURNAL, SPORTS: SPORTS, FATIGUES: FATIGUES, AUTRE: AUTRE, CHANGE: CHANGE, OUI: OUI, NON: NON, SEANCES_CONSEILLEES: SEANCES_CONSEILLEES, MINUTES_CONSEILLEES: MINUTES_CONSEILLEES, JAMBES: JAMBES, HAUT: HAUT, PEU: PEU, NOM_MAX: NOM_MAX, MANQUES: MANQUES, PHRASE_INCONNU: PHRASE_INCONNU,
    brouillon: brouillon, sportDuBrouillon: sportDuBrouillon, carteDuBrouillon: carteDuBrouillon, basculerJour: basculerJour,
    lire: lire, nomPropre: nomPropre, reponse: reponse, joursValides: joursValides, changeLesSeances: changeLesSeances, renfortDe: renfortDe, motsDuRenfort: motsDuRenfort, programme: programme, choixDesSeances: choixDesSeances, deuxSeances: deuxSeances, muscuPrincipale: muscuPrincipale, sansReglage: sansReglage, dossierRenomme: dossierRenomme, seriesEnTout: seriesEnTout, seanceDuJour: seanceDuJour, joursPourLaMuscu: joursPourLaMuscu, changements: changements,
    commeCardio: commeCardio, phraseDesGardees: phraseDesGardees, aFaire: aFaire, dernierChangement: dernierChangement, musclesAlleges: musclesAlleges, seriesParSemaine: seriesParSemaine, joursDits: joursDits, phraseDuSport: phraseDuSport, phraseDuDecalage: phraseDuDecalage, lienDuDecalage: lienDuDecalage,
    phraseDeLaVeille: phraseDeLaVeille, phraseDesJours: phraseDesJours, phraseDuProgramme: phraseDuProgramme, phraseDuLourd: phraseDuLourd, aideDuGrosJour: aideDuGrosJour, demandeLeGrosJour: demandeLeGrosJour, basculerLeGrosJour: basculerLeGrosJour, phraseDeLaFeuille: phraseDeLaFeuille, ligneDuProgramme: ligneDuProgramme, questionDuPoint: questionDuPoint
  };
  racine.THAutreSport = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
