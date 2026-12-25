/** @jest-environment node */
//
// 25/12/2026 (specs/deltas/2026-12-25-serie-qui-debloque.md, I281 réécrit) — LA SÉRIE QUI DÉBLOQUE. Une série de plus acceptée est un ESSAI : elle reste tant que l'exercice avance, elle
// part au blocage suivant, et le coach essaie alors autre chose à sa place, jamais par-dessus. Le repos se regarde avant elle. La dégressive a la même vie.

process.env.TZ = 'Europe/Paris';

const T0 = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const esp = (t) => (t === null || t === undefined ? t : T0.espacesNormaux(t));

// Les séances, tous les 4 jours à partir du 1er septembre.
const jour = (i) => { const d = new Date(Date.UTC(2026, 8, 1 + 4 * i)); return d.toISOString().slice(0, 10); };
const debut = (i) => jour(i) + 'T10:00:00+00:00';
const c = (i, compteur, extra) => Object.assign({ exercice: 'pecs', seance: 'K' + i, jour: jour(i), debut: debut(i), compteur }, extra);
const marche = (extra) => Object.assign({ seance: 'K0', jour: jour(0), debut: debut(0), exercice: 'pecs', marche: 'serie_de_plus', reponse: 'acceptee', compteur: 4, n: 3 }, extra);
const suite = (vs, extra) => vs.map((v, i) => c(i + 1, v, extra));

// ── 1. LA VIE, UNE SEULE FONCTION ───────────────────────────────────────────
describe('la vie d’un essai (`Moteur.vieDeLaMarche`)', () => {
  test('refusée ou sans compteur : pas de vie', () => {
    expect(M.vieDeLaMarche(marche({ reponse: 'refusee' }), [])).toBeNull();
    expect(M.vieDeLaMarche(marche({ compteur: null }), [])).toBeNull();
  });
  test('à l’essai : la séance où elle est acceptée est la 1re, puis 2, 3, 4 sur 4', () => {
    expect(M.vieDeLaMarche(marche(), [])).toMatchObject({ etat: 'essai', k: 1, n: 4 });
    expect([1, 2, 3].map((n) => M.vieDeLaMarche(marche(), suite([5, 6, 7].slice(0, n))).k)).toEqual([2, 3, 4]);
  });
  test('⚠️ DISCRIMINANT — sans progrès au bout du délai : elle part, « sans_effet », à cette séance-là', () => {
    const v = M.vieDeLaMarche(marche(), suite([5, 6, 7, 8]));
    expect(v).toMatchObject({ etat: 'finie', raison: 'sans_effet', fin: { jour: jour(4), compteur: 8, aujourdhui: false } });
  });
  test('⚠️ DISCRIMINANT — un progrès : elle est GARDÉE (avant : elle disparaissait), et tant que ça monte', () => {
    expect(M.vieDeLaMarche(marche(), suite([5, 0]))).toMatchObject({ etat: 'gardee', raison: null });
    expect(M.vieDeLaMarche(marche(), suite([0, 1, 0, 1, 2, 0, 1, 2, 3])).etat).toBe('gardee');
  });
  test('⚠️ DISCRIMINANT — gardée, puis un nouveau blocage : elle a fait son tour', () => {
    expect(M.vieDeLaMarche(marche(), suite([5, 0, 1, 2, 3, 4]))).toMatchObject({ etat: 'finie', raison: 'tour', fin: { compteur: 4 } });
  });
  test('finie reste finie : un progrès d’après ne la ramène pas', () => {
    expect(M.vieDeLaMarche(marche(), suite([5, 6, 7, 8, 0, 1])).raison).toBe('sans_effet');
  });
  test('le délai est le seuil de la personne (`pas`), pas 4 pour tous ; il suit un seuil qui monte', () => {
    expect(M.vieDeLaMarche(marche({ compteur: 6, pas: 6 }), suite([7, 8, 9, 10, 11]))).toMatchObject({ etat: 'essai', k: 6, n: 6 });
    expect(M.vieDeLaMarche(marche({ compteur: 6, pas: 6 }), suite([7, 8, 9, 10, 11, 12])).raison).toBe('sans_effet');
    expect(M.vieDeLaMarche(marche(), [c(1, 5, { pas: 6 }), c(2, 6, { pas: 6 }), c(3, 7, { pas: 6 }), c(4, 8, { pas: 6 })])).toMatchObject({ etat: 'essai', n: 8 });
  });
  test('une autre zone dans la même routine : finie ; dans une AUTRE routine : elle vit, pas ce jour-là', () => {
    const m = marche({ zone: 'hypertrophie', routine: 'A' });
    expect(M.vieDeLaMarche(m, [c(1, 0, { zone: 'mix', routine: 'A' })])).toMatchObject({ etat: 'finie', raison: 'zone' });
    expect(M.vieDeLaMarche(m, [c(1, 0, { zone: 'mix', routine: 'B' }), c(2, 5, { zone: 'hypertrophie', routine: 'A' })])).toMatchObject({ etat: 'essai', k: 2, ailleurs: false });
    expect(M.vieDeLaMarche(m, [], { seance: 'X', jour: jour(1), debut: debut(1), compteur: 0, zone: 'mix', routine: 'B' }).ailleurs).toBe(true);
    // Un pari d'avant le 13/12/2026 porte l'ancien nom de la zone : ce n'est pas un changement.
    expect(M.vieDeLaMarche(marche({ zone: 'volume', routine: 'A' }), [c(1, 5, { zone: 'hypertrophie', routine: 'A' })]).etat).toBe('essai');
    // Une zone inconnue ne finit rien : on ne devine pas.
    expect(M.vieDeLaMarche(m, [c(1, 5, { zone: null })]).etat).toBe('essai');
  });
  test('un bloc où l’effort monte, une reprise, un long arrêt : finie, avec sa raison', () => {
    const A = (x) => Object.assign({ seance: 'X', jour: jour(1), debut: debut(1), compteur: 5 }, x);
    expect(M.vieDeLaMarche(marche(), [], A({ repart: 'montee' })).raison).toBe('montee');
    expect(M.vieDeLaMarche(marche(), [], A({ repart: 'reprise' })).raison).toBe('reprise');
    expect(M.vieDeLaMarche(marche(), [c(1, 5), c(2, 6), c(40, 6)]).raison).toBe('reprise');
  });
  test('⚠️ DISCRIMINANT — la charge repart plus bas : le compteur retombe à zéro, et ce n’est pas un progrès ; elle part, « baisse », jamais « Ça avance »', () => {
    expect(M.vieDeLaMarche(marche(), [c(1, 5, { repart: 'baisse' }), c(2, 0)])).toMatchObject({ etat: 'finie', raison: 'baisse', fin: { jour: jour(1) } });
    expect(M.vieDeLaMarche(marche(), suite([5, 0])).etat).toBe('gardee');
    const K = (q) => ({ fondement: { recul: q } });
    expect([K({ cause: 'hors_zone' }), K({ cause: 'hors_zone', jourSans: { retour: true } }), K({ cause: 'deux_rates' }), {}].map(M.baisseHorsDeLaZone)).toEqual([true, false, false, false]);
  });
  test('⚠️ DISCRIMINANT — une reprise ou un bloc qui monte, dits la veille par le pari seul (sans compteur parfois) : l’essai reste fini le lendemain', () => {
    ['montee', 'reprise'].forEach((repart) => {
      expect(M.vieDeLaMarche(marche(), [c(1, 5, { repart }), c(2, 0)])).toMatchObject({ etat: 'finie', raison: repart, fin: { jour: jour(1) } });
      expect(M.vieDeLaMarche(marche(), [c(1, null, { repart }), c(2, 0)]).raison).toBe(repart);
    });
    expect([{ etat: 'montee' }, { etat: 'reprise_courte' }, { etat: 'reprise_longue' }, { fondement: { recul: { cause: 'hors_zone' } } }, { etat: 'progression' }, null].map(M.repartDeLaConsigne))
      .toEqual(['montee', 'reprise', 'reprise', 'baisse', null, null]);
  });
  test('⚠️ DISCRIMINANT — un passage par une autre zone remet le compteur à zéro : ce n’est pas un progrès, le délai continue', () => {
    const m = marche({ zone: 'hypertrophie', routine: 'A' }), h = (i, v) => c(i, v, { zone: 'hypertrophie', routine: 'A' }), b = (i) => c(i, 0, { zone: 'mix', routine: 'B' });
    expect(M.vieDeLaMarche(m, [h(1, 5), b(2), h(3, 0)])).toMatchObject({ etat: 'essai', k: 3, n: 4 });
    expect(M.vieDeLaMarche(m, [h(1, 5), b(2), h(3, 0), h(4, 1), h(5, 2)])).toMatchObject({ raison: 'sans_effet', n: 4 });
    expect(M.vieDeLaMarche(m, [h(1, 5), b(2), h(3, 0), h(4, 1), h(5, 0)]).etat).toBe('gardee');
  });
  test('⚠️ DISCRIMINANT — le délai s’achève pendant une semaine légère : rien ce jour-là, c’est la séance d’après qui le dit', () => {
    const A = { seance: 'X', jour: jour(5), debut: debut(5), compteur: 8 };
    expect(M.vieDeLaMarche(marche(), suite([5, 6, 7]).concat([c(4, 8, { legere: true })]), A)).toMatchObject({ etat: 'finie', raison: 'sans_effet', fin: { jour: jour(5), aujourdhui: true } });
    // Gardée, puis calée pendant la semaine légère : son tour est fini à la séance d'après, et la même carte ne revient pas.
    expect(M.vieDeLaMarche(marche(), suite([5, 0, 1, 2, 3]).concat([c(6, 4, { legere: true })]), { seance: 'X', jour: jour(7), debut: debut(7), compteur: 4 }).raison).toBe('tour');
  });
  test('la séance qui s’ouvre compte : `fin.aujourdhui` ne vaut que ce jour-là', () => {
    const A = { seance: 'X', jour: jour(4), debut: debut(4), compteur: 8 };
    expect(M.vieDeLaMarche(marche(), suite([5, 6, 7]), A).fin.aujourdhui).toBe(true);
    expect(M.vieDeLaMarche(marche(), suite([5, 6, 7, 8]), Object.assign({}, A, { seance: 'Y', jour: jour(5), debut: debut(5), compteur: 9 })).fin.aujourdhui).toBe(false);
  });
});

describe('ce que les séances disent de l’essai (`Moteur.arretDeLaMarche`)', () => {
  const m = marche({ routine: 'A' });
  const se = (i, travail, extra) => Object.assign({ debut: debut(i), routine: 'A', travail, degressives: 0, neutre: false }, extra);
  test('⚠️ deux séances de suite faites sans elle : « sans_elle » ; une seule, écourtée, neutre ou ailleurs : rien', () => {
    expect(M.arretDeLaMarche(m, [se(1, 3), se(2, 3)], 3)).toEqual({ raison: 'sans_elle', debut: debut(2) });
    expect(M.arretDeLaMarche(m, [se(1, 3), se(2, 4), se(3, 3)], 3)).toBeNull();
    expect(M.arretDeLaMarche(m, [se(1, 2), se(2, 1)], 3)).toBeNull();
    expect(M.arretDeLaMarche(m, [se(1, 3, { neutre: true }), se(2, 3, { routine: 'B' }), se(3, 3)], 3)).toBeNull();
  });
  test('⚠️ la routine a gagné une série : la personne l’a prise à son compte, celle du coach s’efface', () => {
    expect(M.arretDeLaMarche(m, [], 4)).toEqual({ raison: 'routine', debut: m.debut });
    expect(M.arretDeLaMarche(m, [], 3)).toBeNull();
  });
  test('la dégressive : sans sa ligne deux fois de suite', () => {
    const d = marche({ routine: 'A', marche: 'degressive' });
    expect(M.arretDeLaMarche(d, [se(1, 3), se(2, 3)], 3).raison).toBe('sans_elle');
    expect(M.arretDeLaMarche(d, [se(1, 3, { degressives: 1 }), se(2, 3)], 3)).toBeNull();
    // ⚠️ DISCRIMINANT — acceptée avant cette règle, sans le nombre de séries : la routine d'aujourd'hui le dit ; inconnue, on ne juge rien.
    const vieille = marche({ routine: 'A', marche: 'degressive', n: null });
    const faites = [se(1, 3, { degressives: 1 }), se(2, 3), se(3, 3)];
    expect(M.arretDeLaMarche(vieille, faites, 3)).toEqual({ raison: 'sans_elle', debut: debut(3) });
    expect(M.arretDeLaMarche(vieille, faites, 0).raison).toBe('arret');
    expect(M.arretDeLaMarche(vieille, faites, null)).toBeNull();
  });
  test('⚠️ DISCRIMINANT — un nouveau programme : la série acceptée dans l’ancien ne revient pas', () => {
    const z = marche({ routine: 'A', zone: 'hypertrophie' });
    const neuf = (i, extra) => se(i, 3, Object.assign({ routine: 'N', prevues: 3, zone: 'hypertrophie' }, extra));
    // L'ancienne routine ne porte plus l'exercice (ou n'existe plus) : dès la première séance d'après.
    expect(M.arretDeLaMarche(z, [se(1, 4), neuf(2)], 0)).toEqual({ raison: 'arret', debut: debut(1) });
    // Elle existe encore : deux séances ailleurs, dans la même zone, faites sans la série.
    expect(M.arretDeLaMarche(z, [neuf(1), neuf(2)], 3)).toEqual({ raison: 'sans_elle', debut: debut(2) });
    // Dans une autre zone, elles ne disent rien… sauf quand l'exercice ne se fait plus que là depuis plus de quatre semaines.
    const mix = [1, 2, 3, 4, 5, 6, 7].map((i) => neuf(i, { zone: 'mix' }));
    expect(M.arretDeLaMarche(z, mix, 3)).toBeNull();
    expect(M.arretDeLaMarche(z, mix.concat([neuf(8, { zone: 'mix' })]), 3)).toEqual({ raison: 'arret', debut: debut(7) });
    // Les routines pas encore lues : on ne devine pas.
    expect(M.arretDeLaMarche(z, [se(1, 4)], null)).toBeNull();
  });
  test('l’arrêt ne joue qu’aux séances d’après', () => {
    const v = (x) => M.vieDeLaMarche(Object.assign({}, m, { arret: { raison: 'sans_elle', debut: debut(2) } }), x);
    expect(v(suite([5, 6])).etat).toBe('essai');
    expect(v(suite([5, 6, 7]))).toMatchObject({ etat: 'finie', raison: 'sans_elle', fin: { jour: jour(3) } });
  });
});

// ── 2. LE NIVEAU : LA SÉRIE GARDÉE NE FAUSSE RIEN ───────────────────────────
describe('la série gardée reste hors du niveau, avant et après un progrès', () => {
  test('⚠️ DISCRIMINANT — 9, 9, 9 puis 6 sur la série en plus : le niveau reste 9, jamais 8 (un faux blocage)', () => {
    const p = M.periodesSerieDePlus([marche()], suite([5, 0, 1])).pecs;
    expect(p).toEqual([{ debut: debut(0), fin: null, n: 3 }]);
    const vue = (nRoutine) => ({ palier: 27, retenues: [9, 9, 9, 6].map((reps) => ({ charge_kg: 27, reps })), nRoutine });
    expect(M.niveauValide(M.seriesAuPalier(vue(3)))).toBe(9);
  });
  test('une séance libre, ou d’une routine supprimée, lit le compte de l’essai ; une routine connue, le sien', () => {
    const p = [{ debut: debut(0), fin: null, n: 3, routine: 'A', ailleurs: { B: 2 } }];
    const g = [null, 'A', 'B', 'SUPPRIMEE'].map((r, i) => ({ seance: { id: 'K' + i, routine_id: r } }));
    expect(M.marquerSousConsigne(g.map((x, i) => ({ debut: debut(i) })), g, [], [], p).map((x) => x.nRoutine)).toEqual([3, 3, 2, 3]);
  });
});

// ── 3. LE REPOS D'ABORD ─────────────────────────────────────────────────────
describe('le repos se regarde avant la série (`Moteur.reposAProposer`)', () => {
  test('court contre le réglage : on propose le réglage ; réglage lui-même court, ou aucun : le conseil', () => {
    expect(M.reposAProposer({ reel: 70, regle: 120, conseil: 120, grand: false })).toEqual({ reel: 70, regle: 120, propose: 120 });
    expect(M.reposAProposer({ reel: 60, regle: 90, conseil: 180, grand: true })).toEqual({ reel: 60, regle: 90, propose: 180 });
    expect(M.reposAProposer({ reel: 60, regle: null, conseil: 120, grand: false })).toEqual({ reel: 60, regle: null, propose: 120 });
  });
  test('assez long, ou pas mesuré : rien', () => {
    expect(M.reposAProposer({ reel: 130, regle: 120, conseil: 120, grand: false })).toBeNull();
    expect(M.reposAProposer({ reel: null, regle: 120, conseil: 120, grand: false })).toBeNull();
  });
});

// ── 4. DANS LE PLAN ─────────────────────────────────────────────────────────
const C = { etat: 'progression', zone: 'hypertrophie', palier: 27, niveau: 12, n: 3, ligne: { charge: 27, vise: 12 }, haut: null, fondement: {} };
const PLACE = { pectoraux: { place: true, moyenne: 8, seuil: 10, fenetres: 12 }, biceps: { place: true, moyenne: 8, seuil: 10, fenetres: 12 } };
const CAT = { pecs: { equipement: 'machine', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps', 'deltoide_anterieur'] },
  ecarte: { equipement: 'poulie', muscles_primaires: ['pectoraux'] }, curl: { equipement: 'poulie', muscles_primaires: ['biceps'] } };
// `o.i` : le rang de la séance (la marche est acceptée à la séance 0).
function decor(o) {
  const opt = o || {}, slugs = opt.slugs || ['pecs'];
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: opt.seance || 'X', userId: 'u', idSerie: id });
  slugs.forEach((s) => { se = S.ajouterExercice(se, s, id, { series: 3 }); });
  if (opt.repos !== undefined) se.exercices = se.exercices.map((x) => Object.assign({}, x, { repos_cible_s: opt.repos }));
  if (opt.geste) se = opt.geste(se, id);
  const consignes = {}, series = {};
  slugs.forEach((s) => {
    const k = Object.assign({}, C, opt.consigne || {});
    series[s] = 3;
    if (opt.sansConsigne) return;
    consignes[s] = { consigne: k, libelles: M.libellesConsigne(k), repli: opt.repli || null,
      compteur: { compteur: opt.compteurs && opt.compteurs[s] !== undefined ? opt.compteurs[s] : opt.compteur === undefined ? 4 : opt.compteur, meilleur: opt.meilleur || { palier: 27, niveau: 12 }, blocages: [] } };
  });
  const e = { seance: { id: opt.seance || 'X', debut: debut(opt.i === undefined ? 1 : opt.i), edition: false, routine_id: 'A', exercices: se.exercices },
    consignes, reglage: 'normal', paris: [], suites: {}, phase: opt.phase || 'maintien', catalogue: CAT, volume: opt.volume || PLACE, objectif: 'muscle',
    intention: opt.intention || null, modes: opt.modes || {},
    escalier: { cartes: opt.cartes || [], compteurs: opt.histoire || [], noms: {}, seriesRoutine: series, marches: opt.marches || [], temps: opt.temps } };
  if (opt.reels) e.reposReels = opt.reels;
  if (opt.raccourci) e.raccourci = opt.raccourci;
  if (opt.precedents) e.precedents = opt.precedents;
  const p = T.planDeSeance(e);
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  return { e, p, x: p.exercices[0] };
}
const avant = { palier: 27, niveau: 10 };

describe('un jour où le coach se tait', () => {
  test('⚠️ DISCRIMINANT — consigne muette : ni essai, ni retrait, et la série n’est pas finie par la séance d’une autre routine ; la séance d’après le dit', () => {
    const o = { i: 4, marches: [marche()], histoire: suite([5, 6, 7]), compteur: 8 };
    const { x } = decor(Object.assign({}, o, { consigne: { etat: 'silence', raison: 'premiere_fois' } }));
    expect([x.essai, x.retrait]).toEqual([null, null]);
    expect(decor(o).x.retrait.raison).toBe('sans_effet');
  });
});

describe('le repos plus long dure tout l’essai', () => {
  const repos = (extra) => marche(Object.assign({ marche: 'repos', repos: 180, compteur: 4 }, extra));
  test('⚠️ DISCRIMINANT — accepté une fois, il se pose à la séance d’après, que l’essai soit en cours ou gardé', () => {
    const { p, x, e } = decor({ repos: 120, marches: [repos()], compteur: 5 });
    expect(esp(x.entete.plus)).toContain('Attends 3 min entre tes séries.');
    expect(T.reposAPoser(p, e.seance.exercices)).toEqual([{ iExo: 0, repos: 180 }]);
    const g = decor({ i: 3, repos: 120, marches: [repos()], histoire: suite([5, 0]), compteur: 1 });
    expect(T.reposAPoser(g.p, g.e.seance.exercices)).toEqual([{ iExo: 0, repos: 180 }]);
  });
  test('jamais plus court que celui de la personne, ni en superset, ni désactivé, ni une fois l’essai fini', () => {
    const { p, e } = decor({ repos: 120, marches: [repos()], compteur: 5 });
    [{ repos_cible_s: 240 }, { groupe_superset: 1 }, { repos_cible_s: null, repos_desactive: true }].forEach((q) => {
      expect(T.reposAPoser(p, e.seance.exercices.map((x) => Object.assign({}, x, q)))).toEqual([]);
    });
    const f = decor({ i: 4, repos: 120, marches: [repos()], histoire: suite([5, 6, 7]), compteur: 8 });
    expect(T.reposAPoser(f.p, f.e.seance.exercices)).toEqual([]);
  });
  test('⚠️ posé par le coach, il n’est pas un écart à la fin ; changé à la main ce jour-là, il le redevient', () => {
    let n = 0; const id = () => 'q' + (++n);
    const r = { id: 'A', nom: 'Haut', exercices: [{ id: 'L1', exercise_slug: 'pecs', rang: 0, repos_cible_s: 120, note: null, groupe_superset: null, series: [{ type_serie: 'travail', reps: 10 }] }] };
    let se = S.creer({ id: 'X', userId: 'u', idSerie: id, routine: r });
    se = S.poserLeReposDeLEssai(se, 0, 180);
    expect(se.exercices[0].repos_cible_s).toBe(180);
    expect(S.ecartsRoutine(se, r).ecarts).toEqual([]);
    expect(S.ecartsRoutine(S.definirReposCible(se, 0, 150), r).ecarts).toMatchObject([{ type: 'repos', avant: 120, apres: 150 }]);
  });
});

describe('la série dans la séance', () => {
  test('⚠️ la place du muscle ne se relit plus : pleine après l’accord, la série reste (I281 d’avant l’arrêtait)', () => {
    const { x, p } = decor({ marches: [marche()], compteur: 5, volume: { pectoraux: { place: false, moyenne: 12, seuil: 10, fenetres: 12 } } });
    expect(x.consigne.serieDePlus.routine).toBe(3);
    expect(T.lignesAAjouter(p)).toEqual([0]);
  });
  test('gardée après un progrès : elle est là, et la phrase est un fait', () => {
    const { x } = decor({ i: 3, marches: [marche({ meilleur: avant })], histoire: suite([5, 0]), compteur: 1, meilleur: { palier: 27, niveau: 11 } });
    expect(x.essai).toMatchObject({ etat: 'gardee', marche: 'serie_de_plus' });
    expect(esp(x.entete.plus)).toBe('Ton repère : 10 reps, puis 11 depuis la série en plus. Je la garde tant que ça monte.');
    // Le compteur dit un progrès que le repère ne montre pas : rien, plutôt que « Ça avance ».
    expect(M.phraseDeLEssai({ marche: 'serie_de_plus', etat: 'gardee', avant, maintenant: avant })).toBeNull();
    const kg = decor({ i: 3, marches: [marche({ meilleur: avant })], histoire: suite([5, 0]), compteur: 1, meilleur: { palier: 29, niveau: 9 } }).x;
    expect(esp(kg.entete.plus)).toBe('Ton repère : 27 kg × 10, puis 29 kg × 9 depuis la série en plus. Je la garde tant que ça monte.');
  });
  test('⚠️ son tour fini : elle part, c’est dit une fois, et l’étape d’après se propose le jour même', () => {
    const repli = { palier: 25, niveau: 12, debut: '2026-08-20T10:00:00+00:00', reps: [12, 12, 12], ligne: [25, 12] };
    const o = { i: 6, marches: [marche()], histoire: suite([5, 0, 1, 2, 3]), compteur: 4, repli };
    const { x, p } = decor(o);
    expect(x.escalier.marche).toBe('repli');
    expect(x.consigne.serieDePlus).toBeUndefined();
    expect(T.lignesAAjouter(p)).toEqual([]);
    expect(esp(x.retrait.titre + ' ' + x.retrait.gris)).toBe('Je retire la série en plus. 27 kg × 12 reste ton repère depuis 4 séances. On repart de 25 kg pour remonter.');
    const apres = decor({ i: 7, marches: [marche()], histoire: suite([5, 0, 1, 2, 3, 4]), compteur: 5 }).x;
    expect([apres.retrait, apres.essai]).toEqual([null, null]);
  });
  test('un nouveau tour seulement après un progrès SANS elle', () => {
    const h = suite([5, 0, 1, 2, 3, 4, 5, 6, 7]);
    expect(decor({ i: 10, marches: [marche()], histoire: h, compteur: 8 }).x.escalier.marche).not.toBe('serie_de_plus');
    expect(decor({ i: 15, marches: [marche()], histoire: h.concat([0, 1, 2, 3].map((k, i) => c(10 + i, k))), compteur: 4 }).x.escalier.carte.oui).toBe('Ajouter une série');
  });
  test('semaine légère : absente, sans un mot ; la semaine d’après, elle est là', () => {
    const allegee = { seance: 'K0', jour: jour(1), declencheur: 'x', compteur: 4, reponse: 'acceptee', debut: jour(1), fin: jour(2), cites: ['x'] };
    const legere = decor({ i: 2, marches: [marche()], cartes: [allegee], compteur: 5 }).x;
    expect([legere.consigne.serieDePlus, legere.retrait, legere.essai]).toEqual([undefined, null, null]);
    expect(decor({ i: 4, marches: [marche()], cartes: [allegee], compteur: 5 }).x.consigne.serieDePlus.routine).toBe(3);
  });
  test('⚠️ DISCRIMINANT — le coach repart d’une charge plus légère : aucune étape par-dessus ce jour-là, et l’essai en cours s’arrête', () => {
    const basse = { consigne: { ligne: { charge: 25, vise: 9 }, fondement: { recul: { cause: 'hors_zone', depuis: 27, vers: 25, seances: 2 } } } };
    expect(decor(basse).x.escalier).toBeFalsy();
    const x = decor(Object.assign({ marches: [marche()], compteur: 5 }, basse)).x;
    expect([esp(x.retrait.gris), x.consigne.serieDePlus]).toEqual(['Je repars d\'une charge plus légère : une chose à la fois.', undefined]);
  });
  test('en sèche : retirée, dite à la première séance sans elle', () => {
    const prec = (n) => ({ pecs: { seance: { id: 'K0', debut: debut(0) }, series: Array.from({ length: n }, () => ({ charge_kg: 27, reps: 12, type_serie: 'travail' })) } });
    expect(esp(decor({ phase: 'seche', marches: [marche()], compteur: 5, precedents: prec(4) }).x.retrait.gris)).toBe('Pendant une sèche, je n\'ajoute rien.');
    expect(decor({ phase: 'seche', marches: [marche()], compteur: 5, precedents: prec(3) }).x.retrait).toBeNull();
  });
  test('l’exercice en Entretenir, ou « Juste un carnet » (aucune consigne) : ni ligne en plus, ni phrase', () => {
    [{ modes: { pecs: 'entretien' } }, { intention: 'entretien' }].forEach((o) => {
      const { p, x } = decor(Object.assign({ marches: [marche()], sansConsigne: true }, o));
      expect([T.lignesAAjouter(p), !!x.essai, !!x.retrait]).toEqual([[], false, false]);
    });
  });
  test('la routine a gagné une série : elle s’efface sans un mot', () => {
    const { x } = decor({ marches: [marche({ arret: { raison: 'routine', debut: debut(0) } })], compteur: 5 });
    expect([x.consigne.serieDePlus, x.retrait]).toEqual([undefined, null]);
  });
});

describe('les mots', () => {
  test('au poids du corps, des reps, jamais « à Poids du corps »', () => {
    expect(esp(M.carteSerieDePlus({ palier: 0, niveau: 16 }, 4, null).phrase)).toBe('16 reps au poids du corps reste ton repère depuis 4 séances. On ajoute une série ?');
    expect(esp(M.phraseDuRetrait({ marche: 'serie_de_plus', raison: 'sans_effet', n: 4, meilleur: { palier: 0, niveau: 16 } }).gris)).toBe('4 séances après, ton repère reste 16 reps au poids du corps.');
  });
});

describe('une seule série du coach à la fois par muscle', () => {
  test('⚠️ DISCRIMINANT — une série vit sur le développé : l’écarté qui cale ne reçoit pas la sienne ; le curl, si', () => {
    const second = (slug) => decor({ slugs: ['pecs', slug], marches: [marche()], compteurs: { pecs: 5, [slug]: 4 } }).p.exercices[1];
    expect((second('ecarte').escalier || {}).marche).not.toBe('serie_de_plus');
    expect(second('curl').escalier.marche).toBe('serie_de_plus');
  });
  test('deux exercices du même muscle calent le même jour : une seule carte', () => {
    const { p } = decor({ slugs: ['pecs', 'ecarte'] });
    expect(p.exercices.filter((x) => x.escalier && x.escalier.carte && x.escalier.carte.type === 'serie_de_plus')).toHaveLength(1);
  });
  test('la série de l’autre exercice est partie : la place est libre', () => {
    const { p } = decor({ i: 6, slugs: ['ecarte'], marches: [marche()], histoire: suite([5, 6, 7, 8]) });
    expect(p.exercices[0].escalier.marche).toBe('serie_de_plus');
  });
});

describe('la carte du repos', () => {
  const court = { repos: 120, reels: { pecs: 72 } };
  test('⚠️ DISCRIMINANT — le repos est court : sa carte passe avant la série', () => {
    const k = decor(court).x.escalier;
    expect(k.marche).toBe('repos');
    expect(esp(k.carte.phrase)).toBe('27 kg × 12 reste ton repère depuis 4 séances. Et si tu te reposais plus ?');
    expect(esp(k.carte.detail)).toMatch(/^Ton repos est réglé sur 2 min\. D'une série validée à la suivante, il passe environ 1 min 10\./);
    expect(k.carte.non).toBe('Garder ce rythme');
  });
  test('« Garder ce rythme » : la carte de la série tout de suite, et le repos ne revient pas de ce blocage', () => {
    const refus = marche({ seance: 'X', jour: jour(1), debut: debut(1), marche: 'repos', reponse: 'refusee' });
    expect(decor(Object.assign({ marches: [refus] }, court)).x.escalier.marche).toBe('serie_de_plus');
  });
  test('« Attendre » : l’essai se dit ; au contrôle sans progrès, la série, et rien d’autre', () => {
    const oui = marche({ marche: 'repos', repos: 180 });
    const x = decor(Object.assign({ marches: [oui], compteur: 5 }, court)).x;
    expect(esp(x.entete.plus)).toBe('Repos plus long : séance 2 sur 4. Attends 3 min entre tes séries.');
    const y = decor(Object.assign({ i: 4, marches: [oui], histoire: suite([5, 6, 7]), compteur: 8 }, court)).x;
    expect([y.escalier.marche, y.escalier.carte.type, y.retrait]).toEqual(['serie_de_plus', 'serie_de_plus', null]);
  });
  test('en superset, le temps entre deux séries contient l’autre exercice : jamais de carte du repos', () => {
    const { p } = decor({ slugs: ['pecs', 'curl'], repos: 120, reels: { pecs: 60, curl: 60 }, geste: (se) => Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { groupe_superset: 1 })) }) });
    expect(p.exercices.every((x) => !x.escalier || x.escalier.marche !== 'repos')).toBe(true);
  });
});

describe('le temps', () => {
  test('la séance dépasse alors le temps choisi : la carte dit la séance entière', () => {
    expect(esp(decor({ temps: () => ({ seance: 3500, cible: 3600, parSerie: null }) }).x.escalier.carte.detail)).toMatch(/ Ta séance passe à environ \d+ min\.$/);
    expect(esp(decor({ temps: () => ({ seance: 2400, cible: 3600, parSerie: null }) }).x.escalier.carte.detail)).toMatch(/ Environ 3 min de plus\.$/);
  });
});

// ── 5. I281 : DES VIOLATIONS FORGÉES SONT VUES ──────────────────────────────
describe('I281 — la vie recalculée depuis les entrées', () => {
  const vues = (p, e) => T.verifierPlan(p, e).erreurs.filter((y) => /^I281/.test(y)).join('\n');
  test('une série en cours dont l’essai est fini', () => {
    const { p, e } = decor({ marches: [marche()], compteur: 5 });
    expect(vues(p, Object.assign({}, e, { escalier: Object.assign({}, e.escalier, { marches: [marche({ arret: { raison: 'sans_elle', debut: debut(0) } })] }) }))).toMatch(/essai est fini/);
  });
  test('une raison de retrait qui n’est pas la bonne, un compte de séances faux', () => {
    const { p, e } = decor({ i: 6, marches: [marche()], histoire: suite([5, 0, 1, 2, 3]), compteur: 4 });
    const q = JSON.parse(JSON.stringify(p));
    q.exercices[0].retrait.raison = 'zone';
    expect(vues(q, e)).toMatch(/le retrait dit « zone », la vie de la marche dit « tour »/);
    const a = decor({ marches: [marche()], compteur: 5 }), b = JSON.parse(JSON.stringify(a.p));
    b.exercices[0].essai.k = 3;
    expect(vues(b, a.e)).toMatch(/que les séances ne disent pas/);
  });
  test('une seconde carte sur un muscle déjà pris', () => {
    const { p, e } = decor({ slugs: ['ecarte'] });
    expect(vues(p, Object.assign({}, e, { escalier: Object.assign({}, e.escalier, { marches: [marche()] }) }))).toMatch(/une seconde série du coach/);
  });
});
