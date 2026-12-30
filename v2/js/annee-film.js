// v2/js/annee-film.js — « TON ANNÉE » EN UN SEUL FILM (24/12/2026, specs/deltas/2026-12-24-film-de-l-annee.md) : les faits du film, et l'hôte qui le joue.
//
// Chargé À LA DEMANDE par `annee.js`, jamais dans la coquille du service worker. Deux choses, et rien d'autre :
//   · `faits(vue)` (pur) : ce que le film affiche, tiré des écrans déjà assemblés par `Annee.ecrans3D` ; aucun second calcul. `null` quand le film n'a pas
//     (encore) la scène qu'il faut : l'app joue alors le bilan 3D d'avant (`bilan3d.js`), qui reste le SECOURS de toutes les années ;
//   · `ouvrir(hote, opts)` : UN document (`iframe.srcdoc`, comme les écrans de `bilan3d.js` : scripts et feuille externes, la CSP l'exige) qui dessine tout
//     (/annee/*.js). Il parle par `postMessage` : film → app `present`, `pret`, `repli` (trop lent, sans 3D, un fichier manque), `fichier`, `fermer` ;
//     app → film `faits`, `envoye`, `arret`. AUCUNE attente sans issue : sans nouvelles à temps, c'est le repli.
(function (racine) {
  'use strict';
  var ATTENTE_DOCUMENT = 10000, ATTENTE_PRET = 45000;
  function M() { return racine.THModele || require('./modele.js'); }
  function A() { return racine.THAnnee || require('./annee.js'); }

  // ── les faits ──────────────────────────────────────────────────────────────────────────────────────────────────────
  // Un disque, une plaque du film vaut toujours un poids rond : le plus petit de 1, 2, 5, 10… (à partir de `depuis`) qui tient en tant de pièces (un téléphone n'en dessine pas plus).
  var DISQUES_MAX = 3000, PIECES_MAX = 10000, PLAQUES_MAX = 28;   // au-delà, les chiffres gravés sur la pile ne se lisent plus
  // Le cardio a sa scène à partir d'une demi-heure dans l'année : en dessous, c'est un échauffement.
  var CARDIO_MIN = 30;
  var DESSINS = { tapis_roulant: 'tapis', marche_inclinee_tapis: 'tapis', velo_machine: 'velo', spinning: 'velo', velo_air: 'velo' };
  // Les objets que le film sait construire en disques (un fichier par objet, /annee/<clé>.js) : les clés de `Bilans.ECHELLE`.
  var OBJETS = ['locomotive', 'avion', 'tgv', 'ariane'];
  // LES SOMMETS CONNUS, une seule table (mètres). `cle` : l'image et le chemin de la randonnée (/annee/sommet-<cle>.webp, /annee/sommets.js). Hauteurs lues le 25/12/2026, sources dans
  // specs/deltas/2026-12-25-la-montagne-de-l-annee.md.
  var SOMMETS = [{ cle: 'table', nom: 'la montagne de la Table, au Cap,', h: 1086 }, { cle: 'ventoux', nom: 'le mont Ventoux', h: 1910 }, { cle: 'canigou', nom: 'le Canigou', h: 2785 }, { cle: 'fuji', nom: 'le mont Fuji', h: 3776 },
    { cle: 'blanc', nom: 'le mont Blanc', h: 4807 }, { cle: 'kili', nom: 'le Kilimandjaro', h: 5895 }, { cle: 'everest', nom: 'l’Everest', h: 8849 }];
  function sommet(cle) { return SOMMETS.filter(function (s) { return s.cle === cle; })[0]; }
  // LA MONTÉE (/annee/ascension.js, posée par /annee/montage.js) : une traction, un barreau, une cinquantaine de centimètres. Elle se joue dès que l'échelle dépasse la tour Montparnasse :
  // en dessous, le film ne montrerait qu'un petit bout de ciel. Hauteurs en mètres ; `decor` : ce que l'on voit passer.
  var BARREAU = .5, MONTEE_MIN = 210, REPERES = [
    { nom: 'l’Arc de Triomphe', court: 'Arc de Triomphe', h: 50 }, { nom: 'la tour Montparnasse', court: 'Tour Montparnasse', h: MONTEE_MIN }, { nom: 'la tour Eiffel', court: 'Tour Eiffel', h: 330, decor: 'eiffel' },
    { nom: 'le Burj Khalifa', court: 'Burj Khalifa, Dubaï', h: 828, decor: 'burj' }, { nom: sommet('ventoux').nom, court: 'Mont Ventoux', h: sommet('ventoux').h, decor: 'mont' }, { nom: sommet('blanc').nom, court: 'Mont Blanc', h: sommet('blanc').h, decor: 'mont' }];
  function monteeDe(b) { return b.tractions * BARREAU > MONTEE_MIN ? { tractions: b.tractions, pas: BARREAU, reperes: REPERES } : null; }
  // L'ESCALE (/annee/escale.js, posée par /annee/montage.js) : le cardio de l'année, en paysage. `decor` : le fichier (/annee/escale-<decor>.js) ; `velo`, `coque` : ce que l'on conduit ;
  // `nom` : ce que la personne en a fait, au pluriel. Un exercice absent d'ici (un sport, une machine sans paysage, un exercice à elle) a la route et son nom.
  var PAYSAGES = {
    randonnee: { decor: 'montagne', nom: 'Tes randonnées' }, trail: { decor: 'montagne', nom: 'Tes sorties en trail' }, alpinisme: { decor: 'montagne', nom: 'Tes sorties en montagne' }, ski_de_randonnee: { decor: 'montagne', nom: 'Tes sorties à ski' },
    ski_alpin: { decor: 'montagne', nom: 'Tes sorties à ski' }, ski_de_fond: { decor: 'montagne', nom: 'Tes sorties à ski' }, snowboard: { decor: 'montagne', nom: 'Tes sorties en snowboard' }, escaliers: { decor: 'montagne', nom: 'Tes séances d’escaliers' },
    cyclisme: { decor: 'route', velo: true, nom: 'Tes sorties à vélo' }, vtt: { decor: 'route', velo: true, nom: 'Tes sorties à VTT' }, velo_machine: { decor: 'route', velo: true, nom: 'Tes séances de vélo' }, velo_couche: { decor: 'route', nom: 'Tes séances de vélo' },
    velo_air: { decor: 'route', velo: true, nom: 'Tes séances de vélo' }, spinning: { decor: 'route', velo: true, nom: 'Tes séances de spinning' }, tapis_roulant: { decor: 'route', nom: 'Tes séances de tapis' }, marche_inclinee_tapis: { decor: 'route', nom: 'Tes marches sur tapis' },
    course_a_pieds: { decor: 'route', nom: 'Tes courses' }, marche: { decor: 'route', nom: 'Tes marches' }, marche_nordique: { decor: 'route', nom: 'Tes marches' }, roller: { decor: 'route', nom: 'Tes sorties en roller' },
    natation: { decor: 'lac', nom: 'Tes séances de natation' }, kayak: { decor: 'lac', coque: true, nom: 'Tes sorties en kayak' }, rameur: { decor: 'lac', coque: true, nom: 'Tes séances de rameur' }
  };
  // La montagne d'une année : la première qui n'est pas dépassée de plus d'un dixième. Au-delà de l'Everest, on repart du pied, autant de fois qu'il le faut (`tours`).
  // Sans montée notée, la montagne n'est qu'un chemin : ni nom, ni hauteur.
  var DEPASSE = 1.1;
  function montagneDe(m) {
    if (!m) return { cle: 'blanc', h: 0, tours: 0, dit: '' };
    var s = SOMMETS.filter(function (x) { return x.h * DEPASSE >= m; })[0], e = SOMMETS[SOMMETS.length - 1], n = Math.floor(m / e.h), plus = Math.round(m - n * e.h);
    return s ? { cle: s.cle, h: s.h, tours: 0, dit: M().majuscule(s.nom) + ' en fait ' + enMetres(s.h) } : { cle: e.cle, h: e.h, tours: n, dit: (n > 1 ? n + ' fois ' + e.nom : M().majuscule(e.nom)) + (plus ? ', et ' + enMetres(plus) + ' de plus' : '') };
  }
  function enMetres(v) { return M().nombreGroupe(Math.round(v)) + '\u00a0m'; }
  function enKm(v) { return v < 100 ? enMetres(v) : (v < 9950 ? M().nombreTexte(v / 1000, 1) : M().nombreGroupe(Math.round(v / 1000))) + '\u00a0km'; }
  function enDuree(v) { return M().dureeEnMinutes(Math.round(v / 60)); }
  // Ce que chaque sortie ajoute : une étape chacune. Trop nombreuses pour se lire, une étape par mois où il y en a eu.
  var ETAPES_MAX = 24;
  function etapesDe(s, mesure, dire) {
    if (s.length <= ETAPES_MAX) return s.map(function (o) { return { v: o[mesure], dit: '+\u00a0' + dire(o[mesure]) }; });
    var L = []; s.forEach(function (o) { var m = M().moisDit(o.jour), d = L[L.length - 1]; if (!d || d.m !== m) L.push(d = { m: m, v: 0 }); d.v += o[mesure]; });
    return L.map(function (d) { return { v: d.v, dit: d.m + ' +\u00a0' + dire(d.v) }; });
  }
  function escaleDe(b) {
    var c = b.cardio >= CARDIO_MIN && b.cardioDeTete, l = c && (PAYSAGES[c.slug] || { decor: 'route', nom: 'Tes séances' }), s = c && c.sorties;
    if (!s || !s.length) return null;
    // la montée si chaque sortie la porte, sinon les kilomètres si chacune les porte, sinon le temps : jamais un total où il manque des sorties
    var mesure = ['denivele', 'distance', 'secondes'].filter(function (k) { return s.every(function (o) { return o[k] > 0; }); })[0];
    if (!mesure) return null;   // une sortie sans durée, une autre sans kilomètres : rien ne se compte sur toutes
    var somme = function (k) { return s.reduce(function (t, o) { return t + o[k]; }, 0); }, total = somme(mesure), dire = { denivele: enMetres, distance: total < 1e4 ? enMetres : enKm, secondes: enDuree }, km = mesure === 'denivele' && s.every(function (o) { return o.distance > 0; });
    // une seule sortie se dit au singulier : « Ta séance de natation t’a fait parcourir » (chaque nom de la table commence par « Tes » et un féminin en « s »)
    var une = s.length === 1, nom = une ? l.nom.replace(/^Tes (\S+)s(?= |$)/, 'Ta $1') : l.nom;
    // trois textes, jamais ensemble : combien de fois, le total, le reste
    var debut = s.length + ' ' + nom.replace(/^T(es|a) /, '') + (PAYSAGES[c.slug] ? '' : ' (' + c.nom.toLowerCase() + ')'), temps = somme('secondes');
    var suite = mesure === 'denivele' ? 'de montée' + (km ? ' · ' + M().nombreGroupe(Math.round(somme('distance') / 1000)) + '\u00a0km' : '') : mesure === 'distance' && temps ? 'en ' + enDuree(temps) : '';
    var montagne = l.decor === 'montagne' ? { sommet: montagneDe(mesure === 'denivele' ? total : 0), etapes: etapesDe(s, mesure, dire[mesure]) } : {};
    return Object.assign({ decor: l.decor, velo: !!l.velo, coque: !!l.coque, nom: PAYSAGES[c.slug] ? nom : c.nom, debut: debut, mesure: mesure, total: total, sorties: s.map(function (o) { return o[mesure]; }), dit: dire[mesure](total), suite: suite }, montagne);
  }
  function kgParPiece(kg, max, depuis) {
    for (var dix = 1; ; dix *= 10) for (var i = 0; i < 3; i++) { var u = [1, 2, 5][i] * dix; if (u >= depuis && Math.round(kg / u) <= max) return u; }
  }
  function poidsDit(kg) { return kg === 1000 ? 'une tonne' : kg > 1000 ? kg / 1000 + ' tonnes' : M().kgTexte(kg); }
  function poidsGrave(kg) { return kg === 1000 ? '1 TONNE' : poidsDit(kg).toUpperCase(); }
  // Le type que les médailles portent le plus, son surnom et sa phrase : la règle et la table de Progression (`Modele.typeQuiDomine`, `DITS_DES_TYPES`).
  function typeDeTete(r) {
    var d = M().typeQuiDomine(r), mots = d && M().DITS_DES_TYPES[d.cle];
    return d ? { n: r.types[0].n, quoi: d.fait, titre: mots.titre, dit: mots.phrase } : null;
  }
  // LE FILM SE CHOISIT SUR L'ANNÉE VÉCUE, jamais sur le but coché : celui des charges si l'année a ses scènes, sinon « Le poids de l'année » (machines, haltères,
  // petites années), sinon `null` et l'app joue le bilan d'avant. Chaque film lit les mêmes écrans ; ce qu'un écran n'a pas, sa scène ne se joue pas.
  function faits(vue) {
    var e = A().ecrans3D(vue), par = {};
    if (e.sousPlancher || !e.ouverture) return null;
    e.contenu.forEach(function (x) { par[x.cle] = x.donnees; });
    if (par.reps) return desTractions(vue, e.ouverture.donnees, par);
    if (!par.tonnes || !par.muscle || par.muscle.zones.length < 2) return null;
    return desCharges(vue, e.ouverture.donnees, par) || duPoids(vue, e.ouverture.donnees, par);
  }
  // LA PHRASE DE FIN suit la situation (`Bilans.situationDe`), en lignes : [texte, en couleur]. Choisies par Aurélien le 24/12/2026 : un fait à la personne ou la suite, jamais l'absence.
  function phraseDeFin(situation, an, avance, plusLourd) {
    var suite = an + 1, kg = plusLourd || (avance && avance.b);
    if (situation === 'arrive') return [[an + ', c’était'], ['l’échauffement.'], ['La suite', 1], ['en ' + suite + '.', 1]];
    if (situation === 'longtemps') return [['La salle est'], ['toujours là.'], [kg ? 'Et tes ' + M().kgTexte(kg) + ' aussi.' : 'À ton rythme.', 1]];
    if (situation === 'parfois') return avance ? [[titreDe(avance) + ' : ' + M().kgTexte(avance.b) + '.'], ['Et si ' + suite + ' allait', 1], ['plus haut ?', 1]] : [['En ' + suite + ','], ['tu peux faire'], ['encore mieux.']];
    return [['Rendez-vous'], ['en ' + suite + '.']];
  }
  // Ce que tous les films disent de la même façon : l'année, la personne, le jour, et le poids soulevé.
  function communs(vue, o, t, avance, plusLourd) {
    var kg = vue.bilan.tete.kg || 0, jour = o.pastille;
    return { an: o.an, montee: monteeDe(vue.bilan), escale: escaleDe(vue.bilan), fin: phraseDeFin(vue.bilan.situation, +o.an, avance, plusLourd), phrase: o.phrase, qui: o.pseudo, au: jour ? jour.replace(/^Au/, 'au').replace(new RegExp('\\s' + o.an + '$'), '') : '',
      tete: { nom: 'Tes tonnes', dit: 'Tu as soulevé', valeur: Math.floor(kg / 1000), unite: 't', texte: M().tonnesTexte(kg), long: 'tonnes', note: t.note } };
  }
  function pileLisible(a) { return a.kind === 'machine' && a.pas > 0 && a.nb > 1 && a.nb <= PLAQUES_MAX; }
  // un exercice s'écrit d'une seule façon dans les deux films : « Développé couché », « Tapis roulant »
  function enTitre(nom) { return M().majuscule(nom.toLowerCase()); }
  function titreDe(a) { return enTitre(a.exo); }

  // Où la barre attend, d'après le geste (`Modele.placeDuGeste`) : posée au sol (un soulevé de terre, un arraché) ou sur les crochets d'un support (un squat, un couché, un militaire).
  function attendAuSol(place) { return place === 'sol' || place === 'tete'; }

  // LE FILM DES CHARGES (/annee/film.js) : une barre dont la charge a battu tout ce qui précède, un avion ou une locomotive de disques, des médailles.
  function desCharges(vue, o, par) {
    var b = vue.bilan, t = par.tonnes, z = par.muscle, a = par.avance, m = par.medailles, c = par.charge, sa = c && c.salle;
    if (OBJETS.indexOf(t.objet.cle) < 0 || !m) return null;
    if (!a || !(a.kind === 'barre' && a.disques.length || pileLisible(a))) return null;
    if (!c || c.variante !== 'barre' || !sa || !sa.disques || !sa.disques.length) return null;
    var kg = b.tete.kg, u = kgParPiece(kg, DISQUES_MAX, 10), ob = t.objet, d = Math.round(ob.masse * 1000 / u), n = Math.round(kg / u);
    return Object.assign(communs(vue, o, t, a, c.kg1), {
      genre: 'charges', sexe: vue.sexe === 'femme' ? 'femme' : 'homme', choisir: !!vue.surSilhouette, attente: 'Je prépare tes ' + M().nombreGroupe(n) + ' disques.',
      disques: n, par: u / 1000, disque: 'Un disque = ' + poidsDit(u), gravure: poidsGrave(u),
      objet: { genre: ob.cle, n: ob.n, disques: d, texte: t.phrase, note: ob.legende + ', soit ' + M().nombreGroupe(d) + ' disques' },
      zones: z.zones.map(function (x) { return [x.cle, x.libelle, x.pct]; }), cardio: cardioEnMots(b),
      avance: Object.assign({ titre: titreDe(a), de: a.a, a: a.b, reps: a.repsTxt, gain: a.pill, dates: a.dates },
        a.kind === 'machine' ? { genre: 'pile', pas: a.pas, plaques: a.nb } : { genre: 'barre', barre: a.barre, disques: a.disques, auSol: attendAuSol(a.place) }),
      medailles: { total: m.total, titre: 'Tes records de toujours', tete: typeDeTete(vue.repartition) },
      charge: { genre: 'barre', titre: c.titre, de: c.kg0, a: c.kg1, barre: sa.barre, disques: sa.disques, auSol: attendAuSol(sa.place), quand: c.quand, vie: c.vieVraie ? c.vie : '' }
    });
  }

  // LE POIDS DE L'ANNÉE (/annee/masse.js) : tout ce qui a été soulevé, en plaques et en haltères, sur une seule machine. Le poids d'une pièce suit l'année ; l'exercice
  // qui a avancé, le cardio et les médailles n'ont leur scène que s'ils existent. Les muscles vont du moins au plus travaillé : la caméra monte.
  // Les haltères du film pèsent ce qui a été soulevé aux haltères. La pile de plaques porte les noms des muscles : trop petite pour ça, tout est en plaques.
  var PLAQUES_MIN = 180, PETITE_ANNEE = 10000;
  function duPoids(vue, o, par) {
    var b = vue.bilan, t = par.tonnes, a = par.avance, m = par.medailles, kg = b.tete.kg, u = kgParPiece(kg, PIECES_MAX, kg < 5 * PLAQUES_MIN ? 1 : 5), tete = typeDeTete(vue.repartition);
    var muscles = par.muscle.zones.filter(function (x) { return x.pct > 0; }).map(function (x) { return [x.libelle, x.pct]; }).reverse();
    if (muscles.length < 2) return null;
    var cardio = cardioDuPoids(b), n = Math.round(kg / u), h = Math.round(b.tonnes.halteres / u), compteur = kg < PETITE_ANNEE ? { valeur: Math.round(kg), unite: 'kg' } : null; if (n - h < PLAQUES_MIN) h = 0;
    return Object.assign(communs(vue, o, t, a), {
      genre: 'poids', attente: 'Je prépare ton année.', pieces: n, halteres: h, pieceDite: M().kgTexte(u), unite: (h ? 'Une plaque ou un haltère = ' : 'Une plaque = ') + poidsDit(u),
      compteur: compteur,
      partHalteres: h ? 'dont ' + (compteur ? M().nombreGroupe(Math.round(b.tonnes.halteres)) + '\u00a0' + compteur.unite : M().tonnesTexte(b.tonnes.halteres)) + ' aux haltères' : '',
      muscles: muscles,
      avance: avanceDuPoids(a), cardio: cardio, escale: cardio && cardio.dessin ? null : escaleDe(b), medailles: m ? { n: m.total, fait: tete ? tete.quoi : '' } : null
    });
  }
  // L'ASCENSION (/annee/ascension.js) : l'année est au poids du corps (`Bilans.faitDeTete`, la règle des écrans) et ses tractions font une échelle assez haute. La figure, la série
  // d'affilée et les records n'ont leur scène que s'ils ont avancé. `POSES` : les figures entières que le film sait dessiner ; une marche avant la figure n'est pas la figure.
  var POSES = { front_lever: 'front_lever', planche_complete_street: 'planche', poirier: 'equilibre' };
  function desTractions(vue, o, par) {
    var b = vue.bilan, m = par.medailles, h = monteeDe(b), t = b.tractionsDAffilee, tete = typeDeTete(vue.repartition), an = Number(o.an);
    if (!h) return null;
    var fig = Object.keys(POSES).filter(function (s) { var x = b.tenues[s]; return x && x.a > x.de; }).sort(function (x, y) { return b.tenues[y].a - b.tenues[y].de - b.tenues[x].a + b.tenues[x].de; })[0], x = fig && b.tenues[fig];
    return Object.assign(communs(vue, o, par.tonnes || {}, par.avance), h, {
      genre: 'tractions', montee: null, escale: null, sexe: vue.sexe === 'femme' ? 'femme' : 'homme', choisir: !!(fig && vue.surSilhouette), attente: 'Je prépare tes ' + M().nombreGroupe(h.tractions) + ' barreaux.', reps: b.tete.reps,
      figure: x ? { cle: POSES[fig], titre: x.nom, de: x.de, a: x.a, dates: M().jourDit(x.jourDe, { annee: an }) + ' → ' + M().jourDit(x.jourA, { annee: an }) } : null,
      suite: t.avant > 0 && t.pendant > t.avant ? { titre: 'Aux tractions', de: t.avant, a: t.pendant, avant: 'avant ' + o.an } : null,
      records: m ? { total: m.total, titre: 'Tes records de toujours', tete: tete ? tete.quoi : '' } : null, tonnes: M().tonnesValeur(b.tonnes.kg) > 0 ? M().tonnesTexte(b.tonnes.kg) : ''
    });
  }
  // Rien quand sa page suit (`escaleDe`) : elle le dit mieux, juste après (Aurélien, 25/12/2026).
  function cardioEnMots(b) { var c = b.cardioDeTete; return b.cardio && !escaleDe(b) ? 'Et ' + M().dureeEnMinutes(b.cardio) + ' de cardio' + (c ? (c.seul ? ' : ' : ', surtout : ') + c.nom.toLowerCase() : '') + '.' : ''; }
  // Le cardio que la personne a vraiment fait, nommé. `DESSINS` : les machines que ce film dessine dans sa salle ; les autres exercices ont leur paysage (`escaleDe`).
  function cardioDuPoids(b) {
    var c = b.cardio >= CARDIO_MIN && b.cardioDeTete;
    // une lumière du film (un tapis, un repère, un voyant) : dix minutes pour un peu de cardio, puis une demi-heure, une heure, et des heures entières au-delà de 180
    var pas = b.cardio <= 240 ? 10 : b.cardio <= 720 ? 30 : 60 * Math.ceil(b.cardio / 60 / 180);
    return c ? { minutes: b.cardio, pas: pas, pasDit: M().dureeEnMinutes(pas), nom: enTitre(c.nom), seul: c.seul, dessin: DESSINS[c.slug] || '' } : null;
  }
  // L'exercice qui a avancé, selon ce qui le charge : la pile, la paire d'haltères, la barre. Ailleurs (lest, pas irrégulier), pas de scène.
  function avanceDuPoids(a) {
    var x = a && { titre: titreDe(a), de: a.a, a: a.b, reps: M().repsTexte(a.reps) };
    if (!x) return null;
    if (pileLisible(a)) return Object.assign(x, { genre: 'pile', pas: a.pas, plaques: a.nb });
    if (a.kind === 'halteres' && a.pas > 0) return Object.assign(x, { genre: 'halteres', paire: a.paire !== false, crans: Math.round((a.b - a.a) / a.pas) });
    if (a.kind === 'barre' && a.disques.length) return Object.assign(x, { genre: 'barre', barre: a.barre, disques: a.disques });
    return null;
  }

  // LE FILM DU WINTER ARC (/annee/hiver.js) : `w` = `faits.filmDeWinterArc`. Le matériel de chaque mouvement se lit dans le catalogue (`Modele.placeDuGeste`),
  // jamais sur un exercice nommé. Les disques et la pile se composent dans le film (`depart.js`).
  // un disque tenu, un matériel sans dessin, une pile trop haute pour se lire : ses kilos, en disques
  function enDisques(m, d, a) { return { genre: 'corps', place: m.equipement === 'disque' && m.place && ['buste', 'mains'].indexOf(m.place.corps) >= 0 ? m.place.corps : 'tapis', lest: true, de: d, a: a, barre: 0, disques: m.disques }; }
  function matiereDuWinterArc(m) {
    var s = m.salle || {}, kind = s.kind, a = m.arrivee.charge, d = m.depart ? m.depart.charge : a, place = m.place || {};
    if (a === null || kind === 'lest') return Object.assign({ genre: 'corps', place: place.corps }, a === null ? {} : { lest: true, de: d, a: a, barre: 0, disques: m.disques });
    if (kind === 'barre' || m.equipement === 'machine_smith') return { genre: 'barre', place: place.barre, de: d, a: a, barre: m.barre, disques: m.disques, cotes: 2 };
    if (kind === 'machine' && s.nb > 1) return pileLisible(s) ? { genre: 'machine', de: d, a: a, pas: s.pas, nb: s.nb } : enDisques(m, d, a);
    if (kind === 'halteres') { var n = s.paire ? 2 : 1; return { genre: 'halteres', paire: n > 1, place: ['tete', 'epaules', 'banc'].indexOf(place.barre) >= 0 ? 'tete' : 'sol', kgAvant: d / n, kg: a / n }; }
    if (m.equipement === 'kettlebell') return { genre: 'halteres', boule: true, place: 'sol', kgAvant: d, kg: a };
    return enDisques(m, d, a);
  }
  // RIEN N'A MONTÉ (26/12/2026, specs/deltas/2026-12-26-winter-arc-rien-n-a-monte.md) : un fait vrai sous la série, le total avec les dates, et la phrase d'Aurélien. Jamais « rien n'a bougé »,
  // jamais le nombre de séances.
  var FIN_COURTE = ['Ce n’était que', 'l’échauffement.'];
  function ditDeLaSerie(court, au, depuis) { return court.tenu ? 'Peu de gens peuvent en dire autant.' : 'Ta plus ' + (au ? 'longue' : 'lourde') + ' série depuis le ' + depuis; }
  function totalDit(t) { return !t ? '' : ' · ' + (t.kg ? M().tonnesTexte(t.kg) : M().repsTexte(t.reps)); }
  function faitsDuWinterArc(w) {
    if (!w) return null;
    var Mo = M(), long = function (j) { return Mo.jourDit(j, { mois: 'long' }); }, une = w.mouvements[0];
    return { genre: 'hiver', an: w.an, attente: 'Je prépare ton Winter Arc.', tete: { note: '' }, jour: long(w.debut), dates: Mo.majuscule(Mo.depuisOuPlage(w.debut, w.fin, w.jour)) + totalDit(w.court && w.court.total), phrase: w.phrase, court: !!w.court,
      courtDit: w.court ? ditDeLaSerie(w.court, une.arrivee.charge === null, long(w.debut)) : '', suite: w.court ? FIN_COURTE : [],
      mouvements: w.mouvements.map(function (m) {
        var plusLourd = !!m.depart && m.arrivee.charge !== null && m.arrivee.charge > m.depart.charge, corps = m.arrivee.charge === null;
        return Object.assign({ nom: enTitre(Mo.nomParle(m.nom)), gain: !m.depart ? null : plusLourd ? 'charge' : 'reps', avant: m.depart ? m.depart.mesure : '', avantDit: m.depart && m.depart.premiere ? 'Ta première séance du défi' : 'Avant ton Winter Arc', apres: m.arrivee.mesure,
          avantReps: m.depart ? m.depart.reps : 0, reps: m.arrivee.reps, tete: corps ? '' : m.arrivee.mesure.replace(/\d+$/, ''), queue: corps ? 'rep' : '' }, matiereDuWinterArc(m));
      }) };
  }

  // ── l'hôte ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  var SVG = { quitter: '<path d="M6 6l12 12M18 6 6 18"/>', son: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path id="ondes" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', partage: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v6.5h14V13"/>' };
  function rond(id, nom, dessin, classe) { return '<button type="button" class="rond' + (classe || '') + '" id="' + id + '" aria-label="' + nom + '"><svg viewBox="0 0 24 24">' + SVG[dessin] + '</svg></button>'; }
  function bouton(id, mot, classe, cache) { return '<button type="button" class="' + classe + '" id="' + id + '"' + (cache ? ' hidden' : '') + '>' + mot + '</button>'; }
  // Le document du film. Aucun mot de la personne n'entre dans ce texte (`attente` est écrit plus haut) : les faits passent par message, et se dessinent dans l'image.
  function titreDuFilm(f) { return f.genre === 'hiver' ? 'Ton Winter Arc' : 'Ton année ' + Number(f.an); }
  function documentDuFilm(f) {
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<link rel="stylesheet" href="/annee/film.css"></head><body><div id="cadre"><canvas id="c" role="img" aria-label="' + titreDuFilm(f) + ' en 3D"></canvas><div id="zone"></div><p id="note" hidden></p><div id="barres" hidden></div>' +
      '<div class="voile" id="depart"><h1>' + titreDuFilm(f) + '</h1><p id="dit">' + f.attente + '</p><div class="jauge" id="avance"><b class="trait"></b></div>' +
        (f.choisir ? '<div id="silhouette" hidden><p>Ta silhouette</p><div class="deux">' + bouton('homme', 'Homme', 'fin') + bouton('femme', 'Femme', 'fin') + '</div></div>' : '') +
        bouton('go', 'Lancer avec le son', 'gros', true) + bouton('gomuet', 'Lancer sans le son', 'fin', true) + '</div>' +
      '<div class="voile" id="fin" hidden><div class="deux">' + bouton('fpart', 'Partager', 'gros') + bouton('revoir', 'Revoir', 'fin') + '</div><small id="mesure"></small></div>' +
      rond('quitter', 'Fermer', 'quitter', ' coin') + '<div class="coin" id="haut" hidden>' + rond('bson', 'Couper ou remettre le son', 'son') + rond('bpart', 'Partager', 'partage') + '</div>' +
      '<div class="voile" id="feuille" hidden><h1 id="ftitre">Partager</h1><p id="fdit"></p><div class="jauge" id="favance" hidden><b class="trait"></b></div>' +
        '<div id="choix"><div class="deux">' + bouton('pimage', 'Image', 'gros') + bouton('pclip', 'Vidéo de l’écran', 'gros') + '</div>' + bouton('pfilm', 'Tout le film en vidéo', 'fin') + '</div>' +
        // à une personne, une invitation ; à tout le monde, le lien général : le téléphone ne dit pas à qui l'on envoie, c'est la personne qui choisit
        '<div id="envois" hidden>' + bouton('envoyer', 'Envoyer à un ami', 'gros') + '<small>Avec une invitation : une personne, 7 jours.</small>' +
          bouton('publier', 'Publier en story', 'fin') + '<small>Avec le lien général.</small>' + bouton('copier', 'Copier le lien', 'discret') + '<small>Pour une story : colle-le avec l’autocollant Lien.</small></div>' +
        bouton('ferme', 'Fermer', 'fin') + '</div>' +
      '</div><script src="/annee/depart.js"><\/script></body></html>';
  }
  // `opts` : { faits, reglages: { essai }, liens, envoyer(blob, nom, pour), surRepli(raison, cle), surSilhouette(sexe), surFermer(ailleurs) }
  function ouvrir(hote, opts) {
    var doc = racine.document, f = doc.createElement('iframe'), fini = false, veille = null, envoi = null, envoiPour = null;
    f.className = 'film'; f.title = titreDuFilm(opts.faits) + ' en 3D';
    function dire(genre, plus) { if (f.contentWindow) f.contentWindow.postMessage(Object.assign({ film: genre }, plus || {}), racine.location.origin); }
    function attendre(ms, quoi) { clearTimeout(veille); veille = setTimeout(function () { finir(function () { opts.surRepli('sans nouvelles : ' + quoi, null); }); }, ms); }
    function finir(suivant) {
      if (fini) return;
      fini = true; clearTimeout(veille); racine.removeEventListener('message', recevoir);
      f.remove();   // le contexte 3D part avec son document
      suivant();
    }
    function fermer(ailleurs) { finir(function () { hote.hidden = true; delete hote.dataset.ecran; opts.surFermer(ailleurs === true); }); }
    function recevoir(e) {
      var m = e.data;
      if (e.source !== f.contentWindow || !m || !m.film) return;
      if (m.film === 'present') { while (f.nextSibling) hote.removeChild(f.nextSibling); attendre(ATTENTE_PRET, 'les scènes'); dire('faits', { faits: opts.faits, reglages: opts.reglages }); }
      else if (m.film === 'pret') { clearTimeout(veille); hote.dataset.film = JSON.stringify({ ms: m.ms, echelle: m.echelle, leger: m.leger }); f.contentWindow.focus(); }
      else if (m.film === 'repli') finir(function () { opts.surRepli(m.raison, m.cle || null); });
      else if (m.film === 'silhouette' && (m.sexe === 'homme' || m.sexe === 'femme')) { if (m.sexe === opts.faits.sexe) opts.surSilhouette(m.sexe); else finir(function () { opts.surSilhouette(m.sexe); }); }
      else if (m.film === 'fermer') fermer();
      else if (m.film === 'copier') Promise.resolve().then(opts.liens.copier).then(function () { dire('copie', { ok: true }); }, function () { dire('copie', { ok: false }); });
      else if (m.film === 'fichier' && m.data instanceof racine.Blob) {
        // la feuille de partage s'ouvre dans le toucher ; refusée, le même fichier repart au toucher suivant (`envoyer`)
        if (envoiPour !== m.pour) envoi = null;   // l'autre bouton : un autre lien
        envoiPour = m.pour;
        var partir = envoi || function () { return opts.envoyer(m.data, m.nom, m.pour); };
        envoi = null;
        partir().then(function (r) { envoi = r && r.issue === 'a_envoyer' ? r.envoyer : null; dire('envoye', { issue: r && r.issue, sansInvitation: !!(r && r.sansInvitation) }); }, function () { dire('envoye', { issue: 'rien' }); });
      }
    }
    racine.addEventListener('message', recevoir);
    attendre(ATTENTE_DOCUMENT, 'le document');
    f.setAttribute('srcdoc', documentDuFilm(opts.faits));
    hote.insertBefore(f, hote.firstChild); hote.hidden = false;   // SOUS l'attente de l'app et son « × », qui ne partent qu'une fois le film capable de se fermer lui-même (`present`)
    hote.dataset.ecran = 'film';
    return { fermer: fermer };
  }

  var api = { SOMMETS: SOMMETS, faits: faits, faitsDuWinterArc: faitsDuWinterArc, ouvrir: ouvrir, documentDuFilm: documentDuFilm, kgParPiece: kgParPiece, OBJETS: OBJETS, DISQUES_MAX: DISQUES_MAX, PIECES_MAX: PIECES_MAX };
  racine.THAnneeFilm = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
