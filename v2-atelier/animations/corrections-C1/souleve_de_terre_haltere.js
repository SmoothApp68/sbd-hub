#!/usr/bin/env node
'use strict';
// souleve_de_terre_haltere.js — lot C1, priorité 2 (JUGE.json).
// Consigne : bas (Fin) : genou de 95° à ~65-70°, hanches reculées et ~10 cm au-dessus des genoux, buste ~45°, haltères le long
// des jambes à mi-tibia ; départ debout inchangé. Sources : Muscle & Strength (dumbbell deadlift), StrongFirst (charnière :
// hanches en arrière, au-dessus des genoux).
// Méthode (charniere.poserBrasPendants) : au bas, le bassin recule de 14 cm et monte de 6 cm, le buste se penche de 16° de plus
// (recherche sur la Fin : genou 67°, buste 55°, hanches 15 cm au-dessus des genoux, poignée à 28 cm du sol (mi-tibia) et à 3 cm
// de la verticale du milieu du pied ; un buste à 45° mettait les haltères 14 cm derrière les talons) ; jambes par l'IK
// (chevilles fixes) ; les bras pendent comme à l'origine (même forme, même orientation), les haltères suivent les mains.
// k = smoothstep(0,45 ; 1 ; descente relative de la main) : le haut et le départ ne bougent pas.
const O = require('./outil.js');
const Ch = require('./charniere.js');
const { P } = O;
const D = { dx: -14, dy: 6, dth: 16, del: 0 };

function corriger(slug) {
  const tr = O.charger(slug);
  const y = (a) => O.pointDePrise(P.cinematique(a), 'd', 'D')[1];
  const yh = y(tr.art.depart), yb = y(tr.art.fin);
  const faire = (a) => Ch.poserBrasPendants(a, D, O.smooth(0.45, 1, (yh - y(a)) / (yh - yb)));
  tr.art.images = tr.art.images.map(faire); tr.art.depart = faire(tr.art.depart); tr.art.fin = faire(tr.art.fin);
  O.reposer(tr);
  return tr;
}
module.exports = { D, corriger };
if (require.main === module) {
  const s = 'souleve_de_terre_haltere', avant = O.charger(s), tr = corriger(s);
  O.finir(tr, s, { avant, cles: ['genou_d', 'hanche_d', 'tronc_deg'], note: 'Lot C1 (JUGE.json, priorité 2) : bas (Fin) en charnière : hanches reculées de 14 cm et relevées de 6 cm, buste 16° plus penché (genou ~95° → ~67°, hanches ~15 cm au-dessus des genoux, poignées à mi-tibia au-dessus du milieu du pied) ; départ debout inchangé. Les autres clés du bilan sont d\'avant la correction.' });
}
