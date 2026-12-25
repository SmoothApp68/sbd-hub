// v2/js/erreurs.js — le journal d'erreurs de la bêta (18/12/2026, chantier « Préparer la bêta des testeurs », point 7 de l'audit).
//
// POURQUOI. Une erreur chez un testeur était INVISIBLE : aucun `onerror`, aucune trace de la version, une séance bloquée dans
// la file sans que personne le sache. Ce module note, SUR L'APPAREIL, ce qui casse, puis l'envoie après la connexion dans
// `erreurs_client` (insertion seule, plafonnée côté serveur). C'est un outil de l'équipe : RIEN n'en est jamais montré dans
// l'app, rien n'en tire un reproche, aucun calcul du coach n'y touche.
//
// CE QUI PART : un type (`js`, `promesse`, `file`), un message NETTOYÉ (UUID, adresses, nombres longs, chaînes opaques,
// requêtes d'URL retirés ; 300 caractères au plus), l'écran (le chemin nettoyé), la version servie, et pour `file` la table et
// le code d'erreur d'une entrée passée à « refusée ». Jamais une note, une charge, un nom : le nettoyage est une liste de
// motifs, pas une garantie — d'où le plafond de longueur et l'absence de toute donnée de séance dans les champs.
//
// LIMITES. 20 notes par jour et par appareil (clé `th-v2-erreurs`, une CLÉ D'APPAREIL : elle survit à la déconnexion, car une
// erreur d'avant la connexion — écran de compte, captcha — attend la connexion pour partir) ; la base borne aussi.
(function (racine) {
  'use strict';

  var CLE = 'th-v2-erreurs';
  var PAR_JOUR = 20;
  var LONGUEUR_MESSAGE = 300;
  var LONGUEUR_CHAMP = 120;
  var TYPES = ['js', 'promesse', 'file'];

  // Le nettoyage : du plus précis au plus large, puis la coupe.
  function nettoyer(texte, longueur) {
    var t = String(texte === undefined || texte === null ? '' : texte);
    t = t.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '<id>')
      .replace(/[^\s@/]+@[^\s@/]+\.[^\s@/]+/g, '<adresse>')
      .replace(/([?#])[^\s"')]*/g, '$1…')
      .replace(/[A-Za-z0-9_\-]{24,}/g, '<jeton>')
      .replace(/\d{5,}/g, '<n>')
      .replace(/\s+/g, ' ')
      .trim();
    return t.slice(0, longueur || LONGUEUR_MESSAGE);
  }

  // L'ENDROIT DU CODE (24/12/2026) : « fichier.js:ligne:colonne » de la première trame de la pile qui est dans `/js/`, rien d'autre.
  // Ni adresse, ni nom de fonction, ni argument. Avec la version, il suffit à retrouver la ligne (le code servi est minifié).
  function endroit(pile) {
    var m = /\/js\/([a-z0-9-]{1,40}\.js):(\d{1,7}):(\d{1,7})(?!\d)/.exec(String(pile || ''));
    return m ? m[1] + ':' + m[2] + ':' + m[3] : '';
  }

  // La version est le nom estampé du cache : des hexadécimaux, que le masque des nombres longs abîmait (« e766c<n> »).
  function versionDe(v) { return /^[0-9a-f]{10}$/.test(String(v)) ? String(v) : nettoyer(v, 40); }

  function jourDe(maintenant) { return new Date(maintenant).toISOString().slice(0, 10); }

  function lireStock(stockage) {
    try {
      var v = JSON.parse(stockage.getItem(CLE) || 'null');
      if (v && typeof v === 'object' && Array.isArray(v.lignes)) return v;
    } catch (e) { /* un stock illisible repart de zéro */ }
    return { jour: '', n: 0, lignes: [] };
  }
  function ecrireStock(stockage, stock) {
    try { stockage.setItem(CLE, JSON.stringify(stock)); return true; } catch (e) { return false; }
  }

  var etat = { version: 'inconnue', ecran: function () { return ''; }, stockage: null, maintenant: function () { return Date.now(); } };

  // UNE ligne telle qu'elle partira. Le type inconnu est refusé : la base a le même CHECK.
  function fabriquer(type, o) {
    if (TYPES.indexOf(type) < 0) return null;
    o = o || {};
    // ajouté APRÈS le nettoyage, qui masquerait une colonne à 5 chiffres ; `endroit` ne laisse passer que sa propre forme
    var ou = endroit(o.pile), suite = ou ? ' @ ' + ou : '';
    var l = {
      type: type,
      message: nettoyer(o.message, LONGUEUR_MESSAGE - suite.length) + suite,
      ecran: nettoyer(o.ecran !== undefined ? o.ecran : etat.ecran(), LONGUEUR_CHAMP),
      version: versionDe(o.version || etat.version),
      quand: new Date(o.quand || etat.maintenant()).toISOString()
    };
    if (o.code !== undefined && o.code !== null && o.code !== '') l.code = /^[A-Za-z0-9_]{1,12}$/.test(String(o.code)) ? String(o.code) : nettoyer(o.code, 40);   // un code PostgreSQL (23514, 42501) est un code, pas un nombre à masquer
    if (o.table) l.table_nom = nettoyer(o.table, 40);
    return l;
  }

  // Note une erreur sur l'appareil. Rend la ligne gardée, ou null (plafond du jour atteint, type inconnu, stockage fermé).
  function noter(type, o) {
    var s = etat.stockage;
    if (!s) return null;
    var l = fabriquer(type, o);
    if (!l) return null;
    var stock = lireStock(s), jour = jourDe(etat.maintenant());
    if (stock.jour !== jour) { stock.jour = jour; stock.n = 0; }
    if (stock.n >= PAR_JOUR) return null;
    stock.n += 1;
    stock.lignes = stock.lignes.concat([l]).slice(-PAR_JOUR);
    return ecrireStock(s, stock) ? l : null;
  }

  function enAttente() { return etat.stockage ? lireStock(etat.stockage).lignes.length : 0; }

  // Envoie ce qui attend. `envoyer(lignes)` rend une promesse : si elle échoue, rien n'est perdu et rien n'est retiré. Ce qui
  // a été noté PENDANT l'envoi reste (on ne retire que les lignes envoyées).
  async function vider(envoyer) {
    var s = etat.stockage;
    if (!s) return 0;
    var stock = lireStock(s);
    if (!stock.lignes.length) return 0;
    var partis = stock.lignes.slice(0, PAR_JOUR);
    await envoyer(partis);
    var apres = lireStock(s);
    apres.lignes = apres.lignes.slice(partis.length);
    ecrireStock(s, apres);
    return partis.length;
  }

  // La version SERVIE : le nom du cache du service worker (`trainhub-v2-<10 hexadécimaux>`, estampé au déploiement) — une
  // seule vérité sur « quelle version tourne », jamais un numéro écrit à la main.
  async function lireLaVersion(caches) {
    try {
      var noms = (await caches.keys()).filter(function (n) { return /^trainhub-v2-/.test(n); }).sort();
      return noms.length ? noms[noms.length - 1].replace(/^trainhub-v2-/, '') : 'inconnue';
    } catch (e) { return 'inconnue'; }
  }

  // Pose les écouteurs. Une erreur de CHARGEMENT d'une ressource (balise) n'est pas la nôtre : `secours.js` la traite.
  function installer(fenetre, options) {
    options = options || {};
    etat.stockage = options.stockage || null;
    if (!etat.stockage) { try { etat.stockage = fenetre.localStorage; } catch (e) { etat.stockage = null; } }
    if (options.maintenant) etat.maintenant = options.maintenant;
    etat.ecran = function () { try { return fenetre.location.pathname; } catch (e) { return ''; } };
    if (fenetre.caches) lireLaVersion(fenetre.caches).then(function (v) { etat.version = v; });
    fenetre.addEventListener('error', function (ev) {
      if (!ev || (ev.target && ev.target !== fenetre)) return;
      noter('js', { message: (ev.message || (ev.error && ev.error.message) || 'erreur'),
        pile: (ev.error && ev.error.stack) || (ev.filename + ':' + ev.lineno + ':' + ev.colno) });
    });
    fenetre.addEventListener('unhandledrejection', function (ev) {
      var r = ev && ev.reason;
      noter('promesse', { message: (r && r.message) || String(r), code: r && r.code, pile: r && r.stack });
    });
    return true;
  }

  racine.THErreurs = {
    CLE: CLE, PAR_JOUR: PAR_JOUR, nettoyer: nettoyer, fabriquer: fabriquer, noter: noter, enAttente: enAttente,
    vider: vider, installer: installer, lireLaVersion: lireLaVersion,
    // la version de l'app (le suffixe du cache de la coquille) : lue aussi par « Écrire à l'équipe » (une seule lecture)
    version: function () { return etat.version; },
    // aux tests : repartir de zéro avec un stockage et une horloge passés
    _regler: function (o) {
      etat.stockage = o.stockage || null;
      etat.maintenant = o.maintenant || function () { return Date.now(); };
      etat.version = o.version || 'inconnue';
      etat.ecran = o.ecran || function () { return ''; };
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THErreurs;
})(typeof self !== 'undefined' ? self : globalThis);
