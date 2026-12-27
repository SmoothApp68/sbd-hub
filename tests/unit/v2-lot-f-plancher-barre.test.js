/** @jest-environment node */
//
// Lot F, A1 (20/11/2026, MOTEUR §9.26 ter, décision d'Aurélien, I241) — LE PLANCHER DE RÉSERVE PAR BARRE. Sur un exercice à la barre
// (`Generateur.familleDeBarre`), la réserve AFFICHÉE ne descend jamais sous le plancher de sa barre, quel que soit le réglage : squat, couché,
// militaire 1, soulevé 2 (`Moteur.PLANCHER_DE_BARRE`, lue aussi par `auMaxDe`). Le test par la réserve reste sur la TABLE ; « facile » se lit contre
// l'affichée (I234). Exemptée : la semaine de mesure. Chaque test ci-dessous échoue sur main.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
require('../../v2/js/reserve.js');
const T = require('../../v2/js/plan.js');
const G = require('../../v2/js/generateur.js');
require('../../v2/js/semaine.js');

const SQUAT = 'squat_barre', SOULEVE = 'souleve_de_terre_barre', MILITAIRE = 'developpe_militaire_barre';
let n = 0;
const brute = (kg, reps, ressenti, slug) => ({
  id: 'x' + (++n), rang: n, charge_kg: kg, reps, rpe: null,
  ressenti: ressenti === undefined ? null : ressenti, type_serie: 'travail', exercise_slug: slug || SQUAT
});
const jour = (md) => '2026-' + md + 'T18:00:00+00:00';
const AVANT = jour('09-20');
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false, correction: 'hypertrophie' };
function histoire(kg, repsHabituelles, derniere) {
  const dates = ['09-13', '09-06', '08-30', '08-23', '08-16'];
  return dates.map((d, i) => ({ seance: { id: 'H' + i, debut: jour(d) },
    series: [brute(kg, repsHabituelles), brute(kg, repsHabituelles),
      i === 0 ? brute(kg, derniere.reps, derniere.ressenti) : brute(kg, repsHabituelles)] }));
}
const consigneDe = (groupes, options) => M.consigneDExercice(groupes, undefined, AVANT, Object.assign({}, OPTIONS, options || {}));
const consigne = (groupes, options) => consigneDe(groupes, options).consigne;
const sp = (s) => String(s).replace(/[  ]/g, ' ');

describe('la table et la fonction', () => {
  test('squat, couché, militaire 1 ; soulevé 2 ; pas une barre : rien', () => {
    expect(M.PLANCHER_DE_BARRE).toEqual({ squat: 1, couche: 1, militaire: 1, souleve: 2, jambes_tendues: 1 });   // 27/11/2026 : + le mouvement du roumain (v2-plancher-roumain.test.js)
    expect(M.plancherDeBarre(SQUAT)).toBe(1);
    expect(M.plancherDeBarre('developpe_couche_barre')).toBe(1);
    expect(M.plancherDeBarre(MILITAIRE)).toBe(1);
    expect(M.plancherDeBarre(SOULEVE)).toBe(2);
    expect(M.plancherDeBarre(null)).toBeNull();
    expect(M.plancherDeBarre(undefined)).toBeNull();
  });
  test('reserveAffichee : la table relevée au plancher de la barre, à tous les rôles ; la table (reserveVisee) n’en sait rien', () => {
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', reglage: 'franc', famille: SQUAT })).toBe(1);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', reglage: 'franc', famille: SOULEVE })).toBe(2);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'test', reglage: 'normal', famille: SQUAT })).toBe(1);
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', reglage: 'normal', famille: SQUAT })).toBe(2);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', reglage: 'franc', famille: null })).toBe(1);   // 14/12/2026 : la table ne dépend plus du réglage
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', reglage: 'franc', famille: SQUAT })).toBe(1);
    // la ligne de test d'une protégée reste sans chiffre (D-B1)
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'test', reglage: 'franc', famille: SQUAT, protegee: true })).toBeNull();
  });
  test('les frères à la barre suivent leur barre ; la machine, non (Generateur.familleDeBarre)', () => {
    expect(G.familleDeBarre(SQUAT, {})).toBe(SQUAT);
    expect(G.familleDeBarre('presse', { presse: { equipement: 'machine' } })).toBeNull();
  });
});

describe('la consigne (vrai moteur, 100 kg, zone Hypertrophie 9-12 (rejoué à +2 reps le 13/12/2026), trois séries égales)', () => {
  const franc = { reglage: 'franc' };
  test('1. squat, 100 × 12 noté « sans marge » : la charge reste, barre ou non (table 1 = plancher du squat, 14/12/2026)', () => {
    const g = histoire(100, 12, { reps: 12, ressenti: 'reste_0' });
    expect(consigne(g, franc).etat).toBe('progression');                         // sans la barre : R 0 < visée 1
    const k = consigne(g, Object.assign({ famille: SQUAT }, franc));
    expect(k.etat).toBe('progression');
    expect(k.fondement.effortVise).toMatchObject({ effet: 'garde', reserve: 0, visee: 1 });
    expect(k.fondement.effortVise.viseeTable).toBeUndefined();
  });
  test('2. Franc, soulevé : R 1 garde ; R 2 un cran sans preuve ; « 3 ou + » deux crans, preuve facile', () => {
    const k1 = consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_1' }), Object.assign({ famille: SOULEVE }, franc));
    expect(k1.etat).toBe('progression');
    expect(k1.fondement.effortVise).toMatchObject({ effet: 'garde', visee: 2 });
    const k3 = consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_3_plus' }), Object.assign({ famille: SOULEVE }, franc));
    expect(M.ligneQuiEssaie(k3).charge).toBe(105);
    expect(k3.fondement.preuve).toBe('facile');
  });
  test('11 reps, R 2 : la barre ne change rien au squat (table 1) ; le soulevé (plancher 2) reste à un cran', () => {
    const g = histoire(100, 11, { reps: 11, ressenti: 'reste_3_plus' });
    expect(M.ligneQuiEssaie(consigne(g, franc)).charge).toBe(M.ligneQuiEssaie(consigne(g, Object.assign({ famille: SQUAT }, franc))).charge);
    expect(M.ligneQuiEssaie(consigne(g, Object.assign({ famille: SOULEVE }, franc))).charge).toBeLessThanOrEqual(M.ligneQuiEssaie(consigne(g, franc)).charge);
  });
  test('3. Normal, soulevé, 12 reps : R 1 garde (main : test) ; R 2 test, témoin inchangé', () => {
    const k1 = consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_1' }), { famille: SOULEVE });
    expect(k1.etat).toBe('progression');
    expect(k1.fondement.effortVise).toMatchObject({ effet: 'garde', visee: 2, viseeTable: 1 });
    expect(M.ligneQuiEssaie(consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_2' }), { famille: SOULEVE }))).not.toBeNull();
  });
  test('4. témoin du périmètre : une machine (famille null) en Franc : visée 1', () => {
    const g = histoire(100, 12, { reps: 12, ressenti: 'reste_3_plus' });
    const k = consigne(g, Object.assign({ famille: null, equipement: 'machine' }, franc));
    expect(k.fondement.effortVise.visee).toBe(1);
    expect(k.fondement.preuve).toBe('facile');
  });
  test('5. Franc, soulevé, bord 150 × 2 noté 1 : la charge reste (main : 152,5)', () => {
    const g = [0, 1, 2].map((i) => ({ seance: { id: 'B' + i, debut: jour(['09-13', '09-06', '08-30'][i]) },
      series: [brute(150, 2, null, SOULEVE), brute(150, 2, i === 0 ? 'reste_1' : null, SOULEVE)] }));
    expect(consigne(g, { reglage: 'franc', correction: null }).etat).toBe('bord_garde');   // 14/12/2026 : table Lourd 2, R 1 < visée
    expect(consigne(g, { reglage: 'franc', correction: null, famille: SOULEVE }).etat).toBe('bord_garde');
  });
  test('8. la phrase : jamais « ce que je visais » ET « Tu avais de la marge » ; l’accord « le 1 visé »', () => {
    const k = consigneDe(histoire(100, 10, { reps: 10, ressenti: 'reste_3_plus' }), Object.assign({ famille: SOULEVE }, franc));
    const p = sp(JSON.stringify(M.pourquoiConsigne(k.consigne, 'franc', AVANT)));
    expect(p).not.toMatch(/avec Me pousser/);
    expect(/ce que je visais/.test(p) && /Tu avais de la marge/.test(p)).toBe(false);
    const k2 = consigneDe(histoire(100, 11, { reps: 11, ressenti: 'reste_3_plus' }), Object.assign({ famille: SQUAT }, franc));
    const p2 = sp(JSON.stringify(M.pourquoiConsigne(k2.consigne, 'franc', AVANT)));
    expect(p2).toMatch(/au-dessus du 1 visé\s*:\s*on (?:teste|passe à)/);
    expect(p2).not.toMatch(/les 1 visées/);
  });
  test('le report de zone lit l’affichée de la barre (plus léger, voulu)', () => {
    const r0 = M.reportDeZone({ seances: [{ debut: jour('09-13'), palier: 180, niveau: 5, reserve: 1 }], avant: AVANT, zoneAvant: 'lourd', zone: 'hypertrophie',
      reglage: 'franc', cran: (c, s) => c + 2.5 * s });
    const r1 = M.reportDeZone({ seances: [{ debut: jour('09-13'), palier: 180, niveau: 5, reserve: 1 }], avant: AVANT, zoneAvant: 'lourd', zone: 'hypertrophie',
      reglage: 'franc', famille: SOULEVE, cran: (c, s) => c + 2.5 * s });
    expect(r1.charge).toBeLessThan(r0.charge);
  });
});

describe('« Au max » disparaît (20/11/2026, I251) : la table des planchers n’a plus qu’un lecteur, la visée affichée', () => {
  test('7. `auMaxDe` n’existe plus ; militaire 1, soulevé 2 restent la constante de `plancherDeBarre`', () => {
    expect(M.auMaxDe).toBeUndefined();
    expect(M.plancherDeBarre(SOULEVE)).toBe(M.PLANCHER_DE_BARRE.souleve);
    expect(M.plancherDeBarre(MILITAIRE)).toBe(M.PLANCHER_DE_BARRE.militaire);
  });
});

// ── Le plan (planDeSeance + verifierPlan) ─────────────────────────────────────────────────────────────────────────
const CATALOGUE = {
  [SQUAT]: { nom: 'Squat', equipement: 'barre', mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['quadriceps'], mouvement: 'squat' },
  [SOULEVE]: { nom: 'Soulevé de terre', equipement: 'barre', mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['ischio_jambiers'], mouvement: 'souleve' }
};
function jouer(slug, cons, faites, reglage, extra) {
  let k = 0; const id = () => 'p-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id }); se = S.ajouterExercice(se, slug, id, { series: cons.n || 3 });
  faites.forEach((f, t) => {
    se = S.modifierSerie(se, 0, t, { charge_kg: f[0], reps: f[1] });
    se = S.definirEffort(se, 0, t, { rpe: f[2], ressenti: null });
    se = S.valider(se, 0, t, new Date('2026-09-20T18:' + (30 + 3 * t) + ':00Z'));
  });
  const e = Object.assign({ seance: { id: 'S', debut: AVANT, edition: false, exercices: se.exercices },
    consignes: { [slug]: { consigne: cons, contexte: { cran: 2.5, haut: null } } }, reglage, paris: [], objectif: 'muscle', catalogue: CATALOGUE }, extra || {});
  const p = T.planDeSeance(e);
  return { p, e, x: p.exercices[0], erreurs: T.verifierPlan(p, e, null).erreurs };
}
const progression = { etat: 'progression', zone: 'hypertrophie', palier: 100, niveau: 9, n: 3, ligne: { charge: 100, vise: 10 }, haut: null };

describe('le plan : un seul chiffre par barre', () => {
  test('6. squat en Franc : garde des lignes 1, en-tête « réserve 1 » = la table (I232, I216)', () => {
    const c = consigne(histoire(100, 9, { reps: 9 }), { reglage: 'franc', famille: SQUAT });
    const r = jouer(SQUAT, c, [], 'franc');
    expect(r.x.gardeDeLigne).toBe(1);
    expect(r.x.reserveAffichee).toBe(1);
    expect(r.x.reserveVisee).toBe(1);
    expect(r.erreurs).toEqual([]);
  });
  test('la porte du cran lit la garde de la barre : squat en Franc, 100 × 9 à RPE 10 devant un test, la porte se ferme', () => {
    const avecTest = Object.assign({}, progression, { etat: 'test_propose', n: 4, haut: { charge: 102.5, vise: 8, k: 1 } });
    const r = jouer(SQUAT, avecTest, [[100, 9, 10]], 'franc');
    expect(r.x.gardeDeLigne).toBe(1);
    expect(r.x.porteDuCran && r.x.porteDuCran.raison).toBe('echec');
    expect(r.erreurs).toEqual([]);
    // témoin : la même série sur une machine (pas une barre) garde la porte ouverte
    const CAT = Object.assign({}, CATALOGUE, { presse: { nom: 'Presse', equipement: 'machine', mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['quadriceps'] } });
    const rm = jouer('presse', avecTest, [[100, 9, 10]], 'franc', { catalogue: CAT });
    expect(rm.x.gardeDeLigne).toBe(1);   // 14/12/2026 : la machine garde aussi 1, la porte se ferme comme à la barre
    expect(rm.x.porteDuCran && rm.x.porteDuCran.raison).toBe('echec');
  });
  test('soulevé en Normal Hypertrophie : en-tête 2 et garde des lignes 2, le même chiffre (main : 1 et 2)', () => {
    const r = jouer(SOULEVE, progression, [], 'normal');
    expect(r.x.reserveAffichee).toBe(2);
    expect(r.x.gardeDeLigne).toBe(2);
    expect(r.erreurs).toEqual([]);
  });
  test('la ligne du Pourquoi, une fois, quand la barre relève la table (le soulevé en Normal compris)', () => {
    const r = jouer(SOULEVE, progression, [], 'normal');
    expect(r.x.plancher && sp(r.x.plancher.phrase)).toBe('Sur cette barre, je vise 2 en réserve. Tu notes ce que tu veux.');
    // « Au max » disparaît (I251) : la phrase n'annonce jamais d'échec.
    const rf = jouer(SQUAT, progression, [], 'franc');
    expect(rf.x.auMax).toBeUndefined();
    expect(rf.x.plancher).toBeNull();     // Hypertrophie : table 1 = plancher du squat, rien à dire, dans tous les réglages
    expect(jouer(SQUAT, progression, [], 'normal').x.plancher).toBeNull();
  });
  test('« Au max » disparaît (I251) — une marque `au_max` sur la ligne (une version d’avant) ne change ni la phrase, ni les paris (avant, CONTRA-723 C2 et C4 : la phrase d’échec et le pari de la table)', () => {
    let k = 0; const id = () => 'p-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id }); se = S.ajouterExercice(se, SQUAT, id, { series: 3 });
    se.exercices[0].series[2].au_max = true;
    const e = { seance: { id: 'S', debut: AVANT, edition: false, exercices: se.exercices },
      consignes: { [SQUAT]: { consigne: progression, contexte: { cran: 2.5, haut: null } } }, reglage: 'franc', paris: [], objectif: 'muscle', catalogue: CATALOGUE };
    const p = T.planDeSeance(e), x = p.exercices[0];
    expect(x.auMax).toBeUndefined();
    expect(x.plancher).toBeNull();
    expect(Object.keys(x.paris).map((i) => x.paris[i]).some((q) => q && q.fondement && q.fondement.au_max)).toBe(false);
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
    expect(sp(M.phraseDeLaBarre(2))).toBe('Sur cette barre, je vise 2 en réserve. Tu notes ce que tu veux.');
  });
  test('ligne de test d’un squat en Normal Hypertrophie : 1 (la table, 14/12/2026)', () => {
    const avecTest = Object.assign({}, progression, { etat: 'test_propose', haut: { charge: 102.5, vise: 8, k: 1 } });
    const r = jouer(SQUAT, avecTest, [], 'normal');
    expect(r.x.reserveVisee).toBe(1);
    expect(r.x.reserveAffichee).toBe(1);
    expect(r.erreurs).toEqual([]);
  });
  test('11. une consigne figée d’avant (visée 0, une version d’avant) : aucune fausse erreur (I64, I241 ne lit que le plan du jour)', () => {
    const avant = JSON.parse(JSON.stringify(consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_3_plus' }), { reglage: 'franc' })));
    avant.fondement.effortVise.visee = 1; delete avant.fondement.effortVise.viseeTable;
    const r = jouer(SQUAT, avant, [], 'franc');
    expect(r.erreurs.filter((x) => /^I64|^I57|^I235/.test(x))).toEqual([]);
  });
});

describe('I241 : le vérificateur', () => {
  test('une réserve affichée sous le plancher de la barre est une erreur ; la semaine de mesure est exemptée', () => {
    const r = jouer(SQUAT, progression, [], 'franc');
    const faux = Object.assign({}, r.p, { exercices: [Object.assign({}, r.x, { reserveAffichee: 0, gardeDeLigne: 0 })] });
    const er = T.verifierPlan(faux, r.e, null).erreurs.filter((x) => /^I241/.test(x));
    expect(er.length).toBeGreaterThanOrEqual(2);
    const test = Object.assign({}, r.p, { exercices: [Object.assign({}, r.x, { reserveAffichee: 0, gardeDeLigne: 0, semaineDeTest: { barre: true } })] });
    expect(T.verifierPlan(test, r.e, null).erreurs.filter((x) => /^I241/.test(x))).toEqual([]);
  });
  test('9. I57 : un test au soulevé (R 3, visée 2, viseeTable 1) passe ; sans viseeTable, l’erreur I57', () => {
    const k = consigne(histoire(100, 12, { reps: 12, ressenti: 'reste_3_plus' }), { reglage: 'franc', famille: SOULEVE });
    expect(k.fondement.effortVise).toMatchObject({ effet: 'test', reserve: 3, visee: 2, viseeTable: 1 });
    const r = jouer(SOULEVE, k, [], 'franc');
    expect(r.erreurs.filter((x) => /^I57/.test(x))).toEqual([]);
    // forgé : un test annoncé avec 2 en réserve pour 2 visées (le seuil est 3) : I57
    const forge = JSON.parse(JSON.stringify(k)); Object.assign(forge.fondement.effortVise, { reserve: 2, visee: 2 }); delete forge.fondement.effortVise.viseeTable;
    expect(jouer(SOULEVE, forge, [], 'franc').erreurs.some((x) => /^I57/.test(x))).toBe(true);
  });
});
