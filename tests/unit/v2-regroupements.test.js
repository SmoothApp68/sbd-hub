/** @jest-environment node */
//
// CHOISIR UN EXERCICE (11/12/2026, ECRAN-SAISIE §7 quindecies.12) — LE REGROUPEMENT d'un exercice : la recherche
// montre « Développé Couché », puis sa variante et son matériel au toucher.
//
//   1. Le catalogue du 11/12/2026 (instantané sans donnée personnelle : slug, nom, matériel, mouvement, échelle) donne
//      EXACTEMENT la table relue à la main (`fiches-attendues-2026-12-11.json`, 119 regroupements de 2 exercices ou plus).
//   2. La règle, une condition à la fois (tête du nom, même mouvement ou même échelle, jamais un nom inventé).
//   3. Chaque exception relue vise un exercice du catalogue, et change vraiment quelque chose.
//   4. La variante dans le regroupement, le matériel du nom, l'ordre de la fiche (l'échelle de la planche).

const Modele = require('../../v2/js/modele.js');
const CATALOGUE = require('./fixtures/catalogue-fiches-2026-12-11.json');
const ATTENDU = require('./fixtures/fiches-attendues-2026-12-11.json');

const index = Modele.indexerExercices(CATALOGUE);

describe('le catalogue du 11/12/2026 donne la table relue', () => {
  test('855 exercices → 331 lignes ; les 119 regroupements de 2 et plus sont ceux de la table', () => {
    const groupes = {};
    CATALOGUE.forEach((e) => { const g = Modele.regroupementDe(index, e.slug); (groupes[g] = groupes[g] || []).push(e.nom); });
    expect(Object.keys(groupes).length).toBe(331);
    const multi = {};
    Object.keys(groupes).filter((g) => groupes[g].length > 1).forEach((g) => { multi[g] = groupes[g].slice().sort(); });
    const attendu = {};
    Object.keys(ATTENDU).forEach((g) => { attendu[g] = ATTENDU[g].slice().sort(); });
    expect(multi).toEqual(attendu);
  });

  test('les cas qui ont fait changer la règle (contradicteurs)', () => {
    const de = (slug) => Modele.regroupementDe(index, slug);
    expect(de('developpe_couche_barre')).toBe('Développé Couché');
    expect(de('spoto_bench')).toBe('Développé Couché');
    expect(de('chest_press_machine')).toBe('Chest Press');                 // même mouvement, autre nom : à part
    expect(de('pompes')).toBe('Pompes');                                     // jamais sous le développé couché
    expect(de('split_squat_bulgare_poids_du_corps')).toBe('Squat Bulgare');  // pas dans « Squat »
    expect(de('pompes_pic')).toBe('Pompes Pike');                            // le doublon réuni
    expect(de('dips_triceps')).toBe('Dips');
    expect(de('dips_banc')).toBe('Dips');
    expect(de('rowing_inverse')).toBe('Rowing Inversé');
    expect(de('rowing_anneaux')).toBe('Rowing Inversé');
    expect(de('planche_groupee_street')).toBe('Planche');
    expect(de('planche')).toBe('Gainage');                                   // « Gainage » au catalogue
  });
});

describe('la règle', () => {
  const ix = (l) => Modele.indexerExercices(l);
  test('la tête du nom, puis le plus court début qui est une tête ET partage le mouvement', () => {
    const i = ix([
      { slug: 'a', nom: 'Rame (Barre)', mouvement: 'r' },
      { slug: 'b', nom: 'Rame Penchée (Haltère)', mouvement: 'r' },
      { slug: 'c', nom: 'Rame Penchée Supination (Barre)', mouvement: 'r' },
      { slug: 'd', nom: 'Rame Debout (Barre)', mouvement: 'autre' }
    ]);
    expect(['a', 'b', 'c'].map((s) => Modele.regroupementDe(i, s))).toEqual(['Rame', 'Rame', 'Rame']);
    expect(Modele.regroupementDe(i, 'd')).toBe('Rame Debout');               // autre mouvement : à part
  });
  test('la même échelle rapproche aussi ; sans mouvement ni échelle, l’exercice garde sa tête', () => {
    const i = ix([
      { slug: 'f1', nom: 'Levier', echelle: 'lev', echelle_rang: 3 },
      { slug: 'f2', nom: 'Levier Groupé', echelle: 'lev', echelle_rang: 1 },
      { slug: 'f3', nom: 'Levier Raises' }
    ]);
    expect(Modele.regroupementDe(i, 'f2')).toBe('Levier');
    expect(Modele.regroupementDe(i, 'f3')).toBe('Levier Raises');
    expect(Modele.membresRanges(i, 'Levier')).toEqual(['f2', 'f1']);       // la marche 1 d'abord
  });
  test('un début de nom qui n’est la tête d’aucun exercice ne crée jamais de regroupement', () => {
    const i = ix([{ slug: 'x', nom: 'Curl Biceps Alterné (Haltère)', mouvement: 'curl' }]);
    expect(Modele.regroupementDe(i, 'x')).toBe('Curl Biceps Alterné');
  });
});

describe('les exceptions relues', () => {
  test('chacune vise un exercice du catalogue', () => {
    expect(Modele.exceptionsOrphelines(index)).toEqual([]);
    expect(Modele.exceptionsOrphelines(Modele.indexerExercices([]))).toEqual(Object.keys(Modele.REGROUPEMENTS_RELUS).sort());
  });
  test('chacune range l’exercice ailleurs que la règle seule', () => {
    const sansExceptions = CATALOGUE.map((e) => Object.assign({}, e, { slug: 'x_' + e.slug }));
    const i2 = Modele.indexerExercices(sansExceptions);
    const inutiles = Object.keys(Modele.REGROUPEMENTS_RELUS).filter((s) =>
      Modele.regroupementDe(i2, 'x_' + s) === Modele.REGROUPEMENTS_RELUS[s]);
    expect(inutiles).toEqual([]);
  });
});

describe('la fiche', () => {
  test('la variante dans le regroupement et le matériel du nom', () => {
    expect(Modele.varianteDansLeRegroupement('Développé Couché', 'Développé Couché Prise Serrée (Barre)')).toBe('Prise Serrée');
    expect(Modele.varianteDansLeRegroupement('Développé Couché', 'Développé Couché (Barre)')).toBe('');
    expect(Modele.varianteDansLeRegroupement('Planche', 'Grenouille d’Équilibre')).toBe('Grenouille d’Équilibre');
    expect(Modele.materielDuNom('Extension Triceps (Poulie Haute)')).toBe('Poulie Haute');
    expect(Modele.materielDuNom('Pompes Diamant')).toBe(null);
  });
  test('la planche de calisthénie se range de la plus facile à la plus dure', () => {
    const noms = Modele.membresRanges(index, 'Planche').map((s) => index[s].nom);
    expect(noms[noms.length - 1]).toBe('Planche Complète');
    expect(noms.indexOf('Planche Groupée')).toBeLessThan(noms.indexOf('Planche Groupée Avancée'));
  });
  test('sans échelle : la variante de base d’abord', () => {
    const noms = Modele.membresRanges(index, 'Développé Couché').map((s) => index[s].nom);
    expect(noms.slice(0, 4).every((n) => /^Développé Couché \(/.test(n))).toBe(true);
  });
});
