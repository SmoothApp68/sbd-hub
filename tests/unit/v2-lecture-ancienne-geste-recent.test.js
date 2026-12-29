/**
 * @jest-environment node
 */
// 23/12/2026 — UNE LECTURE ANCIENNE N'ÉCRASE JAMAIS UN GESTE PLUS RÉCENT (ECRAN-SAISIE, « Delta du 23/12/2026 — ne jamais perdre une
// séance », suite). Ce qui a été lu (la liste du serveur, l'écran d'avant une attente, la copie de la file d'une autre fenêtre, le
// disque d'un autre compte) est plus vieux que ce que la personne vient de faire : c'est son geste qui fait foi.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const APP = lire('app.js');
const Attente = require('../../v2/js/attente.js');
const Sync = require('../../v2/js/sync.js');

function extraire(nom) {
  const debut = APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[^\\n]*', 'm'));
  if (!debut) throw new Error('fonction introuvable : ' + nom);
  if (/\}\s*(\/\/.*)?$/.test(debut[0])) return debut[0];
  return APP.slice(debut.index).match(/^[\s\S]*?^  }/m)[0];
}
function bac(base, noms) {
  const ctx = vm.createContext(Object.assign({ console: { warn: () => {}, log: () => {} }, Promise, Object, setTimeout, clearTimeout, compteDuMoment: () => () => true, Attente }, base));
  noms.forEach((n) => vm.runInContext(extraire(n), ctx));
  return ctx;
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 0));

describe('la synchronisation : la liste lue avant le geste', () => {
  const finie = { id: 's1', statut: 'terminee' };
  test('⚠️ une séance terminée pendant la lecture garde la version de l’appareil', () => {
    const r = Sync.remplacer([{ id: 's1', statut: 'en_cours' }, { id: 's2', statut: 'terminee' }],
      { conserver: { s1: Attente.UPSERT }, existants: [finie] });
    expect(r).toEqual([finie, { id: 's2', statut: 'terminee' }]);
  });
  test('⚠️ une séance supprimée pendant la lecture ne revient pas, ses séries non plus', () => {
    const o = { conserver: { s1: Attente.SUPPRIMER }, existants: [] };
    expect(Sync.remplacer([{ id: 's1', statut: 'terminee' }], o)).toEqual([]);
    expect(Sync.seriesARecevoir([{ id: 'a', session_id: 's1' }, { id: 'b', session_id: 's2' }], o).map((x) => x.id)).toEqual(['b']);
  });
  test('témoins : sans geste, le serveur fait foi ; la séance ouverte garde ses lignes du serveur', () => {
    expect(Sync.remplacer([{ id: 's1', titre: 'neuf' }], { conserver: {}, existants: [{ id: 's1', titre: 'vieux' }] })).toEqual([{ id: 's1', titre: 'neuf' }]);
    const ouverte = { conserver: { s1: Attente.REMPLACER }, existants: [] };
    expect(Sync.remplacer([{ id: 's1' }], ouverte)).toHaveLength(1);
    expect(Sync.seriesARecevoir([{ id: 'a', session_id: 's1' }], ouverte)).toHaveLength(1);
  });
  test('⚠️ les séances touchées : la file ET ce qui en est parti depuis le début ; la suppression l’emporte', () => {
    const ctx = bac({ attente: [{ table: 'sets', id: 's3', op: 'remplacer' }],
      gestesEnVol: { sessions: { s1: 'supprimer' }, sets: { s1: 'remplacer', s2: 'remplacer' }, body_weight_log: { p: 'upsert' } } }, ['seancesTouchees']);
    expect(vm.runInContext('JSON.stringify(seancesTouchees())', ctx)).toBe(JSON.stringify({ s1: 'supprimer', s2: 'remplacer', s3: 'remplacer' }));
  });
  test('la file au départ de la synchronisation est notée, et les deux gestes locaux se notent avant toute attente', () => {
    expect(extraire('synchroniser')).toMatch(/gestesEnVol = \{\};\s*\n\s*attente\.forEach\(noterGesteEnVol\);/);
    expect(extraire('supprimerSeance')).toMatch(/^[^\n]*\n\s*noterGesteEnVol\(/);
    expect(extraire('adopterLocalement')).toMatch(/^[^\n]*\n\s*noterGesteEnVol\(/);
  });
});

describe('« Démarrer » : ce qui était vrai avant l’attente', () => {
  const monter = (plus) => {
    const j = { departs: 0, bloque: 0 };
    const ctx = bac(Object.assign({ demanderLaMain: () => false, departEnCours: null, DELAI_AVANT_COMMENCER: 1500, sessionActive: {}, horsLigne: () => false, seance: null,
      seancesDeLAppareil: () => ({}), seancesEtrangeres: () => [], texteErreur: String,
      seanceEnCoursBloque: () => { if (!ctx.seance) return false; j.bloque++; return true; },
      Donnees: { seancesEnCours: () => tick(20).then(() => []) }, lireActivite: async () => [],
      creer: async () => { await tick(5); j.departs++; ctx.seance = { id: 'n' + j.departs }; } }, plus),
    ['unSeulDepart', 'avantDeCommencer', 'demanderPuisCommencer']);
    return { ctx, j };
  };
  test('⚠️ deux appuis pendant la lecture : une seule séance', async () => {
    const { ctx, j } = monter();
    await Promise.all([vm.runInContext('avantDeCommencer(creer)', ctx), vm.runInContext('avantDeCommencer(creer)', ctx)]);
    expect(j.departs).toBe(1);
  });
  test('⚠️ une séance ouverte pendant la lecture n’est jamais remplacée', async () => {
    const { ctx, j } = monter();
    const p = vm.runInContext('avantDeCommencer(creer)', ctx);
    ctx.seance = { id: 'reprise' };
    await p;
    expect([j.departs, j.bloque, ctx.seance.id]).toEqual([0, 1, 'reprise']);
  });
  test('un départ qui échoue ne bloque pas le suivant', async () => {
    const { ctx, j } = monter();
    await vm.runInContext('avantDeCommencer(function () { throw new Error("x"); })', ctx).catch(() => {});
    await tick();
    await vm.runInContext('avantDeCommencer(creer)', ctx);
    expect(j.departs).toBe(1);
  });
});

describe('une correction attend sa réponse à un seul endroit', () => {
  const monter = () => bac({ correctionsRetenues: { x1: { charge_kg: '125' } },
    seance: { id: 's', exercices: [{ series: [{ id: 'x1', charge_kg: 100 }] }] },
    casesPerduesPar: () => [],
    questionDe: () => ({ mode: 'correction' }), questionDeCorrection: () => ({ genre: 'hausse' }), questionsDesCorrections: () => ({}), sauverSeance: () => {}, poserQuestionDeSaisie: () => {}, ecranCourant: 'seance', rendreSeance: () => {}, vus: [], amenerEnVue: function (p) { this.vus.push(p); },
    Seance: { partEnBase: () => true, modifierSerie: (s, i, j, c) => ({ id: s.id, exercices: [{ series: [Object.assign({}, s.exercices[0].series[0], c)] }] }) } },
  ['retirerLaCorrection', 'montrerLaCorrectionEnAttente', 'reglerLesCorrections', 'reglerLaCorrection']);
  test('⚠️ la question posée, la correction reste retenue : la séance ne part pas avec l’ancienne valeur', () => {
    const ctx = monter();
    vm.runInContext('reglerLesCorrections()', ctx);
    expect([ctx.seance.exercices[0].series[0].charge_kg, ctx.correctionsRetenues]).toEqual([100, { x1: { charge_kg: '125' } }]);
    ctx.questionDeCorrection = () => null;   // rien à demander : elle s'écrit
    vm.runInContext('reglerLesCorrections()', ctx);
    expect([ctx.seance.exercices[0].series[0].charge_kg, ctx.correctionsRetenues]).toEqual(['125', {}]);
    expect(APP).not.toMatch(/entree\.champs = retenue/);
    expect(extraire('terminerSeance')).toMatch(/^[^\n]*\n\s*if \(demanderLaMain\(\)\) return;[^\n]*\n\s*if \(montrerLaCorrectionEnAttente\(\)\) return;/);
  });
  test('« Terminer » montre d’abord la question sans réponse', () => {
    const ctx = monter();
    ctx.amenerEnVue = (p) => ctx.vus.push(p);
    expect(vm.runInContext('montrerLaCorrectionEnAttente()', ctx)).toBe(true);
    expect(ctx.vus).toHaveLength(1);
    ctx.questionDe = () => null;
    expect(vm.runInContext('montrerLaCorrectionEnAttente()', ctx)).toBe(false);
  });
});

describe('« Modifier » une séance passée : rien ne part avant « Enregistrer »', () => {
  const monter = (statut) => {
    const j = { poses: [], retours: [] };
    const ctx = bac({ local: { seances: [{ id: 's1' }] }, seance: { id: 's1', statut, exercices: [] }, correctionsRetenues: { a: 1 }, questionsDeSaisie: { seance: 's1', liste: { a: 1 } }, chrono: null,
      suppressionDifferee: null, semerSeance: () => {}, connaitre: () => [], Seance: { TERMINEE: 'terminee', lignes: () => [] },
      demanderLaMain: () => false, viderPhotosFin: () => {},
      poser: (o) => { j.poses.push(o.table + ':' + o.op); return Promise.resolve(); },
      oublierSuppressionDifferee: () => {}, rendreToastAnnuler: () => {}, arreterMinuteur: () => {}, rendreChrono: () => {},
      retirerLeBrouillonFini: async () => {}, oublierConnues: async () => {}, oublierConsignes: async () => {}, Routeur: { SEANCE: 'seance' },
      allerA: (v, p) => j.retours.push(p.id), rendreDetail: () => {} },
    ['enEdition', 'poserSeries', 'annulerLesModifications', 'quitterLaModification', 'abandonnerSeance', 'videesParLeGeste', 'modificationAnnulable']);
    return { ctx, j };
  };
  test('⚠️ un geste n’envoie rien ; en séance, il envoie', async () => {
    const m = monter('terminee');
    await vm.runInContext('poserSeries()', m.ctx);
    expect(m.j.poses).toEqual([]);
    expect(vm.runInContext('Object.keys(videesParLeGeste({ a: true })).length', m.ctx)).toBe(0);
    const s = monter('en_cours');
    await vm.runInContext('poserSeries()', s.ctx);
    expect(s.j.poses).toEqual(['sets:remplacer']);
  });
  test('⚠️ « Annuler les modifications » (et tout abandon) ne supprime jamais la séance passée', async () => {
    const { ctx, j } = monter('terminee');
    await vm.runInContext('abandonnerSeance()', ctx);
    expect(j.poses).toEqual([]);
    expect(ctx.seance).toBe(null);
    expect(ctx.correctionsRetenues).toEqual({});
    expect(j.retours).toEqual(['s1']);
  });
  test('⚠️ « Terminer » envoie les séries de la séance qu’il vient de terminer (elle a le statut d’une Modification)', async () => {
    const { ctx, j } = monter('terminee');
    await vm.runInContext('poserSeries(seance)', ctx);
    expect(j.poses).toEqual(['sets:remplacer']);
    expect(extraire('terminerSeance')).toMatch(/await poserSeries\(seance\);/);
  });
  test('⚠️ une séance terminée absente de l’historique (l’app tuée pendant « Terminer ») ne s’oublie pas', () => {
    const { ctx } = monter('terminee');
    ctx.local.seances = [];
    expect(vm.runInContext('modificationAnnulable()', ctx)).toBe(false);
  });
  test('à l’enregistrement : les séries ajoutées, et celles qui n’observent plus leur pari', () => {
    const type = (s) => s.type_serie || 'travail';
    const avant = [{ id: 'a' }, { id: 'b' }, { id: 'c', type_serie: 'travail' }];
    const apres = [{ id: 'a', type_serie: 'travail' }, { id: 'c', type_serie: 'echauffement' }, { id: 'n' }];
    expect(Sync.seriesQuiNObserventPlus(avant, apres, type)).toEqual(['b', 'c']);
    expect(Sync.seriesNouvelles(avant, apres)).toEqual(['n']);
  });
});

describe('la file : des séries refusées ne retiennent pas leur séance', () => {
  const refus = { code: '23503', message: 'x' };
  const e = (seq, table, id, plus) => Object.assign({ seq, cle: table + ':' + id, table, id, op: 'upsert', version: 1, bloquee: null }, plus);
  test('⚠️ la ligne « terminée » part ; ce qui lit les séries attend', () => {
    const file = [e(1, 'sets', 's1', { bloquee: refus }), e(2, 'records', 'r1', { depend: 's1' }), e(3, 'sessions', 's1')];
    expect(Attente.prochaine(file).cle).toBe('sessions:s1');
    expect(Attente.prochaine(file.slice(0, 2))).toBe(null);
  });
  test('une séance refusée retient toujours ses séries', () => {
    expect(Attente.prochaine([e(1, 'sessions', 's1', { bloquee: refus }), e(2, 'sets', 's1')])).toBe(null);
  });
  test('⚠️ la séance montée, ses séries refusées faute de séance repartent ; un autre refus reste', () => {
    const file = [e(1, 'sets', 's1', { bloquee: refus }), e(2, 'sessions', 's1')];
    expect(Attente.prochaine(Attente.apresSucces(file, file[1])).cle).toBe('sets:s1');
    file[0].bloquee = { code: '23505' };
    expect(Attente.prochaine(Attente.apresSucces(file, file[1]))).toBe(null);
  });
});

describe('une seconde fenêtre', () => {
  const neuf = (locks) => {
    const racine = { navigator: locks === false ? {} : { locks: { request: (n, o, f) => Promise.resolve(f(null)) } },
      indexedDB: { open: () => { throw new Error('disque touché'); } } };
    racine.self = racine;
    vm.runInNewContext(lire('cache.js'), Object.assign(racine, { setTimeout, clearTimeout, Promise, Object, Error }));
    return racine.THCache;
  };
  test('⚠️ une page qui lit seulement n’envoie pas ; sans Web Locks, elle envoie', async () => {
    const c = neuf();
    expect(c.peutEnvoyer()).toBe(true);
    await c.devenirEcrivain(5);
    expect([c.estLecteur(), c.peutEnvoyer()]).toEqual([true, false]);
    const sans = neuf(false);
    await sans.devenirEcrivain(5);
    expect([sans.estLecteur(), sans.peutEnvoyer()]).toEqual([true, true]);
  });
  test('⚠️ les trois envois (la file, le profil, le groupe) lisent la même garde', () => {
    ['vidanger', 'envoyerProfilMaintenant', 'envoyerFileGroupe'].forEach((n) => expect(extraire(n)).toMatch(/Cache\.peutEnvoyer\(\)/));
  });
  test('⚠️ le disque d’un autre compte ne se lit pas', async () => {
    const c = neuf();
    c.ignorerLeDisque(true);
    await expect(c.lireTout('seances')).rejects.toMatchObject({ code: 'AUTRE_COMPTE' });
    c.ignorerLeDisque(false);
    await expect(c.lireTout('seances')).rejects.not.toMatchObject({ code: 'AUTRE_COMPTE' });
    expect(extraire('entrerVraiment')).toMatch(/ignorerLeDisque\(false\);[\s\S]*garantirProprietaire[\s\S]*'LECTEUR'\) Cache\.ignorerLeDisque\(true\)/);
  });
});
