// LE DÉPART DU FILM : il reçoit les faits de l'app (`film`, /js/annee-film.js), charge les scènes qu'ils demandent, et rien d'autre. Il ne calcule aucun chiffre.
(function () {
  var hote = window.parent, POIDS = { barre: ['avance', 'charge'] };
  window.versLApp = function (genre, plus) { hote.postMessage(Object.assign({ film: genre }, plus || {}), window.location.origin === 'null' ? '*' : window.location.origin); };
  function charger(liste) {
    return Promise.all(liste.map(function (src) { return new Promise(function (ok, non) { var s = document.createElement('script'); s.async = false; s.src = src; s.onload = ok; s.onerror = function () { non(new Error(src)); }; document.body.appendChild(s); }); }));
  }
  // les disques de chaque barre : ceux de la salle, composés par le kit des scènes du bilan (`THRendu.disquesPour`), par côté
  // et la pile de la machine, lue par le même kit (`THRendu.pile`)
  function disques(f) {
    if (f.avance.genre === 'pile') f.avance.pile = THRendu.pile(f.avance.de, f.avance.a, f.avance.pas, f.avance.plaques);
    POIDS.barre.forEach(function (k) { var x = f[k]; if (x.genre !== 'barre') return; x.avant = THRendu.disquesPour((x.de - x.barre) / 2, x.disques); x.plus = THRendu.disquesPour((x.a - x.de) / 2, x.disques); if (!x.plus.length) throw new Error('aucun disque ne dit cet écart'); });
    f.heros = Math.max.apply(null, f.charge.avant.concat(f.charge.plus)).toString().replace('.', ',') + ' KG';
  }
  function scenes(f) {
    return ['statue-' + f.sexe, f.objet.genre, 'formes', 'objets', 'film', 'barres', 'ecran-ouverture', 'ecran-tonnes', 'ecran-muscle', f.avance.genre === 'pile' ? 'ecran-pile' : 'ecran-avance', 'ecran-medailles', 'ecran-charge', 'ecran-plaque', 'heros', 'son', 'lecteur']
      .map(function (n) { return '/annee/' + n + '.js'; });
  }
  document.getElementById('quitter').addEventListener('click', function () { window.versLApp('fermer'); });
  window.addEventListener('message', function recevoir(e) {
    if (e.source !== hote || !e.data || e.data.film !== 'faits') return; window.removeEventListener('message', recevoir);
    window.FAITS = e.data.faits; window.REGLAGES = e.data.reglages || {}; window.ASSEMBLAGES = {};
    charger(['/vendor/three-r160.min.js', '/js/modele.js', '/js/bilan-rendu.js']).then(function () { disques(FAITS); return charger(scenes(FAITS)); })
      .catch(function (x) { window.versLApp('repli', { raison: String(x && x.message || x) }); });
  });
  window.versLApp('present');
})();
