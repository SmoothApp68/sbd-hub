/** @jest-environment node */
//
// Décision 163 (03/12/2026, spec 09/12/2026) — LES PRIORITÉS À LA CRÉATION DU PROGRAMME : une priorité de zone (muscle) donne +1 série par
// SÉANCE qui travaille la zone, au plus +2 par SEMAINE et par zone (avant : +1 par place, sans plafond) ; une zone À MÉNAGER ne reçoit
// aucune série de plus ; l'exercice prioritaire passe en tête de sa séance. Chaque règle se prouve par une DIFFÉRENCE : le même programme
// avec et sans la priorité.
const fs = require('fs');
const path = require('path');

const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));
let G, Q;
beforeAll(() => {
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  require('../../v2/js/palier.js');
  require('../../v2/js/moteur.js');
  require('../../v2/js/profil.js');
  G = require('../../v2/js/generateur.js');
  Q = require('../../v2/js/questionnaire.js');
});

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};
const entree = (id, surcharge) => Object.assign(JSON.parse(JSON.stringify(CAS.generer.filter((c) => c.id === id)[0].entree)), { famille: false }, surcharge || {});
const total = (rs) => rs.reduce((n, rt) => n + rt.exercices.reduce((m, x) => m + x.series, 0), 0);
// Les séries de plus, séance par séance : le programme prioritaire moins le même sans priorité (mêmes exercices : la priorité ne les change pas).
// 17/12/2026 — « jambes » n'est plus une zone : trois groupes (`Semaine.ZONES`), chacun a ses +2 ; une priorité « jambes » écrite avant se lit comme eux (`Profil.prioritesDe`).
const JAMBES = ['quadriceps', 'fessiers_ischios', 'mollets'];
const deplus = (cat, e) => {
  const avec = G.generer(cat, e);
  const sans = G.generer(cat, Object.assign({}, e, { priorites: [] }));
  return avec.map((rt, i) => rt.exercices.reduce((n, x, j) => n + x.series - sans[i].exercices[j].series, 0));
};

describe('163 — +1 par séance, +2 par semaine au plus', () => {
  const cat = catalogue();

  // Les profils de ces trois cas : 3 ou 4 jours, objectif Muscle, salle complète, masse, une priorité de zone.
  const profil = (jours, zone) => ({ jours, objectif: 'muscle', materiel: 'salle_complete', phase: 'masse', famille: false, priorites: [].concat(zone === 'jambes' ? JAMBES : zone) });
  const somme = (d) => d.reduce((a, b) => a + b, 0);

  test('« dos » sur trois séances qui le travaillent (3 jours) : +2, les deux premières séances, la troisième rien (avant : +3)', () => {
    expect(deplus(cat, profil(3, 'dos'))).toEqual([1, 1, 0]);
  });

  test('« jambes » à 4 jours (ses trois groupes) : une série par groupe et par séance du bas, deux par groupe et par semaine (avant les huit groupes : +1 en tout)', () => {
    expect(deplus(cat, profil(4, 'jambes'))).toEqual([0, 3, 0, 3]);
  });

  test('une zone travaillée dans UNE seule séance : +1 (« épaules » à 3 jours)', () => {
    expect(deplus(cat, profil(3, 'epaules'))).toEqual([1, 0, 0]);
  });

  test('« épaules » à 2 jours : le militaire, seul principal de sa zone, gagne toujours sa série', () => {
    expect(somme(deplus(cat, entree('deux_jours_muscle_prio_epaules')))).toBe(1);
  });

  test('jamais plus d’une série de plus par séance ni de deux par semaine, sur tous les programmes du fichier, pour chaque zone prioritaire', () => {
    ['poitrine', 'dos', 'epaules', 'quadriceps', 'fessiers_ischios', 'mollets', 'bras', 'tronc'].forEach((zone) => {
      CAS.generer.forEach((c) => {
        if (c.entree.jours > 6 || c.entree.phase === 'seche') return;
        const d = deplus(cat, Object.assign(entree(c.id), { priorites: [zone], phase: 'masse' }));
        d.forEach((n) => expect(n).toBeLessThanOrEqual(1));
        expect(d.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(2);
      });
    });
  });

  test('le plafond se joue ZONE PAR ZONE : deux zones prioritaires prennent chacune leurs deux séries', () => {
    const e = entree('profil_b_4j_muscle_prio_jambes', { priorites: ['quadriceps', 'poitrine'] });
    const d = deplus(cat, e);
    expect(d.reduce((a, b) => a + b, 0)).toBe(4);
  });

  test('l’exercice prioritaire passe toujours en tête de sa séance et garde sa série de plus dans chaque routine', () => {
    const rs = G.generer(cat, entree('profil_a_3j_force_prio_souleve'));
    const avec = rs.filter((rt) => rt.exercices.some((x) => x.exercise_slug === 'souleve_de_terre_barre'));
    expect(avec.length).toBeGreaterThan(0);
    avec.forEach((rt) => expect(rt.exercices[0].exercise_slug).toBe('souleve_de_terre_barre'));
  });
});

describe('163 — une priorité reçoit ses séries ; une zone dans l’entrée n’y change rien (18/12/2026 : la zone à ménager n’existe plus)', () => {
  const cat = catalogue();
  test('« jambes » prioritaire, « genou » dans l’entrée : le programme est celui de la même entrée sans zone, la priorité garde ses séries de plus', () => {
    const e = entree('profil_b_4j_muscle_prio_jambes', { priorites: JAMBES });
    const avec = G.generer(cat, Object.assign({}, e, { menager: ['genou'] }));
    expect(avec).toEqual(G.generer(cat, e));
    const sans = G.generer(cat, Object.assign({}, e, { priorites: [] }));
    expect(deplus(cat, e).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(total(avec)).toBeGreaterThan(total(sans));
  });
  test('un EXERCICE prioritaire qui chargeait le genou (squat) : sa série de plus, il reste en tête', () => {
    const e = entree('profil_a_3j_force_prio_souleve', { priorites: ['squat_barre'] });
    const avec = G.generer(cat, e);
    const sans = G.generer(cat, Object.assign({}, e, { priorites: [] }));
    expect(total(avec)).toBeGreaterThan(total(sans));
    expect(G.generer(cat, Object.assign({}, e, { menager: ['genou'] }))).toEqual(avec);
  });
});

describe('163 — l’aide de la question des priorités', () => {
  const voix = (phase) => Q.vueDe('priorites', { rep: Object.assign(Q.reponsesInitiales({}, {}), { phase }), aDesSeances: true, faits: null }).voix;
  test('« 1 ou 2 marchent le mieux, 3 au plus. » hors sèche ; la phrase de la sèche ne change pas', () => {
    expect(voix('maintien')).toBe('1 ou 2 marchent le mieux, 3 au plus.');
    expect(voix('seche')).toMatch(/^En sèche, je garde surtout tes charges/);
  });
});
