// v2/js/rendu.js — rendu DOM.
//
// Tout est construit par createElement / textContent : aucune interpolation de
// chaîne dans du HTML. Les titres de séance, noms de salle et notes viennent de
// la base et sont donc du texte utilisateur — ils ne doivent jamais être
// interprétés comme du balisage.
//
// Le formatage des valeurs (durées, distances, charges) vit dans modele.js,
// qui est pur et testé. Ce module ne fait que le poser dans le DOM.

(function (racine) {
  'use strict';

  var doc = racine.document;
  function M() { return racine.THModele; }

  // ⚠️ LES NOMBRES ET LES DATES S'ÉCRIVENT DANS `modele.js`, LE FORMATEUR
  // UNIQUE (consolidation, PR 7). Ces noms ne sont plus que des appels.
  function nombreFr(n) { return M().nombreSigne(n); }
  // 175 — « 1 265 » : l'espace fine insécable des milliers (le formateur de `Modele.nombreGroupe`, jamais un second), pour les
  // nombres que Progression AFFICHE (les champs de saisie gardent `nombreFr`, que `lireNombre` relit à l'identique).
  function grand(n) { return M().nombreGroupe(nombreFr(n)); }
  function dateCourte(iso) { return M().dateCourte(iso); }
  function dateLongue(iso) { return M().dateLongue(iso); }
  function mmss(secondes) { return M().mmss(secondes); }

  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }

  function vider(noeud) {
    while (noeud.firstChild) noeud.removeChild(noeud.firstChild);
    return noeud;
  }

  // SVG vit dans son propre espace de noms : `createElement('polygon')` rend un
  // élément HTML inconnu, invisible et silencieux. Une seule fabrique, pour ne
  // pas refaire l'erreur à chaque graphe.
  var NS_SVG = 'http://www.w3.org/2000/svg';
  function svg(balise, classe, attributs) {
    var n = doc.createElementNS(NS_SVG, balise);
    if (classe) n.setAttribute('class', classe);
    if (attributs) Object.keys(attributs).forEach(function (k) {
      n.setAttribute(k, String(attributs[k]));
    });
    return n;
  }

  function listePoints(points) {
    return (points || []).map(function (p) { return p.x + ',' + p.y; }).join(' ');
  }

  // « 30 août », ou « 30 août 2024 » quand l'année n'est pas celle de la
  // référence. Une variation « depuis le 18 mars » qui remonterait en fait à
  // l'an dernier serait fausse sans le dire.
  function jour(d, anneeRef) {
    return M().jourMois(d, typeof anneeRef === 'number' ? anneeRef : new Date().getFullYear());
  }

  // Le signe est le vrai signe moins (U+2212), pas le tiret du clavier : sur un
  // chiffre, un trait d'union se lit comme une césure.
  function signe(v) {
    var n = Number(v) || 0;
    if (n > 0) return '+' + nombreFr(n);
    if (n < 0) return nombreFr(n);
    return '0';
  }

  // « 22,7 km · 6 h 35 » — ce qui résume une sortie, au lieu d'un compte de séries. 131b : la distance d'abord,
  // dans l'ordre de la prose (ECRAN §3 ter.5).
  function resumeSortie(r) {
    return [M().formatDistance(r.distanceTotale), M().formatDuree(r.dureeTotale)]
      .filter(Boolean).join(' · ');
  }

  // LA LIGNE SOUS LE TITRE D'UNE CARTE DE SÉANCE, UNE FOIS (les deux listes la lisent). Une sortie : sa distance et sa
  // durée. Une séance de musculation : « 3 exercices · 12 séries de travail ».
  // 133 (ECRAN-SAISIE §3 ter.4, 133b) — une séance sans série de musculation qui n'est pas une sortie (des étirements
  // seuls, depuis qu'un étirement n'est plus une sortie) se résume par ses exercices et sa durée, jamais « 0 série ».
  function metaDeSeance(r) {
    // 225 — une activité notée se dit « Activité · intense » devant sa distance et sa durée.
    if (r.activite) {
      var mot = { legere: 'légère', moyenne: 'moyenne', intense: 'intense' }[r.activite.intensite] || null;
      return [mot ? 'Activité ' + mot : 'Activité', resumeSortie(r)].filter(Boolean).join(' \u00b7 ');
    }
    if (r.estSortie) return resumeSortie(r);
    var exos = r.nbExercices + ' exercice' + (r.nbExercices > 1 ? 's' : '');
    if (!r.nbSeriesTravail) return [exos, M().formatDuree(r.dureeTotale)].filter(Boolean).join(' · ');
    return exos + ' · ' + r.nbSeriesTravail + ' série' + (r.nbSeriesTravail > 1 ? 's' : '') + ' de travail';
  }

  // Le menu d'une séance de la liste. Les mêmes trois gestes que le détail, au
  // même endroit du même ordre — on ne réapprend pas un menu d'un écran à
  // l'autre. « Partager » n'y est pas : c'est du social, et il vient en dernier.
  function rendreFeuilleSeance(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Séance');
    t.appendChild(el('em', '', vue.titre || 'Séance'));
    cible.appendChild(t);

    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Refaire cette séance', { surClic: vue.surRefaire });
    // §7 quindecies.4 (52-1) — la structure de cette séance, en routine.
    if (vue.surEnFaireUneRoutine) entreeMenu(menu, 'En faire une routine', { surClic: vue.surEnFaireUneRoutine });
    entreeMenu(menu, 'Modifier', { surClic: vue.surModifier });
    cible.appendChild(menu);

    var sup = el('div', 'feuille-menu');
    entreeMenu(sup, 'Supprimer', { classe: 'danger', surClic: vue.surSupprimer });
    cible.appendChild(sup);
    return cible;
  }

  // ⚠️ `surExercice` EST FACULTATIF. Sans lui le bloc est exactement ce qu'il
  // était — et c'est ce qui permet à la page d'exercice de réutiliser
  // `rendreBloc` pour son historique sans s'y rappeler elle-même.
  // 131 (écran 4) — `ajout` (facultatif) : pour une série, `{ texte, sur }` (« Ajouter le D+ ») ou `null` ; l'app
  // le décide, le rendu le pose sous la valeur.
  // Carnet (11/12/2026, écran 6) — `seriesRecord` : `{ id: types }`, les séries médaillées (`faits.detailDeLaSeance`) ; leur ligne porte le nom du record.
  function rendreBloc(bloc, surExercice, ajout, seriesRecord) {
    var section = el('section', 'bloc' + (bloc.superset ? ' superset' : ''));

    // Légende A/B/C en tête de bloc : le nom de l'exercice n'apparaît qu'une
    // fois (§2.3), ce qui règle le problème de largeur à 380 px.
    //
    // §2.8 — un tap sur le NOM donne sa page. Le reste de la ligne ne réagit
    // pas : la carte entière est déjà le chemin vers le détail de la séance.
    var exos = el('div', 'exos');
    bloc.exercices.forEach(function (x) {
      var ligne = el('div', 'exo');
      if (x.lettre) ligne.appendChild(el('span', 'lettre', x.lettre));
      if (surExercice && x.slug) {
        var nom = el('button', 'nom lien', x.nom);
        nom.type = 'button';
        nom.addEventListener('click', function () { surExercice(x.slug); });
        ligne.appendChild(nom);
      } else {
        ligne.appendChild(el('span', 'nom', x.nom));
      }
      exos.appendChild(ligne);
      // Carnet (10/12/2026, relevé D3) — la note de l'exercice, dans le détail d'une séance et l'historique de l'exercice : ses mots.
      if (x.autreMachine) exos.appendChild(el('div', 'note-bloc', 'Autre machine'));   // 31/12/2026
      if (x.note) exos.appendChild(el('div', 'note-bloc', '\u00ab\u00a0' + x.note + '\u00a0\u00bb'));
    });
    section.appendChild(exos);
    section.appendChild(el('div', 'resume', bloc.resume));

    var entetes = el('div', 'entetes');
    entetes.appendChild(el('span', null, 'Série'));
    // 119 (E8) — l'en-tête suit la mesure du bloc (`Modele.construireBlocs` le pose) : « Durée » sur une planche.
    entetes.appendChild(el('span', null, bloc.entete || 'Charge'));
    section.appendChild(entetes);

    bloc.series.forEach(function (s) {
      // §2.5 : les séries qui ne sont pas du travail ne sont jamais surlignées.
      // Elles portent la lettre de leur exercice, jamais un libellé de type :
      // la distinction se fait par le style.
      var ligne = el('div', 'serie' + (s.estTravail ? '' : ' hors-travail') +
        (s.debutTour ? ' debut-tour' : ''));
      var t = etiquetteDuType(s);
      // Hors superset, la lettre du type passe avant le numéro ; dans un superset, la lettre de l'exercice et le tour.
      ligne.appendChild(el('span', 'tag' + (t ? ' ' + t.classe : ''),
        bloc.superset || !t ? (s.etiquette || (t ? t.texte : '')) : t.texte));
      var mesure = el('span', 'mesure', M().formatMesure(s));
      var a = typeof ajout === 'function' ? ajout(s) : null;
      if (a) {
        var lien = el('button', 'lien ajouter-manque', a.texte);
        lien.type = 'button';
        lien.addEventListener('click', a.sur);
        mesure.appendChild(lien);
      }
      // 152 — « à l'échec » (ambre) ou « manquée » : le mot vient de la lecture unique (`Modele.motDEchec`).
      if (s.motEchec) mesure.appendChild(el('span', 'etq' + (s.estTravail ? ' fond' : ''), s.motEchec));
      // 196 — rest-pause : les reps de la série et de ses mini-séries, cumulées, dites à part.
      if (s.repsCumulees) mesure.appendChild(el('span', 'etq', s.repsCumulees + ' reps avec les mini-séries'));
      if (seriesRecord && s.id && seriesRecord[s.id]) mesure.appendChild(el('span', 'etq etq-record', seriesRecord[s.id]));
      ligne.appendChild(mesure);
      section.appendChild(ligne);
    });

    return section;
  }

  function rendreDetail(cible, seance, blocs, vue) {
    vider(cible);
    var tete = el('div', 'detail-tete');
    tete.appendChild(el('h2', null, (seance && seance.titre) || 'Séance'));
    // Carnet (11/12/2026, maquette « Détail d'une séance », écran 6, validée) — l'heure de début et de fin (« jeudi 10 déc. · 21 h 19 → 22 h 02 »,
    // le formateur du récap), puis quatre tuiles : durée, séries, volume, records (les exercices quand aucun record : jamais « 0 record »).
    var det = vue && vue.detail;
    var quand = det && det.debut ? M().plageDeSeance(det.debut, det.fin) : dateCourte(seance && seance.debut);
    var sousTitre = [quand, (seance && (seance.salle || seance.salle_norme)) || ''].filter(Boolean).join(' · ');
    if (sousTitre) tete.appendChild(el('span', 'detail-meta', sousTitre));
    cible.appendChild(tete);
    if (det && blocs.length) {
      var tuiles = el('div', 'recap-tuiles detail-tuiles');
      var tuile = function (valeur, libelle, petit) {
        var t = el('div', 'recap-tuile');
        t.appendChild(el('b', null, valeur));
        t.appendChild(el('span', null, libelle));
        if (petit) t.appendChild(el('small', 'tuile-chauffe', petit));
        tuiles.appendChild(t);
      };
      // Passe visuelle (11/12/2026) — les chauffes à côté, en petit : le gros chiffre reste le travail.
      var ch = det.chauffes || { n: 0 };
      tuile(det.duree_min === null || det.duree_min === undefined ? '\u2014' : M().dureeEnMinutes(det.duree_min), 'durée');
      tuile(String(det.series || 0), M().pluriel(det.series, 'série'), ch.n ? '+ ' + ch.n + (ch.n > 1 ? ' chauffes' : ' chauffe') : null);
      tuile(det.volume_texte, 'volume', ch.volume_texte ? '+ ' + ch.volume_texte + ' en chauffe' : null);
      if (det.records) tuile(String(det.records), M().pluriel(det.records, 'record'));
      else tuile(String(det.exercices || 0), M().pluriel(det.exercices, 'exercice'));
      cible.appendChild(tuiles);
      // « 4,6 t soulevées : à peu près un cheval de trait » — la comparaison que les gens aiment, la même que le récap.
      if (det.phraseVolume) cible.appendChild(el('p', 'recap-comp detail-comp', det.phraseVolume));
      if (det.non_comptees) cible.appendChild(el('p', 'recap-comp detail-comp', M().phraseNonComptees(det.non_comptees)));
      if (det.pesee_loin) cible.appendChild(el('p', 'recap-comp detail-comp', M().phraseDeLaPesee(det.pesee_loin)));
    }
    // La note déclarée à la fin (§7 septies.4). Sans ce point de lecture, la
    // colonne serait une valeur écrite dont personne ne se sert — le piège n° 2
    // de `SCHEMA-REEL.md`, celui qu'on passe son temps à réparer ailleurs.
    if (seance && seance.note) cible.appendChild(el('p', 'detail-note', seance.note));
    placeDuPouls(cible, vue && vue.surPlacePouls);

    if (!blocs.length) {
      // ⚠️ « AUCUNE SÉRIE » ET « PAS ENCORE REÇUES » NE SE DISENT PAS PAREIL
      // (chantier 47). La carte de la liste distingue les deux depuis le
      // chantier 40 ; le détail, lui, affirmait « Aucune série sur cette
      // séance » pendant la synchronisation initiale — un MANQUE présenté
      // comme un fait, sur l'écran d'où part le geste qui efface.
      cible.appendChild(el('p', 'vide', vue && vue.incomplet
        ? 'Ses séries finissent d\u2019arriver. Rouvre cette séance dans un instant.'
        : 'Aucune série sur cette séance.'));
    } else {
      blocs.forEach(function (b) {
        cible.appendChild(rendreBloc(b, vue && vue.surExercice, vue && !vue.incomplet ? vue.ajout : null, det ? det.seriesRecord : null));
      });
    }
    // Passe visuelle (11/12/2026) — le bonhomme des muscles de CETTE séance : le même dessin et la même lecture que « Volume par muscle »
    // (`rendreBonhomme`, `faits.detailDeLaSeance().muscles`) ; sans séries de muscle (cardio seul), pas de carte. Après les exercices : on
    // ouvre une séance passée pour ses charges.
    var bh = vue && vue.bonhomme;
    if (bh && det && det.muscles && Object.keys(det.muscles).length) {
      rendreBonhomme(cible, { volume: det.muscles, libelles: bh.libelles, sexe: bh.sexe, travailles: true,
        sous: 'Séries de travail de la séance', periode: 'sur la séance' });
    }

    // §7 octies — les gestes sur une séance. Aucun n'existait : deux séances
    // ont dû être supprimées directement en base le 13/09 faute de bouton.
    // « Partager » n'est pas là : c'est du social, et il vient en dernier.
    //
    // ⚠️ LA MÊME RÈGLE QUE LA LISTE LES REFUSE (chantier 47). Le « ⋯ » de la
    // carte est refusé sur une séance incomplète depuis le chantier 40
    // (`r.incomplet`, plus haut dans ce fichier) ; le détail offrait les trois
    // gestes pour la MÊME séance, au même instant. « Modifier » rouvrait alors
    // une séance vide, et « Enregistrer » effaçait en base les séries qu'on
    // n'avait pas encore reçues. Une incohérence de surface était le symptôme ;
    // la perte de données était la maladie.
    if (vue && vue.surSupprimer && vue.surMenu && !vue.incomplet) {
      var gestes = el('div', 'detail-gestes');
      var refaire = el('button', 'discret', 'Refaire cette séance');
      refaire.type = 'button';
      refaire.addEventListener('click', vue.surRefaire);
      gestes.appendChild(refaire);

      // §7 quindecies.4 (52-1) — le même geste que le menu ⋯ de la carte.
      if (vue.surEnFaireUneRoutine) {
        var enRoutine = el('button', 'discret', 'En faire une routine');
        enRoutine.type = 'button';
        enRoutine.addEventListener('click', vue.surEnFaireUneRoutine);
        gestes.appendChild(enRoutine);
      }

      // social 2 — « Partager la séance en image » sur une séance terminée.
      if (vue.surPartagerImage) gestes.appendChild(boutonDePartage('Partager la séance en image', vue.surPartagerImage, 'discret'));

      var modifier = el('button', 'discret', 'Modifier');
      modifier.type = 'button';
      modifier.addEventListener('click', vue.surModifier);
      gestes.appendChild(modifier);

      // 19/12/2026 (revue de l'app, A9) — « Supprimer » ne se tient plus à côté des gestes fréquents : il vit dans le ⋯ (la feuille de la liste,
      // les mêmes gestes, Supprimer à part et en rouge).
      var plus = el('button', 'discret detail-plus', '\u22ef');
      plus.type = 'button';
      plus.setAttribute('aria-label', 'Plus de gestes sur cette séance');
      plus.addEventListener('click', vue.surMenu);
      gestes.appendChild(plus);
      cible.appendChild(gestes);
    }
  }

  // ══ LA PAGE D'EXERCICE (§7 quater) ═══════════════════════════════════════
  //
  // Une seule page, atteinte depuis la séance en cours, depuis le détail d'une
  // séance passée, depuis Progression. Deux sous-onglets, chacun avec son URL.
  //
  // ⚠️ ELLE LIT, ELLE NE RECALCULE RIEN (`CADRAGE-V2` §2 undecies). Tout ce
  // qu'elle affiche est calculé ailleurs et lui est PASSÉ :
  //   · meilleure série → `Modele.meilleureSerieDeTout`, qui rappelle le chemin
  //                       de la carte de séance, séance par séance ;
  //   · palier          → `THPalier.analyser` ;
  //   · séries de travail → `THSemaine.compteSeriesTravail`, la règle unique ;
  //   · historique      → `Modele.construireBlocs`, qui rend déjà le détail ;
  //   · table par reps  → `Modele.tableParReps`.
  // Écrire ici un second calcul de meilleure série ou de palier serait
  // exactement la maladie que ce chantier soigne.
  // 125 (ECRAN-SAISIE §7 quater.5) — « Comment faire » n'est montré QUE si la vue porte une description
  // (`vue.comment`) : pas d'onglet vide. Un exercice personnel garde ses deux onglets.
  var SOUS_ONGLETS = [['resume', 'Résumé'], ['historique', 'Historique'], ['comment', 'Comment faire']];

  // ⚠️ CE QU'ON DIT D'UN EXERCICE SANS PALIER SE LIT SUR SA MESURE, JAMAIS SUR
  // UN CODE D'ERREUR (nuance posée au chantier 24, moteur au chantier 31). Une
  // planche n'a pas « échoué » à produire un palier : elle n'en aura jamais, et
  // `sans-charge` est un mot de moteur, pas une phrase pour quelqu'un.
  //
  // 50-1 bis (§9.17) — LE POIDS DU CORPS EST COACHÉ : la page d'un exercice en
  // reps ne dit plus « pas de palier en kilos » (le coach suit ses reps, la
  // charge vaut 0) ; sa phrase vient du formateur (`THModele`), la seule voix.
  //
  // 119 (audit du 16/10/2026, E5) — LA VOIX DU COACH : ni « palier » (« ta charge de travail ») ni « hors du moteur »
  // (un mot d'atelier). Une durée ou une distance : le coach ne la suit pas (CADRAGE §2 ter, I13), et la page le dit.
  var PHRASE_SANS_PALIER = {
    reps: null,   // la phrase du formateur — voir `phraseSansPalier`
    temps: 'Cet exercice se mesure en durée : le coach ne le suit pas.',
    distance_temps: 'Cet exercice se mesure en distance et en durée : le coach ne le suit pas.',
    // 268 (C) — une charge portée : la voix des deux autres, la mesure en toutes lettres.
    charge_distance: 'Cet exercice se mesure en charge et en distance : le coach ne le suit pas.',
    charge_temps: 'Cet exercice se mesure en charge et en durée : le coach ne le suit pas.'
  };
  // 119 (E5) — LA TABLE PAR NOMBRE DE RÉPÉTITIONS n'existe que là où il y a des répétitions : jamais sur une planche,
  // un tapis ou une randonnée (« PAR NOMBRE DE RÉPÉTITIONS » au-dessus d'une durée, vu par Aurélien le 16/10).
  function aDesRepetitions(mesure) { return mesure === 'charge_reps' || mesure === 'reps'; }

  // `undefined` pour une mesure qui n'en a pas (charge × reps). Le choix entre
  // « a une phrase » et « n'en a pas » se lit ICI, jamais sur la table.
  function phraseSansPalier(mesure) {
    if (mesure === 'reps') return M().PHRASE_POIDS_DU_CORPS;
    return PHRASE_SANS_PALIER[mesure];
  }

  // La barre d'une aide la plus forte : visible, jamais à zéro.
  var JAUGE_MIN = 8;

  // 127 — le formateur vit dans `modele.js` (`texteMeilleure`) : « Ton échelle » écrit le même meilleur que la fiche.
  function texteMeilleure(m) { return M().texteMeilleure(m); }

  function ligneFiche(fiche, libelle, sous, valeur, devant) {
    var li = el('div', 'exo-li');
    var k = el('span', 'exo-li-k', libelle);
    if (sous) k.appendChild(el('em', null, sous));
    li.appendChild(k);
    var v = el('span', 'exo-li-v num');
    if (devant) { v.appendChild(el('span', 'au', devant)); v.appendChild(doc.createTextNode(' ')); }   // « au moins » : un mot en petit devant le chiffre
    v.appendChild(doc.createTextNode(valeur || '—'));
    li.appendChild(v);
    fiche.appendChild(li);
  }

  function sousOngletsExo(vue) {
    var barre = el('div', 'sous-onglets');
    SOUS_ONGLETS.forEach(function (o) {
      if (o[0] === 'comment' && !vue.comment) return;
      var actif = vue.onglet === o[0];
      var b = el('button', 'sous-onglet' + (actif ? ' actif' : ''), o[1]);
      b.type = 'button';
      b.setAttribute('aria-current', actif ? 'page' : 'false');
      b.addEventListener('click', function () { vue.surOnglet(o[0]); });
      barre.appendChild(b);
      // 23/12/2026 — l'essai « Filmer » (`essaiFilmer`, app.js) : une page à part, pas un sous-onglet de cette page.
      if (o[0] === 'historique' && vue.surFilmer) {
        var film = el('button', 'sous-onglet', 'Filmer');
        film.type = 'button';
        film.addEventListener('click', vue.surFilmer);
        barre.appendChild(film);
      }
    });
    return barre;
  }

  // §7 quater.1 — le bandeau de séance. On arrive ici DEPUIS une séance en
  // cours : elle reste visible en haut, et « Reprendre » y ramène. On consulte
  // sans avoir l'impression d'avoir quitté.
  function bandeauExoSeance(vue) {
    var bandeau = el('div', 'exo-bandeau');
    bandeau.appendChild(el('span', 'exo-point'));
    var t = el('span', 'exo-bandeau-t', vue.seanceEnCours.titre || 'Séance');
    t.appendChild(el('em', null, ' · en cours'));
    bandeau.appendChild(t);
    var b = el('button', 'exo-reprendre', 'Continuer la séance');
    b.type = 'button';
    b.addEventListener('click', vue.seanceEnCours.surReprendre);
    bandeau.appendChild(b);
    return bandeau;
  }

  // §7 quater.3 — LA TABLE PAR NOMBRE DE RÉPÉTITIONS. « C'est elle qui dit le
  // niveau réel » : « mon record c'est 140 » ne veut rien dire sans les reps.
  //
  // ⚠️ UNE LIGNE DÉDUITE MONTRE CE QU'ON POURRAIT REVENDIQUER, PAS LE BRUT —
  // et elle le dit. Sur le couché d'aurel_br, le brut du 14 reps donnerait
  // 42,5 kg de février 2024 alors qu'il a fait 80 × 15 en juillet 2025 : la
  // ligne porte donc 80, grisée, en italique, marquée « déduit » à la place de
  // la date. Le brut n'est pas perdu — `tableParReps` le garde dans `charge`.
  function rendreTableReps(cible, vue) {
    // ECRAN §7 quater.3 (H3, #371) — le même périmètre que le record, dit.
    var titre = el('div', 'section-t', 'PAR NOMBRE DE RÉPÉTITIONS');
    if (vue.tableSurDouzeMois) titre.appendChild(el('span', 'section-sous', ' \u00b7 sur 12 mois'));
    cible.appendChild(titre);
    var avecCharge = vue.mesure === 'charge_reps';
    var table = el('div', 'table-reps' + (avecCharge ? '' : ' sans-charge'));
    var plafond = 0, deduites = 0;
    // 50-1 bis (§9.17) — LA JAUGE D'UNE AIDE SE LIT À L'ENVERS : moins d'aide, c'est
    // monter (−25 → −22,5), donc la barre la plus LONGUE est la moins aidée. Une
    // aide est une table dont les charges sont négatives ; l'échelle part alors
    // de la plus forte aide (barre minimale, jamais vide : la ligne existe) et
    // monte à pleine largeur vers « sans aide ».
    var pire = 0;
    vue.table.forEach(function (l) {
      var kg = l.deduit && l.chargeDeduite !== undefined ? l.chargeDeduite : l.charge;
      if (kg > plafond) plafond = kg;
      if (kg < 0 && -kg > pire) pire = -kg;
    });
    var aide = plafond <= 0 && pire > 0;
    var largeurDe = function (kg) {
      if (aide) return Math.max(JAUGE_MIN, Math.round((1 - (-kg) / pire) * 100));
      return plafond > 0 ? Math.round((kg / plafond) * 100) : 0;
    };

    vue.table.forEach(function (l) {
      if (l.deduit) deduites++;
      var ligne = el('div', 'tr-ligne' + (l.deduit ? ' deduit' : '') +
        (vue.cibleReps === l.reps ? ' cible' : ''));
      ligne.appendChild(el('span', 'tr-reps', l.reps === 1 ? '1 rep' : String(l.reps)));
      if (avecCharge) {
        var kg = l.deduit && l.chargeDeduite !== undefined ? l.chargeDeduite : l.charge;
        // La jauge est une LECTURE de la colonne d'à côté, pas une donnée de
        // plus : elle rend la progression lisible d'un coup d'œil à 380 px.
        var jauge = el('span', 'tr-jauge');
        var barre = el('i');
        barre.style.width = largeurDe(kg) + '%';
        jauge.appendChild(barre);
        ligne.appendChild(jauge);
        // §9.17 — une aide se lit « Aide 22,5 kg », jamais « −22,5 » : la même
        // phrase que la séance et le journal (`chargeTexte`, le formateur).
        // 133 — 0 kg : « PDC » (la colonne fait 66 px), jamais « 0 » (`chargeEnColonne`).
        ligne.appendChild(el('span', 'tr-charge num', kg < 0 ? M().formatMesure({ charge_kg: kg })
          : Number(kg) === 0 ? M().chargeEnColonne(kg, vue.slug) : nombreFr(kg)));
      }
      ligne.appendChild(el('span', 'tr-quand' + (l.deduit ? '' : ' num'),
        l.deduit ? 'déduit' : dateCourte(l.date)));
      table.appendChild(ligne);
    });
    cible.appendChild(table);
    if (deduites) {
      cible.appendChild(el('p', 'exo-note', 'Les lignes grisées ne sont pas des ' +
        'performances réelles : elles se déduisent d’un meilleur résultat à plus ' +
        'de répétitions.'));
    }
  }

  // MOTEUR §9.23 (55-1), ECRAN §7 bis.15 — LES RECORDS EN TÊTE DE LA VUE
  // (maquette « Un exercice ») : la charge la plus lourde, le tableau à reps égales avec son recul (6 mois, 1 an — l'écart
  // en couleur du coach quand il monte, rien sinon : un record ne baisse
  // jamais, pas de rouge), puis le rapport au poids.
  function ecartRecord(maintenant, avant) {
    if (!maintenant || !avant) return null;
    var e = Math.round((maintenant.charge - avant.charge) * 100) / 100;
    return e > 0 ? e : null;
  }
  // La fenêtre d'un record de machine.
  var SUR_DOUZE_MOIS = 'sur 12 mois';
  // Le recul à 6 mois et à 1 an : aujourd'hui, puis les deux états d'avant.
  function tableauCompare(t, lignes) {
    var tab = el('table', 'tableau-records num');
    var tete = el('tr');
    // PR 6 des mots : « Il y a 6 mois » / « Il y a 1 an » sont des DATES (`THPeriode.moisAvant`) — la date sous chaque en-tête (« 11 avr. », « 11 oct. 2025 »).
    var colonnes = t.colonnes || {};
    ['Au moins', t.douzeMois ? 'Record ' + SUR_DOUZE_MOIS : 'Record', 'Le', 'Il y a 6 mois', 'Il y a 1 an'].forEach(function (x) {
      var th = el('th', null, x);
      var sous = x === 'Il y a 6 mois' ? colonnes.il6 : (x === 'Il y a 1 an' ? colonnes.il12 : null);
      if (sous) th.appendChild(el('span', 'th-date', sous));
      tete.appendChild(th);
    });
    tab.appendChild(tete);
    lignes.forEach(function (l) {
      var tr = el('tr');
      var v = l.valeurs;
      tr.appendChild(el('td', null, M().repsTexte(l.reps)));
      var rec = el('td');
      rec.appendChild(el('b', null, M().charge(v[0].charge)));
      tr.appendChild(rec);
      tr.appendChild(el('td', 'tr-date', v[0].date ? jour(new Date(v[0].date)) : ''));
      [v[1], v[2]].forEach(function (avant) {
        var td = el('td', null, avant ? nombreFr(avant.charge) : '\u2014');
        var e = ecartRecord(v[0], avant);
        if (e !== null) td.appendChild(el('span', 'plus-record', ' +' + nombreFr(e)));
        tr.appendChild(td);
      });
      tab.appendChild(tr);
    });
    var defile = el('div', 'defile-records');
    defile.appendChild(tab);
    return defile;
  }
  function rapporteAuPoids(t) {
    var d = ligneQuiSOuvre('exo-rapport', 'Rapporté à mon poids', t.rapport ? nombreFr(t.rapport.rapport) : 'pas de pesée');
    if (!t.rapport) { d.appendChild(el('p', 'exo-note', 'Pèse-toi pour voir ce rapport.')); return d; }
    var r = el('div', 'exo-fiche');
    ligneFiche(r, 'Ma charge de travail', null, M().chargeFois(t.travail.palier, t.travail.niveau));
    ligneFiche(r, 'Mon poids', 'pesée du ' + dateCourte(t.rapport.pesee.date), M().kgTexte(t.rapport.pesee.poids));
    d.appendChild(r);
    return d;
  }
  // « Comment c'est calculé » : d'où sort la force estimée (`Modele.recordsDeLExercice(...).force`, le même objet que la tête de la courbe : MOTEUR §9.51 bis,
  // I180), ce que montre la courbe, et l'ancien record. `null` quand il n'y a rien à expliquer (une durée, une distance sans courbe).
  function commentCalcule(vue) {
    var t = vue.teteRecords, c = vue.courbe, geo = c && c.geo, d = ligneQuiSOuvre('exo-calcul', 'Comment c\u2019est calculé');
    if (t && t.force) {
      var force = el('div', 'exo-fiche exo-force'), lf = M().libelleDeForce(t.force);
      // Q49 — « ce que tu fais d'ordinaire » en tête, le meilleur jour en dessous.
      var lo = t.ordinaire ? M().libelleDeForce(t.ordinaire) : null;
      if (lf && lo) {
        ligneFiche(force, lo.mot, M().MOTS_DE_FORCE.ordinaire, lo.valeur, lo.devant);
        ligneFiche(force, M().MOTS_DE_FORCE.meilleur, lf.sous, lf.valeur, lf.devant);
      } else if (lf) ligneFiche(force, lf.mot, lf.sous, lf.valeur, lf.devant);
      d.appendChild(force);
    }
    if (geo && geo.points.length > 1) {
      // §9.51.6.8 : la plage est celle de l'éligibilité (`Modele.phraseDesReps`), jamais recopiée ici.
      d.appendChild(el('p', 'exo-note exo-calcul-courbe', 'Le trait est la moyenne de tes séances, chaque point pâle une séance.' +
        (c.genre === 'charge' ? ' ' + M().phraseDesReps() : '') +
        (geo.points.some(function (p) { return p.gris; }) ? ' Un point creux date d\u2019avant les 12 mois\u00a0: il est hors de la tendance.' : '')));
    }
    if (c && c.fenetre) d.appendChild(el('p', 'exo-note courbe-fen', c.fenetre));
    if (t && t.ancienRecord) d.appendChild(el('p', 'exo-ancien-record', t.ancienRecord));
    return d.childNodes.length > 1 ? d : null;
  }

  // 26/12/2026 — le bouton d'un objectif atteint, et le titre de la feuille qu'il ouvre.
  var OBJECTIF_SUIVANT = 'Objectif suivant';
  // 109 (MOTEUR §9.25) — « TON OBJECTIF », en tête de la page d'exercice (maquette salle-objectif v1, écran 3). Le
  // rendu ne décide rien : tout vient de `THObjectif.vue` (le titre, la jauge depuis le record de la pose, le record
  // d'aujourd'hui, UNE ligne de date, figée). Jamais de rouge : la jauge est dans la couleur du coach, la ligne en
  // texte ordinaire. Sans objectif, c'est une ligne sous la dernière séance (`rendreResumeExo`). Absente sans la table `objectifs` (migration v2_089).
  function rendreCarteObjectif(cible, o) {
    var carte = el('section', 'exo-objectif');
    carte.appendChild(el('div', 'section-t', 'MON OBJECTIF'));
    var v = o.vue;
    var fiche = el('div', 'exo-fiche objectif-fiche');
    fiche.appendChild(el('div', 'objectif-titre num', v.titre));
    var jauge = el('div', 'objectif-jauge');
    jauge.setAttribute('role', 'progressbar');
    jauge.setAttribute('aria-valuemin', '0');
    jauge.setAttribute('aria-valuemax', '100');
    jauge.setAttribute('aria-valuenow', String(Math.round(v.jauge * 100)));
    var plein = el('i', '');
    plein.style.width = Math.round(v.jauge * 100) + '%';
    jauge.appendChild(plein);
    fiche.appendChild(jauge);
    if (v.aujourdhui) fiche.appendChild(el('div', 'objectif-aujourdhui num', v.aujourdhui + (v.chemin ? ' \u00b7 ' + v.chemin : '')));
    if (v.ligne) {
      var ligne = el('p', 'objectif-date', v.ligne);
      if (v.pari) ligne.appendChild(el('span', 'objectif-pari', v.pari));
      fiche.appendChild(ligne);
      if (v.rythme) fiche.appendChild(el('p', 'objectif-rythme', v.rythme));
    }
    // 266 (§9.25) — l'objectif sans date reste suivi : la veille en gris, ou le geste « Noter la prévision : fin avril » (un toucher, aucune écriture au rendu).
    if (v.veille) fiche.appendChild(el('p', 'objectif-veille', v.veille));
    if (v.parier) {
      var bp = el('button', 'discret objectif-parier', v.parier.libelle);
      bp.type = 'button';
      bp.addEventListener('click', o.surParier);
      fiche.appendChild(bp);
    }
    carte.appendChild(fiche);
    var b = el('button', 'discret bloc-large objectif-changer', v.atteint ? OBJECTIF_SUIVANT : 'Changer l\u2019objectif');
    b.type = 'button';
    b.addEventListener('click', o.surPoser);
    carte.appendChild(b);
    cible.appendChild(carte);
  }

  // 109 — LA FEUILLE « POSER UN OBJECTIF » (maquette, écran 4) : la charge, les reps, la phrase du record pour les
  // reps tapées (`vue.phrasePour`). « Poser l'objectif » attend la réponse de `vue.surValider` (une promesse) : un
  // refus (« Déjà fait : … », une saisie hors bornes) reste dans la feuille. « Retirer l'objectif » quand il existe.
  function rendreFeuilleObjectif(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.suivant ? OBJECTIF_SUIVANT : (vue.existe ? 'Changer l\u2019objectif' : 'Poser un objectif'), vue.nom, null);
    var champ = function (etiquette, valeur, mode, cle) {
      var env = el('label', 'champ-texte');
      env.appendChild(el('span', '', etiquette));
      var n = doc.createElement('input');
      n.type = 'text';
      n.inputMode = mode;
      n.setAttribute('data-cle', cle);
      n.value = valeur === null || valeur === undefined ? '' : String(valeur);
      env.appendChild(n);
      cible.appendChild(env);
      return n;
    };
    var charge = champ('Charge (kg)', vue.charge, 'decimal', 'charge');
    var reps = champ('Reps', vue.reps, 'numeric', 'reps');
    var phrase = el('p', 'feuille-aide objectif-phrase', vue.phrasePour(reps.value));
    reps.addEventListener('input', function () { phrase.textContent = vue.phrasePour(reps.value); });
    cible.appendChild(phrase);
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    piedFeuille(cible, [
      vue.existe ? { classe: 'des', texte: 'Retirer l\u2019objectif', surClic: vue.surRetirer } : null,
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Poser l\u2019objectif', surClic: function (ev) {
        var bouton = ev && ev.currentTarget;
        if (bouton) bouton.disabled = true;
        err.textContent = '';
        Promise.resolve(vue.surValider(charge.value, reps.value)).then(function (refus) {
          if (bouton) bouton.disabled = false;
          if (refus) { err.textContent = refus; charge.focus(); }
        }, function () { if (bouton) bouton.disabled = false; });
      } }
    ]);
    return cible;
  }

  // Le dessin seul, lu aussi par la page « Ma priorité » (26/12/2026).
  function dessinerLesChemins(chemins, carte) {
    var tuile = function (m, classe) {
      var d = el('div', (classe || 'pf-marche') + (m.etat ? ' pf-' + m.etat : ''), m.nom);
      if (m.sous) d.appendChild(el('small', '', m.sous));
      return d;
    };
    chemins.forEach(function (c) {
      var ch = el('div', 'pf-chemin');
      if (c.titre) ch.appendChild(el('div', 'pf-titre', c.titre));
      if (c.sommet) ch.appendChild(tuile(c.sommet, 'pf-but'));
      c.tronc.forEach(function (rang) {
        ch.appendChild(el('div', 'pf-lien'));
        var r = el('div', 'pf-rang' + (rang.length > 1 ? ' pf-deux' : ''));
        rang.forEach(function (m) { r.appendChild(tuile(m)); });
        ch.appendChild(r);
      });
      if (c.colonnes.length) {
        ch.appendChild(el('div', 'pf-lien'));
        if (c.colonnes.length > 1) ch.appendChild(el('div', 'pf-fourche'));
        var cols = el('div', 'pf-rang' + (c.colonnes.length > 1 ? ' pf-deux' : ''));
        c.colonnes.forEach(function (k) {
          var col = el('div', 'pf-colonne');
          if (k.titre) col.appendChild(el('div', 'pf-titre', k.titre));
          k.marches.forEach(function (m, i) {
            if (i) col.appendChild(el('div', 'pf-lien'));
            col.appendChild(tuile(m));
          });
          cols.appendChild(col);
        });
        ch.appendChild(cols);
      }
      carte.appendChild(ch);
    });
  }
  // 23/12/2026 (maquette `maquette-muscle-up-deux-colonnes-v2.html`, validée par Aurélien) — LE CHEMIN D'UNE FIGURE dans « Parler au coach » : la conclusion,
  // ce que montrent les séances, puis le chemin, la figure tout en haut, le tronc, et une colonne par base (tirer, pousser). Tout arrive écrit par `THParler`
  // (`vue.echelles`), lu par `Modele.ouEnEstPourFigure` : ici, rien ne se calcule.
  function rendreCheminDeFigure(b, t) {
    var v = b.echelles, carte = el('div', 'parler-carte parler-echelles');
    carte.appendChild(el('p', 'pf-conclusion', v.conclusion.replace(/ :/g, '\u00a0:')));
    if (v.force) carte.appendChild(el('p', 'parler-sous', v.force));
    dessinerLesChemins(v.chemins, carte);
    if (v.demande && b.surDire) {
      var f = el('form', 'pf-demande'), champs = {};
      v.demande.champs.forEach(function (c) {
        var l = el('label', '', c.titre);
        var i = el('input');
        i.type = 'number'; i.min = '0'; i.max = String(c.max); i.step = '1'; i.setAttribute('inputmode', 'numeric'); i.placeholder = v.demande.combien;
        champs[c.cle] = i;
        l.appendChild(i);
        f.appendChild(l);
      });
      var ok = el('button', 'btn-sec', v.demande.bouton);
      ok.type = 'submit';
      f.appendChild(ok);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var dit = {};
        Object.keys(champs).forEach(function (k) { if (champs[k].value !== '') dit[k] = Number(champs[k].value); });
        if (Object.keys(dit).length) b.surDire(dit);
      });
      carte.appendChild(f);
    }
    if (v.viser && b.surViser) {
      var bv = el('button', 'parler-puce parler-viser');
      bv.type = 'button';
      bv.appendChild(el('span', '', v.viser.libelle));
      bv.addEventListener('click', b.surViser);
      carte.appendChild(bv);
    }
    if (v.coachs.length) {
      var dt = el('details', 'pf-coachs');
      dt.appendChild(el('summary', '', t.coachsDisent));
      v.coachs.forEach(function (x) { dt.appendChild(el('p', 'parler-sous', x)); });
      carte.appendChild(dt);
    }
    v.notes.forEach(function (x) { carte.appendChild(el('p', 'parler-sous', x)); });
    return carte;
  }

  // 127 (ECRAN-SAISIE §7 quater.6, maquette `maquette-echelle-page-v1.html`, validée le 21/10/2026) — « TON ÉCHELLE »,
  // en tête du Résumé. Le dessin seulement : les marches (du plus difficile au plus facile), ta marche en ambre, la
  // suivante en contour, l'habileté en pointillé, la marche de la page soulignée ; chaque exercice est un bouton qui
  // ouvre sa page (44 px au moins). Les textes et les chiffres arrivent faits (`Modele.vueEchelle`, l'app) : ici, rien
  // ne se calcule.
  function rendreTonEchelle(cible, v, surMarche) {
    var carte = el('section', 'ton-echelle');
    carte.appendChild(el('h3', 'te-titre', 'Mon échelle'));
    var ol = el('ol', 'te-marches');
    (v.marches || []).forEach(function (m) {
      var faite = (m.exercices || []).some(function (x) { return x.fait; });
      var li = el('li', 'te-marche' + (m.tienne ? ' tienne' : faite ? ' faite' : '') + (m.suivante ? ' suivante' : '') +
        (m.vue ? ' vue' : ''));
      li.appendChild(el('span', 'te-rond num', String(m.rang)));
      var corps = el('div', 'te-corps');
      var ligne = el('div', 'te-exos');
      (m.exercices || []).forEach(function (x, i) {
        if (i) ligne.appendChild(el('span', 'te-sep', '\u00b7'));
        var b = el('button', 'te-exo');
        b.type = 'button';
        b.setAttribute('data-slug', x.slug);
        b.appendChild(el('span', 'te-nom', x.nom));
        if (x.voie) b.appendChild(el('span', 'te-etiq voie', x.voie));   // 23/12/2026 : l'échelle à deux colonnes (tirer, pousser)
        if (x.habilete) b.appendChild(el('span', 'te-etiq hab', 'habileté'));
        if (x.fait && x.meilleur) {
          var det = el('span', 'te-det', 'Mon meilleur : ');
          det.appendChild(el('b', 'num', x.meilleur));
          if (x.quand) det.appendChild(doc.createTextNode(' \u00b7 ' + x.quand));
          b.appendChild(det);
        }
        b.addEventListener('click', function () { if (surMarche) surMarche(x.slug); });
        ligne.appendChild(b);
      });
      if (m.tienne) ligne.appendChild(el('span', 'te-etiq ici', 'ma marche'));
      if (m.suivante) ligne.appendChild(el('span', 'te-etiq next', 'la suivante'));
      corps.appendChild(ligne);
      li.appendChild(corps);
      ol.appendChild(li);
    });
    carte.appendChild(ol);
    if (v.phrase) carte.appendChild(el('p', 'te-phrase', v.phrase));
    // Fin d'échelle : la décision gardée se DIT, et « Changer ma décision » la rend (rien ne s'efface en silence).
    if (v.decision) {
      carte.appendChild(el('p', 'te-decision', v.decision));
      var ch = el('button', 'te-changer', 'Changer ma décision');
      ch.type = 'button';
      ch.addEventListener('click', function () { if (v.surChanger) v.surChanger(); });
      carte.appendChild(ch);
    }
    cible.appendChild(carte);
  }

  // 175 (MOTEUR §10 bis) — « POUR CONTINUER À MONTER » : les leviers de la carte du plafond, gardés sur la page de l'exercice
  // (refusés ou non). Le dessin seulement : tout arrive fait (`plan.exercices[i].leviersGardes`). Un geste par levier quand la
  // séance est ouverte (`surLevier`), sinon la liste se lit.
  function rendreLeviersGardes(cible, v) {
    if (!v || !(v.liste || []).length) return;
    var carte = el('section', 'pour-monter');
    carte.appendChild(el('h3', 'te-titre', 'Pour continuer à monter'));
    var ul = el('ul', 'pm-leviers');
    v.liste.forEach(function (lv) {
      var li = el('li', 'pm-levier pm-' + lv.cle);
      if (v.surLevier) {
        var b = el('button', 'pm-geste', lv.texte);
        b.type = 'button';
        b.addEventListener('click', function () { v.surLevier(lv.cle); });
        li.appendChild(b);
      } else {
        li.appendChild(doc.createTextNode(lv.texte));
      }
      ul.appendChild(li);
    });
    carte.appendChild(ul);
    cible.appendChild(carte);
  }

  // 145 (ECRAN-SAISIE §7 quater.7, maquette `maquette-semaine-echelles-v1.html`, validée le 23/10/2026) — « TES ÉCHELLES
  // CETTE SEMAINE », en tête de Saisie. Le dessin seulement : tout arrive fait (`Modele.vueEchellesDeLaSemaine`, l'app).
  // La carte s'ouvre sur la page « Ton échelle » (`vue.surOuvrir(slug)`, celle de la première échelle). Ni flèche, ni
  // rouge : « nouvelle » est le seul fait en couleur ; les ronds sont pleins quand la séance a tenu la condition.
  function rendreCarteEchelles(cible, vue) {
    vider(cible);
    if (!vue || !vue.echelles || !vue.echelles.length) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var carte = el('button', 'carte-echelles');
    carte.type = 'button';
    carte.setAttribute('data-slug', vue.echelles[0].ouvre);
    carte.appendChild(el('span', 'ce-etiquette', 'Mes échelles \u00b7 semaine du ' + vue.libelle));
    vue.echelles.forEach(function (e) {
      var bloc = el('span', 'ce-ech');
      var tete = el('span', 'ce-tete');
      tete.appendChild(el('span', 'ce-nom', e.nom));
      // L'échelle porte le nom de son plus haut exercice connu : quand c'est ta marche, il ne se redit pas (« Dips Torse | ta marche : Dips Torse »).
      var memeNom = e.marche.nom === e.nom;
      var marche = el('span', 'ce-marche', memeNom ? 'ma marche' : 'ma marche : ');
      if (!memeNom) marche.appendChild(el('b', null, e.marche.nom));
      if (e.nouvelle) marche.appendChild(el('span', 'ce-nouvelle', 'nouvelle'));
      tete.appendChild(marche);
      bloc.appendChild(tete);
      if (e.fait) {
        var f = el('span', 'ce-fait');
        var dit = (e.fait.slug !== e.marche.slug ? e.fait.nom + ' : ' : '') + e.fait.meilleur;
        f.appendChild(doc.createTextNode(e.nouvelle ? 'Première fois : ' + dit : dit));
        var gris = e.nouvelle ? (e.nouvelle.avant ? 'avant : ' + e.nouvelle.avant : '')
          : (e.fait.avant ? 'la semaine d\u2019avant : ' + e.fait.avant : '');
        if (gris) f.appendChild(el('span', 'ce-gris', ' \u00b7 ' + gris));
        bloc.appendChild(f);
      }
      if (e.suite) {
        var s = el('span', 'ce-suite');
        s.appendChild(doc.createTextNode(e.suite.phrase + ' '));
        if (e.suite.ronds) {
          var pas = el('span', 'ce-pas');
          e.suite.ronds.forEach(function (plein) { pas.appendChild(el('i', plein ? 'ok' : null)); });
          s.appendChild(pas);
        }
        if (e.suite.serie) { s.appendChild(el('br')); s.appendChild(doc.createTextNode('Cette semaine-là : ' + e.suite.serie + '.')); }
        bloc.appendChild(s);
      }
      carte.appendChild(bloc);
    });
    var lien = el('span', 'ce-lien');
    lien.appendChild(el('b', null, vue.echelles.length > 1 ? 'Mes échelles' : 'Mon échelle'));
    lien.appendChild(doc.createTextNode(' \u203a'));
    carte.appendChild(lien);
    carte.addEventListener('click', function () { if (vue.surOuvrir) vue.surOuvrir(vue.echelles[0].ouvre); });
    cible.appendChild(carte);
    // Fin d'une échelle : une carte par échelle arrivée à sa dernière marche (MOTEUR §9.17 bis delta). Le dessin seulement.
    vue.echelles.forEach(function (e) { if (e.sommet) rendreSommet(cible, e.sommet, vue.surSommet); });
    return cible;
  }
  function rendreSommet(cible, s, surSommet) {
    var bloc = el('section', 'ce-sommet');
    bloc.appendChild(el('b', 'ce-sommet-phrase', s.phrase));
    if (s.rappel) bloc.appendChild(el('span', 'ce-gris', s.rappel));
    var bouton = function (parent, libelle, sous, geste, classe) {
      var b = el('button', 'ce-sommet-btn' + (classe ? ' ' + classe : ''));
      b.type = 'button';
      b.appendChild(doc.createTextNode(libelle));
      if (sous) b.appendChild(el('small', null, sous));
      b.addEventListener('click', function () { if (surSommet) surSommet(s, geste); });
      parent.appendChild(b);
      return b;
    };
    var panneau = el('div', 'ce-sommet-suite');
    panneau.hidden = true;
    var su = s.suite;
    if (su && su.passage) {
      // 24/12/2026 — le passage à la barre (l'échelle des jambes) : les mots viennent de `Modele.passageALaCharge`.
      panneau.appendChild(el('b', null, su.nom));
      panneau.appendChild(el('span', 'ce-gris', su.fait));
      panneau.appendChild(el('span', 'ce-gris', su.note));
      bouton(panneau, 'Voir cet exercice', null, { r: 'suite', vers: su.vers, ouvrir: su.depart }, 'p');
      bouton(panneau, 'Pas pour moi', null, { r: 'garder' });
    } else if (su && su.ouverte) {
      panneau.appendChild(el('b', null, su.nom));
      panneau.appendChild(el('span', 'ce-gris', 'Prérequis tenus : ' + su.prerequis.join(', ') + '.'));
      panneau.appendChild(el('span', 'ce-gris', 'Départ prudent : ' + su.nomDepart + ', ajusté en deux séances. Rien n\u2019est ajouté à tes séances avant ton oui.'));
      bouton(panneau, 'Ouvrir cette échelle', null, { r: 'suite', vers: su.vers, ouvrir: su.depart }, 'p');
      bouton(panneau, 'Pas celle-ci', null, { r: 'garder' });
    } else if (su) {
      panneau.appendChild(el('b', null, su.nom));
      panneau.appendChild(el('span', 'ce-gris', 'Prérequis manquant : ' + su.manque.map(function (m) { return m.nom; }).join(', ') + '.'));
      su.manque.forEach(function (m) {
        bouton(panneau, 'Je l\u2019ai déjà fait : ' + m.nom, 'Noté comme déclaré, pas comme mesuré.', { declare: { echelle: m.echelle, rang: m.rang } });
      });
    } else {
      panneau.appendChild(el('span', 'ce-gris', 'Aucune échelle voisine n\u2019est ouverte pour l\u2019instant.'));
    }
    var actions = el('div', 'ce-sommet-actions');
    bouton(actions, 'Garder cet exercice', 'Rien ne change dans tes séances.', { r: 'garder' }, 'p');
    var voir = el('button', 'ce-sommet-btn');
    voir.type = 'button';
    voir.appendChild(doc.createTextNode('Voir la suite'));
    voir.appendChild(el('small', null, su && su.passage ? 'Un exercice à la barre.' : 'Une échelle voisine, si un prérequis est tenu.'));
    voir.addEventListener('click', function () { panneau.hidden = !panneau.hidden; });
    actions.appendChild(voir);
    bouton(actions, 'Plus tard', 'Je reviens dans ' + MODELE_SEANCES() + ' séances de cette échelle.', { r: 'plus_tard' });
    bouton(actions, 'Ne plus m\u2019en parler', 'Réversible depuis la page de l\u2019échelle.', { r: 'silence' });
    bloc.appendChild(actions);
    bloc.appendChild(panneau);
    cible.appendChild(bloc);
  }
  function MODELE_SEANCES() { return M().SOMMET_SEANCES_PLUS_TARD; }

  // 206 — LA COURBE D'UN EXERCICE, en tête du Résumé. L'app envoie la géométrie faite (THCourbe.geometrie) ; l'écran la dessine :
  // points pâles (chaque séance), trait (moyenne glissante sur 3 séances), records en ambre. Toucher un point : la bulle dit
  // sa date, sa meilleure série et sa force estimée. Rien ne prolonge la courbe.
  var UNITES_COURBE = { charge: 'kg', reps: 'reps' };   // une durée s'écrit par `M().formatDuree`, la seule de l'app (« 1 min 7 », jamais « 67 s »)
  // « Un seul chiffre de force » (§9.51 bis) : la charge × reps ne s'étiquette plus ici — son mot, son arrondi et sa série sortent de
  // `Modele.libelleDeForce` ; seuls les reps et les secondes gardent leur étiquette (hors périmètre de ce chantier).
  var ETIQUETTES_COURBE = { reps: 'meilleures reps', temps: 'meilleur temps' };
  function valeurCourbe(genre, v) { return genre === 'temps' ? M().formatDuree(v) : nombreFr(Math.round(v)) + '\u00a0' + UNITES_COURBE[genre]; }
  function ecartCourbe(genre, e) { return genre === 'temps' ? M().ecartDeDuree(e) : signe(e) + ' ' + UNITES_COURBE[genre]; }
  function texteDuPoint(genre, p) {
    var d = p.debut ? new Date(p.debut) : null;
    var bouts = [(d && !isNaN(d.getTime()) ? 'Le ' + jour(d) : 'Séance')];
    if (genre === 'charge') {
      var l = M().libelleDeForce(p);
      if (p.mesure) return l.dit;
      if (p.charge !== null && p.reps !== null) bouts.push(M().kgTexte(p.charge) + ' \u00d7 ' + p.reps);
      bouts.push(l.dit);
    } else bouts.push(valeurCourbe(genre, p.valeur));
    if (p.record) bouts.push('record');
    return bouts.join(' \u00b7 ');
  }
  function jour2(d) { return racine.THPeriode.jourISO(d); }
  function rendreCourbeExo(cible, c) {
    var carte = el('div', 'courbe-carte');
    var geo = c.geo;
    var tete = el('div', 'courbe-tete');
    var enCharge = c.genre === 'charge';
    var fin = enCharge ? null : (c.resume ? c.resume.fin : null);
    if (enCharge) {
      // « Un seul chiffre de force » (MOTEUR §9.51 bis, I179) — LA TÊTE EST LA FORCE DE LA FICHE : l'objet `c.force` (le même que la
      // ligne « Force estimée » de la page), jamais le dernier point ni un sommet recalculé, à toute période. Elle se masque quand la
      // vue n'a aucun point plein (`c.trajet` nul : « Aucune séance sur cette période. »). Ligne 2 : d'où elle vient et sa DATE absolue.
      var lf = c.trajet && c.force ? M().libelleDeForce(c.ordinaire || c.force, c.aujourdhui) : null;
      if (lf && c.ordinaire) { lf.sous = M().MOTS_DE_FORCE.ordinaire; lf.quand = ''; }   // Q49 : la même valeur que la fiche, dite « d'ordinaire »
      if (lf) {
        var valF = el('span', 'courbe-val num');
        if (lf.devant) { valF.appendChild(el('span', 'au', lf.devant)); valF.appendChild(doc.createTextNode(' ')); }
        valF.appendChild(doc.createTextNode(lf.valeur));
        tete.appendChild(valF);
        tete.appendChild(el('span', 'courbe-sous', lf.mot.toLowerCase() + ' \u00b7 ' + (lf.sous ? lf.sous + (lf.quand ? ', ' + lf.quand : '') : lf.quand)));
      } else if (!c.trajet) {
        tete.appendChild(el('span', 'courbe-sous', 'Aucune séance sur cette période.'));
      }
    } else if (fin !== null) {
      var val = el('span', 'courbe-val num');
      val.appendChild(doc.createTextNode(valeurCourbe(c.genre, fin)));
      tete.appendChild(val);
      var sous = ETIQUETTES_COURBE[c.genre];
      // PR 6 des mots : l'écart dit ce qu'il compare — DEUX DATES (la 1re et la dernière séance de la fenêtre), jamais « en 6 mois » pour 49 jours ;
      // et c'est la différence des deux chiffres AFFICHÉS (149 → 147 : −2), pas un −1,2 arrondi à côté. (Reps et temps seulement : la charge
      // dit son TRAJET, plus bas — §9.51 bis.)
      var quand = function (r) {
        var d0 = r.du ? new Date(r.du) : null, d1 = r.au ? new Date(r.au) : null;
        if (!d0 || !d1 || isNaN(d0.getTime()) || isNaN(d1.getTime())) return '';
        return M().plageDeJours(jour2(d0), jour2(d1), c.aujourdhui);   // « du 13 avr. au 6 oct. », « le 6 oct. » (un seul jour)
      };
      var ecartAffiche = c.resume.n > 1 ? Math.round(Math.round(c.resume.fin) - Math.round(c.resume.debut)) : null;
      var dates = quand(c.resume);
      if (ecartAffiche) sous += ' \u00b7 ' + ecartCourbe(c.genre, ecartAffiche) + (dates ? ' ' + dates : '');
      else if (ecartAffiche === 0) sous += ' \u00b7 inchangé' + (dates ? ' ' + dates : '');
      else if (dates) sous += ' \u00b7 ' + dates;
      tete.appendChild(el('span', 'courbe-sous', sous));
    } else {
      tete.appendChild(el('span', 'courbe-sous', 'Aucune séance sur cette période.'));
    }
    carte.appendChild(tete);
    // Le TRAJET (§9.51 bis, I181) : « 87 → 92 kg, du 18 mai au 18 oct. » — seulement entre deux projections, sur sa propre ligne.
    if (enCharge && c.trajet && c.trajet.texte) carte.appendChild(el('div', 'courbe-trajet num', c.trajet.texte));
    if (c.picAncien) {
      // La DATE ABSOLUE, jamais « il y a N mois » : le lexique des périodes est fermé (VOIX, principe 2). Le pic dit son MODE
      // (« au moins 152,5 kg » : un plancher ne s'arrondit pas vers le haut) — `Modele.libelleDeForce` (I182).
      var lp = M().libelleDeForce(c.picAncien, c.aujourdhui);
      carte.appendChild(el('div', 'courbe-pic num', 'Pic ancien ' + (lp ? lp.texteCourt : '') + (lp && lp.quand ? ', ' + lp.quand : '') + ', hors fenêtre.'));
    }
    var per = el('div', 'courbe-per');
    per.setAttribute('role', 'group');
    per.setAttribute('aria-label', 'Période de la courbe');
    (c.periodes || []).forEach(function (p) {
      var b = el('button', 'courbe-per-b' + (p.cle === c.periode ? ' on' : ''), p.libelle);
      b.type = 'button';
      b.setAttribute('aria-pressed', p.cle === c.periode ? 'true' : 'false');
      b.addEventListener('click', function () { if (c.surPeriode) c.surPeriode(p.cle); });
      per.appendChild(b);
    });
    carte.appendChild(per);

    var bulle = el('div', 'courbe-bulle');
    bulle.setAttribute('aria-live', 'polite');
    if (geo.points.length > 1) {
      var nbRec = geo.points.filter(function (p) { return p.record; }).length;
      var dessin = svg('svg', 'courbe-svg', {
        viewBox: '0 0 ' + geo.largeur + ' ' + geo.hauteur, role: 'img',
        'aria-label': (enCharge ? M().MOTS_DE_FORCE.parSeance : ETIQUETTES_COURBE[c.genre].charAt(0).toUpperCase() + ETIQUETTES_COURBE[c.genre].slice(1)) +
          ', ' + c.nom + ', sur ' + c.periodeLongue +
          (enCharge ? (c.trajet && c.trajet.ecrit ? ', de ' + c.trajet.debutTexte + ' à ' + c.trajet.finTexte : '')
                    : (c.resume ? ', de ' + valeurCourbe(c.genre, c.resume.debut) + ' à ' + valeurCourbe(c.genre, c.resume.fin) : '')) +
          (nbRec ? ' ; ' + pluriel(nbRec, 'record') : '')
      });
      geo.graduations.forEach(function (g) {
        dessin.appendChild(svg('line', 'courbe-grille', { x1: geo.gauche, y1: g.y, x2: geo.droite, y2: g.y }));
        var t = svg('text', 'courbe-lib', { x: 0, y: g.y + 4 });
        t.textContent = c.genre === 'temps' ? mmss(g.valeur) : nombreFr(g.valeur);
        dessin.appendChild(t);
      });
      geo.mois.forEach(function (m) {
        var t = svg('text', 'courbe-lib', { x: m.x, y: geo.bas + 24 });
        t.textContent = m.libelle;
        dessin.appendChild(t);
      });
      // Un point GRIS (d'avant la fenêtre de la fiche) est un anneau creux : hors du trait, du dernier chiffre et de l'écart.
      geo.points.forEach(function (p) {
        dessin.appendChild(p.gris ? svg('circle', 'courbe-gris', { cx: p.x, cy: p.y, r: 3.2 })
                                  : svg('circle', 'courbe-pale', { cx: p.x, cy: p.y, r: 2.5 }));
      });
      dessin.appendChild(svg('polyline', 'courbe-trait courbe-trait-page', { points: listePoints(geo.trait) }));
      geo.points.forEach(function (p) {
        if (p.record) dessin.appendChild(svg('circle', 'courbe-rec', { cx: p.x, cy: p.y, r: 4.5 }));
      });
      // Le max MESURÉ d'une semaine de mesure : un losange à part (§9.51.6.7), jamais un point Epley.
      (geo.mesures || []).forEach(function (m) {
        dessin.appendChild(svg('polygon', 'courbe-mesure', { points: listePoints([{ x: m.x, y: m.y - 5.5 }, { x: m.x + 5.5, y: m.y }, { x: m.x, y: m.y + 5.5 }, { x: m.x - 5.5, y: m.y }]) }));
      });
      var anneau = svg('circle', 'courbe-choix', { cx: -10, cy: -10, r: 7 });
      dessin.appendChild(anneau);
      // La cible tactile de chaque point : un disque transparent plus large que le point (260-a : le disque est dessiné à 25 pour tenir 44 px une fois la courbe réduite à 360 px (échelle ~0,91); le point dessiné ne grossit pas).
      // Les disques voisins se recouvrent quand la courbe est dense : au toucher, c'est le point le plus proche (en x) qui est choisi.
      var choisirLe = [];
      geo.points.concat((geo.mesures || []).map(function (m) { return Object.assign({ mesure: true }, m); })).forEach(function (p) {
        var cib = svg('circle', 'courbe-cible', { cx: p.x, cy: p.y, r: 25, tabindex: 0, role: 'button',
                                                  'aria-label': texteDuPoint(c.genre, p) });
        var choisir = function () {
          anneau.setAttribute('cx', p.x);
          anneau.setAttribute('cy', p.y);
          bulle.textContent = texteDuPoint(c.genre, p);
          anneau.classList.add('on');
          bulle.classList.add('on');
        };
        choisirLe.push({ x: p.x, choisir: choisir });
        cib.addEventListener('click', choisir);
        cib.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(); } });
        dessin.appendChild(cib);
      });
      dessin.addEventListener('click', function (e) {
        var m = dessin.getScreenCTM && dessin.getScreenCTM();
        if (!m || !e.clientX || !dessin.createSVGPoint) return;
        var pt = dessin.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        var x = pt.matrixTransform(m.inverse()).x, proche = null;
        choisirLe.forEach(function (q) { if (!proche || Math.abs(q.x - x) < Math.abs(proche.x - x)) proche = q; });
        if (proche) proche.choisir();
      });
      carte.appendChild(dessin);
      // La légende dit ce que sont les signes, en un mot ; la méthode entière est dans « Comment c'est calculé » (`rendreCommentCalcule`).
      var note = el('div', 'courbe-note');
      note.appendChild(el('span', 'courbe-note-rec', '\u25cf'));
      note.appendChild(doc.createTextNode(' record'));
      if (geo.points.some(function (p) { return p.gris; })) {
        note.appendChild(doc.createTextNode(' \u00b7 '));
        note.appendChild(el('span', 'creux'));
        note.appendChild(doc.createTextNode(' avant les 12 mois'));
      }
      if ((geo.mesures || []).length) {
        note.appendChild(doc.createTextNode(' \u00b7 '));
        note.appendChild(el('span', 'mes'));
        note.appendChild(doc.createTextNode('max mesuré'));
      }
      carte.appendChild(note);
    } else if (geo.points.length === 1) {
      carte.appendChild(el('p', 'courbe-vide', 'Une seule séance sur cette période.'));
    }
    carte.appendChild(bulle);
    cible.appendChild(carte);
  }

  // Une ligne qui mène quelque part : son nom, un mot dessous, sa valeur, le chevron.
  function ligneQuiMene(nom, sous, valeur, surClic, classe) {
    var b = el('button', 'ligne-mene' + (classe ? ' ' + classe : '')), k = el('span', 'ligne-mene-nom', nom);
    b.type = 'button';
    if (sous) k.appendChild(el('small', null, sous));
    b.appendChild(k);
    if (valeur) b.appendChild(el('span', 'ligne-mene-val num', valeur));
    if (surClic) b.addEventListener('click', surClic);
    else b.disabled = true;   // rien au bout : la ligne se lit, sans « › »
    return b;
  }

  // 26/12/2026 (`ecrans-legers.md`) — LE RÉSUMÉ : où on en est (la courbe), la dernière séance, puis UNE liste de records. Le détail se déplie sous sa ligne.
  function rendreResumeExo(cible, vue) {
    var t = vue.teteRecords, objectifPose = vue.objectif && vue.objectif.vue;
    if (vue.courbe) rendreCourbeExo(cible, vue.courbe);
    if (vue.tonEchelle) rendreTonEchelle(cible, vue.tonEchelle, vue.surMarche);
    if (vue.leviers) rendreLeviersGardes(cible, vue.leviers);
    if (objectifPose) rendreCarteObjectif(cible, vue.objectif);
    var haut = el('div', 'carte-lignes');
    // La dernière séance porte la MEILLEURE SÉRIE du jour, comme Progression et la carte de séance ; elle mène à l'historique.
    if (vue.derniere) {
      haut.appendChild(ligneQuiMene('Dernière séance', jourDeLExo(vue.derniere.date, vue.annee), texteMeilleure(vue.derniere), function () { vue.surOnglet('historique'); }, 'exo-derniere'));
    }
    if (vue.objectif && !objectifPose) haut.appendChild(ligneQuiMene('Poser un objectif', null, null, vue.objectif.surPoser, 'objectif-changer'));
    if (haut.childNodes.length) cible.appendChild(haut);
    rendreRecordsExo(cible, vue);
    // ⚠️ L'AFFICHAGE LIT LA MESURE, PAS LE CODE D'ERREUR DU MOTEUR.
    var sansPalier = vue.suivieEnTenue === true ? null : phraseSansPalier(vue.mesure);   // le gainage et ses versions : le coach les suit (`THTenues`)
    if (sansPalier) cible.appendChild(el('p', 'exo-note', sansPalier));
    var bas = el('div', 'carte-lignes');
    if (t && t.travail) bas.appendChild(rapporteAuPoids(t));
    var calcul = commentCalcule(vue);
    if (calcul) bas.appendChild(calcul);
    if (bas.childNodes.length) cible.appendChild(bas);
  }

  // « Mes records » : au plus cinq lignes, du plus lourd au plus long (`Modele.recordsALaVue`) ; tout le reste derrière la dernière ligne. Une mesure
  // sans charge (durée, distance, reps au poids du corps) n'a qu'un record : sa meilleure série, nommée par `Modele.affichageDeMesure`.
  function rendreRecordsExo(cible, vue) {
    var t = vue.teteRecords, r = vue.record, table = vue.table || [], douze = vue.recordSurDouzeMois || vue.tableSurDouzeMois || (t && t.douzeMois);
    var titre = el('h3', 'exo-titre', 'Mes records');
    if (douze) titre.appendChild(el('span', 'section-sous', ' \u00b7 ' + SUR_DOUZE_MOIS));
    cible.appendChild(titre);
    var carte = el('div', 'carte-lignes exo-records'), vus = t ? M().recordsALaVue(table) : [];
    vus.forEach(function (l, i) {
      var li = el('div', 'exo-rec');
      li.appendChild(el('b', 'num', M().chargeFois(l.charge, l.reps)));
      li.appendChild(el('span', null, i ? '' : (l.charge < 0 ? 'le moins d\u2019aide' : 'le plus lourd')));
      li.appendChild(el('span', 'exo-rec-quand', jourDeLExo(l.date, vue.annee)));
      carte.appendChild(li);
    });
    if (!vus.length && texteMeilleure(r)) {   // un exercice jamais fait a un record vide (`{}`)
      var aff = M().affichageDeMesure(vue.mesure), li = el('div', 'exo-rec');
      li.appendChild(el('b', 'num', texteMeilleure(r)));
      li.appendChild(el('span', null, (r.libelle ? r.libelle : (aff ? aff.meilleure : 'Record')).toLowerCase()));
      li.appendChild(el('span', 'exo-rec-quand', r.date ? jourDeLExo(r.date, vue.annee) : ''));
      carte.appendChild(li);
    }
    // Rien à comparer (une seule séance, un exercice repris hier) : pas de ligne qui ne révélerait rien.
    var lignes = t ? (t.tableau || []).filter(function (l) { return l.valeurs[0]; }) : [];
    var compare = lignes.some(function (l) { return l.valeurs[1] || l.valeurs[2]; });
    if (compare || (aDesRepetitions(vue.mesure) && table.length > Math.max(1, vus.length))) {
      var d = ligneQuiSOuvre('exo-comparer', compare ? 'Comparer à il y a 6 mois et 1 an' : 'Rep par rep');
      if (compare) d.appendChild(tableauCompare(t, lignes));
      rendreTableReps(d, vue);
      carte.appendChild(d);
    }
    cible.appendChild(carte.childNodes.length ? carte : el('p', 'vide', 'Aucune série de travail enregistrée.'));
  }
  // « 22 déc. » cette année, « 4 nov. 2025 » avant.
  function jourDeLExo(iso, annee) {
    var d = iso ? new Date(iso) : null;
    return d && !isNaN(d.getTime()) ? M().jourMois(d, annee) : '';
  }

  // §7 quater.4 — l'historique, replié par mois.
  function rendreHistoriqueExo(cible, vue) {
    var liste = vue.historique || [];
    if (!liste.length) {
      cible.appendChild(el('p', 'vide', 'Aucune séance avec cet exercice.'));
      return;
    }
    // 206 — l'historique est replié PAR MOIS : le mois le plus récent est ouvert, les autres se déplient au toucher.
    var moisCourant = null, groupe = null, nbOuverts = 0, titreMois = null, nbDuMois = 0;
    var posterMois = function () { if (titreMois) titreMois.appendChild(el('span', 'exo-mois-n', ' \u00b7 ' + nbDuMois + ' séance' + (nbDuMois > 1 ? 's' : ''))); };
    liste.forEach(function (s) {
      var dm = s.debut ? new Date(s.debut) : null;
      var cle = dm && !isNaN(dm.getTime()) ? dm.getFullYear() + '-' + dm.getMonth() : '?';
      if (cle !== moisCourant) {
        posterMois();
        nbDuMois = 0;
        moisCourant = cle;
        groupe = el('details', 'exo-mois');
        if (!nbOuverts) groupe.open = true;
        nbOuverts++;
        titreMois = el('summary', 'exo-mois-t', dm && !isNaN(dm.getTime()) ? M().moisAnnee(dm) : 'Sans date');
        groupe.appendChild(titreMois);
        cible.appendChild(groupe);
      }
      nbDuMois++;
      // Une séance se lit en deux lignes : la date et sa routine, puis ses séries de travail. Le bouton ouvre la séance (chauffes et étiquettes y sont).
      var carte = el('button', 'exo-jour');
      carte.type = 'button';
      var tete = el('span', 'exo-jour-d', dateLongue(s.debut));
      tete.appendChild(el('em', null, ' \u00b7 ' + (s.titre || 'Séance')));
      carte.appendChild(tete);
      if (s.etiquette) carte.appendChild(el('span', 'exo-jour-note', s.etiquette));
      (s.blocs || []).forEach(function (b) {
        carte.appendChild(el('span', 'exo-jour-series num', M().seriesEnLigne(b.series)));
        b.exercices.forEach(function (x) { if (x.note) carte.appendChild(el('span', 'exo-jour-note', '\u00ab\u00a0' + x.note + '\u00a0\u00bb')); });
      });
      // Un record atteint ce jour-là porte SON nombre de reps : « record » nu ne dirait pas de quoi.
      if (s.record) carte.appendChild(el('span', 'exo-jour-rec', '\u25cf record à ' + M().repsTexte(s.record)));
      carte.addEventListener('click', function () { vue.surSeance(s.id); });

      // 115 (audit du 16/10, E3 ; décision d'Aurélien D8) — PAS DE « REPOS MOYEN ». `repos_s` n'est pas un
      // repos (le temps d'exécution y entre, une série de superset enchaînée y vaut 45 s) : enregistré, jamais
      // affiché (MODIFICATEURS §4), tant qu'il n'est pas un vrai repos. Seule la note de séance reste.
      if (s.note) carte.appendChild(el('span', 'exo-jour-note', s.note));
      groupe.appendChild(carte);
    });
    posterMois();

    // « Voir plus » : 20 séances d'abord, le reste sur demande. Absent quand il
    // n'y a rien de plus — un bouton qui ne révèle rien est un mensonge.
    if (vue.reste) {
      var plus = el('button', 'discret bloc-large',
        'Voir plus — ' + vue.reste + ' séance' + (vue.reste > 1 ? 's' : '') + ' avant');
      plus.type = 'button';
      plus.addEventListener('click', vue.surVoirPlus);
      cible.appendChild(plus);
    }
  }

  // 125 (ECRAN-SAISIE §7 quater.5, maquette « comment faire ») — L'ONGLET « COMMENT FAIRE ». Une fiche (Matériel,
  // Travaille, Aussi), puis les étapes numérotées. ⚠️ AUCUN TEXTE ÉCRIT ICI : les libellés arrivent faits
  // (`app.js` appelle `Profil.libelleEquipement` et `Semaine.libelleMuscle`), et chaque étape est une ligne de
  // `exercises.description`, MOT POUR MOT — l'écran ne fait que numéroter. Une ligne sans valeur ne s'affiche pas ;
  // une fiche sans ligne non plus (une mobilité n'a que son matériel).
  function rendreCommentExo(cible, vue) {
    var c = vue.comment || {};
    var fiche = el('div', 'exo-fiche exo-comment-fiche');
    [['Matériel', c.materiel], ['Travaille', c.travaille], ['Aussi', c.aussi]].forEach(function (l) {
      if (!l[1]) return;
      var li = el('div', 'exo-li');
      li.appendChild(el('span', 'exo-li-k', l[0]));
      li.appendChild(el('span', 'exo-li-v', l[1]));
      fiche.appendChild(li);
    });
    if (fiche.childNodes.length) cible.appendChild(fiche);
    var etapes = el('ol', 'etapes');
    var n = 0;
    String(c.description || '').split('\n').forEach(function (ligne) {
      if (!ligne.trim()) return;
      n++;
      var li = el('li', 'etape');
      li.appendChild(el('span', 'etape-n', String(n)));
      li.appendChild(el('span', 'etape-t', ligne));
      etapes.appendChild(li);
    });
    if (n) cible.appendChild(etapes);
    // 26/12/2026 — « Trop dur ? », « Bien fait ? » : sous les étapes, jamais dans la liste numérotée.
    (n && c.aides || []).forEach(function (a) {
      var p = el('p', 'etape-aide');
      p.appendChild(el('b', null, a.titre + ' '));
      p.appendChild(el('span', null, a.texte));
      cible.appendChild(p);
    });
    // X07 — UNE consigne de geste (la barre, le sol), sous les étapes, avec sa source dite en clair. Les mots arrivent faits.
    if (n && c.geste && c.geste.texte) {
      var g = el('div', 'etape-geste');
      g.appendChild(el('div', 'etape-geste-t', c.geste.texte));
      if (c.geste.source) g.appendChild(el('div', 'etape-geste-s', c.geste.source));
      cible.appendChild(g);
    }
    // 23/12/2026 — les lignes de sécurité du mouvement (`Modele.consigneDeSecurite`, les mêmes que la feuille avant la première série), avec leur source.
    if (c.securite) {
      var s = el('div', 'etape-geste etape-securite');
      c.securite.lignes.forEach(function (l) { s.appendChild(el('div', 'etape-geste-t', l)); });
      s.appendChild(el('div', 'etape-geste-s', c.securite.source));
      cible.appendChild(s);
    }
  }

  // 144-6 — la feuille « Comment faire » d'un exercice vu chez un ami : LE MÊME rendu que l'onglet (`rendreCommentExo`),
  // en lecture seule. Ni « Ton échelle » ni record : ce seraient les siens ou les tiens, et ce n'est ni l'un ni l'autre.
  // 25/12/2026 (fiche des machines) — la même feuille s'ouvre par-dessus la séance : la fiche de la machine d'abord (`vue.fiche`), puis le mouvement, puis « Place tes pieds ».
  function rendreFeuilleCommentFaire(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Comment faire', vue.nom, null);
    var corps = el('div', 'exo-comment-feuille');
    if (vue.fiche) corps.appendChild(corpsDeLaFiche(vue.fiche));
    if (vue.comment) rendreCommentExo(corps, { comment: vue.comment });
    if (vue.pieds) corps.appendChild(placeDesPieds(vue.pieds));
    cible.appendChild(corps);
    return cible;
  }

  // ── LA FICHE DES MACHINES (25/12/2026, delta `2026-12-25-fiche-des-machines.md`) ─────────────────────────────────────────────────────
  // Une seule place, sous le nom de l'exercice ; son contenu suit le moment (`THFichesMachines.etat`). Aucun mot écrit ici : ils arrivent faits.
  var choixDeCharge = {};   // slug → 'pile' | 'disques' : la façon de charger qu'on regarde (état d'écran, jamais écrit)
  function boutonDeFiche(classe, texte, surClic) {
    var b = el('button', classe, texte);
    b.type = 'button';
    b.addEventListener('click', surClic);
    return b;
  }
  // L'image du mouvement ; hors ligne et jamais vue, elle s'efface au lieu de laisser un cadre cassé.
  function imageDeFiche(classe, src) {
    var i = el('img', classe);
    i.alt = '';
    i.addEventListener('error', function () { i.hidden = true; });
    i.src = src;
    return i;
  }
  function etapeDeCharge(dd, f, e) {
    vider(dd);
    var choisi = e.choix.filter(function (c) { return c.cle === choixDeCharge[f.slug]; })[0] || e.choix[0];
    if (e.choix.length > 1) {
      var rang = el('div', 'fiche-charges');
      e.choix.forEach(function (c) {
        var b = boutonDeFiche('fiche-charge' + (c === choisi ? ' choisie' : ''), c.nom, function () { choixDeCharge[f.slug] = c.cle; etapeDeCharge(dd, f, e); });
        b.setAttribute('aria-pressed', c === choisi ? 'true' : 'false');
        rang.appendChild(b);
      });
      dd.appendChild(rang);
    }
    dd.appendChild(el('span', null, choisi.texte));
  }
  function corpsDeLaFiche(f) {
    var n = el('div', 'fiche-corps');
    if (f.image) n.appendChild(imageDeFiche('fiche-image', f.image));
    var dl = el('dl', 'fiche-etapes');
    f.etapes.forEach(function (e) {
      dl.appendChild(el('dt', null, e.titre));
      var dd = el('dd', null, e.texte || null);
      if (e.choix) etapeDeCharge(dd, f, e);
      dl.appendChild(dd);
    });
    n.appendChild(dl);
    if (f.aide) n.appendChild(el('p', 'fiche-aide', f.aide));
    return n;
  }
  function placeDesPieds(p) {
    var n = el('div', 'fiche-pieds');
    n.appendChild(el('h3', null, p.titre));
    var dl = el('dl', 'fiche-etapes');
    p.lignes.forEach(function (l) { dl.appendChild(el('dt', null, l.nom)); dl.appendChild(el('dd', null, l.texte)); });
    n.appendChild(dl);
    n.appendChild(el('p', 'fiche-aide', 'D\u2019o\u00f9 \u00e7a vient\u00a0: ' + p.source));
    return n;
  }
  // `m` : `{ marque, retour, surRetour, derniere }` ; les mots viennent d'`autre-machine.js`.
  function ligneAutreMachine(m) {
    var n = el('div', 'autre-machine'), l = el('div', 'autre-machine-l');
    l.appendChild(el('span', null, m.marque));
    l.appendChild(boutonDeFiche('autre-machine-retour', m.retour, m.surRetour));
    n.appendChild(l);
    if (m.derniere) n.appendChild(el('p', 'autre-machine-avant', m.derniere));
    return n;
  }
  function ficheSousLeNom(f) {
    var n = el('div', 'fiche-machine fiche-etat-' + f.etat);
    n.setAttribute('data-fiche', f.slug);
    if (f.etat === 'modele') {
      n.appendChild(el('p', 'fiche-question', f.choix.question));
      f.choix.modeles.forEach(function (m) {
        var b = boutonDeFiche('fiche-choix', null, function () { f.surModele(m.slug); });
        b.appendChild(imageDeFiche('fiche-vignette', m.image));
        var t = el('span', 'fiche-choix-t');
        t.appendChild(el('b', null, m.nom));
        t.appendChild(el('span', null, m.detail));
        b.appendChild(t);
        n.appendChild(b);
      });
      if (f.neVaPas) n.appendChild(boutonDeFiche('fiche-ne-va-pas', f.neVaPas.libelle, f.neVaPas.surClic));
      return n;
    }
    if (f.etat === 'ouverte') n.appendChild(corpsDeLaFiche(f));
    if (f.etat === 'reglage') {
      var r = boutonDeFiche('note-exo pleine note-sous-nom ta-note', null, f.surNoter);
      r.setAttribute('aria-label', f.mots.titre + '\u00a0: ' + f.reglage + '. Modifier');
      r.appendChild(el('span', 'ta-note-mot', f.mots.titre));
      r.appendChild(el('span', 'ta-note-texte', f.reglage));
      n.appendChild(r);
    }
    var gestes = el('div', 'fiche-gestes');
    if (f.etat === 'noter') gestes.appendChild(boutonDeFiche('discret', f.mots.invite, f.surNoter));
    if (f.surComment) gestes.appendChild(boutonDeFiche('discret', 'Comment faire', f.surComment));
    if (f.neVaPas) gestes.appendChild(boutonDeFiche('fiche-ne-va-pas', f.neVaPas.libelle, f.neVaPas.surClic));
    if (gestes.childNodes.length) n.appendChild(gestes);
    return n;
  }
  // « Ça ne va pas avec cet exercice » : les sorties. `vue` : { titre, nom, sorties: [{ nom, detail, surClic }] }.
  function rendreFeuilleNeVaPas(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, vue.nom);
    var menu = el('div', 'feuille-menu machine-prise');
    vue.sorties.forEach(function (s) { choixMachinePrise(menu, s.nom, s.detail, s.surClic); });
    cible.appendChild(menu);
  }
  // Ce que le coach met à la place, montré avant tout geste. `programme` : le texte de la case, ou `null` (l'exercice n'est dans aucune séance du programme). Rien de coché d'avance.
  function rendreFeuilleALaPlace(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.vers, 'À la place de ' + vue.nom + ', aujourd’hui.', vue.commentaire);
    var partout = false;
    if (vue.programme) {
      var liste = el('div', 'bilan-cases');
      liste.appendChild(caseACocher('Remplacer aussi dans ton programme', vue.programme, false, function (v) { partout = v; }));
      cible.appendChild(liste);
    }
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Un autre exercice', { surClic: vue.surAutre });
    cible.appendChild(menu);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Garder la machine', surClic: vue.surGarder, refus: true },
      { classe: 'pri', texte: 'Remplacer', surClic: function () { vue.surRemplacer(partout); } }
    ]);
  }
  // La feuille du réglage : un champ, vide = rien de noté.
  function rendreFeuilleReglage(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.mots.titre, vue.nom, vue.mots.aide);
    var valeur = vue.valeur || '';
    var champ = champTexte(vue.libelle, valeur, { max: vue.max }, function (v) { valeur = v; });
    cible.appendChild(champ);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Garder', { classe: 'principal', surClic: function () { vue.surGarder(valeur); } });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // 25/12/2026 — toute la page se dit dans les mots de l'exercice : 0 y est « Sans disque » sur une presse inclinée (`Modele.nomsDuZero`).
  function rendrePageExercice(cible, vue) { return M().avecNoms(M().nomsDuZero(vue.slug), function () { return pageExercice(cible, vue); }); }
  function pageExercice(cible, vue) {
    vider(cible);
    if (vue.seanceEnCours) cible.appendChild(bandeauExoSeance(vue));

    var tete = el('div', 'exo-tete' + (vue.surMenuPerso ? ' a-moi' : ''));
    tete.appendChild(el('h2', null, vue.nom));
    if (vue.surMenuPerso) {   // un exercice ajouté par la personne : le renommer, le corriger, le supprimer
      var pts = el('button', 'menu-pts menu-mon-exercice', '\u22ef');
      pts.type = 'button';
      pts.setAttribute('aria-label', 'Modifier mon exercice');
      pts.addEventListener('click', vue.surMenuPerso);
      tete.appendChild(pts);
    }
    // §7 quater — LA MÊME ÉTIQUETTE QU'EN SÉANCE, et pour la même raison : la
    // zone appartient à l'exercice, pas à la séance où on le croise.
    if (vue.etiquette) {
      var puce = puceZone(vue.etiquette, vue.zoneChoisie, vue.surZone);
      puce.classList.add('puce-seule');
      tete.appendChild(puce);
    } else if (vue.modeEntretien) {
      // §9.17 — « Entretien » : le coach se tait sur cet exercice, par choix.
      var pe = puceZone('Entretien', true, vue.surZone);
      pe.classList.add('puce-seule');
      tete.appendChild(pe);
    }
    if (vue.sousTitre) tete.appendChild(el('div', 'exo-meta num', vue.sousTitre));
    // 193-3 (D3) — les zones que les routines fixent à cet exercice, une ligne chacune.
    (vue.lignesDeRoutine || []).forEach(function (t) { tete.appendChild(el('div', 'exo-meta', t)); });
    // 15/12/2026 (v2_164) — « Ton matériel » : comment la charge se note ; un bouton ouvre la feuille qui la change.
    if (vue.materiel) {
      var lm = el('div', 'exo-meta exo-materiel');
      lm.appendChild(el('span', null, 'Charge notée\u00a0: ' + vue.materiel.resume));
      var bm = el('button', 'discret', 'Changer');
      bm.type = 'button';
      bm.addEventListener('click', vue.materiel.surChanger);
      lm.appendChild(bm);
      tete.appendChild(lm);
    }
    cible.appendChild(tete);

    cible.appendChild(sousOngletsExo(vue));

    if (vue.onglet === 'historique') rendreHistoriqueExo(cible, vue);
    else if (vue.onglet === 'comment' && vue.comment) {
      // 271 — LE MOUVEMENT, JUSTE AU-DESSUS DU TEXTE QUI DÉCRIT L'EXERCICE. Le rendu pose la place, rien de plus : app.js y
      // monte la vue 3D après la première peinture (`THMouvement`). Sans animation pour ce slug, aucun bloc.
      if (vue.vue3d) cible.appendChild(el('div', 'exo-mouvement'));
      rendreCommentExo(cible, vue);
    }
    else rendreResumeExo(cible, vue);
    return cible;
  }

  // ⚠️ UNE CONFIRMATION GÉNÉRIQUE, pour ce qui ne se rattrape pas. Celle des
  // blocs (`rendreFeuilleSupprimer`) parle d'exercices et compte des séries ;
  // celle-ci ne suppose rien de ce qu'elle efface.
  function rendreFeuilleConfirmer(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.titre);
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    [].concat(vue.aide || []).forEach(function (a) { cible.appendChild(el('p', 'feuille-aide', a)); });   // une liste : une ligne chacune
    var menu = el('div', 'feuille-menu');
    if (vue.avant) entreeMenu(menu, vue.avant.libelle, { surClic: vue.avant.surClic });   // ce qui se fait avant un geste sans retour
    entreeMenu(menu, vue.libelle || 'Confirmer',
      { classe: vue.danger ? 'danger' : vue.conseil ? 'principal' : '', surClic: vue.surConfirmer });
    // 84 — un libellé d'annulation au choix (« Pas maintenant ») ; défaut inchangé.
    entreeMenu(menu, vue.libelleAnnuler || 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // 207 — « Exporter mes données » : deux fichiers au choix, et une ligne d'état (rien n'est envoyé ailleurs).
  function rendreFeuilleExport(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Exporter mes données'));
    cible.appendChild(el('p', 'feuille-aide', vue.aide));
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, vue.libelleJson, { surClic: vue.surJson });
    entreeMenu(menu, vue.libelleCsv, { surClic: vue.surCsv });
    cible.appendChild(menu);
    if (vue.pourCoach) cible.appendChild(el('p', 'feuille-aide', vue.pourCoach));   // 23/12/2026 (Q59) : la phrase sous l'export, donnée par l'app
    if (vue.etat) {
      var etat = el('p', 'feuille-aide', vue.etat);
      etat.setAttribute('role', 'status');
      cible.appendChild(etat);
    }
    if (vue.pret) {
      var b = el('button', 'principal', vue.libelleEnregistrer);
      b.type = 'button';
      b.addEventListener('click', vue.surEnregistrer);
      cible.appendChild(b);
    }
    return cible;
  }

  // 17/12/2026 — « Widget d'accueil » : la feuille du Profil. `vue` : { aide, existe, lien (le lien, UNE fois, après sa création),
  // etat, libelleCreer, libelleChanger, libelleRetirer, libelleCopier, surCreer, surChanger, surRetirer, surCopier }. Aucune phrase
  // n'est écrite ici : l'app les donne. Le lien n'apparaît que pendant que la feuille reste ouverte ; rien ne le garde.
  function rendreFeuilleWidget(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Widget d\u2019accueil'));
    cible.appendChild(el('p', 'feuille-aide', vue.aide));
    if (vue.lien) {
      cible.appendChild(el('p', 'feuille-aide widget-lien', vue.lien));
    }
    // Un vrai lien, pas un bouton : Chrome n'ouvre une app que sur le toucher de la personne.
    if (vue.versAndroid) {
      var poser = el('a', 'principal widget-poser', vue.libelleAndroid);
      poser.href = vue.versAndroid;
      cible.appendChild(poser);
    }
    var menu = el('div', 'feuille-menu');
    if (vue.lien) entreeMenu(menu, vue.libelleCopier, { surClic: vue.surCopier });
    if (!vue.existe) entreeMenu(menu, vue.libelleCreer, { surClic: vue.surCreer });
    else {
      entreeMenu(menu, vue.libelleChanger, { surClic: vue.surChanger });
      entreeMenu(menu, vue.libelleRetirer, { surClic: vue.surRetirer });
    }
    cible.appendChild(menu);
    if (vue.etat) cible.appendChild(el('p', 'feuille-aide', vue.etat));
    return cible;
  }

  // 59-2 / déc. 113 — LA FENÊTRE DE SORTIE : des séances pas encore envoyées. Trois boutons empilés, pleine largeur,
  // 48 px au moins, en minuscules ; elle n'écrit aucune phrase : tout vient de `THQuitter.fenetreDeSortie`.
  // Le choix qui ne perd rien d'abord, « Rester », puis la perte isolée derrière un filet, avec sa ligne.
  function rendreFeuilleSortie(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t sortie-t', vue.titre));
    if (vue.aide) cible.appendChild(el('p', 'sortie-aide', vue.aide));
    (vue.aussi || []).forEach(function (t) { cible.appendChild(el('p', 'sortie-aide', t)); });
    if (vue.autreCompte) cible.appendChild(el('p', 'sortie-aide', vue.autreCompte));
    var actions = el('div', 'sortie-actions');
    var garder = el('button', 'principal sortie-garder', vue.garder);
    garder.type = 'button';
    garder.addEventListener('click', function () { vue.surGarder(); });
    actions.appendChild(garder);
    var rester = el('button', 'sortie-rester', vue.rester);
    rester.type = 'button';
    rester.addEventListener('click', function () { vue.surRester(); });
    actions.appendChild(rester);
    cible.appendChild(actions);
    var perte = el('div', 'sortie-perte');
    perte.appendChild(el('p', 'sortie-perte-t', vue.perte));
    var effacer = el('button', 'sortie-effacer', vue.effacer);
    effacer.type = 'button';
    effacer.addEventListener('click', function () { vue.surEffacer(); });
    perte.appendChild(effacer);
    cible.appendChild(perte);
    return cible;
  }

  // §9.18 (51-1) — LE CHOIX DE DURÉE (45 ou 60 min), avant la carte.
  function rendreFeuilleTemps(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'J’ai peu de temps');
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    if (vue.aide) cible.appendChild(el('p', 'feuille-aide', vue.aide));
    var menu = el('div', 'feuille-menu choix-temps');
    (vue.choix || []).forEach(function (c) { entreeMenu(menu, c.libelle, { surClic: c.surClic }); });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // §9.18 (51-1) — LA CARTE DU RACCOURCI. Elle n'écrit aucune phrase : tout
  // vient de `THMoteur.carteRaccourcir` (titre, lignes, phrase, boutons).
  function rendreCarteRaccourci(cible, vue) {
    vider(cible);
    var c = vue.carte || {};
    var carte = el('div', 'carte-raccourci' + (c.tient ? '' : ' au-plus-court'));
    carte.appendChild(el('div', 'feuille-t cr-titre', c.titre || ''));
    var liste = el('ul', 'cr-lignes');
    (c.lignes || []).forEach(function (l) { liste.appendChild(el('li', '', l)); });
    carte.appendChild(liste);
    if (c.phrase) carte.appendChild(el('p', 'feuille-aide cr-phrase', c.phrase));
    if (c.semaine) carte.appendChild(el('p', 'feuille-aide cr-semaine', c.semaine));
    cible.appendChild(carte);
    // 256 (D9) — deux vrais boutons de 44 px et plus (le texte nu était à 43 px) : « Raccourcir » est l'action principale (ambre),
    // « Garder la séance » le secondaire ; les classes `cr-oui` / `cr-non` restent celles des lecteurs.
    // 23/12/2026 (SEQ-4) — rien ne part (`c.rien`, écrit par le moteur) : un seul bouton, la séance telle quelle.
    piedFeuille(cible, c.rien ? [{ classe: 'pri cr-non', texte: c.non || 'Garder la séance', surClic: vue.surGarder }] : [
      { classe: 'sec cr-non', texte: c.non || 'Garder la séance', surClic: vue.surGarder },
      { classe: 'pri cr-oui', texte: c.oui || 'Raccourcir', surClic: vue.surRaccourcir }
    ]);
    return cible;
  }

  // 17/12/2026 (T02 Q8 A) — LA SEMAINE PLUS LÉGÈRE POSÉE À LA MAIN, dite sur l'accueil avec « Annuler ». `vue` : `null` (rien), ou `{ phrase, annuler,
  // surAnnuler }` (la phrase est celle du moteur). Le geste qui la pose est dans le « ⋯ » de la carte du jour (27/12/2026).
  function rendreDechargeAMain(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return cible;
    var bande = el('div', 'decharge-main-bande');
    bande.appendChild(el('span', 'decharge-main-phrase', vue.phrase));
    var an = el('button', 'discret decharge-main-annuler', vue.annuler);
    an.type = 'button';
    an.setAttribute('data-choix', 'annuler-decharge');
    an.addEventListener('click', function () { if (vue.surAnnuler) vue.surAnnuler(); });
    bande.appendChild(an);
    cible.appendChild(bande);
    return cible;
  }
  // La feuille de confirmation : le titre, ce que la semaine change, deux boutons. `vue` : `{ titre, phrase, garder, decharger, surGarder, surDecharger }`.
  function rendreFeuilleDecharge(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'feuille-aide', vue.phrase));
    piedFeuille(cible, [
      { classe: 'sec', texte: vue.garder, surClic: vue.surGarder },
      { classe: 'pri', texte: vue.decharger, surClic: vue.surDecharger }
    ]);
    return cible;
  }

  // Indicateur discret : il dit d'où viennent les données, il n'alarme pas et
  // ne bloque rien. Une app qui refuse de s'ouvrir faute de synchronisation est
  // pire que le problème qu'elle résout.
  // Déc. 116 — LA CARTE « OUVERT DANS UNE AUTRE FENÊTRE ». Posée sous l'en-tête, elle ne bloque pas la lecture : elle dit ce
  // qu'on peut faire ici, et un seul bouton (ambre, 48 px) prend la main. `vue` : { seance, bouton, occupe, surUtiliser }.
  // Sans `bouton` (pas de navigator.locks : rien ne garantit la prise de main), la carte n'a que ses phrases.
  function rendreCarteLecture(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return;
    var tete = el('div', 'cl-ligne');
    tete.appendChild(el('span', 'cl-icone', '\u29C9'));
    tete.setAttribute('aria-hidden', 'false');
    var textes = el('div', 'cl-textes');
    textes.appendChild(el('div', 'cl-titre', 'Ouvert dans une autre fenêtre'));
    textes.appendChild(el('div', 'cl-texte', 'Ici, tu peux lire, pas modifier.'));
    if (vue.seance) textes.appendChild(el('div', 'cl-texte', 'Ta séance en cours est dans l\u2019autre fenêtre.'));
    tete.appendChild(textes);
    cible.appendChild(tete);
    if (vue.bouton) {
      var b = el('button', 'principal cl-bouton', vue.occupe ? 'Un instant…' : 'Utiliser ici');
      b.type = 'button';
      b.id = 'carte-lecture-bouton';
      if (vue.occupe) b.disabled = true;
      else b.addEventListener('click', function () { if (vue.surUtiliser) vue.surUtiliser(); });
      cible.appendChild(b);
    }
  }

  function rendreEtat(cible, etat) {
    if (!cible) return;
    vider(cible);
    if (!etat || !etat.libelle) return;
    cible.className = 'etat-sync ' + (etat.code || '');
    cible.appendChild(el('span', 'etat-pastille', ''));
    cible.appendChild(el('span', null, etat.libelle));
  }


  // ── Vue hebdomadaire ────────────────────────────────────────────────────


  // « 7 – 13 sept. 2026 », ou « 31 août – 6 sept. 2026 » à cheval sur deux mois.
  function libelleSemaine(lundi, dimanche) {
    if (!lundi || !dimanche) return '';
    var memeMois = lundi.getMonth() === dimanche.getMonth() && lundi.getFullYear() === dimanche.getFullYear();
    var g = memeMois ? M().quantieme(lundi.getDate()) : M().jourDit(lundi);
    return g + ' – ' + M().jourDit(dimanche, { annee: true });
  }

  // Bilan : le compte brut, puis le volume par muscle. Strictement descriptif —
  // aucun seuil, aucune couleur d'alarme, aucun verdict. La règle de volume
  // exige trois semaines actives et deux fenêtres de persistance : rien ne peut
  // être conclu d'une semaine isolée, donc rien n'est conclu.
  // ── La barre de semaine, identique dans les deux onglets ────────────────
  //
  // Construite en JS plutôt que dupliquée dans le balisage : une seule
  // définition, deux emplacements, et la semaine affichée se conserve en
  // passant d'un onglet à l'autre.
  function rendreBarreSemaine(cible, vue) {
    if (!cible) return;
    vider(cible);
    var barre = el('div', 'barre-sem');

    var prec = el('button', 'barre-fl', '\u2039');
    prec.type = 'button'; prec.setAttribute('aria-label', 'Semaine précédente');
    prec.addEventListener('click', vue.surPrecedente);
    barre.appendChild(prec);

    var milieu = el('button', 'barre-milieu');
    milieu.type = 'button';
    milieu.setAttribute('aria-label', 'Choisir une semaine');
    var date = el('span', 'barre-date', vue.libelle);
    date.appendChild(el('span', 'barre-chevron', '\u2304'));
    milieu.appendChild(date);
    if (vue.sousTitre) milieu.appendChild(el('span', 'barre-totaux', vue.sousTitre));
    milieu.addEventListener('click', vue.surDate);
    barre.appendChild(milieu);

    var suiv = el('button', 'barre-fl', '\u203a');
    suiv.type = 'button'; suiv.setAttribute('aria-label', 'Semaine suivante');
    suiv.addEventListener('click', vue.surSuivante);
    barre.appendChild(suiv);

    cible.appendChild(barre);

    // « Cette semaine » APPARAÎT dès qu'on a quitté la semaine courante, et
    // disparaît quand on y est. Il vivait dans le pied du calendrier depuis le
    // chantier 13 : mauvaise décision, vérifiée à l'usage — dès qu'on recule de
    // deux ou trois semaines on veut revenir, et ouvrir le calendrier pour ça
    // est un détour. Il reste AUSSI dans le pied du calendrier ; les deux ne se
    // gênent pas.
    //
    // Absent sur la semaine courante plutôt que grisé : un bouton qui ne fait
    // rien est un bouton de trop, et sa disparition dit à elle seule « tu y es ».
    if (vue.surCetteSemaine) {
      var retour = el('button', 'barre-retour', 'Cette semaine');
      retour.type = 'button';
      retour.addEventListener('click', vue.surCetteSemaine);
      cible.appendChild(retour);
    }
  }

  // ── La carte résumé de la semaine (Séances) ─────────────────────────────
  //
  // Passe visuelle « Ta semaine » (13/12/2026, maquette validée par Aurélien) : elle remplace la ligne de rappel des six zones. La
  // silhouette de la semaine (le dessin des muscles, de face) et quatre chiffres : les séries de travail, le volume, la durée, les
  // records (le violet des records, seulement s'il y en a). Dessous, les trois zones les plus travaillées. Un toucher ouvre le volume
  // par muscle. L'écran LIT (`faits.semaineDe` + `faits.resumeDeLaSemaine`), ne calcule rien ; aucune semaine vide, aucun jour vide.
  function rendreResumeSemaine(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (!vue) return;   // semaine sans séance : rien à résumer
    var S = racine.THSilhouettes;
    var carte = el('button', 'resume-sem');
    carte.type = 'button';
    carte.setAttribute('aria-label', 'Voir la répartition par muscle');
    var lecture = S && vue.muscles ? S.lire(vue.muscles, vue.libelles || {}) : null;
    if (lecture) {
      var sexe = S.sexeValide(vue.sexe), v = S.VUES[sexe + '_avant'];
      var corps = el('span', 'resume-bh');
      corps.setAttribute('aria-hidden', 'true');
      var dessin = svg('svg', 'bh', { viewBox: v.vb, focusable: 'false' });
      dessin.appendChild(svg('path', 'bh-o', { d: v.o }));
      dessin.appendChild(svg('path', 'bh-n', { d: v.n }));
      lecture.parties.forEach(function (p) {
        if (v.r[p.cle]) dessin.appendChild(svg('path', 'bh-m', { d: v.r[p.cle], fill: p.teinte }));
      });
      corps.appendChild(dessin);
      carte.appendChild(corps);
    }
    var grille = el('span', 'resume-chiffres');
    function chiffre(valeur, libelle, record) {
      var c = el('span', 'resume-c' + (record ? ' record' : ''));
      c.appendChild(el('span', 'resume-v', valeur));
      c.appendChild(el('span', 'resume-l', libelle));
      grille.appendChild(c);
    }
    chiffre(nombreFr(vue.series), 'série' + (vue.series > 1 ? 's' : '') + ' de travail');
    if (vue.volume) chiffre(vue.volume, 'volume');
    if (vue.records) chiffre(nombreFr(vue.records), 'record' + (vue.records > 1 ? 's' : ''), true);
    carte.appendChild(grille);
    var tete = (vue.zones || []).filter(function (z) { return z.series > 0; }).slice(0, 3);
    if (tete.length) {
      var top = el('span', 'resume-top', 'Séries par muscle\u00a0: ');
      tete.forEach(function (z, i) {
        if (i) top.appendChild(doc.createTextNode(' \u00b7 '));
        top.appendChild(el('b', null, z.libelle.toLowerCase() + ' ' + nombreFr(z.series)));
      });
      top.appendChild(el('span', 'rappel-fl', ' \u203a'));
      carte.appendChild(top);
    }
    carte.addEventListener('click', vue.surChoix);
    cible.appendChild(carte);
  }

  // ── Le relevé par zones (Progression) ───────────────────────────────────
  //
  // Trois niveaux, UN SEUL cran d'indentation : la zone déplie ses muscles en
  // place, le muscle ouvre une fenêtre. Trois indentations écrasent les noms à
  // 360 px — c'est l'erreur des trois premières tentatives.
  function rendreReleveZones(cible, zones, ouverte, surZone, surMuscle, vide) {
    if (!cible) return;
    vider(cible);
    if (!zones || !zones.length) {
      // `vide` : la phrase de la semaine affichée (`Modele.phraseDeSemaineVide`) — « cette semaine » seulement si elle contient aujourd'hui.
      cible.appendChild(el('p', 'semaine-vide', vide || 'Aucune séance.'));
      return;
    }
    var releve = el('div', 'releve');
    zones.forEach(function (z) {
      var estOuverte = z.zone === ouverte;
      var bloc = el('div', 'zone' + (estOuverte ? ' ouvert' : '') + (z.horsTable ? ' hors-table' : ''));

      var tete = el('button', 'zone-tete');
      tete.type = 'button';
      tete.appendChild(el('span', 'zone-nom', z.libelle));
      tete.appendChild(el('span', 'zone-valeur', nombreFr(z.series)));
      if (z.muscles.length) {
        tete.setAttribute('aria-expanded', estOuverte ? 'true' : 'false');
        tete.appendChild(el('span', 'zone-chevron', '\u203a'));
        tete.addEventListener('click', function () { surZone(z.zone); });
      } else tete.disabled = true;   // un groupe à 0 se voit, il n'a rien à ouvrir
      bloc.appendChild(tete);

      if (estOuverte) {
        var liste = el('div', 'zone-muscles');
        z.muscles.forEach(function (m) {
          var mu = el('button', 'muscle-ligne');
          mu.type = 'button';
          mu.appendChild(el('span', 'muscle-nom', m.libelle));
          mu.appendChild(el('span', 'muscle-pointille'));
          mu.appendChild(el('span', 'muscle-valeur', nombreFr(m.series)));
          mu.appendChild(el('span', 'muscle-fl', '\u203a'));
          mu.addEventListener('click', function () { surMuscle(m); });
          liste.appendChild(mu);
        });
        bloc.appendChild(liste);
      }
      releve.appendChild(bloc);
    });
    cible.appendChild(releve);
  }

  // ── La fenêtre d'un muscle ──────────────────────────────────────────────
  //
  // Elle répond à « d'où vient ce 11,5 » : chaque exercice porte son apport, le
  // jour, et le nombre de séries RÉELLES. C'est là que se lit l'écart entre
  // 5 séries et 2,5 points. La ligne dit la classe (« muscle secondaire »,
  // « muscle stabilisateur ») ; la note l'explique UNE fois, en bas, et ne nomme
  // que les classes présentes (65, ECRAN-SAISIE §7 bis).
  function rendreFenetreMuscle(cible, muscle, zone, apports, bornes) {
    if (!cible) return;
    vider(cible);
    var haut = el('div', 'fen-haut');
    var quoi = el('span', 'fen-quoi', muscle.libelle);
    var situe = zone ? zone + ' \u00b7 ' : '';
    quoi.appendChild(el('span', 'fen-zone', situe + libelleSemaine(bornes.lundi, bornes.dimanche)));
    haut.appendChild(quoi);
    var combien = el('span', 'fen-combien', nombreFr(muscle.series));
    combien.appendChild(el('em', null, M().pluriel(muscle.series, 'série')));
    haut.appendChild(combien);
    cible.appendChild(haut);

    var secondaire = false, stabilisateur = false, aMoitie = false;
    apports.forEach(function (a) {
      if (a.aMoitie) aMoitie = true;
      if (a.secondaire) secondaire = true;
      if (a.stabilisateur) stabilisateur = true;
      var ligne = el('div', 'fen-exo');
      var nom = el('span', 'fen-nom', a.nom);
      var ou = a.jour ? M().JOURS_COURTS[M().rangDansLaSemaine(a.jour)] + ' ' + M().quantieme(a.jour.getDate()) + ' \u00b7 ' : '';
      nom.appendChild(el('em', null, ou + a.seriesReelles + ' série' +
        (a.seriesReelles > 1 ? 's' : '') +
        (a.secondaire ? ', muscle secondaire' : a.stabilisateur ? ', muscle stabilisateur' : a.aMoitie ? ', compté à moitié' : '')));
      ligne.appendChild(nom);
      ligne.appendChild(el('span', 'fen-valeur', nombreFr(a.apport)));
      cible.appendChild(ligne);
    });

    var note = secondaire && stabilisateur
      ? 'Un muscle secondaire compte pour un demi-point par série, un stabilisateur pour un quart.'
      : secondaire ? 'Un muscle secondaire compte pour un demi-point par série.'
      : stabilisateur ? 'Un muscle stabilisateur compte pour un quart de point par série.' : null;
    if (note) cible.appendChild(el('p', 'fen-note', note));
    if (aMoitie) cible.appendChild(el('p', 'fen-note', 'Un exercice compte entier pour deux muscles au plus, et à moitié pour les autres.'));
  }

  // ── Le calendrier ───────────────────────────────────────────────────────
  //
  // Ce sont les LIGNES qui se sélectionnent. Chaque jour d'une ligne, y compris
  // ceux du mois voisin, choisit la même semaine — et garde ses points.
  function rendreCalendrier(cible, grille, lundiChoisi, surSemaine) {
    if (!cible) return;
    vider(cible);
    M().INITIALES_JOURS.forEach(function (d) {
      cible.appendChild(el('span', 'cal-entete', d));
    });
    var courant = lundiChoisi ? lundiChoisi.getTime() : null;
    grille.lignes.forEach(function (ligne) {
      var choisie = courant !== null && ligne.lundi.getTime() === courant;
      ligne.jours.forEach(function (j) {
        var cel = el('button', 'cal-jour' + (j.horsMois ? ' hors' : '') + (choisie ? ' choisie' : ''));
        cel.type = 'button';
        cel.appendChild(el('span', 'cal-num', String(j.jour)));
        var pts = el('span', 'cal-points');
        for (var i = 0; i < j.points; i++) pts.appendChild(el('i', null, ''));
        cel.appendChild(pts);
        cel.addEventListener('click', function () { surSemaine(ligne.lundi); });
        cible.appendChild(cel);
      });
    });
  }


  // Les sept jours, vides compris. Un jour sans séance s'affiche et ne se juge
  // pas : le système ne commente jamais l'assiduité (CADRAGE-V2 §3.1 bis).
  // Les trois premiers exercices d'une séance. Le premier en clair, les deux
  // suivants en gris : un seul pivot par carte. UNE LIGNE PAR NOM, pas une
  // grille : tant que le palier n'est pas porté, la colonne de droite est vide
  // et une grille à deux colonnes y ferait passer un nom sur deux.
  // La colonne de droite : « nom | meilleure série ». Revenue au chantier 17,
  // corrigée au 18 — elle portait le palier, qui est la grandeur du moteur et
  // pas celle du journal (§7 bis.5).
  // Elle était vide au chantier 13 faute de palier, et la spec demandait alors
  // une liste d'une colonne — une grille à moitié vide fait passer un nom sur
  // deux. Maintenant que la colonne porte quelque chose, la grille reprend.
  //
  // Un exercice sans palier reconnaissable n'affiche QUE son nom. Le nom prend
  // alors toute la largeur : pas de tiret, pas de « — », rien qui ressemble à
  // une valeur manquante. Point de rupture connu à 360 px : les noms longs du
  // catalogue se tronquent, c'est assumé (§7 bis.5).
  function rendreApercu(carte, apercu) {
    if (!apercu || !apercu.tete.length) return;
    var liste = el('div', 'seance-apercu');
    apercu.tete.forEach(function (e, i) {
      var ligne = el('div', 'apercu-exo' + (i === 0 ? ' pivot' : ''));
      ligne.appendChild(el('span', 'apercu-nom', e.nom));
      if (e.charge !== null && e.charge !== undefined) {
        var val = el('span', 'apercu-val', nombreFr(e.charge));
        if (e.reps !== null && e.reps !== undefined) {
          val.appendChild(el('em', null, '\u00d7 ' + e.reps));
        }
        ligne.appendChild(val);
      } else if (e.valeur) {
        // Les mesures sans charge portent leur propre grandeur — « 12 »,
        // « 50 s », « 2 h 10 · 8,4 km ». Le modèle a déjà formaté : la vue
        // n'a rien à convertir.
        var autre = el('span', 'apercu-val', e.valeur);
        if (e.complement) autre.appendChild(el('em', null, ' ' + e.complement));
        ligne.appendChild(autre);
      }
      liste.appendChild(ligne);
    });
    carte.appendChild(liste);
  }

  // L'onglet actif reflète la vue courante — une seule source, la route.
  function rendreOnglets(barre, vue) {
    if (!barre) return;
    var boutons = barre.querySelectorAll('.onglet');
    for (var i = 0; i < boutons.length; i++) {
      var actif = boutons[i].getAttribute('data-vue') === vue;
      boutons[i].className = 'onglet' + (actif ? ' actif' : '');
      boutons[i].setAttribute('aria-current', actif ? 'page' : 'false');
    }
  }

  // Avant la toute première séance : une ligne qui ouvre l'import, à la place de la phrase d'une semaine vide.
  function rendreLigneDImport(cible, libelle, surChoix) {
    vider(cible);
    var b = el('button', 'ligne-import');
    b.type = 'button';
    b.appendChild(el('span', '', libelle));
    b.appendChild(el('span', 'p-fl', '\u203A'));
    b.addEventListener('click', surChoix);
    cible.appendChild(b);
  }

  // ⚠️ `surMenu` EST FACULTATIF : sans lui, la carte reste exactement ce qu'elle
  // était. C'est ce qui permet d'ajouter le menu sans toucher aux appelants qui
  // n'en veulent pas.
  function rendreJours(cible, jours, resumeDe, surChoix, surMenu, vide) {
    vider(cible);

    // Une semaine entièrement vide dit qu'elle est vide, plutôt que de rendre
    // un écran nu : sinon on ne distingue pas « je ne me suis pas entraîné »
    // de « l'app a échoué ». Un constat, rien d'autre — le système ne commente
    // jamais l'assiduité (CADRAGE-V2 §3.1 bis).
    if (!jours.length) {
      cible.appendChild(el('p', 'semaine-vide', vide || 'Aucune séance.'));
      return;
    }

    // PR 3 (20/12/2026, maquette J) — UNE LIGNE par séance : « nom · date courte · durée · records en pastille », puis, en sous-texte, la ligne
    // « N exercices · N séries de travail » (le nombre que dit aussi la carte résumé) et DEUX exercices au plus. L'en-tête de jour n'existe plus :
    // la date est sur la ligne. Une sortie garde sa carte évidée (durée et distance), une séance incomplète dit qu'elle l'est.
    jours.forEach(function (j) {
      var bloc = el('div', 'jour');
      var dateCourte = M().jourMois(j.date);

      j.seances.forEach(function (s) {
        var r = resumeDe(s);
        var carte = el('button', 'seance' + (r.estSortie ? ' sortie' : '') +
          (r.incomplet ? ' incomplete' : ''));
        carte.type = 'button';
        var haut = el('div', 'seance-haut');
        haut.appendChild(el('span', 'seance-titre', r.titre));
        if (dateCourte) haut.appendChild(el('span', 'seance-date', dateCourte));
        // La durée de la séance et ses records (le violet des records), lus de `faits.resumeDeLaSemaine`.
        if (!r.incomplet && !r.estSortie && typeof r.duree_min === 'number') haut.appendChild(el('span', 'seance-duree', M().dureeEnMinutes(r.duree_min)));
        if (!r.incomplet && r.records) haut.appendChild(el('span', 'seance-records', nombreFr(r.records) + ' record' + (r.records > 1 ? 's' : '')));
        carte.appendChild(haut);
        // `de travail` — le qualificatif de `metaDeSeance`, la fonction unique de la ligne d'une séance (133).
        var meta = r.incomplet ? 'séries pas encore reçues' : metaDeSeance(r);
        if (meta) carte.appendChild(el('div', 'seance-meta', meta));
        // Une sortie garde sa carte évidée : durée et distance, pas d'aperçu.
        if (!r.estSortie) rendreApercu(carte, r.apercu);
        carte.addEventListener('click', function () { surChoix(r.id); });

        // §7 octies — LE MENU SUR LA CARTE. Supprimer une séance demandait de
        // l'ouvrir : un détour pour un geste courant. Les trois gestes datent du
        // chantier 29 — c'est un point d'entrée, pas une fonction de plus.
        //
        // ⚠️ LE « ⋯ » EST À CÔTÉ DE LA CARTE, PAS DEDANS. La carte EST un
        // bouton : en imbriquer un second donnerait un balisage invalide, et le
        // tap ouvrirait la séance en même temps que le menu. Une sortie n'en a
        // pas — elle ne se refait pas et ne se modifie pas ici.
        if (!surMenu || r.estSortie || r.incomplet) { bloc.appendChild(carte); return; }
        var enveloppe = el('div', 'seance-enveloppe');
        enveloppe.appendChild(carte);
        enveloppe.appendChild(menuTroisPoints('Actions sur ' + (r.titre || 'la séance'),
          function () { surMenu(r.id); }));
        bloc.appendChild(enveloppe);
      });
      cible.appendChild(bloc);
    });
  }


  // ── Progression : le sommaire (ECRAN-SAISIE §7 bis.14) ──────────────────
  //
  // Des blocs empilés, chacun donnant sa réponse en deux lignes, chacun
  // s'ouvrant sur une vue complète. PAS une barre de sous-onglets : elle
  // coûterait un rang permanent et supposerait des sections de même nature —
  // or le volume et le poids se lisent d'un coup d'œil, l'entrée par exercice
  // est un parcours.
  //
  // L'écran doit être utile SANS RIEN TOUCHER : chaque bloc porte déjà sa
  // réponse, l'ouvrir n'est qu'un approfondissement.
  //
  // La barre de semaine n'est pas ici : le volume est hebdomadaire, le poids ne
  // l'est pas. Elle vit dans la vue Volume.
  function coquilleBloc(quoi, quand, inerte) {
    var bloc = el(inerte ? 'div' : 'button', 'bloc-som' + (inerte ? ' inerte' : ''));
    if (!inerte) bloc.type = 'button';
    var haut = el('div', 'bloc-haut');
    haut.appendChild(el('span', 'bloc-quoi', quoi));
    if (quand) haut.appendChild(el('span', 'bloc-quand', quand));
    // La chevron dit « ça s'ouvre ». Un bloc inerte n'en porte pas : une
    // affordance sans destination est un mensonge d'interface.
    if (!inerte) haut.appendChild(el('span', 'bloc-fl', '\u203a'));
    bloc.appendChild(haut);
    return bloc;
  }

  // 173 (« Vivant ») — des nombres en barres horizontales `--donnees` : largeur proportionnelle au plus grand, le nombre à droite. Lu par « Volume par
  // muscle » et par « Tes médailles ». `lignes` : `[{ libelle, n }]`.
  function barresDuBloc(lignes) {
    var grille = el('div', 'bloc-zones');
    var plusGrand = Math.max.apply(null, lignes.map(function (z) { return Number(z.n) || 0; }).concat([0]));
    lignes.forEach(function (z) {
      var item = el('span', 'bloc-zone');
      item.appendChild(el('span', 'bz-nom', z.libelle));
      item.appendChild(doc.createTextNode(' '));
      var piste = el('i', 'bz-piste');
      var barre = el('i', 'bz-barre');
      barre.style.width = (plusGrand > 0 ? Math.round((Number(z.n) || 0) / plusGrand * 100) : 0) + '%';
      piste.appendChild(barre);
      item.appendChild(piste);
      item.appendChild(el('b', null, grand(z.n)));
      grille.appendChild(item);
    });
    return grille;
  }
  // 26/12/2026 (`ecrans-legers.md`) — une ligne chacun, qui mène à son écran ; le détail (les groupes, les pesées) est là-bas.
  function ligneVolume(v) { return ligneQuiMene('Volume par muscle', v.dit, null, v.surChoix, 'som-volume'); }

  // Strictement descriptif : pas d'objectif, pas de poids cible, aucune couleur, que le chiffre monte ou qu'il descende. « Peser » est un second
  // bouton, à côté de la ligne et jamais dedans.
  function lignePoids(v) {
    var r = v.resume, rang = el('div', 'som-poids');
    rang.appendChild(ligneQuiMene('Poids de corps',
      !r ? 'Aucune pesée enregistrée.' : r.variation
        ? (r.variation.valeur === 0 ? 'Poids stable' : M().kgTexte(r.variation.valeur, { plus: true })) + ' depuis le ' + jour(r.variation.depuis, r.date.getFullYear()) : 'le ' + jour(r.date),
      r ? M().kgTexte(r.poids) : null, v.surChoix));
    if (v.surPeser) {
      var pe = el('button', 'som-peser', 'Peser');
      pe.type = 'button';
      pe.addEventListener('click', function () { v.surPeser(); });
      rang.appendChild(pe);
    }
    return rang;
  }

  // Bloc INERTE : il donne sa réponse — les trois derniers exercices pratiqués
  // — et dit que la vue arrive. Il ne s'ouvre pas, donc il n'a ni chevron ni
  // réaction au toucher.
  // ⚠️ LES LIGNES MÈNENT À LA PAGE D'EXERCICE (§7 quater). C'est la troisième
  // porte vers UNE seule page — les deux autres sont le détail d'une séance et
  // le menu de bloc en séance. « La vue par exercice arrive » a disparu : elle
  // est arrivée.
  function blocExercices(v) {
    // 206 — « TES EXERCICES », en tête de Progression : les exercices les plus faits, chacun avec sa mini-courbe (la moyenne
    // glissante, la même que sur la page d'exercice) et « 141 → 152 kg ». L'écran dessine ce qu'il reçoit (THCourbe.mini).
    var bloc = coquilleBloc('Mes exercices', '', true);
    bloc.classList.add('bloc-courbes');
    if (v.legende && (v.lignes || []).length) bloc.appendChild(el('div', 'bloc-legende', v.legende));
    if (v.vide && !(v.lignes || []).length) bloc.appendChild(el('div', 'bloc-rien', v.vide));   // 23/12/2026 (L27) : une carte sans ligne le dit
    (v.lignes || []).forEach(function (l) {
      var cliquable = !!(v.surExercice && l.slug);
      var ligne = el(cliquable ? 'button' : 'div', 'bloc-exo');
      if (cliquable) {
        ligne.type = 'button';
        ligne.addEventListener('click', function () { v.surExercice(l.slug); });
      }
      var txt = el('span', 'bloc-exo-txt');
      txt.appendChild(el('span', 'bloc-exo-nom', l.nom));
      txt.appendChild(el('span', 'bloc-exo-val', l.mesure));
      ligne.appendChild(txt);
      if (l.mini && l.mini.trait.length > 1) {
        var d = svg('svg', 'bloc-exo-mini', {
          viewBox: '0 0 ' + l.mini.largeur + ' ' + l.mini.hauteur, width: l.mini.largeur, height: l.mini.hauteur,
          role: 'img', 'aria-label': l.nom + ', ' + l.mesure
        });
        d.appendChild(svg('polyline', 'courbe-trait', { points: listePoints(l.mini.trait) }));
        d.appendChild(svg('circle', l.mini.dernier.record ? 'courbe-pt record' : 'courbe-pt',
          { cx: l.mini.dernier.x, cy: l.mini.dernier.y, r: 3 }));
        ligne.appendChild(d);
      }
      bloc.appendChild(ligne);
    });
    // 173 — « Tous les exercices » : la même destination que la porte du Profil (qui reste).
    if (v.surTous) {
      var tous = el('button', 'bloc-tous', 'Tous mes exercices \u203a');
      tous.type = 'button';
      tous.addEventListener('click', function () { v.surTous(); });
      bloc.appendChild(tous);
    }
    return bloc;
  }

  // 13/12/2026 (« Blocs terminés », MOTEUR §9.55) — « Blocs terminés — Hypertrophie, du 2 nov. au 6 déc. » : une ligne qui déplie les cartes, du plus récent
  // au plus ancien. LECTURE SEULE : aucun geste (ni Commencer, ni Ajuster, ni Arrêter), rien n'est écrit ; chaque carte dit ce que le moteur a écrit.
  var RECORDS_MONTRES_DU_BLOC = 3;
  // Le bilan d'un bloc, écrit une fois pour la carte de fin de bloc et pour « Blocs terminés » : l'en-tête, une rangée par exercice (le nom, puis
  // sa première et sa dernière charge de travail), et « Charges tenues sur 3 semaines. » quand rien n'a changé (Q66, 23/12/2026).
  // `surPriorite` : sous la barre qui n'a pas monté depuis plusieurs phases (`k.priorite`), le lien vers « Ma priorité ».
  function poserLeBilanDuBloc(c, k, premiere, surPriorite) {
    if (!k.lignes.length) return;
    c.appendChild(el('p', 'cfb-entete', k.entete));
    var l = el('div', 'cfb-bilan');
    // `premiere` : la ligne que l'image vient de dire, en tête et en gras.
    (premiere ? [premiere].concat(k.lignes.filter(function (x) { return x !== premiere; })) : k.lignes).forEach(function (x) {
      var rg = el('div', 'cfb-ligne' + (x === premiere ? ' cfb-premiere' : ''));
      rg.appendChild(el('span', 'cfb-nom', x.nom));
      var valeur = el('span', 'cfb-valeur num', x.valeur);
      if (x.avant) valeur.appendChild(el('span', 'cfb-avant', x.avant));   // 25/12/2026 — un bloc fait en montée se compare au bloc d'avant
      rg.appendChild(valeur);
      if (surPriorite && k.priorite && k.lignes[k.priorite.ligne] === x) {
        var lien = el('button', 'coach-lien cfb-priorite', 'En faire ma priorité\u00a0›');
        lien.type = 'button';
        lien.addEventListener('click', function () { surPriorite(k.priorite.slug); });
        rg.appendChild(lien);
      }
      l.appendChild(rg);
    });
    c.appendChild(l);
    if (k.tenues) c.appendChild(el('p', 'cfb-paris cfb-tenues', k.tenues));
  }
  function carteDeBlocTermine(k) {
    var c = el('div', 'carte-fin-bloc carte-bloc-lu');
    c.appendChild(el('p', 'cfb-titre', k.titre));
    poserLeBilanDuBloc(c, k);
    if (k.paris) c.appendChild(el('p', 'cfb-paris', k.paris));
    if (k.pari) c.appendChild(el('p', 'cfb-paris', k.pari));
    var m = k.medailles;
    c.appendChild(el('p', 'cfb-entete', 'Records du bloc'));
    if (!m || !m.total) {
      c.appendChild(el('p', 'cfb-paris', 'Aucun record pendant ce bloc.'));
      return c;
    }
    c.appendChild(el('p', 'cfb-paris', pluriel(m.total, 'médaille') + '.'));
    var liste = el('div', 'cfb-bilan');
    m.liste.slice(0, RECORDS_MONTRES_DU_BLOC).forEach(function (r) {
      var rg = el('div', 'cfb-ligne');
      var gauche = el('span', 'cfb-nom');
      gauche.appendChild(pastilleMedaille());
      gauche.appendChild(doc.createTextNode(' ' + r.texte));
      gauche.appendChild(typesDeMedaille(r.types));
      rg.appendChild(gauche);
      rg.appendChild(el('span', 'cfb-valeur num', r.date));
      liste.appendChild(rg);
    });
    c.appendChild(liste);
    if (m.liste.length > RECORDS_MONTRES_DU_BLOC) c.appendChild(el('p', 'cfb-paris', 'Et ' + (m.liste.length - RECORDS_MONTRES_DU_BLOC) + (m.liste.length - RECORDS_MONTRES_DU_BLOC > 1 ? ' autres.' : ' autre.')));
    return c;
  }
  function blocBlocsTermines(blocs) {
    var env = el('div', 'bloc-retro bloc-blocs-termines');
    var tete = el('button', 'bloc-som retro-tete');
    tete.type = 'button';
    tete.setAttribute('aria-expanded', 'false');
    var haut = el('div', 'bloc-haut');
    haut.appendChild(el('span', 'bloc-quoi', 'Blocs terminés'));
    haut.appendChild(el('span', 'bloc-quand', blocs[0].quand));
    haut.appendChild(el('span', 'bloc-fl', '\u203a'));
    tete.appendChild(haut);
    var liste = el('div', 'retro-liste');
    liste.hidden = true;
    blocs.forEach(function (k) { liste.appendChild(carteDeBlocTermine(k)); });
    tete.addEventListener('click', function () {
      var ouvert = tete.getAttribute('aria-expanded') === 'true';
      tete.setAttribute('aria-expanded', ouvert ? 'false' : 'true');
      liste.hidden = ouvert;
    });
    env.appendChild(tete);
    env.appendChild(liste);
    return env;
  }

  // MOTEUR §9.23 (55-1) — LE MOIS ÉCOULÉ, en tête : « Septembre — 13 t soulevées
  // · 33 records ». Un compte, sans jugement : rien n'est dit d'un nombre nul, aucune couleur.
  // (Les paris du coach n'y sont plus depuis le 29/11/2026 : Profil › À propos › À propos de ton coach.)
  // (`pluriel` est déclarée plus bas, une fois pour le module.)
  function blocMois(v) {
    var bloc = coquilleBloc(v.titre, '', false);
    bloc.classList.add('neuf');
    bloc.setAttribute('data-bloc', 'mois');
    var bouts = [];
    // 98 (BILANS-V1) — jamais le nombre de séances : le mois dit ses tonnes ; il s'ouvre sur la story du mois.
    // 119 (F8), révisé le 12/12/2026 (BILANS-V2 delta §3) — UN MOIS SANS TONNES N'EST PAS UN MOIS SANS SÉRIE : au poids du corps (tractions,
    // pompes, dips), le mois dit ses REPS (« 480 reps », jamais un nombre de séries). Ni tonnes ni reps (gainage, marche du fermier) : le muscle le
    // plus travaillé ; du cardio seul : sa durée. « Aucune série de travail » seulement quand il n'y a rien de tout cela.
    bouts.push(v.kg ? M().tonnesTexte(v.kg) + ' soulevées'
      : (v.reps ? grand(v.reps) + ' ' + M().uniteReps(v.reps)
        : v.muscle ? 'Le plus travaillé : ' + v.muscle : v.cardio ? M().dureeEnMinutes(v.cardio) + ' de cardio' : 'Aucune série de travail'));
    if (v.records) bouts.push(pluriel(v.records, 'record'));
    // 173 (« Vivant ») — le chiffre en héros : « 13 t » (puis « soulevées »), « 14 » (puis « records ») ; le texte, lui, ne change pas.
    var ligneM = el('div', 'bloc-ligne bloc-heros');
    bouts.forEach(function (b, i) {
      // Le « · » reste dans le texte lu (banc, lecteurs) mais ne se dessine pas : l'espace (gap) sépare les blocs, rien ne pend en fin de ligne.
      if (i > 0) { var sepM = el('span', 'bh-sep', ' \u00b7 '); sepM.setAttribute('aria-hidden', 'true'); ligneM.appendChild(sepM); }
      var m = /^(\d[\d,.\u00a0\u202f]*?(?:\u00a0t)?)( .*)$/.exec(b);
      var bout = el('span', 'bh-bout' + (i === 0 ? ' bh-premier' : ''));
      if (m) { bout.appendChild(el('span', 'bh-n', m[1])); bout.appendChild(doc.createTextNode(m[2])); }
      else bout.appendChild(doc.createTextNode(b));
      ligneM.appendChild(bout);
    });
    bloc.appendChild(ligneM);
    bloc.addEventListener('click', v.surChoix);
    return bloc;
  }
  // « Le dernier : Squat 130 kg × 4, le 22 sept. » Sans record, la ligne le dit et ne mène nulle part.
  function ligneRecords(v) {
    var d = v.dernier;
    return ligneQuiMene('Records', d ? 'Le dernier : ' + d.texte + ', le ' + d.date : 'Aucun record pour l\u2019instant.', null, v.surChoix, 'som-records');
  }

  // 24/12/2026 — « TES MÉDAILLES » (maquette « Où tombent tes médailles », validée) : le total de l'année, ce qui domine (rien quand rien ne domine), puis
  // les types, les exercices et les groupes. L'écran LIT `v` (`faits.medaillesDuSommaire`) : aucun compte, aucun mot décidé ici. Fermé d'abord.
  function blocMedailles(v) {
    var bloc = ligneQuiSOuvre('bloc-medailles', 'Mes médailles', el('span', 'ligne-mene-val num', grand(v.total)));
    bloc.querySelector('.pc-ouvre-nom').appendChild(el('small', null, 'en ' + v.an));
    bloc.setAttribute('data-bloc', 'medailles');
    if (v.domine) {
      var d = el('div', 'bm-dit');
      d.appendChild(el('p', 'bm-fait', v.domine.fait));
      d.appendChild(el('p', 'bm-phrase', v.domine.dit));
      bloc.appendChild(d);
    }
    [['Par type de record', v.types, !!v.domine], ['Par exercice', v.exercices], ['Par groupe de muscles', v.groupes]].forEach(function (x) {
      if (!x[1].length) return;
      bloc.appendChild(el('p', 'bm-titre', x[0]));
      var barres = barresDuBloc(x[1]);
      if (x[2]) barres.classList.add('bm-domine');
      bloc.appendChild(barres);
    });
    return bloc;
  }

  // ── 75 — « TON PARCOURS » (ECRAN-SAISIE §7 bis.14 ter, maquette v3) ─────
  //
  // Le bloc de « Bilans » : sa phrase en deux lignes, il s'ouvre sur la page. La page (26/12/2026, écrans légers) : la phrase
  // · les grands mouvements · par muscle (leurs exercices au toucher) · tes équilibres · tous tes exercices et le calcul (repliés). L'écran LIT le parcours (`THParcours`, par `faits.js`) : il
  // ne calcule aucun verdict, aucun rapport. Ambre pour le coach, or pour « ton meilleur », aucun rouge.
  // PR 6 des mots : la phrase vide dit la fenêtre qu'elle regarde (6 derniers mois), sans verbe de progression.
  var PHRASE_VIDE = 'Pas assez de séances comparables sur les 6 derniers mois.';
  function blocParcours(v) {
    var bloc = coquilleBloc('Mon parcours', '', false);
    bloc.classList.add('neuf', 'bloc-parcours');
    bloc.appendChild(el('div', 'bloc-ligne', v.phrase || PHRASE_VIDE));
    bloc.addEventListener('click', v.surChoix);
    return bloc;
  }
  // 24/12/2026 — « Ton année en détail » : les écrans de l'année, quand « Ton année » joue un film. `v` : `{ surChoix }`.
  function blocAnneeDetail(v) {
    var bloc = coquilleBloc('Mon année en détail', '', false);
    bloc.classList.add('neuf', 'bloc-annee-detail');
    bloc.appendChild(el('div', 'bloc-ligne', 'Tous mes chiffres, écran par écran.'));
    bloc.addEventListener('click', v.surChoix);
    return bloc;
  }
  // 95 — « Ton année » (BILANS-V1) : il s'ouvre plein écran.
  function blocAnnee(v) {
    var bloc = coquilleBloc('Mon année ' + v.an, '', false);
    bloc.classList.add('neuf', 'bloc-annee');
    bloc.appendChild(el('div', 'bloc-ligne', 'Mon année' + v.suite + ', en plein écran.'));
    bloc.addEventListener('click', v.surChoix);
    return bloc;
  }
  // 12/12/2026 — « WINTER ARC » (Progression, BILANS-V2 delta § Winter Arc) : un défi facultatif, un contrat. L'écran LIT `v` (`faits.etatDeWinterArc`,
  // `faits.departDeWinterArc`, tout fait par l'app) et n'écrit rien : « Activer » ouvre le choix, « Abandonner » remet le contrat à rien, sans
  // trace ni reproche. `v.etat` : `proposer` (sans contrat) ou `actif` (le départ : `v.lignes` `{ n, v }`, `v.phrase` ;
  // une ligne qui a monté dit « départ → arrivée »). Aucun objectif écrit à la place de la personne, aucune série de jours, aucune assiduité.
  function blocWinterArc(v) {
    var bloc = coquilleBloc('Winter Arc', '', true);
    bloc.classList.add('neuf', 'bloc-winter');
    if (v.etat === 'proposer') {
      bloc.appendChild(el('div', 'bloc-ligne', 'Un défi pour l’hiver, jusqu’au ' + M().jourDit(v.jusquAu, { mois: 'long' }) + ', si tu veux. Tu choisis 1 à 4 mouvements ; TrainBase note ta plus lourde série du mois d’avant (ou ta première séance), puis ce qui a avancé, ici.'));
      bloc.appendChild(el('div', 'bloc-ligne bloc-gris', 'Rien ne change si tu ne l’actives pas.'));
      var act = el('button', 'principal bloc-winter-activer', 'Activer le Winter Arc');
      act.type = 'button';
      act.addEventListener('click', v.surActiver);
      bloc.appendChild(act);
      return bloc;
    }
    bloc.appendChild(el('div', 'bloc-ligne', v.sous));
    if (v.lignes.length) {
      v.lignes.forEach(function (l) {
        var r = el('div', 'bloc-ligne winter-ligne');
        r.appendChild(el('span', 'winter-n', l.n));
        r.appendChild(el('b', 'winter-v', l.v));
        bloc.appendChild(r);
      });
    } else bloc.appendChild(el('div', 'bloc-ligne bloc-gris', v.vide));
    if (v.jusquAu) bloc.appendChild(el('div', 'bloc-ligne bloc-gris', 'Il va jusqu’au ' + M().jourDit(v.jusquAu, { mois: 'long' }) + '.'));
    if (v.phrase) bloc.appendChild(el('div', 'bloc-ligne winter-phrase', '« ' + v.phrase + ' »'));
    if (v.sansFilm) bloc.appendChild(el('div', 'bloc-ligne', 'Le film ne se lance pas sur cet appareil.'));
    if (v.surFilm) {
      var film = el('button', 'principal bloc-winter-film', 'Voir le film');
      film.type = 'button';
      film.addEventListener('click', v.surFilm);
      bloc.appendChild(film);
    }
    var ab = el('button', 'discret bloc-large bloc-winter-abandonner', 'Arrêter');   // 19/12/2026 : « Abandonner » est un reproche (Voix)
    ab.type = 'button';
    ab.addEventListener('click', v.surAbandonner);
    bloc.appendChild(ab);
    return bloc;
  }
  // Le choix du contrat (la feuille « Activer ») : 1 à 4 mouvements cochés parmi `vue.propose` (`{ slug, nom }`, `vue.coches` d'office), une phrase
  // facultative que la personne écrit. Rien ne part avant « Activer » ; `vue.surActiver(slugs, phrase)`.
  function rendreFeuilleWinterArc(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Mon Winter Arc', null, 'Choisis 1 à 4 mouvements. Aucun objectif n’est écrit à ta place ; tu peux arrêter quand tu veux, sans trace.');
    var choisis = vue.coches.slice();
    var liste = el('div', 'retrouver-liste');
    var activer = null;
    var maj = function () {
      if (!activer) return;
      var ok = choisis.length >= 1;
      activer.disabled = !ok;
      activer.classList.toggle('inerte', !ok);
      activer.textContent = 'Activer (' + choisis.length + ')';
    };
    vue.propose.forEach(function (x) {
      var carte = el('button', 'retrouver-carte' + (choisis.indexOf(x.slug) >= 0 ? ' active' : ''));
      carte.type = 'button';
      carte.setAttribute('data-slug', x.slug);
      var case_ = el('span', 'rc-case', choisis.indexOf(x.slug) >= 0 ? '\u2611' : '\u2610');
      carte.setAttribute('aria-pressed', choisis.indexOf(x.slug) >= 0 ? 'true' : 'false');
      carte.appendChild(case_);
      var corps = el('span', 'rc-corps');
      corps.appendChild(el('span', 'rc-nom', x.nom));
      carte.appendChild(corps);
      carte.addEventListener('click', function () {
        var i = choisis.indexOf(x.slug);
        if (i >= 0) choisis.splice(i, 1);
        else if (choisis.length < vue.max) choisis.push(x.slug);
        var on = choisis.indexOf(x.slug) >= 0;
        carte.classList.toggle('active', on);
        carte.setAttribute('aria-pressed', on ? 'true' : 'false');
        case_.textContent = on ? '\u2611' : '\u2610';
        maj();
      });
      liste.appendChild(carte);
    });
    cible.appendChild(liste);
    var env = el('label', 'champ-texte');
    env.appendChild(el('span', '', 'Ma phrase (facultatif)'));
    var champ = doc.createElement('input');
    champ.type = 'text';
    champ.maxLength = vue.maxPhrase;
    champ.setAttribute('data-cle', 'phrase');
    env.appendChild(champ);
    cible.appendChild(env);
    var pied = el('div', 'feuille-menu');
    activer = entreeMenu(pied, 'Activer', { classe: 'principal winter-activer', surClic: function () {
      if (choisis.length) vue.surActiver(choisis.slice(), champ.value);
    } });
    entreeMenu(pied, 'Pas maintenant', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(pied);
    maj();
    return cible;
  }
  // PR 6 des mots (lexique fermé, MAQUETTE-PR6 §3.2) : un verdict est une PHRASE LISIBLE seule (« ↗ progresse légèrement »,
  // jamais « ↗ légèrement »), un état d'exercice dit ce qu'il compte (« moins de 5 séances sur une période », pas « peu de séances »).
  var MOTS_DU_VERDICT = { '↑': '↑ progresse', '↗': '↗ progresse légèrement', '▬': '▬ stable', '↘': '↘ recule légèrement',
                          '↓': '↓ recule', moins: 'moins pratiqué', peu: 'moins de 5 séances sur une période',
                          'pas comparable': 'pas les mêmes reps qu’avant' };
  // « nouveau » (nR >= 5, nP < 5) se dit par ce qui MANQUE avant : aucune séance (nP = 0) ou moins de 5.
  function motDeLEtat(o) {
    if (o.etat === 'nouveau') return o.nP === 0 ? 'aucune séance avant' : 'moins de 5 séances avant';
    return MOTS_DU_VERDICT[o.etat] || '';
  }
  var PHRASE_COURBE = 'Reps différentes d’avant : lu sur ta courbe charge-reps.';
  function classeDuVerdict(etat) { return etat === '↑' || etat === '↗' ? 'pc-monte' : 'pc-neutre'; }
  function kg(n) { return M().kgTexte(n); }
  function nomDuGrand(slug) { return M().nomDeBarre(slug, 'long', true); }   // « Soulevé de terre » : la table de `Modele`, jamais recopiée

  // La courbe d'un grand mouvement : un point par mois (placé à sa date), la ligne dorée du meilleur atteint
  // jusque-là, le dernier mois en blanc.
  function courbeDuParcours(c, J) {
    var L = 300, H = 90, marge = 8;
    var rang = function (m) { var p = m.split('-'); return Number(p[0]) * 12 + Number(p[1]) - 1; };
    var r0 = rang(c.mois[0][0]), r1 = rang(c.mois[c.mois.length - 1][0]);
    var vals = c.mois.map(function (m) { return m[1]; });
    var bas = Math.min.apply(null, vals), haut = Math.max.apply(null, vals);
    var x = function (m) { return r1 === r0 ? L / 2 : marge + (rang(m) - r0) / (r1 - r0) * (L - 2 * marge); };
    var y = function (v) { return haut === bas ? H / 2 : H - marge - (v - bas) / (haut - bas) * (H - 2 * marge); };
    var dessin = svg('svg', 'pc-courbe', { viewBox: '0 0 ' + L + ' ' + H, preserveAspectRatio: 'none', role: 'img',
      'aria-label': nomDuGrand(c.slug) + ', de ' + M().libelleDePeriode({ genre: 'mois', cle: c.mois[0][0], forme: 'long' }, J) +
        ' à ' + M().libelleDePeriode({ genre: 'mois', cle: c.mois[c.mois.length - 1][0], forme: 'long' }, J) });
    var meilleur = -Infinity, ligne = [];
    c.mois.forEach(function (m) {
      meilleur = Math.max(meilleur, m[1]);
      ligne.push(x(m[0]).toFixed(1) + ',' + y(meilleur).toFixed(1));
    });
    dessin.appendChild(svg('polyline', 'pc-meilleur', { points: ligne.join(' ') }));
    c.mois.forEach(function (m) { dessin.appendChild(svg('circle', 'pc-point', { cx: x(m[0]).toFixed(1), cy: y(m[1]).toFixed(1), r: 2.4 })); });
    var der = c.mois[c.mois.length - 1];
    dessin.appendChild(svg('circle', 'pc-maintenant', { cx: x(der[0]).toFixed(1), cy: y(der[1]).toFixed(1), r: 4 }));
    return dessin;
  }

  // La ligne d'un exercice dans un groupe : son nom (« · compte double » pour une barre), et ce qu'il dit.
  function ligneDExercice(o, noms) {
    var l = el('div', 'pc-exo');
    var gauche = el('span', 'pc-exo-nom', o.nom + (o.poids > 1 ? ' · compte double' : ''));
    var droite;
    if (o.etat === 'moins') {
      var relais = (o.relais || []).map(function (s) { return noms[s] || s; });
      droite = el('span', 'pc-gris', MOTS_DU_VERDICT.moins + (relais.length ? ' · relais : ' + relais.join(', ') : ''));
    } else if (o.methode === 'courbe' || o.methode === 'reps') {
      droite = el('span', classeDuVerdict(o.etat), MOTS_DU_VERDICT[o.etat]);
    } else {
      droite = el('span', 'pc-gris', motDeLEtat(o));
    }
    var haut = el('div', 'pc-exo-haut');
    haut.appendChild(gauche);
    haut.appendChild(droite);
    l.appendChild(haut);
    if (o.methode === 'reps' && o.detail.length) {
      l.appendChild(el('div', 'pc-exo-detail', o.detail.map(function (d) {
        return M().nombreTexte(d[1]) + ' → ' + M().kgTexte(d[2]) + ' à ' + M().repsTexte(d[0]);
      }).join(' · ')));
    } else if (o.methode === 'courbe') {
      l.appendChild(el('div', 'pc-exo-detail', PHRASE_COURBE));
    }
    return l;
  }

  // Un grand mouvement tient en une ligne : son nom, « 110 → 125 kg » (le premier mois, le dernier), puis sa courbe. La flèche verte ne se pose que si le
  // verdict des 6 derniers mois ET les deux charges disent la même chose. `depuis` : le premier mois, écrit ici quand il change d'un mouvement à l'autre.
  function ligneDuGrand(c, J, depuis) {
    var l = el('div', 'pc-lift'), tete = el('div', 'pc-lift-tete'), r = c.reperes, seul = c.mois.length < 2, v = el('span', 'pc-val');
    var nom = el('span', 'pc-lift-nom', nomDuGrand(c.slug));
    if (depuis) nom.appendChild(el('small', null, ' depuis ' + depuis));
    if (!seul && classeDuVerdict(c.etat) === 'pc-monte' && r.dernier.kg > r.debut.kg) v.appendChild(el('i', 'pc-hausse', c.etat + ' '));
    v.appendChild(doc.createTextNode((seul ? '' : M().nombreTexte(r.debut.kg) + ' → ') + kg(r.dernier.kg)));
    tete.appendChild(nom);
    tete.appendChild(v);
    l.appendChild(tete);
    if (!seul) l.appendChild(courbeDuParcours(c, J));
    return l;
  }
  // Une ligne qui s'ouvre sur place : `droite` est un texte ou un nœud.
  function ligneQuiSOuvre(classe, gauche, droite) {
    var d = el('details', 'pc-ouvre' + (classe ? ' ' + classe : '')), t = el('summary', null);
    t.appendChild(el('span', 'pc-ouvre-nom', gauche));
    if (droite) t.appendChild(typeof droite === 'string' ? el('span', 'pc-gris', droite) : droite);
    d.appendChild(t);
    return d;
  }

  // ══ 188-1 — « TA SEMAINE ET TES ÉQUILIBRES » (MOTEUR §9.27, maquette-semaine-equilibres-v6) ═══════════════════════════
  //
  // ⚠️ LE RENDU NE DÉCIDE RIEN. `vue.analyse` est la sortie de `THEquilibres.analyser` : les cartes qui parlent, les
  // constats, les mesures calmes. Il dessine, il ne compte pas. Les gestes (une proposition, « Pas maintenant »,
  // « Annuler ») sont des rappels : rien ne s'écrit ici. `vue.fait` : `{ texte, surAnnuler }`, ce que la dernière
  // proposition acceptée vient de faire — elle se voit et s'annule.
  // Le coach dit le fait et ce qu'il propose ; le repère, la cause et les semaines comptées sont dans « D'où ça vient » (`ecrans-legers.md`).
  function carteDEquilibre(c, vue, parle, a) {
    var carte = el('div', 'eq-carte' + (parle ? '' : ' eq-constat') + (c.coach ? ' eq-coach' : ''));
    carte.setAttribute('data-equilibre', c.cle);
    // 16/11/2026 (MOTEUR §9.27 quater) — une carte où le coach parle : sa tête est celle des avis en séance (« Le coach te dit »).
    carte.appendChild(el('div', 'eq-titre' + (c.coach ? ' avis-nom' : ''), c.titre));
    var pourquoi = [];
    if (c.kind === 'geste') {
      // Le fait, puis la proposition (et sa conséquence). En constat (silence), le fait seul, sans bouton.
      (parle ? (c.phrases || [c.fait]) : [c.fait]).forEach(function (t, i) { carte.appendChild(el(i === 0 ? 'div' : 'p', i === 0 ? 'eq-fait' : 'pc-note', t)); });
    } else if (c.kind === 'priorites' || c.kind === 'frequence') {
      var tab = el('div', 'eq-tab');
      (c.lignes || []).forEach(function (l) {
        var r = el('div', 'eq-ligne-tab' + (l.gris ? ' gris' : ''));
        r.appendChild(el('span', null, l.libelle));
        r.appendChild(el('span', 'eq-val', l.texte));
        tab.appendChild(r);
      });
      carte.appendChild(tab);
      if (c.fait) carte.appendChild(el('p', 'pc-note', c.fait));
      if (c.kind === 'frequence' && c.repere) pourquoi.push(c.repere);
    } else {
      carte.appendChild(el('div', 'eq-fait', c.fait));
      if (c.kind === 'rapport' && c.barre) {
        var barre = el('div', 'eq-barre');
        var ia = el('i', 'eq-a'); ia.style.width = c.barre.a + '%';
        var ib = el('i', 'eq-b'); ib.style.width = c.barre.b + '%';
        barre.appendChild(ia); barre.appendChild(ib);
        carte.appendChild(barre);
        var et = el('div', 'eq-etiq');
        et.appendChild(el('span', null, c.etiquettes.a));
        et.appendChild(el('span', null, c.etiquettes.b));
        carte.appendChild(et);
      }
      // 188-2 : un repère ou plusieurs (la carte du temps en a deux : la durée et la règle).
      if (c.reperes && c.reperes.length && parle) pourquoi = pourquoi.concat(c.reperes);
      else if (c.repere) pourquoi.push(c.repere + (c.tendance ? ' ' + c.tendance : ''));
    }
    if (parle) {
      // 224 — la carte dit tout avant le geste : un ajout multiple (« Ajouter un 2e passage à mes priorités ») liste ce qui sera ajouté, et où.
      (c.propositions || []).forEach(function (p) { (p.details || []).forEach(function (t) { carte.appendChild(el('p', 'pc-note', t)); }); });
      // Une seule proposition d'ajout : la question se lit au-dessus, le bouton tient en un mot. Plusieurs : chaque bouton dit la sienne.
      var seule = (c.propositions || []).length === 1 && c.propositions[0].demande ? c.propositions[0] : null;
      if (seule) carte.appendChild(el('p', 'eq-demande', seule.demande));
      if (seule && seule.precision) carte.appendChild(el('p', 'pc-note', seule.precision));
      var actions = el('div', 'eq-actions');
      (c.propositions || []).forEach(function (p, i) {
        var bt = el('button', i === 0 ? 'principal' : 'discret', p === seule ? p.oui || 'Ajouter' : p.libelle);
        bt.type = 'button';
        bt.setAttribute('data-proposition', p.type);
        bt.addEventListener('click', function () { vue.surProposition(c, p); });
        actions.appendChild(bt);
      });
      // 188-2 : « Garder 6 jours », « Garder 90 min » — la même réponse que « Pas maintenant », dite avec les mots de la carte.
      var pm = el('button', 'discret eq-non', c.libelleRefus || 'Pas maintenant');
      pm.type = 'button';
      pm.setAttribute('data-pas-maintenant', c.cle);
      pm.addEventListener('click', function () { vue.surPlusTard(c); });
      actions.appendChild(pm);
      carte.appendChild(actions);
    }
    var causes = parle ? (c.causes || []) : [];
    if (causes.length || pourquoi.length) {
      var d = ligneQuiSOuvre('eq-pourquoi', 'D’où ça vient');
      if (causes.length) {
        var ul = el('ul', 'eq-causes');
        causes.forEach(function (x) { ul.appendChild(el('li', null, x.texte)); });
        d.appendChild(ul);
      }
      pourquoi.concat([a.quand, a.quandDates]).forEach(function (t) { if (t) d.appendChild(el('p', 'pc-note', t)); });
      carte.appendChild(d);
    }
    return carte;
  }

  // `rangs` : les rapports de force de « Mon parcours » (squat / couché…), des lignes déjà faites, au bas de la même carte.
  function rendreEquilibres(parent, vue, rangs) {
    var a = (vue && vue.analyse) || { etat: 'peu' }, lignes = rangs || [], fait = vue && vue.fait;
    // §9.27 quater : peu de recul, mais une carte des gestes de la routine (ou le geste qu'on vient d'y faire) : la section s'ouvre pour elle.
    if (a.etat === 'peu' && !(a.cartes || []).length && !fait && !lignes.length) return;
    parent.appendChild(el('div', 'section-t', 'Mes équilibres'));
    var section = el('div', 'eq-section');
    section.setAttribute('data-equilibres', a.etat);
    if (fait) {
      var f = el('div', 'eq-fait-pose' + (fait.calme ? ' calme' : ''));
      f.appendChild(el('span', null, fait.texte));
      // 188-2 : une suite proposée, jamais faite d'office (« Refaire mon programme pour 70 min »).
      if (fait.suite) {
        var su = el('button', 'principal', fait.suite.libelle);
        su.type = 'button';
        su.setAttribute('data-suite-equilibre', '1');
        su.addEventListener('click', function () { fait.suite.surClic(); });
        f.appendChild(su);
      }
      // 16/11/2026 — un fait sans retour possible (« « Haut B » a changé depuis : je ne la touche pas. ») n'a pas d'« Annuler ».
      if (fait.surAnnuler) {
        var an = el('button', 'discret', fait.libelleBouton || 'Annuler');
        an.type = 'button';
        an.setAttribute('data-annuler-equilibre', '1');
        an.addEventListener('click', function () { fait.surAnnuler(); });
        f.appendChild(an);
      }
      parent.appendChild(f);
    }
    var parlent = {};
    (a.cartes || []).forEach(function (c) { parlent[c.cle] = true; section.appendChild(carteDEquilibre(c, vue, true, a)); });
    (a.constats || []).forEach(function (c) { if (!parlent[c.cle]) section.appendChild(carteDEquilibre(c, vue, false, a)); });
    // Ce qui va bien tient en une ligne ; elle s'ouvre sur chaque mesure.
    var calmes = a.calmes || [];
    if (calmes.length) {
      var n = calmes.length, d = ligneQuiSOuvre('eq-calmes', section.firstChild ? (n > 1 ? 'Les ' + M().enLettres(n) + ' autres' : 'L’autre')
        : (n > 1 ? M().majuscule(M().enLettres(n)) + ' équilibres suivis' : 'Un équilibre suivi'), 'rien à signaler');
      calmes.forEach(function (c) {
        var k = el('div', 'eq-calme');
        k.setAttribute('data-equilibre', c.cle);
        k.appendChild(el('div', 'eq-calme-nom', c.titre));
        k.appendChild(el('div', 'eq-calme-texte', c.texte));
        d.appendChild(k);
      });
      section.appendChild(d);
    }
    lignes.forEach(function (l) { section.appendChild(l); });
    if (section.firstChild) parent.appendChild(section);
  }

  // 218 — « LE BONHOMME DES MUSCLES » (maquette-bonhomme-v2) : où sont passées les séries de travail de la semaine affichée
  // (220 : en haut de « Volume par muscle », il suit la navigation par semaine).
  // L'écran LIT : `vue.volume` est `faits.semaineDe(…).muscles` (la somme unique, 217, la même que le relevé par zones), `THSilhouettes.lire` le regroupe
  // par partie dessinée et donne la teinte. Une seule teinte, proportionnelle au maximum de la semaine : aucun seuil, jamais
  // rouge ni vert, aucun « trop peu ». Le dessin est décoratif (`aria-hidden`) : la liste des dix-huit muscles dit la même chose.
  // `vue` : { volume, libelles, sexe, sous, travailles, periode } — le sexe se choisit dans « Réglages » (« Dessin du corps ») ; le rendu
  // ne l'écrit pas (un toucher seulement). Rien n'est écrit en base.
  var RAYONS_DU_TOUCHER = [0, 8, 16, 24];   // px : une cible de 44 px au moins autour d'un muscle fin
  function rendreBonhomme(parent, vue) {
    var S = racine.THSilhouettes;
    if (!vue || !S) return null;
    var lecture = S.lire(vue.volume, vue.libelles);
    var sexe = S.sexeValide(vue.sexe);
    var carte = el('div', 'carte-mois eq-carte bonhomme');
    carte.setAttribute('data-bonhomme', sexe);
    // `sous` : le détail d'une séance dit ce qu'il compte ; sur « Volume par muscle », la date et le total sont juste au-dessus.
    if (vue.sous) {
      carte.appendChild(el('div', 'eq-titre', 'Mes muscles'));
      carte.appendChild(el('div', 'bh-sous', vue.sous));
    }

    var vues = el('div', 'bh-vues');
    vues.setAttribute('aria-hidden', 'true');
    var cotes = {};
    [['avant', 'Avant'], ['arriere', 'Arrière']].forEach(function (x) {
      var fig = el('figure', 'bh-fig');
      var w = el('div', 'bh-w');
      w.setAttribute('data-cote', x[0]);
      var bulle = el('div', 'bh-bulle');
      bulle.hidden = true;
      w.appendChild(bulle);
      fig.appendChild(w);
      fig.appendChild(el('figcaption', null, x[1]));
      cotes[x[0]] = { w: w, bulle: bulle };
      vues.appendChild(fig);
    });
    carte.appendChild(vues);

    function masquer() {
      Object.keys(cotes).forEach(function (k) {
        cotes[k].bulle.hidden = true;
        Array.prototype.forEach.call(cotes[k].w.querySelectorAll('.sel'), function (n) { n.setAttribute('class', 'bh-m'); });
      });
    }
    // La partie touchée : le muscle lui-même, sinon le plus proche (anneaux de plus en plus larges autour du doigt).
    function partieAu(cote, ev) {
      var t = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-p') : null;
      if (t) return t;
      if (typeof doc.elementFromPoint !== 'function' || typeof ev.clientX !== 'number') return null;
      for (var i = 0; i < RAYONS_DU_TOUCHER.length; i++) {
        var r = RAYONS_DU_TOUCHER[i], n = r ? 8 : 1;
        for (var a = 0; a < n; a++) {
          var e = doc.elementFromPoint(ev.clientX + r * Math.cos(a * Math.PI / 4), ev.clientY + r * Math.sin(a * Math.PI / 4));
          var p = e && e.getAttribute ? e.getAttribute('data-p') : null;
          if (p && cote.w.contains(e)) return p;
        }
      }
      return null;
    }
    function montrer(cote, cle) {
      var avait = cote.bulle.hidden === false && cote.bulle.getAttribute('data-p') === cle;
      masquer();
      if (!cle || avait) return;
      var partie = lecture.parties.filter(function (p) { return p.cle === cle; })[0];
      if (!partie) return;
      var chemin = cote.w.querySelector('[data-p="' + cle + '"]');
      if (chemin) chemin.setAttribute('class', 'bh-m sel');
      var b = cote.bulle;
      b.setAttribute('data-p', cle);
      vider(b);
      b.appendChild(doc.createTextNode(partie.libelle + ' : '));
      b.appendChild(el('b', null, nombreFr(partie.series)));
      b.appendChild(doc.createTextNode(' série' + (partie.series >= 2 ? 's' : '') + ' ' + (vue.periode || 'sur la semaine')));
      b.hidden = false;
      // La bulle se pose au-dessus du muscle et reste dans le cadre du dessin.
      var cadre = cote.w.getBoundingClientRect();
      if (chemin && cadre.width) {
        var r = chemin.getBoundingClientRect(), demi = (b.offsetWidth || 128) / 2;
        var x = Math.max(demi, Math.min(cadre.width - demi, (r.left + r.right) / 2 - cadre.left));
        b.style.left = x + 'px';
        b.style.top = Math.max(b.offsetHeight || 34, r.top - cadre.top - 6) + 'px';
      }
    }

    Object.keys(cotes).forEach(function (k) {
      var cote = cotes[k], v = S.VUES[sexe + '_' + k];
      var dessin = svg('svg', 'bh', { viewBox: v.vb, focusable: 'false' });
      dessin.appendChild(svg('path', 'bh-o', { d: v.o }));
      dessin.appendChild(svg('path', 'bh-n', { d: v.n }));
      lecture.parties.forEach(function (p) {
        if (!v.r[p.cle]) return;
        var m = svg('path', 'bh-m', { d: v.r[p.cle], fill: p.teinte });
        m.setAttribute('data-p', p.cle);
        dessin.appendChild(m);
      });
      dessin.addEventListener('click', function (ev) { montrer(cote, partieAu(cote, ev)); });
      cote.w.insertBefore(dessin, cote.w.firstChild);
    });

    var leg = el('div', 'bh-legende');
    leg.appendChild(el('span', null, '0'));
    leg.appendChild(el('i'));
    // Le haut de l'échelle est une PARTIE dessinée (« Dos » sans les trapèzes) : elle se nomme avec la liste des muscles. Sur « Volume par muscle », le
    // relevé dessous porte le même mot pour un groupe plus large, et un autre chiffre : le nombre seul.
    var haut = vue.travailles && lecture.max > 0 ? lecture.parties.filter(function (p) { return p.series === lecture.max; })[0] : null;
    leg.appendChild(el('span', null, (haut ? haut.libelle + ' : ' : '') + nombreFr(lecture.max) + (lecture.max >= 2 ? ' séries' : ' série')));
    carte.appendChild(leg);

    // La liste, muscle par muscle : pour une séance, qui n'a pas de relevé par groupes sous le dessin.
    if (!vue.travailles) { parent.appendChild(carte); return carte; }
    var liste = el('ul', 'bh-liste');
    lecture.lignes.forEach(function (l) {
      if (!(l.series > 0)) return;
      var li = el('li');
      li.setAttribute('data-muscle', l.muscle);
      var sw = el('span', 'sw');
      sw.style.background = l.teinte;
      li.appendChild(sw);
      var n = el('span', 'n', l.libelle);
      if (l.sansTrace) n.appendChild(el('small', null, ' pas dessiné'));
      li.appendChild(n);
      li.appendChild(el('b', null, nombreFr(l.series)));
      liste.appendChild(li);
    });
    carte.appendChild(liste);
    parent.appendChild(carte);
    return carte;
  }

  // 197 (MOTEUR §9.36) — « Ta semaine » en Forme et santé. Les textes viennent de l'app (qui lit `faits.semaineDeForme`) ; ici on dessine.
  function rendreSemaineForme(parent, vue) {
    if (!vue) return;
    var k = el('div', 'carte-mois eq-carte forme-semaine');
    k.setAttribute('data-forme-semaine', '1');
    k.appendChild(el('div', 'eq-titre', 'Ma semaine'));
    [vue.renforcement, vue.cardio].forEach(function (x) {
      var l = el('div', 'forme-ligne');
      l.appendChild(el('span', 'forme-libelle', x.libelle));
      l.appendChild(el('span', 'forme-texte', x.texte));
      k.appendChild(l);
    });
    k.appendChild(el('div', 'eq-calme-texte', vue.cardio.reste));
    if (vue.fait) k.appendChild(noteDuCoach(vue.fait));
    if (vue.cardio.ajout) {
      var aj = el('button', 'coach-lien forme-ajout', vue.cardio.ajout.libelle);
      aj.type = 'button';
      aj.addEventListener('click', vue.cardio.ajout.surClic);
      k.appendChild(aj);
    }
    if (vue.cardio.intense) k.appendChild(el('div', 'eq-calme-texte', vue.cardio.intense));
    // 02/12/2026 (SEC-18, choix d'Aurélien) : la phrase d'alerte est TOUJOURS visible, en petite ligne grise, hors du dépli.
    k.appendChild(el('p', 'eq-calme-texte forme-alerte', vue.alerte));
    var d = el('details', 'forme-pourquoi');
    d.appendChild(el('summary', null, 'Pourquoi ces chiffres ?'));
    d.appendChild(el('p', null, vue.pourquoi));
    k.appendChild(d);
    var m = el('button', 'discret', 'Masquer cette carte');
    m.type = 'button';
    m.setAttribute('data-masquer-forme', '1');
    m.addEventListener('click', function () { vue.surMasquer(); });
    k.appendChild(m);
    parent.appendChild(k);
  }

  // 16/11/2026 — « LE COACH TE DIT » SUR L'ACCUEIL (maquette du 16/11, I214, I215) : sous « Prochaine séance », UNE carte, celle que
  // `THEquilibres.carteDeLAccueil` a choisie (le même objet que dans « Ton parcours ») ; ou le fait d'un geste qu'on vient d'y faire
  // (« C'est fait : … », « Noté. Je ne t'en reparle pas avant le … ») avec « Annuler ». Le rendu ne décide rien et n'écrit rien :
  // les gestes sont des rappels. Hauteur visée à 360 px : ≤ 160 px (la tête, le fait en une phrase, les boutons) ; le détail se replie.
  // Le « oui » est SECONDAIRE à liseré ambre (`.oui`) : l'ambre plein reste à « Démarrer » (une action principale par écran).
  // « Fait… Annuler » : la même note à l'accueil et sous le nom du programme (le point des 8 semaines).
  function noteDuCoach(fait) {
    var f = el('div', 'coach-pose' + (fait.calme ? ' calme' : ''));
    f.setAttribute('data-coach-pose', fait.calme ? 'calme' : 'fait');
    f.appendChild(el('span', null, fait.texte));
    if (fait.surAnnuler) {
      var an = el('button', 'discret', fait.libelleBouton || 'Annuler');
      an.type = 'button';
      an.setAttribute('data-annuler-equilibre', '1');
      an.addEventListener('click', function () { fait.surAnnuler(); });
      f.appendChild(an);
    }
    return f;
  }
  // L'exercice que la carte propose : son image, ce qui change, et « Voir le geste ». Tout le cadre se touche. `g` : `{ exo, sexe, image, texte, surVoir }`.
  function cadreDuGeste(g) {
    var b = el('button', 'coach-geste'), cadre = el('span', 'coach-geste-image'), t = el('span', 'coach-geste-texte', g.texte);
    b.type = 'button';
    b.setAttribute('data-geste', g.exo.slug);
    var dessin = function () { vider(cadre); if (racine.THSilhouettes) cadre.appendChild(petitDessin(g.exo, g.sexe)); };
    if (g.image) {
      var i = el('img');
      i.alt = '';
      i.decoding = 'async';
      i.addEventListener('error', dessin);
      i.src = g.image;
      cadre.appendChild(i);
    } else dessin();
    t.appendChild(el('u', null, 'Voir le geste'));
    b.appendChild(cadre);
    b.appendChild(t);
    b.addEventListener('click', g.surVoir);
    return b;
  }
  // 27/12/2026 — LA QUESTION DE LA REPRISE AU DÉPART D'UNE SÉANCE : la question de la carte de l'accueil, posée debout dans la salle. Une réponse par ligne, en grand ; pleine
  // seulement si le coach la conseille (`accueil.reco`) ; le conseil se déplie. « Ne pas démarrer » ferme la feuille : c'est la sortie de la feuille (`refus-feuille`).
  function rendreRepriseAuDepart(cible, vue) {
    vider(cible);
    var a = vue.accueil, m = vue.mots, boite = el('div', 'reprise-depart'), reponses = el('div', 'reponses');
    boite.setAttribute('data-equilibre', a.carte.cle);
    boite.appendChild(el('div', 'feuille-t', m.titre));
    boite.appendChild(el('p', 'coach-fait', m.fait));
    if (a.reco) {
      var conseil = ligneQuiSOuvre('reprise-conseil', m.conseil(a.reco.dit));
      raisonDeReco(conseil, a.reco);
      boite.appendChild(conseil);
    } else if (m.note) boite.appendChild(el('p', 'pc-note', m.note));
    var reponse = function (libelle, classe, geste, refus) { entreeMenu(reponses, libelle, { classe: classe, surClic: geste, refus: refus }); };
    a.carte.propositions.forEach(function (p) { reponse(m.oui || p.libelle, a.reco ? 'principal' : 'coach-choix', function () { vue.surProposition(a.carte, p); }); });
    reponse(a.carte.libelleRefus, 'coach-choix', function () { vue.surPlusTard(a.carte); });
    reponse(m.pas, '', vue.surPasDemarrer, true);
    boite.appendChild(reponses);
    cible.appendChild(boite);
    return cible;
  }
  function rendreCoachDeLAccueil(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    var v = vue || {};
    if (v.fait && v.fait.texte) {
      cible.hidden = false;
      cible.appendChild(noteDuCoach(v.fait));
      // 23/12/2026 — une question de la reprise se pose SOUS la note (`app.js` ne passe alors que celle-là) : sans carte, la note seule, comme avant.
      if (!(v.accueil && v.accueil.carte)) return cible;
    }
    var a = v.accueil;
    if (!a || !a.carte) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var c = a.carte;
    // Une réponse mise en avant : deux textes. Plusieurs réponses de même poids gardent leur contour, pour se lire comme un choix.
    var auChoix = c.egales === true || (c.propositions || []).length > 1;
    var carte = el('div', 'coach-accueil' + (auChoix ? ' au-choix' : ''));
    carte.setAttribute('data-equilibre', c.cle);
    var tete = el('div', 'coach-tete');
    tete.appendChild(el('b', 'avis-nom', a.tete));
    var liens = el('span', 'coach-liens');
    var replie = null;
    if ((a.detail || []).length) {
      replie = el('div', 'coach-detail');
      replie.hidden = true;
      a.detail.forEach(function (t) { replie.appendChild(el('p', 'pc-note', t)); });
      var dt = el('button', 'coach-lien', 'Détail');
      dt.type = 'button';
      dt.setAttribute('aria-expanded', 'false');
      dt.setAttribute('data-coach-detail', '1');
      dt.addEventListener('click', function () {
        replie.hidden = !replie.hidden;
        dt.setAttribute('aria-expanded', replie.hidden ? 'false' : 'true');
      });
      liens.appendChild(dt);
    }
    if (a.autres > 0) {
      var au = el('button', 'coach-lien', a.autres + (a.autres > 1 ? ' autres' : ' autre') + ' \u203a');
      au.type = 'button';
      au.setAttribute('data-coach-autres', String(a.autres));
      au.addEventListener('click', function () { if (v.surAutres) v.surAutres(); });
      liens.appendChild(au);
    }
    tete.appendChild(liens);
    carte.appendChild(tete);
    carte.appendChild(el('div', 'coach-fait', a.fait));
    if (replie) carte.appendChild(replie);
    if (a.reco) carte.appendChild(noteDeReco(a.reco));   // 23/12/2026 — la reco du coach sur le choix de la carte (`THReco`), quand elle en a une
    // 23/12/2026 (la carte des figures) — une NOTE SANS RECO (`a.note`) : aucune source lue ne porte un « Conseillé », la carte dit ce qui a été lu. Et des
    // propositions DE MÊME POIDS (`c.egales`) : aucune n'est mise en avant.
    else if (a.note) {
      var nt = el('div', 'reco-note');
      nt.setAttribute('data-note-sans-reco', '1');
      nt.appendChild(el('p', 'reco-raison', a.note));
      carte.appendChild(nt);
    }
    if (a.geste) carte.appendChild(cadreDuGeste(a.geste));
    if (a.precision) carte.appendChild(el('p', 'pc-note', a.precision));   // 26/12/2026 — ce que le choix change, sans cadre : une phrase, pas une reco
    // `c.neutres` (26/12/2026) : des réponses à une question, une par ligne, aucune mise en avant.
    var actions = el('div', c.neutres === true ? 'eq-actions coach-liste' : 'eq-actions');
    (c.propositions || []).forEach(function (p, i) {
      var bt = el('button', c.neutres === true ? 'coach-choix' : i === 0 || c.egales === true ? 'oui' : 'discret', p.court || p.libelle);
      bt.type = 'button';
      bt.setAttribute('data-proposition', p.type);
      bt.addEventListener('click', function () { v.surProposition(c, p); });
      actions.appendChild(bt);
    });
    if (c.sansRefus !== true) {
      var pm = el('button', 'discret', c.libelleRefus || 'Pas maintenant');
      pm.type = 'button';
      pm.setAttribute('data-pas-maintenant', c.cle);
      pm.addEventListener('click', function () { v.surPlusTard(c); });
      actions.appendChild(pm);
    }
    carte.appendChild(actions);
    cible.appendChild(carte);
    return cible;
  }

  function rendreParcours(cible, vue) {
    if (!cible) return;
    vider(cible);
    var p = vue.parcours;
    var noms = {};
    p.exercices.forEach(function (o) { noms[o.slug] = o.nom; });
    cible.appendChild(el('h2', 'titre-vue', 'Mon parcours'));

    // La phrase, puis ce qu'elle compare. Les dates des deux fenêtres sont dans « Comment c'est calculé ».
    cible.appendChild(el('div', 'pc-phrase', p.phrase || PHRASE_VIDE));
    var J = p.aujourdhui;
    if (p.phrase && p.bornes) cible.appendChild(el('p', 'pc-note', '6 derniers mois, comparés aux 6 mois d’avant.'));

    rendreSemaineForme(cible, vue.forme);
    // 189 — « Juste un carnet » : le constat de la baisse, une carte sans proposition (aucune section de plus).
    if (vue.fatigue) {
      var kf = el('div', 'carte-mois eq-carte eq-fatigue');
      kf.setAttribute('data-fatigue', '1');
      kf.appendChild(el('div', 'eq-titre', vue.fatigue.titre));
      kf.appendChild(el('div', 'eq-fait', vue.fatigue.texte));
      cible.appendChild(kf);
    }

    // Les grands mouvements : une seule carte, un filet entre chaque.
    if (p.courbes.length) {
      var debuts = p.courbes.map(function (c) { return M().libelleDePeriode({ genre: 'mois', cle: c.reperes.debut.mois, forme: 'pied' }, J); });
      var commun = debuts.every(function (d) { return d === debuts[0]; });
      var titreG = el('div', 'section-t', 'Mes grands mouvements');
      if (commun) titreG.appendChild(el('small', null, ' depuis ' + debuts[0]));
      cible.appendChild(titreG);
      var lifts = el('div', 'pc-carte');
      p.courbes.forEach(function (c, i) { lifts.appendChild(ligneDuGrand(c, J, commun ? null : debuts[i])); });
      cible.appendChild(lifts);
    }

    // Par muscle : ceux qui se comparent, une ligne chacun ; les autres dans une seule ligne qui s'ouvre.
    cible.appendChild(el('div', 'section-t', 'Par muscle'));
    function groupeDuMuscle(z) {
      var groupe = ligneQuiSOuvre('pc-groupe', z.libelle, z.verdict ? el('span', classeDuVerdict(z.verdict), MOTS_DU_VERDICT[z.verdict]) : z.raison);
      groupe.setAttribute('data-zone', z.zone);
      var corps = el('div', 'pc-groupe-corps');
      var siens = p.exercices.filter(function (o) { return o.zone === z.zone && o.etat !== 'peu'; });
      siens.forEach(function (o) { corps.appendChild(ligneDExercice(o, noms)); });
      if (!siens.length) {
        // « Aucun exercice suivi » n'est vrai que s'il n'y en a aucun : un exercice « peu » (moins de 5 séances sur une période) est suivi.
        var peu = p.exercices.filter(function (o) { return o.zone === z.zone; });
        if (peu.length) {
          peu.slice(0, 3).forEach(function (o) { corps.appendChild(el('div', 'pc-gris', o.nom + ' : ' + MOTS_DU_VERDICT.peu + '.')); });
          if (peu.length > 3) corps.appendChild(el('div', 'pc-gris', 'et ' + (peu.length - 3) + (peu.length - 3 > 1 ? ' autres' : ' autre') + '.'));
        } else corps.appendChild(el('div', 'pc-gris', 'Aucun exercice suivi en charge.'));
      }
      groupe.appendChild(corps);
      return groupe;
    }
    var compares = p.zones.filter(function (z) { return z.verdict; }), sans = p.zones.filter(function (z) { return !z.verdict; });
    if (compares.length) {
      var muscles = el('div', 'pc-carte');
      compares.forEach(function (z) { muscles.appendChild(groupeDuMuscle(z)); });
      if (sans.length) {
        var reste = ligneQuiSOuvre('pc-sans', sans.map(function (z) { return z.libelle; }).join(', ') + ' : pas encore de comparaison');
        sans.forEach(function (z) { reste.appendChild(groupeDuMuscle(z)); });
        muscles.appendChild(reste);
      }
      cible.appendChild(muscles);
    } else {
      cible.appendChild(el('p', 'pc-note', 'Pour comparer un muscle, il me faut ' + racine.THParcours.MIN_SEANCES + ' séances d’un même exercice sur les 6 derniers mois, et autant sur les 6 mois ' +
        'd’avant. Tes muscles s’affichent ici au fur et à mesure.'));
    }

    // 188-1 — les équilibres viennent après les progrès ; les rapports de force finissent la même carte.
    rendreEquilibres(cible, vue.equilibres, p.rapports.map(function (r) {
      var l = ligneQuiSOuvre('pc-rapport', M().majuscule(vue.nomsCourts[r.num]) + ' / ' + vue.nomsCourts[r.den],
        el('span', r.lecture === 'en dessous' ? 'pc-neutre' : 'pc-gris', r.affiche));
      // 179 (D1) — un fait : le rapport et le repère de pratiquants, sans « pour t’y aligner » (descriptif, jamais prescriptif).
      // 19/12/2026 (revue de l'app, maquette validée) — en kilos : TES forces estimées (jamais des charges soulevées) et ce que font,
      // à la même force sur l'autre barre, les pratiquants du repère. Sans kilos connus, la phrase d'avant.
      if (r.repere !== null && r.kg && r.kg.repere !== null) {
        l.appendChild(el('p', 'pc-note', M().MOTS_DE_FORCE.force + ' : ton ' + vue.nomsCourts[r.den] + ' à ' + M().kgTexte(r.kg.den) + ', ton ' + vue.nomsCourts[r.num] + ' à ' +
          M().kgTexte(r.kg.num) + '. Avec un ' + vue.nomsCourts[r.den] + ' à ' + M().kgTexte(r.kg.den) + ', les pratiquants font environ ' +
          M().kgTexte(r.kg.repere) + ' au ' + vue.nomsCourts[r.num] + ' (repère de pratiquants, une moyenne, pas une cible).'));
      } else {
        l.appendChild(el('p', 'pc-note', 'Ton ' + vue.nomsCourts[r.num] + ' vaut ' + r.affiche + ' × ton ' + vue.nomsCourts[r.den] +
          (r.repere !== null ? ' ; repère de pratiquants ' + M().nombreFixe(r.repere, 2) : '') + '.'));
      }
      l.appendChild(el('p', 'pc-note', 'Ce qui peut l’expliquer : la morphologie, un mouvement travaillé plus tôt et plus souvent, tes priorités passées. Ce n’est pas une alerte.'));
      return l;
    }));

    var bas = el('div', 'pc-carte pc-bas');
    var tous = ligneQuiSOuvre('pc-tous', 'Tous mes exercices', String(p.exercices.length));
    p.exercices.forEach(function (o) {
      var b = el('button', 'pc-tous-ligne');
      b.type = 'button';
      b.setAttribute('data-slug', o.slug);
      b.appendChild(el('span', null, o.nom));
      b.appendChild(el('span', o.methode ? classeDuVerdict(o.etat) : 'pc-gris',
        (o.methode ? MOTS_DU_VERDICT[o.etat] : (o.etat === 'moins' ? MOTS_DU_VERDICT.moins : motDeLEtat(o))) || ''));
      b.addEventListener('click', function () { vue.surExercice(o.slug); });
      tous.appendChild(b);
    });
    bas.appendChild(tous);
    // PR 6 des mots : les fenêtres restent DATÉES, ici. Les bornes de reps sont celles du calcul (`REPS_HISTO_MIN` à `REPS_CELLULE_MAX`).
    var comment = ligneQuiSOuvre('pc-comment', 'Comment c’est calculé');
    (p.bornes ? ['6 derniers mois : ' + M().libelleDePeriode({ genre: 'fenetre', debut: p.bornes.R[0], fin: p.bornes.R[1] }, J) +
        ' ; 6 mois d’avant : ' + M().libelleDePeriode({ genre: 'fenetre', debut: p.bornes.P[0], fin: p.bornes.P[1] }, J)] : []).concat([
      'Les courbes : ta meilleure charge entre 5 et 15 reps, mois par mois, sur tout ton historique. La ligne dorée garde ton meilleur atteint jusque-là.',
      'Par muscle : chaque exercice est comparé à lui-même, au même nombre de reps. Au détail, la charge la plus lourde à N reps, 6 mois d’avant → 6 derniers mois.'
    ], p.rapports.length ? ['Les barres comparées entre elles : tes vraies barres, au même nombre de reps, sur les deux périodes réunies. Les repères sont ceux de pratiquants, pas de compétiteurs.'] : [])
      .forEach(function (t) { comment.appendChild(el('p', 'pc-note', t)); });
    bas.appendChild(comment);
    cible.appendChild(bas);
  }

  function rendreSommaire(cible, vue) {
    if (!cible) return;
    vider(cible);
    // 206 — « Mes exercices » en tête ; dessous, deux cartes de lignes. Ce qui se relit est dans « Bilans ».
    cible.appendChild(blocExercices(vue.exercices));
    var records = el('div', 'carte-lignes'), corps = el('div', 'carte-lignes');
    if (vue.records) records.appendChild(ligneRecords(vue.records));
    cible.appendChild(records);
    // Les médailles arrivent après la première peinture ; l'écran redessiné entre-temps, cette carte n'y est plus.
    if (vue.medailles) vue.medailles(function (v) { if (v && records.parentNode === cible) records.appendChild(blocMedailles(v)); });
    corps.appendChild(ligneVolume(vue.volume));
    corps.appendChild(lignePoids(vue.poids));
    cible.appendChild(corps);
  }

  // « BILANS » (25/12/2026) : l'année d'abord (ce qu'on vient chercher en janvier), le mois, le parcours, les blocs terminés, le défi en dernier.
  function rendreBilans(cible, vue) {
    vider(cible);
    if (vue.annee) {
      var annee = cible.appendChild(blocAnnee(vue.annee));
      vue.annee.detail(function (d) { if (annee.parentNode === cible) cible.insertBefore(blocAnneeDetail(d), annee.nextSibling); });
    }
    cible.appendChild(blocMois(vue.mois));
    // 16/11/2026 — la porte s'ouvre aussi quand une carte du coach parle (sans bilan de 6 mois) : « Ton parcours » garde tout.
    if (vue.parcours.phrase || vue.parcours.cartes > 0) cible.appendChild(blocParcours(vue.parcours));
    if (vue.revueDesBlocs.length) cible.appendChild(blocBlocsTermines(vue.revueDesBlocs));
    if (vue.winter) cible.appendChild(blocWinterArc(vue.winter));
  }

  // ── MOTEUR §9.23 (55-1) — LES RECORDS D'UN MOIS, et leur navigation ─────
  function navMois(vue, titre) {
    var nav = el('div', 'mois-nav');
    var av = el('button', 'discret mois-precedent', '\u2039');
    av.type = 'button';
    av.setAttribute('aria-label', 'Mois précédent');
    av.addEventListener('click', vue.surPrecedent);
    nav.appendChild(av);
    nav.appendChild(el('h2', 'titre-vue', titre));
    var ap = el('button', 'discret mois-suivant', '\u203a');
    ap.type = 'button';
    ap.setAttribute('aria-label', 'Mois suivant');
    if (vue.surSuivant) ap.addEventListener('click', vue.surSuivant);
    else ap.disabled = true;
    nav.appendChild(ap);
    return nav;
  }
  function carteMois(titre) {
    var c = el('div', 'carte-mois');
    if (titre) c.appendChild(el('h3', null, titre));
    return c;
  }
  // Une ligne qui s'ouvre (`surOuvrir`) est un vrai bouton : un lecteur d'écran l'annonce, le clavier l'atteint.
  function ligneMois(gauche, droite, surOuvrir) {
    var l = el(surOuvrir ? 'button' : 'div', 'ligne-mois' + (surOuvrir ? ' lien' : ''));
    if (surOuvrir) { l.type = 'button'; l.addEventListener('click', surOuvrir); }
    l.appendChild(typeof gauche === 'string' ? el('span', null, gauche) : gauche);
    l.appendChild(typeof droite === 'string' ? el('span', null, droite) : droite);
    return l;
  }
  // 98 (BILANS-V1) — l'ancien bilan du mois (`rendreBilanMois`) n'existe plus : la story du mois le remplace
  // (`annee.js`), et en reprend les records et les paris.

  // LES RECORDS D'UN MOIS : une ligne par série médaillée, qui mène à sa
  // séance.
  function rendreRecordsDuMois(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.appendChild(navMois(vue, 'Records \u2014 ' + vue.titre));
    if (!vue.records.length) {
      cible.appendChild(el('p', 'vide', vue.vide || 'Aucun record.'));
      return;
    }
    // Le total, puis une seule liste, dans l'ordre reçu (`faits.recordsDuMois`) : rien n'est recompté.
    cible.appendChild(el('p', 'medailles-total', vue.records.length + (vue.records.length > 1 ? ' médailles' : ' médaille')));
    if (vue.indice) cible.appendChild(el('p', 'medailles-indice', 'Touche une médaille pour la prendre en main.'));
    var c = carteMois(null);
    c.classList.add('medailles-liste');
    vue.records.forEach(function (x) {
      // 26/12/2026 — la médaille se prend en main (`surPrendre`) ; la ligne ouvre la séance, comme avant.
      var r = el('div', 'medaille-rang'), m = el('button', 'medaille-prendre'), quoi = el('span', null, x.texte);
      m.type = 'button';
      m.setAttribute('aria-label', 'Prendre la médaille en main\u00a0: ' + x.texte);
      m.appendChild(medailleGravee());
      m.addEventListener('click', function () { vue.surPrendre(x); });
      r.appendChild(m);
      quoi.appendChild(typesDeMedaille(x.types));
      r.appendChild(ligneMois(quoi, el('span', 'gris', x.date), function () { vue.surSeance(x.seanceId); }));
      c.appendChild(r);
    });
    cible.appendChild(c);
  }
  // La petite médaille d'une ligne : une barre gravée dans l'or, décorative.
  function medailleGravee() {
    var m = el('span', 'medaille-gravee'), d = svg('svg', null, { viewBox: '0 0 18 18', focusable: 'false' });
    m.setAttribute('aria-hidden', 'true');
    d.appendChild(svg('path', null, { d: 'M6 9h6M5 5.5v7M13 5.5v7M2.5 7.5v3M15.5 7.5v3' }));
    m.appendChild(d);
    return m;
  }
  // UNE MÉDAILLE EN MAIN (26/12/2026, delta `2026-12-26-medaille-en-main.md`). `x` : { nom, mesure, types, date, avant, dos } ; `surRetourner` agit sur la
  // médaille que l'app pose dans l'hôte rendu.
  function rendreMedaille(cible, x, gestes) {
    vider(cible);
    var hote = el('div', 'medaille-scene');
    cible.appendChild(hote);
    var tourner = el('button', 'medaille-tourner', 'Touche pour la retourner');
    tourner.type = 'button';
    tourner.addEventListener('click', gestes.surRetourner);
    cible.appendChild(tourner);
    var nom = el('h3', 'medaille-nom', x.nom);
    nom.id = 'medaille-nom';
    cible.appendChild(nom);
    cible.appendChild(el('p', 'medaille-serie', x.mesure + ' \u00b7 ' + x.date));
    cible.appendChild(typesDeMedaille(x.types));
    if (x.avant) cible.appendChild(el('p', 'medaille-avant', x.avant));
    var s = el('button', 'medaille-seance', 'Voir la séance');
    s.type = 'button';
    s.addEventListener('click', gestes.surSeance);
    cible.appendChild(s);
    var f = el('button', 'fermer', 'Fermer');
    f.type = 'button';
    f.addEventListener('click', gestes.surFermer);
    cible.appendChild(f);
    f.focus({ preventScroll: true });
    return hote;
  }

  // ── Sélecteur de période, en pastilles ──────────────────────────────────
  function rendrePeriodes(cible, periodes, choisie, surChoix) {
    if (!cible) return;
    vider(cible);
    var barre = el('div', 'periodes');
    periodes.forEach(function (p) {
      var b = el('button', 'periode' + (p.cle === choisie ? ' actif' : ''), p.libelle);
      b.type = 'button';
      b.setAttribute('aria-pressed', p.cle === choisie ? 'true' : 'false');
      b.addEventListener('click', function () { surChoix(p.cle); });
      barre.appendChild(b);
    });
    cible.appendChild(barre);
  }

  // ── Le radar de répartition (ECRAN-SAISIE §7 bis.17) ────────────────────
  //
  // Huit zones sur un octogone, période courante contre période précédente.
  // AUCUNE FLÈCHE VERTE OU ROUGE, aucun pourcentage de variation coloré : deux
  // périodes se comparent, elles ne se jugent pas (CADRAGE-V2 §3.1 bis) — un
  // mois plus court n'est pas un échec, et l'app ne connaît pas la raison.
  // La période précédente est en gris neutre, la courante en accent.
  var RAYON = 92;
  var CENTRE = { x: 150, y: 112 };
  var CADRE = { largeur: 300, hauteur: 240 };
  // Les étiquettes, dans l'ordre géométrique de THPeriode.ORDRE.
  var ANCRES = [
    { x: 0, y: -100, ancre: 'middle' },      // haut
    { x: 72, y: -66, ancre: 'start' },       // haut-droite
    { x: 100, y: 4, ancre: 'start' },        // droite
    { x: 72, y: 76, ancre: 'start' },        // bas-droite
    { x: 0, y: 108, ancre: 'middle' },       // bas
    { x: -72, y: 76, ancre: 'end' },         // bas-gauche
    { x: -100, y: 4, ancre: 'end' },         // gauche
    { x: -72, y: -66, ancre: 'end' }         // haut-gauche
  ];

  // Coupe un nom à l'espace qui laisse les deux lignes les plus courtes ; un seul mot reste entier.
  function enDeuxLignes(nom) {
    var mots = String(nom).split(' '), mieux = [String(nom)], long = Infinity;
    for (var i = 1; i < mots.length; i++) {
      var a = mots.slice(0, i).join(' '), b = mots.slice(i).join(' ');
      if (Math.max(a.length, b.length) < long) { long = Math.max(a.length, b.length); mieux = [a, b]; }
    }
    return mieux;
  }

  function rendreRadar(cible, comparaison, periode, geometrie) {
    if (!cible) return;
    vider(cible);
    if (!comparaison || comparaison.vide) {
      cible.appendChild(el('p', 'semaine-vide', 'Aucune série de travail sur ces deux périodes.'));
      return;
    }

    var cadre = el('div', 'radar');
    var dessin = svg('svg', null, {
      viewBox: '0 0 ' + CADRE.largeur + ' ' + CADRE.hauteur,
      role: 'img',
      'aria-label': 'Répartition du volume par zone, ' + periode.courante + ' contre ' + periode.precedente
    });
    var g = svg('g', null, { transform: 'translate(' + CENTRE.x + ',' + CENTRE.y + ')' });

    // Grille : quatre anneaux, sans graduation chiffrée. Le radar donne une
    // FORME, pas des valeurs — les valeurs sont dans le relevé au-dessus et
    // dans les cartes en dessous.
    [1, 0.75, 0.5, 0.25].forEach(function (f) {
      g.appendChild(svg('polygon', 'radar-grille', { points: listePoints(geometrie.hexagone(RAYON * f)) }));
    });
    geometrie.hexagone(RAYON).forEach(function (p) {
      g.appendChild(svg('line', 'radar-axe', { x1: 0, y1: 0, x2: p.x, y2: p.y }));
    });

    var valeursP = comparaison.zones.map(function (z) { return z.precedente; });
    var valeursC = comparaison.zones.map(function (z) { return z.courante; });
    // La PRÉCÉDENTE d'abord : dessinée dessous, elle ne masque pas la courante.
    g.appendChild(svg('polygon', 'radar-prec',
      { points: listePoints(geometrie.polygone(valeursP, comparaison.max, RAYON)) }));
    g.appendChild(svg('polygon', 'radar-cour',
      { points: listePoints(geometrie.polygone(valeursC, comparaison.max, RAYON)) }));

    comparaison.zones.forEach(function (z, i) {
      var a = ANCRES[i] || ANCRES[0];
      var t = svg('text', 'radar-et', { x: a.x, y: a.y, 'text-anchor': a.ancre });
      // Un nom de plusieurs mots (« Fessiers et ischios ») tient sur deux lignes : sur une seule, il sortait du dessin.
      var lignes = enDeuxLignes(z.libelle);
      if (lignes.length < 2) t.textContent = z.libelle;
      else lignes.forEach(function (mots, k) {
        var ts = svg('tspan', null, { x: a.x, dy: k ? '1.15em' : '-0.55em' });
        ts.textContent = mots;
        t.appendChild(ts);
      });
      g.appendChild(t);
    });

    dessin.appendChild(g);
    cadre.appendChild(dessin);

    var legende = el('div', 'radar-lg');
    [['cour', periode.courante], ['prec', periode.precedente]].forEach(function (paire) {
      var item = el('span', 'radar-lg-item');
      item.appendChild(el('i', 'puce-' + paire[0], ''));
      item.appendChild(doc.createTextNode(paire[1]));
      legende.appendChild(item);
    });
    cadre.appendChild(legende);
    cible.appendChild(cadre);
  }

  // Quatre cartes de contexte. La valeur précédente est écrite EN TOUTES
  // LETTRES sous la courante — « 19 sur la période précédente » — plutôt qu'en
  // écart : un écart demande un signe, un signe appelle une couleur, et une
  // couleur est un verdict.
  function rendreCartesPeriode(cible, cartes, periode) {
    if (!cible) return;
    vider(cible);
    if (!cartes || !cartes.length) return;
    var grille = el('div', 'cartes-per');
    cartes.forEach(function (c) {
      var carte = el('div', 'carte-per');
      carte.appendChild(el('div', 'carte-k', c.libelle));
      carte.appendChild(el('div', 'carte-v', nombreFr(c.courante)));
      carte.appendChild(el('div', 'carte-d', nombreFr(c.precedente) + ' ' + periode.avant));
      grille.appendChild(carte);
    });
    cible.appendChild(grille);
  }

  // ── Le poids de corps ───────────────────────────────────────────────────
  //
  // Une courbe descriptive : pas de ligne d'objectif, pas de zone colorée
  // « bien / insuffisant », pas de projection. Elle décrit, elle ne juge pas.
  // `options` (carnet corporel, étape 2) : la MÊME courbe sert aux mensurations — `{ titre, unite, pluriel, vide }` ; sans options,
  // c'est la courbe du poids de corps, mot pour mot.
  function rendreCourbePoids(cible, courbe, options) {
    if (!cible) return;
    vider(cible);
    var o = options || {};
    var unite = o.unite || 'kg';
    var pluriel = o.pluriel || 'pesées';
    var texteMesure = function (v) { return unite === 'kg' ? M().kgTexte(v) : M().nombreTexte(v, 1) + '\u00a0' + unite; };
    if (!courbe || courbe.points.length < 2) {
      cible.appendChild(el('p', 'semaine-vide', courbe && courbe.points.length === 1
        ? (o.un || 'Une seule pesée sur cette période.')
        : (o.vide || 'Aucune pesée sur cette période.')));
      return;
    }

    var cadre = el('div', 'graphe');
    var tete = el('div', 'graphe-tete');
    tete.appendChild(el('span', 'graphe-q', o.titre || 'Poids de corps'));
    var v = el('span', 'graphe-v', M().nombreTexte(courbe.points[courbe.points.length - 1].poids, 1));
    v.appendChild(el('small', null, unite));
    tete.appendChild(v);
    cadre.appendChild(tete);

    // `preserveAspectRatio="none"` : l'étirement horizontal est voulu, c'est
    // lui qui donne toute la largeur au temps. Les points, eux, sont déjà
    // placés à la date (THPoids.courbe) — l'étirement ne change pas leur ordre
    // ni leurs écarts relatifs.
    var dessin = svg('svg', null, {
      viewBox: '0 0 ' + courbe.largeur + ' ' + courbe.hauteur,
      preserveAspectRatio: 'none', role: 'img',
      'aria-label': courbe.points.length + ' ' + pluriel + ', de ' + M().nombreTexte(courbe.min) +
        ' à ' + texteMesure(courbe.max)
    });
    dessin.appendChild(svg('polyline', 'courbe-trait', { points: listePoints(courbe.points) }));
    var dernier = courbe.points[courbe.points.length - 1];
    dessin.appendChild(svg('circle', 'courbe-pt', { cx: dernier.x, cy: dernier.y, r: 3.5 }));
    cadre.appendChild(dessin);

    var axe = el('div', 'graphe-axe');
    axe.appendChild(el('span', null, jour(courbe.debut, -1)));
    axe.appendChild(el('span', 'graphe-ampl',
      M().nombreTexte(courbe.min) + ' \u2013 ' + texteMesure(courbe.max)));
    axe.appendChild(el('span', null, jour(courbe.fin, -1)));
    cadre.appendChild(axe);
    cible.appendChild(cadre);
  }

  // 246 — la tendance du poids : une ligne de texte secondaire sous la courbe + sa note. Rien sans phrase. Aucune
  // couleur, aucune flèche, aucun calcul ici (`THPoids.tendance`).
  function rendreTendancePoids(cible, phrase, note) {
    if (!cible) return;
    vider(cible);
    if (!phrase) return;
    cible.appendChild(el('p', 'pesees-tendance', phrase));
    if (note) cible.appendChild(el('p', 'pesees-total', note));
  }

  // `options` (carnet corporel) : `{ titre, unite, pluriel, note }` — la même liste pour les mensurations ; sans options, les pesées.
  // `note` : dite sous la liste dès qu'un écart s'y lit (deux mesures).
  function rendreListePesees(cible, pesees, total, options) {
    if (!cible) return;
    vider(cible);
    if (!pesees || !pesees.length) return;
    var o = options || {};
    var unite = o.unite || 'kg';
    cible.appendChild(el('div', 'section-t', o.titre || 'Dernières pesées'));
    var liste = el('div', 'pesees');
    pesees.forEach(function (p) {
      var ligne = el('div', 'pesee-l');
      ligne.appendChild(el('span', 'pesee-d', jour(p.date, -1)));
      ligne.appendChild(el('span', 'pesee-p', unite === 'kg' ? M().kgTexte(p.poids) : M().nombreTexte(p.poids, 1) + '\u00a0' + unite));
      ligne.appendChild(el('span', 'pesee-g', p.graisse === null || p.graisse === undefined ? '' : M().pourcentTexte(p.graisse, 1)));
      ligne.appendChild(el('span', 'pesee-e', p.ecart === null ? '' : signe(p.ecart)));
      liste.appendChild(ligne);
    });
    cible.appendChild(liste);
    if (total > pesees.length) {
      cible.appendChild(el('p', 'pesees-total', total + ' ' + (o.pluriel || 'pesées') + ' en tout.'));
    }
    if (o.note && pesees.some(function (p) { return p.ecart !== null && p.ecart !== undefined; })) cible.appendChild(el('p', 'pesees-total', o.note));
  }

  // ══ LA SÉANCE EN COURS (chantier 22) ═════════════════════════════════════

  function S() { return racine.THSeance; }

  // « 47 min » sous une heure, « 1 h 12 » au-delà (« 1 h » à l'heure pile). Le formateur unique des durées
  // (`Modele.dureeEnMinutes`, MOTEUR §9.51 quater) : « 72 min » ne se lit pas d'un coup d'œil entre deux séries.
  function libelleDuree(minutes) { return M().dureeEnMinutes(minutes); }

  // La durée de la barre, réécrite SUR PLACE : le texte du nœud, rien d'autre. On
  // ne touche au DOM que si la valeur change (un nœud réécrit pour rien fait
  // clignoter un lecteur d'écran). Renvoie vrai si la barre portait une durée.
  function majDureeBandeau(cible, debut, maintenant) {
    var ch = cible && cible.querySelector ? cible.querySelector('.bandeau-ch[data-suite]') : null;
    if (!ch) return false;
    var texte = libelleDuree(S().minutesEcoulees(debut, maintenant)) + ch.getAttribute('data-suite');
    if (ch.textContent !== texte) ch.textContent = texte;
    return true;
  }

  // 219 — l'état d'envoi sous la durée : un nœud à part (la durée reste UN SEUL nœud), écrit sur place, vide = masqué.
  function majEnvoiBandeau(cible, texte) {
    var n = cible && cible.querySelector ? cible.querySelector('.bandeau-envoi') : null;
    if (!n) return false;
    var t = texte || '';
    var change = n.textContent !== t;
    if (change) n.textContent = t;
    n.hidden = !t;
    return change;
  }

  function rendreBandeauSeance(cible, vue) {
    vider(cible);

    // ⚠️ LE MODE SÉLECTION PREND LE BANDEAU (§5.7). Pendant qu'on choisit avec
    // qui grouper, l'écran ne sert qu'à ça : la consigne remplace le titre, et
    // « Annuler » est la seule autre sortie. Laisser « Terminer » sous la main
    // à ce moment-là, c'est proposer de finir sa séance par erreur.
    if (vue.selection !== null && vue.selection !== undefined) {
      var c = el('div', 'bandeau-t');
      c.appendChild(el('div', 'bandeau-nom', 'Grouper avec…'));
      c.appendChild(el('div', 'bandeau-ch', 'Touche le bloc à joindre'));
      cible.appendChild(c);
      var an = el('button', 'discret', 'Annuler');
      an.type = 'button';
      an.addEventListener('click', vue.surAnnulerSelection);
      cible.appendChild(an);
      return;
    }

    // 204 (maquette « Séance en salle ») — LA SÉANCE EN COURS PREND TOUT L'ÉCRAN : « ⌄ » en tête réduit la séance (les onglets
    // reviennent), puis le titre, le « ⋯ » de la séance (Modifier, S'entraîner ensemble) et « Terminer », bouton principal de 48 px.
    // En correction d'une séance passée (`edition`), il n'y a rien à réduire : les onglets restent.
    // Le mode Réorganiser n'a que deux sorties, dans son pied : « Annuler » et « Enregistrer ».
    if (typeof vue.surReduire === 'function' && !vue.edition && !vue.modifier) {
      var red = el('button', 'bandeau-pt bandeau-reduire', '\u2304');
      red.type = 'button';
      red.setAttribute('aria-label', 'Réduire la séance');
      red.title = 'Réduire la séance';
      red.addEventListener('click', vue.surReduire);
      cible.appendChild(red);
    }
    var t = el('div', 'bandeau-t');
    // 23/12/2026 — le nom ouvre la fiche de la routine ; une séance sans routine garde un nom qui ne se touche pas.
    if (vue.surRoutine && !vue.modifier) {
      var nom = el('button', 'bandeau-nom bandeau-routine', vue.titre + ' \u203a');
      nom.type = 'button';
      nom.setAttribute('aria-label', vue.titre + ' : voir la routine');
      nom.addEventListener('click', vue.surRoutine);
      t.appendChild(nom);
    } else t.appendChild(el('div', 'bandeau-nom', vue.titre));
    // ⚠️ ECRAN-SAISIE §7 octies bis (62) — LA DURÉE AVANCE SEULE, SANS REDESSINER.
    // Le texte reste UN SEUL nœud (« 12 min · 3 séries de travail », comme avant la
    // barre : le relevé du texte visible n'y voit rien changer) ; `data-suite` garde
    // la fin de la phrase, et `majDureeBandeau` réécrit le seul début, à la minute,
    // sans rappeler le rendu de la séance — qui reconstruirait les blocs et ferait
    // perdre le focus d'un champ en cours de saisie.
    //
    // §7 octies.2 — en modification, le temps écoulé n'a plus de sens : la
    // séance date d'avant-hier, et « 3 240 min » ne dirait rien à personne. Pas de
    // `data-suite` : rien à rafraîchir.
    // ⚠️ `travail`, PAS `validees` (chantier 39, C1). Le même mot portait trois
    // comptes sur cinq écrans : 4 chauffes + 2 séries de travail s'affichaient
    // « 6 » ici et sur l'écran de fin, « 2 » sur la carte et la barre. Les
    // chauffes ne sont pas des séries de travail — et `Seance.compter().travail`
    // existe depuis le chantier 22 sans que personne le lise.
    var nT = vue.compte.travail;
    var suite = nT + ' série' + (nT > 1 ? 's' : '') + ' de travail';
    var ch = el('div', 'bandeau-ch num');
    if (vue.edition) {
      ch.textContent = 'Modification \u00b7 ' + suite;
    } else {
      // Lot 2 (n° 2, 25/11/2026) — « 34 min · 7 sur 12 séries » : les séries de travail faites sur celles que la séance contient aujourd'hui
      // (`Seance.compter().prevues`, le formateur `Modele.avancementDeSeance`). Une séance sans série prévue garde « N séries de travail ».
      var avance = M().avancementDeSeance(nT, vue.compte.prevues);
      ch.setAttribute('data-suite', ' \u00b7 ' + (avance || suite));
      ch.textContent = libelleDuree(S().minutesEcoulees(vue.debut, Date.now())) + ' \u00b7 ' + (avance || suite);
    }
    t.appendChild(ch);
    var envoi = el('div', 'bandeau-envoi', vue.envoi || '');
    envoi.hidden = !vue.envoi;
    t.appendChild(envoi);
    var montre = el('div', 'bandeau-montre');   // le signe de la montre : `rendreSigneMontre` l'écrit et l'efface
    montre.hidden = true;
    t.appendChild(montre);
    cible.appendChild(t);

    // §5.3 — Modifier replie la séance sur une ligne par bloc. Il ne remplace
    // pas les menus (§5 bis) : il sert au réordonnancement multiple et à la vue
    // d'ensemble qui manque pendant qu'on s'entraîne. 204 — il vit dans le « ⋯ » de la séance ; le mode ouvert, le bandeau ne garde que
    // le titre : les sorties sont dans le pied, et « Terminer » (la séance) n'y est pas.
    if (vue.modifier) return;
    if (typeof vue.surMenu === 'function') {
      var pts = el('button', 'bandeau-pt bandeau-menu', '\u22ef');
      pts.type = 'button';
      pts.setAttribute('aria-label', 'Actions de la séance');
      pts.title = 'Actions de la séance';
      pts.addEventListener('click', vue.surMenu);
      cible.appendChild(pts);
    }

    // 26/12/2026 (écrans légers) — un seul « Terminer » plein : celui du bas tant qu'il reste une série, celui-ci quand tout est coché.
    var b = el('button', 'bandeau-fin ' + (!vue.edition && S().toutEstCoche(vue.compte) ? 'principal' : 'discret'), vue.edition ? 'Enregistrer' : 'Terminer');
    b.type = 'button';
    b.addEventListener('click', vue.surTerminer);
    cible.appendChild(b);
  }

  // Le numéro porte le TYPE de la série (§3 bis.1) : les quatre valeurs de
  // `sets.type_serie` sont couvertes sans un champ de plus. Le compte de travail
  // n'avance que sur les séries de travail — une chauffe ne prend pas un numéro.
  // ⚠️ §7 undecies.1 — LA CHAUFFE SE LIT EN UNE DEMI-SECONDE. Même forme carrée
  // que les séries de travail, distinguée par la TEINTE : la colonne garde son
  // rythme, ce qui compte sur une colonne qu'on parcourt verticalement. Dans un
  // superset le badge porte la LETTRE de son exercice (voir `etiquetteDeSerie`) ;
  // hors superset, la lettre du type.
  // 30/12/2026 (Aurélien) — UNE LETTRE PAR TYPE : C chauffe (« W » n'était compris de personne qui débute), D dégressive, E à l'échec, T test, L plus légère.
  // La croix ne dit plus un type mais un résultat : une tentative à 0 rep. Une série de travail ordinaire garde son numéro.
  var ETIQUETTE_TYPE = {
    echauffement: { texte: 'C', classe: 'c' },
    degressive: { texte: 'D', classe: 'd' },
    echec: { texte: 'E', classe: '' },
    test: { texte: 'T', classe: '' },
    recul: { texte: 'L', classe: '' },
    // 185 (v2_116) — « Non, ne compte pas » : gardée au journal, hors du calcul.
    hors_calcul: { texte: '–', classe: 'h' }
  };
  // Le type qui s'AFFICHE : une série hors calcul garde son type en base (travail), mais se montre à part.
  function typeAffiche(s) { return s && s.horsCalcul ? 'hors_calcul' : (s && s.type_serie); }

  var TENTATIVE_MANQUEE = { texte: '✕', classe: 'x' };
  // L'étiquette d'une série hors superset. `null` : une série de travail ordinaire, elle porte son numéro.
  function etiquetteDuType(s) {
    var type = typeAffiche(s);
    if (M().lireNombre(s.reps) === 0 && ['echec', 'test', 'recul'].indexOf(type) >= 0) return TENTATIVE_MANQUEE;
    return ETIQUETTE_TYPE[type] || null;
  }

  // Un champ de saisie numérique. Il MUTE l'état sans redessiner : re-rendre à
  // chaque frappe arracherait le focus et le clavier d'Android avec lui.
  // La valeur fantôme s'affiche en gris quand rien n'est saisi — on valide sans
  // rien taper quand c'est juste (§3 bis.3).
  // ⚠️ LE PAVÉ DE CHRONOMÉTRAGE (§3 ter.2 bis).
  //
  // Les chiffres entrent par la DROITE et poussent les autres vers la gauche.
  // Le champ n'accepte donc RIEN d'autre qu'un chiffre et l'effacement : tout
  // le reste — collage, sélection, point, virgule — est refusé à la source, par
  // `beforeinput`. C'est ce qui rend l'état sûr : la valeur affichée est
  // toujours exactement `formatChrono(dureeDeChiffres(tampon))`.
  //
  // Le tampon vit sur le nœud (`dataset.chiffres`) et NON dans l'état de la
  // séance : il ne sert qu'à la frappe en cours, et il se recompose depuis la
  // valeur au rendu suivant. Le détail qui l'impose est dans `modele.js` —
  // « 6350 » et « 10350 » valent la même durée mais ne se poursuivent pas
  // pareil au chiffre suivant.
  // ⚠️ `options.max` ET `options.libelle` SONT FACULTATIFS. Sans eux, le pavé
  // est exactement celui du chantier 25 — c'est ce qui permet à l'éditeur de
  // routine de l'appeler au lieu d'en écrire un second (§7 quaterdecies.2).
  // 23/12/2026 (revue des écrans, L24) — LE NOM D'UNE CASE POUR UN LECTEUR D'ÉCRAN : ce qu'on y tape, et la série, par l'étiquette que l'œil voit à
  // gauche de la ligne (« Charge, série 2 », « Répétitions, série A1 »). Le mot vient de la table des champs (`Modele.motDeChamp`).
  function nomDeCase(champ, nature, etiquette) { return M().motDeChamp(champ, nature) + ', série ' + etiquette; }
  function champChrono(classe, secondes, fantomeVal, surSaisie, options) {
    var o = options || {};
    var vide = secondes === null || secondes === undefined;
    var enveloppe = el('div', classe + ' chrono' + (vide && fantomeVal !== null &&
      fantomeVal !== undefined ? ' fantome' : ''));
    var input = doc.createElement('input');
    input.type = 'text';
    // `numeric` et non `decimal` : il n'y a ni virgule ni point à taper ici, et
    // un clavier qui les propose invite à une saisie que le champ refusera.
    input.inputMode = 'numeric';
    input.setAttribute('aria-label', o.libelle || 'Durée, en heures, minutes et secondes');
    input.dataset.chiffres = M().chiffresDeDuree(vide ? null : secondes);
    input.value = vide ? '' : M().formatChrono(secondes);
    if (vide && fantomeVal !== null && fantomeVal !== undefined) {
      input.placeholder = M().formatChrono(fantomeVal);
    }

    function rendre() {
      var v = M().dureeDeChiffres(input.dataset.chiffres);
      input.value = v === null ? '' : M().formatChrono(v);
      surSaisie(v);
    }

    input.addEventListener('beforeinput', function (e) {
      // Tout passe par ici, et rien ne passe autrement : `preventDefault` est
      // inconditionnel. Un `inputType` inconnu (collage, dictée, correction
      // automatique) ne fait donc rien plutôt que d'écrire n'importe quoi.
      e.preventDefault();
      // ⚠️ UNE SÉLECTION VEUT DIRE « REMPLACE ÇA ».
      //
      // Le pavé n'a pas de curseur : les chiffres entrent toujours par la
      // droite. Ignorer la sélection donnait donc une valeur silencieusement
      // fausse — tout sélectionner puis taper `9` AJOUTAIT le 9 à la durée
      // existante au lieu de la remplacer. Le pavé n'ayant pas de notion de
      // sélection partielle, toute sélection vaut « on recommence ».
      var selection = input.selectionStart !== input.selectionEnd;
      if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteContentForward' ||
          e.inputType === 'deleteWordBackward' || e.inputType === 'deleteByCut') {
        var apresEffacement = selection ? '' : M().retirerChiffreDuree(input.dataset.chiffres);
        // Effacer un champ DÉJÀ vide ne change rien : le dire quand même
        // coûterait une écriture disque et un envoi réseau par appui.
        if (apresEffacement === input.dataset.chiffres) return;
        input.dataset.chiffres = apresEffacement;
        return rendre();
      }
      // ⚠️ `insertText` ET RIEN D'AUTRE — surtout pas `insertCompositionText`.
      //
      // Un clavier qui compose (Samsung, dictée, suggestion au glissé) livre la
      // composition ENTIÈRE à chaque événement, pas le caractère ajouté : taper
      // `5` puis `0` émet « 5 » puis « 50 », et poser les deux reviendrait à
      // saisir « 5 5 0 ». Pire, `preventDefault()` ne retient pas une
      // composition. Reproduit en navigateur réel à la revue de ce chantier.
      //
      // On ne traite donc que la frappe franche. Sur un clavier qui compose,
      // rien n'entre — ce qui est sûr — et l'écouteur `input` ci-dessous remet
      // l'affichage sur le tampon. `inputMode="numeric"` rend le cas très
      // improbable : un pavé numérique ne compose pas.
      if (e.inputType !== 'insertText') return;
      var texte = String(e.data === null || e.data === undefined ? '' : e.data);
      // ⚠️ ON NE REMPLACE QUE SI QUELQUE CHOSE REMPLACE.
      //
      // La sélection part d'un tampon vide — « remplace ça » — mais vider
      // d'abord et poser ensuite effaçait la durée quand le caractère était
      // REFUSÉ : tout sélectionner puis taper une virgule perdait « 13:00 ».
      // On construit donc à côté, et on ne commet que si au moins un chiffre
      // est entré.
      var base = selection ? '' : input.dataset.chiffres;
      var suite = base, pose = false;
      // Un clavier peut livrer plusieurs caractères d'un coup : on les pose un
      // par un, dans l'ordre, exactement comme s'ils étaient tapés.
      for (var i = 0; i < texte.length; i++) {
        var apres = M().poserChiffreDuree(suite, texte[i], o.max);
        if (apres !== suite) pose = true;
        suite = apres;
      }
      if (!pose) return;
      input.dataset.chiffres = suite;
      rendre();
    });

    // Ceinture et bretelles : si `beforeinput` n'était pas annulable — certains
    // claviers, certaines dictées — le navigateur insérerait quand même son
    // caractère PAR-DESSUS ce qu'on vient d'écrire. On réaffirme donc
    // l'invariant après coup : ce qui s'affiche est toujours le tampon, jamais
    // ce que le navigateur a cru bon d'ajouter.
    input.addEventListener('input', function () {
      var v = M().dureeDeChiffres(input.dataset.chiffres);
      var attendu = v === null ? '' : M().formatChrono(v);
      if (input.value !== attendu) input.value = attendu;
    });

    enveloppe.appendChild(input);
    return enveloppe;
  }

  // Un champ de texte libre — note d'exercice, note de série, titre, salle.
  // Il MUTE l'état sans redessiner, pour la même raison que les champs
  // numériques : re-rendre à chaque frappe arracherait le focus, et le clavier
  // d'Android avec lui.
  //
  // `max` n'est pas décoratif là où il est posé : `sessions.salle` porte un
  // CHECK de 1 à 60 caractères, et un dépassement remonterait en 23514 — que la
  // file classe DÉFINITIVE. Le champ empêche donc ce que le modèle tronque.
  function champTexte(etiquette, valeur, options, surSaisie) {
    var o = options || {};
    var env = el('label', 'champ-texte');
    env.appendChild(el('span', '', etiquette));
    var n = doc.createElement(o.lignes ? 'textarea' : 'input');
    if (o.lignes) n.rows = o.lignes; else n.type = 'text';
    if (o.max) n.maxLength = o.max;
    if (o.placeholder) n.placeholder = o.placeholder;
    n.value = (valeur === null || valeur === undefined) ? '' : String(valeur);
    if (o.garde) n.setAttribute('data-garde', '');
    n.addEventListener('input', function () { surSaisie(n.value); });
    env.appendChild(n);
    return env;
  }

  // CE QUI SE PERDRAIT EN FERMANT UNE FEUILLE : un champ où l'on écrit, sauf une recherche et ce qui se garde à chaque lettre (`data-garde`).
  function champAPerdre(n) {
    if (!n || n.hasAttribute('data-garde')) return false;
    return n.tagName === 'TEXTAREA' || (n.tagName === 'INPUT' && ['text', 'number', 'email', 'tel', 'url', 'password', 'date'].indexOf(n.type) >= 0);
  }
  function saisieAPerdre(noeud) {
    return Array.prototype.some.call(noeud.querySelectorAll('input, textarea'), function (n) { return champAPerdre(n) && n.value.trim() !== ''; });
  }
  var PHRASE_SAISIE_A_PERDRE = 'Ce que tu viens de saisir n’est pas gardé. Ferme encore une fois pour l’abandonner.';
  // La phrase se pose juste au-dessus de « Fermer », hors du contenu : un redessin de la feuille ne l'efface pas.
  function direLaSaisieDuVoile(noeud, dire) {
    if (!noeud) return;
    var p = noeud.querySelector('.voile-alerte');
    if (!dire) { if (p) p.parentNode.removeChild(p); return; }
    if (p) return;
    p = el('p', 'voile-alerte', PHRASE_SAISIE_A_PERDRE);
    p.setAttribute('role', 'alert');
    var fen = noeud.querySelector('.fen');
    fen.insertBefore(p, fen.querySelector(':scope > .fermer'));
  }

  // `options.indication` : un texte à montrer dans un champ VIDE qui n'a pas
  // de fantôme — la fourchette de reps de la ligne proposée (§9.14, ECRAN
  // §3.2). Ce n'est pas une valeur : rien ne la recopie à la validation.
  // `options.surQuitte` : la sortie du champ (`change`), pour redessiner après
  // une correction sans voler le focus à chaque frappe.
  function champSerie(classe, valeur, fantomeVal, suffixe, surSaisie, options) {
    var o = options || {};
    var vide = valeur === null || valeur === undefined;
    var indication = vide && (fantomeVal === null || fantomeVal === undefined) && o.indication
      ? o.indication : null;
    var enveloppe = el('div', classe + (vide && fantomeVal !== null && fantomeVal !== undefined
      ? ' fantome' : '') + (indication ? ' indication' : ''));
    var input = doc.createElement('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.value = vide ? '' : nombreFr(valeur);
    var nomDit = o.nom || null;   // le nom de la case, pour un lecteur d'écran
    if (vide && fantomeVal !== null && fantomeVal !== undefined) {
      input.placeholder = nombreFr(fantomeVal) + (o.plus ? '+' : '');   // « 5+ » : la série de la semaine de test en mode « série » (MOTEUR §9.32)
      if (o.plus) nomDit = (nomDit ? nomDit + '\u00a0: ' : 'Reps\u00a0: ') + nombreFr(fantomeVal) + ' ou plus';   // 200-4 : « 5+ » se lit « 5 ou plus »
    } else if (indication) {
      input.placeholder = indication;
    }
    if (nomDit) input.setAttribute('aria-label', nomDit);
    if (o.garde) input.setAttribute('data-garde', '');
    // Prompt 131 (audit 130 n°8) — `options.max`, la borne du champ en unité de saisie
    // (`THModele.maxDeSaisie`) : au-delà, le chiffre tapé n'entre pas — comme au pavé de
    // la durée (§3 ter.2 ter). Le champ revient au dernier texte accepté, et rien n'est
    // écrit.
    var accepte = input.value;
    // 256 (D7) — le chiffre refusé SE DIT, sous le champ : « 300 km au plus » (--manque). Rien n'est écrit ; le message s'efface à la
    // frappe suivante acceptée ou à la sortie du champ.
    var dite = el('small', 'borne-dite');
    dite.hidden = true;
    dite.setAttribute('role', 'status');
    var tairePlafond = function () { dite.hidden = true; enveloppe.classList.remove('hors-borne'); };
    input.addEventListener('input', function () {
      if (o.max !== null && o.max !== undefined) {
        var n = M().lireNombre(input.value);
        if (n !== null && n > o.max) {
          input.value = accepte;
          dite.textContent = nombreFr(o.max) + (suffixe ? '\u00a0' + suffixe : '') + ' au plus';
          dite.hidden = false;
          enveloppe.classList.add('hors-borne');
          return;
        }
      }
      tairePlafond();
      accepte = input.value;
      surSaisie(input.value);
    });
    input.addEventListener('blur', tairePlafond);
    // Carnet (10/12/2026, relevé D2) — TOUCHER UNE CASE D'UNE SÉRIE VALIDÉE (`options.selectionne`) SÉLECTIONNE SON CHIFFRE : ce
    // qu'on tape le remplace. Une série pas encore validée garde le curseur (on continue une frappe : « 8 » puis « 5 », §7
    // quinvicies quinquies). Le curseur
    // posé là où tombait le doigt faisait « 89 » d'un « 8 » tapé devant « 9 ». Le téléphone pose son curseur après le focus :
    // on resélectionne au tour suivant, et le premier relâché après le focus ne désélectionne pas.
    // Une touche du clavier (une flèche, « Fin », un chiffre) dit ce que la personne veut : la resélection différée s'efface devant
    // elle (sinon, « Fin » puis « ⌫ » effaçait tout : vu au banc 0310).
    var vientDEntrer = false, clavierParle = false;
    var toutSelectionner = function () {
      if (clavierParle) return;
      try { if (doc.activeElement === input && input.value !== '') input.setSelectionRange(0, input.value.length); } catch (e) { /* champ sans sélection */ }
    };
    input.addEventListener('keydown', function () { clavierParle = true; });
    input.addEventListener('focus', function () {
      clavierParle = false;
      if (o.selectionne !== true || input.value === '') return;
      vientDEntrer = true;
      toutSelectionner();
      setTimeout(toutSelectionner, 0);
    });
    input.addEventListener('mouseup', function (e) {
      if (!vientDEntrer) return;
      vientDEntrer = false;
      e.preventDefault();
    });
    input.addEventListener('touchend', function () {
      if (!vientDEntrer) return;
      vientDEntrer = false;
      setTimeout(toutSelectionner, 0);
    });
    // 25/11/2026 (ECRAN-SAISIE §7 quinvicies quinquies, décision d'Aurélien) — la case des REPS : la touche d'action du clavier dit « OK »
    // (`enterkeyhint="done"`) et Entrée ferme le clavier (`blur`), RIEN d'autre : la série n'est pas validée (ni repos, ni coach, ni
    // vibration), la ligne reste modifiable ; la coche reste le seul geste qui valide. La `change` du blur redessine comme à toute sortie.
    if (o.ferme === true) {
      input.setAttribute('enterkeyhint', 'done');
      input.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        input.blur();
      });
    }
    if (typeof o.surQuitte === 'function') {
      input.addEventListener('change', function () { o.surQuitte(); });
    }
    enveloppe.appendChild(input);
    if (suffixe) enveloppe.appendChild(el('u', '', suffixe));
    enveloppe.appendChild(dite);
    return enveloppe;
  }

  // La case de kilos d'une chauffe à faire se remplit selon sa part de la 1re série (`vue.partDeLaChauffe`, le plan) ; `null` : rien.
  function poserLaPart(caseSerie, part) {
    caseSerie.classList.toggle('part', part !== null);
    if (part !== null) caseSerie.style.setProperty('--part', part + '%');
  }
  // 27/12/2026 — PENDANT LA FRAPPE d'une charge, les chauffes à faire du même exercice suivent sur place : le gris et le remplissage, sans redessiner (le focus et
  // la place des lignes ne bougent pas). Ce qu'on valide est ce qu'on lit. `fantome(iSerie)` et `part(iSerie, tapee)` viennent du plan.
  function majDesChauffes(racine, iExo, series, fantome, part) {
    (series || []).forEach(function (s, iSerie) {
      var rangee = racine.querySelector('.serie[data-iexo="' + iExo + '"][data-iserie="' + iSerie + '"]');
      if (!rangee || s.validee_a) return;
      var kilos = rangee.querySelector('[data-champ="charge_kg"]');
      if (kilos) poserLaPart(kilos, part(iSerie, s.charge_kg));
      if (M().typeDe(s) !== 'echauffement') return;
      var f = fantome(iSerie) || {};
      ['charge_kg', 'reps'].forEach(function (cle) {
        var c = rangee.querySelector('[data-champ="' + (cle === 'reps' ? 'reps' : 'charge_kg') + '"]'), input = c && c.querySelector('input');
        if (!input || input.value !== '') return;
        var v = f[cle] === undefined ? null : f[cle];
        input.placeholder = v === null ? '' : nombreFr(v);
        c.classList.toggle('fantome', v !== null);
      });
    });
  }

  // De la colonne à ce qu'on tape. `null` reste `null` : un champ vide n'est
  // pas un zéro.
  function enUniteDeSaisie(valeur, facteur) {
    if (valeur === null || valeur === undefined) return null;
    var n = Number(valeur);
    if (!isFinite(n)) return null;
    var f = Number(facteur) || 1;
    return f === 1 ? n : Math.round((n / f) * 100) / 100;
  }

  function texteEffort(serie) {
    if (serie.rpe !== null && serie.rpe !== undefined) return nombreFr(serie.rpe);
    // UNE écriture, les mots du bouton : le chiffre SEUL (30/12/2026, Aurélien : « −2 » se lisait « deux reps ratées »). Le titre « Effort » de la colonne le dit. Espaces insécables : la case fait 44 px.
    if (serie.ressenti) return serie.ressenti.replace('reste_', '').replace('3_plus', '3+').replace('3_5', '3\u00a0à\u00a05').replace('6_9', '6\u00a0à\u00a09').replace('10_plus', '10+');
    return '';
  }

  // ⚠️ LE GLISSEMENT LATÉRAL — la famille de geste qui a coûté trois chantiers.
  //
  // La règle qui le rend sûr : LA DIRECTION SE DÉCIDE UNE FOIS, au premier
  // mouvement qui dépasse le seuil, et ne change plus. Tant qu'elle n'est pas
  // décidée on ne préempte rien, donc le défilement vertical part normalement ;
  // une fois décidée horizontale, on appelle `preventDefault` et la page ne
  // bouge plus. C'est l'indécision qui fait les gestes qui se battent.
  //
  // Et il n'est JAMAIS le seul chemin : le menu du numéro porte « Supprimer ».
  // Un geste qui rate ne doit pas enfermer.
  var SEUIL = 12;      // px avant de décider de la direction
  var OUVERTURE = 84;  // px de découvert quand la ligne est ouverte

  function brancherGlissement(ligne, surSupprimer) {
    var x0 = 0, y0 = 0, sens = null, actif = false;

    ligne.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      x0 = e.clientX; y0 = e.clientY; sens = null; actif = true;
    });

    ligne.addEventListener('pointermove', function (e) {
      if (!actif) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (sens === null) {
        if (Math.abs(dx) < SEUIL && Math.abs(dy) < SEUIL) return;
        // Décidé une fois pour toutes. Vertical → on ne touche plus à rien.
        sens = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v';
        if (sens === 'v') { actif = false; return; }
        ligne.setPointerCapture(e.pointerId);
      }
      if (sens !== 'h') return;
      e.preventDefault();
      var d = Math.max(-OUVERTURE, Math.min(0, dx));
      ligne.firstChild.style.transform = 'translateX(' + d + 'px)';
    });

    function fin(e) {
      if (!actif) { remettre(); return; }
      actif = false;
      if (sens !== 'h') { remettre(); return; }
      var dx = e.clientX - x0;
      if (dx <= -OUVERTURE * 0.6) surSupprimer();
      else remettre();
    }
    function remettre() { ligne.firstChild.style.transform = ''; }

    ligne.addEventListener('pointerup', fin);
    ligne.addEventListener('pointercancel', function () { actif = false; remettre(); });
  }

  // ══ RÉORGANISER — UN GLISSEMENT À LA POIGNÉE (§7 vicies) ═════════════════
  //
  // ⚠️ UN SEUL COMPOSANT POUR TROIS SURFACES : la séance, l'éditeur de routine
  // et la bibliothèque. Ce qui varie est le CONTENU des rangées ; le geste, non.
  // Trois glissements auraient divergé le jour où l'un se corrige — c'est le
  // §2 undecies, et le glissement est précisément l'endroit où une divergence
  // ne se voit qu'au pouce.
  //
  // ⚠️ LA POIGNÉE ISOLE LE GESTE, ET C'EST TOUT LE DISPOSITIF DE SÛRETÉ. Le
  // glissement vertical a coûté trois chantiers sur le bouton retour, et le
  // §5.3 mesure qu'à 360 px deux poignées se confondent au pouce. Ici :
  //
  //   · `touch-action: none` sur la POIGNÉE SEULE (styles.css) — le navigateur
  //     ne lui vole plus le geste vertical ;
  //   · le reste de la rangée garde `pan-y` — donc le doigt posé ailleurs
  //     DÉFILE, et c'est la non-régression à vérifier explicitement ;
  //   · aucun seuil directionnel, aucune indécision : partir de la poignée EST
  //     la décision. `brancherGlissement` doit trancher une direction parce que
  //     sa surface de départ est toute la ligne ; ici la surface répond déjà.
  //
  // ⚠️ ON DÉPLACE LE NŒUD, ON NE REPEINT PAS, et on suit le doigt depuis le DOCUMENT. `insertBefore` sort la rangée du document un
  // instant : le navigateur lui retire alors toute capture du pointeur. Écouté sur la liste, un relâcher au-dessus d'une barre fixe (le pied
  // « Enregistrer », le bandeau de mise à jour) n'arrivait jamais : l'écran montrait un ordre, « Enregistrer » en écrivait un autre.
  var BORD_AUTO = 64;    // px depuis le bord où le défilement s'entraîne
  var PAS_AUTO = 10;     // px par battement

  function brancherReorganisation(conteneur, vue) {
    var pris = null, doigt = null, depart = 0, decal = 0, minuteur = null, dernierY = 0;

    function rangees() {
      return Array.prototype.filter.call(conteneur.children, function (n) {
        return n.getAttribute && n.getAttribute('data-cle') !== null;
      });
    }
    function ordre() {
      return rangees().map(function (n) { return n.getAttribute('data-cle'); });
    }
    // Le haut de la rangée SANS la translation en cours : c'est la seule
    // grandeur stable pendant qu'on la déplace.
    function hautPropre() {
      return pris.getBoundingClientRect().top - decal;
    }
    function poser() {
      pris.style.transform = decal ? 'translateY(' + decal + 'px)' : '';
    }

    // Une permutation à la fois : on compare le MILIEU de la rangée prise au
    // milieu de son voisin. Comparer les hauts ferait sauter deux crans sur des
    // rangées de hauteurs différentes — et un superset est plus haut.
    function permuter() {
      var r = pris.getBoundingClientRect();
      var milieu = r.top + r.height / 2;
      var avant = pris.previousElementSibling;
      var apres = pris.nextElementSibling;
      var cible = null, devant = null;
      if (avant && avant.getAttribute && avant.getAttribute('data-cle') !== null) {
        var ra = avant.getBoundingClientRect();
        if (milieu < ra.top + ra.height / 2) { cible = avant; devant = avant; }
      }
      if (!cible && apres && apres.getAttribute && apres.getAttribute('data-cle') !== null) {
        var rb = apres.getBoundingClientRect();
        if (milieu > rb.top + rb.height / 2) { cible = apres; devant = apres.nextSibling; }
      }
      if (!cible) return false;
      var avantTop = hautPropre();
      conteneur.insertBefore(pris, devant);
      // La rangée a changé de place dans le flux : on corrige l'origine pour
      // qu'elle reste EXACTEMENT sous le doigt. Sans ça elle saute d'une hauteur
      // à chaque permutation, et le geste devient impilotable.
      depart += hautPropre() - avantTop;
      decal = dernierY - depart;
      poser();
      return true;
    }

    // ⚠️ AUTANT DE PERMUTATIONS QUE LE DOIGT EN A FRANCHI. `permuter` n'en fait
    // qu'UNE : un pointeur qui saute deux rangées en un seul événement — un
    // glissement rapide, ou un `pointermove` avalé par une image perdue — n'en
    // déclencherait alors qu'une, et la rangée traînerait derrière le doigt.
    // Mesuré au banc : un glissement de deux crans n'en faisait qu'un.
    function rattraper() {
      var filet = 32;                       // un filet, pas une limite attendue
      while (filet-- > 0 && permuter()) { /* on recommence tant qu'on franchit */ }
    }

    function battre() {
      if (pris === null) return;
      var h = (doc.documentElement && doc.documentElement.clientHeight) || 0;
      var d = 0;
      if (dernierY < BORD_AUTO) d = -PAS_AUTO;
      else if (dernierY > h - BORD_AUTO) d = PAS_AUTO;
      if (!d) return;
      var avant = racine.scrollY || 0;
      racine.scrollBy(0, d);
      var fait = (racine.scrollY || 0) - avant;
      if (!fait) return;
      // La page a glissé sous le doigt : la rangée doit suivre le DOIGT, pas la
      // page. On rattrape l'écart sur l'origine, puis on re-teste les voisins.
      depart -= fait;
      decal = dernierY - depart;
      poser();
      rattraper();
    }

    function suivre(e) {
      if (pris === null || e.pointerId !== doigt) return;
      e.preventDefault();
      dernierY = e.clientY;
      decal = e.clientY - depart;
      poser();
      rattraper();
    }

    function relacher(e) {
      if (pris === null || e.pointerId !== doigt) return;
      doc.removeEventListener('pointermove', suivre);
      doc.removeEventListener('pointerup', relacher);
      doc.removeEventListener('pointercancel', relacher);
      if (minuteur) { clearInterval(minuteur); minuteur = null; }
      pris.classList.remove('pris');
      pris.style.transform = '';
      pris = null; decal = 0;
      if (vue && vue.surOrdre) vue.surOrdre(ordre());
    }

    conteneur.addEventListener('pointerdown', function (e) {
      if (pris !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      var p = e.target.closest && e.target.closest('.poignee');
      if (!p || !conteneur.contains(p)) return;
      var r = p.closest('[data-cle]');
      if (!r || r.parentNode !== conteneur) return;
      pris = r; doigt = e.pointerId; depart = e.clientY; dernierY = e.clientY; decal = 0;
      pris.classList.add('pris');
      doc.addEventListener('pointermove', suivre);
      doc.addEventListener('pointerup', relacher);
      doc.addEventListener('pointercancel', relacher);
      e.preventDefault();
      minuteur = setInterval(battre, 16);
    });

    return { ordre: ordre };
  }

  // La poignée. ⚠️ Elle porte `aria-hidden` : le glissement n'est pas accessible
  // au clavier, et les flèches ↑/↓ restent le chemin qui l'est. Un geste qui
  // rate ne doit pas enfermer — c'est la doctrine du glissement latéral, et elle
  // vaut deux fois ici.
  function poignee() {
    var p = el('div', 'poignee');
    p.setAttribute('aria-hidden', 'true');
    p.appendChild(el('span', '', '\u2261'));
    return p;
  }

  // Le pied du mode : plusieurs déplacements, UN enregistrement (§7 vicies.1).
  function rendrePiedReorganisation(cible, vue) {
    vider(cible);
    if (!vue) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var pied = el('div', 'pied-reorg');
    var aide = el('p', 'reorg-aide' + (vue.alerte ? ' alerte' : ''), vue.alerte || 'Maintiens la poignée et fais glisser.');
    if (vue.alerte) aide.setAttribute('role', 'alert');
    pied.appendChild(aide);
    if (vue.erreur) {
      var err = el('p', 'erreur', vue.erreur);
      err.setAttribute('role', 'alert');
      pied.appendChild(err);
    }
    var rangee = el('div', 'reorg-actions');
    var annuler = el('button', 'discret', 'Annuler');
    annuler.type = 'button';
    annuler.addEventListener('click', function () { vue.surAnnuler(); });
    rangee.appendChild(annuler);
    var ok = el('button', 'principal', 'Enregistrer');
    ok.type = 'button';
    ok.disabled = !!vue.enCours;
    ok.addEventListener('click', function () { vue.surEnregistrer(); });
    rangee.appendChild(ok);
    pied.appendChild(rangee);
    cible.appendChild(pied);
    return cible;
  }

  // ══ L'UNITÉ DE L'ÉCRAN EST LE BLOC, PAS L'EXERCICE (§2.1) ════════════════
  //
  // Un exercice normal est un bloc d'un seul ; un superset est un bloc de 2 à 6.
  // Même carte, même code, pas de « mode superset » — c'est ce qui évite d'avoir
  // deux rendus à tenir d'accord.
  //
  // Les blocs arrivent déjà construits (`THModele.blocsDeSeance`), donc par la
  // MÊME fonction que le détail de séance. Ici on ne fait que poser dans le DOM.
  // ── §3.9 (48b-6b-2) — RÉÉCRIRE LES DEUX LIGNES DU CONSTAT, ET RIEN D'AUTRE
  //
  // ⚠️ DETTE ASSUMÉE, PAS UN SECOND CHEMIN DE RENDU. Taper dans un champ ne
  // redessine pas la séance (`app.js`, `apresGeste({ rendre: false })`) : le
  // champ écoute chaque frappe, et le redessiner volerait le focus au milieu
  // d'un nombre. Le constat, lui, doit suivre. D'où cette porte étroite : elle
  // touche le texte de `.constat` et de `.constat-suite`, pose ou retire la
  // seconde ligne, et NE CONSTRUIT RIEN. Elle ne fait pas revenir la consigne
  // et ne crée pas un constat absent : le prochain vrai rendu s'en charge.
  // Toute envie de lui faire davantage est le signal qu'il faut un rendu.
  // Prérequis d'« adapter » — `iExo` (facultatif) désigne l'occurrence : un
  // exercice présent deux fois a deux légendes, et seule celle que le coach
  // suit porte un constat.
  function poserVerdict(noeud, legende, constat) {
    noeud.textContent = constat.verdict === null || constat.verdict === undefined ? '' : String(constat.verdict);
    noeud.hidden = !!(constat.dejaDit && constat.suite && legende.hasAttribute('data-bande'));
    return noeud;
  }
  function majConstat(racine, slug, constat, iExo) {
    if (!racine || !slug) return;
    var sel = '.legende-exo[data-exo="' + slug + '"]';
    var legende = (iExo !== undefined && iExo !== null
      ? racine.querySelector(sel + '[data-iexo="' + iExo + '"]') : null) || racine.querySelector(sel);
    if (!legende) return;
    var ligne = legende.querySelector('.constat');
    if (!ligne || !constat) return;
    poserVerdict(ligne, legende, constat);
    var suite = legende.querySelector('.constat-suite');
    if (!constat.suite) { if (suite) suite.parentNode.removeChild(suite); return; }
    if (suite) { suite.textContent = constat.suite; return; }
    legende.insertBefore(el('div', 'constat-suite', constat.suite), ligne.nextSibling);
  }

  function rendreBlocsSeance(cible, seance, vue) {
    vider(cible);
    var blocs = vue.blocs || [];
    if (!blocs.length) {
      cible.appendChild(el('p', 'vide', 'Aucun exercice. Ajoute le premier ci-dessous.'));
      return;
    }
    // 194-1 (MOTEUR §9.31) — la préparation avant la séance, en mouvement seulement : lue sur le plan, jamais calculée ici.
    var mob = !vue.modifier && typeof vue.propositionMobilite === 'function' ? vue.propositionMobilite() : null;
    // 225 (MOTEUR §9.40) — la veille d'une activité dure : UNE carte, lue sur le plan (« … plus léger aujourd'hui » / « Comme prévu »).
    var veille = !vue.modifier && typeof vue.propositionVeille === 'function' ? vue.propositionVeille() : null;
    if (veille) cible.appendChild(carteDeVeille(veille, vue));
    // X3 (253) — la réponse du matin reprise : UNE ligne et « Changer » (la question ne revient pas).
    var reprise = !vue.modifier && !veille && typeof vue.repriseVeille === 'function' ? vue.repriseVeille() : null;
    if (reprise) cible.appendChild(ligneDeVeilleReprise(reprise, vue));
    if (mob && mob.avant) cible.appendChild(carteDeMobilite(mob.avant, 'avant', vue));
    var pliee = null;   // dans l'éditeur, les exercices repliés qui se suivent partagent une carte
    blocs.forEach(function (bloc, iBloc) {
      if (vue.surOuvrirExo && !vue.modifier && !enCoursDeSelection(vue)) {
        if (!bloc.exercices.some(function (x) { return x._iExo === vue.exoOuvert; })) {
          if (!pliee) cible.appendChild(pliee = el('div', 'prog-pliee'));
          return pliee.appendChild((vue.programme ? blocDuProgramme : blocEnUneLigne)(bloc, vue));
        }
        pliee = null;
      }
      // §5.3 — le mode Modifier replie TOUT sur une ligne par bloc. Deux
      // poignées à 360 px, l'une déplaçant six lignes et l'autre une seule, se
      // confondent au pouce ; repliées, elles mesurent pareil.
      cible.appendChild(vue.modifier
        ? blocReplie(bloc, iBloc, blocs.length, vue)
        : rendreBlocSaisie(bloc, iBloc, vue));
    });
    if (mob && mob.fin) cible.appendChild(carteDeMobilite(mob.fin, 'fin', vue));
    // 02/12/2026 (Q13, MOTEUR §9.31) — le silence de la mobilité, dit une fois : la phrase du plan et « Annuler » (la proposition revient).
    var silM = !vue.modifier && typeof vue.silenceMobilite === 'function' ? vue.silenceMobilite() : null;
    if (silM) cible.appendChild(propositionDExercice({
      classe: 'proposition-mobilite mobilite-silence', texte: silM.texte,
      gestes: [{ texte: silM.annuler, classe: 'pc-annuler-silence', secondaire: true, surClic: function () { vue.surAnnulerSilenceMobilite(); } }]
    }, -1));
  }

  // 26/12/2026 (écrans légers) — un exercice de la routine, replié : son nom, « 4 × 5 · repos 3:00 · Lourd », sa note. Un toucher l'ouvre ; un superset
  // s'ouvre en entier. Rien ne se perd à replier : la saisie vit dans le brouillon, jamais dans l'écran.
  function blocDuProgramme(bloc, vue) {
    var n = el('div', 'prog-bloc' + (bloc.superset ? ' superset' : ''));
    if (bloc.superset) n.appendChild(el('div', 'prog-superset', titreDuSuperset(bloc)));
    bloc.exercices.forEach(function (x) {
      var b = el('button', 'prog-exo'), t = el('span', 'prog-textes');
      b.type = 'button';
      b.setAttribute('data-iexo', String(x._iExo));
      b.setAttribute('aria-expanded', 'false');
      t.appendChild(el('span', 'prog-nom', x.nom));
      t.appendChild(el('span', 'prog-resume num', [resumeStructure(x.series, x.repos_cible_s), x.zone_routine ? vue.libelleDeZone(x.zone_routine).split(' \u00b7 ')[0] : null].filter(Boolean).join(' \u00b7 ')));
      if (x.note) t.appendChild(el('span', 'prog-note', x.note));
      b.appendChild(t);
      b.appendChild(el('span', 'p-fl', '\u203a'));
      b.addEventListener('click', function () { vue.surOuvrirExo(x._iExo); });
      n.appendChild(b);
    });
    return n;
  }
  // 27/12/2026 — le même repli en séance (« Un exercice à la fois ») : « Développé couché haltères        3 × 11 · 10 kg », « 1 sur 3 », « ✓ 3 séries ».
  function blocEnUneLigne(bloc, vue) {
    var n = el('div', 'prog-bloc' + (bloc.superset ? ' superset' : ''));
    if (bloc.superset) n.appendChild(el('div', 'prog-superset', titreDuSuperset(bloc)));
    bloc.exercices.forEach(function (x) {
      var r = vue.resumeDuJour(x._iExo), b = el('button', 'prog-exo exo-replie' + (r.fini ? ' fini' : ''));
      b.type = 'button';
      b.setAttribute('data-iexo', String(x._iExo));
      b.setAttribute('aria-expanded', 'false');
      var nom = el('span', 'prog-nom', x.nom);
      if (r.trouve) nom.appendChild(el('small', 'exo-replie-trouve', r.trouve));
      b.appendChild(nom);
      b.appendChild(el('span', 'exo-replie-fait num', r.fini ? '\u2713\u00a0' + r.total + '\u00a0s\u00e9rie' + (r.total > 1 ? 's' : '')
        : r.faites ? r.faites + '\u00a0sur\u00a0' + r.total
        : [resumeStructure(r.series, null), r.charge].filter(Boolean).join(' \u00b7 ')));
      b.addEventListener('click', function () { vue.surOuvrirExo(x._iExo); });
      n.appendChild(b);
    });
    return n;
  }
  function titreDuSuperset(bloc) {
    return 'Superset' + (bloc.nbTours ? ' \u00b7 ' + bloc.nbTours + ' tour' + (bloc.nbTours > 1 ? 's' : '') : '');
  }

  function ligneDeVeilleReprise(r, vue) {
    var n = el('section', 'carte-mobilite carte-veille carte-veille-reprise');
    n.setAttribute('data-veille-reprise', r.choix);
    n.appendChild(el('p', 'veille-reprise-texte', r.phrase));
    var b = el('button', 'lien veille-changer', r.lien || 'Changer');
    b.type = 'button';
    b.addEventListener('click', function () { vue.surChangerVeille(); });
    n.appendChild(b);
    return n;
  }

  function carteDeVeille(v, vue) {
    var n = el('section', 'carte-mobilite carte-veille');
    n.setAttribute('data-veille', v.slug);
    n.appendChild(propositionDExercice({
      classe: 'proposition-veille', texte: v.phrase, oui: v.boutons.leger, non: v.boutons.garder,
      surOui: function () { vue.surVeille('leger'); }, surNon: function () { vue.surVeille('garder'); }
    }, -1));
    var det = el('details', 'cm-pourquoi');
    det.appendChild(el('summary', null, 'Pourquoi\u00a0?'));
    det.appendChild(el('p', null, v.pourquoi));
    n.appendChild(det);
    return n;
  }

  // 194-1 — LA CARTE DU BLOC DE MOBILITÉ (maquette-mobilite-v1) : le titre, les exercices avec leurs séries et leurs tenues, la consigne,
  // « Ajouter » / « Non merci » (le composant des chauffes), le « Pourquoi ». `ou` : 'avant' (préparation) ou 'fin'. Une fin sans zone
  // (toutes à ménager) ne montre que la phrase du kiné, sans geste.
  function carteDeMobilite(b, ou, vue) {
    var n = el('section', 'carte-mobilite carte-mobilite-' + ou);
    n.setAttribute('data-mobilite', ou);
    var zones = b.zones ? b.zones : [b];
    // 200-6 — repliée sur une ligne : « Mobilité · 6 min · Hanches et épaules · facultatif › » ; le reste à l'ouverture.
    var racineM = n;
    if (b.titre) {
      n = el('div', 'cm-corps');
      n.appendChild(el('h3', 'cm-titre', b.titre));
      n.appendChild(el('div', 'cm-sous', b.sousTitre));
      var liste = el('ol', 'cm-liste');
      zones.forEach(function (z) {
        (z.exercices || []).forEach(function (x) {
          // 200-1 — le catalogue d'abord, puis le nom français du plan ; jamais l'identifiant.
          var nom = typeof vue.nomMobilite === 'function' ? vue.nomMobilite(x.slug) : x.slug;
          if (!nom || nom === x.slug || /^[a-z0-9]+(_[a-z0-9]+)+$/.test(nom)) nom = x.nom || 'Exercice de mobilit\u00e9';
          var ligne = el('li', 'cm-ligne');
          ligne.appendChild(el('span', 'cm-nom', nom));
          ligne.appendChild(el('span', 'cm-dose', x.series + '\u00a0\u00d7\u00a0' + x.duree_s + '\u00a0s' + (x.cote ? ' par c\u00f4t\u00e9' : '')));
          ligne.appendChild(el('span', 'cm-zone', z.libelle));
          liste.appendChild(ligne);
        });
      });
      n.appendChild(liste);
      n.appendChild(el('div', 'cm-consigne', b.consigne));
    }
    if (b.titre) {
      var p = propositionDExercice({
        classe: 'proposition-mobilite', texte: ou === 'avant' ? 'Ajouter la préparation\u00a0?' : 'Ajouter le bloc de mobilité\u00a0?', oui: 'Ajouter', non: 'Non merci',
        surOui: function () { vue.surAjouterMobilite(ou); },
        surNon: function () { vue.surRefuserMobilite(); }
      }, -1);
      n.appendChild(p);
      var det = el('details', 'cm-pourquoi');
      det.appendChild(el('summary', null, 'Pourquoi\u00a0?'));
      det.appendChild(el('p', null, b.pourquoi));
      n.appendChild(det);
    }
    if (b.titre) {
      var resumeM = b.titre + ' \u00b7 ' + (b.zones ? b.sousTitre : b.libelle + ' \u00b7 facultatif');
      racineM.appendChild(ligneRepliee('lr-mobilite', resumeM, n));
      return racineM;
    }
    return n;
  }

  // ⚠️ LE MODE SÉLECTION DU §5.7. Grouper est une opération sur une PAIRE :
  // le menu passe en sélection, les AUTRES blocs s'allument et deviennent
  // tapables, on tape celui à joindre. Un tap de plus, aucune ambiguïté, et ça
  // marche à n'importe quelle distance dans la liste — ce qu'un glissement ne
  // sait pas faire.
  function enCoursDeSelection(vue) {
    return vue.selection !== null && vue.selection !== undefined;
  }

  // La SOURCE n'est pas une cible : se grouper avec soi-même n'a pas de sens, et
  // l'autoriser rendrait le geste muet. Elle reste affichée, en retrait — on
  // doit savoir d'où l'on part autant que vers quoi l'on va.
  function marquerSelection(noeud, vue, iBloc) {
    if (vue.selection === iBloc) { noeud.classList.add('source-groupe'); return noeud; }
    noeud.classList.add('cible-groupe');
    noeud.setAttribute('role', 'button');
    noeud.addEventListener('click', function () { vue.surGrouper(vue.selection, iBloc); });
    return noeud;
  }

  // ⚠️ IL N'A PLUS QU'UN APPELANT : le mode Modifier de la séance. L'éditeur de
  // routine s'en servait aussi jusqu'au chantier 41, où ses gestes sont passés
  // au menu à trois points (§7 duodecies.2). Il reste ici parce que replier un
  // bloc DOIT garder ses deux flèches sous le pouce — c'est tout l'intérêt du
  // mode (§5.3), et un menu de plus y serait un geste de plus.
  function geste(texte, titre, desactive, surClic) {
    var b = el('button', 'geste', texte);
    b.type = 'button';
    b.setAttribute('aria-label', titre);
    b.title = titre;
    b.disabled = !!desactive;
    if (!desactive) b.addEventListener('click', surClic);
    return b;
  }

  // La carte repliée : la légende, l'avancement, et deux flèches. Rien d'autre —
  // c'est la vue d'ensemble qui manque pendant qu'on s'entraîne (§5.3).
  function blocReplie(bloc, iBloc, total, vue) {
    var noeud = el('div', 'bloc-seance replie' + (bloc.superset ? ' superset' : ''));
    // ⚠️ LA CLÉ EST L'INDICE DU BLOC, PAS UN IDENTIFIANT. Un bloc de séance n'a
    // pas d'id propre — c'est une TRANCHE d'exercices (§2.1). L'appelant relit
    // donc l'ordre des indices et reconstruit la tranche ; c'est aussi ce qui
    // fait qu'un superset se déplace d'un tenant sans rien de spécial ici.
    noeud.setAttribute('data-cle', String(iBloc));
    var haut = el('div', 'replie-haut');
    // Le glissement (§7 vicies.2) s'ajoute aux flèches, il ne les remplace pas.
    if (vue.reorganiser) haut.appendChild(poignee());

    var noms = el('div', 'replie-noms');
    bloc.exercices.forEach(function (x) {
      var l = el('div', 'replie-nom');
      if (x.lettre) l.appendChild(el('span', 'lettre-exo', x.lettre));
      l.appendChild(el('span', '', x.nom));
      noms.appendChild(l);
    });
    haut.appendChild(noms);

    var gestes = el('div', 'replie-gestes');
    gestes.appendChild(geste('↑', 'Monter le bloc', iBloc === 0,
      function () { vue.surDeplacerBloc(iBloc, -1); }));
    gestes.appendChild(geste('↓', 'Descendre le bloc', iBloc === total - 1,
      function () { vue.surDeplacerBloc(iBloc, 1); }));
    haut.appendChild(gestes);
    noeud.appendChild(haut);

    // L'avancement remplace le palier (§5.3) : combien de séries de travail
    // sont faites sur combien. Un fait, aucune prescription.
    // `faite`, pas `validee_a` (chantier 35, D3) — voir `Modele.faiteEnBase` :
    // une séance importée n'a aucun `validee_a`, et affichait « 0 / 4 ».
    // ⚠️ DANS L'ÉDITEUR, RIEN N'EST « FAIT » (ch. 46). Le même bloc replié sert
    // maintenant à la routine, où « 0 / 4 séries » serait faux ET décourageant :
    // une routine ne se fait pas, elle se programme. Même composant, un compte
    // qui dit ce qu'il y a à dire de chaque côté.
    var pluriel = bloc.nbTravail > 1 ? 's' : '';
    if (vue.programme) {
      noeud.appendChild(el('div', 'replie-avancement num',
        bloc.nbTravail + ' série' + pluriel));
      return noeud;
    }
    var faites = bloc.series.filter(function (s) { return s.estTravail && s.faite; }).length;
    noeud.appendChild(el('div', 'replie-avancement num',
      faites + ' / ' + bloc.nbTravail + ' série' + pluriel));
    return noeud;
  }

  // Le gabarit d'un exercice du bloc. ⚠️ Un superset peut MÉLANGER les mesures
  // (un exercice en `charge_reps`, un en `temps`) : chaque ligne garde le sien.
  // Prompt 131 (ECRAN §3 ter.5) — LA GRILLE d'un exercice : le gabarit de sa mesure, plus les
  // champs en plus du catalogue (`THModele.grilleDe` : `colonnes`, `dessous`). Dans l'éditeur
  // de routine, aucun champ en plus.
  // 132 (ECRAN-SAISIE §3 ter.6) — un exercice noté par nom (`vue.elastique(slug)`, hors éditeur de routine) : la
  // colonne « ÉLASTIQUE » (`THModele.grilleElastique`).
  function gabaritDe(vue, slug) {
    var g = M().grilleDe(vue.exercice(slug), !!vue.programme, typeof vue.reglage === 'function' ? vue.reglage(slug) : null);
    // 163 — et un exercice à l'élastique dont la liste est vide : la colonne « Élastique » aussi, « Ajoute tes élastiques ».
    var parNom = !vue.programme && ((typeof vue.elastique === 'function' && vue.elastique(slug)) ||
      (typeof vue.elastiqueAAjouter === 'function' && vue.elastiqueAAjouter(slug)));
    return parNom ? M().grilleElastique(g) : g;
  }
  function colonnesDe(g) { return g.colonnes || g.champs; }
  // La classe de la grille : celle de la mesure, et `g-plus` quand un champ en plus prend une
  // colonne (Escaliers : durée · étages, la grille à deux cases de la distance). 132 : `g-elastique`.
  // Lot 4 (n° 1) — LA BANDE « Mardi : 90 kg × 8, 8, 8 » d'un exercice SEUL en charge × reps : la phrase vient de
  // `Seance.bandeDePrecedent` (l'écran ne calcule rien) ; quand elle existe, la colonne PRÉC. n'est dessinée ni dans
  // l'en-tête ni dans les lignes. Pas dans l'éditeur, ni dans un superset par tours (la colonne y reste, ligne à ligne).
  function bandeDuBloc(bloc, vue, g) {
    if (vue.programme || bloc.superset || !bloc.exercices || bloc.exercices.length !== 1) return null;
    if (g.mesure !== 'charge_reps' || g.elastique || typeof vue.precedent !== 'function') return null;
    if (typeof vue.autreMachine === 'function' && vue.autreMachine(bloc.exercices[0]._iExo)) return null;   // 31/12/2026 — « La dernière fois ailleurs » le dit déjà, sous le nom
    // 09/12/2026 (décision 183) — « (décharge) » : la séance de PRÉC. tombe dans une période allégée, que l'app donne (`vue.periodesAllegees`) ; l'écran ne la calcule pas.
    return S().bandeDePrecedent(vue.precedent(bloc.exercices[0].slug, bloc.exercices[0]._iExo), undefined, typeof vue.periodesAllegees === 'function' ? vue.periodesAllegees() : null);
  }

  function classeDeGrille(g) {
    if (g.elastique) return ' grille g-elastique';
    return ' grille g-' + g.mesure + (colonnesDe(g).length > g.champs.length ? ' g-plus' : '');
  }

  function rendreBlocSaisie(bloc, iBloc, vue) {
    var noeud = el('div', 'bloc-seance' + (bloc.superset ? ' superset' : ''));
    // 233 — les exercices du bloc, pour le glissement d'un exercice (cible = ce bloc, ou une de ses cartes).
    noeud.setAttribute('data-iexos', bloc.exercices.map(function (x) { return x._iExo; }).join(','));
    var gabarits = bloc.exercices.map(function (x) { return gabaritDe(vue, x.slug); });

    noeud.appendChild(teteDeBloc(bloc, iBloc, gabarits, vue));

    // ⚠️ EN SÉLECTION, TOUT LE MONDE SE RÉDUIT À SA TÊTE — la source comme les
    // cibles. On choisit un bloc, on ne lit pas des séries : la liste tient
    // alors à l'écran, et c'est ce qui fait marcher le geste « à n'importe
    // quelle distance » (§5.7). Réduire les cibles en laissant la source
    // déployée n'aurait été qu'une asymétrie sans raison.
    if (enCoursDeSelection(vue)) { marquerSelection(noeud, vue, iBloc); return noeud; }

    // ⚠️ L'EN-TÊTE DE COLONNES NE S'AFFICHE QUE S'IL DIT VRAI. Dans un superset
    // à mesures mélangées, une seule ligne d'en-têtes mentirait sur la moitié
    // des rangées. On la tait plutôt que de nommer KG au-dessus d'une durée ; le
    // type de mesure reste écrit sous chaque nom, dans la légende.
    // 233 — LE SUPERSET À LA HEVY : en séance, les exercices d'un même groupe ne s'entrelacent plus. Chacun a sa CARTE (sa
    // légende, ses colonnes, ses séries, son « + Série »), à la suite des autres, reliées par une barre de la teinte (CSS) ; la
    // validation se fait dans n'importe quel ordre. Les blocs arrivent déjà rangés par exercice (`Modele.blocsDeSeance`).
    // 261 — LE SUPERSET PAR TOURS (maquette-superset-entrelace-v4, qui remplace la carte par exercice de 233) : un bloc par tour,
    // « TOUR n » sur un rail à gauche ; A puis B dans le tour. L'ordre vient de `THTours.ordonner` (pur) ; ici on ne fait que
    // poser. Une série garde sa place quand on en coche une autre ; chaque rangée reste branchée sur sa série (`_iExo`, `_iSerie`).
    var tours = bloc.superset && !vue.programme;
    var carteDe = {};
    var hotesDeRangee = {};
    var sequence = bloc.series;
    var zoneTours = null;
    if (tours) {
      noeud.classList.add('en-tours');
      sequence = [];
      zoneTours = el('div', 'tours');
      var ordre = racine.THTours.ordonner(bloc);
      ordre.blocs.forEach(function (bt) {
        var tour = el('div', 'tour tour-' + bt.genre);
        tour.setAttribute('data-genre', bt.genre);
        if (bt.genre === 'tour') tour.setAttribute('data-tour', String(bt.n));
        var rail = el('div', 'rail');
        rail.appendChild(el('span', '', bt.genre === 'chauffe' ? 'CHAUFFE' : bt.genre === 'seul' ? 'SEUL' : 'TOUR ' + bt.n));
        rail.setAttribute('aria-hidden', 'true');
        tour.appendChild(rail);
        var lignes = el('div', 'tour-lignes');
        lignes.setAttribute('role', 'group');
        lignes.setAttribute('aria-label', bt.genre === 'chauffe' ? 'Chauffe' : bt.genre === 'seul' ? 'Séries faites seul' : 'Tour ' + bt.n);
        bt.lignes.forEach(function (sr) { hotesDeRangee[sr._iExo + ':' + sr._iSerie] = lignes; sequence.push(sr); });
        tour.appendChild(lignes);
        tour._lignes = lignes; tour._phrase = bt.genre === 'seul' ? 'Fait seul, à la suite.' : bt.phrase;
        zoneTours.appendChild(tour);
      });
      // Les cartes du coach d'un exercice (chauffes proposées, schéma…) : AVANT les tours, une ligne de nom pour dire à qui
      // elles parlent (elles étaient dans la carte de l'exercice).
      carteDe = {};
    }
    var cartesDe = function (iExo) {
      if (!carteDe[iExo]) {
        var c = el('div', 'cartes-exo');
        var x = bloc.exercices.filter(function (e) { return e._iExo === iExo; })[0];
        var idx = bloc.exercices.indexOf(x);
        var t = el('div', 'cartes-exo-nom');
        t.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(idx)));
        t.appendChild(doc.createTextNode(x ? M().nomParle(x.nom) : ''));
        c.appendChild(t);
        carteDe[iExo] = c;
      }
      return carteDe[iExo];
    };
    var hoteDe = function (sr) { return tours ? hotesDeRangee[sr._iExo + ':' + sr._iSerie] || noeud : noeud; };
    var memeGabarit = gabaritsHomogenes(gabarits);
    // §7 quindecies.3 (52-1) — dans l'éditeur, la colonne de charge dit ce
    // qu'elle est : « DÉPART » sur un exercice jamais fait, absente sinon. Des
    // exercices qui ne s'accordent pas là-dessus taisent l'en-tête, comme des
    // mesures mélangées.
    var charges = vue.programme && vue.chargeProgramme
      ? bloc.exercices.map(function (x) { return vue.chargeProgramme(x.slug); }) : null;
    var cleCharge = function (cp) { return cp ? (cp.depart ? 'depart' : 'coach') : ''; };
    var memeCharge = !charges || charges.every(function (cp) { return cleCharge(cp) === cleCharge(charges[0]); });
    if (memeGabarit && memeCharge) {
      // 204 — le repos d'un exercice seul, « ⏱ 3:00 », en tête de la colonne ✓ (réglable au toucher). Un superset garde un repos par branche.
      var xSeul = !vue.programme && !bloc.superset && typeof vue.surRepos === 'function' ? bloc.exercices[0] : null;
      // 21/11/2026 (« Simplifier », pilote 3+1) — l'unité (« kg, les deux haltères ») répète la question de la charge habituelle tant qu'elle est posée : elle revient ensuite.
      var aideRedite = !vue.programme && !bloc.superset && typeof vue.habituelle === 'function' && !!vue.habituelle(bloc.exercices[0]._iExo);
      // 30/12/2026 — « Soit 32 kg × 11 par bras. » le dit déjà, sous le chiffre du jour.
      if (!vue.programme && !bloc.superset && typeof vue.libelles === 'function' && gabarits[0].cote) aideRedite = aideRedite || !!(vue.libelles(bloc.exercices[0].slug, bloc.exercices[0]._iExo) || {}).cote;
      var bande = bandeDuBloc(bloc, vue, gabarits[0]);
      var reposSeul = xSeul ? { secondes: xSeul.repos_cible_s, nom: xSeul.nom, sur: function () { vue.surRepos(xSeul._iExo); } } : null;
      // Carnet (11/12/2026, maquette « Tête d'exercice plus courte », validée par Aurélien) — un exercice seul qui a sa bande : la bande
      // porte le repos (« Jeudi : 85 kg × 8, 9 ······ ⏱ 3:00 ») et REMPLACE la ligne des titres KG / REPS (le chiffre du jour, juste
      // au-dessus, dit « 85 kg × 9 » dans l'ordre des cases ; l'unité des haltères garde sa ligne). Une ligne de moins avant la 1re série.
      var bandePorte = !!(bande && reposSeul && !tours), uneFaite = bloc.series.some(function (q) { return q.faite; });
      var enTetes = bandePorte ? null : enTetesColonnes(gabarits[0], vue.programme, charges && charges.length ? charges[0] : null,
        uneFaite, reposSeul, aideRedite, !!bande);
      if (enTetes && enTetes.classList && chronoDansLaLigne(vue, bloc, bloc.exercices[0]._iExo)) enTetes.classList.add('avec-chrono');
      // Lot 4 (n° 1) — la bande, UNE ligne au-dessus des en-têtes.
      if (bande) {
        var nb = el('div', 'bande' + (bandePorte ? ' bande-repos' : ''));
        nb.setAttribute('data-bande', '');
        var nbTexte = el('span', 'bande-texte');
        nbTexte.appendChild(doc.createTextNode(bande.jour + '\u00a0: '));
        nbTexte.appendChild(el('b', null, bande.phrase));
        nb.appendChild(nbTexte);
        // 30/12/2026 — la bande remplace les titres KG / REPS, mais pas « EFFORT » : un chiffre seul dans sa case a besoin de son titre, dès la 1re série validée.
        if (bandePorte && gabarits[0].effort && uneFaite) nb.appendChild(el('span', 'bande-effort', 'EFFORT'));
        if (bandePorte) nb.appendChild(boutonReposCible(reposSeul));
        noeud.appendChild(nb);
        if (bandePorte && gabarits[0].aide && aideRedite !== true) noeud.appendChild(el('div', 'aide-unite', gabarits[0].aide));
      }
      // 261 — dans les tours, une colonne de plus (le nom court de la ligne) : l'en-tête la tient, vide, pour que PRÉC., KG et
      // REPS restent au-dessus de leurs cases.
      if (!enTetes) { /* la bande les remplace */ } else if (tours) {
        var ligneEnTete = enTetes.querySelector ? enTetes.querySelector('.cols-seance') : null;
        if (!ligneEnTete && enTetes.classList && enTetes.classList.contains('cols-seance')) ligneEnTete = enTetes;
        if (ligneEnTete) { ligneEnTete.classList.add('en-tours'); ligneEnTete.insertBefore(el('span', '', ''), ligneEnTete.children[1] || null); }
        zoneTours.insertBefore(enTetes, zoneTours.firstChild);
      } else noeud.appendChild(enTetes);
    }

    // §2.6 — l'éclairage porte sur le TOUR entier, pas sur une ligne isolée.
    // Dans un bloc d'un seul exercice, le tour n'a qu'une série : la règle
    // dégénère exactement en l'ancien comportement, sans cas particulier.
    var complets = M().toursComplets(bloc);

    var proposees = {};
    sequence.forEach(function (s) {
      var hote = hoteDe(s);
      // 261 — les cartes du coach d'un EXERCICE (pas d'une série) : dans les tours, au-dessus d'eux, sous le nom de l'exercice.
      var hoteCartes = tours ? { appendChild: function (n) { return cartesDe(s._iExo).appendChild(n); } } : hote;
      // MOTEUR §9.15.2 (49-U10) — la proposition de chauffes, au-dessus de la
      // première série de l'exercice : une ligne à accepter, jamais des séries
      // insérées d'office.
      if (!vue.programme && !proposees[s._iExo]) {
        proposees[s._iExo] = true;
        // MOTEUR §14.5 (49-U15) — la carte de schéma d'abord : la seule
        // question du coach sur cet exercice.
        // MOTEUR §9.17 (50-1) — la carte du lest passe AVANT toute autre : elle est
        // la seule question du coach quand elle se pose (une seule, en tête de
        // l'exercice), et le plan ne la pose jamais avec une carte de schéma.
        var pl = typeof vue.propositionLest === 'function' ? vue.propositionLest(s._iExo) : null;
        if (pl) hoteCartes.appendChild(propositionDeLest(pl, s._iExo, vue));
        var puc = typeof vue.questionUnCote === 'function' ? vue.questionUnCote(s._iExo) : null;
        if (puc) hoteCartes.appendChild(propositionUnCote(puc, s._iExo, vue));
        // 24/12/2026 (les essais guidés) — la charge pas trouvée : « Un essai de plus » ou « M'arrêter là » ; la barre vide trop lourde : ses gestes. Les mots viennent du plan.
        var pes = typeof vue.essaiDePlus === 'function' ? vue.essaiDePlus(s._iExo) : null;
        if (pes) hoteCartes.appendChild(propositionDExercice({
          classe: 'proposition-essai', texte: '', detail: pes.detail,
          gestes: [{ texte: pes.oui, classe: 'pc-essai-oui', surClic: function () { vue.surEssaiDePlus(s._iExo, 'oui'); } },
                   { texte: pes.non, classe: 'pc-essai-non', surClic: function () { vue.surEssaiDePlus(s._iExo, 'non'); } }]
        }, s._iExo));
        var pbl = typeof vue.carteBarre === 'function' ? vue.carteBarre(s._iExo) : null;
        if (pbl) hoteCartes.appendChild(propositionDExercice({
          classe: 'proposition-barre', texte: pbl.titre || '', detail: pbl.detail,
          gestes: pbl.gestes.map(function (g) { return { texte: g.texte, classe: g.cle === 'garder' ? 'pc-garder' : '', surClic: function () { vue.surCarteBarre(s._iExo, g); } }; })
        }, s._iExo));
        // MOTEUR §9.17 bis (127) — la carte « marche suivante » : la place et le composant de la carte du lest (le
        // plan ne pose jamais les deux sur un exercice).
        var pm = typeof vue.propositionMarche === 'function' ? vue.propositionMarche(s._iExo) : null;
        if (pm) hoteCartes.appendChild(propositionDeMarche(pm, s._iExo, vue));
        // 25/12/2026 (« Ta priorité ») — l'essai : la bande de la proposition de chauffe ; posé, une ligne et « Annuler » (secondaire).
        var pep = typeof vue.essaiPriorite === 'function' ? vue.essaiPriorite(s._iExo) : null;
        if (pep) hoteCartes.appendChild(propositionDExercice(pep.carte ? {
          classe: 'proposition-chauffes proposition-priorite', texte: pep.carte.titre, oui: pep.carte.oui, non: pep.carte.non,
          surOui: function () { vue.surEssaiPriorite(s._iExo, 'essai_priorite'); }, surNon: function () { vue.surEssaiPriorite(s._iExo, 'essai_priorite_refus'); }
        } : {
          classe: 'proposition-chauffes proposition-priorite', texte: pep.pose.texte,
          gestes: [{ texte: pep.pose.annuler, classe: 'pc-annuler-auto', secondaire: true, surClic: function () { vue.surEssaiPriorite(s._iExo, 'essai_priorite_annule'); } }]
        }, s._iExo));
        // 16/11/2026 (« Essayer la marche ») — sur la marche essayée : « C'est fait … » + « Annuler », puis le repli.
        var pem = typeof vue.essaiMarche === 'function' ? vue.essaiMarche(s._iExo) : null;
        if (pem) hoteCartes.appendChild(propositionDEssaiDeMarche(pem, s._iExo, vue));
        var ps = typeof vue.propositionSchema === 'function' ? vue.propositionSchema(s._iExo) : null;
        if (ps) hoteCartes.appendChild(propositionDeSchema(ps, s._iExo, vue));
        var pc = typeof vue.propositionChauffes === 'function' ? vue.propositionChauffes(s._iExo) : null;
        // 265 (maquette séance v4) — la proposition du coach est UNE LIGNE À LUI, dépliée : ses charges en clair, « Ajouter » et
        // « Non merci » d'un toucher (elle était repliée en « Chauffe · N séries › » depuis 200-5 : on ne voyait ni qui parlait ni quoi).
        if (pc) hoteCartes.appendChild(propositionDeChauffes(pc, s._iExo, vue));
        // 237 (MOTEUR §9.41) — les chauffes ajoutées d'elles-mêmes : une ligne du plan, un seul geste, « Annuler ».
        // 15/11/2026 (§9.41 bis, règle 11) — la même ligne pour les trois sources (ajout automatique, « Ajouter », « + Chauffe ») ; « Annuler » est un
        // bouton SECONDAIRE (contour) : ce n'est pas l'action principale.
        var pca = typeof vue.chauffesPosees === 'function' ? vue.chauffesPosees(s._iExo) : null;
        if (pca) hoteCartes.appendChild(propositionDExercice({
          classe: 'proposition-chauffes chauffes-auto' + (pca.origine === 'posee' ? ' chauffes-posees' : ''), texte: pca.texte,
          gestes: [{ texte: pca.annuler, classe: 'pc-annuler-auto', secondaire: true, surClic: function () { vue.surAnnulerChauffesPosees(s._iExo); } }]
        }, s._iExo));
        // 27/12/2026 — les chauffes de la routine ont suivi la charge tapée : un fait, sans geste.
        var cad = typeof vue.chauffesAdaptees === 'function' ? vue.chauffesAdaptees(s._iExo) : null;
        if (cad) { var ligneAdaptee = el('p', 'chauffes-adaptees', cad.texte); ligneAdaptee.setAttribute('role', 'status'); hoteCartes.appendChild(ligneAdaptee); }
        // 02/12/2026 (Q4, I293) — « Retenter » posé sur le gros cran : la phrase du plan et « Annuler » (secondaire), une ligne comme les chauffes posées.
        var pre = typeof vue.retente === 'function' ? vue.retente(s._iExo) : null;
        if (pre) hoteCartes.appendChild(propositionDExercice({
          classe: 'proposition-retente', texte: pre.texte,
          gestes: [{ texte: pre.annuler, classe: 'pr-annuler', secondaire: true, surClic: function () { vue.surAnnulerRetente(s._iExo); } }]
        }, s._iExo));
        // 237-bis (MOTEUR §9.41) — le silence annoncé : la phrase du moteur, « Annuler » (retire ce dernier refus).
        var psl = typeof vue.silenceChauffes === 'function' ? vue.silenceChauffes(s._iExo) : null;
        if (psl) hoteCartes.appendChild(propositionDExercice({
          classe: 'proposition-chauffes chauffes-silence', texte: psl.texte,
          gestes: [{ texte: psl.annuler, classe: 'pc-annuler-silence', secondaire: true, surClic: function () { vue.surAnnulerSilenceChauffes(s._iExo); } }]
        }, s._iExo));
        // 236 (MOTEUR §9.39) — « un cran dessous » (deux paris ratés de suite) et la forme du jour : deux cartes du plan, une fois chacune.
        var cp = typeof vue.carteParis === 'function' ? vue.carteParis(s._iExo) : null;
        if (cp) hoteCartes.appendChild(carteDeRate(cp, 'rate-paris', s._iExo, function (cle) { vue.surParis(s._iExo, cle); }));
        var cf = typeof vue.carteForme === 'function' ? vue.carteForme(s._iExo) : null;
        if (cf) hoteCartes.appendChild(carteDeRate(cf, 'rate-forme', s._iExo, function (cle) { vue.surForme(s._iExo, cle); }));
        // 193-4 (MOTEUR §9.32) — la semaine de mesure : la barre testée aujourd'hui, ou la note d'un accessoire.
        var pt = typeof vue.semaineDeTest === 'function' ? vue.semaineDeTest(s._iExo) : null;
        if (pt) { var ct = carteDeTest(pt, s._iExo, vue); if (ct) hoteCartes.appendChild(ct); }
      }
      // §9.14 (49-R2) — LA RÉACTION PARLE DANS LA GRILLE, au-dessus de la
      // ligne qu'elle concerne (ECRAN §3.2, maquette variante A). Une ligne de
      // plus DANS le bloc, jamais une seconde couche. Une SŒUR de la ligne, et
      // pas son enfant : le glissement déplace le premier enfant de la ligne.
      var info = !vue.programme && typeof vue.reaction === 'function'
        ? vue.reaction(s._iExo, s._iSerie) : null;
      // MOTEUR §9.15.3 (94) — une dégressive que le coach ne peut pas remplir :
      // la phrase dit pourquoi, et deux gestes, lus sur le plan.
      if (info && info.message && info.message.gestes && typeof vue.surDegressiveVide === 'function') {
        hote.appendChild(propositionDeDegressiveVide(info.message, s._iExo, s._iSerie, vue));
      } else if (info && info.message) {
        var pr = phraseDeReaction(info.message, s.debutTour);
        // 23/12/2026 (reprise d'une figure) — « Reprendre ma figure », sur la phrase de la marche d'en dessous qui tient sa place : le mot vient du plan.
        if (info.message.reprendre && typeof vue.surReprendreFigure === 'function') {
          var br = el('button', 'discret', info.message.reprendre);
          br.type = 'button';
          br.setAttribute('data-reprendre-figure', String(s._iExo));
          br.addEventListener('click', (function (iE) { return function () { vue.surReprendreFigure(iE); }; })(s._iExo));
          pr.appendChild(br);
        }
        // 24/12/2026 — « Tester mon max » ou « Pas de max aujourd'hui », sur la phrase de la figure : le mot vient du plan.
        if (info.message.tenueMax && typeof vue.surTenueMax === 'function') {
          var bm = el('button', 'discret', info.message.tenueMax);
          bm.type = 'button';
          bm.setAttribute('data-tenue-max', String(s._iExo));
          bm.addEventListener('click', (function (iE) { return function () { vue.surTenueMax(iE); }; })(s._iExo));
          pr.appendChild(bm);
        }
        hote.appendChild(pr);
      }
      // PR 4b (R-A) — « Tenter 102,5 kg » / « Annuler », au-dessus de la première ligne de travail à faire : le texte vient du plan.
      var tn = !vue.programme && typeof vue.tenue === 'function' ? vue.tenue(s._iExo, s._iSerie) : null;
      if (tn) hote.appendChild(dessinerLaTenue(tn, s._iExo, vue));
      // 31/12/2026 — LE RECORD : la médaille à la place de la coche, et sa ligne juste sous la rangée (lu sur l'app, jamais calculé ici). La phrase d'une figure, quand elle parle, garde la place de la ligne.
      var rec = !vue.programme && s.faite && typeof vue.record === 'function' ? vue.record(s._iExo, s._iSerie) : null;
      var dit = rec && !(info && (info.apres || info.message)) ? rec : null;
      var rangee = rangeeDeSerie(bloc, s, complets, vue, info, !!rec && rec.medaille);
      hote.appendChild(rangee);
      if (dit) hote.appendChild(ligneDeRecord(dit, rangee));
      // 236 (MOTEUR §9.39) — la réaction du coach sous la série validée (une phrase, des gestes d'un toucher), lue sur le plan.
      var rt = !vue.programme && typeof vue.rate === 'function' ? vue.rate(s._iExo, s._iSerie) : null;
      if (rt) hote.appendChild(reactionDeRate(rt, s._iExo, s._iSerie, vue));
      // 251 (D2) — la porte du cran, sous la série qui l'a fermée, après la réaction : la phrase et son geste viennent du plan, rien n'est calculé ici.
      var pp = !vue.programme && typeof vue.porte === 'function' ? vue.porte(s._iExo, s._iSerie) : null;
      if (pp) hote.appendChild(dessinerLaPorte(pp, s._iExo, s._iSerie, vue));
      // 185 — LA QUESTION DE VRAISEMBLANCE, sous la série, avant qu'elle soit écrite (ou, pour un record énorme, après) : une
      // ligne et ses boutons, jamais une fenêtre. Lue sur l'app (`vue.questionSaisie`), la règle n'est pas ici.
      var qs = !vue.programme && typeof vue.questionSaisie === 'function' ? vue.questionSaisie(s._iExo, s._iSerie) : null;
      if (qs) {
        if (qs.champ) {
          var douteux = rangee.querySelector('[data-champ="' + qs.champ + '"]');
          if (douteux && qs.mode !== 'record') douteux.classList.add('doute');
        }
        hote.appendChild(questionDeSaisie(qs, s._iExo, s._iSerie, vue.surQuestion));
      }
      // 149 (MOTEUR §9.17 ter) — UNE FIGURE EN SECONDES : l'étiquette de la ligne (« max », « après ton max ») et, la tenue
      // max validée, la phrase du coach sous elle. Lues sur le plan (`info`), jamais recomposées.
      if (info && info.etiquette) hote.appendChild(el('div', 'fig-eti', info.etiquette));
      if (info && info.apres) hote.appendChild(phraseDeReaction({ type: 'figure', phrase: info.apres }, false));
      var nuc = !vue.programme && !dit && typeof vue.noteUnCote === 'function' ? vue.noteUnCote(s._iExo, s._iSerie) : null;
      if (nuc) hote.appendChild(phraseDeReaction({ type: 'mieux', phrase: nuc }, false));
      // ECRAN §3 ter.5 (prompt 131, maquette mesures-cardio écran 1) — LE D+, SUR SA PROPRE LIGNE,
      // SOUS LA SÉRIE : une troisième colonne ne tient pas à 360 px à côté d'une durée en horloge.
      // Facultatif, sans chiffre gris ; jamais dans l'éditeur de routine.
      if (!vue.programme) {
        (gabaritDe(vue, s.exercise_slug).dessous || []).forEach(function (nom) {
          hote.appendChild(ligneEnPlus(s, nom, vue));
        });
      }
      // 154 (MOTEUR §9.26) — L'EFFORT VISÉ : sous la dernière série de travail, les puces « Il t'en restait combien ? » ;
      // une fois la réponse donnée, la phrase du coach. Lu sur le plan (`vue.effortVise`), jamais décidé ici.
      var ef = !vue.programme && typeof vue.effortVise === 'function' ? vue.effortVise(s._iExo, s._iSerie) : null;
      if (ef) hote.appendChild(effortViseDeSerie(ef));
    });

    if (tours) {
      // Les phrases des blocs (« Fait seul, à la suite. », « Couché seul : … ») : sous les lignes de leur bloc, une fois.
      Array.prototype.forEach.call(zoneTours.childNodes, function (tour) {
        if (tour._phrase) tour._lignes.appendChild(el('div', 'dit tour-phrase', tour._phrase));
      });
      // Les cartes du coach de chaque exercice, dans l'ordre de la routine, avant les colonnes et les tours.
      // 265 — SOUS LA LIGNE DE LEUR EXERCICE dans l'en-tête (maquette séance v4) : la ligne de nom des cartes devient inutile, la
      // légende juste au-dessus dit à qui elles parlent. Sans légende trouvée (sélection en cours), avant les tours, avec leur nom.
      bloc.exercices.forEach(function (x) {
        var c = carteDe[x._iExo];
        if (!c) return;
        var leg = noeud.querySelector('.legende-exo[data-iexo="' + x._iExo + '"]');
        if (leg && leg.parentNode) { c.classList.add('sous-legende'); leg.parentNode.insertBefore(c, leg.nextSibling); }
        else noeud.appendChild(c);
      });
      noeud.appendChild(zoneTours);
    }
    if (!vue.programme && typeof vue.carteDesChargesEstimees === 'function') {
      bloc.exercices.forEach(function (x) {
        var ce = vue.carteDesChargesEstimees(x._iExo);
        if (ce) noeud.appendChild(carteChargesEstimees(ce, x._iExo, vue));
      });
    }
    // Un exercice à la fois, en séance : « Ajouter une série » et « Ajouter une chauffe » sont dans le « ⋯ » de l'exercice.
    if (vue.programme || !vue.surOuvrirExo) noeud.appendChild(boutonsAjoutSerie(bloc, vue));
    if (vue.programme && vue.surOuvrirExo) {
      var plier = el('button', 'discret prog-replier', 'Replier');
      plier.type = 'button';
      plier.addEventListener('click', function () { vue.surOuvrirExo(null); });
      noeud.appendChild(plier);
    }
    return noeud;
  }

  // §3.8 — L'ÉTIQUETTE DE ZONE, FABRIQUÉE UNE SEULE FOIS. L'écran de séance et
  // la page d'exercice la montrent tous les deux ; deux constructions, c'était
  // deux états à tenir d'accord et une divergence garantie le jour où l'un des
  // deux gagne une classe.
  //
  // Sans geste, elle reste un `span` : un bouton qui ne fait rien est une
  // promesse, et c'est ce que 48b-6a refusait d'afficher.
  function puceZone(texte, choisie, surClic) {
    var classe = 'puce-zone' + (choisie ? ' choisie' : '');
    if (typeof surClic !== 'function') return el('span', classe, texte);
    var b = el('button', classe, texte);
    b.type = 'button';
    b.addEventListener('click', surClic);
    return b;
  }

  // Les exercices d'un bloc partagent-ils le même gabarit (mesure, nature de la charge, colonnes) ? Alors UNE en-tête de colonnes dit vrai
  // pour toutes les rangées ; sinon elle se tait (204 : et le libellé de mesure revient sous chaque nom).
  function gabaritsHomogenes(gabarits) {
    return gabarits.every(function (g) {
      return g.mesure === gabarits[0].mesure && (g.nature || null) === (gabarits[0].nature || null) && (g.aide || null) === (gabarits[0].aide || null) &&
        colonnesDe(g).join() === colonnesDe(gabarits[0]).join();
    });
  }

  function teteDeBloc(bloc, iBloc, gabarits, vue) {
    var tete = el('div', 'tete-seance');

    var haut = el('div', 'tete-haut');
    // §2.7 — le tour ATTEINT, et il ne recule pas. C'est le seul endroit où il
    // se voit ; sans lui, « le tour avance » ne serait qu'une idée.
    //
    // ⚠️ CE SONT LES TOURS FAITS, PAS LE TOUR EN COURS (§7 undecies.3). Un `+1`
    // affichait « tour 1/3 » avant d'avoir rien fait, et « 2/3 » une fois le
    // premier tour bouclé : lu sur l'appareil, ça donnait l'impression qu'une
    // chauffe faisait avancer le compteur. Elle ne l'a jamais fait — 22 272
    // configurations éprouvées — c'est ce décalage d'un cran qu'on voyait.
    // ⚠️ EN MODE PROGRAMME (§7 quindecies), IL N'Y A PAS DE TOUR ATTEINT.
    // Une routine ne s'exécute pas : « tour 0/3 » y annoncerait un retard sur
    // un entraînement qui n'a pas commencé. La structure, elle, se dit — c'est
    // le nombre de tours que le bloc PRESCRIT.
    var n = bloc.superset && !vue.programme
      ? Math.min(vue.tourAtteint(bloc.groupe), bloc.nbTours) : 0;
    // 261 — « Superset à 3 » : un triset se dit (une forme de plus à chercher), un superset à deux garde son mot.
    haut.appendChild(el('div', 'superset-t', !bloc.superset ? '' : vue.programme ? titreDuSuperset(bloc)
      : 'Superset' + (bloc.exercices.length > 2 ? ' à ' + bloc.exercices.length : '') + (bloc.nbTours ? ' · tour ' + n + '/' + bloc.nbTours : '')));
    // ⚠️ LE MENU DE BLOC EST ACCESSIBLE EN PLEINE SÉANCE (§5 bis). Remplacer un
    // exercice arrive quand la machine est prise : basculer en mode Modifier
    // pour ça, puis revenir, c'est trois gestes pour un.
    //
    // Sauf PENDANT la sélection (§5.7) : là, la carte entière est la cible du
    // tap, et un bouton au milieu d'elle qui ferait autre chose est un piège.
    // « L'écran ne sert qu'à ça » vaut aussi pour ses boutons.
    //
    // ⚠️ ET EN MODE PROGRAMME, PAS DE MENU DE BLOC SUR UN SUPERSET. Les cinq
    // gestes de l'éditeur (§7 duodecies.2) portent tous sur un EXERCICE —
    // grouper, dégrouper, monter, descendre, supprimer. Sur un bloc d'un seul,
    // bloc et exercice sont le même objet et le menu est sans ambiguïté ; sur
    // un superset, il y aurait deux menus pour une même branche et aucun pour
    // le bloc. C'est le pendant exact de la règle d'en dessous, qui ne donne
    // un menu d'exercice QUE dans un bloc à plusieurs : les deux se complètent
    // sans jamais se recouvrir.
    // 204 — le « ⋯ » d'un exercice seul est sur la ligne du nom (cible de 44 px), pas dans une rangée à lui, en séance comme dans
    // l'éditeur de routine (L03, 23/12/2026 : dans sa rangée, la ligne du dessous le recouvrait) ; un superset
    // garde l'étiquette « Superset · tour n/N » et le « ⋯ » du bloc en tête, et un « ⋯ » par exercice sur sa ligne.
    var menuSurLaLigne = !bloc.superset;
    if (!enCoursDeSelection(vue) && !menuSurLaLigne &&
        !(vue.programme && bloc.exercices.length > 1)) {
      haut.appendChild(menuTroisPoints('Actions du bloc',
        function () { vue.surMenuBloc(iBloc); }));
    }
    if (!menuSurLaLigne) tete.appendChild(haut);

    bloc.exercices.forEach(function (x, i) {
      var g = gabarits[i];
      var entree = el('div', 'legende-exo');
      // Le slug sur la légende : la SEULE chose dont `majConstat` a besoin
      // pour retrouver ses deux lignes (48b-6b-2).
      if (x.slug) entree.setAttribute('data-exo', x.slug);
      if (x._iExo !== undefined && x._iExo !== null) entree.setAttribute('data-iexo', String(x._iExo));

      var ligne = el('div', 'legende-haut');
      var nom = el('div', 'exo-seance');
      // 261 — dans les tours, la légende de l'exercice porte SA FORME colorée (la même devant chaque ligne du tour) ; la lettre
      // reste sur le badge des lignes.
      var enToursL = bloc.superset && !vue.programme;
      if (enToursL) { entree.classList.add('en-tours-leg'); nom.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(i))); }
      // La lettre n'existe QUE dans un superset (§2.3) : un bloc d'un seul
      // n'a rien à alterner, et l'étiqueter « A » était le défaut de la
      // première maquette.
      if (x.lettre && !enToursL) nom.appendChild(el('span', 'lettre-exo', x.lettre));
      // §2.8 — UN TAP SUR LE NOM DONNE SA PAGE (§7 quater). Inerte depuis le
      // chantier 27 faute de page ; elle existe.
      //
      // Jamais PENDANT la sélection : là, la carte entière est la cible du tap,
      // et un bouton au milieu d'elle qui ferait autre chose est un piège —
      // exactement la raison pour laquelle le menu à trois points disparaît.
      if (vue.surExercice && x.slug && !enCoursDeSelection(vue)) {
        var lien = el('button', 'nom-exo lien', x.nom);
        lien.type = 'button';
        lien.addEventListener('click', function () { vue.surExercice(x.slug); });
        nom.appendChild(lien);
      } else {
        nom.appendChild(el('span', 'nom-exo', x.nom));
      }
      ligne.appendChild(nom);
      // §3.8 — L'ÉTIQUETTE DE ZONE, à côté du nom. Elle dit dans quelle zone le
      // moteur fait travailler, et elle n'est JAMAIS jaune : le jaune est la
      // seule voix du moteur (§7 bis.4), l'étiquette n'en est qu'un repère.
      //
      // ⚠️ ELLE SE TOUCHE DEPUIS 48b-7, et son état dit d'où vient la zone :
      // au contour quand elle est déduite des séances, au fond plein avec un
      // point quand c'est un choix. Jamais jaune dans les deux cas — le jaune
      // est la voix du moteur, l'étiquette est un repère et une porte.
      // Elle ne paraît que si la consigne porte une zone : pas en silence, pas
      // sous 3 reps d'habitude, pas en Entretenir, pas sur une mesure sans
      // charge, jamais en mode programme.
      var eti = !vue.programme && vue.etiquette ? vue.etiquette(x.slug, x._iExo) : null;
      // 200-3 — UNE PUCE : « 6-8 reps · garde 1 » ; le nom de la zone et son origine sont dans la feuille qu'elle ouvre.
      var pi = eti && typeof vue.puceIntention === 'function' ? vue.puceIntention(x.slug, x._iExo) : null;
      var constat = !vue.programme && vue.constat ? vue.constat(x.slug, x._iExo) : null;
      var lib = constat ? null : (!vue.programme && vue.libelles ? vue.libelles(x.slug, x._iExo) : null);
      // 31/12/2026 — SOUS LE GRAND CHIFFRE, l'étiquette est une phrase (« 9 à 12 reps, garde 1 en réserve ») ; elle remplace la phrase grise qui la redirait (`pi.remplace`). Sans grand chiffre,
      // l'exercice fini ou dans un superset : la petite étiquette, à côté du nom.
      var titreX = lib && lib.jaune ? lib.jaune[0] : null;
      var enPhrase = !!(eti && pi && pi.phrase && !bloc.superset && titreX && (RE_FOIS.test(titreX) || RE_NOMBRE.test(titreX))), zoneEnPhrase = null;
      if (enPhrase) {
        if (pi.remplace && lib.gris === pi.remplace) lib = Object.assign({}, lib, { gris: pi.reste || null });
        zoneEnPhrase = puceZone(pi.phrase, vue.zoneChoisie && vue.zoneChoisie(x.slug), vue.surZone && function () { vue.surZone(x.slug); });
        zoneEnPhrase.classList.add('en-phrase');
        zoneEnPhrase.setAttribute('aria-label', pi.aria + '\u00a0: la zone de cet exercice');
        entree.classList.add('a-puce-intention');
      } else if (eti && !(pi && pi.rien)) {   // « Je tente mon max » : ni zone ni fourchette ce jour-là
        var puce = puceZone(pi ? pi.texte : eti, vue.zoneChoisie && vue.zoneChoisie(x.slug),
          vue.surZone && function () { vue.surZone(x.slug); });
        if (pi) { puce.setAttribute('aria-label', pi.aria + '\u00a0: la zone de cet exercice'); entree.classList.add('a-puce-intention'); }
        nom.appendChild(puce);
      }
      // §9.17 — UN EXERCICE EN ENTRETENIR PAR SON PROPRE CHOIX n'a plus de
      // consigne, donc plus de zone : sans cette puce, le seul chemin du retour
      // à « Progresser » aurait disparu avec la zone. Elle ne se montre pas
      // quand c'est le PROFIL qui entretient (le réglage général y est).
      else if (!vue.programme && vue.modeEntretien && vue.modeEntretien(x.slug)) {
        nom.appendChild(puceZone('Entretien', true, vue.surZone && function () { vue.surZone(x.slug); }));
      }
      // §5.6 — le menu d'un EXERCICE n'existe que dans un bloc à plusieurs. Sur
      // un bloc d'un seul, le menu du bloc porte déjà ses gestes : deux boutons
      // pour le même objet dérouteraient.
      if (bloc.superset && !enCoursDeSelection(vue)) {
        ligne.appendChild(menuTroisPoints('Actions sur ' + x.nom,
          function () { vue.surMenuExercice(iBloc, x._iExo); }));
      } else if (menuSurLaLigne && !enCoursDeSelection(vue)) {
        // 204 — l'exercice seul : le menu du bloc, au bout de la ligne du nom.
        ligne.appendChild(menuTroisPoints('Actions du bloc',
          function () { vue.surMenuBloc(iBloc); }));
      }
      entree.appendChild(ligne);
      // 25/12/2026 — la fiche de la machine, juste sous le nom : la première fois, c'est ce qu'il faut avant tout chiffre.
      var fiche = !vue.programme && typeof vue.fiche === 'function' && !enCoursDeSelection(vue) ? vue.fiche(x.slug, x._iExo) : null;
      if (fiche) entree.appendChild(ficheSousLeNom(fiche));
      // 31/12/2026 — « Autre machine aujourd'hui », et le geste qui revient sur la sienne.
      var autreMachine = !vue.programme && typeof vue.autreMachine === 'function' && !enCoursDeSelection(vue) ? vue.autreMachine(x._iExo) : null;
      if (autreMachine) entree.appendChild(ligneAutreMachine(autreMachine));

      // LES NOTES DE L'EXERCICE, posées APRÈS le chiffre du jour (plus bas, après la voix du coach) : d'abord la ligne de ce jour (« Ma note », ou « Consigne : »
      // quand le texte vient de la routine), puis la note d'une autre fois, datée (« Ma note du 10 déc. ») : jamais « Ma note · Ma note du … ».
      // Rien en mode programme (une routine n'observe rien).
      var encadre = null, encadrePose = false;
      if (!vue.programme) {
        var nsn = typeof vue.noteSousLeNom === 'function' ? vue.noteSousLeNom(x.slug) : null;
        // Carnet (10/12/2026, relevé D3) — LA NOTE QU'ON A ÉCRITE SE VOIT : jamais rangée sous « Consigne » ni repliée à la première série validée.
        var perso = !!x.note && typeof vue.notePersonnelle === 'function' && vue.notePersonnelle(x.slug, x.note);
        if (x.note || nsn) {
          encadre = el('div', 'notes-exo');
          if (x.note) encadre.appendChild(perso ? ligneTaNote(x, vue) : ligneConsigne(x, vue));
          if (nsn) encadre.appendChild(encadreDeNote(x, nsn, vue, bloc));
        }
      }
      var poserEncadre = function () { if (encadre && !encadrePose) { entree.appendChild(encadre); encadrePose = true; } };

      // Le type de mesure est rappelé sous le nom : sans lui, une ligne à deux
      // colonnes au milieu de lignes à trois désoriente. Tu par prudence quand
      // la mesure est inconnue — on ne nomme pas ce qu'on ne sait pas.
      // 204 — sauf « CHARGE × REPS » en séance : le grand chiffre « 100 kg × 7 » et l'en-tête KG · REPS se lisent seuls. Quand
      // l'en-tête se tait (mesures mélangées dans un superset), le libellé reste : il est alors la seule orientation.
      // Lot 4 (n° 5) — et « REPS SEULES » : la tête dit déjà « Poids du corps × 9 » et l'en-tête « REPS ».
      // 31/12/2026 — et la durée seule : la colonne dit déjà « DURÉE » juste dessous (les mots « facultatif » du cardio restent).
      var motsCardio = !vue.programme && typeof vue.motsDuCardio === 'function' ? vue.motsDuCardio(x._iExo) : null;
      var ditParLaColonne = g.mesure === 'charge_reps' || g.mesure === 'reps' || (g.mesure === 'temps' && !vue.programme && !motsCardio);
      if (g.libelle && (!ditParLaColonne || !gabaritsHomogenes(gabarits)) && !(!vue.programme && vue.tenueDite && vue.tenueDite(x.slug, x._iExo))) {
        entree.appendChild(el('div', 'type-mesure' + (motsCardio ? ' facultatif' : ''), motsCardio || g.libelle));
      }

      // §3.1 — LA VOIX DU MOTEUR, entre la ligne de mesure et les réglages : les
      // lignes jaunes de `libellesConsigne`, puis sa phrase grise. Le jaune est
      // la SEULE voix du moteur (§7 bis.4) ; le gris, le jeton du texte
      // secondaire. Rien en mode programme : une routine n'est pas une séance,
      // elle n'a ni début ni dernière fois.
      //
      // ⚠️ L'EN-TÊTE NE CALCULE RIEN : il lit `vue.libelles(slug)`, qui rend ce
      // que `app.js` a mémoïsé à l'ouverture. Un en-tête qui appellerait le
      // moteur se recalculerait à chaque validation.
      // §3.9 — LE CONSTAT REMPLACE LA CONSIGNE, IL NE S'Y AJOUTE PAS. Quand
      // l'exercice est fini, la consigne ne dit plus rien d'utile : elle
      // prescrivait ce qui vient d'être fait. Les deux ensemble donneraient
      // deux voix pour un même bloc.
      //
      // ⚠️ ET JAMAIS EN JAUNE. Le jaune est la voix de la CONSIGNE — ce qu'il
      // reste à faire. Un constat en jaune se lirait comme une prescription
      // qu'on aurait déjà remplie.
      if (constat) {
        // 31/12/2026 — la ligne « Jeudi : 34 kg × 11, 11, 10 » est juste dessous : le verdict qui ne dirait que ça se tait, la suite passe en tête.
        if (bandeDuBloc(bloc, vue, g)) entree.setAttribute('data-bande', '1');
        entree.appendChild(poserVerdict(el('div', 'constat'), entree, constat));
        if (constat.suite) entree.appendChild(el('div', 'constat-suite', constat.suite));
        // MOTEUR §14.5 (49-U15) — au silence de l'escalier, la phrase du
        // compteur, une fois, dans le constat — sans alarme.
        if (constat.escalier) entree.appendChild(el('div', 'constat-suite constat-escalier', constat.escalier));
        // 193-1 — « Tes reculs tiennent 6-6-6. » (un fait, du plan).
        if (constat.reculs) entree.appendChild(el('div', 'constat-suite constat-reculs', constat.reculs));
      }
      // §7 quindecies.3 (52-1) — DANS L'ÉDITEUR, CE QUE DEVIENT LA CHARGE, en
      // gris : un point de départ la première fois, le coach seul ensuite.
      var cpx = vue.programme && vue.chargeProgramme ? vue.chargeProgramme(x.slug) : null;
      var ditCharge = cpx ? texteChargeProgramme(cpx) : null;
      if (ditCharge) entree.appendChild(el('div', 'consigne-dit charge-programme', ditCharge));
      // 197 (MOTEUR §9.36) — la consigne de puissance des 65 ans et plus, posée par le plan (un fait du plan, pas un calcul d'écran).
      var pu = !vue.programme && vue.puissance ? vue.puissance(x.slug) : null;
      if (pu) {
        var lp = el('div', 'consigne-dit puissance', pu.texte);
        lp.setAttribute('data-puissance', '1');
        if (pu.pourquoi) lp.title = pu.pourquoi;
        entree.appendChild(lp);
      }
      // 23/12/2026 (T02 Q42 C) — le rappel des sécurités, posé par le plan au-dessus de la première série.
      var secu = !vue.programme && vue.securite ? vue.securite(x._iExo) : null;
      if (secu) {
        var ls = el('div', 'consigne-dit securite', secu.texte);
        ls.title = secu.source;
        entree.appendChild(ls);
      }
      // 26/12/2026 — « Essai : semaine 2 sur 6 », sur l'exercice essayé à la place d'un autre : la toucher dit d'où il vient.
      var essaiP = !vue.programme && vue.essaiDePlace ? vue.essaiDePlace(x._iExo) : null;
      if (essaiP) {
        var le = el('button', 'essai-place', essaiP.texte);
        le.type = 'button';
        le.addEventListener('click', essaiP.surOuvrir);
        entree.appendChild(le);
      }
      if (lib) {
        // 27/12/2026 — en mots simples, l'effort du jour se dit en phrase, après ce que le coach change (« Une rep de plus : 10 kg × 11. À la fin, tu pourrais encore en faire 2. »).
        var effort = typeof vue.effortEnMots === 'function' ? vue.effortEnMots(x.slug, x._iExo) : null, dite = lib.gris || effort || lib.demande;
        var avecLEffort = function (n) { if (lib.explique) n.classList.add('explique'); if (lib.gris && effort) n.appendChild(doc.createTextNode(' ' + effort));
          if (lib.demande) { if (dite === lib.demande) n.textContent = ''; n.appendChild(el('span', 'demande-effort', (dite === lib.demande ? '' : ' ') + lib.demande)); }
          return n; };
        // §3.10 — TOUCHER LA CONSIGNE OUVRE LE CALCUL. Les lignes jaunes comme
        // la phrase grise, et le silence compris : « pourquoi rien ? » est la
        // question qu'on se pose le plus. Chaque ligne porte le geste plutôt
        // qu'un conteneur autour d'elles — l'ordre des enfants de la légende
        // est une règle du §3.1, et l'envelopper la changerait pour rien.
        // 230 (décision d'Aurélien, 02/11/2026) — LE « POURQUOI » NE S'OUVRE QU'AU LIEN « Pourquoi ? » : toucher la consigne ou
        // l'exercice n'ouvre plus rien (un geste en salle déclenchait la feuille par erreur). Les lignes restent du texte.
        var tapable = function (n) { return n; };
        var lienPourquoi = function () {
          if (!vue.surPourquoi || !x.slug || lib.sansPourquoi) return null;
          var a = el('button', 'lien-pourquoi', 'Pourquoi\u00a0?');
          a.type = 'button';
          // 211 — un petit point d'accent tant que cet appareil n'a jamais ouvert un « Pourquoi » (CSS, `::before`).
          if (typeof vue.pourquoiNeuf === 'function' && vue.pourquoiNeuf()) a.classList.add('pourquoi-neuf');
          a.addEventListener('click', function (e) { e.stopPropagation(); vue.surPourquoi(x.slug); });
          return a;
        };
        // 154 — « garde-en N » : l'étiquette de la réserve visée, UNE FOIS, au bout de la première ligne de la consigne.
        var gardeEn = !vue.programme && typeof vue.reserveVisee === 'function' ? vue.reserveVisee(x._iExo) : null;
        var derniereJaune = null;
        (lib.jaune || []).forEach(function (l, iJ) {
          var ligneJ = consigneVivante(l, iJ);
          // Un attribut, rendu par CSS (`::after`) : le texte de la consigne reste celui du moteur, mot pour mot.
          if (iJ === 0 && gardeEn !== null && gardeEn !== undefined) ligneJ.setAttribute('data-garde', gardeEn === 0 ? 'jusqu\u2019au bout' : 'r\u00e9serve\u00a0' + gardeEn);   // 20/11/2026 : « réserve N », la réserve 0 se dit « jusqu'au bout »
          // 175 — « un cran de moins » : le badge du recul, au bout du chiffre du jour (couleur --donnees) ; la phrase lue le dit aussi.
          if (iJ === 0 && !vue.programme && typeof vue.cranDeMoins === 'function') {
            var recul = vue.cranDeMoins(x._iExo);
            if (recul && ligneJ.classList.contains('consigne-heros')) {
              ligneJ.appendChild(el('span', 'badge-recul', recul));
              ligneJ.setAttribute('aria-label', (ligneJ.getAttribute('aria-label') || '') + ' ' + recul);
            }
          }
          // 205 — la grande charge d'un exercice à la barre se touche : la feuille « Disques » (le toucher ne rouvre pas « Pourquoi »).
          if (iJ === 0 && !vue.programme && typeof vue.surDisques === 'function' && vue.disquesPossibles && vue.disquesPossibles(x._iExo)) {
            var chargeHero = ligneJ.querySelector('.c-charge');
            var nbHero = chargeHero ? racine.THModele.lireNombre(chargeHero.textContent) : null;
            if (chargeHero && nbHero !== null && /^\d/.test(chargeHero.textContent)) {
              chargeHero.classList.add('c-charge-disques');
              chargeHero.setAttribute('role', 'button');
              chargeHero.tabIndex = 0;
              chargeHero.setAttribute('aria-label', M().kgTexte(nbHero) + ' : voir les disques');
              chargeHero.addEventListener('click', function (e) { e.stopPropagation(); vue.surDisques(x._iExo, nbHero); });
            }
          }
          // 21/11/2026 (« Simplifier », décision 6) — la puce « Si ça passe, ≈ 92,5 kg × 8 » se touche : la feuille s'ouvre sur la phrase qui dit comment charger ce « ≈ » (le « ≈ » reste dans la puce, I61).
          if (ligneJ.classList.contains('si-ca-passe') && lib.puce && vue.surPourquoi && x.slug) {
            ligneJ.classList.add('sp-ouvre');
            ligneJ.setAttribute('role', 'button');
            ligneJ.tabIndex = 0;
            var ouvrirAppr = function () { vue.surPourquoi(x.slug, 'approchee'); };
            ligneJ.addEventListener('click', function (e) { e.stopPropagation(); ouvrirAppr(); });
            ligneJ.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrirAppr(); } });
          }
          derniereJaune = ligneJ;
          entree.appendChild(tapable(ligneJ));
        });
        // 21/11/2026 (« Simplifier », décision 1) — « Pourquoi ? » AU BOUT de la ligne grise (230 : le SEUL geste qui ouvre la feuille ; sa cible reste à 44 px). Le texte de la ligne est celui du moteur, mot pour
        // mot (sa forme courte quand il en a écrit une) ; sans phrase grise — « pourquoi rien ? » —, le lien suit le titre du calage, sinon il a sa ligne.
        var lp = lienPourquoi();
        // Carnet (11/12/2026, maquette « Tête d'exercice plus courte », validée) — « Pourquoi ? » MONTE SUR LA LIGNE DU CHIFFRE du jour
        // (« 85 kg × 9 ········ ● Pourquoi ? ») : une ligne de moins avant la 1re série. La ligne grise reste dessous, mot pour mot.
        var heros = entree.querySelector(':scope > .consigne-heros'), surLeChiffre = false;
        if (lp && heros) {
          surLeChiffre = true;
          var rangHeros = el('div', 'ligne-gris ligne-heros');
          entree.replaceChild(rangHeros, heros);
          rangHeros.appendChild(heros);
          rangHeros.appendChild(lp);
          if (lib.cote) entree.appendChild(el('div', 'consigne-dit par-cote', lib.cote));
          if (zoneEnPhrase) entree.appendChild(zoneEnPhrase);
          if (dite) entree.appendChild(avecLEffort(el('div', 'consigne-dit', dite)));
        } else {
          if (lib.cote) entree.appendChild(el('div', 'consigne-dit par-cote', lib.cote));
          if (zoneEnPhrase) entree.appendChild(zoneEnPhrase);
        }
        if (surLeChiffre) { /* déjà posé sur la ligne du chiffre */ } else if (lib.gris || lib.demande) {
          var ligneGris = el('div', 'consigne-dit', dite);
          avecLEffort(ligneGris);
          if (lp) { var rangGris = el('div', 'ligne-gris'); rangGris.appendChild(ligneGris); rangGris.appendChild(lp); entree.appendChild(rangGris); }
          else entree.appendChild(ligneGris);
        } else if (lp && derniereJaune && derniereJaune.classList.contains('consigne-grande')) {
          var rangTitre = el('div', 'ligne-gris ligne-titre');
          entree.replaceChild(rangTitre, derniereJaune);
          rangTitre.appendChild(derniereJaune);
          rangTitre.appendChild(lp);
        } else if (lp) { var dLien = el('div', 'pourquoi-ligne'); dLien.appendChild(lp); entree.appendChild(dLien); }
        if (!surLeChiffre && !lib.gris && !lib.demande && effort) entree.appendChild(el('div', 'consigne-dit', effort));
        poserEncadre();
        // 187 (MOTEUR §9.21 bis) — « Ta charge habituelle ? » : une réponse facultative, ou « Je ne sais pas ».
        var hab = !vue.programme && typeof vue.habituelle === 'function' ? vue.habituelle(x._iExo) : null;
        if (hab) entree.appendChild(blocHabituelle(hab));
        // 163 (MOTEUR §10.2 bis) — UNE CHARGE JAMAIS FAITE : « ≈ 35 kg : vise la charge la plus proche que ta machine
        // permet… », sous la ligne, lue sur le plan (jamais rédigée ici).
        if (lib.approchee) entree.appendChild(tapable(el('div', 'consigne-dit approchee', lib.approchee)));
        // §12.9 (49-U13) — le compteur de stagnation, à 4 séances ou plus : une
        // seconde ligne grise, lue sur le plan (`lib.compteur`), jamais calculée ici.
        if (lib.compteur) entree.appendChild(tapable(el('div', 'consigne-dit compteur', lib.compteur)));
        // MOTEUR §13.6 (49-U20) — « Pendant ce temps, … » : le frère qui
        // progresse, en gris, après le compteur. Lu sur le plan.
        if (lib.frere) entree.appendChild(tapable(el('div', 'consigne-dit frere', lib.frere)));
        // 25/12/2026 — ce que le coach retire aujourd'hui, une fois : « Je retire la série en plus. », puis la raison en gris.
        if (lib.retrait) {
          entree.appendChild(tapable(el('div', 'consigne-dit retrait-titre', lib.retrait.titre)));
          entree.appendChild(tapable(el('div', 'consigne-dit retrait', lib.retrait.gris)));
        }
        // L'essai en cours, ou gardé : « Série en plus : séance 1 sur 4. Ensuite, je la garde ou je la retire. »
        if (lib.plus) entree.appendChild(tapable(el('div', 'consigne-dit serie-de-plus', lib.plus)));
        // 189 — « 3 séries au lieu de 4, pendant ta sèche » (ou « 2 séries, comme ta routine »).
        if (lib.moins) entree.appendChild(tapable(el('div', 'consigne-dit serie-de-moins', lib.moins)));
        // 174 — la 4e marche : « une série de moins, sans dégressive, jusqu'à ton prochain progrès », ou le rappel d'une marche refusée.
        if (lib.alleger) entree.appendChild(tapable(el('div', 'consigne-dit alleger-en-cours', lib.alleger)));
        // 175 — le tempo lent en cours (le levier accepté au plafond) : « 3 s en descente, jusqu'à ton prochain progrès ».
        if (lib.tempo) entree.appendChild(tapable(el('div', 'consigne-dit tempo-en-cours', lib.tempo)));
      }
      poserEncadre();
      // 99 (MOTEUR §9.24) — un exercice ajouté pour cette semaine seulement : « ajouté : vient de Jambes ».
      if (x.ajout) entree.appendChild(el('div', 'consigne-dit ajout-semaine', 'ajouté : ' + x.ajout));
      // 204 — EN SÉANCE, un exercice seul n'a plus de rangée de réglages : le repos est en tête de la colonne ✓ (`enTetesColonnes`),
      // la note dans le « ⋯ ». Dans un superset, le repos reste PAR BRANCHE (une seule en-tête ne peut pas porter deux repos).
      if (vue.programme) entree.appendChild(reglagesExo(x, vue));
      else if (bloc.superset) entree.appendChild(reglagesExo(x, vue, true));

      // 261 — LA LÉGENDE EN UNE LIGNE PAR EXERCICE : forme, nom, le chiffre du jour (un toucher = « Pourquoi ? »), « ⋯ ». Le chiffre
      // est le héros de la consigne DÉPLACÉ (même nœud : sa charge se touche toujours pour les disques) ; l'exercice dont toutes les
      // séries de travail sont faites dit « N séries faites » à la place.
      if (enToursL && !enCoursDeSelection(vue)) {
        var nTravailX = x.series.filter(function (q) { return q.estTravail; }).length;
        var toutesFaites = nTravailX > 0 && x.series.every(function (q) { return !q.estTravail || q.faite; });
        var heros = entree.querySelector('.consigne-heros');
        var menuX = ligne.querySelector('.menu-pts');
        if (toutesFaites) {
          entree.classList.add('exo-fini');
          ligne.insertBefore(el('span', 'exo-fini-t', nTravailX + ' série' + (nTravailX > 1 ? 's' : '') + ' faite' + (nTravailX > 1 ? 's' : '')), menuX);
        } else if (heros) {
          heros.classList.add('heros-leg');
          if (vue.surPourquoi && x.slug) {
            heros.setAttribute('role', 'button');
            heros.tabIndex = 0;
            heros.addEventListener('click', function () { vue.surPourquoi(x.slug); });
          }
          ligne.insertBefore(heros, menuX);
        }
      }

      // 261 — TOUT LE RESTE DE LA LÉGENDE (la zone, la phrase grise et son « Pourquoi ? », le pari, la note, le repos de la branche…)
      // se replie dans « Zones, repos et notes » : la légende des tours n'a qu'une ligne par exercice. Rien ne disparaît, le constat
      // de fin de bloc reste visible, et « Autre machine aujourd'hui » aussi (31/12/2026 : ses kilos habituels ne valent pas ce jour-là, et le geste du retour est là).
      if (enToursL && !enCoursDeSelection(vue)) {
        var plus = el('div', 'legende-plus');
        var enteteP = el('div', 'legende-plus-nom');
        enteteP.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(i)));
        enteteP.appendChild(doc.createTextNode(x.nom));
        plus.appendChild(enteteP);
        var puceP = nom.querySelector('.puce-zone');
        if (puceP) plus.appendChild(puceP);
        Array.prototype.slice.call(entree.childNodes).forEach(function (n) {
          if (n === ligne || (n.classList && (n.classList.contains('constat') || n.classList.contains('constat-suite') || n.classList.contains('autre-machine')))) return;
          plus.appendChild(n);
        });
        entree.appendChild(plus);
      }

      tete.appendChild(entree);
    });
    if (bloc.superset && !vue.programme && !enCoursDeSelection(vue)) {
      var bascule = el('button', 'legende-plus-bouton', 'Zones, repos et notes\u00a0\u203a');
      bascule.type = 'button';
      bascule.setAttribute('aria-expanded', 'false');
      bascule.addEventListener('click', function () {
        var ouvert = tete.classList.toggle('legende-ouverte');
        bascule.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        bascule.textContent = ouvert ? 'Replier\u00a0\u2039' : 'Zones, repos et notes\u00a0\u203a';
      });
      tete.appendChild(bascule);
    }
    return tete;
  }

  function blocHabituelle(hab) {
    // 21/11/2026 (« Simplifier », pilote 3+1) — la question du calage est LA carte de décision de l'exercice (le +1) : le style des cartes du coach ; « Pour 12 reps environ » sous la question
    // (c'est elle qu'il précise), puis le champ et « Je ne sais pas ».
    var b = el('div', 'habituelle');
    b.appendChild(el('div', 'habituelle-q', hab.question));
    if (hab.pour) b.appendChild(el('div', 'consigne-dit habituelle-pour', hab.pour));
    if (hab.reprise) b.appendChild(el('div', 'consigne-dit habituelle-pour habituelle-reprise', hab.reprise));   // 23/12/2026 (Q64)
    // 26/11/2026 (lot 5 n° 6) — quand la ligne 1 est une série de travail (`hab.enLigne`, dit par le plan), la réponse se tape DANS sa case de charge (cernée d'ambre) et se valide par sa ✓ :
    // la carte ne porte plus ni case, ni « kg », ni « Partir de là ». Sinon (la ligne 1 est une chauffe) elle garde son champ et son bouton.
    var refus = el('div', 'habituelle-refus');
    refus.setAttribute('role', 'status');
    refus.hidden = true;
    if (!hab.enLigne) {
      var champ = el('input', 'habituelle-champ');
      champ.type = 'text';
      champ.setAttribute('inputmode', 'decimal');
      champ.setAttribute('autocomplete', 'off');
      champ.setAttribute('aria-label', hab.question);
      var ligne = el('div', 'habituelle-saisie');
      ligne.appendChild(champ);
      ligne.appendChild(el('span', 'habituelle-unite', 'kg'));
      var ok = el('button', 'principal habituelle-ok', 'Partir de là');
      ok.type = 'button';
      // REN1-7 — « Partir de là » qui ne prend rien le dit, sous la case ; ce qui est tapé survit à un redessin (`hab.texte`).
      champ.value = hab.texte || '';
      champ.addEventListener('input', function () { refus.hidden = true; if (hab.surTexte) hab.surTexte(champ.value); });
      ok.addEventListener('click', function () {
        Promise.resolve(hab.surValider(champ.value)).then(function (pris) {
          if (pris !== false) return;
          refus.textContent = champ.value.trim() === '' ? 'Tape ta charge, ou touche « ' + hab.passer + ' ».' : 'Tape une charge entre 1 et 600\u00a0kg.';
          refus.hidden = false;
          champ.focus();
        });
      });
      ligne.appendChild(ok);
      b.appendChild(ligne);
    }
    b.appendChild(refus);
    var passer = el('button', 'discret habituelle-passer', hab.passer);
    passer.type = 'button';
    passer.addEventListener('click', function () { hab.surPasser(); });
    b.appendChild(passer);
    return b;
  }

  // 173 (refonte « Vivant », 25/10/2026) — LA CONSIGNE EN HÉROS. Le texte du coach ne change pas d'un mot : « Aujourd'hui : 105 kg × 5. »
  // reste dans le DOM (textContent identique, lu en entier par les lecteurs d'écran, `aria-label` compris) ; on le découpe en
  // <span> pour que la charge et les reps prennent la taille du chiffre du jour. Le mot « Aujourd'hui : » reste présent, hors de vue
  // (26/12/2026 : il n'est plus dessiné ; « Essai 2 » et « Ta charge » le sont, par CSS). Les autres formes gardent leur phrase, en plus grand.
  // Correctif 173 : le héros vaut pour TOUTE ligne de consigne qui commence par un chiffre (« 102,5 kg × 9 », « Aujourd'hui : 105 kg × 5. »,
  // « ≈ 35 kg × 8 », « 45 s », « 1 min 30 »…).
  var RE_FOIS = /^(Aujourd'hui\s:\s|Essai\s\d+\s:\s|Ta charge\s:\s)?((?:≈\s)?\d[\d,.]*)(\skg\s×\s)(\d+)([\s\S]*)$/;
  var RE_NOMBRE = /^(Aujourd'hui\s:\s)?((?:≈\s)?\d[\d,.]*)([\s\S]*)$/;
  var RE_SI_CA_PASSE = /^(Si ça passe,\s)((?:≈\s)?[\d,.]+\skg\s×\s\d+)(.*)$/;
  function consigneVivante(l, iJ) {
    var m = RE_FOIS.exec(l), n = m ? null : RE_NOMBRE.exec(l);
    if (m || n) {
      // Le mot n'est dessiné que s'il apprend quelque chose (« Essai 2 », « Ta charge ») : « Aujourd'hui » reste dans la phrase lue, pas à l'écran.
      var mot = (m || n)[1], dessine = !!mot && !/^Aujourd'hui/.test(mot);
      var h = el('div', 'consigne consigne-heros' + (dessine ? ' avec-mot' : ''));
      h.setAttribute('aria-label', l);
      if (mot) h.appendChild(el('span', 'c-mot', mot));
      if (dessine) h.setAttribute('data-mot', mot.replace(/\s:\s$/, ''));
      var groupe = el('span', 'c-chiffre');
      if (m) {
        groupe.appendChild(el('span', 'c-charge', m[2]));
        groupe.appendChild(el('span', 'c-kg', m[3]));
        groupe.appendChild(el('span', 'c-reps', m[4]));
      } else {
        groupe.appendChild(el('span', 'c-charge', n[2]));
        if (n[3]) groupe.appendChild(el('span', 'c-kg', n[3]));
      }
      h.appendChild(groupe);
      var reste = m ? m[5] : '';
      if (reste) h.appendChild(el('span', reste === '.' ? 'c-point' : 'c-reste', reste));
      return h;
    }
    var sp = iJ > 0 ? RE_SI_CA_PASSE.exec(l) : null;
    if (sp) {
      var b = el('div', 'consigne si-ca-passe');
      b.appendChild(el('span', '', sp[1]));
      b.appendChild(el('b', 'sp-chiffre', sp[2]));
      if (sp[3]) b.appendChild(el('span', '', sp[3]));
      return b;
    }
    if (iJ > 0 && /^Si ça passe,/.test(l)) return el('div', 'consigne si-ca-passe', l);
    return el('div', 'consigne consigne-grande', l);
  }

  // ⚠️ PAS DE `stopPropagation` ICI. Le seul parent qui écoute le clic est un
  // bloc EN SÉLECTION — et dans ce mode le menu n'est pas rendu du tout. Une
  // garde contre un cas qui n'existe pas est une garde qu'aucune mutation ne
  // peut tuer : elle a l'air de protéger, elle ne protège rien.
  function menuTroisPoints(titre, surClic) {
    var b = el('button', 'menu-pts', '\u22ef');
    b.type = 'button';
    b.setAttribute('aria-label', titre);
    b.title = titre;
    b.addEventListener('click', function () { surClic(); });
    return b;
  }

  // ⚠️ LES DEUX RÉGLAGES DE L'EXERCICE, SOUS SON NOM (§7 septies.1 et .2).
  //
  // Pas de suggestion de charge : le moteur ne parle pas encore, et inventer un
  // chiffre serait pire que de n'en montrer aucun (§3.3). Ces deux-là ne
  // suggèrent rien, ils portent ce que l'utilisateur a déclaré.
  //
  // Dans un superset, ils sont PAR BRANCHE : chaque exercice a son repos et sa
  // note. Les mettre en tête de bloc aurait mélangé deux exercices sous un seul
  // réglage.
  function reglagesExo(x, vue, sansNote) {
    var reglages = el('div', 'reglages-exo');

    // Le repos s'affiche MÊME ABSENT, en tiret cadratin : sans ça, il n'y aurait
    // rien à toucher pour en poser un, et le seul chemin serait l'éditeur de
    // routine — c'est-à-dire pas pendant la séance.
    var bRepos = el('button', 'repos-cible num',
      'repos ' + (x.repos_cible_s ? mmss(x.repos_cible_s) : '—'));
    bRepos.type = 'button';
    bRepos.setAttribute('aria-label', 'Repos cible de ' + x.nom);
    bRepos.addEventListener('click', function () { vue.surRepos(x._iExo); });
    reglages.appendChild(bRepos);

    // 193-3 (maquette de l'ondulation, écran 1) — DANS L'ÉDITEUR DE ROUTINE : la zone que la routine fixe à l'exercice ce jour-là,
    // « Automatique » sinon (le coach la lit dans les séances). Absent en séance (`surZoneRoutine` n'y est pas posé).
    if (typeof vue.surZoneRoutine === 'function') {
      var nomZone = x.zone_routine && typeof vue.libelleDeZone === 'function' ? vue.libelleDeZone(x.zone_routine) : 'Automatique';
      var bZone = el('button', 'zone-routine' + (x.zone_routine ? ' fixee' : ''), 'zone\u00a0: ' + nomZone);
      bZone.type = 'button';
      bZone.setAttribute('aria-label', 'Zone de ' + x.nom + ' dans cette routine\u00a0: ' + nomZone);
      bZone.addEventListener('click', function () { vue.surZoneRoutine(x._iExo); });
      reglages.appendChild(bZone);
    }

    // 204 — en séance, la note vit dans le « ⋯ » de l'exercice (et sous son nom une fois posée).
    if (sansNote) return reglages;
    var bNote = el('button', 'note-exo' + (x.note ? ' pleine' : ''),
      x.note || '+ Note');
    bNote.type = 'button';
    bNote.setAttribute('aria-label',
      (x.note ? 'Modifier la note de ' : 'Ajouter une note à ') + x.nom);
    bNote.addEventListener('click', function () { vue.surNote(x._iExo); });
    reglages.appendChild(bNote);

    return reglages;
  }

  // ⚠️ LES DEUX COLONNES QUI TOMBENT EN MODE PROGRAMME (§7 quindecies.2) :
  // `PRÉC.` et la coche. La première dit ce qui a été fait la fois d'avant,
  // la seconde ce qui vient d'être fait — deux observations, et une routine
  // n'observe rien. `EFFORT` tombe avec elles pour la même raison, et parce
  // que `routine_sets` n'a pas de colonne où le mettre.
  // Le repos d'un exercice seul, « ⏱ 3:00 » (204) — en tête de la colonne ✓, ou au bout de la bande « Jeudi : … » (Carnet, 11/12/2026).
  // Le repos s'affiche MÊME ABSENT (« ⏱ — ») : sans ça, rien à toucher pour en poser un.
  function boutonReposCible(repos) {
    var bRepos = el('button', 'repos-cible repos-entete num', '\u23f1\u00a0' + (repos.secondes ? mmss(repos.secondes) : '\u2014'));
    bRepos.type = 'button';
    bRepos.setAttribute('aria-label', 'Repos cible de ' + repos.nom);
    bRepos.addEventListener('click', repos.sur);
    return bRepos;
  }
  function enTetesColonnes(g, programme, chargeProgramme, effortVu, repos, sansAide, sansPrec) {
    var noms = colonnesDe(g);
    var champs = noms.map(function (n) { return M().champDeMesure(n); });
    var cp = programme ? chargeProgramme : null;
    var sansCharge = !!cp && !cp.depart;
    var entetes = el('div', 'cols-seance' + classeDeGrille(g) +
      (programme ? ' programme' : '') + (sansCharge ? ' sans-charge' : '') + (sansPrec ? ' sans-prec' : ''));
    entetes.appendChild(el('span', '', ''));
    if (!programme && !sansPrec) entetes.appendChild(el('span', 'droite', 'PRÉC.'));
    champs.forEach(function (c, i) {
      if (sansCharge && noms[i] === 'charge_kg') return;
      // §9.17 — la nature de la charge nomme la colonne (« LEST (KG) », « AIDE (KG) »).
      var surcharge = g.entetes && g.entetes[noms[i]];
      // §7 quindecies.3 (52-1) — la charge de départ, sur un exercice jamais fait.
      if (!surcharge && cp && cp.depart && noms[i] === 'charge_kg') surcharge = 'DÉPART (KG)';
      entetes.appendChild(el('span', 'centre', surcharge || c.entete));
    });
    // 200-9 — « EFFORT » n'apparaît qu'une fois une série validée de l'exercice (la place reste tenue : rien ne saute à la validation).
    if (g.effort && !programme) entetes.appendChild(el('span', 'centre', effortVu ? 'EFFORT' : ''));
    if (repos) {
      entetes.appendChild(boutonReposCible(repos));
    } else {
      entetes.appendChild(el('span', 'centre', ''));
    }
    // 245 — l'unité des haltères, une ligne sous les en-têtes (12 px, couleur secondaire) : « kg, les deux haltères ».
    if (g.aide && sansAide !== true) {
      var enSemble = doc.createDocumentFragment();
      enSemble.appendChild(entetes);
      enSemble.appendChild(el('div', 'aide-unite', g.aide));
      return enSemble;
    }
    return entetes;
  }

  // Une rangée de saisie. `s` vient de `blocsDeSeance` : c'est une COPIE de la
  // série, qui porte en plus son étiquette, son tour, et les indices `_iExo` /
  // `_iSerie` qui la rebranchent sur le modèle. L'affichage est entrelacé, le
  // modèle reste rangé par exercice — les indices sont le pont entre les deux.
  // Les séries de l'exercice auquel CETTE ligne appartient, dans l'ordre du
  // modèle. L'affichage d'un superset est entrelacé — la ligne voisine n'est pas
  // du même exercice — mais `construireBlocs` garde les séries d'un exercice
  // triées par rang, et `_iSerie` indexe cette liste-là.
  //
  // ⚠️ ON IDENTIFIE PAR `_iExo`, PAS PAR LE SLUG : le même exercice peut occuper
  // deux entrées distinctes de la séance, et les confondre mélangerait leurs
  // antécédents.
  function seriesDeSonExercice(bloc, s) {
    var liste = (bloc && bloc.exercices) || [];
    for (var i = 0; i < liste.length; i++) {
      var ser = liste[i].series || [];
      if (ser.length && ser[0]._iExo === s._iExo) return ser;
    }
    return null;
  }

  // Un champ en plus, sous la série (ECRAN §3 ter.5) : « Dénivelé + (facultatif) », la case et
  // son unité. Le même champ que la grille (`champSerie`, sa borne comprise), sans fantôme.
  function ligneEnPlus(s, nom, vue) {
    var c = M().champDeMesure(nom);
    var iExo = s._iExo, iSerie = s._iSerie;
    var n = el('div', 'serie-plus');
    n.setAttribute('data-iexo', iExo);
    n.setAttribute('data-iserie', iSerie);
    var k = el('span', 'serie-plus-k', (c.texte || c.entete) + ' ');
    k.appendChild(el('small', null, '(facultatif)'));
    n.appendChild(k);
    var caseSerie = champSerie('rp-serie num', s[c.cle], null, c.unite,
      function (v) { vue.surChamp(iExo, iSerie, nom, v, v); },
      { nom: M().motDeChamp(c), max: M().maxDeSaisie(nom),
        surQuitte: typeof vue.surChampQuitte === 'function'
          ? function () { vue.surChampQuitte(iExo, iSerie, nom); } : null });
    caseSerie.setAttribute('data-champ', nom);
    n.appendChild(caseSerie);
    return n;
  }

  // 154 — les puces de l'effort visé (0 · 1 · 2 · 3 et + · Passer) ou la phrase d'après. `ef` : `{ cle, demande, phrase,
  // surChoix, surPasser }`. « Sans réponse » n'écrit rien.
  // 236 (MOTEUR §9.39) — LA RÉACTION APRÈS UN RATÉ, sous la série : la phrase du plan (jamais composée ici), puis les gestes d'un toucher
  // (44 px au moins). Tout s'ignore : sans toucher, rien ne change. Annoncée poliment aux lecteurs d'écran (`role="status"`).
  function reactionDeRate(rt, iExo, iSerie, vue) {
    var n = el('div', 'rate-reaction');
    n.setAttribute('role', 'status');
    n.setAttribute('aria-live', 'polite');
    n.setAttribute('data-iexo', String(iExo));
    n.setAttribute('data-iserie', String(iSerie));
    n.setAttribute('data-cas', String(rt.cas));
    n.appendChild(el('p', 'rate-phrase', rt.phrase));
    var libres = (rt.boutons || []).filter(function (b) { return !b.pris; });
    if (libres.length) {
      var rang = el('div', 'rate-boutons');
      libres.forEach(function (b) {
        var bt = el('button', 'rate-bouton', b.texte);
        bt.type = 'button';
        bt.setAttribute('data-cle', b.cle);
        bt.addEventListener('click', function () { vue.surRate(iExo, iSerie, b.cle); });
        rang.appendChild(bt);
      });
      n.appendChild(rang);
    }
    // La réponse donnée : « Voir le geste » quand c'est lui qui lâche, et « Changer ma réponse » tant que rien n'est pris.
    var liens = [], voir = rt.cause === 'geste' && typeof vue.surVoirLeGeste === 'function' ? vue.surVoirLeGeste(iExo) : null;
    if (voir) liens.push(['geste', 'Voir le geste', voir]);
    if (rt.changer) liens.push(['changer', rt.changer, function () { vue.surRate(iExo, iSerie, 'changer'); }]);
    if (liens.length) {
      var suite = el('div', 'rate-liens');
      liens.forEach(function (l) {
        var li = el('button', 'rate-lien', l[1]);
        li.type = 'button';
        li.setAttribute('data-cle', l[0]);
        li.addEventListener('click', l[2]);
        suite.appendChild(li);
      });
      n.appendChild(suite);
    }
    return n;
  }
  // 251 (D2) — LA PORTE DU CRAN, sous la série : la phrase du plan, un geste d'un toucher (« Tenter 110 kg quand même », puis « Annuler »), sur sa propre
  // rangée. Même classe et même `role="status"` que la réaction : c'est la même voix. Le texte du bouton est complet (lecteur d'écran, pas d'icône).
  function dessinerLaPorte(pt, iExo, iSerie, vue) {
    var n = el('div', 'rate-reaction rate-porte');
    n.setAttribute('role', 'status');
    n.setAttribute('aria-live', 'polite');
    n.setAttribute('data-iexo', String(iExo));
    n.setAttribute('data-iserie', String(iSerie));
    n.setAttribute('data-porte', pt.tente ? 'tente' : 'fermee');
    n.appendChild(el('p', 'rate-phrase', pt.phrase));
    var texte = pt.tente ? pt.annuler : pt.bouton;
    if (texte) {
      var rang = el('div', 'rate-boutons');
      var bt = el('button', 'rate-bouton', texte);
      bt.type = 'button';
      bt.setAttribute('data-cle', pt.tente ? 'annuler' : 'tenter');
      bt.addEventListener('click', function () { vue.surPorte(iExo, pt.tente ? 'annuler' : 'tenter'); });
      rang.appendChild(bt);
      n.appendChild(rang);
    }
    return n;
  }
  // PR 4b (R-A) — la sortie du plafond après un zéro : un seul geste, sur sa propre rangée (même classes que la porte du cran : une seule voix).
  function dessinerLaTenue(tn, iExo, vue) {
    var n = el('div', 'rate-reaction rate-porte rate-tenue');
    n.setAttribute('data-iexo', String(iExo));
    n.setAttribute('data-tenue', tn.tente ? 'tente' : 'proposee');
    var rang = el('div', 'rate-boutons');
    var bt = el('button', 'rate-bouton', tn.tente ? tn.annuler : tn.bouton);
    bt.type = 'button';
    bt.setAttribute('data-cle', tn.tente ? 'annuler' : 'tenter');
    bt.addEventListener('click', function () { vue.surTenue(iExo, tn.tente ? 'annuler' : 'tenter'); });
    rang.appendChild(bt);
    n.appendChild(rang);
    return n;
  }
  // 236 — une carte du plan (forme du jour, paris ratés) : la phrase, deux gestes. Le premier est le principal.
  function carteDeRate(carte, classe, iExo, surClic) {
    var n = el('div', 'proposition-exercice ' + classe);
    n.setAttribute('data-iexo', String(iExo));
    n.setAttribute('role', 'group');
    n.appendChild(el('div', 'pc-texte', carte.phrase));
    var gestes = el('div', 'pc-gestes pc-choix');
    (carte.boutons || []).forEach(function (b, k) {
      var bt = el('button', (k === 0 ? 'pc-ajouter' : 'pc-refuser') + ' rate-' + b.cle, b.texte);
      bt.type = 'button';
      bt.setAttribute('data-cle', b.cle);
      bt.addEventListener('click', function () { surClic(b.cle); });
      gestes.appendChild(bt);
    });
    n.appendChild(gestes);
    return n;
  }

  // 259 — LA QUESTION D'EFFORT N'A QU'UN POSTE : la barre de repos (`questionDuRepos`, avec « Sans réponse »). Ici, sous la série, seule la phrase
  // du coach qui suit la réponse ; on répond quand on veut par la case « Effort » de la ligne (la feuille d'effort).
  function effortViseDeSerie(ef) {
    var n = el('div', 'effort-vise');
    n.setAttribute('data-cle', String(ef.cle));
    if (ef.phrase) n.appendChild(el('span', 'effort-vise-dit', ef.phrase));
    return n;
  }

  // MOTEUR §9.23 (55-1) — la médaille : le rond, le gras, le gris (maquette
  // « La médaille »). Le texte vient de `phraseDeRecord`.
  // Un seul disque (23/12/2026), décoratif (`aria-hidden`) : la phrase dit le record.
  function pastilleMedaille() {
    var m = el('span', 'medaille');
    m.setAttribute('aria-hidden', 'true');
    return m;
  }
  // Le nom de ce qui a été battu, à côté de chaque médaille : « Force estimée · Meilleure série » (`Modele.nomsDesTypes`, reçu tout fait).
  function typesDeMedaille(texte) { return el('span', 'medaille-types', texte); }
  // 185 — LA QUESTION SOUS LA SÉRIE (maquette-saisie-vraisemblance-v1) : le texte de la règle, ses boutons (44 px au moins, le
  // principal en ambre), jamais une fenêtre. `qs` : `{ texte, genre, mode, refus, boutons: [{ texte, principal }] }`.
  function questionDeSaisie(qs, iExo, iSerie, surBouton) {
    var n = el('div', 'question-saisie' + (qs.mode === 'record' ? ' record' : '') + (qs.refus ? ' refus' : ''));
    n.setAttribute('role', qs.refus ? 'alert' : 'group');
    n.setAttribute('data-iexo', iExo);
    n.setAttribute('data-iserie', iSerie);
    n.setAttribute('data-genre', qs.genre);
    n.appendChild(el('p', 'qs-texte', qs.texte));
    if (qs.detail) n.appendChild(el('p', 'qs-detail', qs.detail));
    if (qs.boutons && qs.boutons.length) {
      var bs = el('div', 'qs-boutons');
      qs.boutons.forEach(function (b, k) {
        var bt = el('button', 'qs-bouton' + (b.principal ? ' principal' : ''), b.texte);
        bt.type = 'button';
        bt.addEventListener('click', function () { if (typeof surBouton === 'function') surBouton(iExo, iSerie, k); });
        bs.appendChild(bt);
      });
      n.appendChild(bs);
    }
    return n;
  }
  // La LIGNE de la série (`.ligne-serie`, qui porte la rangée et son fond de glissement) : la question s'insère après elle.
  function ligneDeSerie(racine, iExo, iSerie) {
    var r = racine ? racine.querySelector('.serie[data-iexo="' + iExo + '"][data-iserie="' + iSerie + '"]') : null;
    return r ? (r.closest('.ligne-serie') || r) : null;
  }
  function retirerQuestion(racine, iExo, iSerie) {
    var r = ligneDeSerie(racine, iExo, iSerie);
    if (!r) return;
    var champs = r.querySelectorAll('.doute');
    for (var i = 0; i < champs.length; i++) champs[i].classList.remove('doute');
    var q = r.nextSibling;
    while (q && q.nodeType === 1 && q.classList.contains('question-saisie')) {
      var suivant = q.nextSibling;
      q.parentNode.removeChild(q);
      q = suivant;
    }
  }
  // Sans redessiner : le refus des reps se pose pendant la frappe, le focus reste dans le champ.
  function montrerQuestion(racine, iExo, iSerie, qs, surBouton) {
    var r = ligneDeSerie(racine, iExo, iSerie);
    if (!r || !qs) return false;
    retirerQuestion(racine, iExo, iSerie);
    r.parentNode.insertBefore(questionDeSaisie(qs, iExo, iSerie, surBouton), r.nextSibling);
    var champ = qs.champ ? r.querySelector('[data-champ="' + qs.champ + '"]') : null;
    if (champ) champ.classList.add('doute');
    return true;
  }
  // « Corriger » : le curseur revient dans le champ.
  function focusChamp(racine, iExo, iSerie, nom) {
    var r = ligneDeSerie(racine, iExo, iSerie);
    var champ = r && r.querySelector('[data-champ="' + nom + '"]');
    var input = champ && champ.querySelector('input');
    if (!input) return false;
    input.focus();
    if (typeof input.select === 'function') input.select();
    return true;
  }

  // La phrase du coach. `propose` en couleur du coach ; `tenue` et `haut` en
  // blanc, précédés de la coche verte ; `pas_encore` en gris. Le texte vient
  // de `phraseReaction` — le rendu n'en écrit pas un mot.
  // Ce que la série vient de battre, et l'ancien (`Modele.ligneDuRecord`). Sur le fond de la série : c'est elle qui parle, pas le coach.
  function ligneDeRecord(r, rangee) {
    var serie = rangee.classList.contains('serie') ? rangee : rangee.querySelector('.serie');
    var n = el('div', 'record-serie' + ['faite', 'sous-cible'].map(function (c) { return serie && serie.classList.contains(c) ? ' ' + c : ''; }).join(''));
    n.appendChild(el('b', null, r.gras));
    if (r.gris) { n.appendChild(doc.createTextNode(' ')); n.appendChild(el('span', 'record-avant', r.gris)); }
    return n;
  }
  function phraseDeReaction(message, debutTour) {
    var n = el('div', 'reaction-serie ' + message.type + (debutTour ? ' debut-tour' : ''));
    if (message.type === 'tenue' || message.type === 'haut') {
      var v = svg('svg', 'coche-verte', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
      v.appendChild(svg('path', null, { d: 'M5 13l4 4L19 7' }));
      n.appendChild(v);
    }
    n.appendChild(doc.createTextNode(message.phrase || ''));
    return n;
  }

  // MOTEUR §14.4 (49-U14) — L'ESCALIER EN TÊTE DE LA SÉANCE. Trois états,
  // jamais deux à la fois, tous LUS sur le plan : la carte de la semaine
  // allégée (« Alléger 7 jours », « Non merci ») ; le bandeau de la période ;
  // le bandeau d'un instant après un refus. Sinon, rien.
  function rendreEscalier(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    var v = vue || {};
    // 12/12/2026 : la phrase « baisse attendue en sèche » (198) est retirée, sans remplacement (aucune source ne porte « 2 à 5 % »).
    // 15/12/2026 — la carte de la décharge prévue, au-dessus du bandeau de la décharge : deux gestes, la réponse se relit et s'annule.
    if (v.invitation && !v.carte) {
      var iv = v.invitation;
      var ci = el('div', 'carte-escalier carte-decharge-prevue');
      ci.appendChild(el('p', 'ce-titre', iv.titre));
      ci.appendChild(el('p', 'ce-phrase', iv.phrase));
      ci.appendChild(el('p', 'ce-detail', iv.detail));
      var gi = el('div', 'ce-gestes');
      var bD = el('button', iv.etat === 'a_choisir' && iv.defaut === 'continuer' ? 'ce-refuser' : 'ce-alleger', iv.decharge);
      bD.type = 'button';
      bD.addEventListener('click', function () { v.surDecharge('decharge'); });
      gi.appendChild(bD);
      if (iv.etat === 'a_choisir') {
        var bC = el('button', iv.defaut === 'continuer' ? 'ce-alleger' : 'ce-refuser', iv.continuer);
        bC.type = 'button';
        bC.addEventListener('click', function () { v.surDecharge('continuer'); });
        gi.appendChild(bC);
      }
      ci.appendChild(gi);
      ci.appendChild(el('p', 'ce-detail', iv.pourquoi));
      cible.appendChild(ci);
    }
    // 18/12/2026 — la carte des séries plus légères à l'ouverture du bloc : deux gestes (et, s'il y a plusieurs barres, « Choisir les exercices »), la reco du coach
    // selon le profil, le silence jusqu'au prochain bloc. Rien ne s'écrit avant le geste ; la routine change, la séance en cours garde ses lignes.
    if (v.invitationReculs && !v.carte && v.invitationReculs.etat === 'choisi') {
      var cc = el('div', 'carte-escalier carte-reculs');
      cc.appendChild(el('p', 'ce-phrase', v.invitationReculs.phrase));
      var gC = el('div', 'ce-gestes');
      var bA = el('button', 'ce-refuser', v.invitationReculs.annuler);
      bA.type = 'button';
      bA.addEventListener('click', function () { v.surReculs('annuler', []); });
      gC.appendChild(bA);
      cc.appendChild(gC);
      cible.appendChild(cc);
    } else if (v.invitationReculs && !v.carte) {
      // 23/12/2026 (M49, maquette « Carte des séries plus légères ») — la question et les deux réponses d'abord ; le reste sous « En savoir plus ».
      var ir = v.invitationReculs;
      var cr = el('div', 'carte-escalier carte-reculs');
      cr.appendChild(el('p', 'ce-titre', ir.titre));
      cr.appendChild(el('p', 'ce-phrase', ir.phrase));
      cr.appendChild(el('p', 'ce-detail', ir.recoCourte));
      var plusR = el('details', 'ce-pourquoi');
      plusR.appendChild(el('summary', null, ir.plus));
      plusR.appendChild(el('p', 'ce-detail', ir.detail));
      plusR.appendChild(el('p', 'ce-detail', ir.aucunGain));
      if (ir.reco) plusR.appendChild(el('p', 'ce-detail', 'Ce que je te conseille : ' + ir.reco));
      // 19/12/2026 — les pastilles de réserve de la grosse série (le moteur écrit les mots) ; « Oui » emporte la valeur cochée, « Non » n'en écrit aucune.
      var reserveR = ir.pastilles ? ir.pastilles.choisie : 2;   // 2 = la visée d'ordinaire : aucun écart
      var grR = el('div', 'ce-gestes');
      var tous = (ir.candidats || []).map(function (cd) { return cd.slug; });
      var bOui = el('button', 'ce-alleger', ir.oui);
      bOui.type = 'button';
      bOui.addEventListener('click', function () { v.surReculs('oui', tous, reserveR); });
      grR.appendChild(bOui);
      if (ir.choisir && ir.feuille && v.surFeuille) {
        var bCh = el('button', 'ce-moins', ir.choisir);
        bCh.type = 'button';
        bCh.addEventListener('click', function () {
          v.surFeuille(function (feuille, fermer) {
            rendreFeuilleChoixReculs(feuille, { feuille: ir.feuille, candidats: ir.candidats,
              surEnregistrer: function (slugs) { v.surReculs('oui', slugs, reserveR); fermer(); } });
          });
        });
        plusR.appendChild(bCh);
      }
      var bNon = el('button', 'ce-refuser', ir.non);
      bNon.type = 'button';
      bNon.addEventListener('click', function () { v.surReculs('non', []); });
      grR.appendChild(bNon);
      cr.appendChild(grR);
      if (ir.pastilles) plusR.appendChild(pastillesDeLaGrosse(ir.pastilles, function (c) { reserveR = c; }));
      plusR.appendChild(el('p', 'ce-detail', ir.silence));
      cr.appendChild(plusR);
      cible.appendChild(cr);
    }
    if (v.carte) {
      var c = el('div', 'carte-escalier');
      // 189 (MOTEUR §14.11) — la carte de BAISSE a un titre ; le blocage généralisé n'en a pas.
      if (v.carte.titre) c.appendChild(el('p', 'ce-titre', v.carte.titre));
      c.appendChild(el('p', 'ce-phrase', v.carte.phrase));
      c.appendChild(el('p', 'ce-detail', v.carte.detail));
      var gestes = el('div', 'ce-gestes');
      var oui = el('button', 'ce-alleger', v.carte.oui || 'Alléger');   // 179 (B-B4) : le libellé vient du plan, avec la durée de la règle
      oui.type = 'button';
      oui.addEventListener('click', function () { v.surAlleger(); });
      gestes.appendChild(oui);
      // 189 — en sèche, une 3ᵉ réponse : garder un peu moins de volume jusqu'à la fin de la sèche.
      if (v.carte.serieDeMoins) {
        var moins = el('button', 'ce-moins', v.carte.serieDeMoins);
        moins.type = 'button';
        moins.addEventListener('click', function () { v.surSerieDeMoins(); });
        gestes.appendChild(moins);
      }
      var non = el('button', 'ce-refuser', 'Non merci');
      non.type = 'button';
      non.addEventListener('click', function () { v.surRefuser(); });
      gestes.appendChild(non);
      c.appendChild(gestes);
      // 189 — « Pourquoi ? » : la table par exercice, les stables, les exercices pas comptés et la méthode, au toucher.
      var pq = v.carte.pourquoi;
      if (pq) {
        var det = el('details', 'ce-pourquoi');
        det.appendChild(el('summary', null, 'Pourquoi ?'));
        det.appendChild(el('h3', 'ce-pq-titre', pq.titre));
        var tab = el('table', 'ce-pq-table');
        var tr0 = el('tr', 'ce-pq-tete');
        (pq.entete || []).forEach(function (t, i) { tr0.appendChild(el(i === 0 ? 'td' : 'td', null, t)); });
        tab.appendChild(tr0);
        (pq.lignes || []).forEach(function (l) {
          var tr = el('tr');
          tr.setAttribute('data-exercice', l.nom);
          tr.appendChild(el('td', null, l.nom));
          tr.appendChild(el('td', null, l.avant));
          tr.appendChild(el('td', 'ce-pq-bas', l.apres));
          tab.appendChild(tr);
        });
        if (pq.stables) {
          var trS = el('tr', 'ce-pq-note');
          trS.appendChild(el('td', null, 'Stables ou en hausse'));
          var tdS = el('td', null, pq.stables);
          tdS.colSpan = 2;
          trS.appendChild(tdS);
          tab.appendChild(trS);
        }
        if (pq.pasComptes) {
          var trP = el('tr', 'ce-pq-note');
          trP.appendChild(el('td', null, 'Pas comptés'));
          var tdP = el('td', null, pq.pasComptes);
          tdP.colSpan = 2;
          trP.appendChild(tdP);
          tab.appendChild(trP);
        }
        det.appendChild(tab);
        det.appendChild(el('p', 'ce-detail', pq.methode));
        c.appendChild(det);
      }
      cible.appendChild(c);
    } else if (v.allegee && v.allegee.bandeau) {
      cible.appendChild(el('div', 'bandeau-allegee', v.allegee.bandeau));
    } else if (v.serieDeMoins) {
      // 189 — « Pendant ta sèche : une série de moins par exercice… » et son geste, qui l'arrête.
      var bm = el('div', 'bandeau-allegee bandeau-moins');
      bm.appendChild(doc.createTextNode(v.serieDeMoins.bandeau + ' '));
      var rev = el('button', 'discret ce-revenir', v.serieDeMoins.libelle);
      rev.type = 'button';
      rev.addEventListener('click', function () { v.surRevenir(); });
      bm.appendChild(rev);
      cible.appendChild(bm);
    } else if (v.refus) {
      cible.appendChild(el('div', 'bandeau-allegee refus', v.refus));
    }
    cible.hidden = !cible.firstChild;
    return cible;
  }

  // LA PROPOSITION D'EXERCICE (MOTEUR §9.15.2 ; généralisée en 49-U15) : un
  // texte, un détail facultatif, deux libellés, deux gestes — sous le nom de
  // l'exercice, au-dessus de sa première série. La proposition de chauffes et
  // la carte de schéma (§14.5) en sont deux usages. Les textes viennent du
  // plan ; ce composant n'en écrit aucun.
  // `p` : `{ classe, texte, detail, oui, non, classeOui, classeNon, surOui, surNon }`.
  // 200-5/6 — UNE LIGNE REPLIÉE : le résumé tient sur une ligne (« Chauffe · 4 séries › »), le reste s'ouvre d'un toucher. Rien ne disparaît.
  // Le composant `details` : accessible au clavier, l'état ouvert se garde tant que l'écran ne se redessine pas.
  // `ouvert` : déjà ouverte avant le redessin (`resteOuvert`).
  function resteOuvert(cible, selecteur) { var d = cible.querySelector(selecteur); return !!d && d.open; }
  function ligneRepliee(classe, resume, contenu, ouvert) {
    var d = el('details', 'ligne-repliee ' + classe);
    if (ouvert) d.open = true;
    var r = el('summary', 'lr-resume', resume);
    d.appendChild(r);
    var c = el('div', 'lr-contenu');
    c.appendChild(contenu);
    d.appendChild(c);
    return d;
  }

  function propositionDExercice(p, iExo) {
    var n = el('div', 'proposition-exercice ' + (p.classe || ''));
    n.setAttribute('data-iexo', String(iExo));
    if (p.texte) n.appendChild(el('div', 'pc-texte', p.texte));
    // 19/11 — `p.resume` : la raison de la carte (`.pc-detail`, le même texte) se replie sous un lien d'une ligne, APRÈS les gestes ;
    // sans `resume`, le détail reste visible, avant les gestes (toutes les autres cartes).
    var raison = null;
    if (p.detail && p.resume) {
      raison = el('details', 'pc-raison');
      raison.appendChild(el('summary', null, p.resume));
      raison.appendChild(el('div', 'pc-detail', p.detail));
    } else if (p.detail) n.appendChild(el('div', 'pc-detail', p.detail));
    if (p.apres) n.appendChild(p.apres);
    var gestes = el('div', 'pc-gestes');
    // 23/12/2026 — la reco du coach sur la carte (`THReco`) : sa note, dite comme partout.
    if (p.reco) n.appendChild(noteDeReco(p.reco));
    // §9.20 — la carte de reprise a TROIS choix : la même carte, une liste de
    // gestes au lieu de la paire oui / non.
    if (p.gestes) {
      gestes.classList.add('pc-choix');
      p.gestes.forEach(function (g, k) {
        // `secondaire` : un geste qui défait (« Annuler ») n'est jamais le bouton plein de la carte.
        var b = el('button', (k === 0 && g.secondaire !== true ? 'pc-ajouter' : 'pc-refuser') + (g.classe ? ' ' + g.classe : ''), g.texte);
        b.type = 'button';
        b.addEventListener('click', function () { g.surClic(); });
        gestes.appendChild(b);
      });
      n.appendChild(gestes);
      if (raison) n.appendChild(raison);
      return n;
    }
    var oui = el('button', 'pc-ajouter' + (p.classeOui ? ' ' + p.classeOui : ''), p.oui);
    oui.type = 'button';
    oui.addEventListener('click', function () { p.surOui(); });
    var non = el('button', 'pc-refuser' + (p.classeNon ? ' ' + p.classeNon : ''), p.non);
    non.type = 'button';
    non.addEventListener('click', function () { p.surNon(); });
    gestes.appendChild(oui);
    gestes.appendChild(non);
    n.appendChild(gestes);
    if (raison) n.appendChild(raison);
    return n;
  }

  // 193-4 (MOTEUR §9.32) — LA SEMAINE DE TEST dans la séance : la barre testée aujourd'hui (la montée, la consigne, le « Pourquoi », la
  // mesure, les gestes) et, sur un accessoire, une ligne. Tout vient du plan (`vue.semaineDeTest`) ; rien n'est recalculé ici.
  var ARRETS_DU_TEST = { sans_marge: 'Ton premier essai n’a rien laissé : on s’arrête là, ton max aujourd’hui est lu sur lui.',
    rate: 'Pas encore : on s’arrête là.', technique: 'La technique lâche : on s’arrête là.', sans_cran: 'Rien de plus lourd à ta salle : on s’arrête là.' };
  function carteDeTest(t, iExo, vue) {
    var M = function () { return racine.THModele; };
    // 200-2 — une barre que la semaine de mesure ne mesure pas CE JOUR-LÀ (une autre barre l'est) : ni « accessoire » ni test.
    // 19/11/2026 — « Squat : pas d'essai cette semaine. Ta force estimée vient de … » : la phrase du plan, sans geste.
    if (t.pasDEssai) return el('div', 'proposition-exercice proposition-test-acc test-sans-essai', t.pasDEssai.phrase);
    if (t.pasDeTest) return el('div', 'proposition-exercice proposition-test-acc', 'Pas de test pour ce mouvement aujourd\u2019hui\u00a0: s\u00e9ance l\u00e9g\u00e8re.');
    if (t.accessoire) {
      return el('div', 'proposition-exercice proposition-test-acc', t.garde
        ? 'Semaine de mesure : cet accessoire reste léger, sans aller au bout.' : 'Semaine de mesure : tu peux passer cet accessoire.');
    }
    if (t.tente) return carteDuMax(t, iExo, vue);
    var n = el('div', 'proposition-exercice proposition-test');
    n.setAttribute('data-iexo', String(iExo));
    n.appendChild(el('div', 'pc-texte', 'Semaine de mesure · ' + (t.mode === 'max' ? 'viser ton max' : 'série de mesure')));
    if (t.montee && t.montee.length && t.etat === 'a_faire') {
      n.appendChild(el('div', 'pc-detail test-montee', 'Montée : ' + t.montee.map(function (m) { return M().chargeFois(m.charge, m.reps); }).join(' · ')));
    }
    if (t.consigne) n.appendChild(el('div', 'pc-detail test-consigne', t.consigne.texte));
    if (t.arret) n.appendChild(el('div', 'pc-detail test-arret', ARRETS_DU_TEST[t.arret] || 'On s’arrête là.'));
    if (t.mesure) n.appendChild(el('div', 'pc-detail test-mesure', 'Mesuré : ' + M().chargeFois(t.mesure.charge, t.mesure.reps) +
      (t.mesure.vrai ? '' : ', max lu ' + M().kgTexte(Math.round(t.mesure.valeur))) + '.'));
    if (t.pourquoi && t.etat === 'a_faire') n.appendChild(el('div', 'pc-detail test-pourquoi', t.pourquoi.texte));
    var gestes = el('div', 'pc-gestes pc-choix');
    var bouton = function (classe, texte, cle) {
      var b = el('button', 'pc-refuser ' + classe, texte);
      b.type = 'button';
      b.addEventListener('click', function () { vue.surTest(iExo, cle); });
      gestes.appendChild(b);
    };
    var enCours = t.etat === 'a_faire' || t.etat === 'en_cours';
    if (t.ajout) bouton('pt-ajouter', t.ajout.suite ? 'Ajouter l’essai suivant' : 'Ajouter ces lignes', 'ajouter');
    if (t.videsPosees) bouton('pt-annuler', 'Annuler les lignes', 'annuler_lignes');
    if (enCours && !(t.essais && t.essais.length)) {
      bouton('pt-mode', t.mode === 'max' ? 'Plutôt une série de mesure' : 'Plutôt viser mon max', t.mode === 'max' ? 'mode_serie' : 'mode_max');
    }
    if (enCours && t.mode === 'max' && t.essais && t.essais.length) bouton('pt-arret', 'Arrêter le test', 'arret');
    if (enCours && !(t.essais && t.essais.length)) bouton('pt-pas', 'Pas aujourd’hui', 'pas_aujourdhui');
    if (gestes.childNodes.length) n.appendChild(gestes);
    return n;
  }

  // 27/12/2026 — « JE TENTE MON MAX » dans la séance : ce qui est de côté et les gestes du moment (le titre et la phrase sont dans la tête de l'exercice). `null` : rien à toucher.
  function carteDuMax(t, iExo, vue) {
    var enCours = t.etat === 'a_faire' || t.etat === 'en_cours', c = t.cote || {}, gestes = [];
    var geste = function (texte, cle, secondaire) { gestes.push({ texte: texte, classe: 'pt-' + cle, secondaire: secondaire, surClic: function () { vue.surTest(iExo, cle); } }); };
    if (enCours && t.ajout && t.ajout.suite) geste('Essai suivant', 'ajouter');
    if (enCours && t.essais.length) geste('Je m’arrête là', 'arret', true);
    if (enCours && !t.essais.length) geste('Revenir à mes séries prévues', 'revenir', true);
    if (t.apres) geste(t.apres.bouton, 'apres');
    if (!enCours && !t.reussi && !t.mesure && c.travail) geste('Revenir à mes séries prévues', 'revenir', true);
    if (!gestes.length) return null;
    var cote = [c.chauffes ? c.chauffes + (c.chauffes > 1 ? ' échauffements' : ' échauffement') : null, c.travail ? c.travail + (c.travail > 1 ? ' séries' : ' série') : null].filter(Boolean).join(', ');
    return propositionDExercice({ classe: 'proposition-test proposition-max', detail: enCours && cote ? 'Mises de côté : ' + cote + '.' : null, gestes: gestes }, iExo);
  }

  // « TU VISES COMBIEN ? » : la case est vide, deux faits au-dessus. `vue` : { nom, lourde, derniere, kg (au-dessus de la force du moment : à confirmer), max, mesure: { raison } | null, … }.
  function rendreFeuilleTenteMax(cible, vue) {
    vider(cible);
    var titre = function (x) { var t = el('div', 'feuille-t', x); t.appendChild(el('em', '', vue.nom)); cible.appendChild(t); };
    var menu = el('div', 'feuille-menu'), serie = function (s) { return M().chargeFois(s.charge, s.reps); };
    if (vue.mesure) {
      titre('Je tente mon max');
      cible.appendChild(el('p', 'feuille-aide', vue.mesure.raison));
      entreeMenu(menu, 'Faire une série de mesure', { classe: 'principal max-mesure', surClic: vue.surMesure });
      entreeMenu(menu, 'Plutôt viser mon max', { classe: 'max-viser', surClic: vue.surViser });
    } else if (vue.kg) {
      titre('Tu vises ' + M().kgTexte(vue.kg) + ' ?');
      cible.appendChild(el('p', 'feuille-aide', 'Ta barre la plus lourde : ' + serie(vue.lourde) + '. Tes dernières séances donnent environ ' + M().kgTexte(Math.round(vue.max)) + '.'));
      entreeMenu(menu, 'Changer la charge', { classe: 'max-changer', surClic: vue.surChanger });
      entreeMenu(menu, 'Garder ' + M().kgTexte(vue.kg), { classe: 'max-garder', surClic: function () { vue.surVoir(vue.kg); } });
    } else {
      titre('Tu vises combien ?');
      cible.appendChild(el('p', 'feuille-aide', 'Ta barre la plus lourde : ' + serie(vue.lourde) + '.' + (vue.derniere && vue.derniere.reps && serie(vue.derniere) !== serie(vue.lourde) ? ' Ta meilleure série du moment : ' + serie(vue.derniere) + '.' : '')));
      var champ = el('input', 'champ-temps-restant champ-max');
      champ.type = 'text';
      champ.setAttribute('inputmode', 'decimal');
      champ.setAttribute('aria-label', 'La charge que tu vises, en kg');
      champ.setAttribute('data-garde', '');
      cible.appendChild(champ);
      entreeMenu(menu, 'Voir la montée', { classe: 'principal max-voir', surClic: function () { var v = M().lireNombre(champ.value); if (v !== null && v > 0 && v <= 600) vue.surVoir(v); else champ.focus(); } });
    }
    cible.appendChild(menu);
    return cible;
  }

  // 193-4 — LA FEUILLE « SEMAINE DE TEST » du Profil : l'état, la façon barre par barre, lancer / annuler.
  function rendreFeuilleSemaineDeTest(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Semaine de mesure'));
    if (vue.phrase) cible.appendChild(el('p', 'feuille-aide', vue.phrase));
    var menu = el('div', 'feuille-menu');
    (vue.barres || []).forEach(function (b) {
      // 19/11/2026 — « Squat : pas d'essai cette semaine. … » : la phrase du coach, sans choix de façon.
      if (b.sansEssai) { menu.appendChild(el('p', 'feuille-aide test-sans-essai', b.sansEssai)); return; }
      var autre = b.mode === 'max' ? 'serie' : 'max';
      var etat = b.mesure ? (b.mesure.valeur !== null && b.mesure.valeur !== undefined
        ? 'mesuré ' + M().kgTexte(b.mesure.valeur, 1) : 'pas d’essai') : (b.mode === 'max' ? 'viser mon max' : 'série de mesure');
      entreeMenu(menu, b.nom + ' · ' + etat, b.mesure ? { desactive: true } : { surClic: function () { vue.surMode(b.slug, autre); } });
      // 202 — la raison du défaut prudent (la phrase du coach, sa source repliée) ; l'autre choix reste à un toucher.
      if (b.raison && !b.mesure) {
        menu.appendChild(el('p', 'feuille-aide test-raison', b.raison.texte));
        if (b.raison.sources && b.raison.sources.length) menu.appendChild(sourcesRepliees(b.raison.sources));
      }
    });
    if (vue.peutLancer) entreeMenu(menu, vue.libelleLancer || 'Faire une semaine de mesure', { surClic: vue.surLancer });
    if (vue.peutLancer && vue.surPlusTard) entreeMenu(menu, vue.libellePlusTard, { surClic: vue.surPlusTard });
    if (vue.actif) entreeMenu(menu, 'Annuler la semaine de mesure', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // 193-4 — LE BILAN DE FIN DE SEMAINE en tête de Saisie : « avant → mesuré », l'objectif « Pas encore », « Compris ».
  function carteBilanTest(k, v) {
    var c = el('div', 'carte-fin-bloc carte-bilan-test');
    c.appendChild(el('p', 'cfb-titre', k.titre));
    var l = el('div', 'cfb-bilan');
    k.lignes.forEach(function (x) { l.appendChild(el('p', 'cfb-ligne', x)); });
    c.appendChild(l);
    (k.objectifs || []).forEach(function (x) { c.appendChild(el('p', 'cfb-paris', x)); });
    var gestes = el('div', 'cfb-gestes');
    var b = el('button', 'cfb-commencer', 'Compris');
    b.type = 'button';
    b.addEventListener('click', function () { if (v.surCompris) v.surCompris(); });
    gestes.appendChild(b);
    c.appendChild(gestes);
    return c;
  }

  // MOTEUR §9.15.3 (94) — « En faire une série normale » / « La retirer ».
  var TEXTES_GESTES_DEGRESSIVE = { serie_normale: 'En faire une série normale', retirer: 'La retirer' };
  function propositionDeDegressiveVide(m, iExo, iSerie, vue) {
    return propositionDExercice({
      classe: 'proposition-degressive', texte: m.phrase,
      gestes: m.gestes.map(function (g) {
        return { texte: TEXTES_GESTES_DEGRESSIVE[g], classe: 'pd-' + g, surClic: function () { vue.surDegressiveVide(iExo, iSerie, g); } };
      })
    }, iExo);
  }

  // MOTEUR §9.15.2 (49-U10) — « Chauffe : 20 kg × 10 · 60 kg × 6 … », avec
  // « Ajouter » et « Non merci ». Le texte vient du plan (`chauffesDe`).
  function propositionDeChauffes(pc, iExo, vue) {
    return propositionDExercice({
      classe: 'proposition-chauffes chauffes-ligne', texte: pc.phrase, detail: pc.pourquoi || null, resume: 'Pourquoi cette chauffe ?', oui: 'Ajouter', non: 'Non merci',
      surOui: function () { vue.surAjouterChauffes(iExo); },
      surNon: function () { vue.surRefuserChauffes(iExo); }
    }, iExo);
  }

  // 30/12/2026 — « 27 kg × 20 : un bras, ou les deux ? », puis la date de qui a changé en route. Les mots et les choix viennent de `THUnCote.question`.
  function propositionUnCote(q, iExo, vue) {
    if (q.etape !== 'date') return propositionDExercice({ classe: 'proposition-un-cote', texte: q.texte, detail: q.detail,
      gestes: q.gestes.map(function (g) { return { texte: g.texte, secondaire: true, surClic: function () { vue.surUnCote(g.cle); } }; }) }, iExo);
    var date = el('input', 'uc-date'), carte;
    date.type = 'date'; date.value = q.date; date.setAttribute('aria-label', q.texte);
    carte = propositionDExercice({ classe: 'proposition-un-cote', texte: q.texte, apres: date, oui: q.oui, non: q.non,
      surOui: function () { if (date.value) vue.surUnCote('periode', date.value); else date.focus(); }, surNon: function () { vue.surUnCote(null); } }, iExo);
    return carte;
  }

  // MOTEUR §9.17 (50-1) — la carte du lest : le titre et le détail viennent du
  // plan (le formateur, une fois), les deux boutons sont « J’ai du lest » et
  // « Pas de lest ». Le MÊME composant que les chauffes et le schéma — aucune
  // seconde carte.
  function propositionDeLest(carte, iExo, vue) {
    // 175 (MOTEUR §9.17 bis) — la variante sans matériel : trois gestes, la même carte (le composant de la reprise).
    if (carte.variante) {
      return propositionDExercice({
        classe: 'proposition-lest', texte: carte.titre, detail: carte.detail,
        gestes: [
          { texte: carte.oui, classe: 'pl-oui', surClic: function () { vue.surLest(iExo, 'oui'); } },
          { texte: carte.variante.nom, classe: 'pl-variante', surClic: function () { vue.surLest(iExo, 'variante'); } },
          { texte: carte.non, classe: 'pl-non', surClic: function () { vue.surLest(iExo, 'non'); } }
        ]
      }, iExo);
    }
    return propositionDExercice({
      classe: 'proposition-lest', texte: carte.titre, detail: carte.detail,
      oui: carte.oui, non: carte.non, classeOui: 'pl-oui', classeNon: 'pl-non',
      surOui: function () { vue.surLest(iExo, 'oui'); },
      surNon: function () { vue.surLest(iExo, 'non'); }
    }, iExo);
  }

  // MOTEUR §9.17 bis (127) — la carte « marche suivante » : LE RENDU DE LA CARTE DU LEST (même composant, mêmes
  // classes, même place) ; `proposition-marche` ne fait que la nommer. Le titre, le détail et les deux libellés
  // viennent du plan.
  // 26/12/2026 — la version plus dure se montre : son image, le repère qui change, et la fiche au toucher.
  function voirLaMarche(carte, vue) {
    var b = el('button', 'marche-voir'), image = vue.imageDeLaMarche(carte.cible);
    b.type = 'button';
    if (image) {
      var cadre = el('span', 'marche-image'), i = el('img');
      i.alt = '';
      i.addEventListener('error', function () { cadre.hidden = true; });
      i.src = image;
      cadre.appendChild(i);
      if (carte.repere) {
        var t = el('span', 'marche-repere');
        t.style.left = carte.repere.x + '%';
        t.appendChild(el('b', null, carte.repere.texte));
        cadre.classList.add('avec-repere');
        cadre.appendChild(t);
      }
      b.appendChild(cadre);
    }
    b.appendChild(el('u', null, carte.voir));
    b.addEventListener('click', function () { vue.surVoirLaMarche(carte.cible); });
    return b;
  }
  function propositionDeMarche(carte, iExo, vue) {
    return propositionDExercice({
      classe: 'proposition-lest proposition-marche', texte: carte.titre, detail: carte.detail,
      apres: carte.voir ? voirLaMarche(carte, vue) : null,
      // avec son image (une tenue de force), les deux gestes l'un sous l'autre ; sinon côte à côte
      gestes: carte.voir ? [{ texte: carte.oui, classe: 'pl-oui', surClic: function () { vue.surMarche(iExo, 'oui'); } },
                            { texte: carte.non, classe: 'pl-non', surClic: function () { vue.surMarche(iExo, 'non'); } }] : null,
      oui: carte.oui, non: carte.non, classeOui: 'pl-oui', classeNon: 'pl-non',
      surOui: function () { vue.surMarche(iExo, 'oui'); },
      surNon: function () { vue.surMarche(iExo, 'non'); }
    }, iExo);
  }

  // 16/11/2026 (« Essayer la marche », MOTEUR §9.17 bis delta) — la marche essayée : la phrase du plan et « Annuler » (secondaire)
  // tant qu'aucune série n'est faite ; puis, une fois, le repli « Remettre <départ> » / « Continuer ». Le texte vient du plan.
  function propositionDEssaiDeMarche(em, iExo, vue) {
    if (em.repli) {
      // en reps, revenir est le conseil ; pour une tenue, la phrase conseille de continuer en moins dur : le geste conseillé est le plein, le premier.
      var remettre = { texte: em.repli.remettre, classe: 'pme-remettre', secondaire: em.secondes === true, surClic: function () { vue.surEssaiMarche(iExo, 'remettre'); } };
      var continuer = { texte: em.repli.continuer, classe: 'pme-continuer', secondaire: em.secondes !== true, surClic: function () { vue.surEssaiMarche(iExo, 'continuer'); } };
      return propositionDExercice({
        classe: 'proposition-marche-essai proposition-marche-repli', texte: em.repli.texte,
        gestes: em.secondes ? [continuer, remettre] : [remettre, continuer]
      }, iExo);
    }
    return propositionDExercice({
      classe: 'proposition-marche-essai' + (em.secondes ? ' en-ligne' : ''), texte: em.texte,
      gestes: em.annuler ? [{ texte: em.annuler, classe: 'pme-annuler', secondaire: true, surClic: function () { vue.surEssaiMarche(iExo, 'annuler'); } }] : []
    }, iExo);
  }

  // MOTEUR §14.5 (49-U15) — « Changer de schéma » : la phrase, le détail,
  // « Passer à 6-8 reps » / « Garder 3-5 ». Lue sur le plan (`escalier.carte`).
  function propositionDeSchema(carte, iExo, vue) {
    // MOTEUR §14.7 (49-U17) — la carte de la SÉRIE DE PLUS : « Ajouter une
    // série » / « Non merci », la même réponse (`vue.surSchema`).
    // MOTEUR §14 (111) — la carte de la DÉGRESSIVE PROPOSÉE : la même carte et
    // le même geste que la série de plus, « Ajouter une dégressive » / « Non merci ».
    // MOTEUR §10 bis (113) — AU PLAFOND DE LA SALLE, la troisième marche : un frère plus chargeable, « Changer
    // d'exercice » / « Non merci ». La même carte, la même réponse (`vue.surSchema`).
    // 175 (MOTEUR §10 bis) — À LA PLUS LOURDE DE LA SALLE, LA CARTE DES LEVIERS : « 30 kg × 15, la plus lourde de ta salle. Pour
    // continuer à monter : » puis un geste par levier (un frère plus chargeable, le tempo lent, plus de reps, une charge dans
    // Ma salle) et « Garder ». Le composant des choix de la carte de reprise ; la réponse est `vue.surLevier(iExo, cle)`.
    if (carte.type === 'leviers') {
      var gestesL = (carte.leviers || []).map(function (lv) {
        return { texte: lv.texte, classe: 'pl-levier pl-' + lv.cle, surClic: function () { vue.surLevier(iExo, lv.cle); } };
      });
      gestesL.push({ texte: carte.non, classe: 'pl-garder', surClic: function () { vue.surLevier(iExo, 'garder'); } });
      return propositionDExercice({ classe: 'proposition-leviers', texte: carte.phrase, detail: carte.detail, gestes: gestesL }, iExo);
    }
    if (carte.type === 'remplacement') {
      return propositionDExercice({
        classe: 'proposition-remplacement', texte: carte.phrase, detail: carte.detail,
        oui: carte.oui, non: carte.non, classeOui: 'prp-oui', classeNon: 'prp-non',
        surOui: function () { vue.surSchema(iExo, 'acceptee'); },
        surNon: function () { vue.surSchema(iExo, 'refusee'); }
      }, iExo);
    }
    // 174 — la 4e marche : « Alléger » / « Garder N séries » (« Garder la charge » en force). La même réponse.
    if (carte.type === 'alleger') {
      return propositionDExercice({
        classe: 'proposition-alleger', texte: carte.phrase, detail: carte.detail,
        oui: carte.oui, non: carte.non, classeOui: 'pal-oui', classeNon: 'pal-non',
        surOui: function () { vue.surSchema(iExo, 'acceptee'); },
        surNon: function () { vue.surSchema(iExo, 'refusee'); }
      }, iExo);
    }
    if (carte.type === 'degressive') {
      return propositionDExercice({
        classe: 'proposition-degressive-proposee', texte: carte.phrase, detail: carte.detail, reco: carte.reco,
        oui: carte.oui, non: carte.non, classeOui: 'pdp-oui', classeNon: 'pdp-non',
        surOui: function () { vue.surSchema(iExo, 'acceptee'); },
        surNon: function () { vue.surSchema(iExo, 'refusee'); }
      }, iExo);
    }
    // 25/12/2026 — le repos d'abord : « Et si tu te reposais plus ? », « Attendre 2 min » / « Garder ce rythme ».
    if (carte.type === 'repos') {
      return propositionDExercice({
        classe: 'proposition-serie proposition-repos', texte: carte.phrase, detail: carte.detail,
        oui: carte.oui, non: carte.non, classeOui: 'prs-oui', classeNon: 'prs-non',
        surOui: function () { vue.surSchema(iExo, 'acceptee'); },
        surNon: function () { vue.surSchema(iExo, 'refusee'); }
      }, iExo);
    }
    if (carte.type === 'serie_de_plus') {
      return propositionDExercice({
        classe: 'proposition-serie', texte: carte.phrase, detail: carte.detail,
        oui: carte.oui, non: carte.non, classeOui: 'psp-oui', classeNon: 'psp-non',
        surOui: function () { vue.surSchema(iExo, 'acceptee'); },
        surNon: function () { vue.surSchema(iExo, 'refusee'); }
      }, iExo);
    }
    return propositionDExercice({
      classe: 'proposition-schema', texte: carte.phrase, detail: carte.detail,
      oui: carte.oui, non: carte.non, classeOui: 'ps-oui', classeNon: 'ps-non',
      surOui: function () { vue.surSchema(iExo, 'acceptee'); },
      surNon: function () { vue.surSchema(iExo, 'refusee'); }
    }, iExo);
  }

  // §9.14 — la ligne proposée validée à vide : on ne valide pas, on met le
  // curseur dans ses reps et on le montre, sans alarme ni rouge.
  function demanderReps(racine, iExo, iSerie) {
    if (!racine) return false;
    var r = racine.querySelector('.serie[data-iexo="' + iExo + '"][data-iserie="' + iSerie + '"]');
    var champ = r && r.querySelector('.rp-serie');
    var input = champ && champ.querySelector('input');
    if (!input) return false;
    champ.classList.remove('a-taper');
    void champ.offsetWidth;
    champ.classList.add('a-taper');
    input.focus();
    return true;
  }

  // ECRAN §3 bis.3 bis (prompts 100 puis 105) — la série validée avec une case
  // obligatoire vide et sans chiffre gris du coach : CHACUNE de ces cases
  // s'entoure de rouge et tremble (sauf mouvement réduit, en CSS), et le clavier
  // s'ouvre sur la première. `noms` : les cases manquantes, dans l'ordre de la
  // ligne (`THSeance.casesManquantes`). Une case perd son rouge à la première
  // frappe (`beforeinput` : le pavé de durée annule l'`input`).
  // `reponse` (27/12/2026) : la case de charge vide est la réponse à la question du calage (`reponseCalage`) ; la carte le dit, le rouge seul ne disait pas quoi taper.
  function demanderCases(racine, iExo, iSerie, noms, reponse) {
    if (!racine || !noms || !noms.length) return false;
    var r = racine.querySelector('.serie[data-iexo="' + iExo + '"][data-iserie="' + iSerie + '"]');
    if (!r) return false;
    var bloc = reponse === true ? r.closest('.bloc-seance') : null, refus = bloc ? bloc.querySelector('[data-iexo="' + iExo + '"] .habituelle-refus') : null;
    if (refus) { refus.textContent = 'Tape ta charge d’abord.'; refus.hidden = false; }
    var premier = null;
    var rouge = false;
    noms.forEach(function (nom) {
      var champ = r.querySelector('[data-champ="' + nom + '"]');
      // 132 (ECRAN-SAISIE §3 ter.6) — la case « ÉLASTIQUE » est un bouton (elle ouvre la liste) : elle passe au rouge,
      // et le rouge part au choix (le redessin).
      if (champ && champ.classList.contains('el-case')) {
        champ.classList.remove('case-vide');
        void champ.offsetWidth;
        champ.classList.add('case-vide');
        rouge = true;
        return;
      }
      var input = champ && champ.querySelector('input');
      if (!input) return;
      champ.classList.remove('case-vide');
      void champ.offsetWidth;
      champ.classList.add('case-vide');
      var retirer = function () {
        if (refus) refus.hidden = true;
        champ.classList.remove('case-vide');
        input.removeEventListener('beforeinput', retirer);
        input.removeEventListener('input', retirer);
      };
      input.addEventListener('beforeinput', retirer);
      input.addEventListener('input', retirer);
      if (!premier) premier = input;
    });
    if (!premier) return rouge;
    premier.focus();
    return true;
  }

  // 233 — LE CHRONO DE TENUE. Un exercice mesuré au temps (hors cardio/sport : le choix est de l'app, `vue.tenueDe`) : « ▶ Chrono »
  // démarre un chrono qui compte ; à la durée visée la cloche et la vibration (app) ; il continue tant qu'on tient ; « Stop » écrit
  // la durée dans la série (jamais validée d'office), « Annuler » n'écrit rien. L'écran ne calcule rien : `info` =
  // `{ actif, secondes, cible }`, et le compteur se met à jour par `majTenue` sans redessiner la séance.
  function chronoDeTenue(info, vue, iExo, iSerie) {
    var n = el('div', 'tenue' + (info.actif ? ' en-cours' : ''));
    n.setAttribute('data-tenue', '1');
    if (info.guide) {   // 26/12/2026 — un étirement que l'app sait montrer : le guide des deux côtés à la place du chrono qu'on arrête soi-même
      n.appendChild(boutonDeFiche('tenue-go', info.guide, function () { vue.surEtirer(iExo, iSerie); }));
      return n;
    }
    if (!info.actif) {
      var go = el('button', 'tenue-go', '\u25b6\u00a0Chrono');
      go.type = 'button';
      go.setAttribute('aria-label', 'Démarrer le chrono de tenue' + (info.cible ? ', visée ' + info.cible + ' secondes' : ''));
      go.addEventListener('click', function () { vue.surTenueDemarrer(iExo, iSerie); });
      n.appendChild(go);
      if (info.cible && !info.dite) n.appendChild(el('span', 'tenue-vise num', 'visée\u00a0' + mmss(info.cible)));
      return n;
    }
    var t = el('span', 'tenue-t num' + (info.cible && info.secondes >= info.cible ? ' atteinte' : ''), mmss(info.secondes));
    t.setAttribute('data-tenue-t', '1');
    n.appendChild(t);
    if (info.cible) n.appendChild(el('span', 'tenue-vise num', '/\u00a0' + mmss(info.cible)));
    var stop = el('button', 'tenue-stop principal', 'Stop');
    stop.type = 'button';
    stop.setAttribute('aria-label', 'Arrêter et écrire la durée');
    stop.addEventListener('click', function () { vue.surTenueStop(); });
    n.appendChild(stop);
    var ann = el('button', 'tenue-annuler discret', 'Annuler');
    ann.type = 'button';
    ann.addEventListener('click', function () { vue.surTenueAnnuler(); });
    n.appendChild(ann);
    return n;
  }
  // 31/12/2026 (demande d'Aurélien : « gainage et les exos comme ça doivent tenir sur une ligne ») — hors superset, le chrono est DANS la rangée :
  // « ▶ » à gauche de la coche ; la durée visée est déjà le gris de la case. En marche, la même rangée porte « Annuler », le compteur et « Stop ».
  // Dans un superset, la rangée porte déjà le nom de l'exercice : le chrono y reste dessous (`chronoDeTenue`).
  function boutonChrono(info, vue, iExo, iSerie) {
    var go = el('button', 'tenue-go');
    go.type = 'button';
    var v = svg('svg', null, { viewBox: '0 0 24 24' });
    v.appendChild(svg('path', null, { d: 'M8 5.5v13l10.5-6.5z' }));
    go.appendChild(v);
    go.setAttribute('aria-label', info.guide || 'Démarrer le chrono de tenue' + (info.cible ? ', visée ' + info.cible + ' secondes' : ''));
    go.addEventListener('click', function () { if (info.guide) vue.surEtirer(iExo, iSerie); else vue.surTenueDemarrer(iExo, iSerie); });
    return go;
  }
  function chronoEnMarche(rangee, info, vue) {
    var n = chronoDeTenue(info, vue), t = n.querySelector('.tenue-t'), vise = n.querySelector('.tenue-vise');
    var temps = el('div', 'tenue-temps');
    temps.appendChild(t);
    if (vise) temps.appendChild(vise);
    rangee.setAttribute('data-tenue', '1');
    rangee.appendChild(n.querySelector('.tenue-annuler'));
    rangee.appendChild(temps);
    rangee.appendChild(n.querySelector('.tenue-stop'));
  }
  // Le tic du chrono : met à jour le compteur sans redessiner. Rend `true` si un chrono de tenue est affiché.
  function majTenue(racineEcran, secondes, cible) {
    var t = racineEcran && racineEcran.querySelector ? racineEcran.querySelector('[data-tenue-t]') : null;
    if (!t) return false;
    t.textContent = mmss(secondes);
    t.classList.toggle('atteinte', !!cible && secondes >= cible);
    return true;
  }

  function chronoDansLaLigne(vue, bloc, iExo) {
    return !vue.programme && !bloc.superset && typeof vue.tenuePossible === 'function' && vue.tenuePossible(iExo);
  }
  function rangeeDeSerie(bloc, s, complets, vue, reaction, medaille) {
    var iExo = s._iExo, iSerie = s._iSerie;
    var g = gabaritDe(vue, s.exercise_slug);
    var noms = colonnesDe(g);
    var champs = noms.map(function (n) { return M().champDeMesure(n); });
    // §7 quindecies.3 (52-1) — dans l'éditeur, un exercice DÉJÀ FAIT n'a plus
    // de champ de charge : le coach décide d'après les séances, et la légende
    // le dit. Rien n'est ignoré sans être dit.
    var cp = vue.programme && vue.chargeProgramme ? vue.chargeProgramme(s.exercise_slug) : null;
    var sansCharge = !!cp && !cp.depart;
    var enBande = !!bandeDuBloc(bloc, vue, g);
    var classeGrille = classeDeGrille(g) + (vue.programme ? ' programme' : '') +
      (sansCharge ? ' sans-charge' : '') + (enBande ? ' sans-prec' : '');

    // §2.6 — l'éclairage porte sur le TOUR, jamais sur la ligne isolée.
    //
    // ⚠️ §2.5 PRÉCISÉ LE 13/09 APRÈS ESSAI SUR DEVICE. « Les échauffements ne
    // sont jamais surlignés » portait sur l'ÉCLAIRAGE DU TOUR, pas sur la
    // validation : une chauffe faite doit se voir comme faite. Le chantier 27
    // avait appliqué la règle trop largement — une chauffe validée restait
    // grise, sur les blocs simples comme dans les supersets.
    //
    // Une série qui appartient à un tour s'allume donc AVEC SON TOUR ; une
    // série qui n'en a pas — chauffe, dégressive, tentative manquée — s'allume
    // dès qu'elle est validée, pour elle seule.
    // En mode programme, rien n'est fait : aucune ligne ne s'allume, jamais.
    // 261 — dans les TOURS, une ligne est verte quand SA série est faite (aucun fond de tour : « la coche suffit »).
    var enTours = bloc.superset && !vue.programme;
    var allumee = vue.programme ? false : (enTours ? !!s.faite : (s.tour ? complets[s.tour] === true : !!s.faite));

    // §7 undecies.2 — un espace et un filet plus clair entre les tours. Aucun
    // texte : `A1`, `B1`, `C1` disent déjà « tour 1 », et un libellé coûtait
    // cinq rangs sur un bloc à deux tours de chauffe et trois de travail.
    //
    // ⚠️ LA MARQUE VA SUR LA LIGNE, PAS SUR LA RANGÉE. C'est la ligne qui porte
    // le fond de glissement ; une marge posée sur la rangée laisserait le fond
    // rouge dépasser dans l'espace, au-dessus du vide.
    // La marque de tour passe à la phrase du coach quand elle précède la ligne :
    // l'espace va AU-DESSUS de la phrase, pas entre elle et sa série.
    var proposee = !!(reaction && reaction.proposee);
    // MOTEUR §9.14 bis (68A) — une ligne d'élan : la charge du coach, la fourchette.
    var elan = !!(reaction && reaction.elan);
    // MOTEUR §14.7 (49-U17) — la ligne de la série de plus, à la couleur du coach.
    var ajoutee = !!(reaction && reaction.ajoutee);
    var ligne = el('div', 'ligne-serie' +
      (s.debutTour && !(reaction && reaction.message) ? ' debut-tour' : '') +
      (proposee ? ' proposee' : '') + (ajoutee ? ' ajoutee' : ''));
    var fond = el('div', 'glisse-fond', 'Supprimer');
    var rangee = el('div', 'serie' + classeGrille + (allumee ? ' faite' : '') + (!vue.programme && s.faite ? ' fait' : '') +
      (!vue.programme && s.faite && typeof vue.sousCible === 'function' && vue.sousCible(iExo, iSerie) ? ' sous-cible' : ''));
    rangee.setAttribute('data-iexo', iExo);
    rangee.setAttribute('data-iserie', iSerie);

    var eti = etiquetteDeSerie(bloc, s);
    // 151 — la seconde baisse porte son rang (« D2 », la lecture de « 2ᵉ baisse »), lu sur le plan.
    if (!bloc.superset && s.type_serie === 'degressive' && reaction && reaction.baisse > 1) eti = { texte: 'D' + reaction.baisse, classe: 'd' };
    // Une note propre à CETTE série se signale sur son numéro — sinon elle
    // serait invisible, et une donnée qu'on ne voit pas est une donnée dont on
    // ne se souvient pas.
    var no = el('button', 'no-serie ' + eti.classe + (s.note ? ' a-note' : ''), eti.texte);
    no.type = 'button';
    // M05 (23/12/2026) — lus à voix haute, « 1 » et une case d'effort vide ne disaient pas de quoi ils parlent.
    var numero = numeroDeSerie(bloc, s, eti);
    no.setAttribute('aria-label', 'Série ' + numero + (s.estTravail ? motDuType(s) : '') + ', type, note, supprimer');
    no.addEventListener('click', function () { vue.surNumero(iExo, iSerie); });
    rangee.appendChild(no);
    var avecChrono = chronoDansLaLigne(vue, bloc, iExo);
    var info233 = !vue.programme && typeof vue.tenueDe === 'function' ? vue.tenueDe(iExo, iSerie) : null;
    var enMarche = avecChrono && !!info233 && info233.actif;
    if (avecChrono) rangee.classList.add('avec-chrono');
    if (enMarche) { rangee.classList.add('en-tenue'); chronoEnMarche(rangee, info233, vue); }
    // 261 — dans les tours, chaque ligne dit son exercice : la forme colorée (rond, carré, triangle) et le nom court ; une chauffe
    // ou une baisse dit son TYPE à la place du nom (la lettre du badge et la forme disent quel exercice).
    if (enTours) {
      var iEx = 0;
      (bloc.exercices || []).forEach(function (e, k) { if (e._iExo === iExo) iEx = k; });
      var exL = (bloc.exercices || [])[iEx];
      rangee.classList.add('en-tours');
      rangee.setAttribute('data-ex', String(iEx));
      var nl = el('div', 'nom-ligne' + (s.type_serie === 'echauffement' ? ' chauffe' : s.type_serie === 'degressive' ? ' degressive' : ''));
      nl.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(iEx)));
      var nomL = s.type_serie === 'echauffement' ? 'Chauffe' : s.type_serie === 'degressive' ? '\u2193 Dégressive' : M().nomParle(exL ? exL.nom : '');
      nl.appendChild(el('span', 'nom-ligne-t', nomL));
      rangee.appendChild(nl);
    }

    // ⚠️ LE SECOND POINT DE RENDU (chantier 39). Le chantier 38 a corrigé le
    // FANTÔME ; la colonne, elle, alignait toujours par indice brut — et les deux
    // se contredisaient à l'écran, sur la même ligne :
    //
    //   ligne de travail n° 1 : fantôme 120 kg ✅ · « précédent » 40 kg ❌
    //
    // C'est la colonne qu'on lit pour savoir quoi charger. Même règle, même
    // fonction : la Nᵉ série d'un type montre la Nᵉ série du MÊME type, et sans
    // correspondant elle ne montre rien.
    //
    // ⚠️ ET ELLE VIENT DE LA SÉANCE PASSÉE UNIQUEMENT, jamais de la saisie en
    // cours — c'est ce qui la distingue du fantôme, et ça restera vrai quand le
    // moteur parlera : le fantôme dira CE QU'IL FAUT FAIRE, la colonne CE QUI A
    // ÉTÉ FAIT. `Seance.correspondant` ne lit que `prec`, donc la distinction
    // tient par construction.
    // ⚠️ MÊME LECTURE DE L'ANTÉCÉDENT DANS LES DEUX MODES, et c'est le point :
    // `correspondant` porte la règle du chantier 38 — la Nᵉ série d'un TYPE
    // regarde la Nᵉ série du MÊME type, jamais l'indice brut. L'éditeur s'en
    // sert aussi depuis le chantier 44, donc il n'y a pas de seconde lecture
    // d'historique à écrire, ni à faire diverger.
    var ligneP = S().correspondant(seriesDeSonExercice(bloc, s), iSerie,
      vue.precedent(s.exercise_slug, s._iExo));
    if (!vue.programme && !enBande && !enMarche) {
      rangee.appendChild(el('div', 'prec num', M().formatPrecedent(ligneP, g.mesure, g.nature, s.exercise_slug)));
    }

    // ⚠️ EN MODE PROGRAMME, LE GRIS EST CE QU'ON A RÉELLEMENT SOULEVÉ
    // (§7 septendecies.2). Le chantier 43 n'affichait rien, de peur qu'une
    // valeur grise se lise comme une valeur déjà programmée. Arbitré le 15/09 :
    // **ce n'est pas une valeur à arbitrer, c'est du contexte** — la routine
    // dit la structure, et montre où l'on en est. Non modifiable, non
    // enregistrée : elle n'est que le placeholder d'un champ vide.
    //
    // La CHARGE seulement. Les reps, elles, SONT la prescription : un gris
    // dessous rendrait « champ vide » et « 8 reps programmées » indiscernables.
    var f = vue.programme
      ? { charge_kg: ligneP ? ligneP.charge_kg : null }
      : vue.fantome(iExo, iSerie);
    // 256 (D12) — UNE SÉRIE VALIDÉE NE MONTRE PLUS DE FANTÔME DANS UNE CASE QU'ELLE N'A PAS : une course validée avec la seule distance
    // laissait « 30:00 » en gris dans la durée, alors que `duree_s` est nul. Ce qui est écrit s'affiche ; ce qui ne l'est pas reste vide.
    if (s.faite && !vue.programme) f = {};
    // Une seule boucle pour les quatre gabarits : le champ porte sa colonne, son
    // unité et son facteur de conversion. La vue ne sait rien de la différence
    // entre une seconde et un kilomètre.
    if (!enMarche) champs.forEach(function (c, iChamp) {
      var classe = (iChamp === 0 ? 'ch-serie' : 'rp-serie') + ' num';
      var nom = noms[iChamp];
      if (sansCharge && nom === 'charge_kg') return;
      // 132 (ECRAN-SAISIE §3 ter.6, maquette `maquette-elastiques-v2.html`, écran 3) — LA CASE « ÉLASTIQUE » : le nom
      // tapé (choisi) de la série, sinon le gris du coach (`f.elastique`, le pré-remplissage du plan), sinon « choisir ».
      // Elle ouvre la feuille de choix (`vue.surElastique`). Jamais une charge : le nom, et sa pastille.
      if (c.saisie === 'elastique') {
        var choisi = s.elastique || null, gris = choisi ? null : (f && f.elastique) || null;
        var caseEl = el('button', classe + ' el-case' + (choisi ? '' : ' vide') + (gris ? ' gris' : '') +
          (proposee || elan ? ' coach' : ''));
        caseEl.type = 'button';
        if (choisi || gris) caseEl.appendChild(pastille(choisi || gris));
        // 163 — sans élastique déclaré : « Ajoute tes élastiques » (la feuille d'ajout), jamais « choisir » dans le vide.
        var aAjouter = !choisi && !gris && typeof vue.elastiqueAAjouter === 'function' && vue.elastiqueAAjouter(s.exercise_slug);
        caseEl.appendChild(el('span', 'el-case-nom', choisi || gris || (aAjouter ? 'Ajoute tes élastiques' : 'choisir')));
        caseEl.setAttribute('aria-label', 'Élastique : ' + (choisi || gris || (aAjouter ? 'ajoute tes élastiques' : 'à choisir')));
        caseEl.setAttribute('data-champ', nom);
        caseEl.addEventListener('click', function () { if (vue.surElastique) vue.surElastique(iExo, iSerie); });
        rangee.appendChild(caseEl);
        return;
      }
      // `data-champ` : la case se retrouve par son nom (§3 bis.3 bis, `demanderCases`).
      if (c.saisie === 'chrono') {
        var chrono = champChrono(classe, s[c.cle], f[c.cle],
          function (v) { vue.surChamp(iExo, iSerie, nom, v); }, { libelle: nomDeCase(c, g.nature, numero) + ', en heures, minutes et secondes' });
        chrono.setAttribute('data-champ', nom);
        rangee.appendChild(chrono);
        return;
      }
      // §9.14 — sur la ligne proposée, la charge est celle du coach, et les
      // reps n'ont que la fourchette pour indication.
      var fourchette = (proposee || elan) && c.cle === 'reps' && reaction.fourchette
        ? reaction.fourchette[0] + '-' + reaction.fourchette[1] : null;
      // §9.17 — UNE AIDE SE TAPE EN POSITIF ET SE RANGE EN NÉGATIF, par
      // `rangerAide` et nulle part ailleurs : le champ montre la valeur absolue
      // (« 22,5 »), la série garde −22,5. Une fonction, pas un signe à retenir.
      //
      // 50-1 bis — SAUF DANS L'ÉDITEUR DE ROUTINE (`vue.programme`) : la CIBLE d'une
      // aide y reste POSITIVE (« 25 » sous « AIDE (KG) », `charge_cible_kg` est borné
      // à 0..1000 et le brouillon garde le texte tapé). La conversion se fait plus
      // tard, à la validation d'une série (`validerSerie`), par la même fonction.
      var aide = g.nature === 'aide' && c.cle === 'charge_kg';
      var versChamp = function (v) { return aide ? M().aideAffichee(v) : v; };
      var caseSerie = champSerie(classe + ((proposee || elan) && c.cle === 'charge_kg' ? ' coach' : ''),
        versChamp(enUniteDeSaisie(s[c.cle], c.facteur)),
        versChamp(enUniteDeSaisie(f[c.cle], c.facteur)),
        c.unite,
        function (v) { vue.surChamp(iExo, iSerie, nom, aide && !vue.programme ? M().rangerAide(v) : v, v); },
        { nom: nomDeCase(c, g.nature, numero), indication: fourchette, max: M().maxDeSaisie(nom), plus: M().estSerieDeMesure(s) && c.cle === 'reps',
          ferme: c.cle === 'reps' && !vue.programme,
          selectionne: !!s.faite && !vue.programme,   // carnet (D2) : corriger une série validée remplace son chiffre
          surQuitte: typeof vue.surChampQuitte === 'function'
            ? function () { vue.surChampQuitte(iExo, iSerie, nom); } : null });
      caseSerie.setAttribute('data-champ', nom);
      // 26/11/2026 (lot 5 n° 6) — la case de charge de la ligne 1 SERT DE RÉPONSE à « Ta charge habituelle ? » : cernée d'ambre. Le plan le dit (`ligne.reponseCalage`), l'écran ne décide rien.
      if (c.cle === 'charge_kg' && !vue.programme && typeof vue.reponseCalage === 'function' && vue.reponseCalage(iExo, iSerie)) caseSerie.classList.add('reponse-calage');
      // 27/12/2026 (maquette validée) — la case se remplit selon ce que pèse la chauffe ; la 1re série de travail est pleine.
      var part = c.cle === 'charge_kg' && !vue.programme && !s.faite && typeof vue.partDeLaChauffe === 'function' ? vue.partDeLaChauffe(iExo, iSerie, s.charge_kg) : null;
      if (part !== null) poserLaPart(caseSerie, part);
      rangee.appendChild(caseSerie);
    });

    if (g.effort && !vue.programme) {
      var eff = el('button', 'eff-serie num' + (texteEffort(s) ? ' plein' : '') + (texteEffort(s).length > 4 ? ' longue' : '') + (s.faite ? '' : ' eff-attente'), texteEffort(s));
      eff.type = 'button';
      eff.setAttribute('aria-label', 'Effort de la série ' + numero + (texteEffort(s) ? '\u00a0: ' + texteEffort(s) + (s.ressenti ? ' en réserve' : '') : ''));
      // Lot 4 (n° 4a) — le MOT « fait » est retiré (la ligne verte, le numéro plein et la coche le disent déjà) ; la case d'effort d'une série validée sans effort s'éteint seulement.
      if (s.faite && !texteEffort(s)) eff.classList.add('eff-vide');
      eff.addEventListener('click', function () { vue.surEffort(iExo, iSerie); });
      rangee.appendChild(eff);
    }

    // Une série validée n'a plus de chrono : sa place reste, les cases ne bougent pas.
    if (avecChrono && !enMarche) rangee.appendChild(info233 ? boutonChrono(info233, vue, iExo, iSerie) : el('span'));
    if (!vue.programme && !enMarche) {
      var ok = el('button', 'ok-serie' + (s.faite ? ' cochee' : '') + (medaille ? ' medaillee' : ''));
      ok.type = 'button';
      ok.setAttribute('aria-label', (s.faite ? 'Dévalider' : 'Valider') + ' la série ' + numero + (medaille ? ', record' : ''));
      if (medaille) ok.appendChild(medailleGravee());
      else {
        var v = svg('svg', null, { viewBox: '0 0 24 24' });
        v.appendChild(svg('path', null, { d: 'M5 13l4 4L19 7' }));
        ok.appendChild(v);
      }
      ok.addEventListener('click', function (ev) { vue.surValider(iExo, iSerie, ev); });
      rangee.appendChild(ok);
    }

    ligne.appendChild(rangee);
    // 233 — LE CHRONO DE TENUE, sous la rangée dans un superset seulement (planche, gainage, isométrie) : ▶ démarre, Stop écrit la durée.
    if (info233 && !avecChrono) ligne.appendChild(chronoDeTenue(info233, vue, iExo, iSerie));
    // 152 — le mot d'une série `echec` : « à l'échec » (ambre) à 1 rep et plus, « manquée » à 0.
    // Une série passée « À l'échec » dont les reps sont encore vides n'est pas faite : elle dit son type (« E »), « manquée » attend le 0.
    var motLigne = !s.horsCalcul && M().estEchecPrevu(s) ? 'à l’échec' : s.motEchec;
    // 256 (D14) — UNE LIGNE DE RECUL S'ANNONCE DÈS LE PLAN : avant la validation la série est encore `travail` en base (le type s'écrit à
    // « ✓ », `typerSelonLePlan`) ; le plan, lui, sait déjà que c'est un recul (`vue.reculDuPlan`, lu sur `lignes[i].type`).
    if (!vue.programme && !s.faite && typeof vue.reculDuPlan === 'function' && !/^plus légère/.test(motLigne || '') && vue.reculDuPlan(iExo, iSerie)) {
      motLigne = motLigne ? 'plus légère \u00b7 ' + motLigne : 'plus légère';
    }
    // 19/12/2026 — une ligne de recul dont la charge est ESTIMÉE (le plan : `lignes[i].estimee`) le dit à droite ; le signe et le mot sont ceux du moteur.
    var estime = !vue.programme && !s.faite && typeof vue.reculEstime === 'function' ? vue.reculEstime(iExo, iSerie) : null;
    if (estime) {
      var motEst = el('span', 'est-mot', estime.signe + '\u00a0' + estime.mot);
      ligne.classList.add('recul-estime');
      if (motLigne) { var etqEst = el('div', 'etq-ligne etq' + (s.estTravail ? ' fond' : ''), motLigne); etqEst.appendChild(motEst); ligne.appendChild(etqEst); }
      else { var etqSeul = el('div', 'etq-ligne etq'); etqSeul.appendChild(motEst); ligne.appendChild(etqSeul); }
    } else if (motLigne) ligne.appendChild(el('div', 'etq-ligne etq' + (s.estTravail ? ' fond' : ''), motLigne));
    ligne.appendChild(fond);
    brancherGlissement(ligne, function () { vue.surSupprimerSerie(iExo, iSerie); });
    return ligne;
  }

  // §2.3 — dans un superset, le numéro porte la LETTRE de l'exercice et le TOUR.
  // Le type ne s'y écrit plus en toutes lettres : il reste dans la couleur,
  // exactement comme au détail de séance. Hors superset : la lettre du type, ou le
  // numéro de la série de travail.
  // REN1-10 (23/12/2026) — LE TITRE DE LA FEUILLE D'UNE SÉRIE EST SON NUMÉRO À L'ÉCRAN (« Série 1 », « Série A2 ») ; une chauffe ou une
  // dégressive, qui n'ont pas de numéro, disent leur type.
  function titreDeSerie(blocs, iExo, iSerie) {
    var titre = 'Série';
    (blocs || []).forEach(function (b) {
      (b.exercices || []).forEach(function (x) {
        (x.series || []).forEach(function (s) {
          if (s._iExo !== iExo || s._iSerie !== iSerie) return;
          var t = LIBELLE_TYPE.filter(function (l) { return l[0] === s.type_serie; })[0];
          titre = b.superset || s.estTravail || !t ? 'Série ' + numeroDeSerie(b, s, etiquetteDeSerie(b, s)) : t[1];
        });
      });
    });
    return titre;
  }
  function etiquetteDeSerie(bloc, s) {
    var e = etiquetteDuType(s);
    if (!bloc.superset) return e || { texte: String(s.tour), classe: '' };
    return { texte: s.etiquette, classe: e ? e.classe : '' };
  }
  // Le nom d'une série, lu à voix haute et en titre : son NUMÉRO dès qu'elle en a un (« Série 3 », même si l'écran montre « L »).
  function numeroDeSerie(bloc, s, eti) { return !bloc.superset && s.estTravail ? String(s.tour) : eti.texte; }
  function motDuType(s) {
    var l = LIBELLE_TYPE.filter(function (x) { return x[0] === typeAffiche(s) && x[0] !== 'travail'; })[0];
    return l ? ' (' + l[1].toLowerCase() + ')' : '';
  }

  // 19/12/2026 — LA CARTE « POURQUOI CES CHARGES ? » sous les séries d'un exercice en reculs : les mots sont ceux du moteur (`c`), le bouton agit sur la routine
  // et les séries pas encore faites (`vue.surSeriesEgales`), jamais sur une série faite.
  function carteChargesEstimees(c, iExo, vue) {
    var carte = el('div', 'carte-estimees');
    carte.setAttribute('data-iexo', String(iExo));
    carte.appendChild(el('div', 'carte-estimees-t', c.titre));
    carte.appendChild(el('div', 'carte-estimees-p', c.texte));
    carte.appendChild(el('div', 'carte-estimees-d', c.doux));
    var b = el('button', 'carte-estimees-b', c.bouton);
    b.type = 'button';
    b.addEventListener('click', function () { vue.surSeriesEgales(iExo); });
    carte.appendChild(b);
    return carte;
  }

  // Un « + Série » PAR BRANCHE dans un superset : ajouter une série à A n'a rien
  // à voir avec en ajouter une à B, et un bouton unique ne saurait pas laquelle.
  function boutonsAjoutSerie(bloc, vue) {
    var ajout = el('div', 'ajout-serie');
    var enTours = bloc.superset && !vue.programme;
    bloc.exercices.forEach(function (x, i) {
      // 261 — dans les tours le bouton porte la forme colorée ; 265 (maquette séance v4) — et la lettre, « + Série A » : le nom coupé
      // (« + Série · Élévation… ») ne tenait pas à trois boutons sur 380 px, la forme dit déjà l'exercice.
      var b = el('button', enTours ? 'ajout-tours' : '', enTours ? '' : '+ Série' + (x.lettre ? ' ' + x.lettre : ''));
      if (enTours) {
        b.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(i)));
        b.appendChild(el('span', 'ajout-tours-t', '+ Série' + (x.lettre ? '\u00a0' + x.lettre : '')));
      }
      b.type = 'button';
      b.setAttribute('aria-label', 'Ajouter une série à ' + x.nom);
      b.addEventListener('click', function () { vue.surAjoutSerie(x._iExo); });
      ajout.appendChild(b);
    });
    // 265 (MOTEUR §9.15.5 et §9.15.7, maquette séance v4) — « + Chauffe » : TA chauffe, une ligne à la fois, que le coach charge
    // (sa charge vient du plan, comme toute chauffe posée). En superset, une question : pour quel exercice ? Pas en mode programme
    // (l'éditeur pose ses chauffes par le type de la série).
    // Hors de `.ajout-serie` : ses boutons restent les seuls « + Série » (les bancs et l'app les comptent), la rangée les tient côte à côte.
    var chauffables = bloc.exercices.filter(function (x) { var g = gabaritDe(vue, x.slug); return !g || g.mesure === 'charge_reps'; });
    if (!vue.programme && typeof vue.surAjoutChauffe === 'function' && chauffables.length) {
      var rangee = el('div', 'ajouts');
      rangee.appendChild(ajout);
      var bc = el('button', 'ajout-chauffe', '+ Chauffe');
      bc.type = 'button';
      if (chauffables.length === 1) {
        bc.setAttribute('aria-label', 'Ajouter une chauffe à ' + chauffables[0].nom);
        bc.addEventListener('click', function () { vue.surAjoutChauffe(chauffables[0]._iExo); });
        rangee.appendChild(bc);
      } else {
        bc.setAttribute('aria-expanded', 'false');
        var choix = el('div', 'choix-chauffe');
        choix.hidden = true;
        choix.appendChild(el('div', 'choix-chauffe-t', 'Une chauffe pour quel exercice\u00a0?'));
        chauffables.forEach(function (x) {
          var q = el('button', 'choix-chauffe-b', '');
          q.type = 'button';
          q.appendChild(el('span', 'forme forme-' + racine.THTours.formeDe(bloc.exercices.indexOf(x))));
          q.appendChild(doc.createTextNode(M().nomParle(x.nom)));
          q.addEventListener('click', function () { vue.surAjoutChauffe(x._iExo); });
          choix.appendChild(q);
        });
        bc.addEventListener('click', function () {
          choix.hidden = !choix.hidden;
          bc.setAttribute('aria-expanded', choix.hidden ? 'false' : 'true');
        });
        rangee.appendChild(bc);
        rangee.appendChild(choix);
      }
      return rangee;
    }
    return ajout;
  }

  // Le chronomètre INFORME, il ne commande pas : pas d'alarme au dépassement,
  // pas de blocage, aucun décompte qui presse.
  //
  // ⚠️ C'EST UN COMPTE À REBOURS (§7 quatervicies, ch. 50), ET LES DEUX SIGNAUX
  // VONT DANS LE MÊME SENS. Le grand nombre descend de la cible vers 0:00 — la
  // question entre deux séries est « combien me reste-t-il », pas « depuis
  // combien de temps je souffle » — et la piste SE VIDE avec lui. Elle se
  // remplissait pendant que le nombre montait ; garder le remplissage sous un
  // nombre qui descend, c'est raconter deux histoires sur le même écran.
  //
  // Trois commandes, et pas une de plus (§3 bis.8) : −15 s, +15 s, et la
  // sourdine. Les deux premières parce qu'une cible mal réglée est le cas
  // courant ; la troisième parce qu'on ne veut pas toujours du son.
  function rendreRepos(cible, vue) {
    // MOTEUR §17.2 bis (78) — LA QUESTION DE RÉSERVE NE SE REDESSINE PAS CHAQUE SECONDE : la barre, elle, se refait
    // à chaque passage du minuteur ; un bouton recréé sous le doigt avalerait le tap. Elle ne se refait que si elle
    // change (une autre série, un autre bouton choisi).
    var q = questionDuRepos(cible, vue.question || null);
    var pas = vue.pas || 15;

    // LES BOUTONS NE SE RECRÉENT PAS CHAQUE SECONDE : un toucher qui chevauche un tic, appuyé sur l'ancien bouton et
    // relâché sur le nouveau, était perdu. Le minuteur se construit UNE fois ; chaque tic ne met à jour que le temps,
    // la cible, la barre et le Son. Les gestionnaires lisent `cible._vueRepos` (la vue du dernier tic), jamais la vue
    // de leur construction : une autre série ou un autre exercice passe donc par les mêmes boutons, sans reconstruction.
    // On ne reconstruit que si la structure change (le pas des boutons).
    cible._vueRepos = vue;
    var vivante = cible._structureRepos;
    if (vivante && vivante.pas === pas && vivante.h.parentNode === cible && vivante.piste.parentNode === cible) {
      majRepos(vivante, vue);
      // La question de réserve fait partie de la barre : elle se met à jour à chaque changement (autre série, autre
      // choix, plus de question). `questionDuRepos` rend le nœud gardé s'il n'a pas changé, sinon un nœud neuf :
      // l'ancien s'en va, et le courant reste le dernier de la carte.
      Array.prototype.slice.call(cible.childNodes).forEach(function (n) {
        if (n !== q && n !== vivante.h && n !== vivante.piste) cible.removeChild(n);
      });
      if (q && q.parentNode !== cible) cible.appendChild(q);
      return;
    }
    Array.prototype.slice.call(cible.childNodes).forEach(function (n) { if (n !== q) cible.removeChild(n); });
    var courante = function () { return cible._vueRepos || vue; };

    var h = el('div', 'repos-h');
    // Figé à l'échéance (§7 septies.3) : il ne compte pas au-delà. L'état se
    // voit, sinon un chronomètre arrêté se lit comme un chronomètre planté.
    // ⚠️ PLUS DE CLASSE `fige` (ch. 51). Elle marquait un chronomètre arrêté sur
    // sa cible — un état qui n'existe plus : un décompte arrivé à zéro éteint la
    // barre au lieu de la figer (§7 quinvicies). Une barre affichée est une
    // barre qui compte, et il n'y a plus qu'un état à dessiner.
    // 23/12/2026 (revue des écrans, F08) — la cible SOUS le chrono, pas entre les boutons : à 360 px, « Passer » sortait de l'écran.
    var g = el('span', 'repos-g num', ''), c = el('span', 'repos-c num', ''), temps = el('div', 'repos-tps');
    temps.appendChild(g);
    temps.appendChild(c);
    h.appendChild(temps);

    h.appendChild(boutonRepos('−' + pas, 'Réduire la cible de ' + pas + ' secondes',
      function () { var v = courante(); if (v.surAjuster) v.surAjuster(-pas); }));
    // Une cible absente se dit, elle ne se devine pas : le tiret cadratin
    // signale qu'il n'y en a pas, et +15 en pose une.
    h.appendChild(boutonRepos('+' + pas, 'Allonger la cible de ' + pas + ' secondes',
      function () { var v = courante(); if (v.surAjuster) v.surAjuster(pas); }));

    var son = boutonRepos('Son', '', function () { var v = courante(); if (v.surSourdine) v.surSourdine(); });
    h.appendChild(son);

    var p = el('button', 'discret', 'Passer');
    p.type = 'button';
    p.addEventListener('click', function () { var v = courante(); if (v.surPasser) v.surPasser(); });
    h.appendChild(p);
    if (q && q.parentNode !== cible) cible.appendChild(q);
    cible.insertBefore(h, q);

    var piste = el('div', 'piste');
    var barre = el('i', '');
    piste.appendChild(barre);
    cible.insertBefore(piste, q);

    // 23/12/2026 — « Pouls : 132 → 104 pendant ce repos », sous la piste : absente du DOM tant qu'aucune montre ne le dit.
    var st = { pas: pas, h: h, g: g, c: c, son: son, piste: piste, barre: barre };
    cible._structureRepos = st;
    majRepos(st, vue);
  }

  // Ce que change un tic : le temps, la cible, la barre, l'état du Son. Rien d'autre, aucun nœud créé.
  function majRepos(st, vue) {
    var t = mmss(vue.restant);
    if (st.g.textContent !== t) st.g.textContent = t;
    // « conseillé 2:00 » (le repos du coach) ou « cible 2:00 » (le tien) : un mot dit d'où vient le temps, jamais les deux.
    var ct = (vue.conseille ? 'conseillé ' : 'cible ') + (vue.cible ? mmss(vue.cible) : '—');
    if (st.c.textContent !== ct) st.c.textContent = ct;
    var titre = vue.sourdine ? 'Rétablir le son du repos' : 'Couper le son du repos';
    var texte = vue.sourdine ? 'Son ✕' : 'Son';
    if (st.son.textContent !== texte) st.son.textContent = texte;
    if (st.son.getAttribute('aria-label') !== titre) { st.son.setAttribute('aria-label', titre); st.son.title = titre; }
    st.son.classList.toggle('coupe', !!vue.sourdine);
    st.son.hidden = !vue.sourdine;   // 31/12/2026 : le son se coupe dans le « ⋯ » de la séance ; coupé, la barre le dit et le rétablit
    // Ce qui RESTE, pas ce qui est passé : la piste part pleine et se vide.
    st.barre.style.width = vue.cible
      ? Math.max(0, Math.min(100, Math.round((vue.restant / vue.cible) * 100))) + '%' : '0%';
  }

  // « 130 kg × 5. Il te restait combien de reps ? » et 0 · 1 · 2 · 3+ — les valeurs de
  // `sets.ressenti`. `vue` : `{ cle, serie, choisi, surChoix }` (l'app), ou `null` : pas de question. Rend le nœud
  // (gardé s'il n'a pas changé), à poser en dernier dans la carte.
  var BOUTONS_RESERVE = [['reste_0', '0'], ['reste_1', '1'], ['reste_2', '2'], ['reste_3_plus', '3+']];
  // 23/12/2026 (v2_168) — PENDANT la recherche de charge (`vue.fine`, tout profil), six réponses : les reps de plus que la personne aurait faites, pour que le saut suive.
  var BOUTONS_RESERVE_RECHERCHE = [['reste_0', '0'], ['reste_1', '1'], ['reste_2', '2'], ['reste_3_5', '3-5'], ['reste_6_9', '6-9'], ['reste_10_plus', '10+']];
  // LA liste des réponses d'effort, dans cet ordre (0 → le plus), pour la barre de repos ET la feuille de la case EFFORT : une seule source. Une réponse fine déjà donnée garde ses six boutons.
  function reponsesDEffort(fine, choisi) {
    var connue = function (l) { return l.some(function (r) { return r[0] === choisi; }); };
    var six = choisi && connue(BOUTONS_RESERVE) !== connue(BOUTONS_RESERVE_RECHERCHE) ? connue(BOUTONS_RESERVE_RECHERCHE) : !!fine;
    return six ? BOUTONS_RESERVE_RECHERCHE : BOUTONS_RESERVE;
  }
  // 31/12/2026 (l'écran de séance allégé) — RÉPONDUE, ELLE TIENT EN UNE LIGNE : « 40 kg × 9 : il te restait 2 reps », et « Changer » qui la rouvre.
  function resteDit(ressenti) {
    var m = racine.THPalier ? racine.THPalier.motDeReserve(ressenti) : null;
    return m === null ? null : / ou \+$/.test(m) ? m.replace(/ ou \+$/, '') + ' reps ou plus' : m + (m === '0' || m === '1' ? ' rep' : ' reps');
  }
  function reponseDuRepos(cible, vue, cle) {
    var n = el('div', 'repos-q repos-q-faite');
    n.setAttribute('data-cle', cle);
    n.appendChild(el('span', '', vue.serie + '\u00a0: il te restait ' + resteDit(vue.choisi)));
    var b = el('button', 'repos-q-changer', 'Changer');
    b.type = 'button';
    b.setAttribute('aria-label', 'Changer ma réponse');
    b.addEventListener('click', function () { cible._rouverte = vue.cle; rendreRepos(cible, cible._vueRepos || { question: vue }); });
    n.appendChild(b);
    return n;
  }
  // La même question, dite sous le nom de l'exercice (« Dis-moi combien il t'en restait. »), se tait pendant que la barre la pose (CSS) ; elle revient si le repos finit sans réponse.
  // `q` : { iExo, fine } tant que la barre attend une réponse, sinon `null`.
  function majQuestionPosee(racineBlocs, q) {
    if (!racineBlocs) return;
    Array.prototype.forEach.call(racineBlocs.querySelectorAll('.legende-exo[data-iexo]'), function (n) {
      var ici = !!q && n.getAttribute('data-iexo') === String(q.iExo);
      n.classList.toggle('question-posee', ici);
      n.classList.toggle('question-cherche', ici && !!q.fine);
    });
  }
  function questionDuRepos(cible, vue) {
    var ancien = cible.querySelector('.repos-q');
    var cle = vue ? vue.cle + '|' + vue.serie + '|' + (vue.choisi || '') + '|' + (vue.explication ? 'e' : '') + (vue.fine ? 'f' : '') + (cible._rouverte === vue.cle ? 'r' : '') : null;
    if (ancien && ancien.getAttribute('data-cle') === cle) return ancien;
    if (!vue) return null;
    if (vue.choisi && resteDit(vue.choisi) !== null && cible._rouverte !== vue.cle) return reponseDuRepos(cible, vue, cle);
    var q = el('div', 'repos-q');
    q.setAttribute('data-cle', cle);
    var t = el('p', 'repos-q-t');
    t.appendChild(el('b', '', vue.serie));
    t.appendChild(doc.createTextNode('. Il te restait combien de reps\u00a0?'));
    q.appendChild(t);
    var rang = el('div', 'repos-q-b');
    reponsesDEffort(vue.fine, vue.choisi).forEach(function (r) {
      var b = el('button', vue.choisi === r[0] ? 'sel' : '', r[1]);
      b.type = 'button';
      b.setAttribute('data-ressenti', r[0]);
      b.setAttribute('aria-pressed', vue.choisi === r[0] ? 'true' : 'false');
      b.addEventListener('click', function () { cible._rouverte = null; vue.surChoix(r[0]); });
      rang.appendChild(b);
    });
    // 259 — la barre ne redemande pas cette série ; rien n'est écrit (jamais une réserve présumée).
    // 23/12/2026 (revue des écrans, L24) — « Sans réponse », jamais « Passer » : la barre a déjà ce mot, juste au-dessus, pour le repos.
    var passer = el('button', 'passer', 'Sans réponse');
    passer.type = 'button';
    passer.setAttribute('data-passer', '1');
    passer.addEventListener('click', function () { if (typeof vue.surPasser === 'function') vue.surPasser(); });
    q.appendChild(rang);
    // 18/12/2026 — les 3 premières séries d'un débutant qui cherche sa charge : ce que veut dire « 0 » (les mots viennent du moteur). 31/12/2026 : pourquoi on demande se lit dans « Pourquoi ? ».
    if (vue.explication) {
      var pied = el('div', 'repos-q-pied');
      pied.appendChild(el('span', 'repos-q-zero', vue.explication.zero));
      if (!vue.choisi) pied.appendChild(passer);
      q.appendChild(pied);
    } else if (!vue.choisi) rang.appendChild(passer);
    return q;
  }

  function boutonRepos(texte, titre, surClic) {
    var b = el('button', 'repos-b', texte);
    b.type = 'button';
    b.setAttribute('aria-label', titre);
    b.title = titre;
    b.addEventListener('click', surClic);
    return b;
  }

  // La note d'une AUTRE FOIS (« Ma note du 4 nov. ») : un titre qui se replie. Ouverte tant qu'aucune série de l'exercice n'est validée, repliée dès la
  // première ; un toucher l'ouvre ou la ferme (état d'écran : un choix vaut tant que le nombre de séries validées ne change pas). Un champ de note en
  // cours d'édition la garde ouverte. Les mots sont ceux de la personne.
  var choixEncadres = {};
  function titreDeNote(note) {
    return note.mode === 'epinglee' ? 'Ma note pour cet exercice' : 'Ma note du ' + M().jourCourtDeNote(note.jour);
  }
  function ligneTaNote(x, vue) {
    var b = el('button', 'note-exo pleine note-sous-nom ta-note');
    b.type = 'button';
    b.setAttribute('aria-label', 'Ma note, ' + x.nom + ' : ' + x.note + '. Modifier');
    b.appendChild(el('span', 'ta-note-mot', 'Ma note'));
    b.appendChild(el('span', 'ta-note-texte', x.note));
    if (typeof vue.surNote === 'function') b.addEventListener('click', function () { vue.surNote(x._iExo); });
    return b;
  }
  // 26/12/2026 (écrans légers) — LA CONSIGNE D'UNE ROUTINE : une phrase, sans cadre, son titre en gris devant ; deux lignes au plus. Coupée, un toucher la
  // montre en entier ; lue en entier, un toucher la rouvre dans la feuille de note, comme avant.
  function ligneConsigne(x, vue) {
    var b = el('button', 'note-exo pleine note-sous-nom consigne-ligne');
    b.type = 'button';
    b.setAttribute('aria-label', 'Consigne, ' + x.nom + ' : ' + x.note + '. Modifier');
    b.appendChild(el('span', 'consigne-mot', 'Consigne\u00a0: '));
    b.appendChild(doc.createTextNode(x.note));
    b.addEventListener('click', function () {
      if (!b.classList.contains('entiere') && b.scrollHeight > b.clientHeight + 1) { b.classList.add('entiere'); return; }
      if (typeof vue.surNote === 'function') vue.surNote(x._iExo);
    });
    return b;
  }
  function encadreDeNote(x, note, vue, bloc) {
    var series = (bloc.series || []).filter(function (q) { return q._iExo === x._iExo; });
    var faites = series.filter(function (q) { return q.faite; }).length;
    var cle = ((bloc.series && bloc.series[0] && bloc.series[0].id) || '') + '|' + x._iExo + '|' + x.slug;
    var edition = typeof vue.brouillonNote === 'function' && typeof vue.brouillonNote(x.slug) === 'string';
    var choix = choixEncadres[cle];
    var ouvert = edition ? true : (choix && choix.n === faites ? choix.ouvert : faites === 0);
    var n = el('div', 'encadre-exo' + (ouvert ? ' ouvert' : ''));
    n.setAttribute('data-encadre', x.slug || '');
    var tete = el('button', 'encadre-titre');
    tete.type = 'button';
    tete.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    tete.appendChild(el('span', 'encadre-intitule', titreDeNote(note)));
    tete.appendChild(el('span', 'encadre-chev', ouvert ? '\u25b4' : '\u25be'));
    var corps = el('div', 'encadre-corps');
    corps.hidden = !ouvert;
    tete.addEventListener('click', function () {
      var o = corps.hidden;
      corps.hidden = !o;
      n.classList.toggle('ouvert', o);
      tete.setAttribute('aria-expanded', o ? 'true' : 'false');
      tete.lastChild.textContent = o ? '\u25b4' : '\u25be';
      choixEncadres[cle] = { n: faites, ouvert: o };
    });
    corps.appendChild(blocNoteDExercice(x, note, vue, true));
    n.appendChild(tete);
    n.appendChild(corps);
    return n;
  }

  // 242 — le bloc de la note d'un exercice : écran A (la note, « Modifier » · « Ne plus afficher »), écran B (le champ, « Garder » · « Annuler »).
  // L'édition vit dans le noeud : « Annuler » rend la note telle qu'elle était, rien n'est écrit avant « Garder ».
  var NOTE_MAX = 500, NOTE_COMPTEUR_DES = 400;   // 256 (D8) — la limite du champ (CHECK de la note) et le seuil où le compteur apparaît
  function blocNoteDExercice(x, note, vue, sansTitre) {
    var boite = el('div', 'note-derniere');
    boite.setAttribute('data-slug', x.slug);
    function montrer() {
      vider(boite);
      boite.appendChild(el('p', 'note-derniere-t', titreDeNote(note)));
      boite.appendChild(el('p', 'note-derniere-texte', note.mode === 'epinglee' ? note.texte : '\u00ab\u00a0' + note.texte + '\u00a0\u00bb'));
      var gestes = el('div', 'note-derniere-gestes');
      var bm = el('button', 'discret note-derniere-modifier', 'Modifier');
      bm.type = 'button';
      bm.setAttribute('aria-label', 'Modifier la note de ' + x.nom);
      bm.addEventListener('click', function () { editer(); });
      var bn = el('button', 'discret note-derniere-masquer', 'Ne plus afficher');
      bn.type = 'button';
      bn.setAttribute('aria-label', 'Ne plus afficher la note de ' + x.nom);
      bn.addEventListener('click', function () { vue.surNoteRetiree(x.slug); });
      gestes.appendChild(bm);
      gestes.appendChild(bn);
      boite.appendChild(gestes);
    }
    function editer(depart) {
      vider(boite);
      boite.appendChild(el('p', 'note-derniere-t', 'Ma note pour cet exercice'));
      var champ = doc.createElement('textarea');
      champ.rows = 3;
      champ.maxLength = NOTE_MAX;
      champ.className = 'note-derniere-champ';
      champ.value = typeof depart === 'string' ? depart : note.texte;
      // Le brouillon vit dans l'état de l'app : un redessin de la séance (une série validée ailleurs) le retrouve.
      if (typeof vue.surBrouillonNote === 'function') {
        vue.surBrouillonNote(x.slug, champ.value);
        champ.addEventListener('input', function () { vue.surBrouillonNote(x.slug, champ.value); });
      }
      champ.setAttribute('aria-label', 'Note de ' + x.nom);
      boite.appendChild(champ);
      // 256 (D8) — la limite se dit à son approche : « 480 / 500 » dès 400 signes, jamais une coupure muette.
      var compteur = el('small', 'note-compteur');
      var majCompteur = function () {
        var n = champ.value.length;
        compteur.hidden = n < NOTE_COMPTEUR_DES;
        compteur.textContent = n + '\u00a0/\u00a0' + NOTE_MAX;
        compteur.classList.toggle('plein', n >= NOTE_MAX);
      };
      champ.addEventListener('input', majCompteur);
      majCompteur();
      boite.appendChild(compteur);
      var gestes = el('div', 'note-derniere-gestes');
      var bg = el('button', 'principal note-derniere-garder', 'Garder');
      bg.type = 'button';
      bg.addEventListener('click', function () { vue.surNoteGardee(x.slug, champ.value); });
      var ba = el('button', 'discret note-derniere-annuler', 'Annuler');
      ba.type = 'button';
      ba.addEventListener('click', function () { if (typeof vue.surBrouillonNote === 'function') vue.surBrouillonNote(x.slug, null); montrer(); });
      gestes.appendChild(bg);
      gestes.appendChild(ba);
      boite.appendChild(gestes);
      champ.focus();
      try { champ.setSelectionRange(champ.value.length, champ.value.length); } catch (e) { /* sans effet */ }
    }
    var brouillon = typeof vue.brouillonNote === 'function' ? vue.brouillonNote(x.slug) : null;
    if (typeof brouillon === 'string') editer(brouillon); else montrer();
    return boite;
  }

  // ── Les feuilles ────────────────────────────────────────────────────────
  var LIBELLE_TYPE = [
    ['travail', 'Série de travail'],
    ['echauffement', 'Échauffement'],
    ['degressive', 'Dégressive', 'Juste après, plus léger, sans repos.'],
    ['echec', 'À l’échec', 'Tes reps comptent, sans marge. À 0 rep : une tentative manquée.'],
    // 186 (v2_117) — la série de test : un max, un single. Un record possible ; elle ne décide pas de la charge de travail.
    ['test', 'Série de test', 'Un max tenté : un record possible, mais elle ne décide pas de ta charge de travail.'],
    // 193-1 (v2_120) — la série de recul : plus légère que la grosse série, qui décide de la charge ; elle compte dans le volume.
    ['recul', 'Série plus légère', 'Après ta grosse série, avec un repos normal. Ta charge se décide sur la grosse série.']
  ];

  // Les mots sous les deux bouts de l'échelle (les réponses elles-mêmes : `reponsesDEffort`).
  var AIDE_RESSENTI = { reste_0: 'à l’échec', reste_3_plus: 'facile' };

  var VALEURS_RPE = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

  function rendreFeuilleSerie(cible, vue) {
    vider(cible);
    var titre = el('div', 'feuille-t',
      vue.quoi === 'type' ? vue.titre : vue.titre + (vue.modeRPE ? ' — quel RPE ?' : ' — combien te restait-il ?'));
    titre.appendChild(el('em', '', vue.exercice));
    cible.appendChild(titre);

    if (vue.quoi === 'type') {
      var menu = el('div', 'feuille-menu');
      // 27/12/2026 — en mots simples : « Série normale » et « Échauffement », les autres types repliés (ouverts d'office si la série en porte un).
      var type = M().typeDe(vue.serie), utiles = vue.simple ? ['travail', 'echauffement'] : null, autres = null;
      LIBELLE_TYPE.forEach(function (t) {
        var b = el('button', type === t[0] ? 'sel' : '', utiles && t[0] === 'travail' ? 'Série normale' : t[1]);
        if (t[2]) b.appendChild(el('small', 'aide-type', t[2]));
        b.type = 'button';
        b.addEventListener('click', function () { vue.surType(t[0]); });
        if (!utiles || utiles.indexOf(t[0]) >= 0) return menu.appendChild(b);
        if (!autres) {
          autres = el('div', 'autres-types');
          autres.hidden = utiles.indexOf(type) >= 0;
          var plus = el('button', 'autres-types-t', 'Autres types\u00a0\u203a');
          plus.appendChild(el('small', 'aide-type', 'Dégressive, à l’échec, test, plus légère'));
          plus.type = 'button';
          plus.setAttribute('aria-expanded', autres.hidden ? 'false' : 'true');
          plus.addEventListener('click', function () { autres.hidden = !autres.hidden; plus.setAttribute('aria-expanded', autres.hidden ? 'false' : 'true'); });
          menu.appendChild(plus);
          menu.appendChild(autres);
        }
        autres.appendChild(b);
      });
      cible.appendChild(menu);

      // 245 (D-S3) — une série que tu as sortie du calcul (« Non, ne compte pas ») peut y rentrer : la réponse se retire.
      if (vue.horsCalcul && vue.horsCalcul.actif && !vue.programme) {
        var menuHc = el('div', 'feuille-menu');
        var bHc = el('button', '', 'Compter cette série');
        bHc.appendChild(el('small', 'aide-type', 'Elle reprend sa place dans tes records, les prévisions du coach et ton niveau.'));
        bHc.type = 'button';
        bHc.addEventListener('click', function () { vue.surCompter(); });
        menuHc.appendChild(bHc);
        cible.appendChild(menuHc);
      }

      // ⚠️ LA NOTE DE SÉRIE EXISTE, ET ELLE RESTE (§7 septies.1).
      //
      // 11 couples séance-exercice sur 196 portent des notes réellement
      // différentes d'une série à l'autre. Le cas est minoritaire — d'où sa
      // place, dans le menu de la série et pas sur la ligne — mais il est réel,
      // et il ne se supprime pas. Renseignée, elle GAGNE sur celle de
      // l'exercice pour cette série-là.
      // ⚠️ PAS DE NOTE DE SÉRIE EN MODE PROGRAMME. `routine_sets` n'a aucune
      // colonne où la mettre : le champ serait un champ qu'on remplit et que
      // l'enregistrement jette. Mieux vaut qu'il n'existe pas.
      if (!vue.programme) {
        cible.appendChild(champTexte('Note de cette série', vue.serie.note,
          { lignes: 2, garde: true, placeholder: vue.noteExercice || 'Ce qui ne vaut que pour celle-ci' },
          function (v) { vue.surNoteSerie(v); }));
      }

      var menuSup = el('div', 'feuille-menu');
      var sup = el('button', 'danger', 'Supprimer la série');
      sup.type = 'button';
      sup.addEventListener('click', vue.surSupprimer);
      menuSup.appendChild(sup);
      cible.appendChild(menuSup);
      return;
    }

    // Le RPE est une GRILLE de huit valeurs, jamais un curseur : viser 8,5 sur
    // un curseur à 360 px avec les mains moites est perdu d'avance.
    if (vue.modeRPE) {
      var grille = el('div', 'grille-rpe');
      VALEURS_RPE.forEach(function (v) {
        var b = el('button', vue.serie.rpe === v ? 'sel num' : 'num', nombreFr(v));
        b.type = 'button';
        b.addEventListener('click', function () { vue.surEffort({ rpe: v }); });
        grille.appendChild(b);
      });
      cible.appendChild(grille);
    } else {
      var q = el('div', 'grille-rir');
      if (reponsesDEffort(vue.fine, vue.serie.ressenti).length > 4) q.classList.add('six');
      reponsesDEffort(vue.fine, vue.serie.ressenti).forEach(function (r) {
        var b = el('button', vue.serie.ressenti === r[0] ? 'sel' : '');
        b.type = 'button';
        b.appendChild(el('span', 'rir-n', r[1]));
        b.setAttribute('data-ressenti', r[0]);
        if (AIDE_RESSENTI[r[0]]) b.appendChild(el('em', '', AIDE_RESSENTI[r[0]]));
        b.addEventListener('click', function () { vue.surEffort({ ressenti: r[0] }); });
        q.appendChild(b);
      });
      cible.appendChild(q);
    }

    var efface = el('button', 'discret bloc-large', 'Effacer');
    efface.type = 'button';
    efface.addEventListener('click', function () { vue.surEffort({}); });
    cible.appendChild(efface);

    var bascule = el('div', 'bascule');
    bascule.appendChild(el('span', '', vue.modeRPE
      ? 'Revenir aux reps qu’il te restait ?' : 'Tu préfères le RPE chiffré ?'));
    var bb = el('button', 'discret', vue.modeRPE ? 'Ressenti' : 'RPE');
    bb.type = 'button';
    bb.addEventListener('click', vue.surBascule);
    bascule.appendChild(bb);
    cible.appendChild(bascule);
  }

  // ══ LES MENUS DE DÉVIATION (§5.5, §5.6, §5 bis) ══════════════════════════
  //
  // Une entrée par geste, en toutes lettres. Pas d'icône seule : ces gestes
  // changent la séance, et « ce que fait ce bouton » ne doit jamais être une
  // question qu'on se pose avec une barre en main.
  //
  // « Voir la progression » a été inerte du chantier 27 au chantier 40 : le
  // §2.8 le demandait, mais la page d'exercice (§7 quater) n'existait pas, et
  // câbler sur du vide aurait été pire que de l'annoncer indisponible. Elle
  // existe — il est câblé, et il reste grisé quand l'appelant n'en veut pas.
  function entreeMenu(menu, texte, options) {
    var o = options || {};
    var b = el('button', o.classe || '', texte);
    b.type = 'button';
    if (o.refus) b.classList.add('refus-feuille');   // L05 — le refus de la feuille : le « Fermer » commun s'efface (styles.css)
    if (o.desactive) { b.disabled = true; b.classList.add('inerte'); }
    else b.addEventListener('click', o.surClic);
    menu.appendChild(b);
    return b;
  }

  // ── §3.10 — LA FEUILLE « POURQUOI ? » (26/12/2026, specs/deltas/2026-12-27-pourquoi-courbe.md) ──────────
  //
  // ⚠️ ELLE N'ÉCRIT AUCUNE PHRASE ET NE CALCULE RIEN : la question, la raison, les points de la courbe, la suite et le détail viennent de `THPourquoi.feuille`. Ici on pose des nœuds.
  // Le renvoi au Profil est un LIEN : « Ça se change dans Profil » sans moyen d'y aller est une indication, pas une porte.
  function courbeDuPourquoi(c) {
    var NS = 'http://www.w3.org/2000/svg';
    var noeud = function (nom, attributs, texte) {
      var n = doc.createElementNS(NS, nom);
      Object.keys(attributs).forEach(function (k) { n.setAttribute(k, attributs[k]); });
      if (texte !== undefined) n.textContent = texte;
      return n;
    };
    var svg = noeud('svg', { 'class': 'pq-courbe', viewBox: '0 0 ' + c.largeur + ' ' + c.hauteur, role: 'img', 'aria-label': c.dite });
    var jour = c.points.map(function (p) { return p.quoi; }).indexOf('jour');
    var trait = function (de, a, classe) {
      if (a > de) svg.appendChild(noeud('polyline', { 'class': classe, points: c.points.slice(de, a + 1).map(function (p) { return p.x + ',' + p.y; }).join(' ') }));
    };
    trait(0, jour, 'pq-trait');
    trait(jour, c.points.length - 1, 'pq-trait pq-trait-ensuite');
    c.points.forEach(function (p) {
      svg.appendChild(noeud('circle', { 'class': 'pq-point pq-point-' + p.quoi, cx: p.x, cy: p.y, r: p.quoi === 'jour' ? 7 : 5 }));
      var ecrit = function (y, texte, classe) { svg.appendChild(noeud('text', { 'class': 'pq-texte-' + p.quoi + ' ' + classe, x: p.x, y: y }, texte)); };
      if (p.dire) ecrit(p.y - 32, p.dire, 'pq-kg');
      ecrit(p.y - 14, p.repsDites, 'pq-reps');
      ecrit(c.hauteur - 4, p.jour, 'pq-jour');
    });
    return svg;
  }
  function rendreFeuillePourquoi(cible, vue) {
    vider(cible);
    var p = vue.pourquoi;
    if (!p) return cible;
    var dire = function (ou, texte, classe) { if (texte) ou.appendChild(el('p', classe, texte)); };
    cible.appendChild(el('div', 'feuille-sous', vue.nom));
    cible.appendChild(el('h2', 'pq-question', p.question));
    dire(cible, p.raison, 'pq-raison');
    if (p.courbe) cible.appendChild(courbeDuPourquoi(p.courbe));
    dire(cible, p.suite, 'pq-suite');
    p.notes.forEach(function (n) {
      dire(cible, n.texte, 'pq-note pq-note-' + n.cle);
      cible.lastChild.setAttribute('data-pq-section', n.cle);
    });
    var plis = el('div', 'pq-plis');
    if (p.detail) {
      var d = ligneQuiSOuvre('pq-detail', p.detail.titre);
      p.detail.questions.forEach(function (q) {
        var bloc = el('div', 'pq-qr');
        if (q.cle) bloc.setAttribute('data-pq-section', q.cle);
        bloc.appendChild(el('h3', 'pq-q', q.question));
        var r = el('p', 'pq-r'), i = q.cle === 'reglage' ? q.reponse.lastIndexOf('Profil') : -1;
        if (i < 0) r.textContent = q.reponse;
        else {   // « Profil » est le dernier mot : la phrase se coupe dessus, le lien le porte
          var lien = el('button', 'lien-profil', 'Profil');
          lien.type = 'button';
          lien.addEventListener('click', vue.surProfil);
          r.appendChild(doc.createTextNode(q.reponse.slice(0, i)));
          r.appendChild(lien);
          r.appendChild(doc.createTextNode(q.reponse.slice(i + 'Profil'.length)));
        }
        bloc.appendChild(r);
        if (q.geste) {   // « Me la reproposer » : le geste qui lève l'habitude (26/12/2026, chauffes et habitudes)
          var remise = el('button', 'discret pq-chauffe-remise', q.geste);
          remise.type = 'button';
          remise.addEventListener('click', vue.surRemettreLaChauffe);
          bloc.appendChild(remise);
        }
        d.appendChild(bloc);
      });
      if (p.detail.sources.length) {
        var dou = p.detail.questions.length ? ligneQuiSOuvre('pq-sources', 'Les études') : d;
        lignesDeSources(dou, p.detail.sources);
        if (dou !== d) d.appendChild(dou);
      }
      plis.appendChild(d);
    }
    // 160 — « Demander au coach » : une ligne, comme le détail. Le texte n'est pas écrit ici (`vue.assistant`).
    if (vue.assistant) {
      var a = vue.assistant, bd = el('button', 'pq-demander assistant-demander', a.bouton);
      bd.type = 'button';
      if (a.horsLigne) bd.disabled = true;
      else bd.addEventListener('click', a.surDemander);
      plis.appendChild(bd);
      if (a.horsLigne) plis.appendChild(el('div', 'assistant-reste', a.horsLigne));   // la limite du jour se lit dans la discussion
    }
    if (plis.childNodes.length) cible.appendChild(plis);
    // On arrive de la tête d'un exercice sur UNE partie : elle est ouverte et sous les yeux.
    var vers = vue.section ? cible.querySelector('[data-pq-section="' + vue.section + '"]') : null;
    if (vers) {
      var pli = vers.parentNode;
      if (pli && pli.tagName === 'DETAILS') pli.open = true;
      if (typeof vers.scrollIntoView === 'function') setTimeout(function () { try { vers.scrollIntoView({ block: 'nearest' }); } catch (e) { /* tant pis : la feuille reste lisible */ } }, 0);
    }
    return cible;
  }

  // ── 160 — « DEMANDER AU COACH » : L'ACCORD, PUIS LA CONVERSATION ─────────
  //
  // ⚠️ ELLES N'ÉCRIVENT AUCUNE RÉPONSE : les textes viennent d'`assistant.js` (`vue.textes`), les réponses de la fonction.
  // La première fois seulement : l'accord (ce qui part, où, ce qui ne part jamais). La conversation vit en mémoire.
  function rendreFeuilleAccord(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.textes.accordTitre));
    var ul = el('ul', 'assistant-accord');
    vue.textes.accord.forEach(function (parties) {
      var li = el('li');
      parties.forEach(function (t, i) {
        if (i % 2 === 1) li.appendChild(el('b', '', t));
        else li.appendChild(doc.createTextNode(t));
      });
      ul.appendChild(li);
    });
    cible.appendChild(ul);
    var ok = el('button', 'principal assistant-accord-ok', vue.textes.accordOk);
    ok.type = 'button';
    ok.addEventListener('click', vue.surAccord);
    cible.appendChild(ok);
    var non = el('button', 'discret bloc-large assistant-accord-non', vue.textes.accordNon);
    non.type = 'button';
    non.addEventListener('click', vue.surRefus);
    cible.appendChild(non);
    return cible;
  }

  // LA CARTE D'AIDE (24/12/2026) : ce que rend `THAide.carte`, tel quel. De vrais liens `tel:`, le numéro écrit dessus : l'appel marche sans réseau.
  function rendreCarteDAide(c) {
    var n = el('div', 'aide-carte');
    n.appendChild(el('p', '', c.phrase));
    var lien = function (classe, x) { var a = el('a', classe, x.texte); a.href = x.lien; return a; };
    n.appendChild(lien('principal aide-appel', c.appel));
    if (c.petit) {
      var p = el('p', 'aide-petit', c.petit.avant);
      c.petit.numeros.forEach(function (x, i) {
        if (i) p.appendChild(document.createTextNode(' ou '));
        var a = lien('', x);
        a.setAttribute('aria-label', 'Appeler le ' + x.texte);
        p.appendChild(a);
      });
      n.appendChild(p);
    }
    return n;
  }

  function rendreFeuilleAssistant(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('div', 'feuille-sous', vue.nom));
    if (!vue.bulles.length) {
      var pu = el('div', 'assistant-puces');
      vue.puces.forEach(function (q) {
        var b = el('button', 'assistant-puce', q);
        b.type = 'button';
        if (vue.enCours) b.disabled = true;
        else b.addEventListener('click', function () { vue.surEnvoyer(q); });
        pu.appendChild(b);
      });
      cible.appendChild(pu);
    }
    var fil = el('div', 'assistant-fil');
    vue.bulles.forEach(function (b, i) {
      fil.appendChild(el('div', 'assistant-q', b.q));
      if (b.r === null) {
        fil.appendChild(el('div', 'assistant-r assistant-attente', vue.attente));
        return;
      }
      if (b.carte) return fil.appendChild(rendreCarteDAide(b.carte));   // elle prend la place de la réponse (24/12/2026)
      fil.appendChild(el('div', 'assistant-r' + (b.local ? ' local' : ''), b.r));
      if (b.note) fil.appendChild(el('div', 'assistant-mention', b.note));
      if (!b.local) fil.appendChild(el('div', 'assistant-mention', vue.mention));
    });
    cible.appendChild(fil);
    var form = el('form', 'assistant-champ');
    var inp = el('input');
    inp.type = 'text';
    inp.maxLength = vue.max;
    inp.placeholder = 'Ma question\u2026';
    inp.value = vue.saisie || '';
    inp.setAttribute('aria-label', 'Ma question');
    inp.autocomplete = 'off';
    inp.addEventListener('input', function () { vue.surSaisie(inp.value); });
    var env = el('button', 'assistant-envoyer', 'Envoyer');
    env.type = 'submit';
    if (vue.enCours) { env.disabled = true; inp.disabled = true; }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = inp.value.trim();
      if (q && !vue.enCours) vue.surEnvoyer(q);
    });
    form.appendChild(inp);
    form.appendChild(env);
    cible.appendChild(form);
    if (vue.reste) cible.appendChild(el('div', 'assistant-reste', vue.reste));
    var ret = el('button', 'discret bloc-large assistant-retour', 'Retour \u00e0 la consigne');
    ret.type = 'button';
    ret.addEventListener('click', vue.surRetour);
    cible.appendChild(ret);
    return cible;
  }

  // ── « PARLER AU COACH » (11/12/2026, maquette-parler-au-coach-v2) ─────────
  // ⚠️ L'écran n'écrit aucune phrase : les textes arrivent de `THParler` (`vue.textes`) ; il ne calcule rien.
  //   vue : { textes, bulles: [{ genre: 'moi'|'coach'|'compris'|'attente'|'pourquoi'|'echelles' (echelles: { titre, sous, lignes, conseils, notes }, texte, nom, pourquoi, surProfil), texte, titre, sous, local, puces: [{ libelle, chemin, surClic }],
  //           surPasCa }], horsLigne, enCours, saisie, max, surSaisie(t), surEnvoyer(t), surRetour }
  function rendreParler(cible, vue) {
    vider(cible);
    var t = vue.textes;
    var tete = el('header', 'entete parler-tete');
    var ret = el('button', 'discret retour', '← ' + t.retour);
    ret.type = 'button';
    ret.addEventListener('click', vue.surRetour);
    tete.appendChild(ret);
    cible.appendChild(tete);
    cible.appendChild(el('h1', 'parler-titre', t.titre));
    cible.appendChild(el('p', 'parler-mention', t.mention));
    var ajouterPuces = function (n, puces) {
      (puces || []).forEach(function (p) {
        var bp = el('button', 'parler-puce');
        bp.type = 'button';
        var q = el('span', '', p.libelle);
        q.appendChild(el('small', '', p.chemin));
        bp.appendChild(q);
        bp.appendChild(el('span', '', '\u203a'));
        bp.addEventListener('click', p.surClic);
        n.appendChild(bp);
      });
    };
    var fil = el('div', 'parler-fil');
    fil.setAttribute('aria-live', 'polite');
    vue.bulles.forEach(function (b) {
      if (b.genre === 'moi') return fil.appendChild(el('div', 'parler-moi', b.texte));
      if (b.genre === 'aide') return fil.appendChild(rendreCarteDAide(b.carte));
      if (b.genre === 'compris') {
        var c = el('div', 'parler-carte parler-compris');
        c.appendChild(el('h2', '', t.compris));
        c.appendChild(el('b', '', b.titre));
        if (b.sous) c.appendChild(el('div', 'parler-sous', b.sous));
        var pc = el('button', 'parler-lien', t.pasCa);
        pc.type = 'button';
        pc.addEventListener('click', b.surPasCa);
        c.appendChild(pc);
        ajouterPuces(c, b.puces);
        return fil.appendChild(c);
      }
      if (b.genre === 'echelles') {
        return fil.appendChild(rendreCheminDeFigure(b, t));
      }
      if (b.genre === 'pourquoi') {
        // 11/12/2026 — le « Pourquoi » hors séance : l'en-tête fixe, puis les paragraphes de LA feuille « Pourquoi » (aucune phrase de plus ici).
        var cp = el('div', 'parler-carte parler-pourquoi');
        cp.appendChild(el('p', 'parler-coach-entete', b.texte));
        var corps = el('div', 'parler-pourquoi-corps');
        rendreFeuillePourquoi(corps, { pourquoi: b.pourquoi, nom: b.nom, surProfil: b.surProfil });
        cp.appendChild(corps);
        return fil.appendChild(cp);
      }
      var n = el('div', 'parler-coach' + (b.genre === 'attente' ? ' parler-attente' : ''), b.texte);
      ajouterPuces(n, b.puces);
      if (b.local) n.appendChild(el('div', 'parler-local', b.local));
      fil.appendChild(n);
    });
    cible.appendChild(fil);
    var form = el('form', 'parler-saisie');
    var inp = el('input');
    inp.type = 'text';
    inp.maxLength = vue.max;
    inp.placeholder = vue.horsLigne ? vue.horsLigne : t.placeholder;
    inp.value = vue.saisie || '';
    inp.setAttribute('aria-label', 'Ma demande');
    inp.autocomplete = 'off';
    inp.addEventListener('input', function () { vue.surSaisie(inp.value); });
    var env = el('button', 'principal parler-envoyer', t.envoyer);
    env.type = 'submit';
    if (vue.horsLigne || vue.enCours) { inp.disabled = true; env.disabled = true; }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = inp.value.trim();
      if (q && !vue.enCours && !vue.horsLigne) vue.surEnvoyer(q);
    });
    form.appendChild(inp);
    form.appendChild(env);
    cible.appendChild(form);
    return cible;
  }

  // ── §3.8 — LE MENU DES ZONES ────────────────────────────────────────────
  //
  // Cinq zones, pas de saisie libre : une fourchette tapée à la main serait une
  // sixième règle de rangement, et le moteur n'en a qu'une. La zone en vigueur
  // est cochée ; la zone DÉDUITE porte sa raison, pour qu'on sache ce qu'on
  // remplace. « Revenir » n'existe que s'il y a quelque chose à défaire.
  function rendreFeuilleZone(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Zone de travail'));
    cible.appendChild(el('div', 'feuille-sous', vue.nom + ', dans toutes tes routines'));
    if (vue.mot) cible.appendChild(carteMot(vue.mot));   // 201 — la puce dit son mot, avec sa source
    // §9.17 — LE MODE DE L'EXERCICE, en tête de la feuille : « Progresser »
    // (le coach prescrit) ou « Entretenir » (il se tait, comme au profil). Le
    // choix est à CET exercice seul. En Entretenir, la feuille ne montre que lui.
    if (typeof vue.surMode === 'function') {
      var modes = el('div', 'mode-exercice');
      [['progresser', 'Progresser'], ['entretien', 'Entretenir']].forEach(function (m) {
        var actif = vue.mode === m[0];
        var b = el('button', 'option-mode' + (actif ? ' active' : ''), m[1]);
        b.type = 'button';
        b.setAttribute('aria-pressed', actif ? 'true' : 'false');
        b.dataset.mode = m[0];
        b.addEventListener('click', function () { if (!actif) vue.surMode(m[0]); });
        modes.appendChild(b);
      });
      cible.appendChild(modes);
      if (vue.mode === 'entretien') {
        cible.appendChild(el('p', 'feuille-aide',
          'Je me tais sur cet exercice : tu charges comme tu veux.'));
        return cible;
      }
    }
    var d = vue.deduite || null;
    (vue.zones || []).forEach(function (z) {
      var actif = vue.choisie ? vue.choisie === z.cle : (d && d.zone === z.cle);
      var b = el('button', 'option-zone' + (actif ? ' active' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', actif ? 'true' : 'false');
      b.dataset.cle = z.cle;
      b.appendChild(el('span', 'oz-rond'));
      b.appendChild(el('span', 'oz-nom', z.libelle));
      b.appendChild(el('span', 'oz-reps', z.bas + ' à ' + z.haut + ' reps'));
      // La raison ne vit que sous la zone DÉDUITE : c'est elle qu'elle explique.
      if (d && d.zone === z.cle) {
        b.appendChild(el('span', 'oz-sous', 'D\'après ' + (d.le ? 'ta séance du ' + M().jourCourt(d.le) : d.sur ? M().tantDeTesSeances(d.seances, d.sur) : M().tesDernieresSeances(d.seances)) +
          '\u00a0: ' + d.habitude + ' reps' + (d.le ? '' : ' d\'habitude') + (d.precision || '') + '.'));
      }
      b.addEventListener('click', function () { vue.surChoix(z.cle); });
      cible.appendChild(b);
    });
    if (vue.choisie) {
      var retour = el('button', 'discret bloc-large', 'Revenir à celle d\'après mes séances');
      retour.type = 'button';
      retour.addEventListener('click', function () { vue.surChoix(null); });
      cible.appendChild(retour);
    }
    cible.appendChild(el('p', 'feuille-aide',
      'La consigne se recalcule dès que tu changes de zone.'));
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 15/12/2026 (v2_164) — LA FEUILLE « TON MATÉRIEL » d'un exercice : une question, deux réponses (`THModele.materielDeLExercice`), et « Revenir à celui du catalogue »
  // seulement quand la personne l'a dit. `vue` : { nom, materiel, surChoix(cle | null), surFermer }. Elle ne calcule rien.
  function rendreFeuilleMateriel(cible, vue) {
    vider(cible);
    var m = vue.materiel;
    cible.appendChild(el('div', 'feuille-t', 'Mon matériel'));
    cible.appendChild(el('div', 'feuille-sous', vue.nom));
    cible.appendChild(el('p', 'feuille-aide', m.question));
    m.options.forEach(function (o) {
      var actif = m.actuel === o.cle;
      var b = el('button', 'option-zone' + (actif ? ' active' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', actif ? 'true' : 'false');
      b.dataset.cle = String(o.cle);
      b.appendChild(el('span', 'oz-rond'));
      b.appendChild(el('span', 'oz-nom', o.libelle));
      b.appendChild(el('span', 'oz-sous', o.sous));
      b.addEventListener('click', function () { vue.surChoix(o.cle); });
      cible.appendChild(b);
    });
    if (m.choisi !== null) {
      var retour = el('button', 'discret bloc-large', 'Revenir au réglage d\u2019origine');
      retour.type = 'button';
      retour.addEventListener('click', function () { vue.surChoix(null); });
      cible.appendChild(retour);
    }
    cible.appendChild(el('p', 'feuille-aide', 'Tes séances passées ne sont pas modifiées.'));
    return cible;
  }

  // 193-3 (maquette de l'ondulation, écrans 1 et 4) — LE CHOIX DE LA ZONE D'UNE LIGNE DE ROUTINE : « Automatique » (le coach la lit dans
  // tes séances, comme avant) et les cinq zones. `vue` : { titre, sous, aide, zones, choisie (clé ou null), surChoix(clé | null),
  // surFermer }. La même table de zones que la feuille de zone : aucune seconde liste.
  // 18/12/2026 (maquette validée, écran 1) — LA CARTE « UNE GROSSE SÉRIE, PUIS DES SÉRIES PLUS LÉGÈRES ? ». `vue` : la proposition de `Moteur.propositionDeReculs`
  // (titre, phrase, detail, reco du coach selon le profil, aucunGain, oui, non, retour) + `nom`, `surOui`, `surNon`, `surRetour`. Rien ne s'écrit avant « Oui ».
  // 19/12/2026 — LES PASTILLES « TA GROSSE SÉRIE, AVEC COMBIEN EN RÉSERVE ? » (`Moteur.pastillesDeReserve` : la question, les deux valeurs AFFICHÉES, la reco du coach selon le
  // profil, le détail). Une pastille se coche ; `surChoix(choix)` reçoit 1 ou 2. L'écran ne calcule rien et n'écrit aucune phrase.
  function pastillesDeLaGrosse(past, surChoix) {
    var bloc = el('div', 'reculs-pastilles');
    bloc.setAttribute('role', 'group');
    bloc.setAttribute('aria-label', past.question);
    bloc.appendChild(el('p', 'ce-detail reculs-question', past.question));
    var rangee = el('div', 'reculs-pastilles-rangee');
    var boutons = [];
    past.valeurs.forEach(function (v) {
      var b = el('button', 'reculs-pastille' + (v.choisie ? ' active' : ''), v.libelle);
      b.type = 'button';
      b.dataset.choix = String(v.choix);
      b.setAttribute('aria-pressed', v.choisie ? 'true' : 'false');
      b.addEventListener('click', function () {
        boutons.forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        surChoix(v.choix);
      });
      boutons.push(b);
      rangee.appendChild(b);
    });
    bloc.appendChild(rangee);
    bloc.appendChild(el('p', 'ce-detail reculs-reco-reserve', past.reco));
    bloc.appendChild(el('p', 'ce-detail', past.detail));
    return bloc;
  }

  function rendreFeuilleReculs(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    if (vue.nom) cible.appendChild(el('div', 'feuille-sous', vue.nom));
    cible.appendChild(el('p', 'reculs-phrase', vue.phrase));
    if (vue.detail) cible.appendChild(el('p', 'feuille-aide', vue.detail));
    var reco = el('p', 'reculs-reco');
    reco.appendChild(el('b', '', 'Ce que je te conseille : '));
    reco.appendChild(document.createTextNode(vue.reco));
    cible.appendChild(reco);
    cible.appendChild(el('p', 'feuille-aide', vue.aucunGain));
    // 19/12/2026 — la pastille se choisit sur la feuille (« Oui » l'emporte avec lui) ; sur des reculs déjà en place, elle s'écrit au geste (`surReserve`).
    var choisieR = vue.pastilles ? vue.pastilles.choisie : 2;
    if (vue.pastilles) cible.appendChild(pastillesDeLaGrosse(vue.pastilles, function (c) { choisieR = c; if (vue.etat !== 'propose' && vue.surReserve) vue.surReserve(c); }));
    if (vue.etat === 'propose') {
      var oui = el('button', 'principal reculs-oui', vue.oui); oui.type = 'button'; oui.addEventListener('click', function () { vue.surOui(choisieR); }); cible.appendChild(oui);
      var non = el('button', 'discret reculs-non', vue.non); non.type = 'button'; non.addEventListener('click', vue.surNon); cible.appendChild(non);
    } else {
      var retour = el('button', 'discret reculs-retour', vue.retour); retour.type = 'button'; retour.addEventListener('click', vue.surRetour); cible.appendChild(retour);
    }
    return cible;
  }

  // 19/12/2026 — LA FEUILLE « CHOISIR LES EXERCICES » : une bascule Oui / Non par barre candidate (au départ Oui, ce que la carte propose), les mots du moteur
  // (`vue.feuille`). « Enregistrer » rend les barres en « Oui » ; sans aucune, il est grisé (aucune réponse de plus : le refus est le bouton de la carte).
  function rendreFeuilleChoixReculs(cible, vue) {
    vider(cible);
    var f = vue.feuille;
    cible.appendChild(el('div', 'feuille-t', f.titre));
    cible.appendChild(el('p', 'feuille-aide', f.phrase));
    var etat = {};
    var liste = el('ul', 'reculs-choix-liste');
    var bEnr = el('button', 'principal reculs-enregistrer', f.enregistrer);
    bEnr.type = 'button';
    var avert = el('p', 'feuille-aide reculs-aucune', f.aucune);
    var majEnr = function () {
      var n = vue.candidats.filter(function (c) { return etat[c.slug]; }).length;
      bEnr.disabled = n === 0;
      bEnr.setAttribute('aria-disabled', n === 0 ? 'true' : 'false');
      avert.hidden = n !== 0;
    };
    vue.candidats.forEach(function (c) {
      etat[c.slug] = true;
      var li = el('li', 'reculs-choix-ligne');
      li.appendChild(el('span', 'reculs-choix-nom', c.nom));
      var b = el('button', 'reculs-choix-bascule active', f.oui);
      b.type = 'button';
      b.dataset.slug = c.slug;
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', 'true');
      b.setAttribute('aria-label', c.nom);
      b.addEventListener('click', function () {
        etat[c.slug] = !etat[c.slug];
        b.textContent = etat[c.slug] ? f.oui : f.non;
        b.classList.toggle('active', etat[c.slug]);
        b.setAttribute('aria-checked', etat[c.slug] ? 'true' : 'false');
        majEnr();
      });
      li.appendChild(b);
      liste.appendChild(li);
    });
    cible.appendChild(liste);
    cible.appendChild(el('p', 'feuille-aide', f.rappel));
    cible.appendChild(avert);
    bEnr.addEventListener('click', function () {
      if (bEnr.disabled) return;
      vue.surEnregistrer(vue.candidats.filter(function (c) { return etat[c.slug]; }).map(function (c) { return c.slug; }));
    });
    cible.appendChild(bEnr);
    majEnr();
    return cible;
  }

  function rendreFeuilleZoneRoutine(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre || 'Zone de cet exercice'));
    if (vue.sous) cible.appendChild(el('div', 'feuille-sous', vue.sous));
    var auto = el('button', 'option-zone' + (!vue.choisie ? ' active' : ''));
    auto.type = 'button';
    auto.setAttribute('aria-pressed', !vue.choisie ? 'true' : 'false');
    auto.dataset.cle = '';
    auto.appendChild(el('span', 'oz-rond'));
    auto.appendChild(el('span', 'oz-nom', 'Automatique'));
    auto.appendChild(el('span', 'oz-sous', 'Le coach lit ta zone dans tes séances, comme aujourd\u2019hui.'));
    auto.addEventListener('click', function () { vue.surChoix(null); });
    cible.appendChild(auto);
    (vue.zones || []).forEach(function (z) {
      var actif = vue.choisie === z.cle;
      var b = el('button', 'option-zone' + (actif ? ' active' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', actif ? 'true' : 'false');
      b.dataset.cle = z.cle;
      b.appendChild(el('span', 'oz-rond'));
      b.appendChild(el('span', 'oz-nom', z.libelle));
      b.appendChild(el('span', 'oz-reps', z.bas + ' à ' + z.haut + ' reps'));
      if (actif) b.appendChild(el('span', 'oz-sous', 'Ce jour-là, cet exercice se suit à part, séparé de tes autres jours.'));
      b.addEventListener('click', function () { vue.surChoix(z.cle); });
      cible.appendChild(b);
    });
    if (vue.aide) cible.appendChild(el('p', 'feuille-aide', vue.aide));
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 193-3 (maquette de l'ondulation, écran 4) — TOUCHER L'ÉTIQUETTE d'un exercice dont la zone vient de la routine : deux choix, ni
  // plus ni moins. `vue` : { nom, libelle, surRoutine, surAujourdhui, surFermer }. Aucune correction d'exercice (`zones_exercice`)
  // ne s'écrit d'ici : la zone de la routine ne s'efface jamais en silence.
  function rendreFeuilleZonePlan(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Zone de travail'));
    cible.appendChild(el('div', 'feuille-sous', vue.nom));
    if (vue.mot) cible.appendChild(carteMot(vue.mot));   // 201
    cible.appendChild(el('p', 'feuille-aide', 'Ta zone d\u2019ici vient de ta routine\u00a0: ' + vue.libelle + (vue.bornes ? ' (' + vue.bornes + ' reps)' : '') + '.'));
    [['routine', 'Changer la zone de cette routine', 'Elle change pour les prochaines fois, dans la routine.', vue.surRoutine],
     ['aujourdhui', 'Juste pour aujourd\u2019hui', 'Ta routine ne change pas.', vue.surAujourdhui]].forEach(function (c) {
      var b = el('button', 'option-zone sans-rond');
      b.type = 'button';
      b.dataset.choix = c[0];
      b.appendChild(el('span', 'oz-nom', c[1]));
      b.appendChild(el('span', 'oz-sous', c[2]));
      // F2 (MOTEUR §9.49) — la routine qu'on ne voit pas ne se change pas : le choix reste là, grisé, avec la raison (jamais la promesse « elle change »).
      if (c[0] === 'routine' && vue.routineIndisponible) {
        b.disabled = true;
        b.setAttribute('aria-disabled', 'true');
        b.classList.add('option-indisponible');
        b.lastChild.textContent = vue.routineIndisponible;
      } else b.addEventListener('click', function () { c[3](); });
      cible.appendChild(b);
    });
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 201 — LES SOURCES D'UNE RÈGLE, REPLIÉES : « D'où ça vient » ; dépliée, une ligne par source avec son étiquette (Étude,
  // Pratique de coachs, Convention). Les textes viennent du registre `SOURCES` du moteur : rien n'est composé ici.
  function sourcesRepliees(sources, ouvert) {
    var d = el('details', 'src-replie');
    if (ouvert === true) d.open = true;
    d.appendChild(el('summary', '', 'D\u2019où ça vient'));
    lignesDeSources(d, sources);
    return d;
  }
  function lignesDeSources(d, sources) {
    sources.forEach(function (s) {
      var l = el('div', 'src-ligne');
      l.appendChild(doc.createTextNode(s.texte + ' '));
      var e = el('span', 'src-type src-' + s.type, s.etiquette);
      l.appendChild(e);
      d.appendChild(l);
    });
  }

  // 18/12/2026 — LA RECO DU COACH SUR UN CHOIX (`reco.js`, décision d'Aurélien : chaque choix de coaching montre la reco du coach selon le profil).
  // `vue` vient de `THReco.vue` : { cles, dit, raison, sources, divergence }. L'écran ne calcule rien : il marque les options conseillées (`reco`),
  // pose UNE note (« Conseillé pour toi : … », la raison, « D'où ça vient » replié, la ligne de désaccord s'il y en a une). Aucun choix n'est bloqué.
  function estConseillee(vue, cle) { return !!(vue && vue.cles && vue.cles.indexOf(cle) >= 0); }
  function noteDeReco(vue) {
    var n = el('div', 'reco-note');
    var t = el('div', 'reco-t');
    t.appendChild(el('b', '', 'Conseillé pour toi'));
    t.appendChild(doc.createTextNode(' : ' + vue.dit));
    n.appendChild(t);
    raisonDeReco(n, vue);
    return n;
  }
  function raisonDeReco(n, vue) {
    n.appendChild(el('p', 'reco-raison', vue.raison));
    if (vue.sources && vue.sources.length) n.appendChild(sourcesRepliees(vue.sources));
    if (vue.divergence) n.appendChild(el('p', 'reco-diff', vue.divergence));
  }

  // 201 — LA DÉFINITION D'UN MOT du coach : le mot, sa phrase, sa source repliée. `vue.mot` : { mot, phrase, sources }.
  function carteMot(mot) {
    var c = el('div', 'carte-mot');
    c.appendChild(el('div', 'carte-mot-t', mot.mot));
    c.appendChild(el('p', 'pq-p', mot.phrase));
    if (mot.sources && mot.sources.length) c.appendChild(sourcesRepliees(mot.sources, true));
    return c;
  }

  // 201 — LA FEUILLE D'UN MOT (une puce de séance la touche) : sa définition, et le renvoi aux autres mots.
  function rendreFeuilleMot(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Le mot du coach'));
    cible.appendChild(carteMot(vue.mot));
    cible.appendChild(el('p', 'feuille-aide', 'Tous les mots sont dans Profil \u203a Les mots du coach.'));
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 201 — « LES MOTS DU COACH » (Profil) : la liste fixe, une phrase chacun ; une source se déplie sous son mot.
  function rendreFeuilleMots(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Les mots du coach'));
    var liste = el('div', 'mots-coach');
    vue.mots.forEach(function (m) {
      var n = el('div', 'mot-coach');
      n.dataset.mot = m.cle;
      var t = el('b', '', m.mot);
      n.appendChild(t);
      n.appendChild(doc.createTextNode(' \u2014 ' + m.phrase));
      if (m.sources && m.sources.length) n.appendChild(sourcesRepliees(m.sources));
      liste.appendChild(n);
    });
    cible.appendChild(liste);
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 23/12/2026 — « COMMENT TON COACH DÉCIDE » (Profil › À propos) : `vue` = `THDecide.page(…)`, des séances d'exemple jouées par le vrai coach. Ici, on pose.
  function rendreFeuilleCommentDecide(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'paris-intro', vue.intro));
    cible.appendChild(el('div', 'paris-titre', vue.exemple.titre));
    cible.appendChild(el('p', 'paris-note', vue.exemple.note));
    var liste = el('div', 'decide-liste');
    vue.exemple.seances.forEach(function (s, i) {
      var n = el('div', 'decide-seance'), haut = el('div', 'paris-haut'), series = el('div', 'decide-series');
      haut.appendChild(el('span', 'decide-n', 'Séance ' + (i + 1)));
      haut.appendChild(el('b', 'decide-verbe', s.verbe));
      n.appendChild(haut);
      s.series.forEach(function (x) { series.appendChild(el('span', x.neuve ? 'decide-serie neuve' : 'decide-serie', x.texte)); });
      n.appendChild(series);
      if (s.fait) n.appendChild(el('p', 'decide-fait', s.fait));
      if (s.suite) n.appendChild(el('p', 'decide-suite', s.suite));
      liste.appendChild(n);
    });
    cible.appendChild(liste);
    [vue.regles, vue.sources].forEach(function (bloc) {
      cible.appendChild(el('div', 'paris-titre', bloc.titre));
      bloc.phrases.forEach(function (t) { cible.appendChild(el('p', 'paris-note', t)); });
    });
    return cible;
  }

  // 29/11/2026 (« Les paris en coulisse ») — « À PROPOS DE MON COACH » (Profil › À propos) : le compte du coach, UN seul endroit, et la liste de ses dernières
  // prévisions. `vue = { titre, intro, ceQueJeCompte, horsCompte, aucun, paris }` ; `paris` : `faits.parisDuCoach` (ou `null`). Aucun calcul : un compte lu, des lignes lues.
  // 02/01/2027 (maquette validée) : « juste », « trop basse », « trop haute », la barre des trois dès 10 vérifiées ; jamais de rouge. 10 lignes, « Voir plus anciens » ensuite.
  var PARIS_PAR_PAGE = 10;
  function rendreFeuilleParisDuCoach(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    var p = vue.paris;
    cible.appendChild(el('p', 'paris-intro', vue.intro));
    if (!p || p.peu) cible.appendChild(el('p', 'paris-peu', p ? p.peu : vue.aucun));
    else {
      var tete = el('div', 'paris-compte');
      tete.appendChild(el('b', 'paris-valeur', String(p.verifies)));
      tete.appendChild(el('span', '', 'prévisions vérifiées'));
      cible.appendChild(tete);
      var barre = el('div', 'paris-barre'), legende = el('div', 'paris-legende');
      barre.setAttribute('aria-hidden', 'true');
      p.parts.forEach(function (x) {
        var i = el('i', 'paris-' + x.cle);
        i.style.flexGrow = String(x.n);
        barre.appendChild(i);
        legende.appendChild(el('span', 'paris-' + x.cle, x.n + ' ' + x.mot));
      });
      cible.appendChild(barre);
      cible.appendChild(legende);
    }
    cible.appendChild(el('div', 'paris-titre', 'Ce que je compte'));
    var regles = el('p', 'paris-note');
    vue.ceQueJeCompte.forEach(function (r) {
      var l = el('span', 'paris-regle');
      l.appendChild(el('b', '', r[0]));
      l.appendChild(el('span', '', ' : ' + r[1]));
      regles.appendChild(l);
    });
    cible.appendChild(regles);
    cible.appendChild(el('p', 'paris-note', vue.horsCompte));
    if (!p) return cible;
    cible.appendChild(el('div', 'paris-titre', 'Les dernières prévisions'));
    var liste = el('div', 'paris-liste');
    cible.appendChild(liste);
    var montres = 0;
    var plus = el('button', 'btn sec paris-plus', 'Voir plus anciens');
    plus.type = 'button';
    var montrer = function () {
      p.lignes.slice(montres, montres + PARIS_PAR_PAGE).forEach(function (l) {
        var n = el('div', 'paris-ligne'), haut = el('div', 'paris-haut');
        haut.appendChild(el('span', 'paris-nom', l.nom));
        haut.appendChild(el('span', 'paris-etat paris-' + l.verdict, l.etat));
        n.appendChild(haut);
        if (l.quand) n.appendChild(el('div', 'paris-sous', l.quand));
        n.appendChild(el('div', 'paris-sous', l.prevu));
        n.appendChild(el('div', 'paris-sous', l.fait));
        if (l.explication) n.appendChild(el('div', 'paris-explication', l.explication));
        liste.appendChild(n);
      });
      montres = Math.min(p.lignes.length, montres + PARIS_PAR_PAGE);
      plus.hidden = montres >= p.lignes.length;
    };
    plus.addEventListener('click', montrer);
    montrer();
    cible.appendChild(plus);
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  // 212 — une page de textes (Mentions légales, Confidentialité, Santé) : des blocs, un « Fermer ». Aucun calcul.
  function rendreFeuilleMentions(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    var corps = el('div', 'mentions-page');
    vue.blocs.forEach(function (b) {
      var n = el('div', 'mentions-bloc');
      if (b.titre) n.appendChild(el('b', '', b.titre));
      var p = el('p', '');
      // 24/12/2026 (L43) — `vue.morceaux` (THMentions) coupe le texte : une adresse se touche. Une adresse web s'ouvre hors de l'app.
      (vue.morceaux ? vue.morceaux(b) : [{ texte: b.texte }]).forEach(function (m) {
        if (!m.vers) { p.appendChild(doc.createTextNode(m.texte)); return; }
        var a = el('a', '', m.texte);
        a.href = m.vers;
        if (/^https:/.test(m.vers)) { a.target = '_blank'; a.rel = 'noopener'; }
        p.appendChild(a);
      });
      n.appendChild(p);
      corps.appendChild(n);
    });
    cible.appendChild(corps);
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }

  function rendreFeuilleBloc(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.superset ? 'Superset' : 'Exercice');
    t.appendChild(el('em', '', vue.noms));
    cible.appendChild(t);

    var menu = el('div', 'feuille-menu');
    // Sur un bloc d'un seul, le menu du BLOC porte aussi les gestes de
    // l'exercice : il n'y a qu'un objet, et deux menus pour lui seraient un de
    // trop (§5.6 — « Sortir » est masqué, pas grisé, sur un bloc d'un seul).
    if (!vue.superset) {
      entreesDeLExercice(menu, vue);
    }
    entreeMenu(menu, 'Grouper en superset…', {
      surClic: vue.surGrouper, desactive: !vue.peutGrouper });
    entreeMenu(menu, 'Ajouter un exercice après', { surClic: vue.surAjouterApres });
    // ⚠️ « MONTER » ET « DESCENDRE » SONT PARTIS (§7 vicies.1, ch. 46). Deux
    // entrées qui bougeaient d'un cran chacune, quand réordonner n'est presque
    // jamais un geste isolé : quand on touche à l'ordre, on bouge plusieurs
    // choses. Une seule entrée ouvre le mode, où tout se déplace au glissement
    // et où l'on enregistre à la fin.
    //
    // Les flèches ↑/↓ du bloc REPLIÉ, elles, restent : elles sont le chemin
    // accessible au clavier et le filet si le glissement rate. « Un geste qui
    // rate ne doit pas enfermer » — la doctrine du glissement latéral.
    entreeMenu(menu, 'Réorganiser…', { surClic: vue.surReorganiser,
      desactive: !vue.surReorganiser });
    entreeMenu(menu, 'Voir la progression',
      { surClic: vue.surProgression, desactive: !vue.surProgression });
    cible.appendChild(menu);

    var sup = el('div', 'feuille-menu');
    entreeMenu(sup, vue.superset ? 'Supprimer le bloc' : 'Supprimer l’exercice',
      { classe: 'danger', surClic: vue.surSupprimer });
    cible.appendChild(sup);
    return cible;
  }

  // 204 — LE « ⋯ » DE LA SÉANCE : ce qui ne sert pas pendant une série. « Modifier » (réorganiser) et, tant qu'aucun groupe n'est
  // ouvert, « S'entraîner ensemble ». `vue` : `{ titre, surModifier, surEnsemble | null }`.
  // ══ LE POULS (23/12/2026, `pouls.js`) ══ Des faits, aucune zone, aucun verdict. Rien de tout cela n'existe sans montre.
  var TRACE_COEUR = 'M12 21s-7.5-4.9-9.6-9.3C.8 8 2.9 4 6.7 4c2.2 0 3.9 1.2 5.3 3.1C13.4 5.2 15.1 4 17.3 4c3.8 0 5.9 4 4.3 7.7C19.5 16.1 12 21 12 21z';
  // Le signe, dans le bandeau : un cœur plein quand elle est là, vide sinon. `vue` : null ou { etat, texte }.
  function rendreSigneMontre(cible, vue) {
    if (!cible) return;
    cible.hidden = !vue;
    if (!vue || cible._texte === vue.texte) return;
    vider(cible);
    cible._texte = vue.texte;
    cible.setAttribute('data-etat', vue.etat);
    var dessin = svg('svg', null, { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    dessin.appendChild(svg('path', null, { d: TRACE_COEUR }));
    cible.appendChild(dessin);
    cible.appendChild(el('span', null, vue.texte));
  }
  // La ligne sous le bandeau : seulement s'il y a quelque chose à savoir ou à choisir. `vue` : null ou { texte, gestes: [{ libelle, surClic }] }.
  function rendreLigneMontre(cible, vue) {
    var gestes = (vue && vue.gestes) || [], cle = vue ? [vue.texte].concat(gestes.map(function (g) { return g.libelle; })).join('|') : '';
    cible.hidden = !vue;
    cible._gestes = gestes;
    if (cible._cle === cle) return;   // rien n'a bougé : un doigt posé sur un bouton ne le perd pas
    cible._cle = cle;
    vider(cible);
    if (!vue) return;
    cible.appendChild(el('p', 'pouls-dit', vue.texte));
    gestes.forEach(function (g, i) {
      var b = el('button', 'discret', g.libelle);
      b.type = 'button';
      b.addEventListener('click', function () { cible._gestes[i].surClic(); });
      cible.appendChild(b);
    });
  }
  // La place du pouls d'une séance finie : vide, l'app la remplit si CE téléphone en a un.
  function placeDuPouls(cible, surPlace) {
    if (!surPlace) return;
    var z = el('div', 'pouls-fin');
    cible.appendChild(z);
    surPlace(z);
  }
  // Le pouls d'une séance finie (maquette validée le 23/12/2026) : la courbe, un point au pic de chaque série, un exercice touché s'agrandit.
  // `vue` : { resume, recit (`THPoulsFin.raconter`), tracer(debut, fin) → tronçons, surSupprimer }. Ce qui est touché ne vit que dans cet écran.
  function rendrePoulsFin(cible, vue) {
    vider(cible);
    if (!vue) return;
    var recit = vue.recit, blocs = recit.blocs, zoom = null, choisie = null;
    // La marge de droite est la moitié d'un nombre à trois chiffres : la dernière série a souvent son pic au bord.
    var L = 340, H = 210, GAUCHE = 30, DROITE = 326, HAUT = 26, BAS = 172;
    var min = Math.floor((vue.resume.bas - 5) / 10) * 10, max = Math.ceil((vue.resume.haut + 5) / 10) * 10;
    var Y = function (b) { return Math.round((BAS - ((b - min) / (max - min)) * (BAS - HAUT)) * 10) / 10; };
    var minutes = function (s) { return Math.floor(s / 60) + ' min'; };
    var jeu = function (s) { return s.chauffe ? 'chauffe' : 'série ' + s.rang; };
    var nomDe = function (s) { return s.nom || blocs[s.bloc].nom; };
    var pic = function (s) { return !s.pic ? (s.mesuree ? 'pas séparé' : 'pas mesuré') : (s.probable ? 'probablement ' : '') + s.pic.bpm; };

    var tuiles = el('div', 'recap-tuiles pouls-tuiles');
    [[String(vue.resume.moyenne), 'pouls moyen'], recit.sommet && !recit.sommet.probable ? [String(recit.sommet.pic.bpm), 'au plus haut, ' + M().nomCourt(nomDe(recit.sommet))] : [String(vue.resume.haut), 'au plus haut']].forEach(function (x) {
      var t = el('div', 'recap-tuile');
      t.appendChild(el('b', null, x[0]));
      t.appendChild(el('span', null, x[1]));
      tuiles.appendChild(t);
    });
    cible.appendChild(tuiles);
    var tete = el('div', 'pouls-tete'), titre = el('b', null, ''), retour = el('button', 'discret', 'Toute la séance');
    retour.type = 'button';
    retour.addEventListener('click', function () { zoom = choisie = null; dessiner(); });
    tete.appendChild(titre); tete.appendChild(retour);
    var place = el('div', 'pouls-place'), lu = el('p', 'pouls-lu', ''), liste = el('div', 'pouls-liste');
    lu.setAttribute('aria-live', 'polite');
    [tete, place, lu, liste].forEach(function (n) { cible.appendChild(n); });
    if (blocs.length) cible.appendChild(el('p', 'pouls-aide', 'Un point = le pic d’une série. Le pouls peut encore monter juste après la dernière rep : le point est posé au vrai pic, pas au moment où tu coches.'));
    cible.appendChild(el('p', 'pouls-aide', 'Rangé sur ce téléphone seulement. Si tu changes de téléphone, ce graphique n’y sera pas.'));
    var sup = el('button', 'discret bloc-large', 'Supprimer le pouls de cette séance');
    sup.type = 'button';
    sup.addEventListener('click', vue.surSupprimer);
    cible.appendChild(sup);

    function bornes() {
      if (zoom === null) return [0, recit.duree];
      var miens = recit.passages.filter(function (p) { return p.bloc === zoom; });
      return [miens[0].debut, miens[miens.length - 1].fin];
    }
    function vuesDe(i) { return i === null ? [].concat.apply([], blocs.map(function (b) { return b.series; })) : blocs[i].series; }
    function courbe() {
      var b = bornes(), a = b[0], z = b[1], series = vuesDe(zoom).filter(function (s) { return s.pic; });
      var X = function (t) { return Math.round((GAUCHE + (t - a) / Math.max(1, z - a) * (DROITE - GAUCHE)) * 10) / 10; };
      var mot = function (x, y, t, classe) { var n = svg('text', 'pouls-mot' + (classe ? ' ' + classe : ''), { x: x, y: y }); n.textContent = t; g.appendChild(n); };
      var g = svg('svg', 'pouls-courbe', { viewBox: '0 0 ' + L + ' ' + H, role: 'img',
        'aria-label': 'Pouls pendant la séance : de ' + vue.resume.bas + ' à ' + vue.resume.haut + ', ' + vue.resume.moyenne + ' en moyenne' });
      if (zoom === null) {
        var libre = 0;
        recit.passages.forEach(function (p) {
          var x = X(p.debut), l = X(p.fin) - x, milieu = x + l / 2;
          g.appendChild(svg('rect', 'pouls-bande' + (choisie && choisie.bloc === p.bloc ? ' sel' : ''), { x: x + 1, y: HAUT - 10, width: Math.max(1, l - 2), height: BAS - HAUT + 16, rx: 6 }));
          // Un numéro ne s'écrit que s'il a la place après le précédent ; la liste, dessous, les a tous.
          if (milieu - 9 < libre) return;
          mot(milieu, BAS + 24, p.bloc + 1, 'milieu');
          libre = milieu + 9;
        });
      }
      for (var v = min + 10; v < max; v += max - min > 60 ? 30 : 20) {
        g.appendChild(svg('line', 'pouls-barre', { x1: GAUCHE, x2: DROITE, y1: Y(v), y2: Y(v) }));
        mot(0, Y(v) + 4, v);
      }
      var rayures = svg('pattern', null, { id: 'pouls-rayures', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
      rayures.appendChild(svg('path', 'pouls-rayure', { d: 'M0 0V7' }));
      g.appendChild(rayures);
      recit.trous.forEach(function (t) {
        if (t.fin <= a || t.debut >= z) return;
        var x = X(Math.max(a, t.debut));
        g.appendChild(svg('rect', 'pouls-trou', { fill: 'url(#pouls-rayures)', x: x, y: HAUT - 10, width: Math.max(1, X(Math.min(z, t.fin)) - x), height: BAS - HAUT + 16 }));
      });
      vue.tracer(a, z).forEach(function (tr) {
        g.appendChild(svg('polyline', 'pouls-trace', { points: listePoints(tr.map(function (p) { return { x: X(p.t), y: Y(p.bpm) }; })) }));
      });
      var place = { rang: -99, bpm: -99 };
      series.forEach(function (s) {
        var x = X(s.pic.t), y = Y(s.pic.bpm);
        g.appendChild(svg('circle', 'pouls-pic' + (s.chauffe ? ' vide' : '') + (s === choisie ? ' sel' : ''), { cx: x, cy: y, r: s === choisie ? 7 : zoom === null ? 3.5 : 5 }));
        if (zoom === null) return;
        if (x - place.bpm >= 26) { mot(x, y - 10, s.pic.bpm, 'milieu fort'); place.bpm = x; }
        if (x - place.rang >= 20) { mot(x, BAS + 24, s.chauffe ? 'C' : s.rang, 'milieu'); place.rang = x; }
      });
      g.addEventListener('click', function (e) {
        var cadre = g.getBoundingClientRect(), x = (e.clientX - cadre.left) / cadre.width * L;
        if (!series.length) return;
        choisie = series.reduce(function (m, s) { return Math.abs(X(s.pic.t) - x) < Math.abs(X(m.pic.t) - x) ? s : m; });
        dessiner();
      });
      return g;
    }
    function phrase() {
      if (choisie) return [(choisie.probable ? 'Probablement ' + M().nomCourt(nomDe(choisie)) : nomDe(choisie)) + ', ' + jeu(choisie), choisie.valeur + ', pic à ' + choisie.pic.bpm + ', ' + minutes(choisie.pic.t) + ' après le début'];
      var b = bornes(), trou = recit.trous.reduce(function (n, t) { return n + Math.max(0, Math.min(b[1], t.fin) - Math.max(b[0], t.debut)); }, 0);
      var dits = [];
      if (zoom !== null) {
        var ensemble = blocs[zoom].series.filter(function (s) { return s.ensemble; });
        if (ensemble.some(function (s) { return s.probable; })) dits.push('Tu as coché ces séries d’un coup : les pics sont rangés dans l’ordre, c’est probable, pas certain.');
        if (ensemble.some(function (s) { return !s.pic && s.mesuree; })) dits.push('Des séries cochées d’un coup, et pas assez de pics nets pour les séparer.');
        if (!dits.length && blocs[zoom].series.some(function (s) { return s.chauffe; })) dits.push('Rond plein : une série. Rond vide : une chauffe.');
      }
      if (trou > 0) dits.push('Zone rayée : pas de mesure pendant ' + (trou < 60 ? Math.round(trou) + ' s' : minutes(trou)) + '.');
      if (zoom === null && blocs.length) dits.push('Touche un pic pour voir la série, ou un exercice pour l’agrandir.');
      return ['', dits.join(' ')];
    }
    function dessiner() {
      titre.textContent = zoom === null ? 'Toute la séance' : blocs[zoom].nom;
      retour.hidden = zoom === null;
      vider(place); place.appendChild(courbe());
      var p = phrase();
      vider(lu);
      if (p[0]) lu.appendChild(el('b', null, p[0]));
      lu.appendChild(el('span', null, p[1]));
      vider(liste);
      if (zoom !== null) {
        blocs[zoom].series.forEach(function (s) {
          var r = el('div', 'pouls-serie');
          r.appendChild(el('b', null, s.chauffe ? 'Chauffe' : 'Série ' + s.rang));
          r.appendChild(el('span', null, (blocs[zoom].superset ? s.nom + ' · ' : '') + s.valeur));
          r.appendChild(el('b', s.pic && !s.probable ? 'num' : 'pouls-doute', pic(s)));
          liste.appendChild(r);
        });
        return;
      }
      blocs.forEach(function (b, i) {
        var bt = el('button', 'pouls-exo' + (choisie && choisie.bloc === i ? ' sel' : ''));
        bt.type = 'button';
        bt.appendChild(el('i', null, String(i + 1)));
        var t = el('span', null, b.nom), n = b.travail || b.series.length;
        t.appendChild(el('small', null, n + (b.travail ? ' série' : ' chauffe') + (n > 1 ? 's' : '') +
          (b.ensemble ? ', cochées d’un coup' : b.manque ? ', une partie pas mesurée' : '')));
        bt.appendChild(t);
        bt.appendChild(el('b', 'num', b.haut === null ? pic(b.series[0]) : (b.bas === b.haut ? '' : b.bas + ' à ') + b.haut));
        bt.addEventListener('click', function () { zoom = i; choisie = null; dessiner(); });
        liste.appendChild(bt);
      });
    }
    dessiner();
  }

  // Le « ⋯ » de l'éditeur de routine : ce qu'on ne fait qu'une fois de temps en temps.
  function rendreFeuilleMenuRoutine(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.nom);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Dupliquer', { classe: 'menu-dupliquer', surClic: vue.surDupliquer });
    entreeMenu(menu, 'Supprimer la routine', { classe: 'danger menu-supprimer', surClic: vue.surSupprimer });
    entreeMenu(menu, 'Fermer', { surClic: vue.surFermer, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  function rendreFeuilleMenuSeance(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Séance');
    t.appendChild(el('em', '', vue.titre));
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu');
    if (vue.surRoutine) entreeMenu(menu, 'Voir la routine', { classe: 'menu-routine', surClic: vue.surRoutine });
    entreeMenu(menu, 'Modifier', { classe: 'menu-modifier', surClic: vue.surModifier });
    if (vue.unALaFois) entreeMenu(menu, vue.unALaFois.actif ? 'Tout afficher' : 'Un exercice à la fois', { classe: 'menu-un-a-la-fois', surClic: vue.unALaFois.surClic });
    if (vue.sonDuRepos) entreeMenu(menu, vue.sonDuRepos.coupe ? 'Rétablir le son du repos' : 'Couper le son du repos', { classe: 'menu-son', surClic: vue.sonDuRepos.surClic });
    if (vue.surEnsemble) entreeMenu(menu, 'S’entraîner ensemble', { classe: 'menu-ensemble', surClic: vue.surEnsemble });
    if (vue.montre) {
      entreeMenu(menu, vue.montre.connectee ? 'Déconnecter ma montre' : 'Connecter ma montre', { classe: 'menu-montre', surClic: vue.montre.surClic });
      if (!vue.montre.connectee) menu.appendChild(el('p', 'menu-aide', 'Pour voir le pic de chaque série à la fin. Ta montre doit diffuser sa fréquence cardiaque en Bluetooth.'));
    }
    // 23/12/2026 — UN SEUL point d'entrée pour un imprévu (machine prise, temps qui manque) : discret, jamais une fenêtre qui surgit.
    if (vue.surImprevu) entreeMenu(menu, 'Un imprévu', { classe: 'menu-imprevu', surClic: vue.surImprevu });
    if (vue.machines) entreeMenu(menu, vue.machines.titre, { classe: 'menu-machines', surClic: vue.machines.surClic });   // plus rien à faire, ou une séance passée qu'on corrige
    cible.appendChild(menu);
    // SEA-6 (23/12/2026) — en Modification d'une séance passée : sortir sans enregistrer, jamais « Abandonner » (qui supprime).
    if (vue.surAnnulerModifications) {
      var an = el('div', 'feuille-menu');
      entreeMenu(an, 'Annuler les modifications', { classe: 'menu-annuler-modifs', surClic: vue.surAnnulerModifications });
      cible.appendChild(an);
    }
    // Revue de l'app (P1-3) : l'abandon se trouve aussi ici, sans passer par « Terminer » ; même geste que la feuille de fin.
    if (vue.surAbandonner) {
      var ab = el('div', 'feuille-menu');
      entreeMenu(ab, 'Abandonner la séance', { classe: 'danger menu-abandonner', surClic: vue.surAbandonner });
      cible.appendChild(ab);
    }
    return cible;
  }

  // 205 (maquette-disques-v1) — LA FEUILLE « DISQUES » : la charge décomposée par côté, la barre dessinée (couleurs de compétition,
  // le chiffre écrit sur chaque disque), toutes les charges du jour de l'exercice, et « Barre 20 kg › ». Elle ne décompose que
  // ce que `Moteur.decomposerCharge` lui donne (la vue le lui apporte) et ne corrige jamais une charge.
  // `vue` : { nom, charge, barre, decomposition: { ok, parCote }, charges: [{ charge, libelle, decomposition }], choixBarre,
  //           barresProposees, surCharge(kg), surBarre(kg), surChoixBarre(), phraseIntrouvable }
  var COULEURS_DISQUES = { 25: '#E5484D', 20: '#3E63DD', 15: '#F5D90A', 10: '#30A46C', 5: '#EDEEF0' };
  function texteDecomposition(d, M) {
    if (!d.ok) return '';
    return d.parCote.length ? d.parCote.map(function (k) { return M.nombreSigne(k); }).join(' + ') : 'barre vide';
  }
  function dessinBarre(parCote, M) {
    var barre = el('div', 'dq-barre');
    barre.appendChild(el('div', 'dq-manche'));
    barre.appendChild(el('div', 'dq-butee'));
    var nPetits = 0;
    parCote.forEach(function (k) {
      // 215 — plancher typographique : le chiffre (12 px) n'est écrit DANS le disque que si celui-ci est assez large
      // pour le contenir ; un petit disque (< 5 kg) reste mince, son chiffre se lit dans la ligne sous la barre.
      var txt = M.nombreSigne(k);
      var petit = k < 5;
      var d = el('div', 'dq-disque' + (petit ? ' dq-petit' : ''), petit ? '' : txt);
      if (petit) {
        // 227 — le chiffre d'un petit disque (2,5, 1,25…) s'écrit AU-DESSUS de lui : on le voit sur le dessin pour charger la barre.
        d.title = txt;
        // Deux petits disques côte à côte : le second écrit son chiffre en dessous, pour que les deux se lisent.
        nPetits += 1;
        d.appendChild(el('span', 'dq-petit-chiffre' + (nPetits % 2 === 0 ? ' dq-bas' : ''), txt));
      }
      d.style.width = (petit ? 5 : Math.max(k >= 10 ? 20 : 18, txt.length * 7 + 6)) + 'px';
      d.style.height = Math.round(Math.min(100, Math.max(26, 28 + k * 2.9))) + 'px';
      d.style.background = COULEURS_DISQUES[k] || '#9AA3AF';
      barre.appendChild(d);
    });
    barre.appendChild(el('div', 'dq-bout'));
    return barre;
  }
  function rendreFeuilleDisques(cible, vue) {
    var M = racine.THModele;
    vider(cible);
    var t = el('div', 'feuille-t', 'Disques');
    t.appendChild(el('em', '', vue.nom));
    cible.appendChild(t);
    var carte = el('div', 'dq-carte');
    carte.appendChild(el('h3', 'dq-charge', M.kgTexte(vue.charge)));
    if (vue.decomposition.ok) {
      carte.appendChild(el('div', 'dq-aide', 'Par côté, du plus lourd au plus léger'));
      var dessin = dessinBarre(vue.decomposition.parCote, M);
      dessin.setAttribute('aria-label', 'Barre de ' + M.kgTexte(vue.barre) + ' chargée : ' + texteDecomposition(vue.decomposition, M) + ' par côté');
      carte.appendChild(dessin);
      carte.appendChild(el('div', 'dq-texte', texteDecomposition(vue.decomposition, M)));
    } else {
      carte.appendChild(el('div', 'dq-aide dq-introuvable', vue.phraseIntrouvable));
    }
    var ligneBarre = el('button', 'dq-ligne dq-barre-choix', '');
    ligneBarre.type = 'button';
    ligneBarre.appendChild(el('span', '', 'Barre'));
    ligneBarre.appendChild(el('span', 'dq-val', M.kgTexte(vue.barre) + ' ›'));
    ligneBarre.addEventListener('click', vue.surChoixBarre);
    carte.appendChild(ligneBarre);
    // 215 — « Mes disques › » : le résumé, et au toucher les mêmes puces que « Ma salle » (`Profil.lignesMateriel`).
    var ligneDisques = el('button', 'dq-ligne dq-disques-choix', '');
    ligneDisques.type = 'button';
    ligneDisques.appendChild(el('span', '', 'Mes disques'));
    ligneDisques.appendChild(el('span', 'dq-val', (vue.resumeDisques || '') + ' ›'));
    ligneDisques.addEventListener('click', vue.surChoixDisques);
    carte.appendChild(ligneDisques);
    if (vue.choixDisques && vue.ligneDisques) {
      var gd = el('div', 'dq-disques-puces');
      gd.appendChild(blocPuces(vue.ligneDisques, { surChoix: function (c, v) { vue.surDisque(v); } }));
      carte.appendChild(gd);
    }
    if (vue.choixBarre) {
      var g = el('div', 'q-puces dq-barres');
      vue.barresProposees.forEach(function (kg) {
        var on = kg === vue.barre;
        var n = el('button', 'q-puce' + (on ? ' on' : ''), M.kgTexte(kg));
        n.type = 'button';
        n.dataset.cle = kg;
        n.setAttribute('aria-pressed', on ? 'true' : 'false');
        n.addEventListener('click', function () { vue.surBarre(kg); });
        g.appendChild(n);
      });
      carte.appendChild(g);
    }
    cible.appendChild(carte);
    if (vue.charges.length) {
      var liste = el('div', 'dq-carte');
      liste.appendChild(el('div', 'dq-aide', 'Aujourd’hui sur cet exercice'));
      vue.charges.forEach(function (c) {
        var l = el('button', 'dq-item' + (c.charge === vue.charge ? ' act' : ''));
        l.type = 'button';
        l.dataset.charge = c.charge;
        l.appendChild(el('b', '', M.nombreSigne(c.charge)));
        var dec = c.decomposition.ok ? texteDecomposition(c.decomposition, M) : 'introuvable avec tes disques';
        l.appendChild(el('span', '', dec + (c.libelle ? ' · ' + c.libelle : '')));
        l.addEventListener('click', function () { vue.surCharge(c.charge); });
        liste.appendChild(l);
      });
      cible.appendChild(liste);
    }
    return cible;
  }

  // PR 2 — LES ENTRÉES D'UN EXERCICE, UNE SEULE COPIE (le menu d'un bloc d'un seul et celui d'un exercice de superset l'appellent toutes
  // les deux) : « Machine prise » en tête (§9.19, le geste du moment où l'on ouvre ce menu en pleine séance),
  // « Sans coach cette fois » — qui devient « Remettre le coach » quand la marque vient de ce geste —,
  // « Remplacer l'exercice », la note (204 : une note posée s'affiche sous le nom) et « Disques ».
  // `vue` : { surMachinePrise, sansCoach: { remettre, sur } | null, surRemplacer, note, surNote, surDisques }.
  function entreesDeLExercice(menu, vue) {
    if (vue.surMachinePrise) entreeMenu(menu, 'Machine prise', { surClic: vue.surMachinePrise });
    if (vue.surAjoutSerie) entreeMenu(menu, 'Ajouter une série', { classe: 'menu-serie', surClic: vue.surAjoutSerie });
    if (vue.surAjoutChauffe) entreeMenu(menu, 'Ajouter une chauffe', { classe: 'menu-chauffe', surClic: vue.surAjoutChauffe });
    if (vue.sansCoach) entreeMenu(menu, vue.sansCoach.remettre ? REMETTRE_LE_COACH : 'Sans coach cette fois',
      { classe: 'menu-sans-coach', surClic: vue.sansCoach.sur });
    if (vue.surTenteMax) entreeMenu(menu, 'Je tente mon max', { classe: 'menu-tente-max', surClic: vue.surTenteMax });
    entreeMenu(menu, 'Changer d’exercice', { surClic: vue.surRemplacer });
    if (vue.surNote) entreeMenu(menu, vue.note ? 'Modifier la note' : 'Ajouter une note', { classe: 'menu-note', surClic: vue.surNote });
    if (vue.surDisques) entreeMenu(menu, 'Disques', { classe: 'menu-disques', surClic: vue.surDisques });
  }

  function rendreFeuilleExercice(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Exercice');
    t.appendChild(el('em', '', vue.nom));
    cible.appendChild(t);

    var menu = el('div', 'feuille-menu');
    entreesDeLExercice(menu, vue);
    // §5.8 — sortir agit sur UN exercice, jamais sur le bloc entier, et il se
    // pose JUSTE APRÈS son bloc d'origine : il ne remonte pas en fin de séance.
    entreeMenu(menu, 'Sortir du superset', { surClic: vue.surDegrouper });
    // 233 — monter / descendre d'un cran DANS le superset (l'exercice entier ; grisé au bord).
    if (vue.surMonter !== undefined) {
      entreeMenu(menu, 'Monter', { classe: 'menu-monter', surClic: vue.surMonter, desactive: !vue.surMonter });
      entreeMenu(menu, 'Descendre', { classe: 'menu-descendre', surClic: vue.surDescendre, desactive: !vue.surDescendre });
    }
    entreeMenu(menu, 'Voir la progression',
      { surClic: vue.surProgression, desactive: !vue.surProgression });
    cible.appendChild(menu);

    var sup = el('div', 'feuille-menu');
    entreeMenu(sup, 'Supprimer l’exercice', { classe: 'danger', surClic: vue.surSupprimer });
    cible.appendChild(sup);
    return cible;
  }

  // ── « MACHINE PRISE » (MOTEUR §9.19, chantier 51) ───────────────────────
  //
  // D'abord « Plus tard », sinon un frère. La feuille ne décide rien : l'ordre
  // des frères, la présence de « Plus tard » et le fait de chaque frère
  // arrivent tout faits (`THSeance.plusTard`, `THSeance.freresProposes`,
  // « Dernière séance » de la page d'exercice). Elle écrit seulement leurs
  // phrases, avec le formateur de la page d'exercice (`texteMeilleure`).
  // §7 quindecies.3 (52-1) — « Charge de départ » sur un exercice jamais fait ;
  // sinon « le coach décide », avec la dernière fois (« Dernière séance »).
  // 19/12/2026 (revue de l'app, A17/A18) — LA PHRASE COMMUNE EST DITE UNE FOIS (la note sous l'éditeur : « ensuite, le coach décide d'après
  // tes séances ») ; sous chaque exercice, seulement ce qui lui est propre : le départ à saisir, ou la dernière fois. `null` : rien à dire.
  function texteChargeProgramme(cp) {
    if (cp.depart) return 'Charge de départ : je pars d\u2019ici la première fois.';
    var dite = texteDerniereFois(cp.fait);
    return dite ? dite + '.' : null;
  }
  function texteDerniereFois(fait) {
    var valeur = texteMeilleure(fait);
    return valeur ? 'Dernière fois : ' + valeur : null;
  }

  function texteFaitFrere(fait) {
    if (!fait) return 'Première fois ici';
    var d = new Date(fait.date);
    var quand = M().jourMois(d, new Date().getFullYear());
    var dite = texteDerniereFois(fait);
    return dite ? dite + ', le ' + quand : 'Dernière fois le ' + quand;
  }

  // La ligne grise d'une proposition : le fait d'habitude (« Tu l'as mis 3 fois à la place »), s'il y en a un, puis « Dernière fois… ».
  function sousLigneProposee(f) {
    var dit = (f.habitude ? f.habitude + ' \u00b7 ' : '') + texteFaitFrere(f.fait);
    return (f.ecarte ? 'écarté \u00b7 ' : f.deja ? 'déjà prévu \u00b7 ' : '') + dit;
  }

  // Le même geste pour un exercice (« Sans coach cette fois ») et pour une séance où le coach se tait : un seul libellé.
  var REMETTRE_LE_COACH = 'Remettre le coach';
  function choixMachinePrise(menu, titre, sous, surClic) {
    var b = el('button', 'choix-mp');
    b.type = 'button';
    b.appendChild(el('span', 'mp-titre', titre));
    b.appendChild(el('span', 'mp-sous', sous));
    b.addEventListener('click', surClic);
    menu.appendChild(b);
    return b;
  }

  // 24/12/2026 — « SÉANCE LIBRE » (maquette validée par Aurélien) : ce que la personne veut du coach. `vue` : { suivante: { nom, surClic } | null, surCoach (ou `null`), surChoisir, surNoter, etirer: { titre, sous, surClic } | null }.
  function rendreFeuilleSeanceLibre(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Séance libre'));
    var menu = el('div', 'feuille-menu seance-libre');
    if (vue.suivante) {
      choixMachinePrise(menu, vue.suivante.nom + ', ta prochaine séance', 'Le conseil du coach, si tu as le temps.', vue.suivante.surClic).classList.add('libre-suivante');
    }
    if (vue.surCoach) {
      choixMachinePrise(menu, 'Le coach te propose une séance', 'Tu dis combien de temps tu as. Il choisit les exercices et les charges.', vue.surCoach).classList.add('libre-coach');
    }
    choixMachinePrise(menu, 'Tu choisis tes exercices', 'Le coach propose seulement les charges.', vue.surChoisir).classList.add('libre-choisir');
    choixMachinePrise(menu, 'Tu notes, le coach se tait', 'Aucun conseil. Tes séries comptent quand même pour tes prochaines charges.', vue.surNoter).classList.add('libre-noter');
    if (vue.etirer) choixMachinePrise(menu, vue.etirer.titre, vue.etirer.sous, vue.etirer.surClic).classList.add('libre-etirer');
    cible.appendChild(menu);
    return cible;
  }

  // 25/12/2026 — « LE COACH TE PROPOSE UNE SÉANCE » (maquette validée par Aurélien) : ce que la personne veut travailler, son temps, son matériel du jour. L'écran ne calcule
  // rien : `vue` porte les zones ouvertes, le conseil et les phrases (`THSeanceProposee`).
  function groupeDePuces(cible, titre, choix) {
    cible.appendChild(el('div', 'prop-titre', titre));
    var g = el('div', 'puces-exo');
    g.setAttribute('role', 'radiogroup');
    g.setAttribute('aria-label', titre);
    choix.forEach(function (c) {
      var b = el('button', 'puce-exo', c.libelle || c.nom);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', c.choisi ? 'true' : 'false');
      if (c.conseille) b.appendChild(el('small', 'puce-conseil', 'Conseillé'));
      else if (c.sous) b.appendChild(el('small', 'puce-exo-mention', c.sous));
      b.addEventListener('click', c.surChoix);
      g.appendChild(b);
    });
    cible.appendChild(g);
  }
  function piedDeLaProposition(cible, libelle, surClic, surRetour) {
    var pied = el('div', 'feuille-menu pied-colle');
    entreeMenu(pied, libelle, { classe: 'principal', surClic: surClic, desactive: !surClic });
    entreeMenu(pied, 'Retour', { surClic: surRetour, refus: true });
    cible.appendChild(pied);
    return cible;
  }
  // vue = { but, nombre, questions: [{ titre, choix }], surContinuer (`null` : il en manque), surRetour }
  function rendreCeQuiManqueAuCoach(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Pour te connaître'));
    cible.appendChild(el('p', 'prop-aide', (vue.but ? 'Ton but est déjà noté : ' + vue.but.toLowerCase() + '. ' : '') + 'Il manque ' + M().enLettres(vue.nombre, 'f') + ' ' +
      M().pluriel(vue.nombre, 'chose') + ' au coach.'));
    vue.questions.forEach(function (q) { groupeDePuces(cible, q.titre, q.choix); });
    cible.appendChild(el('p', 'prop-aide prop-fait', 'Gardé dans ton profil, comme à l’inscription. Demandé une seule fois.'));
    return piedDeLaProposition(cible, 'Continuer', vue.surContinuer, vue.surRetour);
  }
  // vue = { seule, zones: [{ nom, sous, conseille, choisi, surChoix }], attente (le coach prépare encore), fait, barres: { texte, libelle, surClic } | null, temps, materiels, vide, surVoir, surRetour }
  function rendreSeanceProposee(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Une séance du coach'));
    if (vue.seule) cible.appendChild(el('p', 'prop-aide', vue.seule));
    else if (vue.zones.length) groupeDePuces(cible, 'Tu veux travailler quoi ?', vue.zones);
    if (vue.attente) cible.appendChild(el('p', 'prop-aide prop-fait', vue.attente)).setAttribute('role', 'status');
    if (vue.fait) cible.appendChild(el('p', 'prop-aide prop-fait', vue.fait));
    if (vue.barres) {
      var b = el('div', 'prop-barres'), lien = el('button', 'prop-lien', vue.barres.libelle);
      b.appendChild(el('p', 'prop-aide', vue.barres.texte));
      lien.type = 'button';
      lien.addEventListener('click', vue.barres.surClic);
      b.appendChild(lien);
      cible.appendChild(b);
    }
    groupeDePuces(cible, 'Combien de temps ?', vue.temps);
    groupeDePuces(cible, 'Avec quoi, aujourd’hui ?', vue.materiels);
    if (vue.vide) cible.appendChild(el('p', 'prop-aide prop-fait', vue.vide));
    return piedDeLaProposition(cible, 'Voir la séance', vue.surVoir, vue.surRetour);
  }
  // vue = { titre, intro, question: { titre, texte, choix } | null, lignes: [{ nom, series, visee, repere, ouvert, surOuvrir, surChanger, surRetirer }], erreur, surRemettre,
  //         surAutre, surGarder, surCommencer, surRetour }
  function rendreLaSeanceProposee(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'prop-aide', vue.intro));
    if (vue.question) cible.appendChild(questionDansLaSemaine(vue.question));
    var liste = el('div', 'apercu-routine');
    vue.lignes.forEach(function (l) {
      var b = el('button', 'copie-ligne prop-ligne'), g = el('span', 'copie-g'), v = el('span', 'copie-visee');
      b.type = 'button';
      b.setAttribute('aria-expanded', l.ouvert ? 'true' : 'false');
      g.appendChild(el('b', null, l.nom));
      g.appendChild(el('small', null, l.series));
      b.appendChild(g);
      if (l.visee) v.appendChild(document.createTextNode(l.visee));
      if (l.repere) v.appendChild(el('small', null, l.repere));
      b.appendChild(v);
      b.addEventListener('click', l.surOuvrir);
      liste.appendChild(b);
      if (!l.ouvert) return;
      var outils = el('div', 'prop-outils');
      [['Changer', l.surChanger], ['Retirer', l.surRetirer]].forEach(function (o) {
        if (!o[1]) return;
        var x = el('button', 'discret', o[0]);
        x.type = 'button';
        x.setAttribute('aria-label', o[0] + ' ' + l.nom);
        x.addEventListener('click', o[1]);
        outils.appendChild(x);
      });
      liste.appendChild(outils);
    });
    cible.appendChild(liste);
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu prop-menu');
    if (vue.surRemettre) entreeMenu(menu, 'Remettre les exercices retirés', { surClic: vue.surRemettre });
    if (vue.surAutre) entreeMenu(menu, 'Une autre', { surClic: vue.surAutre });
    entreeMenu(menu, 'Garder en routine', { surClic: vue.surGarder });
    cible.appendChild(menu);
    return piedDeLaProposition(cible, 'Commencer', vue.surCommencer, vue.surRetour);
  }

  // ── « TU T'ÉTIRES » (26/12/2026, delta 2026-12-26-tu-t-etires.md ; maquette validée par Aurélien) ──
  // vue = { titre, intro, sansImage (ou `null`), raides: { texte, surClic }, lignes: [{ nom, dose, image, ouvert, surOuvrir, surRetirer }], surRemettre (ou `null`), surCommencer (ou `null`), surRetour }
  function rendreLesEtirements(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'prop-aide', vue.intro));
    if (vue.sansImage) cible.appendChild(el('p', 'prop-aide etir-sans', vue.sansImage));
    cible.appendChild(boutonDeFiche('prop-lien', vue.raides.texte, vue.raides.surClic));
    vue.lignes.forEach(function (l) {
      var b = boutonDeFiche('prop-ligne etir-ligne', null, l.surOuvrir), t = el('span');
      b.setAttribute('aria-expanded', l.ouvert ? 'true' : 'false');
      b.appendChild(imageDeFiche('etir-vignette', l.image));
      t.appendChild(el('b', null, l.nom));
      t.appendChild(el('small', null, l.dose));
      b.appendChild(t);
      cible.appendChild(b);
      if (!l.ouvert) return;
      var outils = el('div', 'prop-outils'), x = boutonDeFiche('discret', 'Retirer', l.surRetirer);
      x.setAttribute('aria-label', 'Retirer ' + l.nom);
      outils.appendChild(x);
      cible.appendChild(outils);
    });
    if (vue.surRemettre) cible.appendChild(boutonDeFiche('prop-lien', 'Remettre les étirements retirés', vue.surRemettre));
    return piedDeLaProposition(cible, 'Commencer', vue.surCommencer, vue.surRetour);
  }
  // Le guide, un étirement à la fois. Avant : { nom, rang, image, consigne, cote, lancer, surLancer, surPasser }.
  function rendreEtirementAvant(cible, vue) {
    vider(cible);
    cible.appendChild(el('p', 'prop-aide', vue.rang));
    cible.appendChild(imageDeFiche('etir-image', vue.image));
    cible.appendChild(el('div', 'feuille-t', vue.nom));
    cible.appendChild(el('p', 'etir-texte', vue.consigne));
    var c = el('p', 'etir-texte');
    c.appendChild(el('b', null, vue.cote + ' d’abord'));
    c.appendChild(document.createTextNode(', comme sur l’image.'));
    cible.appendChild(c);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, vue.lancer, { classe: 'principal', surClic: vue.surLancer });
    entreeMenu(menu, 'Passer', { surClic: vue.surPasser });
    cible.appendChild(menu);
    return cible;
  }
  // Pendant : lisible de loin, le téléphone est posé par terre. { nom, image, titre, reste, part, ensuite, surArreter } ; `change` : { mot, cote }, plein écran.
  function rendreEtirementPendant(cible, vue) {
    vider(cible);
    if (vue.change) {
      var plein = el('div', 'etir-change');
      plein.setAttribute('role', 'alert');
      plein.appendChild(el('b', null, vue.change.mot));
      plein.appendChild(el('span', null, vue.change.cote));
      cible.appendChild(plein);
      return cible;
    }
    cible.appendChild(el('div', 'feuille-t', vue.nom));
    cible.appendChild(imageDeFiche('etir-image moitie', vue.image));
    var t = el('p', 'etir-cote', vue.titre);
    t.setAttribute('role', 'status');
    cible.appendChild(t);
    var n = el('div', 'etir-reste num'), j = el('div', 'etir-jauge');
    n.setAttribute('role', 'timer');
    j.appendChild(el('i'));
    cible.appendChild(n);
    cible.appendChild(j);
    cible.appendChild(el('p', 'prop-aide etir-ensuite', vue.ensuite));
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Arrêter', { surClic: vue.surArreter });
    cible.appendChild(menu);
    return majEtirement(cible, vue);
  }
  // Le tic : le chiffre et la jauge, sans redessiner.
  function majEtirement(cible, vue) {
    var n = cible.querySelector('.etir-reste'), i = cible.querySelector('.etir-jauge i');
    if (!n || !i) return cible;
    if (n.textContent !== String(vue.reste)) n.textContent = String(vue.reste);
    i.style.width = Math.round(vue.part * 1000) / 10 + '%';
    return cible;
  }
  // La fin : { titre, lignes: [{ nom, dose }], phrase, surFermer }.
  function rendreEtirementsFinis(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    vue.lignes.forEach(function (l) {
      var d = el('div', 'copie-ligne');
      d.appendChild(el('b', null, l.nom));
      d.appendChild(el('span', 'copie-visee', l.dose));
      cible.appendChild(d);
    });
    cible.appendChild(el('p', 'prop-aide prop-fait', vue.phrase));
    return cible;
  }

  // En haut d'une séance où le coach se tait : le fait, et le geste pour le remettre. `vue` : { surRemettre } | null ; `surRemettre`
  // nul : il est remis, et reprend après l'exercice commencé sans lui.
  function rendreCoachQuiSeTait(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return cible;
    cible.appendChild(el('span', '', vue.surRemettre ? 'Le coach se tait.' : 'Le coach reprend à l’exercice suivant.'));
    if (!vue.surRemettre) return cible;
    var b = el('button', 'discret', REMETTRE_LE_COACH);
    b.type = 'button';
    b.addEventListener('click', vue.surRemettre);
    cible.appendChild(b);
    return cible;
  }

  // 23/12/2026 — « UN IMPRÉVU » (maquette validée par Aurélien) : deux entrées, chacune vers un geste qui existe déjà (la feuille « Machine prise »
  // de l'exercice qui attend, et le temps restant). `vue` : { titre, machine: { sous, surClic } | null, temps: { sous, surClic } | null, surFermer }.
  function rendreFeuilleImprevu(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.titre || 'Un imprévu');
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu machine-prise imprevu');
    if (vue.machine) choixMachinePrise(menu, 'La machine est prise', vue.machine.sous, vue.machine.surClic).classList.add('imprevu-machine');
    if (vue.temps) choixMachinePrise(menu, 'Je manque de temps', vue.temps.sous, vue.temps.surClic).classList.add('imprevu-temps');
    if (vue.machines) choixMachinePrise(menu, vue.machines.titre, vue.machines.sous, vue.machines.surClic).classList.add('imprevu-machines');
    cible.appendChild(menu);
    var bas = el('div', 'feuille-menu');
    entreeMenu(bas, 'Fermer', { classe: 'annuler-imprevu', surClic: vue.surFermer });
    cible.appendChild(bas);
    return cible;
  }

  // 31/12/2026 — « QUELLES MACHINES CHANGENT ? » : la même liste en séance et à la fin. `vue` : `{ titre, liste: [{ slug, nom, sous, coche }], valider, annuler, surValider(slugs), surAnnuler }`.
  function rendreFeuilleMachines(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    var coches = {}, liste = el('div', 'bilan-cases machines-cases');
    vue.liste.forEach(function (m) {
      coches[m.slug] = m.coche;
      liste.appendChild(caseACocher(m.nom, null, m.coche, function (oui) { coches[m.slug] = oui; }));
    });
    cible.appendChild(liste);
    piedFeuille(cible, [{ classe: 'sec annuler-machines', texte: vue.annuler, refus: true, surClic: vue.surAnnuler },
      { classe: 'pri valider-machines', texte: vue.valider, surClic: function () { vue.surValider(Object.keys(coches).filter(function (s) { return coches[s]; })); } }]);
    return cible;
  }

  // 23/12/2026 — « IL TE RESTE COMBIEN DE TEMPS ? » : un champ en minutes, le reste estimé dit à côté, puis la MÊME carte que « J'ai peu de temps »
  // (`rendreCarteRaccourci`). `vue` : { aide, minutes, surVoir(min), surFermer }.
  function rendreFeuilleTempsRestant(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Il te reste combien de temps ?'));
    if (vue.aide) cible.appendChild(el('p', 'feuille-aide', vue.aide));
    var champ = el('input', 'champ-temps-restant');
    champ.type = 'number';
    champ.setAttribute('inputmode', 'numeric');
    champ.setAttribute('aria-label', 'Minutes qu’il te reste');
    champ.setAttribute('data-garde', '');   // un calcul, rien à garder
    champ.min = '1'; champ.max = '300';
    if (vue.minutes) champ.value = String(vue.minutes);
    var ligne = el('div', 'ligne-temps-restant');
    ligne.appendChild(champ);
    ligne.appendChild(el('span', 'unite-temps-restant', 'min'));
    cible.appendChild(ligne);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Fermer', surClic: vue.surFermer },
      { classe: 'pri voir-temps-restant', texte: 'Voir', surClic: function () { vue.surVoir(Number(champ.value)); } }
    ]);
    return cible;
  }

  // 23/12/2026 — LA FICHE DE SÉANCE DE SÉCURITÉ, avant la première série d'un mouvement à la barre (jamais fait). `vue` : { titre, lignes, source, surCompris }.
  function rendreFeuilleSecurite(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    var liste = el('ul', 'cr-lignes securite-lignes');
    (vue.lignes || []).forEach(function (l) { liste.appendChild(el('li', '', l)); });
    cible.appendChild(liste);
    if (vue.source) cible.appendChild(el('p', 'feuille-aide securite-source', vue.source));
    piedFeuille(cible, [{ classe: 'pri securite-compris', texte: 'Compris', surClic: vue.surCompris }]);
    return cible;
  }

  var REMPLACANTS_VISIBLES = 5;
  function rendreFeuilleMachinePrise(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.titre || 'Machine prise');
    t.appendChild(el('em', '', vue.nom));
    cible.appendChild(t);

    if (vue.tard) {
      var tard = el('div', 'feuille-menu machine-prise');
      choixMachinePrise(tard, 'Plus tard',
        'Il passe après ' + vue.tard.apres + '. Ta consigne ne change pas.',
        vue.tard.surChoisir).classList.add('plus-tard');
      cible.appendChild(tard);
    }

    var freres = el('div', 'feuille-menu machine-prise');
    var tous = vue.freres || [];
    var poserFrere = function (f) {
      // 60-4 — un frère ÉCARTÉ reste proposé, tout à la fin, avec la mention « écarté » (MOTEUR §9.19).
      var b = choixMachinePrise(freres, f.nom, sousLigneProposee(f), f.surChoisir);
      b.classList.add('frere');
      return b;
    };
    // 23/12/2026 — les premiers suffisent le plus souvent ; le reste est à un toucher, jamais retiré. Un exercice déjà prévu n'est pas parmi
    // les premiers : on le ferait deux fois.
    var visibles = tous.filter(function (f) { return !f.deja; }).slice(0, REMPLACANTS_VISIBLES);
    var reste = tous.filter(function (f) { return visibles.indexOf(f) < 0; });
    visibles.forEach(poserFrere);
    if (reste.length) {
      var plus = entreeMenu(freres, 'Voir tout (' + tous.length + ')', { classe: 'voir-tout', surClic: function () {
        plus.remove();
        var suite = reste.map(poserFrere);
        suite[0].focus();
      } });
    }
    var sansFrere = !tous.length;
    cible.appendChild(sansFrere ? el('p', 'feuille-aide sans-frere', 'Aucun autre exercice du catalogue ne fait ce mouvement.')
      : el('div', 'choix-groupe meme-mouvement-t', 'Le même mouvement'));
    // 67A (MOTEUR §13.6 bis) — la même famille, SOUS les frères : un intitulé, puis chaque exercice avec son nom seul et
    // la même sous-ligne que les frères. Les actions (le catalogue, « Annuler ») passent alors après elle, dans leur
    // propre menu.
    var cousins = vue.cousins || [];
    var actions = el('div', 'feuille-menu machine-prise');
    if (!sansFrere) cible.appendChild(freres);
    if (cousins.length) {
      cible.appendChild(el('div', 'choix-groupe meme-famille-t', 'Même famille'));
      var famille = el('div', 'feuille-menu machine-prise meme-famille');
      cousins.forEach(function (f) {
        choixMachinePrise(famille, f.nom, sousLigneProposee(f),
          f.surChoisir).classList.add('cousin');
      });
      cible.appendChild(famille);
    }
    // 60-3 — l'éditeur (« Remplacer ») dit « Chercher dans le catalogue », frères ou pas.
    if (sansFrere && !vue.chercher && vue.surCatalogue) entreeMenu(actions, 'Changer d’exercice', { surClic: vue.surCatalogue });
    // ES §7 quindecies.8 (60-3) — après les frères, le sélecteur d'exercices.
    if (vue.chercher) entreeMenu(actions, vue.chercher, { classe: 'chercher-catalogue', surClic: vue.surCatalogue });
    // 60-4 — depuis l'aperçu du programme construit, « Annuler » revient à l'aperçu (sans lui, la seule sortie était de
    // tout fermer, et l'aperçu avec).
    if (vue.surAnnuler) entreeMenu(actions, 'Annuler', { classe: 'annuler-remplacer', surClic: vue.surAnnuler });
    if (actions.children.length) cible.appendChild(actions);
    return cible;
  }

  // ⚠️ RIEN DE DESTRUCTIF EN SILENCE. Supprimer un bloc qui porte des séries
  // VALIDÉES efface du travail réellement fait : on le dit, on le compte, et on
  // demande. Sans série validée, il n'y a rien à perdre — la question serait un
  // bruit qu'on tape sans lire, exactement ce que le §6.2 reproche.
  // ⚠️ UNE SUPPRESSION ANNONCE DES LIGNES (chantier 39, C1).
  //
  // Partout ailleurs « série » veut dire série de TRAVAIL. Ici non : six lignes
  // partent, on en annonce six — sinon l'avertissement ment sur ce qu'il fait.
  // Et parce que le compte ne suit pas la même règle que les autres, il DIT
  // pourquoi : « 6 séries, dont 4 d'échauffement » vaut mieux qu'un nombre nu
  // qui se lirait comme celui du bandeau.
  //
  // Une seule phrase, deux appelants : la feuille d'exercice ou de bloc, et la
  // suppression de séance entière (`app.js`).
  function phraseEffacement(lignes, chauffes) {
    var n = lignes || 0;
    var w = chauffes || 0;
    var detail = w > 0
      ? ', dont ' + w + ' d\u2019échauffement' : '';
    return n + ' série' + (n > 1 ? 's' : '') + detail +
      ' ser' + (n > 1 ? 'ont' : 'a') + ' effacée' + (n > 1 ? 's' : '');
  }

  function rendreFeuilleSupprimer(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Supprimer ' + vue.quoi + ' ?');
    t.appendChild(el('em', '', vue.noms));
    cible.appendChild(t);
    cible.appendChild(el('p', 'feuille-aide',
      phraseEffacement(vue.lignes, vue.chauffes) + '. Rien ne le remet en place.'));
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Supprimer quand même', { classe: 'danger', surClic: vue.surConfirmer });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // La note de l'EXERCICE (§7 septies.1). Une feuille plutôt qu'un champ sur la
  // tête de bloc : à 380 px, un champ de texte au milieu de la grille pousse
  // tout le reste et se fait taper par accident entre deux séries.
  function rendreFeuilleNote(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Note');
    t.appendChild(el('em', '', vue.exercice));
    cible.appendChild(t);
    cible.appendChild(el('p', 'feuille-aide',
      'Elle s’écrit sur toutes les séries de cet exercice — y compris celles ajoutées ensuite.'));
    cible.appendChild(champTexte('Note de l’exercice', vue.note,
      { lignes: 3, garde: true, placeholder: 'Réglage du siège, sensation, rappel…' },
      function (v) { vue.surNote(v); }));
    var f = el('button', 'principal', 'Terminé');
    f.type = 'button';
    f.addEventListener('click', vue.surFermer);
    cible.appendChild(f);
  }

  // ══ LA MOLETTE DE REPOS (§7 sexdecies) ═══════════════════════════════════
  //
  // ⚠️ UN SEUL COMPOSANT, AUX DEUX ENDROITS — éditeur de routine ET séance.
  // Il y en avait deux : une grille de huit valeurs en séance, un pavé de
  // décalage dans l'éditeur. Deux systèmes pour la même question, c'est
  // exactement ce que `CADRAGE-V2` §2 undecies interdit.
  //
  // **La molette pour le repos, le pavé de décalage pour les durées
  // d'exercice.** Un temps de repos prend un petit nombre de valeurs sensées ;
  // une durée — planche, rando, gainage — est arbitraire. Chacun là où il a du
  // sens, et `champChrono` reste le pavé des durées.
  //
  // 46 valeurs : de 5 en 5 jusqu'à 2:00 (24), de 15 en 15 jusqu'à 5:00
  // (12), puis de 30 en 30 jusqu'à 10:00 (10). Resserré là où la précision compte — 90 et 120 secondes ne sont pas
  // la même chose — large au-delà, où le quart de minute suffit.
  // 20/11/2026 : la liste vit dans `modele.js` (`VALEURS_DE_REPOS`), lue aussi par le repos conseillé ; elle n'est plus écrite deux fois.
  var VALEURS_REPOS = M().VALEURS_DE_REPOS;

  // La hauteur d'une entrée, en pixels. Elle est dans le CSS ET ici, et c'est
  // assumé : le défilement se mesure en pixels, la sélection se calcule en
  // rangs. Les deux doivent s'accorder, donc la valeur est nommée une fois de
  // chaque côté — `.molette .opt{height:48px}` dans `styles.css`.
  var HAUTEUR_OPT = 48;

  // ⚠️ PAR ARITHMÉTIQUE DE RANG, PAS PAR `offsetTop`. Avec `scroll-snap`, le
  // défilement s'arrête toujours sur un multiple de la hauteur : l'index EST le
  // quotient. Mesurer la position de chaque nœud donnerait le même résultat en
  // plus fragile — et ne se testerait pas hors navigateur, où toute géométrie
  // vaut zéro.
  function indexCentre(defilement) {
    var i = Math.round((Number(defilement) || 0) / HAUTEUR_OPT);
    return Math.max(0, Math.min(VALEURS_REPOS.length - 1, i));
  }

  // Le rang de départ. Une valeur qui n'est pas dans la liste — 3:20 tapé au
  // pavé avant ce chantier, ou une valeur hors bornes — se centre sur la plus
  // PROCHE : la molette montre alors ce que « Valider » écrirait, ce qui est la
  // leçon de la mutation M7 (chantier 41) appliquée à un autre écran.
  //
  // Sans repos programmé, on se centre sur 1:30 : il faut bien se poser
  // quelque part, et c'est le repos le plus courant. Rien n'est écrit tant
  // qu'on n'a pas tapé « Valider » — le défaut est visible, pas silencieux.
  var REPOS_DEFAUT = 90;
  function rangDeRepos(secondes) {
    var v = (secondes === null || secondes === undefined || !isFinite(secondes))
      ? REPOS_DEFAUT : Number(secondes);
    var meilleur = 0, ecart = Infinity;
    VALEURS_REPOS.forEach(function (x, i) {
      var d = Math.abs(x - v);
      if (d < ecart) { ecart = d; meilleur = i; }
    });
    return meilleur;
  }

  // « 45 s » sous la minute, « 1:30 » au-dessus. Sous la minute, `0:45` se lit
  // moins vite qu'un nombre de secondes ; au-dessus, l'horloge gagne.
  function libelleRepos(s) { return s < 60 ? s + ' s' : mmss(s); }

  // ⚠️ ELLE VIT DANS UNE FEUILLE, JAMAIS EN LIGNE DANS LA LISTE (§7 sexdecies.4).
  // La molette est glissante, et le glissement vertical a déjà coûté trois
  // chantiers (§7 terdecies bis). Par-dessus l'écran, rien ne défile derrière —
  // c'est ce qui la rend sûre, et ce n'est pas un détail de présentation.
  //
  // Trois sorties, et elles ne disent pas la même chose :
  //   Valider     → la valeur CENTRÉE ;
  //   Annuler     → rien ne change ;
  //   Désactiver  → `NULL`, jamais zéro (`routine_exos_repos_borne` commence à
  //                 5 s, et « 0:00 de repos » serait une prescription).
  function rendreFeuilleRepos(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Temps de repos');
    t.appendChild(el('em', '', vue.exercice));
    cible.appendChild(t);
    if (vue.aide) cible.appendChild(el('p', 'feuille-aide', vue.aide));

    // 20/11/2026 (MOTEUR §9.52, ECRAN-SAISIE §7 sexdecies bis) — LE REPOS CONSEILLÉ, dans la molette et nulle part ailleurs : une ligne
    // ambre (« Conseillé : 2:30 », « Entre les tours : conseillé 1:30 ») et son pourquoi. `vue.conseil` : { s, cas, pourquoi, entreLesTours }.
    // Aucun réglage : la molette se POSE sur le conseil. Un repos réglé : elle reste sur le réglage, « Ta routine : 2:00 » à côté, et
    // « Prendre 2:30 » pose le conseil pour la séance et ferme en un geste. Ce geste n'arme rien ; le conseil n'arme le minuteur que sans repos réglé (02/12/2026, `Plan.reposApres`).
    var conseil = vue.conseil && typeof vue.conseil.s === 'number' ? vue.conseil : null;
    var regle = vue.repos !== null && vue.repos !== undefined && isFinite(vue.repos) && Number(vue.repos) > 0 ? Number(vue.repos) : null;
    if (conseil) {
      var bloc = el('div', 'conseil-repos');
      var tete = el('div', 'conseil-tete');
      if (conseil.cas === 'raccourci') {
        tete.appendChild(el('span', 'conseil-qui raccourci', conseil.pourquoi));
      } else {
        var qui = el('span', 'conseil-qui', (conseil.entreLesTours ? 'Entre les tours\u00a0: conseillé ' : 'Conseillé\u00a0: '));
        qui.appendChild(el('b', '', mmss(conseil.s)));
        tete.appendChild(qui);
        if (regle !== null) tete.appendChild(el('span', 'conseil-reglage', 'Ta routine\u00a0: ' + mmss(regle)));
      }
      bloc.appendChild(tete);
      if (conseil.cas !== 'raccourci' && conseil.pourquoi) bloc.appendChild(el('p', 'conseil-pourquoi', conseil.pourquoi));
      if (conseil.cas !== 'raccourci' && regle !== null && regle !== conseil.s && typeof vue.surPrendre === 'function') {
        var prendre = el('button', 'conseil-prendre', 'Prendre ' + mmss(conseil.s));
        prendre.type = 'button';
        prendre.setAttribute('data-prendre', String(conseil.s));
        prendre.addEventListener('click', function () { vue.surPrendre(conseil.s); });
        bloc.appendChild(prendre);
        bloc.appendChild(el('p', 'conseil-mention', 'Pour cette séance'));
      }
      cible.appendChild(bloc);
    }

    var molette = el('div', 'molette');
    molette.appendChild(el('div', 'selection'));
    var piste = el('div', 'piste');
    piste.setAttribute('role', 'listbox');
    piste.setAttribute('aria-label', 'Temps de repos');

    // Un repos réglé garde la molette ; sans réglage, elle se pose sur le conseil (jamais écrit tant qu'on ne valide pas).
    var rang = rangDeRepos(regle !== null || !conseil || conseil.cas === 'raccourci' ? vue.repos : conseil.s);
    var options = VALEURS_REPOS.map(function (v) {
      var o = el('div', 'opt', libelleRepos(v));
      if (conseil && conseil.cas !== 'raccourci' && v === conseil.s) o.appendChild(el('span', 'marque', 'conseillé'));
      o.dataset.v = String(v);
      o.setAttribute('role', 'option');
      o.setAttribute('aria-label', libelleRepos(v));
      piste.appendChild(o);
      return o;
    });

    function marquer(i) {
      piste.dataset.rang = String(i);
      options.forEach(function (o, k) {
        var d = Math.abs(k - i);
        o.className = 'opt' + (d === 0 ? ' sel' : d === 1 ? ' pres' : ' eteint');
        o.setAttribute('aria-selected', d === 0 ? 'true' : 'false');
      });
    }
    marquer(rang);
    piste.addEventListener('scroll', function () { marquer(indexCentre(piste.scrollTop)); });
    molette.appendChild(piste);
    cible.appendChild(molette);
    // Le positionnement initial est une conséquence de l'état, pas un geste :
    // on le pose après l'insertion, sinon le nœud n'a pas encore de hauteur.
    piste.scrollTop = rang * HAUTEUR_OPT;
    // 20/11/2026 — la feuille est rendue AVANT que le voile ne s'ouvre (`ouvrirFeuille` : `rendreFeuille()` puis `ouvrirVoile()`) : sur un nœud encore `hidden`, la
    // ligne ci-dessus est sans effet et la molette s'ouvrait en haut (5 s) alors que le cran « sélectionné » était plus bas. On la repose dès que le nœud a une
    // hauteur (le tour suivant), jamais si la personne a déjà fait défiler. Le conseil se pose DESSUS : il fallait que « se poser sur le conseil » soit vrai à l'écran.
    var reposer = function () { try { if (piste.isConnected !== false && piste.scrollTop === 0 && rang > 0) piste.scrollTop = rang * HAUTEUR_OPT; } catch (e) { /* le nœud a disparu */ } };
    if (typeof racine.requestAnimationFrame === 'function') racine.requestAnimationFrame(reposer); else setTimeout(reposer, 0);

    var pied = el('div', 'feuille-pied');
    var des = el('button', 'des', 'Désactiver');
    des.type = 'button';
    des.addEventListener('click', function () { vue.surDesactiver(); });
    pied.appendChild(des);
    var ann = el('button', 'sec', 'Annuler');
    ann.type = 'button';
    ann.addEventListener('click', function () { vue.surAnnuler(); });
    pied.appendChild(ann);
    var val = el('button', 'pri', 'Valider');
    val.type = 'button';
    val.addEventListener('click', function () {
      vue.surValider(VALEURS_REPOS[Number(piste.dataset.rang) || 0]);
    });
    pied.appendChild(val);
    cible.appendChild(pied);
    return cible;
  }

  // Une ligne d'écart, en français : ce qui change, pas un nom de colonne.
  // Les écarts de STRUCTURE (§6.2) parlent de la séance entière — ils n'ont pas
  // de nom d'exercice à porter, et en inventer un serait faux.
  function libelleEcart(e) {
    if (e.type === 'repos') {
      return e.nom + ' — repos ' + (e.avant ? mmss(e.avant) : '—') +
        ' → ' + (e.apres ? mmss(e.apres) : '—');
    }
    if (e.type === 'note') return e.nom + (e.apres ? ' — note' : ' — note retirée');
    if (e.type === 'ajoute') return e.nom + ' — ajouté';
    if (e.type === 'retire') return e.nom + ' — retiré';
    if (e.type === 'ordre') return 'L’ordre des exercices a changé';
    if (e.type === 'chauffe') return e.nom + ' — sans chauffe';
    if (e.type === 'groupement') return 'Le groupement en superset a changé';
    return e.nom || '';
  }

  // ══ ORGANISER SES ROUTINES (ECRAN-SAISIE §7 duodecies.3, §7 quindecies.4) ══
  //
  // ⚠️ CES FEUILLES NE DÉCIDENT RIEN. La structure vient de
  // `THRoutines.routineDepuisSeance`, les écarts de `THSeance.ecartsRoutine`,
  // le nom de `THRoutines.nomLibre` : ici, on ne pose que des mots sur ce qu'on
  // reçoit. Les repos sont des valeurs par défaut et leur origine se dit.

  function pluriel(n, mot) { return grand(n) + ' ' + mot + (n > 1 ? 's' : ''); }

  // L'origine d'un repos, en français : « par défaut », ou la routine d'où il
  // vient. Dans un superset, le repos est porté par le dernier exercice : les
  // autres n'en disent rien.
  function texteOrigine(o) {
    if (!o || o === R().ORIGINE_SUPERSET) return '';
    if (o === R().ORIGINE_DEFAUT) return 'par défaut';
    if (o === R().ORIGINE_RACCOURCI) return 'raccourci pour tenir ta durée';
    return 'ta routine « ' + o + ' »';
  }

  // Ce qu'annonce une ligne d'aperçu : la structure (chauffes, séries,
  // dégressives — ou la durée d'un cardio), puis le repos et son origine.
  // `series` au vocabulaire de la saisie (`reps`) ou de la cible (`reps_visees`).
  function resumeStructure(series, repos, origine) {
    var ch = 0, deg = 0, rec = 0, travail = [], durees = [];
    (series || []).forEach(function (x) {
      var t = (x && x.type_serie) || 'travail';
      if (t === 'echauffement') { ch++; return; }
      if (t === 'degressive') { deg++; return; }
      if (t === 'recul') { rec++; return; }   // 193-1 — « 1 × 4 · 3 plus légères » : la grosse série, puis ses reculs
      var r = x.reps !== undefined ? x.reps : x.reps_visees;
      travail.push(r === undefined || r === null || r === '' ? null : Number(r));
      var d = x.duree_s !== undefined ? x.duree_s : x.duree_cible_s;
      durees.push(d === undefined || d === null || d === '' ? null : Number(d));
    });
    var parts = [];
    if (ch) parts.push(pluriel(ch, 'chauffe'));
    if (travail.length) {
      var nb = travail.length, memes = function (l) { return l[0] !== null && l.every(function (v) { return v === l[0]; }); };
      // 119 (audit du 16/10/2026, E10) — une durée s'écrit en durée (« 20 s », « 1 min 30 »), jamais « 0 min ».
      // Des reps différentes se disent toutes, dans l'ordre (« 10, 8, 8 reps »).
      if (memes(durees)) parts.push((nb > 1 ? nb + ' \u00d7 ' : '') + M().formatDuree(durees[0]));
      else if (memes(travail)) parts.push(nb + ' \u00d7 ' + travail[0]);
      else parts.push(travail.every(function (r) { return r !== null; }) ? travail.join(', ') + ' reps' : pluriel(nb, 'série'));
    }
    if (rec) parts.push(rec + (rec > 1 ? ' plus légères' : ' plus légère'));
    if (deg) parts.push(pluriel(deg, 'dégressive'));
    if (repos !== null && repos !== undefined) {
      var o = texteOrigine(origine);
      parts.push('repos ' + mmss(repos) + (o ? ' (' + o + ')' : ''));
    }
    return parts.join(' \u00b7 ');
  }

  // L'écart `series` (« Mettre à jour » seulement) : « 4 → 5 séries (dont 1
  // dégressive) », et les chauffes à part quand elles changent.
  function texteChangementSeries(e) {
    var a = e.avant || {}, b = e.apres || {};
    var parts = [];
    if (a.series !== b.series) {
      parts.push(a.series + ' \u2192 ' + pluriel(b.series, 'série') +
        (b.degressives ? ' (dont ' + pluriel(b.degressives, 'dégressive') + ')' : ''));
    }
    if (a.chauffes !== b.chauffes) parts.push(a.chauffes + ' \u2192 ' + pluriel(b.chauffes, 'chauffe'));
    return parts.length ? parts.join(' \u00b7 ') : 'séries modifiées';
  }

  function ligneDApercu(liste, gauche, droite, classe) {
    var r = el('div', 'apercu-ligne' + (classe ? ' ' + classe : ''));
    r.appendChild(el('span', 'apercu-nom', gauche));
    r.appendChild(el('span', 'apercu-texte', droite || ''));
    liste.appendChild(r);
  }

  // « En faire une routine » : une nouvelle, ou mettre à jour une existante.
  function rendreFeuilleEnFaireUneRoutine(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'En faire une routine');
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu choix-en-routine');
    choixMachinePrise(menu, 'Une nouvelle routine', 'À partir de cette séance', vue.surNouvelle);
    if (vue.surMettreAJour) {
      choixMachinePrise(menu, 'Mettre à jour une routine', 'Choisir laquelle, puis voir les changements',
        vue.surMettreAJour);
    }
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // Le champ « Dossier » : un bouton qui ouvre le choix, partout le même.
  function champDossier(dossier, surClic) {
    var d = el('button', 'champ-dossier');
    d.type = 'button';
    d.appendChild(el('span', 'champ-dossier-k', 'Dossier'));
    d.appendChild(el('span', 'champ-dossier-v', (dossier || 'Sans dossier') + ' \u25be'));
    d.addEventListener('click', surClic);
    return d;
  }

  // L'aperçu d'une routine neuve, avant « Créer la routine ». `lignes` :
  // `[{ nom, series, repos, origine }]`, la structure telle qu'elle sera écrite.
  function rendreApercuRoutine(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Nouvelle routine : aperçu'));
    var champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Nom', vue.nom, { max: R().NOM_MAX }, vue.surNom));
    cible.appendChild(champs);
    cible.appendChild(champDossier(vue.dossier, vue.surDossier));
    var liste = el('div', 'apercu-routine');
    (vue.lignes || []).forEach(function (l) {
      ligneDApercu(liste, l.nom, resumeStructure(l.series, l.repos, l.origine));
    });
    cible.appendChild(liste);
    cible.appendChild(el('p', 'feuille-aide',
      'Les reps sont des repères de départ ; les charges, c\u2019est moi qui te les propose à chaque séance.'));
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Créer la routine', { classe: 'principal', surClic: vue.surCreer });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // « À la place de X » ou « En plus » : la question d'une séance copiée et d'une séance du coach. `question` : { titre, texte, choix: [{ libelle, sous, choisi, surChoix }] }.
  function questionDansLaSemaine(question) {
    var q = el('div', 'copie-question');
    q.setAttribute('role', 'radiogroup');
    q.setAttribute('aria-label', 'Dans ta semaine');
    q.appendChild(el('b', null, question.titre || 'Dans ta semaine'));
    q.appendChild(el('p', null, question.texte));
    question.choix.forEach(function (c) {
      var b = el('button', 'copie-choix');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', c.choisi ? 'true' : 'false');
      b.appendChild(el('i'));
      var t = el('span', null, c.libelle);
      if (c.sous) t.appendChild(el('small', null, c.sous));
      b.appendChild(t);
      b.addEventListener('click', c.surChoix);
      q.appendChild(b);
    });
    return q;
  }

  // « COPIER LA SÉANCE » (24/12/2026, maquette `maquette-copier-24-12`) : ses exercices, mes charges, sa place dans ma semaine, puis commencer ou garder.
  // vue = { titre, intro, inconnus, lignes: [{ nom, series, visee, manque, surChanger }], question: { texte, choix: [{ libelle, sous, choisi, surChoix }] } | null,
  //         erreur, surCommencer, surGarder, surAnnuler }
  function rendreApercuDeLaCopie(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'feuille-aide', vue.intro));
    var liste = el('div', 'apercu-routine');
    vue.lignes.forEach(function (l) {
      var r = el('div', 'copie-ligne'), g = el('div', 'copie-g');
      g.appendChild(el('b', null, l.nom));
      // Un exercice absent de MA salle est signalé sous son nom, avec « Changer » : jamais remplacé en silence.
      g.appendChild(el('small', null, l.manque ? 'Pas dans ta salle : ' + l.manque : l.series));
      r.appendChild(g);
      if (l.manque) {
        var ch = el('button', 'discret copie-changer', 'Changer');
        ch.type = 'button';
        ch.setAttribute('aria-label', 'Changer ' + l.nom);
        ch.addEventListener('click', l.surChanger);
        r.appendChild(ch);
      } else if (l.visee) r.appendChild(el('span', 'copie-visee', l.visee));
      liste.appendChild(r);
    });
    cible.appendChild(liste);
    if (vue.inconnus) cible.appendChild(el('p', 'feuille-aide', vue.inconnus));
    if (vue.question) cible.appendChild(questionDansLaSemaine(vue.question));
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Commencer', { classe: 'principal', surClic: vue.surCommencer });
    entreeMenu(menu, 'Garder en routine', { surClic: vue.surGarder });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }
  function boutonCopier(parent, surCopier) {
    if (!surCopier) return;
    var b = el('button', 's-copier', 'Copier la séance');
    b.type = 'button';
    b.addEventListener('click', surCopier);
    parent.appendChild(b);
  }

  // Quelle routine mettre à jour : la bibliothèque, dans son ordre.
  function rendreFeuilleChoixRoutine(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Mettre à jour une routine');
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu');
    (vue.routines || []).forEach(function (r) {
      entreeMenu(menu, r.nom, { surClic: function () { vue.surChoix(r.id); } });
    });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // L'aperçu de « Mettre à jour » : les écarts de `ecartsRoutine` (§6.3),
  // chacun avec ce qu'il change, et les exercices inchangés en une ligne.
  // `ecarts` : ceux de `ecartsRoutine` avec `nom` et, pour un ajout, `series`,
  // `repos`, `origine` ; `inchanges` : leurs noms.
  function rendreFeuilleMajRoutine(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Mettre à jour');
    t.appendChild(el('em', '', '« ' + (vue.nom || '') + ' »'));
    cible.appendChild(t);
    var ecarts = vue.ecarts || [];
    if (!ecarts.length) {
      cible.appendChild(el('p', 'feuille-aide',
        'Cette séance a déjà la structure de cette routine : rien à mettre à jour.'));
      return cible;
    }
    var liste = el('div', 'apercu-routine');
    ecarts.forEach(function (e) {
      if (e.type === 'ajoute') ligneDApercu(liste, '+ ' + e.nom, resumeStructure(e.series, e.repos, e.origine), 'plus');
      // Un tiret (pas le signe moins du formateur : ce n'est pas un nombre).
      else if (e.type === 'retire') ligneDApercu(liste, '\u2013 ' + e.nom, 'retiré', 'moins');
      else if (e.type === 'series') ligneDApercu(liste, e.nom, texteChangementSeries(e));
      else ligneDApercu(liste, libelleEcart(e), '');
    });
    if ((vue.inchanges || []).length) {
      ligneDApercu(liste, vue.inchanges.join(', '), vue.inchanges.length > 1 ? 'inchangés' : 'inchangé');
    }
    cible.appendChild(liste);
    cible.appendChild(el('p', 'feuille-aide',
      'Tes repos et tes notes restent ceux de ta routine. Aucune charge n\u2019est écrite.'));
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Mettre à jour la routine', { classe: 'principal', surClic: vue.surMettreAJour });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // Le dossier d'une routine : « Sans dossier », un dossier existant, ou un
  // nouveau nom. Une étiquette, rien de plus (§7 duodecies.3).
  function rendreFeuilleDossier(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Dossier');
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu');
    var actuel = vue.actuel === undefined ? null : vue.actuel;
    entreeMenu(menu, 'Sans dossier', { classe: actuel === null ? 'sel' : '',
      surClic: function () { vue.surChoix(null); } });
    (vue.dossiers || []).forEach(function (d) {
      entreeMenu(menu, d, { classe: actuel === d ? 'sel' : '', surClic: function () { vue.surChoix(d); } });
    });
    cible.appendChild(menu);
    var saisi = '';
    var champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Nouveau dossier', '',
      { max: R().DOSSIER_MAX, placeholder: 'Programme force, Prise de masse…' }, function (v) { saisi = v; }));
    cible.appendChild(champs);
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var pied = el('div', 'feuille-menu');
    entreeMenu(pied, 'Ranger dans ce nouveau dossier', { surClic: function () { vue.surNouveau(saisi); } });
    entreeMenu(pied, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(pied);
    return cible;
  }

  // 155 — « Renommer le dossier » : le nom prérempli, la phrase de ce qui suit, ou la raison du refus (le bouton
  // reste ÉTEINT). `vue.verdict(texte)` -> { ok, message, phrase } ; le dessin se met à jour SANS se refaire
  // (le champ garde le focus).
  function rendreFeuilleRenommerDossier(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Renommer le dossier'));
    var saisi = vue.nom;
    var champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Nom', vue.nom, { max: R().DOSSIER_MAX }, function (v) { saisi = v; maj(); }));
    cible.appendChild(champs);
    var aide = el('p', 'feuille-aide renommer-aide', '');
    cible.appendChild(aide);
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu');
    var bouton = el('button', 'principal renommer-valider', 'Renommer');
    bouton.type = 'button';
    bouton.addEventListener('click', function () { if (!bouton.disabled) vue.surRenommer(saisi); });
    menu.appendChild(bouton);
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    function maj() {
      var d = vue.verdict(saisi);
      bouton.disabled = !d.ok;
      bouton.classList.toggle('inerte', !d.ok);
      aide.textContent = d.phrase || '';
      err.textContent = d.ok ? '' : d.message;
    }
    maj();
    if (vue.erreur) err.textContent = vue.erreur;
    return cible;
  }

  // Dupliquer : une copie complète, dans le même dossier, sous un nom libre.
  function rendreFeuilleDupliquer(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Dupliquer');
    if (vue.sujet) t.appendChild(el('em', '', vue.sujet));
    cible.appendChild(t);
    cible.appendChild(el('p', 'feuille-aide',
      'Une copie complète, dans le même dossier, que tu modifies sans toucher à l\u2019originale.'));
    var champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Nom', vue.nom, { max: R().NOM_MAX }, vue.surNom));
    cible.appendChild(champs);
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Dupliquer', { classe: 'principal', surClic: vue.surDupliquer });
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // 147 (23/10/2026) — UNE SÉANCE TROP LONGUE : un fait, pas un reproche. Deux phrases au plus (la seconde seulement
  // si « Terminer à <heure> » est proposable), deux choix, et « Revenir à la séance » qui n'écrit rien.
  function rendreFeuilleDuree(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Ta séance dure ' + vue.duree + '.'));
    if (vue.derniere) cible.appendChild(el('p', 'feuille-aide', 'Ta dernière série date de ' + vue.derniere + '.'));
    var b1 = el('button', 'principal', vue.surTerminerA ? 'Terminer à ' + vue.derniere : 'Garder ' + vue.duree);
    b1.type = 'button';
    b1.setAttribute('data-choix', vue.surTerminerA ? 'terminer-a' : 'garder');
    b1.addEventListener('click', vue.surTerminerA || vue.surGarder);
    cible.appendChild(b1);
    if (vue.surTerminerA) {
      var b2 = el('button', 'discret bloc-large', 'Garder ' + vue.duree);
      b2.type = 'button';
      b2.setAttribute('data-choix', 'garder');
      b2.addEventListener('click', vue.surGarder);
      cible.appendChild(b2);
    }
    var b3 = el('button', 'discret bloc-large', 'Revenir à la séance');
    b3.type = 'button';
    b3.setAttribute('data-choix', 'revenir');
    b3.addEventListener('click', vue.surRevenir);
    cible.appendChild(b3);
    return cible;
  }

  // 16/12/2026 — « AUTRE HEURE » (maquette « Fin d'une séance oubliée », écran 2) : l'heure de fin se règle par pas de 5 minutes, entre la
  // dernière série et maintenant ; la durée se met à jour avant d'écrire. Rien d'autre n'est calculé ici : `vue` porte les textes.
  function rendreFeuilleHeureDeFin(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Terminer ' + vue.titre + ' à quelle heure ?'));
    var rang = el('div', 'heure-fin-reglage');
    function pas(texte, libelle, actif, surClic) {
      var b = el('button', 'discret', texte);
      b.type = 'button';
      b.setAttribute('aria-label', libelle);
      b.disabled = !actif;
      b.addEventListener('click', surClic);
      return b;
    }
    rang.appendChild(pas('\u25c2 30', '30 minutes plus tôt', vue.peutMoins30, vue.surMoins30));
    rang.appendChild(pas('\u25c2 5', '5 minutes plus tôt', vue.peutMoins, vue.surMoins));
    rang.appendChild(el('span', 'heure-fin-valeur', vue.heure));
    rang.appendChild(pas('5 \u25b8', '5 minutes plus tard', vue.peutPlus, vue.surPlus));
    rang.appendChild(pas('30 \u25b8', '30 minutes plus tard', vue.peutPlus30, vue.surPlus30));
    cible.appendChild(rang);
    cible.appendChild(el('p', 'feuille-aide', 'La séance aura duré ' + vue.duree + '.'));
    var b1 = el('button', 'principal', 'Terminer à ' + vue.heure);
    b1.type = 'button';
    b1.setAttribute('data-choix', 'terminer-a');
    b1.addEventListener('click', vue.surTerminer);
    cible.appendChild(b1);
    // Pas de « Annuler » ici : le « Fermer » de la feuille (index.html) ferme déjà, comme pour toutes les feuilles.
    return cible;
  }

  // 19/12/2026 — LES PHOTOS DE LA PAGE DE FIN : de petites vignettes sur UNE ligne (la page reste lisible une fois la photo prise)
  // et deux boutons. « Selfie » ouvre la caméra de devant ; « Photo » laisse le choix caméra ou galerie. Facultatives, jamais
  // demandées. `vue.photos` : [{ url, selfie, illisible }] (réduites, sans métadonnées ; sans `url`, en préparation) ; `surPhoto(fichier, selfie)`, `surRetirerPhoto(i)`.
  function rendrePhotosFin(vue) {
    var ligne = el('div', 'photos-fin');
    ligne.setAttribute('aria-label', 'Photos de la séance');
    (vue.photos || []).forEach(function (p, i) {
      var v = el('div', 'photo-fin');
      if (p.url) {
        var img = el('img');
        img.src = p.url;
        img.alt = p.selfie ? 'Selfie de séance' : 'Photo de séance';
        v.appendChild(img);
      } else {
        // PER-2 — choisie, pas encore réduite ; ou illisible, et alors elle se dit.
        v.classList.add('photo-fin-attente');
        v.appendChild(el('span', '', p.illisible ? 'Photo illisible' : 'Je prépare la photo'));
      }
      var x = el('button', 'photo-fin-x', '\u00d7');
      x.type = 'button';
      x.setAttribute('aria-label', 'Retirer cette photo');
      x.addEventListener('click', function () { vue.surRetirerPhoto(i); });
      v.appendChild(x);
      ligne.appendChild(v);
    });
    if ((vue.photos || []).length < vue.photosMax) {
      [['Selfie', true], ['Photo', false]].forEach(function (b) {
        var lab = el('label', 'photo-fin-ajout', '\uff0b ' + b[0]);
        var inp = el('input');
        inp.type = 'file';
        inp.accept = 'image/*';
        if (b[1]) inp.setAttribute('capture', 'user');   // le selfie est PRIS, pas choisi dans la galerie
        inp.hidden = true;
        inp.addEventListener('change', function () {
          var f = inp.files && inp.files[0];
          inp.value = '';
          if (f) vue.surPhoto(f, b[1]);
        });
        lab.appendChild(inp);
        ligne.appendChild(lab);
      });
    }
    if (vue.video && vue.video.etape === 'vide') {
      var labV = el('label', 'photo-fin-ajout', '\uff0b Vidéo');
      var inpV = el('input');
      inpV.type = 'file';
      inpV.accept = 'video/*';
      inpV.hidden = true;
      inpV.addEventListener('change', function () {
        var f = inpV.files && inpV.files[0];
        inpV.value = '';
        if (f) vue.video.surChoisir(f);
      });
      labV.appendChild(inpV);
      ligne.appendChild(labV);
    }
    return ligne;
  }

  function boutonFeuille(texte, classe, sur) {
    var b = el('button', 's-btn ' + classe, texte);
    b.type = 'button';
    b.addEventListener('click', sur);
    return b;
  }
  // « Supprimer » qui demande un second toucher : le fichier est effacé du stockage, rien ne le remet. `sur` rend `false` en cas d'échec.
  function armerSuppression(b, sur) {
    b.addEventListener('click', async function () {
      if (confirmerAuSecondToucher(b, 'Toucher encore pour supprimer')) return;
      b.disabled = true;
      if ((await sur()) === false) { b.disabled = false; b.removeAttribute('data-arme'); b.textContent = 'Pas supprimée, réessaie'; }
    });
    return b;
  }
  function lecteurVideo(url, nom) {
    var v = el('video');
    v.muted = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');   // iPhone : rester dans la page au lieu de passer en plein écran
    v.setAttribute('aria-label', nom);
    v.src = url;
    return v;
  }
  function lignesDeVideos(cible, videos) {
    (videos || []).forEach(function (l) {
      var r = el('div', 'video-ligne');
      r.appendChild(el('span', null, l.texte));
      r.appendChild(armerSuppression(boutonFeuille('Supprimer', 's-b3', function () {}), l.surSupprimer));
      cible.appendChild(r);
    });
  }

  // 23/12/2026 — LA VIDÉO DE LA PAGE DE FIN, sous les photos : l'extrait (deux curseurs), la réduction sur le téléphone, puis une ligne.
  // `vue` vient de `vueVideoFin` (app.js). Rien n'est lu tout seul : l'image suit le curseur qu'on bouge.
  function rendreVideoFin(vue) {
    var bloc = el('div', 'video-fin');
    bloc.setAttribute('data-etape', vue.etape);
    if (vue.etape === 'erreur') bloc.appendChild(el('p', 'feuille-aide s-erreur', vue.message));
    if (vue.etape === 'plafond') {
      bloc.appendChild(el('p', 'feuille-aide', vue.plafond));
      lignesDeVideos(bloc, vue.videos);
    }
    if (vue.etape === 'prete') {
      var r = el('div', 'video-ligne');
      r.appendChild(lecteurVideo(vue.url + '#t=0.1', 'Aperçu de ma vidéo'));
      r.appendChild(el('span', null, vue.resume));
      r.appendChild(boutonFeuille('Retirer', 's-b3', vue.surRetirer));
      bloc.appendChild(r);
      return bloc;
    }
    if (vue.etape === 'prepare') {
      bloc.appendChild(el('p', 'feuille-aide', 'Je la réduis sur ton téléphone. Garde l’app ouverte.'));
      var jauge = el('progress');
      jauge.max = 100;
      jauge.value = vue.avance || 0;
      jauge.setAttribute('aria-label', 'Réduction de la vidéo');
      vue.lierAvance(function (n) { jauge.value = n; });
      bloc.appendChild(jauge);
      bloc.appendChild(boutonFeuille('Annuler', 's-b3', vue.surAnnuler));
      return bloc;
    }
    if (vue.etape === 'choix') {
      var film = lecteurVideo(vue.url, 'Ma vidéo, à la position du curseur');
      film.preload = 'auto';
      film.addEventListener('loadedmetadata', function () { if (vue.duree) film.currentTime = vue.debut; else vue.surDuree(film.duration); });
      film.addEventListener('error', vue.surIllisible);
      bloc.appendChild(film);
      if (vue.duree) {
        var phrase = el('p', 'feuille-aide', vue.phraseExtrait());
        var curseurs = {};
        [['debut', 'Début'], ['fin', 'Fin']].forEach(function (c) {
          var lab = el('label', 'video-curseur', c[1]);
          var inp = curseurs[c[0]] = el('input');
          inp.type = 'range'; inp.min = 0; inp.max = vue.duree; inp.step = 0.1; inp.value = vue[c[0]];
          inp.addEventListener('input', function () {
            var e = vue.surExtrait(Number(curseurs.debut.value), Number(curseurs.fin.value), c[0]);
            curseurs.debut.value = e.debut; curseurs.fin.value = e.fin;
            film.currentTime = e[c[0]];
            phrase.textContent = vue.phraseExtrait();
          });
          lab.appendChild(inp);
          bloc.appendChild(lab);
        });
        bloc.appendChild(phrase);
        bloc.appendChild(el('p', 'feuille-aide', vue.max + ' secondes au plus, sans le son. Tes abonnés pourront la voir dans le fil.'));
        bloc.appendChild(boutonFeuille('Garder cet extrait', 's-b2', vue.surGarder));
      }
    }
    bloc.appendChild(boutonFeuille('Retirer la vidéo', 's-b3', vue.surRetirer));
    return bloc;
  }

  // La vidéo d'une séance, ouverte depuis le fil : en grand, sans le son. `vue` : { titre, url, message, surFermer, surSignaler, surSupprimer }.
  function rendreFeuilleVideo(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    if (vue.url) {
      var v = lecteurVideo(vue.url, vue.titre);
      v.className = 'video-grande';
      v.controls = true;
      v.autoplay = true;   // la personne vient de toucher « Vidéo » : c'est elle qui la lance
      v.addEventListener('error', vue.surIllisible);
      cible.appendChild(v);
    } else cible.appendChild(el('p', 'feuille-aide', vue.message));
    if (vue.surSignaler) cible.appendChild(boutonFeuille('Signaler', 's-b3', vue.surSignaler));
    if (vue.surSupprimer) cible.appendChild(armerSuppression(boutonFeuille('Supprimer', 's-b3', function () {}), vue.surSupprimer));
    return cible;
  }
  // « Tes vidéos », « Tes photos et vidéos » : ce qui est en ligne, chacune avec son « Supprimer ».
  function rendreFeuilleMesMedias(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'feuille-aide', vue.aide));
    lignesDeVideos(cible, vue.videos);
    return cible;
  }

  // 23/12/2026 (revue des écrans, L22) — le bouton qui ramène à une série remplie et pas validée dit ce qu'il fait : il la MONTRE. Un seul mot
  // pour les trois feuilles (la fin, la séance vide, la question avant de terminer).
  function libelleVoirRemplies(n) { return n > 1 ? 'Voir les séries' : 'Voir la série'; }
  function rendreFeuilleFin(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Terminer la séance');
    // `travail`, pas `validees` — même règle que le bandeau (chantier 39, C1).
    var nF = vue.compte.travail;
    // 119 (audit du 16/10/2026, E12) — UNE SÉANCE DE CARDIO SEUL dit ce qui part : « 1 série enregistrée · 20 min ·
    // 3,2 km », jamais « 0 série de travail enregistrée ».
    var hm = vue.compte.horsMusculation;
    if (!nF && hm && hm.series) {
      var quoi = [M().formatDistance(hm.distance_m), M().formatDuree(hm.duree_s)].filter(Boolean);  // 131b
      t.appendChild(el('em', '', [hm.series + ' série' + (hm.series > 1 ? 's' : '') + ' enregistrée' +
        (hm.series > 1 ? 's' : '')].concat(quoi).join(' \u00b7 ')));
    } else if (!vue.pointDeDepart) {   // la 1re séance (30/12/2026) : la tuile « séries » le dit déjà, une ligne de moins
      t.appendChild(el('em', '', nF + ' série' + (nF > 1 ? 's' : '') +
        ' de travail enregistrée' + (nF > 1 ? 's' : '')));
    }
    // 137 (audit du 16/10, E12 ; ECRAN-SAISIE §7 septies.4) — UNE SÉANCE SANS SÉRIE VALIDÉE NE SE TERMINE PAS : elle
    // s'abandonne. « Vide » est décidé par l'appelant (la règle de l'abandon) ; ici on le dit, sans titre, salle,
    // note, question de routine ni case facultative. Rien n'est perdu : l'abandon est immédiat.
    if (vue.vide) {
      var tv = el('div', 'feuille-t', 'Terminer la séance');
      cible.appendChild(tv);
      cible.appendChild(el('p', 'feuille-aide', 'Aucune série validée : rien à enregistrer.'));
      var nR = vue.remplies || 0;
      if (nR) {
        cible.appendChild(el('p', 'feuille-aide', nR > 1
          ? nR + ' séries remplies ne sont pas validées.'
          : '1 série remplie n\u2019est pas validée.'));
        var bv = el('button', 'principal', libelleVoirRemplies(nR));
        bv.type = 'button';
        bv.addEventListener('click', vue.surValider);
        cible.appendChild(bv);
        var av = el('button', 'discret bloc-large danger', 'Abandonner');
        av.type = 'button';
        av.addEventListener('click', vue.surAbandonner);
        cible.appendChild(av);
      } else {
        // M04 (23/12/2026) — le geste jaune est celui qui avance ; abandonner reste possible, en retrait.
        var co = el('button', 'principal refus-feuille', 'Continuer la séance');
        co.type = 'button';
        co.addEventListener('click', vue.surContinuer);
        cible.appendChild(co);
        var ab = el('button', 'discret bloc-large danger', 'Abandonner');
        ab.type = 'button';
        ab.addEventListener('click', vue.surAbandonner);
        cible.appendChild(ab);
      }
      return cible;
    }
    cible.appendChild(t);
    // Carnet (10/12/2026, relevé D7, maquette PR B validée) — UNE SÉRIE REMPLIE PAS VALIDÉE SE DIT EN PREMIER, dans la feuille, avant
    // le récap : « Voir la série » (la feuille se ferme, la ligne vient en vue) ou « Ne pas la garder » (TERMINER ne redemande plus).
    // Avant, elle n'arrivait qu'après TERMINER, dans une seconde feuille.
    if (vue.remplies && typeof vue.surIgnorerRemplies === 'function') {
      var fr = el('div', 'fin-remplies');
      fr.appendChild(el('strong', '', vue.remplies > 1
        ? vue.remplies + ' séries remplies ne sont pas validées.'
        : '1 série remplie n\u2019est pas validée.'));
      if (vue.rempliesOu) fr.appendChild(el('p', 'feuille-aide', vue.rempliesOu));
      var frb = el('div', 'fin-remplies-boutons');
      var fv = el('button', 'discret', libelleVoirRemplies(vue.remplies));
      fv.type = 'button';
      fv.addEventListener('click', vue.surValider);
      var fi = el('button', 'discret', vue.remplies > 1 ? 'Ne pas les garder' : 'Ne pas la garder');
      fi.type = 'button';
      fi.addEventListener('click', vue.surIgnorerRemplies);
      frb.appendChild(fv); frb.appendChild(fi);
      fr.appendChild(frb);
      cible.appendChild(fr);
    }

    // 25/11/2026 (lot 3, changement 1) — LE RÉCAP COURT, AVANT « TERMINER » : les quatre chiffres, les records, ce que le coach avait
    // visé (la phrase et les paris ratés), « Détail » replié. Le même corps que le récap d'après (`recapCorps`), lu sur
    // `faits.recapDeLaSeance` : aucun calcul ici. Absent (`vue.recap` nul) : la feuille est celle d'avant.
    if (vue.recap) recapCorps(cible, { recap: vue.recap, jeu: vue.jeu, sobre: vue.sobre, pointDeDepart: vue.pointDeDepart, pasFaits: vue.pasFaits }, { accord: false });

    // 27/12/2026 — LES QUESTIONS SUR LA SUITE, SOUS LE RÉCAP, avant ce qu'on écrit : tout en bas, elles tombaient sous le pli. La version à garder passe d'abord ;
    // l'écart à la routine prend sa place quand elle n'est pas là, et reste sous les champs sinon : deux blocs n'enterrent pas le titre.
    // 26/12/2026 — « Où garder cette version ? » : deux ou trois réponses empilées, « Juste aujourd'hui » choisie au départ (rien n'est écrit). Tout vient du plan.
    // Une à la fois (`finsDeMarcheMontrees`) : la suivante arrive sous une réponse touchée.
    (vue.finsMarche || []).forEach(function (f) {
      var qm = el('div', 'question-routine question-marche');
      qm.appendChild(el('p', 'question-t', f.titre));
      qm.appendChild(el('p', 'question-n', f.note));
      var choixM = el('div', 'choix-pile');
      f.choix.forEach(function (c) {
        var bm = el('button', f.choisi === c.cle ? 'sel' : '', c.texte);
        bm.type = 'button';
        if (c.conseil) bm.appendChild(el('em', null, c.conseil));
        bm.setAttribute('aria-pressed', f.choisi === c.cle ? 'true' : 'false');
        bm.addEventListener('click', function () { f.surChoix(c.cle); });
        choixM.appendChild(bm);
      });
      qm.appendChild(choixM);
      cible.appendChild(qm);
    });

    // ⚠️ UNE SEULE QUESTION, ET SEULEMENT S'IL Y A UN ÉCART (§6.2).
    //
    // « Une séance conforme n'ouvre aucune question, sinon la question devient
    // un bruit qu'on tape sans lire. » Le défaut par défaut est de NE PAS
    // toucher la routine : c'est le geste qui a le moins de conséquences, et il
    // est réversible d'un aller dans l'éditeur.
    var questionDEcart = function () {
      if (!vue.ecarts || !vue.ecarts.length) return;
      var q = el('div', 'question-routine');
      q.appendChild(el('p', 'question-t',
        'Tu as fait autrement que «\u00a0' + vue.routine + '\u00a0»\u00a0:'));
      var liste = el('ul', 'ecarts');
      vue.ecarts.forEach(function (e) { liste.appendChild(el('li', null, libelleEcart(e))); });
      q.appendChild(liste);

      var choix = el('div', 'choix-routine');
      [[false, 'Garder ma routine'], [true, 'Modifier ma routine']].forEach(function (c) {
        var b = el('button', !!vue.majRoutine === c[0] ? 'sel' : '', c[1]);
        b.type = 'button';
        b.setAttribute('aria-pressed', !!vue.majRoutine === c[0] ? 'true' : 'false');
        b.addEventListener('click', function () { vue.surMajRoutine(c[0]); });
        choix.appendChild(b);
      });
      q.appendChild(choix);
      cible.appendChild(q);
    };
    var enTete = !(vue.finsMarche || []).length;
    if (enTete) questionDEcart();

    // ECRAN §7 septies.4 (prompt 131, maquette mesures-cardio écran 6) — UNE donnée facultative restée vide : sa
    // phrase, la série, la case. Rien d'obligatoire : laissée vide, « Terminer » ne demande rien de plus.
    if (vue.manque) {
      var mq = el('div', 'manque-fin');
      mq.appendChild(el('p', 'manque-fin-t', vue.manque.phrase));
      var rang = el('div', 'manque-fin-l');
      rang.appendChild(el('span', 'manque-fin-s', vue.manque.serie));
      var caseFin = champSerie('rp-serie num', vue.manque.valeur, null, vue.manque.unite, vue.manque.surSaisie,
        { nom: M().motDeChamp(M().champDeMesure(vue.manque.champ)) + ', ' + vue.manque.serie, max: vue.manque.max, garde: true });
      caseFin.setAttribute('data-champ', vue.manque.champ);
      rang.appendChild(caseFin);
      mq.appendChild(rang);
      cible.appendChild(mq);
    }

    // 71 (ECRAN-SAISIE §7 septies.4 bis) — LA FEUILLE DÉCLARE, LE RÉCAP CONSTATE. Les records du jour et le
    // bloc « Le jeu » ont quitté cette feuille : ils passent au récap (`rendreRecap`), juste après « Terminer ».

    // §7 septies.4 — trois champs déclarés, pas déduits. La salle surtout :
    // elle se déclare, on ne la devine ni du réseau ni d'une position.
    //
    // 25/11/2026 (lot 3, changement 3) — UNE LIGNE, pas trois champs vides : « Haut du corps A · Basic-Fit Colmar » et
    // « Modifier ». Rien n'est retiré : les trois champs existent toujours, ouverts par « Modifier ». ⚠️ LA SALLE EST
    // ÉCRITE EN CLAIR sur la ligne, jamais cachée derrière « Modifier » : la salle proposée (celle d'avant) ne part que
    // si la personne termine, et elle se voit avant.
    // 19/12/2026 (Aurélien) — « TERMINER LA SÉANCE » EST UNE PAGE : tout se voit d'un coup, sans « Modifier ». Dans l'ordre qu'il
    // a dit : titre, légende (juste dessous, visible de tes abonnés), photos, salle, note (privée pour toujours). La salle reste
    // écrite en clair ; la note ne sort jamais : la légende est un champ à part pour qu'aucune note ne puisse fuiter.
    var champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Titre', vue.titre,
      { max: vue.titreMax, garde: true, placeholder: 'Séance' }, vue.surTitre));
    champs.appendChild(champTexte('Légende \u00b7 visible de tes abonnés', vue.legende,
      { lignes: 2, garde: true, max: vue.legendeMax, placeholder: 'Un mot sur la séance' }, vue.surLegende));
    champs.appendChild(rendrePhotosFin(vue));
    if (vue.video && vue.video.etape !== 'vide') champs.appendChild(rendreVideoFin(vue.video));
    if (vue.choixDeSalle) rendreSalleFin(champs, vue.choixDeSalle);
    champs.appendChild(champTexte('Note \u00b7 privée, toi seul', vue.note,
      { lignes: 3, garde: true, placeholder: 'Comment ça s’est passé ?' }, vue.surNoteSeance));
    cible.appendChild(champs);

    if (!enTete) questionDEcart();

    // « Terminer » est COLLÉ AU BAS de l'écran de fin (l'écran défile, le geste reste sous le pouce).
    var pied = el('div', 'fin-pied');
    var b = el('button', 'principal', 'Enregistrer la séance');
    b.type = 'button';
    b.addEventListener('click', vue.surTerminer);
    pied.appendChild(b);
    cible.appendChild(pied);

    // Abandonner SUPPRIME la séance — et le dit, parce que c'est irréversible.
    var a = el('button', 'discret bloc-large danger', 'Abandonner et tout effacer');
    a.type = 'button';
    a.addEventListener('click', vue.surAbandonner);
    cible.appendChild(a);
  }

  // ══ LA SALLE (24/12/2026, l'annuaire des salles, maquette validée) ══ Ces rendus lisent ce que l'app leur passe (`THSalles`), rien ne s'y décide.
  // Sur la page de fin : la salle écrite en clair, qui la voit, « Changer » ; puis, une seule à la fois, la question du texte d'avant ou son « Annuler ».
  function rendreSalleFin(champs, s) {
    var env = el('div', 'champ-texte champ-salle');
    env.appendChild(el('span', '', 'Salle' + (!s.texte ? '' : s.seVoit ? ' \u00b7 visible de tes amis mutuels' : ' \u00b7 pour toi seul')));
    var b = el('button', 'salle-ouvrir');
    b.type = 'button';
    b.appendChild(el('b', s.texte ? null : 'salle-vide', s.texte || 'Où t’es-tu entraîné ?'));
    b.appendChild(el('i', null, s.texte ? 'Changer' : 'Choisir'));
    b.addEventListener('click', s.surOuvrir);
    env.appendChild(b);
    champs.appendChild(env);
    if (s.avant) {
      var q = el('div', 'salle-carte');
      q.appendChild(el('p', 'question-t', 'C’est la même salle ?'));
      q.appendChild(el('p', 'salle-petit', 'Tes séances d’avant sont notées « ' + s.avant.texte + ' ».'));
      q.appendChild(boutonFeuille('Oui, c’est la même', 's-b1', s.avant.surOui));
      q.appendChild(boutonFeuille('Non, deux salles différentes', 's-b3', s.avant.surNon));
      champs.appendChild(q);
    }
    if (s.reuni) {
      var r = el('div', 'salle-carte');
      r.appendChild(el('p', 'salle-petit', 'Tes séances d’avant comptent dans cette salle. Ce que tu avais écrit est gardé.'));
      r.appendChild(boutonFeuille('Annuler', 's-b3', s.reuni.surAnnuler));
      champs.appendChild(r);
    }
    // 31/12/2026 (`autre-machine.js`) — la question sur les machines, puis sa réponse, qui se change.
    if (s.machines) {
      var m = el('div', 'salle-carte salle-machines');
      if (s.machines.titre) m.appendChild(el('p', 'question-t', s.machines.titre));
      m.appendChild(el('p', 'salle-petit', s.machines.sous));
      s.machines.gestes.forEach(function (g) { m.appendChild(boutonFeuille(g.texte, g.classe, g.sur)); });
      champs.appendChild(m);
    }
  }
  function enteteDeSalle(cible, titre, surRetour, message) {
    var haut = el('div', 's-comm-haut');
    var retour = el('button', 's-comm-retour', '\u2190');
    retour.type = 'button';
    retour.setAttribute('aria-label', 'Retour');
    retour.addEventListener('click', surRetour);
    haut.appendChild(retour);
    haut.appendChild(el('b', null, titre));
    cible.appendChild(haut);
    if (message) { var m = el('p', 's-gris s-note salle-message', message); m.setAttribute('role', 'status'); cible.appendChild(m); }
  }
  var ICONES_DE_SALLE = {
    lieu: 'M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12zM9.5 9a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0', maison: 'M4 11l8-7 8 7v9H4z',
    position: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v4M12 18v4M2 12h4M18 12h4', plus: 'M12 5v14M5 12h14', note: 'M4 20l4-1L19 8l-3-3L5 16z', vide: 'M6 6l12 12M18 6L6 18'
  };
  function ligneDeSalle(l) {
    var rang = el('div', 'salle-rang');
    var b = el('button', 'salle-ligne');
    b.type = 'button';
    var s = svg('svg', null, { viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    s.appendChild(svg('path', null, { d: ICONES_DE_SALLE[l.icone] }));
    b.appendChild(s);
    var t = el('span', 'salle-noms');
    t.appendChild(el('b', null, l.nom));
    t.appendChild(el('small', null, l.sous + (l.etiquette ? ' \u00b7 ' + l.etiquette : '')));
    b.appendChild(t);
    b.addEventListener('click', l.sur);
    rang.appendChild(b);
    if (l.geste) {
      var g = el('button', 'salle-geste', l.geste.texte);
      g.type = 'button';
      g.setAttribute('aria-label', l.geste.texte + ' ' + l.nom);
      g.addEventListener('click', l.geste.sur);
      rang.appendChild(g);
    }
    return rang;
  }
  // « Ta salle » : la recherche garde ce qu'on tape ; seule la liste se refait à chaque lettre (`vue.lister`).
  function rendreChoixDeSalle(cible, vue) {
    enGardantLaSaisie(cible, function () {
      vider(cible);
      enteteDeSalle(cible, 'Ma salle', vue.surRetour, vue.message);
      var q = el('input', 'salle-recherche');
      q.type = 'search';
      q.id = 'salle-recherche';
      q.placeholder = 'Nom de la salle ou ville';
      q.setAttribute('aria-label', 'Nom de la salle ou ville');
      q.autocomplete = 'off';
      q.value = vue.q || '';
      cible.appendChild(q);
      var liste = el('div', 'salle-liste');
      cible.appendChild(liste);
      var dessiner = function () {
        vider(liste);
        vue.lister(q.value).forEach(function (g) {
          if (g.titre) liste.appendChild(el('p', 'salle-titre', g.titre));
          g.lignes.forEach(function (l) { liste.appendChild(ligneDeSalle(l)); });
          if (g.note) liste.appendChild(el('p', 's-gris s-note', g.note));
        });
      };
      q.addEventListener('input', dessiner);
      dessiner();
      cible.appendChild(el('p', 's-gris s-note salle-source', 'Liste\u00a0: recensement des équipements sportifs, ministère des Sports' + (vue.maj ? ' (' + vue.maj + ')' : '') + '.'));
    });
  }
  function rendreAjoutDeSalle(cible, vue) {
    enGardantLaSaisie(cible, function () {
      vider(cible);
      enteteDeSalle(cible, 'Ajouter une salle', vue.surRetour);
      [['nom', 'Nom'], ['ville', 'Ville']].forEach(function (c) {
        var ch = champTexte(c[1], vue[c[0]], { max: vue.max, garde: true }, function (v) { vue.surSaisie(c[0], v); });
        ch.querySelector('input').id = 'salle-' + c[0];
        cible.appendChild(ch);
      });
      cible.appendChild(el('p', 'salle-petit', 'Les autres la verront tout de suite, avec « à confirmer ». Une salle chez quelqu’un ne s’ajoute pas ici\u00a0: prends « Chez moi ».'));
      if (vue.message) { var m = el('p', 'salle-petit salle-refus', vue.message); m.setAttribute('role', 'alert'); cible.appendChild(m); }
      var b = boutonFeuille(vue.enCours ? 'J’ajoute…' : 'Ajouter', 's-b1 salle-ajouter', vue.surAjouter);
      b.disabled = vue.enCours;
      cible.appendChild(b);
    });
  }
  function rendreSignalerSalle(cible, vue) {
    vider(cible);
    enteteDeSalle(cible, 'Signaler cette salle', vue.surRetour, vue.message);
    cible.appendChild(el('p', 'salle-petit', vue.nom));
    vue.motifs.forEach(function (m) { cible.appendChild(boutonFeuille(m.texte, 's-b3 salle-motif', m.sur)); });
  }

  // ══ LE RÉCAP DE FIN DE SÉANCE (71, ECRAN-SAISIE §7 septies.4 bis, maquette v3) ══
  //
  // Dans l'ordre de L1 : l'en-tête, quatre chiffres, la comparaison, les séries par muscle, les records (or),
  // ce que le coach avait visé (ambre), le jeu (le bloc 64B tel quel), la note, « Fermer » et « Voir la
  // séance ». ⚠️ UN BLOC SANS MATIÈRE N'APPARAÎT PAS : pas de « 0 record », pas de bloc vide. Un « bravo » à deux moments seulement (`faits.bravoDeLaSeance`).
  // Ce rendu ne calcule rien : `vue.recap` vient de `faits.recapDeLaSeance`.
  function rendreRecap(cible, vue) {
    if (!cible) return;
    vider(cible);
    var r = vue.recap || {};
    cible.appendChild(el('h2', 'recap-titre', r.titre || 'Séance'));
    cible.appendChild(el('div', 'recap-quand', M().plageDeSeance(r.debut, r.fin)));

    recapCorps(cible, vue, { accord: true });

    var f = el('button', 'principal recap-bouton recap-fermer', 'Fermer');
    f.type = 'button';
    f.addEventListener('click', vue.surFermer);
    cible.appendChild(f);
    var v = el('button', 'discret recap-bouton recap-voir', 'Voir la séance');
    v.type = 'button';
    v.addEventListener('click', vue.surVoir);
    cible.appendChild(v);
    // 19/11/2026 (relevé ergonomie n°4) — UN SEUL « Partager » : secondaire (jamais l'ambre), qui déplie ses choix (le résumé en texte, l'image de
    // la séance, l'image d'un record). Avant : un bouton par record, un « Partager » et un « Partager la séance en image » (N + 2 boutons).
    // L'app dit ce qui est parti (« Copié », « Image enregistrée ») ; aucun lien externe.
    var choix = [];
    if (vue.surPartager) choix.push({ libelle: 'Résumé en texte', surClic: vue.surPartager, texte: true });
    if (vue.surPartagerSeance) choix.push({ libelle: 'Image de la séance', surClic: vue.surPartagerSeance });
    if (vue.surPartagerRecord) (r.records || []).forEach(function (x, i) {
      choix.push({ libelle: 'Image du record : ' + x.nom, surClic: function () { return vue.surPartagerRecord(i); } });
    });
    if (choix.length) {
      var liste = el('div', 'recap-partage-liste');
      liste.hidden = true;
      var pa = el('button', 'discret recap-bouton recap-partager', 'Partager');
      pa.type = 'button';
      pa.setAttribute('aria-expanded', 'false');
      pa.addEventListener('click', function () {
        liste.hidden = !liste.hidden;
        pa.setAttribute('aria-expanded', liste.hidden ? 'false' : 'true');
      });
      choix.forEach(function (c) {
        var b = el('button', 'discret recap-partage-choix', c.libelle);
        b.type = 'button';
        if (c.texte) b.addEventListener('click', function () {
          if (b.disabled) return;
          b.disabled = true;
          Promise.resolve(c.surClic()).then(function (res) { if (res === 'copie') b.textContent = 'Copié'; }, function () {}).then(function () { b.disabled = false; });
        });
        else brancherLePartage(b, c.libelle, c.surClic);
        liste.appendChild(b);
      });
      cible.appendChild(pa);
      cible.appendChild(liste);
    }
    return cible;
  }

  // 25/11/2026 (lot 3, changements 1 et 2) — LE CORPS DU RÉCAP, un seul dessin pour deux écrans : le récap d'après « Terminer » et
  // l'écran de fin d'avant « Terminer » (`rendreFeuilleFin`). COURT : les quatre chiffres, le cardio, les records (une médaille par
  // ligne, sa phrase), « Point de départ » ou ce que le coach avait visé (sa phrase et les paris RATÉS, avec « · visé N » : ce que le
  // coach doit à la personne). Le reste — la comparaison, les séries par muscle, les paris TENUS, le jeu, la note — est sous
  // « Détail » : un toucher le rend mot pour mot, dans le DOM dès le départ (le texte de « Partager » ne change pas). Un bloc sans
  // matière n'apparaît pas. Ce rendu ne calcule rien : `vue.recap` vient de `faits.recapDeLaSeance`.
  //   o.accord : le bloc « Lire mes notes » et « Dans tes notes » (le récap d'après seulement).
  function recapCorps(cible, vue, o) {
    var r = vue.recap || {};
    var tuiles = el('div', 'recap-tuiles');
    var tuile = function (valeur, libelle) {
      var t = el('div', 'recap-tuile');
      t.appendChild(el('b', null, valeur));
      t.appendChild(el('span', null, libelle));
      tuiles.appendChild(t);
    };
    // La durée en minutes (« 45 min »), en heures au-delà (« 1 h 03 ») — jamais en secondes.
    var dm = r.duree_min;
    tuile(dm === null || dm === undefined ? '—' : M().dureeEnMinutes(dm), 'durée');
    tuile(String(r.series || 0), M().pluriel(r.series, 'série'));
    tuile(r.volume_texte, 'volume');
    var tous = (r.exercices || 0) + (vue.pasFaits || 0);   // avant « Terminer », s'il en reste : « 1 sur 3 »
    tuile(vue.pasFaits ? (r.exercices || 0) + ' sur ' + tous : String(tous), M().pluriel(tous, 'exercice'));
    cible.appendChild(tuiles);
    if (r.non_comptees) {
      cible.appendChild(el('p', 'recap-comp', M().phraseNonComptees(r.non_comptees)));
      // 23/12/2026 (revue des écrans, L23) — la phrase dit « Pèse-toi » : la pesée est à un toucher, et le récap se relit après.
      if (o && o.accord && typeof vue.surPeser === 'function') {
        var peser = el('button', 'discret bloc-large recap-peser', 'Me peser');
        peser.type = 'button';
        peser.addEventListener('click', vue.surPeser);
        cible.appendChild(peser);
      }
    }
    if (r.pesee_loin) cible.appendChild(el('p', 'recap-comp', M().phraseDeLaPesee(r.pesee_loin)));
    if (o && o.accord) placeDuPouls(cible, vue.surPlacePouls);

    // 250 (L9) — « LIRE MES NOTES » : l'accord (une seule fois), puis le bloc « Dans tes notes ». Ce rendu ne calcule rien et n'écrit rien :
    // `vue.accord` et `vue.notes` viennent de `app.js`, les phrases de `notes-ia.js`. Absents, il n'y a RIEN (ni titre, ni bloc vide).
    if (o && o.accord) {
      if (vue.accord) {
        var zoneAccord = el('div', 'recap-accord');
        rendreAccordNotes(zoneAccord, vue.accord);
        cible.appendChild(zoneAccord);
      }
      var zoneNotes = el('div', 'recap-notes');
      zoneNotes.setAttribute('aria-live', 'polite');
      rendreNotesDuRecap(zoneNotes, vue.notes);
      cible.appendChild(zoneNotes);
    }

    var groupe = function (texte, classe, dans) {
      var g = el('div', 'recap-groupe' + (classe ? ' ' + classe : ''));
      g.appendChild(el('i', 'recap-point'));
      g.appendChild(doc.createTextNode(texte));
      (dans || cible).appendChild(g);
      return g;
    };
    // 119 (audit du 16/10/2026, E12) — LE CARDIO ET LES SORTIES : ni séries de travail ni volume, mais faits. Le récap dit
    // ce qui a été fait, exercice par exercice, dans sa mesure (« Tapis de course · 20 min · 3,2 km »).
    if (r.cardio && r.cardio.length) {
      groupe('Cardio');
      r.cardio.forEach(function (x) {
        var ligne = el('div', 'recap-cardio');
        ligne.appendChild(el('span', 'n', x.nom));
        ligne.appendChild(el('span', 'v', x.fait));
        cible.appendChild(ligne);
      });
    }

    // Les records du jour : une ligne par série médaillée, la phrase de la médaille.
    if (r.records && r.records.length) {
      groupe(r.records.length + (r.records.length > 1 ? ' records' : ' record'), 'record');
      r.records.forEach(function (x) {
        var rec = el('div', 'recap-rec');
        var l1 = el('div', 'l1');
        l1.appendChild(pastilleMedaille());
        l1.appendChild(doc.createTextNode(x.nom + ' : ' + x.mesure));
        rec.appendChild(l1);
        rec.appendChild(typesDeMedaille(x.types));
        var p = x.phrase || [];
        if (x.bravo) rec.appendChild(el('div', 'l2 felicite', x.bravo));
        var texte = [p[0], p[1]].filter(Boolean).join(' ');
        if (texte) rec.appendChild(el('div', 'l2', texte));
        cible.appendChild(rec);
      });
    }

    // Ce qui a dépassé la fois d'avant sans être un record de toujours (`faits.mieuxDuJour`) : une phrase, sans médaille, jamais comptée.
    if (r.mieux && r.mieux.length) {
      groupe('Aussi aujourd\u2019hui');
      r.mieux.forEach(function (x) {
        var li = el('div', 'recap-rec recap-mieux');
        li.appendChild(el('div', 'l1', x.nom + ' : ' + x.mesure));
        if (x.bravo) li.appendChild(el('div', 'l2 felicite', x.bravo));
        if (x.phrase.some(Boolean)) li.appendChild(el('div', 'l2', x.phrase.filter(Boolean).join(' ')));
        cible.appendChild(li);
      });
    }

    // 211 — la toute première séance : « Point de départ ». Seul l'écran « Terminer » le donne (`vue.pointDeDepart`) : le récap est un souvenir, « aujourd'hui » n'y serait plus vrai.
    if (vue.pointDeDepart) {
      groupe('Point de départ', 'coach');
      cible.appendChild(el('p', 'recap-voix recap-depart', vue.pointDeDepart));
    }
    // 24/12/2026 — UNE blague, celle d'un succès insolite gagné dans cette séance (`vue.insolite`, posé par l'app) : au récap d'après « Terminer » seulement, jamais sur
    // l'écran d'avant ni sur un partage. Un rendu qui échouerait ne coûte que son bloc.
    if (o && o.accord && vue.insolite) {
      try { cible.appendChild(blocInsolite(vue.insolite)); } catch (e) { /* pas de blague */ }
    }
    // « Détail » : la comparaison, les séries par muscle, le jeu, la note. Tels qu'avant, mot pour mot.
    var detail = el('div', 'recap-detail');
    detail.id = 'recap-detail-' + (o && o.accord ? 'recap' : 'fin');
    detail.hidden = true;
    var dit = [];
    if (r.phraseVolume) {
      detail.appendChild(el('p', 'recap-comp', r.phraseVolume));
    }
    // Les séries par muscle : les cinq premiers, puis « N autres » et leur somme. Barres grises.
    var mu = r.muscles || { premiers: [], autres: null };
    if (mu.premiers.length) {
      dit.push('muscles');
      groupe('Séries par muscle', null, detail);
      var lignes = mu.premiers.map(function (m) { return { libelle: m.libelle, series: m.series }; });
      if (mu.autres) lignes.push({ libelle: mu.autres.n + (mu.autres.n > 1 ? ' autres' : ' autre'), series: mu.autres.series });
      var max = 0;
      lignes.forEach(function (l) { if (l.series > max) max = l.series; });
      lignes.forEach(function (l) {
        var ligne = el('div', 'recap-mu');
        ligne.appendChild(el('span', null, l.libelle));
        var barre = el('i');
        barre.style.width = (max ? Math.max(4, Math.round(l.series / max * 100)) : 0) + '%';
        ligne.appendChild(barre);
        ligne.appendChild(el('b', null, nombreFr(l.series)));
        detail.appendChild(ligne);
      });
    }
    // 64B (JEU-V1 §9.4) — le bloc « Le jeu », tel quel. Un rendu qui échouerait ne coûte que son bloc.
    if (vue.jeu) {
      try {
        var bj = blocJeuFin(vue.jeu, vue.sobre);
        if (bj) { dit.push('jeu'); detail.appendChild(bj); }
      } catch (e) { /* pas de bloc */ }
    }
    if (r.note) {
      dit.push('note');
      groupe('Ma note', null, detail);
      detail.appendChild(el('p', 'recap-note', r.note));
    }
    if (!dit.length && r.phraseVolume) dit.push('comparaison');
    if (dit.length) {
      var plus = el('button', 'recap-plus');
      plus.type = 'button';
      plus.setAttribute('aria-expanded', 'false');
      plus.setAttribute('aria-controls', detail.id);
      plus.appendChild(el('span', 'recap-plus-t', 'Détail'));
      plus.appendChild(el('small', 'recap-plus-d', dit.join(' · ') + ' ›'));
      plus.addEventListener('click', function () {
        detail.hidden = !detail.hidden;
        plus.setAttribute('aria-expanded', detail.hidden ? 'false' : 'true');
      });
      cible.appendChild(plus);
      cible.appendChild(detail);
    }
    return cible;
  }

  // social 2 — le bouton de « Partager en image » : l'image se dessine sur l'appareil ; une feuille de partage ou un téléchargement.
  // Une annulation de la feuille n'est pas une erreur ; le téléchargement se dit.
  function boutonDePartage(libelle, surClic, classe) {
    var b = el('button', classe, libelle);
    b.type = 'button';
    brancherLePartage(b, libelle, surClic);
    return b;
  }
  // Le bouton d'un partage en image : conduit par `annee.js` (`porteurDePartage`), le même que dans les bilans.
  function brancherLePartage(b, libelle, surClic) {
    var porteur = racine.THAnnee.porteurDePartage(b, libelle);
    b.addEventListener('click', function () { porteur.lancer(surClic); });
  }

  // 250 — L'ACCORD « LIRE MES NOTES » (maquette notes-ia v4, écran A) : le même bloc sur le récap et dans la feuille du Profil.
  //   vue = { titre, lignes: [[texte, gras, texte…]], plus, plusTexte, plusOuvert, oui, non, surPlus, surOui, surNon }
  // Deux boutons de MÊME poids (`nia-btn`), rien de présélectionné.
  function rendreAccordNotes(cible, vue) {
    var b = el('div', 'nia-accord');
    b.appendChild(el('p', 'nia-titre', vue.titre));
    var ul = el('ul', 'nia-liste');
    (vue.lignes || []).forEach(function (parts) {
      var li = el('li');
      parts.forEach(function (t, i) { li.appendChild(i % 2 ? el('b', null, t) : doc.createTextNode(t)); });
      ul.appendChild(li);
    });
    b.appendChild(ul);
    var plus = el('button', 'nia-lien', vue.plus);
    plus.type = 'button';
    plus.setAttribute('aria-expanded', vue.plusOuvert ? 'true' : 'false');
    var texte = el('p', 'nia-plus', vue.plusTexte);
    texte.hidden = !vue.plusOuvert;
    plus.addEventListener('click', function () {
      texte.hidden = !texte.hidden;
      plus.setAttribute('aria-expanded', texte.hidden ? 'false' : 'true');
      if (vue.surPlus) vue.surPlus(!texte.hidden);
    });
    b.appendChild(plus);
    b.appendChild(texte);
    var deux = el('div', 'nia-btns');
    var oui = el('button', 'nia-btn', vue.oui);
    oui.type = 'button';
    oui.addEventListener('click', vue.surOui);
    var non = el('button', 'nia-btn', vue.non);
    non.type = 'button';
    non.addEventListener('click', vue.surNon);
    deux.appendChild(oui);
    deux.appendChild(non);
    b.appendChild(deux);
    cible.appendChild(b);
    return b;
  }

  // 250 — LE BLOC « DANS TES NOTES » : une ligne par proposition (ses mots d'abord, la proposition dessous, ✓ et ✕ ronds de 44 px, rien de
  // présélectionné), même liseré pour toutes. `vue` = { titre, lignes: [{ cle, cite, propose, accepter, refuser, fait, etat, annuler,
  // surOui, surNon, surAnnuler }] } ; absent ou sans ligne : rien du tout. Redessiné seul par `app.js` après un geste.
  function rendreNotesDuRecap(cible, vue) {
    if (!cible) return;
    vider(cible);
    var lignes = vue && vue.lignes ? vue.lignes : [];
    if (!lignes.length) { cible.hidden = true; return cible; }
    cible.hidden = false;
    cible.appendChild(el('div', 'nia-bloc-titre', vue.titre));
    lignes.forEach(function (l) {
      var n = el('div', 'nia-ligne');
      n.dataset.cle = l.cle;
      if (l.etat === 'fait') {
        n.appendChild(el('span', 'nia-fait', l.fait));
        var an = el('button', 'nia-annuler', l.annuler);
        an.type = 'button';
        an.addEventListener('click', l.surAnnuler);
        n.appendChild(an);
      } else {
        var t = el('div', 'nia-txt');
        t.appendChild(el('span', 'nia-cite', l.cite));
        t.appendChild(el('span', 'nia-q', l.propose));
        n.appendChild(t);
        var ok = el('button', 'nia-rond nia-ok', '\u2713');
        ok.type = 'button';
        ok.setAttribute('aria-label', l.accepter);
        ok.addEventListener('click', l.surOui);
        var no = el('button', 'nia-rond', '\u2715');
        no.type = 'button';
        no.setAttribute('aria-label', l.refuser);
        no.addEventListener('click', l.surNon);
        n.appendChild(ok);
        n.appendChild(no);
      }
      cible.appendChild(n);
    });
    return cible;
  }

  // 115 (audit du 16/10, E2 ; décision D10) — LE TOAST « SÉRIE SUPPRIMÉE · ANNULER ». Fixe, au-dessus de la barre
  // de repos et du pied (styles.css), le modèle du bandeau « Une nouvelle version est prête » (88) : un fait, un
  // geste. `vue` nulle : il se cache. Le délai et ce qu'« Annuler » remet vivent dans `app.js`.
  function rendreToastAnnuler(cible, vue) {
    if (!cible) return null;
    vider(cible);
    if (!vue) { cible.hidden = true; return cible; }
    cible.appendChild(el('span', 'toast-t', vue.texte));
    var b = el('button', 'toast-b', vue.libelle || 'Annuler');
    b.type = 'button';
    b.addEventListener('click', vue.surAnnuler);
    cible.appendChild(b);
    cible.hidden = false;
    return cible;
  }

  function message(cible, texte, genre) {
    vider(cible);
    cible.appendChild(el('p', genre === 'erreur' ? 'erreur' : 'vide', texte));
  }

  // ── LA PREMIÈRE LECTURE DU COMPTE (23/12/2026, revue des écrans, F07) ─────────────────────────────────
  // `vue` : `{ etat: 'attente' | 'echec', part, panne, surReessayer, surSeanceLibre }`. En attente, chaque page reçue ne bouge que la barre.
  function rendrePremiereLecture(cible, vue) {
    var barre = cible.querySelector('.pl-barre i');
    if (vue.etat !== 'attente' || !barre) {
      vider(cible);
      var dit = el('div', '');
      dit.setAttribute('role', 'status');
      dit.appendChild(el('h2', 'pl-titre', vue.etat === 'attente' ? 'On récupère tes séances…' : 'Tes séances ne sont pas arrivées.'));
      dit.appendChild(el('p', 'pl-phrase', vue.etat === 'attente' ? 'La première fois seulement. Tes chiffres arrivent.'
        : (vue.panne ? 'Le serveur ne répond pas.' : 'Le réseau ne répond pas.') + ' Rien n’est perdu\u00a0: elles sont sur ton compte.'));
      cible.appendChild(dit);
      if (vue.etat === 'attente') {
        var piste = el('div', 'piste pl-barre');
        barre = el('i', '');
        piste.appendChild(barre);
        cible.appendChild(piste);
      } else {
        var bouton = function (classe, texte, geste) {
          var b = el('button', classe, texte);
          b.type = 'button';
          b.addEventListener('click', geste);
          cible.appendChild(b);
        };
        bouton('principal pl-reessayer', 'Réessayer', vue.surReessayer);
        if (vue.surSeanceLibre) bouton('discret bloc-large', 'Séance libre', vue.surSeanceLibre);
      }
      ['', '', ' grand'].forEach(function (g) {
        var place = el('div', 'pl-place' + g);
        place.setAttribute('aria-hidden', 'true');
        cible.appendChild(place);
      });
    }
    if (barre) barre.style.width = Math.max(4, Math.round(100 * (vue.part || 0))) + '%';
    return cible;
  }

  // ── La bibliothèque de routines (chantier 21) ───────────────────────────

  function R() { return racine.THRoutines; }

  // ══ LE BANDEAU DE REPRISE (§7 nonies, §7 octodecies.3) ═══════════════════
  //
  // ⚠️ UN SEUL COMPOSANT POUR DEUX SUJETS. La séance en cours (§7 nonies) et le
  // brouillon de routine (§7 octodecies.3) posent la MÊME question : « il reste
  // quelque chose d'ouvert, veux-tu le reprendre ou en finir ? ». Deux
  // bandeaux, c'était la duplication du §2 undecies avant même de l'avoir
  // écrite — celle du repos a coûté un chantier entier.
  //
  // Ce qui varie est donné par l'appelant : le QUOI (« Routine en cours
  // d'édition »), le sujet (son nom), et le libellé de la seconde action —
  // « Abandonner » pour un brouillon, « Terminer » pour une séance. Le
  // mécanisme, lui, ne varie pas.
  //
  // ⚠️ L'ANCIENNETÉ VIENT DE L'APPELANT, elle ne se calcule pas ici : `rendu.js`
  // ne lit pas l'horloge. `Modele.anciennete` la formate, et se teste sans
  // attendre.
  //
  // ⚠️ RIEN N'EST DESTRUCTIF AU TAP. « Abandonner » ne fait qu'APPELER son
  // gestionnaire ; c'est l'appelant qui demande confirmation. Un bandeau qui
  // efface un brouillon de trois jours au premier tap serait le pire endroit
  // pour un geste irréversible.
  function rendreBandeauReprise(cible, vue) {
    vider(cible);
    if (!vue || !vue.quoi) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var b = el('div', 'bandeau-reprise');

    var t = el('div', 'reprise-t');
    t.appendChild(el('span', 'reprise-quoi', vue.quoi));
    if (vue.sujet) t.appendChild(el('em', 'reprise-sujet', vue.sujet));
    b.appendChild(t);
    if (vue.depuis) b.appendChild(el('div', 'reprise-depuis', vue.depuis));

    var actions = el('div', 'reprise-actions');
    // 60-2a — « Abandonner » est FACULTATIF : le bandeau du questionnaire ne se
    // ferme qu'en le remplissant (QUESTIONNAIRE-COACH-V2 §2), il n'a donc que
    // « Le terminer ». Un bandeau de brouillon, lui, garde les deux boutons.
    if (typeof vue.surQuitter === 'function') {
      var quitter = el('button', 'discret', vue.libelleQuitter || 'Abandonner');
      quitter.type = 'button';
      quitter.addEventListener('click', function () { vue.surQuitter(); });
      actions.appendChild(quitter);
    }
    // 29/12/2026 — sans geste, pas de bouton : l'encart d'un invité sur iPhone n'a rien à faire faire tout de suite.
    if (typeof vue.surReprendre === 'function') {
      var reprendre = el('button', 'principal', vue.libelleReprendre || 'Reprendre');
      reprendre.type = 'button';
      reprendre.addEventListener('click', function () { vue.surReprendre(); });
      actions.appendChild(reprendre);
    }
    if (actions.firstChild) b.appendChild(actions);

    cible.appendChild(b);
    return cible;
  }

  // Plusieurs brouillons de routine : le même bandeau, un par routine.
  function rendreBandeauxReprise(cible, vues) {
    vider(cible);
    cible.hidden = !vues.length;
    vues.forEach(function (v) { cible.appendChild(rendreBandeauReprise(el('div'), v)); });
    return cible;
  }

  // 138 (ECRAN-PROFIL §3.5) — LA FEUILLE « COMMENT FAIRE » : installer TrainBase sur l'écran d'accueil de l'iPhone.
  // Le titre, les trois étapes et la phrase des 7 jours viennent de l'appelant (`Auth.PHRASES_IPHONE`, un seul
  // endroit) ; le « Fermer » est celui de la feuille de l'app (le voile). Le pictogramme Partager est dessiné en
  // SVG (un carré ouvert, une flèche vers le haut), jamais une image.
  // Signaler un compte (13/12/2026) : les motifs, un mot facultatif, « Envoyer » ; puis la phrase et « Bloquer ».
  // vue = { titre, motifs:[{cle,libelle}], choisi, etat:'choix'|'envoi'|'envoye'|'erreur', message, surChoisir(cle), surMot(t),
  //         mot, surEnvoyer(), surBloquer(), texteBloquer, confirmerBloquer, effetBloquer }
  function rendreFeuilleSignalement(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    if (vue.etat === 'envoye') {
      cible.appendChild(el('p', 'feuille-aide', vue.message));
      var b1 = el('button', 's-btn s-b2', vue.texteBloquer); b1.type = 'button'; b1.id = 'signal-bloquer';
      b1.addEventListener('click', function () { if (!confirmerAuSecondToucher(b1, vue.confirmerBloquer, vue.effetBloquer)) vue.surBloquer(); });
      cible.appendChild(b1);
      return cible;
    }
    (vue.motifs || []).forEach(function (m) {
      var l = el('button', 's-btn s-b2 signal-motif' + (vue.choisi === m.cle ? ' choisi' : ''), m.libelle);
      l.type = 'button'; l.setAttribute('data-motif', m.cle); l.setAttribute('aria-pressed', vue.choisi === m.cle ? 'true' : 'false');
      l.addEventListener('click', function () { vue.surChoisir(m.cle); });
      cible.appendChild(l);
    });
    var champ = el('input', 'signal-mot'); champ.type = 'text'; champ.maxLength = 300; champ.id = 'signal-mot';
    champ.placeholder = 'Un mot de plus (facultatif)';
    champ.setAttribute('aria-label', 'Un mot de plus, facultatif');
    champ.value = vue.mot || '';
    champ.addEventListener('input', function () { vue.surMot(champ.value); });
    cible.appendChild(champ);
    if (vue.message) cible.appendChild(el('p', 'feuille-aide s-erreur', vue.message));
    var env = el('button', 's-btn s-b1 s-principal', 'Envoyer'); env.type = 'button'; env.id = 'signal-envoyer';
    env.disabled = !vue.choisi || vue.etat === 'envoi';
    env.addEventListener('click', vue.surEnvoyer);
    cible.appendChild(env);
    return cible;
  }

  // « Écrire à l'équipe » (18/12/2026, maquette validée) : la catégorie, un texte libre, « Envoyer » ; puis « Merci, c'est bien reçu. ».
  // vue = { phrases (THRetours.PHRASES), categories:[{cle,libelle}], choisie, texte, etat:'saisie'|'envoi'|'envoye'|'erreur', message,
  //         surChoisir(cle), surTexte(t), surEnvoyer() }
  function rendreFeuilleRetour(cible, vue) {
    vider(cible);
    var P = vue.phrases;
    cible.appendChild(el('div', 'feuille-t', P.titre));
    if (vue.etat === 'envoye') {
      var m = el('div', 'retour-merci');
      m.appendChild(el('b', '', P.merci));
      m.appendChild(el('span', 'feuille-aide', P.merciSuite));
      cible.appendChild(m);
      return cible;
    }
    cible.appendChild(el('p', 'feuille-aide', P.quoi));
    (vue.categories || []).forEach(function (c) {
      var b = el('button', 's-btn s-b2 signal-motif' + (vue.choisie === c.cle ? ' choisi' : ''), c.libelle);
      b.type = 'button'; b.setAttribute('data-categorie', c.cle); b.setAttribute('aria-pressed', vue.choisie === c.cle ? 'true' : 'false');
      b.addEventListener('click', function () { vue.surChoisir(c.cle); });
      cible.appendChild(b);
    });
    var champ = el('textarea', 'retour-texte'); champ.id = 'retour-texte'; champ.maxLength = vue.longueurMax || 2000;
    champ.placeholder = P.placeholder; champ.value = vue.texte || '';
    champ.setAttribute('aria-label', 'Mon message à l’équipe');
    champ.setAttribute('data-garde', '');   // le brouillon du message reste sur le téléphone (`THRetours`)
    var env = el('button', 's-btn s-b1 s-principal', P.envoyer); env.type = 'button'; env.id = 'retour-envoyer';
    // « Envoyer » suit ce qui est tapé : la feuille n'est pas redessinée à chaque lettre (le clavier se fermerait).
    function majEnvoyer() { env.disabled = !vue.choisie || !champ.value.trim() || vue.etat === 'envoi'; }
    champ.addEventListener('input', function () { vue.surTexte(champ.value); majEnvoyer(); });
    cible.appendChild(champ);
    cible.appendChild(el('p', 'feuille-aide', P.signaler));
    cible.appendChild(el('p', 'feuille-aide', P.joint));
    if (vue.message) cible.appendChild(el('p', 'feuille-aide s-erreur', vue.message));
    majEnvoyer();
    env.addEventListener('click', vue.surEnvoyer);
    cible.appendChild(env);
    return cible;
  }

  function rendreFeuilleInstaller(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    var liste = el('ol', 'installer-etapes');
    (vue.etapes || []).forEach(function (texte, i) {
      var li = el('li', 'installer-etape');
      li.appendChild(el('b', 'installer-n', String(i + 1)));
      var d = el('div', '', texte);
      // Ce que Safari montre à cette étape, dessiné : les deux menus possibles (trois traits, trois points), Partager ; puis l'entrée de la liste.
      var puces = i === 0 ? [[['M4 7h16M4 12h16M4 17h16', 'M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0'], 'Menu'], [['M12 3v12M8 7l4-4 4 4M6 11v9h12v-9'], 'Partager']]
        : i === 1 ? [[['M12 5v14M5 12h14'], 'Sur l’écran d’accueil']] : [];
      if (puces.length) d.appendChild(doc.createElement('br'));
      puces.forEach(function (p) {
        var puce = el('span', 'puce-ios');
        p[0].forEach(function (trait, n) {
          if (n) puce.appendChild(doc.createTextNode('ou'));
          var ico = svg('svg', 'ico-part', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
          ico.appendChild(svg('path', '', { d: trait }));
          puce.appendChild(ico);
        });
        puce.appendChild(doc.createTextNode(p[1]));
        d.appendChild(puce);
      });
      li.appendChild(d);
      liste.appendChild(li);
    });
    cible.appendChild(liste);
    cible.appendChild(el('p', 'feuille-aide aide-sept', vue.sept));
    return cible;
  }

  // 99 (MOTEUR §9.24) — LA SEMAINE QUI DÉRAILLE. La carte lit ce que le coach a décidé (`THDeraille`) : la bande
  // de la semaine, la phrase qui parle du plan, les choix (celui mis en avant en principal) et sa raison en une
  // ligne. Après « la suite se décale », la bande montre la semaine décalée et « Démarrer ». Rien n'est calculé ici.
  // `vue` : `{ bande: [{ jour, routine }], aujourdhui (0-6), titre, phrase?, choix: [{ cle, libelle, avant? }],
  // pourquoi?, surChoix(cle) }` ou `{ bande, aujourdhui, apres: { titre, exercices: [nom], surDemarrer } }`.
  // ══ 131 (ECRAN-SAISIE §3 ter.5, maquette mesures-cardio écran 5) — « CE QUI MANQUE À TES SÉANCES » ══
  //
  // Le rendu ne calcule rien : `vue.groupes` vient du fait (`faits.ceQuiManque`), mis en mots par l'app. Par groupe :
  // l'en-tête (« RANDONNÉE · D+ · 29 SÉANCES »), 2 lignes (ou toutes, ouvert), « Voir les N autres », « Je ne sais
  // plus » ; puis « Enregistrer » et « Plus tard ». Chaque ligne : la séance et la série, et une case (sa borne).
  // `null` : la carte est cachée.
  function rendreCarteManque(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    if (!vue || !vue.groupes || !vue.groupes.length) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var c = el('div', 'carte-manque');
    c.appendChild(el('p', 'manque-titre', 'Ce qui manque à mes séances'));
    c.appendChild(el('p', 'manque-phrase', vue.phrase || ''));
    vue.groupes.forEach(function (g) {
      var bloc = el('div', 'manque-groupe');
      bloc.setAttribute('data-cle', g.cle);
      bloc.appendChild(el('div', 'manque-tete', g.titre));
      g.lignes.forEach(function (l) {
        var r = el('div', 'manque-ligne');
        r.setAttribute('data-serie', l.serieId);
        r.appendChild(el('span', 'manque-quoi', l.texte));
        var caseM = champSerie('rp-serie num', l.valeur, null, l.unite,
          function (v) { vue.surSaisie(l.serieId, l.seanceId, g.champ, v); }, { nom: M().motDeChamp(M().champDeMesure(g.champ)) + ', ' + l.texte, max: l.max });
        caseM.setAttribute('data-champ', g.champ);
        r.appendChild(caseM);
        bloc.appendChild(r);
      });
      var bas = el('div', 'manque-gestes');
      if (g.autres > 0) {
        var voir = el('button', 'discret manque-voir', g.autres > 1 ? 'Voir les ' + g.autres + ' autres' : 'Voir l’autre');
        voir.type = 'button';
        voir.addEventListener('click', function () { vue.surVoir(g.cle); });
        bas.appendChild(voir);
      }
      var non = el('button', 'discret manque-refus', 'Je ne sais plus');
      non.type = 'button';
      non.addEventListener('click', function () { vue.surRefus(g.cle); });
      bas.appendChild(non);
      bloc.appendChild(bas);
      c.appendChild(bloc);
    });
    if (vue.message) c.appendChild(el('p', 'manque-message', vue.message));
    var actions = el('div', 'manque-actions');
    var ok = el('button', 'principal manque-enregistrer', 'Enregistrer');
    ok.type = 'button';
    ok.addEventListener('click', function () { vue.surEnregistrer(); });
    actions.appendChild(ok);
    var tard = el('button', 'discret manque-tard', 'Plus tard');
    tard.type = 'button';
    tard.addEventListener('click', function () { vue.surPlusTard(); });
    actions.appendChild(tard);
    c.appendChild(actions);
    cible.appendChild(c);
    return cible;
  }

  // 23/12/2026 (revue des écrans, M24) — LA BANDE DES SEPT JOURS : les noms se lisent en entier. Sept colonnes tant que chaque nom y tient (« Haut A »,
  // « Bas B ») ; un nom long passe la bande en liste, un jour par ligne, les jours de repos retirés sauf aujourd'hui.
  var MOT_DANS_UN_JOUR = 6, NOM_DANS_UN_JOUR = 14;
  function tientDansUnJour(nom) {
    return nom.length <= NOM_DANS_UN_JOUR && nom.split(/\s+/).every(function (m) { return m.length <= MOT_DANS_UN_JOUR; });
  }

  function rendreCarteSemaine(cible, vue) {
    vider(cible);
    if (!vue) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var c = el('div', 'carte-semaine');
    var enListe = (vue.bande || []).some(function (j) { return j.routine && !tientDansUnJour(j.routine); });
    var bande = el('div', 'semaine-bande' + (enListe ? ' en-liste' : ''));
    (vue.bande || []).forEach(function (j, i) {
      if (enListe && !j.routine && i !== vue.aujourdhui) return;
      var b = el('div', 'semaine-jour' + (i === vue.aujourdhui ? ' aujourdhui' : '') + (j.routine ? '' : ' libre'));
      b.appendChild(el('span', 'semaine-j', j.jour));
      b.appendChild(el('span', 'semaine-r', j.routine || '—'));
      bande.appendChild(b);
    });
    c.appendChild(bande);
    // 266 (§9.24) — les choix de la semaine, lisibles sous la bande (le liseré du coach), « Annuler » tant qu'aucune séance qu'ils portent n'est
    // commencée ; pour une répartition, « Voir ce qui a été ajouté » déplie une ligne par ajout. Le rendu ne calcule rien.
    (vue.faits || []).forEach(function (f) {
      var bloc = el('div', 'semaine-fait-bloc');
      bloc.setAttribute('data-choix-fait', f.cle);
      bloc.appendChild(el('p', 'semaine-fait', f.phrase));
      if (f.choix === 'repartir' && (f.ajouts || []).length) {
        var liste = el('div', 'semaine-fait-liste');
        liste.hidden = true;
        f.ajouts.forEach(function (a) {
          liste.appendChild(el('p', 'semaine-fait-ajout', a.jourNom + '\u00a0: ' + a.nom + ', ' + a.series + ' série' + (a.series >= 2 ? 's' : '')));
        });
        var voir = el('button', 'discret semaine-fait-voir', 'Voir ce qui a été ajouté');
        voir.type = 'button';
        voir.addEventListener('click', function () { liste.hidden = !liste.hidden; });
        bloc.appendChild(voir);
        bloc.appendChild(liste);
      }
      if (f.annulable) {
        var an = el('button', 'discret semaine-fait-annuler', 'Annuler');
        an.type = 'button';
        an.setAttribute('data-annuler', f.cle);
        an.addEventListener('click', function () { f.surAnnuler(); });
        bloc.appendChild(an);
      }
      c.appendChild(bloc);
    });
    if (vue.apres) {
      c.appendChild(el('p', 'semaine-titre', vue.apres.titre));
      (vue.apres.exercices || []).forEach(function (n) { c.appendChild(el('div', 'semaine-exo', n)); });
      var d = el('button', 'principal', 'Démarrer');
      d.type = 'button';
      d.addEventListener('click', function () { vue.apres.surDemarrer(); });
      c.appendChild(d);
      cible.appendChild(c);
      return cible;
    }
    if (!vue.titre) { cible.appendChild(c); return cible; }
    c.appendChild(el('p', 'semaine-titre', vue.titre));
    if (vue.phrase) c.appendChild(el('p', 'semaine-phrase', vue.phrase));
    var actions = el('div', 'semaine-choix');
    (vue.choix || []).forEach(function (x) {
      var b = el('button', x.avant ? 'principal' : 'discret', x.libelle);
      b.type = 'button';
      b.setAttribute('data-choix', x.cle);
      b.addEventListener('click', function () { vue.surChoix(x.cle); });
      actions.appendChild(b);
    });
    c.appendChild(actions);
    if (vue.pourquoi) c.appendChild(el('p', 'semaine-pourquoi', vue.pourquoi));
    cible.appendChild(c);
    return cible;
  }

  // Le rendu reçoit des routines DÉJÀ NORMALISÉES par app.js : { id, nom,
  // archivee_a, exercices[] }. Il ne connaît pas la forme imbriquée que rend
  // PostgREST — un seul endroit traduit, et ce n'est pas ici.
  //
  // L'état vide est le cas NORMAL au premier lancement : les tables sont vides
  // en base. Une phrase qui dit quoi faire, et rien d'autre — pas d'excuse, pas
  // d'illustration, pas de « oups ».
  // Carnet (11/12/2026, relevé D11) — une routine sans série de travail (le cardio, les étirements) ne dit pas « 0 série » : ses
  // exercices et sa durée suffisent.
  // `temps` (facultatif, `tempsDeLaRoutine`) : pendant une décharge, `seriesEnMoins` ôte du compte ce que la séance n'aura pas.
  function seriesDeLApercu(a, temps) {
    var n = Math.max(0, a.nbSeries - ((temps && temps.seriesEnMoins) || 0));
    return n ? ' \u00b7 ' + n + ' série' + (n > 1 ? 's' : '') : '';
  }
  function exercicesDeLApercu(a) { return a.nbExercices + ' exercice' + (a.nbExercices > 1 ? 's' : ''); }
  function resumeDeRoutine(a, temps) {
    return exercicesDeLApercu(a) + seriesDeLApercu(a, temps);
  }
  function rendreListeRoutines(cible, routines, vue) {
    vider(cible);
    var v = vue || {};
    var liste = R().visibles(routines);
    // ⚠️ PENDANT QU'ON RANGE, L'ORDRE VIENT DE L'ÉCRAN, PAS DE `rang` (ch. 46).
    // Rien n'est écrit tant qu'on n'a pas enregistré : re-rendre pendant le mode
    // remettrait la liste dans l'ordre de la BASE et effacerait les
    // déplacements — « annulable tant qu'on n'a pas validé » suppose que ce
    // qu'on voit survive à un rendu.
    if (v.ordre && v.ordre.length) {
      var rang = {};
      v.ordre.forEach(function (id, i) { rang[id] = i; });
      liste = liste.slice().sort(function (a, b) {
        var ra = rang[a.id], rb = rang[b.id];
        if (ra === undefined) return rb === undefined ? 0 : 1;
        if (rb === undefined) return -1;
        return ra - rb;
      });
    }

    if (!liste.length) {
      var vide = el('div', 'vide-routines');
      vide.appendChild(el('p', 'vide', 'Aucune routine pour l\u2019instant.'));
      // 54-1 (relevé 54-0) — la phrase dit le vrai : une routine peut porter
      // une charge de départ, et c'est le COACH (le mot de l'aperçu) qui décide
      // des charges. Et elle montre le chemin le plus utile avec un historique
      // importé : en faire une depuis une séance passée.
      vide.appendChild(el('p', 'vide-aide',
        'Une routine, c\u2019est une liste d\u2019exercices dans un ordre. Je décide des charges à chaque séance.'));
      // Avant la première séance (`depart`), le programme construit passe devant : créer une routine soi-même est le geste le plus difficile.
      var depart = v.depart || { premier: 'creer' };
      var construire = function () {
        if (!depart.surConstruire) return;
        var premier = depart.premier === 'construire';
        var co = el('button', premier ? 'principal' : 'discret bloc-large', 'Construis-moi un programme');
        co.type = 'button';
        co.addEventListener('click', depart.surConstruire);
        vide.appendChild(co);
        if (premier) vide.appendChild(el('p', 'vide-aide', 'Quelques questions, et je te propose des séances toutes prêtes.'));
      };
      if (depart.premier === 'construire') construire();
      if (v.surNouvelle) {
        var b = el('button', depart.premier === 'creer' ? 'principal' : 'discret bloc-large',
          depart.premier === 'creer' ? 'Créer une routine' : 'Créer une routine moi-même');
        b.type = 'button';
        b.addEventListener('click', function () { v.surNouvelle(); });
        vide.appendChild(b);
      }
      if (depart.premier === 'creer') construire();
      // 60-3 (ES §7 quindecies.7) — à côté de la création : retrouver ses séances.
      if (v.surRetrouver) vide.appendChild(ligneRetrouver(v));
      // L'historique des séances, où vit « En faire une routine » (le ⋯ d'une
      // carte, le détail d'une séance).
      if (v.surDepuisSeance) {
        var ds = el('button', 'discret bloc-large depuis-seance', 'En faire une depuis une séance passée');
        ds.type = 'button';
        ds.addEventListener('click', v.surDepuisSeance);
        vide.appendChild(ds);
      }
      if (v.surSeanceLibre) {
        var sv = el('button', 'discret bloc-large', 'Ou commencer une séance libre');
        sv.type = 'button';
        sv.addEventListener('click', v.surSeanceLibre);
        vide.appendChild(sv);
      }
      if (v.surActivite) vide.appendChild(boutonActivite(v));
      cible.appendChild(vide);
      // 118 — même sans aucune routine, un programme en cours garde son dossier, son badge et « Arrêter ».
      programmesOrphelins(null, v).forEach(function (d) {
        var pr = v.programme ? v.programme(d) : null;
        cible.appendChild(ligneDeDossier({ dossier: d, routines: [] }, pr, false, v));
      });
      return;
    }

    // On entre par où on veut (ECRAN-SAISIE §1) : une séance libre se note exercice par exercice. Carnet (11/12/2026, relevé A2) —
    // EN HAUT de la liste, comme chez Hevy : elle était sous tous les dossiers (1 440 px sur 1 742, deux écrans de défilement).
    if (!v.reorganiser && v.surSeanceLibre) {
      var libre = el('button', 'discret bloc-large seance-libre-haut', 'Séance libre');
      libre.type = 'button';
      libre.addEventListener('click', v.surSeanceLibre);
      cible.appendChild(libre);
    }

    // §7 duodecies.3 (52-1) — LES DOSSIERS : la bibliothèque regroupée,
    // chaque dossier repliable, « Sans dossier » en dernier. L'ordre dans un
    // dossier est l'ordre global (`rang`). Pendant qu'on RANGE, la liste reste
    // plate : « Ranger » ne change pas, et il range l'ordre global. Sans aucun
    // dossier, rien ne change non plus — pas de « Sans dossier » seul en tête.
    var groupes = v.reorganiser ? null : R().parDossier(routines);
    // ⚠️ 118 (audit du 16/10, 03 #5) — UN PROGRAMME EN COURS GARDE SON DOSSIER, même vidé de ses routines (supprimées,
    // ou rangées ailleurs) : le bloc continuait — sa décharge, ses zones — sans badge ni « Arrêter le programme »,
    // puisque la bibliothèque ne montrait que les dossiers qui ont une routine. Le dossier reste donc là, vide, avec
    // son badge (et sa carte de fin) : le geste existant, rien de plus.
    var orphelins = v.reorganiser ? [] : programmesOrphelins(groupes, v);
    if (orphelins.length) {
      var sansDossier = groupes ? groupes.filter(function (g) { return g.dossier === null; })
        : [{ dossier: null, routines: liste }];
      groupes = (groupes || []).filter(function (g) { return g.dossier !== null; })
        .concat(orphelins.map(function (d) { return { dossier: d, routines: [] }; }), sansDossier);
    }
    if (groupes) {
      // MOTEUR §9.22 (53-2) — le programme de chaque dossier, lu sur `vue.programme`. La carte de fin de bloc
      // n'est plus ici (220) : elle vit en tête de Saisie, `#carte-fin-saisie` (171), jusqu'au choix de la personne.
      var programmes = groupes.map(function (g) {
        return v.programme && g.dossier !== null ? v.programme(g.dossier) : null;
      });
      groupes.forEach(function (g, i) {
        var cle = g.dossier === null ? '' : g.dossier;
        var replie = !!(v.replies && v.replies[cle]);
        var pr = programmes[i];
        cible.appendChild(ligneDeDossier(g, pr, replie, v));
        // 25/12/2026 — « Ta priorité », sous le nom du programme, même replié ; rien sans priorité en cours.
        poserLaPriorite(cible, v, g.dossier);
        poserLAutreSport(cible, v, g.dossier);
        poserLePoint(cible, v, g.dossier);
        // 66B (§5 ter.4 bis) — « Le coach relit ce dossier », sous l'en-tête d'un DOSSIER qui a une routine non
        // archivée (`vue.relirable`, décidé par l'app). « Sans dossier » n'est pas un dossier : pas de rangée.
        if (!replie && g.dossier !== null && v.surRelire && v.relirable && v.relirable(g.dossier)) {
          cible.appendChild(rangeeDeRelecture(g.dossier, 'Le coach relit ce dossier', v));
        }
        if (!replie) g.routines.forEach(function (r) { cible.appendChild(rangeeDeRoutine(r, v)); });
      });
    } else {
      poserLaPriorite(cible, v, null);
      poserLAutreSport(cible, v, null);
      poserLePoint(cible, v, null);
      // 66B — aucun dossier : UNE rangée, avant les routines.
      if (!v.reorganiser && v.surRelire && v.relirable && v.relirable(null)) {
        cible.appendChild(rangeeDeRelecture(null, 'Le coach relit ta semaine', v));
      }
      liste.forEach(function (r) { cible.appendChild(rangeeDeRoutine(r, v)); });
    }
  }

  function poserLaPriorite(cible, v, dossier) {
    var p = v.priorite && !v.reorganiser ? v.priorite(dossier) : null;
    if (!p) return;
    var t = el('span');
    t.appendChild(doc.createTextNode('Ma priorité\u00a0: '));
    t.appendChild(el('b', null, p.nom));
    if (p.etape) t.appendChild(doc.createTextNode(', ' + p.etape));
    cible.appendChild(ligneDuCoach(t, p.surOuvrir));
  }
  // 26/12/2026 — « À côté : trail, mercredi et dimanche », sous la priorité du dossier que le coach suit.
  function poserLAutreSport(cible, v, dossier) {
    var s = v.autreSport && !v.reorganiser ? v.autreSport(dossier) : null;
    if (!s) return;
    var t = el('span');
    t.appendChild(doc.createTextNode('Mon sport principal\u00a0: '));
    t.appendChild(el('b', null, s.nom));
    if (s.jours) t.appendChild(doc.createTextNode(', ' + s.jours));
    cible.appendChild(ligneDuCoach(t, s.surOuvrir));
  }
  // 25/12/2026 — le point des 8 semaines : `v.point(dossier)` rend `{ texte, surOuvrir }`, `{ fait }` juste après une réponse, ou `null` (`THPoint.ligneAMontrer`).
  function poserLePoint(cible, v, dossier) {
    var p = v.point && !v.reorganiser ? v.point(dossier) : null;
    if (p) cible.appendChild(ligneOuNote(p));
  }
  function ligneOuNote(p) { return p.fait ? noteDuCoach(p.fait) : ligneDuCoach(el('span', null, p.texte), p.surOuvrir); }
  function ligneDuCoach(texte, surOuvrir) {
    var b = el('button', 'pt-ligne');
    b.type = 'button';
    b.appendChild(texte);
    b.appendChild(el('span', 'pt-chevron', '\u203a'));
    b.addEventListener('click', surOuvrir);
    return b;
  }

  // ══ « TA PRIORITÉ » (25/12/2026, delta 2026-12-25-ta-priorite.md) ══ L'avant / après d'un changement ou d'un arrêt : `vue` = { titre, aide, nombre: { titre, valeur, options, surChoix },
  // seances: [{ nom, lignes: [{ nom, fois, avant, sens, premier }] }], inchangees: [noms], sansReste, groupes: [{ nom, lignes: [{ nom, valeur }], note }], note, autre: { libelle, surClic }, non, surNon, oui, surOui }. Aucune règle ici.
  function rendreFeuilleDePriorite(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, null, vue.aide);
    if (vue.nombre) {
      var q = el('div', 'choix-puces');
      q.appendChild(el('div', 'choix-groupe', vue.nombre.titre));
      q.appendChild(blocPuces(vue.nombre, { surChoix: function (c, val) { vue.nombre.surChoix(val); } }));
      cible.appendChild(q);
    }
    (vue.seances || []).forEach(function (s) {
      var bloc = el('div', 'pt-seance');
      bloc.appendChild(el('b', 'pt-nom', s.nom));
      s.lignes.forEach(function (l) {
        var li = el('div', 'pt-change pt-' + l.sens), nom = l.nom + (l.premier ? ', en premier' : '');
        if (l.sens === 'moins') { li.appendChild(el('s', null, nom)); li.appendChild(el('s', null, l.fois)); }
        else { li.appendChild(el('span', null, nom)); li.appendChild(el('span', null, l.avant ? l.avant + ' \u2192 ' + l.fois : l.fois)); }
        bloc.appendChild(li);
      });
      if (s.note) bloc.appendChild(el('div', 'pt-change', s.note));
      if (!vue.sansReste) bloc.appendChild(el('div', 'pt-change', 'Le reste ne change pas'));
      cible.appendChild(bloc);
    });
    if ((vue.inchangees || []).length) {
      var reste = el('div', 'pt-seance');
      reste.appendChild(el('b', 'pt-nom', vue.inchangees.join(', ')));
      reste.appendChild(el('div', 'pt-change', 'Rien ne change'));
      cible.appendChild(reste);
    }
    // Des lignes de faits, sans avant / après à accepter (le point des 8 semaines).
    (vue.groupes || []).forEach(function (g) {
      var gr = el('div', 'pt-seance');
      gr.appendChild(el('b', 'pt-nom', g.nom));
      g.lignes.forEach(function (l) {
        var li = el('div', 'pt-change');
        li.appendChild(el('span', null, l.nom));
        li.appendChild(el('span', 'pt-valeur', l.valeur));
        gr.appendChild(li);
      });
      if (g.note) gr.appendChild(el('p', 'feuille-aide', g.note));
      cible.appendChild(gr);
    });
    if (vue.note) cible.appendChild(el('p', 'feuille-aide', vue.note));
    if (vue.autre) {
      var a = el('button', 'coach-lien', vue.autre.libelle + ' \u203a');
      a.type = 'button';
      a.addEventListener('click', vue.autre.surClic);
      cible.appendChild(a);
    }
    piedFeuille(cible, [{ classe: 'sec', texte: vue.non, surClic: vue.surNon, refus: true }, vue.oui ? { classe: 'pri', texte: vue.oui, surClic: vue.surOui } : null]);
    return cible;
  }

  // « Essai : semaine 2 sur 6 » : d'où vient l'exercice, et le rendre. `vue` : `{ titre, lignes, remettre, surRemettre, surFermer }`.
  function rendreFeuilleDeLEssai(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, vue.sujet);
    vue.lignes.forEach(function (t) { cible.appendChild(el('p', 'essai-dit', t)); });
    var b = el('button', 'discret bloc-large essai-remettre', vue.remettre);
    b.type = 'button';
    b.addEventListener('click', vue.surRemettre);
    cible.appendChild(b);
    return cible;
  }

  // La page : `vue` = { titre, parties: [{ titre, etapes: [{ titre, sous, etat }], faits: [{ libelle, avant, valeur }] }], surChanger }. Une partie par priorité.
  function rendrePriorite(cible, vue) {
    vider(cible);
    cible.appendChild(el('h1', 'rl-titre', vue.titre));
    vue.parties.forEach(function (p) {
      if (!vue.seule) cible.appendChild(el('h2', 'pt-partie', p.titre));   // seule, la page porte déjà son nom
      if (p.point) {   // le point des 8 semaines, tant qu'il n'a pas sa réponse
        var point = el('div', 'pt-faits');
        point.appendChild(el('p', 'pt-point', p.point.texte));
        var suite = el('button', 'discret bloc-large', p.point.continuer);
        suite.type = 'button';
        suite.addEventListener('click', p.point.surContinuer);
        point.appendChild(suite);
        cible.appendChild(point);
      }
      if (p.chemins) dessinerLesChemins(p.chemins, cible);   // une figure
      if (p.etapes.length) {
        var chemin = el('ol', 'pt-etapes');
        p.etapes.forEach(function (e) {
          var li = el('li', 'pt-' + e.etat);
          li.appendChild(el('b', null, e.titre));
          li.appendChild(el('span', null, e.sous));
          chemin.appendChild(li);
        });
        cible.appendChild(chemin);
      }
      var bloc = el('div', 'pt-faits');
      bloc.appendChild(el('b', null, 'Depuis le début'));
      p.faits.forEach(function (f) {
        var li = el('div', 'pt-change');
        li.appendChild(el('span', null, f.libelle));
        li.appendChild(el('span', 'pt-valeur', f.avant ? f.avant + ' \u2192 ' + f.valeur : f.valeur));
        bloc.appendChild(li);
      });
      cible.appendChild(bloc);
    });
    var b = el('button', 'discret bloc-large', 'Changer ou arrêter');
    b.type = 'button';
    b.addEventListener('click', vue.surChanger);
    cible.appendChild(b);
    return cible;
  }

  // La page de son sport principal (`THAutreSport`) : `vue` = { titre, cartes: [{ titre, lignes: [{ libelle, valeur, sous }], textes: [], lien: { libelle, surClic } }], arret: { libelle, note, surClic } }.
  // « Combien de séances ? », quand la muscu aide un autre sport : `vue` = { titre, aide, options: [{ cle, libelle, conseille, sous, lignes: [{ libelle, valeur, avant }] }], valeur, note, surChoix, oui, surOui, surPlusTard }.
  function rendreChoixDesSeances(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, null, vue.aide);
    var options = el('div', 'q-options');
    vue.options.forEach(function (o) {
      var b = el('button', 'q-opt' + (o.cle === vue.valeur ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(o.cle === vue.valeur));
      var t = el('span', null, o.libelle);
      if (o.conseille) t.appendChild(el('em', 'q-conseille', ' \u00b7 conseillé'));
      b.appendChild(t);
      if (o.sous) b.appendChild(el('span', 'q-sous', o.sous));
      (o.lignes || []).forEach(function (l) {
        var li = el('span', 'q-sous q-compare');
        li.appendChild(el('span', null, l.libelle));
        var v = el('span');
        v.appendChild(el('b', null, l.valeur));
        if (l.avant) v.appendChild(doc.createTextNode(' au lieu de ' + l.avant));
        li.appendChild(v);
        b.appendChild(li);
      });
      b.addEventListener('click', function () { vue.surChoix(o.cle); });
      options.appendChild(b);
    });
    cible.appendChild(options);
    if (vue.note) cible.appendChild(el('p', 'q-note', vue.note));
    piedFeuille(cible, [{ classe: 'sec', texte: 'Plus tard', surClic: vue.surPlusTard, refus: true }, { classe: 'pri', texte: vue.oui, surClic: vue.surOui }]);
    return cible;
  }
  function rendreAutreSport(cible, vue) {
    vider(cible);
    cible.appendChild(el('h1', 'rl-titre', vue.titre));
    vue.cartes.forEach(function (c) {
      var bloc = el('div', 'pt-faits');
      if (c.titre) bloc.appendChild(el('b', null, c.titre));
      (c.lignes || []).forEach(function (l) {
        var li = el('div', 'pt-change');
        li.appendChild(el('span', null, l.libelle));
        li.appendChild(el('span', 'pt-valeur', l.valeur));
        bloc.appendChild(li);
        if (l.sous) bloc.appendChild(el('p', 'pt-raison', l.sous));
      });
      (c.textes || []).forEach(function (t) { bloc.appendChild(el('p', 'pt-texte', t)); });
      if (c.lien) {
        var b = el('button', 'pt-lien', c.lien.libelle + ' \u203a');
        b.type = 'button';
        b.addEventListener('click', c.lien.surClic);
        bloc.appendChild(b);
      }
      cible.appendChild(bloc);
    });
    var arret = el('button', 'discret bloc-large autre-sport-arret', vue.arret.libelle);
    arret.type = 'button';
    arret.addEventListener('click', vue.arret.surClic);
    cible.appendChild(arret);
    if (vue.arret.note) cible.appendChild(el('p', 'q-note', vue.arret.note));
    return cible;
  }

  function boutonActivite(v) {
    var b = el('button', 'discret bloc-large activite-ajout', 'Ajouter une activité');
    b.type = 'button';
    b.addEventListener('click', v.surActivite);
    return b;
  }

  // L'en-tête d'un dossier de la bibliothèque : son nom (repliable), et le badge du bloc À LA PLACE du compte, à
  // droite de la tête (« Bloc Mix · semaine 2 sur 4 ») : il ouvre le bloc en cours (ses exercices, « Arrêter le
  // programme »). Aucune rangée de plus.
  function ligneDeDossier(g, pr, replie, v) {
    var cle = g.dossier === null ? '' : g.dossier;
    var ligne = el('div', 'dossier-ligne');
    // 60-3 — la bibliothèque s'ouvre sur un dossier (« Mon programme ») : on le retrouve par ici.
    ligne.setAttribute('data-dossier', cle);
    var tete = el('button', 'dossier-tete' + (replie ? ' replie' : ''));
    tete.type = 'button';
    tete.setAttribute('aria-expanded', replie ? 'false' : 'true');
    tete.appendChild(el('span', 'dossier-nom',
      (replie ? '\u25b8 ' : '\u25be ') + (g.dossier === null ? 'Sans dossier' : g.dossier)));
    // 26/12/2026 — le dossier que le coach suit (`v.suivi`, donné seulement quand il y en a plusieurs) ; avec un badge, le compte s'en va et le repère reste.
    var suivi = g.dossier !== null && v.suivi === g.dossier ? 'Suivi par le coach' : null, compte = pr && pr.badge ? null : String(g.routines.length);
    if (suivi || compte) tete.appendChild(el('span', compte ? 'dossier-compte num' : 'dossier-suivi', [suivi, compte].filter(Boolean).join(' \u00b7 ')));
    tete.addEventListener('click', function () { if (v.surReplier) v.surReplier(cle); });
    ligne.appendChild(tete);
    if (pr && pr.badge) {
      var badge = el('button', 'dossier-badge', pr.badge);
      badge.type = 'button';
      badge.addEventListener('click', function () { if (v.surBadgeProgramme) v.surBadgeProgramme(g.dossier); });
      ligne.appendChild(badge);
    }
    // 155 — le menu « \u22ef » du dossier. « Sans dossier » n'est pas un dossier.
    if (g.dossier !== null && v.surMenuDossier) {
      var plus = el('button', 'dossier-menu', '\u22ef');
      plus.type = 'button';
      plus.setAttribute('aria-label', 'Menu du dossier ' + g.dossier);
      plus.addEventListener('click', function () { v.surMenuDossier(g.dossier); });
      ligne.appendChild(plus);
    }
    return ligne;
  }

  // 118 — les dossiers d'un programme en cours que la bibliothèque ne montre pas (plus aucune routine n'y est
  // rangée), dans l'ordre que l'app donne. `groupes` : ceux de `parDossier` (null : aucun dossier montré).
  function programmesOrphelins(groupes, v) {
    if (!v.dossiersDeProgramme) return [];
    var montres = {};
    (groupes || []).forEach(function (g) { if (g.dossier !== null) montres[g.dossier] = true; });
    var vus = {};
    return (v.dossiersDeProgramme() || []).filter(function (d) {
      if (d === null || d === undefined || montres[d] || vus[d]) return false;
      vus[d] = true;
      return true;
    });
  }

  // 60-3 (ECRAN-SAISIE §7 quindecies.7) — « Retrouver tes séances qui
  // reviennent » : à côté de « Créer une routine » quand la bibliothèque est vide ;
  // sinon, dans le « ＋ » de l'en-tête. Elle ouvre la feuille « Tes séances qui reviennent ».
  function ligneRetrouver(v) {
    var b = el('button', 'discret bloc-large retrouver-seances', 'Retrouver mes séances qui reviennent');
    b.type = 'button';
    b.addEventListener('click', function () { v.surRetrouver(); });
    return b;
  }

  // ══ « TES SÉANCES QUI REVIENNENT » (ES §7 quindecies.7, 60-3) ═══════════
  //
  // Une carte par routine trouvée : sa case (cochée, ou décochée si elle est
  // ancienne), son nom, « 12 fois · dernière fois mardi », ses exercices avec
  // séries × reps, et en gris « Pas faite depuis le 9 mai. » pour une ancienne.
  // La voix du coach dessous. RIEN N'EST ÉCRIT avant « En faire mes routines
  // (N) » — inactif à zéro —, et pas de second éditeur ici : tout se modifie
  // ensuite, comme toute routine. `vue` : `{ routines: [{ nom, ligne,
  // exercices, ancienne, cochee }], erreur, enCours, surCocher(i), surCreer,
  // surPasMaintenant, surNouvelle }` — les textes viennent de l'app.
  function rendreFeuilleSeancesQuiReviennent(cible, vue) {
    vider(cible);
    var v = vue || {};
    // PR 6 des mots : la fenêtre est celle de la PERSONNE (84 jours qui finissent à sa dernière séance, `Routines.fenetreDeLaPersonne`) : le titre la
    // dit par ses dates (`v.titre`, écrit par l'app), jamais « 12 dernières semaines » en dur.
    cible.appendChild(el('div', 'feuille-t', v.titre || 'Tes séances qui reviennent, sur tes 12 dernières semaines.'));
    var routines = v.routines || [];
    if (!routines.length) {
      cible.appendChild(el('p', 'retrouver-rien',
        'Je ne trouve pas encore de séances qui reviennent assez souvent. Tu peux créer tes routines toi-même.'));
      var menuVide = el('div', 'feuille-menu');
      entreeMenu(menuVide, 'Nouvelle routine', { classe: 'principal retrouver-nouvelle', surClic: v.surNouvelle });
      cible.appendChild(menuVide);
      return cible;
    }
    var liste = el('div', 'retrouver-liste');
    var cochees = 0;
    routines.forEach(function (r, i) {
      if (r.cochee) cochees++;
      var carte = el('button', 'retrouver-carte' + (r.cochee ? ' active' : ''));
      carte.type = 'button';
      carte.setAttribute('aria-pressed', r.cochee ? 'true' : 'false');
      carte.appendChild(el('span', 'rc-case', r.cochee ? '\u2611' : '\u2610'));
      var corps = el('span', 'rc-corps');
      corps.appendChild(el('span', 'rc-nom', r.nom));
      corps.appendChild(el('span', 'rc-ligne', r.ligne));
      corps.appendChild(el('span', 'rc-exos', r.exercices));
      if (r.ancienne) corps.appendChild(el('span', 'rc-ancienne', r.ancienne));
      carte.appendChild(corps);
      carte.addEventListener('click', function () { if (v.surCocher) v.surCocher(i); });
      liste.appendChild(carte);
    });
    cible.appendChild(liste);
    cible.appendChild(el('p', 'q-voix retrouver-voix', 'Tu pourras tout changer ensuite : exercices, séries, repos.'));
    var err = el('p', 'erreur', v.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var pied = el('div', 'feuille-menu pied-colle');
    entreeMenu(pied, v.enCours ? 'Création\u2026' : 'En faire mes routines (' + cochees + ')', {
      classe: 'principal retrouver-creer', desactive: v.enCours || cochees === 0, surClic: v.surCreer
    });
    entreeMenu(pied, 'Pas maintenant', { surClic: v.surPasMaintenant, refus: true });
    cible.appendChild(pied);
    return cible;
  }

  // ══ L'APERÇU DU PROGRAMME CONSTRUIT (QUESTIONNAIRE §5 bis, 60-4) ═════════
  //
  // « {N} séances par semaine. », la voix du coach (ce qu'il propose, ce qu'il ménage, ce qu'il vient de
  // changer), puis UNE CARTE PAR SÉANCE : son nom, « ≈ 69 min », la ligne « pourquoi » (les séries par zone), et
  // chaque exercice avec séries × reps — un bouton, qui ouvre « Je n'en veux pas / Remplacer / Annuler ». RIEN
  // n'est écrit avant « Créer ce programme ». Les textes viennent de l'app (les phrases de `THGenerateur`, la
  // durée de `THMoteur`) : ici on pose des nœuds. `vue` : `{ titre, voix: [texte], routines: [{ nom, duree,
  // pourquoi, exercices: [{ nom, series, mentions: [texte], neuf }] }], erreur, enCours, libelleCreer,
  // surExercice(r, k), surCreer, surPasMaintenant }`.
  // 23/12/2026 — « Changer de format » (maquette v1) : les formats ouverts, et ce que le choix donne par muscle. AUCUNE RÈGLE ICI : les textes et les
  // chiffres viennent de la vue (`Construction.comparerLesFormats`).
  function rendreChoixFormat(cible, vue) {
    vider(cible);
    var v = vue || {};
    cible.appendChild(el('div', 'feuille-t', 'Changer de format'));
    cible.appendChild(el('p', 'q-voix apercu-voix', 'Seuls les formats possibles avec tes séances.'));
    var liste = el('div', 'apercu-programme');
    (v.options || []).forEach(function (o) {
      var b = el('button', 'ap-routine fmt-opt' + (o.choisi ? ' choisi' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', o.choisi ? 'true' : 'false');
      var tete = el('span', 'ap-tete');
      var nom = el('span', 'ap-nom', o.nom);
      if (o.conseille) nom.appendChild(el('span', 'ap-format-tag', 'conseillé'));
      tete.appendChild(nom);
      b.appendChild(tete);
      b.appendChild(el('span', 'ap-pourquoi fmt-ligne', o.desc));
      if (o.alerte) b.appendChild(el('span', 'ap-pourquoi fmt-ligne fmt-alerte', o.alerte));
      b.addEventListener('click', function () { if (v.surChoix) v.surChoix(o.cle); });
      liste.appendChild(b);
    });
    cible.appendChild(liste);
    if (v.legende) cible.appendChild(el('p', 'ap-pourquoi fmt-ligne', v.legende));
    var barres = el('div', 'fmt-barres');
    (v.lignes || []).forEach(function (l) {
      var r = el('div', 'fmt-barre');
      r.appendChild(el('span', 'fmt-muscle', l.nom));
      var piste = el('span', 'fmt-piste');
      var ch = el('i', 'fmt-choix'); ch.style.width = l.largeur + '%'; piste.appendChild(ch);
      if (l.largeurRef !== null && l.largeurRef !== undefined) { var rf = el('i', 'fmt-ref'); rf.style.width = l.largeurRef + '%'; piste.appendChild(rf); }
      r.appendChild(piste);
      r.appendChild(el('span', 'fmt-valeur num' + (l.alerte ? ' fmt-alerte' : ''), l.texte));
      barres.appendChild(r);
    });
    cible.appendChild(barres);
    (v.constats || []).forEach(function (t) { cible.appendChild(el('p', 'q-voix apercu-voix', t)); });
    var prendre = el('button', 'principal bloc-large', 'Prendre ce format');
    prendre.type = 'button';
    prendre.addEventListener('click', function () { if (v.surPrendre) v.surPrendre(); });
    cible.appendChild(prendre);
    var retour = el('button', 'discret bloc-large', 'Retour');
    retour.type = 'button';
    retour.addEventListener('click', function () { if (v.surRetour) v.surRetour(); });
    cible.appendChild(retour);
  }

  // « Format de la semaine » depuis le Profil : Avant / après, une ligne par séance, l'ancienne à gauche. Aucune règle ici.
  function rendreAvantApresFormat(cible, vue) {
    vider(cible);
    var v = vue || {};
    cible.appendChild(el('div', 'feuille-t', 'Avant / après'));
    var grille = el('div', 'fmt-avant-apres');
    grille.appendChild(el('span', 'fmt-col-titre', v.titreAvant));
    grille.appendChild(el('span', 'fmt-col-titre', v.titreApres));
    var colonnes = [v.avant || [], v.apres || []];
    for (var i = 0; i < Math.max(colonnes[0].length, colonnes[1].length); i++) {
      colonnes.forEach(function (c) {
        var cellule = el('div', 'fmt-case');
        if (c[i]) {
          cellule.appendChild(el('span', 'ap-nom', c[i].nom));
          cellule.appendChild(el('span', 'ap-pourquoi fmt-ligne', c[i].exercices.join(' \u00b7 ')));
        }
        grille.appendChild(cellule);
      });
    }
    cible.appendChild(grille);
    cible.appendChild(el('p', 'q-voix apercu-voix', v.aide));
    if (v.erreur) cible.appendChild(el('p', 'erreur', v.erreur));
    var oui = el('button', 'principal bloc-large', 'Remplacer mes séances');
    oui.type = 'button';
    oui.disabled = !!v.enCours;
    oui.addEventListener('click', function () { if (v.surRemplacer) v.surRemplacer(); });
    cible.appendChild(oui);
    var non = el('button', 'discret bloc-large', v.libelleGarder || 'Garder mon programme');
    non.type = 'button';
    non.disabled = !!v.enCours;
    non.addEventListener('click', function () { if (v.surGarder) v.surGarder(); });
    cible.appendChild(non);
  }

  function rendreApercuProgramme(cible, vue) {
    var construitOuvert = resteOuvert(cible, '.ap-construit');
    vider(cible);
    var v = vue || {};
    cible.appendChild(el('div', 'feuille-t', v.titre || ''));
    (v.voix || []).forEach(function (t) { cible.appendChild(el('p', 'q-voix apercu-voix', t)); });
    // 24/12/2026 — la limite de temps dépassée : `limite(poser)` écrit sa phrase tout de suite, puis la complète sur place quand un remède est vérifié. Rien d'autre ne se redessine.
    if (v.limite) {
      var pl = el('p', 'q-voix apercu-voix', '');
      cible.appendChild(pl);
      v.limite(function (t) { pl.textContent = t; });
    }
    // 30/12/2026 — les choix de la personne que le programme neuf garde, et le geste qui les rend.
    if ((v.gardes || []).length) {
      var garde = el('section', 'ap-garde');
      garde.appendChild(el('h2', 'ap-garde-titre', v.gardes.length > 1 ? 'J’ai gardé tes choix' : 'J’ai gardé ton choix'));
      v.gardes.forEach(function (g) {
        var lg = el('div', 'ap-garde-ligne'), rg = el('button', 'ap-garde-geste', g.remettre);
        lg.appendChild(el('span', '', g.texte));
        rg.type = 'button';
        rg.addEventListener('click', g.surRemettre);
        lg.appendChild(rg);
        garde.appendChild(lg);
      });
      cible.appendChild(garde);
    }
    // 23/12/2026 — « Changer de format » : le format qui construit ces séances, et la porte vers les autres.
    if (v.format) {
      var lf = el('div', 'ap-format');
      var nf = el('span', 'ap-format-nom', v.format.nom);
      if (v.format.conseille) nf.appendChild(el('span', 'ap-format-tag', 'conseillé'));
      lf.appendChild(nf);
      var bf = el('button', 'ap-chg-geste', 'Changer de format');
      bf.type = 'button';
      bf.addEventListener('click', function () { if (v.format.surChanger) v.format.surChanger(); });
      lf.appendChild(bf);
      cible.appendChild(lf);
    }
    // 25/12/2026 — l'effort du premier bloc, sur une ligne : sans y toucher, rien ne change.
    if (v.effort) {
      var le = el('div', 'ap-format ap-effort');
      le.appendChild(el('span', '', v.effort.texte));
      var be = el('button', 'ap-chg-geste', 'Changer');
      be.type = 'button';
      be.setAttribute('aria-label', 'Changer l’effort du bloc');
      be.addEventListener('click', function () { v.effort.surChanger(); });
      le.appendChild(be);
      cible.appendChild(le);
    }
    // 23/12/2026 (M23) — les explications, repliées ; ouvertes, elles le restent quand l'aperçu se redessine (un exercice changé).
    if ((v.construction || []).length) {
      var explique = el('div', '');
      v.construction.forEach(function (t) { explique.appendChild(el('p', 'q-voix', t)); });
      cible.appendChild(ligneRepliee('ap-construit', 'Comment il est construit', explique, construitOuvert));
    }
    // 66D (QUESTIONNAIRE §5 quater.5, maquette v2) — « Ce que j'ai changé · N » : une ligne par changement, chacune
    // avec « Retirer » (ou « Remettre », retirée). Aucune ligne : aucun bloc. Les textes viennent du générateur.
    var chg = v.changements;
    if (chg && (chg.lignes || []).length) {
      var bloc = el('section', 'ap-changements');
      bloc.appendChild(el('h2', 'ap-chg-titre', chg.titre));
      chg.lignes.forEach(function (l, n) {
        var ligne = el('div', 'ap-chg' + (l.retire ? ' retire' : ''));
        ligne.appendChild(el('i', 'ap-chg-marque'));
        ligne.appendChild(el('span', 'ap-chg-texte', l.texte));
        var b = el('button', 'ap-chg-geste', l.libelle);
        b.type = 'button';
        b.addEventListener('click', function () { if (v.surChangement) v.surChangement(n); });
        ligne.appendChild(b);
        bloc.appendChild(ligne);
      });
      cible.appendChild(bloc);
    }
    // 02/01/2027 — les supersets se lisent et se séparent DANS leur séance (`Generateur.supersetsDeLApercu`). L'écran se redessine après un geste : la paire touchée
    // reste à la même hauteur sous le doigt, même si une phrase est apparue plus haut.
    var gestesDuSuperset = function (boutons, id) {
      return (boutons || []).map(function (bt) {
        var g = el('button', 'ap-paire-geste', bt.libelle);
        g.type = 'button';
        g.disabled = !!v.enCours;
        g.addEventListener('click', function () {
          var ou = function () { return Array.prototype.filter.call(cible.querySelectorAll('[data-superset]'), function (n) { return n.getAttribute('data-superset') === id; })[0]; };
          var fen = cible.closest('.fen'), la = ou(), avant = la ? la.getBoundingClientRect().top : 0;
          if (v.surSupersets) v.surSupersets(bt.cle);
          la = ou();
          if (!la) return;
          if (fen) fen.scrollTop += la.getBoundingClientRect().top - avant;
          var suite = la.querySelector('.ap-paire-geste');
          if (suite) suite.focus({ preventScroll: true });
        });
        return g;
      });
    };
    var ligneDuSuperset = function (classe, s, titre, detail, boutons) {
      var n = el('div', classe), texte = el('span', 'ap-paire-mots');
      if (titre) texte.appendChild(el('span', 'ap-paire-t', titre));
      if (detail) texte.appendChild(el('span', 'ap-paire-d', detail));
      n.appendChild(texte);
      if (s) gestesDuSuperset(boutons, s.id).forEach(function (g) { n.appendChild(g); });
      return n;
    };
    var liste = el('div', 'apercu-programme');
    (v.routines || []).forEach(function (r, i) {
      var carte = el('div', 'ap-routine');
      var tete = el('div', 'ap-tete');
      var gauche = el('span', 'ap-tete-nom');
      gauche.appendChild(el('span', 'ap-nom', r.nom));
      if (r.reprise) gauche.appendChild(el('span', 'ap-reprise', '\u25c6 reprise'));
      tete.appendChild(gauche);
      tete.appendChild(el('span', 'ap-duree', r.duree));
      carte.appendChild(tete);
      if (r.pourquoi) carte.appendChild(el('p', 'ap-pourquoi', r.pourquoi));
      // Deux lignes voisines au même `paire` : un superset, groupé et titré.
      var paire = null, valeur = null;
      // Une paire séparée dont les deux exercices ne se suivent plus : une ligne sous l'exercice, avec « Remettre ».
      var noter = function (x) {
        (x.notes || []).forEach(function (s) {
          var n = el('div', 'ap-paire separes');
          n.setAttribute('data-superset', s.id);
          n.appendChild(ligneDuSuperset('ap-paire-tete', s, s.titre, null, s.boutons));
          if (s.question) n.appendChild(ligneDuSuperset('ap-paire-pourquoi', s, null, s.question.texte, s.question.boutons));
          carte.appendChild(n);
        });
      };
      (r.exercices || []).forEach(function (x, k) {
        var b = el('button', 'ap-ex' + (x.neuf ? ' neuf' : ''));
        b.type = 'button';
        var corps = el('span', 'ap-ex-corps');
        corps.appendChild(el('span', 'ap-ex-nom', x.nom));
        (x.mentions || []).forEach(function (m) { corps.appendChild(el('small', 'ap-ex-mention', m)); });
        b.appendChild(corps);
        b.appendChild(el('span', 'ap-ex-series', x.series));
        b.addEventListener('click', function () { if (v.surExercice) v.surExercice(i, k); });
        // L'image montre le geste, le nom choisit : deux boutons, comme au catalogue.
        var rang = el('div', 'ap-ligne' + (x.neuf ? ' neuf' : ''));
        if (v.voir && x.exo) rang.appendChild(vignetteDuGeste(x.exo, v.voir));
        rang.appendChild(b);
        var suivant = (r.exercices || [])[k + 1];
        var groupe = x.paire === null || x.paire === undefined ? null : x.paire;
        if (groupe === null || (groupe !== valeur && !(suivant && suivant.paire === groupe))) {
          paire = null; valeur = null;
          carte.appendChild(rang);
          noter(x);
          return;
        }
        if (groupe !== valeur) {
          var s = x.superset;
          paire = el('div', 'ap-paire' + (s && s.etat === 'separes' ? ' separes' : ''));
          if (s) paire.setAttribute('data-superset', s.id);
          paire.appendChild(ligneDuSuperset('ap-paire-tete', s, s ? s.titre : 'Superset', s && s.detail ? '· ' + s.detail : null, s && s.boutons));
          carte.appendChild(paire);
          valeur = groupe;
        }
        paire.appendChild(rang);
        // 266 — la carte du coach sous un superset que la personne fait déjà : sa phrase, son compte, « Les séparer ».
        if (x.habituel) {
          var coach = el('div', 'ap-habituel');
          coach.appendChild(el('p', 'ap-habituel-t', x.habituel.phrases[0]));
          coach.appendChild(el('p', 'ap-habituel-d', x.habituel.phrases[1]));
          var sep = el('button', 'ap-habituel-geste', 'Les séparer');
          sep.type = 'button';
          sep.addEventListener('click', function () { if (v.surSeparer) v.surSeparer(x.habituel.cle); });
          coach.appendChild(sep);
          paire.appendChild(coach);
        }
        if (x.question) paire.appendChild(ligneDuSuperset('ap-paire-pourquoi', x.question, null, x.question.texte, x.question.boutons));
        noter(x);
      });
      liste.appendChild(carte);
    });
    cible.appendChild(liste);
    var err = el('p', 'erreur', v.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    // M23 — le pied reste sous le pouce : accepter ne demande plus de défiler tout le programme.
    var pied = el('div', 'feuille-menu pied-colle');
    entreeMenu(pied, v.enCours ? 'Création\u2026' : v.libelleCreer, {
      classe: 'principal apercu-creer', desactive: !!v.enCours, surClic: v.surCreer
    });
    if (v.bascule) entreeMenu(pied, v.bascule.libelle, { surClic: v.bascule.surClic });
    entreeMenu(pied, v.libelleRefus || 'Pas maintenant', { surClic: v.surPasMaintenant, refus: true });
    cible.appendChild(pied);
    return cible;
  }

  // MOTEUR §9.22 (53-2) — « Faire de ce dossier un programme », sous la tête
  // d'un dossier qui n'en a pas. Le bloc en cours n'a pas de rangée : son
  // badge est sur la tête ; la carte de fin est en tête de l'écran.
  // 66B (QUESTIONNAIRE §5 ter.4 bis) — la rangée discrète qui ouvre « Le coach relit ta semaine » sur un dossier.
  function rangeeDeRelecture(dossier, texte, v) {
    var b = el('button', 'rl-rangee', texte + ' \u203a');
    b.type = 'button';
    if (dossier !== null) b.setAttribute('data-dossier', dossier);
    b.addEventListener('click', function () { v.surRelire(dossier); });
    return b;
  }

  // ══ « LE COACH RELIT TA SEMAINE » (66B, QUESTIONNAIRE §5 ter.4 bis, maquette v5) ══════════
  //
  // AUCUNE RÈGLE ICI : le rendu lit la sortie de `Generateur.relireSemaine` et ce que la vue lui passe — `nommer(slug)`
  // (le nom d'un exercice), `seche` (`null` hors sèche, sinon « le 29 sept. » ou `''` sans date), `message` (« Ta
  // semaine a changé depuis… »), `fait` (`{ section, texte }`, la ligne grise après un « oui »), `replie(p)` (une
  // carte refusée), `surOui(p)`, `surNon(p)`. Classes `rl-`, jetons de la forge, aucune couleur d'alerte.
  function rendreRelecture(noeud, sortie, vue) {
    if (!noeud) return noeud;
    vider(noeud);
    var v = vue || {}, s = sortie || {}, h = s.historique || {}, sem = s.semaine || {};
    var tete = el('div', 'rl-tete');
    tete.appendChild(el('h1', 'rl-titre', 'Le coach relit ta semaine'));
    var sous = pluriel(sem.seances || 0, 'séance') + ' \u00b7 ' + pluriel(sem.series || 0, 'série');
    if (v.seche !== null && v.seche !== undefined) sous += ' \u00b7 en sèche' + (v.seche ? ' depuis ' + v.seche : '');
    tete.appendChild(el('p', 'rl-sous', sous));
    noeud.appendChild(tete);
    if (v.point) noeud.appendChild(ligneOuNote(v.point));   // 25/12/2026 — le dernier point des 8 semaines, toujours là
    if (v.message) noeud.appendChild(el('p', 'rl-message', v.message));

    var barres = h.barres || [];
    if (barres.length || h.ratio || h.peu_travailles) {
      var hist = el('section', 'rl-bloc rl-historique');
      hist.appendChild(el('h2', 'rl-h2', 'Mon historique'));
      if (v.fait && v.fait.section === 'historique') hist.appendChild(el('p', 'rl-fait', v.fait.texte));
      barres.forEach(function (b) {
        var l = el('div', 'rl-barre');
        l.setAttribute('data-slug', b.slug);
        var nom = el('span', 'rl-nom', b.nom);
        l.appendChild(nom);
        var kg = el('span', 'rl-kg num');
        kg.appendChild(el('span', 'rl-medaille'));
        kg.appendChild(doc.createTextNode(nombreFr(b.record) + ' '));
        kg.appendChild(el('small', null, 'kg'));
        l.appendChild(kg);
        l.appendChild(el('span', 'rl-detail', b.detail));
        var jauge = el('span', 'rl-jauge');
        var i = el('i');
        i.style.width = Math.max(0, Math.min(100, Math.round(b.jauge * 100))) + '%';
        jauge.appendChild(i);
        l.appendChild(jauge);
        hist.appendChild(l);
      });
      if (barres.length >= 2) hist.appendChild(el('p', 'rl-legende', 'La jauge : chaque record comparé au plus lourd.'));
      if (h.ratio) {
        var p = h.ratio.proposition;
        var c = el('div', 'rl-coach rl-ratio');
        if (p && v.replie && v.replie(p)) {
          c.appendChild(el('p', 'rl-replie', 'Rien ne change.'));
        } else {
          c.appendChild(el('p', 'rl-phrase', h.ratio.phrase));
          c.appendChild(el('p', 'rl-gris', h.ratio.gris));
          if (p) {
            c.appendChild(el('p', 'rl-question', p.phrase));
            c.appendChild(gestesDeRelecture(p, v));
          }
        }
        hist.appendChild(c);
      }
      if (h.peu_travailles) {
        var pt = el('div', 'rl-coach rl-peu');
        pt.appendChild(el('p', 'rl-phrase', h.peu_travailles));
        hist.appendChild(pt);
      }
      noeud.appendChild(hist);
    }

    var semaine = el('section', 'rl-bloc rl-semaine');
    semaine.appendChild(el('h2', 'rl-h2', 'Ma semaine'));
    if (v.fait && v.fait.section === 'semaine') semaine.appendChild(el('p', 'rl-fait', v.fait.texte));
    if ((sem.verifs || []).length) {
      var ok = el('ul', 'rl-ok');
      sem.verifs.forEach(function (t) { ok.appendChild(el('li', null, t)); });
      semaine.appendChild(ok);
    }
    (sem.constats || []).forEach(function (t) { semaine.appendChild(el('p', 'rl-constat', t)); });
    (sem.propositions || []).forEach(function (p) {
      var c = el('div', 'rl-coach rl-retrait');
      c.setAttribute('data-muscle', p.muscle || '');
      if (v.replie && v.replie(p)) {
        c.appendChild(el('p', 'rl-replie', 'Rien ne change.'));
      } else {
        c.appendChild(el('p', 'rl-phrase', p.phrase));
        c.appendChild(el('p', 'rl-question', p.question));
        var chg = el('ul', 'rl-chg');
        (p.lignes || []).forEach(function (l) {
          var li = el('li', null, (v.nommer ? v.nommer(l.exercise_slug) : l.exercise_slug) + ' \u00b7 ' + l.routine + ' : ');
          li.appendChild(el('s', null, String(l.de)));
          li.appendChild(doc.createTextNode(' ' + l.a));
          chg.appendChild(li);
        });
        c.appendChild(chg);
        c.appendChild(gestesDeRelecture(p, v));
      }
      semaine.appendChild(c);
    });
    noeud.appendChild(semaine);
    return noeud;
  }

  // Les deux boutons d'une proposition, libellés par la sortie (R3).
  function gestesDeRelecture(p, v) {
    var g = el('div', 'rl-gestes');
    var oui = el('button', 'rl-oui', p.oui);
    oui.type = 'button';
    oui.addEventListener('click', function () { if (v.surOui) v.surOui(p); });
    var non = el('button', 'rl-non', p.non);
    non.type = 'button';
    non.addEventListener('click', function () { if (v.surNon) v.surNon(p); });
    g.appendChild(oui);
    g.appendChild(non);
    return g;
  }

  // 25/12/2026 — « TON PROCHAIN BLOC : QUEL EFFORT ? » (maquette validée le 25/12/2026) : deux choix, et sous eux ce que change celui qui est coché. Les mots et les charges viennent de
  // `Moteur.questionDEffort`. Toucher un choix ne fait que le cocher (`surChoix(cle)`) : c'est le geste d'à côté qui l'applique.
  function questionDEffort(q, surChoix) {
    var bloc = el('div', 'effort-bloc');
    bloc.setAttribute('role', 'group');
    bloc.setAttribute('aria-label', q.titre);
    bloc.appendChild(el('p', 'cfb-entete', q.titre));
    var dit = el('div', 'effort-dit'), boutons = [];
    var montrer = function (choix) {
      q.options.forEach(function (o, i) {
        var la = o.cle === choix;
        boutons[i].setAttribute('aria-pressed', la ? 'true' : 'false');
        boutons[i].classList.toggle('active', la);
        if (!la) return;
        vider(dit);
        dit.appendChild(el('p', 'cfb-paris', o.detail));
        o.lignes.forEach(function (l) {
          var rg = el('div', 'cfb-ligne');
          rg.appendChild(el('span', 'cfb-nom', l.nom));
          rg.appendChild(el('span', 'cfb-valeur num', l.valeur));
          dit.appendChild(rg);
        });
      });
    };
    q.options.forEach(function (o) {
      var b = el('button', 'effort-choix');
      b.type = 'button';
      b.setAttribute('data-effort', o.cle);
      b.appendChild(el('b', '', o.titre));
      b.appendChild(el('span', '', o.sous));
      b.addEventListener('click', function () { montrer(o.cle); if (surChoix) surChoix(o.cle); });
      boutons.push(b);
      bloc.appendChild(b);
    });
    bloc.appendChild(dit);
    montrer(q.choix);
    return bloc;
  }
  function rendreFeuilleEffort(cible, vue) {
    vider(cible);
    cible.appendChild(questionDEffort(vue.question, vue.surChoix));
    var pied = el('div', 'feuille-menu');
    entreeMenu(pied, 'Garder ce choix', { classe: 'principal', surClic: vue.surRetour });
    cible.appendChild(pied);
    return cible;
  }

  // La carte de fin de bloc (maquette cycles v1, « Fin ») : le titre, « Pendant
  // ce bloc », une rangée par exercice (le nom, puis sa première et sa dernière
  // charge de travail), les paris, le bloc suivant (sa zone en gras), et trois
  // gestes pleine largeur. Aucune phrase n'est écrite ici : le moteur les rédige.
  // 26/12/2026 — ce qui a le plus avancé, sur une image du matériel. Le texte est du vrai texte, posé dessus ; sans l'image (hors ligne), il reste lisible,
  // et la place est la même : rien ne saute quand elle arrive.
  function imageDeFinDeBloc(a) {
    var f = el('div', 'cfb-image'), i = el('img'), t = el('div', 'cfb-image-mots');
    i.alt = '';
    i.decoding = 'async';
    i.addEventListener('error', function () { i.remove(); });
    i.src = '/blocs/' + a.image + '.webp';
    f.appendChild(i);
    t.appendChild(el('p', 'cfb-titre', a.titre));
    t.appendChild(el('p', 'cfb-avance-nom', a.nom));
    var v = el('p', 'cfb-avance');
    v.appendChild(el('b', null, a.valeur));
    v.appendChild(doc.createTextNode(' '));
    v.appendChild(el('strong', null, a.gain));
    v.appendChild(doc.createTextNode(' '));
    v.appendChild(el('span', null, a.quand));
    t.appendChild(v);
    f.appendChild(t);
    return f;
  }
  function carteFinDeBloc(dossier, k, v) {
    var c = el('div', 'carte-fin-bloc');
    c.setAttribute('data-dossier', dossier);
    var a = k.avance && k.avance.image ? k.avance : null;
    c.appendChild(a ? imageDeFinDeBloc(a) : el('p', 'cfb-titre', k.titre));
    poserLeBilanDuBloc(c, k, a ? k.lignes[a.ligne] : null, v.surPrioriteDuBloc);
    if (k.pourquoi) c.appendChild(el('p', 'cfb-paris cfb-pourquoi', k.pourquoi));
    if (k.paris) c.appendChild(el('p', 'cfb-paris', k.paris));
    if (k.pari) c.appendChild(el('p', 'cfb-paris', k.pari));
    if (k.suivant) {
      var p = el('p', 'cfb-suivant');
      var i = k.suivantZone ? k.suivant.indexOf(k.suivantZone) : -1;
      if (i < 0) {
        p.textContent = k.suivant;
      } else {
        p.appendChild(document.createTextNode(k.suivant.slice(0, i)));
        p.appendChild(el('b', '', k.suivantZone));
        p.appendChild(document.createTextNode(k.suivant.slice(i + k.suivantZone.length)));
      }
      c.appendChild(p);
    }
    var gestes = el('div', 'cfb-gestes');
    var bouton = function (classe, texte, fn, ou) {
      var b = el('button', classe, texte);
      b.type = 'button';
      b.addEventListener('click', function () { if (fn) fn(dossier); });
      (ou || gestes).appendChild(b);
    };
    // 193-4 — la proposition de la semaine de mesure (la phrase vient du moteur, la proposition de l'app). Proposée, elle est le geste principal, juste sous sa phrase : la question de l'effort,
    // dessous, ne sert qu'à commencer une phase (27/12/2026, maquette validée).
    if (k.test) {
      c.appendChild(el('p', 'cfb-suivant cfb-test', k.test.phrase));
      bouton('cfb-commencer cfb-faire-test', k.test.faire, v.surFaireTest, c);
    }
    if (k.effort) c.appendChild(questionDEffort(k.effort, function (cle) { if (v.surEffortDuBloc) v.surEffortDuBloc(dossier, cle); }));
    if (k.commencer) bouton(k.test ? 'cfb-apres' : 'cfb-commencer', k.commencer, v.surCommencerBloc);
    if (k.ajuster) bouton('cfb-ajuster', k.ajuster, v.surAjusterBloc);       // 193-2 : une phase ne s'ajuste pas (pas de zone de bloc)
    bouton('cfb-arreter', k.arreter, v.surArreterProgramme);
    // 23/12/2026 (Q29) — une option discrète, présente seulement s'il y a quelque chose à changer (`Generateur.petitsExercicesAChanger`).
    if (k.petits) {
      var pe = el('button', 'cfb-petits', k.petits.lien + ' ›');
      pe.type = 'button';
      pe.addEventListener('click', function () { if (v.surPetitsExercices) v.surPetitsExercices(dossier); });
      gestes.appendChild(pe);
    }
    c.appendChild(gestes);
    return c;
  }

  // LA FEUILLE « CHANGER DES PETITS EXERCICES » : une ligne par exercice, « Garder » choisi partout au départ, « Changer » jusqu'au plafond.
  // Les mots et la liste viennent du générateur ; rien n'est écrit avant le bouton.
  function rendreFeuillePetitsExercices(cible, vue) {
    vider(cible);
    var p = vue.petits, choisis = [];
    var t = el('div', 'feuille-t', p.titre);
    if (vue.dossier) t.appendChild(el('em', '', vue.dossier));
    cible.appendChild(t);
    cible.appendChild(el('p', 'feuille-aide', p.aide));
    var ul = el('ul', 'petits-liste'), compte = el('p', 'feuille-aide petits-compte'), boutons = [];
    compte.setAttribute('aria-live', 'polite');
    var valider = el('button', 'principal petits-valider', p.valider);
    valider.type = 'button';
    var maj = function () {
      boutons.forEach(function (b) {
        var change = choisis.indexOf(b.slug) >= 0;
        b.garder.setAttribute('aria-pressed', change ? 'false' : 'true');
        b.changer.setAttribute('aria-pressed', change ? 'true' : 'false');
        b.changer.disabled = !change && choisis.length >= p.max;
      });
      compte.textContent = vue.compte(choisis.length, p.max);
      valider.disabled = !choisis.length;
    };
    p.exercices.forEach(function (x) {
      var li = el('li', 'petits-ligne');
      li.appendChild(el('p', 'petits-nom', x.nom));
      li.appendChild(el('p', 'petits-vers', '→ ' + x.versNom));
      var g = el('div', 'petits-choix');
      g.setAttribute('role', 'group');
      g.setAttribute('aria-label', x.nom);
      var bouton = function (texte, change) {
        var b = el('button', 'petits-bouton', texte);
        b.type = 'button';
        b.addEventListener('click', function () {
          choisis = choisis.filter(function (s) { return s !== x.slug; });
          if (change) choisis.push(x.slug);
          maj();
        });
        g.appendChild(b);
        return b;
      };
      boutons.push({ slug: x.slug, garder: bouton(p.garder, false), changer: bouton(p.changer, true) });
      li.appendChild(g);
      ul.appendChild(li);
    });
    cible.appendChild(ul);
    cible.appendChild(compte);
    valider.addEventListener('click', function () { if (choisis.length) vue.surChanger(choisis.slice()); });
    cible.appendChild(valider);
    var non = el('button', 'discret petits-garder-tout', p.toutGarder);
    non.type = 'button';
    non.addEventListener('click', function () { vue.surGarder(); });
    cible.appendChild(non);
    var pq = el('details', 'ce-pourquoi');
    pq.appendChild(el('summary', null, 'Pourquoi\u00a0?'));
    pq.appendChild(el('p', 'ce-detail', p.pourquoi));
    cible.appendChild(pq);
    maj();
    return cible;
  }

  // 171 (ECRAN-SAISIE, décision du 25/10/2026) — la fin de cycle EN TÊTE de Saisie (famille A, « à faire »). La MÊME carte
  // que la bibliothèque (`carteFinDeBloc`) : mêmes lignes, mêmes gestes, rien recalculé ici — `items` est la liste des
  // `{ dossier, fin }` que l'app a lue sur `programmeDuDossier`. Sans carte, le conteneur se cache.
  function rendreFinsDeCycleSaisie(cible, items, v) {
    vider(cible);
    if (!items || !items.length) { cible.hidden = true; return cible; }
    cible.hidden = false;
    items.forEach(function (x) {
      if (x.variations || x.fait) cible.appendChild(sectionNouveauBloc(x, v));
      else cible.appendChild(x.bilanTest ? carteBilanTest(x.bilanTest, v) : carteFinDeBloc(x.dossier, x.fin, v));
    });
    return cible;
  }

  // 266 (MOTEUR §9.22 ter) — « NOUVEAU BLOC » : par accessoire à changer, la carte du coach (titre, détail, « Changer » / « Garder … »,
  // « Pourquoi ? » qui déplie le fondement) ; dessous, le « Fait : … » et « Annuler » quand un changement vient d'être écrit.
  // AUCUN texte n'est écrit ici : `x.variations` vient de `Generateur.variationsDuBloc`, `x.fait` de l'app.
  function sectionNouveauBloc(x, v) {
    var c = el('section', 'nouveau-bloc');
    c.setAttribute('data-dossier', x.dossier);
    // L'étiquette vient de la carte (le coach l'écrit : « NOUVEAU BLOC », ou « UNE MARCHE DE PLUS » pour un débutant) ; sans carte, le « Fait : … » seul.
    c.appendChild(el('p', 'nb-etiquette', ((x.variations || [])[0] || {}).etiquette || (x.fait && x.fait.etiquette) || 'NOUVEAU BLOC'));
    (x.variations || []).forEach(function (va) {
      var carte = el('div', 'nb-carte');
      carte.setAttribute('data-slug', va.slug);
      carte.appendChild(el('p', 'nb-titre', va.titre));
      carte.appendChild(el('p', 'nb-detail', va.detail));
      var gestes = el('div', 'nb-gestes');
      var change = el('button', 'principal nb-changer', va.changer);
      change.type = 'button';
      change.addEventListener('click', function () { if (v.surChangerAccessoire) v.surChangerAccessoire(x.dossier, va); });
      var garde = el('button', 'discret nb-garder', va.garder);
      garde.type = 'button';
      garde.addEventListener('click', function () { if (v.surGarderAccessoire) v.surGarderAccessoire(x.dossier, va); });
      gestes.appendChild(change);
      gestes.appendChild(garde);
      carte.appendChild(gestes);
      var pq = el('button', 'discret nb-pourquoi', 'Pourquoi\u00a0?');
      pq.type = 'button';
      pq.setAttribute('aria-expanded', 'false');
      var texte = el('p', 'nb-fondement', va.pourquoi);
      texte.hidden = true;
      pq.addEventListener('click', function () {
        texte.hidden = !texte.hidden;
        pq.setAttribute('aria-expanded', texte.hidden ? 'false' : 'true');
      });
      carte.appendChild(pq);
      carte.appendChild(texte);
      c.appendChild(carte);
    });
    if (x.fait) {
      var f = el('div', 'nb-fait');
      f.appendChild(el('p', 'nb-fait-texte', x.fait.texte));
      if (x.fait.surAnnuler) {
        var an = el('button', 'discret nb-annuler', 'Annuler');
        an.type = 'button';
        an.addEventListener('click', function () { x.fait.surAnnuler(); });
        f.appendChild(an);
      }
      c.appendChild(f);
    }
    return c;
  }

  // LA FEUILLE « FAIRE DE CE DOSSIER UN PROGRAMME » (ou « Ajuster le bloc »),
  // maquette cycles v1, « Créer » : quatre champs (le bloc, sa durée, sa
  // décharge, son début), puis les exercices du bloc — cochés, ils prennent
  // la zone du bloc ; décochés, ils gardent la leur. Rien n'est écrit avant
  // « Lancer le programme ».
  function rendreFeuilleProgramme(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.suite || vue.enCours ? 'Ajuster le bloc' : 'Faire de ce dossier un programme');
    t.appendChild(el('em', '', vue.dossier));
    cible.appendChild(t);
    var champ = function (cle, titre, options, actuel, fn) {
      var r = el('label', 'champ-programme');
      r.appendChild(el('span', 'cp-k', titre));
      var sel = el('select', 'cp-v');
      sel.setAttribute('data-champ', cle);
      options.forEach(function (o, i) {
        var op = el('option', '', o.texte);
        op.value = String(i);
        if (o.valeur === actuel) op.selected = true;
        sel.appendChild(op);
      });
      sel.addEventListener('change', function () { fn(options[Number(sel.value)].valeur); });
      r.appendChild(sel);
      cible.appendChild(r);
    };
    champ('zone', vue.suite ? 'Bloc' : 'Premier bloc', (vue.zones || []).map(function (z) {
      return { valeur: z.cle, texte: z.texte };
    }), vue.zone, vue.surZone);
    if (vue.hypertrophie) {
      // 221 — la phrase du Pourquoi, la baisse de charge dite, et la case de la grosse série.
      cible.appendChild(el('p', 'feuille-aide cp-aide cp-hypertrophie', vue.phraseHypertrophie));
      cible.appendChild(el('p', 'feuille-aide cp-aide cp-charges', 'Tes charges baissent pour faire plus de reps\u00a0: c’est voulu.'));
      var g = el('button', 'case-programme case-grosse' + (vue.grosse ? ' active' : ''));
      g.type = 'button';
      g.setAttribute('aria-pressed', vue.grosse ? 'true' : 'false');
      g.appendChild(el('span', 'cp-nom', (vue.grosse ? '\u2611 ' : '\u2610 ') + 'Garder une grosse série lourde'));
      g.addEventListener('click', function () { vue.surGrosse(!vue.grosse); });
      cible.appendChild(g);
    }
    // Un bloc EN COURS ne change que de zone, de grosse série et d'exercices : la durée, la décharge et le début ne se proposent pas (ils ne s'écriraient pas).
    if (!vue.enCours) {
      champ('semaines', 'Durée du bloc', (vue.semainesPossibles || []).map(function (n) {
        return { valeur: n, texte: n + ' semaines' + (vue.bornesSemaines ? ' (' + vue.bornesSemaines + ')' : '') };
      }), vue.semaines, vue.surSemaines);
      if (vue.recoSemaines) cible.appendChild(noteDeReco(vue.recoSemaines));   // 21/12/2026 — la durée conseillée (pratique de coachs)
      champ('decharge', 'Décharge à la fin', [{ valeur: true, texte: 'Oui, la dernière semaine' }, { valeur: false, texte: 'Non' }],
        vue.decharge, vue.surDecharge);
      if (vue.reco) cible.appendChild(noteDeReco(vue.reco));   // 18/12/2026 — la reco du coach selon le profil (`THReco`)
      if (vue.effort) cible.appendChild(questionDEffort(vue.effort, vue.surEffort));   // 25/12/2026 — la même question que sur la carte de fin de bloc
      champ('debut', 'Début', (vue.debuts || []).map(function (d) { return { valeur: d.cle, texte: d.texte }; }),
        vue.debut, vue.surDebut);
    }
    cible.appendChild(el('p', 'feuille-aide cp-aide',
      'Exercices du bloc — tes mouvements à la barre. Les autres gardent leur zone.'));
    var ex = el('div', 'exercices-programme');
    (vue.exercices || []).forEach(function (e) {
      var b = el('button', 'case-programme' + (e.coche ? ' active' : ''));
      b.type = 'button';
      b.setAttribute('data-slug', e.slug);
      b.setAttribute('aria-pressed', e.coche ? 'true' : 'false');
      b.appendChild(el('span', 'cp-nom', (e.coche ? '\u2611 ' : '\u2610 ') + e.nom));
      b.appendChild(el('span', 'cp-zone', e.coche ? (e.zoneTexte || vue.zoneCourte) : 'sa zone'));
      b.addEventListener('click', function () { vue.surCocher(e.slug); });
      ex.appendChild(b);
    });
    cible.appendChild(ex);
    var err = el('p', 'erreur', vue.erreur || '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var pied = el('div', 'feuille-menu');
    entreeMenu(pied, vue.enCours ? 'Enregistrer' : vue.suite ? 'Commencer le bloc' : 'Lancer le programme',
      { classe: 'principal valider-programme', surClic: vue.surValider });
    entreeMenu(pied, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(pied);
    return cible;
  }

  // Le bloc en cours d'un dossier : son badge, ses exercices, et l'arrêt (que l'app demande avant de le faire, et qui dit alors ce qu'il change).
  function rendreFeuilleBlocEnCours(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.badge);
    t.appendChild(el('em', '', vue.dossier));
    cible.appendChild(t);
    cible.appendChild(el('div', 'pq-sec', 'Exercices du bloc'));
    var l = el('ul', 'cfb-bilan');
    (vue.exercices || []).forEach(function (n) { l.appendChild(el('li', '', n)); });
    cible.appendChild(l);
    if (vue.surAjuster) {
      var pa = el('div', 'feuille-menu');
      entreeMenu(pa, 'Ajuster le bloc', { classe: 'ajuster-bloc', surClic: vue.surAjuster });
      cible.appendChild(pa);
    }
    var pied = el('div', 'feuille-menu');
    entreeMenu(pied, 'Arrêter le programme', { classe: 'danger arreter-programme', surClic: vue.surArreter });
    cible.appendChild(pied);
    return cible;
  }

  // Le mot de la routine qui vient : sur sa carte dans Programme, et à l'accueil quand la séance du jour est faite (« AUJOURD’HUI » sinon).
  var ETIQUETTE_PROCHAINE = 'PROCHAINE SÉANCE';
  // Le « ⋯ » de la carte du jour : une feuille de gestes (`ouvrirMenuAujourdhui`).
  function menuDuJour(vue) {
    var plus = el('button', 'discret prochaine-menu', '\u22ef');
    plus.type = 'button';
    plus.setAttribute('aria-label', 'Autres façons de s’entraîner');
    plus.addEventListener('click', function () { if (vue.surMenu) vue.surMenu(); });
    return plus;
  }
  // 173 (refonte « Vivant ») — « PROCHAINE SÉANCE », en tête de l'accueil : la routine qui suit la dernière faite, son résumé (comme la
  // carte de routine de Saisie) et [Démarrer] — le même démarrage. `vue` : `{ routine, catalogue, temps, enCours, surDemarrer, surReprendre,
  // surAutre }`. Sans routine, le conteneur se cache. Rien n'est calculé ici : l'app a choisi la routine.
  function rendreProchaineSeance(cible, vue) {
    vider(cible);
    // 21/11/2026 — pendant une séance en cours, la carte décrit CETTE séance (`vue.seance` : `{ titre, nbExercices, nbSeries, faites }`,
    // lus par l'app sur la séance) : elle ne nomme plus une routine que « Continuer la séance » ne reprend pas. Pas d'« Autre routine ».
    var enCours = !!(vue && vue.enCours && vue.seance);
    // 16/12/2026 — UNE SÉANCE RESTÉE OUVERTE (`vue.oubliee`, lue par l'app sur `Seance.finOubliee`) : la même carte, la phrase et les gestes
    // de la maquette « Fin d'une séance oubliée ». Rien ne se ferme sans un toucher ; « Terminer à <heure> » est ABSENT d'une séance vide.
    if (enCours && vue.oubliee) {
      var ou = vue.oubliee;
      cible.hidden = false;
      var c3 = el('div', 'prochaine prochaine-oubliee');
      c3.appendChild(el('div', 'prochaine-nom', (vue.seance.titre || 'Séance') + ' est encore ouverte'));
      c3.appendChild(el('div', 'prochaine-meta', ou.phrase));
      var p3 = el('div', 'prochaine-pied prochaine-pied-oubliee');
      function bouton3(classe, texte, choix, surClic) {
        var b = el('button', classe, texte);
        b.type = 'button';
        b.setAttribute('data-choix', choix);
        b.addEventListener('click', function () { if (surClic) surClic(); });
        p3.appendChild(b);
      }
      if (ou.termineA) bouton3('principal prochaine-go', ou.termineA, 'terminer-a', vue.surTerminerA);
      if (ou.termineA) bouton3('discret bloc-large', 'Autre heure', 'autre-heure', vue.surAutreHeure);
      bouton3(ou.termineA ? 'discret bloc-large' : 'principal prochaine-go', 'Reprendre la séance', 'reprendre', vue.surReprendre);
      bouton3('discret bloc-large danger', 'Abandonner', 'abandonner', vue.surAbandonner);
      c3.appendChild(p3);
      cible.appendChild(c3);
      return cible;
    }
    if (enCours) {
      var se = vue.seance;
      cible.hidden = false;
      var c2 = el('div', 'prochaine prochaine-en-cours');
      c2.appendChild(el('div', 'prochaine-eti', 'SÉANCE EN COURS'));
      c2.appendChild(el('div', 'prochaine-nom', se.titre || 'Séance'));
      c2.appendChild(el('div', 'prochaine-meta',
        se.nbExercices + ' exercice' + (se.nbExercices > 1 ? 's' : '') + ' \u00b7 ' + se.faites + '/' + se.nbSeries + ' ' + 'série' + (se.nbSeries > 1 ? 's' : '')));
      var p2 = el('div', 'prochaine-pied');
      var go2 = el('button', 'principal prochaine-go', 'Continuer la séance');
      go2.type = 'button';
      go2.addEventListener('click', function () { if (vue.surReprendre) vue.surReprendre(); });
      p2.appendChild(go2);
      c2.appendChild(p2);
      cible.appendChild(c2);
      return cible;
    }
    var r = vue && vue.routine;
    // Revue de l'app (P1-4) — routines LUES mais aucune à suivre : l'accueil offre quand même de commencer (la séance libre,
    // ou le choix d'une routine), au lieu de se taire (le nom ne dit pas « aucune routine » : il peut y en avoir sans suite déduite). Jamais pendant la lecture des routines (`vue.sansRoutine` est faux).
    if (!r && vue && vue.sansRoutine && vue.surSeanceLibre) {
      cible.hidden = false;
      var cv = el('div', 'prochaine prochaine-vide');
      var tv = el('div', 'prochaine-tete');
      tv.appendChild(el('div', 'prochaine-eti', 'SÉANCE'));
      if (vue.surMenu) tv.appendChild(menuDuJour(vue));
      cv.appendChild(tv);
      cv.appendChild(el('div', 'prochaine-nom', 'Démarrer une séance'));
      var pv = el('div', 'prochaine-pied');
      var gv = el('button', 'principal prochaine-go', 'Séance libre');
      gv.type = 'button';
      gv.addEventListener('click', function () { vue.surSeanceLibre(); });
      pv.appendChild(gv);
      var lv = el('div', 'prochaine-liens');
      var av = el('button', 'discret prochaine-autre', 'Choisir une routine \u203a');
      av.type = 'button';
      av.addEventListener('click', function () { if (vue.surAutre) vue.surAutre(); });
      lv.appendChild(av);
      pv.appendChild(lv);
      cv.appendChild(pv);
      cible.appendChild(cv);
      return cible;
    }
    if (!r) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var carte = el('div', 'prochaine');
    // Navigation PR 2 (maquette J) — « AUJOURD'HUI », et UN « ⋯ » en haut à droite : « J'ai peu de temps », « Autre routine », la séance libre
    // (les mêmes gestes qu'avant, rangés dans un menu ; « Démarrer » reste seul en bas). Le menu est la feuille `rendreFeuilleDeGestes`.
    var tete = el('div', 'prochaine-tete');
    tete.appendChild(el('div', 'prochaine-eti', vue.faiteAujourdhui ? ETIQUETTE_PROCHAINE : 'AUJOURD’HUI'));
    tete.appendChild(menuDuJour(vue));
    carte.appendChild(tete);
    carte.appendChild(el('div', 'prochaine-nom', r.nom));
    var a = R().apercu(r.exercices, vue.catalogue);
    var temps = vue.temps ? vue.temps(r) : null;
    carte.appendChild(el('div', 'prochaine-meta',
      resumeDeRoutine(a, temps) +
      (temps && temps.court ? ' \u00b7 ' + temps.court : '')));
    // 26/12/2026 — la séance qui venait attend (l'autre sport est aujourd'hui ou demain) : dit, et un geste la reprend.
    if (vue.decalage) {
      carte.appendChild(el('p', 'prochaine-attend', vue.decalage.texte));
      var quandMeme = el('button', 'prochaine-quand-meme', vue.decalage.lien);
      quandMeme.type = 'button';
      quandMeme.addEventListener('click', vue.decalage.surClic);
      carte.appendChild(quandMeme);
    }
    var pied = el('div', 'prochaine-pied');
    var go = el('button', 'principal prochaine-go', vue.enCours ? 'Continuer la séance' : 'Démarrer');
    go.type = 'button';
    go.addEventListener('click', function () { if (vue.enCours) { if (vue.surReprendre) vue.surReprendre(); } else if (vue.surDemarrer) vue.surDemarrer(r.id); });
    pied.appendChild(go);
    carte.appendChild(pied);
    if (vue.premiere) {   // 25/12/2026 — avant la toute première séance (`THFichesMachines.premiereSeance`) : un lien sous « Démarrer », jamais une carte
      var bp = el('button', 'prochaine-premiere', vue.premiere.lien);
      bp.type = 'button';
      bp.addEventListener('click', function () { vue.surPremiere(); });
      carte.appendChild(bp);
    }
    if (vue.revient) carte.appendChild(el('p', 'prochaine-revient', vue.revient));   // 26/12/2026 — ce qui revient, dit à un débutant (`THFichesMachines.phraseDeCeQuiRevient`)
    cible.appendChild(carte);
    return cible;
  }

  // « Ta première séance » : à lire chez soi. `vue` : ce que rend `THFichesMachines.premiereSeance`. « Fermer » est celui de la feuille.
  function rendreFeuillePremiereSeance(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.titre);
    if (vue.duree) t.appendChild(el('em', '', vue.duree));
    cible.appendChild(t);
    vue.blocs.forEach(function (b) {
      cible.appendChild(el('div', 'pq-sec', b.titre));
      cible.appendChild(el('p', 'premiere-texte', b.texte));
    });
    cible.appendChild(el('div', 'pq-sec', vue.titreExercices));
    var liste = el('ul', 'premiere-exos');
    vue.exercices.forEach(function (e) {
      var li = el('li', 'premiere-exo');
      var img = el('img', 'fiche-vignette');
      img.alt = '';
      img.addEventListener('error', function () { img.remove(); });   // sans image, la ligne se lit seule, sans vide à gauche
      img.src = e.image;
      li.appendChild(img);
      var tx = el('span', 'fiche-choix-t');
      tx.appendChild(el('b', '', e.nom));
      if (e.geste) tx.appendChild(el('span', '', e.geste));
      li.appendChild(tx);
      liste.appendChild(li);
    });
    cible.appendChild(liste);
    cible.appendChild(el('p', 'premiere-texte', vue.fin));
    return cible;
  }

  // Navigation PR 2 — « 1 chose à faire dans Programme › » : une ligne discrète sous les cartes de S'entraîner (`vue` : `{ libelle, surChoix }`, ou
  // `null` : rien). Elle ne décide rien : l'app compte, le rendu dessine.
  function rendreAFaireDeProgramme(cible, vue) {
    if (!cible) return cible;
    vider(cible);
    if (!vue) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var b = el('button', 'a-faire-ligne', vue.libelle + ' \u203a');
    b.type = 'button';
    b.addEventListener('click', vue.surChoix);
    cible.appendChild(b);
    return cible;
  }

  // Une feuille de gestes : le « ⋯ » d'« Aujourd'hui », le « ＋ » de Programme, le « ⋯ » d'un dossier. L'app décide des entrées (une entrée
  // absente n'est pas là). `vue` : { titre, sous, entrees: [{ classe, libelle, surClic }], surAnnuler }.
  function rendreFeuilleDeGestes(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', vue.titre);
    if (vue.sous) t.appendChild(el('em', '', vue.sous));
    cible.appendChild(t);
    if (vue.note) cible.appendChild(el('p', 'pc-note', vue.note));
    var menu = el('div', 'feuille-menu');
    vue.entrees.forEach(function (x) { entreeMenu(menu, x.libelle, { classe: x.classe, surClic: x.surClic }); });
    if (vue.surAnnuler) entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    return cible;
  }

  // 24/12/2026 — un bilan prêt (`app.js`, `bilanDeLAccueil`) : la carte de l'accueil. « Démarrer » reste le seul bouton plein de l'écran.
  function rendreBilanDeLAccueil(cible, vue) {
    vider(cible);
    cible.hidden = false;
    var carte = el('div', 'niveau-carte bilan-accueil');
    carte.appendChild(el('div', 'niveau-titre', vue.texte));
    carte.appendChild(el('p', 'niveau-gris', 'Tu peux aussi l’ouvrir depuis Profil › Bilans.'));
    var pied = el('div', 'niveau-pied');
    [['Voir', 'btn-sec', vue.surVoir], ['Plus tard', 'discret niveau-lien', vue.surPlusTard]].forEach(function (x) {
      var b = el('button', x[1], x[0]);
      b.type = 'button';
      b.addEventListener('click', function () { x[2](); });
      pied.appendChild(b);
    });
    carte.appendChild(pied);
    cible.appendChild(carte);
    return cible;
  }

  // 272 — LE NIVEAU D'ENTRAÎNEMENT MONTE SEUL. Aucune phrase n'est écrite ici : `THProfil.annonceDeNiveau` les donne.
  // L'annonce de l'accueil (écran A) : un liseré accent, un fait, « Compris », « Voir ce qui change », « Annuler ». `vue.annulee` :
  // le fait qui remplace la carte quand on a annulé (aucun bouton).
  function rendreAnnonceDeNiveau(cible, vue) {
    vider(cible);
    if (!vue || (!vue.annonce && !vue.annulee)) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var carte = el('div', 'niveau-carte');
    if (vue.annulee) {
      carte.appendChild(el('p', 'niveau-fait niveau-annulee', vue.annulee));
      cible.appendChild(carte);
      return cible;
    }
    var a = vue.annonce;
    carte.appendChild(el('div', 'prochaine-eti niveau-surtitre', a.surtitre));
    carte.appendChild(el('div', 'niveau-titre', a.titre));
    if (a.fait) carte.appendChild(el('p', 'niveau-fait', a.fait));
    if (a.suite) carte.appendChild(el('p', 'niveau-fait niveau-suite', a.suite));
    if (a.gris) carte.appendChild(el('p', 'niveau-gris', a.gris));
    var pied = el('div', 'niveau-pied');
    var ok = el('button', 'btn-sec niveau-compris', 'Compris');
    ok.type = 'button';
    ok.addEventListener('click', function () { vue.surCompris(); });
    pied.appendChild(ok);
    if (a.voir) {
      var voir = el('button', 'discret niveau-lien niveau-voir', 'Voir ce qui change');
      voir.type = 'button';
      voir.addEventListener('click', function () { vue.surVoir(); });
      pied.appendChild(voir);
    }
    var annuler = el('button', 'discret niveau-lien niveau-annuler', 'Annuler');
    annuler.type = 'button';
    annuler.addEventListener('click', function () { vue.surAnnuler(); });
    pied.appendChild(annuler);
    carte.appendChild(pied);
    cible.appendChild(carte);
    return cible;
  }

  // « Voir ce qui change » (écran B) : le tableau Avant / Maintenant. Une ligne sans « Avant » (« Tes records ») n'a qu'une cellule.
  function rendreFeuilleNiveau(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Ce qui change'));
    var tab = el('div', 'niveau-tableau');
    var tete = el('div', 'niveau-ligne niveau-tete');
    tete.appendChild(el('span', 'niveau-q', ''));
    tete.appendChild(el('span', 'niveau-av', 'Avant'));
    tete.appendChild(el('span', 'niveau-ap', 'Maintenant'));
    tab.appendChild(tete);
    (vue.lignes || []).forEach(function (l) {
      var r = el('div', 'niveau-ligne');
      r.appendChild(el('span', 'niveau-q', l.quoi));
      r.appendChild(el('span', 'niveau-av', l.avant === null ? '' : l.avant));
      r.appendChild(el('span', 'niveau-ap', l.apres));
      tab.appendChild(r);
    });
    cible.appendChild(tab);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Fermer', { surClic: vue.surFermer });
    cible.appendChild(menu);
    return cible;
  }

  // Écran C (fin d'un import) et « J'ai commencé avant » : la carte « Ton niveau ». `vue.carte` : `THProfil.carteDeNiveauImport` ;
  // `vue.choix` : les niveaux au-dessus, quand « J'ai commencé avant » est ouvert.
  function rendreCarteDeNiveauImport(cible, vue) {
    vider(cible);
    if (!vue || !vue.carte) { cible.hidden = true; return cible; }
    cible.hidden = false;
    var carte = el('div', 'niveau-carte niveau-import');
    carte.appendChild(el('div', 'prochaine-eti niveau-surtitre', 'Mon niveau'));
    carte.appendChild(el('div', 'niveau-titre', vue.carte.titre));
    carte.appendChild(el('p', 'niveau-fait', vue.carte.fait));
    if (vue.reponse) {
      carte.appendChild(el('p', 'niveau-fait niveau-annulee', vue.reponse));
    } else if (vue.choixOuvert) {
      var menu = el('div', 'niveau-choix');
      vue.carte.au_dessus.forEach(function (n) {
        var b = el('button', 'discret niveau-choix-n', n.libelle);
        b.type = 'button';
        b.addEventListener('click', function () { vue.surChoisir(n.cle); });
        menu.appendChild(b);
      });
      carte.appendChild(menu);
    } else {
      var pied = el('div', 'niveau-pied');
      var ok = el('button', 'principal niveau-compris niveau-cest-ca', 'C’est ça');
      ok.type = 'button';
      ok.addEventListener('click', function () { vue.surAccepter(); });
      pied.appendChild(ok);
      if (vue.carte.au_dessus.length) {
        var avant = el('button', 'discret niveau-lien niveau-avant', 'J’ai commencé avant');
        avant.type = 'button';
        avant.addEventListener('click', function () { vue.surCommenceAvant(); });
        pied.appendChild(avant);
      }
      carte.appendChild(pied);
    }
    cible.appendChild(carte);
    return cible;
  }

  // ══ LA FICHE D'UNE ROUTINE, EN LECTURE (23/12/2026, maquette validée, specs/deltas/2026-12-23-fiche-de-routine.md) ══════
  //
  // Une seule fiche, ouverte de Programme et pendant la séance. Elle ne change rien : ni la routine, ni la séance. Aucune charge à
  // faire n'y est dite : le coach la donne le jour même. `vue` : { nom, apercu, temps, telleQuePrevue, lignes: [{ nom, superset, series, repos,
  // derniere, jour, prevision }], enPlus: [{ nom, series, faites }], surDemarrer, surModifier, surPeuDeTemps } ; `prevision` ({ series, prevues }) : avant de démarrer, les
  // séries que le coach gardera aujourd'hui (une reprise), pour que les lignes disent le même compte que l'en-tête ; `jour` : ce que la ligne est
  // devenue dans la séance (`THSeance.routineEtSeance`, `suite` en toutes lettres) ; `exo` : sa ligne du catalogue, pour l'ouvrir. Sans geste (`sur…` absents), la fiche se ferme, c'est tout.
  function rendreFicheRoutine(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'fiche-eti', vue.telleQuePrevue ? 'La routine, telle que prévue' : 'Routine'));
    cible.appendChild(el('div', 'fiche-nom', vue.nom));
    cible.appendChild(el('div', 'fiche-meta', resumeDeRoutine(vue.apercu, vue.temps)));
    if (vue.pasEnregistree) cible.appendChild(el('div', 'fiche-ecart', 'Tes modifications ne sont pas enregistrées. « Modifier » les retrouve.'));
    if (vue.temps && vue.temps.texte) cible.appendChild(el('div', 'fiche-meta', vue.temps.texte));
    var liste = el('div', 'fiche-liste');
    vue.lignes.forEach(function (x) {
      var j = x.jour;
      var g = ligneDeFiche(liste, x, vue, (x.superset ? 'Superset ' + x.superset + ' \u00b7 ' : '') + resumeStructure(x.series, x.repos),
        j && !j.retire ? j : null, j && j.retire ? ' retire' : '');
      var ecart = j || x.prevision ? texteEcartDuJour(j || x.prevision) : null;
      if (x.derniere) g.appendChild(el('div', 'fiche-sous', texteDerniereFois(x.derniere)));
      if (ecart) g.appendChild(el('div', 'fiche-ecart', ecart));
    });
    cible.appendChild(liste);
    if (vue.enPlus && vue.enPlus.length) {
      cible.appendChild(el('div', 'fiche-eti fiche-plus', 'En plus aujourd\u2019hui'));
      var plus = el('div', 'fiche-liste');
      vue.enPlus.forEach(function (x) { ligneDeFiche(plus, x, vue, pluriel(x.series, 'série'), x, ''); });
      cible.appendChild(plus);
    }
    if (!vue.surDemarrer) return cible;
    var pied = el('div', 'fiche-pied');
    [['principal fiche-demarrer', 'Démarrer', vue.surDemarrer], ['discret fiche-modifier', 'Modifier', vue.surModifier],
     ['discret peu-de-temps', 'J\u2019ai peu de temps', vue.surPeuDeTemps]].forEach(function (b) {
      if (!b[2]) return;
      var n = el('button', b[0], b[1]);
      n.type = 'button';
      n.addEventListener('click', b[2]);
      pied.appendChild(n);
    });
    cible.appendChild(pied);
    return cible;
  }
  // Une ligne : l'image du geste (`vue.voir`, hors séance seulement), le nom, sa structure, et l'avancement à droite (« 2/4 », « ✓ » quand tout est fait). Rend la colonne de gauche.
  // 30/12/2026 (maquette validée) — le nom SOULIGNÉ ouvre la page de l'exercice (`vue.surExercice`), l'image montre le geste : ici on lit, rien ne se choisit.
  function ligneDeFiche(liste, x, vue, structure, compte, classe) {
    var fini = !!compte && compte.series > 0 && compte.faites >= compte.series;
    var r = el('div', 'fiche-ligne' + classe + (fini ? ' fait' : ''));
    var g = el('div', 'fiche-g'), ouvre = !!x.exo && typeof vue.surExercice === 'function';
    if (vue.voir && x.exo) r.appendChild(vignetteDuGeste(x.exo, vue.voir));
    var nom = el(ouvre ? 'button' : 'div', 'fiche-exo' + (ouvre ? ' ouvre' : ''), x.nom);
    if (ouvre) { nom.type = 'button'; nom.addEventListener('click', function () { vue.surExercice(x.exo.slug); }); }
    g.appendChild(nom);
    g.appendChild(el('div', 'fiche-sous', structure));
    r.appendChild(g);
    if (compte && compte.series) {
      var e = el('div', 'fiche-etat num', fini ? '\u2713' : compte.faites + '/' + compte.series);
      e.setAttribute('aria-label', M().avancementDeSeance(compte.faites, compte.series));
      r.appendChild(e);
    }
    liste.appendChild(r);
    return g;
  }
  // Un fait du jour, jamais un reproche ; `null` quand la séance suit la routine.
  function texteEcartDuJour(j) {
    if (j.retire) return 'Retiré aujourd\u2019hui';
    if (j.suite) return 'Aujourd\u2019hui : ' + j.suite + (j.entier ? ' à la place' : ' prend la suite');
    if (j.series !== j.prevues) return 'Aujourd\u2019hui : ' + pluriel(j.series, 'série') + ' au lieu de ' + j.prevues;
    return null;
  }

  // Programme pendant une séance : la ligne qui y ramène, toute la ligne se touche. `vue` : { titre, sous, surReprendre } ou `null`.
  function rendreSeanceAReprendre(cible, vue) {
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return cible;
    var b = el('button', 'seance-a-reprendre');
    b.type = 'button';
    var g = el('span', 'sar-g');
    g.appendChild(el('span', 'sar-nom', vue.titre));
    g.appendChild(el('span', 'sar-sous', vue.sous));
    b.appendChild(g);
    b.appendChild(el('span', 'sar-go', 'Reprendre \u203a'));
    b.addEventListener('click', vue.surReprendre);
    cible.appendChild(b);
    return cible;
  }

  // Une routine de la bibliothèque : sa carte et ses actions.
  function rangeeDeRoutine(r, v) {
    var carte = el('button', 'routine');
    carte.type = 'button';
    // Maquette du 16/12 : un seul « Démarrer » ambre, sur la prochaine routine (`vue.idProchaine`, la même que la carte de l'accueil).
    var estProchaine = !v.reorganiser && v.idProchaine && v.idProchaine === r.id;
    if (estProchaine) carte.appendChild(el('div', 'routine-eti', ETIQUETTE_PROCHAINE));
    carte.appendChild(el('div', 'routine-nom', r.nom));
    // ⚠️ « 3 × 8 » A DISPARU AU CHANTIER 43, LES CHAUFFES AU 44
    // (§7 septendecies.1). Depuis `v2_042_routine_sets` les lignes d'un
    // exercice ne sont plus identiques, donc « 3 séries × 8 reps » ne veut
    // plus rien dire. Le chantier 43 avait ajouté « + 5 de chauffe » pour
    // lever une ambiguïté de compte : **le détail est inutile dans un
    // résumé**, il se voit en ouvrant la routine.
    //
    // Reste ce qui se compare d'une routine à l'autre : ses exercices et sa durée.
    var a = R().apercu(r.exercices, v.catalogue);
    var temps = v.temps ? v.temps(r) : null;
    // 26/12/2026 (écrans légers) — « 6 exercices · environ 58 min » : le compte des séries et d'où vient la durée se lisent dans la routine ouverte.
    // La durée est lue sur `vue.temps`, jamais calculée ici ; 60-2b — « Ça varie » : celle qui dépasse la durée visée s'écrit en couleur du coach.
    var meta = el('div', 'routine-meta', exercicesDeLApercu(a));
    if (temps && temps.court) {
      meta.appendChild(doc.createTextNode(' \u00b7 '));
      meta.appendChild(el('span', 'routine-duree' + (temps.ambre ? ' depasse' : ''), temps.court));
    }
    carte.appendChild(meta);
    if (v.pasEnregistree && v.pasEnregistree(r)) carte.appendChild(el('div', 'routine-attente', 'Modifiée, pas enregistrée'));
    // 23/12/2026 — ce que la routine contient se lit sans l'ouvrir (deux lignes au plus, la suite dans sa fiche). Pas pendant qu'on range.
    var noms = v.noms && !v.reorganiser ? v.noms(r) : '';
    if (noms) carte.appendChild(el('div', 'routine-noms', noms));
    carte.disabled = !!v.reorganiser;
    carte.addEventListener('click', function () { if (!v.reorganiser && v.surChoix) v.surChoix(r.id); });

    var rangee = el('div', 'routine-rangee' + (v.reorganiser ? ' reorg' : '') + (estProchaine ? ' prochaine-routine' : ''));
    // ⚠️ L'IDENTIFIANT ENTRE DANS LE DOM (ch. 46). Il ne vivait que dans la
    // fermeture du gestionnaire de clic ; un réordonnancement doit pouvoir
    // relire l'ordre AFFICHÉ, donc les rangées portent leur clé.
    rangee.setAttribute('data-cle', r.id);
    if (v.reorganiser) rangee.appendChild(poignee());
    rangee.appendChild(carte);
    // Démarrer est l'action principale d'une routine ; la modifier est
    // secondaire. Deux cibles distinctes plutôt qu'un menu : on part
    // s'entraîner plus souvent qu'on ne remanie. La carte ouvre la fiche de la
    // routine, en lecture ; « Modifier » et « J'ai peu de temps » y vivent.
    //
    // ⚠️ MAIS PAS PENDANT QU'ON RANGE. En mode réorganisation, « Démarrer »
    // est une sortie d'écran à un pouce de la poignée : le garder ferait
    // partir une séance sur un geste raté. La carte, elle, cesse aussi
    // de s'ouvrir — pour la même raison. Séance en cours (pas de `surDemarrer`) : on consulte.
    if (!v.reorganiser && v.surDemarrer) {
      var actions = el('div', 'routine-actions');
      var go = el('button', 'demarrer', 'Démarrer');
      go.type = 'button';
      go.addEventListener('click', function () { v.surDemarrer(r.id); });
      actions.appendChild(go);
      rangee.appendChild(actions);
    }
    return rangee;
  }

  // ⚠️ LE MENU D'UN EXERCICE DE ROUTINE — les cinq gestes du §7 duodecies.2, et
  // rien d'autre. Il passe par `entreeMenu`, comme les menus de la séance : une
  // entrée par geste, en toutes lettres, et ce qui n'a pas de sens ici est
  // GRISÉ plutôt qu'absent — « Monter » sur le premier reste à sa place, sinon
  // les entrées bougent d'une carte à l'autre.
  function rendreFeuilleExoRoutine(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Exercice');
    t.appendChild(el('em', '', vue.nom));
    cible.appendChild(t);

    var menu = el('div', 'feuille-menu');
    // ES §7 quindecies.8 (60-3) — la feuille de « Machine prise », sans « Plus tard ».
    if (vue.surRemplacer) entreeMenu(menu, 'Changer d’exercice', { surClic: vue.surRemplacer });
    // 60-4 (ES §7 quindecies.9) — à côté de « Remplacer » : refuser l'exercice, c'est le dire une fois.
    if (vue.surNeVeuxPas) entreeMenu(menu, 'Je n\u2019en veux pas', { surClic: vue.surNeVeuxPas });
    // 18/12/2026 — « Séries plus légères » : seulement sur une barre que la fiche de spécialité permet (`Moteur.propositionDeReculs`).
    if (vue.surReculs) entreeMenu(menu, 'Séries plus légères', { classe: 'menu-reculs', surClic: vue.surReculs });
    entreeMenu(menu, 'Grouper avec le suivant',
      { surClic: vue.surGrouper, desactive: !vue.peutGrouper });
    entreeMenu(menu, 'Dégrouper',
      { surClic: vue.surDegrouper, desactive: !vue.estGroupe });
    // ⚠️ IDEM ICI (§7 vicies.1) : une entrée au lieu de deux, et le mode fait
    // le reste. L'éditeur gagne au passage le repli et le glissement, qu'il
    // n'avait pas — le même `blocReplie` que la séance, simplement demandé.
    entreeMenu(menu, 'Réorganiser…', { surClic: vue.surReorganiser,
      desactive: !vue.surReorganiser });
    // ⚠️ « MODIFIER LES PARAMÈTRES » EST PARTI AVEC SA FEUILLE (ch. 43). Séries
    // et reps se tapent sur la ligne ; le repos a son propre bouton sous le nom,
    // le même qu'en séance. Une entrée qui ouvrirait la feuille du repos ferait
    // deux chemins vers le même réglage, dont un plus long.
    cible.appendChild(menu);

    var sup = el('div', 'feuille-menu');
    entreeMenu(sup, 'Supprimer l’exercice',
      { classe: 'danger', surClic: vue.surSupprimer });
    cible.appendChild(sup);
    return cible;
  }

  // Les résultats du catalogue. 237 entrées, des noms qui vont jusqu'à
  // « Curl Poignets Paumes vers le Haut Assis » : le nom passe sur deux lignes
  // plutôt que d'être tronqué (ECRAN-SAISIE §7 bis.2).
  // 60-4 — `ecartes` (des slugs) : un exercice écarté porte la mention « écarté » (ES §7 quindecies.9) ; l'app l'a
  // déjà rangé en fin de liste.
  // 67B — `decrire(e)` : la sous-ligne « Machine · Grand dorsal » de chaque résultat (ES §7 quindecies.10), écrite par
  // l'app ; absente ou vide, rien.
  // 126 (ES §7 quindecies.11) — `mentions(e)` : les autres mentions (« Pas dans Ma salle », « Déjà dans la routine »),
  // décidées par l'app ; chacune sa ligne `resultat-mention`, sous « écarté ».
  // 26/12/2026 (delta `2026-12-26-voir-le-geste.md`) — `voir` : { surVoir(exo), image(slug) → adresse ou null, sexe }, donné par l'app dans
  // Programme seulement. La petite image du geste passe à gauche de la ligne et ouvre la vue du geste ; la ligne choisit, comme avant.
  function ligneDeResultat(e, surChoix, ecarte, sous, autres, voir) {
    var ligne = boutonResultat(e, surChoix, ecarte, sous, autres);
    if (!voir) return ligne;
    var l = el('div', 'resultat-ligne');
    l.appendChild(vignetteDuGeste(e, voir));
    l.appendChild(ligne);
    return l;
  }
  // Les parties du corps à plat d'une liste de muscles, et la vue où elles se voient en petit : le côté et la moitié (haut ou bas) qui
  // portent le premier muscle dessiné. `null` sans partie dessinée.
  function partiesDesMuscles(muscles) {
    return racine.THSilhouettes.PARTIES.filter(function (p) { return p.muscles.some(function (m) { return (muscles || []).indexOf(m) >= 0; }); })
      .map(function (p) { return p.cle; });
  }
  var PARTIES_DE_DOS = ['trapezes', 'triceps', 'dos', 'bas_du_dos', 'fessiers', 'ischio_jambiers', 'mollets'];
  var PARTIES_DU_BAS = ['fessiers', 'adducteurs', 'quadriceps', 'ischio_jambiers', 'mollets'];
  function petiteVue(sexe, muscles) {
    var p = (muscles || []).reduce(function (trouve, m) { return trouve || partiesDesMuscles([m])[0] || null; }, null);
    if (!p) return null;
    var S = racine.THSilhouettes, cote = PARTIES_DE_DOS.indexOf(p) >= 0 ? 'arriere' : 'avant';
    var v = S.VUES[S.sexeValide(sexe) + '_' + cote].vb.split(' ').map(Number);
    return { cote: cote, cadre: [v[0], v[1] + Math.round(v[3] * (PARTIES_DU_BAS.indexOf(p) >= 0 ? 0.39 : 0.09)), v[2], v[2]].join(' ') };
  }
  // Les muscles d'un exercice sur le corps à plat : `petit`, la moitié qui les porte ; sinon le corps entier, d'un côté.
  function dessinDesMuscles(e, sexe, cote, cadre) {
    var S = racine.THSilhouettes, v = S.VUES[S.sexeValide(sexe) + '_' + cote];
    var prim = partiesDesMuscles(e.muscles_primaires), sec = partiesDesMuscles(e.muscles_secondaires);
    var d = svg('svg', 'bh', { viewBox: cadre || v.vb, focusable: 'false', 'aria-hidden': 'true' });
    d.appendChild(svg('path', 'bh-o', { d: v.o }));
    d.appendChild(svg('path', 'bh-n', { d: v.n }));
    Object.keys(v.r).forEach(function (p) {
      d.appendChild(svg('path', 'geste-m' + (prim.indexOf(p) >= 0 ? ' geste-prim' : sec.indexOf(p) >= 0 ? ' geste-sec' : ''), { d: v.r[p] }));
    });
    return d;
  }
  function petitDessin(e, sexe) {
    var p = racine.THSilhouettes ? petiteVue(sexe, e.muscles_primaires) : null;
    if (p) return dessinDesMuscles(e, sexe, p.cote, p.cadre);
    var d = svg('svg', 'geste-vide', { viewBox: '0 0 48 48', focusable: 'false', 'aria-hidden': 'true' });
    d.appendChild(svg('path', null, { d: 'M15 17h18M15 24h18M15 31h11' }));
    return d;
  }
  function vignetteDuGeste(e, voir) {
    var b = el('button', 'geste-vignette'), cadre = el('span', 'geste-cadre'), src = voir.image(e.slug);
    b.type = 'button';
    b.setAttribute('data-geste', e.slug);
    b.setAttribute('aria-label', 'Voir le geste\u00a0: ' + (e.nom || e.slug));
    if (src) {
      var i = el('img');
      i.alt = '';
      i.loading = 'lazy';
      i.decoding = 'async';
      // Hors ligne et jamais vue : les muscles prennent la place, sans un mot.
      i.addEventListener('error', function () { b.classList.remove('bouge'); vider(cadre); cadre.appendChild(petitDessin(e, voir.sexe)); });
      i.src = src;
      cadre.appendChild(i);
      b.classList.add('bouge');
    } else cadre.appendChild(petitDessin(e, voir.sexe));
    b.appendChild(cadre);
    b.addEventListener('click', function () { voir.surVoir(e); });
    return b;
  }

  // LA VUE DU GESTE, dans la même fenêtre que la liste : le nom, l'image (ou les muscles), ce qui travaille, les étapes écrites, et UN bouton
  // qui choisit. Les étapes sont là tout de suite ; `scene` est rendue pour que l'app y monte le mouvement, qui prend la place de l'image.
  //   vue : { exo, nom, mentions, image, sexe, muscles: [[mot, muscles, classe]], aussi: [{ exo, libelle }], comment, choisir, surChoisir, surVoir(exo), surRetour }
  function rendreGeste(cible, vue) {
    vider(cible);
    var e = vue.exo, tete = el('div', 'fiche-exo-tete'), r = el('button', 'fiche-exo-retour' + (vue.parDessus ? ' refus-feuille' : ''), '\u2039 Retour');   // `parDessus` : une autre vue attend dans la feuille, « Fermer » la perdrait
    r.type = 'button';
    r.addEventListener('click', vue.surRetour);
    tete.appendChild(r);
    tete.appendChild(el('h3', 'fiche-exo-nom', vue.nom));
    cible.appendChild(tete);
    var d = el('div', 'geste-defile'), scene = null;
    if (vue.image || (e.muscles_primaires || []).length) {
      scene = el('div', 'geste-scene');
      var muscles = el('div', 'geste-muscles');
      if (racine.THSilhouettes) ['avant', 'arriere'].forEach(function (c) { muscles.appendChild(dessinDesMuscles(e, vue.sexe, c)); });
      scene.appendChild(muscles);
      if (vue.image) {
        var i = el('img', 'geste-image');
        i.alt = '';
        i.addEventListener('load', function () { scene.classList.add('vue'); });
        i.src = vue.image;
        scene.appendChild(i);
      }
      d.appendChild(scene);
    }
    (vue.mentions || []).forEach(function (m) { d.appendChild(el('p', 'resultats-plus', m)); });
    var leg = el('ul', 'thm-leg');
    vue.muscles.forEach(function (m) {
      if (!m[1]) return;
      var li = el('li');
      li.appendChild(el('i', m[2]));
      li.appendChild(el('b', null, m[0]));
      li.appendChild(el('span', null, m[1]));
      leg.appendChild(li);
    });
    if (leg.childNodes.length) d.appendChild(leg);
    if (vue.aussi.length) {
      var a = el('p', 'geste-aussi', 'Voir aussi\u00a0: ');
      vue.aussi.forEach(function (x, k) {
        if (k) a.appendChild(doc.createTextNode(', '));
        var b = el('button', 'geste-lien', x.libelle);
        b.type = 'button';
        b.addEventListener('click', function () { vue.surVoir(x.exo); });
        a.appendChild(b);
      });
      d.appendChild(a);
    }
    if (vue.comment) rendreCommentExo(d, { comment: vue.comment });
    cible.appendChild(d);
    if (vue.choisir) {   // absent : on regarde seulement (la carte du coach, sur l'accueil)
      var c = el('button', 'principal geste-choisir', vue.choisir);
      c.type = 'button';
      c.addEventListener('click', vue.surChoisir);
      cible.appendChild(c);
    }
    r.focus();
    return scene;
  }
  // En économie de données, le mouvement ne part pas seul : un bouton le propose, avec son poids.
  function proposerLeMouvement(scene, poids, surClic) {
    var b = el('button', 'geste-bouge', 'Voir le mouvement');
    b.type = 'button';
    b.appendChild(el('small', null, poids));
    b.addEventListener('click', function () { b.remove(); surClic(); });
    scene.parentNode.insertBefore(b, scene.nextSibling);
  }
  function boutonResultat(e, surChoix, ecarte, sous, autres) {
    var b = el('button', 'resultat', e.nom || e.slug);
    // 268 (E) — CE QU'ON Y TAPE, à droite, écrit comme les en-têtes de la grille (« KG · REPS », « DURÉE ») : on le sait avant d'ajouter.
    var mesure = M().libelleDeMesure(e);
    if (mesure) { b.classList.add('a-mesure'); b.appendChild(el('span', 'resultat-mesure', mesure)); }
    if (sous) b.appendChild(el('small', 'resultat-sous', sous));
    if (ecarte.indexOf(e.slug) >= 0) b.appendChild(el('small', 'resultat-mention', 'écarté'));
    (autres || []).forEach(function (m) {
      if (m) b.appendChild(el('small', m === M().ETIQUETTE_NOUVEAU ? 'resultat-mention resultat-nouveau' : 'resultat-mention', m));
    });
    b.type = 'button';
    b.addEventListener('click', function () { surChoix(e); });
    return b;
  }
  function rendreResultatsExo(cible, exercices, surChoix, ecartes, decrire, mentions, voir) {
    vider(cible);
    var liste = exercices || [];
    var ecarte = ecartes || [];
    if (!liste.length) {
      cible.appendChild(el('p', 'vide', 'Aucun exercice ne correspond.'));
      return;
    }
    liste.forEach(function (e) {
      cible.appendChild(ligneDeResultat(e, surChoix, ecarte, typeof decrire === 'function' ? decrire(e) : '',
        typeof mentions === 'function' ? mentions(e) : [], voir));
    });
  }

  // CHOISIR UN EXERCICE (11/12/2026, ECRAN-SAISIE §7 quindecies.13, maquette `maquette-choix-exercice-v2.html`) — LES
  // RÉSULTATS PAR REGROUPEMENT. Rien n'est calculé ici : l'app range (`Routines.chercherParRegroupement`) et écrit les
  // libellés. Une ligne `seul` est le bouton d'un exercice, comme avant (`.resultat`). Une ligne `regroupement` : le
  // bouton qui ouvre la fiche (`.resultat-regroupement`, son nom et « N variantes · matériels »), puis tes variantes en
  // puces (un toucher chacune), ou, dépliée, les exercices trouvés (des `.resultat`) et « Toute la fiche (N) ».
  //   vue : { lignes: [{ type: 'seul', exo, sous, mentions } | { type: 'regroupement', nom, sous, aria, puces: [{ exo,
  //           libelle, mention }], deplies: [{ exo, sous, mentions }], plus }], surChoix(exo), surOuvrir(nom), ecartes }
  function pucesExo(puces, surChoix) {
    var rangee = el('div', 'puces-exo');
    (puces || []).forEach(function (p) {
      var b = el('button', 'puce-exo' + (p.faite ? ' faite' : ''), p.libelle);
      b.type = 'button';
      b.setAttribute('aria-label', (p.exo.nom || p.exo.slug) + (p.mention ? ', ' + p.mention : ''));
      if (p.mention) b.appendChild(el('small', 'puce-exo-mention', p.mention));
      b.addEventListener('click', function () { surChoix(p.exo); });
      rangee.appendChild(b);
    });
    return rangee;
  }
  function rendreRegroupementsExo(cible, vue) {
    vider(cible);
    var v = vue || {};
    var ecarte = v.ecartes || [];
    if (!(v.lignes || []).length) {
      cible.appendChild(el('p', 'vide', 'Aucun exercice ne correspond.'));
      return;
    }
    v.lignes.forEach(function (l) {
      if (l.type === 'seul') {
        cible.appendChild(ligneDeResultat(l.exo, v.surChoix, ecarte, l.sous || '', l.mentions || [], v.voir));
        return;
      }
      var bloc = el('div', 'regroupement-exo');
      var b = el('button', 'resultat-regroupement');
      b.type = 'button';
      b.setAttribute('data-regroupement', l.nom);
      b.setAttribute('aria-label', l.aria || l.nom);
      b.appendChild(el('span', 'regroupement-nom', l.nom));
      if (l.sous) b.appendChild(el('small', 'resultat-sous', l.sous));
      b.addEventListener('click', function () { v.surOuvrir(l.nom); });
      if (v.voir && l.exemple) {
        var tete = el('div', 'resultat-ligne');
        tete.appendChild(vignetteDuGeste(l.exemple, v.voir));
        tete.appendChild(b);
        bloc.appendChild(tete);
      } else bloc.appendChild(b);
      if ((l.puces || []).length) bloc.appendChild(pucesExo(l.puces, v.surChoix));
      if ((l.deplies || []).length) {
        var d = el('div', 'regroupement-deplie');
        l.deplies.forEach(function (x) { d.appendChild(ligneDeResultat(x.exo, v.surChoix, ecarte, x.sous || '', x.mentions || [], v.voir)); });
        if (l.plus) {
          var t = el('button', 'regroupement-tout', 'Toute la fiche (' + l.plus + ')');
          t.type = 'button';
          t.addEventListener('click', function () { v.surOuvrir(l.nom); });
          d.appendChild(t);
        }
        bloc.appendChild(d);
      }
      cible.appendChild(bloc);
    });
  }

  // 30/12/2026 (delta `2026-12-30-mon-exercice.md`) — sous les résultats d'une recherche tapée : « Pas dans la liste ? Ajouter mon exercice ».
  function rendreLienMonExercice(cible, surClic) {
    var b = el('button', 'regroupement-tout ajouter-mon-exercice', 'Pas dans la liste\u00a0? Ajouter mon exercice');
    b.type = 'button';
    b.addEventListener('click', surClic);
    cible.appendChild(b);
  }
  // « Aucun nom exact. Peut-être : », puis les exercices, comme d'habitude ; sans aucun, la phrase d'avant.
  function rendrePeutEtre(cible, vue) {
    if (!vue.exercices.length) return rendreResultatsExo(cible, []);
    rendreResultatsExo(cible, vue.exercices, vue.surChoix, vue.ecartes, vue.decrire, vue.mentions, vue.voir);
    cible.insertBefore(el('p', 'resultats-groupe', 'Aucun nom exact. Peut-être\u00a0:'), cible.firstChild);
  }
  // « Mon exercice » : son nom, celui qui lui ressemble (jamais choisi d'avance), ce qui en est repris.
  //   vue : { nom, max, voisin: nom | null, resume, bouton, verdict(nom) -> texte du refus ou null, surNom, surVoisin, surAjouter, surAnnuler }
  function rendreMonExercice(cible, vue) {
    vider(cible);
    cible.appendChild(el('h3', 'fiche-exo-nom', 'Mon exercice'));
    var saisi = vue.nom;
    cible.appendChild(champTexte('Nom', vue.nom, { max: vue.max, garde: true }, function (v) { saisi = v; vue.surNom(v); maj(); }));
    var refus = el('p', 'erreur', '');
    refus.setAttribute('role', 'status');
    cible.appendChild(refus);
    cible.appendChild(el('p', 'mon-exercice-etiquette', 'Il ressemble à'));
    cible.appendChild(el('p', 'mon-exercice-aide', 'Celui qui fait travailler les mêmes muscles.'));
    var v = el('button', 'mon-exercice-voisin');
    v.type = 'button';
    v.appendChild(el('span', '', vue.voisin || 'Aucun pour l\u2019instant'));
    v.appendChild(el('b', '', vue.voisin ? 'Changer' : 'Choisir'));
    v.addEventListener('click', vue.surVoisin);
    cible.appendChild(v);
    if (vue.resume) cible.appendChild(el('p', 'mon-exercice-aide', vue.resume));
    var b = el('button', 'principal', vue.bouton);
    b.type = 'button';
    b.addEventListener('click', function () { if (!b.disabled) { b.disabled = true; vue.surAjouter(saisi); } });
    cible.appendChild(b);
    var a = el('button', 'btn-sec mon-exercice-annuler', 'Annuler');
    a.type = 'button';
    a.addEventListener('click', vue.surAnnuler);
    cible.appendChild(a);
    cible.appendChild(el('p', 'mon-exercice-aide', 'Les autres ne voient pas son nom. Nous, on lit le nom, le matériel et les muscles pour compléter la liste. N\u2019y mets rien de personnel.'));
    function maj() {
      var r = vue.verdict(saisi);
      refus.textContent = saisi ? r || '' : '';
      refus.hidden = !refus.textContent;
      b.disabled = !!r || !vue.voisin;
    }
    maj();
  }
  // « Renommer » un exercice à soi.
  function rendreFeuilleRenommerExercice(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Renommer'));
    var saisi = vue.nom, champs = el('div', 'champs-fin');
    champs.appendChild(champTexte('Nom', vue.nom, { max: vue.max }, function (v) { saisi = v; maj(); }));
    cible.appendChild(champs);
    var err = el('p', 'erreur', '');
    err.setAttribute('role', 'alert');
    cible.appendChild(err);
    var menu = el('div', 'feuille-menu');
    var b = el('button', 'principal', 'Renommer');
    b.type = 'button';
    b.addEventListener('click', function () { if (!b.disabled) vue.surRenommer(saisi); });
    menu.appendChild(b);
    entreeMenu(menu, 'Annuler', { surClic: vue.surAnnuler, refus: true });
    cible.appendChild(menu);
    function maj() { var r = vue.verdict(saisi); err.textContent = r || ''; b.disabled = !!r; }
    maj();
  }
  // Le « ⋯ » de la fiche d'un exercice à soi : une ligne éteinte dit pourquoi.
  function rendreMenuMonExercice(cible, vue) {
    vider(cible);
    var t = el('div', 'feuille-t', 'Mon exercice');
    t.appendChild(el('em', '', vue.nom));
    cible.appendChild(t);
    var menu = el('div', 'feuille-menu');
    entreeMenu(menu, 'Renommer', { surClic: vue.surRenommer });
    entreeMenu(menu, 'Changer l\u2019exercice qui lui ressemble', { surClic: vue.surVoisin }).appendChild(el('small', 'mon-exercice-sous', vue.sousVoisin));
    var s = entreeMenu(menu, 'Supprimer', vue.impossible ? { desactive: true } : { classe: 'danger', surClic: vue.surSupprimer });
    if (vue.impossible) s.appendChild(el('small', 'mon-exercice-sous', vue.impossible));
    cible.appendChild(menu);
  }

  // LA FICHE D'UN EXERCICE, dans la même fenêtre : « ‹ Retour », son nom, puis ses sections — des puces (« Tes
  // variantes »), ou des lignes de variante (une ligne d'un seul exercice est un `.resultat` ; sinon son titre et ses
  // puces de matériel). Une échelle se lit en lignes numérotées (« Marche 2 sur 5 », écrit). Rien n'est calculé ici.
  //   vue : { nom, sous, sections: [{ titre, puces } | { titre, lignes: [{ titre, exo, sous, mentions, puces }] }],
  //           toutes: libellé ou null, surToutes(), surRetour(), surChoix(exo), ecartes }
  function rendreFicheExo(cible, vue) {
    vider(cible);
    var v = vue || {};
    var ecarte = v.ecartes || [];
    var tete = el('div', 'fiche-exo-tete');
    var r = el('button', 'fiche-exo-retour', '‹ Retour');
    r.type = 'button';
    r.addEventListener('click', v.surRetour);
    tete.appendChild(r);
    var h = el('h3', 'fiche-exo-nom', v.nom);
    tete.appendChild(h);
    cible.appendChild(tete);
    if (v.sous) cible.appendChild(el('p', 'compte-exo', v.sous));
    (v.sections || []).forEach(function (sec) {
      if (sec.titre) cible.appendChild(el('p', 'resultats-groupe', sec.titre));
      if (sec.puces) { cible.appendChild(pucesExo(sec.puces, v.surChoix)); return; }
      (sec.lignes || []).forEach(function (l) {
        if (l.exo) { cible.appendChild(ligneDeResultat(l.exo, v.surChoix, ecarte, l.sous || '', l.mentions || [], v.voir)); return; }
        var d = el('div', 'variante-exo'), dedans = d;
        if (v.voir && l.puces.length) {
          d.classList.add('resultat-ligne');
          d.appendChild(vignetteDuGeste(l.puces[0].exo, v.voir));
          dedans = d.appendChild(el('div', 'variante-exo-corps'));
        }
        dedans.appendChild(el('span', 'variante-exo-nom', l.titre));
        dedans.appendChild(pucesExo(l.puces, v.surChoix));
        cible.appendChild(d);
      });
    });
    if (v.toutes) {
      var t = el('button', 'regroupement-tout', v.toutes);
      t.type = 'button';
      t.addEventListener('click', v.surToutes);
      cible.appendChild(t);
    }
    r.focus();
  }

  // 126 (ES §7 quindecies.11, maquette `maquette-recherche-v1.html`) — LE CHAMP VIDE : les sections titrées que l'app a
  // décidées (« Souvent avec cette séance », « Les plus proches »…), puis la phrase du pied (« Tape pour chercher dans
  // les N exercices. »). Rien n'est calculé ici ; une section vide ne s'affiche pas.
  //   vue : { sections: [{ titre, lignes: [{ exo, mentions: [texte] }] }], pied, surChoix(exo), ecartes, decrire(exo) }
  function rendreSuggestionsExo(cible, vue) {
    vider(cible);
    var v = vue || {};
    var ecarte = v.ecartes || [];
    (v.sections || []).forEach(function (sec) {
      if (!sec || !(sec.lignes || []).length) return;
      cible.appendChild(el('p', 'resultats-groupe', sec.titre));
      sec.lignes.forEach(function (l) {
        cible.appendChild(ligneDeResultat(l.exo, v.surChoix, ecarte,
          typeof v.decrire === 'function' ? v.decrire(l.exo) : '', l.mentions, v.voir));
      });
    });
    if (v.pied) cible.appendChild(el('p', 'resultats-plus', v.pied));
  }

  // 268 (E) — LES ONGLETS DU CATALOGUE (« Tout », « Nouveaux · N »), sous le champ ; rien n'est calculé ici. Un seul onglet : rien.
  //   vue : { onglets: [{ cle, libelle, actif }], surChoix(cle) }
  function rendreOngletsExo(cible, vue) {
    vider(cible);
    var v = vue || {};
    var liste = v.onglets || [];
    cible.hidden = liste.length < 2;
    if (cible.hidden) return cible;
    liste.forEach(function (o) {
      var b = el('button', 'onglet-exo' + (o.actif ? ' actif' : ''), o.libelle);
      b.type = 'button';
      b.dataset.cle = o.cle;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', o.actif ? 'true' : 'false');
      b.addEventListener('click', function () { v.surChoix(o.cle); });
      cible.appendChild(b);
    });
    return cible;
  }

  // 67B (ES §7 quindecies.10, maquette `maquette-catalogue-filtres-v2.html`) — LES DEUX FILTRES DU CATALOGUE, sous le
  // champ : chacun un bouton (« Tout le matériel », « Tous les muscles », ou le choix en vigueur) qui ouvre son choix,
  // et, actif, un « ✕ » qui le retire d'un geste. Puis « N exercices » quand un filtre est actif. Rien n'est calculé ici.
  //   vue : { filtres: [{ cle, libelle, actif }], compte: texte | null, surOuvrir(cle), surRetirer(cle) }
  function rendreFiltresExo(cible, compte, vue) {
    vider(cible);
    var v = vue || {};
    (v.filtres || []).forEach(function (f) {
      var p = el('div', 'filtre-exo' + (f.actif ? ' actif' : ''));
      p.dataset.cle = f.cle;
      var b = el('button', 'filtre-ouvrir', f.libelle);
      b.type = 'button';
      if (!f.actif) b.appendChild(el('span', 'filtre-signe', '\u25be'));
      b.addEventListener('click', function () { v.surOuvrir(f.cle); });
      p.appendChild(b);
      if (f.actif) {
        var x = el('button', 'filtre-retirer', '\u2715');
        x.type = 'button';
        x.setAttribute('aria-label', 'Retirer le filtre ' + f.libelle);
        x.addEventListener('click', function () { v.surRetirer(f.cle); });
        p.appendChild(x);
      }
      cible.appendChild(p);
    });
    if (compte) {
      compte.textContent = v.compte || '';
      compte.hidden = !v.compte;
    }
    return cible;
  }

  // ══ LE PROFIL (chantier 46 §2) ═══════════════════════════════════════════
  //
  // Six blocs, un critère : chaque champ est là parce que quelque chose le lit,
  // ou le lira au chantier 1 (ECRAN-PROFIL-V1). Le rendu, lui, ne connaît aucun
  // de ces champs — il reçoit des SECTIONS et des LIGNES, et les dessine. C'est
  // ce qui permet d'ajouter un champ sans toucher au rendu, et de tester les
  // règles sans navigateur.
  //
  // ⚠️ « à renseigner » N'EST PAS UNE ERREUR, C'EST UN ÉTAT (§4). Rien n'est
  // rouge, rien ne bloque, rien ne compte les fautes : un profil vide est un
  // profil neuf, et le moteur travaille avec ce qu'il a.

  function ligneProfil(l) {
    // 250 — une ligne INTERRUPTEUR (« Lire mes notes ») : un vrai `switch`, le modèle de « Activer le jeu » ; un toucher, aucune confirmation.
    if (l.interrupteur) {
      var sw = el('button', 'p-ligne j-interrupteur' + (l.interrupteur.actif ? ' on' : ''));
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', l.interrupteur.actif ? 'true' : 'false');
      sw.setAttribute('aria-label', l.libelle);
      var libSw = el('span', 'p-lib', l.libelle);
      if (l.sous) libSw.appendChild(el('small', '', l.sous));
      sw.appendChild(libSw);
      var cur = el('span', 'j-curseur');
      cur.setAttribute('aria-hidden', 'true');
      cur.appendChild(el('i'));
      sw.appendChild(cur);
      sw.addEventListener('click', l.interrupteur.surBascule);
      return sw;
    }
    var cliquable = typeof l.surChoix === 'function';
    var n = el(cliquable ? 'button' : 'div', 'p-ligne');
    if (cliquable) { n.type = 'button'; n.addEventListener('click', l.surChoix); }
    var lib = el('span', 'p-lib', l.libelle);
    if (l.sous) lib.appendChild(el('small', '', l.sous));
    n.appendChild(lib);
    var estVide = l.valeur === null || l.valeur === undefined || l.valeur === '';
    if (!l.sansValeur) {
      n.appendChild(el('span', 'p-val' + (estVide ? ' vide' : ''),
        estVide ? 'à renseigner' : l.valeur));
    }
    if (cliquable) n.appendChild(el('span', 'p-fl', '›'));
    return n;
  }

  // Deux crans, jamais plus : c'est une INTENTION, pas un réglage de finesse.
  function segmentProfil(seg) {
    // Quatre choix longs (la phase) : deux colonnes, sinon « Maintien ou
    // recomposition » ne tient pas dans un quart de 360 px.
    var barre = el('div', 'p-seg' + (seg.deuxColonnes ? ' deux' : ''));
    (seg.options || []).forEach(function (o) {
      var b = el('button', (o.cle === seg.valeur ? 'on' : '') + (estConseillee(seg.reco, o.cle) ? ' reco' : ''), o.libelle);
      b.type = 'button';
      b.dataset.cle = o.cle;
      b.setAttribute('aria-pressed', o.cle === seg.valeur ? 'true' : 'false');
      b.addEventListener('click', function () { seg.surChoix(o.cle); });
      barre.appendChild(b);
    });
    return barre;
  }

  // Navigation PR 2 — le graphique de « Mes chiffres » : des barres par semaine (`v.barres[i].part`, 0 à 1), le chiffre de la semaine en
  // cours au-dessus, la bascule Durée | Volume dessous. `v` vient de `Profil.vueDesChiffres` ; rien ne se calcule ici. Sans semaine non vide,
  // une phrase à la place des barres. Chaque barre porte son chiffre en `title` / `aria-label` (lisible sans la voir).
  function graphiqueDesChiffres(v, totaux) {
    var bloc = el('div', 'p-graphique');
    bloc.setAttribute('data-mode', v.mode);
    var tete = el('div', 'p-gr-valeur');
    tete.appendChild(el('b', '', v.valeur));
    tete.appendChild(doc.createTextNode(' ' + v.legende));
    bloc.appendChild(tete);
    if (v.vide) {
      bloc.appendChild(el('p', 'p-gr-vide', 'Rien à montrer pour l’instant : le graphique se remplit avec tes séances.'));
    } else {
      var barres = el('div', 'p-gr-barres');
      barres.setAttribute('role', 'img');
      barres.setAttribute('aria-label', v.legende);
      var etiquettes = el('div', 'p-gr-etiquettes');
      v.barres.forEach(function (b) {
        var i = el('i', 'p-gr-barre' + (b.part > 0 ? '' : ' nulle'));
        i.style.height = Math.max(b.part > 0 ? 4 : 1, Math.round(b.part * 100)) + '%';
        i.title = b.texte;
        barres.appendChild(i);
        etiquettes.appendChild(el('span', '', b.etiquette));
      });
      bloc.appendChild(barres);
      bloc.appendChild(etiquettes);
    }
    var seg = el('div', 'p-seg deux');
    v.boutons.forEach(function (x) {
      var b = el('button', x.cle === v.mode ? 'on' : '', x.libelle);
      b.type = 'button';
      b.dataset.cle = x.cle;
      b.setAttribute('aria-pressed', x.cle === v.mode ? 'true' : 'false');
      b.addEventListener('click', function () { if (v.surMode) v.surMode(x.cle); });
      seg.appendChild(b);
    });
    bloc.appendChild(seg);
    if (totaux && totaux.length) bloc.appendChild(el('div', 'p-totaux', totaux.map(function (k) { return k.valeur + ' ' + k.libelle; }).join(' \u00b7 ')));
    return bloc;
  }

  // Navigation PR 2 — la feuille « Ce que voient les autres » (lecture seule) : un bloc par cercle, étiqueté « Visible par … », puis ce qui reste
  // PRIVÉ. `vue` : `Profil.apercuDeMonProfil`.
  function rendreFeuilleVoirComme(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', vue.titre));
    cible.appendChild(el('p', 'p-aide', vue.phraseCompte));
    vue.cercles.forEach(function (c) {
      var b = el('div', 'p-groupe vc-bloc vc-visible');
      b.dataset.cercle = c.cle;
      b.appendChild(el('div', 'vc-eti', 'Visible par \u00b7 ' + c.titre));
      c.voit.forEach(function (t) { b.appendChild(el('div', 'vc-ligne', t)); });
      cible.appendChild(b);
    });
    var p = el('div', 'p-groupe vc-bloc vc-prive');
    p.appendChild(el('div', 'vc-eti', 'Privé \u00b7 jamais visible'));
    vue.jamais.forEach(function (t) { p.appendChild(el('div', 'vc-ligne', t)); });
    cible.appendChild(p);
    return cible;
  }

  // Une section de réglages : la voix du coach, le choix, sa reco, ses lignes, ce que le choix veut dire.
  function remplirSection(g, sec) {
    if (sec.aide) g.appendChild(el('div', 'p-aide', sec.aide));
    if (sec.segment) g.appendChild(segmentProfil(sec.segment));
    if (sec.segment && sec.segment.reco) g.appendChild(noteDeReco(sec.segment.reco));
    if (sec.pied) g.appendChild(el('div', 'p-pied', sec.pied));
    (sec.lignes || []).forEach(function (l) { if (l) g.appendChild(ligneProfil(l)); });
    if (sec.note) {
      var note = el('div', 'p-note');
      note.appendChild(el('b', '', sec.note.fort));
      note.appendChild(doc.createTextNode(' ' + sec.note.reste));
      g.appendChild(note);
    }
    if (sec.pourquoi) {
      var pq = el('details', 'src-replie p-pourquoi');
      pq.appendChild(el('summary', '', sec.pourquoi.resume));
      pq.appendChild(el('p', 'src-ligne', sec.pourquoi.texte));
      g.appendChild(pq);
    }
  }

  // La feuille d'un réglage de « Mon coach » (le coach, mon rythme, ma phase) : la section entière. Un choix se fait sur place, la feuille reste.
  function rendreFeuilleLigneDuCoach(cible, sec, surFermer) {
    vider(cible);
    teteFeuille(cible, sec.titre);
    var g = el('div', 'p-groupe p-reglage');
    remplirSection(g, sec);
    cible.appendChild(g);
    var bas = el('div', 'feuille-menu');
    entreeMenu(bas, 'Fermer', { surClic: surFermer, refus: true });
    cible.appendChild(bas);
    return cible;
  }

  // « À compléter » : une ligne par réponse qui manque, chacune ouvre la sienne.
  function rendreFeuilleACompleter(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'À compléter', null, 'Ces réponses servent à tes propositions. Réponds quand tu veux.');
    var g = el('div', 'p-groupe');
    vue.lignes.forEach(function (l) { g.appendChild(ligneProfil({ libelle: l.libelle, sansValeur: true, surChoix: function () { vue.surChoix(l); } })); });
    cible.appendChild(g);
    var bas = el('div', 'feuille-menu');
    entreeMenu(bas, 'Fermer', { surClic: vue.surFermer, refus: true });
    cible.appendChild(bas);
    return cible;
  }

  function rendreProfil(cible, vue) {
    if (!cible) return;
    vider(cible);

    // 60-2a — LE BANDEAU D'ACCUEIL EST RETIRÉ. C'est le questionnaire du coach qui
    // accueille un compte neuf (ECRAN-PROFIL §4 bis), sur `questionnaire_fait_le`
    // et non plus sur `onboarding_completed` : il s'ouvre de lui-même, et « Plus
    // tard » laisse une ligne en tête de ce profil (`vue.questionnaire`).
    if (vue.questionnaire) {
      var qu = el('div', 'p-groupe p-questionnaire');
      qu.appendChild(ligneProfil({ libelle: vue.questionnaire.libelle, sansValeur: true,
                                   surChoix: vue.questionnaire.surChoix }));
      cible.appendChild(qu);
    }

    // 18/12/2026 — la bêta : « Écrire à l'équipe » en première ligne, sous le questionnaire (`vue.ecrire`, absent hors bêta).
    if (vue.ecrire) {
      var ec = el('div', 'p-groupe p-ecrire');
      ec.appendChild(ligneProfil({ libelle: vue.ecrire.libelle, sous: vue.ecrire.sous, sansValeur: true, surChoix: vue.ecrire.surChoix }));
      cible.appendChild(ec);
    }

    // Ce que les autres voient, et le jeu : la vitrine (jeu allumé et au moins un succès), puis une ligne chacun.
    var devant = [vue.niveau, vue.voirComme].filter(Boolean), vitrine = vue.vitrine && vue.vitrine.length ? blocVitrine(vue.vitrine) : null;
    if (devant.length || vitrine) {
      var pv = el('div', 'p-groupe p-devant');
      if (vitrine) pv.appendChild(vitrine);
      devant.forEach(function (l) { pv.appendChild(ligneProfil(Object.assign({ sansValeur: !l.valeur }, l))); });
      cible.appendChild(pv);
    }

    // LES GROUPES DE RÉGLAGES, deux façons de les ouvrir (26/12/2026). Chaque groupe porte un résumé d'une ligne (`vue.resumes[nom]`, écrit par
    // `profil.js`) ; rien n'est mémorisé ici.
    //   · Réglages : repliés, un seul ouvert à la fois (`vue.ouvert`, `vue.surGroupe`) ;
    //   · le Profil (`vue.surPage`) : chacun est une page. `vue.page` nomme celle qu'on regarde : elle seule se voit, le reste est caché.
    var groupes = [];
    (vue.sections || []).forEach(function (sec) {
      // ⚠️ UNE SECTION ABSENTE VAUT `null`, ET C'EST ICI QU'ON LA SAUTE.
      // « Ton rythme » n'existe pas en Entretenir (ECRAN-PROFIL §2.3), et
      // d'autres suivront. Filtrer chez l'appelant demandait à chaque écran d'y
      // penser ; une garde ici le fait une fois pour toutes, et elle se teste.
      if (!sec) return;
      var nomG = sec.groupe || '';
      var g = groupes.filter(function (x) { return x.nom === nomG; })[0];
      if (!g) { g = { nom: nomG, sections: [] }; groupes.push(g); }
      g.sections.push(sec);
    });
    var corpsDe = {};
    var teteDe = {};
    function ouvrirGroupe(nom, memoriser) {
      Object.keys(corpsDe).forEach(function (k) {
        var on = k === nom;
        corpsDe[k].hidden = !on;
        teteDe[k].setAttribute('aria-expanded', on ? 'true' : 'false');
        teteDe[k].parentNode.parentNode.classList.toggle('ouvert', on);
      });
      if (memoriser !== false && typeof vue.surGroupe === 'function') vue.surGroupe(nom);
    }

    // « À compléter » : les réglages vides qui servent au coach (une ligne dont la valeur est vide, sauf celles qui se déclarent facultatives),
    // ceux des groupes derrière ⚙ compris (`vue.complement`, les mêmes sections). Une ligne les compte, une feuille les montre.
    function aRenseigner(l) {
      return !!l && !l.sansValeur && !l.facultatif && typeof l.surChoix === 'function' && (l.valeur === null || l.valeur === undefined || l.valeur === '');
    }
    var acompleter = [];
    (vue.sections || []).concat(vue.complement || []).forEach(function (sec) {
      ((sec && sec.lignes) || []).forEach(function (l) { if (aRenseigner(l)) acompleter.push(l); });
    });

    // Navigation PR 1 — « MES CHIFFRES » : les portes des écrans qui étaient l'onglet Progression et l'accueil du jeu, AVANT les groupes de réglages. `vue.mesChiffres` : `[{ cle, libelle, sous, surChoix }]` ; rien n'est
    // calculé ici.
    if (vue.mesChiffres && vue.mesChiffres.length) {
      var mc = el('div', 'p-mes-chiffres');
      var tm = el('div', 'p-sect');
      tm.appendChild(doc.createTextNode('MES CHIFFRES'));
      mc.appendChild(tm);
      // Navigation PR 2 — le graphique Durée / Volume, en tête du bloc (`vue.graphique`, mots de `Profil.vueDesChiffres`).
      if (vue.graphique) mc.appendChild(graphiqueDesChiffres(vue.graphique, vue.kpis));
      var grille = el('div', 'p-mc-grille');
      vue.mesChiffres.forEach(function (t) {
        var b = el('button', 'p-mc-tuile');
        b.type = 'button';
        b.setAttribute('data-tuile', t.cle);
        b.appendChild(el('span', 'p-mc-nom', t.libelle));
        if (t.sous) b.appendChild(el('span', 'p-mc-sous', t.sous));
        b.addEventListener('click', t.surChoix);
        grille.appendChild(b);
      });
      mc.appendChild(grille);
      cible.appendChild(mc);
    }

    var nomCompte = vue.groupeCompte || 'Mon compte';
    var piedPose = false;
    function pied(corps) {
      if (vue.jeu) {
        corps.appendChild(el('div', 'p-sect', 'LE JEU'));
        corps.appendChild(blocInterrupteurJeu(vue.jeu));
      }
      var q = el('button', 'p-quitter', 'Quitter');
      q.type = 'button';
      q.id = 'btn-deconnexion';
      q.addEventListener('click', vue.surQuitter);
      corps.appendChild(q);

      var sup = el('button', 'p-supprimer', 'Supprimer mon compte');
      sup.type = 'button';
      sup.id = 'btn-supprimer-compte';
      sup.addEventListener('click', vue.surSupprimer);
      corps.appendChild(sup);
    }

    var enPages = typeof vue.surPage === 'function', portes = enPages ? el('div', 'p-groupe p-portes') : cible;
    if (enPages && acompleter.length) {
      portes.appendChild(ligneProfil({ libelle: 'À compléter', valeur: acompleter.length + (acompleter.length > 1 ? ' questions' : ' question'),
        surChoix: function () { vue.surACompleter(acompleter); } }));
      portes.lastChild.classList.add('p-acompleter');
    }
    groupes.forEach(function (gr, i) {
      var ouvert = (enPages ? vue.page : vue.ouvert) === gr.nom;
      var racine = el('section', 'p-gr' + (ouvert ? ' ouvert' : ''));
      racine.dataset.groupe = gr.nom;
      var titre = el('h2', 'p-grp');
      var tete = el('button', 'p-gr-tete');
      tete.type = 'button';
      tete.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      tete.setAttribute('aria-controls', 'p-gr-corps-' + i);
      var textes = el('span', 'p-gr-textes');
      textes.appendChild(el('span', 'p-gr-nom', gr.nom));
      var resume = vue.resumes && vue.resumes[gr.nom];
      if (resume) textes.appendChild(el('span', 'p-gr-resume', resume));
      tete.appendChild(textes);
      tete.appendChild(el('span', 'p-fl', '\u203A'));
      titre.appendChild(tete);
      racine.appendChild(titre);
      var corps = el('div', 'p-gr-corps');
      corps.id = 'p-gr-corps-' + i;
      corps.hidden = !ouvert;
      corpsDe[gr.nom] = corps;
      teteDe[gr.nom] = tete;
      if (enPages) { titre.hidden = ouvert; tete.addEventListener('click', function () { vue.surPage(gr.nom); }); }
      else tete.addEventListener('click', function () {
        var ferme = tete.getAttribute('aria-expanded') === 'true';
        if (ferme) {
          corps.hidden = true;
          tete.setAttribute('aria-expanded', 'false');
          racine.classList.remove('ouvert');
          if (typeof vue.surGroupe === 'function') vue.surGroupe(null);
        } else {
          ouvrirGroupe(gr.nom);
        }
      });

      gr.sections.forEach(function (sec) {
        if (sec.titre) corps.appendChild(el('div', 'p-sect', sec.titre));
        var g = el('div', 'p-groupe');
        remplirSection(g, sec);
        corps.appendChild(g);
      });

      // ⚠️ « QUITTER » PUIS « SUPPRIMER », DANS CET ORDRE ET PAS L'INVERSE.
      // Ce sont les deux gestes qu'on ne veut pas confondre — la v1 les avait
      // confondus, et c'est un fix RGPD entier (CLAUDE.md v351-v362). Quitter est
      // bordé et net ; supprimer est discret, dessous, et sa confirmation dit ce
      // qui part. 213 — ils sont au bas du groupe « Mon compte » (`vue.groupeCompte`), avec « LE JEU » (64B :
      // allumé ou éteint, seul reste l'interrupteur quand il est éteint).
      if (gr.nom === nomCompte) { pied(corps); piedPose = true; }
      racine.appendChild(corps);
      portes.appendChild(racine);
    });
    if (enPages) {
      cible.appendChild(portes);
      if (vue.page) {
        portes.classList.add('en-page');
        [cible, portes].forEach(function (boite) {
          Array.prototype.forEach.call(boite.children, function (n) { if (n !== portes && !n.classList.contains('ouvert')) n.hidden = true; });
        });
      }
    }
    if (!piedPose && vue.pied !== false) pied(cible);   // aucun groupe « Mon compte » (vue sans groupes) : le jeu, Quitter et Supprimer en bas, comme avant
    return cible;
  }

  // ══ LE QUESTIONNAIRE DU COACH (60-2a, QUESTIONNAIRE-COACH-V2 §3) ═══════════
  //
  // ⚠️ LE RENDU NE CONNAÎT NI RÈGLE NI TEXTE. Il dessine la vue que
  // `THQuestionnaire.vueDe` lui donne — le titre, la voix, les blocs, le bouton —
  // et rend les gestes à l'appelant (`actions`). Aucune colonne, aucune valeur
  // de liste, aucun libellé n'est écrit ici : un texte recopié dans le rendu
  // finirait par dire autre chose que le Profil.
  //
  //   `actions.surChoix(cle, valeur)`  une option, une puce touchée ;
  //   `actions.surSaisie(cle, texte)`  un champ tapé — rend l'ERREUR à afficher
  //                                    (ou `null`) : le champ n'est PAS redessiné,
  //                                    sans quoi il perdrait le focus et le clavier ;
  //   `actions.surLigne(cle)`          une ligne qui ouvre une feuille ;
  //   `actions.surChanger(ecran)`      « changer » au récapitulatif ;
  //   `actions.surContinuer()`, `surRetour()`, `surPlusTard()`.
  function blocPuces(b, a) {
    var g = el('div', 'q-puces' + (b.jours ? ' jours' : ''));
    var valeurs = b.multiple ? (b.valeurs || []) : [b.valeur];
    b.options.forEach(function (o) {
      var on = valeurs.indexOf(o.cle) >= 0;
      // 215 — une puce « présent / absent » : l'état se LIT (éteinte = barrée, avec le mot « absent »), pas seulement un contour.
      var absent = !!b.absence && b.multiple && !on;
      var n = el('button', 'q-puce' + (on ? ' on' : '') + (absent ? ' absent' : '') + (estConseillee(b.reco, o.cle) ? ' reco' : ''), o.libelle);
      if (absent) n.appendChild(el('small', 'q-absent', 'absent'));
      n.type = 'button';
      n.dataset.cle = o.cle;
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
      n.addEventListener('click', function () { a.surChoix(b.cle, o.cle); });
      g.appendChild(n);
    });
    if (b.reco) g.appendChild(noteDeReco(b.reco));
    if (b.note) g.appendChild(el('p', 'q-note', b.note));
    return g;
  }

  // Ce qu'une réponse change dans le programme, sous la réponse touchée (le but).
  function detailDOption(texte) {
    var d = el('span', 'opt-detail');
    d.appendChild(el('span', 'opt-detail-t', 'Dans mon programme'));
    d.appendChild(el('span', '', texte));
    return d;
  }

  function blocOptions(b, a) {
    var g = el('div', 'q-options');
    b.options.forEach(function (o) {
      var on = o.cle === b.valeur;
      var conseillee = estConseillee(b.reco, o.cle);
      var n = el('button', 'q-opt' + (on ? ' on' : '') + (conseillee ? ' reco' : ''));
      n.type = 'button';
      n.dataset.cle = o.cle;
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
      n.appendChild(el('span', 'q-opt-t', o.libelle));
      if (conseillee) n.appendChild(el('span', 'reco-tag', 'Conseillé'));
      if (o.sous) n.appendChild(el('span', 'q-sous', o.sous));
      if (on && o.detail) n.appendChild(detailDOption(o.detail));
      n.addEventListener('click', function () { a.surChoix(b.cle, o.cle); });
      g.appendChild(n);
      // Une réponse qui DEMANDE combien (60-2c, « Moins en ce moment ») : ses puces s'ouvrent
      // JUSTE DESSOUS, dans la même colonne, avec leur question.
      if (o.apres) {
        if (o.apres.titre) g.appendChild(el('div', 'q-sous-titre', o.apres.titre));
        g.appendChild(blocPuces(o.apres, a));
      }
    });
    if (b.reco) g.appendChild(noteDeReco(b.reco));
    return g;
  }

  // 25/12/2026 — la date en trois cases (jour, mois, année) : le calendrier du téléphone ouvre sur aujourd'hui, à des dizaines d'années de la réponse. Ce qui est
  // tapé se rend en AAAA-MM-JJ, incomplet compris (« 1990-- ») : le brouillon le garde, et l'erreur ne se dit qu'une fois la date entière.
  var CASES_DE_DATE = [{ rang: 2, libelle: 'Jour', long: 2 }, { rang: 1, libelle: 'Mois', long: 2 }, { rang: 0, libelle: 'Année', long: 4 }];
  function blocDate(b, a) {
    var g = el('div', 'q-date'), rangee = el('div', 'q-date-cases');
    rangee.setAttribute('role', 'group');
    rangee.setAttribute('aria-label', 'Date de naissance');
    var parts = String(b.valeur || '').split('-');
    var err = el('p', 'q-err', b.erreur || '');
    err.setAttribute('role', 'status');
    var champs = CASES_DE_DATE.map(function (c) {
      var i = el('input', 'q-champ-in');
      i.type = 'text';
      i.setAttribute('inputmode', 'numeric');
      i.setAttribute('autocomplete', 'off');
      i.maxLength = c.long;
      i.placeholder = c.libelle;
      i.setAttribute('aria-label', c.libelle);
      i.value = parts[c.rang] || '';
      rangee.appendChild(i);
      return i;
    });
    var lire = function () {
      var t = champs.map(function (i) { return i.value; });
      var entiere = t[0] && t[1] && t[2].length === 4;
      var deux = function (x) { return entiere && x.length === 1 ? '0' + x : x; };
      err.textContent = a.surSaisie(b.cle, t.join('') ? [t[2], deux(t[1]), deux(t[0])].join('-') : '') || '';
      if (err.textContent && err.scrollIntoView) err.scrollIntoView({ block: 'nearest' });
    };
    champs.forEach(function (i, n) {
      i.addEventListener('input', function () {
        var propre = i.value.replace(/\D/g, '');
        if (propre !== i.value) i.value = propre;
        lire();
        if (n < 2 && i.value.length === 2) champs[n + 1].focus();
      });
    });
    g.appendChild(rangee);
    g.appendChild(err);
    return g;
  }

  function blocChamps(b, a) {
    var g = el('div', 'q-champs');
    b.champs.forEach(function (c) {
      var f = el('div', 'q-champ' + (c.mode === 'texte' ? ' texte' : ''));
      var lib = el('label', 'q-champ-lib', c.libelle);
      var id = 'q-champ-' + c.cle;
      lib.setAttribute('for', id);
      f.appendChild(lib);
      var saisie = el('div', 'q-champ-saisie');
      var champ = el('input', 'q-champ-in');
      champ.id = id;
      champ.type = c.mode === 'date' ? 'date' : 'text';
      champ.value = c.valeur === null || c.valeur === undefined ? '' : c.valeur;
      if (c.mode !== 'date' && c.mode !== 'texte') champ.setAttribute('inputmode', c.mode === 'decimal' ? 'decimal' : 'numeric');
      if (c.long) champ.maxLength = c.long;
      champ.setAttribute('autocomplete', 'off');
      champ.setAttribute('enterkeyhint', 'done');
      saisie.appendChild(champ);
      if (c.unite) saisie.appendChild(el('span', 'q-champ-unite', c.unite));
      f.appendChild(saisie);
      var err = el('small', 'q-err', c.erreur || '');
      err.hidden = !c.erreur;
      champ.addEventListener('input', function () {
        var e = a.surSaisie(c.cle, champ.value);
        err.textContent = e || '';
        err.hidden = !e;
      });
      if (c.aide) f.appendChild(el('small', 'q-champ-aide', c.aide));
      f.appendChild(err);
      g.appendChild(f);
    });
    return g;
  }

  function blocResume(b, a) {
    var g = el('div', 'q-faits q-resume');
    b.lignes.forEach(function (l) {
      var r = el('div', 'q-ligne');
      r.appendChild(el('span', 'q-g', l.libelle));
      var v = el('span', 'q-c');
      v.appendChild(el('span', 'q-c-v', l.valeur));
      var m = el('button', 'q-mod', 'changer');
      m.type = 'button';
      m.dataset.ecran = l.ecran;
      m.addEventListener('click', function () { a.surChanger(l.ecran); });
      v.appendChild(m);
      r.appendChild(v);
      g.appendChild(r);
    });
    return g;
  }

  // Un bloc du questionnaire, posé dans `cible` (le corps de l'écran, ou le contenu d'une section repliée).
  function dessinerBlocDuQuestionnaire(cible, b, a) {
    if (b.titre && b.type !== 'carte') cible.appendChild(el('div', 'q-sous-titre', b.titre));   // une carte porte son titre en grand
    if (b.type === 'options') cible.appendChild(blocOptions(b, a));
    else if (b.type === 'puces') cible.appendChild(blocPuces(b, a));
    else if (b.type === 'ma-priorite') {
      var mp = a.maPriorite();
      cible.appendChild(el('p', 'q-voix', mp.lire(mp.etat).aide));   // la phrase ne nomme que ce que la liste propose
      cible.appendChild(blocMaPriorite(mp));
    }
    else if (b.type === 'champs') cible.appendChild(blocChamps(b, a));
    else if (b.type === 'date') cible.appendChild(blocDate(b, a));
    else if (b.type === 'carte') {
      var ca = el('div', 'q-carte');
      ca.appendChild(el('div', 'q-carte-tete', b.tete));
      ca.appendChild(el('div', 'q-carte-titre', b.titre));
      ca.appendChild(el('div', 'q-carte-sous', b.sous));
      cible.appendChild(ca);
    }
    else if (b.type === 'resume') cible.appendChild(blocResume(b, a));
    else if (b.type === 'faits') {
      var f = el('div', 'q-faits');
      b.lignes.forEach(function (l) {
        var r = el('div', 'q-ligne');
        r.appendChild(el('span', 'q-g', l.libelle));
        r.appendChild(el('span', 'q-c', l.valeur));
        f.appendChild(r);
      });
      cible.appendChild(f);
    } else if (b.type === 'ligne') {
      var ligne = el('button', 'q-ligne-choix');
      ligne.type = 'button';
      ligne.dataset.cle = b.cle;
      ligne.appendChild(el('span', 'q-lc-lib', b.libelle));
      ligne.appendChild(el('span', 'q-lc-val', b.valeur));
      ligne.appendChild(el('span', 'q-lc-fl', '›'));
      ligne.addEventListener('click', function () { a.surLigne(b.cle); });
      cible.appendChild(ligne);
    } else if (b.type === 'note') cible.appendChild(el('p', 'q-note', b.texte));
    else if (b.type === 'lien') {
      // Ce que le coach a compris, et le geste qui le corrige.
      var compris = el('div', 'q-compris');
      compris.appendChild(el('p', 'q-note', b.texte));
      var lien = el('button', 'q-mod', b.libelle + ' ›');
      lien.type = 'button';
      lien.dataset.cle = b.cle;
      lien.addEventListener('click', function () { a.surChoix(b.cle, true); });
      compris.appendChild(lien);
      cible.appendChild(compris);
    }
    else if (b.type === 'voix') cible.appendChild(el('p', 'q-voix', b.texte));
    if (b.type === 'replie') {
      // 187 — « Ajuster Ma salle » : une section repliée par défaut. Son état est une réponse de l'écran (`b.cle`).
      var sec = el('div', 'q-replie' + (b.ouvert ? ' ouvert' : ''));
      var tete = el('button', 'q-replie-tete');
      tete.type = 'button';
      tete.setAttribute('aria-expanded', b.ouvert ? 'true' : 'false');
      tete.appendChild(el('span', 'q-replie-lib', b.libelle + (b.ouvert ? ' ▴' : ' ▾')));
      if (b.resume) tete.appendChild(el('span', 'q-sous', b.resume));
      tete.addEventListener('click', function () { a.surChoix(b.cle, !b.ouvert); });
      sec.appendChild(tete);
      if (b.ouvert) {
        var dedans = el('div', 'q-replie-corps');
        (b.blocs || []).forEach(function (x) { dessinerBlocDuQuestionnaire(dedans, x, a); });
        sec.appendChild(dedans);
      }
      cible.appendChild(sec);
    }
  }

  // Ce qui suit un champ tapé (`suite` sur son bloc) dépend de ce qu'on y écrit : il se redessine à chaque lettre, sans toucher au champ (il perdrait le clavier).
  function rangDeLaSuite(vue) {
    var blocs = vue.blocs || [];
    for (var i = 0; i < blocs.length; i++) if (blocs[i].suite) return i + 1;
    return blocs.length;
  }
  function dessinerLaSuite(cible, vue, a) {
    vider(cible);
    (vue.blocs || []).slice(rangDeLaSuite(vue)).forEach(function (b) { dessinerBlocDuQuestionnaire(cible, b, a); });
  }
  function redessinerLaSuite(cible, vue, actions) {
    var suite = cible && cible.querySelector('.q-suite');
    if (suite) dessinerLaSuite(suite, vue, actions);
    allumerContinuer(cible, vue.bouton.actif);
  }

  function rendreQuestionnaire(cible, vue, actions) {
    if (!cible || !vue) return cible;
    vider(cible);
    var a = actions || {};
    var page = el('div', 'q-page');

    var haut = el('div', 'q-haut');
    if (vue.retour) {
      var retour = el('button', 'q-retour', '← Retour');
      retour.type = 'button';
      retour.addEventListener('click', a.surRetour);
      haut.appendChild(retour);
    } else haut.appendChild(el('span', 'q-retour vide'));
    // 60-4 — « Refaire mon programme » (Profil) rejoue l'écran 8b SEUL : pas de barre (il n'y a qu'un écran), pas de
    // « Plus tard » (le retour ramène au Profil). Un espace garde la tête en place.
    if (vue.barre) {
      // L'inscription : un trait par écran, les blocs séparés.
      var blocs = el('div', 'q-blocs');
      blocs.setAttribute('role', 'img');
      blocs.setAttribute('aria-label', vue.etape);
      vue.barre.forEach(function (x) {
        var bl = el('span', 'q-bloc');
        for (var t = 0; t < x.total; t++) bl.appendChild(el('i', t < x.faits ? 'fait' : ''));
        blocs.appendChild(bl);
      });
      haut.appendChild(blocs);
    } else if (vue.progression) {
      var barre = el('div', 'q-prog');
      barre.setAttribute('role', 'progressbar');
      barre.setAttribute('aria-valuemin', '1');
      barre.setAttribute('aria-valuemax', String(vue.progression.total));
      barre.setAttribute('aria-valuenow', String(vue.progression.rang + 1));
      var rempli = el('i');
      rempli.style.width = vue.progression.pourcent + '%';
      barre.appendChild(rempli);
      haut.appendChild(barre);
    } else haut.appendChild(el('span', 'q-prog vide'));
    if (!vue.sansPlusTard) {
      var plus = el('button', 'q-plus-tard', 'Plus tard');
      plus.type = 'button';
      plus.addEventListener('click', a.surPlusTard);
      haut.appendChild(plus);
    }
    page.appendChild(haut);

    var corps = el('div', 'q-corps');
    corps.dataset.ecran = vue.id;
    corps.appendChild(el('p', 'q-etape', vue.etape));
    corps.appendChild(el('h2', 'q-titre', vue.titre));
    if (vue.voix) corps.appendChild(el('p', 'q-voix', vue.voix));
    var rang = rangDeLaSuite(vue);
    (vue.blocs || []).slice(0, rang).forEach(function (b) { dessinerBlocDuQuestionnaire(corps, b, a); });
    var suite = el('div', 'q-suite');
    corps.appendChild(suite);
    dessinerLaSuite(suite, vue, a);
    page.appendChild(corps);

    var bas = el('div', 'q-bas' + (vue.collant ? ' collant' : ''));
    var continuer = el('button', 'principal q-continuer', vue.bouton.libelle);
    continuer.type = 'button';
    continuer.disabled = !vue.bouton.actif;
    continuer.addEventListener('click', a.surContinuer);
    bas.appendChild(continuer);
    // Les gestes de l'inscription : un cadre pour un autre choix (« Juste un carnet »), un lien pour passer (`note` dit ce qui reste).
    (vue.gestes || []).forEach(function (x) {
      var b = el('button', x.sous ? 'q-opt q-geste' + (x.choisi ? ' on' : '') : 'q-passer', x.sous ? null : x.libelle);
      b.type = 'button';
      b.dataset.geste = x.cle;
      if (x.sous) { b.appendChild(el('span', 'q-opt-t', x.libelle)); b.appendChild(el('span', 'q-sous', x.sous)); }
      b.addEventListener('click', function () { a.surGeste(x.cle); });
      bas.appendChild(b);
      if (x.note) bas.appendChild(el('p', 'q-note q-geste-note', x.note));
    });
    // 24/12/2026 — une question reposée après coup se passe pour de bon (`Questionnaire.REPOSER`, `refus`).
    if (vue.passer) {
      var passer = el('button', 'q-passer', vue.passer);
      passer.type = 'button';
      passer.addEventListener('click', a.surPasser);
      bas.appendChild(passer);
    }
    page.appendChild(bas);

    cible.appendChild(page);
    return cible;
  }

  // Un champ tapé ne redessine pas l'écran (il perdrait le clavier) : seul le bouton suit.
  function allumerContinuer(cible, actif) {
    var b = cible && cible.querySelector('.q-continuer');
    if (b) b.disabled = !actif;
  }

  // ── Les feuilles du profil ───────────────────────────────────────────────
  //
  // ⚠️ TROIS FEUILLES POUR QUINZE CHAMPS, et c'est délibéré : un choix dans une
  // liste fermée, une saisie libre, une semaine. Une feuille par champ aurait
  // été quinze fois la même chose — « câbler, jamais dupliquer »
  // (CADRAGE-V2 §2 undecies). Elles vivent dans le MÊME voile que les feuilles
  // de séance, donc le retour d'Android les ferme sans qu'on l'écrive.

  function piedFeuille(cible, boutons) {
    var pied = el('div', 'feuille-pied');
    boutons.forEach(function (b) {
      if (!b) return;
      var n = el('button', b.classe, b.texte);
      n.type = 'button';
      if (b.refus) n.classList.add('refus-feuille');
      n.addEventListener('click', b.surClic);
      pied.appendChild(n);
    });
    cible.appendChild(pied);
    return pied;
  }

  function teteFeuille(cible, titre, sujet, aide) {
    var t = el('div', 'feuille-t', titre);
    if (sujet) t.appendChild(el('em', '', sujet));
    cible.appendChild(t);
    if (aide) cible.appendChild(el('p', 'feuille-aide', aide));
  }

  // Une liste fermée : discipline, matériel, ancienneté, niveau, sexe, unités,
  // séances par semaine, durée. Le choix VALIDE ET FERME — une liste fermée n'a
  // pas de « Valider » à part, le doigt a déjà dit ce qu'il voulait.
  //
  // 60-2c : une réponse peut DEMANDER COMBIEN (`o.apres`, des puces, « Moins en ce moment »). Ses
  // puces s'ouvrent juste dessous, HORS du `.feuille-menu` (qui met en forme des lignes, pas des
  // puces) ; le toucher d'une puce n'écrit rien (`vue.surPuce(cle)`), et la feuille a alors un
  // « Valider » (`vue.surValider`) en plus d'« Annuler ».
  function rendreFeuilleChoix(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, null, vue.aide);
    if (vue.pre) cible.appendChild(el('p', 'feuille-aide feuille-pre', vue.pre));   // « Pré-rempli d'après ta phrase. » (Parler au coach)
    var menu = el('div', 'feuille-menu choix');
    (vue.options || []).forEach(function (o) {
      var b = el('button', o.cle === vue.valeur ? 'choisi' : '', '');
      b.type = 'button';
      b.dataset.cle = String(o.cle);
      var t = el('span', 'choix-t', o.libelle);
      if (o.sous) t.appendChild(el('small', '', o.sous));
      if (o.detail && o.cle === vue.valeur) t.appendChild(detailDOption(o.detail));
      b.appendChild(t);
      if (estConseillee(vue.reco, o.cle)) { b.classList.add('reco'); b.appendChild(el('span', 'reco-tag', 'Conseillé')); }
      // La coche dit ce qui est en vigueur. Sans elle, une liste de huit durées
      // ne dit pas laquelle est la sienne.
      if (o.cle === vue.valeur) b.appendChild(el('span', 'choix-coche', '✓'));
      b.addEventListener('click', function () { vue.surChoix(o.cle); });
      menu.appendChild(b);
      if (o.apres) {
        cible.appendChild(menu);
        var q = el('div', 'choix-puces');
        if (o.apres.titre) q.appendChild(el('div', 'choix-groupe', o.apres.titre));
        q.appendChild(blocPuces(o.apres, { surChoix: function (c, v) { vue.surPuce(v); } }));
        cible.appendChild(q);
        menu = el('div', 'feuille-menu choix');
      }
    });
    if (menu.childNodes.length) cible.appendChild(menu);
    if (vue.reco) cible.appendChild(noteDeReco(vue.reco));
    if (vue.note) cible.appendChild(el('p', 'q-note', vue.note));
    piedFeuille(cible, [
      vue.surEffacer ? { classe: 'des', texte: 'Effacer', surClic: vue.surEffacer } : null,
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      vue.surValider ? { classe: 'pri', texte: 'Valider', surClic: vue.surValider } : null
    ]);
    return cible;
  }

  // Plusieurs réponses dans une liste fermée (les priorités, jusqu'à `max`). Le
  // choix se COCHE et se décoche, « Valider » ferme. Une fois `max` atteint, les
  // lignes non cochées s'éteignent — sans un mot : la quatrième n'est pas
  // refusée après coup, elle n'est pas offerte. « Pas de priorité » est une
  // réponse à part (`aucune`), qui vide la liste.
  //   vue : { titre, aide, groupes: [{ titre, options: [{ cle, libelle }] }],
  //           valeurs, max, aucune: { libelle, actif }, surBasculer(cle),
  //           surAucune(), surValider(), surAnnuler() }
  function rendreFeuilleChoixMultiple(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, null, vue.aide);
    if (vue.pre) cible.appendChild(el('p', 'feuille-aide feuille-pre', vue.pre));   // « Pré-rempli d'après ta phrase. » (Parler au coach)
    var valeurs = vue.valeurs || [];
    var plein = valeurs.length >= vue.max;
    (vue.groupes || []).forEach(function (g) {
      if (g.titre) cible.appendChild(el('div', 'choix-groupe', g.titre));
      var menu = el('div', 'feuille-menu choix');
      g.options.forEach(function (o) {
        var coche = valeurs.indexOf(o.cle) >= 0;
        var eteint = plein && !coche;
        var b = el('button', (coche ? 'choisi' : '') + (eteint ? ' inerte' : ''), '');
        b.type = 'button';
        b.dataset.cle = String(o.cle);
        b.setAttribute('aria-pressed', coche ? 'true' : 'false');
        if (eteint) b.setAttribute('aria-disabled', 'true');
        b.appendChild(el('span', 'choix-t', o.libelle));
        if (coche) b.appendChild(el('span', 'choix-coche', '✓'));
        b.addEventListener('click', function () { vue.surBasculer(o.cle); });
        menu.appendChild(b);
      });
      cible.appendChild(menu);
    });
    if (vue.aucune) {
      var menuA = el('div', 'feuille-menu choix');
      var a = el('button', vue.aucune.actif ? 'choisi' : '', '');
      a.type = 'button';
      a.dataset.cle = 'aucune';
      a.setAttribute('aria-pressed', vue.aucune.actif ? 'true' : 'false');
      a.appendChild(el('span', 'choix-t', vue.aucune.libelle));
      if (vue.aucune.actif) a.appendChild(el('span', 'choix-coche', '✓'));
      a.addEventListener('click', vue.surAucune);
      menuA.appendChild(a);
      cible.appendChild(menuA);
    }
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: vue.surValider }
    ]);
    return cible;
  }

  // ══ « MA PRIORITÉ » (26/12/2026, delta 2026-12-26-ma-priorite.md) ══ Le même bloc pour la feuille du Profil et l'écran de l'inscription. `m` = { etat, lire(etat) : ce que
  // `THMaPriorite.vueDe` en dit, gestes : `THMaPriorite`, surChange(etat), surSport }. Il se redessine lui-même, le champ de recherche jamais : le clavier reste ouvert.
  function blocMaPriorite(m) {
    var bloc = el('div', 'mp'), choisis = el('div', 'mp-choisis'), champ = doc.createElement('input'), corps = el('div', 'mp-corps'), etat = m.etat, refus = el('p', 'mp-refus');
    refus.setAttribute('role', 'status');
    champ.type = 'search';
    champ.className = 'mp-champ';
    champ.placeholder = 'Chercher\u00a0: couché, fessiers…';
    champ.setAttribute('aria-label', 'Chercher un exercice ou un muscle');
    champ.autocomplete = 'off';
    champ.setAttribute('enterkeyhint', 'done');
    champ.addEventListener('keydown', function (e) { if (e.key === 'Enter') champ.blur(); });
    champ.addEventListener('input', function () { changer(m.gestes.taper(etat, champ.value)); });
    [choisis, refus, champ, corps].forEach(function (n) { bloc.appendChild(n); });
    function changer(neuf) { etat = neuf; dessiner(); m.surChange(etat); }
    function bouton(classe, faire) { var b = el('button', classe); b.type = 'button'; b.addEventListener('click', faire); return b; }
    function toucher(cle) { return function () { changer(m.gestes.toucher(etat, cle)); }; }
    function ligne(l) {
      var b = bouton('mp-ligne' + (l.choisi ? ' choisi' : ''), toucher(l.cle)), t = el('span', 'mp-nom', l.libelle);
      b.dataset.cle = l.cle;
      b.setAttribute('aria-pressed', l.choisi ? 'true' : 'false');
      if (l.sous) t.appendChild(el('small', '', l.sous));
      b.appendChild(t);
      if (l.vers) b.appendChild(el('span', 'mp-vers', '+ ' + l.vers));
      if (l.choisi) b.appendChild(el('span', 'choix-coche', '\u2713'));
      return b;
    }
    function tete(x, signe, faire) {
      var b = bouton('mp-famille', faire), t = el('span', 'mp-titre', x.libelle || x.titre);
      if (x.sous) t.appendChild(el('small', '', x.sous));
      b.appendChild(t);
      if (signe) b.appendChild(el('span', signe === '\u2713' ? 'choix-coche' : 'mp-signe', signe));
      return b;
    }
    function dessiner() {
      var v = m.lire(etat);
      vider(choisis); vider(corps);
      v.choisis.forEach(function (c) {
        var b = bouton('mp-choisi', toucher(c.cle));
        b.dataset.cle = c.cle;
        b.setAttribute('aria-label', 'Retirer ' + c.libelle);
        b.appendChild(el('span', '', c.libelle));
        b.appendChild(el('span', 'mp-croix', '\u2715'));
        choisis.appendChild(b);
      });
      refus.textContent = v.refus || '';
      if (champ.value !== v.texte) champ.value = v.texte;
      if (v.resultats) {
        var r = v.resultats;
        r.directs.forEach(function (l) { corps.appendChild(ligne(l)); });
        if (r.note) corps.appendChild(el('p', 'mp-note', r.note));
        r.autres.forEach(function (l) { corps.appendChild(ligne(l)); });
        if (r.inconnu) corps.appendChild(el('p', 'mp-note', r.inconnu.nom + '\u00a0: ' + r.inconnu.dit.charAt(0).toLowerCase() + r.inconnu.dit.slice(1)));
        if (r.sport && m.surSport) corps.appendChild(tete({ libelle: 'Mon sport principal', sous: 'Ce n’est pas une priorité\u00a0: il se range à part' }, '\u203a', m.surSport));
        else if (r.sport) corps.appendChild(el('p', 'mp-note', 'Un autre sport ne se met pas en priorité\u00a0: il se range à part, dans «\u00a0Mon sport principal\u00a0».'));
        if (r.vide) corps.appendChild(el('p', 'mp-note', r.vide));
        return;
      }
      v.familles.forEach(function (f) {
        var t = tete(f, f.ouverte ? '\u25b4' : '\u25be', function () { changer(m.gestes.deplier(etat, f.cle)); });
        t.dataset.famille = f.cle;
        t.setAttribute('aria-expanded', f.ouverte ? 'true' : 'false');
        corps.appendChild(t);
        f.lignes.forEach(function (l, i) {
          if (f.note && i === f.rangDeLaNote) corps.appendChild(el('p', 'mp-note', f.note));
          corps.appendChild(ligne(l));
        });
      });
      var rien = tete(v.rien, v.rien.choisi ? '\u2713' : null, function () { changer(m.gestes.rien(etat)); });
      rien.dataset.cle = 'aucune';
      rien.setAttribute('aria-pressed', v.rien.choisi ? 'true' : 'false');
      corps.appendChild(rien);
    }
    dessiner();
    return bloc;
  }
  // La feuille : `vue` = { titre, aide, pre, bloc (voir `blocMaPriorite`), pret(etat) : « Valider » agit, surValider(etat), surAnnuler }.
  function rendreFeuilleMaPriorite(cible, vue) {
    vider(cible);
    var feuille = el('div', 'mp-feuille'), haut = el('div', 'mp-defile'), etat = vue.bloc.etat, change = vue.bloc.surChange;
    teteFeuille(haut, vue.titre, null, vue.aide);
    if (vue.pre) haut.appendChild(el('p', 'feuille-aide feuille-pre', vue.pre));
    feuille.appendChild(haut);
    var pied = piedFeuille(feuille, [{ classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true }, { classe: 'pri', texte: 'Valider', surClic: function () { if (vue.pret(etat)) vue.surValider(etat); } }]);
    var valider = pied.querySelector('.pri');
    var suivre = function () { valider.disabled = !vue.pret(etat); };
    haut.appendChild(blocMaPriorite(Object.assign({}, vue.bloc, { surChange: function (e) { etat = e; suivre(); if (change) change(e); } })));
    suivre();
    cible.appendChild(feuille);
    return cible;
  }

  // 225 — « AJOUTER UNE ACTIVITÉ » : le sport (une liste fermée), la durée en minutes, l'intensité (trois puces), la distance
  // facultative quand le sport se mesure aussi en distance. La feuille ne décide rien : `vue` = { sports: [{ cle, libelle, distance }],
  // sport, minutes, km, intensite, intensites (THMoteur.ACTIVITE_INTENSITES), erreur, surSport(cle), surSaisie(cle, texte),
  // surIntensite(cle), surEnregistrer(), surAnnuler() } ; une saisie ne redessine pas (le clavier reste), un sport ou une intensité si.
  function rendreFeuilleActivite(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Ajouter une activité', null, vue.aide);
    var env = el('label', 'champ-texte activite-sport');
    env.appendChild(el('span', '', 'Le sport'));
    var sel = doc.createElement('select');
    sel.className = 'activite-select';
    var vide = doc.createElement('option');
    vide.value = ''; vide.textContent = 'Choisis un sport';
    sel.appendChild(vide);
    (vue.sports || []).forEach(function (s) {
      var o = doc.createElement('option');
      o.value = s.cle; o.textContent = s.libelle;
      if (s.cle === vue.sport) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { vue.surSport(sel.value || null); });
    env.appendChild(sel);
    cible.appendChild(env);
    var sport = (vue.sports || []).filter(function (s) { return s.cle === vue.sport; })[0];
    var champs = [{ cle: 'minutes', libelle: 'Durée', unite: 'min', mode: 'numeric', valeur: vue.minutes, erreur: null }];
    if (sport && sport.distance) champs.push({ cle: 'km', libelle: 'Distance (facultatif)', unite: 'km', mode: 'decimal', valeur: vue.km, erreur: null });
    cible.appendChild(blocChamps({ champs: champs }, { surSaisie: vue.surSaisie }));
    cible.appendChild(el('div', 'choix-groupe', 'Intensité'));
    cible.appendChild(blocPuces({ cle: 'intensite', valeur: vue.intensite, options: vue.intensites || [] },
      { surChoix: function (cle, v) { vue.surIntensite(v); } }));
    cible.appendChild(el('p', 'feuille-err', vue.erreur || ''));
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Enregistrer', surClic: vue.surEnregistrer }
    ]);
    return cible;
  }

  // 108 (MOTEUR §10 bis, ECRAN-PROFIL §2.4 quinquies, maquette `maquette-salle-objectif-v1.html`, écran 1) — « MA
  // SALLE ». Les barres fixes, EZ et droite : des puces cochées, « ＋ » pour un autre poids ; les haltères : « Jusqu'à »
  // (le plus lourd, par haltère) et « De … en … ». La feuille ne décide rien : `vue` porte le brouillon et les gestes
  // (`surReglage(cle, valeur)`, les gestes d'élastiques, `surValider`, `surEffacer`, `surAnnuler`).
  function rendreFeuilleSalle(cible, vue) {
    var P = racine.THProfil;
    var b = vue.brouillon || { barres_ez: [], barres_droites: [], halteres: null };
    vider(cible);
    teteFeuille(cible, 'Ma salle', null, P.PHRASE_SALLE);
    // 163 (24/10/2026, décision d'Aurélien) — « Ma salle » ne garde que les élastiques : plus de barres fixes, plus de
    // haltères, plus de bascule « barre chargée ». Le coach lit ces charges dans l'historique (MOTEUR §10.2 bis).
    // 132 (ECRAN-PROFIL §2.4 sexies, maquette `maquette-elastiques-v2.html`, écran 1) — LES DEUX LISTES et le choix.
    // 190 (MOTEUR §10.2) — LES DEUX LIGNES DU MATÉRIEL, les mêmes que celles du questionnaire (« Ajuster Ma salle »,
    // `THProfil.lignesMateriel`) : le plus petit disque, une barre de traction. Elles se montrent à tout le monde ;
    // les élastiques, seulement quand un exercice à l'élastique existe (`vue.avecElastiques`).
    if (vue.surHalteres) halteresDeLaSalle(cible, b, vue);
    if (vue.surReglage) lignesDuMateriel(cible, b, vue);
    if (vue.surAjouterElastique && vue.avecElastiques !== false) elastiquesDeLaSalle(cible, b, vue);
    cible.appendChild(el('p', 'feuille-err', vue.erreur || ''));
    // « Effacer » seulement quand une salle est déjà déclarée : il écrit le vide (non renseignée).
    piedFeuille(cible, [
      vue.declaree && vue.surEffacer ? { classe: 'des', texte: 'Effacer', surClic: vue.surEffacer } : null,
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: vue.surValider }
    ]);
    return cible;
  }

  // 23/12/2026 (maquette « Les haltères de ta salle » v1, validée par Aurélien) — LES HALTÈRES DE LA SALLE : des modèles de départ (des valeurs à
  // corriger, la phrase le dit), une carte par plage (« de … à … de … en … », deux compteurs), « Ajouter une plage », puis l'aperçu : chaque
  // haltère et, dessous, la paire (la charge qu'on note). La feuille ne décide rien : `vue.surHalteres` porte les gestes (`modele`, `bouger`,
  // `ajouter`, `retirer`), les nombres et les phrases viennent de `THProfil`.
  function halteresDeLaSalle(cible, b, vue) {
    var P = racine.THProfil, M = racine.THModele;
    var carte = el('div', 'el-carte ha-carte');
    carte.dataset.reglage = 'halteres';
    carte.appendChild(el('div', 'choix-groupe salle-titre', 'Les haltères de ma salle'));
    carte.appendChild(el('p', 'feuille-aide', P.PHRASE_HALTERES_DE_SALLE));
    var modeles = el('div', 'q-puces');
    var courant = P.modeleDeSalleDe(b);
    P.MODELES_DE_SALLE.concat([{ cle: 'inconnu', nom: 'Je ne sais pas' }]).forEach(function (m) {
      var on = m.cle === 'inconnu' ? !(b.halteres && b.halteres.length) : courant === m.cle;
      var n = el('button', 'q-puce' + (on ? ' on' : ''), m.nom);
      n.type = 'button';
      n.dataset.cle = m.cle;
      n.setAttribute('aria-pressed', on ? 'true' : 'false');
      n.addEventListener('click', function () { vue.surHalteres.modele(m.cle === 'inconnu' ? null : m.cle); });
      modeles.appendChild(n);
    });
    carte.appendChild(modeles);
    var lignes = b.halteres || [], debuts = P.debutsDesTranches(b);
    if (lignes.length) carte.appendChild(el('p', 'feuille-aide', P.PHRASE_MODELES_DE_SALLE));
    var compteur = function (i, champ, valeur) {
      var c = el('span', 'ha-compteur');
      var moins = el('button', 'ha-cran', '-'), plus = el('button', 'ha-cran', '\uff0b');
      [moins, plus].forEach(function (x, k) {
        x.type = 'button';
        x.setAttribute('aria-label', (k ? 'Augmenter ' : 'Diminuer ') + (champ === 'jusqua' ? 'le plus lourd' : 'l’écart'));
        x.addEventListener('click', function () { vue.surHalteres.bouger(i, champ, k ? 1 : -1); });
      });
      c.appendChild(moins);
      var v = el('span', 'ha-valeur', valeur === null || valeur === undefined ? '…' : M.nombreSigne(valeur));
      v.dataset.champ = champ;
      c.appendChild(v);
      c.appendChild(plus);
      return c;
    };
    lignes.forEach(function (l, i) {
      var r = el('div', 'ha-plage');
      r.dataset.i = String(i);
      r.appendChild(el('span', 'ha-mot', 'de ' + M.nombreSigne(debuts[i]) + ' à'));
      r.appendChild(compteur(i, 'jusqua', l.jusqua));
      r.appendChild(el('span', 'ha-mot', 'kg, de'));
      r.appendChild(compteur(i, 'pas', l.pas));
      r.appendChild(el('span', 'ha-mot', 'en ' + M.nombreSigne(l.pas)));
      var x = el('button', 'el-retirer', '\u00d7');
      x.type = 'button';
      x.setAttribute('aria-label', 'Retirer cette plage');
      x.addEventListener('click', function () { vue.surHalteres.retirer(i); });
      r.appendChild(x);
      carte.appendChild(r);
    });
    if (lignes.length < P.SALLE_TRANCHES_MAX) {
      var ajout = el('button', 'discret el-ajout', '\uff0b Ajouter une plage');
      ajout.type = 'button';
      ajout.addEventListener('click', function () { vue.surHalteres.ajouter(); });
      carte.appendChild(ajout);
    }
    var apercu = P.apercuDesHalteres(b);
    if (apercu.length) {
      carte.appendChild(el('div', 'choix-groupe salle-titre ha-titre', 'Ce que je te proposerai'));
      var rack = el('div', 'ha-apercu');
      apercu.forEach(function (a) {
        var p = el('span', 'ha-pastille', M.nombreSigne(a.haltere));
        p.appendChild(el('small', null, ' ' + M.nombreSigne(a.paire)));
        rack.appendChild(p);
      });
      carte.appendChild(rack);
      carte.appendChild(el('p', 'feuille-aide', 'Le premier nombre est un haltère, le petit la paire : c’est elle que tu notes. Je ne te propose que des charges de cette liste.'));
    }
    cible.appendChild(carte);
  }

  // 190 — « Le plus petit disque » et « Une barre de traction » : un titre, sa phrase, des puces (`blocPuces`, celles du
  // questionnaire). Le geste est `vue.surReglage(cle, valeur)` ; la feuille ne décide rien.
  function lignesDuMateriel(cible, b, vue) {
    racine.THProfil.lignesMateriel(b).forEach(function (l) {
      var carte = el('div', 'el-carte');
      carte.dataset.reglage = l.cle;
      carte.appendChild(el('div', 'choix-groupe salle-titre', l.titre));
      carte.appendChild(el('p', 'feuille-aide', l.aide));
      carte.appendChild(blocPuces({ cle: l.cle, valeur: l.valeur, multiple: l.multiple, valeurs: l.valeurs, absence: l.absence, options: l.options },
        { surChoix: function (c, v) { vue.surReglage(c, v); } }));
      cible.appendChild(carte);
    });
  }

  // 132 — UNE PASTILLE : la couleur que le nom dit (`THModele.pastilleElastique`), ou neutre.
  function pastille(nom) {
    var p = el('span', 'el-pastille');
    var c = racine.THModele.pastilleElastique(nom);
    if (c) p.style.background = c;
    else p.className += ' neutre';
    return p;
  }

  // 132 — MES ÉLASTIQUES, dans Ma salle : « Grands élastiques » (nom, kg facultatif) et « Mini-bandes » (nom seul),
  // chacune rangée du plus fort au plus léger EN GLISSANT par la poignée ; puis « J'ai noté une aide à l'élastique :
  // en kg / par son nom ». La feuille ne décide rien : `vue.surAjouterElastique(liste, nom, kg)`,
  // `vue.surRetirerElastique(liste, i)`, `vue.surDeplacerElastique(liste, de, vers)`, `vue.surParNom(bool)` ; les
  // phrases et la borne viennent de `THProfil`.
  function elastiquesDeLaSalle(cible, b, vue) {
    var P = racine.THProfil, M = racine.THModele;
    [['elastiques', 'Grands élastiques', P.PHRASE_GRANDS_ELASTIQUES, 'Ajouter un élastique'],
     ['mini_bandes', 'Mini-bandes', P.PHRASE_MINI_BANDES, 'Ajouter une mini-bande']].forEach(function (t) {
      var liste = t[0], avecKg = liste === 'elastiques';
      var carte = el('div', 'el-carte');
      carte.dataset.liste = liste;
      carte.appendChild(el('div', 'choix-groupe salle-titre', t[1]));
      carte.appendChild(el('p', 'feuille-aide', t[2]));
      var rangs = el('div', 'el-rangs');
      var elements = (b[liste] || []);
      elements.forEach(function (e, i) {
        var r = el('div', 'el-rang');
        r.dataset.i = String(i);
        var poignee = el('span', 'el-poignee', '\u22ee\u22ee');
        poignee.setAttribute('aria-label', 'Glisser pour ranger ' + e.nom);
        poignee.setAttribute('role', 'button');
        r.appendChild(poignee);
        r.appendChild(pastille(e.nom));
        r.appendChild(el('span', 'el-nom', e.nom));
        r.appendChild(el('span', 'el-kg num', avecKg ? (e.kg !== undefined && e.kg !== null ? M.kgTexte(e.kg) : '\u2014') : ''));
        var x = el('button', 'el-retirer', '\u00d7');
        x.type = 'button';
        x.setAttribute('aria-label', 'Retirer ' + e.nom);
        x.addEventListener('click', function () { vue.surRetirerElastique(liste, i); });
        r.appendChild(x);
        glisserPourRanger(poignee, r, rangs, i, function (vers) { vue.surDeplacerElastique(liste, i, vers); });
        rangs.appendChild(r);
      });
      carte.appendChild(rangs);
      if (elements.length > 1) {
        var ordre = el('div', 'el-ordre');
        ordre.appendChild(el('span', '', 'le plus fort'));
        ordre.appendChild(el('span', '', 'le plus léger'));
        carte.appendChild(ordre);
      }
      if (P.peutAjouterElastique(b, liste)) {
        var ajout = el('button', 'discret el-ajout', '\uff0b ' + t[3]);
        ajout.type = 'button';
        carte.appendChild(ajout);
        // « ＋ » : le nom (et le kg d'un grand élastique, facultatif), puis « Ajouter ». Rien ne s'ajoute avant.
        var ouvrirSaisie = function (tape) {
          if (carte.querySelector('.el-saisie')) return;
          var saisie = el('div', 'salle-ajout el-saisie');
          var nom = doc.createElement('input');
          nom.type = 'text';
          nom.maxLength = 30;
          nom.placeholder = 'Nom';
          nom.setAttribute('aria-label', 'Nom de l’élastique');
          nom.className = 'el-champ-nom';
          nom.value = (tape && tape.nom) || '';
          saisie.appendChild(nom);
          var kg = null;
          if (avecKg) {
            kg = doc.createElement('input');
            kg.type = 'text';   // comme les autres poids : la virgule se lit par `Modele.lireNombre`
            kg.inputMode = 'decimal';
            kg.placeholder = 'kg';
            kg.setAttribute('aria-label', 'Son aide en kg, facultative');
            kg.className = 'el-champ-kg';
            kg.value = (tape && tape.kg) || '';
            saisie.appendChild(kg);
          }
          var ok = el('button', 'discret', 'Ajouter');
          ok.type = 'button';
          ok.addEventListener('click', function () { vue.surAjouterElastique(liste, nom.value, kg ? kg.value : null); });
          saisie.appendChild(ok);
          carte.insertBefore(saisie, ajout);
          nom.focus();
        };
        ajout.addEventListener('click', function () { ouvrirSaisie(null); });
        // Une saisie refusée revient telle qu'elle a été tapée : on corrige, on ne retape pas.
        if (vue.elastiqueRefuse && vue.elastiqueRefuse.liste === liste) ouvrirSaisie(vue.elastiqueRefuse);
      }
      cible.appendChild(carte);
    });
    var parNom = b.elastiques_par_nom === true;
    var carteChoix = el('div', 'el-carte el-choix-carte');
    carteChoix.appendChild(el('div', 'choix-groupe salle-titre', 'J’ai noté une aide à l’élastique'));
    var choix = el('div', 'el-choix');
    [[false, 'en kg'], [true, 'par son nom']].forEach(function (c) {
      var on = parNom === c[0];
      var bt = el('button', 'q-puce' + (on ? ' on' : ''), c[1]);
      bt.type = 'button';
      bt.dataset.choix = c[0] ? 'nom' : 'kg';
      bt.setAttribute('aria-pressed', on ? 'true' : 'false');
      bt.addEventListener('click', function () { vue.surParNom(c[0]); });
      choix.appendChild(bt);
    });
    carteChoix.appendChild(choix);
    carteChoix.appendChild(el('p', 'feuille-aide', P.PHRASE_PAR_NOM));
    cible.appendChild(carteChoix);
  }

  // 132 (ECRAN-SAISIE §3 ter.6, maquette `maquette-elastiques-v2.html`, écran 3) — LA FEUILLE DE CHOIX DE L'ÉLASTIQUE :
  // la liste qui va avec l'exercice, dans son ordre (du plus fort au plus léger), avec la pastille, « le plus fort » sur
  // le premier, la coche sur le choisi. `vue` : `{ exercice, numero, liste: [noms], mini, choisi, surChoix(nom),
  // surAnnuler, surAjouter }`. `surAjouter` absent : la liste est pleine. Elle ne décide rien.
  function rendreFeuilleElastique(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.exercice, vue.titre, null);
    var l = el('div', 'el-feuille');
    (vue.liste || []).forEach(function (nom, i) {
      var sel = nom === vue.choisi;
      var b = el('button', 'el-rang el-choisir' + (sel ? ' sel' : ''));
      b.type = 'button';
      b.dataset.nom = nom;
      b.setAttribute('aria-pressed', sel ? 'true' : 'false');
      b.appendChild(el('span', '', ''));
      b.appendChild(pastille(nom));
      b.appendChild(el('span', 'el-nom', nom));
      b.appendChild(el('span', 'el-kg', sel ? '\u2713' : (i === 0 && vue.liste.length > 1 ? (vue.mini ? 'la plus forte' : 'le plus fort') : '')));
      b.addEventListener('click', function () { vue.surChoix(nom); });
      l.appendChild(b);
    });
    if (vue.surAjouter) {
      var plus = el('button', 'el-ajouter', '+ Ajouter un élastique');
      plus.type = 'button';
      plus.addEventListener('click', vue.surAjouter);
      l.appendChild(plus);
    }
    cible.appendChild(l);
    piedFeuille(cible, [{ classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true }]);
    return cible;
  }

  // 163 (MOTEUR §10 ter, ECRAN-SAISIE §3 ter.6) — « AJOUTE TES ÉLASTIQUES » : au premier usage, la feuille où l'on
  // choisit PAR SON NOM (Noir, Rouge… du plus fort au plus léger) ou PAR SON POIDS (kg). `vue` : `{ exercice, mini,
  // noms: [...], erreur, surValider({ noms, kgs }), surAnnuler }`. Elle ne décide rien : la liste rangée et le réglage
  // « par son nom » sont ceux de `THProfil.elastiquesAjoutes`.
  function rendreFeuilleAjoutElastiques(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Ajoute tes élastiques', vue.exercice, null);
    cible.appendChild(el('p', 'feuille-aide', vue.mini
      ? 'Tes mini-bandes, par leur nom, rangées du plus fort au plus léger.'
      : 'Choisis tes élastiques par leur nom, ou par leur poids. Tu pourras les ranger dans le Profil, Ma salle.'));
    var choisis = {};
    var mode = vue.parKg && !vue.mini ? 'kg' : 'nom';
    var corps = el('div', 'el-ajout-corps');
    var segment = el('div', 'el-choix');
    var champKg = null;
    var dessiner = function () {
      vider(corps);
      if (mode === 'nom') {
        var puces = el('div', 'q-puces salle-puces el-noms');
        (vue.noms || []).forEach(function (nom) {
          var on = choisis[nom] === true;
          var b = el('button', 'q-puce' + (on ? ' on' : ''), '');
          b.type = 'button';
          b.dataset.nom = nom;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.appendChild(pastille(nom));
          b.appendChild(el('span', 'el-nom', nom));
          b.addEventListener('click', function () { choisis[nom] = !choisis[nom]; dessiner(); });
          puces.appendChild(b);
        });
        corps.appendChild(puces);
        corps.appendChild(el('div', 'el-ordre')).appendChild(el('span', '', 'le plus fort'));
      } else {
        var lab = el('label', 'champ-texte');
        lab.appendChild(el('span', '', 'Le poids de mon aide, en kg (plusieurs : 10, 20, 35)'));
        champKg = doc.createElement('input');
        champKg.type = 'text';
        champKg.inputMode = 'decimal';
        champKg.placeholder = 'kg';
        champKg.className = 'el-champ-kg';
        champKg.setAttribute('aria-label', 'Poids des élastiques, en kg');
        lab.appendChild(champKg);
        corps.appendChild(lab);
      }
    };
    if (!vue.mini) {
      [['nom', 'par son nom'], ['kg', 'par son poids']].forEach(function (c) {
        var bt = el('button', 'q-puce' + (c[0] === mode ? ' on' : ''), c[1]);
        bt.type = 'button';
        bt.dataset.choix = c[0];
        bt.addEventListener('click', function () {
          mode = c[0];
          Array.prototype.forEach.call(segment.children, function (x) {
            x.className = 'q-puce' + (x.dataset.choix === mode ? ' on' : '');
            x.setAttribute('aria-pressed', x.dataset.choix === mode ? 'true' : 'false');
          });
          dessiner();
        });
        bt.setAttribute('aria-pressed', c[0] === mode ? 'true' : 'false');
        segment.appendChild(bt);
      });
      cible.appendChild(segment);
    }
    cible.appendChild(corps);
    dessiner();
    cible.appendChild(el('p', 'feuille-err', vue.erreur || ''));
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: function () {
        var noms = Object.keys(choisis).filter(function (n) { return choisis[n]; });
        var kgs = [];
        if (mode === 'kg' && champKg) {
          String(champKg.value || '').split(/;\s*|,\s+|\s+/).forEach(function (t) {
            var v = t.trim() === '' ? null : M().lireNombre(t);
            if (v !== null) kgs.push(v);
          });
          if (String(champKg.value || '').trim() !== '' && !kgs.length) kgs.push(NaN);
        }
        vue.surValider({ noms: noms, kgs: kgs });
      } }
    ]);
    return cible;
  }

  // Glisser une rangée par sa poignée : la rangée suit le doigt, et au lâcher la place se lit sur la hauteur des autres
  // rangées (le milieu de chacune). Rien ne change sans déplacement réel.
  function glisserPourRanger(poignee, rang, conteneur, i, surLacher) {
    var depart = null;
    poignee.addEventListener('pointerdown', function (e) {
      depart = e.clientY;
      if (poignee.setPointerCapture && e.pointerId !== undefined) {
        try { poignee.setPointerCapture(e.pointerId); } catch (x) { /* rien */ }
      }
      rang.classList.add('glisse');
      e.preventDefault();
    });
    poignee.addEventListener('pointermove', function (e) {
      if (depart === null) return;
      rang.style.transform = 'translateY(' + (e.clientY - depart) + 'px)';
    });
    var lacher = function (e) {
      if (depart === null) return;
      var y = e.clientY;
      depart = null;
      rang.style.transform = '';
      rang.classList.remove('glisse');
      var autres = Array.prototype.slice.call(conteneur.children);
      var vers = 0;
      autres.forEach(function (a, k) {
        if (k === i) return;
        var bx = a.getBoundingClientRect();
        if (y > bx.top + bx.height / 2) vers = k < i ? k + 1 : k;
      });
      // Au-dessus de tout : la première place ; sinon, la dernière rangée dépassée (décalée de la rangée qui part).
      if (vers !== i) surLacher(Math.max(0, Math.min(autres.length - 1, vers)));
    };
    poignee.addEventListener('pointerup', lacher);
    poignee.addEventListener('pointercancel', function () {
      depart = null; rang.style.transform = ''; rang.classList.remove('glisse');
    });
  }

  // 26/12/2026 — « CE QUE LE COACH A RETENU » : la page du Profil. `vue` : `{ aide, vide, pre, rubriques: [{ titre, lignes: [{ id, titre, sous, efface, bouton, surClic }] }] }`.
  function rendreRetenu(cible, vue) {
    // Le doigt (ou le lecteur d'écran) reste sur sa ligne à chaque redessin : le bouton de la même ligne reprend la place.
    var tenue = doc.activeElement && cible.contains(doc.activeElement) ? doc.activeElement.parentNode.dataset.retenu : null, aReprendre = null;
    vider(cible);
    cible.appendChild(el('p', 'retenu-aide', vue.aide));
    if (vue.pre) cible.appendChild(el('p', 'retenu-aide', vue.pre));
    if (!vue.rubriques.length) cible.appendChild(el('p', 'vide', vue.vide));
    vue.rubriques.forEach(function (r) {
      cible.appendChild(el('h3', 'p-sect', r.titre));
      var g = el('div', 'p-groupe');
      r.lignes.forEach(function (l) {
        var ligne = el('div', 'retenu-ligne' + (l.efface ? ' efface' : ''));
        ligne.dataset.retenu = l.id;
        var t = el('span', 'retenu-texte', l.titre);
        t.appendChild(el('small', '', l.sous));
        ligne.appendChild(t);
        var b = el('button', 'retenu-geste', l.bouton);
        b.type = 'button';
        b.setAttribute('aria-label', l.bouton + '\u00a0: ' + l.titre);
        b.addEventListener('click', l.surClic);
        ligne.appendChild(b);
        g.appendChild(ligne);
        if (l.id === tenue) aReprendre = b;
      });
      cible.appendChild(g);
    });
    if (aReprendre) aReprendre.focus();
    return cible;
  }

  // Une saisie libre : taille, date de naissance, bio, pseudo, mot de passe.
  // `type` est celui de l'input — `date` et `number` ouvrent le bon clavier sur
  // Android, ce qu'aucun `text` ne fait.
  function rendreFeuilleSaisie(cible, vue) {
    vider(cible);
    teteFeuille(cible, vue.titre, null, vue.aide);
    var env = el('label', 'champ-texte');
    env.appendChild(el('span', '', vue.etiquette || vue.titre));
    var n = doc.createElement(vue.lignes ? 'textarea' : 'input');
    if (vue.lignes) n.rows = vue.lignes;
    else n.type = vue.type || 'text';
    if (vue.max) n.maxLength = vue.max;
    if (vue.inputMode) n.inputMode = vue.inputMode;
    if (vue.placeholder) n.placeholder = vue.placeholder;
    if (vue.autocomplete) n.autocomplete = vue.autocomplete;
    n.value = (vue.valeur === null || vue.valeur === undefined) ? '' : String(vue.valeur);
    env.appendChild(n);
    cible.appendChild(env);
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    piedFeuille(cible, [
      vue.surEffacer ? { classe: 'des', texte: 'Effacer', surClic: vue.surEffacer } : null,
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: function (ev) {
        // ⚠️ LE REFUS RESTE DANS LA FEUILLE. Fermer sur une valeur invalide
        // perdrait la saisie sans rien dire — et la borne qu'on double ici est
        // un CHECK de la base, dont le refus part en 23514, code DÉFINITIF dans
        // la file. Mieux vaut une phrase tout de suite qu'une ligne morte.
        var verdict = vue.surValider(n.value);
        // 60-5 — une validation peut ATTENDRE une réponse (le pseudo est vérifié avant la fermeture) : le
        // bouton se grise le temps de la question, pour qu'un second tap n'en pose pas une deuxième. Le refus
        // qui arrive se lit comme les autres ; la feuille fermée entre-temps n'a plus rien à dire.
        if (verdict && typeof verdict.then === 'function') {
          var bouton = ev && ev.currentTarget;
          if (bouton) bouton.disabled = true;
          // Le refus de l'essai d'AVANT ne parle plus de ce qu'on vérifie ; et le champ ne bouge pas pendant
          // l'attente (le pseudo écrit est celui qui est demandé, pas un autre).
          err.textContent = '';
          n.readOnly = true;
          var fin = function (refus) {
            if (bouton) bouton.disabled = false;
            n.readOnly = false;
            if (refus) { err.textContent = refus; n.focus(); }
          };
          verdict.then(fin, function () { fin(null); });
          return;
        }
        if (verdict) { err.textContent = verdict; n.focus(); }
      } }
    ]);
    return cible;
  }

  // ── Le carnet corporel (étape 2) ───────────────────────────────────────
  // Les deux onglets (Poids · Mensurations). Le rendu ne décide rien : `surChoix` reçoit la clé.
  function rendreOngletsCarnet(cible, onglet, surChoix, surBilan) {
    if (!cible) return;
    vider(cible);
    var barre = el('div', 'periodes');
    [{ cle: 'poids', libelle: 'Poids' }, { cle: 'mensurations', libelle: 'Mensurations' }, { cle: 'photos', libelle: 'Photos' }].forEach(function (o) {
      var b = el('button', 'periode' + (o.cle === onglet ? ' actif' : ''), o.libelle);
      b.type = 'button';
      b.setAttribute('aria-pressed', o.cle === onglet ? 'true' : 'false');
      b.addEventListener('click', function () { surChoix(o.cle); });
      barre.appendChild(b);
    });
    cible.appendChild(barre);
    // 17/12/2026 — « Dans ton bilan » : ce que la personne passe dans « Ton année » (rien par défaut). Une entrée discrète, jamais une carte.
    if (surBilan) {
      var bb = el('button', 'carnet-bilan', 'Dans mon bilan');
      bb.type = 'button';
      bb.addEventListener('click', surBilan);
      cible.appendChild(bb);
    }
  }

  // Une case à cocher : un titre, une ligne dessous. `surChange(coche)`.
  function caseACocher(titre, sous, coche, surChange) {
    var b = el('button', 'bilan-case');
    b.type = 'button';
    b.setAttribute('role', 'checkbox');
    var marque = el('span', 'bilan-marque');
    var g = el('span', 'bilan-g');
    g.appendChild(el('span', 'bilan-t', titre));
    if (sous) g.appendChild(el('span', 'bilan-s', sous));
    b.appendChild(marque); b.appendChild(g);
    var peindre = function () { b.setAttribute('aria-checked', coche ? 'true' : 'false'); marque.className = 'bilan-marque' + (coche ? ' on' : ''); };
    peindre();
    b.addEventListener('click', function () { coche = !coche; peindre(); surChange(coche); });
    return b;
  }

  // La feuille « Dans ton bilan » : deux cases (Poids, Mensurations), rien de coché par défaut. `vue` : `{ poids, mensurations, surValider(choix),
  // surAnnuler }`. Elle dit ce que chaque case ajoute ; elle ne juge rien.
  function rendreFeuilleBilanCorps(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Dans mon bilan', null, 'Choisis ce qui passe dans « Mon année ». Rien n’y passe tant que tu ne l’as pas choisi.');
    var etat = { poids: !!vue.poids, mensurations: !!vue.mensurations };
    var liste = el('div', 'bilan-cases');
    [{ cle: 'poids', titre: 'Poids', sous: 'La courbe de tes moyennes, mois par mois.' },
     { cle: 'mensurations', titre: 'Mensurations', sous: 'Les zones que tu as mesurées au moins deux fois.' }].forEach(function (o) {
      liste.appendChild(caseACocher(o.titre, o.sous, etat[o.cle], function (v) { etat[o.cle] = v; }));
    });
    cible.appendChild(liste);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Enregistrer', surClic: function () { vue.surValider({ poids: etat.poids, mensurations: etat.mensurations }); } }
    ]);
  }

  // Le choix de la mesure suivie (une puce par mesure déjà prise) et « + Mensurations ». `choix` : `THCorps.choixMesures`.
  function rendreChoixMesure(cible, choix, courante, surChoix, surAjouter) {
    if (!cible) return;
    vider(cible);
    var barre = el('div', 'periodes');
    (choix || []).forEach(function (c) {
      var b = el('button', 'periode' + (c.cle === courante ? ' actif' : ''), c.libelle);
      b.type = 'button';
      b.setAttribute('aria-pressed', c.cle === courante ? 'true' : 'false');
      b.addEventListener('click', function () { surChoix(c.cle); });
      barre.appendChild(b);
    });
    var ajout = el('button', 'periode', '+ Mensurations');
    ajout.type = 'button';
    ajout.addEventListener('click', surAjouter);
    barre.appendChild(ajout);
    cible.appendChild(barre);
  }

  // La feuille « Mensurations » : le jour, puis un champ par mesure (la dernière valeur en indice). `surValider(valeurs, jour)`
  // rend la phrase de refus, qui reste dans la feuille.
  function rendreFeuilleMensurations(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Mensurations', null, 'En centimètres. ' + (vue.conseil ? vue.conseil + ' ' : '') + 'Laisse vide ce que tu n’as pas mesuré.');
    var jourChamp = null;
    var champs = {};
    var ligne = function (etiquette, type, valeur, cle) {
      var env = el('label', 'champ-texte');
      env.appendChild(el('span', '', etiquette));
      var n = doc.createElement('input');
      n.type = type;
      n.setAttribute('data-cle', cle);
      if (type === 'text') n.inputMode = 'decimal';
      if (type === 'date' && vue.max) n.max = vue.max;
      n.value = valeur === null || valeur === undefined ? '' : String(valeur);
      env.appendChild(n);
      cible.appendChild(env);
      return n;
    };
    jourChamp = ligne('Date', 'date', vue.jour, 'jour');
    vue.champs.forEach(function (c) {
      var n = ligne(c.libelle + ' (cm)', 'text', '', c.cle);
      n.placeholder = (vue.indices && vue.indices[c.cle]) || 'cm';
      champs[c.cle] = n;
    });
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: function () {
        var valeurs = {};
        Object.keys(champs).forEach(function (k) { valeurs[k] = champs[k].value; });
        var refus = vue.surValider(valeurs, jourChamp.value);
        if (refus) err.textContent = refus;
      } }
    ]);
    return cible;
  }

  // ── Le carnet corporel, étape 3 : les photos (sur ce téléphone seulement) ──
  // `vue` : { photos: [{ id, jour, pose, libellePose, url }], surAjouter(fichier), surOuvrir(photo), erreur }.
  function rendrePhotos(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.appendChild(el('p', 'photos-note', 'Tes photos restent sur ce téléphone, elles ne sont jamais envoyées. Si tu changes de téléphone ou si tu supprimes l’app, elles sont perdues.'));
    var choisir = doc.createElement('input');
    choisir.type = 'file';
    choisir.accept = 'image/*';
    choisir.hidden = true;
    choisir.addEventListener('change', function () {
      var f = choisir.files && choisir.files[0];
      choisir.value = '';
      if (f) vue.surAjouter(f);
    });
    var ajout = el('button', 'periode photos-ajout', '+ Photo');
    ajout.type = 'button';
    ajout.addEventListener('click', function () { choisir.click(); });
    cible.appendChild(ajout);
    cible.appendChild(choisir);
    if (vue.erreur) cible.appendChild(el('p', 'feuille-err', vue.erreur));
    if (!vue.photos.length) {
      cible.appendChild(el('p', 'photos-vide', 'Pas encore de photo.'));
      return;
    }
    var grille = el('div', 'photos-grille');
    vue.photos.forEach(function (p) {
      p.jourTexte = M().jourDit(p.jour);
      var b = el('button', 'photos-case', '');
      b.type = 'button';
      b.setAttribute('aria-label', p.libellePose + ', ' + p.jourTexte);
      var img = doc.createElement('img');
      img.src = p.url;
      img.alt = '';
      b.appendChild(img);
      b.appendChild(el('span', 'photos-legende', p.jourTexte + ' · ' + p.libellePose));
      b.addEventListener('click', function () { vue.surOuvrir(p); });
      grille.appendChild(b);
    });
    cible.appendChild(grille);
  }

  // La feuille d'ajout : l'aperçu, le jour, la pose. `surValider(jour, pose)` rend la phrase de refus, qui reste dans la feuille.
  function rendreFeuillePhotoAjout(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Nouvelle photo', null, 'Elle reste sur ce téléphone.');
    var img = doc.createElement('img');
    img.src = vue.apercu;
    img.alt = '';
    img.className = 'photos-apercu';
    cible.appendChild(img);
    var champJour = el('label', 'champ-texte');
    champJour.appendChild(el('span', '', 'Date'));
    var jour = doc.createElement('input');
    jour.type = 'date';
    if (vue.max) jour.max = vue.max;
    jour.value = vue.jour;
    champJour.appendChild(jour);
    cible.appendChild(champJour);
    var pose = vue.pose;
    var barre = el('div', 'periodes');
    var boutons = {};
    vue.poses.forEach(function (o) {
      var b = el('button', 'periode' + (o.cle === pose ? ' actif' : ''), o.libelle);
      b.type = 'button';
      b.setAttribute('aria-pressed', o.cle === pose ? 'true' : 'false');
      b.addEventListener('click', function () {
        pose = o.cle;
        Object.keys(boutons).forEach(function (k) {
          boutons[k].className = 'periode' + (k === pose ? ' actif' : '');
          boutons[k].setAttribute('aria-pressed', k === pose ? 'true' : 'false');
        });
      });
      boutons[o.cle] = b;
      barre.appendChild(b);
    });
    cible.appendChild(barre);
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Enregistrer', surClic: function () {
        var refus = vue.surValider(jour.value, pose);
        if (refus) err.textContent = refus;
      } }
    ]);
    return cible;
  }

  // La feuille d'une photo : grande, et à côté la précédente de la même pose s'il y en a une ; « Supprimer » demande un second toucher.
  function rendreFeuillePhoto(cible, vue) {
    vider(cible);
    vue.photo.jourTexte = M().jourDit(vue.photo.jour);
    if (vue.precedente) vue.precedente.jourTexte = M().jourDit(vue.precedente.jour);
    teteFeuille(cible, vue.photo.libellePose + ' · ' + vue.photo.jourTexte, null, null);
    var cadre = el('div', 'photos-duo' + (vue.precedente ? '' : ' seule'));
    var poser = function (p, legende) {
      var f = el('figure', 'photos-fig');
      var img = doc.createElement('img');
      img.src = p.url;
      img.alt = legende;
      f.appendChild(img);
      f.appendChild(el('figcaption', '', legende));
      cadre.appendChild(f);
    };
    if (vue.precedente) poser(vue.precedente, vue.precedente.jourTexte);
    poser(vue.photo, vue.photo.jourTexte);
    cible.appendChild(cadre);
    if (!vue.precedente) cible.appendChild(el('p', 'photos-note', 'Pas de photo plus ancienne dans cette pose.'));
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    var armee = false;
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Fermer', surClic: vue.surFermer },
      { classe: 'sec', texte: 'Supprimer', surClic: function () {
        // Un second toucher : une photo supprimée ne se retrouve pas (elle n'est nulle part ailleurs).
        if (!armee) { armee = true; err.textContent = 'Cette photo n’existe que sur ce téléphone. Touche encore « Supprimer » pour l’effacer.'; return; }
        vue.surSupprimer();
      } }
    ]);
    return cible;
  }

  // 92 — LA PESÉE DEPUIS LE PROFIL : deux champs (le poids, le jour). Le rendu ne décide rien : `surValider`
  // rend la phrase de refus, qui reste dans la feuille (le CHECK de la base est doublé avant la file).
  function rendreFeuillePesee(cible, vue) {
    vider(cible);
    teteFeuille(cible, 'Poids', null, vue.aide || null);
    var champ = function (etiquette, type, valeur, cle) {
      var env = el('label', 'champ-texte');
      env.appendChild(el('span', '', etiquette));
      var n = doc.createElement('input');
      n.type = type;
      n.setAttribute('data-cle', cle);
      if (type === 'text') { n.inputMode = 'decimal'; n.placeholder = 'kg'; }
      if (type === 'date' && vue.max) n.max = vue.max;
      n.value = valeur === null || valeur === undefined ? '' : String(valeur);
      env.appendChild(n);
      cible.appendChild(env);
      return n;
    };
    var poids = champ('Poids (kg)', 'text', vue.poids, 'poids');
    var jour = champ('Date', 'date', vue.jour, 'jour');
    // Carnet corporel : la masse grasse, facultative, saisie d'après la balance de la personne (le coach n'en dit rien).
    var graisse = champ('Masse grasse (%), facultatif', 'text', vue.graisse, 'graisse');
    graisse.placeholder = '%';
    var err = el('p', 'feuille-err', '');
    cible.appendChild(err);
    piedFeuille(cible, [
      { classe: 'sec', texte: 'Annuler', surClic: vue.surAnnuler, refus: true },
      { classe: 'pri', texte: 'Valider', surClic: function () {
        var refus = vue.surValider(poids.value, jour.value, graisse.value);
        if (refus) { err.textContent = refus; poids.focus(); }
      } }
    ]);
    return cible;
  }

  // 26/12/2026 (maquette validée ; delta `2026-12-26-import-halteres.md`) — « MES HALTÈRES » : combien la personne tenait dans chaque main. `v` vient de
  // `THImportHevy.vueDesHalteres` (les mots, les lignes) ; ce rendu ne calcule rien et n'écrit aucune phrase, sauf « Changer » et « Changer la date ».
  function rendreHalteresImport(cible, v, bouton, ouvert) {
    cible.appendChild(el('div', 'imp-groupe', v.titre));
    var bloc = el('div', 'imp-halteres');
    cible.appendChild(bloc);
    if (v.replie) {
      bloc.appendChild(el('p', 'imp-h-aide', v.replie));
      bloc.appendChild(bouton('Changer', 'imp-lien imp-h-changer', v.surChanger));
      return;
    }
    var question = el('p', 'imp-h-question', v.question);
    question.id = 'imp-halteres-question';
    bloc.appendChild(question);
    var choix = el('div', 'imp-h-choix');
    choix.setAttribute('role', 'radiogroup');
    choix.setAttribute('aria-labelledby', question.id);
    v.options.forEach(function (o) {
      var b = bouton('', 'option-zone' + (o.choisie ? ' active' : ''), function () { v.surChoisir(o.cle); });
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', o.choisie ? 'true' : 'false');
      b.dataset.cle = o.cle;
      b.appendChild(el('span', 'oz-rond'));
      b.appendChild(el('span', 'oz-nom', o.libelle));
      b.appendChild(el('span', 'oz-sous', o.sous));
      choix.appendChild(b);
    });
    bloc.appendChild(choix);
    if (v.alerte) bloc.appendChild(el('p', 'imp-h-aide imp-h-alerte', v.alerte));
    if (v.aide) bloc.appendChild(el('p', 'imp-h-aide', v.aide));
    (v.dates || []).forEach(function (d) {
      var p = el('p', 'imp-h-date');
      p.appendChild(el('b', '', d[0]));
      p.appendChild(doc.createTextNode(' ' + d[1]));
      bloc.appendChild(p);
    });
    if (v.date && v.date.ouverte) {
      var champ = el('label', 'champ-texte');
      champ.appendChild(el('span', '', v.date.libelle));
      var jour = doc.createElement('input');
      jour.type = 'date';
      jour.min = v.date.min;
      jour.max = v.date.max;
      jour.value = v.date.jour || '';
      jour.addEventListener('change', function () { v.surDate(jour.value); });
      champ.appendChild(jour);
      bloc.appendChild(champ);
    } else if (v.date) bloc.appendChild(bouton('Changer la date', 'imp-lien imp-h-changer-date', v.surChangerDate));
    if (v.aucun) bloc.appendChild(el('p', 'imp-h-aide', v.aucun));
    if (!v.lignes || !v.lignes.length) return;
    var liste = el('div', 'imp-h-exos');
    v.lignes.forEach(function (l) {
      var b = bouton('', 'imp-h-exo', function () { v.surBasculer(l.slug, !l.coche); });
      b.setAttribute('role', 'checkbox');
      b.setAttribute('aria-checked', l.coche ? 'true' : 'false');
      b.dataset.slug = l.slug;
      b.appendChild(el('span', 'imp-case' + (l.coche ? ' on' : '')));
      var g = el('span', 'imp-g');
      g.appendChild(el('span', 'imp-h-nom', l.nom));
      if (l.sous) g.appendChild(el('span', 'imp-e', l.sous));
      b.appendChild(g);
      if (!l.sous) {
        var kg = el('span', 'imp-h-kg', l.coche ? '' : l.tel);
        if (l.coche) { kg.appendChild(el('span', '', l.de + ' devient ')); kg.appendChild(el('b', '', l.vers)); }
        b.appendChild(kg);
      }
      liste.appendChild(b);
    });
    if (v.repli) bloc.appendChild(ligneRepliee('imp-halteres-liste', v.repli, liste, ouvert));
    else bloc.appendChild(liste);
    if (v.plus) bloc.appendChild(bouton(v.plus, 'imp-lien imp-h-plus', v.surToutVoir));
  }

  // ── Importer depuis Hevy (69, ECRAN-PROFIL §2.4 quater) ─────────────────
  //
  // Quatre états, un écran : les deux choix (coller, ou le fichier), l'aperçu
  // (rien n'est écrit avant « Importer »), la progression par paquets, la fin.
  // Les phrases viennent de `THImportHevy` (au mot près, K1 et la maquette) ;
  // ce rendu ne décide rien, il pose ce que `vue` dit.
  function rendreImport(cible, vue) {
    if (!cible) return;
    var listeOuverte = resteOuvert(cible, '.imp-liste'), halteresOuverts = resteOuvert(cible, '.imp-halteres-liste');
    vider(cible);
    var bouton = function (libelle, classe, surClic, actif) {
      var b = el('button', classe, libelle);
      b.type = 'button';
      if (actif === false) b.disabled = true;
      b.addEventListener('click', function () { if (!b.disabled) surClic(); });
      return b;
    };
    if (vue.etape === 'en_cours') {
      cible.appendChild(el('h2', 'titre-vue', 'Import en cours'));
      var barre = el('div', 'imp-barre');
      var plein = el('i');
      plein.style.width = (vue.progression.total ? Math.round(100 * vue.progression.fait / vue.progression.total) : 0) + '%';
      barre.appendChild(plein);
      cible.appendChild(barre);
      cible.appendChild(el('p', 'imp-aide imp-progression', vue.progression.texte));
      return cible;
    }
    // 269 — Strong, ancien format : le poids n'a pas d'unité, on la demande (une question).
    if (vue.etape === 'unite') {
      cible.appendChild(el('h2', 'titre-vue', 'Importer depuis Hevy ou Strong'));
      cible.appendChild(el('p', 'imp-ok', vue.questionUnite));
      cible.appendChild(bouton('Kilos', 'principal imp-bouton imp-unite-kg', function () { vue.surChoisirUnite('kg'); }));
      cible.appendChild(bouton('Livres', 'principal imp-bouton imp-unite-lbs', function () { vue.surChoisirUnite('lbs'); }));
      cible.appendChild(bouton('Annuler', 'discret imp-bouton imp-annuler', vue.surAnnulerUnite));
      return cible;
    }
    if (vue.etape === 'fini') {
      cible.appendChild(el('h2', 'titre-vue', vue.fin.titre));
      (vue.fin.alertes || []).forEach(function (t) { cible.appendChild(el('p', 'imp-ok imp-erreur', t)); });
      var phrase = [vue.fin.detail, vue.fin.suite].filter(Boolean).join(' ');
      if (phrase) cible.appendChild(el('p', 'imp-ok', phrase));
      if (vue.fin.halteres) {
        var pH = el('p', 'imp-ok imp-fin-halteres');
        pH.appendChild(el('b', '', vue.fin.halteres.titre));
        pH.appendChild(doc.createTextNode(' ' + vue.fin.halteres.texte));
        cible.appendChild(pH);
      }
      // 272 (C) — la carte « Ton niveau », avant le bouton de sortie.
      if (vue.niveau) {
        var zoneNiveau = el('div', 'niveau-import-zone');
        cible.appendChild(zoneNiveau);
        rendreCarteDeNiveauImport(zoneNiveau, vue.niveau);
      }
      cible.appendChild(bouton(vue.libelleFin || 'Voir l\u2019historique', 'discret imp-bouton', vue.surHistorique));
      return cible;
    }
    // 246 — l'aperçu des MESURES (pesées) : des faits, deux boutons. Chaque phrase se pose par `textContent`.
    if (vue.etape === 'mesures') {
      cible.appendChild(el('h2', 'titre-vue', vue.titre));
      if (vue.provenance) cible.appendChild(el('p', 'imp-aide imp-provenance', vue.provenance));
      vue.phrases.forEach(function (t) { cible.appendChild(el('p', 'imp-aide imp-mesure', t)); });
      cible.appendChild(bouton(vue.bouton.libelle, 'principal imp-bouton imp-importer', vue.surImporter, vue.bouton.actif));
      cible.appendChild(bouton('Annuler', 'discret imp-bouton imp-annuler', vue.surAnnuler));
      return cible;
    }
    if (vue.etape === 'apercu') {
      cible.appendChild(el('h2', 'titre-vue', vue.titre));
      if (vue.provenance) cible.appendChild(el('p', 'imp-aide imp-provenance', vue.provenance));
      if (vue.periode) cible.appendChild(el('p', 'imp-aide imp-periode', vue.periode));
      (vue.constats || []).forEach(function (t) { cible.appendChild(el('p', 'imp-aide imp-constat', t)); });
      var liste = el('div', 'imp-seances');
      vue.lignes.forEach(function (l, i) {
        var b = el('button', 'imp-seance' + (l.grise ? ' grise' : ''));
        b.type = 'button';
        b.setAttribute('role', 'checkbox');
        b.setAttribute('aria-checked', l.coche ? 'true' : 'false');
        if (l.grise) b.disabled = true;
        b.addEventListener('click', function () { if (!b.disabled) vue.surCocher(i); });
        b.appendChild(el('span', 'imp-case' + (l.grise ? ' off' : l.coche ? ' on' : '')));
        var g = el('span', 'imp-g');
        g.appendChild(el('span', 'imp-t', l.titre));
        g.appendChild(el('span', 'imp-d', l.quand));
        g.appendChild(el('span', 'imp-e', l.sous));
        b.appendChild(g);
        liste.appendChild(b);
        // 147 — une séance de plus de 5 h : « Dure 9 h 42 », et deux choix (« Sans heure de fin » par défaut).
        if (l.duree && !l.grise) {
          var d = el('div', 'imp-duree');
          d.setAttribute('role', 'radiogroup');
          d.appendChild(el('span', 'imp-duree-t', 'Dure ' + l.duree));
          [[true, 'Sans heure de fin'], [false, 'Garder ' + l.duree]].forEach(function (c) {
            var bc = el('button', 'imp-duree-c' + (!!l.sansFin === c[0] ? ' sel' : ''), c[1]);
            bc.type = 'button';
            bc.setAttribute('role', 'radio');
            bc.setAttribute('data-choix', c[0] ? 'sans-fin' : 'garder');
            bc.setAttribute('aria-checked', !!l.sansFin === c[0] ? 'true' : 'false');
            bc.addEventListener('click', function () { vue.surChoisirFin(i, c[0]); });
            d.appendChild(bc);
          });
          liste.appendChild(d);
        }
      });
      if (vue.halteres) rendreHalteresImport(cible, vue.halteres, bouton, halteresOuverts);
      // 23/12/2026 (revue des écrans, F24) — ce qui bloque et le bouton d'abord ; la liste des séances (60 lignes, 5 000 px) se déplie en dessous.
      if (vue.noms.length) {
        cible.appendChild(el('div', 'imp-groupe', vue.titreNoms));
        var r = el('div', 'imp-rattacher');
        vue.noms.forEach(function (x) {
          var ligne = el('div', 'imp-nom');
          var g2 = el('div', 'imp-g');
          g2.appendChild(el('div', 'imp-nom-t', x.nom));
          g2.appendChild(el('div', 'imp-aide', x.aide));
          ligne.appendChild(g2);
          ligne.appendChild(bouton('Choisir', 'imp-lien', function () { vue.surChoisirNom(x.nom); }));
          r.appendChild(ligne);
        });
        cible.appendChild(r);
      }
      cible.appendChild(bouton(vue.bouton.libelle, 'principal imp-bouton imp-importer', vue.surImporter, vue.bouton.actif));
      if (vue.surAnnuler) cible.appendChild(bouton('Annuler', 'discret imp-bouton imp-annuler', vue.surAnnuler));
      if (vue.attend) cible.appendChild(el('p', 'imp-aide imp-attend', vue.attend));
      if (vue.erreur) {
        var refus = el('p', 'imp-ok imp-erreur', vue.erreur);
        refus.setAttribute('role', 'alert');
        cible.appendChild(refus);
      }
      var nSeances = vue.lignes.length, longues = vue.lignes.filter(function (l) { return l.duree && !l.grise; }).length;
      if (nSeances) {
        cible.appendChild(ligneRepliee('imp-liste', (nSeances > 1 ? 'Voir les ' + nSeances + ' séances, une par une' : 'Voir la séance') +
          (longues ? ' · ' + longues + (longues > 1 ? ' durées' : ' durée') + ' à vérifier' : ''), liste, listeOuverte));
      }
      return cible;
    }
    // Les deux choix.
    cible.appendChild(el('h2', 'titre-vue', 'Importer depuis Hevy ou Strong'));
    if (vue.erreur) cible.appendChild(el('p', 'imp-ok imp-erreur', vue.erreur));
    if (vue.surUtiliserIci) cible.appendChild(bouton('Utiliser ici', 'principal imp-bouton imp-utiliser-ici', vue.surUtiliserIci));
    if (vue.attente) cible.appendChild(el('p', 'imp-ok', vue.attente));
    var c1 = el('div', 'imp-choix');
    c1.appendChild(el('b', '', 'Coller des séances'));
    c1.appendChild(el('div', 'imp-aide', 'Dans Hevy : une séance \u2192 Partager \u2192 Copier. Tu peux en coller plusieurs à la suite.'));
    var zone = el('textarea', 'imp-zone');
    zone.id = 'champ-texte-hevy';
    zone.setAttribute('aria-label', 'Le texte de Hevy');
    zone.value = vue.texte || '';
    zone.addEventListener('input', function () { vue.surSaisie(zone.value); });
    c1.appendChild(zone);
    c1.appendChild(bouton('Lire le texte', (vue.surUtiliserIci ? 'discret' : 'principal') + ' imp-bouton imp-lire', function () { vue.surLireTexte(zone.value); }, !vue.occupe));
    cible.appendChild(c1);
    var c2 = el('div', 'imp-choix');
    c2.appendChild(el('b', '', 'Choisir le fichier de Hevy ou de Strong'));
    c2.appendChild(el('div', 'imp-aide', 'L\u2019export des séances (.csv), dans les paramètres de Hevy ou de Strong. Tout ton historique d\u2019un coup.'));
    c2.appendChild(bouton('Choisir le fichier', 'discret imp-bouton imp-fichier', vue.surChoisirFichier, !vue.occupe));
    cible.appendChild(c2);
    // 187 (A2) — depuis le questionnaire : on peut y revenir sans rien importer.
    if (vue.surReprendre) cible.appendChild(bouton(vue.libelleFin, 'discret imp-bouton imp-reprendre', vue.surReprendre));
    return cible;
  }

  // ── Tous mes exercices (§2.4 bis) ────────────────────────────────────────
  //
  // Tri par dernière utilisation, recherche par nom, et un tap ouvre la page de
  // l'exercice. Ce que Hevy met dans son profil, et qui nous manquait : chez
  // nous la page d'exercice ne s'atteignait que depuis une séance EN COURS et
  // depuis Progression — donc pour voir l'historique de son couché, il fallait
  // démarrer une séance.
  function rendreMesExercices(cible, vue) {
    if (!cible) return;
    vider(cible);
    var liste = vue.exercices || [];
    if (!liste.length) {
      return message(cible, vue.recherche ? 'Aucun exercice à ce nom.' : 'Aucun exercice.', 'rien');
    }
    liste.forEach(function (x) {
      var b = el('button', 'exo-ligne' + (x.jamais ? ' jamais' : ''));
      b.type = 'button';
      b.addEventListener('click', function () { vue.surChoix(x.slug); });
      var g = el('span', 'exo-g');
      g.appendChild(el('span', 'exo-nom', x.nom));
      if (x.detail) g.appendChild(el('small', '', x.detail));
      b.appendChild(g);
      b.appendChild(el('span', 'exo-quand', x.quand || ''));
      b.appendChild(el('span', 'p-fl', '›'));
      cible.appendChild(b);
    });
    return cible;
  }

  // ── L'écran d'entrée : connexion ET inscription ──────────────────────────
  //
  // ⚠️ UN SEUL ÉCRAN, DEUX MODES. Le formulaire, les champs et le code sont les
  // mêmes ; ce qui change est la phrase d'accueil, la présence du pseudo, le
  // libellé du bouton et ce que fait la soumission. Deux sections auraient été
  // deux formulaires à tenir d'accord — et l'inscription, c'est la connexion
  // plus un champ.
  function rendreEntree(vue) {
    var inscription = vue.mode === 'inscription';
    if (vue.phrase) {
      vue.phrase.textContent = inscription
        ? 'Ton profil se remplit après, à ton rythme.'
        : 'Le coach qui s’explique.';
    }
    if (vue.pseudo) vue.pseudo.hidden = !inscription;
    // « Mot de passe oublié ? » : à la connexion. Une adresse déjà inscrite le trouve sur l'écran du code (`btn-code-oubli`).
    if (vue.oubli) vue.oubli.hidden = inscription;
    if (vue.aideMdp) vue.aideMdp.hidden = !inscription;
    // 212 — la case « 18 ans ou plus » et la ligne des conditions n'existent qu'à l'inscription.
    if (vue.age18) vue.age18.hidden = !inscription;
    if (vue.conditions) {
      vue.conditions.hidden = !inscription;
      if (inscription && !vue.conditions.firstChild) {
        vue.conditions.appendChild(doc.createTextNode('En créant ton compte, tu acceptes les conditions décrites dans '));
        [['confidentialite', 'Confidentialité'], ['sante', 'Santé']].forEach(function (l, i) {
          if (i) vue.conditions.appendChild(doc.createTextNode(' et '));
          var b = el('button', 'entree-lien', l[1]);
          b.type = 'button'; b.dataset.mentions = l[0];
          b.addEventListener('click', function () { if (vue.surMentions) vue.surMentions(l[0]); });
          vue.conditions.appendChild(b);
        });
        vue.conditions.appendChild(doc.createTextNode('.'));
      }
    }
    // 19/11/2026 — « Confidentialité · Mentions légales » sous le formulaire, en connexion comme à l'inscription :
    // les mêmes pages que Profil › À propos (THMentions), ouvertes dans la feuille (marche hors ligne, sans quitter l'app).
    if (vue.legal && !vue.legal.firstChild) {
      [['confidentialite', 'Confidentialité'], ['mentions', 'Mentions légales']].forEach(function (l, i) {
        if (i) vue.legal.appendChild(doc.createTextNode(' · '));
        var b = el('button', 'entree-lien', l[1]);
        b.type = 'button'; b.dataset.mentions = l[0];
        b.addEventListener('click', function () { if (vue.surMentions) vue.surMentions(l[0]); });
        vue.legal.appendChild(b);
      });
    }
    // 247 — la zone du captcha n'existe que si la clé de site est posée (l'app le dit ; le rendu ne décide rien).
    if (vue.captcha) vue.captcha.hidden = !vue.captchaActif;
    if (vue.bouton) vue.bouton.textContent = inscription ? 'Créer mon compte' : 'Se connecter';
    if (vue.bascule) vue.bascule.textContent = inscription ? 'Se connecter' : vue.creer ? 'Créer un compte' : 'On entre sur invitation';
    if (vue.basculeAvant) {
      vue.basculeAvant.textContent = inscription ? 'Déjà un compte ? ' : 'Pas encore de compte ? ';
    }
    // Les attributs d'auto-remplissage changent AVEC le mode : en connexion
    // l'identifiant est l'e-mail, à l'inscription c'est le pseudo, et un
    // gestionnaire de mots de passe qui reçoit `current-password` sur une
    // création propose le mauvais mot de passe.
    if (vue.champEmail) vue.champEmail.autocomplete = inscription ? 'email' : 'username';
    if (vue.champMdp) vue.champMdp.autocomplete = inscription ? 'new-password' : 'current-password';
  }


  // ══ LE JEU (64B, JEU-V1 §9, maquette `maquette-jeu-v6.html`) ═════════════
  //
  // ⚠️ LE RENDU NE CALCULE RIEN DU JEU. Il reçoit l'état (`THJeu.etatDuJeu`) et
  // les lectures que `app.js` lui a déjà faites (`lesPlusProches`, `jauges`,
  // `parCategorie`, `titresEtCadresDetailles`, `vitrine`, `apport`) ; il ne
  // nomme pas le module du jeu. Ici vivent les TEXTES — libellés, singulier,
  // arrondis à l'entier supérieur — et la forme.
  //
  // ⚠️ AUCUN AMBRE (§9.6) : l'ambre est la voix du coach, qui ne parle jamais du
  // jeu. Les raretés : `--rarete-1` à `--rarete-4` (majeur = l'or des records).
  // Pas de rouge, pas de « dernier », pas de « bravo », rien sur l'assiduité.
  var JEU_TITRES = { equilibre: 'Équilibré', polyvalent: 'Polyvalent', athlete: 'Athlète', accompli: 'Accompli',
                     complet: 'Complet', collectionneur: 'Collectionneur' };
  var JEU_CADRES = { vitrine: 'Cadre de vitrine', niveau: 'Cadre de niveau', or: 'Cadre d’or', grave: 'Cadre gravé' };
  var JEU_CATEGORIES = { seances: 'Séances', serie: 'Semaines actives', records: 'Records', rando: 'Randonnée',
                         decouverte: 'Découverte', muscle: 'Muscles', tous: 'Tous les muscles', distance: 'Distances', cap: 'Caps ronds' };
  var JEU_RANG = { commun: 1, rare: 2, exceptionnel: 3, majeur: 4 };
  var NBSP = ' ', FINE = ' ';

  function motJeu(n, un, plusieurs) { return n === 1 ? un : plusieurs; }
  function groupe(n) { return M().nombreGroupe(n); }
  // « R arrondi à l'entier supérieur » (§9.2). Les restes arrivent à 6 décimales : la marge écarte le bruit flottant.
  function plafondJeu(x) { return Math.max(0, Math.ceil(x - 1e-9)); }
  function libelleMuscleJeu(cle) {
    if (cle === 'cardio') return 'Cardio';
    var z = (racine.THSemaine.ZONES || []).filter(function (x) { return x.cle === cle; })[0];
    return z ? z.libelle : cle;
  }
  // La couleur d'un niveau : global gris < 25, bleu 25–49, violet 50–74, or ≥ 75 ; muscle gris < 10, bleu 10–29,
  // violet 30–49, or à 50 (§9.2).
  function rangGlobal(n) { return n >= 75 ? 4 : n >= 50 ? 3 : n >= 25 ? 2 : 1; }
  function rangMuscle(n) { return n >= 50 ? 4 : n >= 30 ? 3 : n >= 10 ? 2 : 1; }

  function hexJeu(texte, rang, taille) {
    var h = el('span', 'j-hex r-' + rang + (taille ? ' ' + taille : ''), texte);
    h.setAttribute('aria-hidden', 'true');
    return h;
  }
  function jaugeJeu(part) {
    var j = el('div', 'j-jauge');
    var i = el('i');
    i.style.width = Math.round(Math.max(0, Math.min(1, part || 0)) * 100) + '%';
    j.appendChild(i);
    return j;
  }
  function blocJeu(titre, classe) {
    var b = el('div', 'j-bloc' + (classe ? ' ' + classe : ''));
    if (titre) b.appendChild(el('h3', null, titre));
    return b;
  }
  function ligneJeu(gauche, droite, classe) {
    var l = el('div', 'j-ligne' + (classe ? ' ' + classe : ''));
    l.appendChild(typeof gauche === 'string' ? el('span', null, gauche) : gauche);
    if (droite !== null && droite !== undefined) {
      l.appendChild(typeof droite === 'string' ? el('span', 'j-d', droite) : droite);
    }
    return l;
  }
  function porteJeu(libelle, droite, surChoix, id) {
    var b = el('button', 'j-ligne j-porte');
    b.type = 'button';
    if (id) b.id = id;
    b.appendChild(el('span', null, libelle));
    b.appendChild(el('span', 'j-d', droite));
    b.appendChild(el('span', 'j-fl', '›'));
    b.addEventListener('click', surChoix);
    return b;
  }

  // Le nom d'un succès (§9.2, « Libellés ») : sa catégorie et son palier ; un cap rond, le nom court de l'exercice,
  // comme la médaille. `d` : `descriptionDuSucces(id)`, et `d.nom` pour un cap (posé par l'appelant).
  // 273 — LE CARNET DE JALONS : une phrase par jalon, un fait (jamais un « bravo »). `l` : une ligne de `Jeu.carnet` avec `nom`.
  //   cap en plaques : « Squat : 3 plaques (140 kg × 3) » ; cap hors barre : « Presse à cuisses : 300 kg × 8 » (le cap, en or) ;
  //   record d'une grande barre : « Couché : record, 100 kg × 3 ».
  function mesureDeJalon(charge, reps) {
    return M().kgTexte(charge) + (reps ? ' \u00d7 ' + reps : '');
  }
  function jalonEnPhrase(l) {
    if (l.sorte === 'niveau') return 'Niveau ' + l.libelle;
    if (l.sorte === 'record') return l.nom + ' : record, ' + mesureDeJalon(l.charge, l.reps);
    if (l.plaques) return l.nom + ' : ' + l.plaques + ' ' + motJeu(l.plaques, 'plaque', 'plaques') + ' (' + mesureDeJalon(l.charge, l.reps) + ')';
    return l.nom + ' : ' + mesureDeJalon(l.charge, l.reps);
  }
  // Au récap : « Squat : 3 plaques pour la première fois. 140 kg × 3. » — hors barre, « cap des 150 kg ».
  function capDuRecap(l) {
    var quoi = l.plaques ? l.plaques + ' ' + motJeu(l.plaques, 'plaque', 'plaques') : 'cap des ' + M().kgTexte(l.kg);
    return l.nom + ' : ' + quoi + ' pour la première fois. ' + mesureDeJalon(l.charge, l.reps) + '.';
  }
  function rendreFeuilleJalons(cible, vue) {
    vider(cible);
    cible.appendChild(el('div', 'feuille-t', 'Jalons'));
    var liste = el('div', 'jalons');
    liste.id = 'jalons';
    if (!vue.lignes.length) liste.appendChild(el('p', 'vide', 'Pas encore de jalon.'));
    vue.lignes.forEach(function (l) {
      var n = el('div', 'jalon jalon-' + l.sorte + (l.sorte === 'cap' && !l.plaques ? ' j-or' : ''));
      n.appendChild(el('span', 'jalon-t', jalonEnPhrase(l)));
      n.appendChild(el('span', 'jalon-d', dateCourte(l.date)));
      liste.appendChild(n);
    });
    cible.appendChild(liste);
    // 215 : le « Fermer » est celui de la feuille commune (#btn-fermer-feuille), jamais un second.
    return cible;
  }
  // 273 — un cap en plaques (« 3 plaques », barre droite : 1 plaque = 60 kg) ou en kilos (« 150 kg »).
  function libelleDeCap(plaques, kg) {
    return plaques ? plaques + ' ' + motJeu(plaques, 'plaque', 'plaques') : M().kgTexte(kg);
  }
  function libelleSucces(d) {
    var p = d.palier;
    switch (d.categorie) {
      case 'seances': return groupe(p) + ' ' + motJeu(p, 'séance', 'séances');
      case 'serie': return p + ' ' + motJeu(p, 'semaine', 'semaines');
      case 'records': return groupe(p) + ' ' + motJeu(p, 'record', 'records');
      case 'rando': return 'Randonnée : ' + groupe(p) + NBSP + 'km';
      case 'decouverte': return p + ' ' + motJeu(p, 'exercice', 'exercices');
      case 'sortie': return 'Grande sortie : ' + p + NBSP + 'km';
      case 'distance': return d.libelle || String(p);
      case 'muscle': return libelleMuscleJeu(d.cle) + ' niveau ' + p;
      case 'tous': return 'Tous les muscles à ' + p;
      case 'cap': return 'Cap rond : ' + (d.nom || d.cle) + ' ' + libelleDeCap(d.plaques, p);
      default: return String(p);
    }
  }

  // Une entrée de « le plus proche » : `[gauche, droite]`.
  function texteProche(x) {
    var r = plafondJeu(x.reste);
    if (x.type === 'muscle') {
      return [libelleMuscleJeu(x.cle) + ', niveau ' + x.cible,
              'dans ' + r + ' ' + (x.cle === 'cardio' ? 'min' : motJeu(r, 'point', 'points'))];
    }
    var c = x.cible;
    switch (x.cle) {
      case 'seances': return ['Séances : ' + groupe(c), 'dans ' + groupe(r) + ' ' + motJeu(r, 'séance', 'séances')];
      case 'serie': return ['Semaines actives : ' + c, 'dans ' + r + ' ' + motJeu(r, 'semaine', 'semaines')];
      case 'records': return ['Records : ' + groupe(c), 'dans ' + groupe(r) + ' ' + motJeu(r, 'record', 'records')];
      case 'rando': return ['Randonnée : ' + groupe(c) + NBSP + 'km', 'dans ' + groupe(r) + NBSP + 'km'];
      case 'decouverte': return ['Découverte : ' + c + ' exercices', 'dans ' + r + ' ' + motJeu(r, 'exercice', 'exercices')];
      default: return [String(c), 'dans ' + r];
    }
  }

  // L'accueil : le niveau et le titre porté, la série, le plus proche, puis cinq portes (§9.2).
  //   vue = { etat, titre (son nom, ou null), jauge, proches, nombreDeMuscles, insolites, titres (le mot de droite des deux portes), surMuscles, surSucces,
  //   surInsolites, surTitres, surDeblocages }
  function rendreJeuAccueil(cible, vue) {
    if (!cible) return;
    vider(cible);
    var e = vue.etat, n = e.niveau.niveau, cent = n >= 100;

    var bn = blocJeu(null, 'j-niveau');
    var rang = el('div', 'j-rangee');
    rang.appendChild(hexJeu(String(n), rangGlobal(n), 'grand'));
    var txt = el('div', 'j-txt');
    var tete = el('div', 'j-tete');
    tete.appendChild(el('b', null, 'Niveau ' + n));
    if (vue.titre) tete.appendChild(el('span', 'j-gris', ' · ' + vue.titre));
    txt.appendChild(tete);
    txt.appendChild(jaugeJeu(cent ? 1 : vue.jauge));
    // À 100 : ni « prochain » ni Ω — l'Ω ne se montre qu'au Profil (§4).
    if (!cent) {
      var r = plafondJeu(e.niveau.prochain);
      txt.appendChild(el('div', 'j-gris j-num', 'niveau ' + (n + 1) + ' dans ' + groupe(r) + FINE + motJeu(r, 'point', 'points')));
    }
    rang.appendChild(txt);
    bn.appendChild(rang);
    cible.appendChild(bn);

    // Le fil : absent sans semaine active ; il ne fait que monter, jamais un retour à 0, jamais un mot sur une absence.
    var s = e.semaines;
    if (s.actives > 0) {
      var bs = blocJeu(null, 'j-serie');
      var gauche = el('span');
      gauche.appendChild(el('b', 'j-num j-fort', String(s.actives)));
      gauche.appendChild(doc.createTextNode(' ' + motJeu(s.actives, 'semaine active', 'semaines actives')));
      bs.appendChild(ligneJeu(gauche));
      cible.appendChild(bs);
    }

    if (vue.proches.length) {
      var bp = blocJeu('Le plus proche', 'j-proches');
      vue.proches.forEach(function (x) {
        var t = texteProche(x);
        bp.appendChild(ligneJeu(t[0], t[1]));
      });
      cible.appendChild(bp);
    }

    var portes = blocJeu(null, 'j-portes');
    portes.appendChild(porteJeu('Muscles', String(vue.nombreDeMuscles), vue.surMuscles, 'jeu-porte-muscles'));
    portes.appendChild(porteJeu('Succès', groupe(e.succes.nombre) + ' · ' + groupe(e.succes.points) + FINE +
      motJeu(e.succes.points, 'point', 'points'), vue.surSucces, 'jeu-porte-succes'));
    portes.appendChild(porteJeu('Insolites', vue.insolites, vue.surInsolites, 'jeu-porte-insolites'));
    portes.appendChild(porteJeu('Titres', vue.titres, vue.surTitres, 'jeu-porte-titres'));
    portes.appendChild(porteJeu('Déblocages', 'cadres', vue.surDeblocages, 'jeu-porte-deblocages'));
    cible.appendChild(portes);
  }

  // Les muscles du jeu (les huit groupes + le cardio), dans l'ordre du jeu (jamais trié).   vue = { etat, ordre, jauges }
  function rendreJeuMuscles(cible, vue) {
    if (!cible) return;
    vider(cible);
    var tete = el('div', 'j-entete');
    tete.appendChild(el('h2', 'titre-vue', 'Muscles'));
    tete.appendChild(el('span', 'j-gris j-num', String(vue.ordre.length)));
    cible.appendChild(tete);
    var b = blocJeu(null, 'j-muscles');
    vue.ordre.forEach(function (cle) {
      var m = vue.etat.muscles[cle];
      var ligne = el('div', 'j-metier');
      ligne.dataset.muscle = cle;
      ligne.appendChild(hexJeu(String(m.niveau), rangMuscle(m.niveau)));
      var droite = el('div', 'j-txt');
      var nom = el('div', 'j-nom');
      nom.appendChild(el('span', null, libelleMuscleJeu(cle)));
      var r = m.prochain === null ? null : plafondJeu(m.prochain);
      nom.appendChild(el('span', 'j-gris j-num', r === null ? 'niveau maximal'
        : 'niveau ' + (m.niveau + 1) + ' dans ' + groupe(r) + ' ' +
          (cle === 'cardio' ? 'min' : motJeu(r, 'point', 'points'))));
      droite.appendChild(nom);
      droite.appendChild(jaugeJeu(vue.jauges.muscles[cle]));
      ligne.appendChild(droite);
      b.appendChild(ligne);
    });
    b.appendChild(el('p', 'j-note', 'Une série de travail donne 1 point au muscle qu’elle travaille, ½ à celui qui ' +
      'aide, ¼ à celui qui stabilise. Cardio : 1 point par minute.'));
    cible.appendChild(b);
  }

  // Les succès par catégorie, la légende des raretés.   vue = { etat, categories, raretes }
  function rendreJeuSucces(cible, vue) {
    if (!cible) return;
    vider(cible);
    var e = vue.etat;
    var tete = el('div', 'j-entete');
    tete.appendChild(el('h2', 'titre-vue', 'Succès'));
    tete.appendChild(el('span', 'j-gris j-num', groupe(e.succes.nombre) + ' · ' + groupe(e.succes.points) + FINE +
      motJeu(e.succes.points, 'point', 'points')));
    cible.appendChild(tete);

    var bc = blocJeu('Par catégorie', 'j-categories');
    vue.categories.forEach(function (c) {
      var droite = c.total === null ? String(c.obtenus) : c.obtenus + ' / ' + c.total;
      if (c.prochain !== null) {
        droite += ' · prochain : ' + groupe(c.prochain) + (c.cle === 'rando' ? NBSP + 'km' : '');
      }
      bc.appendChild(ligneJeu(JEU_CATEGORIES[c.cle], droite, 'j-cat'));
    });
    var leg = el('div', 'j-raretes');
    vue.raretes.forEach(function (r) {
      var p = el('span', 'j-rarete r-' + JEU_RANG[r.rarete], r.rarete + ' · ' + r.points);
      leg.appendChild(p);
    });
    bc.appendChild(leg);
    cible.appendChild(bc);
  }

  // Les cadres.   vue = { cadres, conditions: { vitrine, grave } }
  function rendreJeuDeblocages(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.appendChild(el('h2', 'titre-vue', 'Déblocages'));
    var cond = { vitrine: vue.conditions.vitrine + ' succès', niveau: 'un succès rare', or: 'un succès exceptionnel',
                 grave: 'le titre ' + JEU_TITRES[vue.conditions.grave] };
    var bc = blocJeu('Cadres du profil', 'j-cadres');
    vue.cadres.forEach(function (c) {
      var gauche = el('span', c.obtenu ? null : 'j-gris');
      gauche.appendChild(el('b', null, JEU_CADRES[c.cle]));
      if (c.affiche) gauche.appendChild(doc.createTextNode(' · affiché'));
      bc.appendChild(ligneJeu(gauche, cond[c.cle] + (c.obtenu ? ' · ✓' : '')));
    });
    bc.appendChild(el('p', 'j-note', 'Chaque cadre se gagne par un succès et ne se perd pas. Le plus haut s’affiche.'));
    cible.appendChild(bc);

  }

  // ══ LES SUCCÈS INSOLITES (24/12/2026, delta `2026-12-24-succes-insolites.md`, maquette « Succès insolites » validée) ════════════
  //
  // ⚠️ LE RENDU NE JUGE RIEN. `app.js` lui donne tout prêt (`THInsolites.collection`, `auCompteur`, `titresAMontrer`) et, pour une clé, ses mots et son dessin
  // (`THInsolitesTextes.de`). Ici : la forme et les mots fixes. L'acier dit « gagné », l'éteint « pas encore », « ? » une face cachée ou un secret : l'état se lit aussi sans
  // la couleur (`aria-label`). Un secret ne donne jamais sa réponse, ni ici ni dans la page.
  // Un dessin : une liste `[balise, attributs]` posée par `svg()`, ou un texte court (« 5×5 », « 12 h »).
  function hexInsolite(etat, dessin, taille) {
    var h = el('span', 'in-hex in-' + etat + (taille ? ' ' + taille : '')), d = etat === 'cachee' ? '?' : dessin;
    h.setAttribute('aria-hidden', 'true');
    if (typeof d === 'string') h.appendChild(el('b', null, d));
    else {
      var s = svg('svg', null, { viewBox: '0 0 24 24' });
      d.forEach(function (x) { s.appendChild(svg(x[0], null, x[1])); });
      h.appendChild(s);
    }
    return h;
  }
  // L'hexagone, puis un nom et une blague à sa droite : le récap, une marche d'heures, la carte impossible.
  function rangInsolite(hex, sur, nom, blague, sous) {
    var r = el('div', 'in-rang'), t = el('div', 'j-txt');
    if (sur) t.appendChild(el('div', 'in-sur', sur));
    t.appendChild(el('div', 'in-nom', nom));
    t.appendChild(el('p', 'in-blague', blague));
    if (sous) t.appendChild(el('div', 'in-sur', sous));
    r.appendChild(hex);
    r.appendChild(t);
    return r;
  }
  function boutonInsolite(libelle, sur) {
    var b = el('button', 'discret bloc-large in-bouton', libelle);
    b.type = 'button';
    b.addEventListener('click', sur);
    return b;
  }
  function enteteJeu(titre, droite) {
    var tete = el('div', 'j-entete');
    tete.appendChild(el('h2', 'titre-vue', titre));
    if (droite) tete.appendChild(el('span', 'j-gris j-num', droite));
    return tete;
  }
  function surTant(g) { return g.n + ' sur ' + g.sur; }

  // UNE BLAGUE, au récap d'après « Terminer » et au bas de celui du groupe.   v = { texte, reste (les autres cartes à retourner), surRetourner }
  function blocInsolite(v) {
    var b = blocJeu(null, 'in-recap');
    b.appendChild(rangInsolite(hexInsolite('gagne', v.texte.dessin, 'in-84'), v.texte.marche ? 'Au compteur' : 'Insolite', v.texte.nom, v.texte.blague));
    if (v.reste > 0) b.appendChild(boutonInsolite('Et ' + v.reste + ' ' + motJeu(v.reste, 'autre', 'autres') + ' à retourner', v.surRetourner));
    return b;
  }

  // Une carte face cachée, ou qu'on vient de retourner : elle reste à sa place jusqu'à ce qu'on quitte l'écran.   k = { cle, vue, neuve, le }
  function carteInsolite(k, texte, sur) {
    var b = el('button', 'in-carte' + (k.vue ? ' vue' : '') + (k.neuve ? ' neuve' : ''));
    b.type = 'button';
    b.appendChild(hexInsolite(k.vue ? 'gagne' : 'cachee', texte.dessin, 'in-54'));
    if (k.vue) {
      b.appendChild(el('b', null, texte.nom));
      b.appendChild(el('span', null, texte.blague));
      b.appendChild(el('span', 'in-sur', dateCourte(k.le)));
    } else {
      b.setAttribute('aria-label', 'Retourner la carte');
      b.appendChild(el('span', null, 'Touche pour retourner'));
    }
    b.addEventListener('click', sur);
    return b;
  }
  // Une case de la grille ouvre sa fiche.
  function caseInsolite(c, texte, surOuvrir) {
    var secret = c.famille === 'secret' && c.etat !== 'gagne', nom = secret ? 'Un indice' : texte.nom;
    var b = el('button', 'in-case' + (c.etat === 'gagne' ? '' : ' in-off'));
    b.type = 'button';
    b.appendChild(hexInsolite(secret ? 'cachee' : c.etat, texte.dessin));
    b.appendChild(el('span', null, nom));
    if (!secret) b.setAttribute('aria-label', nom + ', ' + { gagne: 'gagné', cachee: 'à retourner', non: 'pas encore' }[c.etat]);
    b.addEventListener('click', function () { surOuvrir(c); });
    return b;
  }
  function grilleInsolites(cases, vue) {
    var g = el('div', 'in-grille');
    cases.forEach(function (c) { g.appendChild(caseInsolite(c, vue.texte(c.cle), vue.surOuvrir)); });
    return g;
  }
  // LA COLLECTION. vue = { c (`THInsolites.collection`), texte (une clé → ses mots), cartes (celles de cette visite), heures (au compteur, ou null), autresOuverts,
  //   surRetourner(cle), surOuvrir(case), surCompteur, surAutres(ouvert) }
  function rendreInsolites(cible, vue) {
    if (!cible) return;
    vider(cible);
    var c = vue.c;
    cible.appendChild(enteteJeu('Insolites', surTant(c)));

    if (vue.cartes.length) {
      var br = blocJeu('À retourner', 'in-a-retourner'), cartes = el('div', 'in-cartes');
      vue.cartes.forEach(function (k) { cartes.appendChild(carteInsolite(k, vue.texte(k.cle), function () { vue.surRetourner(k.cle); })); });
      br.appendChild(cartes);
      cible.appendChild(br);
    }
    if (vue.heures !== null) {
      var bh = blocJeu(null, 'j-portes');
      bh.appendChild(porteJeu('Au compteur', groupe(vue.heures) + NBSP + 'h', vue.surCompteur, 'jeu-porte-compteur'));
      cible.appendChild(bh);
    }
    [['À faire un jour', c.visibles, 'in-visibles'], ['À deviner', c.secrets, 'in-secrets']].forEach(function (x) {
      var b = blocJeu(null, x[2]), tete = el('div', 'in-tete');
      tete.appendChild(el('h3', null, x[0]));
      tete.appendChild(el('span', 'j-d', surTant(x[1])));
      b.appendChild(tete);
      b.appendChild(grilleInsolites(x[1].cases, vue));
      cible.appendChild(b);
    });
    // Les surprises : seulement celles qu'on a déjà retournées, sans compte (il dirait qu'il en reste).
    if (c.surprises.length) {
      var bs = blocJeu('Surprises', 'in-surprises');
      bs.appendChild(grilleInsolites(c.surprises, vue));
      cible.appendChild(bs);
    }
    // Ce que le matériel ne permet pas : à la fin, replié, hors du compte. Il range, il ne cache jamais.
    if (c.autres.length) {
      var un = c.autres.length === 1, d = el('details', 'j-bloc in-autres'), s = el('summary');
      s.appendChild(el('b', 'in-nom', un ? 'Un autre' : 'Les ' + c.autres.length + ' autres'));
      s.appendChild(el('span', 'in-sur', un ? 'Il demande un autre matériel que le tien. Si tu le fais quand même, il est à toi.'
        : 'Ils demandent un autre matériel que le tien. Si tu en fais un quand même, il est à toi.'));
      d.appendChild(s);
      d.appendChild(grilleInsolites(c.autres, vue));
      d.open = !!vue.autresOuverts;
      d.addEventListener('toggle', function () { vue.surAutres(d.open); });
      cible.appendChild(d);
    }
    if (c.resteDesSurprises) cible.appendChild(el('p', 'j-note', 'Et quelques surprises, dont on ne dit rien.'));
  }

  // LA FICHE d'une case, dans la feuille commune (son « Fermer » est le seul). vue = { c (la case), texte, secret { devinette, indice } }
  function rendreFicheInsolite(cible, vue) {
    vider(cible);
    var c = vue.c, t = vue.texte, gagne = c.etat === 'gagne', secret = c.famille === 'secret' && !gagne, f = el('div', 'in-fiche');
    f.appendChild(hexInsolite(secret ? 'cachee' : c.etat, t.dessin, 'in-92'));
    f.appendChild(el('h2', 'in-nom', secret ? 'Un secret' : t.nom));
    var dire = function (texte) { f.appendChild(el('p', 'in-blague', texte)); }, dessous = function (texte) { f.appendChild(el('p', 'in-cond', texte)); };
    if (gagne) {
      dire(t.blague);
      dessous(t.condition + '. ' + (c.famille === 'secret' ? 'Trouvé' : 'Gagné') + ' le ' + dateCourte(c.le) + '.');
    } else if (c.etat === 'cachee') dire('C\u2019est gagné. Retourne la carte, en haut de ta collection.');
    else if (secret) {
      dire(vue.secret.devinette);
      var autre = boutonInsolite('Un autre indice', function () {
        var p = el('p', 'in-cond', 'Deuxième indice\u00a0: ' + vue.secret.indice);
        p.tabIndex = -1;   // il prend la place du bouton, et son focus
        f.replaceChild(p, autre);
        if (c.fait) dessous('Tu l\u2019as déjà fait un jour. La prochaine fois compte.');
        p.focus();
      });
      f.appendChild(autre);
    } else {
      dire(t.condition + '.');
      dessous(c.fait ? 'Déjà fait le ' + dateCourte(c.fait) + '. La prochaine fois compte.' : 'La blague se lit quand on le gagne.');
    }
    cible.appendChild(f);
  }

  // AU COMPTEUR. vue = { c (`THInsolites.auCompteur`), texte (une clé → ses mots), impossible { dessin, nom, blague } }
  // ⚠️ La prochaine marche ne se montre jamais, ni en chiffre ni en jauge : rien ici ne pousse à rester plus longtemps.
  function rendreCompteur(cible, vue) {
    if (!cible) return;
    vider(cible);
    var c = vue.c;
    cible.appendChild(enteteJeu('Au compteur', c.depuis ? 'depuis le ' + dateCourte(c.depuis) : null));   // séances effacées : les marches restent, le début ne se sait plus
    var bt = blocJeu(null, 'in-total');
    bt.appendChild(el('div', 'in-gros', groupe(c.heures) + NBSP + 'h'));
    bt.appendChild(el('p', 'in-sur', 'de musculation, mises bout à bout.'));
    cible.appendChild(bt);
    var bm = blocJeu(null, 'in-marches');
    if (!c.finies) {
      var suite = el('div', 'in-rang');
      suite.appendChild(hexInsolite('cachee', null, 'in-58'));
      suite.appendChild(el('p', 'in-sur', 'La prochaine marche ne se montre pas. Aucune raison de rester vingt minutes de plus.'));
      bm.appendChild(suite);
    }
    c.marches.forEach(function (m) {
      var t = vue.texte(m.cle);
      bm.appendChild(rangInsolite(hexInsolite('gagne', t.dessin, 'in-58'), null, t.nom, t.blague, dateCourte(m.le)));
    });
    cible.appendChild(bm);
    var bi = blocJeu(null, 'in-impossible');
    bi.appendChild(rangInsolite(hexInsolite('non', vue.impossible.dessin, 'in-72'), null, vue.impossible.nom, vue.impossible.blague));
    cible.appendChild(bi);
  }

  // LES TITRES. vue = { niveau, pseudo, ligne (`Social.ligneDuJeu`), duNiveau (le nom du titre calculé, ou null), choix (`titresAMontrer`, avec `nom`, `phrase`, et `type`, le
  //   nom de la médaille qui manque), porte (la clé du titre choisi, ou null), parNiveau (`titresEtCadresDetailles`), surChoisir(clé ou null), surMedailles (ou null) }
  function ditDuTitre(x) {
    if (!x.manque) return x.phrase;
    if (x.manque.insolites) return 'Pas encore. ' + x.manque.insolites + ' insolites';
    return 'Pas encore. ' + x.manque.medailles + ' médailles\u00a0: ' + x.type.charAt(0).toLowerCase() + x.type.slice(1);
  }
  function rendreTitres(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.appendChild(enteteJeu('Titres', 'un seul à la fois'));
    var ba = blocJeu('Ce que mes amis lisent', 'in-amis');
    ba.appendChild(rangInsolite(hexInsolite('or', String(vue.niveau), 'in-70'), null, vue.pseudo, vue.ligne));
    cible.appendChild(ba);

    var bc = blocJeu(null, 'in-choix-titre'), groupeDeChoix = el('fieldset');
    groupeDeChoix.appendChild(el('legend', 'in-nom', 'Choisis ton titre'));
    var choix = function (cle, nom, dit, possible) {
      var l = el('label', 'in-choix' + (possible ? '' : ' in-off')), i = el('input'), t = el('span', 'j-txt');
      i.type = 'radio';
      i.name = 'titre-porte';
      i.checked = cle === vue.porte;
      i.disabled = !possible;
      i.addEventListener('change', function () { vue.surChoisir(cle); });
      t.appendChild(el('b', null, nom));
      t.appendChild(el('span', 'in-sur', dit));
      l.appendChild(i);
      l.appendChild(t);
      groupeDeChoix.appendChild(l);
    };
    // D'abord celui du niveau : il change tout seul, il se porte tant qu'on n'en a pas choisi un autre.
    choix(null, vue.duNiveau || 'Aucun titre', !vue.duNiveau ? 'Rien sous ton nom.' : vue.porte === null ? 'Ton titre actuel. Il reste tant que tu n\u2019as rien choisi.'
      : 'Le titre de ton niveau. Il change tout seul.', true);
    vue.choix.forEach(function (x) { choix(x.cle, x.nom, ditDuTitre(x), !x.manque || x.cle === vue.porte); });
    bc.appendChild(groupeDeChoix);
    cible.appendChild(bc);

    // Les titres du niveau et leur condition (avant : au bas de « Succès »).
    var bt = blocJeu('Par niveau', 'j-titres');
    vue.parNiveau.forEach(function (t) {
      var cond = t.cle === 'collectionneur' ? t.succes + ' succès' : 'tous les muscles à ' + t.niveau;
      if (t.obtenu) cond += ' · ✓';
      else if (t.manque) cond += ' · ' + libelleMuscleJeu(t.manque.cle) + ' à ' + t.manque.niveau;
      bt.appendChild(ligneJeu(el('span', t.obtenu ? null : 'j-gris', JEU_TITRES[t.cle]), cond));
    });
    cible.appendChild(bt);
    if (vue.surMedailles) {
      var bp = blocJeu(null, 'j-portes');
      bp.appendChild(porteJeu('Où tombent mes médailles', '', vue.surMedailles, 'jeu-porte-medailles'));
      cible.appendChild(bp);
    }
  }

  // ── Le Profil (§9.3) ─────────────────────────────────────────────────────
  // Le bandeau : jeu allumé (`etat`), l'hexagone du niveau dans son cadre affiché (vitrine : liseré acier ; niveau :
  // liseré acier épais ; or : liseré or ; gravé : double liseré or) et, sous le nom, « Polyvalent · niveau 87 » (`titre` : le nom du titre porté, ou null ;
  // après 100 : « niveau 100 · Ωk » — le seul endroit où l'Ω se montre) ; éteint (`null`), l'initiale, et rien.
  function rendreBandeauJeu(rond, ligne, etat, initiale, titre) {
    if (!rond) return;
    vider(rond);
    if (!etat) {
      rond.className = 'p-rond';
      rond.textContent = initiale;
      if (ligne) { ligne.hidden = true; ligne.textContent = ''; }
      return;
    }
    var n = etat.niveau.niveau;
    rond.className = 'p-rond-jeu' + (etat.cadre ? ' cadre-' + etat.cadre : '');
    var hex = hexJeu(String(n), rangGlobal(n), 'grand');
    var interieur = hex;
    if (etat.cadre) {
      // Le cadre se dessine en hexagones emboîtés : un liseré autour d'une forme découpée ne se voit pas.
      var cadre = el('span', 'j-cadre'), contenu = cadre;
      if (etat.cadre === 'grave') {
        var vide = el('span', 'j-cadre-vide'), second = el('span', 'j-cadre-second');
        cadre.appendChild(vide); vide.appendChild(second); contenu = second;
      }
      contenu.appendChild(hex);
      interieur = cadre;
    }
    rond.appendChild(interieur);
    rond.setAttribute('aria-label', 'Niveau ' + n);
    if (ligne) {
      var mots = [];
      if (titre) mots.push(titre);
      mots.push('niveau ' + n + (etat.niveau.omega !== null && etat.niveau.omega !== undefined ? ' · Ω' + etat.niveau.omega : ''));
      ligne.textContent = mots.join(' · ');
      ligne.hidden = false;
    }
  }

  // La vitrine : au plus trois cases, l'hexagone à la couleur de la rareté, le libellé, un bord neutre.
  function blocVitrine(vitrine) {
    var cases = el('div', 'j-vitrine');
    vitrine.forEach(function (d) {
      var c = el('div', 'j-case');
      c.appendChild(hexJeu(groupe(d.palier), JEU_RANG[d.rarete], 'moyen'));
      c.appendChild(el('span', null, libelleSucces(d)));
      cases.appendChild(c);
    });
    return cases;
  }

  // L'interrupteur, en bas du Profil : un vrai `switch`, et sa phrase.
  function blocInterrupteurJeu(jeu) {
    var g = el('div', 'p-groupe j-interrupteur-g');
    var b = el('button', 'p-ligne j-interrupteur' + (jeu.actif ? ' on' : ''));
    b.type = 'button';
    b.id = 'interrupteur-jeu';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', jeu.actif ? 'true' : 'false');
    b.appendChild(el('span', 'p-lib', 'Activer le jeu'));
    var curseur = el('span', 'j-curseur');
    curseur.setAttribute('aria-hidden', 'true');
    curseur.appendChild(el('i'));
    b.appendChild(curseur);
    b.addEventListener('click', jeu.surBascule);
    g.appendChild(b);
    g.appendChild(el('div', 'j-pied', 'Éteint, le jeu disparaît : plus de «\u00a0Niveau\u00a0» sur ton profil, plus de bloc en fin de séance, ' +
      'plus de niveau sous ton nom. Rien n\u2019est perdu : tes niveaux se recalculent en le rallumant. Les insolites, eux, ne se gagnent que quand il est allumé.'));
    return g;
  }

  // ── La fin de séance (§9.4) ──────────────────────────────────────────────
  // Ce que la séance ajoute, une ligne seulement si elle a quelque chose à dire ; aucune → « Muscles · +N points » ;
  // rien du tout → `null`, pas de bloc (jamais un bloc vide). L'Ω ne se montre pas ici.
  //   jeu = { apport, succes: [descriptions, dans l'ordre de `apport.succes`] }
  // 273 — `sobre` (le mode « Faits seulement ») : seules les lignes de cap restent, c'est un fait. Un cap franchi pour la
  // première fois a SA ligne (`jeu.caps`) ; il n'est plus répété en « Succès ».
  function blocJeuFin(jeu, sobre) {
    var a = jeu.apport, lignes = [];
    var caps = (jeu.caps || []).map(function (l) { return el('p', 'recap-voix j-cap', capDuRecap(l)); });
    if (sobre) {
      if (!caps.length) return null;
      var f = blocJeu('Jalons', 'j-fin');
      f.id = 'jeu-fin';
      caps.forEach(function (c) { f.appendChild(c); });
      return f;
    }
    if (a.xp > 0) lignes.push(ligneJeu('XP', '+' + FINE + groupe(a.xp)));
    if (a.niveau) lignes.push(ligneJeu('Niveau ' + a.niveau.a, '+' + (a.niveau.a - a.niveau.de)));
    a.muscles.forEach(function (m) {
      var g = el('span', 'j-avec-hex');
      g.appendChild(hexJeu(String(m.a), rangMuscle(m.a), 'mini'));
      g.appendChild(doc.createTextNode(libelleMuscleJeu(m.cle) + ', niveau ' + m.a));
      lignes.push(ligneJeu(g, '+' + (m.a - m.de)));
    });
    jeu.succes.forEach(function (d) {
      if (!d || (d.categorie === 'cap' && jeu.caps)) return;
      var g = el('span', 'j-avec-hex');
      g.appendChild(hexJeu(groupe(d.palier), JEU_RANG[d.rarete], 'mini'));
      g.appendChild(doc.createTextNode('Succès : ' + libelleSucces(d)));
      lignes.push(ligneJeu(g, d.rarete));
    });
    if (!lignes.length && !caps.length) {
      var pts = plafondJeu(a.points);
      if (pts <= 0) return null;
      lignes.push(ligneJeu('Muscles', '+' + groupe(pts) + ' ' + motJeu(pts, 'point', 'points')));
    }
    var b = blocJeu('Le jeu', 'j-fin');
    b.id = 'jeu-fin';
    lignes.forEach(function (l) { b.appendChild(l); });
    caps.forEach(function (c) { b.appendChild(c); });
    return b;
  }

  // ══ LE SOCIAL, ÉTAGE 1 (87, SOCIAL-V1, maquette `maquette-social-etage1-v2.html`) ══════════════
  //
  // Le rendu DESSINE ce que l'app lui passe : il ne lit ni la base ni le jeu, ne décide d'aucun cercle (c'est
  // `social.js`) et ne compte aucune médaille (c'est `faits.js`). Les pseudos et les titres sont du texte
  // utilisateur : `textContent` seulement, jamais du HTML. Aucun ambre : l'ambre est la voix du coach.
  //
  // Le blason : le gabarit de la maquette (le jeu v2 n'en a pas), d'une couleur tirée du pseudo.
  function blasonSocial(couleur, taille) {
    var h = Math.round(taille * 46 / 40);
    var b = svg('svg', 's-blason', { width: taille, height: h, viewBox: '0 0 40 46', 'aria-hidden': 'true' });
    b.style.color = couleur;
    b.appendChild(svg('path', null, { d: 'M20 2 37 8v14c0 11-7 19-17 22C10 41 3 33 3 22V8z', fill: 'currentColor' }));
    b.appendChild(svg('path', 's-blason-creux', { d: 'M11 22h18l-3 4h-3v5h4v3H13v-3h4v-5h-3z' }));
    return b;
  }
  function boutonSocial(texte, classe, sur, id) {
    var b = el('button', 's-btn ' + (classe || 's-b2'), texte);
    b.type = 'button';
    if (id) b.id = id;
    if (sur) b.addEventListener('click', sur); else b.disabled = true;
    return b;
  }
  // Du texte qui s'ouvre au toucher : un bouton pour un lecteur d'écran et pour le clavier aussi.
  function ouvrable(noeud, sur) {
    noeud.setAttribute('role', 'button');
    noeud.tabIndex = 0;
    noeud.addEventListener('click', sur);
    noeud.addEventListener('keydown', function (e) { if (e.key === 'Enter') sur(); });
  }
  // Un geste qui ne se défait pas : le 1er toucher demande de confirmer et dit ce que le geste fait (`effet`), le 2e le fait.
  function confirmerAuSecondToucher(b, texte, effet) {
    if (b.getAttribute('data-arme') === '1') return false;
    b.setAttribute('data-arme', '1');
    b.textContent = texte;
    if (effet) b.insertAdjacentElement('afterend', el('p', 's-gris s-note s-effet', effet));
    return true;
  }
  function etatSocial(cible, vue) {
    if (vue.etat === 'charge') { cible.appendChild(el('p', 's-gris s-note', 'Chargement…')); return true; }
    if (vue.etat === 'erreur') {
      cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message || 'Il faut le réseau pour voir le social.'));
      if (vue.surReessayer) cible.appendChild(boutonSocial('Réessayer', 's-b2 s-reessayer', vue.surReessayer));
      return true;
    }
    return false;
  }

  // L'en-tête de l'onglet Social : le titre « Social » (jamais un autre : ni « Jeu & amis », ni « Amis », jeu allumé ou éteint),
  // la cloche (Activité), la loupe (« Trouver des amis ») et les trois écrans Fil | Découvrir | Guilde. Le jeu n'est plus un sous-onglet : il
  // vit sous le Profil. Construit ICI, une seule fois, pour les trois : le même en-tête, à la même hauteur, d'un écran à l'autre.
  // `sur` = { fil, decouvrir, guilde, activite, amis }, un geste par bouton.
  function rendreEnteteSocial(cible, actif, sur) {
    vider(cible);
    var trait = { viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    function rond(classe, nom, geste, formes) {
      var b = el('button', 's-plus' + classe);
      b.type = 'button';
      b.setAttribute('aria-label', nom);
      var s = svg('svg', null, trait);
      formes.forEach(function (f) { s.appendChild(svg(f[0], null, f[1])); });
      b.appendChild(s);
      b.addEventListener('click', geste);
      return b;
    }
    var haut = el('header', 'entete s-entete');
    haut.appendChild(el('h1', 's-titre', 'Social'));
    var cloche = rond(' s-cloche', 'Activité', sur.activite, [['path', { d: 'M6 9a6 6 0 0112 0c0 5 2 6 2 6H4s2-1 2-6' }], ['path', { d: 'M10 19a2 2 0 004 0' }]]);
    var point = el('span', 's-point');
    point.hidden = true;
    cloche.appendChild(point);
    haut.appendChild(cloche);
    haut.appendChild(rond('', 'Trouver des amis', sur.amis, [['circle', { cx: 11, cy: 11, r: 6.5 }], ['path', { d: 'M16 16l4.5 4.5' }]]));
    cible.appendChild(haut);
    var onglets = el('div', 's-onglets');
    [['fil', 'Fil'], ['decouvrir', 'Découvrir'], ['guilde', 'Guilde']].forEach(function (o) {
      var b = el('button', 's-onglet' + (o[0] === actif ? ' actif' : ''), o[1]);
      b.type = 'button';
      b.setAttribute('data-social', o[0]);
      b.addEventListener('click', sur[o[0]]);
      onglets.appendChild(b);
    });
    cible.appendChild(onglets);
  }

  // 107 — un geste qui attend le réseau : une ligne discrète.
  function ligneEnAttente(cible, texte) { if (texte) cible.appendChild(el('p', 's-gris s-note s-attente', texte)); }

  // Le fil.   vue = { etat, demandes: [{ pseudo, couleur, sur, surAccepter, surRefuser }], cartes: [...], fin,
  //                   refus (107 : la phrase d'un geste refusé au retour du réseau), attente }
  function rendreFil(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.refus) cible.appendChild(el('p', 's-gris s-note s-erreur s-refus', vue.refus));
    ligneEnAttente(cible, vue.attente);
    // Les photos et vidéos qui ne partent pas : pourquoi, et le geste qui débloque.
    (vue.medias || []).forEach(function (m) {
      var va = el('div', 'video-ligne');
      va.appendChild(el('span', null, m.texte));
      if (m.bouton) va.appendChild(boutonFeuille(m.bouton, 's-b3', m.sur));
      cible.appendChild(va);
    });
    (vue.demandes || []).forEach(function (d) {
      var r = el('div', 's-demande');
      r.setAttribute('data-pseudo', d.pseudo);
      r.appendChild(blasonSocial(d.couleur, 34));
      var t = el('div', 's-t');
      var nom = el('b', 's-lien', d.pseudo);
      nom.addEventListener('click', d.sur);
      t.appendChild(nom);
      t.appendChild(el('small', null, 'veut te suivre'));
      r.appendChild(t);
      r.appendChild(boutonSocial('Accepter', 's-b1 s-accepter', d.surAccepter));
      r.appendChild(boutonSocial('Refuser', 's-b3 s-refuser', d.surRefuser));
      cible.appendChild(r);
    });
    if (etatSocial(cible, vue)) return;
    if (vue.dernierLu) {
      cible.appendChild(el('p', 's-gris s-note s-dernier-lu', vue.dernierLu.texte));
      if (vue.dernierLu.sur) cible.appendChild(boutonSocial('Réessayer', 's-b2 s-reessayer', vue.dernierLu.sur));
    }
    var cartes = vue.cartes || [];
    cartes.forEach(function (c) {
      var carte = el('div', 's-carte');
      carte.setAttribute('data-session', c.session_id);
      var tete = el('div', 's-tete');
      tete.appendChild(blasonSocial(c.couleur, 34));
      var id = el('div');
      var nom = el('b', 's-lien', c.pseudo);
      nom.addEventListener('click', c.surProfil);
      id.appendChild(nom);
      id.appendChild(el('small', null, c.quand + (c.titre ? ' · ' + c.titre : '')));
      if (c.salle) id.appendChild(el('small', 's-salle', c.salle));
      tete.appendChild(id);
      carte.appendChild(tete);
      // v2_162 — la légende de la séance (texte visible, 280 signes) puis ses photos : sans eux la carte est celle d'avant.
      if (c.legende) carte.appendChild(el('p', 's-legende', c.legende));
      if (c.photos && c.photos.length) {
        var bande = el('div', 's-photos' + (c.photos.length > 1 ? ' s-photos-n' : ''));
        c.photos.forEach(function (ph) {
          var im = el('img', 's-photo');
          im.src = ph.url;
          im.loading = 'lazy';
          im.alt = ph.selfie ? 'Selfie de séance' : 'Photo de séance';
          if (!ph.surSupprimer && !ph.surSignaler) { bande.appendChild(im); return; }
          var cadre = el('div', 's-photo-cadre');
          cadre.appendChild(im);
          var sup = el('button', 's-photo-sup', ph.surSupprimer ? 'Supprimer' : '\u22ef');
          sup.type = 'button';
          if (ph.surSupprimer) armerSuppression(sup, ph.surSupprimer);
          else { sup.setAttribute('aria-label', 'Signaler cette photo'); sup.addEventListener('click', ph.surSignaler); }
          cadre.appendChild(sup);
          bande.appendChild(cadre);
        });
        carte.appendChild(bande);
      }
      // La vidéo : une ligne, rien n'est téléchargé avant le toucher.
      if (c.video) carte.appendChild(boutonFeuille('\u25b6 Vidéo \u00b7 ' + c.video.duree, 's-b3 s-video', c.video.sur));
      var chiffres = el('div', 's-chiffres');
      if (c.tonnes) {
        var a = el('div'); a.appendChild(el('strong', 's-tonnes', c.tonnes)); a.appendChild(el('span', null, 'soulevées'));
        chiffres.appendChild(a);
      }
      if (c.medailles && c.medailles.length) {
        var b = el('div'); b.appendChild(el('strong', 's-nb-records', String(c.medailles.length)));
        b.appendChild(el('span', null, c.medailles.length > 1 ? 'records' : 'record'));
        chiffres.appendChild(b);
      }
      if (chiffres.firstChild) carte.appendChild(chiffres);
      if (c.medailles && c.medailles.length) {
        var meds = el('div', 's-meds');
        c.medailles.forEach(function (m) {
          var l = el('div', 's-med');
          l.appendChild(el('i'));
          l.appendChild(medailleSociale(m));
          meds.appendChild(l);
        });
        carte.appendChild(meds);
      }
      var pied = el('div', 's-pied');
      // « Force à toi » : la réaction. Pas de compteur (des noms, jamais un nombre), et pas sur sa propre séance.
      if (!c.mienne) pied.appendChild(boutonSocial(c.jaiReagi ? '💪 Force à toi ✓' : '💪 Force à toi', 's-reag' + (c.jaiReagi ? ' s-fait' : ''), c.surReagir));
      if (c.surCommentaires) pied.appendChild(boutonSocial(c.nbCommentaires ? '💬 ' + c.nbCommentaires : '💬 Commenter', 's-b3 s-commenter', c.surCommentaires));
      // 121 (D5, 05 #11) — sans `surVoir` (une séance que je ne peux pas ouvrir), pas de bouton.
      if (c.surVoir) pied.appendChild(boutonSocial('Voir la séance', 's-b3 s-voir', c.surVoir));
      carte.appendChild(pied);
      if (c.reactionsNoms && c.reactionsNoms.length) carte.appendChild(el('p', 's-reagi-noms', c.reactionsNoms.join(', ') + ' : force à toi'));
      cible.appendChild(carte);
    });
    // 90 — le fil de la guilde dit sa propre fin (`vue.fin`).
    cible.appendChild(el('div', 's-fin', vue.fin || (cartes.length ? 'Tu es à jour · les 30 derniers jours'
      : 'Aucune séance des personnes que tu suis ces 30 derniers jours.')));
    if (vue.surTrouver) cible.appendChild(boutonSocial('Trouver des amis', 's-b2 s-trouver', vue.surTrouver));
  }

  // v2_162 (19/12/2026) — LES COMMENTAIRES D'UNE SÉANCE, en page. Style Instagram : le commentaire, puis ses réponses en retrait, chacune avec
  // « @pseudo » en ambre quand elle vise quelqu'un d'autre que l'auteur de tête. Texte brut (aucun lien, 280 signes), jamais de HTML.
  //   vue = { titre, etat, message, commentaires: [{ id, pseudo, texte, quand, supprime, mien, surRepondre, surSupprimer,
  //           reponses: [{ id, pseudo, repondA, texte, quand, supprime, mien, surRepondre, surSupprimer }] }],
  //           reponseA (pseudo ou null), surAnnulerReponse, texteMax, surEnvoyer(texte), surFermer, erreur }
  function rendreCommentaires(cible, vue) {
    if (!cible) return;
    enGardantLaSaisie(cible, function () { dessinerCommentaires(cible, vue); });
  }
  function dessinerCommentaires(cible, vue) {
    vider(cible);
    var haut = el('div', 's-comm-haut');
    var retour = el('button', 's-comm-retour', '\u2190');
    retour.type = 'button';
    retour.setAttribute('aria-label', 'Retour');
    retour.addEventListener('click', vue.surFermer);
    haut.appendChild(retour);
    haut.appendChild(el('b', null, 'Commentaires'));
    cible.appendChild(haut);
    if (vue.titre) cible.appendChild(el('p', 's-gris s-note', vue.titre));
    if (etatSocial(cible, vue)) return;
    var liste = el('div', 's-comm-liste');
    var ligne = function (c, reponse) {
      var l = el('div', 's-comm' + (reponse ? ' s-comm-rep' : ''));
      l.setAttribute('data-commentaire', c.id);
      l.appendChild(blasonSocial(c.couleur, reponse ? 22 : 30));
      var corps = el('div', 's-comm-corps');
      var nom = el('b', null, c.pseudo);
      corps.appendChild(nom);
      if (c.supprime) {
        corps.appendChild(el('span', 's-gris', ' commentaire supprimé'));
      } else {
        var t = el('span', 's-comm-texte');
        if (reponse && c.repondA) t.appendChild(el('span', 's-comm-at', '@' + c.repondA + ' '));
        t.appendChild(doc.createTextNode(c.texte));
        corps.appendChild(doc.createTextNode(' '));
        corps.appendChild(t);
        var pied = el('div', 's-comm-pied');
        pied.appendChild(el('small', 's-gris', c.quand));
        pied.appendChild(boutonSocial('Répondre', 's-comm-lien', c.surRepondre));
        if (c.surSupprimer) pied.appendChild(boutonSocial('Supprimer', 's-comm-lien', c.surSupprimer));
        if (c.surSignaler) pied.appendChild(boutonSocial('Signaler', 's-comm-lien s-comm-signaler', c.surSignaler));
        corps.appendChild(pied);
      }
      l.appendChild(corps);
      return l;
    };
    (vue.commentaires || []).forEach(function (c) {
      liste.appendChild(ligne(c, false));
      (c.reponses || []).forEach(function (rp) { liste.appendChild(ligne(rp, true)); });
    });
    if (!(vue.commentaires || []).length) liste.appendChild(el('p', 's-gris s-note', 'Aucun commentaire pour l’instant.'));
    cible.appendChild(liste);
    var barre = el('div', 's-comm-barre');
    if (vue.erreur) barre.appendChild(el('p', 's-gris s-note s-erreur', vue.erreur));
    if (vue.reponseA) {
      var r = el('div', 's-comm-reponseA');
      r.appendChild(el('span', null, 'En réponse à ' + vue.reponseA));
      r.appendChild(boutonSocial('\u00d7', 's-comm-lien', vue.surAnnulerReponse));
      barre.appendChild(r);
    }
    var champ = el('textarea', 's-comm-champ');
    champ.id = 'commentaire-texte';
    champ.rows = 2;
    champ.maxLength = vue.texteMax || 280;
    champ.placeholder = vue.reponseA ? 'Ma réponse' : 'Un mot sur cette séance';
    champ.setAttribute('aria-label', 'Écrire un commentaire');
    barre.appendChild(champ);
    var envoi = boutonSocial('Envoyer', 's-b1 s-comm-envoyer', function () {
      var v = champ.value.trim();
      if (!v) return;
      envoi.disabled = true;
      Promise.resolve(vue.surEnvoyer(v)).then(function () { envoi.disabled = false; }, function () { envoi.disabled = false; });
    });
    barre.appendChild(envoi);
    cible.appendChild(barre);
  }

  // Le profil d'une personne.   vue = { etat, profil: {...}, calendrier, resume, cache }
  function rendreAmi(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (etatSocial(cible, vue)) return;
    var p = vue.profil;
    if (!p) {
      // 107 — un geste refusé au retour du réseau (bloqué entre-temps) : la phrase, puis l'état réel.
      if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message));
      cible.appendChild(el('p', 's-gris s-note s-introuvable', 'Ce profil n’existe pas, ou n’est pas visible.'));
      return;
    }
    var tete = el('div', 's-prof');
    tete.appendChild(blasonSocial(p.couleur, 64));
    tete.appendChild(el('b', 's-pseudo', p.pseudo));
    if (p.ligneJeu) tete.appendChild(el('small', 's-niveau', p.ligneJeu));
    if (p.etatTexte) tete.appendChild(el('span', 's-etat', p.etatTexte));
    // 137 (SOCIAL §1, la bio) — sous l'état, avant les boutons, en entier : la base décide qui la voit (`social_profil`
    // la rend nulle hors des cercles) ; ici on montre `bio` si elle est non vide, rien sinon. Ni trou, ni texte de remplacement.
    if (typeof p.bio === 'string' && p.bio.trim()) tete.appendChild(el('p', 's-bio', p.bio));
    cible.appendChild(tete);
    var actions = el('div', 's-actions');
    if (p.bouton) actions.appendChild(boutonSocial(p.bouton.texte, 's-b1 s-principal', p.bouton.sur, 'social-principal'));
    var menu = el('div', 's-menu');
    menu.hidden = true;
    (p.menu || []).forEach(function (m) {
      var b = boutonSocial(m.texte, 's-b2 s-menu-item', null);
      b.disabled = false;
      b.setAttribute('data-geste', m.geste);
      b.addEventListener('click', function () {
        if (m.confirmer && confirmerAuSecondToucher(b, m.confirmer, m.effet)) return;
        m.sur();
      });
      menu.appendChild(b);
    });
    if (p.menu && p.menu.length) {
      actions.appendChild(boutonSocial('···', 's-b2 s-plus-menu', function () { menu.hidden = !menu.hidden; }, 'social-menu'));
    }
    cible.appendChild(actions);
    cible.appendChild(menu);
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message));
    if (vue.cache) { cible.appendChild(el('p', 's-gris s-note s-cache', vue.cache)); return; }
    // 89 — son mois en deux chiffres (mutuels).
    if (vue.mois) {
      var cm = el('div', 's-carte s-son-mois'), ch = el('div', 's-chiffres');
      var c1 = el('div'); c1.appendChild(el('strong', 's-mois-seances', String(vue.mois.seances)));
      c1.appendChild(el('span', null, (vue.mois.seances > 1 ? 'séances' : 'séance') + ' en ' + vue.mois.libelle));
      ch.appendChild(c1);
      if (vue.mois.tonnes) { var c2 = el('div'); c2.appendChild(el('strong', 's-mois-tonnes', vue.mois.tonnes)); c2.appendChild(el('span', null, 'soulevées')); ch.appendChild(c2); } cm.appendChild(ch);
      cible.appendChild(cm);
      cible.appendChild(el('p', 's-titre-s', 'Son calendrier'));
    }
    var g = vue.calendrier;
    if (!g) return;
    var mois = el('div', 's-mois');
    var av = boutonSocial('‹', 's-b3 s-mois-av', function () { vue.surMois(-1); });
    av.setAttribute('aria-label', 'Mois précédent');
    var ap = boutonSocial('›', 's-b3 s-mois-ap', function () { vue.surMois(1); });
    ap.setAttribute('aria-label', 'Mois suivant');
    mois.appendChild(av); mois.appendChild(el('span', 's-mois-nom', g.libelle)); mois.appendChild(ap);
    cible.appendChild(mois);
    var cal = el('div', 's-cal');
    M().INITIALES_JOURS.forEach(function (j) { cal.appendChild(el('span', 's-j', j)); });
    g.lignes.forEach(function (l) {
      l.jours.forEach(function (j) {
        if (j.horsMois) { cal.appendChild(el('span', 's-hors')); return; }
        var c = el(j.seances.length ? 'button' : 'span', 's-jour' + (j.teinte ? ' s-n' + j.teinte : '') +
          (vue.choisi === j.cle ? ' s-sel' : ''), String(j.jour));
        c.setAttribute('data-jour', j.cle);
        if (j.seances.length) { c.type = 'button'; c.addEventListener('click', function () { vue.surJour(j); }); }
        cal.appendChild(c);
      });
    });
    cible.appendChild(cal);
    var lg = el('div', 's-lg', 'tonnage ');
    [1, 2, 3].forEach(function (n) { lg.appendChild(el('i', 's-n' + n)); });
    cible.appendChild(lg);
    var r = vue.resume;
    if (r) cible.appendChild(detailDuJour(r));
    // 89 — « Ses exercices » (6 mois), chacun ouvrant sa page ; en bas, « Sur ses traces ».
    if (vue.exercices && vue.exercices.length) {
      cible.appendChild(el('p', 's-titre-s', 'Ses exercices'));
      var liste = el('div', 's-ses-exercices');
      vue.exercices.forEach(function (x) {
        var l = el('button', 's-ligne s-exo-ami');
        l.type = 'button';
        l.setAttribute('data-slug', x.slug);
        var t = el('div', 's-t'); t.appendChild(el('b', null, x.nom)); t.appendChild(el('small', null, x.sous));
        l.appendChild(t); l.appendChild(el('span', 's-gris', '›'));
        l.addEventListener('click', x.sur);
        liste.appendChild(l);
      });
      cible.appendChild(liste);
    }
    if (vue.surComparer) {
      var pc = el('p', 's-centre');
      pc.appendChild(boutonSocial('Sur ses traces', 's-b2 s-comparer-periode', vue.surComparer, 'social-comparer'));
      cible.appendChild(pc);
    }
  }
  // Une médaille du fil : l'exercice, sa mesure, puis ce qui a été battu.
  function medailleSociale(m) {
    var t = el('span', null, m.nom + (m.mesure ? ' · ' + m.mesure : ''));
    t.appendChild(typesDeMedaille(m.types));
    return t;
  }
  function detailDuJour(r) {
    var d = el('div', 's-detail');
    d.appendChild(el('h3', null, (r.titre ? r.titre + ' · ' : '') + r.quand + (r.tonnes ? ' · ' + r.tonnes : '')));
    if (r.salle) d.appendChild(el('p', 's-gris s-salle', r.salle));
    if (r.medailles && r.medailles.length) {
      var meds = el('div', 's-meds');
      r.medailles.forEach(function (m) {
        var l = el('div', 's-med'); l.appendChild(el('i'));
        l.appendChild(medailleSociale(m));
        meds.appendChild(l);
      });
      d.appendChild(meds);
    }
    (r.detail || []).forEach(function (x) {
      var ex = el('div', 's-ex');
      ex.appendChild(el('span', 's-ex-nom', x.nom));
      ex.appendChild(el('small', null, x.fait));
      // 144-6 — « Comment faire » chez un ami, en lecture seule : la même fiche que la page d'exercice.
      if (x.surOuvrir) {
        ex.classList.add('s-ex-ouvrable');
        ex.setAttribute('role', 'button');
        ex.tabIndex = 0;
        ex.addEventListener('click', x.surOuvrir);
        ex.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); x.surOuvrir(); } });
      }
      d.appendChild(ex);
    });
    // « Copier la séance » : sous la liste, seulement quand la base rend la structure de cette séance (un mutuel, terminée).
    if ((r.detail || []).length) boutonCopier(d, r.surCopier);
    if (r.detailCache) d.appendChild(el('p', 's-gris s-cache s-detail-cache', r.detailCache));
    return d;
  }

  // ══ ÉTAGE 2 (89, maquette `maquette-social-etage2-guilde-v2.html`, écrans 1 à 3) ═══════════════════════
  // Jamais de vainqueur, de couronne ni de rouge : des chiffres côte à côte, et un rang à poids de corps égal.
  function etatSousPage(cible, vue) {
    if (etatSocial(cible, vue)) return true;
    if (!vue.profil) { cible.appendChild(el('p', 's-gris s-note s-introuvable', 'Ce profil n’existe pas, ou n’est pas visible.')); return true; }
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message));
    if (vue.cache) { cible.appendChild(el('p', 's-gris s-note s-cache', vue.cache)); return true; }
    if (vue.chargement) { if (!vue.message) cible.appendChild(el('p', 's-gris s-note', 'Chargement…')); return true; }
    return false;
  }
  // La courbe du meilleur de chaque mois (6 mois ; `libelle` : la charge, les reps ou la durée) : la sienne en trait plein, la mienne en pointillés or.
  function courbeSociale(lui, moi, pseudo, libelle) {
    var vals = [];
    [lui, moi].forEach(function (m) { (m || []).forEach(function (x) { if (x.valeur) vals.push(x.valeur); }); });
    var s = svg('svg', 's-courbe', { viewBox: '0 0 300 110', width: '100%', role: 'img',
      'aria-label': libelle + ', chaque mois, sur 6 mois' });
    if (!vals.length) return s;
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals), ecart = max - min || 1;
    function ligne(m, classe, nom) {
      var pts = [];
      (m || []).forEach(function (x, i) {
        if (x.valeur) pts.push((i * 60) + ',' + Math.round(100 - (x.valeur - min) / ecart * 80));
      });
      if (!pts.length) return;
      var dernier = pts[pts.length - 1].split(',');
      // Un seul mois ne trace aucune ligne : un point.
      s.appendChild(pts.length > 1 ? svg('polyline', classe, { points: pts.join(' '), fill: 'none' })
        : svg('circle', classe, { cx: dernier[0], cy: dernier[1], r: 3, fill: 'none' }));
      var t = svg('text', classe + '-nom', { x: 300, y: Math.max(10, Number(dernier[1]) - 6), 'text-anchor': 'end' });
      t.textContent = nom;
      s.appendChild(t);
    }
    ligne(lui, 's-courbe-lui', pseudo);
    ligne(moi, 's-courbe-moi', 'toi');
    return s;
  }
  // Son exercice, puis « Se comparer ».
  function rendreExerciceAmi(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'ok' && vue.profil) cible.appendChild(el('p', 's-gris s-sous-exo', vue.pseudo + ' · ' + vue.nom));
    if (etatSousPage(cible, vue)) return;
    var lui = vue.lui;
    if (!lui) { cible.appendChild(el('p', 's-gris s-note s-vide', 'Aucune série de cet exercice ces 6 derniers mois.')); return; }
    var carte = el('div', 's-carte s-exo-carte');
    var ch = el('div', 's-chiffres');
    var a = el('div'); a.appendChild(el('strong', 's-exo-charge', lui.charge)); a.appendChild(el('span', null, vue.libelle.toLowerCase()));
    ch.appendChild(a);
    if (lui.serie) { var b = el('div'); b.appendChild(el('strong', 's-exo-serie', lui.serie)); b.appendChild(el('span', null, 'meilleure série')); ch.appendChild(b); }
    carte.appendChild(ch);
    carte.appendChild(courbeSociale(lui.mois, vue.moi ? vue.moi.mois : null, vue.pseudo, vue.libelle));
    carte.appendChild(el('p', 's-gris s-cache', vue.libelle + ', chaque mois, sur 6 mois.'));
    cible.appendChild(carte);
    if (vue.moi) {
      var duo = el('div', 's-carte s-duo');
      ['', 'toi', vue.pseudo].forEach(function (h) { duo.appendChild(el('span', 's-duo-h', h)); });
      [[vue.libelle, 'charge'], ['Meilleure série', 'serie'], ['Séances (6 mois)', 'seances']].filter(function (r) { return lui[r[1]]; }).forEach(function (r) {
        duo.appendChild(el('span', null, r[0]));
        duo.appendChild(el('span', 's-duo-v s-duo-moi', vue.moi[r[1]]));
        duo.appendChild(el('span', 's-duo-v s-duo-lui', lui[r[1]]));
      });
      cible.appendChild(duo);
    }
    if (vue.surComparer) {
      var bt = boutonSocial('Se comparer', 's-b1 s-large', vue.surComparer, 'social-comparer-exo');
      cible.appendChild(bt);
    }
  }
  // « SUR SES TRACES » (delta du 23/12/2026, maquette validée) : deux carnets calés sur le même niveau, puis la suite de celui qui y est passé le premier.
  // Jamais qui est devant, jamais de score. `vue.trace` : `{ versLui, niveau, quand, repere, suit, avant, suite, entre, surVoir }`, tout vient de `traces.js`.
  var derniereTrace = null;
  function rendreComparaison(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'ok' && vue.profil) cible.appendChild(el('h2', 's-traces-titre', 'Toi et ' + vue.pseudo));
    if (etatSousPage(cible, vue)) { derniereTrace = null; return; }
    var pied = function () { cible.appendChild(el('p', 's-gris s-traces-pied', 'Calculé sur les séances que vous partagez. Une séance privée n’y entre jamais, ton poids non plus.')); };
    if (vue.plusFaits) {
      cible.appendChild(el('p', 's-gris s-note', vue.plusFaits.phrase));
      var duo = el('div', 's-plus-faits');
      [['Toi', 's-trace-moi', vue.plusFaits.moi], [vue.pseudo, 's-trace-lui', vue.plusFaits.lui]].forEach(function (q) {
        var col = el('div', 's-carte');
        col.appendChild(el('b', q[1], q[0]));
        if (!q[2].length) col.appendChild(el('p', 's-gris s-note', 'Rien ces derniers mois.'));
        q[2].forEach(function (x) { var l = el('div', 's-plus-fait', x.nom); l.appendChild(el('small', 's-gris', x.seances)); col.appendChild(l); });
        duo.appendChild(col);
      });
      cible.appendChild(duo);
      return pied();
    }
    var sens = el('div', 's-sens');
    sens.setAttribute('role', 'group'); sens.setAttribute('aria-label', 'Sens');
    vue.sens.forEach(function (s) {
      var b = boutonSocial(s.texte, 's-sens-b' + (s.actif ? ' s-on' : ''), s.sur);
      b.setAttribute('data-sens', s.cle); b.setAttribute('aria-pressed', s.actif ? 'true' : 'false');
      sens.appendChild(b);
    });
    if (vue.trace) {
      cible.appendChild(sens);
      var choix = el('div', 's-choix');
      choix.setAttribute('role', 'group'); choix.setAttribute('aria-label', 'Exercice');
      vue.pistes.forEach(function (p) { choix.appendChild(puceSocial(p.nom, p.actif, p.sur, { 'data-piste': p.cle, 'aria-pressed': 'false' })); });
      cible.appendChild(choix);
      cible.appendChild(carteDeTrace(vue.trace, vue.pseudo));
    } else cible.appendChild(el('p', 's-carte s-traces-attente', vue.attente));
    if (vue.echelles.length) {
      cible.appendChild(el('p', 's-titre-s', vue.echelles.length > 1 ? 'Vos échelles en commun' : 'Votre échelle en commun'));
      var ech = el('div', 's-carte s-lignes');
      vue.echelles.forEach(function (e) {
        var l = el('div', 's-ligne-trace'), t = el('span', 's-t', e.nom), pas = el('span', 's-pas');
        if (e.exercices) t.appendChild(el('small', 's-gris', e.exercices));
        pas.setAttribute('role', 'img');
        pas.setAttribute('aria-label', 'toi marche ' + e.moi + ', ' + vue.pseudo + ' marche ' + e.lui + ', sur ' + e.sur);
        for (var i = 1; i <= e.sur; i++) {
          var c = el('i');
          if (i === e.moi) c.appendChild(el('u'));
          if (i === e.lui) c.appendChild(el('u', 's-ami'));
          pas.appendChild(c);
        }
        l.appendChild(t); l.appendChild(pas); ech.appendChild(l);
      });
      cible.appendChild(ech);
      var lg = el('p', 's-gris s-legende-pas'), pm = el('i', 's-pt'), pl = el('i', 's-pt s-ami');
      lg.appendChild(pm); lg.appendChild(doc.createTextNode('toi')); lg.appendChild(pl); lg.appendChild(doc.createTextNode(vue.pseudo));
      cible.appendChild(lg);
    }
    if (vue.departs.length) {
      cible.appendChild(el('p', 's-titre-s', 'Depuis 3 mois, chacun face à son départ'));
      var dep = el('div', 's-carte s-lignes');
      vue.departs.forEach(function (d) {
        [['toi', 's-trace-moi', d.moi], [vue.pseudo, 's-trace-lui', d.lui]].forEach(function (q) {
          var l = el('div', 's-ligne-trace'), t = el('span', 's-t', d.nom);
          t.appendChild(el('small', q[1], q[0]));
          l.appendChild(t); l.appendChild(el('b', null, q[2])); dep.appendChild(l);
        });
      });
      cible.appendChild(dep);
    }
    pied();
  }
  function carteDeTrace(t, pseudo) {
    var carte = el('div', 's-carte s-trace' + (t.versLui ? '' : ' s-les-tiennes'));
    var finDePhrase = function (x) { return /\.$/.test(x) ? '' : '.'; };   // « le 3 déc. » porte déjà son point
    var titre = el('p', 's-trace-titre'), ami = function () { return el('span', 's-trace-lui', pseudo); };
    if (t.versLui) { titre.appendChild(doc.createTextNode('Tu ' + t.verbe + t.niveau + '. ')); titre.appendChild(ami()); titre.appendChild(doc.createTextNode(' y était ' + t.quand + finDePhrase(t.quand))); }
    else { titre.appendChild(ami()); titre.appendChild(doc.createTextNode(' ' + t.verbe + t.niveau + '. Tu y étais ' + t.quand + finDePhrase(t.quand))); }
    carte.appendChild(titre);
    carte.appendChild(el('p', 's-gris', t.versLui ? 'Voici la suite de son carnet.' : 'Voici la suite du tien.'));

    var y0 = t.avant[t.avant.length - 1].y, apres = [{ x: 0, y: y0 }].concat(t.suite.map(function (j) { return { x: j.semaine, y: j.y }; }));
    var tous = t.suit.concat(t.avant, apres), bout = apres[apres.length - 1].x;
    var borne = function (cle, f) { return f.apply(null, tous.map(function (p) { return p[cle]; })); };
    var xMin = borne('x', Math.min), yMin = borne('y', Math.min), yMax = borne('y', Math.max);
    var X = function (x) { return 18 + (x - xMin) / ((bout - xMin) || 1) * 322; }, Y = function (y) { return 186 - (y - yMin) / ((yMax - yMin) || 1) * 150; };
    var chemin = function (l) { return l.map(function (p, i) { return (i ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(p.y).toFixed(1); }).join(''); };
    var g = svg('svg', 's-trace-svg', { viewBox: '0 0 360 222', role: 'img', 'aria-label': titre.textContent });
    var texte = function (x, y, ancre, dit) { var n = svg('text', null, { x: x, y: y, 'text-anchor': ancre }); n.textContent = dit; g.appendChild(n); };
    var x0 = X(0), xt = Math.min(292, Math.max(66, x0));
    g.appendChild(svg('line', 's-trace-repere', { x1: x0, x2: x0, y1: 20, y2: 196 }));
    texte(xt, 13, 'middle', t.repere);
    g.appendChild(svg('path', 's-trace-avant', { d: chemin(t.avant) }));
    // Le tracé se dessine une fois par comparaison, pas à chaque redessin de l'écran.
    var trace = svg('path', 's-trace-apres' + (derniereTrace === t.cle ? '' : ' s-trace-anime'), { d: chemin(apres), pathLength: 1 });
    derniereTrace = t.cle;
    g.appendChild(trace);
    g.appendChild(svg('path', 's-trace-suit', { d: chemin(t.suit) }));
    apres.slice(1).forEach(function (p) { g.appendChild(svg('circle', 's-trace-jalon', { cx: X(p.x), cy: Y(p.y), r: apres.length > 14 ? 3 : 5 })); });
    g.appendChild(svg('circle', 's-trace-ici', { cx: x0, cy: Y(y0), r: 9 }));
    var point = svg('circle', 's-trace-point', { r: 9 });
    g.appendChild(point);
    texte(xt, 214, 'middle', (t.versLui ? 'toi' : pseudo.length > 12 ? 'ami' : pseudo) + ', aujourd’hui');
    if (340 - xt > 120) texte(342, 214, 'end', '+' + bout + ' sem.');
    carte.appendChild(g);

    var r = el('input', 's-trace-curseur');
    r.type = 'range'; r.min = 0; r.max = bout; r.step = 1; r.value = apres[1].x; r.id = 'traces-semaine';
    r.setAttribute('aria-label', 'Semaines après le même niveau');
    var bulle = el('div', 's-trace-bulle'), voir = null, ici = null;
    bulle.setAttribute('aria-live', 'polite');
    voir = boutonSocial(t.versLui ? 'Voir sa séance de ce jour-là' : 'Voir ma séance de ce jour-là', 's-b2 s-large', function () { t.surVoir(ici || t.depart); }, 'traces-voir');
    function glisser() {
      var s = Number(r.value);
      point.setAttribute('cx', X(s)); point.setAttribute('cy', Y(racine.THTraces.hauteurA(apres, s)));
      ici = t.suite.filter(function (j) { return j.semaine <= s; }).pop() || null;
      vider(bulle);
      var dernier = ici === t.suite[t.suite.length - 1];
      bulle.appendChild(el('small', null, ici ? ici.semaine + (ici.semaine > 1 ? ' semaines' : ' semaine') + ' après' : 'Le point commun de vos deux carnets'));
      bulle.appendChild(el('b', ici ? 's-trace-mene' : null, ici ? ici.texte : t.niveau));
      bulle.appendChild(el('small', null, !ici ? 'Fais glisser pour voir la suite.' : dernier ? t.entre : 'Première fois à ce niveau dans ' + (t.versLui ? 'son' : 'ton') + ' carnet.'));
      r.setAttribute('aria-valuetext', Array.prototype.map.call(bulle.children, function (n) { return n.textContent; }).join(', '));
    }
    r.addEventListener('input', glisser);
    glisser();
    carte.appendChild(r); carte.appendChild(bulle); carte.appendChild(voir);
    return carte;
  }
  // « Entre amis », en bas de ma page d'exercice.   vue = null (rien) | { info, lignes: [{ rang, pseudo, moi, couleur, kg }] }
  function rendreEntreAmis(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (!vue) return;
    var carte = el('div', 's-carte s-entre-amis');
    carte.appendChild(el('b', null, 'Entre amis'));
    var tete = el('p', 's-gris s-cache s-entre-sous', 'Classés à poids de corps égal ');
    var info = el('p', 's-gris s-cache s-entre-info', vue.info);
    info.hidden = true;
    var i = boutonSocial('i', 's-b2 s-info', function () { info.hidden = !info.hidden; }, 'entre-amis-info');
    i.setAttribute('aria-label', 'Comment on compare');
    tete.appendChild(i);
    carte.appendChild(tete);
    carte.appendChild(info);
    vue.lignes.forEach(function (x) {
      var r = el('div', 's-rang' + (x.moi ? ' s-moi' : ''));
      r.appendChild(blasonSocial(x.couleur, 28));
      r.appendChild(el('span', 's-t', x.pseudo));
      r.appendChild(el('span', 's-sc', x.kg));
      carte.appendChild(r);
    });
    cible.appendChild(carte);
  }

  // ══ LA GUILDE (90, SOCIAL-V1 « Guilde », maquette écran 4) ══════════════════════════════════════════════════
  //
  // Pas de chef affiché, pas de vainqueur, pas de rouge, pas de messagerie. Les noms et pseudos sont du texte
  // utilisateur : `textContent` seulement.
  function puceSocial(texte, actif, sur, attrs) {
    var b = boutonSocial(texte, 's-periode' + (actif ? ' s-on' : ''), sur);
    Object.keys(attrs || {}).forEach(function (k) { b.setAttribute(k, attrs[k]); });
    if (actif) b.setAttribute('aria-pressed', 'true');
    return b;
  }
  function palette(couleurs, choisie, sur, id) {
    var p = el('div', 's-choix s-palette');
    if (id) p.id = id;
    couleurs.forEach(function (c) {
      var b = boutonSocial('', 's-couleur' + (c === choisie ? ' s-on' : ''), function () { sur(c); });
      b.style.background = c;
      b.setAttribute('data-couleur', c);
      b.setAttribute('aria-label', 'Couleur du blason ' + c);
      if (c === choisie) b.setAttribute('aria-pressed', 'true');
      p.appendChild(b);
    });
    return p;
  }
  // ⚠️ 121 (audit du 16/10/2026, 05 #19) — UN NOM EN COURS DE SAISIE SURVIT À UN NOUVEAU RENDU. L'écran se redessine quand
  // une lecture revient (après un refus, « Ce nom est déjà pris. », il se relit) : le champ était recréé vide, et ce
  // qu'on venait de taper partait — au banc `guilde`, sous charge, « Créer » partait sans nom (« Le nom fait de 3 à 24
  // caractères. »). Le texte tapé et le curseur passent au nouveau champ.
  // 23/12/2026 — la même chose pour TOUT champ d'un écran qui se redessine seul (le message au groupe, relu toutes les 20 s ;
  // un commentaire dont l'envoi échoue) : le champ se reconnaît à son `id`. Vider après un envoi réussi revient à l'écran.
  function enGardantLaSaisie(cible, dessiner) {
    var saisies = Array.prototype.map.call(cible.querySelectorAll('input[id], textarea[id]'), function (n) {
      return { id: n.id, valeur: n.value, focus: doc.activeElement === n, debut: n.selectionStart, fin: n.selectionEnd };
    });
    dessiner();
    saisies.forEach(function (s) {
      var n = doc.getElementById(s.id);
      if (!n || !cible.contains(n)) return;
      n.value = s.valeur;
      if (!s.focus) return;
      n.focus();
      if (s.debut !== null) n.setSelectionRange(s.debut, s.fin);
    });
  }
  function rendreGuilde(cible, vue) {
    if (!cible) return;
    enGardantLaSaisie(cible, function () { rendreGuildeSansSaisie(cible, vue); });
  }
  function rendreGuildeSansSaisie(cible, vue) {
    vider(cible);
    if (etatSocial(cible, vue)) return;
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur s-guilde-message', vue.message));
    ligneEnAttente(cible, vue.attente);
    if (!vue.guilde) {
      (vue.invitations || []).forEach(function (i) {
        var r = el('div', 's-demande s-invitation-guilde');
        r.appendChild(blasonSocial(i.couleur, 34));
        var t = el('div', 's-t');
        t.appendChild(el('b', null, i.nom));
        t.appendChild(el('small', null, i.invitant + ' t’invite · ' + i.membres + ' membre' + (i.membres > 1 ? 's' : '')));
        r.appendChild(t);
        r.appendChild(boutonSocial('Rejoindre', 's-b1 s-rejoindre', i.surRejoindre));
        r.appendChild(boutonSocial('Refuser', 's-b3 s-refuser', i.surRefuser));
        cible.appendChild(r);
      });
      var c = el('div', 's-carte s-creer-guilde');
      c.appendChild(el('b', null, 'Créer une guilde'));
      c.appendChild(el('p', 's-gris s-cache', 'Une guilde permanente, jusqu’à 30 membres. Tu y invites tes abonnés mutuels.'));
      c.appendChild(blasonSocial(vue.creer.couleur, 48));
      var champ = el('input', 's-champ');
      champ.id = 'guilde-nom';
      champ.maxLength = 24;
      champ.placeholder = 'Nom de la guilde (3 à 24 caractères)';
      champ.setAttribute('aria-label', 'Nom de la guilde');
      c.appendChild(champ);
      c.appendChild(palette(vue.couleurs, vue.creer.couleur, function (x) {
        var v = champ.value;
        vue.creer.surCouleur(x);
        var nouveau = doc.getElementById('guilde-nom');
        if (nouveau) nouveau.value = v;
      }, 'guilde-couleurs'));
      c.appendChild(boutonSocial('Créer', 's-b1 s-large', function () { vue.creer.surCreer(champ.value); }, 'guilde-creer'));
      cible.appendChild(c);
      return;
    }
    var g = vue.guilde;
    var tete = el('div', 's-prof s-guilde-tete');
    tete.appendChild(blasonSocial(g.couleur, 64));
    tete.appendChild(el('b', 's-pseudo s-guilde-nom', g.nom));
    tete.appendChild(el('small', 's-guilde-membres', g.membres));
    cible.appendChild(tete);
    var onglets = el('div', 's-choix s-onglets-guilde');
    vue.onglets.forEach(function (o) { onglets.appendChild(puceSocial(o.libelle, o.actif, o.sur, { 'data-onglet': o.cle })); });
    cible.appendChild(onglets);

    if (vue.defi !== undefined || vue.cetteSemaine !== undefined) {
      if (vue.defi) {
        var d = el('div', 's-carte s-defi');
        d.appendChild(el('b', null, 'Défi de la semaine'));
        d.appendChild(el('p', 's-gris s-cache s-defi-titre', vue.defi.titre + ' · ' + vue.defi.quand));
        var jauge = el('div', 's-jauge');
        var plein = el('div', 's-jauge-plein');
        plein.style.width = Math.round(vue.defi.part * 100) + '%';
        jauge.appendChild(plein);
        jauge.setAttribute('role', 'progressbar');
        jauge.setAttribute('aria-valuemin', '0'); jauge.setAttribute('aria-valuemax', '100');
        jauge.setAttribute('aria-valuenow', String(Math.round(vue.defi.part * 100)));
        d.appendChild(jauge);
        d.appendChild(el('p', 's-gris s-cache s-defi-phrase', vue.defi.phrase));
        if (vue.choixDefi) {
          var ch = el('div', 's-choix-defi');
          ch.appendChild(el('small', 's-gris', 'Choisir le défi de la semaine'));
          vue.choixDefi.forEach(function (x) {
            var l = el('div', 's-defi-option');
            l.setAttribute('data-defi', x.cle);
            l.appendChild(el('span', 's-defi-libelle', x.libelle));
            var p = el('div', 's-choix');
            if (x.sur) p.appendChild(puceSocial(x.actif ? 'Choisi' : 'Choisir', x.actif, x.sur, { 'data-defi': x.cle }));
            x.choix.forEach(function (c) { p.appendChild(puceSocial(String(c.n), c.actif, c.sur, { 'data-defi': x.cle, 'data-n': String(c.n) })); });
            l.appendChild(p);
            ch.appendChild(l);
          });
          d.appendChild(ch);
        }
        if (vue.defiFige) d.appendChild(el('p', 's-gris s-defi-fige', vue.defiFige));
        cible.appendChild(d);
      }
      if (vue.cetteSemaine) {
        var s = el('div', 's-carte s-guilde-semaine');
        s.appendChild(el('b', null, 'La guilde cette semaine'));
        var chiffres = el('div', 's-chiffres');
        [['s-g-seances', vue.cetteSemaine.seances, 'séances'], ['s-g-records', vue.cetteSemaine.records, 'records'],
          ['s-g-tonnes', vue.cetteSemaine.tonnes, 'ensemble']].forEach(function (x) {
          var b = el('div'); b.appendChild(el('strong', x[0], x[1])); b.appendChild(el('span', null, x[2])); chiffres.appendChild(b);
        });
        s.appendChild(chiffres);
        cible.appendChild(s);
      }
    }
    if (vue.ensemble) {
      var en = el('div', 's-ensemble-guilde');
      en.appendChild(el('p', 's-titre-s', vue.titreEnsemble));
      if (vue.ensemble.vide) {
        en.appendChild(el('p', 's-gris s-cache', 'Rien à compter ce mois-ci pour l’instant.'));
      } else {
        var gros = el('div', 's-ensemble-chiffre');
        gros.appendChild(el('b', null, String(vue.ensemble.record)));
        gros.appendChild(el('span', null, ' exercice' + (vue.ensemble.record > 1 ? 's' : '') + ' avec record, sur ' + vue.ensemble.sur));
        en.appendChild(gros);
        if (vue.ensemble.maPart) {
          en.appendChild(el('p', 's-ensemble-part', 'Ta part : ' + vue.ensemble.maPart.record + ' exercice' +
            (vue.ensemble.maPart.record > 1 ? 's' : '') + ' sur ' + vue.ensemble.maPart.sur + '.'));
        }
        en.appendChild(el('p', 's-gris s-cache', vue.ensemble.explication));
      }
      cible.appendChild(en);
    }
    if (vue.chargementFil) cible.appendChild(el('p', 's-gris s-note', 'Chargement…'));
    if (vue.fil) {
      var f = el('div', 's-fil-guilde');
      rendreFil(f, vue.fil);
      cible.appendChild(f);
    }
    if (vue.membres) {
      var m = el('div', 's-membres-guilde');
      vue.membres.forEach(function (x) {
        var l = el('div', 's-ligne s-membre');
        l.setAttribute('data-pseudo', x.pseudo || '');
        l.appendChild(blasonSocial(x.couleur, 30));
        var t = el('div', 's-t');
        var nom = el('span', 's-membre-ligne' + (x.surProfil ? ' s-lien' : ''), x.moi ? x.ligne.replace(/^[^·]+/, 'toi ') : x.ligne);
        if (x.surProfil) nom.addEventListener('click', x.surProfil);
        t.appendChild(nom);
        l.appendChild(t);
        if (x.surTransmettre) {
          var bt = boutonSocial('Transmettre', 's-b3 s-transmettre', null);
          bt.disabled = false;
          bt.addEventListener('click', function () {
            if (bt.getAttribute('data-arme') !== '1') { bt.setAttribute('data-arme', '1'); bt.textContent = 'Lui transmettre ?'; return; }
            x.surTransmettre();
          });
          l.appendChild(bt);
        }
        if (x.surRetirer) {
          var br = boutonSocial('Retirer', 's-b3 s-retirer', null);
          br.disabled = false;
          br.addEventListener('click', function () {
            if (br.getAttribute('data-arme') !== '1') { br.setAttribute('data-arme', '1'); br.textContent = 'Le retirer ?'; return; }
            x.surRetirer();
          });
          l.appendChild(br);
        }
        m.appendChild(l);
      });
      cible.appendChild(m);
      var rg = el('div', 's-carte s-rangs');
      rg.appendChild(el('b', null, 'Mon rang'));
      rg.appendChild(el('p', 's-gris s-cache', 'Un nom que tu choisis. Il ne donne aucun pouvoir, et tu le changes quand tu veux.'));
      var pr2 = el('div', 's-choix');
      vue.rangs.forEach(function (r) { pr2.appendChild(puceSocial(r.mot || r.rang, r.actif, r.sur, { 'data-rang': r.rang })); });
      rg.appendChild(pr2);
      cible.appendChild(rg);
      if (vue.invitables) {
        var inv = el('div', 's-carte s-inviter-guilde');
        inv.appendChild(el('b', null, 'Inviter'));
        inv.appendChild(el('p', 's-gris s-cache', 'Tes abonnés mutuels (vous vous suivez l’un l’autre).'));
        vue.invitables.forEach(function (x) {
          inv.appendChild(lignePersonne({ pseudo: x.pseudo, couleur: x.couleur, sous: x.invite ? 'invitation envoyée' : null,
            bouton: x.invite ? null : { texte: 'Inviter', classe: 's-b2 s-inviter-membre', sur: x.sur } }));
        });
        if (!vue.invitables.length) inv.appendChild(el('p', 's-gris s-cache', 'Aucun abonné mutuel à inviter.'));
        cible.appendChild(inv);
      }
      if (vue.edition) {
        var ed = el('div', 's-carte s-edition-guilde');
        if (vue.edition.surOuvrir) {
          ed.appendChild(boutonSocial('Modifier le nom et le blason', 's-b2 s-large', vue.edition.surOuvrir, 'guilde-modifier'));
        } else {
          var champ2 = el('input', 's-champ');
          champ2.id = 'guilde-nom-edition';
          champ2.maxLength = 24;
          champ2.value = vue.edition.nom;
          champ2.setAttribute('aria-label', 'Nom de la guilde');
          ed.appendChild(champ2);
          ed.appendChild(palette(vue.couleurs, vue.edition.couleur, function (x) {
            var v = champ2.value;
            vue.edition.surCouleur(x);
            var nouveau = doc.getElementById('guilde-nom-edition');
            if (nouveau) nouveau.value = v;
          }));
          var a = el('div', 's-actions');
          a.appendChild(boutonSocial('Enregistrer', 's-b1', function () { vue.edition.surEnregistrer(champ2.value); }, 'guilde-enregistrer'));
          a.appendChild(boutonSocial('Annuler', 's-b3', vue.edition.surAnnuler));
          ed.appendChild(a);
        }
        cible.appendChild(ed);
      }
      var q = el('div', 's-actions s-quitter-guilde');
      if (vue.quitter.surOuvrir) q.appendChild(boutonSocial('Quitter la guilde', 's-b3', vue.quitter.surOuvrir, 'guilde-quitter'));
      else {
        q.appendChild(boutonSocial('Oui, quitter', 's-b2', vue.quitter.surConfirmer, 'guilde-quitter-oui'));
        q.appendChild(boutonSocial('Rester', 's-b3', vue.quitter.surAnnuler));
      }
      cible.appendChild(q);
    }
  }

  // Trouver des amis, le lien d'invitation, la confidentialité.
  function lignePersonne(x) {
    var l = el('div', 's-ligne');
    l.setAttribute('data-pseudo', x.pseudo);
    l.appendChild(blasonSocial(x.couleur, 30));
    var t = el('div', 's-t');
    var nom = el('b', 's-lien', x.pseudo);
    if (x.surProfil) nom.addEventListener('click', x.surProfil);
    t.appendChild(nom);
    if (x.sous) t.appendChild(el('small', null, x.sous));
    l.appendChild(t);
    if (x.bouton) l.appendChild(boutonSocial(x.bouton.texte, x.bouton.classe || 's-b1', x.bouton.sur));
    return l;
  }
  function rendreResultatsAmis(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'erreur') { cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message)); return; }
    (vue.resultats || []).forEach(function (x) { cible.appendChild(lignePersonne(x)); });
    if (vue.vide) cible.appendChild(el('p', 's-gris s-note', vue.vide));
  }
  function rendreAmis(cible, vue) {
    if (!cible) return;
    vider(cible);
    var champ = el('input', 's-champ');
    champ.id = 'social-recherche';
    champ.type = 'search';
    champ.placeholder = 'Rechercher un pseudo';
    champ.setAttribute('aria-label', 'Rechercher un pseudo');
    champ.setAttribute('autocomplete', 'off');
    champ.value = vue.recherche || '';
    champ.addEventListener('input', function () { vue.surRecherche(champ.value); });
    cible.appendChild(champ);
    var res = el('div', 's-resultats');
    res.id = 'social-resultats';
    cible.appendChild(res);
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message));
    ligneEnAttente(cible, vue.attente);
    if (vue.charge) etatSocial(cible, { etat: 'charge' });
    (vue.aSuivre || []).forEach(function (x) { cible.appendChild(lignePersonne(x)); });
    // 20/12/2026 (social B) — deux gestes : « Inviter un ami » (un lien à usage unique, 7 jours, révocable) et « Partager mon profil »
    // (le lien permanent, pour une bio ou une conversation). La base borne les liens ; l'app dit seulement ce qui s'est passé.
    var lien = el('div', 's-lien-invit');
    lien.appendChild(el('b', null, 'Inviter'));
    lien.appendChild(el('small', 's-gris', 'Un lien pour un ami : il ne sert qu’une fois, pendant 7 jours. Qui l’ouvre voit ton pseudo. Tu acceptes ensuite sa demande d’un tap.'));
    lien.appendChild(boutonSocial('Inviter un ami', 's-b1', vue.surInviter, 'social-lien-ami'));
    if (vue.messageInvitation) lien.appendChild(el('small', 's-gris s-note' + (vue.erreurInvitation ? ' s-erreur' : ''), vue.messageInvitation));
    if (vue.lienAmi) {
      lien.appendChild(el('code', null, vue.lienAmi));
      lien.appendChild(boutonSocial('Partager ce lien', 's-b2', vue.surPartagerLeLien, 'social-partager-lien'));
    }
    if (vue.surAnnulerLeLien) lien.appendChild(boutonSocial('Annuler ce lien', 's-b2', vue.surAnnulerLeLien, 'social-annuler-lien'));
    if (vue.lien) {
      lien.appendChild(el('small', 's-gris', 'Ton profil, en lien permanent :'));
      lien.appendChild(el('code', null, vue.lien));
      lien.appendChild(boutonSocial('Partager mon profil', 's-b2', vue.surPartager, 'social-partager'));
    }
    cible.appendChild(lien);
    cible.appendChild(el('p', 's-titre-s', 'Confidentialité'));
    var reg = el('div', 's-reglage');
    var txt = el('div');
    txt.appendChild(el('b', null, 'Compte privé'));
    txt.appendChild(el('small', 's-gris', vue.priveDit));
    reg.appendChild(txt);
    var inter = el('button', 's-inter' + (vue.prive ? ' s-on' : ''));
    inter.type = 'button';
    inter.id = 'social-compte-prive';
    inter.setAttribute('role', 'switch');
    inter.setAttribute('aria-checked', vue.prive ? 'true' : 'false');
    inter.setAttribute('aria-label', 'Compte privé');
    inter.addEventListener('click', vue.surPrive);
    reg.appendChild(inter);
    cible.appendChild(reg);
    // « Ce que voit un inconnu » dans Découvrir : trois niveaux, le résumé par défaut. Sans objet pour un compte privé (Découvrir ne le montre pas).
    if (vue.apercu && !vue.prive) {
      var ap = el('div', 's-apercu');
      ap.appendChild(el('b', null, 'Ce que voit un inconnu dans Découvrir'));
      vue.apercu.choix.forEach(function (o) {
        var b = el('button', 's-apercu-carte' + (o.cle === vue.apercu.actuel ? ' s-on' : ''));
        b.type = 'button';
        b.id = 'social-apercu-' + o.cle;
        b.setAttribute('aria-pressed', o.cle === vue.apercu.actuel ? 'true' : 'false');
        b.appendChild(el('b', null, o.libelle));
        b.appendChild(el('small', 's-gris', o.sous));
        b.addEventListener('click', function () { vue.apercu.sur(o.cle); });
        ap.appendChild(b);
      });
      cible.appendChild(ap);
    }
    var bl = el('div', 's-bloques');
    if (!vue.lu) return;   // pas encore lus : « aucun » serait faux
    if (!(vue.bloques || []).length) bl.appendChild(el('p', 's-gris s-cache', 'Bloqués : aucun'));
    else {
      bl.appendChild(el('p', 's-titre-s', 'Bloqués'));
      vue.bloques.forEach(function (x) { bl.appendChild(lignePersonne(x)); });
    }
    cible.appendChild(bl);
  }

  // L'ACTIVITÉ (v2_165) : une ligne par chose arrivée. Une demande porte Accepter / Refuser ; le reste s'ouvre sur sa séance.
  // Aucune ligne d'assiduité, jamais.
  function rendreActivite(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'charge' || vue.etat === 'erreur') { etatSocial(cible, vue); return; }
    var haut = el('div', 's-activite-haut');
    haut.appendChild(el('b', null, 'Activité'));
    if (vue.nonLues > 0 && vue.surToutLu) haut.appendChild(boutonSocial('Tout lu', 's-b2', vue.surToutLu, 'social-tout-lu'));
    cible.appendChild(haut);
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur', vue.message));
    if (!(vue.lignes || []).length) { cible.appendChild(el('p', 's-gris s-note', 'Rien de nouveau ces 30 derniers jours.')); return; }
    vue.lignes.forEach(function (x) {
      var l = el('div', 's-ligne s-activite' + (x.nonLu ? ' s-non-lu' : ''));
      l.setAttribute('data-genre', x.genre);
      l.appendChild(blasonSocial(x.couleur, 30));
      var t = el('div', 's-t');
      var nom = el('b', 's-lien', x.pseudo);
      if (x.surProfil) ouvrable(nom, x.surProfil);
      t.appendChild(nom);
      var phrase = el('span', 's-phrase', ' ' + x.phrase);
      if (x.surOuvrir) { phrase.classList.add('s-lien'); ouvrable(phrase, x.surOuvrir); }
      t.appendChild(phrase);
      t.appendChild(el('small', 's-gris', x.quand));
      l.appendChild(t);
      if (x.demande) {
        var gestes = el('div', 's-gestes');
        gestes.appendChild(boutonSocial('Accepter', 's-b1', x.surAccepter));
        gestes.appendChild(boutonSocial('Refuser', 's-b2', x.surRefuser));
        l.appendChild(gestes);
      }
      cible.appendChild(l);
    });
  }
  // DÉCOUVRIR (v2_166) : les séances récentes des profils publics. Un résumé seulement : pseudo, titre, légende, « N exercices · X min ».
  // Jamais de tonnage, de record, de niveau, de série ni d'abonnés : c'est la base qui ne les rend pas.
  function rendreDecouvrir(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'charge' || vue.etat === 'erreur') { etatSocial(cible, vue); return; }
    if (!(vue.cartes || []).length) { cible.appendChild(el('p', 's-gris s-note', 'Pas encore de séance publique à découvrir.')); return; }
    vue.cartes.forEach(function (c) {
      var carte = el('div', 's-carte s-decouvrir');
      var tete = el('div', 's-ligne');
      tete.appendChild(blasonSocial(c.couleur, 30));
      var t = el('div', 's-t');
      var nom = el('b', 's-lien', c.pseudo);
      if (c.surProfil) nom.addEventListener('click', c.surProfil);
      t.appendChild(nom);
      t.appendChild(el('small', 's-gris', c.quand));
      tete.appendChild(t);
      if (c.suivi) tete.appendChild(el('span', 's-gris s-note', c.suivi));
      else tete.appendChild(boutonSocial('Suivre', 's-b1', c.surSuivre));
      carte.appendChild(tete);
      carte.appendChild(el('b', 's-titre-seance', c.titre));
      if (c.legende) carte.appendChild(el('p', 's-legende', c.legende));
      if ((c.exercices || []).length) {
        var liste = el('ul', 's-exos');
        c.exercices.forEach(function (x) { liste.appendChild(el('li', null, x)); });
        carte.appendChild(liste);
      }
      if (c.resume) carte.appendChild(el('small', 's-gris', c.resume));
      boutonCopier(carte, c.surCopier);
      cible.appendChild(carte);
    });
  }
  // La page d'un lien d'invitation (« /i/<jeton> ») : qui invite, et trois gestes. Rien n'est écrit avant d'avoir choisi.
  // L'écran d'entrée ouvert par un lien d'invitation.   vue = { pseudo, couleur, surCreer } | null. `surCreer` : sur l'écran de connexion, le bouton est ici,
  // dans le bandeau qui parle de créer un compte ; celui du bas de l'écran ne se voit pas sans défiler sur un petit téléphone (26/12/2026).
  function rendreQuiInvite(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return;
    cible.appendChild(blasonSocial(vue.couleur, 34));
    var t = el('div', 's-t');
    t.appendChild(el('b', null, vue.pseudo + ' t’invite'));
    t.appendChild(el('small', null, (vue.surCreer ? 'Connecte-toi ou crée ton compte : s' : 'S') + 'on invitation t’attend juste après.'));
    cible.appendChild(t);
    if (vue.surCreer) cible.appendChild(boutonSocial('Créer un compte', 's-b1', vue.surCreer, 'btn-invite-creer'));
  }
  function rendreInvitation(cible, vue) {
    if (!cible) return;
    vider(cible);
    if (vue.etat === 'charge' || vue.etat === 'erreur') { etatSocial(cible, vue); return; }
    var carte = el('div', 's-invitation');
    if (vue.fait) {
      carte.appendChild(el('b', null, vue.fait.titre));
      carte.appendChild(el('p', 's-gris s-note', vue.fait.texte));
      carte.appendChild(boutonSocial('Ouvrir le fil', 's-b1', vue.surOuvrirLeFil, 'social-invitation-fil'));
    } else if (!vue.valide) {
      carte.appendChild(el('b', null, 'Ce lien ne marche plus'));
      carte.appendChild(el('p', 's-gris s-note', 'Il a déjà servi, il a expiré ou il a été retiré. Demande-en un autre à ton ami.'));
      carte.appendChild(boutonSocial('Ouvrir le fil', 's-b2', vue.surOuvrirLeFil, 'social-invitation-fil'));
    } else {
      carte.appendChild(el('b', null, vue.pseudo + ' t’invite sur TrainBase'));
      carte.appendChild(el('p', 's-gris s-note', 'Tu choisis : vous vous suivez tous les deux (il confirme d’un tap), ou tu le suis seulement.'));
      carte.appendChild(boutonSocial('Mutuel', 's-b1', vue.envoi ? null : vue.surMutuel, 'social-invitation-mutuel'));
      carte.appendChild(boutonSocial('Seulement suivre', 's-b2', vue.envoi ? null : vue.surSuivre, 'social-invitation-suivre'));
      carte.appendChild(boutonSocial('Plus tard', 's-b2', vue.surPlusTard, 'social-invitation-plus-tard'));
    }
    if (vue.erreur) carte.appendChild(el('p', 's-gris s-note s-erreur', vue.erreur));
    cible.appendChild(carte);
  }

  // La séance d'Aurélien (la sienne) : le nombre de réactions, vu par l'auteur seulement.
  function rendreReactionsAuteur(cible, n) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !(n > 0);
    if (n > 0) cible.textContent = '🔥 ' + n + ' ' + (n > 1 ? 'réactions' : 'réaction');
  }


  // ══ LE GROUPE DE SÉANCE (91, SOCIAL-V1 « Groupe », maquettes `maquette-social-groupe-v1.html` et
  // `maquette-groupe-direct-interactive.html`) ══════════════════════════════════════════════════════════════════
  //
  // ⚠️ JAMAIS UN OVERLAY : la carte du groupe est une ligne en haut de la séance, d'une HAUTEUR FIXE quel que soit le
  // nombre de membres (une pastille chacun, les 2 dernières séries, « Tout voir » pour le reste). Rien ici ne touche
  // à la séance : la vue reçoit ses gestes, l'app les fait.
  function rendreGroupeSeance(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return;
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur g-message', vue.message));
    (vue.invitations || []).forEach(function (i) { cible.appendChild(carteInvitationGroupe(i)); });
    // 204 — « S'entraîner ensemble » n'est plus un bouton de la séance : il vit dans le « ⋯ » de la séance (`rendreFeuilleMenuSeance`).
    // Sans groupe ni invitation ni message, il n'y a rien à montrer ici.
    if (!vue.groupe) { if (!vue.message && !(vue.invitations || []).length) cible.hidden = true; return; }
    var g = vue.groupe;
    var c = el('div', 's-carte g-direct' + (g.ouvert ? ' g-ouvert' : ''));
    c.id = 'groupe-direct';
    var tete = el('div', 'g-tete');
    tete.appendChild(el('b', 'g-titre', g.titre));
    var droite = el('div', 'g-tete-actions');
    if (g.surInviter) droite.appendChild(boutonSocial('Inviter', 's-b3 g-inviter', g.surInviter, 'groupe-inviter'));
    // 177 — quitter le groupe en pleine séance : la séance continue, seule.
    if (g.surQuitter) droite.appendChild(boutonSocial('Quitter', 's-b3 g-quitter', g.surQuitter, 'groupe-quitter'));
    tete.appendChild(droite);
    c.appendChild(tete);
    if (g.confirmerQuitter) c.appendChild(confirmationQuitterGroupe(g.confirmerQuitter));
    var past = el('div', 'g-pastilles');
    g.pastilles.forEach(function (p) {
      var d = el('div', 'g-p' + (p.actif ? ' g-actif' : '') + (p.moi ? ' g-moi' : ''), p.initiale);
      d.style.background = p.couleur;
      d.title = p.pseudo;
      d.setAttribute('data-pseudo', p.pseudo);
      d.setAttribute('aria-label', p.pseudo + (p.actif ? ', série validée il y a moins de 3 min' : ''));
      past.appendChild(d);
    });
    c.appendChild(past);
    var lignes = el('div', 'g-lignes');
    g.lignes.forEach(function (l) {
      var d = el('div', 'g-l');
      d.appendChild(el('span', 'g-l-qui', l.pseudo));
      d.appendChild(doc.createTextNode(' · '));
      d.appendChild(el('span', 'g-l-nom', l.nom));
      d.appendChild(doc.createTextNode(' '));
      d.appendChild(el('b', 'g-l-fait', l.mesure));
      d.appendChild(doc.createTextNode(' '));
      if (l.etiquette) {
        d.appendChild(el('span', 'g-etiq', l.etiquette));
        d.appendChild(doc.createTextNode(' '));
      }
      d.appendChild(el('small', null, '· ' + l.quand));
      lignes.appendChild(d);
    });
    if (!g.lignes.length) lignes.appendChild(el('div', 'g-l s-gris', 'Aucune série validée pour l’instant.'));
    c.appendChild(lignes);
    if (g.toutVoir) c.appendChild(boutonSocial(g.toutVoir.texte, 's-b3 g-tout', g.toutVoir.sur, 'groupe-tout-voir'));
    if (g.discussion) c.appendChild(boutonDiscussion(g.discussion));
    if (g.proposition) {
      var p = el('div', 'g-proposition');
      p.appendChild(el('span', null, g.proposition.texte));
      p.appendChild(boutonSocial('Ajouter', 's-b1 g-ajouter', g.proposition.surAjouter, 'groupe-ajouter'));
      p.appendChild(boutonSocial('Non', 's-b3 g-non', g.proposition.surNon, 'groupe-non'));
      c.appendChild(p);
    }
    cible.appendChild(c);
  }
  // 23/12/2026 — LA DISCUSSION DU GROUPE. Un seul bouton sur la carte (hauteur fixe) : le dernier message et combien n'ont pas été lus.
  function boutonDiscussion(d) {
    var b = boutonSocial('', 's-b2 g-discussion' + (d.attente ? ' g-attente' : ''), d.sur, 'groupe-discussion');
    var bulle = svg('svg', 'g-bulle', { width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    bulle.appendChild(svg('path', null, { d: 'M4 5h16v11H9l-5 4z' }));
    b.appendChild(bulle);
    b.appendChild(el('span', 'g-apercu', d.attente || 'Discussion' + (d.apercu ? ' · ' + d.apercu : '')));
    if (d.nonLus) {
      var n = el('b', 'g-non-lus', String(d.nonLus));
      n.setAttribute('aria-label', d.nonLus + (d.nonLus > 1 ? ' messages non lus' : ' message non lu'));
      b.appendChild(n);
    }
    return b;
  }
  // L'écran de la discussion. LE CHAMP N'EST JAMAIS RECRÉÉ tant que l'écran reste ouvert : la discussion se relit toutes les quelques
  // secondes, et refaire le champ couperait le clavier et le mot en cours. Seuls le haut, le repos et les bulles se redessinent.
  // vue = { retour, surRetour, pastilles, muet, surMuet, repos, regle, messages, choisi, surChoisir, rapides, max, message, surEnvoyer }
  // Le champ garde ce qu'on tape d'un dessin à l'autre, pour UNE personne dans UN groupe (`vue.pour`) : l'un des deux change, il se refait vide.
  function rendreDiscussion(cible, vue) {
    var d = cible.querySelector('.g-disc');
    if (!d || d.pour !== vue.pour) {
      vider(cible);
      d = el('div', 'g-disc');
      d.pour = vue.pour;
      ['g-disc-tete', 'g-disc-repos', 'g-disc-fil', 'g-disc-message', 'g-disc-vite'].forEach(function (c) { d.appendChild(el('div', c)); });
      d.querySelector('.g-disc-fil').setAttribute('aria-live', 'polite');
      var f = el('form', 'g-disc-saisie');
      var champ = el('input', 's-champ');
      champ.id = 'groupe-texte';
      champ.type = 'text';
      champ.maxLength = vue.max;
      champ.placeholder = 'Écrire au groupe';
      champ.autocomplete = 'off';
      champ.setAttribute('aria-label', 'Message au groupe');
      champ.setAttribute('enterkeyhint', 'send');
      f.appendChild(champ);
      var envoyer = boutonSocial('Envoyer', 's-b1', function () {}, 'groupe-envoyer');
      envoyer.type = 'submit';
      // Le bouton ne prend pas le focus : le clavier reste ouvert entre deux messages.
      envoyer.addEventListener('mousedown', function (e) { e.preventDefault(); });
      f.appendChild(envoyer);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!champ.value.trim()) return;
        var texte = champ.value;
        champ.value = '';
        d.vue.surEnvoyer(texte);
      });
      d.appendChild(f);
      cible.appendChild(d);
    }
    d.vue = vue;
    var tete = d.querySelector('.g-disc-tete');
    vider(tete);
    tete.appendChild(boutonSocial('← ' + vue.retour, 's-b3 g-disc-retour', vue.surRetour, 'groupe-disc-retour'));
    var past = el('div', 'g-disc-qui');
    vue.pastilles.forEach(function (p) {
      var x = el('span', 'g-p' + (p.actif ? ' g-actif' : ''), p.initiale);
      x.style.background = p.couleur;
      x.title = p.pseudo;
      x.setAttribute('aria-label', p.pseudo);
      past.appendChild(x);
    });
    tete.appendChild(past);
    tete.appendChild(boutonSocial(vue.muet ? 'Son' : 'Muet', 's-b3', vue.surMuet, 'groupe-muet'));
    rendreReposDiscussion(cible, vue.repos);
    var msg = d.querySelector('.g-disc-message');
    vider(msg);
    if (vue.message) msg.appendChild(el('p', 's-gris s-note s-erreur g-message', vue.message));
    var vite = d.querySelector('.g-disc-vite');
    if (!vite.firstChild) {
      vue.rapides.forEach(function (t) {
        var b = boutonSocial(t, 's-periode g-rapide', function () { d.vue.surEnvoyer(t); });
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.setAttribute('data-texte', t);
        vite.appendChild(b);
      });
    }
    rendreBulles(d, vue);
  }
  function rendreBulles(d, vue) {
    var fil = d.querySelector('.g-disc-fil');
    var cle = JSON.stringify([vue.messages, vue.choisi]);
    if (d.cle === cle) return;
    // On ne descend tout en bas que si on y était déjà (ou si c'est moi qui viens d'écrire) : relire plus haut ne se fait pas couper.
    var enBas = !d.cle || fil.scrollHeight - fil.scrollTop - fil.clientHeight < 60 || vue.messages.length > (d.combien || 0) && vue.messages[vue.messages.length - 1].moi;
    var ou = fil.scrollTop;
    d.cle = cle;
    d.combien = vue.messages.length;
    vider(fil);
    fil.appendChild(el('p', 'g-regle', vue.regle));
    if (!vue.messages.length) fil.appendChild(el('p', 'g-regle', 'Personne n’a encore écrit.'));
    vue.messages.forEach(function (m) {
      if (!m.moi && !m.suite) fil.appendChild(el('span', 'g-qui', m.pseudo));
      var b = el('button', 'g-b' + (m.moi ? ' g-b-moi' : '') + (m.emoji ? ' g-b-emoji' : '') + (m.suite ? ' g-b-suite' : ''), m.texte);
      b.type = 'button';
      b.setAttribute('aria-label', (m.moi ? 'toi' : m.pseudo) + ' : ' + m.texte);
      if (m.id) { b.setAttribute('aria-expanded', vue.choisi === m.id ? 'true' : 'false'); b.addEventListener('click', function () { vue.surChoisir(m.id); }); }
      fil.appendChild(b);
      if (m.attente) fil.appendChild(el('small', 'g-b-dessous g-b-dessous-moi', 'En attente du réseau'));
      if (vue.choisi && vue.choisi === m.id) {
        var a = el('div', 'g-b-dessous' + (m.moi ? ' g-b-dessous-moi' : ''));
        a.appendChild(el('small', null, m.quand));
        if (m.sur) a.appendChild(boutonSocial(m.moi ? 'Supprimer' : 'Signaler', 's-b3 g-b-geste', m.sur));
        fil.appendChild(a);
      }
    });
    fil.scrollTop = enBas ? fil.scrollHeight : ou;
  }
  // Le repos, en une ligne qu'on touche pour revenir à sa séance.   repos = { texte, reste, sur } | null
  function rendreReposDiscussion(cible, repos) {
    var n = cible && cible.querySelector('.g-disc-repos');
    if (!n) return;
    var cle = repos ? repos.texte + '|' + repos.reste : '';
    if (n.getAttribute('data-cle') === cle) return;
    n.setAttribute('data-cle', cle);
    n.hidden = !repos;
    if (!repos) return;
    // Le bouton ne se refait pas chaque seconde : un toucher à cheval sur un tic serait perdu.
    var b = n.firstChild;
    if (!b) {
      b = el('button', 'g-disc-repos-b');
      b.type = 'button';
      b.id = 'groupe-disc-repos';
      b.appendChild(el('span'));
      b.appendChild(el('b'));
      b.addEventListener('click', repos.sur);
      n.appendChild(b);
    }
    b.firstChild.textContent = repos.texte;
    b.lastChild.textContent = repos.reste;
  }
  // 177 — la confirmation de « Quitter le groupe », dans la page (jamais confirm()).
  function confirmationQuitterGroupe(q) {
    var d = el('div', 'g-confirmer');
    d.appendChild(el('p', 's-gris s-note', q.texte));
    var b = el('div', 'g-invitation-gestes');
    b.appendChild(boutonSocial('Oui, quitter le groupe', 's-b1 g-quitter-oui', q.surOui, 'groupe-quitter-oui'));
    b.appendChild(boutonSocial('Non', 's-b3 g-quitter-non', q.surNon, 'groupe-quitter-non'));
    d.appendChild(b);
    return d;
  }
  function carteInvitationGroupe(i) {
    var r = el('div', 's-demande g-invitation');
    r.setAttribute('data-invitant', i.invitant);
    var t = el('div', 's-t');
    t.appendChild(el('b', null, i.invitant));
    t.appendChild(el('small', null, 't’invite à t’entraîner ensemble'));
    r.appendChild(t);
    // 177 — « Rejoindre » / « Non merci » (la classe `g-voir-invitation` reste : les bancs et la vue la visent).
    var b = el('div', 'g-invitation-gestes');
    b.appendChild(boutonSocial('Rejoindre', 's-b1 g-voir-invitation g-rejoindre', i.surRejoindre));
    if (i.surRefuser) b.appendChild(boutonSocial('Non merci', 's-b3 g-refuser', i.surRefuser));
    r.appendChild(b);
    return r;
  }
  // L'accueil (Séances, Saisie) : les invitations reçues, et le groupe qui finit (« s'entraîne encore », puis « Le récap
  // du groupe est prêt »).
  function rendreGroupeAccueil(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return;
    (vue.invitations || []).forEach(function (i) { cible.appendChild(carteInvitationGroupe(i)); });
    if (vue.fin) {
      var r = el('div', 's-demande g-fin');
      var t = el('div', 's-t');
      t.appendChild(el('b', null, vue.fin.titre));
      if (vue.fin.sous) t.appendChild(el('small', null, vue.fin.sous));
      r.appendChild(t);
      if (vue.fin.surVoir) r.appendChild(boutonSocial('Voir', 's-b1 g-voir-recap', vue.fin.surVoir, 'groupe-voir-recap'));
      if (vue.fin.surDiscuter) r.appendChild(boutonSocial('Discussion', 's-b2 g-discuter', vue.fin.surDiscuter, 'groupe-discuter'));
      if (vue.fin.surQuitter) r.appendChild(boutonSocial('Quitter', 's-b3 g-quitter', vue.fin.surQuitter, 'groupe-quitter'));
      cible.appendChild(r);
      if (vue.fin.confirmerQuitter) cible.appendChild(confirmationQuitterGroupe(vue.fin.confirmerQuitter));
    }
  }
  // La vue du groupe, plein écran : lancer (inviter), rejoindre, le récap du « combat ».
  function rendreGroupeVue(cible, vue) {
    if (!cible) return;
    if (vue.mode === 'discussion') return rendreDiscussion(cible, vue);
    vider(cible);
    if (vue.message) cible.appendChild(el('p', 's-gris s-note s-erreur g-message', vue.message));
    if (vue.mode === 'charge') { cible.appendChild(el('p', 's-gris s-note', 'Chargement…')); return; }
    // 121 (05 #4, #12) — hors ligne : la phrase seule (« Il faut le réseau pour … »), ni zéros, ni « Chargement… ».
    if (vue.mode === 'erreur') return;
    if (vue.mode === 'inviter') {
      if (vue.sous) cible.appendChild(el('p', 's-gris s-cache', vue.sous));
      (vue.invitations || []).forEach(function (i) { cible.appendChild(carteInvitationGroupe(i)); });
      var c = el('div', 's-carte g-inviter-carte');
      c.appendChild(el('b', null, 'S’entraîner ensemble'));
      c.appendChild(el('p', 's-gris s-cache', 'Invite tes amis : chacun garde sa séance, vous voyez ce que font les autres.'));
      (vue.amis || []).forEach(function (a) {
        var l = el('div', 's-ligne g-ami');
        l.setAttribute('data-pseudo', a.pseudo);
        var t = el('div', 's-t');
        t.appendChild(el('b', null, a.pseudo));
        if (a.sous) t.appendChild(el('small', null, a.sous));
        l.appendChild(t);
        l.appendChild(boutonSocial(a.libelle, a.invite ? 's-b3' : 's-b1', a.sur));
        c.appendChild(l);
      });
      if (vue.amis && !vue.amis.length) c.appendChild(el('p', 's-gris s-cache', 'Aucun abonné mutuel à inviter.'));
      cible.appendChild(c);
      cible.appendChild(el('p', 's-gris s-cache', 'Seuls tes abonnés mutuels apparaissent.'));
      return;
    }
    if (vue.mode === 'rejoindre') {
      var d = el('div', 's-demande');
      var dt = el('div', 's-t');
      dt.appendChild(el('b', null, vue.invitant));
      dt.appendChild(el('small', null, 't’invite à t’entraîner ensemble'));
      d.appendChild(dt);
      cible.appendChild(d);
      cible.appendChild(el('p', 's-gris g-titre-s', 'Ma séance'));
      vue.choix.forEach(function (x) {
        var b = el('button', 's-carte g-option');
        b.type = 'button';
        b.setAttribute('data-choix', x.cle);
        b.appendChild(el('b', null, x.titre));
        if (x.sous) b.appendChild(el('p', 's-gris s-cache', x.sous));
        b.addEventListener('click', x.sur);
        cible.appendChild(b);
        if (x.routines) {
          var liste = el('div', 'g-routines');
          x.routines.forEach(function (r) {
            var rb = boutonSocial(r.nom, 's-b2 g-routine', r.sur);
            rb.setAttribute('data-routine', r.nom);
            liste.appendChild(rb);
          });
          cible.appendChild(liste);
        }
      });
      cible.appendChild(boutonSocial('Pas maintenant', 's-b3 s-large', vue.surPasMaintenant, 'groupe-pas-maintenant'));
      return;
    }
    // 182 — le récap qui raconte la séance (chacun porte son `detail`) ; sans lui (ancien récap figé), l'affichage d'avant.
    if (vue.detaille) return rendreRecapDeGroupe(cible, vue);
    // Le récap du « combat » : la part de chacun en faits, sans classement ni vainqueur.
    var r0 = vue.recap;
    var tete = el('div', 's-prof g-ensemble');
    tete.appendChild(el('b', null, r0.titre));
    tete.appendChild(el('small', null, r0.qui));
    cible.appendChild(tete);
    var carte = el('div', 's-carte');
    var ch = el('div', 's-chiffres g-chiffres');
    [[r0.tonnes, 'soulevées', 'g-tonnes'], [String(r0.series), 'séries', 'g-series'], [String(r0.records), 'records', 'g-records']]
      .forEach(function (x) {
        var b = el('div', x[2]);
        b.appendChild(el('strong', null, x[0]));
        b.appendChild(el('span', null, x[1]));
        ch.appendChild(b);
      });
    carte.appendChild(ch);
    if (r0.xp) carte.appendChild(el('p', 's-gris s-cache g-xp', r0.xp));
    cible.appendChild(carte);
    r0.membres.forEach(function (m) {
      var l = el('div', 's-ligne g-part');
      var t = el('div', 's-t');
      t.appendChild(el('b', null, m.pseudo));
      t.appendChild(el('small', null, m.part));
      l.appendChild(t);
      cible.appendChild(l);
    });
    if (vue.insolite) cible.appendChild(blocInsolite(vue.insolite));
    if (vue.surFermer) cible.appendChild(boutonSocial('Fermer', 's-b1 s-large g-fermer', vue.surFermer, 'groupe-fermer'));
    if (r0.note) cible.appendChild(el('p', 's-gris s-cache', r0.note));
  }
  // 182 — LE RÉCAP DE GROUPE QUI RACONTE LA SÉANCE. Ce rendu ne calcule rien : `vue.detaille` vient de
  // `Social.recapDetaille`. AUCUN CLASSEMENT : sur chaque exercice, « toi » puis les autres dans l'ordre d'arrivée, tous
  // du même poids (ni gras, ni couleur pour « le plus fort »).
  function rendreRecapDeGroupe(cible, vue) {
    var d = vue.detaille;
    var tete = el('div', 's-prof g-ensemble');
    tete.appendChild(el('b', null, d.titre));
    tete.appendChild(el('small', null, d.qui));
    cible.appendChild(tete);
    var tuiles = el('div', 'recap-tuiles g-tuiles g-tuiles-' + d.tuiles.length);
    d.tuiles.forEach(function (t) {
      var x = el('div', 'recap-tuile g-tuile-' + t.cle);
      x.appendChild(el('b', null, t.valeur));
      x.appendChild(el('span', null, t.libelle));
      tuiles.appendChild(x);
    });
    cible.appendChild(tuiles);
    if (d.total) cible.appendChild(el('p', 'recap-comp', d.total));
    if (d.phrase) cible.appendChild(el('p', 'recap-voix g-phrase', d.phrase));
    cible.appendChild(el('p', 's-gris g-titre-s', 'Exercice par exercice'));
    d.exercices.forEach(function (e) {
      var c = el('div', 's-carte g-exo');
      c.setAttribute('data-slug', e.slug);
      c.appendChild(el('div', 'g-exo-nom', e.nom));
      e.lignes.forEach(function (l) {
        var ligne = el('div', 'g-exo-ligne');
        ligne.appendChild(el('span', 'g-exo-qui', l.pseudo));
        ligne.appendChild(el('span', 'g-exo-val', l.texte));
        c.appendChild(ligne);
      });
      cible.appendChild(c);
    });
    cible.appendChild(el('p', 's-gris g-titre-s', 'Records du jour'));
    if (d.records.length) {
      d.records.forEach(function (x) {
        var l = el('div', 'recap-rec g-record');
        l.appendChild(el('div', 'l1', x.texte));
        l.appendChild(el('div', 'l2', x.pseudo));
        cible.appendChild(l);
      });
    } else {
      cible.appendChild(el('p', 's-gris s-cache g-aucun-record', 'Pas de record aujourd’hui.'));
    }
    cible.appendChild(el('p', 's-gris g-titre-s', 'Chacun'));
    var carte = el('div', 's-carte g-chacun');
    d.chacun.forEach(function (m) {
      var l = el('div', 'g-chacun-ligne g-part');
      l.appendChild(el('span', 'g-exo-qui', m.pseudo));
      l.appendChild(el('span', 'g-exo-val', m.texte));
      if (m.xp) l.appendChild(el('span', 'g-xp-part', m.xp));
      carte.appendChild(l);
    });
    cible.appendChild(carte);
    if (vue.insolite) cible.appendChild(blocInsolite(vue.insolite));
    if (vue.surFermer) cible.appendChild(boutonSocial('Fermer', 's-b1 s-large g-fermer', vue.surFermer, 'groupe-fermer'));
    if (vue.recap && vue.recap.note) cible.appendChild(el('p', 's-gris s-cache', vue.recap.note));
  }
  // Le détail d'une séance faite en groupe : « Faite en groupe avec joseph, leo », qui rouvre le récap figé.
  function rendreGroupeDuDetail(cible, vue) {
    if (!cible) return;
    vider(cible);
    cible.hidden = !vue;
    if (!vue) return;
    cible.appendChild(boutonSocial(vue.texte, 's-b2 g-trace', vue.surVoir, 'detail-groupe-voir'));
  }

  var api = {
    rendreEtat: rendreEtat,
    rendreCarteLecture: rendreCarteLecture,
    rendreOnglets: rendreOnglets,
    rendreApercu: rendreApercu,
    rendreBarreSemaine: rendreBarreSemaine,
    rendreResumeSemaine: rendreResumeSemaine,
    rendreReleveZones: rendreReleveZones,
    rendreFenetreMuscle: rendreFenetreMuscle,
    rendreCalendrier: rendreCalendrier,
    libelleSemaine: libelleSemaine,
    rendreSommaire: rendreSommaire, rendreBilans: rendreBilans,
    rendrePeriodes: rendrePeriodes,
    rendreRadar: rendreRadar,
    rendreCartesPeriode: rendreCartesPeriode,
    rendreCourbePoids: rendreCourbePoids,
    rendreTendancePoids: rendreTendancePoids,
    rendreListePesees: rendreListePesees,
    rendreOngletsCarnet: rendreOngletsCarnet,
    rendrePhotos: rendrePhotos,
    rendreFeuillePhotoAjout: rendreFeuillePhotoAjout,
    rendreFeuillePhoto: rendreFeuillePhoto,
    rendreChoixMesure: rendreChoixMesure,
    rendreFeuilleMensurations: rendreFeuilleMensurations,
    rendreFeuilleBilanCorps: rendreFeuilleBilanCorps,
    jour: jour,
    signe: signe,
    rendreJours: rendreJours,
    rendreLigneDImport: rendreLigneDImport,
    resumeSortie: resumeSortie,
    metaDeSeance: metaDeSeance,
    rendreBloc: rendreBloc,
    rendreDetail: rendreDetail,
    rendrePageExercice: rendrePageExercice,
    rendreToastAnnuler: rendreToastAnnuler,
    message: message
  };

  racine.THRendu = {
    rendreSemaineForme: rendreSemaineForme,   // SEC-18 : lu par le test du rendu de la phrase d’alerte
    rendreBandeauSeance: rendreBandeauSeance,
    majDureeBandeau: majDureeBandeau,
    majEnvoiBandeau: majEnvoiBandeau,
    libelleDuree: libelleDuree,
    majTenue: majTenue, rendreLesEtirements: rendreLesEtirements, rendreEtirementAvant: rendreEtirementAvant, rendreEtirementPendant: rendreEtirementPendant,
    majEtirement: majEtirement, rendreEtirementsFinis: rendreEtirementsFinis,
    rendreBlocsSeance: rendreBlocsSeance, carteDeMobilite: carteDeMobilite,
    majConstat: majConstat, majQuestionPosee: majQuestionPosee,
    majDesChauffes: majDesChauffes,
    demanderReps: demanderReps,
    demanderCases: demanderCases,
    montrerQuestion: montrerQuestion,
    retirerQuestion: retirerQuestion,
    focusChamp: focusChamp,
    rendreRepos: rendreRepos,
    rendreFeuilleSerie: rendreFeuilleSerie,
    rendreFeuilleNote: rendreFeuilleNote, titreDeSerie: titreDeSerie,
    rendreFeuilleRepos: rendreFeuilleRepos,
    rendreFeuilleZoneRoutine: rendreFeuilleZoneRoutine,
    rendreFeuilleZonePlan: rendreFeuilleZonePlan,
    VALEURS_REPOS: VALEURS_REPOS,
    rendreFeuilleConfirmer: rendreFeuilleConfirmer,
    libelleVoirRemplies: libelleVoirRemplies,
    rendreFeuilleExport: rendreFeuilleExport,
    rendreFeuilleWidget: rendreFeuilleWidget,
    rendreFeuilleSortie: rendreFeuilleSortie,
    rendreFeuilleTemps: rendreFeuilleTemps,
    rendreAnnonceDeNiveau: rendreAnnonceDeNiveau, rendreBilanDeLAccueil: rendreBilanDeLAccueil, rendreFeuilleNiveau: rendreFeuilleNiveau, rendreCarteDeNiveauImport: rendreCarteDeNiveauImport,
    rendreCarteRaccourci: rendreCarteRaccourci,
    rendreDechargeAMain: rendreDechargeAMain,
    rendreFeuilleDecharge: rendreFeuilleDecharge,
    rendreFeuilleSeance: rendreFeuilleSeance,
    rendreFeuilleEnFaireUneRoutine: rendreFeuilleEnFaireUneRoutine,
    rendreApercuRoutine: rendreApercuRoutine, rendreApercuDeLaCopie: rendreApercuDeLaCopie,
    rendreFeuilleChoixRoutine: rendreFeuilleChoixRoutine,
    rendreFeuilleSemaineDeTest: rendreFeuilleSemaineDeTest, rendreFeuilleTenteMax: rendreFeuilleTenteMax,
    rendreFeuilleMajRoutine: rendreFeuilleMajRoutine,
    rendreFeuilleDossier: rendreFeuilleDossier,
    rendreFeuilleProgramme: rendreFeuilleProgramme,
    rendreFeuilleSeancesQuiReviennent: rendreFeuilleSeancesQuiReviennent,
    rendreApercuProgramme: rendreApercuProgramme,
    rendreChoixFormat: rendreChoixFormat, rendreAvantApresFormat: rendreAvantApresFormat,
    rendreRetenu: rendreRetenu,
    rendreFeuilleSalle: rendreFeuilleSalle,
    rendreFeuilleElastique: rendreFeuilleElastique,
    rendreFeuilleAjoutElastiques: rendreFeuilleAjoutElastiques,
    rendreFeuilleBlocEnCours: rendreFeuilleBlocEnCours,
    rendreFeuilleDupliquer: rendreFeuilleDupliquer,
    rendreFeuilleRenommerDossier: rendreFeuilleRenommerDossier, rendreFeuilleRenommerExercice: rendreFeuilleRenommerExercice,
    rendreLienMonExercice: rendreLienMonExercice, rendrePeutEtre: rendrePeutEtre, rendreMonExercice: rendreMonExercice, rendreMenuMonExercice: rendreMenuMonExercice,
    champDossier: champDossier,
    resumeStructure: resumeStructure,
    texteChangementSeries: texteChangementSeries,
    texteChargeProgramme: texteChargeProgramme,
    rendreFeuillePourquoi: rendreFeuillePourquoi,
    rendreFeuilleAccord: rendreFeuilleAccord,
    rendreParler: rendreParler, rendreFeuilleAssistant: rendreFeuilleAssistant,
    rendreFeuilleZone: rendreFeuilleZone,
    rendreFeuilleMateriel: rendreFeuilleMateriel,
    rendreFeuilleBloc: rendreFeuilleBloc,
    rendreFeuilleMenuSeance: rendreFeuilleMenuSeance, rendreFeuilleSeanceLibre: rendreFeuilleSeanceLibre, rendreCeQuiManqueAuCoach: rendreCeQuiManqueAuCoach, rendreSeanceProposee: rendreSeanceProposee, rendreLaSeanceProposee: rendreLaSeanceProposee, rendreCoachQuiSeTait: rendreCoachQuiSeTait,
    rendreSigneMontre: rendreSigneMontre, rendreLigneMontre: rendreLigneMontre,
    rendrePoulsFin: rendrePoulsFin,
    rendreFeuilleExercice: rendreFeuilleExercice,
    rendreFeuilleDisques: rendreFeuilleDisques,
    rendreFeuilleMachinePrise: rendreFeuilleMachinePrise,
    rendreFeuilleImprevu: rendreFeuilleImprevu, rendreFeuilleMachines: rendreFeuilleMachines,
    rendreFeuilleTempsRestant: rendreFeuilleTempsRestant,
    rendreFeuilleSecurite: rendreFeuilleSecurite,
    texteFaitFrere: texteFaitFrere,
    rendreFeuilleSupprimer: rendreFeuilleSupprimer,
    phraseEffacement: phraseEffacement,
    rendreFeuilleFin: rendreFeuilleFin, rendreChoixDeSalle: rendreChoixDeSalle, rendreAjoutDeSalle: rendreAjoutDeSalle, rendreSignalerSalle: rendreSignalerSalle,
    rendreFeuilleVideo: rendreFeuilleVideo,
    rendreFeuilleMesMedias: rendreFeuilleMesMedias,
    rendreFeuilleDuree: rendreFeuilleDuree,
    rendreFeuilleHeureDeFin: rendreFeuilleHeureDeFin,
    rendreRecap: rendreRecap,
    rendreAccordNotes: rendreAccordNotes,
    rendreNotesDuRecap: rendreNotesDuRecap,
    // 64B — le jeu (JEU-V1 §9).
    rendreJeuAccueil: rendreJeuAccueil,
    // 87 — le social, étage 1.
    rendreEnteteSocial: rendreEnteteSocial, rendreFil: rendreFil, rendreCommentaires: rendreCommentaires, rendreAmi: rendreAmi, rendreAmis: rendreAmis, rendreActivite: rendreActivite, rendreDecouvrir: rendreDecouvrir, rendreInvitation: rendreInvitation, rendreQuiInvite: rendreQuiInvite,
    rendreGuilde: rendreGuilde,
    // 91 — le groupe de séance.
    rendreGroupeSeance: rendreGroupeSeance, rendreReposDiscussion: rendreReposDiscussion, rendreGroupeAccueil: rendreGroupeAccueil, rendreGroupeVue: rendreGroupeVue,
    rendreGroupeDuDetail: rendreGroupeDuDetail,
    rendreExerciceAmi: rendreExerciceAmi, rendreComparaison: rendreComparaison, rendreEntreAmis: rendreEntreAmis,
    rendreResultatsAmis: rendreResultatsAmis, rendreReactionsAuteur: rendreReactionsAuteur,
    JEU_TITRES: JEU_TITRES,
    rendreJeuMuscles: rendreJeuMuscles,
    rendreJeuSucces: rendreJeuSucces,
    rendreInsolites: rendreInsolites, rendreFicheInsolite: rendreFicheInsolite, rendreCompteur: rendreCompteur, rendreTitres: rendreTitres,
    rendreJeuDeblocages: rendreJeuDeblocages,
    libelleSucces: libelleSucces,
    rendreBandeauJeu: rendreBandeauJeu,
    mmss: mmss,
    texteEffort: texteEffort,
    rendreBandeauReprise: rendreBandeauReprise, rendreBandeauxReprise: rendreBandeauxReprise,
    champAPerdre: champAPerdre, saisieAPerdre: saisieAPerdre, direLaSaisieDuVoile: direLaSaisieDuVoile,
    rendreFeuilleInstaller: rendreFeuilleInstaller,
    rendreFeuilleSignalement: rendreFeuilleSignalement, rendreFeuilleRetour: rendreFeuilleRetour,
    rendreCarteSemaine: rendreCarteSemaine,
    rendrePremiereLecture: rendrePremiereLecture,
    rendreRepriseAuDepart: rendreRepriseAuDepart, rendreCoachDeLAccueil: rendreCoachDeLAccueil,
    rendreEquilibres: rendreEquilibres,
    rendreBonhomme: rendreBonhomme,
    rendreCarteEchelles: rendreCarteEchelles,
    rendreCarteManque: rendreCarteManque,
    rendreFinsDeCycleSaisie: rendreFinsDeCycleSaisie,
    rendreEscalier: rendreEscalier,
    brancherReorganisation: brancherReorganisation,
    rendrePiedReorganisation: rendrePiedReorganisation,
    rendreListeRoutines: rendreListeRoutines,
    rendreFicheRoutine: rendreFicheRoutine,
    rendreSeanceAReprendre: rendreSeanceAReprendre,
    rendreProchaineSeance: rendreProchaineSeance, rendreFeuillePremiereSeance: rendreFeuillePremiereSeance,
    rendreRelecture: rendreRelecture, rendreFeuilleMaPriorite: rendreFeuilleMaPriorite, rendreFeuilleDePriorite: rendreFeuilleDePriorite, rendreAutreSport: rendreAutreSport, rendreChoixDesSeances: rendreChoixDesSeances, rendreFeuilleDeLEssai: rendreFeuilleDeLEssai, rendrePriorite: rendrePriorite,
    rendreFeuilleExoRoutine: rendreFeuilleExoRoutine,
    rendreFeuilleReculs: rendreFeuilleReculs,
    rendreFeuilleEffort: rendreFeuilleEffort,
    rendreFeuilleChoixReculs: rendreFeuilleChoixReculs, rendreFeuillePetitsExercices: rendreFeuillePetitsExercices,
    champChrono: champChrono,
    rendreResultatsExo: rendreResultatsExo,
    rendreSuggestionsExo: rendreSuggestionsExo,
    rendreRegroupementsExo: rendreRegroupementsExo,
    rendreFicheExo: rendreFicheExo, rendreGeste: rendreGeste, proposerLeMouvement: proposerLeMouvement,
    rendreFiltresExo: rendreFiltresExo,
    rendreOngletsExo: rendreOngletsExo,
    el: el,
    vider: vider,
    dateCourte: dateCourte,
    dateLongue: dateLongue,
    rendreEtat: rendreEtat,
    rendreCarteLecture: rendreCarteLecture,
    rendreOnglets: rendreOnglets,
    rendreApercu: rendreApercu,
    libelleSemaine: libelleSemaine,
    rendreBarreSemaine: rendreBarreSemaine,
    rendreResumeSemaine: rendreResumeSemaine,
    rendreReleveZones: rendreReleveZones,
    rendreFenetreMuscle: rendreFenetreMuscle,
    rendreCalendrier: rendreCalendrier,
    rendreSommaire: rendreSommaire, rendreBilans: rendreBilans,
    rendreParcours: rendreParcours,
    rendreRecordsDuMois: rendreRecordsDuMois, rendreMedaille: rendreMedaille, enDeuxLignes: enDeuxLignes,
    rendrePeriodes: rendrePeriodes,
    rendreRadar: rendreRadar,
    rendreCartesPeriode: rendreCartesPeriode,
    rendreCourbePoids: rendreCourbePoids,
    rendreTendancePoids: rendreTendancePoids,
    rendreListePesees: rendreListePesees,
    rendreOngletsCarnet: rendreOngletsCarnet,
    rendrePhotos: rendrePhotos,
    rendreFeuillePhotoAjout: rendreFeuillePhotoAjout,
    rendreFeuillePhoto: rendreFeuillePhoto,
    rendreChoixMesure: rendreChoixMesure,
    rendreFeuilleMensurations: rendreFeuilleMensurations,
    rendreFeuilleBilanCorps: rendreFeuilleBilanCorps,
    jour: jour,
    signe: signe,
    rendreJours: rendreJours,
    rendreLigneDImport: rendreLigneDImport,
    resumeSortie: resumeSortie,
    metaDeSeance: metaDeSeance,
    rendreBloc: rendreBloc,
    rendreDetail: rendreDetail,
    rendrePageExercice: rendrePageExercice,
    rendreToastAnnuler: rendreToastAnnuler,
    rendreProfil: rendreProfil, rendreFeuilleLigneDuCoach: rendreFeuilleLigneDuCoach, rendreFeuilleMenuRoutine: rendreFeuilleMenuRoutine, rendreFeuilleACompleter: rendreFeuilleACompleter,
    rendreFeuilleVoirComme: rendreFeuilleVoirComme,
    rendreFeuilleDeGestes: rendreFeuilleDeGestes,
    rendreAFaireDeProgramme: rendreAFaireDeProgramme,
    redessinerLaSuite: redessinerLaSuite, allumerContinuer: allumerContinuer, rendreQuestionnaire: rendreQuestionnaire,
    rendreFeuilleChoix: rendreFeuilleChoix,
    rendreFeuilleCommentFaire: rendreFeuilleCommentFaire, rendreFeuilleReglage: rendreFeuilleReglage, rendreFeuilleNeVaPas: rendreFeuilleNeVaPas, rendreFeuilleALaPlace: rendreFeuilleALaPlace,
    rendreFeuilleChoixMultiple: rendreFeuilleChoixMultiple,
    rendreFeuilleActivite: rendreFeuilleActivite,
    carteDeVeille: carteDeVeille,
    ligneDeVeilleReprise: ligneDeVeilleReprise,
    rendreFeuilleMot: rendreFeuilleMot,
    rendreFeuilleMots: rendreFeuilleMots, rendreFeuilleParisDuCoach: rendreFeuilleParisDuCoach, rendreFeuilleCommentDecide: rendreFeuilleCommentDecide, rendreFeuilleMentions: rendreFeuilleMentions, rendreFeuilleJalons: rendreFeuilleJalons,
    rendreFeuilleSaisie: rendreFeuilleSaisie,
    rendreFeuillePesee: rendreFeuillePesee, rendreFeuilleWinterArc: rendreFeuilleWinterArc,
    rendreFeuilleObjectif: rendreFeuilleObjectif,
    rendreMesExercices: rendreMesExercices,
    rendreImport: rendreImport,
    rendreEntree: rendreEntree,
    message: message
  };
})(typeof self !== 'undefined' ? self : globalThis);
