// ONGLET « FILMER » À L'ESSAI — où poser le téléphone, par mouvement et matériel (jamais par exercice ni par personne).
// `angle` : 0 = face à toi, 90 = de côté, 180 = dans ton dos. `preuve` : `mesure` = essayé sur de vraies vidéos prises sous cet angle ;
// `deduit` = l'angle suit la règle générale, aucune vidéo de cet exercice n'a été essayée. Pas une technique : un angle de prise de vue.
// `biais` : barre chargée. Mesuré sur sept vidéos prises pile de côté : le disque passe devant le buste et le modèle dessine quand même
// un corps, sans le dire. Largeur des épaules à l'image, en longueurs de buste : 0 à 0,3 de côté, 0,4 et plus en diagonale.
(function (racine) {
  'use strict';
  var BIAIS = 0.36;
  var PLACEMENTS = {
    'developpe_epaules/barre': { lecture: 'pousser', angle: 45, metres: 2.5, preuve: 'deduit', barre: true, biais: BIAIS, dessus: 1.25,
      ou: 'En diagonale devant toi, à 2,5 m, à hauteur de poitrine.', pourquoi: 'Pile de côté, le disque cache tes épaules et ton visage en bas du mouvement.' },
    'tirage_vertical/aucun': { lecture: 'tirer_haut', angle: 0, metres: 2.5, preuve: 'mesure', dessus: 1.5,
      ou: 'Face à toi ou dans ton dos, à 2,5 m, à hauteur de hanche.', pourquoi: 'Tes mains sur la barre doivent rester dans l’image, bras tendus.' },
    'tirage_vertical/poulie': { lecture: 'tirer_haut', angle: 180, metres: 2, preuve: 'deduit', dessus: 1.5,
      ou: 'Dans ton dos, à 2 m, à hauteur d’épaule.', pourquoi: 'Devant, la machine te cache. De dos, on voit tes mains et tes épaules.' },
    'souleve_de_terre/barre': { lecture: 'soulever', angle: 45, metres: 3, preuve: 'deduit', barre: true, biais: BIAIS,
      ou: 'En diagonale devant toi, à 3 m, à hauteur de genou.', pourquoi: 'Pile de côté, le disque cache tes hanches et tes genoux en bas.' },
    'squat/barre': { lecture: 'descendre', angle: 135, metres: 2.5, preuve: 'mesure', barre: true, biais: BIAIS, pieds: true,
      ou: 'En diagonale derrière toi, à 2,5 m, à hauteur de hanche.', pourquoi: 'Pile de côté, le disque cache ton buste. On doit voir tes pieds.' },
    'hip_thrust/machine': { lecture: 'lever_hanches', angle: 60, metres: 2, preuve: 'deduit',
      ou: 'De côté, un peu vers tes pieds, à 2 m, à hauteur de hanche.', pourquoi: 'Choisis le côté où rien de la machine ne passe devant tes hanches.' },
    'leg_curl/machine': { lecture: 'plier_genoux', angle: 90, metres: 2, preuve: 'deduit', pieds: true,
      ou: 'De côté, à 2 m, à hauteur du banc.', pourquoi: 'Choisis le côté où les poids de la machine ne cachent pas ta jambe.' },
    'rowing/machine': { lecture: 'tirer_vers_soi', angle: 110, metres: 2, preuve: 'deduit',
      ou: 'De côté, un peu en arrière, à 2 m, à hauteur de poitrine.', pourquoi: 'On doit voir ton épaule et ta main du début à la fin.' },
    'gainage/aucun': { lecture: 'tenir', angle: 90, metres: 2, preuve: 'mesure', pieds: true,
      ou: 'De côté, à 2 m, posé au sol.', pourquoi: 'On doit te voir de l’épaule aux pieds.' }
  };
  // Un exercice sans fiche : la vidéo et la comparaison marchent, l'app ne lit pas le mouvement.
  var AUTRE = { lecture: null, angle: 90, metres: 2.5, preuve: 'deduit', ou: 'De côté, à 2,5 m, à hauteur de hanche.', pourquoi: 'Rien ne doit passer entre le téléphone et toi.' };
  function de(exo) { return PLACEMENTS[(exo && exo.mouvement) + '/' + (exo && exo.equipement)] || AUTRE; }

  // Le schéma vu de dessus : toi au centre (tu regardes vers le bas de l'image), le téléphone autour, ce qu'il voit en clair.
  var NS = 'http://www.w3.org/2000/svg';
  function trait(nom, attributs, texte) {
    var n = document.createElementNS(NS, nom);
    Object.keys(attributs).forEach(function (k) { n.setAttribute(k, attributs[k]); });
    if (texte) n.textContent = texte;
    return n;
  }
  function schema(vue) {
    var s = trait('svg', { viewBox: '0 0 320 250', class: 'schema', role: 'img', 'aria-label': 'Vu de dessus. ' + vue.ou });
    var x = 160, y = vue.angle > 100 ? 150 : 95, a = vue.angle * Math.PI / 180, r = 112;
    var tx = x + Math.sin(a) * r, ty = y + Math.cos(a) * r, nx = Math.cos(a), ny = -Math.sin(a);
    s.appendChild(trait('path', { d: 'M' + tx + ' ' + ty + 'L' + (x + nx * 46) + ' ' + (y + ny * 46) + 'L' + (x - nx * 46) + ' ' + (y - ny * 46) + 'Z', class: 'cone' }));
    if (vue.barre) {
      s.appendChild(trait('path', { d: 'M' + (x - 78) + ' ' + (y + 12) + 'H' + (x + 78), class: 'barre' }));
      [-72, -62, 62, 72].forEach(function (d) { s.appendChild(trait('rect', { x: x + d - 4, y: y - 14, width: 8, height: 52, rx: 3, class: 'disque' })); });
    }
    s.appendChild(trait('ellipse', { cx: x, cy: y, rx: 34, ry: 14, class: 'corps' }));
    s.appendChild(trait('circle', { cx: x, cy: y, r: 12, class: 'tete' }));
    s.appendChild(trait('path', { d: 'M' + (x - 6) + ' ' + (y + 17) + 'L' + x + ' ' + (y + 25) + 'L' + (x + 6) + ' ' + (y + 17), class: 'regard' }));
    s.appendChild(trait('rect', { x: tx - 17, y: ty - 4, width: 34, height: 8, rx: 3, class: 'tel', transform: 'rotate(' + (-vue.angle) + ' ' + tx + ' ' + ty + ')' }));
    s.appendChild(trait('text', { x: 10, y: 20 }, 'Vu de dessus'));
    s.appendChild(trait('text', { x: 310, y: 20, 'text-anchor': 'end' }, String(vue.metres).replace('.', ',') + ' m'));
    return s;
  }

  // Une phrase à la fois, lisible de loin. Rien ici que l'image ne montre pas (`THLecture.placement`).
  function phrase(cle, vue) {
    return {
      personne: 'Je ne te vois pas. Mets-toi en place.',
      loin: 'Tu es trop loin. Rapproche le téléphone.',
      pieds: 'Je ne vois pas tes pieds. Recule le téléphone.',
      bas: 'Le bas est coupé. Recule le téléphone.',
      haut: 'Il manque de la place en haut. Recule le téléphone.',
      bord: 'Tu sors sur le côté. Décale le téléphone.',
      cache: 'Quelque chose te cache. Décale le téléphone.',
      cote: 'Tu es pile de côté, le disque va te cacher. Décale le téléphone vers ' + (vue.angle > 90 ? 'l’arrière.' : 'l’avant.'),
      bon: 'Je te vois bien.'
    }[cle];
  }
  var api = { PLACEMENTS: PLACEMENTS, AUTRE: AUTRE, de: de, schema: schema, phrase: phrase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.THPlacements = api;
})(typeof window !== 'undefined' ? window : globalThis);
