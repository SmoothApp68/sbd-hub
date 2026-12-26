/* 26/12/2026 — LES HALTÈRES D'UN IMPORT : UN SEUL, OU LES DEUX ENSEMBLE ? (delta `2026-12-26-import-halteres.md`)
 *
 * L'app note la PAIRE ; un fichier de Hevy ou de Strong ne dit pas ce qu'il porte. On le demande une fois, avec une série de la personne, et la réponse
 * convertit ce qui entre. Toutes les séances d'ici sont inventées. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const js = (f) => path.join(__dirname, '../../v2/js', f);
global.THModele = require(js('modele.js'));
global.THMoteur = require(js('moteur.js'));
global.THPoids = require(js('poids.js'));
global.THRoutines = require(js('routines.js'));
const I = require(js('importhevy.js'));
const APP = fs.readFileSync(js('app.js'), 'utf8');
const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

const FICHES = {
  developpe_couche_haltere: { slug: 'developpe_couche_haltere', nom: 'Couché haltères', equipement: 'haltere' },
  developpe_couche_decline_haltere: { slug: 'developpe_couche_decline_haltere', nom: 'Décliné haltères', equipement: 'haltere', parent: 'developpe_couche_haltere' },
  developpe_militaire_haltere: { slug: 'developpe_militaire_haltere', nom: 'Militaire haltères', equipement: 'haltere' },
  curl_biceps_haltere: { slug: 'curl_biceps_haltere', nom: 'Curl haltères', equipement: 'haltere' },
  rowing_haltere: { slug: 'rowing_haltere', nom: 'Rowing haltère', equipement: 'haltere' },
  fentes_haltere: { slug: 'fentes_haltere', nom: 'Fentes haltères', equipement: 'haltere' },
  oiseau_haltere: { slug: 'oiseau_haltere', nom: 'Oiseau haltères', equipement: 'haltere' },
  squat_goblet_haltere: { slug: 'squat_goblet_haltere', nom: 'Goblet', equipement: 'haltere' },
  developpe_couche_barre: { slug: 'developpe_couche_barre', nom: 'Couché barre', equipement: 'barre' }
};
const INDEX = I.indexDesNoms({ catalogue: Object.values(FICHES) });
const OUTILS = { exo: (s) => FICHES[s] || null, reglage: () => null };
const jour = (n) => new Date(Date.UTC(2026, 0, 5) + n * 864e5).toISOString().slice(0, 10);   // le jour 0 est le lundi 5 janvier 2026
// { nom: { jour: kilos } } → les lignes de l'aperçu, une séance par jour, 10 reps.
function lignes(exos, autres) {
  const par = {};
  Object.keys(exos).forEach((nom) => Object.keys(exos[nom]).forEach((j) => {
    (par[j] = par[j] || []).push({ nom, series: [{ type_serie: 'echauffement', charge_kg: exos[nom][j] / 2, reps: 10 }, { type_serie: 'travail', charge_kg: exos[nom][j], reps: 10 }] });
  }));
  return Object.keys(par).map((j) => Object.assign({ verdict: 'nouvelle', coche: true,
    seance: { ref: 'hevy:' + j, debut_local: jour(+j) + 'T18:00', debut: jour(+j) + 'T17:00:00Z', fin: null, titre: 'S', exercices: par[j] } }, autres && autres(+j)));
}
// Une séance tous les 7 jours, de `de` à `a` (exclu), à `kilos`.
const suite = (de, a, kilos) => { const o = {}; for (let j = de; j < a; j += 7) o[j] = kilos; return o; };
const puis = (...l) => Object.assign({}, ...l);
const constat = (exos, autres) => I.constatDesHalteres(lignes(exos, autres), INDEX, OUTILS);
const plan = (c, etat) => { const o = {}; I.planDesHalteres(c, Object.assign({ avant: null, exos: {} }, etat)).exos.forEach((e) => { o[e.slug] = e; }); return o; };
const facteur = (c, etat) => I.facteurDesHalteres(I.planDesHalteres(c, Object.assign({ avant: null, exos: {} }, etat)));

// Un changement le jour 42 (16 février 2026) sur trois exercices ; le curl suit deux semaines plus tard ; le rowing ne bouge pas ; les fentes s'arrêtent avant.
const CHANGE = {
  'Couché haltères': Object.assign(suite(0, 42, 22), suite(42, 91, 44)),
  'Militaire haltères': Object.assign(suite(0, 42, 16), suite(42, 91, 32)),
  'Curl haltères': Object.assign(suite(0, 56, 12), suite(56, 91, 24)),
  'Rowing haltère': suite(0, 91, 24),
  'Fentes haltères': suite(0, 28, 14),
  'Oiseau haltères': suite(63, 91, 16)
};

describe('qui voit la question', () => {
  test('aucun exercice à deux haltères dans ce qui entre : rien à demander', () => {
    expect(constat({ 'Couché barre': suite(0, 70, 80) })).toBeNull();
    expect(constat({ Goblet: suite(0, 70, 24) })).toBeNull();                                  // un seul haltère tenu à deux mains
    expect(constat({ 'Couché haltères': { 0: 0 } })).toBeNull();                               // aucun kilo
    expect(constat({ 'Nom inconnu': suite(0, 70, 24) })).toBeNull();                           // jamais deviné
    expect(constat({ 'Couché haltères': suite(0, 70, 22) }, () => ({ coche: false }))).toBeNull();
    expect(constat({ 'Couché haltères': suite(0, 70, 22) }, () => ({ verdict: 'deja_la' }))).toBeNull();
    expect(I.etatDesHalteres(null, null, null)).toBeNull();
    expect(I.halteresRepondus(null, null)).toBe(true);
  });
  test('un exercice que la personne a réglé sur « un seul haltère » n’est pas concerné', () => {
    const l = lignes({ 'Couché haltères': suite(0, 70, 22), 'Curl haltères': suite(0, 70, 12) });
    const c = I.constatDesHalteres(l, INDEX, { exo: OUTILS.exo, reglage: (s) => (s === 'curl_biceps_haltere' ? { halteres: 'un' } : null) });
    expect(c.exos.map((e) => e.slug)).toEqual(['developpe_couche_haltere']);
  });
  test('la paire est nette (76 % du couché barre, sans saut) : la question se tait', () => {
    const c = constat({ 'Couché haltères': suite(0, 70, 61), 'Couché barre': suite(0, 70, 80), 'Rowing haltère': suite(0, 70, 40) });
    expect(c.nette).toBe(true);
    expect(I.etatDesHalteres(c, null, null)).toBeNull();
    expect(I.etatDesHalteres(c, null, { r: 'deux', le: '2026-01-01' })).toBeNull();
  });
  test('un seul haltère (38 %), sans repère à la barre, ou trop peu de séances : la question sort', () => {
    [{ 'Couché haltères': suite(0, 70, 30), 'Couché barre': suite(0, 70, 80) }, { 'Couché haltères': suite(0, 70, 61) },
      { 'Couché haltères': suite(0, 14, 61), 'Couché barre': suite(0, 70, 80) }].forEach((x) => {
      const c = constat(x), e = I.etatDesHalteres(c, null, null);
      expect(c.nette).toBe(false);
      expect(e.r).toBeNull();
      expect(I.halteresRepondus(c, e)).toBe(false);
    });
  });
  test('⚠️ « nette » se juge au début COMME à la fin : la moitié ancienne notée en un haltère, après une longue coupure, n’est pas nette', () => {
    const c = constat({ 'Couché haltères': Object.assign(suite(0, 28, 30), suite(300, 356, 61)), 'Couché barre': suite(0, 360, 80) });
    expect(c.exos[0].sauts.map((x) => x.long)).toEqual([true]);      // 270 jours sans l'exercice : l'écart ne date rien, il laisse un doute
    expect(I.planDesHalteres(c, { r: 'periode', exos: {} }).jour).toBeNull();
    expect(c.nette).toBe(false);
  });
  test('un changement groupé, ailleurs que sur le couché, empêche de dire « nette »', () => {
    const c = constat({ 'Couché haltères': suite(42, 91, 61), 'Couché barre': suite(0, 91, 80), 'Militaire haltères': CHANGE['Militaire haltères'],
      'Curl haltères': Object.assign(suite(0, 42, 12), suite(42, 91, 24)) });
    expect(c.changement).toEqual({ jour: jour(42), exercices: 2 });
    expect(c.nette).toBe(false);
  });
});

describe('le jour où la façon de noter change', () => {
  test('deux exercices qui doublent dans les mêmes trois semaines : un changement, daté de la première séance d’après', () => {
    expect(constat(CHANGE).changement).toEqual({ jour: jour(42), exercices: 3 });
  });
  test('⚠️ un seul exercice qui double n’en est pas un ; une hausse de 60 % non plus', () => {
    expect(constat({ 'Couché haltères': CHANGE['Couché haltères'], 'Rowing haltère': suite(0, 91, 24) }).changement).toBeNull();
    expect(constat({ 'Couché haltères': Object.assign(suite(0, 42, 20), suite(42, 91, 32)), 'Curl haltères': Object.assign(suite(0, 42, 10), suite(42, 91, 16)) }).changement).toBeNull();
  });
  test('⚠️ une seule séance légère, ou lourde, ne date rien', () => {
    const creux = Object.assign(suite(0, 91, 40), { 42: 14 });
    const pointe = Object.assign(suite(0, 91, 20), { 42: 50 });
    expect(constat({ 'Couché haltères': creux, 'Curl haltères': pointe }).exos.map((e) => e.sauts)).toEqual([[], []]);
  });
  test('⚠️ la marche se compare à reps égales : 20 kg × 20 puis 32 kg × 5 n’est pas un doublement', () => {
    const l = lignes({ 'Couché haltères': Object.assign(suite(0, 42, 20), suite(42, 91, 36)) });
    l.forEach((x) => x.seance.exercices[0].series.forEach((s) => { s.reps = x.seance.debut_local < jour(42) ? 20 : 4; }));
    expect(I.constatDesHalteres(l, INDEX, OUTILS).exos[0].sauts).toEqual([]);
  });
});

// Ce que le contradicteur a trouvé (26/12/2026) : 4 500 historiques tirés au hasard, une vérité connue. Les cas qui trompaient la première version.
describe('ce qui ressemble à un changement, et n’en est pas un', () => {
  test('⚠️ la paire toujours, et deux semaines allégées à moitié : ni changement, ni date', () => {
    const allege = (k) => puis(suite(0, 56, k), suite(56, 70, k / 2), suite(70, 126, k));
    const c = constat({ 'Couché haltères': allege(60), 'Militaire haltères': allege(40) });
    expect(c.changement).toBeNull();
    expect(I.planDesHalteres(c, { r: 'periode', exos: {} }).jour).toBeNull();
    expect(I.vueDesHalteres(c, { r: 'deux', exos: {} }).alerte).toBeNull();
  });
  test('⚠️ un vrai changement, puis des semaines allégées des mois plus tard : la date reste la première', () => {
    const change = (k) => puis(suite(0, 70, k / 2), suite(70, 196, k), suite(196, 210, k / 2), suite(210, 280, k));
    const c = constat({ 'Couché haltères': change(60), 'Militaire haltères': change(40) });
    expect(c.changement).toEqual({ jour: jour(70), exercices: 2 });
    expect(facteur(c, { r: 'periode' })('developpe_couche_haltere', jour(105))).toBe(1);
  });
  test('⚠️ une reprise à moitié après une coupure : ni changement, ni date', () => {
    [21, 35, 63].forEach((duree) => {      // de trois à neuf séances légères avant de retrouver son niveau : un niveau déjà connu, donc pas une autre façon de noter
      const reprise = (k) => puis(suite(0, 70, k), suite(133, 133 + duree, k / 2), suite(133 + duree, 260, k));
      const c = constat({ 'Couché haltères': reprise(60), 'Militaire haltères': reprise(40) });
      expect([c.changement, I.planDesHalteres(c, { r: 'periode', exos: {} }).jour]).toEqual([null, null]);
    });
  });
  test('⚠️ un exercice qui a déjà bougé à la date, puis double encore des mois après : ce second saut est un progrès', () => {
    const c = constat({ 'Couché haltères': puis(suite(0, 70, 30), suite(70, 280, 60)), 'Militaire haltères': puis(suite(0, 70, 20), suite(70, 280, 40)),
      'Oiseau haltères': puis(suite(0, 70, 7), suite(70, 196, 12), suite(196, 280, 24)) });
    [null, jour(70)].forEach((avant) => {
      const p = plan(c, { r: 'periode', avant }).oiseau_haltere;
      expect([p.double, p.jusqua, p.aPart]).toEqual([true, jour(70), false]);
    });
  });
  test('⚠️ commencé après la date, puis doublé : un progrès, jamais converti', () => {
    const c = constat(puis(CHANGE, { 'Oiseau haltères': puis(suite(63, 119, 8), suite(119, 175, 16)) }));
    expect(plan(c, { r: 'periode' }).oiseau_haltere).toBeUndefined();
  });
  test('⚠️ une réponse « ça dépend » gardée, un fichier tout en paire : rien ne se double, même si un exercice progresse d’un coup', () => {
    const c = constat({ 'Couché haltères': suite(105, 400, 60), 'Oiseau haltères': puis(suite(105, 182, 10), suite(182, 400, 20)), 'Curl haltères': puis(suite(105, 301, 12), suite(301, 400, 24)) });
    const g = { r: 'periode', le: jour(100), avant: jour(70) };
    expect(I.planDesHalteres(c, Object.assign({ exos: {} }, g)).exos).toEqual([]);
  });
  test('⚠️ un seul exercice qui double suffit à ne plus dire « nette » ; une vieille période sans barre, à moitié, aussi', () => {
    const barre = { 'Couché barre': suite(0, 420, 80) };
    expect(constat(puis(barre, { 'Couché haltères': suite(0, 203, 60), 'Curl haltères': puis(suite(0, 98, 12), suite(98, 203, 24)) })).nette).toBe(false);
    expect(constat({ 'Couché barre': suite(322, 420, 80), 'Couché haltères': puis(suite(0, 98, 30), suite(322, 420, 62)) }).nette).toBe(false);
    expect(constat({ 'Couché barre': suite(322, 420, 80), 'Couché haltères': puis(suite(0, 98, 58), suite(322, 420, 62)) }).nette).toBe(true);
  });
  test('⚠️ trop peu pour dater un changement (× 1,67), assez pour ne pas dire « nette » : la première moitié, ou les séances sans barre, décrochent', () => {
    const c = (barre) => constat({ 'Couché barre': barre, 'Couché haltères': puis(suite(0, 98, 30), suite(98, 196, 50)) });
    [suite(0, 196, 62), suite(217, 315, 62)].forEach((barre) => {
      expect(c(barre).exos[0].sauts).toEqual([]);
      expect(c(barre).nette).toBe(false);
    });
    expect(constat({ 'Couché barre': suite(0, 196, 62), 'Couché haltères': suite(0, 196, 50) }).nette).toBe(true);
  });
});

describe('ce que devient chaque exercice', () => {
  test('« un seul haltère » : tout est doublé, sauf ce que la personne décoche', () => {
    const f = facteur(constat(CHANGE), { r: 'un', exos: { rowing_haltere: false } });
    expect([f('developpe_couche_haltere', jour(0)), f('oiseau_haltere', jour(90)), f('rowing_haltere', jour(0)), f('developpe_couche_barre', jour(0))]).toEqual([2, 2, 1, 1]);
  });
  test('« les deux », ou pas de réponse : rien ne bouge', () => {
    [{ r: 'deux' }, { r: null }].forEach((e) => expect(facteur(constat(CHANGE), e)('developpe_couche_haltere', jour(0))).toBe(1));
  });
  test('« ça dépend » : une date pour tout ; à part, celui qui change plus tard et celui qui ne bouge pas', () => {
    const c = constat(CHANGE), p = plan(c, { r: 'periode' });
    expect(I.planDesHalteres(c, { r: 'periode', exos: {} }).jour).toBe(jour(42));
    expect([p.developpe_couche_haltere, p.developpe_militaire_haltere, p.fentes_haltere].map((e) => [e.double, e.jusqua, e.aPart])).toEqual(
      [[true, jour(42), false], [true, jour(42), false], [true, jour(42), false]]);
    expect([p.curl_biceps_haltere.double, p.curl_biceps_haltere.jusqua, p.curl_biceps_haltere.aPart]).toEqual([true, jour(56), true]);
    expect([p.rowing_haltere.double, p.rowing_haltere.telQuel]).toEqual([false, { avant: 24, apres: 24 }]);
    expect(p.oiseau_haltere).toBeUndefined();                     // fait seulement après : déjà la paire
    const f = facteur(c, { r: 'periode' });
    expect([f('developpe_couche_haltere', jour(35)), f('developpe_couche_haltere', jour(42)), f('curl_biceps_haltere', jour(49)), f('curl_biceps_haltere', jour(56)),
      f('rowing_haltere', jour(0)), f('oiseau_haltere', jour(63))]).toEqual([2, 1, 2, 1, 1, 1]);
  });
  test('la personne peut recocher l’exercice gardé tel quel, et décocher un doublé', () => {
    const f = facteur(constat(CHANGE), { r: 'periode', exos: { rowing_haltere: true, developpe_couche_haltere: false } });
    expect([f('rowing_haltere', jour(0)), f('rowing_haltere', jour(42)), f('developpe_couche_haltere', jour(0))]).toEqual([2, 1, 1]);
  });
  test('⚠️ la date corrigée à la main vaut pour tous, sauf ceux qui sont à part', () => {
    const p = plan(constat(CHANGE), { r: 'periode', avant: jour(35) });
    expect([p.developpe_couche_haltere.jusqua, p.developpe_couche_haltere.double, p.curl_biceps_haltere.jusqua]).toEqual([jour(35), true, jour(56)]);
  });
  test('⚠️ une date se prend entre la première et la dernière séance : au clavier, le champ passe par l’an 0002', () => {
    const c = constat({ 'Couché haltères': suite(0, 91, 22) });
    expect(['0002-02-16', '2062-02-16', '', '2026-02-31', null, jour(-1), jour(85)].map((d) => I.dateDesHalteres(c, d))).toEqual([false, false, false, false, false, false, false]);
    expect([jour(0), jour(42), jour(84)].map((d) => I.dateDesHalteres(c, d))).toEqual([true, true, true]);
  });
  test('un seul exercice double : la personne dit avoir changé, sa date est proposée', () => {
    expect(I.planDesHalteres(constat({ 'Couché haltères': CHANGE['Couché haltères'] }), { r: 'periode', exos: {} }).jour).toBe(jour(42));
  });
  test('⚠️ rien ne double : la date se demande, le bouton attend ; ensuite, seul ce qui s’arrête avant est doublé d’office', () => {
    const c = constat({ 'Couché haltères': suite(0, 91, 22), 'Fentes haltères': suite(0, 28, 14) });
    expect(I.halteresRepondus(c, { r: 'periode', avant: null, exos: {} })).toBe(false);
    expect(I.vueDesHalteres(c, { r: 'periode', avant: null, exos: {} }).date).toEqual({ jour: null, min: jour(0), max: jour(84), ouverte: true, libelle: 'Date du changement' });
    expect(I.halteresRepondus(c, { r: 'periode', avant: jour(42), exos: {} })).toBe(true);
    const p = plan(c, { r: 'periode', avant: jour(42) });
    expect([p.developpe_couche_haltere.double, p.fentes_haltere.double]).toEqual([false, true]);
  });
  test('⚠️ un saut plus ancien : un progrès, la date commune vaut pour lui', () => {
    const c = constat(Object.assign({}, CHANGE, { 'Rowing haltère': Object.assign(suite(-140, -70, 8), suite(-70, 42, 18), suite(42, 91, 36)) }));
    const p = plan(c, { r: 'periode' }).rowing_haltere;
    expect(c.exos.find((e) => e.slug === 'rowing_haltere').sauts.length).toBe(2);
    expect([p.aPart, p.double, p.jusqua]).toEqual([false, true, jour(42)]);
  });
  test('⚠️ les séances déjà là éclairent la date, sans jamais compter parmi celles qu’on convertit', () => {
    const c = constat(CHANGE, (j) => (j < 42 ? { verdict: 'deja_la', coche: false } : null));
    expect(c.changement.jour).toBe(jour(42));
    expect(Object.keys(plan(c, { r: 'periode' }))).toEqual(['curl_biceps_haltere']);   // les seules séances d'avant qui entrent : les siennes, du jour 42 au jour 56
  });
});

describe('ce qui s’écrit', () => {
  const ids = { seance: 'x', serie: (r) => 's' + r };
  const seance = (kilos) => ({ ref: 'hevy:a', debut_local: jour(0) + 'T18:00', debut: jour(0) + 'T17:00:00Z', fin: null, titre: 'S', exercices: [
    { nom: 'Couché haltères', series: [{ type_serie: 'echauffement', charge_kg: 10, reps: 12 }, { type_serie: 'travail', charge_kg: kilos, reps: 10 }, { type_serie: 'travail', charge_kg: null, reps: 10 }, { type_serie: 'travail', charge_kg: 0, reps: 5 }] },
    { nom: 'Couché barre', series: [{ type_serie: 'travail', charge_kg: 80, reps: 5 }] }] });
  const charges = (m) => m.exercices.map((e) => e.series.map((s) => s.charge_kg));
  test('chaque série chargée est doublée, échauffement compris ; la barre, le vide et le zéro ne bougent pas ; sans facteur, tout part tel quel', () => {
    const f = (slug) => (slug === 'developpe_couche_haltere' ? 2 : 1);
    expect(charges(I.seanceAEcrire(seance(22.5), ids, INDEX, 'u', f))).toEqual([[20, 45, null, 0], [80]]);
    expect(charges(I.seanceAEcrire(seance(22.5), ids, INDEX, 'u'))).toEqual([[10, 22.5, null, 0], [80]]);
  });
  test('le facteur reçoit le jour DU FICHIER, pas l’heure universelle', () => {
    const vus = [], s = seance(22);
    s.debut_local = '2026-02-16T00:30';
    s.debut = '2026-02-15T23:30:00Z';
    I.seanceAEcrire(s, ids, INDEX, 'u', (slug, j) => { vus.push(j); return 1; });
    expect(vus).toEqual(['2026-02-16', '2026-02-16']);
  });
});

describe('la réponse gardée, pour les imports suivants', () => {
  const c = () => constat({ 'Couché haltères': suite(0, 70, 22), 'Rowing haltère': suite(0, 70, 24) });
  test('ce qui se garde : la réponse, son jour, la date, et les exercices corrigés à la main', () => {
    expect(I.reponseDesHalteres(c(), { r: 'deux', exos: { rowing_haltere: false } }, '2026-12-26')).toEqual({ r: 'deux', le: '2026-12-26' });
    expect(I.reponseDesHalteres(c(), { r: 'un', exos: { rowing_haltere: false } }, '2026-12-26')).toEqual({ r: 'un', le: '2026-12-26', exos: { rowing_haltere: false } });
    expect(I.reponseDesHalteres(constat(CHANGE), { r: 'periode', avant: null, exos: {} }, '2026-12-26')).toEqual({ r: 'periode', le: '2026-12-26', avant: jour(42) });
    expect(I.reponseDesHalteres(c(), { r: null }, '2026-12-26')).toBeNull();
    expect(I.reponseDesHalteres(null, null, '2026-12-26')).toBeNull();
  });
  test('elle revient repliée, elle convertit, et le bouton n’attend pas', () => {
    const e = I.etatDesHalteres(c(), null, { r: 'un', le: '2026-12-01', exos: { rowing_haltere: false } });
    expect([e.r, e.replie, I.halteresRepondus(c(), e)]).toEqual(['un', true, true]);
    expect([facteur(c(), e)('developpe_couche_haltere', jour(0)), facteur(c(), e)('rowing_haltere', jour(0))]).toEqual([2, 1]);
    expect(I.vueDesHalteres(c(), e).replie).toMatch(/^Un seul haltère, comme la dernière fois\. Couché haltères : 22.kg devient 44.kg\.$/);
    expect(I.vueDesHalteres(c(), I.etatDesHalteres(c(), null, { r: 'deux', le: '2026-12-01' })).replie).toBe('Les deux ensemble, comme la dernière fois. Rien à changer.');
  });
  test('⚠️ un changement apparu DEPUIS la réponse « un seul » : on redemande ; déjà visible ce jour-là : non', () => {
    const x = constat(CHANGE);
    expect(I.etatDesHalteres(x, null, { r: 'un', le: jour(10) }).r).toBeNull();
    expect(I.etatDesHalteres(x, null, { r: 'un', le: jour(90) }).r).toBe('un');
    // Une seule séance après la réponse suffit à redemander ; un seul exercice qui progresse, non.
    const une = (rowing) => constat({ 'Couché haltères': Object.assign(suite(0, 70, 22), { 70: 44 }), 'Rowing haltère': Object.assign(suite(0, 70, 24), { 70: rowing }) });
    expect(I.etatDesHalteres(une(48), null, { r: 'un', le: jour(65) }).r).toBeNull();
    expect(I.etatDesHalteres(une(26), null, { r: 'un', le: jour(65) }).r).toBe('un');
  });
  test('⚠️ une réponse gardée « un seul » contre un fichier où la paire est nette : on redemande, jamais un doublement en silence', () => {
    const x = constat({ 'Couché haltères': suite(0, 70, 61), 'Couché barre': suite(0, 70, 80) });
    expect(I.etatDesHalteres(x, null, { r: 'un', le: '2025-12-01' })).toEqual({ r: null, avant: null, exos: {} });
    expect(I.etatDesHalteres(x, null, { r: 'periode', le: '2025-12-01', avant: '2025-11-01' })).toBeNull();   // tout est après la date : rien à doubler
  });
  test('une réponse illisible, ou « ça dépend » sans date : on redemande', () => {
    [{ r: 'zz' }, 'un', null, { r: 'periode' }, { r: 'periode', avant: 'hier' }].forEach((g) => expect(I.etatDesHalteres(c(), null, g).r).toBeNull());
  });
  test('ce que la personne touche l’emporte sur la réponse gardée', () => {
    const e = { r: 'deux', avant: null, exos: {} };
    expect(I.etatDesHalteres(c(), e, { r: 'un', le: '2026-12-01' })).toBe(e);
  });
});

describe('une variante déjà notée en paire quand le reste ne l’était pas', () => {
  const decline = (exos, etat) => I.planDesHalteres(constat(exos), Object.assign({ exos: {} }, etat)).exos.find((e) => e.nom === 'Décliné haltères');
  const passage = puis(suite(0, 98, 20), suite(98, 196, 40));
  test('⚠️ un décliné à 44 kg à côté d’un couché à 20 : gardé tel quel, dit, et en tête de liste, pour « un seul » comme pour « ça dépend »', () => {
    const seul = { 'Couché haltères': suite(0, 98, 20), 'Militaire haltères': suite(0, 98, 14), 'Décliné haltères': { 42: 44 } };
    const change = { 'Couché haltères': passage, 'Militaire haltères': puis(suite(0, 98, 14), suite(98, 196, 28)), 'Décliné haltères': { 42: 44 } };
    [[seul, { r: 'un' }], [change, { r: 'periode' }]].forEach(([exos, etat]) => {
      const c = constat(exos), complet = Object.assign({ exos: {} }, etat);
      expect(I.facteurDesHalteres(I.planDesHalteres(c, complet))('developpe_couche_decline_haltere', jour(42))).toBe(1);
      expect(nb(I.vueDesHalteres(c, complet).lignes[0].sous)).toBe('44 kg, bien plus que Couché haltères : gardé tel quel');
      expect(decline(exos, Object.assign({ exos: { developpe_couche_decline_haltere: true } }, etat)).double).toBe(true);
    });
  });
  test('une variante au niveau de sa base est doublée comme le reste, même un peu plus lourde ; sans base proche dans le temps, elle l’est aussi', () => {
    expect(decline({ 'Couché haltères': suite(0, 98, 20), 'Décliné haltères': { 42: 26 } }, { r: 'un' }).double).toBe(true);
    expect(decline({ 'Couché haltères': puis({ 0: 8, 7: 8 }, suite(210, 280, 24)), 'Décliné haltères': { 140: 22, 147: 22 } }, { r: 'un' }).double).toBe(true);
  });
  test('la base ne se juge pas sur sa variante : 20 kg au couché et 8 au décliné, tout est doublé', () => {
    const c = constat({ 'Couché haltères': suite(0, 98, 20), 'Décliné haltères': suite(0, 98, 8) });
    expect(I.planDesHalteres(c, { r: 'un', exos: {} }).exos.map((e) => e.double)).toEqual([true, true]);
  });
});

describe('les mots de l’écran', () => {
  const c = constat(CHANGE);
  const vue = (etat) => I.vueDesHalteres(c, Object.assign({ avant: null, exos: {} }, etat));
  test('la question porte la série la plus récente, et propose la moitié ou le tout', () => {
    const v = I.vueDesHalteres(constat({ 'Couché haltères': Object.assign(suite(0, 63, 20), { 63: 22 }), 'Rowing haltère': suite(0, 70, 24) }), { r: null, exos: {} });
    expect(nb(v.question)).toBe('Couché haltères, 22 kg × 10. Tu tenais combien dans chaque main ?');
    expect(v.options.map((o) => [o.cle, nb(o.libelle), nb(o.sous), o.choisie])).toEqual([['deux', '11 kg', 'Je notais les deux ensemble.', false],
      ['un', '22 kg', 'Je notais un seul haltère.', false], ['periode', 'Ça dépend de la période', 'J’ai changé de façon de noter.', false]]);
    expect([v.lignes, v.aide, v.repondu]).toEqual([undefined, undefined, false]);
  });
  test('un changement visible est dit avant de répondre, et rappelé sous une réponse qui l’ignore', () => {
    expect(nb(vue({ r: null }).options[2].sous)).toBe('J’ai changé de façon de noter. Les kilos doublent sur 3 exercices autour du 16 février 2026.');
    ['deux', 'un'].forEach((r) => expect(nb(vue({ r }).alerte)).toBe('Attention : tes kilos doublent sur 3 exercices autour du 16 février 2026. Si tu as changé de façon de noter, choisis « Ça dépend de la période ».'));
    expect(vue({ r: 'periode' }).alerte).toBeNull();
  });
  test('« un seul » : quatre exercices, puis « Voir les 2 autres »', () => {
    const v = vue({ r: 'un' });
    expect([v.lignes.length, v.plus, nb(v.lignes[0].de), nb(v.lignes[0].vers)]).toEqual([4, 'Voir les 2 autres', '44', '88 kg']);
    expect([vue({ r: 'un', tout: true }).lignes.length, vue({ r: 'un', tout: true }).plus]).toEqual([6, undefined]);
  });
  test('« ça dépend » : la date, puis la liste repliée, les exercices à part d’abord', () => {
    const v = vue({ r: 'periode' });
    expect([v.aide, v.dates.map((d) => d.map(nb)), v.repli, v.date.ouverte]).toEqual(['Voilà ce que tes séances montrent :',
      [['Avant le 16 février 2026', 'un seul haltère'], ['Après', 'les deux ensemble']], 'Voir les 5 exercices, dont 2 à part', false]);
    expect(v.lignes.map((l) => [l.nom, l.coche, nb(l.sous)])).toEqual([
      ['Curl haltères', true, 'Change plus tard. 12 kg devient 24 kg avant le 2 mars 2026'],
      ['Rowing haltère', false, '24 kg avant comme après : gardé tel quel'],
      ['Couché haltères', true, '22 kg devient 44 kg avant cette date'],
      ['Militaire haltères', true, '16 kg devient 32 kg avant cette date'],
      ['Fentes haltères', true, '14 kg devient 28 kg avant cette date']]);
    expect(nb(vue({ r: 'periode', exos: { developpe_couche_haltere: false } }).lignes.find((l) => l.nom === 'Couché haltères').sous)).toBe('Gardé tel quel');
  });
  test('la fin dit comment noter la suite, seulement si des kilos ont été doublés', () => {
    const f = I.finDesHalteres(I.planDesHalteres(constat({ 'Couché haltères': suite(0, 70, 22) }), { r: 'un', exos: {} }));
    expect([f.titre, nb(f.texte)]).toEqual(['Haltères : les deux ensemble.', '22 kg dans chaque main, c’est 44 kg. Note-les comme ça en séance aussi.']);
    expect(I.finDesHalteres(I.planDesHalteres(c, { r: 'deux', exos: {} }))).toBeNull();
    expect(I.finDesHalteres(I.planDesHalteres(constat({ 'Couché haltères': suite(0, 70, 22) }), { r: 'un', exos: { developpe_couche_haltere: false } }))).toBeNull();
  });
});

describe('dans l’app : le bouton attend, la réponse part au profil avant le premier paquet', () => {
  const extraire = (nom) => APP.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  \\}'))[0];
  function ecran(garde) {
    const ctx = { Import: I, Object, Promise, Date, console, importHevy: { etape: 'apercu', lignes: lignes({ 'Couché haltères': suite(0, 70, 22) }), ignores: {}, halteres: null },
      catalogueIndexe: () => FICHES, reglageDe: () => null, reponsesDesCartes: () => (garde ? { halteres_import: garde } : { autre: 1 }), indexDeLImport: () => INDEX,
      rendreImportEcran: () => {}, empechementDImport: () => null, userId: () => 'u', generation: 1, generationValide: () => false, local: { seances: [] },
      SEANCES_PAR_PAQUET: 25, jourDuJour: () => '2026-12-26', texteErreur: String, ecrits: [], poserProfil: (x) => { ctx.ecrits.push(x); return Promise.resolve(); } };
    vm.createContext(ctx);
    ['halteresDeLImport', 'toucherHalteres', 'importerHevy'].forEach((n) => vm.runInContext(extraire(n), ctx));
    return { ctx, importer: () => vm.runInContext('importerHevy()', ctx),
      repondre: (r) => { ctx.champs = { r }; vm.runInContext('toucherHalteres(halteresDeLImport(importHevy, indexDeLImport()).etat, champs)', ctx); } };
  }
  test('⚠️ sans réponse, « Importer » ne fait rien', async () => {
    const e = ecran();
    await e.importer();
    expect([e.ctx.importHevy.etape, e.ctx.ecrits]).toEqual(['apercu', []]);
  });
  test('« un seul » : gardée au profil, à côté des autres réponses, avant d’écrire une séance', async () => {
    const e = ecran();
    e.repondre('un');
    await e.importer();
    expect([e.ctx.importHevy.etape, e.ctx.ecrits]).toEqual(['en_cours', [{ cartes_semaine: { autre: 1, halteres_import: { r: 'un', le: '2026-12-26' } } }]]);
  });
  test('une réponse reprise telle quelle ne se réécrit pas (sa date reste celle du jour où elle a été donnée)', async () => {
    const e = ecran({ r: 'un', le: '2026-12-01' });
    await e.importer();
    expect([e.ctx.importHevy.etape, e.ctx.ecrits]).toEqual(['en_cours', []]);
  });
});
