// 221 — LE BLOC HYPERTROPHIE (MOTEUR §19.2, amendement 221 ; I37 réécrit ; I114).
process.env.TZ = 'Europe/Paris';
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/routines.js');
require('../../v2/js/generateur.js');
const Plan = require('../../v2/js/plan.js');

const SQUAT = 'squat_barre', COUCHE = 'developpe_couche_barre', SOULEVE = 'souleve_de_terre_barre';
const bloc = (o) => Object.assign({ id: 'b1', dossier: 'Haut', zone: 'hypertrophie', debut: '2026-11-02', semaines: 4, decharge: true,
  exercices: [SQUAT, COUCHE, SOULEVE, 'curl_biceps'], statut: 'en_cours', grosse_serie: false }, o || {});
const FAM = { [SQUAT]: SQUAT, [COUCHE]: COUCHE, [SOULEVE]: SOULEVE, curl_biceps: null };

describe('221 — les zones proposées suivent l’objectif', () => {
  test.each([['force', ['lourd', 'mix']], ['forme', ['lourd', 'mix']], ['calisthenie', ['lourd', 'mix']], [null, ['lourd', 'mix', 'hypertrophie']],
    ['muscle', ['lourd', 'mix', 'hypertrophie']], ['les_deux', ['lourd', 'mix', 'hypertrophie']]])('%s', (o, zones) => {
    expect(M.zonesDeBloc(o)).toEqual(zones);
  });
  test('la zone du premier bloc ne change pas', () => {
    expect(M.zoneDuPremierBloc('force')).toBe('lourd');
    expect(M.zoneDuPremierBloc('muscle')).toBe('mix');
  });
});

describe('221 — la structure d’un bloc Hypertrophie', () => {
  test('une barre en Les deux : grosse série Lourd (garde = la réserve affichée de Lourd, 2), puis la zone du bloc', () => {
    const s = M.structureDeBloc(bloc({ grosse_serie: true }), SQUAT);
    expect(s).toEqual({ zone: 'lourd', grosse: true, zoneGrosse: 'lourd', garde: 2, zoneReculs: 'hypertrophie' });
    expect(M.structureDeBloc(bloc({ grosse_serie: true }), COUCHE).grosse).toBe(true);
  });
  test('sans la case : pas de grosse série', () => {
    expect(M.structureDeBloc(bloc(), SQUAT)).toEqual({ zone: 'hypertrophie', grosse: false, zoneGrosse: null, garde: null });
  });
  test('défaut : désactivé partout (18/12/2026, la grosse série se propose, jamais cochée d’office)', () => {
    expect(M.grosseSerieParDefaut('les_deux')).toBe(false);
    expect(M.grosseSerieParDefaut('muscle')).toBe(false);
  });
  test('le soulevé reste en Mix, jamais de grosse série', () => {
    expect(M.structureDeBloc(bloc({ grosse_serie: true }), SOULEVE)).toEqual({ zone: 'mix', grosse: false, zoneGrosse: null, garde: null });
  });
  test('un accessoire ne reçoit rien', () => {
    expect(M.structureDeBloc(bloc(), null).zone).toBeNull();
  });
  test('un bloc Lourd ou Mix : la zone du bloc', () => {
    expect(M.structureDeBloc(bloc({ zone: 'mix' }), SOULEVE).zone).toBe('mix');
    expect(M.structureDeBloc(bloc({ zone: 'lourd' }), SQUAT).zone).toBe('lourd');
  });
  test('les lignes posées : soulevé en Mix, barres en Hypertrophie, accessoire sans ligne', () => {
    const l = M.zonesPosees(bloc(), () => 'x', 'u', FAM);
    expect(l.map((x) => [x.exercise_slug, x.zone])).toEqual([[SQUAT, 'hypertrophie'], [COUCHE, 'hypertrophie'], [SOULEVE, 'mix']]);
    const g = M.zonesPosees(bloc({ grosse_serie: true }), () => 'x', 'u', FAM);
    expect(g.map((x) => [x.exercise_slug, x.zone])).toEqual([[SQUAT, 'lourd'], [COUCHE, 'lourd'], [SOULEVE, 'mix']]);
  });
});

describe('221 — après un bloc Hypertrophie', () => {
  test('la carte propose Lourd d’abord, jamais Hypertrophie', () => {
    expect(M.blocSuivant(bloc(), false, 'les_deux').zone).toBe('lourd');
    expect(M.blocSuivant(bloc({ zone: 'mix' }), false, 'les_deux').zone).toBe('lourd');
    expect(M.blocSuivant(bloc({ zone: 'lourd' }), false, 'les_deux').zone).toBe('mix');
    const c = M.carteFinDeBloc(bloc({ grosse_serie: true }), { exercices: {}, paris: null }, {}, null, false, 'les_deux');
    expect(c.commencer).toBe('Commencer le bloc Lourd');
    expect(c.pourquoi).toBe(M.phraseBlocHypertrophie(true));
    expect(c.pourquoi).toContain('Hypertrophie (9-12)');
    expect(c.pourquoi).toContain('ta première série reste lourde pour garder ta force');
    expect(c.sources.map((s) => s.type)).toEqual(['etude', 'coachs', 'coachs', 'etude']);
  });
  test('la carte ne compare pas les paris tenus d’un bloc à l’autre', () => {
    const c = M.carteFinDeBloc(bloc(), { exercices: {}, paris: { verifies: 4, juste: 3, basse: 0, haute: 1 } }, {}, null);
    expect(c.paris).toMatch(/4 prévisions/);
    expect(JSON.stringify(c)).not.toMatch(/précédent|que le bloc/);
  });
});

describe('221 — Mix → Hypertrophie en cours de bloc', () => {
  test('la semaine, la décharge et le début restent', () => {
    const b = bloc({ zone: 'mix' });
    const a = M.ajusterBlocEnCours(b, 'hypertrophie', true, 'les_deux', '2026-11-10T10:00:00Z');
    expect(a.zone).toBe('hypertrophie');
    expect(a.grosse_serie).toBe(true);
    ['id', 'debut', 'semaines', 'decharge', 'exercices', 'statut'].forEach((k) => expect(a[k]).toEqual(b[k]));
    expect(M.semaineDuBloc(a, '2026-11-10')).toBe(M.semaineDuBloc(b, '2026-11-10'));
    expect(M.dechargePlanifiee(a, [])).toBe(true);
  });
  test('refusé en objectif force', () => {
    expect(M.ajusterBlocEnCours(bloc({ zone: 'mix' }), 'hypertrophie', false, 'force', 't')).toBeNull();
  });
  test('le but a changé depuis : le bloc garde sa zone et ses exercices se changent (relecture du 23/12, REN2-3)', () => {
    const b = bloc({ zone: 'hypertrophie' });
    expect(M.zonesDuBlocEnCours(b, 'force')).toEqual(['hypertrophie', 'lourd', 'mix']);
    expect(M.zonesDuBlocEnCours(b, 'muscle')).toEqual(['lourd', 'mix', 'hypertrophie']);
    expect(M.zonesDuBlocEnCours(null, 'force')).toEqual(['lourd', 'mix']);
    expect(M.ajusterBlocEnCours(b, 'hypertrophie', false, 'force', 't').zone).toBe('hypertrophie');
  });
  test('la grosse série ne reste pas hors Hypertrophie', () => {
    expect(M.ajusterBlocEnCours(bloc({ zone: 'hypertrophie', grosse_serie: true }), 'mix', true, 'les_deux', 't').grosse_serie).toBe(false);
  });
});

describe('221 — I37 et I114', () => {
  const verif = (programme) => { const r = Plan.verifierPlan({ exercices: [], lignes: [] }, { programme }); return (Array.isArray(r) ? r : (r && r.erreurs) || []).filter((x) => /I3[67]|I114/.test(x)); };
  test('I37 : une zone inconnue est refusée, quelle que soit la zone connue et l’objectif', () => {
    expect(verif({ blocs: [bloc({ zone: 'xyz' })], lignes: [], objectif: 'les_deux', familles: FAM }).join()).toMatch(/I37/);
    expect(verif({ blocs: [bloc()], lignes: [], objectif: 'les_deux', familles: FAM })).toEqual([]);
  });
  test('I37 : objectif passé à force pendant un bloc Hypertrophie en cours : le bloc va à son terme, aucune violation', () => {
    expect(verif({ blocs: [bloc()], lignes: [], objectif: 'force', familles: FAM })).toEqual([]);
    expect(verif({ blocs: [bloc()], lignes: [], objectif: null, familles: FAM })).toEqual([]);
  });
  test('objectif passé à force pendant un bloc Hypertrophie : plan sans violation, la carte de fin ne propose pas Hypertrophie', () => {
    const S2 = require('../../v2/js/seance.js');
    let k = 0; const id = () => 'f-s' + (++k);
    let se = S2.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S2.ajouterExercice(se, SQUAT, id, { series: 3 });
    se.exercices[0].series.forEach((x) => { x.reps_visees = 8; });
    const b = bloc({ debut: '2026-10-26', exercices: [SQUAT] });
    const e = {
      seance: { id: 'S', debut: '2026-10-31T10:00:00Z', edition: false, exercices: se.exercices },
      consignes: { [SQUAT]: { consigne: { etat: 'progression', zone: 'hypertrophie', palier: 150, n: 1, ligne: { charge: 150, vise: 8 }, haut: null }, contexte: { cran: 152.5, haut: null } } },
      reglage: 'normal', paris: [], objectif: 'force',
      programme: { blocs: [b], lignes: [], objectif: 'force', familles: { [SQUAT]: SQUAT } },
      catalogue: { [SQUAT]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } }
    };
    expect(Plan.verifierPlan(Plan.planDeSeance(e), e).erreurs).toEqual([]);
    expect(M.zonesDeBloc('force')).not.toContain('hypertrophie');
    expect(M.blocSuivant(b, false, 'force').zone).not.toBe('hypertrophie');
  });
  test('I114 : une grosse série hors Hypertrophie', () => {
    expect(verif({ blocs: [bloc({ zone: 'mix', grosse_serie: true })], lignes: [], objectif: 'les_deux', familles: FAM }).join()).toMatch(/I114/);
  });
  test('I114 : le soulevé à 8-10 est refusé, en Mix accepté', () => {
    const b = bloc();
    const ligne = (zone) => ({ id: 'l', exercise_slug: SOULEVE, zone, origine: 'bloc', bloc_id: 'b1', corrigee_a: new Date(2026, 10, 2).toISOString() });
    expect(verif({ blocs: [b], lignes: [ligne('hypertrophie')], objectif: 'les_deux', familles: FAM }).join()).toMatch(/I114/);
    expect(verif({ blocs: [b], lignes: [ligne('mix')], objectif: 'les_deux', familles: FAM })).toEqual([]);
  });
});

describe('221 — grosse_serie dans les écritures (blocs_grosse_serie_ok)', () => {
  test('passer Hypertrophie → Mix / Lourd pose grosse_serie=false', () => {
    ['mix', 'lourd'].forEach((z) => {
      const a = M.ajusterBlocEnCours(bloc({ grosse_serie: true }), z, true, 'les_deux', 't');
      expect(a.zone).toBe(z);
      expect(a.grosse_serie).toBe(false);
    });
  });
  test('la case n’est jamais vraie hors Hypertrophie, quelle que soit la demande', () => {
    expect(M.ajusterBlocEnCours(bloc({ zone: 'mix', grosse_serie: false }), 'lourd', true, 'les_deux', 't').grosse_serie).toBe(false);
    expect(M.ajusterBlocEnCours(bloc({ zone: 'mix' }), 'hypertrophie', true, 'les_deux', 't').grosse_serie).toBe(true);
  });
});

// ═══ LE PLAN RÉEL : planDeSeance + verifierPlan (I114) ═══════════════════════════════════════════════════════════════════════════
describe('221 — le plan du bloc Hypertrophie (planDeSeance)', () => {
  global.self = global;
  const S = require('../../v2/js/seance.js');
  const T = Plan;
  require('../../v2/js/reserve.js');
  const seance = (slug, n) => {
    let k = 0; const id = () => 'x-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, slug, id, { series: n });
    se.exercices[0].series.forEach((s) => { s.reps_visees = 8; });
    return se;
  };
  const entrees = (se, slug, zone, b) => ({
    seance: { id: 'S', debut: '2026-10-31T10:00:00Z', edition: false, exercices: se.exercices },
    consignes: { [slug]: { consigne: { etat: 'progression', zone, palier: 150, n: 1, ligne: { charge: 150, vise: zone === 'lourd' ? 4 : 8 }, haut: null }, contexte: { cran: 152.5, haut: null } } },
    reglage: 'normal', paris: [], objectif: 'les_deux',
    programme: { blocs: [b], lignes: [], objectif: 'les_deux', familles: { [slug]: FAM[slug] || null } },
    catalogue: { [slug]: { equipement: 'barre', mesure: 'charge_reps', pas: 2.5 } }
  });
  const B = (o) => bloc(Object.assign({ debut: '2026-10-26', exercices: [SQUAT, SOULEVE] }, o || {}));

  test('squat en grosse série : 1 série Lourd puis des reculs, I114 tenu', () => {
    const e = entrees(seance(SQUAT, 4), SQUAT, 'lourd', B({ grosse_serie: true }));
    const p = T.planDeSeance(e);
    const x = p.exercices[0];
    expect(x.blocHypertrophie).toEqual({ zone: 'lourd', grosse: true, reculs: 3 });
    expect(x.lignes.map((l) => l.type)).toEqual(['travail', 'recul', 'recul', 'recul']);
    expect(x.reculs.grosse).toBe(150);
    expect(T.verifierPhrases(p)).toEqual([]);
    x.lignes.slice(1).forEach((l) => expect(l.recul.vise).toBe(9));
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    // les séries de la séance, elles, ne sont pas modifiées
    expect(e.seance.exercices[0].series.every((s) => s.type_serie !== 'recul')).toBe(true);
  });
  // 23/12/2026 (PLA1-4) — la question d'effort suit la grosse série du bloc, écrite « travail » dans la séance.
  test('grosse série faite sans effort noté : la question se pose sous elle, pas sous le dernier recul', () => {
    let se = seance(SQUAT, 4);
    se = S.modifierSerie(se, 0, 0, { charge_kg: 150, reps: 4 });
    se = S.valider(se, 0, 0, new Date('2026-10-31T10:05:00Z'));
    const e = Object.assign(entrees(se, SQUAT, 'lourd', B({ grosse_serie: true })), { reserve: { lancement: '2026-10-01', passes: {} } });
    const p = T.planDeSeance(e);
    expect(p.exercices[0].questionReserve).toBeTruthy();
    expect(p.exercices[0].serieReserve).toBe(0);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('squat sans grosse série : tout en 8-10, aucun recul', () => {
    const e = entrees(seance(SQUAT, 3), SQUAT, 'hypertrophie', B());
    const p = T.planDeSeance(e);
    expect(p.exercices[0].lignes.map((l) => l.type)).toEqual(['travail', 'travail', 'travail']);
    expect(p.exercices[0].blocHypertrophie).toEqual({ zone: 'hypertrophie', grosse: false, reculs: 0 });
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('soulevé : Mix même avec la grosse série, aucun recul ; en 8-10, I114 le voit', () => {
    const e = entrees(seance(SOULEVE, 3), SOULEVE, 'mix', B({ grosse_serie: true }));
    const p = T.planDeSeance(e);
    expect(p.exercices[0].blocHypertrophie).toEqual({ zone: 'mix', grosse: false, reculs: 0 });
    expect(p.exercices[0].lignes.map((l) => l.type)).toEqual(['travail', 'travail', 'travail']);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    const mauvais = entrees(seance(SOULEVE, 3), SOULEVE, 'hypertrophie', B({ grosse_serie: true }));
    expect(T.verifierPlan(T.planDeSeance(mauvais), mauvais).erreurs.join()).toMatch(/I114/);
  });
  test('grosse série avec une consigne en 8-10 : I114 le voit', () => {
    const e = entrees(seance(SQUAT, 4), SQUAT, 'hypertrophie', B({ grosse_serie: true }));
    expect(T.verifierPlan(T.planDeSeance(e), e).erreurs.join()).toMatch(/I114/);
  });
  test('un bloc pas encore commencé ou un exercice hors bloc : rien ne change', () => {
    const e = entrees(seance(SQUAT, 4), SQUAT, 'lourd', B({ grosse_serie: true, debut: '2026-11-09' }));
    expect(T.planDeSeance(e).exercices[0].blocHypertrophie).toBeNull();
    const h = entrees(seance(SQUAT, 4), SQUAT, 'lourd', B({ grosse_serie: true, exercices: [COUCHE] }));
    expect(T.planDeSeance(h).exercices[0].blocHypertrophie).toBeNull();
  });
});
