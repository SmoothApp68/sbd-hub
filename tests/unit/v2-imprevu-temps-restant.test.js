/** @jest-environment node */
//
// 23/12/2026 — « Un imprévu » en séance : le temps restant (la MÊME compression que « J'ai peu de temps », lue sur ce qui reste à faire) et la
// fiche de sécurité d'un mouvement à la barre jamais fait (MOTEUR « Delta du 23/12/2026 — un imprévu en séance »).

const fs = require('fs');
const path = require('path');

const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const index = {
  squat_barre: { slug: 'squat_barre', mouvement: 'squat', equipement: 'barre', muscles_primaires: ['quadriceps'], muscles_secondaires: [], muscles_stabilisateurs: [] },
  squat_avant: { slug: 'squat_avant', mouvement: 'squat', equipement: 'barre' },
  squat_machine: { slug: 'squat_machine', mouvement: 'squat', equipement: 'machine' },
  developpe_couche: { slug: 'developpe_couche', mouvement: 'developpe_couche', equipement: 'barre', muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] },
  curl: { slug: 'curl', mouvement: 'curl', equipement: 'haltere', muscles_primaires: ['biceps'], muscles_secondaires: [], muscles_stabilisateurs: [] },
  extension_triceps: { slug: 'extension_triceps', mouvement: 'extension_triceps', equipement: 'poulie', muscles_primaires: ['triceps'], muscles_secondaires: [], muscles_stabilisateurs: [] },
  sans_mouvement: { slug: 'sans_mouvement', equipement: 'barre' }
};

const serie = (champs) => Object.assign({ id: Math.random().toString(36).slice(2), type_serie: 'travail', reps: null, charge_kg: null, validee_a: null }, champs);
const exo = (slug, series, plus) => Object.assign({ exercise_slug: slug, routine_exercise_id: 'r-' + slug, repos_cible_s: 90, groupe_superset: null, series: series }, plus || {});
const seance = (exercices) => ({ id: 's1', statut: 'en_cours', exercices: exercices, gestes: [] });

describe('fiche de sécurité (consigneDeSecurite)', () => {
  test('le squat à la barre a sa fiche, avec sa source dite en clair', () => {
    const c = Modele.consigneDeSecurite(index, 'squat_barre');
    expect(c.titre).toMatch(/Squat à la barre/);
    expect(c.lignes.join(' ')).toMatch(/sécurités juste sous ta position la plus basse/);
    expect(c.lignes.join(' ')).toMatch(/lâcher la barre/);
    expect(c.source).toMatch(/pas une étude/);
    expect(Modele.consigneDeSecurite(index, 'squat_avant').cle).toBe(c.cle);
  });
  test('rien hors barre, rien pour un mouvement sans source lue, rien sans mouvement', () => {
    ['squat_machine', 'curl', 'sans_mouvement', 'inconnu'].forEach((s) => {
      expect(Modele.consigneDeSecurite(index, s)).toBeNull();
    });
    expect(Modele.consigneDeSecurite(null, 'squat_barre')).toBeNull();
  });
  test('aucun mot de santé, de douleur, de partie du corps ni de kilo', () => {
    const t = JSON.stringify(Modele.consigneDeSecurite(index, 'squat_barre'));
    expect(t).not.toMatch(/douleur|blessure|mal |santé|dos|genoux|hanches| kg/i);
  });
  test('même geste : lui-même, ses frères, le même matériel seulement', () => {
    expect(Modele.memeGesteQue(index, 'squat_barre').sort()).toEqual(['squat_avant', 'squat_barre']);
    expect(Modele.memeGesteQue(index, 'inconnu')).toEqual([]);
  });
});

describe('le reste à faire et le raccourci en séance', () => {
  const faite = () => serie({ reps: 8, charge_kg: 100, validee_a: '2026-12-23T10:00:00Z' });
  const importee = () => serie({ validee_a: '2026-12-23T10:05:00Z' });   // validée sans reps ni charge saisies
  const remplie = () => serie({ reps: 6, charge_kg: 60 });
  const vide = () => serie({});
  const base = () => seance([
    exo('developpe_couche', [faite(), importee(), remplie(), vide(), vide()]),
    exo('curl', [vide(), vide(), vide()]),
    exo('extension_triceps', [vide(), vide(), vide()])
  ]);

  test('seules les séries ni validées ni remplies sont « à faire »', () => {
    const s = base();
    const r = S.resteAFaire(s);
    expect(r.exercices.map((e) => e.series.length)).toEqual([2, 3, 3]);
    expect(r.exercices.map((e) => e.id)).toEqual([0, 1, 2]);
    expect(S.nombreDeSeriesAFaire(s)).toBe(8);
  });

  test('la compression est celle de « J’ai peu de temps » et ne touche jamais une série faite ou remplie', () => {
    const s = base();
    const reste = S.resteAFaire(s);
    const complet = M.structureDeRoutine(reste.exercices, index);
    const total = M.dureeEstimee(complet);
    const resultat = M.raccourcirRoutine(complet, Math.max(1, Math.floor(total / 120)), []);
    expect(resultat.duree_s).toBeLessThan(total);
    const applique = M.appliquerRaccourci(reste, resultat);
    const apres = S.appliquerLeRaccourci(s, reste, applique);
    expect(S.nombreDeSeriesAFaire(apres)).toBeLessThan(S.nombreDeSeriesAFaire(s));
    const couche = apres.exercices.find((e) => e.exercise_slug === 'developpe_couche');
    expect(couche.series.filter((q) => q.validee_a).length).toBe(2);
    expect(couche.series.filter((q) => q.reps === 6).length).toBe(1);
    // la séance reçue n'est jamais modifiée
    expect(s.exercices[1].series.length).toBe(3);
    expect(s.gestes.length).toBe(0);
  });

  test('un exercice sans plus aucune série s’en va : sa ligne de routine est notée, le geste « raccourci » s’écrit', () => {
    const s = base();
    const reste = S.resteAFaire(s);
    // un résultat où le curl (rang 1) est retiré : `appliquerRaccourci` ne le rend plus
    const resultat = { exercices: M.structureDeRoutine(reste.exercices, index).map((e, i) => (i === 1 ? Object.assign({}, e, { ch: 0, tr: 0, deg: 0, rec: 0 }) : e)), journal: [] };
    const applique = M.appliquerRaccourci(reste, resultat);
    expect(applique.retires).toEqual([1]);
    const apres = S.appliquerLeRaccourci(s, reste, applique);
    expect(apres.exercices.map((e) => e.exercise_slug)).toEqual(['developpe_couche', 'extension_triceps']);
    expect(apres.raccourcie.retires).toEqual(['r-curl']);
    expect(apres.gestes).toEqual([{ geste: 'raccourci', retires: ['curl'] }]);
    // l'exercice commencé garde ses séries faites et remplies
    expect(apres.exercices[0].series.length).toBe(5);
  });

  test('rien à retirer : la séance garde ses exercices et ses séries', () => {
    const s = base();
    const reste = S.resteAFaire(s);
    const complet = M.structureDeRoutine(reste.exercices, index);
    const resultat = M.raccourcirRoutine(complet, 300, []);
    const apres = S.appliquerLeRaccourci(s, reste, M.appliquerRaccourci(reste, resultat));
    expect(S.nombreDeSeriesAFaire(apres)).toBe(S.nombreDeSeriesAFaire(s));
    expect(apres.gestes.find((g) => g.geste === 'raccourci').retires).toEqual([]);
  });
});

describe('câblage de l’écran (app.js)', () => {
  test('« Un imprévu » est une entrée du « ⋯ », pas un bouton de plus ; la machine prise est la feuille existante', () => {
    expect(APP).toMatch(/surImprevu: !enEdition\(\) && Seance\.nombreDeSeriesAFaire\(seance\) > 0/);
    expect(APP).toMatch(/feuille = \{ quoi: 'machine', iBloc: iBloc, cibleExo: iExo \}/);
  });
  test('le temps restant lit la même compression que « J’ai peu de temps » (aucune seconde règle)', () => {
    expect(APP).toMatch(/Moteur\.raccourcirRoutine\(t\.complet, minutes, exemptes, Object\.assign\(\{ sansRepos: true \},\s*optionsDeLaCoupe\(/);
    expect(APP).toMatch(/Moteur\.carteRaccourcir\(t\.complet, resultat, minutes/);
    expect(APP).toMatch(/Seance\.appliquerLeRaccourci\(seance, t\.reste, applique\)/);
  });
  test('la fiche de sécurité s’ouvre à la création de la séance, pas pendant l’effort', () => {
    expect(APP).toMatch(/await apresCreationPourLeGroupe\(\);\n    \/\/ 23\/12\/2026[^\n]*\n    ouvrirLaFicheDeSecurite\(\);/);
  });
});

describe('le temps restant ne retire que des séries (la carte acceptée) : ni superset, ni repos raccourci', () => {
  const iso = (slug, muscle) => ({ slug, mesure: null, repos: 120, ch: 0, tr: 4, deg: 0, rec: 0, duree: null, prim: [muscle], sec: [], stab: [], equipement: 'haltere', groupe: null });
  const structure = () => [iso('curl', 'biceps'), iso('extension_triceps', 'triceps'), iso('elevations', 'deltoides')];
  test('avec « sansRepos » : aucun superset, aucun repos changé, des séries en moins', () => {
    const total = M.dureeEstimee(structure());
    const r = M.raccourcirRoutine(structure(), Math.floor(total / 60 * 0.7), [], { sansRepos: true });
    expect(r.journal.filter((j) => j.quoi === 'superset' || j.quoi === 'repos')).toEqual([]);
    expect(r.exercices.every((e) => e.repos === 120 && e.groupe === null)).toBe(true);
    expect(r.exercices.reduce((n, e) => n + e.tr, 0)).toBeLessThan(12);
  });
  test('sans l’option, « J’ai peu de temps » garde ses supersets et ses repos (rien ne change au démarrage)', () => {
    const total = M.dureeEstimee(structure());
    const r = M.raccourcirRoutine(structure(), Math.floor(total / 60 * 0.7), []);
    expect(r.journal.some((j) => j.quoi === 'superset' || j.quoi === 'repos')).toBe(true);
  });
});
