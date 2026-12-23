// v2/js/client.js — instance unique du client Supabase.
//
// Le SDK est bundlé dans v2/vendor/supabase.js (aucun CDN externe, contrainte
// du dépôt) et expose le global `supabase`.

(function (racine) {
  'use strict';

  var instance = null;

  // UNE SEULE définition de la clé de stockage du jeton. `auth.js` la relit pour
  // sa sonde synchrone ; l'écrire deux fois serait se donner deux vérités sur
  // l'endroit où vit la session.
  var CLE_AUTH = 'th-v2-auth';

  // 17/12/2026 — UNE LECTURE QUI PEND NE BLOQUE PLUS L'APP POUR TOUJOURS. Un wifi qui s'associe sans donner d'accès ne fait pas
  // échouer `fetch`, il le fait PENDRE ; or l'entrée attend ses premières lectures avant de synchroniser, et un retour du réseau ne
  // rouvre rien (mesuré au banc : 0 requête de plus 8 s après le retour). Les LECTURES (GET, HEAD) sont donc coupées si la réponse
  // n'arrive pas en `DELAI_LECTURE_MS` — le délai court jusqu'à l'ARRIVÉE de la réponse, pas jusqu'à la fin du corps : une grosse
  // première synchronisation, lente mais vivante, n'est pas coupée. Les ÉCRITURES (la file d'envoi, les fonctions Edge, le jeton)
  // ne sont pas touchées : une écriture coupée puis rejouée peut partir deux fois, c'est une autre décision.
  var DELAI_LECTURE_MS = 20000;
  // DON-4 (23/12/2026) — UNE PERSONNE CONNECTÉE N'EST JAMAIS LUE COMME UN INCONNU. Le jeton du jour est expiré et le service de connexion
  // est en panne : le SDK garde la session, mais envoie les requêtes avec la clé publique. La base répond alors « 0 séance » (le cache se
  // vidait), « supprimé » sans rien supprimer (la file oubliait l'envoi) ou « refusé » pour toujours. Tant qu'une session est rangée ici,
  // une telle requête ne part pas : c'est une panne de réseau comme une autre, on garde tout et on réessaie.
  function sansLeJetonDeLaPersonne(entree, init) {
    var url = String((entree && entree.url) || entree || '');
    if (url.indexOf('/auth/v1/') >= 0) return false;
    var h = (init && init.headers) || (entree && entree.headers) || {};
    var porteur = String((typeof h.get === 'function' ? h.get('Authorization') : h.Authorization || h.authorization) || '');
    if (porteur !== 'Bearer ' + racine.THConfig.CLE_PUBLISHABLE) return false;
    try { return !!racine.localStorage.getItem(CLE_AUTH); } catch (e) { return false; }
  }

  function fetchBorne(entree, init) {
    if (racine.THConfig && sansLeJetonDeLaPersonne(entree, init)) return Promise.reject(new TypeError('Failed to fetch (connexion pas encore reprise)'));
    var methode = String((init && init.method) || (entree && entree.method) || 'GET').toUpperCase();
    if ((methode !== 'GET' && methode !== 'HEAD') || typeof racine.AbortController === 'undefined') return racine.fetch(entree, init);
    var controle = new racine.AbortController();
    var amont = (init && init.signal) || (entree && entree.signal) || null;
    if (amont) {
      if (amont.aborted) controle.abort();
      else amont.addEventListener('abort', function () { controle.abort(); });
    }
    var minuteur = racine.setTimeout(function () { controle.abort(); }, DELAI_LECTURE_MS);
    var suite = Object.assign({}, init || {}, { signal: controle.signal });
    return racine.fetch(entree, suite).then(
      function (r) { racine.clearTimeout(minuteur); return r; },
      function (e) { racine.clearTimeout(minuteur); throw e; }
    );
  }

  function obtenir() {
    if (instance) return instance;
    if (typeof racine.supabase === 'undefined' || !racine.supabase.createClient) {
      throw new Error('SDK Supabase absent : v2/vendor/supabase.js doit être chargé avant client.js');
    }
    var cfg = racine.THConfig;
    instance = racine.supabase.createClient(cfg.URL, cfg.CLE_PUBLISHABLE, {
      global: { fetch: fetchBorne },
      auth: {
        // Session persistée : l'app doit rester connectée après fermeture.
        persistSession: true,
        autoRefreshToken: true,
        // CPT-7 (23/12/2026) — UN LIEN N'OUVRE JAMAIS DE SESSION. Par défaut, le SDK adopte la session que porte l'adresse
        // (`#access_token=…`) : un lien forgé avec les jetons d'un autre faisait changer de compte sans rien demander. Les e-mails
        // portent un CODE saisi dans l'app (`verifyOtp`, ECRAN-PROFIL §5.6) : plus rien de légitime n'arrive par l'adresse.
        detectSessionInUrl: false,
        // Clé de stockage propre à la v2 : aucune collision avec les clés du v1.
        storageKey: CLE_AUTH
      }
    });
    return instance;
  }

  racine.THClient = { obtenir: obtenir, CLE_AUTH: CLE_AUTH, fetchBorne: fetchBorne, DELAI_LECTURE_MS: DELAI_LECTURE_MS };
})(typeof self !== 'undefined' ? self : globalThis);
