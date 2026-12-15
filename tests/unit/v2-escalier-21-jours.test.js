/** @jest-environment node */
//
// 09/12/2026 (décisions 162 et 185, MOTEUR §14 delta du 09/12/2026, I283) — LE SEUIL DE L'ESCALIER :
// N = max(4, ⌈21 jours ÷ l'écart habituel de l'exercice⌉) séances sans progrès avant « ça stagne » ; les marches à n × N ;
// le débutant reste à 4 ; sans rythme, 4 ; le réglage ne module pas ; le seuil ne baisse jamais au cours d'un épisode.
// Une seule fonction (`Moteur.seuilDeStagnation`), le compteur le porte (`compteur.pas`), tout le reste le lit.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const jour = (n) => new Date(Date.UTC(2026, 0, 5, 17) + n * 86400000).toISOString();
const seance = (n) => ({ debut: jour(n), palier: 25,
  series: [12, 12, 12].map((r) => ({ charge_kg: 25, reps: r, rpe: null, role: 'palier', origine: 'palier' })) });
// `jours` : les jours de séance (entiers) ; la séance qui s'ouvre est la dernière + `apres`.
const rejeu = (jours, plus, apres) => {
  const l = jours.map(seance);
  return M.compteurDe(l, jour(jours[jours.length - 1] + (apres || 3)),
    Object.assign({ toutes: true, reglage: 'normal', equipement: 'barre', correction: null }, plus || {}));
};
const tous = (ecart, n) => Array.from({ length: n }, (_, i) => i * ecart);

describe('I283 — la fonction du seuil', () => {
  test('N = max(4, ⌈21 ÷ écart⌉)', () => {
    expect(M.seuilDeStagnation(3.5, false)).toBe(6);   // 2 séances par semaine
    expect(M.seuilDeStagnation(3, false)).toBe(7);
    expect(M.seuilDeStagnation(2, false)).toBe(11);
    expect(M.seuilDeStagnation(7, false)).toBe(4);     // 1 par semaine : 3 → plancher 4
    expect(M.seuilDeStagnation(14, false)).toBe(4);
    expect(M.seuilDeStagnation(5, false)).toBe(5);
    expect(M.seuilDeStagnation(21 / 9, false)).toBe(9);
  });
  test('le débutant reste à 4, quel que soit le rythme', () => {
    expect(M.seuilDeStagnation(3.5, true)).toBe(4);
    expect(M.seuilDeStagnation(1, true)).toBe(4);
  });
  test('sans rythme connu : 4', () => {
    expect(M.seuilDeStagnation(null, false)).toBe(4);
    expect(M.seuilDeStagnation(undefined, false)).toBe(4);
    expect(M.seuilDeStagnation(0, false)).toBe(4);
  });
  test('un compteur sans seuil (pari d\'avant, démonstration) garde 4', () => {
    expect(M.pasDuCompteur({ compteur: 5 })).toBe(4);
    expect(M.pasDuCompteur(null)).toBe(4);
    expect(M.pasDuCompteur({ pas: 6 })).toBe(6);
    expect(M.pasDuCompteur({ pas: 2 })).toBe(4);
  });
});

describe('I283 — le compteur porte le seuil, rejoué sur l\'historique', () => {
  test('2 séances par semaine (écart 3,5 j) : N = 6, marches à 6, 12, 18', () => {
    const j = [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38, 42, 45, 49, 52, 56, 59, 63, 66, 70, 73, 77];   // 3, 4, 3, 4… : médiane 3,5
    const r = rejeu(j);
    expect(r.pas).toBe(6);
    expect(r.compteur).toBeGreaterThanOrEqual(18);
    expect([6, 12, 18].every((c) => M.estDeclenchement(c, r.pas))).toBe(true);
    expect([4, 8].some((c) => M.estDeclenchement(c, r.pas))).toBe(false);
  });
  test('1 séance par semaine : N = 4, rien ne change', () => {
    const r = rejeu(tous(7, 14), null, 7);
    expect(r.pas).toBe(4);
  });
  test('3 séances par semaine sur l\'exercice (écart 2 j) : N = 11', () => {
    expect(rejeu(tous(2, 24), null, 2).pas).toBe(11);
  });
  test('le débutant reste à 4 (options.debutant)', () => {
    const r = rejeu(tous(2, 24), { debutant: true }, 2);
    expect(r.pas).toBe(4);
  });
  test('sans rythme (une seule séance) : 4', () => {
    expect(rejeu([0], null, 3).pas).toBe(4);
  });
  test('le réglage ne module pas le seuil (Franc, Normal, Prudent ; Me pousser, Me ménager)', () => {
    const j = tous(3.5, 1).concat([0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38]);
    const base = rejeu(j, { reglage: 'normal' });
    ['franc', 'prudent'].forEach((reglage) => {
      const r = rejeu(j, { reglage: reglage });
      expect(r.pas).toBe(base.pas);
      expect(r.compteur).toBe(base.compteur);
    });
    expect(base.pas).toBe(6);
  });
  test('la phrase du compteur attend le seuil de l\'exercice et le dit', () => {
    const meilleur = { palier: 25, niveau: 12 };
    expect(M.phraseCompteur({ compteur: 4, pas: 6, meilleur: meilleur, blocages: [] })).toBeNull();
    expect(M.phraseCompteur({ compteur: 5, pas: 6, meilleur: meilleur, blocages: [] })).toBeNull();
    expect(M.phraseCompteur({ compteur: 6, pas: 6, meilleur: meilleur, blocages: [] })).toMatch(/depuis 6 séances\.$/);
    // sans seuil : la phrase d'avant, à 4
    expect(M.phraseCompteur({ compteur: 4, meilleur: meilleur, blocages: [] })).toMatch(/depuis 4 séances\.$/);
  });
});

describe('I283 — la garde monotone : le seuil ne baisse jamais au cours d\'un épisode', () => {
  // 14 séances tous les 2 jours (N = 11, atteint : le compteur dépasse 11), puis 4 séances tous les 6 jours : la médiane des 8 derniers écarts tombe à 4, N à 6.
  const lents = tous(2, 14).concat([26 + 6, 26 + 12, 26 + 18, 26 + 24]);
  test('le rythme ralentit en plein épisode : N reste à 11', () => {
    const r = rejeu(lents, null, 6);
    expect(M.seuilDeStagnation(4, false)).toBe(6);   // sans la garde, le seuil d'aujourd'hui serait 6
    expect(r.compteur).toBeGreaterThan(11);          // l'épisode court toujours (aucune remise à zéro)
    expect(r.pas).toBe(11);
  });
  test('avant tout affichage (compteur sous le seuil), l\'estimation du rythme n\'est pas gardée', () => {
    // 3 séances à 3 jours puis le rythme à 3,5 jours : le seuil d'aujourd'hui, 6, pas le 7 des premières estimations
    const j = [0, 3, 7, 10, 14, 17, 21, 24, 28, 31, 35, 38];
    expect(rejeu(j).pas).toBe(6);
  });
  test('après un progrès (nouvel épisode), le seuil suit le rythme d\'aujourd\'hui', () => {
    const l = lents.map(seance);
    l.push({ debut: jour(26 + 30), palier: 27.5, series: [12, 12, 12].map((r) => ({ charge_kg: 27.5, reps: r, rpe: null, role: 'palier', origine: 'palier' })) });
    const r = M.compteurDe(l, jour(26 + 36), { toutes: true, reglage: 'normal', equipement: 'barre', correction: null });
    expect(r.compteur).toBe(0);
    expect(r.pas).toBeLessThan(11);
  });
});

describe('I283 — les marches à n × N', () => {
  test('estDeclenchement lit le seuil', () => {
    expect(M.estDeclenchement(4)).toBe(true);
    expect(M.estDeclenchement(4, 6)).toBe(false);
    expect(M.estDeclenchement(6, 6)).toBe(true);
    expect(M.estDeclenchement(12, 6)).toBe(true);
    expect(M.estDeclenchement(8, 6)).toBe(false);
  });
  test('nIsole : le n-ième déclenchement', () => {
    expect(M.nIsole(5, 0, 6)).toBe(0);
    expect(M.nIsole(6, 0, 6)).toBe(1);
    expect(M.nIsole(11, 0, 6)).toBe(1);
    expect(M.nIsole(12, 0, 6)).toBe(2);
    expect(M.nIsole(18, 0, 6)).toBe(3);
    expect(M.nIsole(4, 0)).toBe(1);                    // sans seuil : 4, 8, 12 comme avant
    expect(M.nIsole(12, 0)).toBe(3);
  });
  test('le blocage généralisé lit le seuil de chaque exercice', () => {
    const jours = { '2026-03-10': { a: 8, b: 4, c: 8 } };
    // à 4 pour tous : a (8) déclenche, b (4) et c (8) sont à 4 ou plus
    expect(M.blocageGeneralise(jours, '2026-03-10', null, null)).not.toBeNull();
    // b a un seuil de 6 : à 4, il ne compte plus ; a (seuil 4) déclenche, mais reste c seul : moins de deux autres exercices
    expect(M.blocageGeneralise(jours, '2026-03-10', null, null, { a: 4, b: 6, c: 4 })).toBeNull();
    // des seuils de 6 partout : 6 déclenche, 12 aussi
    const j6 = { '2026-03-10': { a: 12, b: 6, c: 6 } };
    expect(M.blocageGeneralise(j6, '2026-03-10', null, null, { a: 6, b: 6, c: 6 }).cites).toEqual(['a', 'b', 'c']);
    expect(M.blocageGeneralise(j6, '2026-03-10', null, null, { a: 6, b: 7, c: 6 })).toBeNull();
  });
  test('la carte dit le plus bas des seuils cités', () => {
    const jours = { '2026-03-10': { a: 6, b: 6, c: 8 } };
    const b = M.blocageGeneralise(jours, '2026-03-10', null, null, { a: 6, b: 6, c: 8 });
    expect(b.pas).toBe(6);
    expect(M.phraseCarte(['A', 'B', 'C'], b.pas)).toMatch(/aucun n'a progressé depuis 6 séances\.$/);
    expect(M.phraseCarte(['A', 'B'])).toMatch(/depuis 4 séances\.$/);
  });
  test('la semaine allégée n\'attend pas 4 quand le seuil est 6', () => {
    const jours = { '2026-03-10': { a: 8, b: 5, c: 5 } };
    expect(M.blocageGeneralise(jours, '2026-03-10', null, null)).not.toBeNull();                    // à 4 : b et c (5) comptent
    expect(M.blocageGeneralise(jours, '2026-03-10', null, null, { a: 4, b: 6, c: 6 })).toBeNull();   // à 6, b et c (5) ne comptent pas
  });
  test('l\'observation d\'une marche lit le seuil écrit avec elle (une marche d\'avant : 4)', () => {
    const marche = (pas) => ({ marche: M.MARCHE_SERIE_DE_PLUS, reponse: 'acceptee', exercice: 'x', compteur: 6, jour: '2026-03-01', pas: pas });
    const compteurs = [{ exercice: 'x', jour: '2026-03-04', compteur: 7, debut: jour(0), seance: 's1' },
                       { exercice: 'x', jour: '2026-03-08', compteur: 8, debut: jour(4), seance: 's2' }];
    // seuil 4 : le prochain déclenchement est 8 → l'observation tranche 0 à 8
    expect((M.observationMarche(marche(undefined), compteurs) || {}).valeur).toBe(0);
    // seuil 6 : le prochain est 12 → rien n'est encore tranché à 8
    expect(M.observationMarche(marche(6), compteurs)).toBeNull();
  });
  test('la marche du plafond lit le seuil', () => {
    const objets = {}; objets[M.MARCHE_SERIE_DE_PLUS] = true; objets[M.MARCHE_DEGRESSIVE] = true; objets[M.MARCHE_LEVIERS] = false;
    expect(M.marcheAuPlafond(4, {}, objets, 6)).toBeNull();
    expect(M.marcheAuPlafond(6, {}, objets, 6)).not.toBeNull();
  });
});

describe('I283 — les autres exercices (compteurs figés des paris)', () => {
  const entree = (slug, n) => ({ exercice: slug, seance: slug + n, compteur: 5, debut: jour(n), jour: jour(n).slice(0, 10) });
  test('le seuil se lit au rythme des séances de l\'exercice ; le débutant à 4', () => {
    const c = [0, 3, 7, 10, 14, 17, 21].map((n) => entree('a', n)).concat([0, 7, 14, 21].map((n) => entree('b', n)));
    const pas = M.pasDesCompteurs(c, false);
    expect(pas.a).toBe(6);
    expect(pas.b).toBe(4);
    expect(M.pasDesCompteurs(c, true).a).toBe(4);
  });
});

// ── Le plan lit le seuil que porte le compteur ───────────────────────────────
const DEBUT = '2026-10-01T10:00:00+00:00';
const NB = '\u00a0';
const C = { etat: 'test_propose', zone: 'lourd', palier: 125, niveau: 5, n: 4,
  ligne: { charge: 125, vise: 5 }, haut: { charge: 130, vise: 4, k: 1 }, fondement: {} };
const MEILLEUR = { palier: 125, niveau: 5 };
const REPLI = { palier: 120, niveau: 4, debut: '2026-09-20T10:00:00+00:00', reps: [4, 4, 4, 4], ligne: [120, 4] };
function decor(compteur, pas, plus) {
  const opt = plus || {};
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'couche', id, { series: 4 });
  const c = { consigne: C, libelles: M.libellesConsigne(C),
    compteur: Object.assign({ compteur: compteur, meilleur: MEILLEUR, blocages: [] }, pas === undefined ? {} : { pas: pas }), repli: REPLI };
  const e = Object.assign({ seance: { id: 'S1', debut: DEBUT, edition: false, exercices: se.exercices },
    consignes: { couche: c }, reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: null,
    escalier: { cartes: [], compteurs: [], noms: { couche: 'Développé Couché (Barre)' }, seriesRoutine: { couche: 4 }, marches: [] } }, opt);
  return { e, p: T.planDeSeance(e) };
}

describe('I283 — le plan lit le seuil du compteur', () => {
  test('seuil 6 : à 4 séances, ni phrase ni marche (avant, la carte du schéma)', () => {
    const { e, p } = decor(4, 6);
    const x = p.exercices[0];
    expect(x.escalier).toBeNull();
    expect(x.entete.compteur).toBeNull();
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('seuil 4 (ou absent) : la carte du schéma à 4, comme avant', () => {
    [undefined, 4].forEach((pas) => {
      const { p } = decor(4, pas);
      expect(p.exercices[0].escalier.marche).toBe('schema');
      expect(p.exercices[0].escalier.carte.phrase).toBe('125' + NB + 'kg × 5 reste ta meilleure charge de travail depuis 4 séances, et tes autres exercices avancent.');
    });
  });
  test('seuil 6 : la 1re marche à 6, la 2e à 12 (n = 2), rien entre les deux', () => {
    const a = decor(6, 6);
    expect(a.p.exercices[0].escalier.marche).toBe('schema');
    expect(a.p.exercices[0].escalier.n).toBe(1);
    expect(a.p.exercices[0].escalier.carte.phrase).toMatch(/depuis 6 séances/);
    expect(a.p.exercices[0].escalier.pas).toBe(6);
    expect(T.verifierPlan(a.p, a.e).erreurs).toEqual([]);
    expect(decor(8, 6).p.exercices[0].escalier).toBeNull();
    const b = decor(12, 6);
    expect(b.p.exercices[0].escalier.n).toBe(2);
    expect(T.verifierPlan(b.p, b.e).erreurs).toEqual([]);
  });
  test('le réglage ne change ni le seuil ni la marche (Franc, Prudent)', () => {
    ['franc', 'prudent'].forEach((reglage) => {
      expect(decor(4, 6, { reglage: reglage }).p.exercices[0].escalier).toBeNull();
      expect(decor(6, 6, { reglage: reglage }).p.exercices[0].escalier).not.toBeNull();
    });
  });
  test('I283 : un seuil de 6 chez un débutant est refusé ; une marche hors multiple aussi', () => {
    const { e, p } = decor(6, 6);
    const erreurs = (plan, entrees) => { const r = []; T.verifierSeuilDeStagnation(plan, entrees, r); return r; };
    expect(erreurs(p, e)).toEqual([]);
    expect(erreurs(p, Object.assign({}, e, { debutant: true })).join(' ')).toMatch(/^I283 .*débutant/);
    const faux = JSON.parse(JSON.stringify(p));
    faux.exercices[0].escalier.compteur = 8;
    expect(erreurs(faux, e).join(' ')).toMatch(/pas un multiple du seuil 6/);
    const maigre = JSON.parse(JSON.stringify(p));
    maigre.exercices[0].compteur.pas = 3;
    expect(erreurs(maigre, e).join(' ')).toMatch(/un entier d’au moins 4/);
  });
});

// 15/12/2026 (décision d'Aurélien, MOTEUR « Delta du 15/12/2026 — la fenêtre suit l'ancienneté ») — 21 jours jusqu'à 3 ans, 28 jours de 3 à 5 ans, 42 jours au-delà ; plancher 4 ; débutant 4.
describe('la fenêtre de stagnation suit l’ancienneté', () => {
  test('21 · 28 · 42 jours selon l’ancienneté, au rythme de 3,5 jours', () => {
    expect(M.seuilDeStagnation(3.5, false, '1_a_3_ans')).toBe(6);
    expect(M.seuilDeStagnation(3.5, false, '3_a_5_ans')).toBe(8);
    expect(M.seuilDeStagnation(3.5, false, 'plus_5_ans')).toBe(12);
  });
  test('ancienneté inconnue : la fenêtre d’avant (21 jours) ; le débutant et le plancher gardent 4', () => {
    expect(M.seuilDeStagnation(3.5, false, null)).toBe(6);
    expect(M.seuilDeStagnation(3.5, false, 'inconnue')).toBe(6);
    expect(M.seuilDeStagnation(3.5, true, 'plus_5_ans')).toBe(4);
    expect(M.seuilDeStagnation(14, false, 'plus_5_ans')).toBe(4);   // 42 ÷ 14 = 3 → plancher
    expect(M.seuilDeStagnation(7, false, 'plus_5_ans')).toBe(6);
  });
  test('le compteur le porte : une séance tous les 3,5 jours, 6 sous 3 ans, 12 au-delà de 5 ans', () => {
    const jours = tous(3.5, 14);
    expect(rejeu(jours, { anciennete: '1_a_3_ans' }).pas).toBe(6);
    expect(rejeu(jours, { anciennete: 'plus_5_ans' }).pas).toBe(12);
    expect(rejeu(jours, {}).pas).toBe(6);
  });
  test('les compteurs figés des autres séances lisent la même fenêtre (`pasDesCompteurs`)', () => {
    const cs = [0, 3, 7, 10, 14, 17].map((n) => ({ exercice: 'squat', debut: jour(n) }));
    const a = M.pasDesCompteurs(cs, false, null).squat, b = M.pasDesCompteurs(cs, false, 'plus_5_ans').squat;
    expect(b).toBeGreaterThan(a);
  });
});
