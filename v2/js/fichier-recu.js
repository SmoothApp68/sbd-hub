// Le fichier reçu du menu « Partager » d'Android (23/12/2026) : Hevy exporte, la personne touche TrainBase, l'import s'ouvre.
//
// Android poste le fichier sur `/partage` ; le service worker (`recevoirPartage`) le range dans SON cache, puis ouvre l'app. Ce module le
// lit et l'oublie. Il ne décide rien : l'import et son aperçu sont ceux de `importhevy.js`, rien ne s'enregistre sans la personne.
// Un fichier attend ici tant que l'import ne l'a pas lu : personne pas connectée, pas de réseau, questionnaire ouvert, app rechargée. Un
// second partage ne l'écrase pas : chacun a sa clé, le plus récent s'ouvre d'abord.
// 27/12/2026 — Il reste gardé jusqu'à la fin de l'import, ou son « Annuler ». Vu une fois (`x-vu`), il n'ouvre plus l'import tout seul.
(function (racine) {
  'use strict';
  var NOM_DU_CACHE = 'trainhub-partage';   // le même que dans service-worker.js (test : v2-fichier-recu)
  var CLE = '/partage/fichier';
  var GARDE_MS = 24 * 3600 * 1000;         // au-delà, un fichier oublié ne rouvre plus l'import tout seul

  // `{ fichier: Blob, texte: bool, cle, le, vu }` (texte : une séance copiée, pas un fichier), ou `null` : rien n'attend.
  async function lire(caches, maintenant) {
    if (!caches || !(await caches.has(NOM_DU_CACHE))) return null;
    var magasin = await caches.open(NOM_DU_CACHE), cles = await magasin.keys(), dernier = null;
    for (var i = 0; i < cles.length; i++) {
      var r = await magasin.match(cles[i]);
      var le = r ? Number(r.headers.get('x-recu-le')) : NaN, age = maintenant - le;
      // `maintenant` date du début de la lecture : un fichier rangé pendant qu'elle court est PLUS RÉCENT qu'elle, pas périmé (31/12/2026 : il était effacé).
      if (!(Math.abs(age) < GARDE_MS)) await magasin.delete(cles[i]);
      else if (!dernier || le >= dernier.le) dernier = { le: le, cle: cles[i], reponse: r };
    }
    if (!dernier) return null;
    return { fichier: await dernier.reponse.blob(), texte: dernier.reponse.headers.get('x-genre') === 'texte', cle: dernier.cle, le: dernier.le,
      vu: !!dernier.reponse.headers.get('x-vu') };
  }
  // Sans clé : tout ce qui attend (« Quitter »).
  async function oublier(caches, cle) {
    if (!caches) return false;
    return cle ? (await caches.open(NOM_DU_CACHE)).delete(cle) : caches.delete(NOM_DU_CACHE);
  }
  async function marquerVu(caches, recu) {
    var entetes = { 'x-recu-le': String(recu.le), 'x-genre': recu.texte ? 'texte' : 'fichier', 'x-vu': '1' };
    return (await caches.open(NOM_DU_CACHE)).put(recu.cle, new Response(recu.fichier, { headers: entetes }));
  }
  // Le compte change : ce que la personne d'avant a déjà ouvert est à elle. Un fichier pas encore lu attend celle qui se connecte.
  async function oublierLesVus(caches) {
    if (!caches || !(await caches.has(NOM_DU_CACHE))) return;
    var magasin = await caches.open(NOM_DU_CACHE), cles = await magasin.keys();
    for (var i = 0; i < cles.length; i++) {
      var r = await magasin.match(cles[i]);
      if (r && r.headers.get('x-vu')) await magasin.delete(cles[i]);
    }
  }
  // CETTE FENÊTRE ouvre-t-elle l'import d'elle-même ? Android ouvre une fenêtre neuve pour un partage : celle qui l'a reçu, oui. Une autre
  // seulement si le fichier attendait déjà quand elle s'est ouverte ; arrivé après, il est à la fenêtre du partage. Vu, il attend qu'on revienne
  // à l'import. `o` : `geste` (ouverte par le partage), `chargeeLe` (l'heure où la page s'est ouverte), `surLImport`.
  function aOuvrir(recu, o) {
    if (!recu) return false;
    if (o.geste) return true;
    return recu.vu ? !!o.surLImport : recu.le <= o.chargeeLe;
  }

  var api = { NOM_DU_CACHE: NOM_DU_CACHE, CLE: CLE, GARDE_MS: GARDE_MS, lire: lire, oublier: oublier, marquerVu: marquerVu,
    oublierLesVus: oublierLesVus, aOuvrir: aOuvrir };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THFichierRecu = api;
})(typeof window !== 'undefined' ? window : globalThis);
