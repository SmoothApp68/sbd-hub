/** @jest-environment jsdom */
// 30/12/2026 — « GARDER LA SÉANCE OUVERTE » : la pause sort de la durée (v2-atelier/specs/deltas/2026-12-30-garder-la-seance-ouverte.md).
['modele', 'palier', 'semaine', 'moteur', 'profil', 'seance', 'poids', 'faits', 'routines', 'generateur', 'equilibres'].forEach((m) => require('../../v2/js/' + m + '.js'));
const S = window.THSeance, M = window.THModele;

const h = (heure, min) => new Date(2026, 5, 1, heure, min || 0);
const serie = (id, quand, plus) => Object.assign({ id, type: 'normale', reps: 8, charge_kg: 60, validee_a: quand ? quand.toISOString() : null }, plus);
const seance = (heures, gestes) => ({ id: 's', debut: h(12).toISOString(), statut: 'en_cours', gestes: gestes || [], exercices: [{ exercise_slug: 'x', series: heures.map((q, i) => serie('q' + i, q)) }] });
const minutes = (s) => M.dureeDeSeanceMin(s.debut, s.fin, s.gestes);
const ajouter = (s, q, plus) => Object.assign({}, s, { exercices: [{ exercise_slug: 'x', series: s.exercices[0].series.concat([serie('p' + +q, q, plus)]) }] });

describe('la pause', () => {
  test('⚠️ DISCRIMINANT — midi puis le soir : 20 min + 30 min, jamais 6 h 50', () => {
    let s = S.garderOuverte(seance([h(12, 10), h(12, 20)]), h(12, 22));
    s = ajouter(ajouter(s, h(18, 20)), h(18, 50));
    const f = S.terminer(s, h(18, 50));
    expect(minutes(f)).toBe(50);
    expect(f.gestes).toEqual([{ geste: 'pause', a: h(12, 22).toISOString(), s: 6 * 3600 }]);
    expect(S.ligneSession(f).gestes).toEqual(f.gestes);
    expect(S.terminer(f, h(18, 50)).gestes).toEqual(f.gestes);   // déjà mesurée : la même
    expect(S.alerteDeDuree(s, {}, h(18, 50), 'terminer')).toBeNull();   // 6 h 50 à l'horloge, 50 min de séance : rien à demander
  });
  test('⚠️ revenue dans l’heure (la feuille ouverte par erreur) : du temps de séance, le geste part', () => {
    const s = ajouter(S.garderOuverte(seance([h(12, 10)]), h(12, 12)), h(12, 40));
    const f = S.terminer(s, h(12, 40));
    expect(minutes(f)).toBe(40);
    expect(f.gestes).toEqual([]);
  });
  test('⚠️ un trou que la personne n’a pas dit ne se devine pas', () => expect(minutes(S.terminer(seance([h(12, 10), h(18, 20)]), h(18, 20)))).toBe(380));
  test('rien de refait après la pause : la durée ne bouge pas, l’app demande l’heure de fin comme avant', () => {
    const s = S.garderOuverte(seance([h(12, 10)]), h(12, 12));
    expect(S.terminer(s, h(18)).gestes).toEqual([]);
    expect(S.alerteDeDuree(s, {}, h(18), 'terminer').derniere).toBe(h(12, 10).toISOString());
  });
  test('la reprise commence au début de la série : une heure de vélo le soir compte en entier', () => {
    const s = ajouter(S.garderOuverte(seance([h(12, 20)]), h(12, 22)), h(19, 20), { duree_s: 3600 });
    expect(minutes(S.terminer(s, h(19, 20)))).toBe(80);
  });
  test('⚠️ deux touchers dans le même trou : une pause ; deux pauses : les deux sortent', () => {
    let s = S.garderOuverte(S.garderOuverte(seance([h(8), h(8, 10)]), h(8, 12)), h(8, 14));
    s = Object.assign(ajouter(s, h(12, 10)), { debut: h(8).toISOString() });
    s = ajouter(S.garderOuverte(s, h(12, 11)), h(18, 10));
    expect(minutes(S.terminer(s, h(18, 10)))).toBe(10);
  });
  test('⚠️ une série du soir décochée puis refaite : deux gestes dans un trou, retiré une fois', () => {
    const s = ajouter(S.garderOuverte(S.garderOuverte(seance([h(12, 10)]), h(12, 12)), h(18, 12)), h(18, 15));
    expect(minutes(S.terminer(s, h(18, 20)))).toBe(15);
  });
  test('la barre de la séance : figée pendant la pause, elle repart avec les séries', () => {
    const s = S.garderOuverte(seance([h(12, 20)]), h(12, 22));
    const dite = (t) => S.minutesEcoulees(S.debutSansPause(s, +t), +t);
    expect(dite(h(12, 50))).toBe(50);
    expect(dite(h(18))).toBe(20);
    expect(S.debutSansPause(seance([h(12, 20)]), +h(18))).toBe(h(12).toISOString());
  });
  test('un geste mal formé est écarté', () => expect(S.gestesPropres ? S.gestesPropres([{ geste: 'pause' }]) : []).toEqual([]));
});

test('« 1 sur 3 exercices » : ceux qui attendent sans une série faite', () => {
  const exo = (slug, faites, reste) => ({ exercise_slug: slug, series: Array.from({ length: faites }, (_, i) => serie(slug + i, h(12, i))).concat(Array.from({ length: reste }, (_, i) => ({ id: slug + 'r' + i, type: 'normale', reps: null, charge_kg: null, validee_a: null }))) });
  expect(S.exercicesPasFaits({ exercices: [exo('a', 3, 0), exo('b', 0, 3), exo('c', 0, 3)] })).toBe(2);
  expect(S.exercicesPasFaits({ exercices: [exo('a', 3, 0), exo('b', 1, 2)] })).toBe(0);
});

test('⚠️ une seule durée : aucun fichier ne refait fin moins début', () => {
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '../../v2/js');
  const refaite = /(new Date|Date\.parse)\((\w+)\.fin\)(\.getTime\(\))? - (new Date|Date\.parse)\(\2\.debut\)/;
  expect(fs.readdirSync(dir).filter((f) => f.endsWith('.js') && refaite.test(fs.readFileSync(path.join(dir, f), 'utf8')))).toEqual([]);
});
