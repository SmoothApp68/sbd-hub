/** @jest-environment node */
//
// 19/12/2026 (décision d'Aurélien, MOTEUR « Delta du 19/12/2026 — les pastilles de réserve de la grosse série ») — « TA GROSSE SÉRIE, AVEC COMBIEN EN RÉSERVE ? ».
// Les pastilles montrent ce que la personne LIT : « 2 » (la visée d'ordinaire de la ligne de travail, le défaut) et « 1 » (UNE réserve de moins sur la grosse série).
//   A  `reserveVisee` / `reserveAffichee` : `grosse` = 0 ou -1, sur la ligne de travail SEULEMENT, jamais sous 0, additionné à la rampe, retiré en reprise longue,
//      jamais sous le plancher de la barre ni de la population protégée (`reserveAffichee`) ;
//   B  qui la reçoit (`reserveDeLaGrosse`) : « 1 » seulement, des reculs dans la routine, jamais la population protégée ;
//   C  où se lit le choix (`reserveChoisieDeLExercice`) : la clé de l'exercice (menu ⋯), sinon la réponse du bloc (carte), sinon 2 ;
//   D  les pastilles (`pastillesDeReserve`) : les valeurs AFFICHÉES, la reco selon le profil, aucune pastille morte, aucun mot de l'annonce ;
//   E  la consigne : la réserve notée se compare à la visée de moins (`reserveGrosse`), écrite au fondement ;
//   F  le plan : « 1 » = -1 sur la visée de l'exercice en reculs, rien d'autre ne bouge, sans choix ni reculs ni protégée : identique octet pour octet, invariants muets.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const R = require('../../v2/js/reserve.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/generateur.js');

// une barre faite avant le bloc, dans sa zone : sa charge est connue (M49)
const CONNUE = { groupes: [{ seance: { debut: '2026-12-10T10:00:00Z' }, series: [{ type_serie: 'travail', charge_kg: 100, reps: 4, ressenti: null, validee_a: '2026-12-10T10:10:00Z' }] }], reps: 4 };
describe('A — reserveVisee et reserveAffichee', () => {
  test('sans `grosse`, ou à 0, rien ne change (toutes zones, tous rôles)', () => {
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((z) => ['ligne', 'haut', 'test'].forEach((r) => {
      const a = M.reserveVisee({ zone: z, role: r });
      expect(M.reserveVisee({ zone: z, role: r, grosse: 0 })).toBe(a);
      expect(M.reserveAffichee({ zone: z, role: r, famille: 'squat_barre', grosse: 0 })).toBe(M.reserveAffichee({ zone: z, role: r, famille: 'squat_barre' }));
    }));
  });
  test('« 1 » : une réserve de MOINS sur la ligne de travail (Lourd et Mix : 2 → 1) ; la ligne haute et de test ne bougent pas', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne' })).toBe(2);
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', grosse: -1 })).toBe(1);
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', grosse: -1 })).toBe(1);
    expect(M.reserveVisee({ zone: 'lourd', role: 'haut', grosse: -1 })).toBe(M.reserveVisee({ zone: 'lourd', role: 'haut' }));
    expect(M.reserveVisee({ zone: 'mix', role: 'test', grosse: -1 })).toBe(M.reserveVisee({ zone: 'mix', role: 'test' }));
  });
  test('un écart positif n’existe pas (+1 est ignoré) ; jamais plus d’UNE de moins ; jamais sous 0', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', grosse: 1 })).toBe(2);
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', grosse: -5 })).toBe(1);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', grosse: -1 })).toBe(0);
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((z) => expect(M.reserveVisee({ zone: z, role: 'ligne', grosse: -1 })).toBeGreaterThanOrEqual(0));
  });
  test('la rampe s’additionne : UN total par ligne (table + rampe - 1), jamais sous 0, jamais au-dessus de 3', () => {
    const table = { mix: 2, hypertrophie: 1 };
    [0, 1, 2, 9].forEach((d) => ['mix', 'hypertrophie'].forEach((z) => {
      const avec = M.reserveVisee({ zone: z, role: 'ligne', decalage: d, grosse: -1 });
      expect(avec).toBe(Math.min(3, Math.max(0, table[z] + d - 1)));
    }));
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 1, grosse: -1 })).toBe(2);   // 2 + 1 - 1
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 2, grosse: -1 })).toBe(3);   // 2 + 2 - 1
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', decalage: 2, grosse: -1 })).toBe(1);   // jamais de rampe en Lourd
  });
  test('la reprise longue reste au plancher sans l’écart', () => {
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', repriseLongue: true, grosse: -1 })).toBe(M.reserveAffichee({ zone: 'lourd', role: 'ligne', repriseLongue: true }));
  });
  test('JAMAIS sous le plancher : le soulevé (plancher 2) et la population protégée (2) gardent 2 ; les autres barres (plancher 1) descendent à 1', () => {
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: 'souleve_de_terre_barre' })).toBe(2);
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: 'souleve_de_terre_barre', grosse: -1 })).toBe(2);
    expect(M.reserveAffichee({ zone: 'mix', role: 'ligne', famille: 'souleve_de_terre_barre', grosse: -1 })).toBe(2);
    expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', protegee: true, grosse: -1 })).toBe(2);
    expect(M.reserveAffichee({ zone: 'mix', role: 'ligne', protegee: true, grosse: -1 })).toBe(2);
    ['squat_barre', 'developpe_couche_barre', 'developpe_militaire_barre'].forEach((f) => {
      expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: f })).toBe(2);
      expect(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: f, grosse: -1 })).toBe(1);
    });
    // aucune combinaison ne passe sous le plancher affiché
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((z) => [null, 'squat_barre', 'souleve_de_terre_barre'].forEach((f) => [false, true].forEach((pr) => {
      const plancher = Math.max(pr ? 2 : 0, f ? M.plancherDeBarre(f) : 0);
      expect(M.reserveAffichee({ zone: z, role: 'ligne', famille: f, protegee: pr, grosse: -1 })).toBeGreaterThanOrEqual(plancher);
    })));
  });
});

describe('B — qui la reçoit', () => {
  test('« 2 » (défaut), sans reculs, ou population protégée : 0 ; « 1 » avec reculs : -1', () => {
    expect(M.reserveDeLaGrosse(2, { aDesReculs: true })).toBe(0);
    expect(M.reserveDeLaGrosse(undefined, { aDesReculs: true })).toBe(0);
    expect(M.reserveDeLaGrosse(1, { aDesReculs: false })).toBe(0);
    expect(M.reserveDeLaGrosse(1, {})).toBe(0);
    expect(M.reserveDeLaGrosse(1, { aDesReculs: true, protegee: true })).toBe(0);
    expect(M.reserveDeLaGrosse(1, { aDesReculs: true })).toBe(M.RESERVE_DE_LA_GROSSE);
    expect(M.RESERVE_DE_LA_GROSSE).toBe(-1);
  });
});

describe('C — où se lit le choix', () => {
  const bloc = { id: 'b1', statut: 'en_cours', zone: 'mix', debut: '2026-12-14', semaines: 4 };
  test('par défaut 2 (la visée d’ordinaire)', () => { expect(M.reserveChoisieDeLExercice('couche', {}, [bloc], '2026-12-19')).toBe(2); });
  test('la réponse du bloc : « oui » avec la pastille, pour les exercices choisis seulement', () => {
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 1 } };
    expect(M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('squat', rep, [bloc], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'non', exos: [], reserve: 1 } }, [bloc], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'oui', exos: ['couche'] } }, [bloc], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('couche', { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 7 } }, [bloc], '2026-12-19')).toBe(2);
  });
  test('la clé de l’exercice (menu ⋯) prime sur la réponse du bloc ; une valeur hors 1 ou 2 est ignorée', () => {
    const k = M.cleDeReserveGrosse('couche');
    expect(k).toBe('reserve_grosse_couche');
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 1 }, [k]: { r: 2, le: '2026-12-19' } };
    expect(M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19')).toBe(2);
    expect(M.reserveChoisieDeLExercice('couche', { [k]: { r: 1 } }, [], '2026-12-19')).toBe(1);
    expect(M.reserveChoisieDeLExercice('couche', { [k]: { r: 9 } }, [], '2026-12-19')).toBe(2);
    expect(M.cleDeReserveGrosse('')).toBeNull();
  });
  test('rien n’est écrit : les entrées ne bougent pas', () => {
    const rep = { reculs_b1: { r: 'oui', exos: ['couche'], reserve: 1 } };
    const avant = JSON.stringify([rep, [bloc]]);
    M.reserveChoisieDeLExercice('couche', rep, [bloc], '2026-12-19');
    expect(JSON.stringify([rep, [bloc]])).toBe(avant);
  });
});

describe('D — les pastilles', () => {
  test('deux pastilles, « 2 » cochée par défaut ; les valeurs sont celles que le plan affiche sur la grosse série un jour ordinaire (Lourd : 1 et 2)', () => {
    const p = M.pastillesDeReserve({ zone: 'lourd', famille: 'developpe_couche_barre' });
    expect(p.question).toBe('Ta grosse série, avec combien en réserve ?');
    expect(p.valeurs.map((v) => [v.choix, v.libelle, v.choisie])).toEqual([[1, '1', false], [2, '2', true]]);
    expect(p.defaut).toBe(2);
    // la valeur affichée est celle de `reserveAffichee`, pas une table recopiée
    p.valeurs.forEach((v) => expect(v.valeur).toBe(M.reserveAffichee({ zone: 'lourd', role: 'ligne', famille: 'developpe_couche_barre', grosse: M.reserveDeLaGrosse(v.choix, { aDesReculs: true }) })));
  });
  test('pas de pastille morte : le soulevé (plancher 2) donne « 1 » = « 2 », donc aucune pastille', () => {
    expect(M.pastillesDeReserve({ zone: 'lourd', famille: 'souleve_de_terre_barre' })).toBeNull();
    expect(M.pastillesDeReserve({ zone: 'mix', famille: 'souleve_de_terre_barre' })).toBeNull();
    expect(M.pastillesDeReserve({ zone: 'mix', famille: 'squat_barre' })).not.toBeNull();
  });
  test('la pastille choisie est cochée ; la reco dit la visée du jour (le défaut) ; « Me ménager » conseille le plus haut ; aucun mot de l’annonce', () => {
    const a = M.pastillesDeReserve({ zone: 'mix', famille: 'squat_barre', choisie: 1 });
    expect(a.valeurs.map((v) => v.choisie)).toEqual([true, false]);
    expect(a.conseillee).toBe(2);
    expect(a.reco).toBe('Pour ton profil, je vise 2 en réserve sur la grosse série : c’est la visée d’ordinaire.');
    const b = M.pastillesDeReserve({ zone: 'mix', famille: 'squat_barre', menager: true });
    expect(b.conseillee).toBe(2);
    expect(b.reco).not.toBe(a.reco);
    expect(b.reco).toMatch(/2 en réserve/);
    expect(a.detail).toMatch(/« 1 »/);
    [a, b].forEach((p) => expect(JSON.stringify(p)).not.toMatch(/prochaine séance|la prochaine fois/i));
  });
  test('sans zone connue : rien', () => { expect(M.pastillesDeReserve({ famille: 'squat_barre' })).toBeNull(); });
  test('la proposition de reculs et la carte portent les pastilles ; la carte prend la première barre où le choix change quelque chose', () => {
    const s = (t, reps) => ({ type_serie: t, reps });
    const prop = M.propositionDeReculs({ famille: 'developpe_couche_barre', series: [s('travail', 4), s('travail', 4), s('travail', 4)], nom: 'Le couché', objectif: 'force', debutant: false, plus65: false });
    expect(prop.etat).toBe('propose');
    expect(prop.pastilles.valeurs.map((v) => v.libelle)).toEqual(['1', '2']);
    const enPlace = M.propositionDeReculs({ famille: 'developpe_couche_barre', series: [s('travail', 4), s('recul', 8), s('recul', 8)], objectif: 'force', debutant: false, plus65: false, choisie: 1 });
    expect(enPlace.etat).toBe('en_place');
    expect(enPlace.pastilles.choisie).toBe(1);
    const bloc = { id: 'b1', statut: 'en_cours', debut: '2026-12-14', semaines: 4 };
    const inv = M.invitationDeReculs([bloc], '2026-12-18', {}, [{ slug: 'couche', nom: 'Le couché', routine_id: 'r', ...CONNUE, proposition: prop }]);
    expect(inv.pastilles).toEqual(prop.pastilles);
    const aucune = Object.assign({}, prop, { pastilles: undefined });
    expect(M.invitationDeReculs([bloc], '2026-12-18', {}, [{ slug: 'couche', nom: 'Le couché', routine_id: 'r', ...CONNUE, proposition: aucune }]).pastilles).toBeNull();
    // soulevé d'abord (aucune pastille), couché ensuite : la carte offre celles du couché
    const souleve = M.propositionDeReculs({ famille: 'souleve_de_terre_barre', series: [s('travail', 4), s('travail', 4), s('travail', 4)], nom: 'Le soulevé', objectif: 'force', debutant: false, plus65: false });
    expect(souleve.pastilles).toBeNull();
    const deux = M.invitationDeReculs([bloc], '2026-12-18', {}, [
      { slug: 'souleve', nom: 'Le soulevé', routine_id: 'r', ...CONNUE, proposition: souleve }, { slug: 'couche', nom: 'Le couché', routine_id: 'r', ...CONNUE, proposition: prop }]);
    expect(deux.pastilles).toEqual(prop.pastilles);
  });
  test('population protégée : la proposition elle-même n’existe pas, donc aucune pastille', () => {
    const s = (t, reps) => ({ type_serie: t, reps });
    expect(M.propositionDeReculs({ famille: 'squat_barre', series: [s('travail', 4), s('travail', 4), s('travail', 4)], objectif: 'force', debutant: true, plus65: false })).toBeNull();
  });
});

describe('E — la consigne compare à la visée de moins', () => {
  let n = 0;
  const brute = (kg, reps, ressenti) => ({ id: 'g' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti === undefined ? null : ressenti, type_serie: 'travail', exercise_slug: 'dc' });
  const jour = (md) => '2026-' + md + 'T18:00:00+00:00';
  const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
  // 8 reps à 100 kg : Mix, au haut de la zone
  function histoire(ressenti) {
    return ['09-08', '08-31', '08-24', '08-17', '08-10'].map((d, i) => ({ seance: { id: 'H' + i, debut: jour(d) },
      series: [brute(100, 8), brute(100, 8), i === 0 ? brute(100, 8, ressenti) : brute(100, 8)] }));
  }
  const apres = (g) => new Date(Date.parse(g[0].seance.debut) + 3 * 86400000).toISOString();
  const consigne = (g, o) => M.consigneDExercice(g, undefined, apres(g), Object.assign({}, OPTIONS, o || {})).consigne;
  test('1 en réserve à une visée de 2 : la garde ; la même séance sous « 1 » (visée 1) : plus de garde', () => {
    const sans = consigne(histoire('reste_1'));
    expect(sans.fondement.effortVise).toMatchObject({ effet: 'garde', reserve: 1, visee: 2 });
    expect(sans.fondement.effortVise.grosse).toBeUndefined();
    const avec = consigne(histoire('reste_1'), { reserveGrosse: -1 });
    expect((avec.fondement.effortVise || {}).effet).not.toBe('garde');
  });
  test('0 en réserve : la garde reste, la visée de moins (1) est écrite au fondement', () => {
    const avec = consigne(histoire('reste_0'), { reserveGrosse: -1 });
    expect(avec.fondement.effortVise).toMatchObject({ effet: 'garde', reserve: 0, visee: 1, grosse: -1 });
  });
  test('sans `reserveGrosse` (ou à 0), la consigne est identique à celle d’avant, clé pour clé', () => {
    ['reste_3_plus', 'reste_2', 'reste_1', 'reste_0'].forEach((r) => {
      const a = consigne(histoire(r));
      expect(JSON.stringify(consigne(histoire(r), { reserveGrosse: 0 }))).toBe(JSON.stringify(a));
    });
  });
  test('un +1 reçu par erreur ne fait rien (seul -1 existe)', () => {
    const a = consigne(histoire('reste_1'));
    expect(JSON.stringify(consigne(histoire('reste_1'), { reserveGrosse: 1 }))).toBe(JSON.stringify(a));
  });
});

describe('F — le plan', () => {
  const CONSIGNE = { etat: 'progression', zone: 'lourd', palier: 135, n: 1, ligne: { charge: 135, vise: 4 }, haut: null };
  function seance(reculs, slug) {
    let k = 0;
    const id = () => 'x-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, slug || 'bc', id, { series: 1 + reculs });
    se.exercices[0].series.forEach((s, i) => { if (i >= 1) s.type_serie = 'recul'; s.reps_visees = i >= 1 ? 5 : 4; });
    return se;
  }
  function entrees(choix, extra, slug) {
    const sl = slug || 'bc';
    const se = seance(2, sl);
    return Object.assign({
      seance: { id: 'S', debut: '2026-12-14T10:00:00Z', edition: false, exercices: se.exercices },
      consignes: { [sl]: { consigne: Object.assign({}, CONSIGNE), contexte: { cran: 137.5, haut: null } } },
      reglage: 'normal', paris: [],
      catalogue: { [sl]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } },
      reserve: { lancement: R.LANCEMENT_RESERVE, passes: {} },
      escalier: { cartes: [], reculsRoutine: { [sl]: 2 } },
      programme: choix === undefined ? undefined : { blocs: [], reculs: { reponses: {}, candidats: [], choix: { [sl]: choix } } }
    }, extra || {});
  }
  const plan = (e) => T.planDeSeance(e);

  test('sans choix, avec « 2 » (la visée d’ordinaire) : le plan est identique octet pour octet (aucune clé de plus)', () => {
    const a = JSON.stringify(plan(entrees()));
    expect(JSON.stringify(plan(entrees(2)))).toBe(a);
    const x = plan(entrees(2)).exercices[0];
    expect(x.grosse).toBeUndefined();
  });
  test('« 1 » : la visée de l’exercice en reculs perd 1 (table et affichée), le plan le dit, les invariants se taisent', () => {
    const base = plan(entrees(2)).exercices[0];
    expect(base.reserveVisee).toBe(2);
    const e = entrees(1);
    const p = plan(e);
    const x = p.exercices[0];
    expect(x.reserveVisee).toBe(base.reserveVisee - 1);
    expect(x.reserveAffichee).toBe(base.reserveAffichee - 1);
    expect(x.grosse).toBe(-1);
    expect(x.gardeDeLigne).toBe(1);
    (x.paris || []).filter(Boolean).forEach((q) => { if (q.fondement && q.fondement.reserve_visee !== undefined) expect(q.fondement.reserve_visee).toBe(base.reserveAffichee - 1); });
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
  });
  test('jamais sous 0 ni sous le plancher affiché, quelle que soit la zone de la consigne', () => {
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((z) => {
      const c = Object.assign({}, CONSIGNE, { zone: z });
      const e = entrees(1, { consignes: { bc: { consigne: c, contexte: { cran: 137.5, haut: null } } } });
      const x = plan(e).exercices[0];
      expect(x.reserveVisee).toBeGreaterThanOrEqual(0);
      expect(x.reserveAffichee).toBeGreaterThanOrEqual(0);
    });
  });
  test('le plancher de la barre tient dans le plan : au squat « 1 » donne 1 ; au soulevé (plancher 2) « 1 » ne change rien à l’affichée, invariants muets', () => {
    const SQ = 'squat_barre', SO = 'souleve_de_terre_barre';
    expect(plan(entrees(2, {}, SQ)).exercices[0].familleDeBarre).toBe('squat_barre');
    expect(plan(entrees(1, {}, SQ)).exercices[0].reserveAffichee).toBe(1);
    const eSO = entrees(1, {}, SO);
    const pSO = plan(eSO), x = pSO.exercices[0];
    expect(x.familleDeBarre).toBe('souleve_de_terre_barre');
    expect(x.reserveAffichee).toBe(2);
    expect(x.reserveAffichee).toBe(plan(entrees(2, {}, SO)).exercices[0].reserveAffichee);
    expect(T.verifierPlan(pSO, eSO, null).erreurs).toEqual([]);
  });
  test('un choix « 1 » sur un exercice sans reculs dans la routine : aucun effet', () => {
    const e = entrees(1, { escalier: { cartes: [], reculsRoutine: { bc: 0 } } });
    const sans = entrees(2, { escalier: { cartes: [], reculsRoutine: { bc: 0 } } });
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(sans)));
  });
  test('population protégée (débutant) : aucun effet, déjà au plancher 2', () => {
    const e = entrees(1, { debutant: true });
    const sans = entrees(2, { debutant: true });
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(sans)));
    expect(plan(e).exercices[0].grosse).toBeUndefined();
  });
  test('en Édition : aucun effet', () => {
    const e = entrees(1); e.seance.edition = true;
    const s = entrees(2); s.seance.edition = true;
    expect(JSON.stringify(plan(e))).toBe(JSON.stringify(plan(s)));
  });
  test('la rampe de l’effort au fil du bloc s’additionne : UN total par semaine (Mix 2 + rampe, moins 1), jamais sous 0, plafonné 3, invariants muets', () => {
    const bloc = { id: 'b1', statut: 'en_cours', zone: 'mix', debut: '2026-12-14', semaines: 5, decharge: true };
    const pop = { objectif: 'muscle', plus65: false, debutant: false };
    const attendus = [[0, 2], [7, 1], [14, 1], [21, 0]];   // la rampe 4 semaines de travail : +2, +1, +1, 0
    attendus.forEach(([jours, d]) => {
      const debut = new Date(Date.parse('2026-12-14T10:00:00Z') + jours * 86400000).toISOString();
      const ex = (choix) => {
        const e = entrees(choix, { consignes: { bc: { consigne: Object.assign({}, CONSIGNE, { zone: 'mix' }), contexte: { cran: 137.5, haut: null } } } });
        e.seance.debut = debut;
        e.programme.blocs = [bloc];
        e.programme.effort = { reponses: { effort_b1: { r: 'monter', le: '2026-12-14' } }, population: pop };
        return e;
      };
      const sans = plan(ex(2));
      expect(sans.decalage).toBe(d);
      expect(sans.exercices[0].reserveVisee).toBe(Math.min(3, 2 + d));
      const e1 = ex(1);
      const avec = plan(e1);
      expect(avec.exercices[0].reserveVisee).toBe(Math.min(3, Math.max(0, 2 + d - 1)));
      expect(avec.exercices[0].grosse).toBe(-1);
      expect(T.verifierPlan(avec, e1, null).erreurs).toEqual([]);
    });
  });
  test('le vérificateur I56 voit une visée qui ignore le choix', () => {
    const e = entrees(1);
    const p = plan(e);
    p.exercices[0].reserveVisee += 1; p.exercices[0].reserveAffichee += 1;
    expect(T.verifierPlan(p, e, null).erreurs.join(' ')).toMatch(/I56/);
  });
});
