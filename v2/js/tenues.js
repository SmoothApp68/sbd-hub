// LES TENUES DE FORCE (26/12/2026, v2-atelier/specs/deltas/2026-12-26-la-planche.md) : le gainage et ses versions, comptés en secondes.
//
// Module PUR : ce que le coach demande aujourd'hui, quand il propose une version plus dure, et les mots. Le plan l'appelle (`Plan`), l'app lui donne des faits.
// Une tenue de force n'est PAS une figure (front lever, L-sit) : aucune tenue max, aucune part du max. On vise le seuil de l'échelle sur chaque série ; tenu
// deux séances de suite, la même tenue en plus dur se propose. Le seuil (30 s, au catalogue), le départ (10 s) et le pas (5 s) sont des CONVENTIONS de coachs :
// aucune étude ne dit qu'une planche plus longue vaut moins qu'une planche plus dure.
(function (racine) {
  'use strict';

  function Modele() { return racine.THModele; }
  function Moteur() { return racine.THMoteur; }

  var DEPART_S = 10;        // une version jamais faite, et le plancher d'un essai : en dessous, la version d'avant travaille mieux
  var PAS_S = 5;            // la visée monte d'au plus un pas au-dessus de la moyenne tenue
  var COUPURE_J = 28;       // après une coupure, une séance d'avant ne compte plus pour « deux de suite »
  var SERIES_ESSAI = 2;
  var REPERE = ' C’est un repère de coachs, pas une règle prouvée.';
  var VOIR = 'Voir comment faire';
  // Ce que chaque version change, en mots : le nom court du bouton, la phrase de la carte, le repère dessiné sur l'image, et les aides sous la fiche.
  var VERSIONS = {
    gainage_coudes_en_avant: {
      court: 'Coudes en Avant', change: 'Même gainage, coudes avancés sous ton nez\u00a0: bien plus dur.', repere: { texte: 'coudes sous le nez', x: 20 },   // x : la place du coude sur l'image, en % de sa largeur
      moins: 'Avance les coudes de moitié.',
      aides: [{ titre: 'Trop dur\u00a0?', texte: 'Avance les coudes de moitié.' },
              { titre: 'Bien fait\u00a0?', texte: 'Filme-toi de côté\u00a0: dès que le bas du dos se creuse, la série est finie.' }]
    }
  };

  function nombre(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function cite(quoi) { return { nature: 'fait_passe', objet: { quoi: quoi } }; }
  function regle() { return { nature: 'regle', objet: { regle: 'constante' } }; }
  function secondes(v, c) { return Modele().secondes(v, c); }
  function version(slug) { return Object.prototype.hasOwnProperty.call(VERSIONS, slug) ? VERSIONS[slug] : null; }
  function jours(a, b) {
    var x = Date.parse(Moteur().jourCivil(a) + 'T00:00:00Z'), y = Date.parse(Moteur().jourCivil(b) + 'T00:00:00Z');
    return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 86400000);
  }

  // Chaque série au seuil. Pour ouvrir la suite, il en faut deux au moins : le nombre prévu AUJOURD'HUI ne juge pas une séance passée (« + Série » effaçait ce qui était tenu).
  function auSeuil(durees, seuil) { return durees.length > 0 && durees.every(function (d) { return d >= seuil; }); }
  function tenue(durees, seuil) { return durees.length >= SERIES_ESSAI && auSeuil(durees, seuil); }

  // La version plus dure se propose-t-elle D'OFFICE à cette personne ? 65 ans et plus : jamais. Débutant, but Forme : seulement vers le gainage normal (depuis le
  // premier rang). « Pas d'office » ne cache rien : la page de l'exercice montre l'échelle entière.
  function plusDurDOffice(e) {
    return !!e && e.plus65 !== true && (e.premierRang === true || e.protegee !== true);
  }

  // CE QUE LE COACH DEMANDE. `e` : `{ passees: [{ debut, durees }] (la plus récente en dernier), aujourdHui, n (séries de travail du jour), seuil, routine (la
  // durée de la routine), repart (la version d'en dessous a déjà été faite, ou un essai), ouvre (une version plus dure reste à proposer), reglage, cote }`.
  // Rend `{ vises, premiere, tenue, acquise, coupure, toutes, monte, n, seuil, dernieres }`, ou `null` sans série ou sans seuil.
  function duJour(e) {
    var x = e || {}, n = nombre(x.n), seuil = nombre(x.seuil);
    if (!(n > 0) || !(seuil > 0)) return null;
    var passees = (Array.isArray(x.passees) ? x.passees : []).filter(function (p) { return p && p.durees && p.durees.length; });
    var b = passees[passees.length - 1] || null, a = passees[passees.length - 2] || null, vises = [], i;
    // `ouvre` : la carte demande deux séries à remplacer ; à une seule série, elle ne viendrait jamais, et la ligne ne la promet pas. `toutes` : les séances qui la portent ont fait `n` séries.
    var base = { n: n, seuil: seuil, premiere: !b, tenue: false, acquise: false, coupure: false, toutes: false, dernieres: b ? b.durees.slice() : [], franc: x.reglage === 'franc',
      ouvre: x.ouvre === true && n >= SERIES_ESSAI, cote: x.cote === true };
    if (!b) {
      var depart = x.repart !== true && nombre(x.routine) > 0 ? x.routine : DEPART_S;
      for (i = 0; i < n; i++) vises.push(depart);
      return Object.assign(base, { vises: vises });
    }
    var fraiche = function (p, jour) { var j = jours(p.debut, jour); return j !== null && j <= COUPURE_J; };
    base.coupure = !fraiche(b, x.aujourdHui);
    base.tenue = !base.coupure && auSeuil(b.durees, seuil);
    base.acquise = base.tenue && tenue(b.durees, seuil) && (base.franc || (!!a && tenue(a.durees, seuil) && fraiche(a, b.debut)));
    base.toutes = b.durees.length === n && (base.franc || !!a && a.durees.length === n);
    var moyenne = b.durees.reduce(function (s, d) { return s + d; }, 0) / b.durees.length, courte = Math.min.apply(null, b.durees);
    // après une coupure, on repart de la plus courte, au pas du dessous, jamais au-dessus du seuil ; sinon le premier pas au-dessus de la moyenne
    var vise = Math.min(seuil, base.coupure ? Math.max(DEPART_S, Math.floor(courte / PAS_S) * PAS_S) : (Math.floor(moyenne / PAS_S) + 1) * PAS_S);
    base.monte = !base.coupure && vise > moyenne;
    for (i = 0; i < n; i++) vises.push(base.tenue ? b.durees[Math.min(i, b.durees.length - 1)] : vise);
    return Object.assign(base, { vises: vises });
  }

  // ── Les mots ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  function surTesSeries(n) { return n > 1 ? 'sur tes ' + Modele().nombre(n, undefined, cite('series')) + ' séries' : 'sur ta série'; }
  // « 30 s par série » · « 45 s ou plus » quand tout était tenu la dernière fois.
  function titre(d) { return secondes(d.vises[0], cite('tenue_visee')) + (d.tenue ? ' ou plus' : ' par série'); }
  // La ligne grise, ou `null`. La carte, quand elle est là, le dit déjà : le plan ne pose alors pas la ligne.
  function dit(d) {
    if (d.premiere) return 'Première fois ici. Tiens plus longtemps si ' + (d.cote ? 'tes hanches restent hautes.' : 'ton dos reste plat.');
    if (d.ouvre && !d.acquise) return Modele().nombre(d.n, undefined, cite('series')) + ' × ' + secondes(d.seuil, regle()) + (d.franc ? '' : ', deux séances de suite') + '\u00a0: je te propose plus dur.';
    return null;
  }
  function pourquoi(d) {
    var limite = 'Au-delà de ' + secondes(d.seuil, regle()) + ', les coachs préfèrent une version plus dure à une tenue plus longue.' + REPERE;
    if (d.premiere) return 'Une tenue courte et bien droite d’abord. Je partirai ensuite de ce que tu auras tenu.';
    var avant = 'La dernière fois' + '\u00a0: ' + Modele().enumerer(d.dernieres.map(function (v) { return secondes(v, cite('tenue_derniere')); })) + '. ';
    if (d.tenue) return avant + 'Tu refais au moins pareil. ' + limite;
    if (d.coupure) return avant + 'Je repars de ta tenue la plus courte, ' + secondes(d.seuil, regle()) + ' au plus. ' + limite;
    if (!d.monte) return avant + 'Je vise ' + secondes(d.seuil, regle()) + ' sur chaque série. ' + limite;
    return avant + 'Je vise un peu plus que ta moyenne, ' + secondes(d.seuil, regle()) + ' au plus. ' + limite;
  }

  // ── La carte « plus dur » ─────────────────────────────────────────────────────────────────────────────────────────────────
  // `e` : `{ jour (duJour), marche, nomCible, nomDepart, reponse, cibleFaiteLe, aujourdHui, restantes, dejaLa }`. Une réponse, quelle qu'elle soit, la ferme.
  function carteDecidee(e) {
    var x = e || {}, d = x.jour, m = x.marche;
    if (!d || !d.acquise || !d.ouvre || !m || !m.proposable || !(m.cible || []).length || x.reponse || x.dejaLa === true) return null;
    if (!(x.restantes >= Moteur().SERIES_ESSAI_MIN) || Moteur().marcheFaiteIlYAPeu(x.cibleFaiteLe, x.aujourdHui)) return null;
    return { cible: m.cible[0], nom: x.nomCible || m.cible[0], nomDepart: x.nomDepart, n: d.n, toutes: d.toutes, seuil: d.seuil, franc: d.franc };
  }
  function carteTitre(c) {
    return secondes(c.seuil, regle()) + ' ' + (c.toutes ? surTesSeries(c.n) : 'sur toutes tes séries') + (c.franc ? ' à ta dernière séance.' : ', deux séances de suite.');
  }
  function carteDetail(c) {
    var v = version(c.cible);
    return (v ? v.change : 'La suivante\u00a0: ' + c.nom + '.') + ' Tu tiendras moins longtemps, c’est normal.';
  }
  function boutons(c) {
    var v = version(c.cible);
    return { oui: 'Essayer ' + (v ? v.court : c.nom), non: 'Rester au ' + c.nomDepart, voir: VOIR, repere: v ? v.repere : null };
  }

  // ── L'essai, à la place des séries restantes ──────────────────────────────────────────────────────────────────────────────
  function dureesDe(series) {
    return (series || []).filter(function (s) { return !!s && Modele().estTravail(s) && !Modele().estHorsCalcul(s); }).map(function (s) { return nombre(s.duree_s); });
  }
  // La première tenue sous le départ : la version d'avant travaille mieux aujourd'hui. Une fois.
  function repli(e) {
    var d = e.repondu ? [] : dureesDe(e.series);
    return d.length && d[0] !== null && d[0] > 0 && d[0] < DEPART_S ? { duree: d[0] } : null;
  }
  // La fin : au moins deux tenues au départ ou plus (`Moteur.versionGardable`, en secondes).
  function fin(e) {
    var d = dureesDe(e.faites);
    if (e.enBloc === true) return null;
    return d.filter(function (v) { return v !== null && v >= DEPART_S; }).length >= SERIES_ESSAI ? { durees: d } : null;
  }
  function phraseEssai(e) {
    var f = nombre(e.faites);
    return e.nomDepart + ' remplacé pour aujourd’hui.' + (f === 1 ? ' Ta série déjà faite reste notée.' : f > 1 ? ' Tes ' + Modele().nombre(f) + ' séries déjà faites restent notées.' : '');
  }
  // Une tenue courte ne remet rien toute seule : d'abord la même version en moins dur, quand elle existe ; revenir est un geste.
  function phraseRepli(e) { var v = version(e.slug); return secondes(e.duree) + ', c’est court.' + (v && v.moins ? ' ' + v.moins : ''); }
  function revenir(nomDepart) { return 'Revenir au ' + nomDepart; }
  function dureesDites(durees) { return Modele().enumerer((durees || []).map(function (v) { return secondes(v); })); }
  // Le retour vers la version d'avant : la première tenue sous le départ (`null` sans tenue).
  function premiereTropCourte(series) {
    var v = dureesDe(series)[0];
    return v === undefined || v === null ? null : v > 0 && v < DEPART_S;
  }

  // Les aides sous les étapes de la fiche (`[{ titre, texte }]`), jamais dans la liste numérotée.
  function aides(slug) { var v = version(slug); return v && v.aides ? v.aides.slice() : []; }

  var api = {
    DEPART_S: DEPART_S, PAS_S: PAS_S, COUPURE_J: COUPURE_J,
    duJour: duJour, plusDurDOffice: plusDurDOffice, titre: titre, dit: dit, pourquoi: pourquoi,
    carteDecidee: carteDecidee, carteTitre: carteTitre, carteDetail: carteDetail, boutons: boutons,
    repli: repli, fin: fin, phraseEssai: phraseEssai, phraseRepli: phraseRepli, revenir: revenir, dureesDites: dureesDites, premiereTropCourte: premiereTropCourte, aides: aides
  };
  racine.THTenues = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
