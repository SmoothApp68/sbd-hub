// « MA PRIORITÉ » : L'ÉCRAN (26/12/2026, v2-atelier/specs/deltas/2026-12-26-ma-priorite.md, maquette validée par Aurélien).
//
// Module PUR : ce que l'écran propose, dans quel ordre, et ce que la recherche trouve. Un seul écran pour le Profil, la création du programme et « Changer » ; `rendu.js` le dessine.
// Ce qu'un choix change dans les séances : `priorite.js`. Deux au plus, un seul exercice : `Profil.basculerPriorite`.
//   · `vueDe(etat, f)` : `etat` = `{ liste, ouvertes: { famille: bool }, texte, refus }` ; `f` : les faits de la personne (voir `vueDe`) ;
//   · `etatDepart(liste)`, `toucher(etat, cle)`.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Profil() { return racine.THProfil; }
  function Semaine() { return racine.THSemaine; }
  function liste(x) { return Array.isArray(x) ? x : []; }
  function contient(l, x) { return liste(l).indexOf(x) >= 0; }

  var TRACTIONS = 'tractions', LIMITE = 8;
  var TITRE = 'Ma priorité';
  // `figures` : l'écran en propose (jamais à 65 ans et plus). Sinon, aucun texte n'en parle.
  function unSeul(figures) { return 'n seul exercice' + (figures ? ' ou une seule figure' : ''); }
  function aide(figures) { return 'Choisis-en un ou deux, dont u' + unSeul(figures) + '.'; }
  function dejaUn(figures) { return 'U' + unSeul(figures) + ' à la fois\u00a0: retires-en un en haut.'; }
  var REFUS = 'Deux au plus\u00a0: retires-en un en haut.';
  var INCONNU = 'Je ne sais pas encore le mettre en priorité.';
  var LEUR_MUSCLE = 'Pour ceux-là, je mets leur muscle en priorité.';
  var LEUR_FIGURE = 'Pour ceux-là, je mets en priorité le nom de droite.';
  function rienTrouve(figures) { return 'Je ne trouve pas. Essaie un muscle' + (figures ? ', un exercice ou une figure.' : ' ou un exercice.'); }
  // Les autres façons de dire la même chose : la recherche de l'app y tolère une faute, comme sur un nom.
  var SYNONYMES = {
    squat_barre: ['Squat barre', 'Back squat'], developpe_couche_barre: ['Développé couché', 'Bench press'], souleve_de_terre_barre: ['Soulevé de terre', 'Deadlift'],
    developpe_militaire_barre: ['Développé militaire', 'Overhead press'], tractions: ['Pull up'],
    quadriceps: ['Cuisses', 'Jambes', 'Adducteurs'], fessiers_ischios: ['Fesses', 'Jambes', 'Ischio jambiers', 'Cuisses arrière'], mollets: ['Jambes'], dos: ['Grand dorsal', 'Dorsaux', 'Lats'],
    poitrine: ['Pecs', 'Poitrine'], epaules: ['Deltoïdes'], bras: ['Biceps', 'Triceps'], tronc: ['Abdominaux', 'Ventre', 'Tronc', 'Gainage'],
    muscle_up: ['Muscle up barre'], drapeau: ['Human flag', 'Drapeau humain'], planche_street: ['Full planche', 'Planche street'], poirier: ['Handstand', 'Équilibre sur les mains']
  };
  var FAMILLES = {
    exercice: { titre: 'Un exercice', sous: 'Couché, squat, tractions…' },
    muscle: { titre: 'Un muscle', sous: 'Fessiers, bras, dos…' },
    figure: { titre: 'Une figure', sous: 'Muscle-up, front lever…' }
  };

  function estUneBarre(cle) { return contient(Modele().BARRES, cle); }
  function zoneDuMuscle(m) { return Semaine().ZONES.filter(function (z) { return contient(z.muscles, m); })[0] || null; }
  // Le muscle qu'on mettrait en priorité à la place de cet exercice : la zone de son premier muscle principal. `null` quand elle tromperait : un geste de tout le corps (épaulé, burpee :
  // du haut ET du bas), des avant-bras ou des trapèzes (une priorité « Bras » ou « Dos » n'y met pas ses séries), une figure tenue, ou aucun muscle connu (étirement, cardio).
  function zoneDeLExercice(fiche) {
    var prim = liste(fiche && fiche.muscles_primaires);
    if (!prim.length || prim[0] === 'avant_bras' || prim[0] === 'trapezes' || (fiche.nature === 'habilete' && fiche.mesure === 'temps')) return null;
    var etages = {};
    prim.forEach(function (m) { var z = m === 'bas_du_dos' ? null : zoneDuMuscle(m); if (z) etages[z.etage] = true; });
    var zone = zoneDuMuscle(prim[0]);
    return zone && Object.keys(etages).length < 2 ? zone.cle : null;
  }

  // Ce qu'un exercice de la liste met vraiment en priorité : lui (`null`), ou son muscle.
  function mene(cle, f) {
    if (cle === TRACTIONS) return f.tractionsFinies ? zoneDeLExercice(f.catalogue[cle]) : null;
    return estUneBarre(cle) && (!Modele().specialiteDe(f.objectif).programme.barreEnPriorite || f.sansBarre) ? zoneDeLExercice(f.catalogue[cle]) : null;
  }
  function ligne(cle, f, etat, nom) {
    var vers = mene(cle, f), but = vers || cle;
    return { cle: but, libelle: nom || Profil().libelleDePriorite(cle), sous: vers ? null : (f.faits || {})[cle] || null, vers: vers ? Profil().libelleDePriorite(vers) : null, choisi: contient(etat.liste, but) };
  }
  // Ce que la personne fait déjà passe devant, le plus souvent d'abord ; à égalité, l'ordre de l'app.
  function exercices(f) {
    var n = f.frequences || {};
    return Profil().EXERCICES_PRIORITAIRES.map(function (x, i) { return { cle: x.cle, i: i }; })
      .sort(function (a, b) { return (n[b.cle] || 0) - (n[a.cle] || 0) || a.i - b.i; }).map(function (x) { return x.cle; });
  }
  // Ce qui se sait AVANT de choisir : la barre qui mène à son muscle, ou qui ne recevra pas de série.
  function noteDesBarres(f) {
    var refus = racine.THCibles.refusDeLaBarre(f);
    if (refus === 'but') return (f.but ? 'Avec ton but ' + f.but + ', je mets' : 'Je mets') + ' en priorité le muscle, pas la barre.';
    if (f.sansBarre) return 'Tu n’as pas de barre dans ton matériel\u00a0: je mets en priorité le muscle.';
    return refus === 'debutant' ? 'Au début, tes barres montent déjà à chaque séance\u00a0: je garde ton choix, sans ajouter de série.'
      : refus === 'seche' ? 'En sèche, je garde tes séries et je n’en ajoute pas.' : null;
  }
  // `f.figures` : celles qu'on lui propose (`THFigure.proposables`) ; vide : 65 ans et plus, « Me ménager ». Sans barre de traction, c'est dit avant de choisir.
  function lignesDesFigures(f, etat) {
    return liste(f.figures).map(function (c) {
      var tire = Modele().LIENS_DE_FIGURES[c].liens.some(function (l) { return l.voie === 'tirer'; });
      return Object.assign(ligne(c, f, etat), { sous: tire && f.sansBarreDeTraction ? 'Il faut une barre de traction' : null });
    });
  }
  function lignesDeLaFamille(cle, f, etat) {
    if (cle === 'figure') return lignesDesFigures(f, etat);
    if (cle === 'muscle') return Profil().musclesPrioritaires().map(function (m) { return ligne(m.cle, f, etat); });
    var tous = exercices(f).map(function (c) { return ligne(c, f, etat); });
    return tous.filter(function (l) { return !l.vers; }).concat(tous.filter(function (l) { return !!l.vers; }));   // ceux qui se mettent vraiment en priorité d'abord
  }
  function famille(cle, f, etat) {
    var ouverte = etat.ouvertes[cle] === true, x = FAMILLES[cle];
    var lignes = ouverte ? lignesDeLaFamille(cle, f, etat) : [], note = !ouverte ? null : cle === 'exercice' ? noteDesBarres(f) : cle === 'figure' ? (f.phase === 'seche' ? 'En sèche, la figure prend la place d’autres séries quand c’est possible.' : null) : f.phase === 'seche' ? 'En sèche, je garde tes séries et je n’en ajoute pas.' : null;
    // La note se lit juste avant les lignes dont elle parle.
    return { cle: cle, titre: x.titre, sous: ouverte ? null : x.sous, ouverte: ouverte, note: note, rangDeLaNote: cle === 'exercice' ? lignes.filter(function (l) { return !l.vers && !estUneBarre(l.cle); }).length : 0, lignes: lignes };
  }

  // ── La recherche ─────────────────────────────────────────────────────────
  var nommes = null;   // les priorités, comme des exercices : la même recherche que partout (accents, une faute, noms alternatifs)
  function priorites() {
    if (nommes === null) {
      var fiches = Profil().EXERCICES_PRIORITAIRES.concat(Profil().musclesPrioritaires()).map(function (x) { return { slug: x.cle, nom: x.libelle }; })
        .concat(Object.keys(Modele().LIENS_DE_FIGURES).filter(Modele().figureAViser).map(function (c) { return { slug: c, nom: Profil().libelleDePriorite(c) }; }));
      nommes = { fiches: fiches, alias: [].concat.apply([], Object.keys(SYNONYMES).map(function (c) { return SYNONYMES[c].map(function (a) { return { alias: a, slug: c }; }); })) };
    }
    return nommes;
  }
  // `{ directs, note, autres, inconnu, sport, vide }` ; `null` : rien de tapé.
  function chercher(texte, f, etat) {
    if (!String(texte || '').trim()) return null;
    var R = racine.THRoutines, p = priorites(), figures = lignesDesFigures(f, etat);
    var directs = R.chercher(p.fiches, texte, { alias: p.alias }).map(function (e) { return Modele().figureAViser(e.slug) ? figures.filter(function (l) { return l.cle === e.slug; })[0] : ligne(e.slug, f, etat); }).filter(Boolean);
    var vus = {}, autres = [], inconnus = [];
    directs.forEach(function (l) { vus[l.cle + '|' + l.libelle] = true; });
    R.chercher(f.exercices, texte, { alias: f.alias, faits: f.seances, limite: LIMITE * 2 }).forEach(function (e) {
      var pause = racine.THGenerateur.barreDeLaPause(e.slug), cle = contient(Profil().EXERCICES_PRIORITAIRES.map(function (x) { return x.cle; }), e.slug) ? e.slug : pause;
      if (cle === e.slug) { if (!directs.some(function (l) { return l.libelle === Profil().libelleDePriorite(cle); })) directs.push(ligne(cle, f, etat)); return; }
      if (pause) { var l = ligne(pause, f, etat, e.nom); autres.push(Object.assign(l, { sous: null, vers: l.vers || Profil().libelleDePriorite(pause) })); return; }
      // Une étape ou une variante d'une figure (« Muscle-Up Lesté ») mène à la figure ; la figure elle-même est déjà au-dessus.
      var figure = figures.filter(function (l) { return l.cle === e.echelle; })[0] || figures.filter(function (l) { return ('_' + e.slug + '_').indexOf('_' + l.cle + '_') >= 0; })[0];
      if (figure) { if (e.slug !== figure.cle) autres.push(Object.assign({}, figure, { libelle: e.nom, sous: null, vers: figure.libelle })); return; }
      var z = zoneDeLExercice(e);
      if (z) autres.push({ cle: z, libelle: e.nom, sous: null, vers: Profil().libelleDePriorite(z), choisi: contient(etat.liste, z) }); else inconnus.push(e.nom);
    });
    autres = autres.slice(0, LIMITE);
    var sport = racine.THAutreSport.lire(texte) !== null && !directs.length;
    var rien = !directs.length && !autres.length;
    return { directs: directs, note: !autres.length ? null : autres.some(function (l) { return Modele().figureAViser(l.cle); }) ? LEUR_FIGURE : LEUR_MUSCLE, autres: autres, inconnu: rien && inconnus.length && !sport ? { nom: inconnus[0], dit: INCONNU } : null,
             sport: sport, vide: rien && !inconnus.length && !sport ? rienTrouve(figures.length > 0) : null };
  }

  // ── L'état ───────────────────────────────────────────────────────────────
  // La famille d'un choix s'ouvre d'elle-même. `liste` `null` : pas encore répondu.
  function familleDe(cle) { return Modele().figureAViser(cle) ? 'figure' : contient(Profil().EXERCICES_PRIORITAIRES.map(function (x) { return x.cle; }), cle) ? 'exercice' : 'muscle'; }
  function etatDepart(choisies) {
    var ouvertes = {};
    liste(choisies).forEach(function (c) { ouvertes[familleDe(c)] = true; });
    return { liste: Array.isArray(choisies) ? choisies.slice() : null, ouvertes: ouvertes, texte: '', refus: false };
  }
  // Une ligne touchée (elle s'ajoute, ou se retire), une famille dépliée, « Rien en particulier », la recherche. Rend un état neuf.
  function toucher(etat, cle) {
    var neuve = Profil().basculerPriorite(etat.liste, cle), refus = !!etat.liste && JSON.stringify(neuve) === JSON.stringify(etat.liste);
    return Object.assign({}, etat, { liste: neuve, refus: refus, texte: refus ? etat.texte : '', ouvertes: refus ? etat.ouvertes : Object.assign({}, etat.ouvertes, cle ? ouvrir(familleDe(cle)) : {}) });
  }
  function ouvrir(famille) { var o = {}; o[famille] = true; return o; }
  function deplier(etat, cle) { var o = {}; o[cle] = !etat.ouvertes[cle]; return Object.assign({}, etat, { refus: false, ouvertes: Object.assign({}, etat.ouvertes, o) }); }
  function rien(etat) { return Object.assign({}, etat, { liste: [], refus: false }); }
  function taper(etat, texte) { return Object.assign({}, etat, { texte: texte, refus: false }); }

  // Des comptes portent encore deux exercices (squat et couché, tractions et une barre) : c'est à la personne de dire lequel elle garde.
  function trop(choisies) { return liste(choisies).filter(Profil().estUnExercicePrioritaire).length > 1; }
  // « Ma priorité : couché », partout où l'app nomme ce qui est choisi.
  function titre(cles) { return TITRE + (liste(cles).length ? '\u00a0: ' + liste(cles).map(enMinuscule).join(', ') : ''); }
  function enMinuscule(cle) { var n = Profil().libelleDePriorite(cle); return n.charAt(0).toLowerCase() + n.slice(1); }
  // `f` : `{ objectif, phase, anciennete (ce que lit `Profil.estDebutant`), but: son nom, sansBarre, sansBarreDeTraction, figures: [clés], tractionsFinies, catalogue (indexé), exercices, alias, seances: { slug: nombre },
  // faits: { cle: « 100 kg × 4, 3 séances par semaine » }, frequences: { cle: séances par semaine } }`.
  function vueDe(etat, f) {
    var resultats = chercher(etat.texte, f, etat), figures = liste(f.figures).length > 0;
    return { titre: TITRE, aide: aide(figures), texte: etat.texte, refus: trop(etat.liste) ? dejaUn(figures) : etat.refus ? REFUS : null,
             choisis: liste(etat.liste).map(function (c) { return { cle: c, libelle: Profil().libelleDePriorite(c) }; }),
             resultats: resultats, familles: resultats ? [] : Modele().specialiteDe(f.objectif).famillesDePriorite.filter(function (c) { return c !== 'figure' || figures; }).map(function (c) { return famille(c, f, etat); }),
             rien: { libelle: 'Rien en particulier', sous: 'Mon programme reste équilibré', choisi: Array.isArray(etat.liste) && !etat.liste.length } };
  }
  // « 100 kg × 4, 3 séances par semaine » ; `null` : elle n'est pas dans les séances.
  function fait(serie, frequence) {
    if (!frequence) return 'Pas dans mes séances';
    return [serie, frequence + (frequence > 1 ? ' séances par semaine' : ' séance par semaine')].filter(Boolean).join(', ');
  }

  var api = { titre: titre, enMinuscule: enMinuscule, trop: trop, vueDe: vueDe, etatDepart: etatDepart, toucher: toucher, deplier: deplier, rien: rien, taper: taper, zoneDeLExercice: zoneDeLExercice, fait: fait };
  racine.THMaPriorite = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
