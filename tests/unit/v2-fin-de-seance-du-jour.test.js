/**
 * La fin de séance ne propose que ce que la personne a voulu (24/12/2026,
 * specs/deltas/2026-12-24-fin-de-seance-machine-prise-et-seance-relue.md).
 *
 *   1. Une séance RELUE DE LA BASE ne sait plus ce qui était prévu : elle ne propose rien sur la routine, et la fiche de la routine ne dit pas
 *      « Retiré aujourd'hui » de ce qui n'a pas encore été fait.
 *   2. « Machine prise » ne vaut que pour ce jour-là : le dépanneur tient la place de sa ligne, l'exercice repoussé garde son rang de routine,
 *      et « Reporter sur la routine », touché pour une autre raison, n'emporte rien du dépannage. Un vrai « Remplacer » continue de proposer.
 */
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
require('../../v2/js/routines.js');
const S = require('../../v2/js/seance.js');
const { bac } = require('./aide-bac-app.js');

const fiche = (slug, equipement) => ({ slug, nom: slug, mouvement: slug, equipement, muscles_primaires: ['pectoraux'], muscles_secondaires: [], muscles_stabilisateurs: [] });
const CATALOGUE = [fiche('couche', 'barre'), fiche('curl', 'haltere'), fiche('triceps', 'poulie'), fiche('curl_poulie', 'poulie'), fiche('curl_machine', 'machine')];
const ligne = (slug, extra) => Object.assign({ id: 'r-' + slug, exercise_slug: slug, repos_cible_s: 90, note: null, groupe_superset: null, zone: null,
  series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps: 8, charge_kg: null, duree_s: null, distance_m: null })) }, extra);
const ROUTINE = (extra) => ({ id: 'R', nom: 'Haut', exercices: [ligne('couche'), ligne('curl', extra), ligne('triceps')].map((l, i) => Object.assign(l, { rang: i })) });
let n = 0;
const id = () => 'q' + (++n);
const neuve = (r) => S.creer({ id: 's1', userId: 'U', routine: r || ROUTINE(), routineDepart: r || ROUTINE(), idSerie: id });
const valider = (s, jusqua) => Object.assign({}, s, { exercices: s.exercices.map((e, i) => (i < jusqua
  ? Object.assign({}, e, { series: e.series.map((q) => Object.assign({}, q, { reps: 8, charge_kg: 10, validee_a: '2026-12-24T10:10:00Z' })) }) : e)) });
const finie = (s) => valider(s, s.exercices.length);
const dit = (v) => v.ecarts.map((e) => e.type + (e.exercise_slug ? ' ' + e.exercise_slug : ''));
const ecrit = (v) => v.voulues.map((x) => [x.id, x.exercise_slug, x.repos_cible_s, x.note]);
// Ce qui part en base, puis ce qui en revient : la ligne de séance et les séries validées, par les fonctions de l'app.
const relue = (s) => S.reprendre(S.ligneSession(s), Modele.construireBlocs(S.lignes(s), CATALOGUE));
// « Machine prise » puis un dépanneur : le geste que note l'app (`remplacerDansLaSeance`), puis le remplacement.
const depanner = (s, i, vers, geste) => S.remplacerExercice(S.noterGeste(s, { geste: geste || 'machine_prise', slug: s.exercices[i].exercise_slug, vers }), i, vers, id);

describe('une séance relue de la base ne propose rien sur la routine', () => {
  test('la base ne rend que les séries validées : sans le fait « relue », tout le reste se lirait « retiré »', () => {
    const r = relue(valider(neuve(), 1));
    expect(r.exercices.map((e) => [e.exercise_slug, e.routine_exercise_id, e.repos_cible_s])).toEqual([['couche', null, null]]);
    expect(S.relueDeLaBase(r)).toBe(true);
    // LE CONTRÔLE DISCRIMINANT : la même séance, sans le fait, propose de vider la routine et d'effacer un repos.
    expect(dit(S.ecartsRoutine(Object.assign({}, r, { relue_de_la_base: false }), ROUTINE()))).toEqual(['repos couche', 'retire curl', 'retire triceps']);
    expect(S.ecartsRoutine(r, ROUTINE())).toEqual({ ecarts: [], voulues: [] });
  });
  test('ce que la personne fait ensuite ne rouvre pas la question : le fait suit la séance', () => {
    let r = relue(valider(neuve(), 1));
    r = S.ajouterExercice(r, 'curl_machine', id);
    r = S.terminer(finie(r), new Date('2026-12-24T11:00:00Z'));
    expect(S.relueDeLaBase(r)).toBe(true);
    expect(S.ecartsRoutine(r, ROUTINE()).ecarts).toEqual([]);
  });
  test('le fait reste sur le téléphone : il ne part pas en base, et une séance créée ici ne le porte pas', () => {
    expect(Object.keys(S.ligneSession(relue(valider(neuve(), 1))))).not.toContain('relue_de_la_base');
    expect(S.relueDeLaBase(neuve())).toBe(false);
    expect(S.relueDeLaBase(null)).toBe(false);
  });
  test('la fiche de la routine : la routine telle quelle, jamais « Retiré aujourd’hui »', () => {
    const ouvrir = (seance) => {
      let vue = null;
      bac({ Object, seance, Seance: S, Modele, catalogueIndexe: () => Modele.indexerExercices(CATALOGUE), routineAuDepart: () => ROUTINE(), routines: [ROUTINE()],
        Routines: { apercu: () => '' }, local: { exercices: CATALOGUE }, Rendu: { rendreFicheRoutine: (c, v) => { vue = v; } }, $: () => ({}), ouvrirVoile: () => {} },
      ['ouvrirFicheRoutine']).ouvrirFicheRoutine('R');
      return vue;
    };
    const surLeTelephone = ouvrir(valider(neuve(), 1));
    expect(surLeTelephone.lignes.map((l) => !!l.jour)).toEqual([true, true, true]);
    const apres = ouvrir(relue(valider(neuve(), 1)));
    expect(apres.lignes.map((l) => l.jour)).toEqual([null, null, null]);
    expect(apres.enPlus).toEqual([]);
    expect(apres.lignes.map((l) => l.nom)).toEqual(['couche', 'curl', 'triceps']);
  });
});

describe('« Machine prise » ne vaut que pour ce jour-là', () => {
  test('un dépanneur tient la place de sa ligne : ni « retiré », ni « ajouté »', () => {
    const v = S.ecartsRoutine(finie(depanner(neuve(), 1, 'curl_poulie')), ROUTINE());
    expect(dit(v)).toEqual([]);
    expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'curl', 'triceps']);
  });
  test('un vrai « Remplacer » continue de proposer', () => {
    expect(dit(S.ecartsRoutine(finie(depanner(neuve(), 1, 'curl_poulie', 'remplacement')), ROUTINE()))).toEqual(['retire curl', 'ajoute curl_poulie']);
  });
  test('« Plus tard » : l’exercice repoussé garde son rang de routine, l’ordre n’est pas proposé', () => {
    let s = S.noterGeste(neuve(), { geste: 'machine_prise', slug: 'curl' });
    s = S.reordonnerBlocs(s, [[0], [2], [1]]);
    expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'triceps', 'curl']);
    const v = S.ecartsRoutine(finie(s), ROUTINE());
    expect(dit(v)).toEqual([]);
    expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'curl', 'triceps']);
    // Le même ordre sans le geste (« Réorganiser ») reste un choix : il se propose.
    expect(dit(S.ecartsRoutine(finie(S.reordonnerBlocs(neuve(), [[0], [2], [1]])), ROUTINE()))).toEqual(['ordre']);
  });
  test('« Plus tard » sur un superset : le bloc entier revient à sa place, le groupe reste entier', () => {
    const r = ROUTINE();
    r.exercices[0].groupe_superset = 1; r.exercices[1].groupe_superset = 1;
    let s = S.noterGeste(neuve(r), { geste: 'machine_prise', slug: 'couche' });
    s = S.reordonnerBlocs(s, [[2], [0, 1]]);
    expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['triceps', 'couche', 'curl']);
    const v = S.ecartsRoutine(finie(s), r);
    expect(dit(v)).toEqual([]);
    expect(v.voulues.map((x) => [x.exercise_slug, x.groupe_superset])).toEqual([['couche', 1], ['curl', 1], ['triceps', null]]);
  });
  test('« Reporter », touché pour une autre raison, n’emporte rien du dépannage : la ligne garde son exercice, son repos et sa note', () => {
    const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 60 });
    let s = depanner(neuve(r), 1, 'curl_poulie');
    // La personne règle le repos du dépanneur, et celui du couché : seul le second est un choix pour la routine.
    s = Object.assign({}, s, { exercices: s.exercices.map((e, i) => Object.assign({}, e, { repos_cible_s: i === 0 ? 180 : i === 1 ? 45 : e.repos_cible_s })) });
    const v = S.ecartsRoutine(finie(s), r);
    expect(dit(v)).toEqual(['repos couche']);
    expect(ecrit(v)).toEqual([['r-couche', 'couche', 180, null], ['r-curl', 'curl', 60, 'coudes serrés'], ['r-triceps', 'triceps', 90, null]]);
    expect(v.voulues[1].series).toHaveLength(3);
  });
  test('des séries déjà faites avant la machine prise : l’exercice tient sa ligne, le dépanneur n’est pas « ajouté »', () => {
    let s = neuve();
    s = Object.assign({}, s, { exercices: s.exercices.map((e, i) => (i === 1 ? Object.assign({}, e, { series: e.series.map((q, k) => (k === 0
      ? Object.assign({}, q, { reps: 8, charge_kg: 10, validee_a: '2026-12-24T10:05:00Z' }) : q)) }) : e)) });
    s = depanner(s, 1, 'curl_poulie');
    expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl', 'curl_poulie', 'triceps']);
    const v = S.ecartsRoutine(finie(s), ROUTINE());
    expect(dit(v)).toEqual([]);
    expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'curl', 'triceps']);
  });
  test('un dépanneur remplacé à son tour reste un dépannage ; le dépanneur d’un vrai remplaçant vaut pour ce remplaçant', () => {
    // Machine prise (curl → poulie), puis « Remplacer » la poulie par la machine : la routine garde son curl.
    const a = depanner(depanner(neuve(), 1, 'curl_poulie'), 1, 'curl_machine', 'remplacement');
    expect(dit(S.ecartsRoutine(finie(a), ROUTINE()))).toEqual([]);
    // « Remplacer » (curl → poulie), puis machine prise (poulie → machine) : le choix de la personne était la poulie.
    const b = depanner(depanner(neuve(), 1, 'curl_poulie', 'remplacement'), 1, 'curl_machine');
    const v = S.ecartsRoutine(finie(b), ROUTINE());
    expect(dit(v)).toEqual(['retire curl', 'ajoute curl_poulie']);
    expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'curl_poulie', 'triceps']);
  });
  // 24/12/2026 (relecture, NEC-1) — vu dans l'app : « Machine prise » sur un exercice, puis retour à lui quand la machine se libère. La fin disait « retiré », et
  // « Reporter sur la routine » effaçait de la routine un exercice fait en entier.
  describe('la machine se libère : revenir à son exercice ferme la suite', () => {
    const suite = (gestes, r) => gestes.reduce((s, [geste, vers]) => depanner(s, 1, vers, geste), neuve(r));
    const MP = 'machine_prise', R = 'remplacement';
    test('DISCRIMINANT — aller-retour par « Machine prise » : aucun écart, et la routine garde sa ligne, son repos et sa note', () => {
      const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 60 });
      const s = suite([[MP, 'curl_poulie'], [MP, 'curl']], r);
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl', 'triceps']);
      const v = S.ecartsRoutine(finie(s), r);
      expect(dit(v)).toEqual([]);
      expect(ecrit(v)).toEqual([['r-couche', 'couche', 90, null], ['r-curl', 'curl', 60, 'coudes serrés'], ['r-triceps', 'triceps', 90, null]]);
    });
    test('DISCRIMINANT — deux dépannages de suite, puis le retour ; le retour par « Remplacer » ; l’aller par « Remplacer » : la routine est telle quelle', () => {
      [[[MP, 'curl_poulie'], [MP, 'curl_machine'], [MP, 'curl']],
        [[MP, 'curl_poulie'], [R, 'curl']],
        [[R, 'curl_poulie'], [MP, 'curl']],
        [[R, 'curl_poulie'], [R, 'curl']],
        [[MP, 'curl_poulie'], [R, 'curl_machine'], [R, 'curl']]].forEach((gestes) => {
        const v = S.ecartsRoutine(finie(suite(gestes)), ROUTINE());
        expect([gestes.join(' / '), dit(v), v.voulues.map((x) => x.exercise_slug)]).toEqual([gestes.join(' / '), [], ['couche', 'curl', 'triceps']]);
      });
    });
    test('un geste qui repart de l’exercice revenu repart de zéro : un vrai « Remplacer » se propose, une machine prise ne se propose pas', () => {
      expect(dit(S.ecartsRoutine(finie(suite([[MP, 'curl_poulie'], [MP, 'curl'], [R, 'curl_machine']])), ROUTINE()))).toEqual(['retire curl', 'ajoute curl_machine']);
      expect(dit(S.ecartsRoutine(finie(suite([[MP, 'curl_poulie'], [MP, 'curl'], [MP, 'curl_machine']])), ROUTINE()))).toEqual([]);
    });
    test('revenir au REMPLAÇANT choisi (pas à l’exercice de la routine) : le remplacement reste proposé, une seule fois', () => {
      // « Remplacer » curl → poulie, machine prise poulie → machine, la poulie se libère : la personne voulait la poulie.
      const v = S.ecartsRoutine(finie(suite([[R, 'curl_poulie'], [MP, 'curl_machine'], [MP, 'curl_poulie']])), ROUTINE());
      expect(dit(v)).toEqual(['retire curl', 'ajoute curl_poulie']);
      expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'curl_poulie', 'triceps']);
    });
    test('LA GARDE DE PRINCIPE — toutes les suites de trois gestes : un exercice de la routine présent dans la séance n’est jamais « retiré », et reste dans ce qui s’écrirait', () => {
      const cibles = ['curl', 'curl_poulie', 'curl_machine'], gestes = [MP, R];
      let jouees = 0;
      const jouer = (s, reste, trace) => {
        const v = S.ecartsRoutine(finie(s), ROUTINE());
        const presents = s.exercices.map((e) => e.exercise_slug);
        ['couche', 'curl', 'triceps'].filter((x) => presents.indexOf(x) >= 0).forEach((x) => {
          expect([trace, dit(v).indexOf('retire ' + x), v.voulues.some((l) => l.exercise_slug === x)]).toEqual([trace, -1, true]);
        });
        // Ce que la fin propose d'ajouter est dans la séance, ou y a été choisi par un vrai « Remplacer » puis dépanné : jamais un exercice sorti de nulle part.
        dit(v).filter((d) => d.indexOf('ajoute ') === 0).forEach((d) => expect([trace, trace.indexOf(R + '>' + d.slice(7)) >= 0]).toEqual([trace, true]));
        jouees++;
        if (!reste) return;
        gestes.forEach((g) => cibles.forEach((vers) => {
          if (s.exercices[1].exercise_slug === vers) return;
          jouer(depanner(s, 1, vers, g), reste - 1, trace + ' ' + g + '>' + vers);
        }));
      };
      jouer(neuve(), 3, '');
      expect(jouees).toBeGreaterThan(80);
    });
  });
  // 24/12/2026 (relecture, après NEC-1) — des gestes partis de DEUX lignes : la machine de A se libère, et A dépanne B. « Présent dans la séance » ne dit pas « à sa place ».
  describe('une ligne ne se tient qu’une fois : des gestes partis de plusieurs lignes', () => {
    const MP = 'machine_prise', R = 'remplacement';
    const tout = (r, gestes) => gestes.reduce((s, [i, geste, vers]) => depanner(s, i, vers, geste), neuve(r));
    test('DISCRIMINANT — machine prise A vers X, puis B vers A (A s’est libéré) : aucun écart, la routine garde ses trois lignes, leur repos et leur note', () => {
      const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 60 });
      const s = tout(r, [[0, MP, 'curl_machine'], [1, MP, 'couche']]);
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['curl_machine', 'couche', 'triceps']);
      const v = S.ecartsRoutine(finie(s), r);
      expect(dit(v)).toEqual([]);
      expect(ecrit(v)).toEqual([['r-couche', 'couche', 90, null], ['r-curl', 'curl', 60, 'coudes serrés'], ['r-triceps', 'triceps', 90, null]]);
    });
    test('les deux exercices finissent chacun à la place de l’autre, par trois machines prises : rien à dire', () => {
      const s = tout(ROUTINE(), [[0, MP, 'curl_machine'], [1, MP, 'couche'], [0, MP, 'curl']]);
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['curl', 'couche', 'triceps']);
      const v = S.ecartsRoutine(finie(s), ROUTINE());
      expect([dit(v), v.voulues.map((x) => x.exercise_slug)]).toEqual([[], ['couche', 'curl', 'triceps']]);
    });
    test('un vrai « Remplacer » de B par A, dépanné à son tour : B retiré, et A n’est pas écrit deux fois', () => {
      const v = S.ecartsRoutine(finie(tout(ROUTINE(), [[0, MP, 'curl_machine'], [1, R, 'couche'], [1, MP, 'curl_poulie']])), ROUTINE());
      expect(dit(v)).toEqual(['retire curl']);
      expect(v.voulues.map((x) => x.exercise_slug)).toEqual(['couche', 'triceps']);
    });
    test('un exercice ajouté pour la semaine ne tient la ligne de personne : la ligne dépannée reste', () => {
      // La semaine qui déraille ajoute le curl en fin de séance (jamais proposé à la routine) ; la machine du curl de la routine est prise.
      const s = tout(ROUTINE(), [[1, MP, 'curl_poulie']]);
      const avec = Object.assign({}, s, { exercices: s.exercices.concat([Object.assign({}, s.exercices[2], { exercise_slug: 'curl', routine_exercise_id: null, ajout: { phrase: 'pour cette semaine' } })]) });
      const v = S.ecartsRoutine(finie(avec), ROUTINE());
      expect([dit(v), v.voulues.map((x) => x.exercise_slug)]).toEqual([[], ['couche', 'curl', 'triceps']]);
    });
    test('LA GARDE DE PRINCIPE, par place — toutes les suites de trois gestes partis de n’importe quelle ligne', () => {
      const ROUTINE_ = ['couche', 'curl', 'triceps'], cibles = ROUTINE_.concat(['curl_poulie', 'curl_machine']);
      let jouees = 0;
      const jouer = (s, reste, trace, queDesMachinesPrises) => {
        const v = S.ecartsRoutine(finie(s), ROUTINE()), d = dit(v), w = v.voulues.map((x) => x.exercise_slug);
        const presents = s.exercices.map((e) => e.exercise_slug);
        jouees++;
        // Que des « Machine prise » : la fin n'a rien à dire, et rien ne s'écrirait d'autre que la routine.
        if (queDesMachinesPrises) expect([trace, d, w]).toEqual([trace, [], ROUTINE_]);
        // Une ligne n'est dite « retirée » que si un vrai « Remplacer » a porté sur SA place ; un « ajouté » a été choisi par un vrai « Remplacer ».
        d.filter((x) => x.indexOf('retire ') === 0).forEach((x) => expect([trace, x, trace.indexOf(R + '@' + x.slice(7) + ':') >= 0]).toEqual([trace, x, true]));
        d.filter((x) => x.indexOf('ajoute ') === 0).forEach((x) => expect([trace, x, new RegExp(R + '@[a-z_]+:[a-z_]+>' + x.slice(7) + '( |$)').test(trace)]).toEqual([trace, x, true]));
        // Aucun exercice ne s'écrirait deux fois.
        expect([trace, new Set(w).size]).toEqual([trace, w.length]);
        if (!reste) return;
        s.exercices.forEach((e, i) => [MP, R].forEach((g) => cibles.forEach((vers) => {
          if (presents.indexOf(vers) >= 0) return;
          jouer(depanner(s, i, vers, g), reste - 1, trace + ' ' + g + '@' + ROUTINE_[i] + ':' + e.exercise_slug + '>' + vers, queDesMachinesPrises && g === MP);
        })));
      };
      jouer(neuve(), 3, '', true);
      expect(jouees).toBeGreaterThan(1500);
    });
  });
  test('le dépanneur porte le nom d’un exercice de la routine : celui de la routine tient sa propre ligne', () => {
    // La routine a déjà la poulie plus loin ; « Machine prise » sur le curl propose aussi la poulie.
    const r = ROUTINE();
    r.exercices.push(Object.assign(ligne('curl_poulie'), { rang: 3 }));
    const v = S.ecartsRoutine(finie(depanner(neuve(r), 1, 'curl_poulie')), r);
    expect(dit(v)).toEqual([]);
    expect(v.voulues.map((x) => [x.id, x.exercise_slug])).toEqual([['r-couche', 'couche'], ['r-curl', 'curl'], ['r-triceps', 'triceps'], ['r-curl_poulie', 'curl_poulie']]);
  });
  test('la marche d’en dessous d’une figure en reprise laisse aussi la ligne telle quelle (même règle)', () => {
    const r = ROUTINE({ note: 'gainé', repos_cible_s: 150 });
    const s = S.poserLaRepriseDeFigure(neuve(r), 1, 'curl_poulie', id);
    expect(s.exercices[1].exercise_slug).toBe('curl_poulie');
    const v = S.ecartsRoutine(finie(s), r);
    expect(dit(v)).toEqual([]);
    expect(ecrit(v)[1]).toEqual(['r-curl', 'curl', 150, 'gainé']);
  });
});

// 24/12/2026 (relecture, R58-2) — « Machine prise », retour à son exercice, puis « Ajouter » le dépanneur : la fin ne disait rien de l'ajout. La table des places gardait
// « la poulie tient la place du curl » après que la poulie avait quitté la séance ; ajoutée ensuite, elle était prise pour le dépanneur et écartée de la comparaison.
describe('un exercice quitté ne tient plus de place : ajouté ensuite, la fin le dit', () => {
  const MP = 'machine_prise', R = 'remplacement';
  const ajouter = (s, slug) => S.ajouterExercice(s, slug, id);
  const lignesEcrites = (v) => v.voulues.map((x) => [x.id || null, x.exercise_slug]);
  const AVEC_LA_POULIE = [['r-couche', 'couche'], ['r-curl', 'curl'], ['r-triceps', 'triceps'], [null, 'curl_poulie']];
  test('DISCRIMINANT — machine prise, retour, puis « Ajouter » le dépanneur : « ajouté », et la ligne du curl reste telle quelle', () => {
    const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 120 });
    const allerRetour = depanner(depanner(neuve(r), 1, 'curl_poulie'), 1, 'curl');
    // Le témoin : sans l'ajout, rien à dire.
    expect(dit(S.ecartsRoutine(finie(allerRetour), r))).toEqual([]);
    const v = S.ecartsRoutine(finie(ajouter(allerRetour, 'curl_poulie')), r);
    expect(dit(v)).toEqual(['ajoute curl_poulie']);
    expect(lignesEcrites(v)).toEqual(AVEC_LA_POULIE);
    expect(ecrit(v)[1]).toEqual(['r-curl', 'curl', 120, 'coudes serrés']);
  });
  test('le dépanneur quitté SANS retour (une autre machine prise, ou « Remplacer ») : le second tient la place, le premier ajouté ensuite est un ajout', () => {
    [MP, R].forEach((g) => {
      const s = depanner(depanner(neuve(), 1, 'curl_poulie'), 1, 'curl_machine', g);
      expect([g, dit(S.ecartsRoutine(finie(s), ROUTINE()))]).toEqual([g, []]);
      const v = S.ecartsRoutine(finie(ajouter(s, 'curl_poulie')), ROUTINE());
      expect([g, dit(v), lignesEcrites(v)]).toEqual([g, ['ajoute curl_poulie'], AVEC_LA_POULIE]);
    });
  });
  test('deux vrais « Remplacer » puis « Ajouter » le premier remplaçant : les trois faits se disent', () => {
    const s = ajouter(depanner(depanner(neuve(), 1, 'curl_poulie', R), 1, 'curl_machine', R), 'curl_poulie');
    expect(dit(S.ecartsRoutine(finie(s), ROUTINE()))).toEqual(['retire curl', 'ajoute curl_machine', 'ajoute curl_poulie']);
  });
  test('le dépanneur porte le nom d’un exercice de la routine : quitté, avec ou sans retour, la routine garde ses quatre lignes', () => {
    const r = ROUTINE();
    r.exercices.push(Object.assign(ligne('curl_poulie'), { rang: 3 }));
    const QUATRE = [['r-couche', 'couche'], ['r-curl', 'curl'], ['r-triceps', 'triceps'], ['r-curl_poulie', 'curl_poulie']];
    [['curl', MP], ['curl_machine', MP], ['curl_machine', R]].forEach(([vers, g]) => {
      const v = S.ecartsRoutine(finie(depanner(depanner(neuve(r), 1, 'curl_poulie'), 1, vers, g)), r);
      expect([vers, g, dit(v), lignesEcrites(v)]).toEqual([vers, g, [], QUATRE]);
    });
  });
  test('la machine se libère et la personne « Ajoute » son exercice, le dépanneur déjà fait : un retour, la ligne garde son repos et sa note', () => {
    const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 120 });
    const v = S.ecartsRoutine(finie(ajouter(depanner(neuve(r), 1, 'curl_poulie'), 'curl')), r);
    expect(dit(v)).toEqual([]);
    expect(ecrit(v)).toEqual([['r-couche', 'couche', 90, null], ['r-curl', 'curl', 120, 'coudes serrés'], ['r-triceps', 'triceps', 90, null]]);
    // Après un vrai « Remplacer », l'exercice ajouté est un exercice ajouté : la personne a changé sa séance, la fin le propose.
    expect(dit(S.ecartsRoutine(finie(ajouter(depanner(neuve(r), 1, 'curl_poulie', R), 'curl')), r))).toContain('ajoute curl_poulie');
  });
  test('un exercice ajouté, quitté puis dépanné à son tour repart de LUI, pas du point de départ d’une suite finie', () => {
    // Machine prise sur le curl (poulie), retour au curl ; la personne AJOUTE la poulie ; la poulie est prise (machine à sa place) ; puis le curl est pris (la poulie
    // à sa place) et le curl, libéré, dépanne la machine. À la fin : la poulie tient la ligne du curl, le curl tient la place de la poulie AJOUTÉE.
    let s = ajouter(depanner(depanner(neuve(), 1, 'curl_poulie'), 1, 'curl'), 'curl_poulie');
    s = depanner(depanner(depanner(s, 3, 'curl_machine'), 1, 'curl_poulie'), 3, 'curl');
    expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl_poulie', 'triceps', 'curl']);
    const v = S.ecartsRoutine(finie(s), ROUTINE());
    expect([dit(v), lignesEcrites(v)]).toEqual([['ajoute curl_poulie'], AVEC_LA_POULIE]);
  });
  test('la séance reprise après la fermeture de l’app : le brouillon du téléphone dit la même chose, la séance relue de la base ne propose rien', () => {
    const s = ajouter(depanner(depanner(neuve(), 1, 'curl_poulie'), 1, 'curl'), 'curl_poulie');
    const brouillon = JSON.parse(JSON.stringify(finie(s)));
    expect(dit(S.ecartsRoutine(brouillon, ROUTINE()))).toEqual(['ajoute curl_poulie']);
    expect(S.ecartsRoutine(relue(finie(s)), ROUTINE())).toEqual({ ecarts: [], voulues: [] });
  });
  // 24/12/2026 (relecture, R74-1) — la première correction disait « un exercice quitté n'est plus dans la séance ». Faux dès qu'il a une série FAITE : `remplacerExercice`
  // le garde. Le dépanneur resté perdait sa place, la fin disait « poulie, ajouté » et « Reporter » l'écrivait dans la routine.
  describe('un exercice quitté avec des séries faites reste dans la séance : il garde sa place', () => {
    const r = ROUTINE({ note: 'coudes serrés', repos_cible_s: 120 });
    const TROIS = [['r-couche', 'couche', 90, null], ['r-curl', 'curl', 120, 'coudes serrés'], ['r-triceps', 'triceps', 90, null]];
    // Une série faite sur l'exercice `i` (la première ligne), comme la personne la valide.
    const une = (s, i) => Object.assign({}, s, { exercices: s.exercices.map((e, j) => (j !== i ? e
      : Object.assign({}, e, { series: e.series.map((q, k) => (k ? q : Object.assign({}, q, { reps: 8, charge_kg: 10, validee_a: '2026-12-24T10:05:00Z' }))) }))) });
    test('DISCRIMINANT — machine prise, UNE série au dépanneur, puis la machine se libère (retour par un geste ou par l’autre) : rien à dire, la routine telle quelle', () => {
      [MP, R].forEach((g) => {
        const s = depanner(une(depanner(neuve(r), 1, 'curl_poulie'), 1), 1, 'curl', g);
        expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl_poulie', 'curl', 'triceps']);
        const v = S.ecartsRoutine(finie(s), r);
        expect([g, dit(v), ecrit(v)]).toEqual([g, [], TROIS]);
      });
    });
    test('le dépanneur déjà fait, quitté pour un AUTRE (machine prise ou « Remplacer »), et le curl déjà fait avant la machine prise : rien à dire non plus', () => {
      [MP, R].forEach((g) => {
        const v = S.ecartsRoutine(finie(depanner(une(depanner(neuve(r), 1, 'curl_poulie'), 1), 1, 'curl_machine', g)), r);
        expect([g, dit(v), ecrit(v)]).toEqual([g, [], TROIS]);
        const w = S.ecartsRoutine(finie(depanner(une(depanner(une(neuve(r), 1), 1, 'curl_poulie'), 2), 2, 'curl_machine', g)), r);
        expect([g, dit(w), ecrit(w)]).toEqual([g, [], TROIS]);
      });
    });
    test('et un exercice AJOUTÉ ensuite se dit toujours, seul : le dépanneur resté n’est pas « ajouté » avec lui', () => {
      const s = ajouter(depanner(une(depanner(neuve(r), 1, 'curl_poulie'), 1), 1, 'curl'), 'curl_machine');
      expect(dit(S.ecartsRoutine(finie(s), r))).toEqual(['ajoute curl_machine']);
    });
    test('le même nom deux fois, l’un resté d’un dépannage, l’autre ajouté par la personne : la place se lit sur l’exercice, l’ajout se dit', () => {
      const s = ajouter(depanner(une(depanner(neuve(r), 1, 'curl_poulie'), 1), 1, 'curl'), 'curl_poulie');
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl_poulie', 'curl', 'triceps', 'curl_poulie']);
      const v = S.ecartsRoutine(finie(s), r);
      expect([dit(v), ecrit(v).slice(0, 3)]).toEqual([['ajoute curl_poulie'], TROIS]);
    });
    test('un exercice resté l’est depuis sa DERNIÈRE arrivée : venu, reparti, ajouté, dépanné, puis revenu par un geste, sa première venue ne compte plus', () => {
      // Machine prise sur le curl (poulie), retour au curl : la poulie est partie. La personne AJOUTE la poulie, qui est prise à son tour (la machine à sa place). Puis la
      // machine des triceps est prise : la poulie, libérée, les dépanne et y reste. La machine tient la place de la poulie AJOUTÉE, pas celle du curl (sa venue d'avant).
      let s = ajouter(depanner(depanner(neuve(r), 1, 'curl_poulie'), 1, 'curl'), 'curl_poulie');
      s = depanner(depanner(s, 3, 'curl_machine'), 2, 'curl_poulie');
      expect(s.exercices.map((e) => e.exercise_slug)).toEqual(['couche', 'curl', 'curl_poulie', 'curl_machine']);
      const v = S.ecartsRoutine(finie(s), r);
      expect([dit(v), ecrit(v).slice(0, 3)]).toEqual([['ajoute curl_poulie'], TROIS]);
    });
    test('un exercice arrivé par un geste qui PORTE sa ligne de routine (le plafond écrit la routine pendant la séance) tient sa propre ligne, quoi qu’un geste d’avant ait dit de son nom', () => {
      // Machine prise sur le curl (poulie), retour au curl : la poulie est partie. Puis le plafond des triceps : la routine reçoit la poulie à la place des triceps, et
      // la séance aussi (le même remplacement, sans geste « Remplacer », et l'exercice reçoit sa ligne). La poulie n'est plus le dépanneur du curl.
      let s = S.remplacerExercice(depanner(depanner(neuve(r), 1, 'curl_poulie'), 1, 'curl'), 2, 'curl_poulie', id);
      s = Object.assign({}, s, { exercices: s.exercices.map((e, i) => (i === 2 ? Object.assign({}, e, { routine_exercise_id: 'r-curl_poulie' }) : e)) });
      const apres = Object.assign({}, r, { exercices: r.exercices.map((l, i) => (i === 2 ? Object.assign(ligne('curl_poulie'), { rang: 2 }) : l)) });
      const v = S.ecartsRoutine(finie(s), apres);
      expect([dit(v), ecrit(v)]).toEqual([[], TROIS.slice(0, 2).concat([['r-curl_poulie', 'curl_poulie', 90, null]])]);
    });
    test('un brouillon d’avant la clé `place_de` : ses exercices se lisent « ajoutés », la fin propose et la personne décide (rien ne s’écrit seul)', () => {
      const s = finie(depanner(neuve(r), 1, 'curl_poulie'));
      const ancien = Object.assign({}, s, { exercices: s.exercices.map((e) => { const c = Object.assign({}, e); delete c.place_de; return c; }) });
      expect(dit(S.ecartsRoutine(s, r))).toEqual([]);
      expect(dit(S.ecartsRoutine(ancien, r))).toEqual(['retire curl', 'ajoute curl_poulie']);
    });
    test('LA GARDE — toutes les suites de trois « Machine prise », avec ou sans série faite avant chacune : jamais rien à dire, la routine garde ses trois lignes', () => {
      let jouees = 0;
      const jouer = (s, reste, trace) => {
        jouees += 1;
        const v = S.ecartsRoutine(finie(s), r);
        expect([trace, dit(v), ecrit(v)]).toEqual([trace, [], TROIS]);
        if (!reste) return;
        const presents = s.exercices.map((e) => e.exercise_slug);
        s.exercices.forEach((e, i) => {
          if (e.series.every((q) => q.validee_a)) return;
          [false, true].forEach((faite) => ['curl_poulie', 'curl_machine', 'couche', 'curl', 'triceps'].forEach((vers) => {
            if (presents.indexOf(vers) >= 0 || (faite && e.series[0].validee_a)) return;
            jouer(depanner(faite ? une(s, i) : s, i, vers), reste - 1, trace + ' ' + (faite ? '(1 faite)' : '') + e.exercise_slug + '>' + vers);
          }));
        });
      };
      jouer(neuve(r), 3, '');
      expect(jouees).toBeGreaterThan(300);
    });
    test('LA GARDE — deux gestes (machine prise ou « Remplacer »), avec ou sans série faite, puis « Ajouter » : un ajout hors routine se dit toujours, et lui seul sans « Remplacer »', () => {
      const cibles = ['curl_poulie', 'curl_machine', 'couche', 'curl', 'triceps'];
      let jouees = 0;
      const jouer = (s, reste, trace) => {
        const presents = s.exercices.map((e) => e.exercise_slug);
        cibles.filter((c) => presents.indexOf(c) < 0).forEach((c) => {
          jouees += 1;
          const t = trace + ' +' + c, v = S.ecartsRoutine(finie(ajouter(s, c)), r), d = dit(v), w = v.voulues.map((x) => x.exercise_slug);
          expect([t, new Set(w).size]).toEqual([t, w.length]);
          const horsRoutine = ['couche', 'curl', 'triceps'].indexOf(c) < 0;
          if (horsRoutine) expect([t, d.indexOf('ajoute ' + c) >= 0]).toEqual([t, true]);
          // Sans vrai « Remplacer », seul l'ajout se dit : ni « retiré », ni un dépanneur « ajouté », ni un repos effacé.
          if (trace.indexOf(R) < 0) expect([t, d]).toEqual([t, horsRoutine ? ['ajoute ' + c] : []]);
        });
        if (!reste) return;
        s.exercices.forEach((e, i) => {
          if (e.series.every((q) => q.validee_a)) return;
          [false, true].forEach((faite) => [MP, R].forEach((g) => cibles.forEach((vers) => {
            if (presents.indexOf(vers) >= 0 || (faite && e.series[0].validee_a)) return;
            jouer(depanner(faite ? une(s, i) : s, i, vers, g), reste - 1, trace + ' ' + g + (faite ? '(1 faite)' : '') + '@' + e.exercise_slug + '>' + vers);
          })));
        });
      };
      jouer(neuve(r), 2, '');
      expect(jouees).toBeGreaterThan(300);
    });
  });
  test('LA GARDE — toutes les suites de deux gestes, puis « Ajouter » un exercice absent de la séance : jamais une ligne « retirée » sans vrai « Remplacer » sur sa place, jamais deux fois le même exercice', () => {
    const ROUTINE_ = ['couche', 'curl', 'triceps'], cibles = ['curl_poulie', 'curl_machine'].concat(ROUTINE_);
    let jouees = 0;
    const jouer = (s, reste, trace) => {
      const presents = s.exercices.map((e) => e.exercise_slug);
      cibles.filter((c) => presents.indexOf(c) < 0).forEach((c) => {
        jouees += 1;
        const t = trace + ' +' + c;
        const v = S.ecartsRoutine(finie(ajouter(s, c)), ROUTINE()), d = dit(v), w = v.voulues.map((x) => x.exercise_slug);
        d.filter((x) => x.indexOf('retire ') === 0).forEach((x) => expect([t, x, trace.indexOf(R + '@' + x.slice(7) + ':') >= 0]).toEqual([t, x, true]));
        expect([t, new Set(w).size]).toEqual([t, w.length]);
        // Un exercice ajouté qui n'est pas de la routine est toujours dit « ajouté » ; un exercice de la routine revenu n'efface jamais son repos.
        if (ROUTINE_.indexOf(c) < 0) expect([t, d.indexOf('ajoute ' + c) >= 0]).toEqual([t, true]);
        else if (trace.indexOf(R + '@' + c + ':') < 0) expect([t, d.indexOf('repos ' + c)]).toEqual([t, -1]);
      });
      if (!reste) return;
      s.exercices.forEach((e, i) => [MP, R].forEach((g) => cibles.forEach((vers) => {
        if (presents.indexOf(vers) >= 0) return;
        jouer(depanner(s, i, vers, g), reste - 1, trace + ' ' + g + '@' + ROUTINE_[i] + ':' + e.exercise_slug + '>' + vers);
      })));
    };
    jouer(neuve(), 2, '');
    expect(jouees).toBeGreaterThan(100);
  });
});

describe('le catalogue ouvert depuis « Machine prise » note un dépannage', () => {
  const jouer = (ouvreur) => {
    const notes = [];
    const portee = { Object, seance: neuve(), Seance: Object.assign({}, S, { noterGeste: (s, g) => { notes.push(g); return S.noterGeste(s, g); } }),
      Moteur: { zoneParCle: () => null }, uuid: id, apresStructure: () => Promise.resolve(), poserLesChauffesDuRemplacant: () => Promise.resolve(),
      apresLEntreeDUnExercice: () => Promise.resolve(), zoneDuRemplacantDe: () => null, zoneDe: () => null, heriterRoutine: () => {},
      indiceOuNul: (v) => (typeof v === 'number' && isFinite(v) ? v : null), intentionCatalogue: null };
    const f = bac(portee, ['demanderRemplacement', 'ouvrirCatalogue', 'remplacerDansLaSeance', 'vueMachinePrise']);
    ouvreur(f, portee);
    // Le choix dans le catalogue : ce que fait `choisir` pour un remplacement en séance.
    f.remplacerDansLaSeance(portee.intentionCatalogue.remplace, 'curl_machine', portee.intentionCatalogue.geste);
    return notes;
  };
  test('« Chercher dans le catalogue » de la feuille « Machine prise » : `machine_prise`, sans rang', () => {
    const notes = jouer((f, p) => {
      p.freresDe = () => []; p.cousinsDe = () => [];
      p.Seance.plusTard = () => ({ possible: false });
      f.vueMachinePrise([{ exercices: [] }, { exercices: [] }], 1, 1).surCatalogue();
    });
    expect(notes).toEqual([{ geste: 'machine_prise', slug: 'curl', vers: 'curl_machine', rang: undefined, lignes: undefined }]);
  });
  test('« Remplacer » du menu : `remplacement`, comme avant', () => {
    const notes = jouer((f) => f.demanderRemplacement(1));
    expect(notes[0].geste).toBe('remplacement');
  });
  test('le choix du catalogue passe le geste de l’intention', () => {
    const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(APP).toContain('remplacerDansLaSeance(intentionCatalogue.remplace, exo.slug, intentionCatalogue.geste)');
  });
});
