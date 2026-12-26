// « OÙ ÇA LÂCHE ? » ET SA SUITE (26/12/2026, v2-atelier/specs/deltas/2026-12-26-ou-ca-lache-et-la-suite.md ; maquette validée par Aurélien).
//
// Module PUR. Une barre cale encore après les premiers essais du coach : il demande où ça lâche, propose UN échange (un petit exercice, ou un second du même geste,
// laisse sa place à une variante de la barre), puis montre deux chiffres après six semaines. La personne décide à chaque étape.
//   · `table(...)`      : la question d'une barre, ou `null` ;
//   · `issue(...)`      : ce que devient une réponse (un échange, « déjà là », un conseil), `seDemande` : la question ne se pose que si chacune mène quelque part ;
//   · `echange(...)`    : quel exercice sort, dans quelle séance, et la ligne qui le remplace ;
//   · `enCours(...)`, `compte(...)`, `bilan(...)` : l'essai, LU dans les réponses, les routines et les séances ;
//   · les mots.
// `app.js` donne les faits et écrit ; l'état vit dans `cartes_semaine.pistes[barre]`.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Moteur() { return racine.THMoteur; }

  var CLE = 'pistes';
  // Six semaines d'entraînement : convention (les coachs lus vont de 4 à 8), aucune étude ne la fixe.
  var SEMAINES = 6;
  var COACHS = 'coachs', NOUS = 'nous';

  // LA TABLE, par mouvement. Un choix : `cle` et `libelle` (le bouton), `dit` (la phrase « Tu as dit que… »), `vers` (la variante), `plein` (son nom la première fois),
  // `court` et `article` (son nom ensuite), `difference` (ce qui change par rapport à la barre), `source` : `coachs` (des coachs lus proposent cette variante pour ce point-là) ou `nous` (déduit, dit comme tel).
  // Aucune étude ne prouve qu'une variante débloque une barre : ne jamais l'écrire.
  // `conseil` : ce que le coach répond sans rien échanger (la prise n'est pas un muscle qui manque : des coachs règlent la main sur la barre).
  function choix(cle, libelle, dit, vers, court, article, difference, source, plein) {
    return Object.freeze({ cle: cle, libelle: libelle, dit: dit, vers: vers, court: court, plein: plein || court, article: article, difference: difference, source: source });
  }
  var TABLE = Object.freeze({
    developpe_couche: Object.freeze([
      choix('bas', 'En bas', 'ça lâche en bas', 'developpe_couche_avec_pause', 'couché avec pause', 'le', 'Comme ton couché, mais tu arrêtes la barre 1 à 2 secondes sur la poitrine.', COACHS),
      choix('milieu', 'Au milieu', 'ça lâche au milieu', 'developpe_couche_prise_serree', 'prise serrée', 'la', 'Comme ton couché, mais les mains à largeur d’épaules.', NOUS, 'couché prise serrée'),
      choix('haut', 'En haut', 'ça lâche en haut', 'developpe_couche_prise_serree', 'prise serrée', 'la', 'Comme ton couché, mais les mains à largeur d’épaules.', NOUS, 'couché prise serrée')
    ]),
    squat: Object.freeze([
      choix('hanches', 'Les hanches montent avant les épaules', 'tes hanches montent avant tes épaules', 'squat_avant', 'squat avant', 'le', 'Comme ton squat, mais la barre est posée sur l’avant des épaules.', COACHS),
      choix('bas', 'En sortant du bas', 'ça lâche en sortant du bas', 'squat_avec_pause_barre', 'squat avec pause', 'le', 'Comme ton squat, mais tu t’arrêtes en bas avant de remonter.', COACHS)
    ]),
    souleve_de_terre: Object.freeze([
      choix('sol', 'Au décollage', 'ça lâche au décollage', 'souleve_de_terre_deficit_barre', 'soulevé en déficit', 'le', 'Comme ton soulevé, mais les pieds sur une cale de 3 à 5 cm.', COACHS),
      choix('genoux', 'Aux genoux', 'ça lâche aux genoux', 'souleve_de_terre_avec_pause', 'soulevé avec pause', 'le', 'Comme ton soulevé, mais tu arrêtes la barre un instant sous les genoux.', COACHS),
      choix('verrouillage', 'En haut', 'ça lâche en haut', 'souleve_de_terre_avec_pause', 'soulevé avec pause', 'le', 'Comme ton soulevé, mais tu arrêtes la barre un instant sous les genoux.', COACHS),
Object.freeze({ cle: 'prise', libelle: 'C’est la prise', dit: 'c’est la prise qui lâche', vers: null,
        conseil: 'Sur tes séries lourdes\u00a0: de la craie, une main dans chaque sens, et tiens la dernière rep 5 à 10 secondes en haut. Des sangles si ça ne suffit pas.' })
    ])
  });
  // Le premier mot des exercices féminins : « l'extension » se lit sur la voyelle, « la presse » ici. Tout le reste est masculin.
  var FEMININS = ['extension', 'élévation', 'flexion', 'abduction', 'adduction', 'hyperextension', 'rotation', 'presse', 'traction', 'fente', 'poussée', 'passe', 'machine', 'marche'];

  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function objet(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function nombre(x) { return x === null || x === undefined || x === '' || !isFinite(Number(x)) ? null : Number(x); }
  function lundiDe(jour) { return Moteur().jourCivil(racine.THSemaine.bornesSemaine(new Date(jour + 'T12:00:00')).lundi); }

  // La question d'une des grandes barres (`Modele.BARRES`) : ses choix, ou `null`. Ni un soulevé partiel, ni un squat hack, ni une variante de la table : leurs réponses n'auraient pas de sens.
  // La fiche du but l'ouvre (`pistesDeBlocage`) ; `protege` (débutant, 65 ans et plus, « Me ménager ») se décide chez l'appelant.
  function table(index, slug, objectif, protege) {
    var f = index && index[slug];
    if (protege === true || !f || !contient(Modele().BARRES, slug) || !Modele().specialiteDe(objectif).pistesDeBlocage) return null;
    return TABLE[Modele().mouvementDe(index, slug)] || null;
  }
  function choixDe(t, cle) { return liste(t).filter(function (c) { return c.cle === cle; })[0] || null; }

  // ── L'échange ────────────────────────────────────────────────────────────
  function principaux(cat, slug) { return liste(objet(cat[slug]).muscles_primaires); }
  function deTravail(l) { return liste(l && l.series).filter(function (s) { return Modele().estTravailPrevuAvecReculs(s); }); }
  function isolation(f) {
    return f.mesure === 'charge_reps' && !f.habilete && Moteur().estIsolation({ prim: liste(f.muscles_primaires), sec: liste(f.muscles_secondaires), stab: liste(f.muscles_stabilisateurs) });
  }
  // Les exercices du même geste que la variante (la presse pour un squat avant, le roumain pour un soulevé en déficit) : sa famille et ses frères ; ni la barre elle-même, ni une autre barre du
  // même mouvement (le second jour de couché reste du couché).
  function duMemeGeste(cat, vers, barre) {
    return Modele().cousinsDe(cat, vers).concat(Modele().freresDe(cat, vers)).filter(function (s) {
      return s !== barre && cat[s].mesure === 'charge_reps' && !(cat[s].equipement === 'barre' && possede(TABLE, Modele().mouvementDe(cat, s)));
    });
  }
  // Une séance touchée par « Ta priorité » (ou tout journal du même genre) se défait ligne par ligne : ses exercices ne bougent pas.
  function dansUnJournal(cartes, routine, slug) {
    var trouve = false;
    (function lire(x) {
      if (trouve || !x || typeof x !== 'object') return;
      if (Array.isArray(x.ops) && x.ops.some(function (o) { return o && o.r === routine && JSON.stringify(o).indexOf('"' + slug + '"') >= 0; })) { trouve = true; return; }
      Object.keys(x).forEach(function (c) { if (c !== 'ops') lire(x[c]); });
    })(objet(cartes));
    return trouve;
  }
  // Le bas du dos est pris : un soulevé (ou un mouvement qui le vise) est là, ou déjà deux exercices qui le chargent. La prudence de `THCibles.poserUnePlace`, sur des séances écrites.
  // `tire` (un soulevé de plus) : un seul suffit, jamais le jour du squat.
  function dosPris(cat, exercices, tire) {
    return exercices.some(function (l) { return contient(principaux(cat, l.exercise_slug), 'bas_du_dos'); }) ||
      exercices.filter(function (l) { return racine.THGenerateur.chargeLeBasDuDos(l.exercise_slug, cat); }).length >= (tire ? 1 : 2);
  }
  // `e` : `{ barre, choix, routines, catalogue, profil, cartes, faits, gardes: { slug: true } }`. `gardes` : ce que l'appelant interdit (un exercice du bloc, sous un essai du coach, sur
  // « Entretenir », gardé par la personne). Rend `{ de, vers, routine, nom, ailleurs, voulues, ligne, rang }`, ou `null` : rien à échanger sans rien abîmer.
  function echange(e) {
    var c = e.choix, cat = e.catalogue, Profil = racine.THProfil, vers = c && cat[c.vers], rts = liste(e.routines);
    if (!vers || contient(Profil.ecartesDe(e.profil), c.vers)) return null;
    if (!racine.THGenerateur.faisable(cat, e.profil.materiel, objet(e.faits), Profil.barreTractionDe(e.profil))(c.vers)) return null;
    var lignes = [];
    rts.forEach(function (rt) { liste(rt.exercices).forEach(function (l) { lignes.push({ rt: rt, l: l }); }); });
    if (lignes.some(function (x) { return x.l.exercise_slug === c.vers; })) return null;
    var priorites = Profil.prioritesDe(e.profil);
    // D'abord un exercice du muscle que la variante travaille le plus, puis ceux qu'elle aide, puis ceux de la barre.
    var rangs = [liste(vers.muscles_primaires), liste(vers.muscles_secondaires), principaux(cat, e.barre)];
    var rangDe = function (slug) {
      var p = principaux(cat, slug);
      for (var i = 0; i < rangs.length; i++) if (p.some(function (m) { return contient(rangs[i], m); })) return i;
      return -1;
    };
    // Son muscle reste travaillé dans la semaine : la variante le travaille (l'aide comprise : les triceps au couché), ou un autre exercice le vise.
    var resteVise = function (slug, rt) {
      return principaux(cat, slug).every(function (m) {
        return contient(rangs[0], m) || contient(rangs[1], m) || lignes.some(function (x) { return !(x.rt === rt && x.l.exercise_slug === slug) && contient(principaux(cat, x.l.exercise_slug), m); });
      });
    };
    // Dans la séance de la barre, un petit exercice ou un second du même geste. Un soulevé (`tire`) ne prend la place QUE d'un exercice du même geste, là ou un autre jour (le second jour de tirage,
    // à la place du roumain), jamais où le bas du dos est déjà pris ; dans la séance du soulevé, seulement à la place de ce qui le chargeait déjà.
    var dos = racine.THGenerateur.chargeLeBasDuDos(c.vers, cat), tire = contient(principaux(cat, c.vers), 'bas_du_dos'), gestes = duMemeGeste(cat, c.vers, e.barre), candidats = [];
    rts.forEach(function (rt, r) {
      var ex = liste(rt.exercices);
      var tient = ex.some(function (l) { return l.exercise_slug === e.barre; });
      ex.forEach(function (l, i) {
        var slug = l.exercise_slug, f = objet(cat[slug]), rang = rangDe(slug), n = deTravail(l).length;
        var frere = contient(gestes, slug), petit = isolation(f) && racine.THGenerateur.familleDeBarre(slug, cat) === null;
        if (rang < 0 || !n || !(tire ? frere : tient && (petit || frere))) return;
        if (dos && !(tire && tient && frere && racine.THGenerateur.chargeLeBasDuDos(slug, cat)) && dosPris(cat, sans(ex, i), tire)) return;
        if (l.groupe_superset !== null && l.groupe_superset !== undefined) return;
        if (contient(priorites, slug) || principaux(cat, slug).some(function (m) { var z = racine.THSemaine.zoneDuMuscle(m); return !!z && contient(priorites, z.cle); })) return;
        if (possede(e.gardes, slug) || dansUnJournal(e.cartes, rt.id, slug) || !resteVise(slug, rt)) return;
        candidats.push({ rt: rt, r: r, l: l, i: i, rang: rang, n: n, tient: tient, frere: frere });
      });
    });
    // Jamais plus de séries que la barre elle-même : cinq séries d'extension ne deviennent pas cinq séries de barre.
    var plafond = Math.max.apply(null, lignes.filter(function (x) { return x.l.exercise_slug === e.barre; }).map(function (x) { return deTravail(x.l).length; }).concat(1));
    var x = candidats.sort(function (a, b) { return b.tient - a.tient || a.rang - b.rang || a.frere - b.frere || a.r - b.r || b.i - a.i; })[0];
    if (!x) return null;
    var n = Math.min(x.n, plafond), neuve = ligneDeLaVariante(vers, n, Modele().specialiteDe(racine.THProfil.objectifDe(e.profil)).programme.reps[1]);
    if (possede(x.l, 'chauffes_du_coach')) neuve.chauffes_du_coach = x.l.chauffes_du_coach;
    return { de: x.l.exercise_slug, vers: c.vers, routine: x.rt.id, nom: x.rt.nom, ailleurs: !x.tient, series: n, moins: n < x.n, ligne: racine.THPriorite.garderLaLigne(x.l), rang: x.i,
             voulues: placer(sans(x.rt.exercices, x.i), neuve, rangDeLaVariante(cat, x.rt.exercices, x.i)) };
  }
  // CE QUE DEVIENT UNE RÉPONSE : `{ quoi: 'conseil' }`, `{ quoi: 'deja' }` (la variante est déjà au programme), `{ quoi: 'echange', echange }`, ou `null` : elle ne mènerait à rien.
  function issue(e) {
    if (e.choix.conseil) return { quoi: 'conseil' };
    if (liste(e.routines).some(function (r) { return porte(r, e.choix.vers); })) return { quoi: 'deja' };
    var x = echange(e);
    return x && { quoi: 'echange', echange: x };
  }
  // La question se pose si CHAQUE réponse mène quelque part, et une au moins à un échange.
  function seDemande(issues) { return issues.every(Boolean) && issues.some(function (x) { return x.quoi === 'echange'; }); }
  function sans(l, i) { return liste(l).filter(function (_, j) { return j !== i; }); }
  // Une barre se fait avant les petits exercices : la variante prend le rang du premier d'entre eux, ou celui de l'exercice qui part s'il venait avant. L'exercice rendu retrouve le sien.
  // Jamais au milieu d'un superset.
  function rangDeLaVariante(cat, exercices, i) {
    var p = exercices.findIndex(function (l) { return isolation(objet(cat[l.exercise_slug])); });
    return p < 0 ? i : Math.min(i, p);
  }
  function placer(exercices, ligne, rang) {
    var i = Math.min(rang, exercices.length), g = function (l) { return l && l.groupe_superset !== null && l.groupe_superset !== undefined ? l.groupe_superset : null; };
    while (i > 0 && i < exercices.length && g(exercices[i]) !== null && g(exercices[i]) === g(exercices[i - 1])) i--;
    return exercices.slice(0, i).concat([ligne], exercices.slice(i));
  }
  function contient(l, x) { return liste(l).indexOf(x) >= 0; }
  // Le même nombre de séries, aux reps que le but donne à un second exercice de barre ; la charge se trouve à la première séance.
  function ligneDeLaVariante(fiche, n, reps) {
    return racine.THPriorite.ligneNeuve(fiche.slug, Array.from({ length: n }, function () { return reps; }), null, fiche);
  }
  // La routine avec l'ancien exercice remis à la place de la variante, tel qu'il était ; `null` si la variante n'y est plus, ou si l'ancien y est déjà revenu (elle seule part alors).
  function remise(essai, routine) {
    var ex = liste(routine && routine.exercices);
    if (!ex.some(function (l) { return l.exercise_slug === essai.vers; })) return null;
    var reste = ex.filter(function (l) { return l.exercise_slug !== essai.vers; });
    return ex.some(function (l) { return l.exercise_slug === essai.de; }) ? reste : placer(reste, racine.THPriorite.rendreLaLigne(essai.ligne), essai.rang);
  }

  // ── L'essai, lu ──────────────────────────────────────────────────────────
  function pistes(cartes) { return objet(objet(cartes)[CLE]); }
  // Les essais acceptés et pas encore conclus dont la séance porte toujours la variante, la barre encore au programme : enlever l'une ou l'autre (ou refaire son programme) l'arrête, sans rien écrire.
  function enCours(cartes, routines) {
    var p = pistes(cartes);
    return Object.keys(p).map(function (barre) { return Object.assign({ barre: barre }, p[barre]); }).filter(function (x) {
      return x.r === 'oui' && !x.fin && !!x.ligne && liste(routines).some(function (r) {
        return r.id === x.routine && porte(r, x.vers);
      }) && liste(routines).some(function (r) { return porte(r, x.barre); });
    });
  }
  function porte(routine, slug) { return liste(routine.exercices).some(function (l) { return l.exercise_slug === slug; }); }
  // OÙ EN EST-ELLE. `joursBarre`, `joursVariante` : les jours où chacune a été faite depuis le début, semaines légères exclues. Une semaine compte quand les DEUX ont été faites ; la semaine
  // d'aujourd'hui, seulement une fois finie. Une vraie coupure fait repartir le compte. Rend `{ faites, semaine, depuis, dort }` ; `dort` : la variante ou la barre n'est plus faite, l'essai ne retient plus rien.
  function compte(essai, joursBarre, joursVariante, jour) {
    var M = Moteur(), seuil = M.SEUIL_DE_LA_COUPURE, depuis = essai.depuis;
    var utiles = function (l) { return liste(l).filter(function (j) { return j >= depuis && j <= jour; }).sort(); };
    var v = utiles(joursVariante), depart = depuis;
    v.forEach(function (j, i) { if (i && M.ajouterJours(v[i - 1], seuil) < j) depart = j; });
    var lundis = {}, ici = lundiDe(jour);
    v.forEach(function (j) { if (j >= depart) lundis[lundiDe(j)] = true; });
    var deux = {}, b = utiles(joursBarre), vieux = function (l) { return M.ajouterJours(l[l.length - 1] || depuis, seuil) < jour; };
    b.forEach(function (j) { var l = lundiDe(j); if (j >= depart && lundis[l] && l < ici) deux[l] = true; });
    var faites = Object.keys(deux).length;
    return { faites: faites, semaine: Math.min(SEMAINES, faites + 1), depuis: depart, dort: vieux(v) || vieux(b) };
  }
  // Les six dernières semaines faites avant `jour`. `series` : `[{ jour, charge_kg, reps }]`, séries de travail hors semaines légères.
  function dAvant(series, jour) {
    var avant = liste(series).filter(function (s) { return s.jour < jour; }), semaines = [];
    avant.forEach(function (s) { var l = lundiDe(s.jour); if (semaines.indexOf(l) < 0) semaines.push(l); });
    var gardees = semaines.sort().slice(-SEMAINES);
    return avant.filter(function (s) { return gardees.indexOf(lundiDe(s.jour)) >= 0; });
  }
  function comparer(avant, apres) { return racine.THPoint.comparer({ mesure: 'charge_reps', porte: 0 }, avant, apres); }
  // SON REPÈRE au départ : sa meilleure série de ces six semaines (`{ charge_kg, reps }`), ou `null`.
  function repere(series, jour) {
    var a = dAvant(series, jour), c = comparer(a, a);
    return c ? { charge_kg: c.avant.charge_kg, reps: c.avant.reps } : null;
  }
  // CE QUE LA BARRE A FAIT : ces semaines-là contre celles de l'essai, dans la fourchette de reps du repère : un jour léger qui monte ne dit pas que la barre lourde a bougé.
  // Cette fourchette n'est plus faite : toutes ses séries. `null` : pas comparable.
  function bilan(essai, series, depuis) {
    var a = dAvant(series, essai.depuis), z = liste(series).filter(function (s) { return s.jour >= (depuis || essai.depuis); }), r = repere(series, essai.depuis);
    if (!r) return null;
    var M = Moteur(), k = M.zoneDesReps(r.reps), meme = function (l) { return l.filter(function (s) { return M.zoneDesReps(s.reps) === k; }); };
    return comparer(meme(a), meme(z)) || comparer(a, z);
  }

  // ── Les réponses ─────────────────────────────────────────────────────────
  // Les cartes après une réponse sur `barre`. `quoi` remplace ce qui était écrit (une réponse), ou s'y ajoute (`suite`).
  function avecReponse(cartes, barre, quoi, suite) {
    var p = Object.assign({}, pistes(cartes));
    p[barre] = suite === true ? Object.assign({}, p[barre], quoi) : quoi;
    return p;
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  // « l'extension triceps », « la presse à cuisses », « le curl haltères ».
  function avecArticle(nom) {
    var n = Modele().nomCourt(nom), mot = n.split(/[\s-]/)[0];
    if (/^[aeiouyhéèêâîôû]/.test(n)) return 'l’' + n;
    return (FEMININS.indexOf(mot.replace(/s$/, '')) >= 0 ? 'la ' : 'le ') + n;
  }
  function duNom(nom) { return avecArticle(nom).replace(/^le /, 'du ').replace(/^la /, 'de la ').replace(/^l’/, 'de l’'); }
  function auCas(c) { return c.article + ' ' + c.court; }
  // `essayes` : les essais déjà acceptés sur cette barre depuis qu'elle cale (« plus de repos », « une série en plus »).
  function question(nomDeLaBarre, seances, essayes) {
    return 'Ton ' + nomDeLaBarre + ' n’a pas bougé depuis ' + seances + ' séances' + (liste(essayes).length ? ', même avec ' + Modele().enumerer(essayes) : '') + '. Où ça lâche\u00a0?';
  }
  var DETAIL_QUESTION = 'Facultatif\u00a0: je ne pose la question qu’une fois par exercice.';
  // `seance` : le nom de la séance, quand ce n'est pas celle de la barre.
  function proposition(c, nomDe, seance) { return 'Essaie ' + SEMAINES + ' semaines de ' + c.plein + ', à la place ' + duNom(nomDe) + (seance ? ' de «\u00a0' + seance + '\u00a0»' : '') + '.'; }
  function precision(c, n, moins) {
    return n + ' ' + Modele().pluriel(n, 'série') + (moins ? '. ' : ', comme avant. ') + (c.source === COACHS ? 'Des coachs font ça, aucune étude ne le prouve.' : 'C’est mon idée, aucune étude ne la prouve.');
  }
  var DETAIL_PROPOSITION = 'Ta charge se trouve à la première séance. Compte quelques minutes de plus\u00a0: le repos est plus long.';
  function deja(c) { return 'Noté. ' + c.plein.charAt(0).toUpperCase() + c.plein.slice(1) + '\u00a0: c’est ce que je t’aurais proposé, et c’est déjà dans ton programme. Il ne change pas.'; }
  function conseil(c) { return 'Noté. ' + c.conseil; }
  var SANS_REPONSE = 'Noté. Je ne te repose pas la question sur cet exercice.';
  var GARDEE = 'Noté. Tu gardes ta séance.';
  function note(c) { return 'Noté\u00a0: ' + c.dit + '.'; }
  function ligne(k) { return 'Essai\u00a0: semaine ' + k.semaine + ' sur ' + SEMAINES; }
  function serieDite(s) { return Modele().chargeFois(s.charge_kg, s.reps); }
  // La feuille ouverte depuis la séance : d'où vient cet exercice, et quand le coach y revient.
  function feuille(essai, c, k, nomDe, barreCourte) {
    var reste = Math.max(0, SEMAINES - k.faites), quand = reste === 0 ? 'Après ta séance' : reste === 1 ? 'À la fin de la semaine' : reste === 2 ? 'À la fin de la semaine prochaine' : 'Dans ' + (reste - 1) + ' semaines';
    return {
      titre: ligne(k),
      lignes: ['Ton ' + barreCourte + ' n’avançait plus' + (essai.avant ? '\u00a0: ' + serieDite(essai.avant) : '') + '. Tu as dit que ' + c.dit + '.',
               'Cet exercice remplace ' + avecArticle(nomDe) + '. ' + quand + ', je te montre si ton ' + barreCourte + ' a bougé, et tu choisis.'],
      remettre: 'Remettre ' + avecArticle(nomDe)
    };
  }
  // LE RETOUR : deux chiffres, puis son choix. Le bouton conseillé d'abord ; `egales` : rien ne permet de conseiller (rien de comparable, ou une sèche où tenir est le but).
  function retour(c, b, nomDe, barreCourte, seche) {
    var titre = barreCourte.charAt(0).toUpperCase() + barreCourte.slice(1), apres = ' après ' + SEMAINES + ' semaines de ' + c.court + '. ';
    var garder = { type: 'piste:garder', libelle: 'Garder ' + auCas(c) }, remettre = { type: 'piste:remettre', libelle: 'Remettre ' + avecArticle(nomDe) };
    var tu = 'Tu ' + c.article + ' gardes\u00a0?', je = 'Je remettrais ' + avecArticle(nomDe) + '.', cause = 'Je ne sais pas si c’est ' + (c.article === 'la' ? 'elle' : 'lui') + ' qui a fait bouger la barre.';
    var suite = 'Ensuite, je reprends mes essais habituels sur le ' + barreCourte + '.';
    if (!b) return { fait: titre + '\u00a0: pas de quoi comparer' + apres + tu, propositions: [garder, remettre], egales: true, detail: [suite] };
    var a = serieDite(b.avant), z = serieDite(b.apres), chiffres = a === z ? titre + '\u00a0: toujours ' + a : titre + '\u00a0: ' + a + ' avant, ' + z;
    if (b.etat === 'avance') return { fait: chiffres + apres + tu, propositions: [garder, remettre], egales: false, detail: [cause] };
    if (seche) return { fait: chiffres + apres + tu, propositions: [garder, remettre], egales: true, detail: [suite] };
    return { fait: chiffres + apres + je, propositions: [remettre, garder], egales: false, detail: [suite] };
  }

  var api = {
    CLE: CLE, SEMAINES: SEMAINES, TABLE: TABLE, DETAIL_QUESTION: DETAIL_QUESTION, DETAIL_PROPOSITION: DETAIL_PROPOSITION, SANS_REPONSE: SANS_REPONSE, GARDEE: GARDEE,
    table: table, choixDe: choixDe, echange: echange, issue: issue, seDemande: seDemande, remise: remise, pistes: pistes, enCours: enCours, compte: compte, repere: repere, bilan: bilan, avecReponse: avecReponse,
    avecArticle: avecArticle, question: question, proposition: proposition, precision: precision, note: note, deja: deja, conseil: conseil, ligne: ligne, feuille: feuille, retour: retour, auCas: auCas
  };
  racine.THOuCaLache = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
