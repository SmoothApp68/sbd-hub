// v2/js/bilan.js — les mois, le volume soulevé et les paris (MOTEUR §9.23, ECRAN-SAISIE §7 bis.14).
//
// Module PUR : aucune dépendance au DOM, au réseau, au cache. Il reçoit des
// séries et des paris déjà lus, et rend des comptes. Le bilan d'une période
// se fait dans `faits.bilanDePeriode` et `THBilans`, qui lisent ce module.
//
// RIEN N'EST JUGÉ. Aucune couleur de jugement, aucune phrase sur l'assiduité
// (CADRAGE) : un mois plus court n'est pas un échec, et l'app n'en connaît
// pas la raison.
//
// Les définitions ne sont PAS refaites ici : la série de travail est
// `THModele.estTravail`, la charge `THModele.chargeEffective`.

(function (racine) {
  'use strict';

  function Mo() { return racine.THModele; }

  function deux(n) { return (n < 10 ? '0' : '') + n; }

  // La date locale d'un début de séance, ou `null`.
  function dateDe(iso) {
    if (iso === null || iso === undefined || iso === '') return null;
    var d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  }

  // « AAAA-MM », le mois d'une date ou d'un début, au calendrier LOCAL.
  function cleMois(x) {
    var d = x instanceof Date ? x : dateDe(x);
    return d ? d.getFullYear() + '-' + deux(d.getMonth() + 1) : null;
  }
  function decaler(cle, n) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(cle || ''));
    if (!m) return null;
    return cleMois(new Date(Number(m[1]), Number(m[2]) - 1 + n, 1));
  }
  function moisPrecedent(cle) { return decaler(cle, -1); }
  function moisSuivant(cle) { return decaler(cle, 1); }
  // Le premier jour du mois, en date locale.
  function premierJour(cle) {
    var m = /^(\d{4})-(\d{2})$/.exec(String(cle || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1) : null;
  }

  // LE MOIS ÉCOULÉ : celui d'avant aujourd'hui. Il reste le mois du bloc
  // jusqu'à la fin du mois suivant — le 31 octobre, c'est encore septembre.
  function moisEcoule(aujourdhui) { return moisPrecedent(cleMois(aujourdhui)); }

  // Le volume soulevé : la charge EFFECTIVE (`Modele.chargeEffective`, la seule formule) × reps des séries de travail.
  // `ctx` (facultatif) : `{ fiche(slug), poids }` — la fiche du catalogue d'un exercice et le poids du corps DU JOUR de ces séries
  // (une seule journée par appel). Sans `ctx`, ou sur un exercice sans `coef_pdc`, la charge saisie compte (barre, machine).
  // `volumeDetail` rend aussi `nonComptees` : les séries au poids du corps dont le poids du jour est inconnu (jamais un « 0 t » silencieux) ; et
  // `corps` : celles que le poids du corps fait compter.
  function volumeDetail(series, ctx) {
    var v = 0, non = 0, corps = 0, halteres = 0;
    (series || []).forEach(function (s) {
      if (!Mo().estTravail(s)) return;
      var r = Number(s.reps);
      if (s.reps === null || s.reps === undefined || !isFinite(r) || r <= 0) return;
      var fiche = ctx && ctx.fiche ? ctx.fiche(s.exercise_slug) : null;
      var e = Mo().chargeEffective(s, fiche, ctx ? ctx.poids : null);
      if (e.kg === null) { if (e.raison === 'poids') non++; return; }
      if (Mo().corpsCompte(fiche)) corps++;
      v += e.kg * r;
      if (fiche && fiche.equipement === 'haltere') halteres += e.kg * r;   // la part soulevée aux haltères
    });
    return { kg: Math.round(v * 100) / 100, halteres: Math.round(halteres * 100) / 100, nonComptees: non, corps: corps };
  }

  // ⚠️ LE COMPTE DES PARIS VÉRIFIÉS ET TENUS, UNE FOIS (71) : le bilan du mois
  // et le récap de fin de séance (ECRAN-SAISIE §7 septies.4 bis) le lisent ici.
  // `garder(q)` choisit les paris (un mois, une séance). Un pari sans
  // observation n'est pas vérifié ; tenu : observé ≥ prédit (la règle du
  // bilan de bloc, §9.22). Rend `{ verifies, tenus }`.
  // LES PARIS DE DÉCHARGE NE SONT PAS COMPTÉS (MOTEUR §9.46) : un pari `allegee` (la charge de la ligne, `vise − 2` reps) est tenu par
  // construction — ce n'est pas une vérification. `compteLe(q)` est le seul endroit qui le dit ; un pari sans drapeau (écrit avant lui) compte.
  // Lecture seulement : rien n'est supprimé ni écrit, et `faits.parisRatesALaSuite` le lit toujours (un raté de Décharge reste un signal).
  // R2 (20/11/2026, le jour sans) : le pari de la séance plus légère après un zéro (`jourSans`) non plus — la charge est descendue exprès, il est tenu à peu de frais.
  function compteLe(q) { return !!q && Mo().vote(q, 'paris'); }
  // 02/01/2027 — UNE PRÉVISION EST VÉRIFIÉE QUAND L'EFFORT A ÉTÉ DIT (maquette validée, specs/deltas/2027-01-02-previsions-verifiees.md). Les reps seules ne
  // prouvent rien : on fait le nombre demandé parce qu'il est demandé. On compare donc ce que la personne POUVAIT faire : reps faites + ce qu'il restait, contre
  // reps prévues + réserve visée. « juste » à une rep près, « basse » dès 2 reps de plus, « haute » dès 2 de moins. `null` (pas comptée) : effort pas dit, réserve
  // visée inconnue, pari qui ne se compte pas (`compteLe`), ou une réponse large (« 3 ou + ») dont les deux bouts ne disent pas pareil.
  //   `q` : `{ predite, observee, reserveVisee, reste: [min, max] }` (`Palier.bornesDeReserve`).
  var ECART_QUI_COMPTE = 2;
  function vrai(v) { return v !== null && v !== undefined && isFinite(Number(v)); }
  function verdictDePrevision(q) {
    if (!q || !compteLe(q) || !q.reste || !vrai(q.predite) || !vrai(q.observee) || !vrai(q.reserveVisee)) return null;
    var lire = function (reste) {
      var ecart = Number(q.observee) + reste - Number(q.predite) - Number(q.reserveVisee);
      return ecart >= ECART_QUI_COMPTE ? 'basse' : ecart <= -ECART_QUI_COMPTE ? 'haute' : 'juste';
    };
    var auMoins = lire(q.reste[0]);
    return auMoins === lire(q.reste[1]) ? auMoins : null;
  }
  // UNE boucle compte, pour la page du coach et pour le bilan d'un bloc.
  function compterParis(paris) {
    var c = { verifies: 0, juste: 0, basse: 0, haute: 0 };
    (paris || []).forEach(function (q) {
      var v = verdictDePrevision(q);
      if (v) { c.verifies++; c[v]++; }
    });
    return c;
  }
  // Les mots des trois verdicts, ici seulement : c'est la prévision du coach qui est jugée, jamais la personne.
  var MOTS_DU_VERDICT = { juste: 'juste', basse: 'trop basse', haute: 'trop haute' };
  function motDuVerdict(cle, n) { return MOTS_DU_VERDICT[cle] + (n > 1 ? 's' : ''); }
  // Ce que le compte contient, dans l'ordre de l'écran, sans les cases vides : `[{ cle, n, mot }]`.
  function partsDuCompte(c) {
    return Object.keys(MOTS_DU_VERDICT).filter(function (k) { return c[k] > 0; }).map(function (k) { return { cle: k, n: c[k], mot: motDuVerdict(k, c[k]) }; });
  }
  // LES MOTS DE LA PAGE « À propos de mon coach » (Profil › À propos), écrits ici et nulle part ailleurs.
  var COMPTE_DES_LE = 10;
  var PARIS_DU_COACH = {
    titre: 'À propos de mon coach',
    intro: 'À chaque charge que je te propose, je prévois tes reps et combien il t\u2019en restera. Je vérifie quand tu me dis combien il t\u2019en restait.',
    ceQueJeCompte: [['Juste', 'à une rep près.'], ['Trop basse', 'tu avais 2 reps de plus, ou davantage.'], ['Trop haute', 'tu avais 2 reps de moins, ou davantage.']],
    horsCompte: 'Sans ta réponse à «\u00a0Il t\u2019en restait combien\u00a0?\u00a0», je ne compte pas. Une semaine de décharge, ou une séance plus légère après un zéro, non plus.',
    aucun: 'Aucune prévision vérifiée pour l\u2019instant.'
  };
  function prevVerifiees(n) { return n + ' prévision' + (n > 1 ? 's' : '') + ' vérifiée' + (n > 1 ? 's' : ''); }
  // Sous 10 vérifiées, aucun compte : trois sur quatre ne dit rien.
  function phrasePeu(c) { return c.verifies < COMPTE_DES_LE ? prevVerifiees(c.verifies) + '. Je donne le compte à partir de ' + COMPTE_DES_LE + '.' : null; }
  // « 27 justes sur 40 » : la valeur de la ligne du Profil › À propos, les vrais nombres, jamais ramenés à 10.
  function valeurParis(c) { return c.verifies < COMPTE_DES_LE ? null : c.juste + ' ' + motDuVerdict('juste', c.juste) + ' sur ' + c.verifies; }

  // 211 — LES PREMIÈRES MINUTES : le coach DIT son mécanisme, sans rien prévoir. Deux phrases du récap, ici (une seule voix).
  // « Point de départ » : la toute première séance de la personne, sur « Terminer » seulement (30/12/2026 : le résultat du jour, un nombre lu dans le plan, plus une leçon sur le système nerveux).
  // (« Ma première prévision » en tête du récap est retiré : les paris vivent à Profil › À propos › À propos de ton coach.)
  // `cherches` : les exercices dont le coach cherchait la charge aujourd'hui, `trouves` : ceux dont elle est trouvée (`Moteur.issueDuCalage`). Aucun cherché (poids du corps, cardio) : rien.
  function phrasePointDeDepart(cherches, trouves) {
    if (!(cherches > 0)) return null;
    if (!(trouves > 0)) return 'Aujourd\u2019hui, on cherchait tes poids de départ. La prochaine fois, on continue.';
    return 'Aujourd\u2019hui, on cherchait tes poids de départ\u00a0: c\u2019est fait pour ' + trouves + ' exercice' + (trouves > 1 ? 's' : '') + '. La prochaine fois, je pars de là.';
  }

  // ══ LA COMPARAISON DU RÉCAP (71, ECRAN-SAISIE §7 septies.4 bis) ══════════
  //
  // « 10,1 t soulevées : à peu près un tricératops. » Règle pour règle celle de
  // `tests/unit/fixtures/comparaison71.py`. ⚠️ LA TABLE EST UNE DONNÉE ET VIT
  // ICI SEULEMENT (cinquante objets recopiés tels quels de L1, sept plus lourds du 31/12/2026 : libellé tel
  // qu'écrit, masse en tonnes — des ordres de grandeur, « à peu près »).
  var OBJETS = [
    ['un cheval de trait', 1.0], ['un grand crocodile marin', 1.0], ['une Renault Clio', 1.1], ['un rhinocéros noir', 1.1],
    ['un taureau charolais', 1.1], ['un grand requin blanc', 1.1], ['une girafe', 1.2], ['une Mini', 1.2], ['un morse', 1.2],
    ['une Peugeot 3008', 1.4], ['un hippopotame', 1.5], ['une Tesla Model 3', 1.8], ['un pick-up', 2.2],
    ['un hélicoptère Écureuil plein', 2.2], ['un rhinocéros blanc', 2.3], ['une Tesla Model X', 2.5], ['un Range Rover', 2.5],
    ['un éléphant de forêt', 2.7], ['une camionnette chargée', 3.5], ['un camping-car', 3.5], ['un éléphant de mer', 3.5],
    ['un éléphant d’Asie', 4.0], ['un stégosaure', 5.0], ['un orque', 5.5], ['un éléphant d’Afrique', 6.0],
    ['un mammouth laineux', 6.0], ['un ankylosaure', 6.0], ['un Mirage 2000 à vide', 7.5], ['un T. rex', 8.0],
    ['un tricératops', 9.0], ['un Rafale à vide', 10.0], ['un ATR 72 à vide', 13.0], ['le bourdon Emmanuel de Notre-Dame', 13.0],
    ['la cloche de Big Ben', 13.7], ['un cachalot femelle', 15.0], ['un diplodocus', 15.0], ['un requin-baleine', 15.0],
    ['un char AMX-13', 15.0], ['la Savoyarde du Sacré-Cœur', 19.0], ['un camion chargé', 19.0],
    ['un camion à trois essieux chargé', 26.0], ['un VBCI', 29.0], ['une baleine à bosse', 30.0], ['une baleine grise', 30.0],
    ['le cuivre de la statue de la Liberté', 31.0], ['une toupie à béton chargée', 32.0], ['un Boeing 737 à vide', 41.0],
    ['un Airbus A320 à vide', 42.0], ['un semi-remorque chargé', 44.0], ['un cachalot mâle', 45.0],
    // 31/12/2026 — les lourds, pour une séance à plusieurs.
    ['un char Leclerc', 57.0], ['une locomotive diesel', 70.0], ['une navette spatiale à vide', 78.0], ['un Concorde à vide', 79.0],
    ['une baleine bleue', 100.0], ['un Airbus A330 à vide', 120.0], ['un Boeing 747 à vide', 170.0]
  ];
  var TOLERANCE = Math.log(1.2);   // ±20 %, en logarithme
  var PLAFOND_KG = 200000, AU_DELA = 'plus qu’un Boeing 747 à vide';

  // L'ordre (masse, libellé) de Python : `sorted` compare les chaînes point de
  // code par point de code — c'est `<` en JavaScript, pas `localeCompare`.
  var TRIES = OBJETS.slice().sort(function (a, b) {
    if (a[1] !== b[1]) return a[1] - b[1];
    return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
  });

  // FNV-1a 32 bits sur les octets UTF-8 de l'identifiant.
  function fnv1a(texte) {
    var h = 0x811c9dc5;
    var o = utf8(String(texte));
    for (var i = 0; i < o.length; i++) {
      h ^= o[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }
  function utf8(s) {
    var o = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        var d = s.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
      }
      if (c < 0x80) o.push(c);
      else if (c < 0x800) o.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) o.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else o.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return o;
  }

  // ⚠️ LE MÊME OBJET POUR UNE MÊME SÉANCE, À CHAQUE AFFICHAGE : le choix parmi
  // les objets à ±20 % se fait par l'empreinte de l'identifiant, jamais au
  // hasard. `null` sous 1 000 kg ; au-delà de 200 000 kg, « plus qu’un
  // Boeing 747 à vide » ; aucun à ±20 % : le plus proche (à égalité, le
  // premier dans l'ordre).
  function comparaison(volumeKg, idSeance) {
    var v = Number(volumeKg);
    if (volumeKg === null || volumeKg === undefined || !isFinite(v) || v < 1000) return null;
    if (v > PLAFOND_KG) return AU_DELA;
    var t = v / 1000;
    var proches = TRIES.filter(function (o) { return Math.abs(Math.log(t / o[1])) <= TOLERANCE + 1e-12; });
    if (proches.length) return proches[fnv1a(idSeance) % proches.length][0];
    var meilleur = null, ecart = Infinity;
    TRIES.forEach(function (o) {
      var e = Math.abs(Math.log(t / o[1]));
      if (e < ecart) { ecart = e; meilleur = o; }
    });
    return meilleur[0];
  }

  // « 10,1 t soulevées : à peu près un tricératops. » ; au-delà de 200 t,
  // « … : plus qu’un Boeing 747 à vide. » ; sous 1 t, rien.
  function phraseComparaison(volumeKg, idSeance) {
    var objet = comparaison(volumeKg, idSeance);
    if (!objet) return null;
    return Mo().tonnesTexte(volumeKg) + ' soulevées : ' + (objet === AU_DELA ? objet : 'à peu près ' + objet) + '.';
  }

  var api = {
    cleMois: cleMois,
    moisPrecedent: moisPrecedent,
    moisSuivant: moisSuivant,
    premierJour: premierJour,
    moisEcoule: moisEcoule,
    volumeDetail: volumeDetail,
    compterParis: compterParis,
    compteLe: compteLe,
    verdictDePrevision: verdictDePrevision,
    motDuVerdict: motDuVerdict,
    partsDuCompte: partsDuCompte,
    phrasePeu: phrasePeu,
    phrasePointDeDepart: phrasePointDeDepart,
    PARIS_DU_COACH: PARIS_DU_COACH,
    valeurParis: valeurParis,
    OBJETS: OBJETS,
    fnv1a: fnv1a,
    comparaison: comparaison,
    phraseComparaison: phraseComparaison
  };

  racine.THBilan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
