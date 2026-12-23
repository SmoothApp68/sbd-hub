// v2/js/comment-decide.js — « COMMENT TON COACH DÉCIDE » (23/12/2026, Q7 du cursus, maquette validée par Aurélien ; Profil › À propos).
//
// Des séances inventées, JOUÉES PAR LE VRAI COACH : la consigne (`Moteur.suiteDExercice`), le constat et la réaction après une série ratée
// (`Plan.planDeSeance`). Aucune charge, aucune décision, aucune phrase de résultat n'est écrite ici : si une règle change, la page change avec elle.
// Ici ne vivent que le scénario (ce que la personne d'exemple réussit ou rate) et les quelques mots qui l'entourent.
//
// Pur : aucune lecture ni écriture de données. `p` = `{ objectif, debutant, anciennete, plus65, reglage, prudence, materiel, intention }`, lus au profil par l'app.

(function (racine) {
  'use strict';

  function Moteur() { return racine.THMoteur; }
  function Modele() { return racine.THModele; }
  function Plan() { return racine.THPlan; }
  function Seance() { return racine.THSeance; }

  var MINUTE = 60000, JOUR = 86400000;
  var ECART_JOURS = 4;                     // entre deux séances d'exemple
  var DEPART = Date.UTC(2026, 10, 2, 17);  // une date fixe : la page ne dépend pas du jour où on la lit
  var SERIES = 3;
  var REPOS_LONG = 4 * MINUTE, REPOS_COURT = MINUTE;

  // `kg` : la charge de départ de l'exemple (un chiffre rond, jamais un conseil), pour un débutant et pour les autres. `cran` : le pas de la pile.
  var COUCHE = { slug: 'exemple_couche', nom: 'Développé couché', equipement: 'barre', famille: 'couche', mesure: 'charge_reps', kg: { debutant: 40, autre: 80 } };
  var MACHINE = { slug: 'exemple_machine', nom: 'Développé couché à la machine', equipement: 'machine', famille: null, mesure: 'charge_reps', cran: 2.5, kg: { debutant: 60, autre: 60 } };
  var HALTERES = { slug: 'exemple_halteres', nom: 'Développé couché aux haltères', equipement: 'haltere', famille: null, mesure: 'charge_reps', cran: 2, kg: { debutant: 48, autre: 48 } };
  var TRACTIONS = { slug: 'exemple_tractions', nom: 'Tractions', equipement: 'aucun', famille: null, mesure: 'reps' };

  function fiche(x) {
    return { slug: x.slug, nom: x.nom, equipement: x.equipement, mesure: x.mesure, charge: x.mesure === 'reps' ? 'aucune' : 'externe',
             muscles_primaires: x === TRACTIONS ? ['dorsaux'] : ['pectoraux'], muscles_secondaires: x === TRACTIONS ? ['biceps'] : ['triceps'], muscles_stabilisateurs: [] };
  }

  // Les options que l'app donne au moteur pour ce profil, sur un exercice sans particularité.
  function optionsDe(p, x, zone) {
    var M = Moteur(), debutant = p.debutant === true, plus65 = p.plus65 === true;
    return { slug: x.slug, mesure: x.mesure, equipement: x.equipement, famille: x.famille, intention: 'progresser', reglage: p.reglage || null, objectif: p.objectif || null, seancesSousConsigne: [],
             debutant: debutant, anciennete: p.anciennete || null, plus65: plus65, corps: 0, correction: zone, echelle: x.mesure === 'reps', lestPossible: false, lestReponse: null, plusFacile: null,
             protegee: M.populationProtegee({ plus65: plus65, debutant: debutant, objectif: p.objectif || null }),
             prudence: p.prudence || null };
  }

  // Une partie : l'historique de l'exemple, et de quoi y jouer une séance de plus.
  function partie(p, x, zone) {
    var M = Moteur(), S = Seance(), opt = optionsDe(p, x, zone), histoire = [], n = 0, consigne = null;
    // `faites` : `[{ charge, reps, ressenti, repos }]` ; `prevues` : les séries de la séance (une série pas encore faite laisse la réaction parler).
    return function jouer(faites, prevues, essai) {
      var t = DEPART + n * ECART_JOURS * JOUR, debut = new Date(t).toISOString(), k = 0;
      var ids = function () { return 'x' + n + '-' + (++k); };
      var seance = S.ajouterExercice(S.creer({ id: 'x' + n, userId: 'exemple', idSerie: ids }), x.slug, ids, { series: Math.max(prevues || 0, faites.length) });
      var instant = t;
      faites.forEach(function (f, j) {
        var s = seance.exercices[0].series[j];
        instant += j === 0 ? 0 : (f.repos || REPOS_LONG);
        s.charge_kg = f.charge; s.reps = f.reps; s.ressenti = f.ressenti || null; s.rang = j + 1; s.validee_a = new Date(instant).toISOString();
      });
      var groupe = { seance: { id: 'x' + n, debut: debut }, series: seance.exercices[0].series.filter(function (s) { return s.validee_a; }) };
      var figee = M.consigneDExercice(histoire, undefined, debut, opt);
      // Chaque séance d'exemple a reçu une consigne, comme dans l'app : le coach juge ce qu'il a demandé.
      if (figee && figee.consigne && figee.consigne.etat !== 'silence') opt = Object.assign({}, opt, { seancesSousConsigne: opt.seancesSousConsigne.concat(['x' + n]) });
      var u = M.suiteDExercice(histoire, groupe, undefined, new Date(t + 60 * MINUTE).toISOString(), opt);
      var suites = {}, consignes = {}, catalogue = {}, structure = {}, noms = {};
      suites[x.slug] = u ? { consigne: u.apres.consigne, cranSuivant: u.cranSuivant, cranSuivantApprochee: u.cranSuivantApprochee === true, testConfirme: u.testConfirme === true, ecart: null } : null;
      consignes[x.slug] = figee; catalogue[x.slug] = fiche(x); structure[x.slug] = seance.exercices[0].series.length; noms[x.slug] = x.nom;
      var plan = Plan().planDeSeance({ seance: { id: 'x' + n, debut: debut, edition: false, exercices: seance.exercices }, consignes: consignes, catalogue: catalogue,
        reglage: opt.reglage, objectif: opt.objectif, debutant: opt.debutant, paris: [], suites: suites, phase: 'maintien', volume: {}, reserve: { lancement: debut, passes: {} },
        escalier: { cartes: [], compteurs: [], noms: noms, seriesRoutine: structure, marches: [], remplacants: {}, dessous: {} } });
      if (essai !== true) { histoire = histoire.concat([groupe]); n++; consigne = u ? u.apres.consigne : null; }
      return { avant: figee ? figee.consigne : null, apres: u ? u.apres.consigne : null, exercice: plan.exercices[0], suivante: function () { return consigne; } };
    };
  }

  // Les séries que la consigne demande : la ligne, puis les séries du haut (`[{ charge, vise, haut }]`).
  function demandees(c) {
    var k = c.haut ? Math.min(SERIES, c.haut.k || 0) : 0, liste = [];
    for (var i = 0; i < SERIES; i++) {
      var l = i >= SERIES - k ? c.haut : c.ligne;
      liste.push({ charge: l.charge, vise: l.vise, haut: i >= SERIES - k });
    }
    return liste;
  }
  function laPlusLourde(liste) {
    var max = Math.max.apply(null, liste.map(function (s) { return s.charge; }));
    return { charge: max, n: liste.filter(function (s) { return s.charge === max; }).length };
  }
  // Monte, reste ou baisse : la charge la plus lourde demandée ensuite contre celle du jour, puis le nombre de séries à cette charge.
  function verbeDe(avant, apres) {
    if (apres.charge !== avant.charge) return apres.charge > avant.charge ? 'Monte' : 'Baisse';
    return apres.n > avant.n ? 'Monte' : apres.n < avant.n ? 'Baisse' : 'Reste';
  }

  // Une rep de moins après un repos court : la charge reste-t-elle ? Rejoué, jamais supposé.
  function gardeApresUnReposCourt(p, x, zone, kg) {
    var jouer = partie(p, x, zone.cle), bien = { charge: kg, reps: zone.haut - 1, ressenti: 'reste_2' };
    var c = jouer([bien, bien, bien], SERIES).apres, l = c && c.ligne;
    if (!l || l.vise === null) return false;
    var t = jouer([{ charge: l.charge, reps: l.vise, ressenti: 'reste_2' }, { charge: l.charge, reps: l.vise - 1, repos: REPOS_COURT }], SERIES, true).exercice.rate;
    return !!t && !(t.charge && t.charge.action === 'baisse') && t.boutons.some(function (b) { return b.cle === 'repos'; });
  }

  // Sur une machine, le coach ne propose que des charges qu'il a déjà vues dessous : l'exemple commence par une séance un cran plus bas.
  function connaitreLaPile(x, kg, zone, jouer) {
    if (!x.cran) return;
    var s = { charge: kg - x.cran, reps: zone.haut, ressenti: 'reste_2' };
    jouer([s, s, s], SERIES);
  }

  // L'exercice de l'exemple : le premier que le matériel de la personne permet, ou `null` (rien qui se charge : l'exemple se joue en reps).
  // Le débutant part des machines, sauf quand le but suit les barres ; la calisthénie s'exerce au poids du corps.
  function exerciceCharge(p) {
    var programme = Modele().specialiteDe(p.objectif).programme, dispo = racine.THProfil.equipementsDe(p.materiel);
    if (programme.gabarit === 'calisthenie') return null;
    return (p.debutant === true && programme.gabarit !== 'familles' ? [MACHINE, HALTERES, COUCHE] : [COUCHE, HALTERES])
      .filter(function (x) { return dispo === null || dispo.indexOf(x.equipement) >= 0; })[0] || null;
  }

  function exempleEnCharge(p, x) {
    var M = Moteur(), sp = Modele().specialiteDe(p.objectif);
    var zone = M.zoneDe(sp.programme.reps[x.equipement === 'barre' ? 0 : 1]);   // lourd seulement à la barre, comme le programme
    var kg = p.debutant === true ? x.kg.debutant : x.kg.autre;
    var jouer = partie(p, x, zone.cle);
    var egales = function (reps, reste) { return [0, 1, 2].map(function () { return { charge: kg, reps: reps, ressenti: reste }; }); };
    connaitreLaPile(x, kg, zone, jouer);
    jouer(egales(zone.haut - 1, 'reste_2'), SERIES);   // la séance d'avant l'exemple : le coach a déjà un repère
    var seances = [];
    var ajouter = function (r, faites, enSeance, titre) {
      var charges = faites.map(function (f) { return { charge: f.charge }; });
      var apres = enSeance ? enSeance : laPlusLourde(demandees(r.apres));
      var k = r.exercice.constat;
      seances.push({ titre: titre || null, verbe: verbeDe(laPlusLourde(charges), apres), series: faites.map(function (f) { return { texte: Modele().chargeFois(f.charge, f.reps, undefined, { nature: 'fait', objet: null }), neuve: f.charge > kg }; }),
                     fait: enSeance ? null : k ? k.verdict : null, suite: enSeance ? r.exercice.rate.phrase : k ? k.suite : null });
    };
    var premiere = egales(zone.haut, 'reste_2'), r = jouer(premiere, SERIES);
    ajouter(r, premiere);
    var premier = r.apres.haut ? (r.apres.haut.k || 0) : r.apres.ligne.charge > kg ? SERIES : 0;   // sur combien de séries le premier cran se pose
    // Deux séances : la charge neuve d'abord au bas de la zone (ou une rep de moins sur deux séries, quand toute la séance a monté), puis mieux.
    [0, 1].forEach(function (plus) {
      var c = r.apres;
      var f = demandees(c).map(function (s, i) { return { charge: s.charge, reps: s.haut ? Math.min(zone.haut, zone.bas + plus) : plus === 0 && s.charge > kg && i > 0 ? s.vise - 1 : s.vise, ressenti: s.haut ? 'reste_1' : 'reste_2' }; });
      r = jouer(f, SERIES);
      ajouter(r, f);
    });
    // Un jour sans : la première série s'arrête loin sous la zone, rien en réserve. Le coach répond en séance ; s'il se tait, sa
    // réponse est celle de la fois d'après, une fois la séance faite.
    var demandee = demandees(r.apres)[0].charge;
    var ratee = { charge: demandee, reps: Math.max(1, zone.bas - zone.loin), ressenti: 'reste_0' }, rl = jouer([ratee], SERIES, true).exercice.rate;
    if (rl) ajouter({ exercice: { rate: rl } }, [ratee], { charge: rl.charge && typeof rl.charge.kg === 'number' ? rl.charge.kg : demandee, n: 1 });
    else {
      // Une autre partie, à charges égales : le jour sans arrive juste après une séance réussie. Quand le cran du dessous est loin
      // (une pile de 5 en 5 kg), le coach garde la charge plus longtemps : le jour sans descend jusqu'à ce qu'il la baisse.
      var sans = null, autre, jourSans;
      for (var reps = ratee.reps; reps >= 1 && (sans === null || !(laPlusLourde(demandees(sans.apres)).charge < demandee)); reps--) {
        autre = partie(p, x, zone.cle);
        connaitreLaPile(x, kg, zone, autre);
        autre(egales(zone.haut, 'reste_1'), SERIES);
        jourSans = [0, 1, 2].map(function () { return { charge: demandee, reps: reps, ressenti: 'reste_0' }; });
        sans = autre(jourSans, SERIES);
      }
      ajouter(sans, jourSans, null, 'Un autre exemple, un jour sans');   // une autre partie : elle ne suit pas les séances d'au-dessus
    }
    return { titre: x.nom + ', de ' + zone.bas + ' à ' + zone.haut + ' reps', seances: seances,
             // Ce que les règles d'à côté disent, lu sur la partie jouée.
             premierPas: premier, reposCourt: gardeApresUnReposCourt(p, x, zone, kg) };
  }

  // La calisthénie s'exerce au poids du corps : la même histoire en reps. Les bornes viennent de la fiche du but.
  function exempleEnReps(p) {
    var M = Moteur(), x = TRACTIONS, b = Modele().specialiteDe(p.objectif).repsDuCorps, jouer = partie(p, x, null), seances = [];
    var trois = function (reps, reste) { return [0, 1, 2].map(function (i) { return { charge: null, reps: Math.max(1, reps - i), ressenti: i === 0 ? reste : null }; }); };
    var ajouter = function (faites, r) {
      var c = M.corpsDe(r.apres), k = r.exercice.constat, dur = !!c && c.cote === 'dur', facile = !!c && c.cote === 'facile';
      seances.push({ verbe: dur ? 'Monte' : facile ? 'Baisse' : 'Reste', series: faites.map(function (f) { return { texte: Modele().chargeFois(0, f.reps, undefined, { nature: 'fait', objet: null }), neuve: false }; }),
                     fait: k ? k.verdict : null,
                     suite: dur ? 'Tu arrives en haut de tes bornes : je te propose une version plus dure.' : facile ? 'Tu passes sous tes bornes : je te propose une version plus facile.' : k ? k.suite : null });
    };
    var reserve = 'reste_2';
    jouer(trois(b.haut - 3, reserve), SERIES);
    [[b.haut - 2, reserve], [b.haut, 'reste_2'], [b.haut, 'reste_2']].forEach(function (s) { var f = trois(s[0], s[1]); ajouter(f, jouer(f, SERIES)); });
    var sous = partie(p, x, null), peu = trois(Math.max(1, b.bas - 1), 'reste_0');
    sous(peu, SERIES);
    ajouter(peu, sous(peu, SERIES));
    return { titre: x.nom + ', de ' + b.bas + ' à ' + b.haut + ' reps', seances: seances, premierPas: 0, reposCourt: false, enReps: true };
  }

  // Ce que le coach dit du poids du corps à ce but (« Sous 4 reps deux séances de suite… ») : sa phrase, jamais une copie.
  function phraseDuCorps(p) {
    var b = Modele().specialiteDe(p.objectif).repsDuCorps, milieu = Math.floor((b.bas + b.haut) / 2) + 1, jouer = partie(p, TRACTIONS, null);
    var c = jouer([{ charge: null, reps: milieu }, { charge: null, reps: milieu - 1 }], 2).apres;
    return c && Moteur().corpsDe(c) ? Moteur().pourquoiDuCorps(c) : null;
  }

  var TITRE = 'Comment ton coach décide';
  // LA PAGE : ce que l'écran pose, dans l'ordre. Aucune décision dans l'écran.
  function page(p) {
    var sp = Modele().specialiteDe(p.objectif), x = exerciceCharge(p), ex = x ? exempleEnCharge(p, x) : exempleEnReps(p), regles = [];
    var muet = Moteur().coachSeTait(p.intention || null);   // « Juste un carnet » : la page dit que le coach se tait, puis ce qu'il dirait
    if (ex.premierPas === 1) regles.push('D\u2019ordinaire, je monte d\u2019un cran, celui de ton matériel, et d\u2019abord sur une seule série.');
    else if (ex.premierPas > 1) regles.push('Quand ta séance est réussie avec de la marge, je monte d\u2019un cran, celui de ton matériel.');
    else if (!ex.enReps) regles.push('J\u2019ajoute d\u2019abord des reps. Le cran suivant de ton matériel vient quand tu peux le tenir.');
    if (ex.reposCourt) regles.push('Une série ratée ne veut pas dire « trop lourd ». Si ton repos était court, je garde la charge et je te propose de souffler plus.');
    var corps = phraseDuCorps(p);
    if (corps) regles.push(corps);
    if (sp.programme.volume) regles.push('Avec peu de séances dans la semaine, tu fais moins de séries par muscle. En faire plus ajoute encore un peu de muscle, de moins en moins à chaque série.');
    regles.push('Le « Pourquoi ? » de chaque exercice donne la raison du jour, avec tes chiffres.');
    return {
      titre: TITRE,
      intro: (muet ? 'Tu as choisi « ' + racine.THProfil.libelleDe(racine.THProfil.INTENTIONS, p.intention) + ' » : je ne te propose rien. Voici comment je décide quand on me laisse parler. ' : '') + 'Je pars de ce que tu as fait : la charge, les reps, et ce qu\u2019il t\u2019en restait. Je propose, tu décides.',
      exemple: { titre: ex.titre, note: 'Un exemple inventé. Les réponses sont celles que je donne' + (muet ? ' quand je parle.' : ' vraiment, avec tes réglages.'), seances: ex.seances },
      regles: { titre: 'À chaque fois', phrases: regles },
      sources: { titre: 'D\u2019où ça vient', phrases: ['Ajouter des reps ou de la charge avec le temps fait mieux que tout figer : des études vont dans ce sens, surtout chez des débutants.',
        'Le moment exact où monter est un repère de coach, pas une règle prouvée.'] }
    };
  }

  var api = { optionsDe: optionsDe, partie: partie, TITRE: TITRE, page: page };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THDecide = api;
})(typeof self !== 'undefined' ? self : globalThis);
