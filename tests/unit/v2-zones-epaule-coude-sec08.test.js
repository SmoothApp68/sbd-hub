/** @jest-environment node */
//
// SEC-08 (décision 107, Q6, 03/12/2026) — L'ÉPAULE MÉNAGÉE AJOUTE LES DIPS ; LE COUDE MÉNAGÉ AJOUTE LES TRACTIONS ET LE TIRAGE VERTICAL.
// Pas le développé incliné. Une place qui charge la zone garde son exercice et toutes ses séries, sans série lourde (`menage`).
const fs = require('fs');
const path = require('path');
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));

require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
const G = require('../../v2/js/generateur.js');

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};
const base = { jours: 4, objectif: 'muscle', materiel: 'salle_complete', famille: false };
const lignes = (rs, motif) => rs.reduce((l, rt) => l.concat(rt.exercices.filter((x) => x.motif === motif)), []);

describe('SEC-08 — le coude ménagé : tractions et tirage vertical', () => {
  test('la lecture en séance : tractions, poulie, machine, élastique, et les places de la calisthénie', () => {
    ['tractions', 'tirage_poitrine_poulie', 'tirage_poitrine_machine', 'tirage_vertical_elastique', 'traction_negative', 'tractions_leste']
      .forEach((s) => expect(G.zonesQueChargeLExercice(s, ['coude'])).toEqual(['coude']));
  });
  test('le programme généré : les places du tirage vertical sont ménagées (aucune série lourde), toutes leurs séries restent', () => {
    const cat = catalogue();
    const sans = G.generer(cat, Object.assign({ menager: [] }, base));
    const avec = G.generer(cat, Object.assign({ menager: ['coude'] }, base));
    const a = lignes(avec, 'tirage_vertical'), s = lignes(sans, 'tirage_vertical');
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBe(s.length);
    a.forEach((x, i) => { expect(x.menage).toBe(true); expect(x.zone).not.toBe('lourd'); expect(x.series).toBe(s[i].series); expect(x.exercise_slug).toBe(s[i].exercise_slug); });
  });
  test('l’aperçu nomme les tractions ou le tirage', () => {
    const cat = catalogue();
    const e = Object.assign({ menager: ['coude'] }, base);
    const rs = G.generer(cat, e);
    const z = G.phrasesDeLApercu(rs, e, (x) => x, rs.length).zones;
    expect(z.join(' ')).toMatch(/Tu ménages ton coude : .*(tractions|tirage_poitrine_poulie)/);
  });
  test('le développé incliné n’est pas ménagé par le coude', () => {
    ['developpe_couche_incline_haltere', 'developpe_couche_incline_barre', 'chest_press_incline_machine'].forEach((s) => expect(G.zonesQueChargeLExercice(s, ['coude'])).toEqual([]));
    const incl = lignes(G.generer(catalogue(), Object.assign({ menager: ['coude', 'epaule'] }, base)), 'incline');
    expect(incl.length).toBeGreaterThan(0);
    incl.forEach((x) => expect(x.menage).toBe(false));
  });
});

describe('SEC-08 — l’épaule ménagée : tous les dips', () => {
  test('la lecture en séance : chaque variante de dips, y compris celles que la calisthénie ne connaît pas', () => {
    ['dips_torse', 'dips_triceps', 'dips_banc', 'machine_dips_assis', 'dips_triceps_lestes', 'dips_negatif']
      .forEach((s) => expect(G.zonesQueChargeLExercice(s, ['epaule'])).toEqual(['epaule']));
  });
  test('les dips ne sont pas lus avec un genou ou un dos ménagés', () => {
    expect(G.zonesQueChargeLExercice('dips_triceps', ['genou', 'dos', 'hanche'])).toEqual([]);
  });
  test('le développé incliné n’est pas ménagé par l’épaule', () => {
    expect(G.zonesQueChargeLExercice('developpe_couche_incline_haltere', ['epaule'])).toEqual([]);
  });
  test('les dips sont dans l\u2019épaule ET dans le coude (décisions 107 et 168)', () => {
    expect(G.CHARGE_ZONE.epaule).toContain('dips');
    expect(G.CHARGE_ZONE.coude).toContain('dips');
  });
});

describe('Décision 168 — le coude ménagé lit tous les dips', () => {
  test('la lecture en séance : dips triceps, au banc, torse, machine, lestés', () => {
    ['dips_triceps', 'dips_banc', 'dips_torse', 'machine_dips_assis', 'dips_triceps_lestes', 'dips_anneaux']
      .forEach((s) => expect(G.zonesQueChargeLExercice(s, ['coude'])).toEqual(['coude']));
  });
  // Le catalogue de test n'a aucun dips et aucune place du gabarit n'en choisit : le chemin réel est le programme DÉDUIT (`habiller`, 66D).
  test('un coude à ménager : une ligne de dips déduite est ménagée (aucune série lourde), toutes ses séries restent', () => {
    ['dips_triceps', 'dips_banc'].forEach((slug) => {
      const l = { exercise_slug: slug, series: 4, reps: 5, chauffes: 1 };
      const avec = G.habiller({}, l, { objectif: 'muscle', menager: ['coude'], priorites: [] });
      const sans = G.habiller({}, l, { objectif: 'muscle', menager: [], priorites: [] });
      expect(avec.motif).toBe('dips');
      expect(avec.menage).toBe(true);
      expect(avec.series).toBe(4);
      expect(avec.reps).toBeGreaterThan(5);        // les reps d'un secondaire au moins : plus de série lourde
      expect(sans.menage).toBe(false);
      expect(sans.reps).toBe(5);
    });
  });
  test('témoin : sans zone, les dips ne sont pas lus ; un genou ou un dos ménagés non plus', () => {
    ['dips_triceps', 'dips_banc'].forEach((s) => { expect(G.zonesQueChargeLExercice(s, [])).toEqual([]); expect(G.zonesQueChargeLExercice(s, ['genou', 'dos'])).toEqual([]); });
  });
});

describe('SEC-08 — témoin : sans zone à ménager, rien ne change', () => {
  test('aucune lecture, aucun exercice ménagé', () => {
    ['dips_triceps', 'tractions', 'tirage_poitrine_poulie'].forEach((s) => expect(G.zonesQueChargeLExercice(s, [])).toEqual([]));
    const rs = G.generer(catalogue(), Object.assign({ menager: [] }, base));
    rs.forEach((rt) => rt.exercices.forEach((x) => expect(x.menage).toBe(false)));
  });
  test('un genou ménagé ne lit pas le tirage vertical', () => {
    expect(G.zonesQueChargeLExercice('tirage_poitrine_poulie', ['genou'])).toEqual([]);
  });
});
