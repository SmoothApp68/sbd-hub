// v2/js/annee-film.js — « TON ANNÉE » EN UN SEUL FILM (24/12/2026, specs/deltas/2026-12-24-film-de-l-annee.md) : les faits du film, et l'hôte qui le joue.
//
// Chargé À LA DEMANDE par `annee.js`, jamais dans la coquille du service worker. Deux choses, et rien d'autre :
//   · `faits(vue)` (pur) : ce que le film affiche, tiré des écrans déjà assemblés par `Annee.ecrans3D` ; aucun second calcul. `null` quand le film n'a pas
//     (encore) la scène qu'il faut : l'app joue alors le bilan 3D d'avant (`bilan3d.js`), qui reste le SECOURS de toutes les années ;
//   · `ouvrir(hote, opts)` : UN document (`iframe.srcdoc`, comme les écrans de `bilan3d.js` : scripts et feuille externes, la CSP l'exige) qui dessine tout
//     (/annee/*.js). Il parle par `postMessage` : film → app `present`, `pret`, `repli` (trop lent, sans 3D, un fichier manque), `fichier`, `suite`, `fermer` ;
//     app → film `faits`, `envoye`, `arret`. AUCUNE attente sans issue : sans nouvelles à temps, c'est le repli.
(function (racine) {
  'use strict';
  var ATTENTE_DOCUMENT = 10000, ATTENTE_PRET = 45000;
  function M() { return racine.THModele || require('./modele.js'); }
  function A() { return racine.THAnnee || require('./annee.js'); }

  // ── les faits ──────────────────────────────────────────────────────────────────────────────────────────────────────
  // Un disque du film vaut toujours un poids rond : le plus petit de 1, 2, 5, 10… qui tient en DISQUES_MAX disques (un téléphone n'en dessine pas plus).
  var DISQUES_MAX = 3000, PLAQUES_MAX = 28;   // au-delà, les chiffres gravés sur la pile ne se lisent plus
  // Les objets que le film sait construire en disques (/annee/avion.js, /annee/locomotive.js) : les clés de `Bilans.ECHELLE`.
  var OBJETS = ['avion', 'locomotive'];
  function kgParDisque(kg) {
    for (var dix = 10; ; dix *= 10) for (var i = 0; i < 3; i++) { var u = [1, 2, 5][i] * dix; if (Math.round(kg / u) <= DISQUES_MAX) return u; }
  }
  function poidsDit(kg) { return kg === 1000 ? 'une tonne' : kg > 1000 ? kg / 1000 + ' tonnes' : M().kgTexte(kg); }
  function poidsGrave(kg) { return kg === 1000 ? '1 TONNE' : poidsDit(kg).toUpperCase(); }
  // Le type que les médailles portent le plus, son surnom et sa phrase : la règle et la table de Progression (`Modele.typeQuiDomine`, `DITS_DES_TYPES`).
  function typeDeTete(r) {
    var d = M().typeQuiDomine(r), mots = d && M().DITS_DES_TYPES[d.cle];
    return d ? { n: r.types[0].n, quoi: d.fait, titre: mots.titre, dit: mots.phrase } : null;
  }
  function faits(vue) {
    if (!M().specialiteDe(vue.objectif).filmDeLAnnee) return null;
    var e = A().ecrans3D(vue), b = vue.bilan, par = {};
    if (e.sousPlancher || !e.ouverture) return null;
    e.contenu.forEach(function (x) { par[x.cle] = x.donnees; });
    var t = par.tonnes, z = par.muscle, a = par.avance, m = par.medailles, c = par.charge, sa = c && c.salle;
    if (!t || OBJETS.indexOf(t.objet.cle) < 0 || !z || z.zones.length < 2 || !m) return null;
    if (!a || !(a.kind === 'barre' && a.disques.length || a.kind === 'machine' && a.pas > 0 && a.nb > 1 && a.nb <= PLAQUES_MAX)) return null;
    if (!c || c.variante !== 'barre' || !sa || !sa.disques || !sa.disques.length) return null;
    var kg = b.tete.kg, u = kgParDisque(kg), o = t.objet, d = Math.round(o.masse * 1000 / u), an = e.ouverture.donnees.an, jour = e.ouverture.donnees.pastille;
    return {
      an: an, sexe: vue.sexe === 'femme' ? 'femme' : 'homme', phrase: e.ouverture.donnees.phrase, qui: e.ouverture.donnees.pseudo,
      au: jour ? jour.replace(/^Au/, 'au').replace(new RegExp('\\s' + an + '$'), '') : '',
      disques: Math.round(kg / u), par: u / 1000, tete: { nom: 'Tes tonnes', dit: 'Tu as soulevé', valeur: Math.floor(kg / 1000), unite: 't', texte: M().tonnesTexte(kg), long: 'tonnes', note: t.note },
      disque: 'Un disque = ' + poidsDit(u), gravure: poidsGrave(u),
      objet: { genre: o.cle, n: o.n, disques: d, texte: t.phrase, note: o.legende + ', soit ' + M().nombreGroupe(d) + ' disques' },
      zones: z.zones.map(function (x) { return [x.cle, x.libelle, x.pct]; }), cardio: b.cardio ? 'Et ' + M().dureeEnMinutes(b.cardio) + ' de cardio.' : '',
      avance: Object.assign({ titre: M().majuscule(a.exo.toLowerCase()), de: a.a, a: a.b, reps: a.repsTxt, gain: a.pill, dates: a.dates },
        a.kind === 'machine' ? { genre: 'pile', pas: a.pas, plaques: a.nb } : { genre: 'barre', barre: a.barre, disques: a.disques }),
      medailles: { total: m.total, titre: 'Tes records de toujours', tete: typeDeTete(vue.repartition) },
      charge: { genre: 'barre', titre: c.titre, de: c.kg0, a: c.kg1, barre: sa.barre, disques: sa.disques, quand: c.quand, vie: c.vieVraie ? c.vie : '' }
    };
  }
  // Les écrans que le film n'a pas et que la personne a demandés (son contrat Winter Arc, « Ton corps ») : ils se jouent après lui.
  function suite(vue) { var e = A().ecrans3D(vue); return (e.winter ? [e.winter] : []).concat(e.corps); }

  // ── l'hôte ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  var SVG = { quitter: '<path d="M6 6l12 12M18 6 6 18"/>', son: '<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path id="ondes" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', partage: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v6.5h14V13"/>' };
  function rond(id, nom, dessin, classe) { return '<button type="button" class="rond' + (classe || '') + '" id="' + id + '" aria-label="' + nom + '"><svg viewBox="0 0 24 24">' + SVG[dessin] + '</svg></button>'; }
  function bouton(id, mot, classe, cache) { return '<button type="button" class="' + classe + '" id="' + id + '"' + (cache ? ' hidden' : '') + '>' + mot + '</button>'; }
  // Le document du film. Aucun mot de la personne n'entre dans ce texte : les faits passent par message, et se dessinent dans l'image.
  function documentDuFilm(f) {
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<link rel="stylesheet" href="/annee/film.css"></head><body><div id="cadre"><canvas id="c" role="img" aria-label="Ton année en 3D"></canvas><div id="zone"></div><p id="note" hidden></p><div id="barres" hidden></div>' +
      '<div class="voile" id="depart"><h1>Ton année ' + Number(f.an) + '</h1><p id="dit">Je prépare tes ' + M().nombreGroupe(f.disques) + ' disques.</p><div class="jauge" id="avance"><b class="trait"></b></div>' +
        bouton('go', 'Lancer avec le son', 'gros', true) + bouton('gomuet', 'Lancer sans le son', 'fin', true) + '</div>' +
      '<div class="voile" id="fin" hidden>' + bouton('suite', 'Voir la suite', 'gros', true) + '<div class="deux">' + bouton('fpart', 'Partager', 'gros') + bouton('revoir', 'Revoir', 'fin') + '</div><small id="mesure"></small></div>' +
      rond('quitter', 'Fermer', 'quitter', ' coin') + '<div class="coin" id="haut" hidden>' + rond('bson', 'Couper ou remettre le son', 'son') + rond('bpart', 'Partager', 'partage') + '</div>' +
      '<div class="voile" id="feuille" hidden><h1 id="ftitre">Partager</h1><p id="fdit"></p><div class="jauge" id="favance" hidden><b class="trait"></b></div>' +
        '<div id="choix"><div class="deux">' + bouton('pimage', 'Image', 'gros') + bouton('pclip', 'Vidéo de l’écran', 'gros') + '</div>' + bouton('pfilm', 'Tout le film en vidéo', 'fin') + '</div>' +
        bouton('envoyer', 'Envoyer', 'gros', true) + bouton('ferme', 'Fermer', 'fin') + '</div>' +
      '</div><script src="/annee/depart.js"><\/script></body></html>';
  }
  // `opts` : { faits, reglages: { essai, suite }, envoyer(blob, nom), surRepli(raison, cle), surSuite(), surFermer(ailleurs) }
  function ouvrir(hote, opts) {
    var doc = racine.document, f = doc.createElement('iframe'), fini = false, veille = null, envoi = null;
    f.className = 'film'; f.title = 'Ton année en 3D';
    function dire(genre, plus) { if (f.contentWindow) f.contentWindow.postMessage(Object.assign({ film: genre }, plus || {}), racine.location.origin); }
    function attendre(ms, quoi) { clearTimeout(veille); veille = setTimeout(function () { finir(function () { opts.surRepli('sans nouvelles : ' + quoi, null); }); }, ms); }
    function finir(suivant) {
      if (fini) return;
      fini = true; clearTimeout(veille); racine.removeEventListener('message', recevoir);
      f.removeAttribute('srcdoc'); f.src = 'about:blank'; f.remove();   // le contexte 3D part avec son document
      suivant();
    }
    function fermer(ailleurs) { finir(function () { hote.hidden = true; delete hote.dataset.ecran; opts.surFermer(ailleurs === true); }); }
    function recevoir(e) {
      var m = e.data;
      if (e.source !== f.contentWindow || !m || !m.film) return;
      if (m.film === 'present') { while (f.nextSibling) hote.removeChild(f.nextSibling); attendre(ATTENTE_PRET, 'les scènes'); dire('faits', { faits: opts.faits, reglages: opts.reglages }); }
      else if (m.film === 'pret') { clearTimeout(veille); hote.dataset.film = JSON.stringify({ ms: m.ms, echelle: m.echelle, leger: m.leger }); f.contentWindow.focus(); }
      else if (m.film === 'repli') finir(function () { opts.surRepli(m.raison, m.cle || null); });
      else if (m.film === 'suite') finir(opts.surSuite);
      else if (m.film === 'fermer') fermer();
      else if (m.film === 'fichier' && m.data instanceof racine.Blob) {
        // la feuille de partage s'ouvre dans le toucher ; refusée, le même fichier repart au toucher suivant (`envoyer`)
        var partir = envoi || function () { return opts.envoyer(m.data, m.nom); };
        envoi = null;
        partir().then(function (r) { envoi = r && r.issue === 'a_envoyer' ? r.envoyer : null; dire('envoye', { issue: r && r.issue }); }, function () { dire('envoye', { issue: 'rien' }); });
      }
    }
    racine.addEventListener('message', recevoir);
    attendre(ATTENTE_DOCUMENT, 'le document');
    f.setAttribute('srcdoc', documentDuFilm(opts.faits));
    hote.insertBefore(f, hote.firstChild); hote.hidden = false;   // SOUS l'attente de l'app et son « × », qui ne partent qu'une fois le film capable de se fermer lui-même (`present`)
    hote.dataset.ecran = 'film';
    return { fermer: fermer };
  }

  var api = { faits: faits, suite: suite, ouvrir: ouvrir, documentDuFilm: documentDuFilm, kgParDisque: kgParDisque, OBJETS: OBJETS, DISQUES_MAX: DISQUES_MAX };
  racine.THAnneeFilm = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
