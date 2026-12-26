// Le fichier reçu du menu « Partager » d'Android (23/12/2026) : Hevy exporte, la personne touche TrainBase, l'import s'ouvre.
//
// Android poste le fichier sur `/partage` ; le service worker (`recevoirPartage`) le range dans SON cache, puis ouvre l'app. Ce module le
// lit et l'oublie. Il ne décide rien : l'import et son aperçu sont ceux de `importhevy.js`, rien ne s'enregistre sans la personne.
// Un fichier attend ici tant que l'import ne l'a pas lu : personne pas connectée, pas de réseau, questionnaire ouvert, app rechargée. Un
// second partage ne l'écrase pas : chacun a sa clé, le plus récent s'ouvre d'abord.
(function (racine) {
  'use strict';
  var NOM_DU_CACHE = 'trainhub-partage';   // le même que dans service-worker.js (test : v2-fichier-recu)
  var CLE = '/partage/fichier';
  var GARDE_MS = 24 * 3600 * 1000;         // au-delà, un fichier oublié ne rouvre plus l'import tout seul

  // `{ fichier: Blob, texte: bool, cle }` (texte : une séance copiée, pas un fichier), ou `null` : rien n'attend.
  async function lire(caches, maintenant) {
    if (!caches || !(await caches.has(NOM_DU_CACHE))) return null;
    var magasin = await caches.open(NOM_DU_CACHE), cles = await magasin.keys(), dernier = null;
    for (var i = 0; i < cles.length; i++) {
      var r = await magasin.match(cles[i]);
      var le = r ? Number(r.headers.get('x-recu-le')) : NaN, age = maintenant - le;
      if (!(age >= 0 && age < GARDE_MS)) await magasin.delete(cles[i]);
      else if (!dernier || le >= dernier.le) dernier = { le: le, cle: cles[i], reponse: r };
    }
    if (!dernier) return null;
    return { fichier: await dernier.reponse.blob(), texte: dernier.reponse.headers.get('x-genre') === 'texte', cle: dernier.cle };
  }
  async function oublier(caches, cle) { return caches ? (await caches.open(NOM_DU_CACHE)).delete(cle) : false; }

  var api = { NOM_DU_CACHE: NOM_DU_CACHE, CLE: CLE, GARDE_MS: GARDE_MS, lire: lire, oublier: oublier };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THFichierRecu = api;
})(typeof window !== 'undefined' ? window : globalThis);
