// Le repos sur l'écran verrouillé (23/12/2026) : ce que la page dit à l'enveloppe Android, et rien d'autre.
//
// La page envoie une notification web ordinaire ; l'enveloppe (android/, `Repos.java`) la reconnaît à son étiquette et la remplace par
// un compte à rebours tenu par Android, qui sonne écran éteint. Hors de l'enveloppe (navigateur, iPhone, ancienne version de l'app,
// autorisation refusée), rien ne part et le minuteur de la page fait tout, comme avant.
//
// LE CONTRAT : étiquette « repos » (« repos-muet », sans son), heure de fin dans `timestamp`, deux actions dans l'ordre −15 s, +15 s.
// UNE SEULE SONNERIE : page visible, c'est elle qui sonne et la notification se retire juste avant ; page cachée, c'est Android.
// LA SÉRIE À FAIRE (enveloppe 4) : étiquette « serie », titre et texte écrits par la page. Elle part quand la page se cache, se retire à son
// retour ; Android la montre seulement quand aucun repos ne court (`Repos.java`) : une seule carte à la fois. Elle ne sonne jamais.
(function (racine) {
  'use strict';
  var ENVELOPPE_MIN = 2;          // la première enveloppe qui sait tenir le repos (`LauncherActivity.ENVELOPPE`)
  var CLE_ENVELOPPE = 'th-v2-enveloppe';
  var MARGE_MS = 2000;            // page visible : la notification se retire avant l'échéance, la page sonne
  var ENVELOPPE_SERIE = 4;        // la première qui sait montrer la série à faire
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
    return { fin: fin, muet: !!muet };
  }
  function cle(v) { return v ? v.fin + (v.muet ? 'm' : '') : ''; }

  function options(v, texte, pas) {
    return {
      tag: v.muet ? ETIQUETTE_MUETTE : ETIQUETTE, timestamp: v.fin, body: texte || '', silent: true,
      actions: [{ action: 'moins', title: '−' + pas + ' s' }, { action: 'plus', title: '+' + pas + ' s' }]
    };
  }

  // `env` : { version, Notification, serviceWorker }. Un seul objet par page ; les envois se suivent (jamais un retrait qui double une pose).
  function creer(env) {
    // `mots` : le texte de la carte, gardé tant que la séance ne change pas (`relire`) ; il fait partie de ce qui est posé.
    var posee = '', serie = '', mots = null, file = Promise.resolve();
    var gere = function () { return env.version >= ENVELOPPE_MIN && !!env.Notification && !!env.serviceWorker; };
    var permis = function () { return gere() && env.Notification.permission === 'granted'; };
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
      // Dans le geste qui lance un repos : la question d'Android, tant qu'elle n'a pas eu de réponse. Un refus est définitif et ne se redemande pas.
      demander: function () {
        if (!gere() || env.Notification.permission !== 'default') return Promise.resolve(false);
        try { return Promise.resolve(env.Notification.requestPermission()).then(function (p) { return p === 'granted'; }, function () { return false; }); }
        catch (e) { return Promise.resolve(false); }
      },
      // Appelée à chaque rendu du minuteur : n'envoie que ce qui change. `texte` est une fonction, relue après `relire`.
      suivre: function (chrono, muet, visible, texte, pas, maintenant) {
        if (!permis()) return;
        var v = voulu(chrono, muet, visible, maintenant);
        if (!v) mots = null; else if (mots === null) mots = texte() || '';
        var k = v ? cle(v) + mots : '';
        if (k === posee) return;
        // Page cachée, repos fini : c'est Android qui sonne ; la page ne retire l'alerte qu'à son retour.
        if (!v && !visible) return;
        posee = k;
        if (!v) { enSuite(function () { return retirer(null); }); return; }
        var o = options(v, mots, pas);
        enSuite(function () { return env.serviceWorker.ready.then(function (r) { return r.showNotification('Repos', o); }).then(function () { return retirer(o.tag); }); });
      },
      // La série à faire, `{ titre, texte }` ou `null`. `lire` n'est appelée que page cachée.
      suivreSerie: function (visible, lire) {
        if (env.version < ENVELOPPE_SERIE || !permis()) return;
        var s = visible ? null : lire(), k = s ? s.titre + '\n' + s.texte : '';
        if (k === serie) return;
        serie = k;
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
        if (permis()) enSuite(function () { return retirerLes([ETIQUETTE, ETIQUETTE_MUETTE, ETIQUETTE_SERIE]); });
      },
      // Un geste fait SUR la notification : Android a déjà la nouvelle heure, la page ne la renvoie pas.
      dejaDit: function (chrono, muet, visible, maintenant) { var v = voulu(chrono, muet, visible, maintenant); posee = v ? cle(v) + (mots || '') : ''; },
      // À l'échéance, lue AVANT `suivre` : le repos est encore confié à Android (page cachée, ou figée puis rouverte après la fin), donc il
      // sonne ou a déjà sonné. Page visible, la notification s'est retirée `MARGE_MS` plus tôt : c'est la page qui sonne.
      androidSonne: function () { return permis() && posee !== ''; }
    };
  }

  var api = { ENVELOPPE_MIN: ENVELOPPE_MIN, ENVELOPPE_SERIE: ENVELOPPE_SERIE, ETIQUETTE_SERIE: ETIQUETTE_SERIE, CLE_ENVELOPPE: CLE_ENVELOPPE, ETIQUETTE: ETIQUETTE, ETIQUETTE_MUETTE: ETIQUETTE_MUETTE, MARGE_MS: MARGE_MS,
    enveloppe: enveloppe, voulu: voulu, options: options, creer: creer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THReposNatif = api;
})(typeof window !== 'undefined' ? window : globalThis);
