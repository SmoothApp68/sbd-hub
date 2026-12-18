// v2/js/bilan-winter.js — le document-écran « Winter Arc » de « Ton année » en 3D (BILANS-V2 delta § Winter Arc, 12/12/2026).
//
// Sans WebGL : le contrat de la personne, en texte (départ → arrivée par mouvement qui a monté, puis sa phrase). Il dit `pret` avec
// `sans3d`, l'hôte le joue donc à l'horloge (`bilan3d.js`) ; la photo est l'image composée par l'hôte (`png: null`, comme la plaque sans 3D).
// Il ne calcule RIEN : `D.lignes` (`{ n, v }`), `D.sous` et `D.phrase` arrivent TOUT FAITS de `Annee.ecrans3D`. Aucun script ni style en ligne.
THBilanEcran.surDonnees(function (D) {
  'use strict';
  var doc = document;
  function el(balise, classe, texte) {
    var n = doc.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = String(texte);
    return n;
  }
  var tel = el('div', 'tel');
  tel.id = 'tel';
  var txt = el('div', 'txt');
  txt.appendChild(el('div', 'lab', D.lab || 'Winter Arc'));
  txt.appendChild(el('div', 'titre', D.titre || 'Ton contrat'));
  if (D.sous) txt.appendChild(el('div', 'sous-titre', D.sous));
  var liste = el('div', 'liste');
  (D.lignes || []).forEach(function (l) {
    var r = el('div', 'ligne');
    r.appendChild(el('div', 'n', l.n));
    r.appendChild(el('div', 'v', l.v));
    liste.appendChild(r);
  });
  txt.appendChild(liste);
  if (D.phrase) txt.appendChild(el('div', 'phrase', D.phrase));
  tel.appendChild(txt);
  tel.appendChild(el('div', 'pied', 'TRAINBASE'));
  doc.body.appendChild(tel);
  doc.body.classList.add('sans3d');
  window.__play = function () {};
  window.addEventListener('message', function (ev) {
    var d = ev.data || {};
    if (d.bilan === 'photo') THBilanEcran.dire('photo', { png: null });
  });
  THBilanEcran.dire('pret', { sans3d: true });
});
