/** @jest-environment node */
//
// UNE SEULE MÉDAILLE, PLUSIEURS TYPES DE RECORDS (specs/deltas/2026-12-23-une-seule-medaille.md).
//
// `recordsBattus` rend `{ records, mieux, types }` : la médaille, ce qui se dit d'une phrase sans médaille, et les types nommés ;
// la règle vaut sur TOUT l'historique (12/12/2026) ; `DATE_BASCULE_DU_JEU` ne sert qu'aux points du jeu. Chaque cas ci-dessous est DISCRIMINANT :
// sa fixture déclenche le chemin visé (le cas voisin, sans la condition, donne autre chose).

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
require('../../v2/js/semaine.js');
const Jeu = require('../../v2/js/jeu.js');
require('../../v2/js/bilan.js');
require('../../v2/js/palier.js');
require('../../v2/js/seance.js');

const J = (d) => d + 'T10:00:00.000Z';
const APRES = '2026-12-20', AVANT_LA_BASCULE = '2026-12-01';
let n = 0;
const S = (kg, reps, extra) => Object.assign({ id: 'x' + (++n), exercise_slug: 'sq', type_serie: 'travail', charge_kg: kg, reps }, extra || {});
const seanceDe = (jour, series) => ({ debut: J(jour), series });
const battus = (histo, jour, series, i, options) => Modele.recordsBattus(histo, seanceDe(jour, series), i === undefined ? series.length - 1 : i, options || {});
const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const types = (r) => r.records.map((x) => x.type);
const noms = (r) => r.types.map((t) => t.cle);
const RIEN = { records: [], mieux: [], types: [] };
const SQUAT = { equipement: 'barre', exo: { slug: 'sq', mesure: 'charge_reps', charge: 'externe', equipement: 'barre' } };
const phrase = (r, nom) => Modele.phraseDeRecord(r.records, nom || 'squat', J(APRES), null, r.types).map((x) => (x === null ? null : nb(x)));

// L'historique qui pose les lignes : 105 × 1 (la plus lourde), 95 × 10 (ligne des 10 reps), 100 × 8 (ligne des 8 reps). 100 kg est un poids déjà fait.
const HISTO = [seanceDe('2026-11-02', [S(105, 1)]), seanceDe('2026-11-09', [S(95, 10)]), seanceDe('2026-11-16', [S(100, 8)])];

describe('les types nommés, un cas chacun', () => {
  test('la bascule du jeu ne sert qu\'aux points ; plus aucun niveau', () => {
    expect(Modele.DATE_BASCULE_DU_JEU).toBe('2026-12-11');
    expect(Modele.avantLaBasculeDuJeu('2026-12-10T23:00:00Z')).toBe(true);
    expect(Modele.avantLaBasculeDuJeu('2026-12-11T00:00:00Z')).toBe(false);
    expect(Modele.avantLaBasculeDuJeu(null)).toBe(true);
    expect([Modele.niveauDesRecords, Modele.NIVEAUX_DES_MEDAILLES, Modele.GAIN_ARGENT]).toEqual([undefined, undefined, undefined]);
  });
  test('la charge la plus lourde, tout nombre de reps ; à la barre, le cap rond se dit', () => {
    const r = battus(HISTO, APRES, [S(107, 1)], 0, SQUAT);
    expect(noms(r)).toEqual(['lourde']);
    expect(phrase(r)).toEqual(['Ta charge la plus lourde : 107 kg × 1.', 'Avant : 105 kg, le 2 nov.']);
    const cap = battus(HISTO, APRES, [S(110, 1)], 0, SQUAT);
    expect(types(cap)).toEqual(['charge_a_reps', 'charge_max', 'cap']);
    expect(phrase(cap)[0]).toBe('Premier 110 kg au squat.');
  });
  test('plus de reps à la charge la plus lourde ; à une charge plus légère, pas ce type', () => {
    const r = battus(HISTO, APRES, [S(105, 2)], 0, SQUAT);
    expect(noms(r)).toEqual(['reps']);
    expect(phrase(r)).toEqual(['Une rep de plus à ta charge la plus lourde, 105 kg : 2.', 'Avant : 1 rep, le 2 nov.']);
    expect(noms(battus(HISTO, APRES, [S(100, 9)], 0, SQUAT))).not.toContain('reps');
  });
  test('la force estimée : 3 à 10 reps, au-dessus de toute estimation et de toute charge faite à 1 ou 2 reps, toute la vie', () => {
    const h = [seanceDe('2020-11-02', [S(100, 10)]), seanceDe('2026-11-09', [S(120, 1)])];   // ≈ 133 en 2020
    const r = battus(h, APRES, [S(116, 5)], 0, SQUAT);                                        // ≈ 135
    expect(noms(r)).toEqual(['force']);
    expect(phrase(r)).toEqual(['Ta plus haute force estimée : ≈ 135 kg, avec 116 kg × 5.', 'Avant : ≈ 133 kg, le 2 nov. 2020.']);
    expect(battus(h, APRES, [S(114, 5)], 0, SQUAT).types).toEqual([]);                        // = 133 : rien
    // un 120 × 1 seul ne se compare pas : aucune série de 3 à 10 reps avant
    expect(noms(battus([seanceDe('2026-11-09', [S(120, 1)])], APRES, [S(110, 5)], 0, SQUAT))).not.toContain('force');
    // une charge faite à 1 rep compte comme base : 140 × 1 est au-dessus de 135
    expect(battus(h.concat(seanceDe('2026-11-10', [S(140, 1)])), APRES, [S(116, 5)], 0, SQUAT).types).toEqual([]);
    // sans exercice à max (lest, aide, corps), jamais ; à 12 reps non plus
    expect(noms(battus(h, APRES, [S(116, 5)], 0, { exo: { mesure: 'charge_reps', charge: 'ajoutee' } }))).not.toContain('force');
    expect(noms(battus(h, APRES, [S(100, 12)], 0, SQUAT))).toEqual(['serie']);
  });
  test('la meilleure série : poids × reps, dite avec son total', () => {
    const h = [seanceDe('2026-11-02', [S(56, 10)])];
    const r = battus(h, APRES, [S(48, 12)], 0, SQUAT);
    expect(noms(r)).toEqual(['serie']);
    expect(phrase(r)).toEqual(['Ta meilleure série : 48 kg × 12, soit 576 kg.', 'Avant : 56 kg × 10, soit 560 kg, le 2 nov.']);
    const juste = battus([seanceDe('2026-11-02', [S(48, 12)])], APRES, [S(57.6, 10)], 0, {});   // égalité : pas ce type
    expect(noms(juste)).toEqual(['lourde']);
  });
  test('la garde : une série trop facile (moins de 80 % de la meilleure) n\'est pas une médaille, une phrase', () => {
    const h = [seanceDe('2026-11-02', [S(50, 10)])];                          // vaut 66,7 ; 80 % = 53,3
    const r = battus(h, APRES, [S(34.3, 15)], 0, SQUAT);                      // 514,5 kg de total, mais vaut 51,5
    expect(r.records).toEqual([]);
    expect(r.mieux.length).toBe(1);
    expect(noms(battus(h, APRES, [S(36, 15)], 0, SQUAT))).toEqual(['serie']); // vaut 54 : témoin
  });
  test('au-delà de 20 reps, les reps comptent 20', () => {
    const h = [seanceDe('2026-11-02', [S(30, 20)])];
    expect(battus(h, APRES, [S(29, 40)], 0, {}).types).toEqual([]);
    expect(Modele.PLAFOND_REPS_MEDAILLE).toBe(20);
  });
  test('le plafond de 20 compare, il ne s’écrit pas : 30 kg × 25 garde ses 25 reps dans la ligne', () => {
    const h = [seanceDe('2026-11-02', [S(40, 12)])];
    expect(battus(h, APRES, [S(30, 25)], 0, SQUAT).records[0]).toMatchObject({ type: 'charge_a_reps', valeur: 30, reps: 25 });
    // Comparé à 20 : 22 reps déjà faites à 32 kg battent 30 × 25 (sinon « 25 reps » n'aurait aucun rival).
    expect(battus([seanceDe('2026-11-02', [S(32, 22)])], APRES, [S(30, 25)], 0, SQUAT).records).toEqual([]);
  });
  test('le lest se compare au même poids de corps ; sans pesée ou avec une aide, pas de meilleure série', () => {
    const L = { equipement: 'aucun', corps: true, exo: { mesure: 'charge_reps', charge: 'ajoutee', coef_pdc: 1, equipement: 'aucun' } };
    const h = [seanceDe('2026-11-02', [S(20, 5)])];
    const r = battus(h, APRES, [S(15, 10)], 0, Object.assign({ poids: 80 }, L));
    expect(noms(r)).toEqual(['serie']);
    expect(phrase(r, 'tractions')[0]).toBe('Ta meilleure série : 15 kg × 10, soit 950 kg, ton corps compris.');
    expect(battus(h, APRES, [S(15, 10)], 0, Object.assign({ poids: null }, L)).types).toEqual([]);
    const A = { equipement: 'machine', exo: { mesure: 'charge_reps', charge: 'assistance', coef_pdc: 1, equipement: 'machine' }, poids: 80 };
    expect(battus([seanceDe('2026-11-02', [S(-20, 5)])], APRES, [S(-25, 12)], 0, A).types).toEqual([]);
    expect(noms(battus([seanceDe('2026-11-02', [S(-20, 5)])], APRES, [S(-15, 3)], 0, A))).toEqual(['aide']);
  });
  test('une rep de plus à une charge ordinaire, sans rien battre d\'autre : une phrase, pas de médaille', () => {
    const h = HISTO.concat(seanceDe('2026-11-20', [S(90, 14)]));
    const r = battus(h, APRES, [S(100, 9)], 0, SQUAT);   // 95 × 10 estime plus haut, 90 × 14 totalise plus
    const m = battus(h.concat(seanceDe('2026-11-21', [S(103, 8)])), APRES, [S(100, 9)], 0, SQUAT);
    expect(r.records.length + r.mieux.length).toBeGreaterThan(0);
    expect(m.records).toEqual([]);
    expect(m.types).toEqual([]);
    expect(nb(Modele.phraseDeRecord(m.mieux, 'squat', J(APRES))[0])).toBe('Une rep de plus à 100 kg : 9.');
  });
  test('une ligne DÉDUITE du tableau ne dit rien : 100 × 5 quand 100 × 8 a été fait', () => {
    expect(battus(HISTO, APRES, [S(100, 5)], 0, SQUAT)).toEqual(RIEN);
    expect(battus(HISTO, APRES, [S(100, 8)], 0, SQUAT)).toEqual(RIEN);
    expect(battus(HISTO, APRES, [S(90, 10)], 0, SQUAT)).toEqual(RIEN);
  });
});

describe('UNE médaille par exercice et par séance, qui nomme tous ses types', () => {
  const h = [seanceDe('2026-11-02', [S(90, 10), S(100, 1)])];   // ≈ 120 ; 900 kg
  test('DISCRIMINANT — 92 × 10 et 88 × 12 le même jour : une médaille, sur la plus lourde, les deux types, chacun avec sa série', () => {
    const series = [S(92, 10), S(80, 12)];
    const un = battus(h, APRES, series, 0, SQUAT), deux = battus(h, APRES, series, 1, SQUAT);
    expect(deux).toEqual(RIEN);
    expect(noms(un)).toEqual(['force', 'serie']);
    expect(un.types.map((t) => t.charge + '×' + t.reps)).toEqual(['92×10', '80×12']);
    expect(phrase(un)[0]).toBe('Ta plus haute force estimée : ≈ 123 kg, avec 92 kg × 10. Ta meilleure série : 80 kg × 12, soit 960 kg.');
    expect(Modele.nomsDesTypes(un.types)).toBe('Force estimée · Meilleure série');
  });
  test('le même type battu deux fois : la dernière série, qui a battu l\'autre', () => {
    const r = battus(h, APRES, [S(101, 1), S(102, 1)], 1, SQUAT);
    expect(r.types).toHaveLength(1);
    expect(r.types[0]).toMatchObject({ cle: 'lourde', charge: 102 });
    expect(battus(h, APRES, [S(101, 1), S(102, 1)], 0, SQUAT)).toEqual(RIEN);
  });
  test('l\'exercice a sa médaille : sa phrase sans médaille se tait ; un autre exercice ne retire rien', () => {
    const seule = battus([seanceDe('2026-11-02', [S(50, 10), S(30, 5)])], APRES, [S(30, 11)], 0, SQUAT);
    expect(seule.mieux.length).toBe(1);
    expect(battus([seanceDe('2026-11-02', [S(50, 10), S(30, 5)])], APRES, [S(30, 11), S(60, 3)], 0, SQUAT)).toEqual(RIEN);
    const autre = S(110, 1, { exercise_slug: 'dc' });
    expect(noms(battus(h, APRES, [S(102, 1), autre], 0, SQUAT))).toEqual(['lourde']);
  });
});

describe('les garde-fous', () => {
  test('première séance de l’exercice : aucune médaille (rien à battre), même un énorme poids', () => {
    expect(battus([], APRES, [S(100, 5)])).toEqual(RIEN);
    expect(battus([], APRES, [S(300, 20)])).toEqual(RIEN);
  });
  test('toute la vie, quel que soit le matériel : 30 kg d’il y a 14 mois se bat encore, 28 kg ne bat rien', () => {
    const vieux = [seanceDe('2025-10-01', [S(30, 10)])];
    ['haltere', 'machine', 'barre'].forEach((equipement) => {
      expect(noms(battus(vieux, APRES, [S(32, 10)], 0, { equipement }))).toContain('lourde');
      expect(battus(vieux, APRES, [S(28, 10)], 0, { equipement })).toEqual(RIEN);
    });
  });
  test('poids du corps (charge vide) : le plus de reps est une médaille, une rep de moins rien', () => {
    const histo = [seanceDe('2026-11-02', [S(null, 8)])];
    const r = battus(histo, APRES, [S(null, 9)], 0, { corps: true });
    expect(r.records[0]).toMatchObject({ type: 'reps_a_charge', charge: 0, valeur: 9 });
    expect(noms(r)).toEqual(['corps']);
    expect(phrase(r, 'tractions')[0]).toBe('Record au poids du corps : 9 reps.');
    expect(battus(histo, APRES, [S(null, 7)], 0, { corps: true })).toEqual(RIEN);
  });
  test('élastique par nom : aucune médaille — même fixture en kg, qui, elle, fait un record', () => {
    const veille = [seanceDe('2026-12-18', [S(-35, 10)])];
    expect(battus(veille, APRES, [S(-35, 12)], 0).records.length).toBeGreaterThan(0);
    expect(battus(veille, APRES, [S(-35, 12, { elastique: 'Noir' })], 0)).toEqual(RIEN);
  });
  test('une ligne déduite du plan (hors_calcul) ou une série de mobilité ne fait rien', () => {
    expect(battus(HISTO, APRES, [S(110, 3)], 0, { sansRecord: true })).toEqual(RIEN);
    expect(battus(HISTO, APRES, [S(110, 3, { hors_calcul: true })], 0)).toEqual(RIEN);
  });
  test('le journal d\'un ami : ses lignes disent leur type, jamais plus qu\'elles n\'en savent', () => {
    const dit = (l) => Modele.nomsDesTypes(Modele.typesDesLignes(l));
    expect(dit([{ type: 'charge_a_reps', valeur: 100 }, { type: 'charge_max', valeur: 100 }, { type: 'cap', valeur: 100 }])).toBe('Charge la plus lourde');
    expect(dit([{ type: 'charge_a_reps', valeur: 80 }])).toBe('Nouveau poids');
    expect(dit([{ type: 'reps_a_charge', charge: 80 }])).toBe('Plus de reps à ce poids');
    expect(dit([{ type: 'reps_a_charge', charge: 0 }])).toBe('Reps au poids du corps');
    expect(dit([{ type: 'duree_s' }, { type: 'distance_m' }])).toBe('Temps · Distance');
  });
});

describe('« Avant » est une séance d’avant, jamais une autre série du jour (contradicteur, 23/12/2026)', () => {
  const H = [seanceDe('2026-11-02', [S(105, 3)])];
  test('DISCRIMINANT — 110 × 3 puis 110 × 4 : la médaille garde sa charge la plus lourde, au journal aussi', () => {
    const r = battus(H, APRES, [S(110, 3), S(110, 4)], 1, SQUAT);
    expect(types(r)).toEqual(['charge_a_reps', 'charge_max', 'cap']);
    expect(noms(r)).toContain('lourde');
    expect(phrase(r)[0]).toMatch(/^Premier 110 kg au squat\./);
    expect(phrase(r)[1]).toBe('Avant : 105 kg, le 2 nov.');
    expect(battus(H, APRES, [S(110, 3), S(110, 4)], 0, SQUAT)).toEqual(RIEN);
  });
  test('la meilleure force estimée du jour se compare à novembre, pas à la série d’à côté', () => {
    const r = battus([seanceDe('2026-11-02', [S(90, 8)])], APRES, [S(100, 8), S(97.5, 10)], 0, SQUAT);
    expect(r.types.filter((t) => t.cle === 'force')[0]).toMatchObject({ charge: 97.5, reps: 10, ancien_le: J('2026-11-02') });
  });
  test('la force estimée monte au kilo affiché, sinon rien : 100 × 5 (≈ 117) puis 97,5 × 6 (117)', () => {
    expect(noms(battus([seanceDe('2026-11-02', [S(100, 5)])], APRES, [S(97.5, 6)], 0, SQUAT))).not.toContain('force');
  });
  test('au-delà de 20 reps, aucun produit affiché : 30 × 25 ne se dit pas « soit 600 kg »', () => {
    const r = battus([seanceDe('2026-11-02', [S(40, 12)])], APRES, [S(30, 25)], 0, SQUAT);
    expect(noms(r)).toEqual(['serie']);
    expect(phrase(r)[0]).toBe('Ta meilleure série : 30 kg × 25.');
  });
  test('sans lest après du lest : 20 tractions sont un record au poids du corps', () => {
    const r = battus([seanceDe('2026-11-02', [S(10, 5)])], APRES, [S(null, 20)], 0, { corps: true });
    expect(noms(r)).toEqual(['corps']);
    expect(types(r)).toEqual(['reps_a_charge']);
  });
  test('une charge portée plus lourde que toutes est la charge la plus lourde, pas une distance', () => {
    const P = (kg, m) => S(kg, null, { distance_m: m });
    const r = battus([seanceDe('2026-11-02', [P(64, 60)])], APRES, [P(70, 20)], 0, { exo: { slug: 'sq', mesure: 'charge_distance' } });
    expect(noms(r)).toEqual(['lourde']);
    expect(phrase(r, 'marche du fermier')[0]).toBe('Ta charge la plus lourde : 70 kg, 20 m.');
  });
});

describe('le passé : la règle validée se lit sur TOUT l\'historique (12/12/2026), sans DELETE', () => {
  const histo = [seanceDe('2026-11-02', [S(100, 5)])];
  test('DISCRIMINANT — une séance de novembre avec 3 séries 80 × 8 (nouveau poids) : UNE médaille, aucun volume', () => {
    const h = [seanceDe('2026-10-20', [S(100, 5)])];
    const trois = [S(80, 8), S(80, 8), S(80, 8)];
    const r = [0, 1, 2].map((i) => battus(h, AVANT_LA_BASCULE, trois, i).records);
    expect(r.filter((x) => x.length > 0).length).toBe(1);
    expect(r.reduce((t, x) => t.concat(types({ records: x })), [])).not.toContain('volume_seance');
  });
  test('DISCRIMINANT — la même série 100 × 5 × 3 en novembre : aucun volume_seance (l\'ancienne règle en comptait un)', () => {
    const serie = [S(100, 5), S(100, 5), S(100, 5)];
    [AVANT_LA_BASCULE, '2026-11-20', APRES].forEach((jour) => {
      expect(types(battus(histo, jour, serie, 1))).not.toContain('volume_seance');
    });
  });
  test('DISCRIMINANT — deux séances de suite à 80 × 8 : la 2e ne donne rien (une égalité ne donne rien), en novembre comme après', () => {
    const h = [seanceDe('2026-10-20', [S(100, 5)]), seanceDe('2026-11-03', [S(80, 8)])];
    expect(battus(h, '2026-11-10', [S(80, 8)], 0).records).toEqual([]);
    expect(battus(h, APRES, [S(80, 8)], 0).records).toEqual([]);
  });
  test('avant la date de bascule du jeu, un record à tous les N reps lit la table N = 1 à 20 (charge_a_reps à min(reps, 20))', () => {
    const h = [seanceDe('2026-11-02', [S(95, 6)]), seanceDe('2026-11-09', [S(105, 1)])];
    expect(battus(h, AVANT_LA_BASCULE, [S(100, 6)], 0).records[0]).toMatchObject({ type: 'charge_a_reps', reps: 6 });
  });
  test('la phrase d\'un record calculé en novembre dit les mots de la règle ; une ligne de journal d\'avant garde l\'ancienne phrase', () => {
    const calc = battus(HISTO, AVANT_LA_BASCULE, [S(100, 9)], 0).records;
    expect(nb(Modele.phraseDeRecord(calc, 'squat', J(AVANT_LA_BASCULE))[0])).toMatch(/Une rep de plus à 100/);
    const ligneDAvant = [{ type: 'reps_a_charge', charge: 100, valeur: 9, ancien: 8, battu_le: J(AVANT_LA_BASCULE) }];
    expect(nb(Modele.phraseDeRecord(ligneDAvant, 'squat', null)[0])).toMatch(/^Record à/);
  });
});

describe('le jeu : XP une médaille 30, l’acquis gardé (la date ne sert plus qu’ici)', () => {
  const ligne = (id, type, jour, extra) => Object.assign({ set_id: id, session_id: 's', exercise_slug: 'sq', type, valeur: 1, battu_le: J(jour) }, extra || {});
  const xp = (journal) => Jeu.etatDuJeu({ aujourdhui: '2026-12-30', seances: [], series: [], catalogue: {}, journal, maximums: [], exercicesFaits: 0 }).xp.records;
  test('après la bascule : 30 pour toute médaille ; une série médaillée compte une fois', () => {
    expect(xp([ligne('a', 'charge_max', APRES)])).toBe(30);
    expect(xp([ligne('a', 'charge_a_reps', APRES, { reps: 10 })])).toBe(30);
    expect(xp([ligne('a', 'reps_a_charge', APRES, { charge: 100, valeur: 9, ancien: 8 })])).toBe(30);
    expect(xp([ligne('a', 'reps_a_charge', APRES, { charge: 100, valeur: 11, ancien: 8 })])).toBe(30);
    expect(xp([ligne('a', 'charge_a_reps', APRES), ligne('a', 'charge_max', APRES)])).toBe(30);
  });
  test('DISCRIMINANT — le jeu lit le JOURNAL : 20 XP pour une ligne d’avant la bascule, même si la règle en donnerait moins (l’acquis ne baisse pas)', () => {
    expect(xp([ligne('a', 'reps_a_charge', AVANT_LA_BASCULE, { charge: 100 }), ligne('b', 'charge_max', AVANT_LA_BASCULE)])).toBe(40);
  });
});

describe('la lecture unique du journal (faits.recordsDuJournal)', () => {
  const Faits = require('../../v2/js/faits.js');
  const faits = Faits.creer();
  const l = (id, type, jour, extra) => Object.assign({ set_id: id, session_id: 's', exercise_slug: 'sq', type, valeur: 1, battu_le: J(jour) }, extra || {});
  test('un volume_seance écrit à la bascule ou après (vieux client) n’est plus lu ; avant, il reste', () => {
    const journal = [l('a', 'volume_seance', AVANT_LA_BASCULE), l('b', 'volume_seance', APRES), l('c', 'charge_a_reps', APRES),
      l('c', 'charge_max', APRES), l('d', 'reps_a_charge', APRES, { exercise_slug: 'couche', charge: 100, valeur: 9, ancien: 8 })];
    const lues = faits.recordsDuJournal({ journal });
    expect(lues.map((x) => x.set_id + ':' + x.type).sort()).toEqual(['a:volume_seance', 'c:charge_a_reps', 'c:charge_max', 'd:reps_a_charge']);
  });
});

describe('la répartition des médailles et l’ancien record (une seule règle : celle de la médaille)', () => {
  const Faits = require('../../v2/js/faits.js');
  const faits = Faits.creer();
  const Moteur = global.THMoteur;
  // Trois séances de squat : 100 (nov. 2025), 110 (mars 2026), 120 (oct. 2026) — le dernier bat 110.
  const seances = ['2025-11-03', '2026-03-02', '2026-10-12'].map((d, i) => ({ id: 's' + i, debut: J(d), fin: J(d), statut: 'terminee' }));
  const series = [S(100, 5, { id: 'a', session_id: 's0' }), S(110, 5, { id: 'b', session_id: 's1' }), S(120, 5, { id: 'c', session_id: 's2' })];
  const corpus = {
    seances: seances.slice().reverse(), series, exercices: [], journal: [],
    seriesDe: (id) => series.filter((x) => x.session_id === id),
    catalogue: () => ({ sq: { slug: 'sq', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre' } })
  };
  corpus.exercices = [{ slug: 'sq', nom: 'Squat (Barre)', muscles_primaires: ['quadriceps', 'fessiers'], muscles_secondaires: [] }];
  test('2026 : 2 médailles (110, 120 ; le 100 est la première séance), par type, par exercice, par groupe ; un type compté une fois par médaille', () => {
    const m = faits.repartitionDesMedailles(corpus, '2026-01-01', '2026-12-31');
    expect(m).toEqual({ total: 2,
      types: [{ cle: 'force', libelle: 'Force estimée', n: 2 }, { cle: 'lourde', libelle: 'Charge la plus lourde', n: 2 }, { cle: 'serie', libelle: 'Meilleure série', n: 2 }],
      exercices: [{ cle: 'sq', libelle: 'Squat', n: 2 }],
      groupes: [{ cle: 'fessiers_ischios', libelle: 'Fessiers et ischios', n: 1 }, { cle: 'quadriceps', libelle: 'Quadriceps', n: 1 }] });
    expect(faits.repartitionDesMedailles(corpus, '2026-01-01', '2026-03-31').total).toBe(1);
    expect(faits.repartitionDesMedailles(corpus, '2024-01-01', '2024-12-31')).toEqual({ total: 0, types: [], exercices: [], groupes: [] });
  });
  test('l’ancien record : le fait, sans bravo', () => {
    const ao = faits.ancienRecordDeLExercice(corpus, 'sq');
    expect(ao).toMatchObject({ ancien: 110, valeur: 120 });
    expect(nb(Modele.phraseDeLAncienRecord(ao, J('2026-12-20')))).toBe('Ancien record : 110 kg, battu par 120 kg le 12 oct.');
    expect(Modele.phraseDeLAncienRecord(null, J('2026-12-20'))).toBe(null);
  });
});

describe('un NOMBRE de médailles se lit par la règle, jamais au journal (12/12/2026)', () => {
  const Faits = require('../../v2/js/faits.js');
  const faits = Faits.creer();
  const seances = [{ id: 's0', debut: J('2026-11-02'), fin: J('2026-11-02'), statut: 'terminee' }, { id: 's1', debut: J('2026-11-09'), fin: J('2026-11-09'), statut: 'terminee' }];
  const series = [S(100, 5, { id: 'a', session_id: 's0' }), S(80, 8, { id: 'b1', session_id: 's1' }), S(80, 8, { id: 'b2', session_id: 's1' }), S(80, 8, { id: 'b3', session_id: 's1' })];
  // Le journal d'AVANT (ancienne règle) : une ligne par série, plus un volume de séance — il reste en base, intact.
  const jl = (id, type, extra) => Object.assign({ set_id: id, session_id: 's1', exercise_slug: 'sq', type, valeur: 1, battu_le: J('2026-11-09') }, extra || {});
  const journal = [jl('b1', 'charge_a_reps', { reps: 8 }), jl('b2', 'charge_a_reps', { reps: 8 }), jl('b3', 'charge_a_reps', { reps: 8 }), jl('b3', 'volume_seance')];
  const corpus = () => ({
    seances: seances.slice().reverse(), series, exercices: [], journal,
    seriesDe: (id) => series.filter((x) => x.session_id === id),
    catalogue: () => ({ sq: { slug: 'sq', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre' } })
  });
  test('DISCRIMINANT — le journal d\'avant porte 3 séries médaillées ; la règle n\'en lit qu\'une (récap du détail, fil de ses séances, guilde)', () => {
    const c = corpus();
    expect(faits.recordsDuJournal(c, { seance: 's1' }).map((x) => x.set_id).filter((v, i, a) => a.indexOf(v) === i).length).toBe(3);
    const d = faits.detailDeLaSeance(c, seances[1], series.slice(1));
    expect(d.records).toBe(1);
    expect(Object.keys(d.seriesRecord)).toEqual(['b1']);
    expect(faits.nomsDesRecordsDuJournal(c, 's1').length).toBe(1);
    expect(faits.recordsSansDepasser(c, [], '2026-11-01', '2026-11-30').length).toBe(1);
  });
  test('le journal n\'est pas touché : toujours ses 4 lignes', () => {
    const c = corpus();
    faits.detailDeLaSeance(c, seances[1], series.slice(1));
    expect(c.journal.length).toBe(4);
  });
});

describe('égalité de médaille sans charge ni reps : le meilleur intervalle la porte', () => {
  const D = (slug, duree, dist) => ({ id: 'd' + (++n), exercise_slug: slug, type_serie: 'travail', duree_s: duree, distance_m: dist });
  const histo = [seanceDe('2026-11-02', [D('gainage', 60)])];
  test('gainage : deux tenues battent le record, la plus longue (la 2e) porte la médaille', () => {
    const series = [D('gainage', 70), D('gainage', 90)];
    const se = seanceDe('2026-11-09', series);
    expect(Modele.recordsBattus(histo, se, 0, {}).records).toEqual([]);
    expect(types(Modele.recordsBattus(histo, se, 1, {}))).toEqual(['duree_s']);
  });
  test('la 1re plus longue garde la médaille (témoin : l\'ordre ne décide pas)', () => {
    const se = seanceDe('2026-11-09', [D('gainage', 90), D('gainage', 70)]);
    expect(types(Modele.recordsBattus(histo, se, 0, {}))).toEqual(['duree_s']);
    expect(Modele.recordsBattus(histo, se, 1, {}).records).toEqual([]);
  });
  test('MOD-3 : deux exploits de sortes différentes ont un ordre (une distance jamais faite passe avant une allure), jamais deux médailles ni aucune', () => {
    const h = [seanceDe('2026-11-02', [D('rameur', 600, 2000)])];
    const se = seanceDe('2026-11-09', [D('rameur', 70, 500), D('rameur', 900, 3000)]);
    expect(Modele.recordsBattus(h, se, 0, {}).records).toEqual([]);
    expect(types(Modele.recordsBattus(h, se, 1, {}))).toEqual(['duree_s', 'distance_m']);
  });
  test('rameur : à durée égale, la plus longue distance gagne', () => {
    const h = [seanceDe('2026-11-02', [D('rameur', 300, 1000)])];
    const se = seanceDe('2026-11-09', [D('rameur', 400, 1200), D('rameur', 400, 1400)]);
    expect(Modele.recordsBattus(h, se, 0, {}).records).toEqual([]);
    expect(types(Modele.recordsBattus(h, se, 1, {})).length).toBeGreaterThan(0);
  });
});
