/** @jest-environment node */
//
// 98 — LE BILAN DU MOIS (la SAISON a été retirée le 12/12/2026) (BILANS-V1, décisions du 14-15/10/2026, maquette `maquette-saison-mois-v1.html`).
// Le même moteur que l'année (`bilans.js`), le même lecteur (`annee.js`) ; seule la fenêtre change. Des fixtures
// SYNTHÉTIQUES : un mois de moins de 3 semaines, la reprise du contenu de l'ancien bilan du mois.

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

describe('12/12/2026 — la saison est retirée du moteur (décision d’Aurélien : « Retirer la saison »)', () => {
  test('DISCRIMINANT — plus de période de saison, plus de nom de saison, plus de saison d’un jour', () => {
    expect(Bilans.periodeDeLaSaison).toBeUndefined();
    expect(Bilans.saisonDuJour).toBeUndefined();
    expect(Bilans.nomDeSaison).toBeUndefined();
    expect(Bilans.SAISONS).toBeUndefined();
    expect(Profil.phaseAuJour).toBeUndefined();   // son seul lecteur était le nom de la saison
    expect(Profil.phaseDe).toBeDefined();         // la phase du profil, elle, sert ailleurs
  });
  test('le bilan d’un mois ne porte plus « semaine par semaine »', () => {
    expect(bilan(Bilans.periodeDuMois('2026-09'), semaines('2026-09-03', '2026-09-24', () => [['squat_barre', 120, 5]])).semaines).toBeUndefined();
  });
  test('le lecteur ne sait plus lire une période de saison : aucun écran de saison', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/annee.js'), 'utf8');
    expect(src).not.toMatch(/'saison'|periodeDeLaSaison|nomDeSaison|ecransDePeriode|barresDesSemaines/);
    expect(typeof Annee.titreDe).toBe('function');
  });
  // `periodeDemandee` (app.js) lue telle quelle : `?bilan=AAAA-MM` ouvre le mois, `?bilan=AAAA-saison` n'ouvre RIEN (repli : l'app normale).
  const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const periodeDemandeeAvec = (recherche, actif) => {
    const m = APP.match(/^  function periodeDemandee\b[\s\S]*?^  }/m);
    if (!m) throw new Error('introuvable : periodeDemandee');
    return require('vm').runInNewContext(m[0] + '; periodeDemandee();', { rechercheAuChargement: recherche, garde: { active: actif }, Bilans });
  };
  test('DISCRIMINANT — `?bilan=2026-automne` (et toute saison) n’ouvre aucune période ; `?bilan=2026-10` ouvre le mois', () => {
    ['2026-automne', '2026-hiver', '2026-printemps', '2026-ete'].forEach((c) => expect(periodeDemandeeAvec('?bilan=' + c, true)).toBeNull());
    expect(periodeDemandeeAvec('?bilan=2026-10', true).cle).toBe('2026-10');
    expect(periodeDemandeeAvec('?bilan=2026-10', false)).toBeNull();   // hors production seulement
  });
  test('DISCRIMINANT — aucune annonce de saison, aucun bloc de saison, aucune lecture de la phase pour un nom de saison (sources lues)', () => {
    const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/' + f), 'utf8');
    expect(APP).not.toMatch(/periodeDeLaSaison|saisonDuJour|nomDeSaison|titreDeSaison|saisonDuSommaire|phaseAuJour|Ta saison/);
    expect(lire('rendu.js')).not.toMatch(/blocSaison|bloc-saison|vue\.saison/);
    expect(lire('profil.js')).not.toMatch(/phaseAuJour/);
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
    expect(pl.cases.map((c) => c.k)).toEqual(['Soulevé', 'Squat', 'Records']);
    expect(pl.cases[1]).toMatchObject({ g: '129\u00a0kg', p: 'ta charge la plus lourde' });
    expect(pl.cases[2]).toEqual({ k: 'Records', g: '5' });
    // Q56 B (23/12/2026) — des minutes de cardio : une case de plus ; sans cardio, aucune.
    const avec = Annee.ecrans({ bilan: Object.assign({}, b, { cardio: 95 }), qui: '', jeu: null, records: RECORDS });
    expect(avec.filter((x) => x.cle === 'plaque')[0].plaque.cases[3]).toEqual({ k: 'Cardio', g: '1 h 35' });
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
describe('136 — F5 : le bilan et la médaille, un seul périmètre de record', () => {
  const Modele = require('../../v2/js/modele.js');
  const PRESSE = { slug: 'presse_a_cuisses', nom: 'Presse à cuisses', equipement: 'machine', mesure: 'charge_reps',
    muscles_primaires: ['quadriceps'], muscles_secondaires: [] };
  const s24 = seance('2024-03-14', [['presse_a_cuisses', 200, 8]]);
  const s25 = seance('2025-11-13', [['presse_a_cuisses', 180, 8]]);
  const s26 = seance('2026-09-10', [['presse_a_cuisses', 190, 8]]);
  const toutes = [s24, s25, s26];
  const automne = Bilans.periodeDuMois('2026-09');
  const b = Bilans.bilanDeLaPeriode({ periode: automne, aujourdhui: '2026-09-30', seances: toutes, exercices: CAT.concat([PRESSE]),
    pesees: [], paris: [], salle: { jours: 0, minutes: 0 } });
  const medaille = Modele.recordsBattus(toutes.slice(0, 2).map((s) => ({ debut: s.jour, series: s.series })),
    { debut: s26.jour, series: s26.series }, 0, Modele.optionsDeRecord(PRESSE)).records.filter((r) => r.type === 'charge_max')[0];

  test('DISCRIMINANT — la médaille du 10/09/2026 salue 190, contre 180 (11/2025) : 2024 est hors de sa fenêtre', () => {
    expect(medaille).toMatchObject({ valeur: 190, ancien: 180 });
  });
  test('DISCRIMINANT — le bilan dit le MÊME record : 190 kg, au-dessus de 180 (pas de 200, hors de la fenêtre)', () => {
    expect(b.records.filter((r) => r.slug === 'presse_a_cuisses').map((r) => [r.charge, r.avant, r.jour]))
      .toEqual([[medaille.valeur, medaille.ancien, '2026-09-10']]);
  });
  test('une barre garde toute la vie : un squat à 200 en 2024 tait un 190 de septembre', () => {
    const sq = [seance('2024-03-14', [['squat_barre', 200, 3]]), seance('2025-11-13', [['squat_barre', 180, 3]]),
      seance('2026-09-10', [['squat_barre', 190, 3]])];
    const bs = Bilans.bilanDeLaPeriode({ periode: automne, aujourdhui: '2026-09-30', seances: sq, exercices: CAT,
      pesees: [], paris: [], salle: { jours: 0, minutes: 0 } });
    expect(bs.records).toEqual([]);
  });
  test('le bilan passe par la fonction de la médaille (`Modele.recordsDeLExercice`), pas une seconde règle', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/bilans.js'), 'utf8');
    expect(src).toMatch(/Mo\(\)\.recordsDeLExercice\(pour, jour, Mo\(\)\.optionsDeRecord\(index\[slug\] \|\| null\)\)\.lourde/);
  });
});


// ══ PR 6 des mots (14/11/2026) — LA STORY NOMME SA PÉRIODE : « ce mois-ci » / « cette année » seulement si la période
// contient aujourd'hui (`vue.aujourdhui`). CONFIGURATIONS DISCRIMINANTES : le même mois lu le mois d'après (J = 11/10/2026 pour
// septembre, J = 20/09/2026 pendant), une année écoulée (la story 2025 s'ouvre toute l'année 2026), une semaine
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

  test('un mois vide dit sa période (« en septembre »), pas « ce mois-ci » quand il est fini', () => {
    expect(lire(sept, [], '2026-10-11').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail en septembre.');
    expect(lire(sept, [], '2026-09-20').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail ce mois-ci.');
  });

  test('l’année : la story 2025 ouverte en 2026 dit « en 2025 » (jamais « cette année »), la 2026 ouverte en 2026 dit « cette année »', () => {
    const e25 = lire(Bilans.periodeDeLAnnee(2025), [], '2026-02-10');
    expect(e25.find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail en 2025.');
    expect(lire(Bilans.periodeDeLAnnee(2026), [], '2026-12-20').find((x) => x.cle === 'vide').titre).toBe('Aucune série de travail cette année.');
    const s = semaines('2025-01-02', '2025-03-01', () => [['squat_barre', 100, 5]]);
    const jeu = { debut: { niveau: { niveau: 3 }, succes: { nombre: 4 } }, fin: { niveau: { niveau: 7 }, succes: { nombre: 10 } } };
    expect(JSON.stringify(lire(Bilans.periodeDeLAnnee(2025), s, '2026-02-10', { jeu }).find((x) => x.cle === 'jeu').lignes)).toMatch(/6 succès gagnés en 2025/);
  });
});
