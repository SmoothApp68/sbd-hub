// La montre tenue par l'app Android (23/12/2026) : la page demande, l'enveloppe (android/, `Montre.java`) cherche, relie, écoute écran éteint.
//
// Même visage que la montre du navigateur (`pouls.js`, `creer`) : `app.js` prend l'une ou l'autre sans le savoir. Celle-ci n'est `possible`
// que si l'enveloppe a ouvert la conversation (postMessage d'une Trusted Web Activity) et dit que le téléphone le permet (Android 12 et plus).
//
// LE CONTRAT. La page dit `{ montre: demarrer | choisir | lire | arreter | oublier, depuis, seance?, adresse? }`. L'enveloppe répond
// `{ montre: { possible, etat, raison, nom, connue, seance, liste: [{ adresse, nom }], points: [[seconde, bpm]] } }`.
// Avec `question` : Android doit d'abord demander quelque chose (permission, Bluetooth éteint). L'app n'a pas d'écran ouvert, elle n'a pas le
// droit d'ouvrir la question : c'est la page qui l'ouvre, et seulement juste après un toucher (`connecter`), jamais d'elle-même (`reprendre`).
// `depuis` : la dernière seconde que la page a RANGÉE. L'enveloppe garde tout ce qui suit : une page endormie ou tuée ne perd rien.
// Le pouls ne sort pas du téléphone : cette conversation est entre l'app et sa page.
(function (racine) {
  'use strict';
  var ENVELOPPE_MIN = 5;        // la première qui sait tenir une montre (`LauncherActivity.ENVELOPPE`)
  var LECTURE_MS = 5000;        // page visible : elle vient chercher les mesures à ce rythme
  var ADIEU_MS = 1500;          // fin de séance : les dernières mesures, sans faire attendre plus
  var QUESTION = 'intent://montre#Intent;scheme=trainbase;package=app.trainbase;end';   // `PermissionMontre.java`
  var ETATS = { eteint: 'eteint', recherche: 'connexion', direct: 'direct', coupe: 'coupe' };
  var RAISONS = {
    permission: 'Android n’autorise pas Trainbase à chercher ta montre. Tu peux l’autoriser dans les réglages du téléphone, « Appareils à proximité ».',
    bluetooth: 'Le Bluetooth du téléphone est éteint.'
  };

  // `env` : { fenetre, version, minuteur(f, ms), arreter(id), ouvrir(adresse), depuis(), surMesures([{ bpm, quand }]), surEtat() }
  function creer(env) {
    var port = null, dit = null, lecture = null, adieu = null, touche = false;
    function envoyer(ordre, plus) {
      if (port) port.postMessage(JSON.stringify(Object.assign({ montre: ordre, depuis: env.depuis() }, plus)));
    }
    function planifier() {
      if (lecture !== null) { env.arreter(lecture); lecture = null; }
      if (!dit || dit.etat === 'eteint') return;
      lecture = env.minuteur(function () { lecture = null; lire(); }, LECTURE_MS);
    }
    function lire() { if (env.fenetre.document.visibilityState !== 'hidden') envoyer('lire'); planifier(); }
    function recevoir(texte) {
      var m;
      try { m = JSON.parse(texte).montre; } catch (e) { return; }
      if (!m || !Object.prototype.hasOwnProperty.call(ETATS, m.etat)) return;
      var avant = JSON.stringify(dit);
      dit = { possible: !!m.possible, etat: m.etat, raison: m.raison || '', nom: m.nom || '', connue: !!m.connue, seance: m.seance || null, liste: m.liste || [] };
      if (m.points) env.surMesures(m.points.map(function (p) { return { quand: p[0] * 1000, bpm: p[1] }; }));
      if (m.points && adieu) adieu();
      if (touche && m.question) env.ouvrir(QUESTION);
      touche = false;
      if (JSON.stringify(dit) === avant) return;
      planifier();
      env.surEtat();
    }
    // L'enveloppe parle la première : le premier message apporte le fil par lequel on se répond. Rien n'est accepté d'une autre fenêtre.
    if (env.version >= ENVELOPPE_MIN) env.fenetre.addEventListener('message', function (e) {
      if (!e.ports || !e.ports[0] || e.source) return;
      port = e.ports[0];
      port.onmessage = function (x) { recevoir(x.data); };
      recevoir(e.data);
    });
    return {
      possible: function () { return !!(port && dit && dit.possible); },
      connue: function () { return !!(dit && dit.connue); },
      etat: function () { return dit ? ETATS[dit.etat] : 'eteint'; },
      seance: function () { return dit && dit.seance; },
      nom: function () { return dit ? dit.nom : ''; },
      raison: function () { return (dit && RAISONS[dit.raison]) || ''; },
      liste: function () { return dit ? dit.liste : []; },
      choisir: function (adresse) { envoyer('choisir', { adresse: adresse }); },
      connecter: function (seance) { touche = true; envoyer('demarrer', { seance: seance }); return Promise.resolve(''); },
      reprendre: function (seance) { touche = false; envoyer('demarrer', { seance: seance }); return Promise.resolve(''); },
      lire: function () { if (port) lire(); },
      // La fin : les mesures que la page n'a pas encore, puis la montre est lâchée.
      finir: function () {
        if (!port || !dit || dit.etat === 'eteint') return Promise.resolve();
        return new Promise(function (ok) {
          var id = env.minuteur(function () { adieu = null; ok(); }, ADIEU_MS);
          adieu = function () { env.arreter(id); adieu = null; ok(); };
          envoyer('arreter');
        });
      },
      arreter: function () { if (dit && dit.etat !== 'eteint') envoyer('arreter'); },
      oublier: function () { envoyer('oublier'); if (dit) dit.connue = false; }
    };
  }

  var api = { ENVELOPPE_MIN: ENVELOPPE_MIN, LECTURE_MS: LECTURE_MS, ADIEU_MS: ADIEU_MS, QUESTION: QUESTION, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THMontreNative = api;
})(typeof window !== 'undefined' ? window : globalThis);
