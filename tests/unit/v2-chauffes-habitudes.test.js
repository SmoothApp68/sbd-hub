/** @jest-environment node */
//
// 26/12/2026 (MOTEUR §9.15 et §9.41, delta « Chauffes : une plus lourde, une au second exercice, et tes habitudes ») — les règles d'Aurélien du 26/12 :
// une chauffe courte au second exercice lourd du même muscle ; 4 fois d'affilée fait l'habitude, dans les deux sens ; la chauffe écrite dans une routine ne
// change que par la question de fin de séance.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/routines.js');
require('../../v2/js/semaine.js');
require('../../v2/js/generateur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
const E = require('../../v2/js/equilibres.js');
const F = require('../../v2/js/faits.js');

const P = M.propositionDeChauffes;
const machine = (extra) => Object.assign({ equipement: 'machine', reference: 100, cran: 5, reps: 7, premier: false, deja_sollicite: true, dejaTravaille: true }, extra || {});

describe('le second exercice lourd du même muscle, hors barre', () => {
  test('DISCRIMINANT — à 8 reps et moins : UNE chauffe, 65 kg × 5 pour 100 kg (avant : rien)', () => {
    [6, 7, 8].forEach((reps) => {
      const r = P(machine({ reps }));
      expect(r.raison).toBe('second');
      expect(r.lignes).toEqual([[65, 5]]);
      expect(M.pourquoiDesChauffes(r)).toMatch(/^Le muscle a déjà travaillé : une chauffe courte/);
    });
  });
  test('rien à 9 reps et plus, sur une isolation, avec peu de temps, ni sous 60 % du max estimé', () => {
    [{ reps: 10 }, { isolation: true }, { peuDeTemps: true }, { e1rm: 200 }].forEach((x) => expect(P(machine(x)).mode).toBe('rien'));
  });
  test('la même charge une fois posée (une seule règle pour proposer et pour remplir)', () => {
    const l = M.chauffesDe(machine({ coach: true, routine: [null] })).lignes[0];
    expect([l.charge, l.reps]).toEqual([65, 5]);
  });
});

describe('la chauffe unique vaut pour une ligne écrite dans une routine', () => {
  test('DISCRIMINANT — presse 200 × 10, une ligne : 150 (avant : 140) ; ses reps écrites restent', () => {
    const l = M.chauffesDe({ equipement: 'machine', reference: 200, cran: 5, reps: 10, routine: [8] }).lignes[0];
    expect([l.charge, l.reps]).toEqual([150, 8]);
  });
});

describe('Moteur.habitudeDesGestes : le seul compte', () => {
  const h = (t) => M.habitudeDesGestes(t.split(''));
  test('DISCRIMINANT — 4 d’affilée, pas 3 ; un geste contraire recommence le compte', () => {
    expect([h('---'), h('----'), h('+++'), h('++++'), h('---+-'), h('')]).toEqual([null, 'jamais', null, 'toujours', null, null]);
  });
  test('un seul contraire ne défait rien, quatre renversent', () => {
    expect([h('++++-'), h('++++---'), h('++++----'), h('----++++')]).toEqual(['toujours', 'toujours', 'jamais', 'toujours']);
  });
  test('une chauffe d’office laissée et faite coupe une suite de refus ; « Me la reproposer » efface', () => {
    expect([h('++++---=-'), h('----0'), h('----0---')]).toEqual(['toujours', null, null]);
  });
});

describe('ce que l’habitude change', () => {
  test('DISCRIMINANT — « jamais » : rien proposé, la demande reste ; « toujours » : posée d’office là où le coach ne proposait rien', () => {
    expect(P(machine({ premier: true, deja_sollicite: false, habitude: 'jamais' })).mode).toBe('rien');
    expect(P(machine({ premier: true, deja_sollicite: false, habitude: 'jamais', demande: true })).lignes.length).toBeGreaterThan(0);
    const t = P(machine({ reps: 12, habitude: 'toujours' }));
    expect([t.mode, t.annulable, t.lignes.length]).toEqual(['auto', true, 1]);
    expect(P(machine({ reps: 12, isolation: true, habitude: 'toujours' })).mode).toBe('auto');
  });
});

describe('Seance.marqueDesChauffes : une marque par séance, à la place du jour', () => {
  const m = (...g) => { const q = S.marqueDesChauffes(g.map((x) => Object.assign({ slug: 'a', place: 'premier' }, x)), 'a'); return q ? q.sens + (q.neutre ? 'n' : '') + (q.routine ? 'r' : '') : null; };
  test('le dernier geste clair ; annuler sa propre demande efface la demande', () => {
    expect(m({ geste: 'chauffe_plus' })).toBe('+');
    expect(m({ geste: 'chauffes_ajoutees' }, { geste: 'chauffes_annulees' })).toBeNull();
    expect(m({ geste: 'chauffes_auto' }, { geste: 'chauffes_annulees', du_coach: true })).toBe('-');
    expect(m({ geste: 'chauffes_auto' }, { geste: 'chauffe_retiree', de: 'coach' })).toBe('-');
    expect(m({ geste: 'chauffe_retiree', de: 'routine' })).toBe('-r');
    expect(m({ geste: 'chauffes_refusees', neutre: true })).toBe('-n');
  });
  test('DISCRIMINANT (R191-1) — un jour écourté ou de reprise est neutre, le geste noté avant ou après', () => {
    ['raccourci', 'reprise_series'].forEach((geste) => {
      expect(m({ geste: 'chauffes_refusees' }, { geste, slug: 'b' })).toBe('-n');
      expect(m({ geste, slug: 'b' }, { geste: 'chauffe_retiree', de: 'routine' })).toBe('-nr');
    });
  });
  test('la place ne se mélange pas : refusée après un autre exercice ne dit rien du premier', () => {
    const s = (id, jour, place) => ({ id, debut: '2026-12-' + jour + 'T10:00:00Z', statut: 'terminee', gestes: [{ geste: 'chauffes_refusees', slug: 'a', place }] });
    const seances = [s('1', '01', 'deja'), s('2', '05', 'premier'), s('3', '09', 'deja')];
    const series = seances.map((x) => ({ id: 't' + x.id, session_id: x.id, exercise_slug: 'a', type_serie: 'travail', charge_kg: 50, reps: 8, validee_a: x.debut }));
    const c = { seances, series, seriesDe: (id) => series.filter((q) => q.session_id === id), catalogue: () => ({}) };
    expect(F.creer().marquesDesChauffes(c, ['a'], '2026-12-20T10:00:00Z').a).toEqual({ premier: ['-'], deja: ['-', '-'] });
  });
});

describe('la chauffe écrite dans la routine : la question de fin de séance, jamais une écriture seule', () => {
  let n = 0;
  const id = () => 'i' + (++n);
  const ROUTINE = () => ({ id: 'R', nom: 'Haut', exercices: [
    { id: 'l1', exercise_slug: 'a', rang: 0, repos_cible_s: 120, note: null, groupe_superset: null, series: [{ type_serie: 'echauffement', reps: 6 }, { type_serie: 'travail', reps: 8 }, { type_serie: 'travail', reps: 8 }] },
    { id: 'l2', exercise_slug: 'b', rang: 1, repos_cible_s: 90, note: null, groupe_superset: null, series: [{ type_serie: 'echauffement', reps: 6 }, { type_serie: 'travail', reps: 10 }] }] });
  // La séance du jour : la chauffe de « a » supprimée, comme le fait l'app.
  const duJour = (extra) => {
    let s = S.creer({ id: 'S', userId: 'u', idSerie: id, routine: ROUTINE(), routineDepart: ROUTINE() });
    s = Object.assign({}, s, { id: 'S', debut: '2026-12-26T10:00:00Z', routine_id: 'R' });
    const i = s.exercices[0].series.findIndex((x) => S.typeDe(x) === 'echauffement'), ligne = s.exercices[0].series[i], avant = s;
    s = S.retirerSerie(s, 0, i);
    const g = S.gesteDeLaChauffeRetiree(avant, s, 0, ligne);
    expect(g).toEqual({ geste: 'chauffe_retiree', slug: 'a', de: 'routine' });
    return S.noterGeste(s, Object.assign(g, { place: 'premier' }, extra || {}));
  };
  // `t` : les séances d'avant, de la plus récente à la plus ancienne ('x' enlevée, '.' gardée, 'n' un jour neutre).
  const corpus = (t) => {
    const seances = t.split('').map((c, k) => ({ id: 'p' + k, routine_id: 'R', statut: 'terminee', debut: '2026-12-' + (20 - k) + 'T10:00:00Z',
      gestes: c === '.' ? [] : [Object.assign({ geste: 'chauffe_retiree', slug: 'a', de: 'routine', place: 'premier' }, c === 'n' ? { neutre: true } : {})] }));
    return { seances, seriesDe: () => [{ exercise_slug: 'a', type_serie: 'travail', charge_kg: 50, reps: 8, validee_a: '2026-12-01T10:00:00Z' }] };
  };
  test('DISCRIMINANT — 3 des 4 dernières séances de cette routine, aujourd’hui compris', () => {
    const f = (t) => E.chauffesEnleveesDeLaRoutine(duJour(), corpus(t));
    expect([f('xx.'), f('x.x'), f('xxx')]).toEqual([['a'], ['a'], ['a']]);
    expect([f('x..'), f('...'), f('xx'), f('')]).toEqual([[], [], [], []]);
  });
  test('un jour neutre n’entre pas dans le compte ; aujourd’hui neutre : pas de question', () => {
    expect(E.chauffesEnleveesDeLaRoutine(duJour(), corpus('nx.x'))).toEqual(['a']);
    expect(E.chauffesEnleveesDeLaRoutine(duJour({ neutre: true }), corpus('xxx'))).toEqual([]);
    ['raccourci', 'reprise_series'].forEach((geste) => expect(E.chauffesEnleveesDeLaRoutine(S.noterGeste(duJour(), { geste, slug: 'b', retires: [] }), corpus('xxx'))).toEqual([]));
  });
  test('DISCRIMINANT — un écart de plus dans la question ; « Reporter » enlève cette chauffe et rien d’autre', () => {
    const s = duJour(), r = ROUTINE();
    expect(S.ecartsRoutine(s, r).ecarts).toEqual([]);
    expect(S.ecartsRoutine(s, r).voulues[0].series.length).toBe(3);
    const v = S.ecartsRoutine(s, r, { chauffesEnlevees: ['a'] });
    expect(v.ecarts).toEqual([{ type: 'chauffe', exercise_slug: 'a' }]);
    expect(s.routine_depart.id).toBe('R');   // la vraie fusion, celle de l’envoi
    expect(v.voulues.map((x) => x.series.map((q) => q.type_serie))).toEqual([['travail', 'travail'], ['echauffement', 'travail']]);
  });
});

describe('au plan : le 4e refus un jour écourté ou de reprise ne fait pas l’habitude (R191-1)', () => {
  const CAT = { a: { nom: 'A', equipement: 'machine', mesure: 'charge_reps', cran: 5, muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], muscles_stabilisateurs: [] } };
  const x = (gestes) => {
    let n = 0; const id = () => 'q' + (++n);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'a', id, { series: 3 });
    const k = { etat: 'progression', zone: 'hypertrophie', palier: 100, niveau: 10, n: 3, ligne: { charge: 100, vise: 10 }, haut: null, fondement: {} };
    return T.planDeSeance({ seance: { id: 'S1', debut: '2026-12-26T10:00:00+00:00', edition: false, exercices: se.exercices, gestes }, consignes: { a: { consigne: k, libelles: M.libellesConsigne(k), pas: 5 } },
      catalogue: CAT, reglage: null, paris: [], suites: {}, marquesChauffes: { a: { premier: ['-', '-', '-'], deja: [] } } }).exercices[0];
  };
  test('DISCRIMINANT — jour ordinaire : oui ; écourté ou de reprise : non', () => {
    const fait = (gestes) => T.refusQuiFaitLHabitude(x(gestes), { geste: 'chauffes_refusees' });
    expect([fait([]), fait([{ geste: 'raccourci', retires: [] }]), fait([{ geste: 'reprise_series', slug: 'a' }])]).toEqual([true, false, false]);
  });
});

describe('le Pourquoi : comment faire, sur les trois barres seulement', () => {
  test('jamais un tempo compté', () => {
    ['squat_barre', 'developpe_couche_barre'].concat(M.SOULEVES_AU_SOL).forEach((s) => expect(M.gesteDeLaChauffe(s)).toMatch(/^[^0-9]+\.$/));
    expect(M.gesteDeLaChauffe('curl_haltere')).toBeNull();
  });
});
