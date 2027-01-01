// v2/js/push.js — les notifications web du social (23/12/2026, fil « Choisir les fonctions Android à ajouter »).
//
// Module PUR : aucun réseau, aucun stockage. Le navigateur (`Notification`, le service worker, `PushManager`) est PASSÉ (`env`),
// comme l'horloge ailleurs ; l'app (`app.js`) câble, la base décide (`notifs_types` = types, défauts et phrases ; rien n'est
// écrit ici). Il fait trois choses :
//   1. dire l'ÉTAT d'un appareil : `non_supporte` · `refuse` (bloquées dans le téléphone) · `loin` (l'app Android ne répond pas d'ici) · `inactif` · `actif` ;
//   2. S'ABONNER (la clé publique du serveur, `THConfig.PUSH_VAPID_PUBLIQUE`) et rendre ce que la base garde : adresse + deux clés ;
//   3. dire les mots de l'état (la Voix : des faits, jamais un reproche, aucune promesse de ce que l'app ne fait pas).
// DANS L'APP ANDROID (1er janvier 2027), `env.natif` (`push-natif.js`) remplace le navigateur : Google joint l'app, Chrome n'y est plus. UN appareil = UN
// chemin : `accorder` y passe tout seul un appareil déjà allumé, puis retire l'ancien. L'app reste la même des deux côtés.
// VIDE (`PUSH_VAPID_PUBLIQUE` = '') : la fonction est fermée, aucune ligne n'apparaît.

(function (racine) {
  'use strict';

  // base64url (la clé VAPID publique) → octets, pour `applicationServerKey`.
  function cleEnOctets(b64) {
    var s = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = racine.atob(s), sortie = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) sortie[i] = bin.charCodeAt(i);
    return sortie;
  }

  // Ce que le navigateur sait faire. `env` : { Notification, serviceWorker (navigator.serviceWorker), PushManager }.
  function natif(env) { return env && env.natif && env.natif.la() ? env.natif : null; }
  function permission(env) { return natif(env) ? natif(env).permission() : env.Notification && env.Notification.permission; }
  function loin(env) { return !!(env && env.natif && env.natif.loin()); }   // l'app est inscrite, mais ne répond pas d'ici
  function gere(env) { return !!natif(env) || gereWeb(env); }
  function gereWeb(env) {
    return !!(env && env.Notification && env.serviceWorker && env.PushManager);
  }

  // L'état de CET appareil. `abonne` : une adresse de ce navigateur est connue de la base pour CE compte (l'app le lit).
  function etat(env, ouvert, abonne) {
    if (!ouvert) return 'ferme';
    if (loin(env)) return 'loin';
    if (!gere(env)) return 'non_supporte';
    if (permission(env) === 'denied') return 'refuse';
    return permission(env) === 'granted' && abonne ? 'actif' : 'inactif';
  }

  // L'abonnement à ce navigateur. À appeler SUR UN GESTE (le toucher de l'interrupteur) : c'est lui qui montre la demande d'autorisation.
  // Rend { endpoint, p256dh, auth, fuseau } ; échoue (rejet) sans l'autorisation (`pourquoiRate` dit pourquoi).
  async function abonner(env, cleVapid, fuseau) {
    if (natif(env)) return Object.assign(await natif(env).inscrire(env.compte), { fuseau: fuseau || 'Europe/Paris' });
    var permission = env.Notification.permission;
    if (permission !== 'granted') permission = await env.Notification.requestPermission();
    if (permission !== 'granted') throw new Error('autorisation_refusee');
    var reg = await env.serviceWorker.ready;
    var sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cleEnOctets(cleVapid) });
    return lireAbonnement(sub, fuseau);
  }
  // POURQUOI l'abonnement n'a pas abouti (30/12/2026) : 'refuse' (bloquées dans le téléphone) · 'sans_reponse' (la question fermée sans répondre : rien
  // n'est bloqué, il suffit de retoucher) · 'echec' (le reste). UN lecteur pour l'interrupteur des Réglages et pour la carte du film.
  function pourquoiRate(env, e) {
    if (permission(env) === 'denied') return 'refuse';
    return e && e.message === 'autorisation_refusee' ? 'sans_reponse' : 'echec';
  }
  function lireAbonnement(sub, fuseau) {
    var j = sub.toJSON ? sub.toJSON() : sub;
    var cles = (j && j.keys) || {};
    if (!j || !j.endpoint || !cles.p256dh || !cles.auth) throw new Error('abonnement_incomplet');
    return { endpoint: j.endpoint, p256dh: cles.p256dh, auth: cles.auth, fuseau: fuseau || 'Europe/Paris' };
  }
  // L'abonnement déjà posé sur cet appareil (sans en créer) : { endpoint } ou null. L'app Android d'abord, une fois qu'elle a eu le temps de parler.
  async function abonnementActuel(env) {
    if (env && env.natif && (await env.natif.pret() || loin(env)) && env.natif.adresse()) return env.natif.adresse();
    return abonnementWeb(env);
  }
  async function abonnementWeb(env) {
    if (!gereWeb(env)) return null;
    try {
      var reg = await env.serviceWorker.getRegistration();   // `ready` n'aboutit jamais sans service worker : « Quitter » l'attendait
      if (!reg) return null;
      var sub = await reg.pushManager.getSubscription();
      return sub ? lireAbonnement(sub) : null;
    } catch (e) { return null; }
  }
  // Retire l'abonnement de cet appareil, des deux chemins (le serveur est prévenu à part).
  async function desabonner(env) {
    var n = env && env.natif && await env.natif.pret() ? env.natif : null, adresse = n && n.adresse();
    if (adresse) await n.oublier().catch(function () {});   // l'app le garde en mémoire et finit sans réseau
    var web = await desabonnerWeb(env);
    return adresse ? adresse.endpoint : web;
  }
  async function desabonnerWeb(env) {
    if (!gereWeb(env)) return null;
    try {
      var reg = await env.serviceWorker.getRegistration();   // `ready` n'aboutit jamais sans service worker : « Quitter » l'attendait
      if (!reg) return null;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) return null;
      var endpoint = sub.endpoint;
      await sub.unsubscribe();
      return endpoint;
    } catch (e) { return null; }
  }

  // Après que la base a pris l'adresse : l'app Android le retient, et l'ancien chemin se retire (jamais deux fois la même notification).
  // `rangee` : l'adresse que la base a prise. `quitter(endpoint)` : la base l'oublie. Raté : rien n'est perdu, `accorder` recommence à la prochaine ouverture.
  async function apresRangement(env, rangee, quitter) {
    if (!natif(env)) return;
    try {
      await natif(env).confirmer(rangee);
      var web = await abonnementWeb(env);
      if (web) { await quitter(web.endpoint); await desabonnerWeb(env); }
    } catch (e) { /* à la prochaine ouverture */ }
  }
  // À L'OUVERTURE de l'app Android : l'appareil d'un autre compte s'oublie ; un jeton que Google a changé se range ; un appareil allumé par l'ancien chemin
  // passe au direct. Sans une question : rien ne s'allume qui ne l'était pas. Le nouveau d'abord, l'ancien ensuite : coupé au milieu, deux chemins, jamais zéro.
  // `base` : { connu(endpoint), poser(abonnement), quitter(endpoint), encoreLui() }.
  async function accorder(env, fuseau, base) {
    var n = env && env.natif;
    if (!n || !(await n.pret())) return;
    if (n.adresse() && n.pour() !== env.compte) await n.oublier();
    var web = await abonnementWeb(env);
    if (!base.encoreLui()) return;
    var a = n.adresse(), neuf = !a;
    if (neuf) {
      if (!web || n.permission() !== 'granted' || !(await base.connu(web.endpoint)) || !base.encoreLui()) return;
      a = await n.inscrire(env.compte);
      if (!base.encoreLui()) return;
    }
    // `web` rallumé (depuis Chrome) alors que la base a pu oublier l'adresse directe (retirée d'un autre appareil) : elle se repose AVANT que `web` parte.
    var reposer = neuf || n.change() || !!(web && await base.connu(web.endpoint));
    if (!base.encoreLui()) return;
    if (reposer) await base.poser(Object.assign(a, { fuseau: fuseau }));
    if (base.encoreLui() && (web || n.change())) await apresRangement(env, a.endpoint, base.quitter);
  }

  // L'ESSAI (27/12/2026) : une vraie notification, posée par cet appareil, sur le chemin des autres (service worker, navigateur, app). Elle ne passe pas
  // par le serveur : rien ne part à personne d'autre. Le navigateur ne dit jamais « affichée » ; mais quand le téléphone la jette, il retire l'autorisation
  // ou l'abonnement dans la foulée : c'est ce qu'on relit. Rend 'bloquee' (jetée, sûr) · 'partie' (rien ne le dit) · 'echec'.
  var ESSAI = { tag: 'essai', pas: 500, fois: 8 };
  async function essayer(env, attendre) {
    if (natif(env)) return natif(env).essayer(MOTS.essaiCorps, '/profil/reglages');
    try {
      var reg = await env.serviceWorker.getRegistration();
      if (!reg) return 'echec';
      if (env.Notification.permission !== 'granted') return 'bloquee';
      await reg.showNotification('TrainBase', { body: MOTS.essaiCorps, tag: ESSAI.tag, renotify: true, icon: '/icons/icon-192.png', badge: '/icons/badge-96.png', data: { url: '/profil/reglages' } });
      for (var i = 0; i < ESSAI.fois; i++) {
        await attendre(ESSAI.pas);
        if (env.Notification.permission !== 'granted' || !(await reg.pushManager.getSubscription())) return 'bloquee';
      }
      return 'partie';
    } catch (e) { return env.Notification && env.Notification.permission !== 'granted' ? 'bloquee' : 'echec'; }
  }
  // DEUX TRAINBASE SUR LE TÉLÉPHONE : Chrome donne les notifications à celle qu'il a installée lui-même, jamais à celle du Play Store. Ne se demande que DANS
  // l'app du Play Store (`enveloppe`) : ailleurs, celle de Chrome est la seule, et la bonne. `related_applications` (manifeste) rend la question possible.
  async function installees(navigateur) {
    try { return (await navigateur.getInstalledRelatedApps()).map(function (a) { return a.platform; }); } catch (e) { return []; }
  }
  async function deuxFoisInstallee(navigateur, enveloppe) {
    return !!enveloppe && (await installees(navigateur)).indexOf('webapp') >= 0;
  }
  // Celle de Chrome, et plus celle du Play Store : l'adresse retenue est celle d'une app partie. Dans le doute (une liste vide), non.
  async function seulementParChrome(navigateur) {
    var la = await installees(navigateur);
    return la.indexOf('webapp') >= 0 && la.indexOf('play') < 0;
  }

  // Le fuseau de l'appareil, pour les heures calmes (« 22 h » ici, pas à Paris si on voyage).
  function fuseauDeLAppareil(Intl_) {
    try { return Intl_.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'; } catch (e) { return 'Europe/Paris'; }
  }

  // Les mots de l'état. Aucun chiffre, aucune promesse : ce qui est vrai de CET appareil.
  var MOTS = {
    titre: 'NOTIFICATIONS',
    interrupteur: 'Notifications sur cet appareil',
    non_supporte: 'Ce navigateur ne sait pas en envoyer. Sur iPhone, ajoute d’abord TrainBase à l’écran d’accueil.',
    refuse: 'Bloquées. Autorise-les pour TrainBase dans les réglages du téléphone, puis redémarre-le.',
    refuseNatif: 'Android les bloque. Touche l’interrupteur pour ouvrir ses réglages.',
    loin: 'Pour les régler, reviens à l’écran d’accueil et touche l’icône de TrainBase.',
    inactif: 'Éteintes sur cet appareil. Elles préviennent d’une réaction, d’un commentaire, d’une demande de suivi.',
    actif: 'Allumées sur cet appareil.',
    essai: 'Tester les notifications',
    essaiSous: 'Envoie une notification sur cet appareil.',
    essaiCorps: 'Les notifications arrivent bien ici.',
    essaiEnCours: 'Envoi…',
    essaiPartie: 'Envoyée. Si tu ne vois rien, cherche TrainBase dans les réglages du téléphone et autorise ses notifications.',
    essaiBloquee: 'Rien ne s’est affiché : le téléphone bloque les notifications de TrainBase. Autorise-les dans ses réglages, puis redémarre-le.',
    essaiBloqueeNatif: 'Rien ne s’est affiché : Android bloque les notifications de TrainBase. Autorise-les dans ses réglages.',
    double: 'TrainBase est installée deux fois',
    doubleSous: 'Celle de Chrome prend les notifications de celle-ci. Appuie longtemps sur chaque icône : garde celle qui propose « Démarrer ma séance », désinstalle l’autre, puis redémarre ton téléphone. Tes séances restent.',
    hors_ligne: 'Il faut du réseau pour changer ce réglage.',
    echec: 'Ça n’a pas pu se faire. Réessaie avec du réseau.',
    calmeDe: 'Calme à partir de',
    calmeA: 'Calme jusqu’à',
    calmeAide: 'Rien n’est envoyé pendant les heures calmes ; ce qui attend part ensuite, regroupé.',
    montrer: 'Montrer quand je m’entraîne',
    montrerAide: 'Les membres de ta guilde qui l’ont allumé sont prévenus quand tu commences une séance. Éteint d’office.'
  };

  // Le mot pour CET appareil : l'app Android a parfois le sien.
  function mot(env, cle) { return (natif(env) && MOTS[cle + 'Natif']) || MOTS[cle]; }

  var api = { mot: mot, accorder: accorder, apresRangement: apresRangement, ESSAI: ESSAI, essayer: essayer, deuxFoisInstallee: deuxFoisInstallee, seulementParChrome: seulementParChrome, cleEnOctets: cleEnOctets, gere: gere, etat: etat, abonner: abonner, pourquoiRate: pourquoiRate,
    abonnementActuel: abonnementActuel, desabonner: desabonner, lireAbonnement: lireAbonnement, fuseauDeLAppareil: fuseauDeLAppareil, MOTS: MOTS };
  racine.THPush = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
