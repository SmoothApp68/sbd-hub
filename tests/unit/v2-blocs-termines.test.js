/** @jest-environment node */
//
// « BLOCS TERMINÉS » (12/12/2026, MOTEUR §9.55, BILANS-V2-DELTA §7) — la revue d'un bloc après coup, dans Progression : une LIGNE, jamais une story.
//   1. `Moteur.blocsTermines` : seulement le statut `termine`, du plus récent au plus ancien ;
//   2. `Moteur.fenetreDuBloc` : la fenêtre hors décharge, lue aussi par `bilanDuBloc` (aucune seconde fenêtre) ;
//   3. `Moteur.carteDeBlocTermine` : titre daté, lignes de `bilanDuBloc`, seuil de 2 séances, paris tels que la carte les dit, aucun geste ;
//   4. `faits.recordsDeLaFenetre` : les records d'une fenêtre ; `recordsDuMois` et `orsDeLaPeriode` s'y appuient (mêmes sorties).

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');

const norm = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
// Hypertrophie, 5 semaines, décharge la dernière : du 2 nov. au 6 déc. 2026 ; la décharge commence le 30 nov. (fenêtre : 2 → 29 nov.).
const BLOC = { id: 'b1', zone: 'hypertrophie', debut: '2026-11-02', semaines: 5, decharge: true, statut: 'termine', dossier: 'D',
  exercices: ['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre'] };
const j = (date, palier, niveau) => ({ date, palier, niveau });
const SEANCES = {
  squat_barre: [j('2026-11-03', 135, 4), j('2026-11-10', 135, 5), j('2026-11-24', 137.5, 3), j('2026-12-01', 120, 8)],
  developpe_couche_barre: [j('2026-11-02', 132.5, 3), j('2026-11-23', 135, 4)],
  souleve_de_terre_barre: [j('2026-11-13', 165, 6), j('2026-12-04', 100, 8)]   // une seule séance hors décharge : non montré
};

describe('Moteur.blocsTermines', () => {
  test('seulement le statut « termine », du plus récent au plus ancien ; un bloc en cours ou arrêté n’y est pas', () => {
    const blocs = [
      Object.assign({}, BLOC, { id: 'a', debut: '2026-09-07' }),
      Object.assign({}, BLOC, { id: 'c', debut: '2026-11-02' }),
      Object.assign({}, BLOC, { id: 'e', statut: 'en_cours' }),
      Object.assign({}, BLOC, { id: 'x', statut: 'arrete' }),
      null
    ];
    expect(M.blocsTermines(blocs).map((b) => b.id)).toEqual(['c', 'a']);
    expect(M.blocsTermines([])).toEqual([]);
    expect(M.blocsTermines(undefined)).toEqual([]);
  });
});

describe('Moteur.fenetreDuBloc — hors décharge', () => {
  test('la décharge est exclue ; sans décharge, la fin du bloc', () => {
    expect(M.fenetreDuBloc(BLOC)).toEqual({ debut: '2026-11-02', fin: '2026-11-29' });
    expect(M.fenetreDuBloc(Object.assign({}, BLOC, { decharge: false }))).toEqual({ debut: '2026-11-02', fin: '2026-12-06' });
    expect(M.fenetreDuBloc(null)).toBeNull();
  });
  test('le bilan lit la même fenêtre : la séance de décharge du 1er déc. ne compte pas', () => {
    const b = M.bilanDuBloc(BLOC, SEANCES, []);
    expect(b.exercices.squat_barre.derniere).toEqual([137.5, 3]);
  });
});

describe('Moteur.carteDeBlocTermine — lecture seule, sans geste', () => {
  const noms = { squat_barre: 'Squat', developpe_couche_barre: 'Développé couché', souleve_de_terre_barre: 'Soulevé de terre' };
  const k = M.carteDeBlocTermine(BLOC, SEANCES, [], noms, null, false, 'force');

  test('le titre dit les dates, jamais un nombre de séances ni de semaines', () => {
    expect(norm(k.titre)).toBe('Ton bloc Hypertrophie du 2 nov. au 6 déc.');
    expect(norm(k.quand)).toBe('Hypertrophie, du 2 nov. au 6 déc.');
    expect(k.titre).not.toMatch(/séance|semaine/);
  });
  test('les lignes sont celles de la carte de fin de bloc (mêmes fonctions) ; « inchangé » sans jugement', () => {
    const fin = M.carteFinDeBloc(BLOC, M.bilanDuBloc(BLOC, SEANCES, []), noms, null, false, 'force');
    expect(k.lignes.slice(0, 2)).toEqual(fin.lignes.slice(0, 2));
    expect(norm(k.lignes[0].valeur)).toBe('135 kg × 4 → 137,5 kg × 3');
  });
  test('⚠️ DISCRIMINANT — un exercice à une seule séance de travail dans la fenêtre n’est pas montré (seuil nommé : 2)', () => {
    expect(M.SEANCES_MIN_BLOC_LU).toBe(2);
    expect(k.lignes.map((l) => l.nom)).toEqual(['Squat', 'Développé couché']);
  });
  test('les paris sont dits tels que la carte les dit, aucun geste', () => {
    const paris = [{ date: '2026-11-10', exercice: 'squat_barre', predite: 135, observee: 140 }];
    const a = M.carteDeBlocTermine(BLOC, SEANCES, paris, noms, null, false, 'force');
    expect(a.paris).toBe(M.carteFinDeBloc(BLOC, M.bilanDuBloc(BLOC, SEANCES, paris), noms, null, false, 'force').paris);
    ['commencer', 'ajuster', 'arreter', 'suivant', 'test'].forEach((x) => expect(a).not.toHaveProperty(x));
  });
  // Q66 (23/12/2026) — garder ses charges est un FAIT, dit une fois, le même dans toutes les phases, sans adjectif.
  describe('« Charges tenues sur 3 semaines. »', () => {
    const w = (date, palier, niveau) => ({ date, palier, niveau });
    const bloc = { id: 'q66', debut: '2026-10-12', semaines: 4, decharge: true, zone: 'mix', statut: 'termine',
      exercices: ['squat_barre', 'developpe_couche_barre'] };
    const tenu = { squat_barre: [w('2026-10-13', 110, 6), w('2026-10-20', 110, 7), w('2026-10-28', 110, 6)],
      developpe_couche_barre: [w('2026-10-14', 90, 6), w('2026-10-29', 90, 6)] };
    const fin = (seances, b, phases) => M.carteFinDeBloc(b || bloc, M.bilanDuBloc(b || bloc, seances, []), noms, null, phases, 'muscle');
    const vues = (seances, b, phases) => [fin(seances, b, phases), M.carteDeBlocTermine(b || bloc, seances, [], noms, null, phases, 'muscle')];

    test('⚠️ DISCRIMINANT — rien n’a changé : la phrase, une fois, et les lignes ne répètent pas « inchangé » (les deux cartes, bloc et phase)', () => {
      [false, true].forEach((phases) => vues(tenu, undefined, phases).forEach((k) => {
        expect(norm(k.tenues)).toBe('Charges tenues sur 3 semaines.');
        expect(k.lignes.map((l) => norm(l.valeur))).toEqual(['110 kg × 6', '90 kg × 6']);
      }));
    });
    test('un seul exercice a changé : pas de phrase ; la ligne de l’autre le dit en fait', () => {
      const s = Object.assign({}, tenu, { squat_barre: [w('2026-10-13', 110, 6), w('2026-10-28', 112.5, 6)] });
      vues(s).forEach((k) => {
        expect(k.tenues).toBeNull();
        expect(k.lignes.map((l) => norm(l.valeur))).toEqual(['110 kg × 6 → 112,5 kg × 6', '90 kg × 6, inchangé']);
      });
    });
    test('une rep de plus ou de moins à la même charge : l’exercice a changé, pas de phrase', () => {
      [5, 7].forEach((reps) => {
        const s = Object.assign({}, tenu, { developpe_couche_barre: [w('2026-10-14', 90, 6), w('2026-10-29', 90, reps)] });
        vues(s).forEach((k) => expect(k.tenues).toBeNull());
      });
    });
    test('⚠️ DISCRIMINANT — une seule séance d’un exercice ne prouve rien : ni « inchangé », ni « charges tenues »', () => {
      const k = fin(Object.assign({}, tenu, { developpe_couche_barre: [w('2026-10-14', 90, 6)] }));
      expect(k.tenues).toBeNull();
      expect(k.lignes.map((l) => norm(l.valeur))).toEqual(['110 kg × 6, inchangé', '90 kg × 6']);
    });
    test('le nombre de semaines : hors semaine légère, et toutes sans semaine légère', () => {
      expect(norm(fin(tenu, Object.assign({}, bloc, { decharge: false })).tenues)).toBe('Charges tenues sur 4 semaines.');
      const court = Object.assign({}, bloc, { semaines: 2 });
      const s = { squat_barre: [w('2026-10-13', 110, 6), w('2026-10-17', 110, 6)] };
      expect(norm(fin(s, court).tenues)).toBe('Charges tenues sur 1 semaine.');
    });
    test('aucune séance dans le bloc : pas de phrase', () => {
      expect(fin({}).tenues).toBeNull();
    });
    test('un fait, jamais un jugement', () => {
      vues(tenu).forEach((k) => expect(k.tenues).not.toMatch(/normal|bon|bien|résultat|bravo|stagn|plateau|séch/i));
    });
  });
  test('sans fenêtre lisible, rien', () => {
    expect(M.carteDeBlocTermine(null, SEANCES, [], noms, null, false)).toBeNull();
  });
});

// ═══ faits.recordsDeLaFenetre ═══
const CATALOGUE = [{ slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps',
  muscles_primaires: ['pectoraux'], muscles_secondaires: [] }];
const INDEX = Modele.indexerExercices(CATALOGUE);
let n = 0;
function corpusDe(liste) {
  const sc = [], series = [];
  liste.slice().sort((a, b) => (a[0] < b[0] ? 1 : -1)).forEach(([jour, kg, reps]) => {
    const id = 's' + (++n);
    sc.push({ id, debut: jour + 'T17:00:00Z', fin: jour + 'T18:00:00Z', statut: 'terminee' });
    series.push({ id: id + '-0', session_id: id, exercise_slug: 'developpe_couche_barre', charge_kg: kg, reps, type_serie: 'travail', rang: 1 });
  });
  return { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [] };
}

describe('faits.recordsDeLaFenetre', () => {
  const liste = [['2026-10-01', 60, 5], ['2026-10-08', 60, 5], ['2026-11-05', 65, 5], ['2026-11-19', 70, 5], ['2026-12-03', 75, 5]];
  const c = corpusDe(liste);
  const f = Faits.creer();

  test('les records d’une fenêtre : bornes comprises, le reste dehors', () => {
    const r = f.recordsDeLaFenetre(c, '2026-11-01', '2026-11-29');
    expect(r.map((x) => x.debut.slice(0, 10))).toEqual(['2026-11-05', '2026-11-19']);
    expect(f.recordsDeLaFenetre(c, '2026-11-05', '2026-11-05')).toHaveLength(1);
    expect(f.recordsDeLaFenetre(c, '2026-11-06', '2026-11-18')).toEqual([]);
  });
  test('le mois est une fenêtre : mêmes sorties que `recordsDuMois`', () => {
    expect(f.recordsDuMois(c, '2026-11')).toEqual(f.recordsDeLaFenetre(c, '2026-11-01', '2026-11-30'));
    expect(f.recordsDuMois(c, '2026-12').map((x) => x.debut.slice(0, 10))).toEqual(['2026-12-03']);
    expect(f.recordsDuMois(c, 'n’importe quoi')).toEqual([]);
  });
  test('les médailles se lisent par `medaillesParNiveau`, jamais recomptées', () => {
    const par = f.medaillesParNiveau(f.recordsDeLaFenetre(c, '2026-11-01', '2026-11-29'));
    expect(par.total).toBe(2);
    expect(par.or.length + par.argent.length + par.bronze.length).toBe(2);
  });
  test('`orsDeLaPeriode` lit la même fenêtre', () => {
    const ors = f.orsDeLaPeriode(c, { debut: '2026-11-01', fin: '2026-11-29' }, new Date(2026, 11, 31));
    expect(ors.gagnes).toBe(f.medaillesParNiveau(f.recordsDeLaFenetre(c, '2026-11-01', '2026-11-29')).or.length);
  });
});
