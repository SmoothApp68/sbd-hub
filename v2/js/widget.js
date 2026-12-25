// v2/js/widget.js — le widget d'écran d'accueil (17/12/2026, ECRAN-PROFIL delta « widget d'accueil »).
//
// Module PUR : aucun DOM, aucun réseau, aucun stockage, aucune horloge (l'instant, le hasard et le calcul d'empreinte
// sont PASSÉS). Il fait trois choses :
//   1. le LIEN SECRET : un jeton de 32 octets tirés au hasard, jamais stocké (la base ne garde que son SHA-256 en
//      hexadécimal, `widget_apercu.jeton_hash`) ; un lien perdu se remplace, l'ancien ne marche plus ;
//   2. l'APERÇU de la prochaine séance, ÉCRIT PAR L'APP à partir du plan de `planDeSeance` (un seul coach : ni la base ni
//      le pont ne calculent quoi que ce soit) — des faits, dits par les formateurs de `THModele` (la Voix : « 130 kg × 5 »,
//      jamais un reproche, jamais le compte des absences) ;
//   3. « l'aperçu est-il trop vieux ? » (6 h), pour le réécrire à l'ouverture de l'app.
//
// RIEN EN DUR : ce qui s'écrit pour un exercice suit sa MESURE (`plan.exercices[i].mesure`) — une charge et des reps pour
// une barre, des reps pour les pompes, seulement le nombre de séries pour un gainage ou une sortie (le coach ne suit pas
// ces mesures : aucun chiffre inventé). Les jours se nomment par `THModele.JOURS_DEPUIS_LUNDI`.
//
// Forme du payload (≤ 8000 caractères, CHECK de la base) :
//   { routine, nbExercices, premier: { nom, slug, equipement, dit, seriesDites, charge_kg, reps, series } | null,
//     exercices: [{ nom, resume }], semaine: { faits: ['AAAA-MM-JJ'], prevus: ['lundi', …] },
//     suite: [{ le: 'AAAA-MM-JJ', routine, nbExercices, premier, exercices }] }   // les jours où la séance change, facultatif

(function (racine) {
  'use strict';

  function M() { return racine.THModele; }

  // La base refuse un payload de plus de 8000 caractères (`widget_apercu_payload_check`) : on se garde une marge.
  var LIMITE = 7800;
  // L'aperçu se réécrit à l'ouverture de l'app s'il a plus de 6 h (décision d'Aurélien, 17/12/2026).
  var AGE_MAX_MS = 6 * 3600 * 1000;
  // Le jeton : 32 octets, soit 43 caractères en base64url ; la fonction `widget_lire` en exige au moins 32.
  var OCTETS = 32;

  // ── Le lien secret ───────────────────────────────────────────────────────

  function base64url(octets) {
    var s = '';
    for (var i = 0; i < octets.length; i++) s += String.fromCharCode(octets[i]);
    return racine.btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // `cryptoWeb` : `window.crypto` (ou `crypto.webcrypto` aux tests). Jamais `Math.random`.
  function jetonAleatoire(cryptoWeb) {
    var octets = new Uint8Array(OCTETS);
    cryptoWeb.getRandomValues(octets);
    return base64url(octets);
  }

  // SHA-256 en hexadécimal minuscule du jeton en UTF-8 : EXACTEMENT `encode(sha256(convert_to(p_jeton, 'UTF8')), 'hex')`.
  async function empreinte(jeton, subtle) {
    var octets = new TextEncoder().encode(String(jeton));
    var condense = new Uint8Array(await subtle.digest('SHA-256', octets));
    var hex = '';
    for (var i = 0; i < condense.length; i++) hex += (condense[i] < 16 ? '0' : '') + condense[i].toString(16);
    return hex;
  }

  // Le lien que le widget appelle : le pont (`functions/api/widget.js`) sur la même origine que l'app.
  function lien(origine, jeton) {
    return String(origine || '').replace(/\/+$/, '') + '/api/widget?j=' + encodeURIComponent(jeton);
  }

  // L'app Android reçoit le jeton par une adresse que SEUL son paquet peut ouvrir (`package=`), jamais un schéma libre.
  var ENVELOPPE = 3;   // la première enveloppe qui porte le widget (android/…/LauncherActivity.java)
  function versAndroid(jeton) {
    return 'intent://widget?j=' + encodeURIComponent(jeton) + '#Intent;scheme=trainbase;package=app.trainbase;end';
  }

  // ── L'âge de l'aperçu ────────────────────────────────────────────────────

  // `maj` : `widget_apercu.maj` (ISO) ; `maintenant` : un Date. Sans date lisible, l'aperçu est à réécrire.
  function estPerime(maj, maintenant) {
    var t = Date.parse(maj);
    if (!isFinite(t)) return true;
    return maintenant.getTime() - t > AGE_MAX_MS;
  }

  // ── L'aperçu ─────────────────────────────────────────────────────────────

  function nombreOuNul(v) { return M().nombreFini(v); }   // la lecture stricte, UNE fois (`Modele.nombreFini`)

  // Les lignes d'un exercice du plan qui sont des séries de travail à faire (travail et reculs), SANS celles que la semaine
  // allégée retire à l'ouverture (`Plan.lignesARetirer`, passé en `retirees` : `[{ iExo, iSerie }]`).
  function lignesDeTravail(x, retirees) {
    return (x.lignes || []).filter(function (l) {
      if (!l || (l.type !== 'travail' && l.type !== 'recul')) return false;
      return !(retirees || []).some(function (r) { return r.iExo === x.iExo && r.iSerie === l.iSerie; });
    });
  }

  // La grandeur que le coach SUIT pour cet exercice : charge et reps, reps seules, ou rien (temps, distance, portée).
  function sorteDeMesure(mesure) {
    if (mesure === 'charge_reps') return 'charge_reps';
    if (mesure === 'reps') return 'reps';
    return null;
  }

  // « 130 kg × 5 · 3 séries » · « 12 reps · 3 séries » · « 3 séries ». Le formateur de série est celui du journal
  // (`THModele.formatMesure`) : jamais un « kg » écrit ici. Une charge inconnue du coach (le cran à trouver) ne se dit pas.
  function resumeDe(x, travail) {
    if (!travail.length) return null;
    var series = travail.length + ' ' + M().pluriel(travail.length, 'série'), visee = viseeDe(x, travail);
    return visee ? visee + ' \u00b7 ' + series : series;
  }
  // Ce que la première série de travail vise, seul (« 130 kg × 5 », « 12 reps ») ; `null` : le coach n'en dit rien.
  function viseeDe(x, travail) {
    var sorte = sorteDeMesure(x.mesure), l = travail[0] || {};
    var reps = nombreOuNul(l.vise), kg = nombreOuNul(l.charge);
    if (!sorte || reps === null) return null;
    return M().formatMesure(sorte === 'charge_reps' && kg !== null ? { charge_kg: kg, reps: reps } : { reps: reps }, x.slug);
  }
  // « Copier la séance » (24/12/2026) lit la même visée, à sa place sur sa ligne.
  function viseeDeLExercice(x) { return viseeDe(x, lignesDeTravail(x, [])); }

  function exerciceDePremier(x, travail) {
    var l = travail[0] || {};
    var sorte = sorteDeMesure(x.mesure);
    var charge = sorte === 'charge_reps' ? nombreOuNul(l.charge) : null, reps = sorte ? nombreOuNul(l.vise) : null;
    return {
      nom: x.nom,
      slug: x.slug, equipement: x.equipement || null,   // l'image, ou l'objet qui la remplace
      dit: charge !== null && reps !== null ? M().formatMesure({ charge_kg: charge, reps: reps }, x.slug) : null,
      seriesDites: travail.length + ' ' + M().pluriel(travail.length, 'série'),
      charge_kg: charge,
      reps: reps,
      series: travail.length
    };
  }

  // `entrees` : { routine: { nom }, plan: le plan de la séance d'aperçu (`Plan.planDeSeance`), retirees: `Plan.lignesARetirer(plan)`,
  //   nomDe(slug) → le nom affiché, equipementDe(slug) → le matériel du catalogue, semaine: { faits: ['AAAA-MM-JJ'], prevus: [1..7] } }.
  // Sans routine à proposer, l'aperçu ne porte que la semaine : le widget n'invente aucune séance.
  function apercu(entrees) {
    var e = entrees || {};
    var semaine = {
      faits: (e.semaine && e.semaine.faits || []).slice(),
      prevus: (e.semaine && e.semaine.prevus || []).map(function (j) { return M().JOURS_DEPUIS_LUNDI[Number(j) - 1]; })
        .filter(function (j) { return typeof j === 'string'; })
    };
    return ajuster(Object.assign(seance(e), { semaine: semaine }), []);
  }

  // La base refuse plus de 8000 caractères : les listes se raccourcissent par la fin (les jours qui viennent d'abord), jamais le reste.
  function ajuster(sortie, suite) {
    if (suite && suite.length) sortie.suite = suite;
    var trop = function () { return JSON.stringify(sortie).length > LIMITE; };
    while (trop()) {
      var listes = (sortie.suite || []).slice().reverse().concat([sortie])
        .filter(function (s) { return s.exercices && s.exercices.length > 1; });
      if (!listes.length) break;
      listes[0].exercices.pop();
    }
    return sortie;
  }

  function seance(e) {
    if (!e.routine || !e.plan) return {};
    var vus = [];
    (e.plan.exercices || []).forEach(function (x) {
      if (!x) return;
      var travail = lignesDeTravail(x, e.retirees);
      if (!travail.length) return;
      vus.push({ nom: e.nomDe ? e.nomDe(x.slug) : x.slug, x: x, travail: travail });
    });
    return {
      routine: e.routine.nom || null,
      nbExercices: vus.length,
      premier: vus.length ? exerciceDePremier(Object.assign({}, vus[0].x, { nom: vus[0].nom, equipement: e.equipementDe ? e.equipementDe(vus[0].x.slug) : null }), vus[0].travail) : null,
      exercices: vus.map(function (v) { return { nom: v.nom, resume: resumeDe(v.x, v.travail) }; })
    };
  }

  racine.THWidget = {
    viseeDeLExercice: viseeDeLExercice,
    jetonAleatoire: jetonAleatoire, empreinte: empreinte, lien: lien, versAndroid: versAndroid, estPerime: estPerime,
    apercu: apercu, seance: seance, ajuster: ajuster, ENVELOPPE: ENVELOPPE,
    AGE_MAX_MS: AGE_MAX_MS, LIMITE: LIMITE, OCTETS: OCTETS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THWidget;
})(typeof window !== 'undefined' ? window : globalThis);
