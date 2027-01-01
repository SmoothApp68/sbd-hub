/** @jest-environment node */
//
// 27/12/2026 (specs/deltas/2026-12-27-ce-qui-t-a-arrete.md) — « QU'EST-CE QUI T'A ARRÊTÉ ? » sous une série ratée de loin : quatre réponses, quatre suites. Le vrai plan, le vrai geste d'app.js.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const corps = (debut) => { const i = APP.indexOf(debut); expect(i).toBeGreaterThan(0); return APP.slice(i, APP.indexOf('\n  }\n', i) + 4); };
const sp = (t) => String(t).replace(/\s/g, ' ');
const SLUG = 'poulie';
const CAT = { poulie: { nom: 'Poulie', equipement: 'poulie', mesure: 'charge_reps', charge: 'totale', pas: 2.5, muscles_primaires: ['triceps'], muscles_secondaires: [], muscles_stabilisateurs: [] } };

let n = 0;
const id = () => 'c' + (++n);
const heure = (min) => new Date(Date.UTC(2026, 10, 3, 10, min, 0));
// `faites` : [charge, reps, minute, effort]. Quatre séries à 13 reps, zone « Séries longues » (13 à 20, loin : 4), repos cible 90 s.
function seanceDe(faites, o) {
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, SLUG, id, { series: 4 });
  se.exercices[0].repos_cible_s = 90;
  se.exercices[0].series.forEach((s) => { s.reps_visees = 13; });
  if (o && o.superset) se.exercices[0].groupe_superset = 1;
  faites.forEach((f, j) => { se = valider(se, j, f); });
  return se;
}
function valider(se, j, f) {
  se = S.modifierSerie(se, 0, j, { charge_kg: f[0], reps: f[1] });
  if (f[3]) se = S.definirEffort(se, 0, j, { ressenti: f[3] });
  return S.valider(se, 0, j, heure(f[2]));
}
const entrees = (se, o) => Object.assign({
  seance: { id: 'S', debut: heure(0).toISOString(), edition: false, exercices: se.exercices, gestes: se.gestes },
  consignes: { [SLUG]: { consigne: { etat: 'progression', zone: 'series_longues', palier: 17.5, n: 4, ligne: { charge: 17.5, vise: 13 }, haut: null }, contexte: { cran: 20, haut: null }, pas: 2.5 } },
  reglage: 'normal', objectif: 'muscle', paris: [], catalogue: CAT }, o);
function lire(se, o) {
  const e = entrees(se, o), p = T.planDeSeance(e);
  expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  expect(T.verifierPhrases(p)).toEqual([]);
  return p.exercices[0];
}
// `repondreRate` d'app.js, joué sur la séance : un toucher.
function toucher(se, iSerie, cle, o) {
  const f = new Function('Seance', 'Moteur', 'Plan', 'uuid', 'e0', 'seance0', `
    var seance = seance0, reponseEnCours = false, chrono = null;
    function enEdition() { return false; }
    function planDeLExercice(i) { return Plan.planDeSeance(e0).exercices[i]; }
    function demarrerChrono() {} function ajouterUneChauffe() {}
    async function apresGeste() {}
    function attendreUnNouveauToucher() {}
    async function noterEffort(i, j, effort) { seance = Seance.definirEffort(seance, i, j, effort); }
    ${corps('  async function repondreRate(')}
    ${corps('  async function repondreLaCause(')}
    return repondreRate(0, ${iSerie}, ${JSON.stringify(cle)}).then(function () { return seance; });`);
  return f(S, M, T, id, entrees(se, o), se);
}
const cles = (x) => x.rate.boutons.filter((b) => !b.pris).map((b) => b.cle);
const LOIN = [[17.5, 13, 5], [17.5, 8, 9]];   // deuxième série, 8 sur 13, après quatre minutes

describe('quand le coach demande', () => {
  test('raté de loin, rien de noté : le fait, la question, quatre réponses', () => {
    const x = lire(seanceDe(LOIN));
    expect(sp(x.rate.phrase)).toBe('8 au lieu de 13. Qu’est-ce qui t’a arrêté ?');
    expect(x.rate.boutons.map((b) => b.texte)).toEqual(['Je n’avais plus de force', 'Pas assez récupéré', 'Mon geste se dégradait', 'On m’a interrompu']);
    expect(x.rate.changer).toBeNull();
  });
  test('sous la première série, « Pas assez récupéré » n’a pas de sens', () => {
    expect(cles(lire(seanceDe([[17.5, 8, 5]])))).toEqual(['force', 'geste', 'coupe']);
  });
  test.each([['un petit raté', [[17.5, 13, 5], [17.5, 10, 9]]], ['un effort déjà noté', [[17.5, 13, 5], [17.5, 8, 9, 'reste_0']]], ['un repos court au chrono', [[17.5, 13, 5], [17.5, 8, 6]]]])(
    '%s : pas de question', (_, faites) => { expect(cles(lire(seanceDe(faites)))).not.toContain('coupe'); });
  test('la dernière série : rien', () => {
    const x = lire(seanceDe([[17.5, 13, 5], [17.5, 13, 9], [17.5, 13, 13], [17.5, 8, 17]]));
    expect(x.rate).toBeNull();
  });
  test('une seule fois par exercice : ignorée, elle ne revient pas ; la suite est celle d’avant', () => {
    const x = lire(seanceDe(LOIN.concat([[17.5, 8, 13]])));
    expect(cles(x)).toContain('prendre');
    expect(x.rate.phrase).not.toMatch(/arrêté/);
  });
});

describe('les quatre suites', () => {
  test('« plus de force » : 0 en réserve noté sur la série, plus léger, et « Changer ma réponse » rend tout', async () => {
    let se = await toucher(seanceDe(LOIN), 1, 'force');
    expect(se.exercices[0].series[1].ressenti).toBe('reste_0');
    const x = lire(se);
    expect(x.rate.charge).toEqual({ action: 'baisse', kg: 15 });
    expect(sp(x.rate.phrase)).toBe('8 au lieu de 13. On passe à 15 kg : vise 13 à 15 reps, garde 1 en réserve.');
    expect(cles(x)).toEqual(['prendre']);
    expect(x.lignes[2].charge).toBe(17.5);   // la charge ne bouge que sur « Prendre »
    expect(x.rate.changer).toBe('Changer ma réponse');
    se = await toucher(se, 1, 'changer');
    expect(se.exercices[0].series[1].ressenti).toBeNull();
    expect(cles(lire(se))).toEqual(['force', 'recup', 'geste', 'coupe']);
  });
  test('« Prendre 15 kg » : les séries qui restent, et la réponse ne se change plus', async () => {
    const x = lire(await toucher(await toucher(seanceDe(LOIN), 1, 'force'), 1, 'prendre'));
    expect(x.lignes.slice(2).map((l) => l.charge)).toEqual([15, 15]);
    expect(x.rate.changer).toBeNull();
  });
  test.each([[false], [true]])('« pas assez récupéré » (superset : %s) : la charge reste, du repos en plus ; ratée encore, elle baisse', async (superset) => {
    let se = await toucher(seanceDe(LOIN, { superset }), 1, 'recup');
    const x = lire(se);
    expect(x.rate.charge.action).toBe('garde');
    expect(sp(x.rate.phrase)).toBe('8 au lieu de 13. Même charge, une minute de repos en plus : vise 7 à 9 reps, garde 1 en réserve.');
    expect(x.rate.boutons.filter((b) => b.cle === 'repos')[0].texte).toBe('Repos : +1 min');
    expect(se.exercices[0].series[1].ressenti).toBeNull();
    se = valider(se, 2, [17.5, 8, 16]);
    expect(lire(se).rate.charge.action).toBe('baisse');
  });
  test('« mon geste se dégradait » : la même baisse que « plus de force », sans écrire l’effort', async () => {
    const force = lire(await toucher(seanceDe(LOIN), 1, 'force')), se = await toucher(seanceDe(LOIN), 1, 'geste'), x = lire(se);
    expect(x.rate.charge).toEqual(force.rate.charge);
    expect(x.rate.fourchette).toEqual(force.rate.fourchette);
    expect(sp(x.rate.phrase)).toContain('à 15 kg pour garder le même geste : vise 13 à 15 reps');
    expect(se.exercices[0].series[1].ressenti).toBeNull();
    expect(x.rate.cause).toBe('geste');
  });
  test('« mon geste se dégradait » allège aussi avec « Me pousser », où la charge tient d’ordinaire au premier raté', async () => {
    const F = { reglage: 'franc' };
    expect(lire(await toucher(seanceDe(LOIN), 1, 'geste', F), F).rate.charge).toEqual({ action: 'baisse', kg: 15 });
  });
  test('« on m’a interrompu » : rien ne change, et la série d’après repart comme si de rien n’était', async () => {
    let se = await toucher(seanceDe(LOIN), 1, 'coupe');
    const x = lire(se);
    expect(sp(x.rate.phrase)).toBe('Noté. Cette série ne change rien : 17,5 kg × 13.');
    expect(cles(x)).toEqual([]);
    expect(x.lignes.slice(2).map((l) => [l.charge, l.vise])).toEqual([[17.5, 13], [17.5, 13]]);
    se = valider(se, 2, [17.5, 12, 13]);
    const apres = lire(se), temoin = lire(seanceDe([[17.5, 13, 5], [17.5, 13, 9], [17.5, 12, 13]]));
    expect(apres.rate.phrase).toBe(temoin.rate.phrase);
  });
  test('la réponse vaut pour la série telle qu’elle était : corrigée à 13 reps, elle n’est plus interrompue', async () => {
    const se = await toucher(seanceDe(LOIN), 1, 'coupe'), s = se.exercices[0].series[1];
    expect(M.avecLesCauses([s], se.gestes, SLUG)[0].cause).toBe('coupe');
    expect(M.avecLesCauses([Object.assign({}, s, { reps: 13 })], se.gestes, SLUG)[0].cause).toBeUndefined();
  });
});

describe('le débutant', () => {
  const D = { debutant: true, objectif: 'muscle' };
  test('un petit raté : rien ; loin : la même question, sans rien changer tant qu’il ne répond pas', () => {
    expect(lire(seanceDe([[17.5, 13, 5], [17.5, 10, 9]]), D).rate).toBeNull();
    const x = lire(seanceDe(LOIN), D);
    expect(cles(x)).toEqual(['force', 'recup', 'geste', 'coupe']);
    expect(x.lignes.slice(2).map((l) => [l.charge, l.vise])).toEqual([[17.5, 13], [17.5, 13]]);
  });
  test.each([['force'], ['geste']])('« %s » : plus léger tout de suite, une seule phrase', async (cause) => {
    const x = lire(await toucher(seanceDe(LOIN), 1, cause, D), D);
    expect(x.message).toBeNull();
    expect(x.rate.charge).toEqual({ action: 'baisse', kg: 15 });
    expect(cles(x)).toEqual(['prendre']);
  });
  test('un petit raté à fond : la réaction se tait encore', () => {
    const d = (reps) => M.reactionAuRate({ niveau: 'serie', role: 'travail', debutant: true, charge: 17.5, reps, vise: 13, bas: 13, haut: 20, loin: 4, rang: 1, derniere: false, reserve: 0, reglage: 'normal', objectif: 'muscle', materiel: 'poulie', pas: 2.5 });
    expect(d(11).silence).toBe(true);
    expect(d(8).silence).toBe(false);
  });
  test('ignorée : la suite se tait, comme avant', () => {
    expect(lire(seanceDe(LOIN.concat([[17.5, 8, 13]])), D).rate).toBeNull();
  });
});

describe('la fois d’après : une série interrompue ne juge pas la charge', () => {
  const jour = (k) => new Date(Date.UTC(2026, 10, 2 + k * 3, 17)).toISOString();
  const groupe = (k, reps, gestes) => ({ seance: { id: 'h' + k, debut: jour(k), gestes: gestes || [] },
    series: reps.map((r, j) => ({ id: 'h' + k + '-' + j, rang: j + 1, charge_kg: 60, reps: r, rpe: null, ressenti: r < 6 ? null : 'reste_2', type_serie: 'travail', exercise_slug: 'dc' })) });
  const cons = (g) => M.consigneDExercice(g, undefined, jour(9), { slug: 'dc', mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', objectif: 'muscle', edition: false }).consigne;
  const coupe = (k, j, reps) => ({ geste: 'rate_cause', slug: 'dc', serie: 'h' + k + '-' + j, reps, cause: 'coupe' });
  const socle = [groupe(0, [10, 10, 10]), groupe(1, [10, 10, 10])];
  test('la consigne est celle de la séance sans cette série', () => {
    const avec = cons(socle.concat([groupe(2, [3, 12, 12], [coupe(2, 0, 3)])])), sans = cons(socle.concat([groupe(2, [12, 12])])), jugee = cons(socle.concat([groupe(2, [3, 12, 12])]));
    expect(avec.ligne).toEqual(sans.ligne);
    expect(jugee.ligne).not.toEqual(sans.ligne);
  });
  test('la réponse retirée, ou donnée pour un autre exercice, ne compte pas', () => {
    const g = groupe(2, [12, 12, 3]);
    const lus = (gestes) => M.avecLesCauses(g.series, gestes, 'dc').filter(M.estInterrompue).length;
    expect(lus([coupe(2, 2, 3)])).toBe(1);
    expect(lus([coupe(2, 2, 3), Object.assign(coupe(2, 2, 3), { cause: undefined })])).toBe(0);
    expect(lus([Object.assign(coupe(2, 2, 3), { slug: 'autre' })])).toBe(0);
  });
});

test('la ligne : sous la cible seulement quand il manque des reps à la charge demandée', () => {
  const sous = (troisieme) => lire(seanceDe([[17.5, 13, 5], [17.5, 12, 9], troisieme])).lignes.map((l) => l.sousCible === true);
  expect(sous([12.5, 10, 13])).toEqual([false, true, false, false]);
  // 31/12/2026 : 15 kg est la charge que le coach dit sous 17,5 kg × 12 ; tapée à la main, elle se juge comme après « Prendre 15 kg ».
  expect(sous([15, 10, 13])).toEqual([false, true, true, false]);
});

// Un écran vrai du 27/12 : 17,5 kg × 16 demandés, 8 faits, « Je n’avais plus de force ». Les reps annoncées sont celles de 15 kg.
test.each([['force'], ['geste']])('« %s », avant « Prendre 15 kg » : la ligne garde sa charge ET ses reps ; après, les deux changent ensemble', async (cause) => {
  const longue = (se) => { se.exercices[0].series.forEach((s) => { s.reps_visees = 16; }); return se; };
  const consigne = entrees(seanceDe([])).consignes;
  consigne[SLUG].consigne.ligne = { charge: 17.5, vise: 16 };
  const O = { consignes: consigne };
  const se = await toucher(longue(seanceDe([[17.5, 16, 5], [17.5, 8, 9]])), 1, cause, O), x = lire(se, O);
  expect(x.rate.charge).toEqual({ action: 'baisse', kg: 15 });
  expect(x.rate.fourchette[1]).toBeLessThan(16);
  expect(x.lignes.slice(2).map((l) => [l.charge, l.vise])).toEqual([[17.5, 16], [17.5, 16]]);
  const y = lire(await toucher(se, 1, 'prendre', O), O);
  expect(y.lignes.slice(2).map((l) => [l.charge, l.vise])).toEqual([[15, x.rate.fourchette[1]], [15, x.rate.fourchette[1]]]);
});

describe('une série plus légère, après la grosse, se juge comme les autres', () => {
  // Une grosse série à 17,5 kg × 13, puis trois séries plus légères visées à 15.
  const legeres = (faites) => {
    const se = seanceDe([[17.5, 13, 5]]);
    se.exercices[0].series.slice(1).forEach((s) => { s.type_serie = 'recul'; s.reps_visees = 15; });
    const kg = lire(se).lignes[1].recul.charge;
    expect(kg).toBeGreaterThan(0);
    return lire(faites.reduce((s, f, j) => valider(s, j + 1, [kg + f[0], f[1], 9 + 4 * j]), se)).lignes.map((l) => l.sousCible === true);
  };
  test('2 reps sur 15 : en gris clair ; la cible tenue : verte', () => { expect(legeres([[0, 2], [0, 15]])).toEqual([false, true, false, false]); });
  test('allégée par la personne et ratée quand même : gris ; plus lourde que demandé : sa cible n’est plus la bonne', () => { expect(legeres([[-2.5, 4], [2.5, 12]])).toEqual([false, true, false, false]); });
});
