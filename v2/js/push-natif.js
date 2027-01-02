// Les notifications reçues DIRECTEMENT par l'app Android, sans Chrome (1er janvier 2027, enveloppe 8, `Notifs.java`).
//
// Une notification web passe par Chrome : un téléphone qui endort Chrome la perd. Ici Google joint l'app, et l'affiche lui-même.
// Même visage que le navigateur pour `push.js`, qui prend l'un ou l'autre : `app.js` ne sait pas lequel. Celui-ci n'est `la()` que si l'enveloppe a
// ouvert la conversation (celle de la montre et du repos) ET dit que le téléphone le permet (services de Google présents). Sinon, le navigateur.
//
// LE CONTRAT. La page dit `{ notifs: etat | demander | inscrire | confirmer | oublier | essayer, id, pour?, jeton?, texte?, adresse? }` ; l'enveloppe répond
// `{ notifs: { id, possible, permise, demandable, inscrit, jeton, pour, change, question?, essai?, erreur? } }`, et parle aussi d'elle-même (`id` 0).
// `{ notifs: { ouvrir } }` : une notification touchée, l'app déjà ouverte. `question` : Android doit demander ; c'est la page qui ouvre, dans le geste.
// `pour` : le compte qui a allumé. `change` : Google a donné un autre jeton que celui que la base connaît (`confirmer` le note).
// L'ADRESSE rangée en base est `android:` + le jeton : `functions/api/push.js` y lit le chemin à prendre.
(function (racine) {
  'use strict';
  var ENVELOPPE_MIN = 8;
  var PREFIXE = 'android:';
  var OUVERTURE_MS = 6000;      // au-delà, l'app n'a pas parlé : le navigateur, comme avant
  var REPONSE_MS = 20000;       // un jeton se demande à Google : le réseau peut être lent
  var QUESTION_MS = 120000;     // la personne lit la question d'Android
  var QUESTION = 'intent://repos#Intent;scheme=trainbase;package=app.trainbase;end';   // `PermissionRepos.java`, la même question que le repos

  // APP RENDUE PAR ANDROID (`loin`) : il a coupé l'app en arrière-plan, puis redonne la page depuis les applis récentes, sans conversation. L'adresse est
  // retenue par la page (`env.retenir`, effacée avec le compte) : on ne dit pas « éteintes », et le navigateur n'en allume pas une seconde. Pareil quand
  // Chrome donne un fil mort (le téléphone passé du clair au sombre deux fois, puis la page rechargée) : ce qui compte est que l'app ait PARLÉ (`dit`).

  // `env` : { fenetre, version, minuteur(f, ms), arreter(id), ouvrir(adresse), surEtat(), surOuvrir(chemin), retenir(adresse | null), retenue(), installee() }.
  function creer(env) {
    var port = null, dit = null, dernier = 0, attentes = {}, guetteurs = [];
    var ouverture = env.version >= ENVELOPPE_MIN && !!env.fenetre;
    function la() { return !!(port && dit && dit.possible); }
    function conclure() { ouverture = false; guetteurs.splice(0).forEach(function (f) { f(la()); }); }
    function demander(ordre, plus, delai) {
      if (!port) return Promise.reject(new Error('natif_absent'));
      var id = ++dernier;
      return new Promise(function (ok, non) {
        attentes[id] = { ok: ok, reveil: env.minuteur(function () { delete attentes[id]; non(new Error('natif_muet')); }, delai || REPONSE_MS) };
        port.postMessage(JSON.stringify(Object.assign({ notifs: ordre, id: id }, plus)));
      });
    }
    function recevoir(texte) {
      var m;
      try { m = JSON.parse(texte).notifs; } catch (e) { return; }
      if (!m || typeof m !== 'object') return;
      if (typeof m.ouvrir === 'string') { env.surOuvrir(m.ouvrir); return; }
      dit = { possible: !!m.possible, permise: !!m.permise, demandable: !!m.demandable, inscrit: !!m.inscrit, jeton: m.jeton || '', pour: m.pour || '', change: !!m.change };
      if (m.question) { env.ouvrir(QUESTION); return; }
      if (dit.possible) env.retenir(adresse() && adresse().endpoint);
      var a = attentes[m.id];
      if (a) { delete attentes[m.id]; env.arreter(a.reveil); a.ok(m); }
      conclure();
      env.surEtat();
    }
    // L'app parle la première : ce premier message (le sien, celui du repos ou de la montre) apporte le fil. Rien n'est accepté d'une autre fenêtre.
    if (ouverture) {
      env.fenetre.addEventListener('message', function (e) {
        if (!e.ports || !e.ports[0] || e.source) return;
        port = e.ports[0];
        port.addEventListener('message', function (x) { recevoir(x.data); });
        port.start();
        recevoir(e.data);
      });
      env.minuteur(function () { if (ouverture) conclure(); }, OUVERTURE_MS);
    }
    function adresse() { return dit && dit.inscrit && dit.jeton ? { endpoint: PREFIXE + dit.jeton, p256dh: '', auth: '' } : null; }
    function loin() { return !ouverture && !dit && !!env.retenue() && env.installee(); }
    return {
      la: la,
      loin: loin,
      // L'app du Play Store n'est plus là : la page oublie son adresse, et le navigateur reprend la main.
      lacher: function () { env.retenir(null); env.surEtat(); },
      // Vrai, faux : l'app est là ou non, une fois qu'elle a eu le temps de parler.
      pret: function () { return ouverture ? new Promise(function (ok) { guetteurs.push(ok); }) : Promise.resolve(la()); },
      // Les mots du navigateur (`Notification.permission`), pour un seul lecteur de l'état (`push.js`).
      permission: function () { return dit.permise ? 'granted' : dit.demandable ? 'default' : 'denied'; },
      adresse: function () { return adresse() || (loin() ? { endpoint: env.retenue(), p256dh: '', auth: '' } : null); },
      pour: function () { return dit ? dit.pour : ''; },
      change: function () { return !!(dit && dit.change); },
      // Dans le geste : la question d'Android (ou ses réglages, si elle a déjà eu sa réponse), puis le jeton.
      inscrire: function (pour) {
        return demander('demander', null, QUESTION_MS).then(function (m) {
          if (!m.permise) throw new Error('autorisation_refusee');
          return demander('inscrire', { pour: pour });
        }).then(function (m) {
          if (m.erreur || !adresse()) throw new Error('abonnement_incomplet');
          return adresse();
        });
      },
      // L'adresse que la base vient de prendre, pas la dernière dite : Google a pu en donner une autre pendant l'envoi, elle reste alors à ranger.
      confirmer: function (endpoint) { return demander('confirmer', { jeton: endpoint.slice(PREFIXE.length) }); },
      oublier: function () { return demander('oublier'); },
      relire: function () { return port ? demander('etat').catch(function () {}) : Promise.resolve(); },
      essayer: function (texte, chemin) { return demander('essayer', { texte: texte, adresse: chemin }).then(function (m) { return m.essai === 'partie' ? 'partie' : 'bloquee'; }, function () { return 'echec'; }); }
    };
  }

  var api = { ENVELOPPE_MIN: ENVELOPPE_MIN, PREFIXE: PREFIXE, OUVERTURE_MS: OUVERTURE_MS, QUESTION: QUESTION, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THPushNatif = api;
})(typeof window !== 'undefined' ? window : globalThis);
