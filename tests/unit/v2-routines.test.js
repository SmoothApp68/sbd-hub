/** @jest-environment node */
//
// v2/js/routines.js — la bibliothèque de routines (chantier 21).
//
// La base de papier (`aide-base-routines.js`) REJETTE ce que la vraie base rejette (index uniques, CHECK, clés) : plus permissive, elle ne
// prouverait rien. Les retraits et les déplacements se jouent AU MILIEU d'au moins trois exercices : en bout, ne rien faire donne le même résultat.
// La fusion, les conflits et les réessais : `v2-routine-une-fois.test.js`.

// PR 6 de la consolidation — la série de travail et son compte vivent dans
// `modele.js` et `semaine.js`, lus à l'appel par les autres modules.
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Routines = require('../../v2/js/routines.js');
const { progTravail } = require('./aide-routine-programmee.js');
const { baseDeRoutines } = require('./aide-base-routines.js');

let graineId = 0;
const CTX = { uuid: () => 'ex-' + (++graineId) };
const exo = (slug, extra) => Object.assign(
  { id: null, exercise_slug: slug, series: progTravail(3, null), repos_cible_s: null }, extra);
const slugs = (base, id) => base.exercices(id).map((e) => e.exercise_slug);

// Une routine relue de la base, en brouillon (ce que fait `brouillonDe` dans app.js).
function relire(base, id) {
  return { id, nom: base.routine(id).nom, nomChange: false, exercices: base.exercices(id), existantes: base.exercices(id) };
}
async function creer(base, nom, liste) {
  const r = await Routines.enregistrer({ id: null, nom: nom || 'Push', exercices: (liste || ['squat', 'banc', 'souleve']).map((x) => exo(x)), existantes: [] },
    base.ecrivain, CTX);
  expect(r.ok).toBe(true);
  return r.routine.id;
}

// ── 1. Création ────────────────────────────────────────────────────────────

describe('1. création', () => {
  test('trois exercices → rangs 0, 1, 2 et la structure attendue', async () => {
    const base = baseDeRoutines();
    const lignes = base.exercices(await creer(base));
    expect(lignes.map((l) => [l.exercise_slug, l.rang])).toEqual([['squat', 0], ['banc', 1], ['souleve', 2]]);
    lignes.forEach((l) => {
      expect(l.routine_sets.map((x) => x.rang)).toEqual([1, 2, 3]);          // rang >= 1
      expect(l.routine_sets.every((x) => x.type_serie === 'travail')).toBe(true);
    });
  });
});

// ── 2 et 3. Le nom ─────────────────────────────────────────────────────────

describe('2-3. l’unicité du nom', () => {
  test('doublon parmi les NON ARCHIVÉES → refusé, avec un message qui le dit', async () => {
    const base = baseDeRoutines();
    await creer(base, 'Push');
    // La détection locale, d'abord : elle évite l'aller-retour.
    const verdict = Routines.valider({ id: null, nom: 'push  ', exercices: [] }, base.liste);
    expect(verdict.valide).toBe(false);
    expect(verdict.soucis[0]).toEqual({ champ: 'nom', raison: 'doublon' });
    // Et le filet, ensuite : deux appareils peuvent créer le même nom en même temps, aucune vérification locale ne couvre ça.
    const r = await Routines.enregistrer({ id: null, nom: 'PUSH', exercices: [exo('curl')], existantes: [] }, base.ecrivain, CTX);
    expect(r).toMatchObject({ ok: false, erreur: 'doublon' });
    expect(Routines.messageErreur(r)).toMatch(/déjà une routine de ce nom/);
  });

  test('le même nom redevient libre après ARCHIVAGE de la première', async () => {
    const base = baseDeRoutines({ liste: [{ id: 'v', nom: 'Push', archivee_a: '2026-01-01T00:00:00Z' }] });
    expect(Routines.nomEnConflit('Push', base.liste, null)).toBe(false);
    await creer(base, 'Push');
    expect(base.liste.length).toBe(2);   // l'archivée reste : ses séances gardent leur lien
  });

  test('renommer une routine ne la heurte pas elle-même', () => {
    const liste = [{ id: 'r1', nom: 'Push', archivee_a: null }];
    expect(Routines.nomEnConflit('Push', liste, 'r1')).toBe(false);
    expect(Routines.nomEnConflit('Push', liste, 'r2')).toBe(true);
  });
});

// ── 4. Réordonnancement ────────────────────────────────────────────────────

describe('4. réordonnancement', () => {
  test('échanger deux voisins, renverser quatre exercices : renuméroté sans collision', async () => {
    const base = baseDeRoutines();
    const id = await creer(base, 'Full', ['a', 'b', 'c', 'd']);
    const b = relire(base, id);
    b.exercices = [b.exercices[0], b.exercices[2], b.exercices[1], b.exercices[3]];
    expect((await Routines.enregistrer(b, base.ecrivain, CTX)).ok).toBe(true);
    expect(slugs(base, id)).toEqual(['a', 'c', 'b', 'd']);
    const c = relire(base, id);
    c.exercices.reverse();
    expect((await Routines.enregistrer(c, base.ecrivain, CTX)).ok).toBe(true);
    expect(base.exercices(id).map((l) => [l.exercise_slug, l.rang])).toEqual([['d', 0], ['b', 1], ['c', 2], ['a', 3]]);
  });
});

// ── 5. Suppression au milieu ───────────────────────────────────────────────

describe('5. suppression d’un exercice au milieu', () => {
  test('les rangs suivants se resserrent, sans trou', async () => {
    const base = baseDeRoutines();
    const id = await creer(base);
    const b = relire(base, id);
    b.exercices.splice(1, 1);                    // AU MILIEU : c'est ce qui discrimine
    expect((await Routines.enregistrer(b, base.ecrivain, CTX)).ok).toBe(true);
    expect(base.exercices(id).map((l) => [l.exercise_slug, l.rang])).toEqual([['squat', 0], ['souleve', 1]]);
  });
});

// ── 6. Le repos cible ──────────────────────────────────────────────────────

describe('6. repos cible', () => {
  test('absent : accepté, et envoyé comme NULL — pas comme une valeur inventée', async () => {
    const base = baseDeRoutines();
    const id = await creer(base);
    expect(base.exercices(id).every((l) => l.repos_cible_s === null)).toBe(true);
  });

  test('hors bornes : 4 s et 2000 s sont refusés, 5 s et 1800 s passent', () => {
    expect(Routines.reposValide(4).ok).toBe(false);
    expect(Routines.reposValide(2000).ok).toBe(false);
    expect(Routines.reposValide(5).ok).toBe(true);
    expect(Routines.reposValide(1800).ok).toBe(true);
    expect(Routines.reposValide('').ok).toBe(true);       // vide = non prescrit
    expect(Routines.reposValide(null).ok).toBe(true);
    expect(Routines.reposValide('90,5').ok).toBe(false);  // pas un entier

    const v = Routines.valider(
      { id: null, nom: 'Push', exercices: [exo('squat', { repos_cible_s: 4 })] }, []);
    expect(v.valide).toBe(false);
    expect(v.soucis[0].champ).toBe('repos_cible_s');
  });

  // ⚠️ `seriesValides` ET `serieBornee` SONT PARTIES AVEC LEUR COLONNE (ch. 43).
  // `routine_exercises.series` n'est plus écrite ; une structure est une liste
  // de lignes, et `routine_sets` n'impose aucun minimum. Garder les bornes
  // « au cas où » aurait laissé un entonnoir que plus rien ne traverse — la
  // leçon de `palier.js` au chantier 17.
  test('les reps se bornent, et elles restent facultatives', () => {
    expect(Routines.repsValides(0).ok).toBe(false);
    expect(Routines.repsValides(101).ok).toBe(false);
    expect(Routines.repsValides(100).ok).toBe(true);
    expect(Routines.repsValides(null).ok).toBe(true);     // reps facultatives
    expect(Routines.seriesValides).toBeUndefined();
    expect(Routines.serieBornee).toBeUndefined();
    expect(Routines.SERIES_MAX).toBeUndefined();
  });
});

// ── 7. Aucun champ de charge ───────────────────────────────────────────────

describe('7. la routine ne porte AUCUNE charge', () => {
  const INTERDITS = /charge|poids|kg|weight|masse|rm\b|e1rm/i;

  test('rien de ce qui part en base ne ressemble à une charge', async () => {
    const base = baseDeRoutines();
    // Un brouillon SALE : on y glisse exprès ce qui ne doit jamais passer.
    await Routines.enregistrer({
      id: null, nom: 'Push', existantes: [],
      exercices: [exo('squat', { charge_kg: 120, poids: 120, repos_cible_s: 120 })]
    }, base.ecrivain, CTX);
    const exercice = base.ecritures[0].exercices[0];

    // `routine_sets.charge_cible_kg` est permise (§7 quindecies.3) : une CIBLE, facultative, qui ne prime jamais sur le moteur. Ce qui reste
    // interdit, c'est une charge OBSERVÉE : la routine dit la structure, le moteur dit les charges.
    const CIBLE = 'charge_cible_kg';
    const cles = new Set(Object.keys(exercice));
    expect(exercice.series.length).toBeGreaterThan(0);
    exercice.series.forEach((l) => {
      Object.keys(l).forEach((k) => cles.add(k));
      expect(l.charge_cible_kg).toBeNull();      // jamais inventée : le brouillon sale portait `charge_kg`, pas de cible
    });
    Array.from(cles).filter((k) => k !== CIBLE).forEach((k) => { expect(k).not.toMatch(INTERDITS); });

    // La liste blanche est la garde, et elle est explicite.
    // `groupe_superset` et `note` entrés au chantier 28 : la routine porte
    // désormais son groupement et sa note, toujours AUCUNE charge.
    expect(Routines.CHAMPS_EXERCICE).toEqual(
      ['routine_id', 'exercise_slug', 'rang',
       'repos_cible_s', 'groupe_superset', 'note', 'zone',   // 193-3 (v2_122) : la zone de la routine
       'chauffes_du_coach']);   // 20/11/2026 (I250) : le coach choisit les chauffes (colonne facultative)
    // Et celle des séries programmées, tout aussi explicite.
    expect(Routines.CHAMPS_SERIE).toEqual(
      ['routine_exercise_id', 'user_id', 'rang', 'type_serie', 'reps_visees',
       'charge_cible_kg', 'duree_cible_s', 'distance_cible_m']);   // « Au max » disparaît (20/11/2026, I251) : plus de `au_max`
    // Deux listes blanches, parce qu'il y a deux tables. Aucune clé envoyée
    // n'est hors de leur union — et l'union reste énumérée, pas devinée.
    const hors = Array.from(cles).filter((k) =>
      Routines.CHAMPS_EXERCICE.indexOf(k) < 0 && Routines.CHAMPS_SERIE.indexOf(k) < 0 && ['id', 'series'].indexOf(k) < 0);
    expect(hors).toEqual([]);
  });

  test('`repos_cible_s` n’est PAS une charge — la garde ne rejette pas tout', () => {
    expect(Routines.CHAMPS_EXERCICE).toContain('repos_cible_s');
    expect('repos_cible_s').not.toMatch(INTERDITS);
  });
});

// ── 8. Échec d'écriture ────────────────────────────────────────────────────

describe('8. l’écriture échoue', () => {
  test('réseau muet à la création : rien en base, rien de perdu à l’écran', async () => {
    const base = baseDeRoutines({ avant: () => true });
    const brouillon = { id: null, nom: 'Push', existantes: [], exercices: [exo('squat'), exo('banc'), exo('souleve')] };
    const r = await Routines.enregistrer(brouillon, base.ecrivain, CTX);
    expect(r).toMatchObject({ ok: false, erreur: 'reseau' });
    expect(base.liste).toEqual([]);
    expect(brouillon).toMatchObject({ id: null, nom: 'Push' });
    expect(brouillon.exercices.map((e) => e.exercise_slug)).toEqual(['squat', 'banc', 'souleve']);
  });

  test('une MODIFICATION coupée ne laisse rien à moitié fait', async () => {
    let coupe = false;
    const base = baseDeRoutines({ avant: () => coupe });
    const id = await creer(base);
    coupe = true;
    const b = relire(base, id);
    b.exercices.reverse();
    expect((await Routines.enregistrer(b, base.ecrivain, CTX)).ok).toBe(false);
    expect(slugs(base, id)).toEqual(['squat', 'banc', 'souleve']);
  });

  test('un refus du RLS est nommé pour ce qu’il est, jamais avalé', () => {
    const e = new Error('new row violates row-level security policy for table "routines"');
    expect(Routines.classerErreur(e)).toBe('refuse');
    expect(Routines.messageErreur({ erreur: 'refuse' })).toMatch(/refusée par le serveur/);
  });

  test('un 23505 sur le RANG n’est pas un doublon de nom — sinon un défaut du plan se cacherait', () => {
    const rang = new Error('duplicate key value violates unique constraint "routine_exos_rang_uniq"');
    rang.code = '23505';
    const nom = new Error('duplicate key value violates unique constraint "routines_user_nom_actif_uniq"');
    nom.code = '23505';
    expect(Routines.classerErreur(rang)).toBe('collision');
    expect(Routines.classerErreur(nom)).toBe('doublon');
  });
});

// ── L'aperçu et la recherche ───────────────────────────────────────────────

describe('la liste et le catalogue', () => {
  // ⚠️ L'APERÇU COMPTE LES SÉRIES DE TRAVAIL, ET ELLES SEULES (ch. 43 puis 44).
  // « 3 séries × 8 reps » n'a plus de sens : les lignes ne sont plus
  // identiques. Et c'est le MÊME compte que la barre de semaine et la carte de
  // séance — `THSemaine.compteSeriesTravail`, la règle du volume comprise.
  test('l’aperçu compte les séries de TRAVAIL, et rien d’autre', () => {
    const CAT = [{ slug: 'a', muscles_primaires: ['pectoraux'] },
                 { slug: 'b', muscles_primaires: ['dos'] }];
    const avecChauffes = exo('a', { series: [
      { rang: 1, type_serie: 'echauffement', reps_visees: 15 },
      { rang: 2, type_serie: 'echauffement', reps_visees: 10 },
      { rang: 3, type_serie: 'travail', reps_visees: 5 },
      { rang: 4, type_serie: 'travail', reps_visees: 5 }
    ] });
    // ⚠️ LES CHAUFFES NE SONT PLUS COMPTÉES À PART (§7 septendecies.1, ch. 44).
    // Le chantier 43 rendait `nbChauffes` pour la carte ; le détail est inutile
    // dans un résumé, et le champ est parti avec son seul lecteur plutôt que de
    // rester un calcul que personne ne lit (leçon de C1, chantier 39).
    // Elles restent EXCLUES du compte : deux chauffes ici, et sept séries.
    expect(Routines.apercu([avecChauffes, exo('b', { series: progTravail(5) })], CAT))
      .toEqual({ nbExercices: 2, nbSeries: 7 });
    expect(Routines.apercu([], CAT)).toEqual({ nbExercices: 0, nbSeries: 0 });
  });

  // ⚠️ ET LA RÈGLE DU VOLUME S'APPLIQUE AUSSI À UNE ROUTINE. Un tapis programmé
  // ne compte pas plus qu'un tapis fait : `porteDuVolume` l'écarte des deux.
  test('un exercice qui ne porte pas de volume ne compte pas non plus ici', () => {
    const CAT = [{ slug: 'a', muscles_primaires: ['pectoraux'] },
                 { slug: 'tapis', muscles_primaires: [] }];
    expect(Routines.apercu([exo('a', { series: progTravail(3) }),
                            exo('tapis', { series: progTravail(2) })], CAT).nbSeries).toBe(3);
  });

  // ⚠️ INVERSÉ AU CHANTIER 41 (§7 duodecies.1). `archivee_a` cachait une routine
  // pour toujours : l'archivage était irréversible DEPUIS L'APP, et il a fallu
  // une écriture en base le 13/09 pour récupérer une routine archivée par
  // erreur. L'archivage est supprimé, plus rien n'écrit la colonne, et les
  // routines qui la portent encore reviennent — où elles peuvent être
  // supprimées.
  test('une archivée est dans la liste comme les autres, et l’ordre est stable', () => {
    const liste = Routines.visibles([
      { id: '1', nom: 'Pull', archivee_a: null },
      { id: '2', nom: 'Ancienne', archivee_a: '2026-01-01' },
      { id: '3', nom: 'Jambes', archivee_a: null }
    ]);
    expect(liste.map((r) => r.nom)).toEqual(['Ancienne', 'Jambes', 'Pull']);
  });

  // ⚠️ MAIS LE NOM, LUI, RESTE LIBRE. `routines_user_nom_actif_uniq` est un
  // index PARTIEL (`WHERE archivee_a IS NULL`) : la base ACCEPTE une seconde
  // « Push » tant que la première est archivée. Refuser localement ce que la
  // base accepte bloquerait un enregistrement pour rien. Deux questions
  // différentes sur la même colonne, ce n'est pas la même règle écrite deux
  // fois.
  test('une archivée est visible mais ne réserve toujours pas son nom', () => {
    const liste = [
      { id: '1', nom: 'Push', archivee_a: '2026-01-01' },
      { id: '2', nom: 'Pull', archivee_a: null }
    ];
    expect(Routines.visibles(liste).map((r) => r.nom)).toEqual(['Pull', 'Push']);
    expect(Routines.nomEnConflit('Push', liste, null)).toBe(false);
    expect(Routines.nomEnConflit('Pull', liste, null)).toBe(true);
  });

  test('la recherche replie les accents — « developpe » trouve « Développé »', () => {
    const cat = [
      { slug: 'dc', nom: 'Développé Couché (Barre)' },
      { slug: 'dm', nom: 'Développé Militaire' },
      { slug: 'cb', nom: 'Curl Biceps' }
    ];
    // Carnet (11/12/2026) — à égalité, le nom le plus court d'abord (ECRAN-SAISIE §7 quindecies.11, critère 8).
    expect(Routines.chercher(cat, 'developpe').map((e) => e.slug)).toEqual(['dm', 'dc']);
    // Tous les mots doivent apparaître : on ne ramène pas tous les développés.
    expect(Routines.chercher(cat, 'couche barre').map((e) => e.slug)).toEqual(['dc']);
    expect(Routines.chercher(cat, '').length).toBe(3);
    expect(Routines.chercher(cat, 'zzz')).toEqual([]);
  });
});
