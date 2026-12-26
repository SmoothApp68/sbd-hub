// LE DÉPART DU FILM : il reçoit les faits de l'app (`film`, /js/annee-film.js), charge les scènes qu'ils demandent, et rien d'autre. Il ne calcule aucun chiffre.
(function () {
  var hote = window.parent;
  window.versLApp = function (genre, plus) { hote.postMessage(Object.assign({ film: genre }, plus || {}), window.location.origin === 'null' ? '*' : window.location.origin); };
  function charger(liste) {
    return Promise.all(liste.map(function (src) { return new Promise(function (ok, non) { var s = document.createElement('script'); s.async = false; s.src = src; s.onload = ok; s.onerror = function () { non(new Error(src)); }; document.body.appendChild(s); }); }));
  }
  // LA BARRE SE CHARGE COMME À LA SALLE (25/12/2026) : une seule règle, celle des écrans d'avant (`THRendu.planCharge`), avec les disques de la salle. Du plus gros, contre
  // la butée, au plus petit ; pour monter, on retire d'abord ce qui gêne. Par côté : `avant` (la barre de départ), dont les `garde` premiers restent, `plus` (ce qu'on enfile,
  // du plus gros au plus petit) et `revient[i]` (un disque retiré qui reprend sa place : il n'est pas gagné, il garde sa couleur).
  function recharger(x) {
    var gros = function (l) { return Math.max.apply(null, [0].concat(l)); }, p = THRendu.planCharge(x.de, x.a, x.barre, x.disques), sortis = p.off.slice();
    // un écart plus fin que les disques de la salle (une charge convertie de livres) se montre par le plus petit d'entre eux
    if (x.a > x.de && !p.add.length) p = { a: p.a, b: p.a, keep: p.a, off: [], add: [Math.min.apply(null, x.disques)] };
    return { avant: p.a, garde: p.keep.length, plus: p.add, revient: p.add.map(function (kg) { var i = sortis.indexOf(kg); if (i >= 0) sortis.splice(i, 1); return i >= 0; }),
      // le plus gros disque part, ou un plus gros arrive : la barre ne repose plus sur ses disques, elle attend sur deux cales
      cales: gros(p.keep) < gros(p.a.concat(p.b)) };
  }
  // la pile d'une machine se lit par le même kit
  function disques(x) { Object.assign(x, recharger(x)); }
  // le Winter Arc : la barre se recharge pareil. Un lest, lui, pend d'un seul tenant : on ajoute à ce qui pend déjà. `froids` : ce qui était là ; `chauds` : ce qu'on pose ; la
  // pile d'une machine.
  function chargesDuWinter(m) {
    if (m.genre === 'machine') m.pile = THRendu.pile(m.de, m.a, m.pas, m.nb);
    if (!m.disques) return;
    if (m.cotes === 2) { var r = recharger(m); m.froids = r.avant; m.garde = r.garde; m.revient = r.revient; m.cales = r.cales; m.chauds = m.a > m.de ? r.plus : []; }
    else { m.froids = THRendu.disquesPour(Math.max(0, m.de - m.barre), m.disques); m.chauds = m.a > m.de ? THRendu.disquesPour(m.a - m.de, m.disques) : []; }
    if (m.a > m.de && !m.chauds.length) m.chauds = [Math.min.apply(null, m.disques)];
  }
  function charges(f) {
    if (f.genre === 'hiver') { f.mouvements.forEach(chargesDuWinter); return; }
    [f.avance, f.charge].forEach(function (x) { if (x && x.genre === 'barre') disques(x); if (x && x.genre === 'pile') x.pile = THRendu.pile(x.de, x.a, x.pas, x.plaques); });
  }
  // chaque film a ses scènes ; le lecteur est le même
  var SCENES = {
    charges: function (f) { return ['statue-' + f.sexe, f.objet.genre, 'formes', 'objets', 'film', 'barres', 'ecran-ouverture', 'ecran-tonnes', 'ecran-muscle', f.avance.genre === 'pile' ? 'ecran-pile' : 'ecran-avance', 'ecran-medailles', 'ecran-charge', 'ecran-plaque', 'heros', 'son']; },
    poids: function () { return ['masse', 'masse-son']; },
    hiver: function () { return ['objets', 'hiver-decor', 'hiver', 'hiver-son']; },
    tractions: function (f) { return f.figure ? ['figure-' + f.sexe, 'figure'] : []; }
  };
  // la montée des tractions se pose au milieu des deux, ou fait à elle seule le film d'une année au poids du corps ; l'escale (le cardio dehors) aussi se pose au milieu
  var MONTEE = ['ascension-decor', 'ascension', 'ascension-son'];
  // la montagne est une image et un chemin : ni le relief ni le ciel des deux autres paysages
  function escale(e) { return !e ? [] : (e.decor === 'montagne' ? ['sommets'] : ['escale']).concat('escale-' + e.decor, 'escale-son'); }
  function scenes(f) { var m = f.montee || f.genre === 'tractions'; return ['signature'].concat(SCENES[f.genre](f), escale(f.escale), m ? MONTEE : [], m || f.escale ? ['montage'] : [], 'lecteur').map(function (n) { return '/annee/' + n + '.js'; }); }
  document.getElementById('quitter').addEventListener('click', function () { window.versLApp('fermer'); });
  window.addEventListener('message', function recevoir(e) {
    if (e.source !== hote || !e.data || e.data.film !== 'faits') return; window.removeEventListener('message', recevoir);
    window.FAITS = e.data.faits; window.REGLAGES = e.data.reglages || {}; window.ASSEMBLAGES = {};
    charger(['/vendor/three-r160.min.js', '/js/modele.js', '/js/bilan-rendu.js']).then(function () { charges(FAITS); return charger(scenes(FAITS)); })
      .catch(function (x) { window.versLApp('repli', { raison: String(x && x.message || x) }); });
  });
  window.versLApp('present');
})();
