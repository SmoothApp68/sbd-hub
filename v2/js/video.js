// La vidéo de séance (23/12/2026) — préparée SUR LE TÉLÉPHONE avant tout envoi : l'extrait choisi, réduit, sans le son, sans métadonnée
// d'origine (ni lieu, ni date de prise, ni appareil). Rien ne part d'ici : ce module rend un fichier, `donnees.js` l'envoie, `app.js` câble l'écran.
//
// La réduction lit et réécrit la vidéo image par image avec l'encodeur du téléphone (WebCodecs), à travers Mediabunny
// (`vendor/mediabunny.js`, MPL-2.0), chargé seulement quand quelqu'un ajoute une vidéo. Sortie : MP4 H.264, lisible sur Android et iPhone.
(function (racine) {
  'use strict';

  // LES PLAFONDS, à un seul endroit. La base tient les mêmes (v2_177) ; `v2-video.test.js` compare les deux.
  // 960 px à ~1 Mbit/s : à ce poids, 540 lignes nettes montrent mieux une barre que 720 lignes trop comprimées. 30 s ≈ 4 Mo.
  var LIMITES = { secondes: 30, octets: 6291456, parPersonne: 20, coteMax: 960, debit: 1050000, imagesParSeconde: 30, ordre: 4 };
  var TYPE = 'video/mp4';
  var PHRASES = {
    illisible: 'Ton téléphone ne sait pas lire cette vidéo. Essaie avec une autre, ou filme en qualité « la plus compatible ».',
    encodeur: 'Ton téléphone ne sait pas réduire une vidéo. Tu peux ajouter une photo.',
    lourde: 'Même réduite, elle est trop lourde. Choisis un extrait plus court.',
    interrompue: 'L’app s’est fermée plusieurs fois pendant qu’elle la réduisait. Essaie avec un extrait plus court.',
    chargement: 'Il faut du réseau pour préparer ta première vidéo. Réessaie dès qu’il revient.'
  };

  function erreur(cle) { var e = new Error(PHRASES[cle]); e.cle = cle; return e; }
  function phraseDe(e) { return (e && PHRASES[e.cle]) || PHRASES.illisible; }
  // Le téléphone a-t-il un encodeur ? (iPhone : à partir d'iOS 16.4.) Sinon l'écran ne propose pas la vidéo.
  function possible() { return typeof racine.VideoEncoder === 'function' && typeof racine.VideoDecoder === 'function'; }

  // L'extrait : entre 1 s et 30 s, toujours dans la vidéo. `tenue` = la borne que la personne vient de bouger ; l'autre suit.
  function borner(duree, debut, fin, tenue) {
    var d = Math.max(0, Number(duree) || 0), mini = Math.min(1, d), maxi = Math.min(LIMITES.secondes, d);
    var a = Math.min(Math.max(0, Number(debut) || 0), d), b = Math.min(Math.max(0, fin == null ? d : Number(fin)), d);
    if (tenue === 'fin') {
      b = Math.max(b, mini);
      a = Math.min(Math.max(a, b - maxi), b - mini);
    } else {
      a = Math.min(a, d - mini);
      b = Math.max(Math.min(b, a + maxi), a + mini);
    }
    return { debut: Math.round(a * 10) / 10, fin: Math.round(b * 10) / 10 };
  }
  function duree(s) {
    var n = Math.max(0, Math.round(Number(s) || 0));
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  }
  // Le grand côté à 960 px au plus, jamais agrandi, toujours pair (le format l'exige).
  function dimensions(l, h) {
    var k = Math.min(1, LIMITES.coteMax / Math.max(l, h));
    function pair(x) { return Math.max(2, Math.round(x * k / 2) * 2); }
    return { largeur: pair(l), hauteur: pair(h) };
  }

  var outil = null;
  function chargerOutil() {
    if (racine.Mediabunny) return Promise.resolve(racine.Mediabunny);
    if (outil) return outil;
    outil = new Promise(function (ok, ko) {
      var s = racine.document.createElement('script');
      s.src = '/vendor/mediabunny.js';
      s.onload = function () { ok(racine.Mediabunny); };
      s.onerror = function () { s.remove(); outil = null; ko(erreur('chargement')); };
      racine.document.head.appendChild(s);
    });
    return outil;
  }

  async function reduire(M, fichier, extrait, debit, suivi) {
    var entree = new M.Input({ source: new M.BlobSource(fichier), formats: [M.MP4, M.QTFF, M.WEBM, M.MATROSKA] });
    try {
      var piste = await entree.getPrimaryVideoTrack().catch(function () { return null; });
      if (!piste || !(await piste.canDecode())) throw erreur('illisible');
      var t = dimensions(await piste.getDisplayWidth(), await piste.getDisplayHeight());
      var qualite = new M.Quality({ bitrate: debit });
      if (!(await M.canEncodeVideo('avc', { width: t.largeur, height: t.hauteur, quality: qualite }))) throw erreur('encodeur');
      var cadence = (await piste.computePacketStats(100)).averagePacketRate;
      var cible = new M.BufferTarget();
      var conversion = await M.Conversion.init({
        input: entree,
        output: new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: cible }),
        tracks: 'primary',
        trim: { start: extrait.debut, end: extrait.fin },
        video: {
          codec: 'avc', quality: qualite, width: t.largeur, height: t.hauteur, fit: 'fill', keyFrameInterval: 2, forceTranscode: true,
          allowTransformationMetadata: false,   // le sens de l'image est écrit dans l'image : tous les lecteurs l'affichent droite
          frameRate: cadence > LIMITES.imagesParSeconde + 1 ? LIMITES.imagesParSeconde : undefined
        },
        audio: { discard: true },
        tags: {}
      });
      if (!conversion.isValid) throw erreur('illisible');
      conversion.onProgress = function (p) { if (suivi.surAvancement) suivi.surAvancement(p); };
      suivi.annuler = function () { suivi.annulee = true; return conversion.cancel(); };
      if (suivi.annulee) return null;
      try { await conversion.execute(); } catch (e) { if (suivi.annulee) return null; throw e; }
      return new Blob([cible.buffer], { type: TYPE });
    } finally {
      entree.dispose();
    }
  }

  // Rend { blob, secondes }, ou `null` si la personne a annulé (`suivi.annuler()`). `suivi.surAvancement(0…1)`.
  // Un encodeur peut dépasser le débit demandé : un second essai, plus serré, avant de dire « trop lourde ».
  async function preparer(fichier, extrait, suivi) {
    var s = suivi || {};
    s.annuler = function () { s.annulee = true; };
    if (!possible()) throw erreur('encodeur');
    var M = await chargerOutil();
    try {
      var blob = s.annulee ? null : await reduire(M, fichier, extrait, LIMITES.debit, s);
      if (blob && blob.size > LIMITES.octets) blob = await reduire(M, fichier, extrait, Math.round(LIMITES.debit * 0.8 * LIMITES.octets / blob.size), s);
      if (!blob) return null;
      if (blob.size > LIMITES.octets) throw erreur('lourde');
      return { blob: blob, secondes: Math.round((extrait.fin - extrait.debut) * 10) / 10 };
    } catch (e) {
      if (e && e.cle) throw e;
      console.warn('Vidéo non préparée :', e);
      throw erreur('illisible');
    }
  }

  racine.THVideo = {
    LIMITES: LIMITES, TYPE: TYPE, PHRASES: PHRASES, phraseDe: phraseDe, possible: possible, borner: borner, duree: duree,
    dimensions: dimensions, preparer: preparer
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.THVideo;
})(typeof window !== 'undefined' ? window : globalThis);
