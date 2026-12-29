// v2/js/quitter.js — « Quitter » ne perd plus rien en silence (59-2).
//
// « Quitter » vide l'appareil : le cache, la file d'envoi, la session. Une
// séance saisie hors ligne et pas encore montée était donc PERDUE, sans un mot,
// alors que la feuille disait « Tes données restent en ligne ».
//
// L'enchaînement, désormais :
//   1. la file n'est pas vide, ou une réponse de profil n'est pas partie, et le
//      réseau est là → on l'envoie d'abord, par le même envoi que d'habitude
//      (la vidange, et le profil avec elle) ;
//   2. tout est parti → on quitte, sans rien demander ;
//   3. il reste quelque chose → une fenêtre à trois choix (déc. 113) : « Garder sur ce téléphone et quitter »
//      (la file reste sous l'identifiant du compte, et repart à sa prochaine connexion), « Rester » (ne touche à
//      rien) et « Tout effacer » (seul chemin qui vide la file).
//
// Le PROFIL ne passe pas par la file (60-2c) : ses écritures sont locales d'abord,
// puis un envoi qui garde un drapeau levé tant qu'il n'est pas confirmé. « Quitter »
// ne voyait pas ce drapeau et perdait en silence une réponse de profil hors ligne.
// Il le compte maintenant avec « les autres changements » — la même phrase.
//
// Et ce que « Quitter » efface sur l'appareil : `effacerStockages` retire
// toutes les clés `th-v2…` (le stockage local et celui de la session).
//
// Pur, hors `quitter` qui reçoit ses gestes en argument : aucun accès au DOM,
// au réseau ni au cache ici — c'est ce qui le rend testable.

(function (racine) {
  'use strict';

  var PREFIXE = 'th-v2';

  function A() { return racine.THAttente; }

  // Ce qui attend encore : les SÉANCES distinctes (une séance, ses séries, le
  // journal de ses records), et tout le reste (un choix de zone, un mode, un
  // bloc, une routine, un pari, un lot du remplissage du journal — et une réponse
  // de profil pas encore envoyée, `profilEnAttente`, qui compte pour UN autre
  // changement). Le retour garde sa forme : `{ seances, autres }`.
  // 118 — `autresEnAttente` (un nombre) : ce qui attend hors de la file et hors du profil (les messages du groupe
  // écrits hors ligne) ; il compte avec les autres changements.
  function enAttente(file, profilEnAttente, autresEnAttente) {
    var seances = {}, autres = 0;
    (file || []).forEach(function (e) {
      if (!e) return;
      if (e.table === A().SESSIONS || e.table === A().SETS) { seances[e.id] = true; return; }
      if (e.table === A().RECORDS && e.depend) { seances[e.depend] = true; return; }
      autres++;
    });
    if (profilEnAttente) autres++;
    if (typeof autresEnAttente === 'number' && autresEnAttente > 0) autres += autresEnAttente;
    return { seances: Object.keys(seances).length, autres: autres };
  }

  // PER-4 (24/12/2026) — CE QUI EST GARDÉ ICI POUR UN AUTRE COMPTE, compté à part et une seule fois : `{ seances, changements }`. Une séance
  // peut attendre dans sa file ET être ouverte : elle compte pour une. `files` et `gardes` : ce que le cache garde par compte ; `liste` : ce que
  // l'app garde (`dit` : 'seance' ou 'changement' ; sans lui, la valeur en accompagne une autre).
  function pourUnAutreCompte(files, gardes, liste) {
    var ids = {}, changements = 0;
    var file = A().entreesGardees(files), n = enAttente(file);
    file.forEach(function (e) { if (e && (e.table === A().SESSIONS || e.table === A().SETS)) ids[e.id] = true; });
    Object.keys(gardes || {}).forEach(function (uid) {
      (liste || []).forEach(function (x) {
        var v = (gardes[uid] || {})[x.magasin + ':' + x.cle];
        if (!v || !x.dit) return;
        if (x.dit === 'seance') ids[v.id] = true; else changements += Array.isArray(v) ? v.length : 1;
      });
    });
    return { seances: Object.keys(ids).length, changements: changements + n.autres };
  }

  // Le texte de la fenêtre (la maquette validée, déc. 113 et 135, mot pour mot), ou `null` quand rien n'attend :
  // on quitte alors sans rien demander. Trois choix : « Garder sur ce téléphone et quitter » (la file reste, sous
  // l'identifiant du compte), « Rester », « Tout effacer » (la perte, isolée en bas, avec sa ligne).
  //   `file` : la file de CE compte ; `ailleurs` : ce qui est gardé ici pour un AUTRE compte (`pourUnAutreCompte`). Quitter n'y touche pas :
  //   il n'ouvre jamais la fenêtre et ne fait jamais son titre ; ouverte, elle le dit, « Tout effacer » l'emporterait (PER-4) ;
  //   `surLeTelephone` (23/12/2026) : ce qui n'est QUE sur le téléphone et ne passe pas par la file — `{ photos, videos, ailleurs,
  //   seance, modification }` : la séance en cours (PER-3 : la base n'a que ses séries cochées), les photos et les vidéos de séance pas encore en ligne (`ailleurs` : celles d'un autre compte), une séance passée
  //   corrigée sans « Enregistrer », `routines` : le nombre de routines modifiées sans « Enregistrer » (29/12/2026). Seules, elles font le titre ; avec autre chose, chacune sa ligne (`aussi`).
  function motsDesMedias(photos, videos) {
    var m = [];
    if (photos > 0) m.push(photos + (photos > 1 ? ' photos' : ' photo'));
    if (videos > 0) m.push(videos + (videos > 1 ? ' vidéos' : ' vidéo'));
    return racine.THModele.enumerer(m);
  }
  function fenetreDeSortie(file, profilEnAttente, autresEnAttente, ailleurs, surLeTelephone) {
    var n = enAttente(file, profilEnAttente, autresEnAttente);
    var tel = surLeTelephone || {};
    var nMedias = (tel.photos || 0) + (tel.videos || 0);
    var medias = nMedias ? motsDesMedias(tel.photos, tel.videos) + (nMedias > 1 ? ' pas encore envoyées.' : ' pas encore envoyée.') : '';
    var modifs = tel.modification ? 'es modifications pas encore enregistrées.' : '';
    var enCours = tel.seance === true;
    var nRoutines = tel.routines || 0;
    var aussi = [];
    var autreCompte = (ailleurs && ailleurs.seances) || 0;
    var vue = { garder: 'Garder sur ce téléphone et quitter', rester: 'Rester', effacer: 'Tout effacer' };
    var pluriel = n.seances > 1;
    if (n.seances === 1) {
      vue.titre = '1 séance pas encore envoyée.';
    } else if (n.seances > 1) {
      vue.titre = n.seances + ' séances pas encore envoyées.';
    } else if (n.autres > 0) {
      // Aucune séance, mais autre chose : un choix fait hors ligne (une zone, un mode, une routine…).
      vue.titre = 'Des changements pas encore envoyés.'; pluriel = true;
    } else if (enCours) {
      vue.titre = 'Ta séance n’est pas terminée.'; enCours = false;
      vue.aide = 'Gardée ici, tu la retrouveras à ta prochaine connexion sur ce téléphone.';
      vue.perte = 'L’effacer de ce téléphone : ce qui n’est pas coché sera perdu.';
    } else if (medias) {
      vue.titre = medias.charAt(0).toUpperCase() + medias.slice(1); pluriel = nMedias > 1; medias = '';
    } else if (modifs) {
      vue.titre = 'D' + modifs; pluriel = true; modifs = '';
      vue.aide = 'Gardées ici, tu les retrouveras à ta prochaine connexion sur ce téléphone.';
    } else if (nRoutines) {
      pluriel = nRoutines > 1;
      vue.titre = pluriel ? nRoutines + ' routines modifiées, pas encore enregistrées.' : 'Une routine modifiée, pas encore enregistrée.';
      vue.aide = pluriel ? 'Gardées ici, tu les retrouveras à ta prochaine connexion sur ce téléphone.'
                         : 'Gardée ici, tu la retrouveras à ta prochaine connexion sur ce téléphone.';
      nRoutines = 0;
    } else {
      return null;
    }
    if (enCours) aussi.push('Et ce qui n’est pas encore coché dans ta séance en cours.');
    if (medias) aussi.push('Et ' + medias);
    if (modifs) aussi.push('Et d' + modifs);
    if (nRoutines) aussi.push(nRoutines > 1 ? 'Et ' + nRoutines + ' routines modifiées, pas encore enregistrées.' : 'Et une routine modifiée, pas encore enregistrée.');
    // C47-2 — ce que le téléphone a refusé d'écrire : la fenêtre ne promet pas de le garder.
    var perdus = tel.pasGardes || {}, nPerdus = (perdus.photos || 0) + (perdus.videos || 0);
    if (nPerdus) aussi.push('Pas assez de place ici pour ' + motsDesMedias(perdus.photos, perdus.videos) + '\u00a0: ' +
      (nPerdus > 1 ? 'elles ne seront pas gardées.' : 'elle ne sera pas gardée.'));
    // « Tout effacer » emporte aussi les photos d'un autre compte : la fenêtre ouverte, elle le dit ; seules, elles ne la font pas ouvrir.
    if (tel.ailleurs > 0) aussi.push(tel.ailleurs > 1 ? 'Et ' + tel.ailleurs + ' photos ou vidéos d’un autre compte, gardées ici.'
                                                     : 'Et 1 photo ou vidéo d’un autre compte, gardée ici.');
    if (ailleurs && ailleurs.changements > 0) aussi.push('Et des changements d’un autre compte, gardés ici.');
    if (aussi.length) vue.aussi = aussi;
    vue.aide = vue.aide || (pluriel ? 'Gardées ici, elles partiront à ta prochaine connexion sur ce téléphone.'
                       : 'Gardée ici, elle partira à ta prochaine connexion sur ce téléphone.');
    if (autreCompte) {
      vue.autreCompte = autreCompte === 1 ? 'Et 1 séance d’un autre compte, gardée ici.'
                                          : 'Et ' + autreCompte + ' séances d’un autre compte, gardées ici.';
    }
    // L'accord suit ce que le titre a nommé (« 1 séance » → « elle »), plus les séances d'un autre compte ; les
    // autres changements (un réglage, une zone) ne sont pas des « elles » que le titre ait comptées.
    vue.perte = (pluriel || autreCompte > 0 || aussi.length) ? 'Les effacer de ce téléphone : elles seront perdues.'
                                       : vue.perte || 'Les effacer de ce téléphone : elle sera perdue.';
    return vue;
  }

  // L'ENCHAÎNEMENT. `d` porte les gestes de l'app :
  //   file()       → la file de CE compte telle qu'elle est maintenant ;
  //   ailleurs()   → (facultatif) ce qui est gardé ici pour un autre compte (`pourUnAutreCompte`) ;
  //   profil()     → (facultatif) une réponse de profil n'est-elle pas encore partie ? ;
  //   enLigne()    → le réseau est-il là ? ;
  //   envoyer()    → la vidange habituelle (et l'envoi du profil), attendue jusqu'au bout ;
  //   fenetre(vue) → montre la fenêtre, rend 'garder', 'rester' ou 'effacer' ;
  //   medias()     → (facultatif) les photos et les vidéos encore sur le téléphone : `{ photos, videos, ailleurs, pasGardes }`
  //     (`pasGardes` : `{ photos, videos }` que le téléphone a refusé d'écrire, C47-2) ;
  //   seance()     → (facultatif) une séance est-elle en cours ? ;
  //   modification() → (facultatif) une séance passée est-elle corrigée sans être enregistrée ? ;
  //   routines()   → (facultatif) combien de routines sont modifiées sans être enregistrées ;
  //   deconnecter({ effacer }) → vide l'appareil et ferme la session. Ce qui attend reste toujours, sous le compte ; seul
  //     `effacer: 'telephone'` : la personne a choisi « Tout effacer » (ses photos partent aussi ; sinon elles restent).
  // Rend 'quitte' ou 'reste'. Fermée sans choisir, la fenêtre rend 'rester' (côté app).
  async function quitter(d) {
    // Le profil se relit APRÈS l'envoi : `envoyer` ne lève pas quand l'envoi du profil échoue
    // (il garde son drapeau levé) — c'est le drapeau qui dit ce qui est vraiment parti.
    var profil = function () { return typeof d.profil === 'function' && !!d.profil(); };
    // 118 — `autres()` (facultatif) : un nombre, ce qui attend hors de la file et du profil.
    var autres = function () { var n = typeof d.autres === 'function' ? Number(d.autres()) : 0; return n > 0 ? n : 0; };
    var oui = function (nom) { return typeof d[nom] === 'function' && !!d[nom](); };
    var medias = async function () { return (typeof d.medias === 'function' && await d.medias()) || {}; };
    var m = await medias();
    if (((d.file() || []).length || profil() || autres() || m.photos || m.videos) && d.enLigne()) {
      try { await d.envoyer(); } catch (e) { /* ce qui n'est pas parti reste en attente : la fenêtre le dira */ }
      m = await medias();
    }
    var vue = fenetreDeSortie(d.file(), profil(), autres(), typeof d.ailleurs === 'function' ? d.ailleurs() : null,
      Object.assign({ seance: oui('seance'), modification: oui('modification'), routines: typeof d.routines === 'function' ? d.routines() : 0 }, m));
    if (!vue) { await d.deconnecter(); return 'quitte'; }
    var choix = await d.fenetre(vue);
    if (choix === 'garder') { await d.deconnecter(); return 'quitte'; }
    if (choix === 'effacer') { await d.deconnecter({ effacer: 'telephone' }); return 'quitte'; }
    return 'reste';
  }

  // Retire toutes les clés `th-v2…` de chaque stockage donné. Rend la liste
  // des clés retirées. Un stockage illisible (mode privé, bloqué) est sauté.
  // P0 (28/11/2026) — et le sexe du dessin des muscles (`CLES_DU_COMPTE_HORS_PREFIXE`), qui est au compte.
  // 23/12/2026 — sauf l'enveloppe Android annoncée à l'ouverture : elle dit où l'app tourne, rien de la personne ; effacée, un rechargement
  // perdait le repos sur l'écran verrouillé jusqu'à la réouverture de l'app.
  var CLE_ENVELOPPE = 'th-v2-enveloppe';
  function effacerStockages(stockages) {
    return retirer(stockages, function (k) {
      return !!k && k !== CLE_ENVELOPPE && (k.indexOf(PREFIXE) === 0 || CLES_DU_COMPTE_HORS_PREFIXE.indexOf(k) >= 0);
    });
  }

  // ⚠️ P0 (28/11/2026, comptes étanches) — CE QUI, SUR L'APPAREIL, APPARTIENT AU COMPTE.
  //
  // Un autre compte qui entre sur le même téléphone (la session du premier s'est terminée sans « Quitter ») ne doit
  // hériter d'aucun réglage du premier : ses « Non merci » des chauffes (4 semaines sans chauffe), son « plus léger »
  // du jour, le son, la bascule effort, le jeu coupé, ses dossiers repliés, le texte des cartes vues… Le défaut est
  // donc l'EFFACEMENT : toute clé `th-v2…` part, sauf
  //   · celles de l'APPAREIL (`CLES_DE_L_APPAREIL`, par préfixe) : la session qui vient d'entrer (`th-v2-auth…`),
  //     le code de connexion en attente, la garde anti-boucle des mises à jour, « Plus tard » de l'installation sur
  //     iPhone, la garde de développement et le mode de démonstration de l'escalier ;
  //   · celles qui portent l'identifiant du compte dans leur nom (`PREFIXES_PAR_COMPTE`) : elles ne se lisent que
  //     pour leur compte, n'en pilotent jamais un autre, et les effacer ferait repartir de zéro celui qui revient
  //     (son décalage secret de poids retiré au sort, le questionnaire déjà vu).
  // Une clé ajoutée demain sans y penser est donc effacée au changement de compte : la fuite ne peut pas revenir par
  // oubli, seulement par une inscription consciente ici.
  // Et hors du préfixe : le sexe du dessin des muscles (`th-silhouette`) dit le corps de la personne, il est au compte ;
  // la version choisie d'une animation de mouvement (`th-mouvement-version-…`) est un affichage, elle reste.
  var CLES_DE_L_APPAREIL = ['th-v2-auth', 'th-v2-code-attente', 'th-v2-maj-auto', 'th-v2-installer-plus-tard',
                            'th-v2-garde', 'th-v2-escalier-demo', 'th-v2-erreurs', 'th-v2-medaille-prise', 'th-v2-invitation-en-attente',
                            CLE_ENVELOPPE];
  var PREFIXES_PAR_COMPTE = ['th-v2-decalage-poids-', 'th-v2-niveau-annonce-', 'th-v2-questionnaire-vu-',
                             'th-v2-peu-de-temps-vu-', 'th-v2-pseudo-pris-', 'th-v2-origine-routine-',
                             'th-v2-annonce-bilan:', 'th-v2-annonce-annee:'];
  var CLES_DU_COMPTE_HORS_PREFIXE = ['th-silhouette'];

  function commencePar(k, prefixes) {
    return prefixes.some(function (p) { return k.indexOf(p) === 0; });
  }
  // La clé appartient-elle au compte (à effacer quand un autre entre) ?
  function cleDuCompte(k) {
    if (!k) return false;
    if (CLES_DU_COMPTE_HORS_PREFIXE.indexOf(k) >= 0) return true;
    if (k.indexOf(PREFIXE) !== 0) return false;
    return !commencePar(k, CLES_DE_L_APPAREIL) && !commencePar(k, PREFIXES_PAR_COMPTE);
  }

  // Retire, de chaque stockage donné, les clés du compte (`cleDuCompte`). Rend la liste des clés retirées.
  function effacerReglagesDuCompte(stockages) {
    return retirer(stockages, cleDuCompte);
  }

  function retirer(stockages, aRetirer) {
    var retirees = [];
    (stockages || []).forEach(function (st) {
      if (!st) return;
      try {
        var cles = [];
        for (var i = 0; i < st.length; i++) {
          var k = st.key(i);
          if (aRetirer(k)) cles.push(k);
        }
        cles.forEach(function (k) { st.removeItem(k); retirees.push(k); });
      } catch (e) { /* stockage fermé : rien à retirer */ }
    });
    return retirees;
  }

  var api = {
    PREFIXE: PREFIXE,
    CLES_DE_L_APPAREIL: CLES_DE_L_APPAREIL,
    PREFIXES_PAR_COMPTE: PREFIXES_PAR_COMPTE,
    CLES_DU_COMPTE_HORS_PREFIXE: CLES_DU_COMPTE_HORS_PREFIXE,
    cleDuCompte: cleDuCompte,
    effacerReglagesDuCompte: effacerReglagesDuCompte,
    enAttente: enAttente,
    pourUnAutreCompte: pourUnAutreCompte,
    fenetreDeSortie: fenetreDeSortie,
    quitter: quitter,
    effacerStockages: effacerStockages
  };
  racine.THQuitter = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
