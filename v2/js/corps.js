// v2/js/corps.js — le carnet corporel : les MENSURATIONS (17/12/2026, ECRAN-PROFIL delta « carnet corporel », étape 2).
//
// Module PUR : aucune dépendance au DOM, au réseau, au cache. Il dit quelles zones se mesurent, comment une saisie devient des
// lignes de `body_measurements`, et comment une zone se LIT : la série d'une zone est rendue sous la forme d'une pesée
// (`{ date, poids_kg: valeur_cm }`) pour que la courbe, la fenêtre de temps, le résumé et la liste soient CEUX DU POIDS
// (`THPoids`) — une seule courbe, jamais une seconde. Rien n'est jugé ici : une mesure est un fait (CADRAGE-V2 §3.1 bis),
// aucun objectif, aucune comparaison, aucune couleur.
//
// COLONNES (migration v2_131, relevées au schéma) : user_id · date (date) · zone · cote ('aucun' | 'gauche' | 'droit')
// · valeur_cm numeric (5 à 250) · cree_le. Clé (user_id, date, zone, cote) : un relevé par jour, zone et côté, le dernier gagne.

(function (racine) {
  'use strict';

  function M() { return racine.THModele; }
  function P() { return racine.THPoids; }

  var VALEUR_MIN = 5, VALEUR_MAX = 250;

  // Les dix zones, comme Hevy (décision 72 : 7 valeurs ; 20/12/2026 : + cou, avant-bras, abdomen). Bras, avant-bras, cuisse et mollet se
  // mesurent des DEUX côtés (décision 62). L'abdomen (autour du nombril) n'est pas le tour de taille. UNE seule table : le champ de la
  // feuille, la courbe, le bilan et la silhouette la lisent ; la base (v2_166) en reprend les clés dans ses CHECK.
  var ZONES = [
    { cle: 'taille',     libelle: 'Tour de taille', deuxCotes: false },
    { cle: 'abdomen',    libelle: 'Abdomen',        deuxCotes: false },
    { cle: 'poitrine',   libelle: 'Poitrine',       deuxCotes: false },
    { cle: 'epaules',    libelle: 'Épaules',        deuxCotes: false },
    { cle: 'cou',        libelle: 'Cou',            deuxCotes: false },
    { cle: 'hanches',    libelle: 'Hanches',        deuxCotes: false },
    { cle: 'bras',       libelle: 'Bras',           deuxCotes: true },
    { cle: 'avant_bras', libelle: 'Avant-bras',     deuxCotes: true },
    { cle: 'cuisse',     libelle: 'Cuisse',         deuxCotes: true, feminin: true },
    { cle: 'mollet',     libelle: 'Mollet',         deuxCotes: true }
  ];
  var COTES = ['gauche', 'droit'];   // les clés de la base ; à l'écran, `coteDit` accorde (« Cuisse droite »)
  function coteDit(zone, cote) { return cote === 'droit' && zone.feminin ? 'droite' : cote; }

  // La clé d'un champ de la feuille, et d'une mesure suivie : « taille », « bras:gauche »… — UNE seule écriture, pour la ligne et le champ.
  function cleDeChamp(l) { return l.cote && l.cote !== 'aucun' ? l.zone + ':' + l.cote : l.zone; }

  // Un champ par mesure, dans l'ordre d'affichage.
  function champs() {
    var out = [];
    ZONES.forEach(function (z) {
      var cotes = z.deuxCotes ? COTES : ['aucun'];
      cotes.forEach(function (c) {
        out.push({ cle: cleDeChamp({ zone: z.cle, cote: c }), zone: z.cle, cote: c, libelle: c === 'aucun' ? z.libelle : z.libelle + ' ' + coteDit(z, c) });
      });
    });
    return out;
  }

  function cleDe(l) { return String(l.date).slice(0, 10) + '|' + l.zone + '|' + (l.cote || 'aucun'); }

  // Une valeur tapée, en centimètres, au dixième ; `null` hors bornes (le CHECK de la base, doublé avant la file).
  function valeurValide(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n) || n < VALEUR_MIN || n > VALEUR_MAX) return null;
    return M().arrondi(n, 1);
  }

  // La feuille « Mensurations » : `entrees` = { 'taille': '84,5', 'bras:gauche': '38', … } (texte tapé, vide = non mesuré).
  // Renvoie `{ lignes }` (au moins une) ou `{ erreur }` — une valeur tapée hors bornes est REFUSÉE, jamais ignorée en silence.
  function saisie(entrees, jour, aujourdhui) {
    var j = String(jour || '').slice(0, 10);
    if (!P().depuisJour(j)) return { erreur: 'Une date valide.' };
    if (j < P().MESURES_DEPUIS) return { erreur: P().PHRASE_TROP_ANCIEN };
    if (/^\d{4}-\d{2}-\d{2}/.test(String(aujourdhui || '')) && j > String(aujourdhui).slice(0, 10)) {
      return { erreur: 'Une date passée ou aujourd’hui.' };
    }
    var lignes = [];
    var refus = null;
    champs().forEach(function (c) {
      var brut = entrees ? entrees[c.cle] : undefined;
      if (brut === undefined || brut === null || String(brut).trim() === '') return;
      var n = M().lireNombre(brut);
      var v = valeurValide(n);
      if (v === null) { if (!refus) refus = 'Une mesure entre ' + VALEUR_MIN + ' et ' + VALEUR_MAX + ' cm, ou laisse vide (' + c.libelle.toLowerCase() + ').'; return; }
      lignes.push({ date: j, zone: c.zone, cote: c.cote, valeur_cm: v });
    });
    if (refus) return { erreur: refus };
    if (!lignes.length) return { erreur: 'Une mesure au moins.' };
    return { lignes: lignes };
  }

  // Les lignes d'une zone et d'un côté, sous la forme d'une pesée : la courbe, la fenêtre et le résumé du poids les lisent.
  function serieEnPesees(lignes, zone, cote) {
    var c = cote || 'aucun';
    return (lignes || []).filter(function (l) { return l && l.zone === zone && (l.cote || 'aucun') === c && valeurValide(l.valeur_cm) !== null; })
      .map(function (l) { return { id: cleDe(l), date: l.date, poids_kg: Number(l.valeur_cm), source: 'app' }; });
  }

  // Ce que le carnet sait d'une zone : la dernière valeur, sa date, l'écart depuis la mesure précédente. `null` sans mesure.
  function resumeDe(lignes, zone, cote) {
    var r = P().resume(serieEnPesees(lignes, zone, cote));
    return r ? { valeur: r.poids, date: r.date, nb: r.nb, variation: r.variation } : null;
  }

  // Les zones qui ont au moins une mesure, dans l'ordre d'affichage — avec leur côté (une zone à deux côtés donne deux choix).
  function choixMesures(lignes) {
    return champs().filter(function (c) { return serieEnPesees(lignes, c.zone, c.cote).length > 0; });
  }

  // Les lignes du serveur, PLUS celles que la file n'a pas encore envoyées (même rôle que `THPoids.fondreEnAttente`) : une
  // mesure en attente REMPLACE celle que le serveur a pour la même clé. `enAttente` : `{ [cle]: true }`.
  function fondreEnAttente(distantes, locales, enAttente) {
    var gardees = (locales || []).filter(function (l) { return l && l.zone && enAttente && enAttente[cleDe(l)]; });
    var cles = {};
    gardees.forEach(function (l) { cles[cleDe(l)] = true; });
    return (distantes || []).filter(function (d) { return d && !cles[cleDe(d)]; }).concat(gardees);
  }

  // 23/12/2026 — la prise, dite dans la feuille ; la marge, dite sous la liste dès qu'un écart s'y lit. Barrios 2016 (41 femmes, deux mesures coup sur
  // coup) : 0,4 à 0,7 cm avec un vrai ruban, jusqu'à 2 cm à la taille avec un ruban en papier. Un fait sur le ruban, jamais un avis sur le corps.
  var CONSEIL_DE_PRISE = 'Même heure, même endroit, ruban posé sans serrer.';
  var MARGE_DU_RUBAN = 'Un écart de moins de 1\u00a0cm peut venir du ruban.';

  // ── 30/12/2026 — L'ACCORD (specs/deltas/2026-12-30-accord-pour-les-mesures.md) ────────────────────────────────────────────────
  // Poids, masse grasse et mensurations sont des données de santé : rien ne se note sans un accord donné d'un toucher (`profiles.mesures_accord_a`, v2_212).
  // UNE lecture de l'état, pour la saisie, les lecteurs, la file et l'interrupteur :
  //   · `donne`      : l'accord est là, et plus récent que le dernier retrait (accepté hors réseau sur un téléphone, retiré depuis sur l'autre : retiré) ;
  //   · `cote`       : « Pas maintenant » (`mesures_question_a`) d'un compte qui avait déjà des mesures : rien n'est effacé, rien n'est lu ;
  //   · `a_demander` : ni l'un ni l'autre (compte neuf, compte d'avant, accord retiré).
  function etatAccord(profil) {
    var p = profil || {}, donne = p.mesures_accord_a, retire = p.mesures_retrait_a;
    return donne && !(retire && Date.parse(donne) <= Date.parse(retire)) ? 'donne' : p.mesures_question_a ? 'cote' : 'a_demander';
  }
  // L'instant d'un accord : maintenant, et toujours APRÈS le dernier retrait (l'horloge du téléphone peut retarder sur celle de la base).
  function instantDeLAccord(profil, maintenant) {
    var retire = Date.parse(profil && profil.mesures_retrait_a);
    return new Date(isNaN(retire) ? maintenant.getTime() : Math.max(maintenant.getTime(), retire + 1)).toISOString();
  }
  function accordDonne(profil) { return etatAccord(profil) === 'donne'; }
  // Les écrans, le coach et le social reçoivent-ils les mesures ? Un compte d'avant, pas encore interrogé, garde les siennes.
  function mesuresLisibles(profil) { return etatAccord(profil) !== 'cote'; }
  // Un retrait que ce téléphone ne connaissait pas : fait ailleurs. Sans copie du profil d'avant, il n'y a rien à jeter.
  function retraitAilleurs(avant, apres) {
    var le = apres && apres.mesures_retrait_a;
    return !!le && !!avant && (!avant.mesures_retrait_a || Date.parse(avant.mesures_retrait_a) < Date.parse(le));
  }
  // Une mesure qui attend dans la file se jette-t-elle ? Accord retiré et pas redonné : toutes. Redonné depuis : celles posées avant le retrait (ou sans date).
  function mesurePerimee(entree, profil) {
    var le = profil && profil.mesures_retrait_a;
    if (!le) return false;
    if (!accordDonne(profil)) return true;
    var pose = Date.parse(entree && entree.posee_a);
    return isNaN(pose) || pose < Date.parse(le);
  }
  var ACCORD = {
    noter: {
      accordTitre: 'Noter mes mesures du corps',
      accord: [
        ['Ton poids, ta masse grasse et tes mensurations sont des ', 'données de santé', '.'],
        ['Elles servent à ta courbe, à tes charges au poids du corps et à ton bilan.'],
        ['Elles sont gardées dans l’Union européenne. ', 'Les autres membres ne les voient pas.', ' Pour le tonnage de tes tractions, ils voient un calcul fait avec un poids très arrondi.'],
        ['Tu peux retirer ton accord dans Profil › Réglages › Moi.']
      ],
      accordOk: 'J’accepte, noter mes mesures', accordNon: 'Pas maintenant'
    },
    garder: {
      accordTitre: 'Garder mes mesures du corps',
      accord: [
        ['Ton poids, ta masse grasse et tes mensurations sont des ', 'données de santé', ' : il me faut ton accord pour m’en servir.'],
        ['', 'Les autres membres ne les voient pas.'],
        ['Si tu réponds « Pas maintenant », rien n’est effacé : je les mets de côté et je ne m’en sers plus, jusqu’à ton accord.']
      ],
      accordOk: 'J’accepte, garder mes mesures', accordNon: 'Pas maintenant'
    },
    ligne: 'Accord pour mes mesures',
    ligneAide: 'Poids, masse grasse, mensurations.',
    deCote: 'Mises de côté jusqu’à ton accord.',
    retrait: {
      titre: 'Retirer ton accord ?',
      aide: ['Tes pesées, ta masse grasse et tes mensurations sont effacées. On ne peut pas les rendre.',
             'Tes séances, tes charges et tes records restent.',
             'Tes tractions, dips et pompes ne comptent plus dans ton tonnage, ni dans celui de ta guilde, et tu n’apparais plus dans « Entre amis ».'],
      avant: 'Exporter mes données d’abord', libelle: 'Retirer et effacer', annuler: 'Garder mon accord',
      enCours: 'J’efface tes mesures…',
      echec: 'Je n’ai pas la confirmation que c’est effacé. Réessaie avec du réseau.'
    }
  };

  var api = {
    etatAccord: etatAccord, instantDeLAccord: instantDeLAccord, accordDonne: accordDonne, mesuresLisibles: mesuresLisibles, retraitAilleurs: retraitAilleurs, mesurePerimee: mesurePerimee, ACCORD: ACCORD,
    ZONES: ZONES, CONSEIL_DE_PRISE: CONSEIL_DE_PRISE, MARGE_DU_RUBAN: MARGE_DU_RUBAN, VALEUR_MIN: VALEUR_MIN, VALEUR_MAX: VALEUR_MAX,
    champs: champs, cleDeChamp: cleDeChamp, cleDe: cleDe, valeurValide: valeurValide, saisie: saisie,
    serieEnPesees: serieEnPesees, resumeDe: resumeDe, choixMesures: choixMesures,
    fondreEnAttente: fondreEnAttente
  };

  racine.THCorps = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
