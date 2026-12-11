/** @jest-environment node */
//
// LES MÉDAILLES : OR, ARGENT, BRONZE (MOTEUR §9.23, delta du 11/12/2026).
//
// `recordsBattus` rend `{ records }` ; le niveau se DÉRIVE du type (`niveauDesRecords`, aucune colonne) ; la constante unique
// `DATE_BASCULE_RECORDS` sépare l'ancienne règle (`volume_seance` compté) de la nouvelle. Chaque cas ci-dessous est DISCRIMINANT :
// sa fixture déclenche le chemin visé (le cas voisin, sans la condition, donne autre chose).

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
const Jeu = require('../../v2/js/jeu.js');

const J = (d) => d + 'T10:00:00.000Z';
const APRES = '2026-12-20', AVANT_LA_BASCULE = '2026-12-01';
let n = 0;
const S = (kg, reps, extra) => Object.assign({ id: 'x' + (++n), exercise_slug: 'sq', type_serie: 'travail', charge_kg: kg, reps }, extra || {});
const seanceDe = (jour, series) => ({ debut: J(jour), series });
const battus = (histo, jour, series, i, options) => Modele.recordsBattus(histo, seanceDe(jour, series), i === undefined ? series.length - 1 : i, options || {});
const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const types = (r) => r.records.map((x) => x.type);

// L'historique qui pose les lignes : 105 × 1 (la plus lourde), 95 × 10 (ligne des 10 reps), 100 × 8 (ligne des 8 reps). 100 kg est un poids déjà fait.
const HISTO = [seanceDe('2026-11-02', [S(105, 1)]), seanceDe('2026-11-09', [S(95, 10)]), seanceDe('2026-11-16', [S(100, 8)])];

describe('la constante et la dérivation du niveau', () => {
  test('DATE_BASCULE_RECORDS est unique et dite par le modèle', () => {
    expect(Modele.DATE_BASCULE_RECORDS).toBe('2026-12-11');
    expect(Modele.avantLaBascule('2026-12-10T23:00:00Z')).toBe(true);
    expect(Modele.avantLaBascule('2026-12-11T00:00:00Z')).toBe(false);
    expect(Modele.avantLaBascule(null)).toBe(true);
  });
  test('niveauDesRecords : or, argent, bronze, dérivés des colonnes du journal (type, valeur, ancien, charge)', () => {
    const n2 = Modele.niveauDesRecords;
    expect(n2([{ type: 'charge_max' }])).toBe('or');
    expect(n2([{ type: 'charge_a_reps', reps: 10 }])).toBe('argent');
    expect(n2([{ type: 'charge_a_reps', reps: 5 }, { type: 'charge_max' }])).toBe('or');
    expect(n2([{ type: 'reps_a_charge', charge: 100, valeur: 9, ancien: 8 }])).toBe('bronze');
    expect(n2([{ type: 'reps_a_charge', charge: 100, valeur: 10, ancien: 8 }])).toBe('bronze');
    expect(n2([{ type: 'reps_a_charge', charge: 100, valeur: 11, ancien: 8 }])).toBe('argent');
    expect(n2([{ type: 'reps_a_charge', charge: 0, valeur: 9, ancien: 8 }])).toBe('or');
    expect(n2([{ type: 'duree_s' }])).toBe('or');
    expect(n2([{ type: 'volume_seance' }])).toBe('bronze');
    expect(n2([{ type: 'un_rm_estime' }])).toBe(null);
  });
});

describe('un cas par niveau (après la bascule)', () => {
  test('OR : une charge au-dessus de toutes les séances d’avant, tout nombre de reps — aucun seuil d’historique', () => {
    const r = battus(HISTO, APRES, [S(110, 3)]);
    expect(types(r)).toContain('charge_max');
    expect(r.records.every((x) => x.niveau === 'or')).toBe(true);
    expect(Modele.niveauDesRecords(r.records)).toBe('or');
  });
  test('ARGENT (a) : un poids jamais soulevé (98) qui bat la table à 10 reps (95), sans être l’or (105 est plus lourd)', () => {
    const r = battus(HISTO, APRES, [S(98, 10)]);
    expect(types(r)).toEqual(['charge_a_reps']);
    expect(r.records[0]).toMatchObject({ reps: 10, valeur: 98, ancien: 95, niveau: 'argent' });
    expect(nb(Modele.phraseDeRecord(r.records, 'squat', J(APRES))[0])).toBe('Nouveau poids : 98 kg × 10.');
  });
  test('ARGENT (a) lit toutes les lignes N de 1 à 20 : 6 reps lisent la ligne « 6 reps ou plus » (et non 5), les reps au-delà de 20 comptent 20', () => {
    const histo = [seanceDe('2026-11-02', [S(105, 1)]), seanceDe('2026-11-09', [S(90, 5)]), seanceDe('2026-11-16', [S(80, 6)])];
    expect(battus(histo, APRES, [S(85, 6)]).records[0]).toMatchObject({ type: 'charge_a_reps', reps: 6, ancien: 80 });
    expect(Modele.PLAFOND_REPS_MEDAILLE).toBe(20);
    const hautes = [seanceDe('2026-11-02', [S(105, 1)]), seanceDe('2026-11-09', [S(60, 20)])];
    expect(battus(hautes, APRES, [S(65, 25)]).records[0]).toMatchObject({ type: 'charge_a_reps', reps: 20, ancien: 60 });
  });
  test('un poids jamais soulevé qui ne bat pas la table : rien (90 × 10 contre 95 × 10)', () => {
    expect(battus(HISTO, APRES, [S(90, 10)]).records).toEqual([]);
  });
  test('ARGENT (b) : au moins 3 reps de plus d’un coup sur un poids déjà fait (100 : 8 → 11)', () => {
    const r = battus(HISTO, APRES, [S(100, 11)]);
    expect(types(r)).toEqual(['reps_a_charge']);
    expect(r.records[0]).toMatchObject({ valeur: 11, charge: 100, ancien: 8, niveau: 'argent' });
    expect(nb(Modele.phraseDeRecord(r.records, 'squat', J(APRES))[0])).toBe('+3 reps à 100 kg : 11.');
  });
  test('BRONZE : une rep de plus à un poids déjà fait (100 × 8 → 9)', () => {
    const r = battus(HISTO, APRES, [S(100, 9)]);
    expect(types(r)).toEqual(['reps_a_charge']);
    expect(r.records[0]).toMatchObject({ valeur: 9, charge: 100, ancien: 8, niveau: 'bronze' });
    expect(nb(Modele.phraseDeRecord(r.records, 'squat', J(APRES))[0])).toBe('Une rep de plus à 100 kg : 9.');
  });
  test('BRONZE : deux reps de plus (100 × 8 → 10), encore bronze ; trois, argent', () => {
    const r = battus(HISTO, APRES, [S(100, 10)]);
    expect(r.records[0]).toMatchObject({ valeur: 10, ancien: 8, niveau: 'bronze' });
    expect(nb(Modele.phraseDeRecord(r.records, 'squat', J(APRES))[0])).toBe('2 reps de plus à 100 kg : 10.');
  });
  test('le gain se mesure contre ce poids OU PLUS LOURD : 100 × 9 après 105 × 9 ne gagne rien', () => {
    const histo = [seanceDe('2026-11-02', [S(105, 9)]), seanceDe('2026-11-16', [S(100, 8)])];
    expect(battus(histo, APRES, [S(100, 9)]).records).toEqual([]);
    expect(battus(histo, APRES, [S(100, 10)]).records[0]).toMatchObject({ ancien: 9, niveau: 'bronze' });
  });
  test('une ligne DÉDUITE du tableau ne donne jamais de médaille : 100 × 5 quand 100 × 8 a été fait (les 5 reps en sont déduites)', () => {
    expect(battus(HISTO, APRES, [S(100, 5)]).records).toEqual([]);
    expect(battus(HISTO, APRES, [S(100, 8)]).records).toEqual([]);
  });
});

describe('UNE médaille par exercice et par séance : le niveau le plus haut', () => {
  const seul = (series, i) => battus(HISTO, APRES, series, i).records;
  test('DISCRIMINANT — un bronze écarté par un argent, par un or de la même séance (et il reste seul sans eux)', () => {
    expect(types({ records: seul([S(100, 9)], 0) })).toEqual(['reps_a_charge']);
    expect(seul([S(100, 9), S(98, 10)], 0)).toEqual([]);
    expect(types({ records: seul([S(100, 9), S(98, 10)], 1) })).toEqual(['charge_a_reps']);
    expect(seul([S(100, 9), S(110, 1)], 0)).toEqual([]);
    expect(types({ records: seul([S(100, 9), S(110, 1)], 1) })).toContain('charge_max');
  });
  test('un argent écarté par un or, deux or : la plus lourde seule', () => {
    expect(seul([S(98, 10), S(110, 1)], 0)).toEqual([]);
    expect(seul([S(110, 1), S(112, 1)], 0)).toEqual([]);
    expect(types({ records: seul([S(110, 1), S(112, 1)], 1) })).toContain('charge_max');
  });
  test('deux bronzes dans la séance : le plus haut seul garde sa médaille', () => {
    const histo = [seanceDe('2026-11-02', [S(105, 1)]), seanceDe('2026-11-16', [S(100, 8)]), seanceDe('2026-11-20', [S(90, 8)])];
    expect(types(battus(histo, APRES, [S(90, 9)], 0))).toEqual(['reps_a_charge']);
    expect(battus(histo, APRES, [S(90, 9), S(100, 9)], 0).records).toEqual([]);
    expect(types(battus(histo, APRES, [S(90, 9), S(100, 9)], 1))).toEqual(['reps_a_charge']);
  });
  test('un autre exercice ne retire rien', () => {
    const autre = S(110, 1, { exercise_slug: 'dc' });
    expect(types(battus(HISTO, APRES, [S(100, 9), autre], 0))).toEqual(['reps_a_charge']);
  });
});

describe('les garde-fous, inchangés', () => {
  test('première séance de l’exercice : aucune médaille (rien à battre), même un énorme poids', () => {
    expect(battus([], APRES, [S(100, 5)])).toEqual({ records: [] });
    expect(battus([], APRES, [S(300, 20)])).toEqual({ records: [] });
  });
  test('haltères : la fenêtre est de 12 mois — un 30 kg d’il y a 14 mois n’existe plus, et sans séance dans la fenêtre : rien', () => {
    const vieux = [seanceDe('2025-10-01', [S(30, 10)])];
    expect(battus(vieux, APRES, [S(32, 10)], 0, { equipement: 'haltere' })).toEqual({ records: [] });
    // le même historique à la barre (toute la vie) : médaille
    expect(battus(vieux, APRES, [S(32, 10)], 0, { equipement: 'barre' }).records.length).toBeGreaterThan(0);
    // des haltères dans la fenêtre : médaille
    const recent = [seanceDe('2026-06-01', [S(30, 10)])];
    expect(battus(recent, APRES, [S(32, 10)], 0, { equipement: 'haltere' }).records.length).toBeGreaterThan(0);
  });
  test('poids du corps (charge vide) : le plus de reps est un or, une rep de moins rien', () => {
    const histo = [seanceDe('2026-11-02', [S(null, 8)])];
    const r = battus(histo, APRES, [S(null, 9)], 0, { corps: true });
    expect(r.records[0]).toMatchObject({ type: 'reps_a_charge', charge: 0, valeur: 9, niveau: 'or' });
    expect(nb(Modele.phraseDeRecord(r.records, 'tractions', J(APRES))[0])).toBe('Record au poids du corps : 9 reps.');
    expect(battus(histo, APRES, [S(null, 7)], 0, { corps: true })).toEqual({ records: [] });
  });
  test('élastique par nom : aucune médaille — même fixture en kg, qui, elle, fait un record', () => {
    const veille = [seanceDe('2026-12-18', [S(-35, 10)])];
    expect(battus(veille, APRES, [S(-35, 12)], 0).records.length).toBeGreaterThan(0);
    expect(battus(veille, APRES, [S(-35, 12, { elastique: 'Noir' })], 0)).toEqual({ records: [] });
  });
  test('une ligne déduite du plan (hors_calcul) ou une série de mobilité ne fait rien', () => {
    expect(battus(HISTO, APRES, [S(110, 3)], 0, { sansRecord: true })).toEqual({ records: [] });
    expect(battus(HISTO, APRES, [S(110, 3, { hors_calcul: true })], 0)).toEqual({ records: [] });
  });
});

describe('le passé : la bascule datée, sans DELETE', () => {
  const serie = [S(100, 5), S(100, 5), S(100, 5)];
  const histo = [seanceDe('2026-11-02', [S(100, 5)])];
  test('avant la bascule : l’ancienne règle (volume_seance compté) ; après : plus de volume_seance', () => {
    const avant = battus(histo, AVANT_LA_BASCULE, serie, 1);
    expect(types(avant)).toContain('volume_seance');
    const apres = battus(histo, APRES, serie, 1);
    expect(types(apres)).not.toContain('volume_seance');
  });
  test('avant la bascule, un record à tous les N reps reste ce qu’il était (charge_a_reps à N reps réels)', () => {
    const h = [seanceDe('2026-11-02', [S(95, 6)]), seanceDe('2026-11-09', [S(105, 1)])];
    expect(battus(h, AVANT_LA_BASCULE, [S(100, 6)], 0).records[0]).toMatchObject({ type: 'charge_a_reps', reps: 6 });
  });
});

describe('le jeu : XP or > argent > bronze, l’acquis gardé', () => {
  const ligne = (id, type, jour, extra) => Object.assign({ set_id: id, session_id: 's', exercise_slug: 'sq', type, valeur: 1, battu_le: J(jour) }, extra || {});
  const xp = (journal) => Jeu.etatDuJeu({ aujourdhui: '2026-12-30', seances: [], series: [], catalogue: {}, journal, maximums: [], exercicesFaits: 0 }).xp.records;
  test('après la bascule : or 30, argent 20, bronze 8 ; une série médaillée compte une fois', () => {
    expect(xp([ligne('a', 'charge_max', APRES)])).toBe(30);
    expect(xp([ligne('a', 'charge_a_reps', APRES, { reps: 10 })])).toBe(20);
    expect(xp([ligne('a', 'reps_a_charge', APRES, { charge: 100, valeur: 9, ancien: 8 })])).toBe(8);
    expect(xp([ligne('a', 'reps_a_charge', APRES, { charge: 100, valeur: 11, ancien: 8 })])).toBe(20);
    expect(xp([ligne('a', 'charge_a_reps', APRES), ligne('a', 'charge_max', APRES)])).toBe(30);
  });
  test('avant la bascule : 20 XP par médaille, comme avant (l’acquis ne baisse pas)', () => {
    expect(xp([ligne('a', 'reps_a_charge', AVANT_LA_BASCULE, { charge: 100 }), ligne('b', 'charge_max', AVANT_LA_BASCULE)])).toBe(40);
  });
});

describe('la lecture unique du journal (faits.recordsDuJournal)', () => {
  const Faits = require('../../v2/js/faits.js');
  const faits = Faits.creer();
  const l = (id, type, jour, extra) => Object.assign({ set_id: id, session_id: 's', exercise_slug: 'sq', type, valeur: 1, battu_le: J(jour) }, extra || {});
  test('un volume_seance écrit à la bascule ou après (vieux client) n’est plus lu ; avant, il reste ; le niveau se dérive par série', () => {
    const journal = [l('a', 'volume_seance', AVANT_LA_BASCULE), l('b', 'volume_seance', APRES), l('c', 'charge_a_reps', APRES),
      l('c', 'charge_max', APRES), l('d', 'reps_a_charge', APRES, { charge: 100, valeur: 9, ancien: 8 })];
    const lues = faits.recordsDuJournal({ journal });
    expect(lues.map((x) => x.set_id + ':' + x.type).sort()).toEqual(['a:volume_seance', 'c:charge_a_reps', 'c:charge_max', 'd:reps_a_charge']);
    const niveau = (id) => lues.filter((x) => x.set_id === id)[0].niveau;
    expect([niveau('a'), niveau('c'), niveau('d')]).toEqual(['bronze', 'or', 'bronze']);
  });
  test('medaillesParNiveau : le total et les trois listes, une seule fonction', () => {
    const m = faits.medaillesParNiveau([{ niveau: 'or' }, { niveau: 'argent' }, { niveau: 'bronze' }, { niveau: 'bronze' }]);
    expect([m.total, m.or.length, m.argent.length, m.bronze.length]).toEqual([4, 1, 1, 2]);
  });
});

describe('les ors d’une période et l’ancien or (une seule règle : celle de la médaille)', () => {
  const Faits = require('../../v2/js/faits.js');
  const faits = Faits.creer();
  const Moteur = global.THMoteur;
  // Trois séances de squat : 100 (nov. 2025), 110 (mars 2026), 120 (oct. 2026) — le dernier or détrône 110.
  const seances = ['2025-11-03', '2026-03-02', '2026-10-12'].map((d, i) => ({ id: 's' + i, debut: J(d), fin: J(d), statut: 'terminee' }));
  const series = [S(100, 5, { id: 'a', session_id: 's0' }), S(110, 5, { id: 'b', session_id: 's1' }), S(120, 5, { id: 'c', session_id: 's2' })];
  const corpus = {
    seances: seances.slice().reverse(), series, exercices: [], journal: [],
    seriesDe: (id) => series.filter((x) => x.session_id === id),
    catalogue: () => ({ sq: { slug: 'sq', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre' } })
  };
  test('2026 : 2 ors gagnés (110, 120 — le 100 est la première séance), 1 encore en titre au 31/12 ; l’or de mars est détrôné', () => {
    const o = faits.orsDeLaPeriode(corpus, { type: 'annee', cle: '2026', debut: '2026-01-01', fin: '2026-12-31' }, new Date('2027-01-15T10:00:00Z'));
    expect([o.gagnes, o.enTitre, o.jusqua]).toEqual([2, 1, '2026-12-31']);
    const m = faits.orsDeLaPeriode(corpus, { type: 'saison', cle: 'x', debut: '2026-01-01', fin: '2026-03-31' }, new Date('2027-01-15T10:00:00Z'));
    expect([m.gagnes, m.enTitre]).toEqual([1, 1]);   // au 31/3, le 110 de mars est encore en titre
  });
  test('l’ancien or : « 110 kg, détrôné par 120 kg le 12 oct. » — le fait, sans bravo', () => {
    const ao = faits.ancienOrDeLExercice(corpus, 'sq');
    expect(ao).toMatchObject({ ancien: 110, valeur: 120 });
    expect(nb(Modele.phraseDeLAncienOr(ao, J('2026-12-20')))).toBe('Ancien or : 110 kg, détrôné par 120 kg le 12 oct.');
    expect(Modele.phraseDeLAncienOr(null, J('2026-12-20'))).toBe(null);
  });
});
