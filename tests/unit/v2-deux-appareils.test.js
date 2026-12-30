'use strict';
// 30/12/2026 — ce qui arrive d'ailleurs se fond avec ce qui est ici (delta 2026-12-30-ce-qui-arrive-se-fond). Au navigateur : tests/banc/deux-appareils.js.
const fs = require('fs'), path = require('path'), vm = require('vm');
const charger = (n) => { const r = require('../../v2/js/' + n + '.js'); return Object.keys(r || {}).length ? r : null; };
const Modele = charger('modele') || self.THModele;
self.THModele = self.THModele || Modele;
const Routines = charger('routines') || self.THRoutines, Attente = charger('attente') || self.THAttente, Journal = charger('journal-seances') || self.THJournalSeances;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = APP.search(new RegExp('  (async )?function ' + nom + '\\(')); return APP.slice(i, APP.indexOf('\n  }\n', i) + 5); };
const exo = (id, slug, reps) => ({ id, exercise_slug: slug, series: [{ id: 's' + id, type_serie: 'travail', reps: reps || 8 }], repos_cible_s: 90, groupe_superset: null, note: null, zone: null });
const ids = (l) => l.map((e) => e.id);

describe('un refus ne vaut que pour ce qui a été envoyé', () => {
  const REFUS = { code: '23505', message: 'sets_rang_unique' };
  const entree = (version) => ({ cle: 'sets:s1', table: Attente.SETS, op: Attente.REMPLACER, id: 's1', seq: 1, version, essais: 0, bloquee: null, donnees: [] });
  test('⚠️ corrigée pendant l’envoi : la nouvelle version reste intacte et la vidange continue', () => {
    const file = [entree(2)], r = Attente.apresEchec(file, entree(1), REFUS);
    expect(r).toEqual({ file, suite: 'attend' });
    expect(Attente.prochaine(r.file)).toBe(file[0]);
  });
  test('la même version : refusée, comme avant', () => {
    const r = Attente.apresEchec([entree(1)], entree(1), REFUS);
    expect([r.suite, r.file[0].bloquee.code]).toEqual(['bloquee', '23505']);
  });
  test('une panne arrête toujours la vidange, corrigée ou non', () => {
    expect(Attente.apresEchec([entree(2)], entree(1), new TypeError('Failed to fetch')).suite).toBe('arret');
  });
});

describe('l’historique du téléphone, avec ce qui attend de partir', () => {
  const seances = [{ id: 'a', debut: '2026-12-01', titre: 'Haut', statut: 'terminee' }, { id: 'b', debut: '2026-12-02', statut: 'terminee' }];
  const series = [{ id: 'a1', session_id: 'a' }, { id: 'a2', session_id: 'a' }, { id: 'b1', session_id: 'b' }];
  const e = (table, op, id, donnees, plus) => Object.assign({ table, op, id, donnees }, plus);
  test('rien qui le concerne : rien ne change', () => {
    expect(Attente.historiqueAvecLaFile([], seances, series)).toBe(null);
    expect(Attente.historiqueAvecLaFile([e(Attente.SETS, Attente.REMPLACER, 'inconnue', [])], seances, series)).toBe(null);
  });
  test('⚠️ une série ajoutée revient, une série retirée ne revient pas, celle d’un autre appareil reste', () => {
    const r = Attente.historiqueAvecLaFile([e(Attente.SETS, Attente.REMPLACER, 'a', [{ id: 'a3', session_id: 'a' }], { connues: ['a1'] })], seances, series);
    expect(ids(r.series).sort()).toEqual(['a2', 'a3', 'b1']);
  });
  test('⚠️ une séance finie y entre avec ses séries, une séance en cours non, une séance supprimée en sort', () => {
    const r = Attente.historiqueAvecLaFile([
      e(Attente.SESSIONS, Attente.UPSERT, 'c', { id: 'c', debut: '2026-12-03', statut: 'terminee' }), e(Attente.SETS, Attente.REMPLACER, 'c', [{ id: 'c1', session_id: 'c' }]),
      e(Attente.SESSIONS, Attente.UPSERT, 'd', { id: 'd', debut: '2026-12-04', statut: 'en_cours' }), e(Attente.SETS, Attente.REMPLACER, 'd', [{ id: 'd1', session_id: 'd' }]),
      e(Attente.SESSIONS, Attente.UPSERT, 'a', { id: 'a', debut: '2026-12-01', statut: 'terminee', titre: 'Haut B' }), e(Attente.SESSIONS, Attente.SUPPRIMER, 'b', null)], seances, series);
    expect([ids(r.seances).sort(), ids(r.series).sort(), r.seances.find((x) => x.id === 'a').titre]).toEqual([['a', 'c'], ['a1', 'a2', 'c1'], 'Haut B']);
    expect([seances.length, series.length]).toEqual([2, 3]);
  });
  test('le démarrage le lit', () => { expect(extraire('chargerSeanceLocale')).toMatch(/adopterLaLecture\(r\);[\s\S]*Attente\.historiqueAvecLaFile\(attente, local\.seances, local\.series\)/); });
});

describe('une routine neuve, la réponse perdue', () => {
  function papier() {
    let enBase = null, v = 0;
    const etat = () => enBase && { version: String(v), routine: enBase };
    return { lire: () => enBase, ajouterAilleurs: (x) => { enBase = Object.assign({}, enBase, { routine_exercises: enBase.routine_exercises.concat([x]) }); v++; }, lectures: 0, perdre: false,
      async etatDeRoutine() { this.lectures++; return etat(); },
      async enregistrerRoutine(id, champs, lignes, version, creer) {
        if (!enBase && !creer) return { absente: true };
        if (enBase && version !== null && version !== String(v)) return { conflit: true, etat: etat() };
        enBase = { id, nom: champs.nom || enBase.nom, routine_exercises: lignes.map((l, rang) => Object.assign({}, l, { rang, routine_sets: (l.series || []).map((x, i) => Object.assign({}, x, { rang: i })) })) }; v++;
        if (this.perdre) { this.perdre = false; throw new TypeError('Failed to fetch'); }
        return { etat: etat() };
      } };
  }
  let n = 0; const contexte = { uuid: () => 'n' + (++n) };
  test('⚠️ complétée ailleurs avant le second essai : les deux exercices y sont', async () => {
    const base = papier(), b = { nom: 'Haut', exercices: [exo('a', 'x')] };
    base.perdre = true;
    expect((await Routines.enregistrer(b, base, contexte)).ok).toBe(false);
    base.ajouterAilleurs({ id: 'z', exercise_slug: 'ailleurs', rang: 1, routine_sets: [] });
    b.exercices.push(exo('b', 'y'));
    expect((await Routines.enregistrer(b, base, contexte)).ok).toBe(true);
    expect(base.lire().routine_exercises.map((e) => e.id).sort()).toEqual(['a', 'b', 'z']);
  });
  test('une première création ne lit rien ; jamais arrivée, le second essai la crée', async () => {
    const base = papier(), b = { nom: 'Haut', exercices: [exo('a', 'x')] };
    await Routines.enregistrer(b, base, contexte);
    expect(base.lectures).toBe(0);
    const vide = papier(), c = { nom: 'Bas', exercices: [exo('c', 'x')], idNeuf: 'k', envoyees: [[exo('c', 'x')]] };
    expect((await Routines.enregistrer(c, vide, contexte)).ok).toBe(true);
    expect(vide.lire().id).toBe('k');
  });
});

describe('une confirmation restée ouverte, la routine changée entre-temps', () => {
  function banc() {
    const poses = [], affichee = { id: 'r1', nom: 'Haut A', exercices: [exo('a', 'x'), exo('t', 'traction')] };
    const ctx = { Modele, Routines, Attente, routines: [affichee], generationRoutines: 0, uuid: () => 'n', poser: async (o) => { poses.push(o); } };
    vm.createContext(ctx);
    vm.runInContext(['poserLesExercices', 'routineVive', 'poserRoutineVoulue', 'ecrireDesRoutines', 'ecrituresDe'].map(extraire).join('\n'), ctx);
    return { ctx, poses, affichee, relire: () => { ctx.routines = [{ id: 'r1', nom: 'Haut A', exercices: [exo('a', 'x'), exo('t', 'traction'), exo('z', 'ailleurs')] }]; } };
  }
  const voulues = [exo('a', 'x')];
  test('⚠️ l’exercice ajouté ailleurs reste, à l’écran comme dans ce qui part ; « Annuler » rend la routine d’aujourd’hui', async () => {
    const b = banc(), avant = b.affichee.exercices;
    b.relire();
    const g = b.ctx.ecrireDesRoutines(b.ctx.ecrituresDe([{ routine_id: 'r1', avant, voulues }]));
    await g.ecriture;
    expect(ids(b.ctx.routines[0].exercices)).toEqual(['a', 'z']);
    expect(ids(b.poses[0].donnees.etapes[0])).toEqual(['a', 't']);
    expect(await g.annuler()).toBe('');
    expect(ids(b.ctx.routines[0].exercices)).toEqual(['a', 't', 'z']);
  });
  test('une carte qui tient l’ancienne routine en main écrit sur celle d’aujourd’hui', async () => {
    const b = banc(); b.relire();
    await b.ctx.poserRoutineVoulue(b.affichee, voulues);
    expect(ids(b.ctx.routines[0].exercices)).toEqual(['a', 'z']);
  });
  test('rien n’a changé : la liste voulue, telle quelle, et « Annuler » s’efface devant un geste plus récent', async () => {
    const b = banc(), g = b.ctx.ecrireDesRoutines([{ rt: b.affichee, voulues }]);
    await g.ecriture;
    expect(ids(b.ctx.routines[0].exercices)).toEqual(['a']);
    b.ctx.routines[0].exercices = [exo('q', 'autre')];
    expect(await g.annuler()).toMatch(/a changé depuis/);
  });
  test('ce que les cartes calculent dit d’où il part', () => {
    const r = [{ id: 'r1', exercices: [exo('a', 'x')] }];
    expect(Journal.changees(r, [{ id: 'r1', exercices: [] }])).toEqual([{ routine_id: 'r1', avant: r[0].exercices, voulues: [] }]);
  });
});

describe('une séance ouverte ou corrigée', () => {
  test('⚠️ « Modifier » relit la séance et ses séries, pas celles que l’écran montrait', () => {
    const j = {}, ctx = { local: { seances: [{ id: 's1', titre: 'Relue' }], exercices: [] }, Modele: { construireBlocs: (s) => ids(s) }, Seance: { reprendre: (l, b) => { j.recu = [l.titre, b]; return { id: l.id }; } },
      demanderLaMain: () => false, seanceEnCoursBloque: () => false, seriesIncompletes: () => false, seriesDe: () => [{ id: 'x1' }, { id: 'x2' }], connaitre: (s, l) => { j.connues = l; }, sauverSeance() {}, ouvrirLaSeance() {}, seance: null, chrono: null };
    vm.createContext(ctx); vm.runInContext(extraire('modifierSeance'), ctx);
    ctx.modifierSeance({ id: 's1', titre: 'À l’écran' });
    expect(j).toEqual({ connues: ['x1', 'x2'], recu: ['Relue', ['x1', 'x2']] });
  });
  test('⚠️ une séance ouverte pendant la lecture garde sa place', async () => {
    const ctx = { Attente, attente: [], generationValide: () => true, connaitre() {}, Donnees: {}, local: {}, Modele: { construireBlocs: () => [], blocsDeSeance: () => [], toursFaitsParGroupe: () => ({}) },
      Seance: { reprendre: (l) => ({ id: l.id }), avancerTours: (s) => s }, seance: null, chrono: null, suivreLaMontre() {}, sauverSeance: async () => {}, reprendreChrono() {}, rendreChrono() {}, console, texteErreur: String };
    let lue; ctx.Donnees.seriesDeSeance = () => new Promise((ok) => { lue = ok; });
    vm.createContext(ctx); vm.runInContext(extraire('reprendreDistante'), ctx);
    let p = ctx.reprendreDistante({ id: 'ailleurs' }, null, 1);
    ctx.seance = { id: 'mienne' }; lue([]); await p;
    expect(ctx.seance.id).toBe('mienne');
    ctx.seance = null; p = ctx.reprendreDistante({ id: 'ailleurs' }, null, 1); lue([]); await p;
    expect(ctx.seance.id).toBe('ailleurs');
  });
});
