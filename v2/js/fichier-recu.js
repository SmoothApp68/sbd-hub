// Le fichier reçu du menu « Partager » d'Android (23/12/2026) : Hevy exporte, la personne touche Trainbase, l'import s'ouvre.
//
// Android poste le fichier sur `/partage` ; le service worker (`recevoirPartage`) le range dans SON cache, puis ouvre l'app. Ce module le
// lit et l'oublie. Il ne décide rien : l'import et son aperçu sont ceux de `importhevy.js`, rien ne s'enregistre sans la personne.
// Le fichier attend ici tant que l'import ne l'a pas lu : personne pas connectée, questionnaire ouvert, app rechargée.
(function (racine) {
  'use strict';
  var NOM_DU_CACHE = 'trainhub-partage';   // le même que dans service-worker.js (test : v2-fichier-recu)
  var CLE = '/partage/fichier';
  var GARDE_MS = 24 * 3600 * 1000;         // au-delà, un fichier oublié ne rouvre plus l'import tout seul
  var NOM_D_UN_TEXTE = 'shared.txt';       // le nom que Chrome donne à un TEXTE partagé (une séance copiée de Hevy), pas à un fichier

  // `{ fichier: Blob, texte: bool }`, ou `null` : rien n'attend.
  async function lire(caches, maintenant) {
    if (!caches || !(await caches.has(NOM_DU_CACHE))) return null;
    var r = await (await caches.open(NOM_DU_CACHE)).match(CLE);
    if (!r) return null;
    var age = maintenant - Number(r.headers.get('x-recu-le'));
    if (!(age >= 0 && age < GARDE_MS)) { await oublier(caches); return null; }
    return { fichier: await r.blob(), texte: decodeURIComponent(r.headers.get('x-nom') || '') === NOM_D_UN_TEXTE };
  }
  function oublier(caches) { return caches ? caches.delete(NOM_DU_CACHE) : Promise.resolve(false); }

  var api = { NOM_DU_CACHE: NOM_DU_CACHE, CLE: CLE, GARDE_MS: GARDE_MS, NOM_D_UN_TEXTE: NOM_D_UN_TEXTE, lire: lire, oublier: oublier };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THFichierRecu = api;
})(typeof window !== 'undefined' ? window : globalThis);
