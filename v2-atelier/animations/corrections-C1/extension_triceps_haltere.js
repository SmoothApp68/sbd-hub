#!/usr/bin/env node
'use strict';
// extension_triceps_haltere.js — lot C1, priorité 2 (JUGE.json).
// Consigne : toute la boucle, haltère vertical dans l'axe des avant-bras (rotation de 90°), mains l'une sur l'autre en cœur sous
// le disque du haut ; trajectoire inchangée (coudes vers le haut, descente derrière la nuque). Source : weighttraining.guide
// (seated dumbbell overhead triceps extension : haltère vertical, mains en cœur sous le disque).
//
// Méthode : prise « en diamant », main ouverte (main O) : chaque paume regarde vers le haut, vers le disque du haut
// (poignet en extension, comme on porte un plateau), les doigts vers l'avant et vers l'autre main (repos du corps : paume vers +x, doigts vers
// −y) ; les deux paumes côte à côte (5 cm de part et d'autre de l'axe) juste sous le disque du haut. À chaque image : l'axe de
// l'haltère = la direction moyenne des avant-bras d'origine (coude → poignet) ; le milieu des paumes = là où les poignets
// d'origine les portent (trajectoire et forme des bras inchangées) ; les bras sont reposés par l'IK de la fabrique (coude vers son pôle d'origine). L'haltère
// (mêmes trois pièces : poignée de 20 cm, disques de 7,5 cm à ±12 cm) est mis debout (axe y) et suit toujours la piste
// `haltere`, qui porte son centre : 8,5 cm sous le plat des paumes, entre elles.
const O = require('./outil.js');
const { M, P, S } = O;
const K = require('../fabrique/controles.js');

const PAUME = [2.9, 77.6, 26.5];          // le centre de la paume ouverte, main droite au repos (poignet + 8 cm vers les doigts)
let ECART = 6, SOUS_DISQUE = 3.5;   // demi-écart des paumes ; du plat des paumes au centre du disque du haut (2 + 1,5 cm)

function corriger(slug) {
  const tr = O.charger(slug);
  let phiPrec = null; const centres = [];
  const faire = (art) => {
    const m0 = P.cinematique(art), c0 = O.centres(m0);
    const A = [0, 1, 0], Z = [0, 0, 1];                           // l'haltère pend vertical, disque du haut sur les paumes
    const paC = (c) => (c === 'd' ? PAUME : S.miroirPoint(PAUME));
    // paume vers le haut (le disque) ; doigts dans le plan horizontal, à l'angle φ (0 = vers l'avant, 90 = vers l'autre main),
    // le même des deux côtés en miroir ; φ est cherché à chaque image : le poignet le moins incliné (leçon 7), près de l'image d'avant
    const Qc = (c, phi) => { const r = phi * Math.PI / 180; return M.qRepere([1, 0, 0], [0, -1, 0], A, [Math.cos(r), 0, (c === 'd' ? -1 : 1) * Math.sin(r)]); };
    const essai = (phi) => {
      const Pm = M.mul(['d', 'g'].map((c) => M.add(c0['poignet_' + c], M.qRot(Qc(c, phi), M.sub(paC(c), S.centre('poignet', c))))).reduce(M.add), 0.5);
      const a = O.clone(art), Qs = {};
      ['d', 'g'].forEach((c) => {
        const s = c === 'd' ? 1 : -1, Q = Qc(c, phi);
        const paume = M.add(Pm, M.mul(Z, s * ECART)), t = M.sub(paume, M.qRot(Q, paC(c)));
        const W = M.add(M.qRot(Q, S.centre('poignet', c)), t);
        const sh = c0['epaule_' + c], el = M.sub(c0['coude_' + c], sh), ax = M.norm(M.sub(W, sh));
        O.brasVers(a, c, W, M.norm(M.sub(el, M.mul(ax, M.dot(el, ax)))), Q);
        Qs[c] = { q: Q, t };
      });
      const an = K.anglesArticulaires(P.cinematique(a));
      const cout = Math.max(0, Math.abs(an.poignet_inclinaison_d) - 10) + (phiPrec === null ? 0 : 0.3 * Math.abs(phi - phiPrec));
      return { a, Qs, Pm, cout, phi };
    };
    let best = null;
    for (let f = -180; f <= 180; f += 5) { const e = essai(f); if (!best || e.cout < best.cout) best = e; }
    phiPrec = best.phi;
    const { a, Qs, Pm } = best;
    centres.push(M.add(Pm, M.mul(A, SOUS_DISQUE - 12)).map(M.r2));
    return a;
  };
  tr.art.images = tr.art.images.map(faire); tr.art.depart = faire(tr.art.depart); tr.art.fin = faire(tr.art.fin);
  // l'haltère : les trois mêmes pièces, debout (axe y) ; la piste `haltere` porte son centre à chaque image
  const pi = tr.meta.pistes.haltere, N = tr.art.images.length;
  pi.images = centres.slice(0, N); pi.depart = centres[N]; pi.fin = centres[N + 1];
  tr.meta.materiel.find((x) => x.type === 'machine').pieces.forEach((pc) => { pc.position = [0, pc.position[2], 0]; pc.axe = 'y'; });
  tr.meta.main = 'O';
  O.reposer(tr);
  return tr;
}
module.exports = { corriger, regler: (e) => { ECART = e; } };
if (require.main === module) {
  const s = 'extension_triceps_haltere', avant = O.charger(s), tr = corriger(s);
  O.finir(tr, s, { avant, cles: ['coude_d', 'epaule_flex_d'], note: 'Lot C1 (JUGE.json, priorité 2) : haltère debout (vertical : dans l\'axe des avant-bras bras en haut, pendu derrière la nuque en bas), tenu en diamant (main ouverte O, paumes côte à côte sous le disque du haut) au lieu d\'être tenu horizontal par la poignée ; même piste « haltere » (son centre) ; coudes et trajectoire des poignets inchangés. Les autres clés du bilan sont d\'avant la correction.' });
}
