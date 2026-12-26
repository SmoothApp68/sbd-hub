// Le repos sur l'écran verrouillé (23/12/2026) : ce que la page dit à l'enveloppe Android, et rien d'autre.
//
// L'enveloppe (android/, `Repos.java`) montre un compte à rebours tenu par Android, qui sonne écran éteint. Hors d'elle (navigateur, iPhone),
// rien ne part et le minuteur de la page fait tout. DEUX CHEMINS, UN SEUL À LA FOIS :
//  · LA CONVERSATION DIRECTE (enveloppe 6, 24/12/2026), celle de la montre : seule l'autorisation d'Android compte. La page dit
//    `{ repos: poser, debut, fin, muet, texte, valeur, nom }` (les mots de `motsDuReposNatif` ; avant l'enveloppe 7, seuls `fin`, `muet` et `texte` sont lus), `retirer`, `{ repos: serie, titre, texte }`, `sans-serie`, `etat`, `{ repos: demander, regler }` ; l'app répond
//    TOUJOURS `{ repos: { raison, fin, demandable, geste?, question? } }`. Sans réponse, elle n'entend plus : la page passe à l'autre chemin.
//  · LA NOTIFICATION DU SITE (enveloppes 2 à 5, ou conversation absente) : elle demande EN PLUS l'autorisation que Chrome garde pour le site.
//
// LE CONTRAT DE LA NOTIFICATION : étiquette « repos » (« repos-muet », sans son), heure de fin dans `timestamp`, deux actions dans l'ordre −15 s, +15 s,
// la série qui vient en titre (« Repos » s'il n'y en a pas), la phrase entière en texte.
// UNE SEULE SONNERIE : page visible, c'est elle qui sonne et la notification se retire juste avant ; page cachée, c'est Android.
// LA SÉRIE À FAIRE (enveloppe 4) : étiquette « serie », titre et texte écrits par la page. Elle part quand la page se cache, se retire à son
// retour ; Android la montre seulement quand aucun repos ne court (`Repos.java`) : une seule carte à la fois. Elle ne sonne jamais.
(function (racine) {
  'use strict';
  var ENVELOPPE_MIN = 2;          // la première enveloppe qui sait tenir le repos (`LauncherActivity.ENVELOPPE`)
  var CLE_ENVELOPPE = 'th-v2-enveloppe';
  var MARGE_MS = 2000;            // page visible : la notification se retire avant l'échéance, la page sonne
  var ENVELOPPE_SERIE = 4;        // la première qui sait montrer la série à faire
  var ENVELOPPE_DIRECTE = 6;      // la première qui prend le repos par la conversation directe
  var REPONSE_MS = 3000;          // au-delà, l'app n'entend plus (Android l'a fermée)
  var QUESTION = 'intent://repos#Intent;scheme=trainbase;package=app.trainbase;end';   // `PermissionRepos.java`
  // Pourquoi le repos ne se voit pas : `raison` de l'app, ou « site » (Chrome refuse, et l'app n'a que ce chemin).
  var POURQUOI = {
    interdit: 'Android bloque les notifications de TrainBase\u00a0: ton repos ne s’affiche pas sur l’écran verrouillé.',
    categorie: 'La catégorie « Repos en cours » est coupée dans Android\u00a0: ton repos ne s’affiche pas sur l’écran verrouillé.',
    absente: 'Ton téléphone a retiré la carte de ton repos\u00a0: il ne s’affiche pas sur l’écran verrouillé.',
    service: 'Ton téléphone limite TrainBase en arrière-plan\u00a0: la fin du repos peut ne pas sonner écran éteint.',
    fermee: 'Ton téléphone a coupé la partie Android de TrainBase\u00a0: ton repos ne s’affiche pas sur l’écran verrouillé. Ferme TrainBase et rouvre-la.',
    site: 'Chrome bloque les notifications de TrainBase\u00a0: ton repos ne s’affiche pas sur l’écran verrouillé. Autorise-les dans les réglages du téléphone, puis ferme TrainBase et rouvre-la.'
  };
  var ETIQUETTE = 'repos', ETIQUETTE_MUETTE = 'repos-muet', ETIQUETTE_SERIE = 'serie';

  // La version de l'enveloppe, annoncée une fois dans l'adresse d'ouverture puis retenue pour la session (un rechargement la garde).
  function enveloppe(recherche, memoire) {
    var m = /[?&]enveloppe=(\d{1,3})(?:&|$)/.exec(String(recherche || ''));
    try {
      if (m && memoire) memoire.setItem(CLE_ENVELOPPE, m[1]);
      return Number(m ? m[1] : (memoire && memoire.getItem(CLE_ENVELOPPE)) || 0);
    } catch (e) { return m ? Number(m[1]) : 0; }
  }

  // Ce que la notification doit être À CET INSTANT : `{ fin, muet }`, ou `null` (aucune).
  function voulu(chrono, muet, visible, maintenant) {
    if (!chrono || !(chrono.cible > 0)) return null;
    var fin = chrono.depuis + chrono.cible * 1000;
    if (fin - maintenant <= (visible ? MARGE_MS : 0)) return null;
    return { debut: chrono.depuis, fin: fin, muet: !!muet };
  }
  function cle(v) { return v ? v.fin + (v.muet ? 'm' : '') : ''; }

  function options(v, texte, pas) {
    return {
      tag: v.muet ? ETIQUETTE_MUETTE : ETIQUETTE, timestamp: v.fin, body: texte || '', silent: true,
      actions: [{ action: 'moins', title: '−' + pas + ' s' }, { action: 'plus', title: '+' + pas + ' s' }]
    };
  }

  // `env` : { version, Notification, serviceWorker, fenetre, minuteur(f, ms), arreter(id), ouvrir(adresse), surEtat(), surGeste(geste, fin) }.
  // `surEtat` : le chemin ou la raison a changé, l'état du repos est à redire. Un seul objet par page ; les envois se suivent (jamais un retrait qui double une pose).
  function creer(env) {
    // `mots` : ceux de la carte, gardé tant que la séance ne change pas (`relire`) ; il fait partie de ce qui est posé.
    // `INCONNU` : l'app tient peut-être encore une carte, la page ne le sait pas ; ce qui suit se redit toujours, un retrait compris.
    var INCONNU = '?', posee = '', serie = '', mots = null, file = Promise.resolve();
    var port = null, app = null, attente = null, demande = false, perdue = false;   // la conversation directe ; `app` : ce qu'elle a dit en dernier
    var ouverture = env.version >= ENVELOPPE_DIRECTE && !!env.fenetre;   // l'app va parler : pendant ce temps, rien ne se conclut
    var gere = function () { return env.version >= ENVELOPPE_MIN && !!env.Notification && !!env.serviceWorker; };
    var site = function () { return gere() && env.Notification.permission === 'granted'; };
    var permis = function () { return port ? !(app && app.raison === 'interdit') : site(); };
    function envoyer(ordre, plus) {
      port.postMessage(JSON.stringify(Object.assign({ repos: ordre }, plus)));
      if (attente === null) attente = env.minuteur(function () { attente = null; port = app = null; perdue = true; posee = serie = ''; env.surEtat(); }, REPONSE_MS);
    }
    function prendre(p) {
      port = p; app = null; perdue = ouverture = false; posee = serie = INCONNU;
      // Une notification du site partie juste avant peut encore arriver, et son retrait arrêter le repos direct : une fois retirée, tout se redit.
      if (site()) enSuite(function () { return retirerLes([ETIQUETTE, ETIQUETTE_MUETTE, ETIQUETTE_SERIE]).then(function () { if (port === p) { posee = serie = INCONNU; env.surEtat(); } }); });
    }
    function recevoir(p, texte) {
      var m, avant;
      try { m = JSON.parse(texte).repos; } catch (e) { return; }
      if (!m || typeof m !== 'object' || (port && port !== p)) return;
      if (!port) prendre(p);   // une réponse tardive (page figée un moment) : l'app entend toujours
      avant = app;
      if (attente !== null) { env.arreter(attente); attente = null; }
      app = { raison: POURQUOI[m.raison] ? m.raison : '', demandable: !!m.demandable };
      if (m.geste) { env.surGeste(m.geste, m.fin); return; }
      if (m.question && demande) { demande = false; env.ouvrir(QUESTION); }
      if (avant && avant.raison === app.raison) return;
      if (avant && avant.raison === 'interdit') posee = serie = '';   // autorisée à l'instant : le repos en cours part
      env.surEtat();
    }
    // L'app parle la première (la montre, `montre-native.js`) : son premier message apporte le fil. Rien n'est accepté d'une autre fenêtre.
    if (env.version >= ENVELOPPE_DIRECTE && env.fenetre) env.fenetre.addEventListener('message', function (e) {
      if (!e.ports || !e.ports[0] || e.source) return;
      var p = e.ports[0];
      prendre(p);
      p.addEventListener('message', function (x) { recevoir(p, x.data); });
      p.start();
      posee = serie = ''; envoyer('retirer'); envoyer('sans-serie');   // une page d'avant a pu mourir en laissant sa carte
    });
    if (ouverture) env.minuteur(function () { if (ouverture) { ouverture = false; env.surEtat(); } }, REPONSE_MS);
    function enSuite(f) { file = file.then(f).catch(function (e) { posee = ''; if (racine.console) racine.console.warn('Repos sur l’écran verrouillé :', e && e.message); }); return file; }
    function retirer(sauf) { return retirerLes([ETIQUETTE, ETIQUETTE_MUETTE].filter(function (t) { return t !== sauf; })); }
    function retirerLes(etiquettes) {
      return env.serviceWorker.ready.then(function (r) {
        return Promise.all(etiquettes.map(function (t) {
          return r.getNotifications({ tag: t }).then(function (l) { l.forEach(function (n) { n.close(); }); });
        }));
      });
    }
    return {
      gere: gere,
      // Page visible de nouveau : la personne revient peut-être des réglages d'Android.
      relireLEtat: function () { if (port) envoyer('etat'); },
      // La clé de `POURQUOI`, ou vide : rien à dire (tout va bien, pas dans l'app Android, ou la question n'a pas encore été posée).
      pourquoi: function () {
        if (port) return !app || (app.raison === 'interdit' && app.demandable) ? '' : app.raison;
        if (ouverture) return '';
        if (perdue && !site()) return 'fermee';
        return gere() && env.Notification.permission === 'denied' ? 'site' : '';
      },
      reglable: function () { return !!port; },
      // « Régler », sur un toucher : la question d'Android, ou ses réglages.
      regler: function () { if (port) { demande = true; envoyer('demander', { regler: true }); } },
      // Dans le geste qui lance un repos : la question d'Android, tant qu'elle n'a pas eu de réponse. Un refus est définitif et ne se redemande pas.
      demander: function () {
        if (port) {
          if (app && app.raison === 'interdit' && app.demandable) { demande = true; envoyer('demander'); }
          return Promise.resolve(false);
        }
        if (!gere() || env.Notification.permission !== 'default') return Promise.resolve(false);
        try { return Promise.resolve(env.Notification.requestPermission()).then(function (p) { return p === 'granted'; }, function () { return false; }); }
        catch (e) { return Promise.resolve(false); }
      },
      // Appelée à chaque rendu du minuteur : n'envoie que ce qui change. `lireLesMots` rend `{ texte, valeur, nom }` : la phrase entière, puis la
      // série et l'exercice (vide quand il ne change pas) à part ; relue après `relire`.
      suivre: function (chrono, muet, visible, lireLesMots, pas, maintenant) {
        if (!permis()) return;
        var v = voulu(chrono, muet, visible, maintenant);
        if (!v) mots = null; else if (mots === null) mots = lireLesMots();
        var k = v ? cle(v) + mots.texte : '';
        if (k === posee) return;
        // Page cachée, repos fini : c'est Android qui sonne ; la page ne retire l'alerte qu'à son retour.
        if (!v && !visible) return;
        posee = k;
        if (port) { if (v) envoyer('poser', Object.assign({}, v, mots)); else envoyer('retirer'); return; }
        if (!v) { enSuite(function () { return retirer(null); }); return; }
        var o = options(v, mots.texte, pas), titre = mots.valeur || 'Repos';   // l'enveloppe 7 lit la série dans le titre ; avant, il est ignoré
        enSuite(function () { return env.serviceWorker.ready.then(function (r) { return r.showNotification(titre, o); }).then(function () { return retirer(o.tag); }); });
      },
      // La série à faire, `{ titre, texte }` ou `null`. `lire` n'est appelée que page cachée.
      suivreSerie: function (visible, lire) {
        if (env.version < ENVELOPPE_SERIE || !permis()) return;
        var s = visible ? null : lire(), k = s ? s.titre + '\n' + s.texte : '';
        if (k === serie) return;
        serie = k;
        if (port) { if (s) envoyer('serie', { titre: s.titre, texte: s.texte }); else envoyer('sans-serie'); return; }
        enSuite(function () {
          if (!s) return retirerLes([ETIQUETTE_SERIE]);
          return env.serviceWorker.ready.then(function (r) { return r.showNotification(s.titre, { tag: ETIQUETTE_SERIE, body: s.texte, silent: true }); });
        });
      },
      // La séance a changé (charge corrigée, série ajoutée, exercice remplacé) : la carte se redit au prochain rendu, si ses mots changent.
      relire: function () { mots = null; },
      // Rien de cette page n'est sur l'écran verrouillé : l'app s'ouvre (la page d'avant a pu mourir en laissant sa carte), ou change de compte.
      toutRetirer: function () {
        posee = serie = ''; mots = null;
        if (port) { envoyer('retirer'); envoyer('sans-serie'); }
        if (site()) enSuite(function () { return retirerLes([ETIQUETTE, ETIQUETTE_MUETTE, ETIQUETTE_SERIE]); });
      },
      // Un geste fait SUR la notification : Android a déjà la nouvelle heure, la page ne la renvoie pas. Il la tient encore, même page visible et
      // fin proche : c'est `suivre` qui la retire, sinon les deux sonneraient.
      dejaDit: function (chrono, muet, maintenant) { var v = voulu(chrono, muet, false, maintenant); posee = v ? cle(v) + (mots ? mots.texte : '') : ''; },
      // À l'échéance, lue AVANT `suivre` : le repos est encore confié à Android (page cachée, ou figée puis rouverte après la fin), donc il
      // sonne ou a déjà sonné. Page visible, la notification s'est retirée `MARGE_MS` plus tôt : c'est la page qui sonne.
      androidSonne: function () { return permis() && posee !== ''; }
    };
  }

  var api = { ENVELOPPE_MIN: ENVELOPPE_MIN, ENVELOPPE_DIRECTE: ENVELOPPE_DIRECTE, REPONSE_MS: REPONSE_MS, QUESTION: QUESTION, POURQUOI: POURQUOI, ENVELOPPE_SERIE: ENVELOPPE_SERIE, ETIQUETTE_SERIE: ETIQUETTE_SERIE, CLE_ENVELOPPE: CLE_ENVELOPPE, ETIQUETTE: ETIQUETTE, ETIQUETTE_MUETTE: ETIQUETTE_MUETTE, MARGE_MS: MARGE_MS,
    enveloppe: enveloppe, voulu: voulu, options: options, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THReposNatif = api;
})(typeof window !== 'undefined' ? window : globalThis);
