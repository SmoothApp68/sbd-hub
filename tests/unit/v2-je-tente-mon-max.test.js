/** @jest-environment node */
//
// 27/12/2026 — « JE TENTE MON MAX » (specs/deltas/2026-12-27-je-tente-mon-max.md) : un jour ordinaire, la personne dit la charge qu'elle vise.
// Le vrai chemin : les gestes de `seance.js`, `planDeSeance`, `verifierPlan` et `verifierPhrases`.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/generateur.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const [SQ, DC, SDT] = Modele.BARRES;
const fiche = (nom, m) => ({ nom, equipement: 'barre', mesure: 'charge_reps', pas: 2.5, muscles_primaires: m, muscles_secondaires: [], muscles_stabilisateurs: [] });
const CAT = { [SQ]: fiche('Squat', ['quadriceps']), [DC]: fiche('Développé couché', ['pectoraux']), [SDT]: fiche('Soulevé de terre', ['ischio_jambiers']) };
let k = 0;
const id = () => 'x-s' + (++k);

function depart(slug, n) {
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, slug, id, { series: n || 3 });
  se.exercices[0].series.forEach((s) => { s.reps_visees = 3; });
  return se;
}
function entrees(se, extra) {
  const slug = se.exercices[0].exercise_slug;
  return Object.assign({
    seance: { id: 'S', debut: '2026-11-03T10:00:00Z', edition: false, routine_id: 'R', exercices: se.exercices, gestes: se.gestes },
    consignes: { [slug]: { consigne: { etat: 'progression', zone: 'lourd', palier: 165, n: 3, ligne: { charge: 165, vise: 3 }, haut: null }, contexte: { cran: 167.5, haut: null } } },
    reglage: 'normal', paris: [], objectif: 'les_deux', catalogue: { [slug]: CAT[slug] },
    tentative: { [slug]: { max: 198, reprise: 'aucune', serie: { charge: 165, reps: 6 } } }
  }, extra || {});
}
const propre = (p, e) => { expect(T.verifierPlan(p, e).erreurs).toEqual([]); expect(T.verifierPhrases(p)).toEqual([]); };
function lire(se, extra) { const e = entrees(se, extra), p = T.planDeSeance(e); propre(p, e); return p.exercices[0]; }
function viser(se, kg) {
  const slug = se.exercices[0].exercise_slug;
  se = S.rangerLesPrevues(S.noterGeste(se, kg === null ? { geste: 'max_tente', slug } : { geste: 'max_tente', slug, kg }), 0);
  return poser(se, 'fin');
}
function poser(se, ou) {
  const t = lire(se).semaineDeTest;
  return S.insererChauffes(se, 0, t.ajout.lignes.map((q) => Object.assign([q.charge, q.reps], { test: true, type: q.type, mesure: q.mesure === true })), id, ou);
}
// Fait la montée, puis l'essai posé, avec sa réserve.
let mn = 0;
function faire(se, reps, reserve) {
  se.exercices[0].series.forEach((q, j) => {
    if (q.validee_a) return;
    const essai = Modele.typeDe(q) === 'test';
    se = S.modifierSerie(se, 0, j, { charge_kg: q.charge_kg, reps: essai ? reps : q.reps_visees });
    if (essai && reserve !== null && reps > 0) se = S.definirEffort(se, 0, j, { rpe: 10 - reserve });
    se = S.valider(se, 0, j, new Date(Date.parse('2026-11-03T10:00:00Z') + (++mn) * 60000), reps === 0 ? { rate: true } : undefined);
  });
  return se;
}
const etat = (t) => ({ etat: t.etat, titre: t.mots && sp(t.mots.titre), detail: t.mots && t.mots.detail && sp(t.mots.detail) });

describe('« Je tente mon max »', () => {
  test('sans le geste, rien : le plan dit seulement que la barre peut l’être', () => {
    const x = lire(depart(SDT));
    expect(x.semaineDeTest).toBeNull();
    expect(x.tenteMax).toBe(true);
  });

  test('la ligne n’existe pas : reprise longue, max inconnu, correction, semaine de mesure', () => {
    expect(lire(depart(SDT), { tentative: { [SDT]: { max: 198, reprise: 'longue' } } }).tenteMax).toBe(false);
    expect(lire(depart(SDT), { tentative: { [SDT]: { max: null, reprise: 'aucune' } } }).tenteMax).toBe(false);
    expect(lire(depart(SDT), { tentative: undefined }).tenteMax).toBe(false);
    const e = entrees(depart(SDT)); e.seance.edition = true;
    expect(T.planDeSeance(e).exercices[0].tenteMax).toBe(false);
    expect(lire(depart(SDT), { semaineDeTest: { debut: '2026-11-02', fin: '2026-11-08', modes: {}, mesures: {}, refus: {}, maxEstimes: { [SDT]: 198 } } }).tenteMax).toBe(false);
  });

  test('soulevé, but 172,5 : la montée part de la charge visée, jamais du max estimé ; les séries prévues sont de côté', () => {
    let se = depart(SDT);
    const prevues = se.exercices[0].series.map((q) => q.id);
    se = viser(se, 172.5);
    expect(se.exercices[0].mises_de_cote.map((q) => q.id)).toEqual(prevues);
    const t = lire(se).semaineDeTest;
    expect(t).toMatchObject({ tente: true, but: 172.5, mode: 'max', etat: 'a_faire', pari: null, cote: { travail: 3, chauffes: 0 } });
    expect(t.prochain.charge).toBeLessThan(172.5);
    expect(etat(t)).toMatchObject({ titre: 'Tu vises 172,5 kg', detail: 'Garde la barre contre toi, monte franchement.' });
  });

  test('« Revenir à mes séries prévues » rend les mêmes séries', () => {
    let se = depart(SDT);
    const avant = se.exercices[0].series.map((q) => q.id);
    se = viser(se, 172.5);
    se = S.quitterLaTentative(se, 0);
    expect(se.exercices[0].series.map((q) => q.id)).toEqual(avant);
    expect(se.exercices[0].mises_de_cote).toBeUndefined();
    expect(lire(se).semaineDeTest).toBeNull();
  });

  const deuxExos = () => { let se = S.ajouterExercice(depart(SDT), SQ, id, { series: 3 }); return viser(se, 172.5); };
  test.each([
    ['changer d’exercice', (se) => S.remplacerExercice(se, 0, 'souleve_roumain', id), ['travail', 'travail', 'travail']],
    ['essayer une marche', (se) => S.essayerMarche(se, 0, 'souleve_roumain', id), ['travail', 'travail', 'travail']],
    ['sans coach cette fois', (se) => S.marquerSansCoach(se, 0), ['travail', 'travail', 'travail']],
    ['grouper en superset', (se) => S.grouperBlocs(se, [0], [1]), ['travail', 'travail', 'travail']]
  ])('%s : la tentative se quitte, les séries prévues reviennent', (nom, geste, attendu) => {
    const se = geste(deuxExos());
    expect(se.exercices[0].series.map((q) => q.type_serie)).toEqual(attendu);
    expect(se.exercices[0].mises_de_cote).toBeUndefined();
    expect(S.tentativeDeMax(se, SDT)).toBeNull();
  });

  test('changer d’exercice après un essai : l’essai reste au premier, le second reçoit les séries prévues', () => {
    const se = S.remplacerExercice(faire(viser(depart(SDT), 172.5), 1, 2), 0, 'souleve_roumain', id);
    expect(se.exercices[0].series.every((q) => q.validee_a)).toBe(true);
    expect(se.exercices[1].series.map((q) => q.type_serie)).toEqual(['travail', 'travail', 'travail']);
  });

  test('jamais dans un superset', () => {
    const se = S.grouperBlocs(S.ajouterExercice(depart(SDT), SQ, id, { series: 3 }), [0], [1]);
    expect(T.planDeSeance(entrees(se, { catalogue: CAT })).exercices.map((x) => x.tenteMax)).toEqual([false, false]);
  });

  test.each([30, 40, 60, 100])('un but de %s kg : deux étapes de la montée n’ont jamais la même charge', (kg) => {
    const m = lire(viser(depart(SDT), kg)).semaineDeTest.montee.map((q) => q.charge);
    expect(new Set(m).size).toBe(m.length);
  });

  // Une série de mesure MESURE : la consigne de la fois d'après est celle d'avant, comme après un max.
  test('la série de mesure ne change pas la charge de travail de la fois d’après', () => {
    const jour = (d) => new Date(Date.UTC(2026, 9, 5 + d, 17)).toISOString();
    const g = (n, l) => ({ seance: { id: 's' + n, debut: jour(n), routine_id: 'R', gestes: [] }, series: l.map((q, i) => ({ id: n + '-' + i, session_id: 's' + n, exercise_slug: DC, rang: i + 1, type_serie: 'travail', serie_de_mesure: q[2] === true, charge_kg: q[0], reps: q[1], ressenti: 'reste_2', rpe: null, validee_a: jour(n), hors_calcul: false })) });
    const passe = [0, 4, 8, 12].map((d) => g(d, [[100, 8], [100, 8], [100, 8]]));
    const lue = (gr) => { const c = M.consigneDExercice(gr, {}, jour(19), { slug: DC, mesure: 'charge_reps', equipement: 'barre', famille: DC, reglage: 'normal', intention: 'progresser', objectif: 'les_deux', cran: 2.5, pas: 2.5, zones: {} }).consigne; return [c.etat, c.ligne, c.haut]; };
    expect(lue(passe.concat([g(15, [[107.5, 8, true]])]))).toEqual(lue(passe));
    expect(lue(passe.concat([g(15, [[107.5, 8]])]))).not.toEqual(lue(passe));   // la même série sans la marque compte, elle
  });

  test('un exercice ajouté ce jour-là entre dans la routine avec ses séries à lui, pas avec les essais', () => {
    const se = Object.assign(viser(depart(SDT), 172.5), { routine_id: 'R' });
    const autre = S.creer({ id: 'S2', userId: 'u', idSerie: id });
    const v = S.ecartsRoutine(Object.assign(autre, { routine_id: 'R', exercices: se.exercices, gestes: se.gestes }), { id: 'R', routine_exercises: [] });
    expect(v.voulues[0].series.map((q) => q.type_serie)).toEqual(['travail', 'travail', 'travail']);
  });

  test.each([[SQ], [DC]])('%s : la barre vide ouvre la montée, et la phrase dit les sécurités', (slug) => {
    const t = lire(viser(depart(slug), 140)).semaineDeTest;
    expect(t.montee[0]).toMatchObject({ charge: 20, reps: 10 });
    expect(etat(t).detail).toBe('Descends en contrôlant, remonte franchement. Sur les sécurités, ou avec quelqu’un à côté.');
  });

  test('l’essai posé demande une rep, sans la visée du jour, sans pari, et sa question d’effort suit', () => {
    const x = lire(viser(depart(SDT), 172.5)), l = x.lignes[x.lignes.length - 1];
    expect([l.essaiPose, l.prerempli.reps, l.vise]).toEqual([true, 1, undefined]);
    const se = faire(viser(depart(SDT), 172.5), 1, null), y = lire(se);
    expect(y.paris.every((p) => !p)).toBe(true);
    expect(y.semaineDeTest.question).toBe(y.lignes.length - 1);
    expect(y.reaction && y.reaction.message).toBeFalsy();
    // le repos : 4 min avant le premier essai, 5 min après, quel que soit celui de l'exercice
    expect([T.reposApres(x, x.lignes.length - 2, 180, false), T.reposApres(y, y.lignes.length - 1, 180, false)]).toEqual([240, 300]);
  });

  test('une chauffe déjà faite ne se refait pas', () => {
    let se = depart(SQ);
    se = S.insererChauffes(se, 0, [[null, 5]], id);
    se = S.valider(S.modifierSerie(se, 0, 0, { charge_kg: 100, reps: 5 }), 0, 0, new Date('2026-11-03T10:01:00Z'));
    const t = lire(viser(se, 140)).semaineDeTest;
    expect(t.montee.every((m) => m.charge > 100)).toBe(true);
  });

  test('trois essais : le but au troisième, jamais au-dessus, jamais de quatrième', () => {
    let se = faire(viser(depart(SDT), 172.5), 1, 2);
    expect(etat(lire(se).semaineDeTest).titre).toMatch(/^Essai 2 : /);
    se = faire(poser(se, 'test'), 1, 1);
    const t2 = lire(se).semaineDeTest;
    expect(t2.prochain.charge).toBe(172.5);
    expect(etat(t2).detail).toMatch(/c’est ton but\. Repos : 5 min\.$/);
    se = faire(poser(se, 'test'), 1, 0);
    const t3 = lire(se).semaineDeTest;
    expect(etat(t3)).toEqual({ etat: 'fini', titre: 'Ton max mesuré : 172,5 kg', detail: '172,5 kg × 1, 0 en réserve.' });
    expect(t3.ajout).toBeNull();
    expect(t3.apres).toMatchObject({ n: 2, reps: 3 });
    expect(t3.apres.charge).toBeLessThan(172.5);
    expect(sp(t3.apres.bouton)).toMatch(/^Faire mes 2 séries : [\d,]+ kg × 3$/);
  });

  test('0 en réserve au deuxième : un cran, pas le but', () => {
    let se = faire(viser(depart(SDT), 200), 1, 2);
    se = faire(poser(se, 'test'), 1, 0);
    const t = lire(se).semaineDeTest;
    expect(t.prochain.charge).toBe(t.essais[1].charge + 2.5);
    expect(etat(t).detail).toMatch(/Cet essai devait être dur : il reste un petit cran à tenter, si tu veux\./);
  });

  test('il reste de la marge au but : « Au moins »', () => {
    let se = faire(viser(depart(SDT), 172.5), 1, 2);
    se = faire(poser(se, 'test'), 1, 1);
    se = faire(poser(se, 'test'), 1, 1);
    expect(etat(lire(se).semaineDeTest).titre).toBe('Au moins 172,5 kg');
  });

  test('un essai raté : « Pas encore », le dernier réussi ; le premier sans marge : on s’arrête', () => {
    let se = faire(viser(depart(SDT), 172.5), 1, 2);
    se = faire(poser(se, 'test'), 0, null);
    const x = lire(se), t = x.semaineDeTest;
    expect(x.reaction).toMatchObject({ attente: null, message: null, plan: [] });   // un max raté ne demande rien : ni réaction, ni question
    expect(etat(t).titre).toMatch(/^Pas encore /);
    expect(etat(t).detail).toMatch(/^Ton dernier essai réussi : /);
    expect(t.ajout).toBeNull();
    const t1 = lire(faire(viser(depart(SDT), 172.5), 1, 0)).semaineDeTest;
    expect(etat(t1)).toMatchObject({ etat: 'arret', titre: 'On s’arrête là' });
    expect(etat(t1).detail).toMatch(/^Ton premier essai n’a rien laissé\. /);
  });

  test('« Je m’arrête là » ferme la suite', () => {
    const se = S.noterGeste(faire(viser(depart(SDT), 172.5), 1, 2), { geste: 'max_arrete', slug: SDT });
    const t = lire(se).semaineDeTest;
    expect(t).toMatchObject({ etat: 'arret', prochain: null, ajout: null });
    expect(t.apres).not.toBeNull();
  });

  test('la réponse d’effort corrigée ajuste l’essai posé, jamais une charge retapée', () => {
    let se = poser(faire(viser(depart(SDT), 172.5), 1, 2), 'test');
    const j = se.exercices[0].series.length - 1;
    expect(S.ajusterLEssaiPose(se, 0, 170).exercices[0].series[j].charge_kg).toBe(170);
    expect(S.ajusterLEssaiPose(se, 0, null).exercices[0].series.length).toBe(j);
    se = S.modifierSerie(se, 0, j, { charge_kg: 166 });
    expect(S.ajusterLEssaiPose(se, 0, 170).exercices[0].series[j].charge_kg).toBe(166);
  });

  test('sans charge visée : une série de mesure sur la force du moment', () => {
    const t = lire(viser(depart(SDT), null)).semaineDeTest;
    expect(t).toMatchObject({ mode: 'serie', but: null, tente: true });
    expect(t.serie.charge).toBeLessThan(198);
    expect(etat(t).titre).toBe('On mesure ta force');
    expect(t.montee.every((m) => m.charge < t.serie.charge)).toBe(true);   // la montée mène à la série, jamais au-dessus
  });

  test('la case de la série de mesure dit les reps que la phrase demande, jamais celles du jour (3) : cocher sans taper les écrit', () => {
    const se = viser(depart(SDT), null), x = lire(se), j = se.exercices[0].series.findIndex(Modele.estSerieDeMesure);
    expect(x.semaineDeTest.serie.vise).not.toBe(3);
    expect([se.exercices[0].series[j].charge_kg, x.lignes[j].prerempli.reps]).toEqual([x.semaineDeTest.serie.charge, x.semaineDeTest.serie.vise]);
  });

  test('le geste survit à une relecture, sa charge comprise', () => {
    const se = viser(depart(SDT), 172.5);
    expect(S.tentativeDeMax({ gestes: JSON.parse(JSON.stringify(se.gestes)) }, SDT)).toEqual({ kg: 172.5, arretee: false });
  });

  test('la garde voit un essai au-dessus du but et un quatrième essai', () => {
    const e = entrees(viser(depart(SDT), 172.5)), p = T.planDeSeance(e);
    p.exercices[0].semaineDeTest.prochain.charge = 180;
    expect(T.verifierPlan(p, e).erreurs.join(' ')).toMatch(/au-dessus de la charge visée/);
  });
});
