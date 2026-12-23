/** @jest-environment node */
//
// 17/12/2026 — CARNET CORPOREL, ÉTAPE 4 : l'écran « Ton corps » de « Ton année », FACULTATIF. Le réglage (`profiles.bilan_corps`, v2_132, NULL = rien) ;
// UNE fonction de faits (`faits.corpsDeLAnnee`) ; deux écrans possibles (poids : la courbe des moyennes mensuelles ; mensurations : la silhouette),
// jamais sans le choix de la personne, jamais sans de quoi dire, jamais un jugement. Des fixtures SYNTHÉTIQUES.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/corps.js');
require('../../v2/js/parcours.js');
require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');
const Annee = require('../../v2/js/annee.js');
const V2 = path.join(__dirname, '../../v2');

const corpus = (sur) => Object.assign({ seances: [], series: [], exercices: [], seriesDe: () => [], catalogue: () => ({}), journal: [], pesees: [], mensurations: [] }, sur || {});
const pesee = (date, kg) => ({ date, poids_kg: kg });
const mesure = (date, zone, cote, v) => ({ date, zone, cote, valeur_cm: v });
const F = Faits.creer ? Faits.creer() : Faits;

describe('le réglage « Dans ton bilan » : rien par défaut, deux booléens, jamais autre chose', () => {
  test('sans réglage : rien ; un objet part réduit à ses deux booléens ; aucun choix = NULL', () => {
    expect(Profil.bilanCorpsDe({})).toEqual({ poids: false, mensurations: false });
    expect(Profil.bilanCorpsDe({ bilan_corps: { poids: true, mensurations: false, autre: 1 } })).toEqual({ poids: true, mensurations: false });
    expect(Profil.champsEcrits({ bilan_corps: { poids: true, mensurations: true, x: 'y' } })).toEqual({ bilan_corps: { poids: true, mensurations: true } });
    expect(Profil.champsEcrits({ bilan_corps: { poids: false, mensurations: false } })).toEqual({ bilan_corps: null });
    expect(Profil.champsEcrits({ bilan_corps: null })).toEqual({ bilan_corps: null });
  });
  test('une valeur qui n’est pas un objet ne part pas', () => {
    expect(Profil.champsEcrits({ bilan_corps: 'oui' })).toEqual({});
    expect(Profil.champsEcrits({ bilan_corps: [true] })).toEqual({});
  });
  test('la colonne est lue et écrite (facultative tant que la migration manque)', () => {
    const d = fs.readFileSync(path.join(V2, 'js/donnees.js'), 'utf8');
    expect(d).toMatch(/bilan_corps, '/);
    expect(d).toMatch(/COLONNES_FACULTATIVES = \[[^\]]*'bilan_corps'/);
  });
});

describe('faits.corpsDeLAnnee : des faits, sans jugement', () => {
  test('le poids : la moyenne de chaque mois, dite seulement à partir de deux mois', () => {
    const c = corpus({ pesees: [pesee('2026-01-04', 84), pesee('2026-01-20', 85), pesee('2026-12-02', 82), pesee('2025-12-30', 99)] });
    const r = F.corpsDeLAnnee(c, 2026, '2026-12-17');
    expect(r.poids.mois.map((m) => [m.mois, m.kg, m.nb])).toEqual([['2026-01', 84.5, 2], ['2026-12', 82, 1]]);
    expect(r.poids.depart.mois).toBe('2026-01');
    expect(r.poids.arrivee.kg).toBe(82);
    expect(F.corpsDeLAnnee(corpus({ pesees: [pesee('2026-03-01', 80), pesee('2026-03-10', 81)] }), 2026, '2026-12-17').poids).toBeNull();
  });
  test('rien de futur : `jusqua` plafonne', () => {
    const c = corpus({ pesees: [pesee('2026-01-04', 84), pesee('2026-06-01', 83), pesee('2026-12-20', 70)] });
    expect(F.corpsDeLAnnee(c, 2026, '2026-12-17').poids.mois.map((m) => m.mois)).toEqual(['2026-01', '2026-06']);
  });
  test('les mensurations : seulement une zone (et son côté) mesurée au moins deux fois dans l’année', () => {
    const c = corpus({ mensurations: [mesure('2026-01-03', 'bras', 'gauche', 36), mesure('2026-11-02', 'bras', 'gauche', 38), mesure('2026-05-01', 'taille', 'aucun', 85),
      mesure('2026-02-01', 'bras', 'droit', 35), mesure('2025-12-01', 'cuisse', 'gauche', 50), mesure('2026-03-01', 'cuisse', 'gauche', 51)] });
    const r = F.corpsDeLAnnee(c, 2026, '2026-12-17');
    expect(r.mensurations.map((m) => m.cle)).toEqual(['bras:gauche']);
    expect(r.mensurations[0]).toMatchObject({ zone: 'bras', cote: 'gauche', depart: { valeur: 36, date: '2026-01-03' }, arrivee: { valeur: 38, date: '2026-11-02' }, ecart: 2 });
  });
  test('rien, ou peu : aucun écran à donner', () => {
    expect(F.corpsDeLAnnee(corpus(), 2026, '2026-12-17')).toEqual({ poids: null, mensurations: [] });
  });
});

function vue(corps, choix) {
  const bilan = { vide: false, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' },
    tonnes: { kg: 2595000, objet: { cle: 'avion', n: 14, masse: 170, singulier: 'Boeing 747', pluriel: 'Boeing 747', legende: 'x', phrase: '≈ 14 Boeing 747' } },
    tete: { mode: 'tonnes', kg: 2595000, objet: { cle: 'avion', n: 14, masse: 170, singulier: 'Boeing 747', pluriel: 'Boeing 747', legende: 'x', phrase: '≈ 14 Boeing 747' }, nonComptees: 0 },
    zones: [{ cle: 'jambes', libelle: 'Jambes', pct: 60 }, { cle: 'dos', libelle: 'Dos', pct: 40 }],
    avance: { choisi: { slug: 'squat_barre', nom: 'Squat (Barre)', de: 100, a: 110, reps: 5, jourDe: '2025-09-07', jourA: '2026-10-15' } },
    charge: null };
  Object.assign(bilan, { mois: { plusLourd: null }, reps: { reps: 0, series: 0 }, profil: null, muscles: [], exercices: [], seance: null, barres: null, versus: { mode: 'debut' } });
  return { trois_d: true, aujourdhui: '2026-12-17', qui: 'aurel_br', sexe: 'homme', bilan, ors: null, corps, bilanCorps: choix };
}
const CORPS = {
  poids: { mois: [{ mois: '2026-01', kg: 84, nb: 3 }, { mois: '2026-06', kg: 83.2, nb: 4 }, { mois: '2026-12', kg: 82, nb: 2 }], depart: { mois: '2026-01', kg: 84, nb: 3 }, arrivee: { mois: '2026-12', kg: 82, nb: 2 } },
  mensurations: [{ cle: 'bras:gauche', zone: 'bras', cote: 'gauche', depart: { valeur: 36, date: '2026-01-03' }, arrivee: { valeur: 38, date: '2026-11-02' }, ecart: 2 },
    { cle: 'taille', zone: 'taille', cote: 'aucun', depart: { valeur: 86, date: '2026-01-03' }, arrivee: { valeur: 84, date: '2026-11-02' }, ecart: -2 }]
};
const cles = (l) => l.map((x) => x.cle);

describe('l’écran « Ton corps » : seulement ce que la personne a choisi, et seulement s’il y a de quoi dire', () => {
  test('rien par défaut : aucun écran, ni en 3D ni en 2D', () => {
    const v = vue(CORPS, { poids: false, mensurations: false });
    expect(cles(Annee.sequence3D(v))).not.toEqual(expect.arrayContaining(['poids']));
    expect(cles(Annee.sequence3D(v))).not.toEqual(expect.arrayContaining(['mensurations']));
    expect(cles(Annee.ecrans(v))).not.toEqual(expect.arrayContaining(['poids', 'mensurations']));
  });
  test('poids choisi : l’écran du poids, avant la plaque ; mensurations seules : celui des mensurations ; les deux : les deux', () => {
    const fin = (v) => cles(Annee.sequence3D(v)).slice(-3);
    expect(fin(vue(CORPS, { poids: true, mensurations: false }))).toEqual(['avance', 'poids', 'plaque']);
    expect(fin(vue(CORPS, { poids: false, mensurations: true }))).toEqual(['avance', 'mensurations', 'plaque']);
    expect(cles(Annee.sequence3D(vue(CORPS, { poids: true, mensurations: true }))).slice(-3)).toEqual(['poids', 'mensurations', 'plaque']);
  });
  test('choisi mais sans donnée suffisante : pas d’écran', () => {
    const v = vue({ poids: null, mensurations: [] }, { poids: true, mensurations: true });
    expect(cles(Annee.sequence3D(v))).not.toEqual(expect.arrayContaining(['poids', 'mensurations']));
  });
  test('les mots arrivent tout faits, sans jugement', () => {
    const s = Annee.ecrans3D(vue(CORPS, { poids: true, mensurations: true })).corps;
    const nb = (x) => JSON.parse(JSON.stringify(x).replace(/\u00a0/g, ' '));
    const p = nb(s[0].donnees), m = s[1].donnees;
    expect(p).toMatchObject({ valeur: '82', unite: 'kg', bas: '84 kg en janvier, 82 kg en décembre.' });
    expect(p.points).toEqual([{ i: 0, kg: 84 }, { i: 5, kg: 83.2 }, { i: 11, kg: 82 }]);
    expect(m.zones.map((z) => [z.nom, z.valeur, z.ecart])).toEqual([['Bras gauche', '38', '+2 cm depuis janvier'], ['Tour de taille', '84', '−2 cm depuis janvier']]);
    expect(m.sexe).toBe('homme');
    const tout = JSON.stringify(s);
    expect(tout).not.toMatch(/bravo|objectif|perte|gain|félicit|IMC|trop/i);
  });
  test('un écart nul se dit comme un fait', () => {
    const c = JSON.parse(JSON.stringify(CORPS)); c.mensurations[0].ecart = 0;
    const m = Annee.ecrans3D(vue(c, { poids: false, mensurations: true })).corps[0].donnees;
    expect(m.zones[0].ecart).toBe('Comme en janvier');
  });
  test('le lecteur 2D lit le même objet', () => {
    const l = Annee.ecrans(vue(CORPS, { poids: true, mensurations: true })).filter((x) => x.cle === 'poids' || x.cle === 'mensurations');
    expect(l.map((x) => x.cle)).toEqual(['poids', 'mensurations']);
    expect(l[1].lignes[0]).toEqual({ n: 'Bras gauche', v: '38 cm · +2 cm depuis janvier' });
  });
});

describe('le socle servi : deux documents-écrans de plus, sans script ni style en ligne', () => {
  const h = fs.readFileSync(path.join(V2, 'js/bilan3d.js'), 'utf8');
  test('l’hôte connaît les deux écrans et leurs scripts', () => {
    expect(h).toMatch(/poids: \[BIBLIOTHEQUES, '\/js\/bilan-socle\.js', '\/js\/bilan-rendu\.js', '\/js\/bilan-poids\.js'\]/);
    expect(h).toMatch(/mensurations: \['\/js\/bilan-socle\.js', '\/js\/silhouettes\.js', '\/js\/bilan-mensurations\.js'\]/);
  });
  test('les feuilles et les scripts existent ; aucun style en ligne', () => {
    ['bilan/poids.css', 'bilan/mensurations.css', 'js/bilan-poids.js', 'js/bilan-mensurations.js'].forEach((f) => expect(fs.existsSync(path.join(V2, f))).toBe(true));
    ['js/bilan-poids.js', 'js/bilan-mensurations.js'].forEach((f) => expect(fs.readFileSync(path.join(V2, f), 'utf8')).not.toMatch(/setAttribute\(\s*'style'|\.cssText|innerHTML/));
  });
  test('aucun écran ne calcule un chiffre qu’il dit : il lit `D.valeur`, `D.bas`, `D.zones`', () => {
    const p = fs.readFileSync(path.join(V2, 'js/bilan-poids.js'), 'utf8'), m = fs.readFileSync(path.join(V2, 'js/bilan-mensurations.js'), 'utf8');
    expect(p).not.toMatch(/toFixed\([^)]*\)\s*\+\s*'?\s*kg|toLocaleString|Intl\./);
    expect(m).not.toMatch(/toLocaleString|Intl\./);
  });
});
