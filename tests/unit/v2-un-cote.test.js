/** @jest-environment node */
//
// 30/12/2026 (décision et maquette d'Aurélien, delta `2026-12-30-exercices-a-un-bras.md`) — UN CÔTÉ APRÈS L'AUTRE : la charge notée est celle des deux côtés, les reps
// celles d'un seul. Trois états : double, seul, inconnu. Un exercice qui a d'anciennes séances reste INCONNU tant que la personne n'a pas répondu.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Mo = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/poids.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
const U = require('../../v2/js/un-cote.js');
const Hevy = require('../../v2/js/importhevy.js');
const Faits = require('../../v2/js/faits.js').creer();

const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const exo = (slug, equipement, plus) => Object.assign({ slug, nom: slug, equipement, mesure: 'charge_reps' }, plus);
const TIRAGE = exo('tirage_poitrine_un_bras', 'poulie'), LEG = exo('extensions_une_jambe', 'machine'), PUSHDOWN = exo('triceps_poulie_haute', 'poulie');
const g = (jour, ...series) => ({ seance: { id: jour, debut: jour + 'T17:00:00+00:00' }, series: series.map(([charge_kg, reps, type_serie]) => ({ charge_kg, reps, type_serie: type_serie || 'travail' })) });
const cote = (e, cartes, seances, reglage) => (U.completer(e, reglage || null, cartes, () => seances) || {}).cote || null;

describe('l’état : double, seul, ou inconnu', () => {
  test('jamais noté : double', () => expect(cote(TIRAGE, {}, [])).toBe('double'));
  test('⚠️ DISCRIMINANT — noté seulement depuis la mise en ligne : toujours double à la deuxième séance', () => {
    expect(cote(TIRAGE, {}, [g(U.DEPUIS, [16, 10])])).toBe('double');
  });
  test('⚠️ DISCRIMINANT — une ancienne séance, sans réponse : inconnu, l’écran d’avant (64 n’annonce jamais 32 à tort)', () => {
    const l = [g('2026-12-18', [64, 11])], r = U.completer(TIRAGE, null, {}, () => l);
    expect(r).toBeNull();
    expect(Mo.grilleDe(TIRAGE, false, r).aide).toBe('kg, une pile');
    expect(M.equipementEffectif(TIRAGE, r)).toBe('poulie');
    expect(Mo.coteDouble(TIRAGE, r)).toBeNull();
  });
  test('une ancienne chauffe ou une série sans kilos ne compte pas', () => expect(cote(TIRAGE, {}, [g('2026-12-18', [20, 10, 'echauffement'], [null, 10])])).toBe('double'));
  test('sa réponse vaut pour tous, même jamais faits ; « Passer » ne décide rien', () => {
    const l = [g('2026-12-18', [64, 11])];
    expect(['deux', 'un', 'sans'].map((r) => cote(TIRAGE, U.repondre({}, r, '2027-01-03'), l))).toEqual(['double', 'seul', null]);
    expect(cote(TIRAGE, U.repondre({}, 'un', '2027-01-03'), [])).toBe('seul');
  });
  test('« J’ai changé en route » : toujours double, même pas refait depuis ; sans date, rien ne s’écrit', () => {
    const c = U.repondre({}, 'periode', '2027-01-03', '2026-08-10');
    expect(cote(TIRAGE, c, [g('2026-07-01', [27, 20]), g('2026-08-20', [64, 12])])).toBe('double');
    expect(cote(TIRAGE, c, [g('2026-07-01', [27, 20])])).toBe('double');
    expect(U.repondre({}, 'periode', '2027-01-03', '')).toBeNull();
  });
  test('un seul exercice : sa réponse passe devant celle de tous, et s’efface', () => {
    const c = U.poserUnExercice(U.repondre({ autre: 1 }, 'deux', '2027-01-03'), 'tirage_poitrine_un_bras', 'seul', '2027-01-04');
    expect(c.autre).toBe(1);
    expect(cote(TIRAGE, c, [])).toBe('seul');
    expect(cote(LEG, c, [])).toBe('double');
    expect(cote(TIRAGE, U.poserUnExercice(c, 'tirage_poitrine_un_bras', null, '2027-01-05'), [])).toBe('double');
  });
  test('ce qui avait déjà été dit des câbles vaut réponse', () => {
    const l = [g('2026-12-18', [64, 11])];
    expect([1, 2].map((n) => cote(TIRAGE, {}, l, { cables: n }))).toEqual(['seul', 'double']);
  });
  test('hors de la liste : rien ne change (une fente, un poids tenu à deux mains, un pushdown)', () => {
    [PUSHDOWN, exo('fentes_haltere', 'haltere'), exo('squat_goblet_haltere', 'haltere')].forEach((e) => {
      expect(Mo.coteDeLExercice(e)).toBeNull();
      expect(U.completer(e, null, {}, () => { throw new Error('lu pour rien'); })).toBeNull();
    });
  });
});

describe('ce que l’app en fait', () => {
  const D = { cote: 'double' }, S = { cote: 'seul' };
  test('l’aide sous la case', () => {
    expect([D, S].map((r) => Mo.grilleDe(TIRAGE, false, r).aide)).toEqual(['kg, les deux bras', 'kg, un seul bras']);
    expect([D, S].map((r) => Mo.grilleDe(LEG, false, r).aide)).toEqual(['kg, les deux jambes', 'kg, une seule jambe']);
    expect(Mo.grilleDe(exo('rowing_haltere', 'haltere')).aide).toBe('kg, les deux bras');
  });
  test('⚠️ DISCRIMINANT — le cran double avec la charge, seulement en double', () => {
    const cran = (e, r, p) => M.chargeVoisine([], '2027-01-10T10:00:00+00:00', p, M.equipementEffectif(e, r), 1);
    expect([cran(TIRAGE, D, 60), cran(TIRAGE, S, 60), cran(TIRAGE, null, 60)]).toEqual([65, 62.5, 62.5]);
    expect([cran(LEG, D, 50), cran(LEG, S, 50)]).toEqual([60, 55]);
    expect(M.plancherDuMateriel('poulie_un_cote', '2027-01-10T10:00:00+00:00')).not.toBeNull();
  });
  test('« Soit … », et rien sans charge', () => {
    expect(nb(Mo.soitParCote(64, 11, 'bras'))).toBe('Soit 32 kg × 11 par bras.');
    expect(nb(Mo.soitParCote(22.5, 9, 'jambe'))).toBe('Soit 11,25 kg × 9 par jambe.');
    expect([Mo.soitParCote(null, 11, 'bras'), Mo.soitParCote(64, 11, null)]).toEqual([null, null]);
    expect(nb(Mo.notesSoitParCote(16, 'bras'))).toBe('16 kg notés, soit 8 par bras.');
  });
  test('la chauffe dit aussi ce qu’on met de chaque côté', () => {
    const e = { equipement: 'poulie_un_cote', reference: 64, reps: 11, premier: true, premierExercice: true };
    expect(nb(M.propositionDeChauffes(Object.assign({ cote: 'bras' }, e)).phrase)).toMatch(/^Chauffe : (\d+) kg × 5 \((\d+(,\d+)?) par bras\)\.$/);
    expect(nb(M.propositionDeChauffes(e).phrase)).not.toMatch(/par bras/);
  });
  test('« Ton matériel » : les deux, un seul, ou à préciser', () => {
    expect([D, S, null].map((r) => Mo.materielDeLExercice(TIRAGE, r).resume)).toEqual(['les deux bras ensemble', 'un seul bras', 'à préciser']);
    expect(Mo.materielDeLExercice(LEG, null)).toMatchObject({ champ: 'cote', actuel: null, choisi: null });
  });
  test('« j’ai changé en route » : le moteur ne lit que les séances d’après, dans la même unité', () => {
    const l = [g('2026-07-01', [27, 20]), g('2026-08-20', [64, 12])], c = U.repondre({}, 'periode', '2027-01-03', '2026-08-10');
    expect(U.dansLUnite(TIRAGE, c, l)).toEqual([l[1]]);
    expect(U.dansLUnite(TIRAGE, U.repondre({}, 'deux', '2027-01-03'), l)).toBe(l);
    expect(U.dansLUnite(PUSHDOWN, c, l)).toBe(l);
    // Pas refait depuis la date : rien à lire, et toujours « les deux » (sinon le coach demanderait 32, relu ensuite 16 par bras).
    expect(U.dansLUnite(TIRAGE, c, [l[0]])).toEqual([]);
    expect(U.completer(TIRAGE, null, c, () => [l[0]]).cote).toBe('double');
  });
});

describe('la question sur ses anciennes séances', () => {
  const l = [g('2026-12-10', [60, 11]), g('2026-12-18', [40, 5, 'echauffement'], [64, 11], [64, 9])];
  test('une vraie série à elle, la plus lourde de la dernière séance', () => {
    const q = U.question(TIRAGE, null, {}, l, 4);
    expect(nb(q.texte)).toBe('64 kg × 11 : un bras, ou les deux ?');
    expect(nb(q.detail)).toBe('Ta série du 18 déc. Ta réponse vaut pour tes 4 exercices faits un côté après l’autre. Tes anciennes séances ne changent pas.');
    expect(q.gestes.map((x) => x.texte)).toEqual(['Les deux bras', 'Un seul bras', 'J’ai changé en route', 'Passer']);
  });
  test('⚠️ une seule fois : jamais après une réponse, ni sur un exercice dont on sait', () => {
    ['deux', 'un', 'sans'].forEach((r) => expect(U.question(TIRAGE, null, U.repondre({}, r, '2027-01-03'), l, 1)).toBeNull());
    expect(U.question(TIRAGE, { cote: 'double' }, {}, l, 1)).toBeNull();
    expect(U.question(TIRAGE, null, {}, [], 0)).toBeNull();
  });
  test('la date proposée : le jour où la charge se met à doubler', () => {
    const s = (jour, kg, reps) => ({ jour, series: [{ charge_kg: kg, reps }] });
    const e = (slug) => ({ slug, seances: [s('2026-06-01', 25, 20), s('2026-06-08', 27, 20), s('2026-06-15', 27, 20), s('2026-08-10', 60, 12), s('2026-08-17', 64, 12), s('2026-08-24', 64, 12)] });
    expect(Hevy.dateDuDoublement([e('a'), e('b')])).toBe('2026-08-10');
    expect(Hevy.dateDuDoublement([{ slug: 'a', seances: [s('2026-06-01', 60, 12), s('2026-06-08', 62, 12)] }])).toBeNull();
  });
});

describe('l’oubli de doubler', () => {
  const v = (charge, reps, plus, type) => Faits.vraisemblanceDeLaSerie({ charge, reps, type: type || 'travail', equipement: 'poulie_un_cote' },
    Object.assign({ historique: [], cote: 'bras', chargeVisee: 64, cible: 11, derniereCharge: 64 }, plus));
  test('32 au lieu de 64, mêmes reps : la question, et 64 d’un geste', () => {
    const q = v(32, 11);
    expect(nb(q.texte)).toBe('32 kg, c’est pour un seul bras ?');
    expect(q.detail).toBe('La dernière fois, tu avais noté 64 pour les deux.');
    expect(q.boutons.map((b) => [b.texte, b.action, b.valeur])).toEqual([['Oui, noter 64', 'charge', 64], ['Non, garder 32', 'garder', undefined]]);
    expect(v(32, 11, { derniereCharge: 60 }).detail).toBe('Je te demande 64 pour les deux.');
  });
  test('⚠️ DISCRIMINANT — 32 × 25 est une série longue ; une chauffe, une dégressive et une série plus légère ne se jugent pas', () => {
    const genre = (q) => (q ? q.genre : null);
    expect(genre(v(32, 14))).toBe('un_cote');
    expect(genre(v(32, 25))).not.toBe('un_cote');
    ['echauffement', 'degressive', 'recul', 'test'].forEach((t) => expect(genre(v(32, 11, null, t))).not.toBe('un_cote'));
  });
  test('à un cran près, jamais au-delà ; déjà gardée dans la séance, elle ne se repose pas ; jamais hors du double', () => {
    expect([30, 34].map((c) => v(c, 11).genre)).toEqual(['un_cote', 'un_cote']);
    expect((v(40, 11) || {}).genre).not.toBe('un_cote');
    expect((v(32, 11, { seance: [{ charge_kg: 32, reps: 11, type_serie: 'travail' }] }) || {}).genre).not.toBe('un_cote');
    expect((v(32, 11, { cote: null }) || {}).genre).not.toBe('un_cote');
  });
});
