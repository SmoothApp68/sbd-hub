'use strict';
// squelette.js — LA table des articulations du corps de l'app, au repos (cm ; x devant, y haut, z côté droit).
// Elle n'est pas dans le glTF : elle est DÉDUITE des 481 animations par `deduire-squelette.js` (moindres carrés sur 8 968
// poses ; résidus moyens 0,002 à 0,03 cm, max ≤ 0,05 cm hors cheville).
// Cheville : (−4,49 ; 7,06 ; 8,14) tant que 4 fichiers portaient un pied détaché (jusqu'à 5,1 cm) ; recollés au lot C1
// (corrections-C1/pieds.js), la déduction donne (−4,46 ; 7,07 ; 8,15) : 0,035 cm d'écart, la table suit.
// `tests/unit/anim-squelette.test.js` vérifie que la table n'a pas dérivé de la déduction (≤ 0,02 cm, ≤ 0,2°).

const OS = ['tronc', 'thorax', 'tete', 'cou_mi', 'cuisse_d', 'tibia_d', 'pied_d', 'bras_d', 'avbp_d', 'avbd_d', 'hanche_mi_d', 'genou_mi_d', 'cheville_mi_d',
  'epaule_mi_d', 'coude_mi_d', 'main_d', 'cuisse_g', 'tibia_g', 'pied_g', 'bras_g', 'avbp_g', 'avbd_g', 'hanche_mi_g', 'genou_mi_g', 'cheville_mi_g',
  'epaule_mi_g', 'coude_mi_g', 'main_g', 'omoplate_d', 'omoplate_g'];

// centres du côté droit ; le côté gauche est le miroir (z → −z)
const CENTRES = {
  rachis: [-3.00, 105.99, 0],
  cou: [-4.47, 144.50, 0],
  sterno: [2.50, 139.81, 2.00],
  epaule: [-2.67, 138.22, 16.82],
  coude: [-3.94, 109.90, 21.61],
  poignet: [1.40, 85.59, 26.46],
  hanche: [-0.53, 85.95, 8.44],
  genou: [-3.23, 44.99, 7.84],
  cheville: [-4.46, 7.07, 8.15]
};
// axes de charnière du côté droit (dans le repère du parent au repos) ; le gauche : (−x, −y, z) (vecteur axial au miroir)
const CHARNIERES = { coude: [-0.1445, 0.1626, 0.9761], genou: [0.0124, 0.0026, -0.9999] };

const miroirPoint = (p) => [p[0], p[1], -p[2]];
const miroirAxe = (a) => [-a[0], -a[1], a[2]];
function centre(nom, cote) { const c = CENTRES[nom]; return cote === 'g' ? miroirPoint(c) : c.slice(); }
function charniere(nom, cote) { const a = CHARNIERES[nom], l = Math.hypot(a[0], a[1], a[2]), u = a.map((x) => x / l); return cote === 'g' ? miroirAxe(u) : u; }

// les ARTICULATIONS du modèle : enfant ← parent, autour d'un centre. `mi` : l'os de peau à ½ (slerp) entre les deux.
// `torsion` : l'enfant ne diffère du parent que d'une rotation autour de l'axe coude → poignet (prono-supination).
function articulations() {
  const A = [
    { enfant: 'thorax', parent: 'tronc', centre: centre('rachis') },
    { enfant: 'tete', parent: 'thorax', centre: centre('cou'), mi: 'cou_mi' }
  ];
  ['d', 'g'].forEach((c) => {
    A.push({ enfant: 'omoplate_' + c, parent: 'thorax', centre: centre('sterno', c) });
    A.push({ enfant: 'bras_' + c, parent: 'omoplate_' + c, centre: centre('epaule', c), mi: 'epaule_mi_' + c });
    A.push({ enfant: 'avbp_' + c, parent: 'bras_' + c, centre: centre('coude', c), mi: 'coude_mi_' + c, charniere: charniere('coude', c) });
    A.push({ enfant: 'avbd_' + c, parent: 'avbp_' + c, centre: centre('coude', c), torsion: true });
    A.push({ enfant: 'main_' + c, parent: 'avbd_' + c, centre: centre('poignet', c) });
    A.push({ enfant: 'cuisse_' + c, parent: 'tronc', centre: centre('hanche', c), mi: 'hanche_mi_' + c });
    A.push({ enfant: 'tibia_' + c, parent: 'cuisse_' + c, centre: centre('genou', c), mi: 'genou_mi_' + c, charniere: charniere('genou', c) });
    A.push({ enfant: 'pied_' + c, parent: 'tibia_' + c, centre: centre('cheville', c), mi: 'cheville_mi_' + c });
  });
  return A;
}
const ARTICULATIONS = articulations();
const PAR_ENFANT = {}; ARTICULATIONS.forEach((a) => { PAR_ENFANT[a.enfant] = a; });
// l'axe de l'avant-bras (prono-supination), au repos
function axeAvantBras(c) { const e = centre('coude', c), p = centre('poignet', c), d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], l = Math.hypot(...d); return d.map((x) => x / l); }

module.exports = { OS, CENTRES, CHARNIERES, centre, charniere, ARTICULATIONS, PAR_ENFANT, axeAvantBras, miroirPoint, miroirAxe };
