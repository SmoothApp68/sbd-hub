/** @jest-environment node */
//
// 23/12/2026 — UNE ROUTINE S'ÉCRIT EN UNE FOIS, ET NE PERD RIEN (relecture complète : GEN-1, GEN-2, GEN-3, GEN-6, DON-7, APP1-4, APP1-5, APP3-6).
//
// Les défauts : une écriture coupée au milieu laissait des exercices sans série ; deux appareils (ou un appareil et sa file) s'effaçaient l'un
// l'autre ; une création dont la réponse se perdait faisait une deuxième routine au réessai ; « Annuler » écrasait une routine changée depuis.
//
// La base est celle de `aide-base-routines.js` : le même contrat que `v2_182` (tout ou rien, version, mêmes refus).

require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/moteur.js');
const Attente = require('../../v2/js/attente.js');
const R = require('../../v2/js/routines.js');
const { baseDeRoutines } = require('./aide-base-routines.js');

let graine = 0;
const uuid = () => 'id-' + (++graine);
const S = (reps, extra) => Object.assign({ type_serie: 'travail', reps, charge_kg: null }, extra);
const ex = (id, slug, extra) => Object.assign({ id, exercise_slug: slug, repos_cible_s: null, groupe_superset: null, note: null, zone: null, series: [S(8), S(8)] }, extra);
const slugs = (l) => l.map((e) => e.exercise_slug).join(' ');

async function base(options, nom, exercices) {
  const b = baseDeRoutines(options);
  if (nom) { await R.ecrire({ id: 'r', champs: { nom }, voulues: exercices, creer: true }, b.ecrivain); b.ecritures.length = 0; }
  return b;
}

describe('fondre deux versions d’une routine (GEN-2)', () => {
  const depart = () => [ex('a', 'squat'), ex('b', 'couche'), ex('c', 'curl')];

  test('l’exercice ajouté sur l’autre appareil reste, celui que j’ajoute aussi', () => {
    const autre = depart().concat([ex('x', 'mollets')]);
    const mien = [ex('a', 'squat'), ex('n', 'tractions')].concat(depart().slice(1));
    expect(slugs(R.fusionner(depart(), autre, mien))).toBe('squat tractions couche curl mollets');
  });
  test('champ par champ : ma note et ses séries passent toutes les deux', () => {
    const autre = depart(); autre[1] = ex('b', 'couche', { series: [S(5), S(5), S(5)] });
    const mien = depart(); mien[1] = ex('b', 'couche', { note: 'pieds au sol' });
    const f = R.fusionner(depart(), autre, mien)[1];
    expect(f.note).toBe('pieds au sol');
    expect(f.series.map((s) => s.reps)).toEqual([5, 5, 5]);
  });
  test('le même champ changé des deux côtés : le dernier geste l’emporte', () => {
    const autre = depart(); autre[0] = ex('a', 'squat', { repos_cible_s: 90 });
    const mien = depart(); mien[0] = ex('a', 'squat', { repos_cible_s: 180 });
    expect(R.fusionner(depart(), autre, mien)[0].repos_cible_s).toBe(180);
  });
  test('retiré ici : retiré ; retiré ailleurs : retiré, sauf si je viens de le changer', () => {
    expect(slugs(R.fusionner(depart(), depart(), [depart()[0], depart()[2]]))).toBe('squat curl');
    const sansB = [depart()[0], depart()[2]];
    expect(slugs(R.fusionner(depart(), sansB, depart()))).toBe('squat curl');
    const mien = depart(); mien[1] = ex('b', 'couche', { note: 'n' });
    expect(slugs(R.fusionner(depart(), sansB, mien))).toBe('squat couche curl');
  });
  test('l’ordre : le mien si j’ai déplacé, sinon celui de la base', () => {
    const autre = [depart()[2], depart()[0], depart()[1]];
    const note = depart(); note[0] = ex('a', 'squat', { note: 'n' });
    expect(slugs(R.fusionner(depart(), autre, note))).toBe('curl squat couche');
    expect(slugs(R.fusionner(depart(), autre, [depart()[1], depart()[0], depart()[2]]))).toBe('couche squat curl');
  });
  test('un superset fait ailleurs survit à mon geste, et celui que je défais est défait', () => {
    const lie = (i, j) => { const l = depart(); l[i].groupe_superset = 4; l[j].groupe_superset = 4; return l; };
    const note = depart(); note[0] = ex('a', 'squat', { note: 'n' });
    expect(R.fusionner(depart(), lie(1, 2), note).map((e) => e.groupe_superset)).toEqual([null, 1, 1]);
    expect(R.fusionner(lie(0, 1), lie(0, 1), depart()).map((e) => e.groupe_superset)).toEqual([null, null, null]);
    const deux = lie(1, 2); const mien = depart(); mien[0].groupe_superset = 1; mien[1].groupe_superset = 1;
    expect(R.fusionner(depart(), deux, mien).map((e) => e.groupe_superset)).toEqual([1, 1, 1]);
  });
  test('un champ que la liste voulue ne porte pas ne s’efface pas (zone, chauffes du coach)', () => {
    const b = [ex('a', 'squat', { zone: 'lourd', chauffes_du_coach: true })];
    const v = [{ id: 'a', exercise_slug: 'squat', repos_cible_s: 60, series: [S(8), S(8)] }];
    expect(R.fusionner(b, b, v)[0]).toMatchObject({ zone: 'lourd', chauffes_du_coach: true, repos_cible_s: 60 });
  });
  test('une intention d’avant (sans départ) l’emporte en entier, sauf les séries qu’elle ne sait pas dire', () => {
    const f = R.fusionner(null, depart(), [{ id: 'a', exercise_slug: 'squat', series: 3 }]);
    expect(slugs(f)).toBe('squat');
    expect(f[0].series.length).toBe(2);
  });
  test('rien n’est modifié en place', () => {
    const d = depart(), b = depart(), v = depart().reverse(), avant = JSON.stringify([d, b, v]);
    R.fusionner(d, b, v);
    expect(JSON.stringify([d, b, v])).toBe(avant);
  });
});

describe('les gestes qui se suivent avant une réponse', () => {
  const A = () => [ex('a', 'squat'), ex('b', 'couche')];
  test('« Annuler » un geste déjà arrivé (réponse perdue) l’annule vraiment', () => {
    const retire = [A()[0]], ajoute = A().concat([ex('n', 'curl')]), change = [ex('a', 'squat', { repos_cible_s: 60 }), A()[1]];
    [retire, ajoute, change].forEach((geste) => {
      expect(R.empreinteDesExercices(R.fusionnerDepuis([A(), geste], geste, A()))).toBe(R.empreinteDesExercices(A()));   // arrivé
      expect(R.empreinteDesExercices(R.fusionnerDepuis([A(), geste], A(), A()))).toBe(R.empreinteDesExercices(A()));     // pas arrivé
    });
  });
  test('la file garde le premier départ ; ce que voulait la première intention devient une étape', () => {
    const pose = (f, etapes, voulues) => Attente.poser(f, { table: Attente.ROUTINE_EXOS, op: Attente.PLAN, id: 'r', donnees: { etapes, voulues } });
    const f = pose(pose([], ['depart'], 'un'), ['un'], 'deux');
    expect(f.length).toBe(1);
    expect(f[0].donnees).toEqual({ etapes: ['depart', 'un'], voulues: 'deux' });
    const ancienne = Attente.poser([], { table: Attente.ROUTINE_EXOS, op: Attente.PLAN, id: 'r', donnees: { voulues: 'un' } });
    expect(pose(ancienne, ['un'], 'deux')[0].donnees).toEqual({ etapes: null, voulues: 'deux' });
  });
});

describe('l’écriture (GEN-1, DON-7)', () => {
  const PUSH = () => [ex('a', 'squat'), ex('b', 'couche')];
  test('UN appel écrit la routine entière ; déjà dans l’état voulu : aucun', async () => {
    const b = await base({}, 'Push', PUSH()), d = b.exercices('r');
    const voulues = [d[1], d[0], ex('n', 'curl')];
    await R.ecrire({ id: 'r', etapes: [d], voulues }, b.ecrivain);
    expect(slugs(b.exercices('r'))).toBe('couche squat curl');
    expect(b.ecritures.length).toBe(1);
    await R.ecrire({ id: 'r', etapes: [d], voulues }, b.ecrivain);
    expect(b.ecritures.length).toBe(1);
  });
  test('coupée : rien n’a bougé ; une série refusée : rien n’a bougé', async () => {
    let coupe = false;
    const b = await base({ avant: () => coupe }, 'Push', PUSH()), d = b.exercices('r');
    const avant = JSON.stringify(b.liste);
    coupe = true;
    await expect(R.ecrire({ id: 'r', etapes: [d], voulues: [d[1]] }, b.ecrivain)).rejects.toThrow(/fetch/);
    coupe = false;
    await expect(b.ecrivain.enregistrerRoutine('r', { nom: 'Z' }, [{ id: 'a', series: [{ reps_visees: 999 }] }], null, false)).rejects.toMatchObject({ code: '23514' });
    expect(JSON.stringify(b.liste)).toBe(avant);
  });
  test('l’autre appareil écrit entre ma lecture et mon écriture : refusé, refondu, les deux restent', async () => {
    const options = {}, b = await base(options, 'Push', [ex('a', 'squat')]), d = b.exercices('r');
    options.pendant = (x) => x.appeler('routine_enregistrer', { p_id: 'r', p_exercices: [{ id: 'a' }, { id: 'x', exercise_slug: 'mollets', series: [] }] });
    await R.ecrire({ id: 'r', etapes: [d], voulues: d.concat([ex('n', 'curl')]) }, b.ecrivain);
    expect(slugs(b.exercices('r')).split(' ').sort()).toEqual(['curl', 'mollets', 'squat']);
    expect(b.ecritures.length).toBe(2);
  });
  test('toujours en conflit : un code que la file retente, jamais un blocage', async () => {
    const e = { etat: { routine: { id: 'r', routine_exercises: [] }, version: 'v' }, conflit: true };
    const ecrivain = { etatDeRoutine: async () => e.etat, enregistrerRoutine: async () => e };
    const erreur = await R.ecrire({ id: 'r', etapes: [[]], voulues: [ex('a', 'squat')] }, ecrivain).catch((x) => x);
    expect(erreur.code).toBe('40001');
    expect(Attente.classerLErreur(erreur)).toBe('panne');
    expect(R.classerErreur(erreur)).toBe('conflit');
  });
  test('supprimée ailleurs : dite, et rien n’est recréé dans son dos', async () => {
    const b = await base();
    expect(await R.ecrire({ id: 'r', etapes: [[]], voulues: [ex('a', 'squat')] }, b.ecrivain)).toEqual({ absente: true });
    const r = await R.enregistrer({ id: 'r', nom: 'Push', exercices: [ex('a', 'squat')], existantes: [] }, b.ecrivain, { uuid });
    expect(r).toEqual({ ok: false, erreur: 'absente' });
    expect(R.messageErreur(r)).toMatch(/supprimée sur un autre appareil/);
    expect(b.liste).toEqual([]);
  });
});

describe('la base remise d’aplomb', () => {
  test('un superset resté à un seul exercice se dissout au premier enregistrement ; rejoué, plus rien ne part', async () => {
    const b = await base({}, 'R', [ex('a', 'squat'), ex('b', 'couche')]);
    b.routine('r').routine_exercises[0].groupe_superset = 9;
    const lu = b.exercices('r');
    await R.ecrire({ id: 'r', etapes: [lu], voulues: lu }, b.ecrivain);
    expect(b.exercices('r').map((e) => e.groupe_superset)).toEqual([null, null]);
    await R.ecrire({ id: 'r', etapes: [lu], voulues: lu }, b.ecrivain);
    expect(b.ecritures).toHaveLength(1);
  });
});

describe('la création rejouée (GEN-3)', () => {
  const brouillon = () => ({ id: null, nom: 'Push', dossier: 'Bloc', jours: [1, 4], existantes: [], exercices: [ex(null, 'squat'), ex(null, 'couche')] });
  test('la réponse se perd, on réessaie : UNE routine, ses deux exercices, une fois', async () => {
    const b = await base({ apres: (n) => n === 0 }), br = brouillon();
    const r1 = await R.enregistrer(br, b.ecrivain, { uuid });
    expect(r1.erreur).toBe('reseau');
    expect(R.messageErreur(r1)).toMatch(/n’est pas confirmé.*rien ne sera en double/);
    const repris = JSON.parse(JSON.stringify(br));      // l'app fermée entre-temps : le brouillon revient du disque
    repris.exercices.push(ex(null, 'curl'));
    const r2 = await R.enregistrer(repris, b.ecrivain, { uuid });
    expect(r2.ok).toBe(true);
    expect(b.liste.length).toBe(1);
    expect(b.liste[0]).toMatchObject({ nom: 'Push', dossier: 'Bloc', jours: [1, 4], rang: 0 });
    expect(slugs(b.exercices(b.liste[0].id))).toBe('squat couche curl');
  });
  test('le nom d’une routine peut-être déjà créée ne se heurte pas à lui-même', () => {
    const br = R.identifier(brouillon(), uuid);
    expect(R.valider(br, [{ id: br.idNeuf, nom: 'Push' }]).valide).toBe(true);
    expect(R.valider(br, [{ id: 'autre', nom: 'push' }]).valide).toBe(false);
  });
  test('le rang d’une neuve vient de la base', async () => {
    const b = await base({ liste: [{ id: 'r1', nom: 'A', rang: 0 }, { id: 'r2', nom: 'B', rang: 1 }] });
    await R.enregistrer(brouillon(), b.ecrivain, { uuid });
    expect(b.liste.map((r) => r.rang)).toEqual([0, 1, 2]);
  });
});

describe('« Annuler » : la signature voit TOUT ce qui s’écrit (APP1-4)', () => {
  test('les reps, le repos, la note ; pas les identifiants', () => {
    const l = [ex('a', 'squat')], s = R.signatureDesExercices(l);
    expect(R.signatureDesExercices([ex('z', 'squat', { rang: 4 })])).toBe(s);
    expect(R.signatureDesExercices([ex('a', 'squat', { series: [S(8), S(10)] })])).not.toBe(s);
    expect(R.signatureDesExercices([ex('a', 'squat', { repos_cible_s: 90 })])).not.toBe(s);
    expect(R.signatureDesExercices([ex('a', 'squat', { note: 'n' })])).not.toBe(s);
    // Un exercice que le geste a posé sans zone, puis relu de la base avec une zone NULL : la même routine, « Annuler » marche.
    const sansZone = ex('a', 'squat'); delete sansZone.zone;
    expect(R.signatureDesExercices([sansZone])).toBe(s);
  });
});
