/** @jest-environment node */
//
// BILANS-V2 delta §3 et §6 (12/12/2026, « Le mois allégé ») — LE MOIS NE DIT NI L'ASSIDUITÉ NI UNE COMPARAISON.
// Invariant nommé au §6 : aucun écran du mois ne contient un nombre de jours, d'heures, de séances ou de séries sur la période, ni
// « par rapport à » sous les tonnes. Écrans du mois : `records` (en tête) · `charge` (2D) · `tonnes` (ou `reps`) · `plaque` ; le plancher ;
// l'annonce (au moins un record) ; le bloc de Progression (« N reps »).

process.env.TZ = 'Europe/Paris';

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/poids.js');
const Bilans = require('../../v2/js/bilans.js');
const Annee = require('../../v2/js/annee.js');
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

const CAT = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', charge: 'absolue', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', charge: 'absolue', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'chest_press_machine', nom: 'Chest Press (Machine)', equipement: 'machine', charge: 'absolue', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'tractions', nom: 'Tractions', equipement: 'barre_fixe', charge: 'aucune', mesure: 'reps', muscles_primaires: ['dorsaux'], muscles_secondaires: [] },
  { slug: 'dips_lestes', nom: 'Dips Lestés', equipement: 'barres_paralleles', charge: 'ajoutee', mesure: 'reps', muscles_primaires: ['triceps'], muscles_secondaires: [] },
  { slug: 'tractions_assistees', nom: 'Tractions Assistées', equipement: 'machine', charge: 'assistance', mesure: 'reps', muscles_primaires: ['dorsaux'], muscles_secondaires: [] }
];
let n = 0;
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, titre: 'Haut', series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x[0],
    charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 })) };
}
const OCT = Bilans.periodeDuMois('2026-10');
const jours = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22'];
const moisDe = (fn) => jours.map((j, k) => seance(j, fn(k)));
const bilan = (seances, o) => Bilans.bilanDeLaPeriode(Object.assign({ periode: OCT, aujourdhui: '2026-10-31', seances, exercices: CAT, pesees: [],
  paris: [], salle: { jours: 4, minutes: 300 }, ordre: [] }, o || {}));
const ecrans = (b, vue) => Annee.ecrans(Object.assign({ bilan: b, qui: 'aurel_br', jeu: null, records: [], aujourdhui: '2026-11-03' }, vue || {}));
const cles = (e) => e.map((x) => x.cle);
const RECORDS = [1, 2, 3, 4].map((k) => ({ nom: 'Squat (Barre)', mesure: (125 + k) + ' kg × 5', seanceId: 's' + k, debut: '2026-10-0' + k }));
const MEDAILLES = { total: 4, or: RECORDS.slice(0, 1), argent: RECORDS.slice(1, 3), bronze: RECORDS.slice(3), parExercice: RECORDS.slice(3) };   // quatre médailles du même squat : une ligne
const ASSIDUITE = /\d[\d\s ]*\s*(jours?|heures?|h\b|séances?|séries?)/i;

const BARRE = ['squat_barre', 'developpe_couche_barre'];
const lourd = (k) => [['squat_barre', 120 + k, 5], ['squat_barre', 100, 8], ['developpe_couche_barre', 100, 5]];

describe('le mois ne dit jamais l’assiduité ni une comparaison (§6)', () => {
  const cas = {
    'compte barre complet': ecrans(bilan(moisDe(lourd), { ordre: BARRE, nRecords: 4 }), { records: RECORDS, medailles: MEDAILLES }),
    'mois sans record': ecrans(bilan(moisDe(lourd), { ordre: BARRE })),
    'calisthénie': ecrans(bilan(moisDe((k) => [['tractions', null, 8 + k], ['tractions', 0, 7], ['tractions', 0, 6]]), { ordre: ['tractions'] })),
    'machines': ecrans(bilan(moisDe((k) => [['chest_press_machine', 60 + k, 10], ['chest_press_machine', 60, 10], ['chest_press_machine', 55, 12]]),
      { ordre: ['chest_press_machine'] }))
  };
  Object.keys(cas).forEach((nom) => {
    test(nom + ' : aucun nombre de jours, d’heures, de séances ni de séries ; aucun « par rapport à »', () => {
      const t = JSON.stringify(cas[nom]);
      expect(t).not.toMatch(ASSIDUITE);
      expect(t).not.toMatch(/par rapport à|comme en|qu’en |À la salle|Semaine par semaine|Plus gros progrès|Ton muscle|Muscle du mois/);
      cas[nom].forEach((x) => expect(x.note).toBeUndefined());
    });
  });
  test('le mois n’a que ses quatre écrans possibles : records · charge · tonnes (ou reps) · plaque', () => {
    Object.keys(cas).forEach((nom) => cas[nom].forEach((x) => expect(['records', 'charge', 'tonnes', 'reps', 'plaque']).toContain(x.cle)));
    expect(cles(cas['compte barre complet'])).toEqual(['records', 'charge', 'tonnes', 'plaque']);
  });
});

describe('les écrans du mois : cas du §6', () => {
  test('la plaque et l’écran des records lisent UNE liste : mêmes lignes, médailles d’abord (jamais un record sans médaille en tête)', () => {
    const sansMedaille = { nom: 'Développé Couché (Barre)', mesure: '80 kg × 8', seanceId: 's9', debut: '2026-10-09' };
    const recs = [sansMedaille].concat(RECORDS);
    const e = ecrans(bilan(moisDe(lourd), { ordre: BARRE, nRecords: 5 }), { records: recs, medailles: MEDAILLES });
    const ecranRecords = e.find((x) => x.cle === 'records').lignes;
    const plaque = { l: e.find((x) => x.cle === 'plaque').plaque.lignes };
    const voir = (l) => l.map((x) => x.n.split(' · ')[0] + '|' + x.v);   // l'écran nomme aussi le type
    expect(voir(plaque.l)).toEqual(voir(ecranRecords).map((t) => t.replace(/\s*\(.*?\)/, '')));
    expect(voir(plaque.l).join()).not.toMatch(/Développé/);
  });
  test('un mois sans record : pas d’écran `records`, ni de case « Records » ; la plaque dit ses exercices', () => {
    const e = ecrans(bilan(moisDe(lourd), { ordre: BARRE }));
    expect(cles(e)).toEqual(['charge', 'tonnes', 'plaque']);
    const pl = e[e.length - 1].plaque;
    expect(pl.cases.map((c) => c.k)).toEqual(['Soulevé', 'Squat']);
    expect(pl.titreLignes).toBe('Tes exercices du mois');
  });
  test('la charge : « Au squat, en octobre » / 123 kg / « ta charge la plus lourde, sur une série de travail » (la plus lourde, pas la dernière)', () => {
    const c = ecrans(bilan(moisDe(lourd), { ordre: BARRE })).find((x) => x.cle === 'charge');
    expect(c.lab).toBe('Au squat, en octobre');
    expect(c.chiffre).toMatchObject({ v: 123, unite: 'kg' });
    expect(c.txt).toEqual(['ta charge la plus lourde, sur une série de travail']);
  });
  test('le seuil : un exercice à 2 séries de travail est sauté, le suivant de l’ordre passe', () => {
    const s = moisDe((k) => [['squat_barre', 150, 3], ['squat_barre', 150, 3], ...(k < 1 ? [['squat_barre', 150, 3]] : []), ['developpe_couche_barre', 90 + k, 5],
      ['developpe_couche_barre', 90, 5], ['developpe_couche_barre', 90, 5]]);
    // Le squat a 9 séries : il passe. Avec 2 séries seulement, il ne passerait pas.
    expect(bilan(s, { ordre: BARRE }).chargeMois.slug).toBe('squat_barre');
    const deux = [seance('2026-10-01', [['squat_barre', 150, 3], ['squat_barre', 150, 3], ['developpe_couche_barre', 90, 5],
      ['developpe_couche_barre', 90, 5], ['developpe_couche_barre', 90, 5]])];
    expect(bilan(deux, { ordre: BARRE }).chargeMois).toMatchObject({ slug: 'developpe_couche_barre', kg: 90 });
    const rien = [seance('2026-10-01', [['squat_barre', 150, 3], ['squat_barre', 150, 3]])];
    expect(bilan(rien, { ordre: BARRE }).chargeMois).toBeNull();
  });
  test('machine : « Au chest press (machine) », la charge ; aucune mention de comparaison', () => {
    const c = ecrans(bilan(moisDe((k) => [['chest_press_machine', 60 + k, 10], ['chest_press_machine', 60, 10], ['chest_press_machine', 55, 12]]),
      { ordre: ['chest_press_machine'] })).find((x) => x.cle === 'charge');
    expect(c.lab).toBe('Au chest press (machine), en octobre');
    expect(c.chiffre).toMatchObject({ v: 63, unite: 'kg' });
  });
  test('lesté : « Aux dips lestés », « +18 kg » (le lest de la série la plus lourde)', () => {
    const e = ecrans(bilan(moisDe((k) => [['dips_lestes', 15 + k, 8], ['dips_lestes', 15, 8], ['dips_lestes', 15, 8]]), { ordre: ['dips_lestes'] }));
    const c = e.find((x) => x.cle === 'charge');
    expect(c.lab).toBe('Aux dips lestés, en octobre');
    expect(c.chiffre).toMatchObject({ v: 18, avant: '+', unite: 'kg' });
  });
  test('calisthénie : « Aux tractions » / 11 / « ton meilleur enchaînement » ; les tonnes deviennent des reps', () => {
    const b = bilan(moisDe((k) => [['tractions', null, 8 + k], ['tractions', 0, 7], ['tractions', 0, 6]]), { ordre: ['tractions'] });
    expect(b.tete.mode).toBe('reps');
    expect(b.reps.poidsDuCorps).toBe(4 * 21 + 6);
    expect(b.reps.chargees).toBe(0);
    const e = ecrans(b);
    expect(cles(e)).toEqual(['charge', 'reps', 'plaque']);
    const c = e[0];
    expect(c.lab).toBe('Aux tractions, en octobre');
    expect(c.chiffre).toMatchObject({ v: 11, unite: 'reps' });
    expect(c.txt).toEqual(['ton meilleur enchaînement']);
    expect(e[1].chiffre.v).toBe(90);
    expect(JSON.stringify(e)).not.toMatch(/kg|soulevées/);
    expect(e[2].plaque.cases[0]).toEqual({ k: 'Enchaîné', g: '90 reps' });
  });
  test('un peu de lest ne fait pas basculer : reps chargées > reps au poids du corps → tonnes', () => {
    const b = bilan(moisDe(() => [['tractions', 0, 5], ['dips_lestes', 20, 10], ['dips_lestes', 20, 10]]), { ordre: ['dips_lestes'] });
    expect(b.reps.poidsDuCorps).toBe(20);
    expect(b.reps.chargees).toBe(80);
    expect(b.tete.mode).toBe('tonnes');
  });
  test('l’assistance et l’élastique ne comptent ni en reps au poids du corps ni en reps chargées, et ne portent pas la charge', () => {
    const b = bilan(moisDe(() => [['tractions_assistees', 20, 8], ['tractions_assistees', 20, 8], ['tractions_assistees', 20, 8]]), { ordre: ['tractions_assistees'] });
    expect([b.reps.poidsDuCorps, b.reps.chargees]).toEqual([0, 0]);
    expect(b.chargeMois).toBeNull();
  });
  test('l’objet des tonnes (§1.2) sous les tonnes, sans « En … : N t » ni légende', () => {
    const e = ecrans(bilan(moisDe(() => [['squat_barre', 200, 10], ['squat_barre', 200, 10], ['squat_barre', 200, 10]]), { ordre: BARRE }));
    const t = e.find((x) => x.cle === 'tonnes');
    expect(JSON.stringify(t.txt)).toMatch(/≈ \d+ /);
    expect(JSON.stringify(t)).not.toMatch(/légende|≈ [\d,]+ t\b|En 20/);
  });
  test('un mois vide : l’écran « vide » seul', () => {
    const e = ecrans(bilan([]));
    expect(cles(e)).toEqual(['vide']);
    expect(e[0].titre).toBe('Aucune série de travail en octobre.');
  });
});

describe('le plancher du mois (§3) : records, charge, tonnes ou reps, sinon ni story ni annonce', () => {
  test('rien de ces quatre (des séries sans aucune rep, aucun record) : `sousPlancher`, la story dit « vide » comme un mois vide', () => {
    const b = bilan(moisDe(() => [['tractions_assistees', null, 0]]), { ordre: ['tractions_assistees'] });
    expect(b.tete).toBeNull();
    if (!b.vide) expect(b.sousPlancher).toBe(true);
    expect(cles(ecrans(b))).toEqual(['vide']);
  });
  test('un mois de tractions assistées dit ses reps, jamais « 0 t » (BIL-5)', () => {
    const b = bilan(moisDe(() => [['tractions_assistees', null, 8]]), { ordre: ['tractions_assistees'] });
    expect(b.sousPlancher).toBe(false);
    expect(b.tete).toMatchObject({ mode: 'reps', reps: 32 });
    expect(cles(ecrans(b))).toEqual(['reps', 'plaque']);
    expect(JSON.stringify(ecrans(b))).not.toMatch(/\b0 (t|kg|reps)\b/);
  });
  test('un seul record suffit à lever le plancher (`nRecords` ← `faits.recordsDuMois`)', () => {
    expect(bilan(moisDe(() => [['tractions_assistees', null, 8]]), { ordre: ['tractions_assistees'], nRecords: 1 }).sousPlancher).toBe(false);
  });
  test('un mois vide n’est pas « sous le plancher » ; l’année n’a pas ce drapeau', () => {
    expect(bilan([]).sousPlancher).toBe(false);
    expect(Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026), aujourdhui: '2026-12-31', seances: moisDe(lourd), exercices: CAT, pesees: [] }).sousPlancher).toBe(false);
  });
  test('un mois avec des tonnes n’est pas sous le plancher, même sans record', () => {
    expect(bilan(moisDe(lourd), { ordre: [] }).sousPlancher).toBe(false);
  });
});

describe('câblage : l’annonce du mois lit `faits.recordsDuMois` ; le bloc dit des reps', () => {
  test('app.js : `annonceAutorisee` — un record au moins et hors plancher, UNE lecture de `faits.recordsDuMois`', () => {
    const src = lire('app.js');
    expect(src).toMatch(/function annonceAutorisee\(p\)[\s\S]{0,400}!b\.sousPlancher && faits\.recordsDuMois\(corpus\(\), p\.cle\)\.length > 0/);
    expect(src).toMatch(/annonceDejaVue\(uid, x\.periode\) && annonceAutorisee\(x\.periode\)/);
  });
  test('faits.js : le nombre de records du plancher vient de `recordsDuMois` (aucun recompte)', () => {
    expect(lire('faits.js')).toMatch(/nRecords: o\.avecOrdre && periode\.type === 'mois' \? recordsDuMois\(c, periode\.cle\)\.length : 0/);
  });
  test('le bloc du mois de Progression : « N reps » à la place de « N séries de travail »', () => {
    const rendu = lire('rendu.js'), app = lire('app.js');
    expect(rendu).toMatch(/v\.reps \? grand\(v\.reps\) \+ ' ' \+ M\(\)\.uniteReps\(v\.reps\) : 'Aucune série de travail'/);
    expect(rendu).not.toMatch(/' de travail' : 'Aucune série de travail'/);
    expect(app).toMatch(/reps: bm\.reps\.reps,/);
    expect(app).not.toMatch(/series: bm\.reps\.series/);
  });
});
