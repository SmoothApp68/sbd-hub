/** @jest-environment node */
//
// 51-3 — « J'ai mal » (MOTEUR §9.20, delta 51-3).
//
//   · LA NEUTRALITÉ DÉCLARÉE, sur les 4 cas de `cas-51-3-j-ai-mal.json` (des
//     séances réelles d'Aurélien) : avec la marque, la ligne de la consigne est
//     celle qu'on aurait eue sans la séance douloureuse ; sans la marque, elle
//     recule ; la présence compte pour le rythme (N04) ;
//   · la zone suivante en reps (5 cas) et la condition de la carte (4 cas) ;
//   · la marque en séance : sur l'occurrence et chacune de ses séries, en base
//     par `lignes()`, avec l'occurrence (uuid) ; relue, une séance sépare deux
//     occurrences voisines ;
//   · le plan : l'occurrence marquée sans coach (I33), aucune consigne fondée
//     sur une séance marquée (I34), la carte de reprise et « Plus léger » par
//     le repli (I35) — et leurs violations forgées ;
//   · les phrases : la feuille, la phrase de sécurité, la carte sans question.
//
// 54-1 — LA CHARGE DU TEST SE COMPARE DE NOUVEAU. Le fichier n'emportait que
// les 10 dernières séances de chaque cas ; le pas de salle se mesure sur 24
// mois (§10.2), et le militaire n'avait plus son 25 kg. Le fichier porte
// désormais les séances des 24 mois qui précèdent `avant`, et la consigne se
// calcule avec l'équipement de l'exercice, comme l'app (`barre`).

require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Modele = require('../../v2/js/modele.js');

const CAS = require('./fixtures/cas-51-3-j-ai-mal.json');
const FANTOME = require('./fixtures/cas-49u2-fantome.json');
const F044 = FANTOME.cas.find((x) => x.id === 'F044');
const CONSIGNE = { etat: F044.consigne.etat, zone: F044.consigne.zone === null ? null : F044.consigne.zone.nom,
  palier: F044.consigne.palier, n: F044.consigne.n, ligne: F044.consigne.ligne, haut: F044.consigne.haut };

const tableau = (o, avecK) => (o === null || o === undefined ? null
  : avecK ? [o.charge, o.vise, o.k] : [o.charge, o.vise]);
const forme = (k) => {
  const z = M.zoneParCle(k.zone);
  return { zone: z === null ? null : [z.cle, z.bas, z.haut], etat: k.etat,
           ligne: tableau(k.ligne, false), haut: tableau(k.haut, true) };
};
// Les séances du cas, telles que le contrat les donne AVANT la règle : la
// neutralité se recalcule (`neutre` retiré), la marque reste.
const contrat = (c, marque) => c.seances.map((s) => {
  const x = Object.assign({}, s);
  delete x.neutre;
  if (marque === false) x.douleur = false;
  return x;
});
// 54-1 — LES 10 DERNIÈRES SÉANCES, pour les deux scénarios écrits sur l'ancien
// fichier : leur PRÉMISSE (aucun cran inférieur connu pour N03, aucun palier
// tenu en Mix pour N02) n'est vraie que sur ce décor. Sur 24 mois, N03 connaît
// 105 kg et N02 a tenu 110 × 6 en Mix le 05/12/2025 — le comportement juste,
// pas un écart : la règle de ces scénarios se teste donc sur leur décor d'origine.
const dixDernieres = (seances) => seances.slice(-10);
// L'équipement de l'exercice, comme l'app le passe (les quatre cas sont à la barre).
const OPTIONS = { equipement: 'barre' };
const consigneDe = (seances, avant) => M.consignePour(M.sansPalierRetenues(seances, OPTIONS), avant, OPTIONS);

// ══ 1. LA NEUTRALITÉ DÉCLARÉE ════════════════════════════════════════════════

// ══ 2. LA ZONE SUIVANTE, LA CARTE ════════════════════════════════════════════

// ══ 3. LES PHRASES ═══════════════════════════════════════════════════════════

// ══ 4. LA MARQUE EN SÉANCE, L'OCCURRENCE EN BASE ══════════════════════════════

const UUID = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');
function decor(slugs, n) {
  let k = 0;
  const id = () => UUID(++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  slugs.forEach((slug) => { se = S.ajouterExercice(se, slug, id, { series: n || 3 }); });
  return { se, id };
}
const QUAND = new Date('2026-10-05T10:30:00Z');
const faire = (se, i, j, kg, reps) => S.valider(S.modifierSerie(se, i, j, { charge_kg: kg, reps: reps }), i, j, QUAND);

describe('51-3 — la marque sur l’occurrence, et l’envoi', () => {
  test('une série non marquée part avec `douleur: false`, jamais absente', () => {
    let { se } = decor(['x']);
    se = faire(se, 0, 0, 100, 5);
    expect(S.lignes(se)[0].douleur).toBe(false);
  });

  test('⚠️ DISCRIMINANT — chaque série écrit l’uuid de son occurrence ; deux occurrences, deux uuid', () => {
    let { se } = decor(['x', 'x']);
    se = faire(se, 0, 0, 100, 5);
    se = faire(se, 1, 0, 80, 8);
    const l = S.lignes(se);
    const occ = l.map((r) => r.occurrence);
    expect(occ.every((o) => /^[0-9a-f-]{36}$/.test(o))).toBe(true);
    expect(occ[0]).not.toBe(occ[1]);
    expect('o-' + occ[0]).toBe(se.exercices[0].occurrence);
  });

  test('une occurrence sans uuid (exercice posé sans série) s’écrit NULL', () => {
    expect(S.uuidDOccurrence('o-x-0')).toBe(null);
    expect(S.uuidDOccurrence('o-' + UUID(7))).toBe(UUID(7));
    expect(S.uuidDOccurrence(null)).toBe(null);
  });

  test('`douleur` et `occurrence` sont déclarées : lues et écrites', () => {
    expect(S.COLONNES_SET).toEqual(expect.arrayContaining(['douleur', 'occurrence']));
  });
});

describe('51-3 — une séance relue sépare deux occurrences voisines', () => {
  const ligne = (id, occ, k, douleur) => ({ id, session_id: 'S', exercise_slug: 'x', rang: k, groupe_superset: null,
    type_serie: 'travail', charge_kg: 100, reps: 5, validee_a: '2026-10-01T10:00:00Z', occurrence: occ, douleur: !!douleur });
  const CAT = [{ slug: 'x', nom: 'X', mesure: 'charge_reps', charge: 'externe', muscles_primaires: [] }];

  test('⚠️ DISCRIMINANT — deux occurrences voisines en base : deux blocs au détail', () => {
    const plat = [ligne('a', UUID(1), 1), ligne('b', UUID(1), 2), ligne('c', UUID(2), 3), ligne('d', UUID(2), 4)];
    expect(Modele.construireBlocs(plat, CAT).map((b) => b.series.length)).toEqual([2, 2]);
  });

  test('NULL (importée, ou d’avant la colonne) : le regroupement par voisinage', () => {
    const plat = [ligne('a', null, 1), ligne('b', null, 2), ligne('c', null, 3)];
    expect(Modele.construireBlocs(plat, CAT)).toHaveLength(1);
  });

  test('reprise depuis la base : chaque occurrence retrouve son identifiant et sa marque', () => {
    const plat = [ligne('a', UUID(1), 1), ligne('b', UUID(2), 2, true)];
    const se = S.reprendre({ id: 'S', debut: '2026-10-01T09:00:00Z', statut: 'terminee' }, Modele.construireBlocs(plat, CAT));
    expect(se.exercices.map((e) => e.occurrence)).toEqual(['o-' + UUID(1), 'o-' + UUID(2)]);
    // « J'ai mal » est retiré : la colonne `douleur` n'est plus lue, la marque ne revient jamais.
    expect(se.exercices.map((e) => e.douleur === true)).toEqual([false, false]);
    // Renvoyée : les mêmes uuid, aucune marque.
    expect(S.lignes(se).map((r) => [r.occurrence, r.douleur])).toEqual([[UUID(1), false], [UUID(2), false]]);
  });
});

// ══ 5. LE PLAN : I33 À I35 ═══════════════════════════════════════════════════

// 47,5 kg, et pas 45 : 45 vaut exactement « 50 − 10 % », et une charge calculée
// à −10 % hors du repli passerait pour lui (la mutation (d) l'a montré).
const REPLI = { palier: 47.5, niveau: 6, debut: '2026-09-20T10:00:00Z', reps: [6, 6], ligne: [47.5, 6] };
const entreesDe = (se, extra) => Object.assign({
  seance: { id: 'S', debut: '2026-10-05T10:00:00Z', edition: false, exercices: se.exercices, reprises: se.reprises || null },
  consignes: { x: { consigne: CONSIGNE, contexte: F044.contexte, compteur: { compteur: 0, meilleur: { palier: 50, niveau: 5 } } } },
  reglage: 'normal', paris: [], catalogue: { x: { nom: 'Squat X' } }
}, extra || {});
const avecReprise = (e) => Object.assign({}, e, { consignes: { x: Object.assign({}, e.consignes.x, {
  reprise: { douleur: true, zone: 'mix', derniere: '2026-10-01T10:00:00Z', repli: REPLI },
  douleurs: ['2026-10-01T10:00:00Z'] }) } });
const erreursDe = (p, e, inv) => T.verifierPlan(p, e).erreurs.filter((x) => x.indexOf(inv + ' —') === 0);
const copie = (o) => JSON.parse(JSON.stringify(o));

// ══ 6. 51-3 BIS (D4) — LA MARQUE SE POSE AU CHOIX ═════════════════════════════

describe('« J’ai mal » est retiré du produit', () => {
  const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8');
  test('aucun appelant ne passe plus le geste ', () => {
    ['v2/js/app.js', 'v2/js/assistant.js', 'v2/js/rendu.js'].forEach((f) => expect(lire(f)).not.toMatch(/surJaiMal|rendreFeuilleDouleur|feuilleDouleur/));
  });
  test('les fonctions de la douleur n\'existent plus dans la séance, et une série `douleur: true` reste neutre', () => {
    ['occurrenceDouloureuse', 'marquerDouleur', 'retirerDouleur'].forEach((f) => expect(S[f]).toBeUndefined());
    expect(S.occurrenceSansCoach({ douleur: true, series: [{ douleur: true }] })).toBe(false);
  });
  test('la réponse santé est la ligne d’urgence, dans l’assistant et dans la fonction', () => {
    const ligne = 'Douleur à la poitrine, qui irradie, essoufflement inhabituel, palpitations, malaise, engourdissement, perte de force soudaine : arrête et consulte.';
    expect(lire('v2/js/assistant.js')).toContain(ligne);
    expect(lire('supabase/functions/demander-coach/index.ts')).toContain(ligne);
  });
});
