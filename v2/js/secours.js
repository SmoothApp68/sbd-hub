// v2/js/secours.js — l'écran de secours : « L'app n'a pas pu démarrer » + « Réessayer ».
//
// POURQUOI. Si un script de la coquille n'arrive pas (config.js, client.js… : un 503, une coupure, une page HTML
// servie à sa place par un portail captif), l'app ne démarrait pas et l'utilisateur voyait une PAGE VIDE, sans
// un mot, sans issue. Ce fichier est chargé EN PREMIER, ne dépend d'AUCUN autre module, et ne fait que deux choses :
// attraper un démarrage raté et le dire.
//
// (Et une page prise entre deux versions pendant qu'elle s'ouvre se recharge : `guetterLaVersion`.)
//
// Trois déclencheurs, un seul écran (`montrer`) :
//   1. un `<script>` de la page échoue à se charger (événement `error` capté en phase de capture) ;
//   2. à la fin du chargement, `THApp` n'existe pas : `app.js` est absent ou s'est arrêté avant d'avoir fini ;
//   3. `demarrer()` (app.js) lève : elle appelle `THSecours.montrer(erreur)`.
// Ce n'est PAS un gestionnaire d'erreurs général : une erreur qui survient app ouverte ne remplace jamais l'écran.
//
// « RÉESSAYER » RÉPARE (23/12/2026). Les fichiers de l'app gardés sur l'appareil peuvent être en cause (une version mélangée, un fichier abîmé) :
// recharger les relirait tels quels, sans fin. Le bouton vide donc le cache des FICHIERS de l'app (`trainhub-v2-…`), et lui seul, puis recharge
// depuis le réseau ; le service worker refait sa coquille derrière. JAMAIS la base de l'appareil (séance en cours, file d'envoi), ni la connexion,
// ni l'inscription aux notifications. Sans réseau, rien ne se vide : on recharge, comme avant.
//
// Aucune écriture en base, aucun calcul du coach. Les styles sont des classes de styles.css (la CSP interdit le
// style en ligne) ; si la feuille manque aussi, le texte reste lisible, juste nu.
(function (racine) {
  'use strict';

  var doc = racine.document;
  var TITRE = 'L’app n’a pas pu démarrer';
  var TEXTE = 'Un fichier n’est pas arrivé jusqu’à ton appareil. Tes séances enregistrées ne sont pas touchées.';

  var CACHE_DES_FICHIERS = /^trainhub-v2-/;
  var DELAI_RESEAU_MS = 5000;

  function reseauLa() {
    return new Promise(function (dire) {
      racine.setTimeout(function () { dire(false); }, DELAI_RESEAU_MS);
      // Un vrai script de l'app, pas la page d'un portail de wifi (200 aussi) ; hors de la coquille, donc jamais rendu par le cache.
      racine.fetch('/service-worker.js?reparer=' + Date.now(), { cache: 'no-store' }).then(function (r) {
        dire(!!r && r.ok && /javascript/.test(r.headers.get('content-type') || ''));
      }, function () { dire(false); });
    });
  }
  // Une nouvelle version est peut-être en train de s'installer : c'est elle, la réparation. On l'attend sans rien effacer (vider son cache
  // pendant qu'elle le remplit la ferait repartir de zéro). Rend `true` s'il y en avait une.
  var DELAI_INSTALLATION_MS = 25000;
  async function nouvelleVersion() {
    var sw = racine.navigator && racine.navigator.serviceWorker;
    var r = sw && sw.getRegistration ? await sw.getRegistration() : null;
    var n = r && (r.installing || r.waiting);
    if (!n) return false;
    return new Promise(function (dire) {
      var suivre = function () {
        if (n.state === 'activated') dire(true);
        if (n.state === 'redundant') dire(false);   // elle n'a pas pu : on répare soi-même
      };
      racine.setTimeout(function () { dire(true); }, DELAI_INSTALLATION_MS);
      n.addEventListener('statechange', suivre);
      suivre();
    });
  }
  // Rend toujours la main, et recharge toujours.
  async function reparer(recharger) {
    try {
      if (racine.caches && !(await nouvelleVersion()) && await reseauLa()) {
        var noms = (await racine.caches.keys()).filter(function (n) { return CACHE_DES_FICHIERS.test(n); });
        await Promise.all(noms.map(function (n) { return racine.caches.delete(n); }));
      }
    } catch (e) { /* un cache illisible : il reste le rechargement */ }
    recharger();
  }

  // LA MISE À JOUR PENDANT L'OUVERTURE (23/12/2026). Le service worker dit l'heure où une nouvelle version a pris la main. Si les scripts de
  // cette page n'étaient pas encore tous exécutés, ils peuvent venir de deux versions : on recharge une fois, avant tout geste. Le message n'est
  // envoyé qu'aux pages présentes au passage, donc jamais à la page rechargée : aucune boucle.
  function guetterLaVersion(sw, recharger) {
    var scriptsFinis = null;
    doc.addEventListener('DOMContentLoaded', function () { scriptsFinis = Date.now(); });
    sw.addEventListener('message', function (e) {
      var d = e && e.data;
      if (d && d.type === 'version' && (scriptsFinis === null || d.quand <= scriptsFinis)) recharger();
    });
  }

  function montrer(raison) {
    if (!doc || !doc.body) return false;
    if (raison && racine.console) racine.console.error('Démarrage raté :', raison);
    if (doc.getElementById('vue-secours')) return true;
    // Le journal d'erreurs de l'équipe : un démarrage raté n'y laissait aucune trace. Il part à la prochaine ouverture réussie.
    try { if (racine.THErreurs) racine.THErreurs.noter('js', { message: 'Démarrage raté : ' + ((raison && raison.message) || raison || '') }); } catch (e) { /* jamais un second échec */ }
    doc.documentElement.classList.add('en-secours');
    var s = doc.createElement('section');
    s.id = 'vue-secours';
    s.className = 'secours';
    s.setAttribute('role', 'alert');
    var h = doc.createElement('h1');
    h.textContent = TITRE;
    var p = doc.createElement('p');
    p.textContent = TEXTE;
    var b = doc.createElement('button');
    b.type = 'button';
    b.id = 'btn-secours-reessayer';
    b.textContent = 'Réessayer';
    b.addEventListener('click', function () { b.disabled = true; b.textContent = 'Un instant…'; reparer(function () { racine.location.reload(); }); });
    s.appendChild(h); s.appendChild(p); s.appendChild(b);
    doc.body.appendChild(s);
    return true;
  }

  // L'app est arrivée quand même, après l'attente trop longue (`ouverture.js`) : elle reprend l'écran.
  function retirer() {
    var s = doc && doc.getElementById('vue-secours');
    if (!s) return;
    s.remove();
    doc.documentElement.classList.remove('en-secours');
  }

  if (racine.addEventListener) {
    // Le chargement raté d'un script : l'événement ne remonte pas, seule la capture le voit.
    racine.addEventListener('error', function (e) {
      var c = e && e.target;
      // Seulement un script de l'app, au démarrage : le script du captcha (autre origine, ajouté plus tard) qui ne
      // vient pas a déjà son propre « Réessayer » et ne doit jamais couvrir l'app.
      if (c && c.tagName === 'SCRIPT' && !racine.THApp && racine.location &&
          String(c.src || '').indexOf(racine.location.origin + '/') === 0) montrer('script absent : ' + c.src);
    }, true);
    // Les scripts classiques de la page sont tous exécutés avant `load` : si `THApp` n'existe pas, `app.js` n'est
    // pas allé au bout. `load` peut avoir déjà eu lieu si ce fichier est chargé tard : on teste aussi `readyState`.
    var verifier = function () {
      if (!racine.THApp) montrer('app.js n’a pas fini de se charger');
    };
    if (doc && doc.readyState === 'complete') verifier();
    else {
      racine.addEventListener('load', verifier);
      var sw = racine.navigator && racine.navigator.serviceWorker;
      if (doc && sw && sw.addEventListener) guetterLaVersion(sw, function () { racine.location.reload(); });
    }
  }

  racine.THSecours = { montrer: montrer, retirer: retirer, reparer: reparer, TITRE: TITRE };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THSecours;
})(typeof self !== 'undefined' ? self : globalThis);
