/**
 * 27/12/2026 (specs/deltas/2026-12-27-debutant-allege.md) — « Un exercice à la fois » : lequel est ouvert, ce que dit la ligne des autres, et les mots simples.
 * @jest-environment jsdom
 */
const fs = require('fs'), path = require('path');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
['periode', 'modele', 'profil', 'palier', 'moteur', 'semaine', 'seance', 'routines', 'plan', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const R = window.THRendu, S = window.THSeance, M = window.THModele;
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const corps = (debut) => { const i = APP.indexOf(debut); expect(i).toBeGreaterThan(0); return APP.slice(i, APP.indexOf('\n  }\n', i) + 4); };

// `{ a: '110' }` : l'exercice a, deux séries cochées sur trois ; « e » : une chauffe pas faite. `s` : les exercices d'un même superset.
let n = 0;
function seance(exos, s) {
  return { id: 'S', statut: 'en_cours', exercices: Object.keys(exos).map((slug) => ({ exercise_slug: slug, groupe_superset: s && s.includes(slug) ? 1 : null,
    series: exos[slug].split('').map((c) => ({ id: 's' + (++n), type_serie: c === 'e' ? 'echauffement' : 'travail', reps: 10, charge_kg: 20, validee_a: c === '1' ? new Date(1e12 + n * 1000).toISOString() : null })) })) };
}
const ouvert = (se, avant, attend) => { const o = S.exerciceOuvert(se, avant, undefined, attend); return o && [se.exercices[o.iExo].exercise_slug, o.avance === true]; };
const surA = { iExo: 0, slug: 'a', fini: false };

describe('quel exercice est ouvert', () => {
  test('au départ, celui de la série qui attend ; à la reprise, celui qu’on faisait', () => {
    expect(ouvert(seance({ a: '00', b: '00' }))).toEqual(['a', false]);
    expect(ouvert(seance({ a: '11', b: '10', c: '00' }))).toEqual(['b', false]);
  });
  test('il reste ouvert tant qu’une série attend ; fini, le suivant s’ouvre ; une chauffe laissée de côté ne retient personne', () => {
    expect(ouvert(seance({ a: '10', b: '00' }), surA)).toEqual(['a', false]);
    expect(ouvert(seance({ a: 'e11', b: '00' }), surA)).toEqual(['b', true]);
  });
  test('une question sur cet exercice attend : il reste ouvert, et le suivant s’ouvre à la réponse', () => {
    const se = seance({ a: '11', b: '00' }), attente = S.exerciceOuvert(se, surA, undefined, (i) => i === 0);
    expect([attente.iExo, attente.fini]).toEqual([0, false]);
    expect(ouvert(se, attente, () => false)).toEqual(['b', true]);
  });
  test('un superset ne se ferme qu’en entier', () => {
    expect(ouvert(seance({ a: '11', b: '10', c: '00' }, ['a', 'b']), surA)).toEqual(['a', false]);
    expect(ouvert(seance({ a: '11', b: '11', c: '00' }, ['a', 'b']), surA)).toEqual(['c', true]);
  });
  test('un exercice sauté se retrouve après le dernier ; déjà fini, il s’ouvre sans se refermer ; tout est fait : tout est replié', () => {
    expect(ouvert(seance({ a: '00', b: '11' }), { iExo: 1, slug: 'b', fini: false })).toEqual(['a', true]);
    expect(ouvert(seance({ a: '11', b: '00' }), { iExo: 0, slug: 'a', fini: true })).toEqual(['a', false]);
    expect(ouvert(seance({ a: '11', b: '11' }), { iExo: 1, slug: 'b', fini: false })).toBeNull();
  });
  test('déplacé, il reste ouvert ; remplacé ou retiré, c’est sa place qui reste ouverte', () => {
    expect(ouvert(seance({ b: '00', a: '00' }), surA)).toEqual(['a', false]);
    expect(ouvert(seance({ z: '00', b: '00' }), surA)).toEqual(['z', false]);
    expect(ouvert(seance({ b: '00' }), { iExo: 4, slug: 'a', fini: false })).toEqual(['b', false]);
  });
});

describe('le choix', () => {
  const jouer = (debutant, garde, edition) => new Function('racine', 'Profil', 'profil', 'enEdition', "var CLE_UN_A_LA_FOIS = 'k';" + corps('  function poserUnALaFois(') + corps('  function unExerciceALaFois(') + 'return unExerciceALaFois();')(
    { localStorage: garde }, { estDebutant: () => debutant }, {}, () => edition === true);
  const boite = (v) => { const b = { v: v === undefined ? null : v, getItem: () => b.v, setItem: (k, x) => { b.v = x; } }; return b; };
  test('d’office pour un débutant, écrit la première fois : son écran ne change pas le jour où son niveau monte', () => {
    const b = boite();
    expect(jouer(true, b)).toBe(true);
    expect(b.v).toBe('1');
    expect(jouer(false, b)).toBe(true);
  });
  test('les autres voient tout, sans rien écrire ; chacun peut choisir l’inverse ; une séance passée se corrige avec tout', () => {
    const b = boite();
    expect(jouer(false, b)).toBe(false);
    expect(b.v).toBeNull();
    expect(jouer(true, boite('0'))).toBe(false);
    expect(jouer(false, boite('1'))).toBe(true);
    expect(jouer(true, boite('1'), true)).toBe(false);
  });
});

describe('à l’écran', () => {
  const CAT = ['a', 'b', 'c'].map((slug) => ({ slug, nom: 'Exo ' + slug.toUpperCase(), mesure: 'charge_reps' }));
  const dessiner = (se, vue) => { const c = document.createElement('div');
    R.rendreBlocsSeance(c, se, Object.assign({ blocs: M.blocsDeSeance(se, CAT), exercice: (s) => CAT.find((x) => x.slug === s), tourAtteint: () => 0, precedent: () => null, fantome: () => ({}),
      surChamp() {}, surValider() {}, surNumero() {}, surMenuBloc() {}, surAjoutSerie() {}, surAjoutChauffe() {}, surRepos() {}, surNote() {} }, vue)); return c; };
  const RESUMES = [{ fini: true, faites: 3, total: 3 }, null, { fini: false, faites: 1, total: 3 }];
  test('les autres exercices sur une ligne, l’ouvert sans « + Série » ni « + Chauffe » (dans son « ⋯ »)', () => {
    const touches = [];
    const c = dessiner(seance({ a: '111', b: '00', c: '100' }), { exoOuvert: 1, surOuvrirExo: (i) => touches.push(i), resumeDuJour: (i) => RESUMES[i] });
    expect(Array.from(c.querySelectorAll('.exo-replie')).map((b) => sp(b.textContent))).toEqual(['Exo A✓ 3 séries', 'Exo C1 sur 3']);
    expect(c.querySelectorAll('.legende-exo')).toHaveLength(1);
    expect(sp(c.textContent)).not.toMatch(/\+ Série|\+ Chauffe|Replier/);
    c.querySelectorAll('.exo-replie')[1].click();
    expect(touches).toEqual([2]);
  });
  test('pas commencé : ce qu’il y a à faire ; « Tout afficher » garde les exercices ouverts et leurs boutons', () => {
    const series = [10, 10, 10].map((reps) => ({ type_serie: 'travail', reps })), se = seance({ a: '0', b: '000' });
    const c = dessiner(se, { exoOuvert: 0, surOuvrirExo() {}, resumeDuJour: () => ({ fini: false, faites: 0, total: 3, series, charge: '20 kg' }) });
    expect(sp(c.querySelector('.exo-replie').textContent)).toBe('Exo B3 × 10 · 20 kg');
    const tout = dessiner(se, {});
    expect(tout.querySelectorAll('.exo-replie')).toHaveLength(0);
    expect(tout.querySelectorAll('.legende-exo')).toHaveLength(2);
    expect(sp(tout.textContent)).toMatch(/\+ Série/);
  });
  test('la première fois d’un exercice : replié, sa ligne garde la charge trouvée', () => {
    const c = dessiner(seance({ a: '1', b: '0' }), { exoOuvert: 1, surOuvrirExo() {}, resumeDuJour: () => ({ fini: true, faites: 1, total: 1, trouve: 'Ta charge : 42,5 kg × 10' }) });
    expect(c.querySelector('.exo-replie .prog-nom .exo-replie-trouve').textContent).toBe('Ta charge : 42,5 kg × 10');
  });
  const types = (type, simple) => { const c = document.createElement('div');
    R.rendreFeuilleSerie(c, { quoi: 'type', titre: 'Série 1', exercice: 'Exo A', simple, serie: { type_serie: type }, surType() {}, surNote() {}, surSupprimer() {} }); return c; };
  test('mots simples : « Série normale », « Échauffement », le reste sous « Autres types »', () => {
    const c = types('travail', true), directs = Array.from(c.querySelector('.feuille-menu').children).filter((x) => x.tagName === 'BUTTON').map((b) => b.firstChild.textContent);
    expect(directs.map(sp)).toEqual(['Série normale', 'Échauffement', 'Autres types ›']);
    const autres = c.querySelector('.autres-types'), b = c.querySelector('.autres-types-t');
    expect([autres.hidden, b.getAttribute('aria-expanded')]).toEqual([true, 'false']);
    b.click();
    expect([autres.hidden, b.getAttribute('aria-expanded'), autres.querySelectorAll('button').length]).toEqual([false, 'true', 4]);
  });
  test('une série déjà dégressive : ses types sont ouverts ; pour les autres, la liste d’avant, « Dégressive » expliquée', () => {
    expect(types('degressive', true).querySelector('.autres-types').hidden).toBe(false);
    const c = types('travail', false);
    expect(c.querySelector('.autres-types')).toBeNull();
    expect(c.textContent).toContain('Juste après, plus léger, sans repos.');
    expect(c.textContent).not.toMatch(/recul/i);
  });
});

describe('« À la fin, tu pourrais encore en faire 2 »', () => {
  const dire = (reserve, o) => new Function('etiquetteDe', 'consigneDe', 'planDeLExercice', 'Modele', 'Moteur', corps('  function effortEnMots(') + 'return effortEnMots("a", 0);')(
    () => !(o && o.muet), () => ({ consigne: {} }), () => ({ reserveAffichee: reserve, semaineDeTest: o && o.tente ? { tente: true } : null }), M, { fourchetteDeReps: () => (o && o.sansZone ? null : [8, 12]) });
  test('la réserve de la puce, en phrase ; muette quand la puce le serait', () => {
    expect(sp(dire(2))).toBe('À la fin, tu pourrais encore en faire 2.');
    expect(sp(dire(0))).toBe('Va jusqu’au bout.');
    [dire(null), dire(2, { muet: true }), dire(2, { tente: true }), dire(2, { sansZone: true })].forEach((x) => expect(x).toBeNull());
  });
});
