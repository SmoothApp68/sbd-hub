// « À fond » quand le programme ne peut pas suivre (23/12/2026, specs/deltas/2026-12-23-a-fond-qui-ne-tient-pas.md).
const fs = require('fs');
const path = require('path');
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction-par-cibles', 'construction'].forEach((f) => require('../../v2/js/' + f + '.js'));
const { THModele: Modele, THConstruction: C, THMoteur: Moteur } = global;
const cat = Modele.indexerExercices(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8')));
const structureDe = (rt) => Moteur.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset || null, repos_cible_s: null,
  series: Array.from({ length: (l.series || 0) + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
const batir = (o, c) => {
  const e = Object.assign({ jours: 3, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [] }, o);
  const ctx = Object.assign({ cible: null, declaree: 60, priorites: e.priorites, catalogue: cat, refusPaires: [], structureDe }, c);
  return Object.assign({ e, ctx }, C.construireAvecFaits(cat, e, ctx));
};
const total = (p) => p.routines.reduce((t, rt) => rt.exercices.reduce((n, l) => n + l.series, t), 0);
const phrase = (p) => { const t = C.phraseDuReglage(p.faits, p.routines.length); return t && t.replace(/\u00a0/g, ' '); };

const CAS = [];
[2, 3, 4, 5, 6].forEach((jours) => [45, 60, 75, 90].forEach((min) => CAS.push([jours, min])));
test('ce que la phrase dit est vrai : le compte et le remède se refont à la main', () => {
  let dites = 0;
  CAS.forEach(([jours, declaree]) => {
    const p = batir({ jours, reglage: 'charge' }, { declaree }), r = p.faits.reglage;
    if (!r) return;
    dites += 1;
    expect(r.enPlus).toBe(Math.max(0, total(p) - total(batir({ jours, reglage: 'standard' }, { declaree }))));
    if (r.remede === 'minutes') expect(r.avecRemede).toBe(total(batir({ jours, reglage: 'charge' }, { declaree: declaree + 15 })) - total(p));
    if (r.remede === 'seance') expect(r.avecRemede).toBe(total(batir({ jours: jours + 1, reglage: 'charge' }, { declaree })) - total(p));
    if (r.remede) expect(r.avecRemede).toBeGreaterThan(0);
  });
  expect(dites).toBeGreaterThan(3);
});
test('rien à dire : un autre réglage, un débutant (il ne choisit pas), Les deux, ou assez de place', () => {
  CAS.forEach(([jours, declaree]) => {
    [{ reglage: 'standard' }, { reglage: 'leger' }, { reglage: 'charge', anciennete: 'moins_1_an' }, { reglage: 'charge', objectif: 'les_deux' }]
      .forEach((o) => expect(phrase(batir(Object.assign({ jours }, o), { declaree }))).toBeNull());
  });
  expect(phrase(batir({ jours: 6, reglage: 'charge' }, { declaree: 90 }))).toBeNull();
});
test('« C’est mon maximum » : jamais plus de minutes', () => {
  CAS.forEach(([jours, declaree]) => {
    const r = batir({ jours, reglage: 'charge' }, { declaree, cible: declaree }).faits.reglage;
    if (r) expect(r.remede).not.toBe('minutes');
  });
});
test('la phrase', () => {
  const f = (r) => C.phraseDuReglage({ reglage: Object.assign({ minutes: 60, enPlus: 0, remede: null, avecRemede: 0 }, r) }, 4).replace(/\u00a0/g, ' ');
  expect(f({})).toBe('En 4 × 60 min, « À fond » donne autant de séries par semaine que « Un bon rythme ».');
  expect(f({ enPlus: 6, remede: 'seance', avecRemede: 18 })).toBe('En 4 × 60 min, « À fond » donne seulement 6 séries de plus par semaine que « Un bon rythme ». Avec une séance de plus, tu en as 18 de plus.');
  expect(f({ enPlus: 1, remede: 'minutes', avecRemede: 9 })).toBe('En 4 × 60 min, « À fond » donne seulement 1 série de plus par semaine que « Un bon rythme ». Avec 15 min de plus par séance, tu en as 9 de plus.');
});
