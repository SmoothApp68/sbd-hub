/** @jest-environment node */
//
// BILANS-V2 §1.1, §2.3 et §8 (PR « Ton année en 3D », commit 2) — L'ORDRE DES EXERCICES D'UNE PÉRIODE (`faits.ordreDeLaPeriode`) et ce
// que le moteur du bilan en tire : l'exercice de `avance` (le PREMIER gain dans l'ordre, jamais le plus grand rapport) et celui de
// `charge` (le premier qui a progressé, sinon pas d'écran). Des fixtures SYNTHÉTIQUES.

process.env.TZ = 'Europe/Paris';

global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
const Bilans = require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: [] },
  { slug: 'curl_halteres', nom: 'Curl (Haltères)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['biceps'], muscles_secondaires: [] },
  { slug: 'presse', nom: 'Presse (Machine)', equipement: 'machine', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'dips_lestes', nom: 'Dips lestés', equipement: 'aucun', charge: 'ajoutee', mesure: 'charge_reps', muscles_primaires: ['triceps'], muscles_secondaires: [] },
  { slug: 'tractions', nom: 'Tractions', equipement: 'aucun', charge: 'aucune', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'tractions_assistees', nom: 'Tractions assistées', equipement: 'machine', charge: 'assistance', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);

let n = 0;
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, titre: null, series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x[0],
    charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 })) };
}
// Une séance par semaine (le jeudi), `fn(k)` → ses séries.
function chaqueSemaine(de, a, fn) {
  const out = [];
  let k = 0;
  for (let d = new Date(de + 'T12:00:00Z'); d <= new Date(a + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7)) {
    out.push(seance(d.toISOString().slice(0, 10), fn(k++)));
  }
  return out;
}
const ANNEE = Bilans.periodeDeLAnnee(2026);
const bilan = (seances, ordre, autres) => Bilans.bilanDeLaPeriode(Object.assign({ periode: ANNEE, aujourdhui: '2026-12-31',
  seances, exercices: CATALOGUE, pesees: [], paris: [], ordre }, autres || {}));

// ═══ L'ordre de la période (faits) ═══════════════════════════════════════════
describe('faits.ordreDeLaPeriode — l’ordre des exercices d’une période (§1.1)', () => {
  function corpusDe(seances) {
    const sc = [], series = [];
    // `c.seances` : de la plus récente à la plus ancienne (comme le corpus de l'app).
    seances.slice().sort((a, b) => (a.jour < b.jour ? 1 : -1)).forEach((s) => {
      sc.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', statut: s.statut || 'terminee' });
      s.series.forEach((x) => series.push(x));
    });
    return { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id),
             catalogue: () => INDEX, journal: [] };
  }
  const f = Faits.creer();
  // 11 séances de squat (barre), 40 de curl aux haltères, 6 de développé couché, des tractions au poids du corps (30), du lest (50).
  const sem = (nb, slug, ch, reps, dep) => chaqueSemaine(dep || '2026-01-01', '2026-12-31', () => [[slug, ch, reps]]).slice(0, nb);
  const SEANCES = [].concat(sem(11, 'squat_barre', 100, 5), sem(40, 'curl_halteres', 20, 10), sem(6, 'developpe_couche_barre', 60, 5),
    sem(30, 'tractions', null, 8), sem(50, 'dips_lestes', 20, 8));
  const ordre = (o, p) => f.ordreDeLaPeriode(corpusDe(SEANCES), ANNEE, p || []);
  test('sans priorité : une barre faite sur 11 séances passe devant un haltère fait sur 40', () => {
    const o = ordre();
    expect(o.indexOf('squat_barre')).toBeLessThan(o.indexOf('curl_halteres'));
    expect(o.indexOf('developpe_couche_barre')).toBeLessThan(o.indexOf('curl_halteres'));
    // Les barres d'abord, du plus au moins fait : le squat (11) avant le développé (6).
    expect(o.slice(0, 2)).toEqual(['squat_barre', 'developpe_couche_barre']);
  });
  test('des tractions au poids du corps viennent après tout exercice chargé (le lest, en charge × reps, compte parmi les chargés)', () => {
    const o = ordre();
    expect(o.indexOf('tractions')).toBeGreaterThan(o.indexOf('curl_halteres'));
    expect(o.indexOf('tractions')).toBe(o.length - 1);
    expect(o.indexOf('dips_lestes')).toBeLessThan(o.indexOf('tractions'));
  });
  test('les priorités du profil passent en premier ; une clé hors catalogue (un muscle) est ignorée ; aucun doublon', () => {
    const o = ordre(null, ['curl_halteres', 'dos', 'squat_barre', 'curl_halteres']);
    expect(o.slice(0, 2)).toEqual(['curl_halteres', 'squat_barre']);
    expect(o).not.toContain('dos');
    expect(new Set(o).size).toBe(o.length);
  });
  test('la fenêtre est celle de la période : 2025 ne compte pas, la séance en cours non plus', () => {
    const vieux = sem(52, 'curl_halteres', 20, 10, '2025-01-02').filter((s) => s.jour < '2026-01-01');
    const encours = Object.assign({}, seance('2026-06-01', [['presse', 100, 10]]), { statut: 'en_cours' });
    const o = f.ordreDeLaPeriode(corpusDe(vieux.concat(sem(3, 'squat_barre', 100, 5), [encours])), ANNEE, []);
    expect(o).toEqual(['squat_barre']);
  });
  test('à égalité du nombre de séances, le plus récent d’abord', () => {
    const s = [seance('2026-02-05', [['squat_barre', 100, 5]]), seance('2026-09-10', [['developpe_couche_barre', 60, 5]])];
    expect(f.ordreDeLaPeriode(corpusDe(s), ANNEE, [])).toEqual(['developpe_couche_barre', 'squat_barre']);
  });
});

// ═══ Les priorités entrent dans la clé de mémo du bilan ═══════════════════════
describe('faits.bilanDePeriode — les priorités et le compte dans la clé de mémo (§1.1)', () => {
  const sc = [], series = [];
  const S = chaqueSemaine('2026-01-01', '2026-12-24', () => [['squat_barre', 100, 5], ['curl_halteres', 20, 10]]);
  S.forEach((s) => { sc.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', statut: 'terminee' }); s.series.forEach((x) => series.push(x)); });
  const c = { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id),
              catalogue: () => INDEX, journal: [] };
  const f = Faits.creer();
  const auj = new Date(2026, 11, 31, 12);
  test('l’entrée porte l’ordre ; les priorités changent la clé ; les mêmes la gardent (même objet)', () => {
    const muscles = { curl_halteres: { muscles_primaires: ['biceps'], muscles_secondaires: ['avant_bras'], muscles_stabilisateurs: [] },
      squat_barre: { muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: ['adducteurs'], muscles_stabilisateurs: ['bas_du_dos'] } };
    const avecMuscles = Object.fromEntries(Object.entries(INDEX).map(([k, x]) => [k, Object.assign({}, x, muscles[k])]));
    const e0 = f.entreeDuBilan(Object.assign({}, c, { catalogue: () => avecMuscles }), ANNEE, auj, { priorites: ['curl_halteres'], avecOrdre: true });
    expect(e0.ordre[0]).toBe('curl_halteres');
    expect(e0.priorites).toEqual(['curl_halteres']);
    expect(e0.grosMouvements).toContain('squat_barre');
    expect(e0.grosMouvements).not.toContain('curl_halteres');
    const a = f.bilanDePeriode(c, ANNEE, auj, { priorites: [] });
    expect(f.bilanDePeriode(c, ANNEE, auj, { priorites: [] })).toBe(a);
    const b = f.bilanDePeriode(c, ANNEE, auj, { priorites: ['curl_halteres'] });
    expect(b).not.toBe(a);
    expect(f.bilanDePeriode(c, ANNEE, auj, { priorites: ['curl_halteres'] })).toBe(b);
    // Une clé hors catalogue n'est pas une priorité : même clé qu'aucune.
    expect(f.bilanDePeriode(c, ANNEE, auj, { priorites: ['dos'] })).toEqual(a);
  });
  test('un compte différent change la clé (le tirage de l’objet est par compte)', () => {
    const a = f.bilanDePeriode(c, ANNEE, auj, { compte: 'u1' });
    expect(f.bilanDePeriode(c, ANNEE, auj, { compte: 'u1' })).toBe(a);
    expect(f.bilanDePeriode(c, ANNEE, auj, { compte: 'u2' })).not.toBe(a);
  });
});

// ═══ `avance` : le premier gain dans l'ordre ; `charge` : le premier qui a progressé ═══
describe('le moteur : l’exercice de `avance` et de `charge` (§2.3, §8)', () => {
  // Deux ans. Chaque exercice : deux cellules de reps (5 et 3) pour que la comparaison à reps égales tienne.
  //   squat      : gain × 1,05 ; un single à 120 en 2025 → sa charge max ne progresse pas
  //   militaire  : gain × 1,10 ; un single à 65 en 2025 → idem
  //   couché     : gain × 1,25 ; sa charge max progresse (60/70 → 75/87,5)
  const deuxAns = () => chaqueSemaine('2025-01-02', '2025-12-25', (k) => [
    ['squat_barre', 100, 5], ['squat_barre', 110, 3], ['developpe_militaire_barre', 50, 5], ['developpe_militaire_barre', 55, 3],
    ['developpe_couche_barre', 60, 5], ['developpe_couche_barre', 70, 3]].concat(k === 0 ? [['squat_barre', 120, 1], ['developpe_militaire_barre', 65, 1]] : []))
    .concat(chaqueSemaine('2026-01-01', '2026-12-24', () => [
      ['squat_barre', 105, 5], ['squat_barre', 115, 3], ['developpe_militaire_barre', 55, 5], ['developpe_militaire_barre', 60.5, 3],
      ['developpe_couche_barre', 75, 5], ['developpe_couche_barre', 87.5, 3]]));
  const ORDRE = ['squat_barre', 'developpe_militaire_barre', 'developpe_couche_barre'];

  test('le filtre `gainsDe` ne change pas : le plus grand rapport reste `tete` (couché, 1,25)', () => {
    const b = bilan(deuxAns(), ORDRE);
    expect(b.avance.tete.slug).toBe('developpe_couche_barre');
    expect(b.avance.suivants.map((g) => g.slug)).toEqual(['developpe_militaire_barre', 'squat_barre']);
  });
  test('`charge` : le squat (premier de l’ordre) n’a pas progressé en charge : on passe au suivant, le développé couché', () => {
    const c = bilan(deuxAns(), ORDRE).charge;
    expect(c).toMatchObject({ slug: 'developpe_couche_barre', variante: 'barre', kg: 87.5, reps: null, avant: 70, vie: true, jour: '2026-01-01' });
  });
  test('`avance` : le premier gain DANS L’ORDRE (le squat, rapport 1,05), jamais le plus grand rapport ; l’exercice de `charge` est sauté', () => {
    const b = bilan(deuxAns(), ORDRE);
    expect(b.avance.choisi.slug).toBe('squat_barre');
    expect(b.avance.choisi).toMatchObject({ reps: 5, de: 100, a: 105, jourDe: '2025-01-02', jourA: '2026-01-01' });
    // Un autre ordre, un autre choix : le militaire d'abord.
    expect(bilan(deuxAns(), ['developpe_militaire_barre', 'squat_barre']).avance.choisi.slug).toBe('developpe_militaire_barre');
  });
  test('sans ordre (Progression, anciens appelants) : le plus grand rapport hors `charge`, rien ne change pour `tete`', () => {
    const b = bilan(deuxAns(), undefined);
    expect(b.charge).toBeNull();
    expect(b.avance.choisi.slug).toBe('developpe_couche_barre');
    expect(b.avance.tete.slug).toBe('developpe_couche_barre');
  });
  test('aucun gain dans l’ordre : le plus grand rapport (hors `charge`)', () => {
    expect(bilan(deuxAns(), ['curl_halteres']).avance.choisi.slug).toBe('developpe_couche_barre');
    // L'exercice de `charge` est sauté : ici le couché est lui-même absent de l'ordre, donc il n'est pas `charge` et reste le plus grand rapport.
  });
  test('l’exercice de `charge` est le seul gain : pas d’écran `avance`', () => {
    const s = chaqueSemaine('2025-01-02', '2025-12-25', () => [['developpe_couche_barre', 60, 5], ['developpe_couche_barre', 70, 3]])
      .concat(chaqueSemaine('2026-01-01', '2026-12-24', () => [['developpe_couche_barre', 75, 5], ['developpe_couche_barre', 87.5, 3]]));
    const b = bilan(s, ['developpe_couche_barre']);
    expect(b.charge.slug).toBe('developpe_couche_barre');
    expect(b.avance.tete.slug).toBe('developpe_couche_barre');
    expect(b.avance.choisi).toBeNull();
  });
});

describe('le moteur : `charge` — les variantes, les exercices sautés, le plancher de séries', () => {
  const avant = (slug, ch, reps, jour) => seance(jour, [[slug, ch, reps]]);
  const dix = (slug, ch, reps) => chaqueSemaine('2026-02-05', '2026-04-09', () => [[slug, ch, reps]]).slice(0, 10);   // 10 séries de travail en 2026
  test('un exercice aux haltères est sauté, même premier de l’ordre et en progrès : on passe au suivant', () => {
    const s = [avant('curl_halteres', 20, 10, '2025-05-01'), avant('squat_barre', 100, 5, '2025-05-02')]
      .concat(dix('curl_halteres', 30, 10), dix('squat_barre', 120, 5));
    expect(bilan(s, ['curl_halteres', 'squat_barre']).charge).toMatchObject({ slug: 'squat_barre', variante: 'barre', kg: 120, avant: 100 });
  });
  test('un exercice lesté (charge ajoutée) et une aide (assistance) sont sautés', () => {
    const s = [avant('dips_lestes', 20, 8, '2025-05-01'), avant('tractions_assistees', 30, 8, '2025-05-01'), avant('presse', 150, 10, '2025-05-01')]
      .concat(dix('dips_lestes', 40, 8), dix('tractions_assistees', 20, 10), dix('presse', 180, 10));
    expect(bilan(s, ['dips_lestes', 'tractions_assistees', 'presse']).charge).toMatchObject({ slug: 'presse', variante: 'machine', kg: 180, avant: 150 });
    expect(Bilans.varianteDeCharge(INDEX.curl_halteres)).toBeNull();
    expect(Bilans.varianteDeCharge(INDEX.dips_lestes)).toBeNull();
    expect(Bilans.varianteDeCharge(INDEX.tractions_assistees)).toBeNull();
  });
  test('moins de 10 séries de travail dans l’année : l’exercice passe', () => {
    const s = [avant('squat_barre', 100, 5, '2025-05-02'), avant('developpe_couche_barre', 60, 5, '2025-05-02')]
      .concat(dix('squat_barre', 120, 5).slice(0, 9), dix('developpe_couche_barre', 70, 5));
    expect(bilan(s, ['squat_barre', 'developpe_couche_barre']).charge.slug).toBe('developpe_couche_barre');
  });
  test('au poids du corps : le meilleur enchaînement (reps), `kg` nul ; `avant` en reps', () => {
    const s = [avant('tractions', null, 10, '2025-05-02')].concat(dix('tractions', null, 12));
    expect(bilan(s, ['tractions']).charge).toMatchObject({ slug: 'tractions', variante: 'corps', kg: null, reps: 12, avant: 10, vie: true });
  });
  test('au poids du corps sans progrès (12 puis 12, ou moins) : pas d’écran', () => {
    expect(bilan([avant('tractions', null, 12, '2025-05-02')].concat(dix('tractions', null, 12)), ['tractions']).charge).toBeNull();
    expect(bilan([avant('tractions', null, 14, '2025-05-02')].concat(dix('tractions', null, 12)), ['tractions']).charge).toBeNull();
  });
  test('une machine se compare dans la fenêtre de la médaille (12 mois) : « La plus lourde de ta vie » ne se dit pas', () => {
    // 200 kg en mars 2024 (hors fenêtre), 180 en juin 2025 : l'année à 190 a progressé sur la fenêtre, mais n'est pas la plus lourde de la vie.
    const s = [avant('presse', 200, 10, '2024-03-01'), avant('presse', 180, 10, '2025-06-01')].concat(dix('presse', 190, 10));
    expect(bilan(s, ['presse']).charge).toMatchObject({ slug: 'presse', variante: 'machine', kg: 190, avant: 180, vie: false });
  });
  // 26/12/2026 (Aurélien) : le disque montrait le squat (+ 5 kg) pour deux séances de plus que le soulevé (+ 12,5 kg)
  describe('la barre qui a le plus progressé', () => {
    const GROS = ['squat_barre', 'developpe_couche_barre', 'developpe_militaire_barre'], ORDRE = GROS.concat('curl_barre');
    // deux nombres de reps, comme en vrai : `gainsDe` compare à reps égales
    const lignes = (l, k) => l.flatMap((x) => [[x[0], x[k], 5], [x[0], x[k] * .9, 8]]);
    const annee = (l, n, plus) => chaqueSemaine('2025-02-06', '2025-06-26', () => lignes(l, 1)).slice(0, n || 10)
      .concat(chaqueSemaine('2026-02-05', '2026-04-16', (k) => lignes(l, 2).concat(k === 3 ? plus || [] : [])));
    const choix = (s, plus) => Bilans.bilanDeLaPeriode(Object.assign({ periode: ANNEE, aujourdhui: '2026-12-31', seances: s, pesees: [], paris: [], ordre: ORDRE, grosMouvements: GROS,
      exercices: CATALOGUE.concat([Object.assign({}, INDEX.squat_barre, { slug: 'curl_barre', nom: 'Curl à la barre' })]) }, plus)).charge;
    const TROIS = [['squat_barre', 140, 145], ['developpe_couche_barre', 100, 110], ['developpe_militaire_barre', 60, 62.5], ['curl_barre', 20, 30]];
    test('en part de la charge d’avant, pas la plus travaillée ; un curl, qui part de peu, ne passe pas devant', () => {
      expect(choix(annee(TROIS))).toMatchObject({ slug: 'developpe_couche_barre', kg: 110, avant: 100 });
    });
    test('une priorité qui a monté passe devant ; une priorité qui n’a pas monté laisse la place', () => {
      expect(choix(annee(TROIS), { priorites: ['developpe_militaire_barre'] }).slug).toBe('developpe_militaire_barre');
      expect(choix(annee([['squat_barre', 140, 140]].concat(TROIS.slice(1))), { priorites: ['squat_barre'] }).slug).toBe('developpe_couche_barre');
    });
    test('le premier essai lourd d’un jour n’est pas un progrès ; un seul nombre de reps en commun ne se compare pas', () => {
      const dixReps = (n, plus) => chaqueSemaine('2025-02-06', '2025-06-26', () => lignes([['squat_barre', 190, 205]], 1).concat([['developpe_militaire_barre', 50, 10]]))
        .concat(chaqueSemaine('2026-02-05', '2026-04-16', (k) => lignes([['squat_barre', 190, 205]], 2).concat([k === 3 ? plus : ['developpe_militaire_barre', 50, 10]])));
      expect(choix(dixReps(10, ['developpe_militaire_barre', 65, 1]))).toMatchObject({ slug: 'squat_barre', kg: 205 });
      expect(choix(dixReps(10, ['developpe_militaire_barre', 500, 10])).slug).toBe('squat_barre');
    });
    test('le gain classé est celui que l’écran montre : + 20 kg au squat devant + 2,5 kg au couché, même si le couché a plus avancé à 8 reps', () => {
      const s = chaqueSemaine('2025-02-06', '2025-06-26', () => [['squat_barre', 190, 1], ['squat_barre', 160, 5], ['squat_barre', 130, 8], ['developpe_couche_barre', 140, 1], ['developpe_couche_barre', 100, 5], ['developpe_couche_barre', 90, 8]])
        .concat(chaqueSemaine('2026-02-05', '2026-04-16', () => [['squat_barre', 210, 1], ['squat_barre', 178, 5], ['squat_barre', 142, 8], ['developpe_couche_barre', 142.5, 1], ['developpe_couche_barre', 118, 5], ['developpe_couche_barre', 107, 8]]));
      expect(choix(s)).toMatchObject({ slug: 'squat_barre', kg: 210, avant: 190 });
    });
    test('à peine essayée avant l’année : son gain ne se compare pas ; sans aucune barre à comparer, l’ordre de la période', () => {
      expect(choix(annee([['squat_barre', 140, 145]]).concat(annee([['developpe_couche_barre', 40, 80]], 2))).slug).toBe('squat_barre');
      expect(choix(annee([['developpe_couche_barre', 40, 80]], 2)).slug).toBe('developpe_couche_barre');
    });
  });
  test('un exercice commencé cette année (rien avant) : aucun constat, pas d’écran', () => {
    expect(bilan(dix('squat_barre', 120, 5), ['squat_barre']).charge).toBeNull();
  });
  test('rien qui progresse : pas d’écran ; l’année seulement (jamais le mois)', () => {
    const s = [avant('squat_barre', 150, 5, '2025-05-02')].concat(dix('squat_barre', 120, 5));
    expect(bilan(s, ['squat_barre']).charge).toBeNull();
    const m = Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDuMois('2026-03'), aujourdhui: '2026-03-31', seances:
      [avant('squat_barre', 100, 5, '2025-05-02')].concat(dix('squat_barre', 120, 5)), exercices: CATALOGUE, pesees: [], paris: [], ordre: ['squat_barre'] });
    expect(m.charge).toBeNull();
  });
});
