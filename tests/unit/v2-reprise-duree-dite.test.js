/** @jest-environment node */
//
// 23/12/2026 (delta « la reprise : moins de séries », §6) — LA CARTE D'UNE ROUTINE DIT LA SÉANCE QUE LA REPRISE FERA. Après plus de douze semaines, sur « Oui, on repart en
// douceur », la séance créée garde 2 séries sur 3 : l'accueil annonçait encore « 9 séries » et la durée entière. Le compte et la durée se lisent sur le plan d'un aperçu
// (`consigne.retourSeries`), jamais sur une seconde règle. Et l'aperçu gardait la prudence de son premier calcul : « Oui » n'y entrait pas.

process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
['modele', 'poids', 'profil', 'palier', 'periode', 'semaine', 'moteur', 'bilan', 'routines', 'seance', 'plan', 'equilibres'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THMoteur, S = global.THSeance, P = global.THPlan, Pr = global.THProfil, Mo = global.THModele;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

const AUJ = '2026-12-01';
const jour = (n) => new Date(Date.parse(AUJ + 'T17:00:00Z') + n * 864e5).toISOString();
const fiche = (slug, prim) => ({ slug, nom: slug, mesure: 'charge_reps', equipement: 'machine', charge: 'machine', muscles_primaires: [prim], muscles_secondaires: [], muscles_stabilisateurs: [] });
const CAT = { a: fiche('a', 'pectoraux'), b: fiche('b', 'dos'), c: fiche('c', 'quadriceps') };
const routine = (n) => ({ id: 'r1', nom: 'Corps entier', exercices: ['a', 'b', 'c'].map((slug, i) => ({ id: 'l' + i, exercise_slug: slug, repos_cible_s: 120, groupe_superset: null,
  series: Array.from({ length: n[i] }, () => ({ type_serie: 'travail', reps: 8 })) })) });
// Trois séances des trois exercices ; la dernière `fin` jours avant aujourd'hui.
const histoire = (fin) => [-fin - 14, -fin - 7, -fin].map((j, k) => ({ seance: { id: 'h' + k, debut: jour(j) },
  series: [0, 1, 2].map((i) => ({ id: 'h' + k + i, session_id: 'h' + k, rang: i, charge_kg: 50, reps: 8, rpe: null, ressenti: null, type_serie: 'travail', validee_a: jour(j) })) }));
const OUI = { cartes_semaine: { [Pr.CLE_REPRISE_DOUCE]: { r: 'oui', le: AUJ } }, intention: 'progresser', objectif: 'muscle' };
const SANS = { cartes_semaine: {}, intention: 'progresser', objectif: 'muscle' };

// Le vrai enchaînement de l'app, de la carte au plan ; seules les entrées du plan sont posées ici (la consigne vient du vrai moteur, la prudence du vrai gel).
function app(o) {
  const h = histoire(o.fin);
  let n = 0;
  const ctx = {
    Moteur: M, Seance: S, Plan: P, Profil: Pr, Modele: Mo, profil: o.profil, local: { seances: h.map((x) => x.seance), series: [], exercices: Object.values(CAT) }, routines: [], sessionActive: null,
    seance: null, consignes: null, consignesSauvees: null, versionConsignes: 0, phaseGelee: null, objectifGele: null, prioritesGelees: null, volumeGele: null, reserveGelee: null,
    debutantGele: null, prudenceGelee: null, constats: null, planMemo: null, etatsExercices: null, rejeuEnCours: null, retourMemo: null, plans: 0,
    userId: () => 'u', uuid: () => 'q' + (++n), jourDuJour: () => AUJ, instantDuCalcul: () => jour(0), corpus: () => null, faits: { debutsDesSeances: () => h.map((x) => x.seance.debut) },
    catalogueIndexe: () => CAT, avecLesAjoutsDeLaSemaine: (r) => ({ routine: o.ajout ? Object.assign({}, r, { exercices: r.exercices.concat([o.ajout]) }) : r }),
    chauffesPrevuesDeLaRoutine: () => [], parSerieDeLaPersonne: () => null, semaineAllegeeEnCours: () => o.allegee === true,
  };
  ctx.entreesDuPlan = () => {
    ctx.plans++;
    const prudence = ctx.prudenceDeLaSeance(), consignes = {}, seriesRoutine = {};
    ctx.seance.exercices.forEach((x) => {
      consignes[x.exercise_slug] = M.consigneDExercice(h.map((q) => ({ seance: q.seance, series: q.series.map((s) => Object.assign({ exercise_slug: x.exercise_slug }, s)) })), null, jour(0),
        { mesure: 'charge_reps', reglage: 'normal', equipement: 'machine', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true, prudence, seancesSousConsigne: h.map((q) => q.seance.id) });
      seriesRoutine[x.exercise_slug] = x.series.length;
    });
    return { seance: { id: ctx.seance.id, debut: jour(0), edition: false, exercices: ctx.seance.exercices, gestes: [] }, consignes, precedents: {}, catalogue: CAT, paris: [], suites: {},
             reglage: 'normal', objectif: 'muscle', debutant: false, prudence, escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine, marches: [] } };
  };
  vm.createContext(ctx);
  ['prudenceDeLaSeance', 'avecEtatDeRejeu', 'lireLApercu', 'seriesGardeesAuRetour', 'ciblesPlusCourtes', 'structureDeLaRoutine', 'structureDuJour', 'tempsDeLaRoutine']
    .forEach((f) => vm.runInContext(extraire(f), ctx));
  return ctx;
}
const temps = (c, r) => { c.r = r; return vm.runInContext('tempsDeLaRoutine(r)', c); };
const minutes = (r, n) => sp(M.texteDureeEstimee(M.dureeEstimee(M.structureDeRoutine(routine(n).exercices, CAT))));

describe('la carte d’une routine le jour où ses exercices reviennent', () => {
  test('⚠️ DISCRIMINANT — « Oui », 100 jours, 3 × 3 séries : 3 séries en moins, et la durée de 6 séries, pas de 9', () => {
    const t = temps(app({ fin: 100, profil: OUI }), routine([3, 3, 3]));
    expect(t.seriesEnMoins).toBe(3);
    expect(sp(t.texte)).toBe(minutes(null, [2, 2, 2]));
    expect(sp(t.texte)).not.toBe(minutes(null, [3, 3, 3]));
  });
  test('par exercice, le compte du plan : 1, 4 et 5 séries en gardent 1, 2 et 3', () => {
    const c = app({ fin: 100, profil: OUI }), r = routine([1, 4, 5]);
    expect(temps(c, r).seriesEnMoins).toBe(4);
    c.r = r;
    expect(vm.runInContext('structureDuJour(r, structureDeLaRoutine(r)).map(function (e) { return e.tr; })', c)).toEqual([1, 2, 3]);
    expect(temps(c, r).lignes).toEqual([{ series: 1, prevues: 1 }, { series: 2, prevues: 4 }, { series: 3, prevues: 5 }]);
  });
  test('56 jours, ou sans « Oui » : la routine entière ; sans « Oui », aucun plan ne se calcule', () => {
    const court = app({ fin: 56, profil: OUI }), sans = app({ fin: 100, profil: SANS });
    [court, sans].forEach((c) => {
      const t = temps(c, routine([3, 3, 3]));
      expect([t.seriesEnMoins, sp(t.texte), t.lignes]).toEqual([0, minutes(null, [3, 3, 3]), null]);
    });
    expect([court.plans, sans.plans]).toEqual([1, 0]);
  });
  test('un exercice ajouté par la semaine n’est pas dans la routine : il garde ses séries, comme à la création', () => {
    const c = app({ fin: 100, profil: OUI, ajout: Object.assign({}, routine([3, 3, 3]).exercices[0], { id: 'aj' }) });
    expect(temps(c, routine([3, 3, 3])).seriesEnMoins).toBe(3);
  });
  test('en semaine allégée : une seule réduction, celle de la semaine ; l’aperçu ne se joue pas', () => {
    const c = app({ fin: 100, profil: OUI, allegee: true }), t = temps(c, routine([3, 3, 3]));
    expect([t.seriesEnMoins, c.plans]).toEqual([3, 0]);
    expect(sp(t.texte)).toMatch(/^Décharge/);
  });
  test('gardé d’un rendu à l’autre, recalculé quand les séances changent', () => {
    const c = app({ fin: 100, profil: OUI }), r = routine([3, 3, 3]);
    temps(c, r); temps(c, r);
    expect(c.plans).toBe(1);
    c.local = Object.assign({}, c.local, { seances: c.local.seances.slice() });
    temps(c, r);
    expect(c.plans).toBe(2);
  });
});

describe('l’aperçu ne garde pas la prudence d’avant (accueil et widget)', () => {
  test('⚠️ DISCRIMINANT — un aperçu calculé AVANT le « Oui » : celui d’après le connaît, et la séance en cours garde ses propres gels', () => {
    const c = app({ fin: 100, profil: SANS });
    c.r = routine([3, 3, 3]);
    const gardees = () => vm.runInContext('lireLApercu(r, {}, function (x) { return x.consigne.retourSeries ? x.consigne.retourSeries.series : null; })', c);
    c.prudenceGelee = { seanceId: 'vraie', prudence: { a: 1 } };
    c.debutantGele = { seanceId: 'vraie', debutant: true };
    expect(gardees()).toEqual([null, null, null]);
    c.profil = OUI;
    expect(gardees()).toEqual([2, 2, 2]);
    expect([c.prudenceGelee.seanceId, c.debutantGele.seanceId]).toEqual(['vraie', 'vraie']);
  });
});

describe('« J’ai peu de temps » le jour d’une reprise', () => {
  const complet = M.structureDeRoutine(routine([5, 5, 5]).exercices, CAT), duJour = M.structureDuRetour(complet, [3, 3, 3]);
  test('la structure du jour : la grosse série d’abord, puis les premiers reculs ; jamais plus que la routine', () => {
    const s = (tr, rec, n) => { const e = M.structureDuRetour([{ slug: 'a', tr, rec }], [n])[0]; return [e.tr, e.rec]; };
    expect([s(3, 0, 2), s(1, 4, 3), s(2, 0, 3), s(3, 1, null)]).toEqual([[2, 0], [1, 2], [2, 0], [3, 1]]);
    expect(duJour.map((e) => e.tr)).toEqual([3, 3, 3]);
    expect(complet.map((e) => e.tr)).toEqual([5, 5, 5]);
  });
  test('I32 — le premier exercice se juge sur la séance du jour ; sans `duJour`, sur la routine entière', () => {
    const un = M.structureDeRoutine(routine([2, 2, 2]).exercices, CAT), jourUn = M.structureDuRetour(un, [1, 1, 1]);
    const erreurs = (rc) => P.verifierPlan({ exercices: [] }, { raccourci: rc }).erreurs.filter((m) => /^I32/.test(m));
    expect(erreurs({ complet: un, duJour: jourUn, raccourcie: jourUn })).toEqual([]);
    expect(erreurs({ complet: un, raccourcie: jourUn }).join()).toMatch(/premier exercice/);
  });
});
