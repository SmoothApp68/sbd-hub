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
const Routines = require('../../v2/js/routines.js');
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
    // SEQ-4 — rien ne part, rien ne s'écrit : la séance est rendue telle quelle, sans geste « raccourci ».
    expect(apres).toBe(s);
    expect(apres.gestes).toEqual([]);
  });
});

// 23/12/2026 — les cinq défauts relevés par la relecture du soir (SEQ-1 à SEQ-5, specs/deltas/2026-12-23-temps-restant-juste.md).
describe('le temps restant dit juste', () => {
  const cardio = { tapis: { slug: 'tapis', mesure: 'distance_temps', equipement: 'machine', muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] } };
  const cat = Object.assign({}, index, cardio);
  const faite = () => serie({ reps: 5, charge_kg: 100, validee_a: '2026-12-23T10:00:00Z' });
  const vide = (plus) => serie(Object.assign({ reps_visees: 8 }, plus || {}));
  const chauffe = () => vide({ type_serie: 'echauffement', reps_visees: 5 });
  const minutes = (s) => M.dureeEstimee(M.structureDeRoutine(S.resteAFaire(s).exercices, cat), null) / 60;
  const couper = (s, min, exemptes) => {
    const reste = S.resteAFaire(s), complet = M.structureDeRoutine(reste.exercices, cat);
    const resultat = M.raccourcirRoutine(complet, min, (exemptes || []).concat(reste.exemptes), { sansRepos: true });
    return { apres: S.appliquerLeRaccourci(s, reste, M.appliquerRaccourci(reste, resultat)), complet, resultat };
  };

  test('SEQ-2 — une chauffe pas cochée d’un exercice entamé n’est plus à faire', () => {
    const avec = seance([exo('developpe_couche', [chauffe(), chauffe(), faite(), vide()]), exo('curl', [chauffe(), vide(), vide()])]);
    const sans = seance([exo('developpe_couche', [faite(), vide()]), exo('curl', [chauffe(), vide(), vide()])]);
    // le couché est entamé : ses deux chauffes pas cochées ne comptent plus ; le curl n'a rien de fait : sa chauffe reste à faire
    expect(S.resteAFaire(avec).exercices.map((e) => e.series.length)).toEqual([1, 3]);
    expect(S.nombreDeSeriesAFaire(avec)).toBe(4);
    expect(minutes(avec)).toBe(minutes(sans));
    // la coupe ne touche pas ces lignes : elles restent à l'écran
    const r = couper(seance([exo('developpe_couche', [chauffe(), chauffe(), faite(), vide(), vide(), vide()]), exo('curl', [vide(), vide(), vide(), vide()])]), 1);
    expect(r.apres.exercices[0].series.filter((q) => q.type_serie === 'echauffement').length).toBe(2);
  });

  test('SEQ-1 — une séance neuve et sa routine ont la même durée (une durée visée se lit)', () => {
    const routine = { id: 'R', exercices: [
      { id: 'a', exercise_slug: 'curl', repos_cible_s: 90, groupe_superset: null, series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps: 12, charge_kg: null, duree_s: null, distance_m: null })) },
      { id: 'b', exercise_slug: 'tapis', repos_cible_s: 0, groupe_superset: null, series: [{ type_serie: 'travail', reps: null, charge_kg: null, duree_s: 1200, distance_m: null }] }
    ] };
    let n = 0;
    const s = S.creer({ id: 's1', routine: routine, idSerie: () => 'q' + (++n) });
    expect(s.exercices[1].series[0].duree_cible_s).toBe(1200);
    const deRoutine = M.dureeEstimee(M.structureDeRoutine(routine.exercices, cat), null);
    expect(M.dureeEstimee(M.structureDeRoutine(S.resteAFaire(s).exercices, cat), null)).toBe(deRoutine);
    expect(deRoutine).toBeGreaterThan(1200);
    // la table est celle des routines, et la série rendue garde son rang dans `lignes`
    const reste = S.resteAFaire(s);
    expect(reste.exercices[1].series[0]).toEqual(Routines.enSaisie(s.exercices[1].series[0]));
    expect(reste.exercices[1].lignes[0]).toBe(s.exercices[1].series[0]);
  });

  test('SEQ-3 — une série de test compte dans le temps et ne part jamais', () => {
    const s = seance([exo('developpe_couche', [chauffe(), vide({ type_serie: 'test', reps_visees: 3 }), vide(), vide()]), exo('curl', [vide(), vide(), vide(), vide()]),
      exo('extension_triceps', [vide(), vide(), vide(), vide()])]);
    const reste = S.resteAFaire(s);
    expect(reste.exemptes).toEqual(['developpe_couche']);
    expect(M.structureDeRoutine(reste.exercices, cat)[0].tr).toBe(3);
    const r = couper(s, 1);
    expect(r.apres.exercices[0].series.map((q) => q.type_serie)).toEqual(['echauffement', 'test', 'travail', 'travail']);
    expect(S.nombreDeSeriesAFaire(r.apres)).toBeLessThan(S.nombreDeSeriesAFaire(s));
    // une séance où tout est un test : rien ne part, et la carte le dit (SEQ-4)
    const tests = seance([exo('developpe_couche', [vide({ type_serie: 'test' })]), exo('squat_barre', [vide({ type_serie: 'test' })])]);
    const t = couper(tests, 1);
    expect(t.apres).toBe(tests);
    expect(M.carteRaccourcir(t.complet, t.resultat, 1, (x) => x, false).rien).toBe(true);
  });

  test('SEQ-4 — rien ne part : la carte le dit, sans liste ni « Raccourcir », et aucun geste ne s’écrit', () => {
    const s = seance([exo('developpe_couche', [vide(), vide(), vide()]), exo('curl', [vide(), vide(), vide()])]);
    const r = couper(s, 1, ['developpe_couche', 'curl']);
    const carte = M.carteRaccourcir(r.complet, r.resultat, 1, (x) => x, false);
    expect(carte.rien).toBe(true);
    expect(carte.lignes).toEqual([]);
    expect(carte.oui).toBeNull();
    expect(carte.titre).toBe('Je n’ai rien à retirer');
    expect(carte.phrase).toMatch(/^Au plus court : \d+ min \(estimation\)\.$/);
    expect(r.apres).toBe(s);
    // une carte qui retire quelque chose ne porte pas `rien`
    const c = couper(s, 1);
    expect(M.carteRaccourcir(c.complet, c.resultat, 1, (x) => x, false).rien).toBeUndefined();
    expect(c.apres.gestes.length).toBe(1);
  });

  describe('SEQ-5 — un remplaçant retiré par la coupe', () => {
    const ligne = (slug) => ({ id: 'r-' + slug, exercise_slug: slug, repos_cible_s: 90, note: null, groupe_superset: null, zone: null, series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps: 8 })) });
    const routine = { id: 'R', exercices: ['developpe_couche', 'curl', 'extension_triceps'].map(ligne) };
    const depart = () => Object.assign(seance([exo('developpe_couche', [faite(), faite(), faite()]), exo('curl', [vide(), vide(), vide()]), exo('extension_triceps', [vide(), vide(), vide()])]), { routine_id: 'R' });
    let n = 0;
    const id = () => 'n' + (++n);
    const retirer = (s, slug) => {
      const reste = S.resteAFaire(s);
      const resultat = { exercices: M.structureDeRoutine(reste.exercices, cat).map((e) => (e.slug === slug ? Object.assign({}, e, { ch: 0, tr: 0, deg: 0, rec: 0 }) : e)), journal: [] };
      return S.appliquerLeRaccourci(s, reste, M.appliquerRaccourci(reste, resultat));
    };
    const finir = (s) => Object.assign({}, s, { exercices: s.exercices.map((e) => Object.assign({}, e, { series: e.series.map((q) => (q.validee_a ? q : Object.assign({}, q, { reps: 8, charge_kg: 10, validee_a: '2026-12-23T10:30:00Z' }))) })) });

    test('le remplaçant tient la place de la ligne, sans en prendre l’identifiant', () => {
      const s = S.remplacerExercice(depart(), 2, 'squat_machine', id);
      expect(s.exercices[2].routine_exercise_id).toBeNull();
      expect(s.exercices[2].place_de).toBe('r-extension_triceps');
    });

    test('retiré par la coupe, sa ligne de routine est notée : la fin de séance ne propose pas de la retirer', () => {
      const s = retirer(S.remplacerExercice(depart(), 2, 'squat_machine', id), 'squat_machine');
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['developpe_couche', 'curl']);
      expect(s.raccourcie.retires).toEqual(['r-extension_triceps']);
      expect(S.ecartsRoutine(finir(s), routine).ecarts).toEqual([]);
      // le témoin, sans remplacement : la même fin
      const t = retirer(depart(), 'extension_triceps');
      expect(t.raccourcie.retires).toEqual(['r-extension_triceps']);
      expect(S.ecartsRoutine(finir(t), routine).ecarts).toEqual([]);
    });

    test('deux remplacements de suite : la place se transmet', () => {
      const s = S.remplacerExercice(S.remplacerExercice(depart(), 2, 'squat_machine', id), 2, 'squat_avant', id);
      expect(s.exercices[2].exercise_slug).toBe('squat_avant');
      expect(s.exercices[2].place_de).toBe('r-extension_triceps');
      expect(retirer(s, 'squat_avant').raccourcie.retires).toEqual(['r-extension_triceps']);
    });

    test('l’ancien a des séries faites : il garde sa ligne, le remplaçant n’en tient aucune', () => {
      const d = depart();
      d.exercices[1].series[0] = faite();
      const s = S.remplacerExercice(d, 1, 'squat_machine', id);
      expect(s.exercices[1].routine_exercise_id).toBe('r-curl');
      expect(s.exercices[2].place_de).toBeNull();
      expect(retirer(s, 'squat_machine').raccourcie).toBeUndefined();
    });
  });
});

describe('câblage de l’écran (app.js)', () => {
  test('« Un imprévu » est une entrée du « ⋯ », pas un bouton de plus ; la machine prise est la feuille existante', () => {
    expect(APP).toMatch(/surImprevu: !enEdition\(\) && Seance\.nombreDeSeriesAFaire\(seance\) > 0/);
    expect(APP).toMatch(/feuille = \{ quoi: 'machine', iBloc: iBloc, cibleExo: iExo \}/);
  });
  test('le temps restant lit la même compression que « J’ai peu de temps » (aucune seconde règle)', () => {
    expect(APP).toMatch(/Moteur\.raccourcirRoutine\(sansAjout, minutes, exemptes, Object\.assign\(\{ sansRepos: true \},\s*optionsDeLaCoupe\(/);
    expect(APP).toMatch(/Moteur\.carteRaccourcir\(avantCoupe, resultat, minutes/);
    expect(APP).toMatch(/Seance\.appliquerLeRaccourci\(seance, t\.reste, applique\)/);
    // SEQ-3 — un exercice dont une série de test reste à faire est exempté de la coupe, comme une priorité
    // (27/12/2026 : la même liste que « J'ai peu de temps », priorités et exercice d'équilibre des 65 ans et plus)
    expect(APP).toMatch(/gardesQuandLeTempsManque\(t\.reste\.exercices, t\.index\)\.concat\(t\.reste\.exemptes\)/);
    expect(APP).toMatch(/gardesQuandLeTempsManque\(servie\.exercices, index\)/);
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
