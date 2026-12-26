// LE POINT DES 8 SEMAINES (25/12/2026, v2-atelier/specs/deltas/2026-12-25-point-des-huit-semaines.md).
//
// Module PUR. Sans bloc, le coach relit les exercices du programme toutes les 8 semaines d'entraînement : ce qui avance, ce qui n'avance pas, et au plus UN
// changement. Le point se LIT dans les séances, il n'est jamais tenu à jour : la même histoire donne le même point sur tous les appareils.
//   · `dernier(jours, depuis, jour)` : les bornes du dernier point échu ;
//   · `relire(entree)` : le point entier, sans remplaçant (`Generateur.changementAuPoint` le choisit) ;
//   · les mots.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Moteur() { return racine.THMoteur; }

  var CARTE = 'point', PREFIXE = 'point:';
  // Repère de coachs (6 à 12 semaines selon eux), aucune étude ne fixe ce nombre : convention.
  var SEMAINES = 8, SEMAINES_DU_DEPART = 2, SEMAINES_FAITES_MIN = 6, SEMAINES_ENCORE_FAITES = 2;
  var JOURS_SUR_L_ACCUEIL = 3, JOURS_DE_LA_LIGNE = 7;
  var EPS = 1e-6;

  function liste(x) { return Array.isArray(x) ? x : []; }
  function possede(o, c) { return !!o && Object.prototype.hasOwnProperty.call(o, c); }
  function nombre(x) { return x === null || x === undefined || x === '' || !isFinite(Number(x)) ? null : Number(x); }
  function plus(jour, n) { return Moteur().ajouterJours(jour, n); }
  function lundiDe(jour) {
    var b = racine.THSemaine.bornesSemaine(new Date(jour + 'T12:00:00'));
    return b ? Moteur().jourCivil(b.lundi) : null;
  }
  function uniques(l) { return l.filter(function (x, i) { return x !== null && l.indexOf(x) === i; }); }

  // LES BORNES. `jours` : les jours des séances faites avec les routines du programme ; `depuis` : la fin d'un bloc ou d'une priorité (le compte repart après elle), ou `null`.
  // Une semaine sans séance ne compte pas. Une vraie coupure (`SEUIL_DE_LA_COUPURE`) fait repartir le compte : comparer une reprise à l'avant-coupure dirait un recul qui n'en
  // est pas un. Rend `{ debut, fin, avant: { de, a } | null }` ou `null`. `avant` : les 8 semaines d'avant ; sans elles, chaque exercice se compare à ses deux premières semaines.
  function dernier(jours, depuis, jour) {
    var lundis = semainesFaites(jours, depuis, jour);
    var k = lundis === null ? 0 : Math.floor(lundis.length / SEMAINES);
    if (k < 1) return null;
    var groupe = function (n) { return { de: lundis[(n - 1) * SEMAINES], a: plus(lundis[n * SEMAINES - 1], 6) }; };
    var g = groupe(k);
    return { debut: g.de, fin: g.a, avant: k > 1 ? groupe(k - 1) : null };
  }
  // Les semaines qui manquent avant le prochain point ; `null` : coupure ouverte.
  function manquent(jours, depuis, jour) {
    var lundis = semainesFaites(jours, depuis, jour);
    return lundis === null ? null : SEMAINES - lundis.length % SEMAINES;
  }
  // Les lundis des semaines finies où il y a eu une séance, reparties après une coupure. `null` : la coupure dure encore.
  function semainesFaites(jours, depuis, jour) {
    var tries = uniques(liste(jours)).filter(function (j) { return j <= jour && (!depuis || j > depuis); }).sort();
    if (!tries.length) return [];
    var seuil = Moteur().SEUIL_DE_LA_COUPURE, depart = 0;
    for (var i = 1; i < tries.length; i++) if (plus(tries[i - 1], seuil) < tries[i]) depart = i;
    if (plus(tries[tries.length - 1], seuil) < jour) return null;   // coupure ouverte : la reprise d'abord
    var ici = lundiDe(jour);
    return uniques(tries.slice(depart).map(lundiDe)).filter(function (l) { return l < ici; });
  }

  // ── Un exercice, lu contre lui-même ──────────────────────────────────────
  // `x` : `{ mesure, porte }`. `porte` : la part du corps soulevée en plus de la charge notée (0 : aucune ; `null` : inconnue). Une série : `{ jour, charge_kg, reps, duree_s }`.
  function valeur(x, s) {
    if (x.mesure === 'temps') return nombre(s.duree_s);
    var r = nombre(s.reps);
    if (r === null || r < 1) return null;
    if (x.mesure === 'reps') return r;
    if (x.mesure !== 'charge_reps' || nombre(s.charge_kg) === null || x.porte === null || x.porte === undefined) return null;
    var v = Modele().valeurDeSerie(nombre(s.charge_kg), r, x.porte);
    return v > 0 ? v : null;
  }
  function meilleure(x, series) {
    var m = null;
    series.forEach(function (s) {
      var v = valeur(x, s);
      if (v !== null && (m === null || v > m.v + EPS || (Math.abs(v - m.v) <= EPS && s.jour < m.s.jour))) m = { v: v, s: s };
    });
    return m;
  }
  // La fourchette de reps d'une série ; au-delà de la dernière, une de plus.
  function zoneDe(s) { var k = Moteur().zoneDesReps(s.reps); return k < 0 && nombre(s.reps) > 2 ? Moteur().ZONES.length : k; }
  // Les séries aussi lourdes que `reps` : sa fourchette, ou plus lourd. « Ta série lourde a monté » ne se lit pas sur 10 reps. Sans `reps`, toutes.
  function lourdes(series, reps) { var k = reps ? zoneDe({ reps: reps }) : Infinity; return liste(series).filter(function (s) { return zoneDe(s) <= k; }); }
  function parZone(series) {
    var z = {};
    series.forEach(function (s) { var k = zoneDe(s); if (!z[k]) z[k] = []; z[k].push(s); });
    return z;
  }
  // Les fourchettes encore faites dans les deux dernières semaines de `series`.
  function fourchettesVives(series) {
    var fin = semainesDe(series).slice(-SEMAINES_ENCORE_FAITES);
    return parZone(series.filter(function (s) { return fin.indexOf(lundiDe(s.jour)) >= 0; }));
  }
  // `{ etat: 'avance' | 'egal' | 'moins', avant, apres }` ou `null` (pas comparable : jamais « à plat » sans preuve).
  function comparer(x, avant, apres) {
    var a = meilleure(x, avant), b = meilleure(x, apres);
    if (!a || !b) return null;
    if (x.mesure === 'charge_reps') {
      // Même charge, plus de reps au-delà de ce que l'estimation sait lire (20).
      var plusDeReps = apres.filter(function (s) { return nombre(s.charge_kg) === nombre(a.s.charge_kg) && nombre(s.reps) > nombre(a.s.reps); })[0];
      if (plusDeReps) return { etat: 'avance', avant: a.s, apres: plusDeReps };
      // Un jour lourd et un jour léger ne se comparent pas entre eux : chaque fourchette contre elle-même. Deux fourchettes voisines (9 reps, puis 8) se comparent.
      if (Math.abs(zoneDe(a.s) - zoneDe(b.s)) <= 1 && b.v > a.v + EPS) return { etat: 'avance', avant: a.s, apres: b.s };
      var za = parZone(avant), zb = parZone(apres);
      var paires = Object.keys(za).filter(function (k) { return possede(zb, k); }).map(function (k) { return { p: meilleure(x, za[k]), q: meilleure(x, zb[k]) }; })
        .filter(function (c) { return c.p && c.q; }).sort(function (c, d) { return d.p.v - c.p.v; });
      var monte = paires.filter(function (c) { return c.q.v > c.p.v + EPS; })[0];
      if (monte) return { etat: 'avance', avant: monte.p.s, apres: monte.q.s };
      // Une fourchette quittée en route (15 reps, puis 8 plus lourd) ne prouve pas que ça n'avance pas : « à plat » se lit sur ce qui se travaille encore.
      var vives = fourchettesVives(apres), lue = paires.filter(function (c) { return possede(vives, zoneDe(c.q.s)); })[0];
      if (lue) { a = lue.p; b = lue.q; } else {
        // Sinon la fourchette voisine, si c'est aussi sa meilleure série de la période : la phrase dit « ta meilleure série ».
        var vive = meilleure(x, apres.filter(function (s) { return possede(vives, zoneDe(s)); }));
        if (!vive || vive.v < b.v - EPS || Math.abs(zoneDe(a.s) - zoneDe(vive.s)) > 1) return null;
        b = vive;
      }
    }
    if (b.v > a.v + EPS) return { etat: 'avance', avant: a.s, apres: b.s };
    return { etat: b.v < a.v - EPS ? 'moins' : 'egal', avant: a.s, apres: b.s };
  }
  function entre(series, de, a) { return series.filter(function (s) { return s.jour >= de && s.jour <= a; }); }
  function semainesDe(series) { return uniques(series.map(function (s) { return lundiDe(s.jour); })).sort(); }

  function lireExercice(x, bornes) {
    var toutes = liste(x.series), ici = entre(toutes, bornes.debut, bornes.fin), semaines = semainesDe(ici), avant = [], apres = ici;
    if (bornes.avant) avant = entre(toutes, bornes.avant.de, bornes.avant.a);
    if (!avant.length) {
      // Pas de 8 semaines d'avant : ses deux premières semaines contre la suite.
      if (semaines.length <= SEMAINES_DU_DEPART) return null;
      var coupe = plus(semaines[SEMAINES_DU_DEPART - 1], 6);
      avant = ici.filter(function (s) { return s.jour <= coupe; });
      apres = ici.filter(function (s) { return s.jour > coupe; });
    }
    var c = comparer(x, avant, apres);
    if (!c) return null;
    var depuis = avant.concat(apres).reduce(function (m, s) { var v = valeur(x, s); return v !== null && Math.abs(v - Math.max(valeur(x, c.avant), valeur(x, c.apres))) <= EPS && (m === null || s.jour < m) ? s.jour : m; }, null);
    // Ce qui a bougé depuis la fin du point compte aussi : on ne propose pas de changer un exercice reparti hier.
    var suite = toutes.filter(function (s) { return s.jour > bornes.fin; }), reparti = suite.length ? comparer(x, avant.concat(apres), suite) : null;
    return Object.assign(c, { slug: x.slug, semaines: semaines.length, depuis: depuis, reparti: !!reparti && reparti.etat === 'avance' });
  }

  // ── Le point ─────────────────────────────────────────────────────────────
  // `e` : `{ bornes, seche, propose, exercices: [{ slug, mesure, porte, series, essai, garde }], cartes }`. `propose` : ce que le but permet (`true`, `false`) ;
  // `essai` : un essai du coach est en cours sur lui ; `garde` : le coach n'y touche pas (barre, priorité, « Entretenir »).
  // Rend `{ fin, lus: [...], avancent, change, candidats: [{ slug, retour }], repondu, tard }`, ou `null` quand rien ne se compare.
  function relire(e) {
    var b = e && e.bornes;
    if (!b) return null;
    var lus = liste(e.exercices).map(function (x) {
      var l = lireExercice(x, b);
      return l ? Object.assign(l, { mesure: x.mesure, essai: x.essai === true, garde: x.garde === true, serieEnPlus: x.serieEnPlus === true }) : null;
    }).filter(Boolean);
    if (!lus.length) return null;
    // En sèche, tenir ses charges est le résultat visé.
    lus.forEach(function (l) { l.bon = l.etat === 'avance' || (e.seche === true && l.etat === 'egal'); });
    var etat = possede(e.cartes, CARTE) && e.cartes[CARTE] ? e.cartes[CARTE] : {}, reponses = reponsesDuPoint(e.cartes);
    var repondues = reponses.filter(function (r) { return r.fin >= b.debut; });
    // Un exercice gardé se tait aussi au point suivant.
    var gardes = {}, plancher = b.avant ? b.avant.de : b.debut;
    reponses.forEach(function (r) { if (r.r === 'garder' && r.fin >= plancher) gardes[r.slug] = true; });
    var change = etat.change && etat.change.fin < b.debut && etat.change.fin >= plus(plancher, -1) ? etat.change : null;
    var suivi = change ? lus.filter(function (l) { return l.slug === change.vers; })[0] || null : null;
    var candidats = e.seche === true || e.propose !== true || repondues.length ? [] : lus.filter(function (l) {
      return l.etat !== 'avance' && !l.reparti && !l.essai && !l.garde && !possede(gardes, l.slug) && l.semaines >= SEMAINES_FAITES_MIN;
    }).sort(function (x, y) { return x.depuis < y.depuis ? -1 : x.depuis > y.depuis ? 1 : x.slug < y.slug ? -1 : 1; })
      .map(function (l) { return { slug: l.slug, retour: change && !change.retour && l.slug === change.vers ? change.slug : null }; });
    // Le changement du dernier point qui n'a rien donné passe avant : le coach le dit et propose l'ancien.
    candidats.sort(function (x, y) { return (y.retour ? 1 : 0) - (x.retour ? 1 : 0); });
    return { fin: b.fin, seche: e.seche === true, lus: lus, avancent: lus.filter(function (l) { return l.bon; }).length, change: suivi, candidats: candidats,
             repondu: repondues.length > 0, tard: etat.tard === b.fin };
  }

  // Les réponses vivent avec celles des autres accessoires (`cartes_semaine.variation`, sous `point:<fin>`) : un exercice quitté ici n'est ramené par aucune autre carte.
  function reponsesDuPoint(cartes) {
    var v = cartes && cartes.variation, out = [];
    Object.keys(v && typeof v === 'object' ? v : {}).forEach(function (w) {
      if (w.indexOf(PREFIXE) !== 0) return;
      Object.keys(v[w] || {}).forEach(function (slug) { out.push({ fin: w.slice(PREFIXE.length), slug: slug, r: v[w][slug] }); });
    });
    return out;
  }
  // Les cartes après une réponse. `quoi` : `{ slug, r: 'garder' }` ou `{ slug, r: 'changer', vers, retour }` (un retour à l'ancien ne se défait pas au point suivant : jamais d'aller-retour).
  function avecReponse(cartes, fin, quoi) {
    var toutes = Object.assign({}, cartes), variation = Object.assign({}, toutes.variation), cle = PREFIXE + fin;
    variation[cle] = Object.assign({}, variation[cle]);
    variation[cle][quoi.slug] = quoi.r;
    toutes.variation = variation;
    if (quoi.r === 'changer') toutes[CARTE] = Object.assign({}, toutes[CARTE], { change: { slug: quoi.slug, vers: quoi.vers, fin: fin, retour: quoi.retour === true } });
    return toutes;
  }

  // CE QUE L'APPAREIL A MONTRÉ : `{ fin, jours: [jours où la carte s'est montrée], ligne: premier jour de la ligne, ouvert }`. La carte tient 3 jours, la ligne 7.
  function vuDe(vu, fin) { return vu && vu.fin === fin ? vu : { fin: fin, jours: [], ligne: null, ouvert: false }; }
  function carteAMontrer(point, vu, jour) {
    return !!point && !!point.proposition && !point.tard && encoreSurLAccueil(vu, point.fin, jour);
  }
  // Trois jours d'affichage, celui-ci compris s'il est déjà compté.
  function encoreSurLAccueil(vu, fin, jour) {
    var j = liste(vuDe(vu, fin).jours);
    return j.indexOf(jour) >= 0 || j.length < JOURS_SUR_L_ACCUEIL;
  }
  function ligneAMontrer(point, vu, jour) {
    if (!point) return false;
    if (point.proposition) return true;
    var v = vuDe(vu, point.fin);
    return !v.ouvert && (!v.ligne || jour < plus(v.ligne, JOURS_DE_LA_LIGNE));
  }

  // ── Les mots ─────────────────────────────────────────────────────────────
  function compte(p) {
    var n = p.avancent, t = p.lus.length, M = Modele();
    if (n === 0) return t === 1 ? 'Ton exercice n’avance pas encore' : 'Tes ' + t + ' exercices n’avancent pas encore';
    return n + ' ' + M.pluriel(n, 'exercice') + ' sur ' + t + ' ' + (p.seche ? M.pluriel(n, 'tient ou avance', 'tiennent ou avancent') : M.pluriel(n, 'avance', 'avancent'));
  }
  function faitDeLaCarte(p, nom) { return SEMAINES + ' semaines avec tes séances\u00a0: ' + minuscule(compte(p)) + '. ' + nom + ', pas encore. On change cet exercice\u00a0?'; }
  function minuscule(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function ligne(p) { return p.proposition ? 'Le coach te propose de changer un exercice' : 'Le point\u00a0: ' + minuscule(compte(p)); }
  function aide(p) { return compte(p) + '. ' + (p.proposition ? 'Le coach te propose un seul changement.' : p.repondu || p.avancent < p.lus.length ? 'On continue.' : 'Rien à changer\u00a0: on continue.'); }
  function serieEnMots(mesure, s) {
    var M = Modele();
    if (mesure === 'temps') return M.formatDuree(s.duree_s);
    if (mesure === 'reps') return s.reps + ' ' + M.uniteReps(s.reps);
    return M.chargeFois(s.charge_kg, s.reps);
  }
  // « 60 kg × 9 → 70 kg × 9 », ou une seule série quand rien n'a changé.
  function valeurDite(l) {
    var a = serieEnMots(l.mesure, l.avant), b = serieEnMots(l.mesure, l.apres);
    return a === b ? b : a + ' \u2192 ' + b;
  }
  // Pourquoi celui-là : un fait, jamais une cause.
  function raison(l, retour) {
    var a = serieEnMots(l.mesure, l.avant), b = serieEnMots(l.mesure, l.apres);
    var fait = l.etat === 'egal' && a === b ? b + ' depuis ' + SEMAINES + ' semaines' : 'Ta meilleure série\u00a0: ' + b + ', contre ' + a + ' avant';
    return fait + (l.serieEnPlus ? ', même avec une série en plus' : '') + '. ' + (retour ? 'Pas encore mieux depuis le changement\u00a0: le coach te propose de revenir à l’ancien.' : 'Même muscle, autre geste.') + ' La charge sera à retrouver.';
  }

  var api = {
    CARTE: CARTE, PREFIXE: PREFIXE, SEMAINES: SEMAINES, JOURS_SUR_L_ACCUEIL: JOURS_SUR_L_ACCUEIL, JOURS_DE_LA_LIGNE: JOURS_DE_LA_LIGNE,
    dernier: dernier, manquent: manquent, comparer: comparer, lourdes: lourdes, relire: relire, reponsesDuPoint: reponsesDuPoint, avecReponse: avecReponse, vuDe: vuDe, carteAMontrer: carteAMontrer, encoreSurLAccueil: encoreSurLAccueil, ligneAMontrer: ligneAMontrer,
    compte: compte, faitDeLaCarte: faitDeLaCarte, ligne: ligne, aide: aide, valeurDite: valeurDite, raison: raison
  };
  racine.THPoint = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
