/** @jest-environment node */
//
// 95 — LES ÉCRANS DE « TON ANNÉE » (`v2/js/annee.js`, `ecrans`) : ce que l'écran et l'image disent, mis en mots
// depuis le bilan (`THBilans`). Jamais le nombre de séances de l'année, jamais une comparaison sans données ; les
// heures et les jours à la salle (97) : un écran exigé, jamais comparé.

process.env.TZ = 'Europe/Paris';

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');   // 136 (F5) — la fenêtre de la médaille (`plancherDuMateriel`), comme dans index.html
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/poids.js');   // 246 — `Bilans` lit `THPoids.poidsAutourDe`, comme dans index.html
const Bilans = require('../../v2/js/bilans.js');
const Annee = require('../../v2/js/annee.js');

const CAT = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['ischio_jambiers'], muscles_secondaires: [] },
  { slug: 'curl_halteres', nom: 'Curl (Haltère)', equipement: 'haltere', mesure: 'charge_reps', muscles_primaires: ['biceps'], muscles_secondaires: [] }
];
let n = 0;
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, titre: 'Bas A', series: series.map((x, i) => ({ id: id + i, session_id: id, exercise_slug: x[0],
    charge_kg: x[1], reps: x[2], type_serie: 'travail', rang: i })) };
}
function semaines(de, a, fn) {
  const out = [];
  let k = 0;
  for (let d = new Date(de + 'T12:00:00Z'); d <= new Date(a + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 7)) {
    out.push(seance(d.toISOString().slice(0, 10), fn(k++)));
  }
  return out;
}
const tout = (ecrans) => JSON.stringify(ecrans);
const bilan = (seances, aujourdhui) => Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026),
  aujourdhui: aujourdhui || '2026-12-31', seances, exercices: CAT, pesees: [], paris: [] });

describe('95 — les écrans de l’année pleine', () => {
  // 52 séances de barres en 2025 et en 2026, plus UNE séance de curl en 2026 : 53 séances, aucun exercice à 53.
  const s = semaines('2025-01-02', '2025-12-25', () => [['squat_barre', 120, 5], ['squat_barre', 100, 8],
    ['developpe_couche_barre', 100, 5], ['souleve_de_terre_barre', 160, 3]])
    .concat(semaines('2026-01-01', '2026-12-24', (k) => [['squat_barre', 130, 5], ['squat_barre', 110, 8],
      ['developpe_couche_barre', 100, 5], ['souleve_de_terre_barre', k === 3 ? 170 : 165, 3]]))
    .concat([seance('2026-06-06', [['curl_halteres', 14, 12]])]);
  const e = Annee.ecrans({ bilan: bilan(s), qui: 'aurel_br', jeu: null });
  test('Q56 B (23/12/2026) — le cardio de l’année ferme l’écran des muscles, en 2D comme en 3D ; rien sans cardio', () => {
    const vue = (cardio) => ({ bilan: Object.assign({}, bilan(s), { cardio }), qui: '', jeu: null });
    const plat = (cardio) => Annee.ecrans(vue(cardio)).find((x) => x.cle === 'muscle');
    const relief = (cardio) => Annee.ecrans3D(vue(cardio)).contenu.find((x) => x.cle === 'muscle');
    expect(plat(1240).lignes.slice(-1)[0]).toEqual({ n: 'Cardio', v: '20 h 40' });
    expect(relief(1240).donnees.suite).toMatch(/\. Et 20 h 40 de cardio\.$/);
    expect(relief(1240).image.txt[0]).toMatch(/\. Et 20 h 40 de cardio\.$/);
    expect(JSON.stringify([plat(null), relief(null)])).not.toMatch(/cardio/i);
  });
  const cles = e.map((x) => x.cle);
  test('l’ordre de la maquette, la plaque en dernier', () => {
    expect(cles).toEqual(['ouverture', 'tonnes', 'mois', 'reps', 'profil', 'muscle', 'exercice', 'seance', 'barres',
                          'avance', 'plaque']);
    expect(e[e.length - 1].d).toBe(0);
  });
  test('⚠️ jamais le nombre de séances de l’année (53)', () => {
    expect(tout(e)).not.toMatch(/\b53\b/);
    expect(e.find((x) => x.cle === 'exercice').txt[0][0]).toBe('52 séances');
  });
  test('les barres : la plus lourde de ta vie, l’écart à 2025', () => {
    const b = e.find((x) => x.cle === 'barres');
    expect(b.chiffre.v).toBe(170);
    expect(b.txt[0]).toBe('ta charge la plus lourde, sur une série de travail. La plus lourde de ta vie.');
    expect(b.lignes).toEqual([{ n: 'Squat (Barre)', v: '120 → ', em: '130\u00a0kg' },
                              { n: 'Développé Couché (Barre)', v: '100\u00a0kg, comme en 2025' }]);
    expect(b.total.map((x) => (Array.isArray(x) ? x[0] : x)).join('')).toBe(
      'Squat, couché et soulevé ensemble : 400\u00a0kg, 20 de plus qu’en 2025.');
  });
  test('ce qui a le plus avancé, et la plaque sans le coach', () => {
    const a = e.find((x) => x.cle === 'avance');
    expect(a.titre).toBe('Squat (Barre)');
    const p = e.find((x) => x.cle === 'plaque').plaque;
    expect(p.qui).toBe('aurel_br');
    expect(p.cases.map((c) => c.k)).toEqual(['Soulevé', 'Soulevé de Terre', 'Exercices qui progressent',
      'Squat, couché, soulevé', 'Plus gros progrès', 'Muscle de l’année']);
    expect(tout(p)).not.toMatch(/pari|coach/i);
  });
  test('le profil : quatre lignes (mot · fourchette), un titre qui nomme la bande la plus fournie', () => {
    const p = e.find((x) => x.cle === 'profil');
    expect(p.titre).toBe('Surtout force, 5 reps ou moins.');
    expect(p.lignes.map((l) => l.v)).toEqual(['75\u00a0% · Force · 5 reps ou moins', '25\u00a0% · Mix · 6 à 8 reps',
                                               '0\u00a0% · Muscle · 9 à 12 reps', '0\u00a0% · Longues séries · 13 reps et plus']);
    expect(p.barre4).toEqual([75, 25, 0, 0]);
    expect(p.lignes.map((l) => l.pastille)).toEqual(['rouge', 'or', 'bleu', 'vert']);
  });
  test('le profil : « Surtout muscle, 9 à 12 reps. » ; jamais « plutôt », jamais « léger »', () => {
    const s2 = semaines('2026-01-01', '2026-12-24', () => [['squat_barre', 100, 5], ['curl_halteres', 14, 10], ['curl_halteres', 14, 12],
      ['curl_halteres', 14, 15], ['developpe_couche_barre', 80, 8]]);
    const p = Annee.ecrans({ bilan: bilan(s2), qui: '', jeu: null }).find((x) => x.cle === 'profil');
    expect(p.titre).toBe('Surtout muscle, 9 à 12 reps.');
    expect(JSON.stringify(p)).not.toMatch(/plutôt|léger/i);
  });
  test('le profil : à égalité, le titre dit le fait chiffré, sans « plutôt »', () => {
    const s3 = semaines('2026-01-01', '2026-12-24', () => [['squat_barre', 100, 5], ['squat_barre', 100, 5], ['curl_halteres', 14, 12],
      ['curl_halteres', 14, 12]]);
    const p = Annee.ecrans({ bilan: bilan(s3), qui: '', jeu: null }).find((x) => x.cle === 'profil');
    expect(p.titre).toBe('À égalité : 5 reps ou moins et 9 à 12 reps.');
    expect(p.titre).not.toMatch(/plutôt|surtout/i);
  });
});

describe('95 — moins de 2 mois de données : les faits seulement', () => {
  const s = semaines('2026-10-01', '2026-10-29', () => [['squat_barre', 100, 5], ['developpe_couche_barre', 80, 5],
    ['souleve_de_terre_barre', 120, 5]]);
  const e = Annee.ecrans({ bilan: bilan(s, '2026-10-30'), qui: '', jeu: null });
  test('⚠️ aucune comparaison : ni flèche, ni « comme », ni « de plus »', () => {
    expect(tout(e)).not.toMatch(/→|comme |de plus|de moins|2025|début d’année/);
    expect(e.map((x) => x.cle)).not.toContain('avance');
  });
});

describe('95 — le jeu, le coach, une année vide', () => {
  test('l’écran du jeu lit l’état du jeu', () => {
    const s = semaines('2026-01-01', '2026-03-01', () => [['squat_barre', 100, 5]]);
    const e = Annee.ecrans({ bilan: bilan(s), jeu: { debut: { niveau: { niveau: 3 }, succes: { nombre: 4 } },
                                                     fin: { niveau: { niveau: 7 }, succes: { nombre: 10 } } } });
    const j = e.find((x) => x.cle === 'jeu');
    expect(j.chiffre).toMatchObject({ v: 7, avant: 'Niveau ' });
    // PR 6 des mots : sans jour J, la période est NOMMÉE (« en 2026 ») ; « cette année » seulement si J est dans l'année.
    expect(j.lignes[0].v).toBe('6 succès gagnés en 2026');
    const pendant = Annee.ecrans({ bilan: bilan(s), aujourdhui: '2026-06-15', jeu: { debut: { niveau: { niveau: 3 }, succes: { nombre: 4 } },
                                                                                  fin: { niveau: { niveau: 7 }, succes: { nombre: 10 } } } });
    expect(pendant.find((x) => x.cle === 'jeu').lignes[0].v).toBe('6 succès gagnés cette année');
  });
  test('une année sans série : un seul écran après l’ouverture', () => {
    const e = Annee.ecrans({ bilan: bilan([]), jeu: null });
    expect(e.map((x) => x.cle)).toEqual(['ouverture', 'vide']);
  });
});

describe('97 — l’écran des heures et des jours à la salle', () => {
  const s = semaines('2025-01-02', '2025-12-25', () => [['squat_barre', 120, 5]])
    .concat(semaines('2026-01-01', '2026-12-24', () => [['squat_barre', 130, 5]]));
  const avec = (salle) => Annee.ecrans({ bilan: Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026),
    aujourdhui: '2026-12-31', seances: s, exercices: CAT, pesees: [], paris: [], salle }), objectif: 'force', qui: '', jeu: null });
  const texte = (t) => t.map((x) => (Array.isArray(x) ? x[0] : x)).join('');
  test('⚠️ exigé, juste après les tonnes, avec l’équivalence', () => {
    const e = avec({ jours: 180, minutes: 260 * 60 });
    const cles = e.map((x) => x.cle);
    expect(cles.indexOf('salle')).toBe(cles.indexOf('tonnes') + 1);
    const sa = e.find((x) => x.cle === 'salle');
    expect(sa.chiffre).toMatchObject({ v: 260, unite: 'h' });
    expect(texte(sa.txt)).toBe('sur 180 jours. ≈ 11 jours entiers sous la barre.');
  });
  test('⚠️ jamais comparé : ni écart, ni flèche, ni l’année d’avant (même quand elle existe)', () => {
    const sa = JSON.stringify(avec({ jours: 180, minutes: 260 * 60 }).find((x) => x.cle === 'salle'));
    expect(sa).not.toMatch(/[+−→↑↗↘↓]|de plus|de moins|comme|2025|qu’en|avant/);
  });
  test('sans aucune fin : les jours seuls ; peu d’heures : pas d’équivalence', () => {
    expect(avec({ jours: 12, minutes: 0 }).find((x) => x.cle === 'salle').chiffre).toMatchObject({ v: 12, unite: 'jours' });
    expect(texte(avec({ jours: 20, minutes: 30 * 60 }).find((x) => x.cle === 'salle').txt)).toBe('sur 20 jours.');
  });
});

describe('245 — aux haltères la charge notée est la PAIRE : l’image de l’année l’écrit comme partout, la charge notée', () => {
  const s = semaines('2025-01-02', '2025-12-25', () => [['curl_halteres', 60, 8], ['squat_barre', 120, 5]])
    .concat(semaines('2026-01-01', '2026-12-24', () => [['curl_halteres', 80, 8], ['squat_barre', 130, 5]]));
  const b = bilan(s);
  const e = Annee.ecrans({ bilan: Object.assign({}, b, { records: [
    { slug: 'curl_halteres', nom: 'Curl (Haltère)', charge: 80, avant: 60, jour: '2026-03-05' },
    { slug: 'squat_barre', nom: 'Squat (Barre)', charge: 130, avant: 120, jour: '2026-03-05' }] }), qui: 'aurel_br', jeu: null });
  test('une barre garde sa charge, sans « 2 × » (la saison et ses records de charge sont retirés)', () => {
    const barres = e.find((x) => x.cle === 'barres');
    expect(barres.chiffre).toMatchObject({ v: 130, unite: 'kg' });   // la barre garde sa charge ; le curl à 80 (la paire) ne la dépasse pas
    expect(tout(e).replace(/\u00a0/g, ' ')).toMatch(/130 kg/);
    expect(tout(e)).not.toMatch(/2 × /);
  });
});

describe('BILANS-V2 §1.2 — l’année ET le mois lisent la même phrase d’objet (`tonnes.objet.phrase`)', () => {
  const gros = (jour) => [seance(jour, [['squat_barre', 100, 100], ['squat_barre', 100, 100]])];
  const texte = (t) => (t || []).map((x) => (Array.isArray(x) ? x[0] : x)).join('');
  test('le mois : « ≈ 3 éléphants », plus « éléphant d’Afrique » en dur ni « à peu près »', () => {
    const p = Bilans.periodeDuMois('2026-12');
    const b = Bilans.bilanDeLaPeriode({ periode: p, aujourdhui: '2026-12-31', seances: gros('2026-12-03'), exercices: CAT, pesees: [], paris: [] });
    const t = Annee.ecrans({ bilan: b, qui: '', jeu: null }).find((x) => x.cle === 'tonnes');
    expect(b.tonnes.objet.phrase).toBe('≈ 3 éléphants');
    expect(texte(t.txt)).toContain('≈ 3 éléphants');
    expect(texte(t.txt)).not.toMatch(/d’Afrique|à peu près/i);
  });
  test('l’année : la même phrase, rendue par le moteur', () => {
    const b = bilan(gros('2026-12-03'), '2026-12-31');
    const t = Annee.ecrans({ bilan: b, qui: '', jeu: null }).find((x) => x.cle === 'tonnes');
    expect(texte(t.txt)).toBe(b.tonnes.objet.phrase + '.');
  });
  test('sous 2 t, pas d’équivalence', () => {
    const b = bilan([seance('2026-12-03', [['squat_barre', 100, 10]])], '2026-12-31');
    expect(b.tonnes.objet).toBeNull();
    expect(Annee.ecrans({ bilan: b, qui: '', jeu: null }).find((x) => x.cle === 'tonnes').txt).toBeNull();
  });
});
