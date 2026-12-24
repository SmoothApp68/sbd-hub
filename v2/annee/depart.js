// LE DÉPART DU FILM : il reçoit les faits de l'app (`film`, /js/annee-film.js), charge les scènes qu'ils demandent, et rien d'autre. Il ne calcule aucun chiffre.
(function () {
  var hote = window.parent;
  window.versLApp = function (genre, plus) { hote.postMessage(Object.assign({ film: genre }, plus || {}), window.location.origin === 'null' ? '*' : window.location.origin); };
  function charger(liste) {
    return Promise.all(liste.map(function (src) { return new Promise(function (ok, non) { var s = document.createElement('script'); s.async = false; s.src = src; s.onload = ok; s.onerror = function () { non(new Error(src)); }; document.body.appendChild(s); }); }));
  }
  // les disques d'une barre : ceux de la salle, composés par le kit des scènes du bilan (`THRendu.disquesPour`), par côté ; la pile d'une machine, lue par le même kit
  function disques(x) {
    x.avant = THRendu.disquesPour((x.de - x.barre) / 2, x.disques); x.plus = THRendu.disquesPour((x.a - x.de) / 2, x.disques); if (!x.plus.length) throw new Error('aucun disque ne dit cet écart');
  }
  function charges(f) {
    [f.avance, f.charge].forEach(function (x) { if (x && x.genre === 'barre') disques(x); if (x && x.genre === 'pile') x.pile = THRendu.pile(x.de, x.a, x.pas, x.plaques); });
  }
  // chaque film a ses scènes ; le lecteur est le même
  var SCENES = {
    charges: function (f) { return ['statue-' + f.sexe, f.objet.genre, 'formes', 'objets', 'film', 'barres', 'ecran-ouverture', 'ecran-tonnes', 'ecran-muscle', f.avance.genre === 'pile' ? 'ecran-pile' : 'ecran-avance', 'ecran-medailles', 'ecran-charge', 'ecran-plaque', 'heros', 'son']; },
    poids: function () { return ['masse', 'masse-son']; },
    tractions: function (f) { return f.figure ? ['figure-' + f.sexe, 'figure'] : []; }
  };
  // la montée des tractions se pose au milieu des deux, ou fait à elle seule le film d'une année au poids du corps
  var MONTEE = ['ascension-decor', 'ascension', 'ascension-son', 'montage'];
  function scenes(f) { return SCENES[f.genre](f).concat(f.montee || f.genre === 'tractions' ? MONTEE : [], 'lecteur').map(function (n) { return '/annee/' + n + '.js'; }); }
  document.getElementById('quitter').addEventListener('click', function () { window.versLApp('fermer'); });
  window.addEventListener('message', function recevoir(e) {
    if (e.source !== hote || !e.data || e.data.film !== 'faits') return; window.removeEventListener('message', recevoir);
    window.FAITS = e.data.faits; window.REGLAGES = e.data.reglages || {}; window.ASSEMBLAGES = {};
    charger(['/vendor/three-r160.min.js', '/js/modele.js', '/js/bilan-rendu.js']).then(function () { charges(FAITS); return charger(scenes(FAITS)); })
      .catch(function (x) { window.versLApp('repli', { raison: String(x && x.message || x) }); });
  });
  window.versLApp('present');
})();
