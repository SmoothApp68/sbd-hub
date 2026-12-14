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

describe('51-3 — une séance marquée est neutre (les 4 cas d’Aurélien)', () => {
  test('le fichier : 4 cas, chacun une seule séance douloureuse, la dernière', () => {
    expect(CAS.neutralite).toHaveLength(4);
    CAS.neutralite.forEach((c) => {
      expect(c.seances.filter((s) => s.douleur)).toHaveLength(1);
      expect(c.seances[c.seances.length - 1].douleur).toBe(true);
    });
  });

  CAS.neutralite.forEach((c) => {
    test(c.id + ' — ' + c.titre, () => {
      const avec = forme(consigneDe(contrat(c), c.avant));
      const sans = forme(consigneDe(contrat(c).filter((s) => !s.douleur), c.avant));
      const nonMarquee = forme(consigneDe(contrat(c, false), c.avant));
      // 154 (MOTEUR §9.26, 24/10/2026) — L'EFFORT VISÉ : sur N01 et N02, la dernière série (réserve sous la visée) ne fait plus
      // monter sur sa foi : le test (125 kg, 97,5 kg) n'est plus proposé, `test_propose` devient `progression` sans ligne
      // haute, le reste du cas ne bouge pas. Le fichier ne se retouche pas ; l'écart est nommé, et il est exact.
      const sansTest = (ref) => (['N01', 'N02'].indexOf(c.id) >= 0 && ref.etat === 'test_propose'
        ? Object.assign({}, ref, { etat: 'progression', haut: null }) : ref);
      // 13/12/2026 (zones 9-12) : N04, le test visait 8 reps au cran du dessus ; le bas de la zone suivante est 7 (la charge ne change pas).
      const reps13 = (ref) => (c.id === 'N04' && ref.haut ? Object.assign({}, ref, { haut: [ref.haut[0], ref.haut[1] - 1, ref.haut[2]] }) : ref);
      // 13/12/2026 (C6, I68 amendé, ATTENDU INVERSÉ) : N04, 20 kg → 25 kg = +25 % (9 reps d'écart) : à 15 reps atteintes, 15 − 9 = 6 reps à 25 kg,
      // sous le plancher du test (7). Le test n'est plus proposé : les reps montent d'abord (20 × 16), aucune ligne haute. La neutralité (la ligne
      // avec la marque = la ligne sans la séance) et le recul sans la marque se lisent comme avant.
      // Non marquée (15 kg, +33 % vers 20 kg, 12 reps d'écart) : même inversion, les reps montent à 18 (le haut + 6).
      const tenable = (ref, vise) => (c.id === 'N04' && ref.etat === 'test_propose'
        ? Object.assign({}, ref, { etat: 'progression', haut: null, ligne: [ref.ligne[0], vise] }) : ref);
      expect(avec).toEqual(tenable(reps13(sansTest(c.attendu)), 16));
      expect(sans).toEqual(sansTest(c.sans_la_seance_douloureuse));
      // 20/11/2026 (« Capacité tenue », MOTEUR §9.26 delta, I252) — non marquées, N01 (95 × 8 à RPE 9, R = 1) et N02 (95 × 7 à RPE 10) tiennent leur
      // capacité (reps + R ≥ 5 + 2) : la garde de 154 n'a plus lieu, le test revient. N02 : celui du fichier (97,5 kg). N01 : 105 kg et non 100, le double
      // cran du dépassement (186 : 8 reps, 3 au-dessus du haut de la zone), écrit après le fichier ; l'écart est nommé à sa valeur exacte.
      const capacite = (ref) => (c.id === 'N01' ? Object.assign({}, ref, { haut: [100, 3, 1] }) : ref);
      expect(nonMarquee).toEqual(tenable(reps13(capacite(c.si_elle_n_etait_pas_marquee)), 18));
      // LA PROPRIÉTÉ : la ligne avec la marque = la ligne sans la séance…
      // C6 : N04 « avec » est une progression (les reps montent, 16), « sans » une reprise courte (12) ; la CHARGE, elle, est la même (la neutralité porte sur la charge).
      expect(c.id === 'N04' ? avec.ligne[0] : avec.ligne).toEqual(c.id === 'N04' ? sans.ligne[0] : sans.ligne);
      // …et sans la marque, elle aurait reculé.
      expect(nonMarquee.ligne[0]).toBeLessThan(avec.ligne[0]);
    });
  });

  test('⚠️ DISCRIMINANT — N04 : la présence compte pour le rythme (avec elle, pas de reprise)', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N04');
    // C6 : le cran de N04 (+25 %) est intenable, la consigne avec la présence est « progression » (les reps montent), plus « test_propose » ; le contraste avec la reprise reste.
    expect(consigneDe(contrat(c), c.avant).etat).toBe('progression');
    expect(consigneDe(contrat(c).filter((s) => !s.douleur), c.avant).etat).toBe('reprise_courte');
  });

  test('la séance marquée reste au contrat, neutre et marquée, sans palier', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const r = M.sansPalierRetenues(contrat(c), {});
    const d = r.filter((s) => s.douleur)[0];
    expect([d.neutre, d.palier, d.douleur]).toEqual([true, null, true]);
    expect(r).toHaveLength(c.seances.length);
  });

  test('le contrat lit la marque sur les séries brutes (une seule suffit)', () => {
    const g = (debut, douleur) => ({ seance: { debut }, series: [
      { id: 'a', rang: 1, charge_kg: 100, reps: 5, type_serie: 'travail' },
      { id: 'b', rang: 2, charge_kg: 100, reps: 5, type_serie: 'travail', douleur: douleur }] });
    const s = M.contratDe([g('2026-09-01T10:00:00Z', false), g('2026-09-08T10:00:00Z', true)], null, 'charge_reps', {});
    expect(s.map((x) => !!x.douleur)).toEqual([false, true]);
    expect(s[1].neutre).toBe(true);
    expect(M.seanceDouloureuse([{ douleur: false }, { douleur: true }])).toBe(true);
    expect(M.seanceDouloureuse([{}, { douleur: false }])).toBe(false);
  });
});

// ══ 2. LA ZONE SUIVANTE, LA CARTE ════════════════════════════════════════════

describe('51-3 — la zone suivante en reps et la condition de la carte', () => {
  CAS.zone_plus_de_reps.forEach((c) => {
    // 13/12/2026 : `volume` n'est plus une zone (quatre zones) : la suivante d'hypertrophie est series_longues.
    test(c.zone + ' → ' + c.attendu, () => { expect(M.zonePlusDeReps(c.zone)).toBe(c.attendu === 'volume' ? 'series_longues' : c.attendu); });
  });
  test('une zone inconnue n’a pas de suivante', () => { expect(M.zonePlusDeReps('x')).toBe(null); });

  CAS.carte_reprise.forEach((c) => {
    test('carte — ' + c.titre, () => { expect(M.carteReprise(c.douleurs)).toBe(c.attendu); });
  });

  // Le meilleur du compteur (§12.9) : ici celui de la dernière séance tenue,
  // 120 kg — le cas ne porte pas de paris, donc pas de compteur rejoué.
  const MEILLEUR = { palier: 120, niveau: 5 };

  // 53-1 (MOTEUR §9.10) — « PLUS LÉGER » EST UN CHANGEMENT DE ZONE : la charge
  // se REPORTE, par la même fonction que la correction à l'étiquette — la plus
  // basse de la charge déjà tenue dans la zone suivante (90 jours) et de
  // l'estimation, au bas de la zone. Avant 53-1 : le repli de §14.5 (110 × 6
  // ici, avec un meilleur), sinon celui de la reprise longue (115 × 6, sans).
  test('la reprise, figée avec la consigne : la zone suivante et le REPORT (§9.10) vers cette zone', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const se = M.sansPalierRetenues(contrat(c), {});
    const k = M.consignePour(se, c.avant, {});
    const r = M.reprisePour(se, c.avant, k, MEILLEUR);
    expect([r.douleur, r.zone, r.derniere]).toEqual([true, 'mix', c.seances[c.seances.length - 1].debut]);
    // 110 kg × 6, déjà tenu en Mix : plus bas que l'estimation depuis 120 × 5.
    expect(r.repli).toEqual({ source: 'report', palier: 120, ligne: [110, 6] });
  });

  test('⚠️ DISCRIMINANT — sans meilleur (aucun compteur) : le même report, le compteur n’y entre pas', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const se = M.sansPalierRetenues(contrat(c), {});
    const k = M.consignePour(se, c.avant, {});
    const r = M.reprisePour(se, c.avant, k, null);
    // Avant 53-1 : 115 × 6, le cran en dessous de la reprise longue.
    expect(r.repli).toEqual({ source: 'report', palier: 120, ligne: [110, 6] });
    expect(M.repliDeReprise(120, 115)).toBe(115);
    expect(M.repliDeReprise(120, 100)).toBe(120);
  });

  // 51-3 bis (D3) — « PLUS LÉGER » TOUJOURS PROPOSÉ : sans report (un lest, ici),
  // les replis d'avant — celui de §14.5, sinon celui de la reprise longue (§9.9),
  // par LEURS fonctions.
  test('⚠️ DISCRIMINANT — sans report (un lest) : le repli de §14.5, sinon celui de la reprise longue', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const se = M.sansPalierRetenues(contrat(c), { equipement: 'lest' });
    const k = M.consignePour(se, c.avant, { equipement: 'lest' });
    const avec = M.reprisePour(se, c.avant, k, MEILLEUR, { equipement: 'lest' });
    expect(avec.repli).toEqual(M.repliEscalier(se, c.avant, MEILLEUR, 'mix'));
    expect(avec.repli.ligne).toEqual([110, 6]);
    const sans = M.reprisePour(se, c.avant, k, null, { equipement: 'lest' });
    expect(sans.repli).toEqual({ source: 'reprise_longue', palier: 120, ligne: [M.repliDeReprise(120, 115), 6] });
  });

  test('« Plus léger » est TOUJOURS proposé : les 4 cas réels, avec ou sans meilleur', () => {
    CAS.neutralite.forEach((c) => {
      const se = M.sansPalierRetenues(contrat(c), { equipement: 'barre' });
      const k = M.consignePour(se, c.avant, { equipement: 'barre' });
      [null, { palier: k.palier, niveau: k.niveau }].forEach((m) => {
        const r = M.reprisePour(se, c.avant, k, m, { equipement: 'barre' });
        expect([c.id, M.carteRepriseTextes('X', k, r).choix.map((q) => q.cle)]).toEqual([c.id, ['avant', 'leger', 'sans']]);
      });
    });
  });

  test('le militaire à 20 kg : 15 kg × 15 depuis 255 (le report compte la réserve visée)', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N04');
    const se = M.sansPalierRetenues(contrat(c), { equipement: 'barre' });
    const k = M.consignePour(se, c.avant, { equipement: 'barre' });
    expect(M.reprisePour(se, c.avant, k, null, { equipement: 'barre' }).repli.ligne).toEqual([20, 13]);   // 13/12/2026 (zones 9-12 : 13 reps au bas de Séries longues, la charge tient) ; 255 bis : « Plus léger » ne monte JAMAIS les reps (l'allègement est le but, 20 → 15 reste 15 × 15) ; 255 : le report compte la réserve visée (1 en séries longues) : 19,6 estimé, au cran inférieur de l’appareil
  });

  // 51-3 ter (D5, §20 bis) — le libellé ne contredit jamais son chiffre.
  test('le libellé suit son chiffre (militaire, 20 kg × 13 depuis les zones 9-12 : la charge tient, « Plus de reps » seul ; « Plus léger » quand la charge baisse est tenu par le test suivant)', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N04');
    const se = M.sansPalierRetenues(contrat(c), { equipement: 'barre' });
    const k = M.consignePour(se, c.avant, { equipement: 'barre' });
    const r = M.reprisePour(se, c.avant, k, null, { equipement: 'barre' });
    expect(k.ligne.charge).toBe(20);
    const t = M.carteRepriseTextes('Développé Militaire (Barre)', k, r);
    // 255 : la charge baisse maintenant (le report compte la réserve visée) : le libellé le dit, « Plus léger » — il suit son chiffre.
    expect(t.choix.map((q) => q.texte)).toEqual(['Comme avant : 20\u00a0kg\u00a0×\u00a016',   // C6 : cran intenable, les reps montent d'abord (16, plus 12)
      
      'Plus de reps : 20\u00a0kg\u00a0×\u00a013', 'Sans coach cette fois']);   // la charge ne baisse plus : « Plus léger » est tenu par le test suivant
    expect(t.choix.map((q) => q.cle)).toEqual(['avant', 'leger', 'sans']);
  });

  test('« Plus léger » ne se dit que si la charge baisse — et la charge inconnue est plus basse par définition', () => {
    const k = { ligne: { charge: 100, vise: 5 } };
    const r = (charge) => ({ source: 'reprise_longue', palier: 100, ligne: [charge, 6] });
    expect(M.texteRepriseLeger(r(95), k)).toMatch(/^Plus léger, plus de reps : 95/);
    expect(M.texteRepriseLeger(r(100), k)).toMatch(/^Plus de reps : 100/);
    expect(M.texteRepriseLeger(r(102.5), k)).toMatch(/^Plus de reps : 102,5/);
    expect(M.texteRepriseLeger(r(null), k)).toMatch(/^Plus léger, plus de reps : le cran en dessous/);
  });

  test('sans cran connu, la charge ne s’invente pas : « le cran en dessous »', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N03');
    const se = M.sansPalierRetenues(dixDernieres(contrat(c)), {});
    const k = M.consignePour(se, c.avant, {});
    const r = M.reprisePour(se, c.avant, k, null);
    expect(r.repli.ligne).toEqual([null, 6]);
    expect(M.texteRepriseLeger(r.repli, k)).toBe('Plus léger, plus de reps : le cran en dessous\u00a0×\u00a06');
  });

  test('pas de carte sans séance douloureuse en dernier, ni sans consigne', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const se = M.sansPalierRetenues(contrat(c, false), {});
    expect(M.reprisePour(se, c.avant, M.consignePour(se, c.avant, {}), MEILLEUR)).toBe(null);
    const se2 = M.sansPalierRetenues(contrat(c), {});
    expect(M.reprisePour(se2, c.avant, null, MEILLEUR)).toBe(null);
  });

  // 53-1 — sans charge tenue en Mix, le report part de l'ESTIMATION depuis
  // 120 × 4, au cran inférieur : 100 × 6 depuis 255 (112,5 avant que la réserve visée soit comptée ; avant 53-1 : 115 × 6, la reprise longue).
  test('⚠️ DISCRIMINANT — sans palier tenu dans la zone suivante (N02) : le report estimé, trois choix', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N02');
    const se = M.sansPalierRetenues(dixDernieres(contrat(c)), {});
    const k = M.consignePour(se, c.avant, {});
    const r = M.reprisePour(se, c.avant, k, { palier: 120, niveau: 5 });
    expect(M.repliEscalier(se, c.avant, { palier: 120, niveau: 5 }, 'mix')).toBe(null);
    expect([r.repli.source, r.repli.ligne]).toEqual(['report', [100, 6]]);
    expect(M.carteRepriseTextes('Développé Couché (Barre)', k, r).choix.map((q) => q.cle)).toEqual(['avant', 'leger', 'sans']);
  });
});

// ══ 3. LES PHRASES ═══════════════════════════════════════════════════════════

describe('51-3 — les phrases de §9.20', () => {
  test('la feuille « J’ai mal » : le titre, la phrase, quatre choix, la phrase de sécurité telle quelle', () => {
    const f = M.feuilleDouleur('Squat (Barre)');
    expect(f.titre).toBe('Squat (Barre) : tu as mal');
    expect(f.phrase).toBe('Pour aujourd’hui, Squat (Barre) est sans coach : il ne comptera pas comme un recul.');
    expect(f.choix.map((q) => q.texte)).toEqual(['Alléger', 'Changer de position', 'Un frère', 'Arrêter cet exercice']);
    expect(f.securite).toBe('Si la douleur est vive, est encore là le lendemain matin ou augmente d’une semaine à l’autre, demande l’avis d’un kiné ou d’un médecin.');
    expect(f.securite).not.toMatch(/sur 10/);
  });

  test('aucun diagnostic, aucune localisation, aucun conseil médical : rien d’autre que la sécurité', () => {
    const f = M.feuilleDouleur('X');
    const tout = [f.titre, f.phrase, f.securite].concat(f.choix.map((q) => q.texte + ' ' + (q.sous || ''))).join(' ');
    expect(tout).not.toMatch(/tendin|entorse|déchir|inflamm|genou|épaule|dos|glace|anti-?inflam|repos complet/i);
  });

  test('la carte de reprise : trois choix, sans question', () => {
    const c = CAS.neutralite.find((x) => x.id === 'N01');
    const se = M.sansPalierRetenues(contrat(c), {});
    const k = M.consignePour(se, c.avant, {});
    const t = M.carteRepriseTextes('Squat (Barre)', k, M.reprisePour(se, c.avant, k, { palier: 120, niveau: 5 }));
    expect(t.titre).toBe('Squat (Barre)\u00a0: tu as noté une douleur.');      // 20/11/2026 : sans « on » ni « hier » ; la date quand on la connaît
    expect(M.carteRepriseTextes('Squat', k, M.reprisePour(se, c.avant, k, { palier: 120, niveau: 5 }), { jour: '2026-11-12' }).titre)
      .toBe('Squat\u00a0: tu as noté une douleur le 12\u00a0nov.');
    expect(M.carteRepriseTextes('Squat', k, null, { jour: '2026-11-01' }).titre).toBe('Squat\u00a0: tu as noté une douleur le 1er\u00a0nov.');
    expect(JSON.stringify(t)).not.toMatch(/hier|\bon fait\b/i);
    expect(t.phrase).toBe('On reprend comme tu veux. Tu peux toujours changer d’avis depuis l’étiquette de l’exercice.');
    expect(t.choix.map((q) => q.texte)).toEqual(['Comme avant : 120 kg × 5',
      'Plus léger, plus de reps : 110 kg × 6', 'Sans coach cette fois']);
    expect([t.titre, t.phrase].concat(t.choix.map((q) => q.texte)).join(' ')).not.toMatch(/\?/);
  });
});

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
    expect(se.exercices.map((e) => S.occurrenceDouloureuse(e))).toEqual([false, false]);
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

describe('51-3 — I33 : une occurrence marquée est sans coach', () => {
  test('violation forgée : une ligne du coach sur une occurrence marquée → I33', () => {
    let { se } = decor(['x']);
    const e = entreesDe(se);
    const p = copie(T.planDeSeance(e));
    p.exercices[0].douleur = true;
    expect(erreursDe(p, e, 'I33').join(' ')).toMatch(/occurrence marquée « douleur » : une consigne/);
  });
});

describe('51-3 — I34 : une consigne ne lit jamais une séance marquée', () => {
  test('violation forgée : la ligne fondée sur une séance marquée → I34', () => {
    const { se } = decor(['x']);
    const e = entreesDe(se, { consignes: { x: { consigne: Object.assign({}, CONSIGNE, { fondement: { date: '2026-10-01T10:00:00Z' } }),
      contexte: F044.contexte, douleurs: ['2026-10-01T10:00:00Z'] } } });
    expect(erreursDe(T.planDeSeance(e), e, 'I34').join(' ')).toMatch(/se fonde sur une séance marquée/);
  });

  test('une séance marquée qui ne fonde rien : I34 se tait', () => {
    const { se } = decor(['x']);
    const e = entreesDe(se, { consignes: { x: { consigne: Object.assign({}, CONSIGNE, { fondement: { date: '2026-09-20T10:00:00Z' } }),
      contexte: F044.contexte, douleurs: ['2026-10-01T10:00:00Z'] } } });
    expect(erreursDe(T.planDeSeance(e), e, 'I34')).toEqual([]);
  });
});

describe('51-3 — I35 : la carte de reprise, et « Plus léger » par le repli', () => {
  // 51-3 bis — le repli de la reprise longue : sa ligne, sans ligne haute, et
  // PAS un repli d'escalier (I22 ne le juge pas contre le meilleur du compteur).
  const REPLI_LONGUE = { source: 'reprise_longue', palier: 50, ligne: [47.5, 6] };
  test('⚠️ DISCRIMINANT — « Plus léger » par le repli de la reprise longue : sa ligne, sans ligne haute, le plan juste', () => {
    let { se } = decor(['x']);
    se = S.choisirReprise(se, 'x', { choix: 'leger', repli: REPLI_LONGUE });
    const e = avecReprise(entreesDe(se));
    e.consignes.x.compteur = { compteur: 0, meilleur: null };
    const p = T.planDeSeance(e);
    const k = p.exercices[0].consigne;
    expect([k.ligne.charge, k.ligne.vise, k.haut, k.repli]).toEqual([47.5, 6, null, undefined]);
    expect(k.plusLegere).toEqual({ source: 'reprise_longue', palier: 50 });
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('la dernière séance marquée : la carte, trois choix, sans question ; le plan est juste', () => {
    const { se } = decor(['x']);
    const e = avecReprise(entreesDe(se));
    const p = T.planDeSeance(e);
    const k = p.exercices[0].carteReprise;
    expect(k.titre).toBe('Squat X\u00a0: tu as noté une douleur.');      // sans le jour noté dans les entrées : la phrase se tait sur la date
    const pd = T.planDeSeance(Object.assign({}, e, { douleurs: { x: ['2026-09-20', '2026-10-01'] } }));
    expect(pd.exercices[0].carteReprise.titre).toBe('Squat X\u00a0: tu as noté une douleur le 1er\u00a0oct.');   // 20/11/2026 : daté (le dernier jour noté, avant la séance), sans « hier » ni « on »
    expect(k.choix.map((q) => q.cle)).toEqual(['avant', 'leger', 'sans']);
    expect([k.zone, k.repli]).toEqual(['mix', REPLI]);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('un choix fait dans la séance : la carte se retire', () => {
    let { se } = decor(['x']);
    se = S.choisirReprise(se, 'x', { choix: 'avant' });
    const p = T.planDeSeance(avecReprise(entreesDe(se)));
    expect(p.exercices[0].carteReprise).toBe(null);
    expect(p.exercices[0].consigne.ligne.charge).toBe(CONSIGNE.ligne.charge);
  });

  test('⚠️ DISCRIMINANT — « Plus léger » : la consigne prend la ligne du repli, rien d’autre', () => {
    let { se } = decor(['x']);
    se = S.choisirReprise(se, 'x', { choix: 'leger', repli: REPLI });
    const e = avecReprise(entreesDe(se));
    const p = T.planDeSeance(e);
    expect([p.exercices[0].consigne.ligne.charge, p.exercices[0].consigne.ligne.vise]).toEqual([47.5, 6]);
    expect(p.exercices[0].consigne.haut).toBe(null);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('violation forgée : « Plus léger » à une autre charge que le repli → I35', () => {
    let { se } = decor(['x']);
    se = S.choisirReprise(se, 'x', { choix: 'leger', repli: REPLI });
    const e = avecReprise(entreesDe(se));
    const p = copie(T.planDeSeance(e));
    p.exercices[0].consigne.ligne.charge = 45;
    expect(erreursDe(p, e, 'I35').join(' ')).toMatch(/« Plus léger » pose 45, le repli est à 47.5/);
  });

  test('violations forgées : une carte sans dernière séance marquée, une carte qui questionne → I35', () => {
    const { se } = decor(['x']);
    const e = avecReprise(entreesDe(se));
    const p = copie(T.planDeSeance(e));
    p.exercices[0].carteReprise.titre += ' ?';
    expect(erreursDe(p, e, 'I35').join(' ')).toMatch(/pose une question/);
    const sansMarque = entreesDe(se);
    const p2 = copie(T.planDeSeance(e));
    expect(erreursDe(p2, sansMarque, 'I35').join(' ')).toMatch(/sans dernière séance marquée/);
  });
});

// ══ 6. 51-3 BIS (D4) — LA MARQUE SE POSE AU CHOIX ═════════════════════════════

describe('51-3 bis — la marque se pose au choix, jamais à l’ouverture de la feuille', () => {
  const fs = require('fs');
  const path = require('path');
  const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const corps = APP.match(/^  function rendreFeuilleDeviation\b[\s\S]*?^  }/m)[0];

  test('⚠️ DISCRIMINANT — ouvrir « J’ai mal » ne marque rien : la porte n’ouvre que la feuille', () => {
    const porte = corps.match(/var jaiMal = function \(iExo\) \{[\s\S]*?\n    \};/)[0];
    expect(porte).not.toMatch(/marquerDouleur|apresGeste/);
    expect(porte).toMatch(/feuille = \{ quoi: 'douleur'/);
  });

  test('chacun des quatre choix marque, AVANT d’agir (le frère compris)', () => {
    const feuilleDouleur = corps.slice(corps.indexOf("if (quoiFeuille === 'douleur')"), corps.indexOf("if (quoiFeuille === 'freres')"));
    const surChoix = feuilleDouleur.slice(feuilleDouleur.indexOf('surChoix'));
    expect(surChoix.indexOf('Seance.marquerDouleur(seance, cibleExo)')).toBeGreaterThan(-1);
    expect(surChoix.indexOf('Seance.marquerDouleur')).toBeLessThan(surChoix.indexOf("cle === 'frere'"));
  });
});

describe('202 — I113 : la douleur répétée (2 séances avec douleur en 42 jours ou plus)', () => {
  const planAvec = (nb, frere) => {
    const { se } = decor(['x']);
    const e = avecReprise(entreesDe(se));
    e.nbDouleurs = nb === undefined ? {} : { x: nb };
    if (frere) e.freresDeReprise = { x: frere };
    return { e, p: T.planDeSeance(e) };
  };
  const PHRASE = (n) => n + 'ᵉ séance avec douleur sur cet exercice en 6 semaines. Si ça revient, un kiné peut chercher pourquoi.';

  test('1 marque : la carte d’avant (« Comme avant » en premier), aucune phrase du kiné', () => {
    const { e, p } = planAvec(1, 'Développé haltères');
    const k = p.exercices[0].carteReprise;
    expect(k.choix.map((q) => q.cle)).toEqual(['avant', 'leger', 'sans']);
    expect(JSON.stringify(k)).not.toMatch(/kiné/);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('2 marques : « Plus léger » en premier, « Un frère » s’il existe, « Comme avant » reste, la phrase du kiné', () => {
    const { e, p } = planAvec(2, 'Développé haltères');
    const k = p.exercices[0].carteReprise;
    expect(k.choix.map((q) => q.cle)).toEqual(['leger', 'frere', 'avant', 'sans']);
    expect(k.choix[1].texte).toBe('Un frère : Développé haltères');
    expect(k.phrase).toBe(PHRASE(2));
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('2 marques sans frère : pas de « Un frère », « Plus léger » reste en premier', () => {
    const { e, p } = planAvec(2);
    expect(p.exercices[0].carteReprise.choix.map((q) => q.cle)).toEqual(['leger', 'avant', 'sans']);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('3 marques : la même carte, le rang dans la phrase (« 3ᵉ »)', () => {
    const a = planAvec(2, 'Développé haltères').p.exercices[0].carteReprise;
    const { e, p } = planAvec(3, 'Développé haltères');
    const k = p.exercices[0].carteReprise;
    expect(k.choix.map((q) => q.cle)).toEqual(a.choix.map((q) => q.cle));
    expect(k.phrase).toBe(PHRASE(3));
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });

  test('sans compte dans les entrées : la carte d’avant', () => {
    const { p } = planAvec(undefined);
    expect(p.exercices[0].carteReprise.choix.map((q) => q.cle)).toEqual(['avant', 'leger', 'sans']);
  });

  test('violation forgée : 2 marques et « Comme avant » en premier → I113', () => {
    const { e, p } = planAvec(2, 'Développé haltères');
    const q = copie(p);
    q.exercices[0].carteReprise.choix.sort((a, b) => (a.cle === 'avant' ? -1 : 0) - (b.cle === 'avant' ? -1 : 0));
    expect(erreursDe(q, e, 'I113').join(' ')).toMatch(/« Comme avant » en premier/);
  });

  test('violation forgée : 2 marques sans la phrase du kiné → I113 ; 1 marque avec → I113', () => {
    const { e, p } = planAvec(2);
    const q = copie(p);
    q.exercices[0].carteReprise.phrase = 'On reprend comme tu veux.';
    expect(erreursDe(q, e, 'I113').join(' ')).toMatch(/phrase du kiné/);
    const u = planAvec(1);
    const r = copie(u.p);
    r.exercices[0].carteReprise.phrase = PHRASE(2);
    expect(erreursDe(r, u.e, 'I113').join(' ')).toMatch(/avant la 2ᵉ séance/);
  });

  test('le moteur : la règle (2 ou plus) et la phrase', () => {
    expect([0, 1, 2, 3, null].map((n) => M.douleurRepetee(n))).toEqual([false, false, true, true, false]);
    expect(M.phraseDouleurRepetee(2)).toBe(PHRASE(2));
    expect(M.phraseDouleurRepetee(null)).toBe(null);
  });

  test('le fait : « J’ai mal » est retiré, plus aucune séance avec douleur n’est comptée', () => {
    global.self = global;
    ['semaine', 'bilan', 'periode', 'parcours'].forEach((m) => require('../../v2/js/' + m + '.js'));
    const F = require('../../v2/js/faits.js').creer();
    const mk = (id, debut, slug, douleur) => ({ id, debut, serie: [{ exercise_slug: slug, douleur }] });
    const seances = [mk('a', '2026-09-25T10:00:00Z', 'x', true), mk('b', '2026-10-10T10:00:00Z', 'x', true),
      mk('c', '2026-10-20T10:00:00Z', 'x', false), mk('d', '2026-08-01T10:00:00Z', 'x', true),
      mk('e', '2026-10-30T10:00:00Z', 'x', true), mk('f', '2026-10-12T10:00:00Z', 'y', true)];
    const c = { seances, seriesDe: (id) => seances.find((s) => s.id === id).serie };
    const f = (jour) => F.seancesAvecDouleurParExercice(c, jour);
    ['2026-10-30T12:00:00Z', '2026-10-30T09:00:00Z', '2026-10-11T00:00:00Z', '2026-09-26T00:00:00Z', 'pas une date']
      .forEach((j) => expect(f(j)).toEqual({}));
  });
});

describe('« J’ai mal » est retiré du produit', () => {
  const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8');
  test('aucun appelant ne passe plus le geste (rendu.js garde une lecture morte de vue.surJaiMal)', () => {
    ['v2/js/app.js', 'v2/js/assistant.js'].forEach((f) => expect(lire(f)).not.toMatch(/surJaiMal/));
  });
  test('aucune occurrence n’est jamais douloureuse, même sur une série portant `douleur: true`', () => {
    expect(S.occurrenceDouloureuse({ douleur: true, series: [{ douleur: true }] })).toBe(false);
  });
  test('la réponse santé est la ligne d’urgence, dans l’assistant et dans la fonction', () => {
    const ligne = 'Douleur à la poitrine, qui irradie, engourdissement, perte de force soudaine : arrête et consulte.';
    expect(lire('v2/js/assistant.js')).toContain(ligne);
    expect(lire('supabase/functions/demander-coach/index.ts')).toContain(ligne);
  });
});
