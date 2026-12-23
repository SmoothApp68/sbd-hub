//
// 23/12/2026 (relecture du soir, ROU-1 et ROU-3).
// ROU-1 : une séance faite avec une routine supprimée entre-temps était refusée à vie (23503, `sessions_routine_fk`).
// ROU-3 : une routine écrite, puis une relecture ratée : l'écran remontrait l'ancienne.
require('../../v2/js/modele.js');
const Attente = require('../../v2/js/attente.js');
const { bac } = require('./aide-bac-app.js');

const cle = (table, nom) => ({ code: '23503', message: 'insert or update on table "' + table + '" violates foreign key constraint "' + nom + '"' });
const SANS_ROUTINE = cle('sessions', 'sessions_routine_fk');
const seance = (extra) => Object.assign({ table: 'sessions', op: 'upsert', id: 's1', creation: true, donnees: { id: 's1', statut: 'terminee', routine_id: 'morte', titre: 'Push' } }, extra);
const jamais = async () => { throw new Error('ne doit pas être appelé'); };

describe('ROU-1 — la routine n’existe plus', () => {
  test('la séance repart aussitôt sans elle, tout le reste intact', async () => {
    const envois = [];
    const op = seance();
    const echec = await Attente.envoyer(op, async (o) => { envois.push(o.donnees); if (o.donnees.routine_id) throw SANS_ROUTINE; }, jamais);
    expect(echec).toBeNull();
    expect(envois).toEqual([op.donnees, Object.assign({}, op.donnees, { routine_id: null })]);
    expect(op.donnees.routine_id).toBe('morte');   // la file est une valeur : rien n'est modifié en place
  });
  test('avec, en plus, une autre séance ouverte en base : les deux se résolvent, dans les deux ordres', async () => {
    const conflit = { code: '23505', message: '"sessions_une_seule_en_cours"' };
    for (const routineDAbord of [true, false]) {
      let ouverte = true;
      const echec = await Attente.envoyer(seance(), async (o) => {
        const refus = [o.donnees.routine_id && SANS_ROUTINE, ouverte && conflit];
        const e = (routineDAbord ? refus : refus.reverse()).filter(Boolean)[0];
        if (e) throw e;
      }, async () => { ouverte = false; });
      expect(echec).toBeNull();
    }
  });
  test('⚠️ DISCRIMINANT — un autre 23503, ou la même clé sur une séance déjà sans routine, reste un refus, sans boucle', async () => {
    let n = 0;
    const autre = cle('sessions', 'sessions_user_id_fkey');
    expect(await Attente.envoyer(seance(), async () => { n++; throw autre; }, jamais)).toBe(autre);
    expect(await Attente.envoyer(seance({ donnees: { id: 's1', routine_id: null } }), async () => { n++; throw SANS_ROUTINE; }, jamais)).toBe(SANS_ROUTINE);
    expect(n).toBe(2);
    expect(Attente.estDefinitive(autre)).toBe(true);
  });
  test('un conflit qui ne se lève pas ne tourne pas sans fin', async () => {
    let n = 0;
    const conflit = { code: '23505', message: '"sessions_une_seule_en_cours"' };
    expect(await Attente.envoyer(seance(), async () => { n++; throw conflit; }, async () => {})).toBe(conflit);
    expect(n).toBe(2);
  });
  test('le réseau coupe au second essai : l’entrée reste, à retenter', async () => {
    const coupure = new Error('Failed to fetch');
    const f = Attente.poser([], seance());
    const op = Attente.prochaine(f);
    const e = await Attente.envoyer(op, async (o) => { throw o.donnees.routine_id ? SANS_ROUTINE : coupure; }, jamais);
    expect(e).toBe(coupure);
    const issue = Attente.apresEchec(f, op, e);
    expect(issue.suite).toBe('arret');
    expect(issue.file[0].bloquee).toBeNull();
  });
  test('le choix de la semaine d’une routine supprimée part avec elle ; un autre refus reste', () => {
    const f = Attente.poser([], { table: 'semaine_choix', op: 'upsert', id: '2026-12-21|morte', donnees: { routine_id: 'morte' } });
    const op = Attente.prochaine(f);
    expect(Attente.apresEchec(f, op, cle('semaine_choix', 'semaine_choix_routine_id_fkey'))).toEqual({ file: [], suite: 'caduque' });
    expect(Attente.apresEchec(f, op, cle('semaine_choix', 'semaine_choix_user_id_fkey')).suite).toBe('bloquee');
  });
  test('à l’ouverture, ce qui avait déjà été refusé pour cette raison repart ; le reste ne bouge pas', () => {
    let f = Attente.poser([], seance());
    f = Attente.marquerEchec(f, 'sessions:s1', SANS_ROUTINE);
    f = Attente.poser(f, seance({ id: 's2' }));
    f = Attente.marquerEchec(f, 'sessions:s2', cle('sessions', 'sessions_user_id_fkey'));
    expect(f.every((e) => !!e.bloquee)).toBe(true);
    const r = Attente.reparerRefusResolus(f);
    expect(r.entrees).toBe(1);
    expect(r.file.map((e) => [e.id, !!e.bloquee])).toEqual([['s1', false], ['s2', true]]);
  });
});

describe('ROU-3 — ce que la base a écrit entre tout de suite dans la mémoire et la copie du téléphone', () => {
  const brute = (id, nom, extra) => Object.assign({ id, nom, dossier: null, rang: 0, user_id: 'moi', routine_exercises: [] }, extra);
  function app(copie, extra) {
    const vrais = Object.assign({
      routines: copie.map((r) => Object.assign({}, r)), generationRoutines: 0, etatRoutines: { code: 'ok' }, attente: [], Promise, Object,
      idUtilisateur: () => 'moi', normaliserRoutine: (r) => Object.assign({}, r), texteErreur: String, console: { warn: () => {} },
      Cache: {
        lireTout: async () => copie.slice(),
        ecrireLot: async (m, l) => l.forEach((x) => { const i = copie.findIndex((y) => y.id === x.id); if (i < 0) copie.push(x); else copie[i] = x; }),
        supprimer: async (m, ids) => ids.forEach((id) => copie.splice(copie.findIndex((y) => y.id === id), 1))
      }
    }, extra);
    return { vrais, f: bac(vrais, ['garderLaCopie', 'poserLaListe', 'adopterLaRoutineEcrite', 'adopterDesChamps', 'oublierLaRoutine', 'routinesALEcran', 'routinesPretes']) };
  }
  const noms = (l) => l.map((r) => r.nom);

  test('une routine changée (son nom compris) et une routine créée', async () => {
    const copie = [brute('a', 'Push'), brute('b', 'Pull')];
    const { f, vrais } = app(copie);
    await f.adopterLaRoutineEcrite(brute('a', 'Push neuf'));
    await f.adopterLaRoutineEcrite(brute('c', 'Jambes'));
    expect(noms(vrais.routines)).toEqual(['Push neuf', 'Pull', 'Jambes']);
    expect(noms(copie)).toEqual(['Push neuf', 'Pull', 'Jambes']);
    expect(vrais.generationRoutines).toBe(2);
  });
  test('un ordre, un dossier : les champs seuls', async () => {
    const copie = [brute('a', 'Push'), brute('b', 'Pull', { rang: 1 })];
    const { f, vrais } = app(copie);
    await f.adopterDesChamps({ a: { rang: 1 }, b: { rang: 0, dossier: 'Neuf' } });
    [vrais.routines, copie].forEach((l) => expect(l.map((r) => [r.rang, r.dossier])).toEqual([[1, null], [0, 'Neuf']]));
  });
  test('une routine supprimée ne se montre plus, ni ne revient de la copie', async () => {
    const copie = [brute('a', 'Push'), brute('b', 'Pull')];
    const { f, vrais } = app(copie);
    await f.oublierLaRoutine('a');
    expect(noms(vrais.routines)).toEqual(['Pull']);
    expect(noms(copie)).toEqual(['Pull']);
  });
  test('une bibliothèque jamais lue ne se réduit pas à la routine écrite ; un autre compte ne reçoit rien', async () => {
    const copie = [];
    const { f, vrais } = app(copie, { etatRoutines: { code: 'jamais' } });
    await f.adopterLaRoutineEcrite(brute('a', 'Push'));
    expect(vrais.routines).toEqual([]);
    expect(noms(copie)).toEqual(['Push']);
    await f.adopterLaRoutineEcrite(brute('z', 'À un autre', { user_id: 'autre' }));
    expect(noms(copie)).toEqual(['Push']);
  });
});
