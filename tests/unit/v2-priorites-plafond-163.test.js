/** @jest-environment node */
//
// Décision 163 (03/12/2026) puis 23/12/2026 — LES PRIORITÉS À LA CRÉATION DU PROGRAMME : une priorité de zone ajoute jusqu'à deux séries directes par semaine,
// à l'endroit où la semaine les tient, ou dit pourquoi elle n'en ajoute pas ; l'exercice prioritaire passe en tête de sa séance.
const fs = require('fs');
const path = require('path');

const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8').replace(/pompes_pic\b/g, 'pompes_pike'));
let G, Q, T, S, E;
beforeAll(() => {
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  require('../../v2/js/palier.js');
  require('../../v2/js/moteur.js');
  require('../../v2/js/profil.js');
  G = require('../../v2/js/generateur.js');
  require('../../v2/js/autre-sport.js');
  Q = require('../../v2/js/questionnaire.js');
  T = require('../../v2/js/construction-par-cibles.js');
  E = require('../../v2/js/equilibres.js');
  S = globalThis.THSemaine;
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
// 23/12/2026 — une priorité de ZONE se sert sur la semaine construite (`THCibles.servirLesPriorites`), pour tous les buts : ni le générateur ni les cibles ne la lisent.
const semaine = (cat, e) => G.generer(cat, Object.assign({}, e, { priorites: [] }));
const servir = (cat, e) => { const avant = semaine(cat, e), r = T.servirLesPriorites(avant, { catalogue: cat, entree: e }); return { avant, apres: r.routines, servies: r.servies, manques: r.manques }; };
const ZONES = ['quadriceps', 'fessiers_ischios', 'mollets', 'dos', 'poitrine', 'epaules', 'bras', 'tronc'];
const muscles = (zone) => S.ZONES.filter((z) => z.cle === zone)[0].muscles;
// Les séries DIRECTES (muscle principal) d'une zone.
const directes = (cat, rs, zone) => rs.reduce((n, rt) => n + rt.exercices.filter((x) => (cat[x.exercise_slug].muscles_primaires || []).some((m) => muscles(zone).includes(m)))
  .reduce((m, x) => m + x.series, 0), 0);

describe('163 et 23/12/2026 — une priorité ajoute 1 à 2 séries directes par semaine, ou dit pourquoi', () => {
  const cat = catalogue();
  const profil = (objectif, jours, zones, o) => Object.assign({ jours, objectif, materiel: 'salle_complete', phase: 'maintien', anciennete: '3_a_5_ans', faits: {}, ecartes: [], priorites: zones }, o || {});

  test('tous les buts de salle × 2 à 6 séances × 8 zones : la zone reçoit des séries, ou `manques` porte sa cause ; jamais de silence', () => {
    ['force', 'muscle', 'les_deux', 'forme'].forEach((objectif) => [2, 3, 4, 5, 6].forEach((jours) => ZONES.forEach((zone) => {
      const e = profil(objectif, jours, [zone]), r = servir(cat, e), gagne = directes(cat, r.apres, zone) - directes(cat, r.avant, zone);
      if (r.servies[zone]) expect({ objectif, jours, zone, gagne: gagne >= 1 }).toEqual({ objectif, jours, zone, gagne: true });
      else expect(r.manques.map((m) => m.zone)).toEqual([zone]);
      expect(r.servies[zone] || 0).toBeLessThanOrEqual(2 * T.PRIORITE_PAR_SEMAINE);   // au-delà de 2 : seulement un muscle de la zone ramené au plancher de 4
    })));
  });

  test('la poitrine en Muscle est servie à toutes les fréquences (avant : rien à 3 et 5 séances)', () => {
    [2, 3, 4, 5, 6].forEach((jours) => expect(servir(cat, profil('muscle', jours, ['poitrine'])).servies.poitrine).toBeGreaterThan(0));
  });

  test('une priorité ne casse pas l’équilibre : aucun rapport tirage/poussée ou chaîne/quadriceps de plus sous la marche', () => {
    ['muscle', 'les_deux'].forEach((objectif) => [3, 4, 5].forEach((jours) => ZONES.forEach((zone) => {
      const r = servir(cat, profil(objectif, jours, [zone]));
      expect(E.rapportsSousLaMarche(r.apres, cat).length).toBeLessThanOrEqual(E.rapportsSousLaMarche(r.avant, cat).length);
    })));
  });

  test('chaque zone a son compte : deux priorités sont servies toutes les deux', () => {
    const r = servir(cat, profil('muscle', 4, ['quadriceps', 'poitrine']));
    expect(r.servies.quadriceps).toBeGreaterThan(0);
    expect(r.servies.poitrine).toBeGreaterThan(0);
  });

  test('en sèche, aucune série de plus, et la cause est dite', () => {
    const r = servir(cat, profil('muscle', 4, ['bras'], { phase: 'seche' }));
    expect(r.apres).toEqual(r.avant);
    expect(r.manques).toEqual([{ zone: 'bras', cause: 'seche' }]);
  });

  // EPG-3 (24/12/2026) — « en sèche, je garde toutes tes séries » se disait d'une zone qui n'en avait aucune.
  test('en sèche, une zone choisie que rien ne travaille reçoit sa place ; celles qui sont travaillées ne bougent pas', () => {
    const r = servir(cat, profil('force', 2, ['tronc', 'poitrine'], { phase: 'seche' }));
    expect(directes(cat, r.avant, 'tronc')).toBe(0);
    expect(directes(cat, r.apres, 'tronc')).toBeGreaterThan(0);
    expect(directes(cat, r.apres, 'poitrine')).toBe(directes(cat, r.avant, 'poitrine'));
    expect(r.manques).toEqual([{ zone: 'poitrine', cause: 'seche' }]);
  });

  test('« Fessiers et ischios » garde ou reçoit un hip thrust (T02 Q31), à 3 séances comme à 4', () => {
    [3, 4].forEach((jours) => expect(servir(cat, profil('muscle', jours, ['fessiers_ischios'])).apres.some((rt) => rt.exercices.some((x) => x.motif === 'hip_thrust'))).toBe(true));
  });

  test('l’exercice prioritaire passe toujours en tête de sa séance ; sa série de plus se sert sur la semaine entière', () => {
    const rs = G.generer(cat, entree('profil_a_3j_force_prio_souleve'));
    const avec = rs.filter((rt) => rt.exercices.some((x) => x.exercise_slug === 'souleve_de_terre_barre'));
    expect(avec.length).toBeGreaterThan(0);
    avec.forEach((rt) => expect(rt.exercices[0].exercise_slug).toBe('souleve_de_terre_barre'));
    const total = (x) => x.reduce((n, rt) => n + rt.exercices.reduce((m, l) => m + l.series, 0), 0);
    const e = entree('profil_a_3j_force_prio_souleve', { priorites: ['squat_barre'] });
    expect(total(G.generer(cat, e))).toBe(total(semaine(cat, e)));
    const s = global.THCibles.servirLesPriorites(G.generer(cat, e), { catalogue: cat, entree: e });
    expect(s.servies.squat_barre).toBe(1);   // un seul passage du squat dans ce gabarit
    expect(total(s.routines)).toBeGreaterThan(total(semaine(cat, e)));
  });
});

describe('163 — l’aide de la question des priorités', () => {
  const voix = (phase) => Q.vueDe('priorites', { rep: Object.assign(Q.reponsesInitiales({}, {}), { phase }), aDesSeances: true, faits: null }).voix;
  test('« 2 au plus. » hors sèche ; la phrase de la sèche ne change pas', () => {
    expect(voix('maintien')).toBe('2 au plus.');
    expect(voix('seche')).toMatch(/^En sèche, je garde surtout tes charges/);
  });
});
