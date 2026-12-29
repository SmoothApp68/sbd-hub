// v2/js/ouverture.js — CE QU'ON VOIT PENDANT QUE L'APP SE CHARGE (29/12/2026, deltas/2026-12-29-premiere-ouverture.md).
//
// Avant : un fond noir et la barre d'onglets, sans un mot, le temps de recevoir les 90 scripts. Ce fichier et les cinq qu'il lit passent en tête de la
// page (juste après `secours.js`) : ils s'exécutent dès qu'ils sont là, sans attendre les autres.
//   · un visiteur sans compte : la vraie page d'arrivée (`arrivee.js`), tout de suite. L'app la reprend telle quelle, sans la redessiner ;
//   · tous les autres (compte connu, invitation, code attendu, app installée) : « L'app se charge. », et une barre qui suit les scripts reçus.
// La barre d'onglets, elle, naît cachée dans index.html : seul `montrer` (app.js) la rend, avec un écran prêt.
//
// Aucune décision nouvelle : `Arrivee.souvre` reste la règle. Au moindre doute (un code, une invitation), l'attente ; l'app tranche ensuite.
(function (racine) {
  'use strict';

  var doc = racine.document;
  var TITRE = 'L’app se charge.';
  var PREMIERE = 'La première fois seulement.';
  var LONG = 'Ça prend du temps, mais ça avance.';
  var SUITE = 'L’app se charge, la suite s’ouvre toute seule.';

  // Rien avant : l'écran d'attente ne clignote pas quand l'app est presque là. Plus tard encore si le téléphone a déjà l'app (elle s'ouvre sans réseau).
  var AVANT_L_ATTENTE_MS = 600, DEJA_LA_MS = 2000;
  var LONG_MS = 8000, AVANCE_MS = 10000;   // la phrase longue : seulement si un script est arrivé depuis peu
  var BARRE_MS = 3000;                     // un bouton touché : la barre au bout de ce temps
  var IMMOBILE_MS = 30000;                 // plus rien n'arrive : l'écran « Réessayer »
  var VEILLE_MS = 2000;                    // un trou plus long entre deux battements : le téléphone dormait, ce n'est pas de l'attente
  // Le poids des quatre gros scripts, en « script moyen » : sans lui, la barre serait pleine alors qu'il reste la moitié à recevoir.
  var POIDS = { 'app.js': 37, 'moteur.js': 25, 'plan.js': 20, 'rendu.js': 20 };
  var CLE_INVITATION = 'th-v2-invitation-en-attente';   // celle d'app.js

  function poidsDe(adresse) { return POIDS[String(adresse).split('?')[0].split('/').pop()] || 1; }
  function part(tous, recus) {
    var total = 0, la = 0;
    tous.forEach(function (a) { var p = poidsDe(a); total += p; if (recus[a]) la += p; });
    return total ? la / total : 0;
  }

  // 'arrivee' : sûr, un visiteur. 'attente' : tout le reste.
  function premierEcran() {
    var R = racine.THRouteur, A = racine.THArrivee, C = racine.THConfig;
    try {
      if (racine.THAuth.sessionPersistee() || racine.localStorage.getItem(racine.THAuth.CLE_CODE_ATTENTE) || racine.localStorage.getItem(CLE_INVITATION)) return 'attente';
    } catch (e) { return 'attente'; }
    var vue = R.analyser(racine.location.pathname).vue;
    if (vue === R.INVITATION) return 'attente';
    return A.souvre(vue, { active: C.PAGE_D_ARRIVEE, installee: A.installee(), creer: C.INSCRIPTION_OUVERTE }) ? 'arrivee' : 'attente';
  }

  var fini = false, ecran = null, battement = null, debut = 0, avance = 0, dernier = 0, dernierePart = -1, touche = null, tropLong = false;
  var $ = function (id) { return doc.getElementById(id); };

  function partRecue() {
    var recus = {};
    racine.performance.getEntriesByType('resource').forEach(function (r) { recus[r.name] = true; });
    return part(Array.prototype.map.call(doc.scripts, function (s) { return s.src; }).filter(Boolean), recus);
  }
  function remplir(barre, p) { barre.style.width = Math.max(4, Math.round(100 * p)) + '%'; }

  // ── L'écran d'attente ──
  function attendre(titre, phrase) {
    $('ouverture-titre').textContent = titre;
    $('ouverture-phrase').textContent = phrase || '\u00a0';
    $('ouverture').hidden = false;
  }

  // ── Un bouton de la page d'arrivée touché avant que l'app soit prête : il répond, et le dernier touché s'ouvrira. ──
  function relacher() {
    if (!touche) return;
    touche.bouton.textContent = touche.texte;
    touche.bouton.removeAttribute('aria-busy');
    if (touche.bas) { touche.barre.remove(); touche.bas.textContent = touche.dessous; }
  }
  function toucher(e) {
    if (fini) return;
    relacher();
    var b = e.currentTarget;
    touche = { bouton: b, texte: b.textContent, quand: Date.now() };
    b.textContent = 'Un instant…';
    b.setAttribute('aria-busy', 'true');
  }
  function barreSousLeBouton() {
    var bas = $('arrivee').querySelector('.arr-sous');
    if (!bas || touche.bas) return;
    touche.bas = bas; touche.dessous = bas.textContent;
    touche.barre = doc.createElement('div');
    touche.barre.className = 'piste pl-barre ouv-barre';
    touche.barre.appendChild(doc.createElement('i'));
    bas.parentNode.insertBefore(touche.barre, bas);
    bas.textContent = SUITE;
  }

  function battre() {
    if (fini || doc.documentElement.classList.contains('en-secours')) return arreter();
    var t = Date.now(), p = partRecue(), trou = t - dernier;
    dernier = t;
    if (trou > VEILLE_MS) { debut += trou; avance += trou; if (touche) touche.quand += trou; }
    if (p > dernierePart) { dernierePart = p; avance = t; }
    var attend = ecran === 'attente' || !!touche;
    if (attend && p < 1 && t - Math.max(avance, touche ? touche.quand : 0) > IMMOBILE_MS && racine.THSecours) {
      arreter();
      tropLong = true;
      racine.THSecours.montrer('rien reçu depuis ' + IMMOBILE_MS / 1000 + ' s');
      return;
    }
    if (ecran === 'attente') {
      var deja = !!(racine.navigator.serviceWorker && racine.navigator.serviceWorker.controller);
      if ($('ouverture').hidden && t - debut >= (deja ? DEJA_LA_MS : AVANT_L_ATTENTE_MS)) attendre(TITRE, deja ? '' : PREMIERE);
      if (t - debut >= LONG_MS && t - avance < AVANCE_MS && p < 1) $('ouverture-phrase').textContent = LONG;
      remplir($('ouverture-barre'), p);
    } else if (touche) {
      if (t - touche.quand >= BARRE_MS) barreSousLeBouton();
      if (touche.barre) remplir(touche.barre.firstChild, p);
    }
  }
  function arreter() { racine.clearInterval(battement); }

  function ouvrir() {
    debut = racine.performance.timeOrigin || Date.now();
    avance = dernier = Date.now();
    ecran = premierEcran();
    if (ecran === 'arrivee') {
      racine.THArrivee.rendre($('arrivee'), racine.THArrivee.vue(!!racine.THConfig.INSCRIPTION_OUVERTE, null), { surConnexion: toucher, surListe: toucher, surCreer: toucher });
      $('entree').hidden = true;
      $('arrivee').hidden = false;
      $('vue-connexion').hidden = false;
    }
    battement = racine.setInterval(battre, 200);
    battre();
  }

  // Appelée par `montrer` (app.js), la seule porte : l'app a un écran prêt. Rejouable.
  function finir() {
    var o = $('ouverture');
    if (o) o.hidden = true;
    if (fini) return;
    fini = true;
    arreter();
    relacher();
    if (tropLong) racine.THSecours.retirer();   // l'app est arrivée quand même ; un fichier vraiment absent, lui, garde son écran
  }
  // La page d'arrivée est branchée sur l'app : le bouton touché en avance fait ce qu'il promettait.
  function rejouer() {
    var b = touche && touche.bouton;
    touche = null;
    if (b && b.isConnected) b.click();
  }
  // L'app lit l'invitation : le même écran, seul le texte change.
  function lire(mot) { attendre(mot.titre, mot.texte); remplir($('ouverture-barre'), 1); }

  racine.THOuverture = { finir: finir, rejouer: rejouer, lire: lire, premierEcran: premierEcran, part: part, POIDS: POIDS, CLE_INVITATION: CLE_INVITATION };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THOuverture;
  // Un des fichiers lus ici manque : `secours.js` l'a déjà dit, rien à ajouter.
  if (doc && $('ouverture') && racine.THArrivee && racine.THAuth && racine.THClient && racine.THConfig && racine.THRouteur) ouvrir();
})(typeof self !== 'undefined' ? self : globalThis);
