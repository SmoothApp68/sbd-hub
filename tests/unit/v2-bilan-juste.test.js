/** @jest-environment node */
//
// « TON ANNÉE » DIT LE VRAI CHIFFRE (23/12/2026, BIL-1 à BIL-12) : un test par défaut relevé. Ce qui se voit à l'écran (la dernière image d'une scène,
// la vidéo sous la règle du navigateur) se joue dans `tests/banc/bilan-annee.js` ; ici, les fonctions uniques qui en décident.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
global.window = global;
const M = require('../../v2/js/modele.js');
['semaine', 'periode', 'palier', 'moteur', 'bilan', 'parcours', 'poids', 'corps'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Bilans = require('../../v2/js/bilans.js');
const Annee = require('../../v2/js/annee.js');
const Faits = require('../../v2/js/faits.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
// `bilan-rendu.js` ne se définit qu'avec THREE ; les calculs lus ici n'y touchent pas.
global.THREE = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : global.THREE), apply: () => global.THREE, construct: () => global.THREE });
require('../../v2/js/bilan-rendu.js');
const R = global.THRendu;
const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

describe('BIL-1 et BIL-2 : la scène va jusqu’à la charge notée', () => {
  const somme = (l) => l.reduce((a, b) => a + b, 0);
  test.each([[140, 145, [20, 10, 5, 2.5, 1.25]], [47.5, 57.5, [20, 10, 5, 2.5, 1.25]], [100, 102, [20, 10, 5, 2.5, 1.25, 1]], [60, 300, [25, 20, 15, 10, 5, 2.5, 1.25, 0.5]]])(
    'la barre %s → %s porte exactement la charge', (a, b, disques) => {
      const p = R.planCharge(a, b, 20, disques);
      expect(20 + 2 * somme(p.a)).toBeCloseTo(a, 5);
      expect(20 + 2 * somme(p.b)).toBeCloseTo(b, 5);
      expect(p.keep.concat(p.add)).toEqual(p.b);
    });
  test('une charge qu’aucun disque ne compose : la plus proche, jamais une exception ni une barre folle ; aucun disque : barre nue', () => {
    expect(20 + 2 * somme(R.planCharge(100, 101.7, 20, [20]).b)).toBe(100);
    expect(R.planCharge(100, 102, 20, []).b).toEqual([]);
    expect(R.disquesPour(0.4, [1.25])).toEqual([]);
  });
  test('la pile d’une machine : des rangs entiers, le chiffre peint sur les deux plaques est la charge notée', () => {
    [[45, 73, 7, 10], [100, 180, 5, 20], [10, 400, 2.5, 30], [40, 41, null, 0], [20, 300, 5, 4]].forEach(([a, b, pas, n]) => {
      const p = R.pile(a, b, pas, n);
      expect([Number.isInteger(p.i0), Number.isInteger(p.i1), p.i1 < p.kg.length, p.kg[p.i0], p.kg[p.i1]]).toEqual([true, true, true, a, b]);
    });
  });
  test('beaucoup de gestes : la cadence se resserre, la durée reste bornée', () => {
    expect(R.cadence(4, 0.45, 2.4)).toBe(0.45);
    expect(120 * R.cadence(120, 0.45, 2.4)).toBeCloseTo(2.4, 9);
  });
  test('chaque durée est la fin des gestes plus une tenue, jamais un nombre fixe ; un écran en panne écrit son texte et se dit prêt', () => {
    expect(lire('js/bilan-charge.js').match(/\+THRendu\.FIN/g).length).toBeGreaterThanOrEqual(2);
    expect(lire('js/bilan-avance.js').match(/\+THRendu\.FIN/g).length).toBeGreaterThanOrEqual(3);
    ['charge', 'avance', 'medailles', 'tonnes', 'muscle', 'plaque', 'poids'].forEach((e) => expect([e, /enPanne/.test(lire('js/bilan-' + e + '.js'))]).toEqual([e, true]));
  });
});

describe('BIL-5 : le fait de tête n’est jamais à zéro, et le même partout', () => {
  const t = (kg) => ({ kg, objet: null, nonComptees: 0 });
  test('poids du corps → les reps ; chargé → les tonnes ; « 0 t » → les reps ; rien → aucun fait', () => {
    expect(Bilans.faitDeTete({ reps: 90, series: 9, poidsDuCorps: 90, chargees: 0 }, t(5000)).mode).toBe('reps');
    expect(Bilans.faitDeTete({ reps: 90, series: 9, poidsDuCorps: 10, chargees: 80 }, t(5000))).toMatchObject({ mode: 'tonnes', kg: 5000 });
    expect(Bilans.faitDeTete({ reps: 90, series: 9, poidsDuCorps: 0, chargees: 0 }, t(0)).mode).toBe('reps');
    expect(Bilans.faitDeTete({ reps: 90, series: 9, poidsDuCorps: 10, chargees: 80 }, t(30)).mode).toBe('reps');   // 30 kg s'écrit « 0 t »
    expect(Bilans.faitDeTete({ reps: 0, series: 0, poidsDuCorps: 0, chargees: 0 }, t(0))).toBeNull();
  });
  const vue = (tete) => ({ trois_d: true, aujourdhui: '2027-01-01', qui: 'x', corps: null, bilan: { vide: false, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' },
    tete, tonnes: { kg: 0 }, reps: { reps: 0, series: 0 }, zones: [{ cle: 'dos', libelle: 'Dos', pct: 100 }], barres: null, avance: null,
    charge: { slug: 'pompes', nom: 'Pompes', variante: 'corps', kg: null, reps: 45, avant: 29, vie: true } },
    medaillesAnnee: { total: 2, niveaux: { or: 2, argent: 0, bronze: 0 }, orsDe: { charge: false, sansCharge: true }, medailles: [] }, ors: { gagnes: 2, enTitre: 1, jusqua: '2026-12-31' } });
  test('l’année au poids du corps : ses reps en tête et sur la plaque, aucun « 0 t », et l’or dit avec ses mots', () => {
    const s = Annee.sequence3D(vue({ mode: 'reps', reps: 6836, series: 292 }));
    expect(s.map((e) => e.cle)).toEqual(['ouverture', 'reps', 'muscle', 'medailles', 'charge', 'plaque']);
    expect(nb(JSON.stringify(s))).not.toMatch(/[^\d,]0 (t|kg|reps)\b/);
    expect(nb(s[5].donnees.faits.a)).toMatch(/6 836 reps/);
    expect(s[3].donnees.legende).toEqual([['Or', 'ton meilleur résultat sur l’exercice', 'or']]);   // ni argent ni bronze gagnés : pas dans la légende
    expect(nb(s[4].donnees.avant)).toBe('Avant 2026 : 29 reps');   // `avant` couvre tout l'historique, pas la seule année 2025
  });
});

describe('BIL-4 : un partage refusé hors d’un toucher attend le toucher suivant', () => {
  const nav = Object.getOwnPropertyDescriptor(global, 'navigator');
  let appels, reponse;
  beforeEach(() => { appels = 0; Object.defineProperty(global, 'navigator', { configurable: true, value: { canShare: () => true, share: () => { appels++; return reponse(); } } }); });
  afterAll(() => { if (nav) Object.defineProperty(global, 'navigator', nav); else delete global.navigator; });
  const refus = (nom) => () => Promise.reject(Object.assign(new Error('x'), { name: nom }));
  const blob = new Blob(['x'], { type: 'video/mp4' });
  test('la vidéo (l’enregistrement a pris le toucher) ne tente rien : elle attend, puis part', async () => {
    reponse = () => Promise.resolve();
    const r = await Annee.envoyerLeFichier(blob, 'a.mp4', 'Ton année', false);
    expect([r.issue, appels]).toEqual(['a_envoyer', 0]);
    expect((await r.envoyer()).issue).toBe('partage');
  });
  test('seul « AbortError » est une annulation ; un autre refus garde le fichier', async () => {
    reponse = refus('AbortError');
    expect(await Annee.envoyerLeFichier(blob, 'a.png', 't')).toEqual({ issue: 'annule' });
    reponse = refus('NotAllowedError');
    const r = await Annee.envoyerLeFichier(blob, 'a.png', 't');
    expect(r.issue).toBe('a_envoyer');
    reponse = refus('AbortError');
    const r2 = await r.envoyer();
    expect([r2.issue, typeof r2.envoyer]).toEqual(['annule', 'function']);   // annulée au second toucher : elle peut encore partir
  });
  test('le bouton : « Vidéo… », « Vidéo prête : envoyer », puis l’envoi DANS le toucher', async () => {
    jest.useFakeTimers();   // le bouton reprend son nom après 1,6 s
    reponse = () => Promise.resolve();
    const b = { textContent: '', classList: { toggle() {} } }, p = Annee.porteurDePartage(b, 'Partager');
    const premier = p.lancer(() => Annee.envoyerLeFichier(blob, 'a.mp4', 't', false), { encours: 'Vidéo…', pret: 'Vidéo prête', enregistre: 'e', rien: 'r' });
    expect(b.textContent).toBe('Vidéo…');
    await premier;
    expect([b.textContent, p.enAttente(), appels]).toEqual(['Vidéo prête : envoyer', true, 0]);
    const envoi = p.lancer(() => { throw new Error('jamais refait'); });
    expect(appels).toBe(1);   // sans attendre une promesse : la feuille s'ouvre dans le toucher
    expect((await envoi).issue).toBe('partage');
    jest.advanceTimersByTime(2000);
    expect(b.textContent).toBe('Partager');
    jest.useRealTimers();
  });
  test('la garde du retour d’Android part avec le bilan, par quelque chemin qu’il se ferme', () => {
    expect(lire('js/app.js')).toMatch(/vue\.surSortie = function \(\) \{ retirerGarde\(gardeDuBilan\)/);
  });
});

describe('les ors encore en titre, et les mots', () => {
  const FICHES = { pompes: { slug: 'pompes', nom: 'Pompes', mesure: 'reps', charge: 'aucune', equipement: 'aucun' } };
  const reps = { a: 10, b: 15, c: 20 };
  const corpus = { journal: [], catalogue: () => FICHES,
    seances: [['c', '2026-06-01'], ['b', '2026-03-01'], ['a', '2025-12-01']].map(([id, j]) => ({ id, debut: j + 'T10:00:00Z', statut: 'terminee' })),
    series: Object.keys(reps).map((id) => ({ id: 's' + id, session_id: id, exercise_slug: 'pompes', rang: 1, type_serie: 'travail', charge_kg: null, reps: reps[id] })) };
  corpus.seriesDe = (id) => corpus.series.filter((x) => x.session_id === id);
  test('au poids du corps, le dernier or gagné tient : « 2 ors gagnés, 1 encore en titre » (il disait 0)', () => {
    const o = Faits.creer().orsDeLaPeriode(corpus, { type: 'annee', cle: '2026', debut: '2026-01-01', fin: '2026-12-31' }, new Date('2027-01-01T10:00:00Z'));
    expect([o.gagnes, o.enTitre]).toEqual([2, 1]);
  });
  test('« Cuisse droite » ; la clé en base reste « droit »', () => {
    const c = global.THCorps.champs().filter((x) => x.zone === 'cuisse' && x.cote === 'droit')[0];
    expect([c.libelle, c.cle]).toEqual(['Cuisse droite', 'cuisse:droit']);
  });
  test('les séries non comptées d’une période passée : la même phrase qu’une séance, une pesée d’aujourd’hui les compte (la plus proche en date)', () => {
    expect(nb(M.phraseNonComptees(3))).toBe('3 séries au poids du corps ne sont pas comptées : il me manque une pesée. Pèse-toi pour les compter.');
    expect(global.THPoids.poidsDeLaSeance([{ date: '2027-01-02', poids_kg: 80 }], '2026-06-01').poids).toBe(80);
  });
});
