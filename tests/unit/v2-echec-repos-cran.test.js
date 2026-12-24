/** @jest-environment node */
//
// 20/12/2026 (décision d'Aurélien, MOTEUR « Delta du 20/12/2026 — l'échec lit le repos et le cran ») — UN ÉCHEC N'EST PAS « LA CHARGE EST TROP LOURDE ».
// Premier raté après un repos court : même charge + du repos (levier existant « +1 min »). Raté après un repos déjà long, ou 2e raté de suite à cette charge, ou repos
// inconnu (superset) : on baisse, au CRAN DU MATÉRIEL, en rendant la réserve qui manquait (130 × 4 à 0 en réserve → 125, jamais 120). Sous la zone : retour dans la zone, comme avant.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

// Le recul du développé couché du 14/12 : 130 × 4 à 0 en réserve, visé 5 (zone Lourd 3-5), barre, cran 2,5.
const ctx = (o) => Object.assign({ niveau: 'serie', role: 'recul', charge: 130, reps: 4, vise: 5, bas: 3, haut: 5, reserve: 0, rang: 1, derniere: false,
  reglage: 'franc', objectif: 'les_deux', barre: true, materiel: 'barre', pas: 2.5, gardeLigne: 1, chauffeValidee: true, reposReel: 500, reposCible: 180 }, o || {});

describe('moteur — l\'échec lit le repos et le cran', () => {
  test('⚠️ DISCRIMINANT — repos long : un cran du matériel, la réserve rendue (125 kg), jamais 120', () => {
    const d = M.reactionAuRate(ctx());
    expect(d.charge).toEqual({ action: 'baisse', kg: 125 });
    expect(d.leviers).toContain('prendre');
  });
  test('⚠️ DISCRIMINANT — repos court (90 s pour 180 s visées) : même charge, le levier « +1 min », pas de « Prendre »', () => {
    const d = M.reactionAuRate(ctx({ reposReel: 90 }));
    expect(d.charge).toEqual({ action: 'garde', kg: 130 });
    expect(d.leviers).toEqual(['repos']);
    expect(M.phraseDeRate(d)).toMatch(/Même charge/);
  });
  test('⚠️ DISCRIMINANT — le 2e raté de suite à cette charge baisse, même après un repos court', () => {
    const d = M.reactionAuRate(ctx({ reposReel: 90, echecsAvant: 1 }));
    expect(d.charge).toEqual({ action: 'baisse', kg: 125 });
  });
  test('⚠️ DISCRIMINANT — repos inconnu (1re série) ou superset (le « repos » y est le tour) : on ne devine pas, on baisse', () => {
    expect(M.reactionAuRate(ctx({ reposReel: null })).charge.action).toBe('baisse');
    expect(M.reactionAuRate(ctx({ reposReel: 90, superset: true })).charge.action).toBe('baisse');
  });
  test('sous la zone de peu (2 pour 3 à 5) : la charge reste la bonne (I321), on finit au bas de la zone avec la réserve', () => {
    const d = M.reactionAuRate(ctx({ reps: 2, reposReel: 500 }));
    expect(d.charge.action).toBe('baisse');
    expect([d.charge.kg, d.pourFinir]).toEqual([122.5, true]);
  });
  test('sous la zone de loin (1 rep pour 3 à 5, deux manquent) : la charge est manquée, on repart d\'où la fois d\'après repartira, au bas de la zone', () => {
    const d = M.reactionAuRate(ctx({ reps: 1, reposReel: 500 }));
    expect(d.pourFinir).toBeUndefined();
    expect(d.charge.kg).toBeLessThan(125);
    expect(d.fourchette).toEqual([3, 5]);
  });
  test('⚠️ DISCRIMINANT — tempo lent en cours : les reps en moins viennent de lui, pas de « +1 min » après un vrai repos ; après un repos court, il reste proposé', () => {
    const o = { reps: 10, vise: 12, bas: 9, haut: 12, reserve: 1, role: 'travail', objectif: 'muscle', barre: false, materiel: 'machine', charge: 50 };
    const leviers = (plus) => M.reactionAuRate(ctx(Object.assign({}, o, plus))).leviers;
    expect(leviers({})).toContain('repos');
    expect(leviers({ tempoLent: true })).not.toContain('repos');
    expect(leviers({ tempoLent: true, reposReel: 60 })).toContain('repos');
  });
  test('un cran de machine reste un cran de machine (5 kg) : 100 × 9 à 0 en réserve, visé 10', () => {
    const d = M.reactionAuRate(ctx({ materiel: 'machine', barre: false, pas: 5, charge: 100, reps: 9, vise: 10, bas: 8, haut: 12, objectif: 'muscle', role: 'travail' }));
    expect(d.charge.action).toBe('baisse');
    expect(d.charge.kg % 5).toBe(0);
    expect(d.charge.kg).toBeLessThan(100);
  });
});

describe('plan — `echecsAvant` lit la série validée juste avant', () => {
  const scene = (premiere) => {
    let k = 0;
    const id = () => 's' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'exo', id, { series: 3 });
    se.exercices[0].series.forEach((s) => { s.reps_visees = 8; });
    se = S.modifierSerie(se, 0, 0, { charge_kg: premiere.charge_kg, reps: premiere.reps });
    se.exercices[0].series[0].ressenti = premiere.ressenti;   // `modifierSerie` ne pose pas l'effort : la même écriture que la saisie
    se = S.valider(se, 0, 0, new Date(Date.UTC(2026, 11, 14, 10, 0, 0)));
    se = S.modifierSerie(se, 0, 1, { charge_kg: 130, reps: 4 });
    se = S.valider(se, 0, 1, new Date(Date.UTC(2026, 11, 14, 10, 1, 30)));   // 90 s de repos : court
    const e = {
      seance: { id: 'S', debut: '2026-12-14T09:55:00Z', edition: false, exercices: se.exercices, gestes: se.gestes },
      consignes: { exo: { consigne: { etat: 'progression', zone: 'hypertrophie', palier: 130, n: 4, ligne: { charge: 130, vise: 8 }, haut: null }, contexte: { cran: 132.5, haut: null }, pas: 2.5 } },
      reglage: 'franc', objectif: 'les_deux', paris: [], phase: null, debutant: false,
      catalogue: { exo: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5, nom: 'exo', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps'], muscles_stabilisateurs: [] } }
    };
    const r = T.planDeSeance(e).exercices[0]; return r;
  };
  test('⚠️ DISCRIMINANT — la 1re série (130 × 4 à 0) puis la 2e : le raté d\'avant est lu, la 2e baisse même après 90 s', () => {
    const x = scene({ charge_kg: 130, reps: 4, ressenti: 'reste_0' });
    expect(x.rate).toBeTruthy();
    expect(x.rate.charge.action).toBe('baisse');
  });
  test('témoin — la 1re série n\'était PAS un raté (5 reps) : la 2e, après 90 s, garde la charge', () => {
    const x = scene({ charge_kg: 130, reps: 8, ressenti: 'reste_1' });
    expect(x.rate).toBeTruthy();
    expect(x.rate.charge.action).toBe('garde');
  });
});
