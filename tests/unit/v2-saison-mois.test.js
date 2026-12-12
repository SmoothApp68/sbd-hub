/** @jest-environment node */
//
// 98 — LES BILANS DE SAISON ET DE MOIS (BILANS-V1, décisions du 14-15/10/2026, maquette `maquette-saison-mois-v1.html`).
// Le même moteur que l'année (`bilans.js`), le même lecteur (`annee.js`) ; seule la fenêtre change. Des fixtures
// SYNTHÉTIQUES : chaque saison et chaque phase, un mois de moins de 3 semaines, le passage de décembre à l'hiver de
// l'année suivante (l'hiver 2026 = déc. 2026 → févr. 2027), la reprise du contenu de l'ancien bilan du mois.

process.env.TZ = 'Europe/Paris';

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');   // 136 (F5) — la fenêtre de la médaille (`plancherDuMateriel`), comme dans index.html
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/poids.js');   // 246 — `Bilans` lit `THPoids.poidsAutourDe`, comme dans index.html
const Profil = require('../../v2/js/profil.js');
const Bilans = require('../../v2/js/bilans.js');
const Annee = require('../../v2/js/annee.js');

const CAT = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['ischio_jambiers'], muscles_secondaires: [] },
  { slug: 'developpe_couche_halteres', nom: 'Développé Couché (Haltère)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] }
];
let n = 0;
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, titre: 'Haut', series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x[0],
    charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i + 1 })) };
}
// Une séance par semaine (le jeudi, ou le jour donné) de `de` à `a`.
function semaines(de, a, fn) {
  const out = [];
  let k = 0;
  for (let d = new Date(de + 'T12:00:00Z'); d <= new Date(a + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7)) {
    out.push(seance(d.toISOString().slice(0, 10), fn(k++)));
  }
  return out;
}
const bilan = (periode, seances, aujourdhui, autres) => Bilans.bilanDeLaPeriode(Object.assign({ periode,
  aujourdhui: aujourdhui || periode.fin, seances, exercices: CAT, pesees: [], paris: [], salle: { jours: 0, minutes: 0 } }, autres || {}));

describe('98 — les saisons météorologiques', () => {
  test('chaque saison, ses bornes et la saison d’avant', () => {
    const p = (c) => { const x = Bilans.periodeDeLaSaison(c); return [x.debut, x.fin, x.precedente.cle, x.precedente.debut, x.precedente.fin]; };
    expect(p('2026-printemps')).toEqual(['2026-03-01', '2026-05-31', '2025-hiver', '2025-12-01', '2026-02-28']);
    expect(p('2026-ete')).toEqual(['2026-06-01', '2026-08-31', '2026-printemps', '2026-03-01', '2026-05-31']);
    expect(p('2026-automne')).toEqual(['2026-09-01', '2026-11-30', '2026-ete', '2026-06-01', '2026-08-31']);
    // L'hiver 2026 = décembre 2026 → février 2027 ; l'hiver 2027 finit un 29 février.
    expect(p('2026-hiver')).toEqual(['2026-12-01', '2027-02-28', '2026-automne', '2026-09-01', '2026-11-30']);
    expect(Bilans.periodeDeLaSaison('2027-hiver').fin).toBe('2028-02-29');
    expect(Bilans.periodeDeLaSaison('2026-ete').precedente.libelle).toBe('le printemps');
    expect(Bilans.periodeDeLaSaison('2026-11')).toBeNull();
  });
  test('la saison d’un jour : décembre ouvre l’hiver, janvier et février sont l’hiver de l’année d’avant', () => {
    expect(Bilans.saisonDuJour('2026-11-30')).toBe('2026-automne');
    expect(Bilans.saisonDuJour('2026-12-01')).toBe('2026-hiver');
    expect(Bilans.saisonDuJour('2027-01-15')).toBe('2026-hiver');
    expect(Bilans.saisonDuJour('2027-02-28')).toBe('2026-hiver');
    expect(Bilans.saisonDuJour('2027-03-01')).toBe('2027-printemps');
    expect(Bilans.saisonDuJour('2027-06-01')).toBe('2027-ete');
  });
  test('DISCRIMINANT — le nom suit la phase ; l’hiver est « Winter Arc » pour tout le monde', () => {
    const t = {};
    ['hiver', 'printemps', 'ete', 'automne'].forEach((s) => {
      t[s] = ['prise_de_masse', 'seche', 'maintien'].map((ph) => Bilans.nomDeSaison(s, ph));
    });
    expect(t).toEqual({
      hiver: ['Winter Arc', 'Winter Arc', 'Winter Arc'],
      printemps: ['Spring Bulk', 'Summer Prep', 'Spring Arc'],
      ete: ['Summer Bulk', 'Summer Shred', 'Summer Arc'],
      automne: ['Bulk Season', 'Fall Cut', 'Fall Arc']
    });
  });
  test('la phase au début de la saison : vide = maintien ; commencée après le début = le défaut', () => {
    const debut = '2026-09-01';
    expect(Bilans.nomDeSaison('automne', Profil.phaseAuJour({ phase: null }, debut))).toBe('Fall Arc');
    expect(Bilans.nomDeSaison('automne', Profil.phaseAuJour({ phase: 'maintien', phase_depuis: '2026-05-01T08:00:00Z' }, debut))).toBe('Fall Arc');
    expect(Bilans.nomDeSaison('automne', Profil.phaseAuJour({ phase: 'prise_de_masse', phase_depuis: '2026-08-20T08:00:00Z' }, debut))).toBe('Bulk Season');
    expect(Bilans.nomDeSaison('automne', Profil.phaseAuJour({ phase: 'seche' }, debut))).toBe('Fall Cut');
    expect(Bilans.nomDeSaison('automne', Profil.phaseAuJour({ phase: 'seche', phase_depuis: '2026-10-02T08:00:00Z' }, debut))).toBe('Fall Arc');
  });
});

describe('98 — la saison : comparaison, semaines, records', () => {
  const ETE = semaines('2026-06-04', '2026-08-27', () => [['squat_barre', 120, 5], ['squat_barre', 95, 8], ['developpe_couche_barre', 100, 5],
    ['souleve_de_terre_barre', 160, 3]]);
  const AUTOMNE = semaines('2026-09-03', '2026-11-26', (k) => [['squat_barre', k === 6 ? 145 : 125, 5],
    ['developpe_couche_barre', 100, 5], ['souleve_de_terre_barre', 170, 3], ['squat_barre', 100, k === 6 ? 20 : 8]]);
  const p = Bilans.periodeDeLaSaison('2026-automne');
  const b = bilan(p, ETE.concat(AUTOMNE));
  test('contre l’été, et les tonnes seules comparées', () => {
    expect(b.versus.mode).toBe('precedente');
    expect(b.versus.libelle).toBe('l’été');
    const kg = (l) => Bilan.volumeKg([].concat(...l.map((s) => s.series)));
    expect(b.tonnes.kg).toBe(kg(AUTOMNE));
    expect(b.tonnes.avant).toBe(kg(ETE));
    expect(b.tonnes.ecart).toBe(kg(AUTOMNE) - kg(ETE));
  });
  test('semaine par semaine : des lundis, la plus lourde', () => {
    expect(b.semaines.liste[0].lundi).toBe('2026-08-31');
    expect(b.semaines.liste.every((x) => new Date(x.lundi + 'T12:00:00Z').getUTCDay() === 1)).toBe(true);
    expect(b.semaines.plusLourde.lundi).toBe('2026-10-12');
  });
  test('les records : les nouvelles charges max seulement (le couché égale l’été : pas de record)', () => {
    expect(b.records.map((r) => [r.slug, r.charge, r.avant])).toEqual([
      ['souleve_de_terre_barre', 170, 160], ['squat_barre', 145, 120]]);
  });
  test('les écrans de la saison, dans l’ordre de la maquette ; « À la salle » juste après les tonnes', () => {
    const bs = bilan(p, ETE.concat(AUTOMNE), null, { salle: { jours: 13, minutes: 13 * 75 }, paris: [{ jour: '2026-10-01', predite: 5, observee: 5 }] });
    const e = Annee.ecrans({ bilan: bs, qui: 'aurel_br', nom: 'Fall Arc', jeu: null, aujourdhui: '2026-11-20' });   // PR 6 : la saison est en cours → « cet automne »
    expect(e.map((x) => x.cle)).toEqual(['tonnes', 'salle', 'semaines', 'exercice', 'records', 'avance', 'plaque']);
    expect(e[0].titre).toBe('Fall Arc');
    expect(e[0].lab).toBe('septembre → novembre 2026');
    expect(e[0].note).toMatch(/^\+[\d,]+\st par rapport à l’été$/);
    expect(JSON.stringify(e[0].txt)).toMatch(/soulevées cet automne/);
    // À la salle : un fait, jamais comparé.
    expect(JSON.stringify(e[1])).not.toMatch(/[+−→]|l’été|comme|qu’/);
    const plaque = e[e.length - 1].plaque;
    expect(plaque.an).toBe('Fall Arc 2026');
    expect(JSON.stringify(plaque)).not.toMatch(/pari|coach/i);
    expect(Annee.titreDe({ bilan: bs, nom: 'Fall Arc' })).toBe('Fall Arc 2026');
  });
  test('le passage de décembre à l’hiver de l’année suivante : déc. 2026 et févr. 2027 dans « l’hiver 2026 »', () => {
    const h = Bilans.periodeDeLaSaison('2026-hiver');
    const s = AUTOMNE.concat(semaines('2026-12-03', '2027-02-25', () => [['squat_barre', 150, 3]]));
    const bh = bilan(h, s, '2027-03-02');
    expect(bh.versus.mode).toBe('precedente');
    expect(bh.versus.libelle).toBe('l’automne');
    expect(bh.tonnes.kg).toBe(13 * 450);
    expect(bh.records.map((r) => r.charge)).toEqual([150]);
    const e = Annee.ecrans({ bilan: bh, qui: '', nom: Bilans.nomDeSaison('hiver', 'prise_de_masse'), jeu: null });
    expect(e[0].lab).toBe('décembre 2026 → février 2027');
    expect(e[e.length - 1].plaque.an).toBe('Winter Arc 2026');
  });
});

describe('98 — le mois', () => {
  const SEPT = semaines('2026-09-03', '2026-09-24', () => [['squat_barre', 120, 5], ['developpe_couche_barre', 100, 5]]);
  test('DISCRIMINANT — moins de 3 semaines de données : les faits seuls, aucune comparaison', () => {
    const p = Bilans.periodeDuMois('2026-10');
    const deux = [seance('2026-10-01', [['squat_barre', 130, 5]]), seance('2026-10-08', [['squat_barre', 130, 5]])];
    const b = bilan(p, SEPT.concat(deux));
    expect(b.versus.mode).toBe('aucune');
    expect(b.versus.semainesDeDonnees).toBe(2);
    expect(b.tonnes.ecart).toBeNull();
    expect(b.avance).toBeNull();
    const e = Annee.ecrans({ bilan: b, qui: '', jeu: null, records: [], paris: null });
    expect(e[0].note).toBeUndefined();
    expect(JSON.stringify(e)).not.toMatch(/sur septembre|par rapport à septembre|qu’en septembre|comme en septembre/);
  });
  test('3 semaines de données : le moteur compare toujours, MAIS le mois ne montre plus l’écart (BILANS-V2 §3 : ni note, ni « par rapport à »)', () => {
    const p = Bilans.periodeDuMois('2026-10');
    const trois = semaines('2026-10-01', '2026-10-15', () => [['squat_barre', 130, 5], ['developpe_couche_barre', 100, 5]]);
    const b = bilan(p, SEPT.concat(trois));
    expect(b.versus.mode).toBe('precedente');
    expect(b.versus.libelle).toBe('septembre');
    const e = Annee.ecrans({ bilan: b, qui: '', jeu: null, records: [], paris: null });
    expect(e[0].note).toBeUndefined();
    expect(JSON.stringify(e)).not.toMatch(/par rapport|comme en|qu’en septembre|[+−][\d,]+\st/);
  });
  test('janvier se compare à décembre de l’année d’avant', () => {
    const p = Bilans.periodeDuMois('2027-01');
    expect([p.precedente.debut, p.precedente.fin, p.precedente.libelle]).toEqual(['2026-12-01', '2026-12-31', 'décembre']);
  });
});

describe('98 — DISCRIMINANT : la story du mois reprend tout l’ancien bilan du mois', () => {
  const p = Bilans.periodeDuMois('2026-10');
  const s = semaines('2026-09-03', '2026-09-24', () => [['squat_barre', 120, 5]])
    .concat(semaines('2026-10-01', '2026-10-29', (k) => [['squat_barre', 125 + k, 5], ['developpe_couche_barre', 100, 5],
      ['developpe_couche_halteres', 40, 8]]));
  const b = bilan(p, s, '2026-10-31', { salle: { jours: 5, minutes: 300 }, ordre: ['squat_barre', 'developpe_couche_barre', 'developpe_couche_halteres'],
    nRecords: 5,
    paris: [{ jour: '2026-10-01', predite: 5, observee: 5 }, { jour: '2026-10-08', predite: 5, observee: 4 },
            { jour: '2026-09-20', predite: 5, observee: 5 }] });
  const RECORDS = [1, 2, 3, 4, 5].map((k) => ({ nom: 'Squat (Barre)', mesure: (125 + k) + ' kg × 5', seanceId: 's' + k, debut: '2026-10-0' + k }));
  const e = Annee.ecrans({ bilan: b, qui: 'aurel_br', jeu: null, records: RECORDS });
  const de = (cle) => e.filter((x) => x.cle === cle)[0];
  test('BILANS-V2 §3 — les écrans, dans l’ordre : records, charge, tonnes, plaque (ni salle, ni semaines, ni muscle, ni exercice, ni avance)', () => {
    expect(e.map((x) => x.cle)).toEqual(['records', 'charge', 'tonnes', 'plaque']);
  });
  test('le volume (tonnes) sans note d’écart ; la charge : le premier exercice de l’ordre, sans comparaison', () => {
    expect(de('tonnes').chiffre.v).toBe(Math.round(b.tonnes.kg / 100) / 10);
    expect(de('tonnes').note).toBeUndefined();
    expect(de('charge').lab).toBe('Au squat, en octobre');
    expect(de('charge').chiffre).toMatchObject({ v: 129, unite: 'kg' });
    expect(JSON.stringify(de('charge').txt)).toBe('["ta charge la plus lourde, sur une série de travail"]');
    expect(JSON.stringify(de('charge'))).not.toMatch(/vie|avant|En 20|record/i);
  });
  test('les records du mois : les trois premiers, « et 2 autres », et tous au toucher', () => {
    const r = de('records');
    expect(r.lab).toBe('Tes records d’octobre');
    expect(r.lignes.map((l) => l.v)).toEqual(['126 kg × 5', '127 kg × 5', '128 kg × 5']);
    expect(JSON.stringify(r.txt)).toContain('2 autres');
    expect(r.bouton).toEqual({ action: 'records', texte: 'Tous les records du mois' });
  });
  test('les paris du coach ne sont plus un écran du mois (29/11/2026) : ni carte, ni jauge, ni « Le détail des paris »', () => {
    expect(de('coach')).toBeUndefined();
    expect(JSON.stringify(e)).not.toMatch(/pari|Le détail des paris|jauge/i);
  });
  test('la plaque : tonnes, charge, nombre de records ; ni « séries de travail », ni « Plus gros progrès », ni « muscle »', () => {
    const pl = de('plaque').plaque;
    expect(JSON.stringify(e)).not.toMatch(/\d+\s*séances?/);
    expect(JSON.stringify(pl)).not.toMatch(/pari|coach|séries? de travail|Plus gros progrès|[Mm]uscle/);
    expect(pl.an).toBe('Octobre 2026');
    expect(pl.cases.map((c) => c.k)).toEqual(['Soulevé', 'Charge la plus lourde', 'Records']);
    expect(pl.cases[1]).toMatchObject({ g: '129\u00a0kg', p: 'Squat' });
    expect(pl.cases[2]).toEqual({ k: 'Records', g: '5' });
    // 226 — les records du mois en « charge × reps », sous la grille (3 au plus).
    expect(pl.lignes.length).toBe(3);
    expect(pl.lignes.every((l) => /×/.test(l.v) && !!l.n)).toBe(true);
  });
});

// 119 (audit du 16/10/2026, F1/F3/F10) — Aurélien, 16/10 : « Pour l'exercice du mois, le tapis ne devrait pas
// apparaître. » Le tapis à chaque séance, le squat deux fois : avant, le tapis gagnait (« 0 reps »).
describe('119 — l’exercice du mois : en reps, classé par ses reps, « 1 rep » au singulier', () => {
  const CAT119 = CAT.concat([
    { slug: 'tapis_roulant', nom: 'Tapis de Course', equipement: 'machine', charge: 'aucune', mesure: 'distance_temps',
      muscles_primaires: [], muscles_secondaires: [] },
    { slug: 'planche', nom: 'Planche', equipement: null, charge: 'aucune', mesure: 'temps',
      muscles_primaires: ['abdominaux'], muscles_secondaires: [] }
  ]);
  const p = Bilans.periodeDuMois('2026-10');
  const s = semaines('2026-10-01', '2026-10-29', (k) => [['tapis_roulant', null, null], ['planche', null, null],
    k < 2 ? ['squat_barre', 100, 10] : ['developpe_couche_barre', 80, k === 4 ? 1 : 2]]);
  s.forEach((x) => { x.series[0].duree_s = 600; x.series[0].distance_m = 1000; x.series[1].duree_s = 60; });
  const b = Bilans.bilanDeLaPeriode({ periode: p, aujourdhui: '2026-10-31', seances: s, exercices: CAT119, pesees: [],
    paris: [], salle: { jours: 5, minutes: 300 } });
  const e = Annee.ecrans({ bilan: b, qui: '', jeu: null, records: [], paris: null });
  // BILANS-V2 §3 : l'écran « exercice du mois » est retiré ; le classement (moteur) reste, la plaque d'un mois sans record le dit.
  test('le squat (20 reps en 2 séances) devant le couché (5 reps en 3 séances) ; ni tapis ni planche', () => {
    expect(b.exercices.map((x) => [x.slug, x.reps])).toEqual([['squat_barre', 20], ['developpe_couche_barre', 5]]);
    expect(e.filter((x) => x.cle === 'exercice')).toEqual([]);
    const pl = e.filter((x) => x.cle === 'plaque')[0].plaque;
    expect(pl.titreLignes).toBe('Tes exercices du mois');
    expect(pl.lignes.map((l) => l.v)).toEqual(['20 reps', '5 reps']);
    expect(JSON.stringify(e)).not.toMatch(/Tapis|Planche|(^|[^0-9])0 reps/);
  });
  test('F10 : un exercice à 1 rep se dit « 1 rep »', () => {
    const un = Bilans.bilanDeLaPeriode({ periode: p, aujourdhui: '2026-10-31', exercices: CAT119, pesees: [], paris: [],
      salle: { jours: 1, minutes: 60 }, seances: [seance('2026-10-02', [['squat_barre', 100, 1]])] });
    const x = Annee.ecrans({ bilan: un, qui: '', jeu: null, records: [], paris: null }).filter((y) => y.cle === 'plaque')[0].plaque;
    expect(x.lignes.map((l) => l.v)).toEqual(['1 rep']);
  });
});

// 29/11/2026 (« Les paris en coulisse ») — l'app ne compose plus aucun compte des paris sur la story ni sur le bloc de Progression :
// un seul compte, depuis le début, à Profil › À propos de ton coach (`faits.parisDuCoach`).
describe('124 — les paris du mois : plus de fil de période (app.js)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  test('ni `paris_verifies` ni `paris_tenus` ; ni `vue.paris`, ni `bm.coach`', () => {
    expect(src).not.toMatch(/paris_verifies|paris_tenus/);
    expect(src).not.toMatch(/vue\.paris\b/);
    expect(src).not.toMatch(/bm\.coach|bilan\.coach/);
    expect(src).toMatch(/var bm = bilanPeriode\(Bilans\.periodeDuMois\(mois\)\);/);
  });
});

// 136 (audit du 16/10/2026, F5) — UN SEUL PÉRIMÈTRE DE RECORD. La presse du bilan : 200 × 8 en 2024, 180 × 8 en 11/2025,
// 190 × 8 le 10/09/2026. Une machine : la médaille compare aux 12 mois avant la série (180) et salue 190 ; la saison
// lisait toute la vie (200) et taisait le record. Elles lisent maintenant la même fenêtre, par la même fonction.
describe('136 — F5 : la saison et la médaille, un seul périmètre de record', () => {
  const Modele = require('../../v2/js/modele.js');
  const PRESSE = { slug: 'presse_a_cuisses', nom: 'Presse à cuisses', equipement: 'machine', mesure: 'charge_reps',
    muscles_primaires: ['quadriceps'], muscles_secondaires: [] };
  const s24 = seance('2024-03-14', [['presse_a_cuisses', 200, 8]]);
  const s25 = seance('2025-11-13', [['presse_a_cuisses', 180, 8]]);
  const s26 = seance('2026-09-10', [['presse_a_cuisses', 190, 8]]);
  const toutes = [s24, s25, s26];
  const automne = Bilans.periodeDeLaSaison('2026-automne');
  const b = Bilans.bilanDeLaPeriode({ periode: automne, aujourdhui: '2026-11-30', seances: toutes, exercices: CAT.concat([PRESSE]),
    pesees: [], paris: [], salle: { jours: 0, minutes: 0 } });
  const medaille = Modele.recordsBattus(toutes.slice(0, 2).map((s) => ({ debut: s.jour, series: s.series })),
    { debut: s26.jour, series: s26.series }, 0, Modele.optionsDeRecord(PRESSE)).records.filter((r) => r.type === 'charge_max')[0];

  test('DISCRIMINANT — la médaille du 10/09/2026 salue 190, contre 180 (11/2025) : 2024 est hors de sa fenêtre', () => {
    expect(medaille).toMatchObject({ valeur: 190, ancien: 180 });
  });
  test('DISCRIMINANT — la saison dit le MÊME record : 190 kg, au-dessus de 180 (pas de 200, hors de la fenêtre)', () => {
    expect(b.records.filter((r) => r.slug === 'presse_a_cuisses').map((r) => [r.charge, r.avant, r.jour]))
      .toEqual([[medaille.valeur, medaille.ancien, '2026-09-10']]);
  });
  test('une barre garde toute la vie : un squat à 200 en 2024 tait un 190 de l’automne', () => {
    const sq = [seance('2024-03-14', [['squat_barre', 200, 3]]), seance('2025-11-13', [['squat_barre', 180, 3]]),
      seance('2026-09-10', [['squat_barre', 190, 3]])];
    const bs = Bilans.bilanDeLaPeriode({ periode: automne, aujourdhui: '2026-11-30', seances: sq, exercices: CAT,
      pesees: [], paris: [], salle: { jours: 0, minutes: 0 } });
    expect(bs.records).toEqual([]);
  });
  test('la saison passe par la fonction de la médaille (`Modele.recordsDeLExercice`), pas une seconde règle', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/bilans.js'), 'utf8');
    expect(src).toMatch(/Mo\(\)\.recordsDeLExercice\(pour, jour, Mo\(\)\.optionsDeRecord\(index\[slug\] \|\| null\)\)\.lourde/);
  });
});


// ══ PR 6 des mots (14/11/2026) — LA STORY NOMME SA PÉRIODE : « ce mois-ci » / « cet été » / « cette année » seulement si la période
// contient aujourd'hui (`vue.aujourdhui`). CONFIGURATIONS DISCRIMINANTES : le même mois lu le mois d'après (J = 11/10/2026 pour
// septembre, J = 20/09/2026 pendant), une saison écoulée, une année écoulée (la story 2025 s'ouvre toute l'année 2026), une semaine
// à cheval sur deux mois (du 28 sept. au 4 oct.).
describe('PR 6 — la story nomme sa période (B1 à B9)', () => {
  const txt = (x) => (x ? JSON.stringify(x.txt) : '');
  const lire = (periode, seances, J, vue) => {
    const b = bilan(periode, seances, J < periode.fin ? J : periode.fin);
    return Annee.ecrans(Object.assign({ bilan: b, qui: '', jeu: null, records: [], paris: null, aujourdhui: J }, vue || {}));
  };
  const SEPT = semaines('2026-09-03', '2026-09-24', () => [['squat_barre', 120, 5], ['developpe_couche_barre', 100, 5]]);
  const AOUT = semaines('2026-08-06', '2026-08-27', () => [['squat_barre', 110, 5]]);
  const sept = Bilans.periodeDuMois('2026-09');

  test('septembre ouvert le 11/10 : « en septembre » partout, jamais « ce mois-ci » ; aucune comparaison à août', () => {
    const e = lire(sept, AOUT.concat(SEPT), '2026-10-11', { paris: { phrase: null } });
    const tout = JSON.stringify(e);
    expect(tout).not.toMatch(/ce mois-ci|cette saison|cette année/);
    expect(txt(e.find((x) => x.cle === 'tonnes'))).toMatch(/soulevées en septembre/);
    expect(e.find((x) => x.cle === 'tonnes').note).toBeUndefined();   // BILANS-V2 §3 : plus d'écart au mois
    expect(tout).not.toMatch(/par rapport à/);
  });

  test('septembre ouvert PENDANT septembre (J = 20/09) : « ce mois-ci »', () => {
    const e = lire(sept, AOUT.concat(SEPT), '2026-09-20');
    expect(txt(e.find((x) => x.cle === 'tonnes'))).toMatch(/soulevées ce mois-ci/);
  });

  test('un mois ou une saison vides disent leur période (« en septembre », « en été »), pas « ce mois-ci » / « cette saison »', () => {
    expect(lire(sept, [], '2026-10-11').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail en septembre.');
    expect(lire(sept, [], '2026-09-20').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail ce mois-ci.');
    expect(lire(Bilans.periodeDeLaSaison('2026-ete'), [], '2026-10-11').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail en été.');
    expect(lire(Bilans.periodeDeLaSaison('2026-ete'), [], '2026-07-15').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail cet été.');
  });

  test('une saison écoulée : « soulevées en été » ; pendant la saison : « cet été » (et « cet hiver » à cheval sur deux années)', () => {
    const ete = Bilans.periodeDeLaSaison('2026-ete');
    const s = semaines('2026-06-04', '2026-08-27', () => [['squat_barre', 120, 5]]);
    expect(txt(lire(ete, s, '2026-10-11').find((x) => x.cle === 'tonnes'))).toMatch(/soulevées en été/);
    expect(txt(lire(ete, s, '2026-08-27').find((x) => x.cle === 'tonnes'))).toMatch(/soulevées cet été/);
    const hiver = Bilans.periodeDeLaSaison('2026-hiver');
    const h = semaines('2026-12-03', '2027-02-25', () => [['squat_barre', 150, 3]]);
    expect(txt(lire(hiver, h, '2027-01-20').find((x) => x.cle === 'tonnes'))).toMatch(/soulevées cet hiver/);
    expect(txt(lire(hiver, h, '2027-03-02').find((x) => x.cle === 'tonnes'))).toMatch(/soulevées en hiver/);
  });

  test('l’année : la story 2025 ouverte en 2026 dit « en 2025 » (jamais « cette année »), la 2026 ouverte en 2026 dit « cette année »', () => {
    const e25 = lire(Bilans.periodeDeLAnnee(2025), [], '2026-02-10');
    expect(e25.find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail en 2025.');
    expect(lire(Bilans.periodeDeLAnnee(2026), [], '2026-12-20').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail cette année.');
    const s = semaines('2025-01-02', '2025-03-01', () => [['squat_barre', 100, 5]]);
    const jeu = { debut: { niveau: { niveau: 3 }, succes: { nombre: 4 } }, fin: { niveau: { niveau: 7 }, succes: { nombre: 10 } } };
    expect(JSON.stringify(lire(Bilans.periodeDeLAnnee(2025), s, '2026-02-10', { jeu }).find((x) => x.cle === 'jeu').lignes)).toMatch(/6 succès gagnés en 2025/);
  });

  test('B6 — (la saison ; le mois n’a plus cet écran) la semaine la plus lourde : « semaine du 14 sept. » (entière) ; à cheval : les jours comptés seuls', () => {
    const automne = Bilans.periodeDeLaSaison('2026-automne');
    const lourde = (jours) => {
      const seances = jours.map(([j, kg]) => seance(j, [['squat_barre', kg, 5]]));
      const b = bilan(automne, seances, '2026-11-30');
      return { b, e: Annee.ecrans({ bilan: b, qui: '', jeu: null, records: [], paris: null, aujourdhui: '2026-12-11' }) };
    };
    // Semaine entière du 14 au 20 : la plus lourde.
    const a = lourde([['2026-09-15', 200], ['2026-09-17', 200], ['2026-09-22', 100]]);
    expect(a.b.semaines.plusLourde.tronquee).toBe(false);
    expect(txt(a.e.find((x) => x.cle === 'semaines'))).toMatch(/semaine du 14\u00a0sept\., /);
    // La semaine du 31 août au 6 sept. : seuls les jours de septembre comptent dans l'automne (du 1er au 6).
    const c = lourde([['2026-09-02', 200], ['2026-09-04', 200], ['2026-09-15', 100]]);
    expect(c.b.semaines.plusLourde).toMatchObject({ lundi: '2026-08-31', du: '2026-09-01', au: '2026-09-06', tronquee: true });
    expect(txt(c.e.find((x) => x.cle === 'semaines'))).toMatch(/du 1er au 6\u00a0sept\., /);
    expect(txt(c.e.find((x) => x.cle === 'semaines'))).not.toMatch(/semaine du|comptés/);
  });
});
