'use strict';
// 30/12/2026 — la suite d'un envoi dans l'éditeur, l'ordre annulé, une séance corrigée (delta 2026-12-30-fin-de-seance-et-editeur). Au navigateur : tests/banc/fin-et-editeur.js.
const fs = require('fs'), path = require('path'), vm = require('vm');
const mainLibre = require('./helpers-main.js');
const charger = (n) => { const r = require('../../v2/js/' + n + '.js'); return Object.keys(r || {}).length ? r : null; };
const Modele = charger('modele') || self.THModele;
self.THModele = self.THModele || Modele;
const Seance = charger('seance') || self.THSeance, Routines = charger('routines') || self.THRoutines;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = APP.search(new RegExp('  (async )?function ' + nom + '\\(')); return APP.slice(i, APP.indexOf('\n  }\n', i) + 5); };
const exo = (id, slug, reps) => ({ id, exercise_slug: slug, series: [{ id: 's' + id, type_serie: 'travail', reps: reps || 8 }], repos_cible_s: 90, groupe_superset: null, note: null, zone: null });
const brouillon = (plus) => Object.assign({ id: 'r1', nom: 'Haut A', nomDepart: 'Haut', nomChange: true, dossier: null, exercices: [exo('a', 'x'), exo('b', 'y')], existantes: [exo('a', 'x')], envoyees: [[exo('a', 'x')]] }, plus);

describe('ce qui se tape pendant l’envoi', () => {
  test('rien de changé : le brouillon a fini son travail', () => {
    const b = brouillon();
    expect(Routines.suiteDeLEnvoi(b, Modele.copieProfonde(b), 'r1')).toBe(false);
  });
  test('⚠️ un changement reste, et repart de ce qui a été envoyé', () => {
    for (const changer of [(b) => { b.nom = 'Haut B'; }, (b) => { b.exercices[0].series[0].reps = 5; }, (b) => { b.dossier = 'Été'; }, (b) => { b.refus = ['z']; }]) {
      const b = brouillon({ id: null, idNeuf: 'n1' }), envoye = Modele.copieProfonde(b);
      changer(b);
      expect(Routines.suiteDeLEnvoi(b, envoye, 'n1')).toBe(true);
      expect(b).toMatchObject({ id: 'n1', nomDepart: 'Haut A', existantes: envoye.exercices, envoyees: [], nomChange: false });
      expect(b.idNeuf).toBe(undefined);
    }
  });
  test('⚠️ ce qu’un autre appareil a ajouté entre-temps n’est pas retiré par la suite', () => {
    const b = brouillon(), envoye = Modele.copieProfonde(b);
    b.exercices.pop();
    Routines.suiteDeLEnvoi(b, envoye, 'r1');
    expect(Routines.fusionnerDepuis([b.existantes], [exo('a', 'x'), exo('b', 'y'), exo('c', 'ailleurs')], b.exercices).map((e) => e.id)).toEqual(['a', 'c']);
  });
  function editeur(o) {
    const j = { sauves: 0, oublies: 0, vers: [], envoye: null }, n = {};
    const b = brouillon();
    const ctx = { Modele, Routines: Object.assign(Object.create(Routines), { valider: () => ({ valide: true }), enregistrer: (x) => { j.envoye = x; return new Promise((ok) => { j.repondre = ok; }); } }),
      Profil: { preparerChamps: () => ({}) }, champsDesRefus: () => ({}), profil: {}, brouillon: b, routines: [], attente: [], enregistrementEnCours: false, uuid: () => 'n', Attente: {}, Donnees: {},
      Routeur: { SAISIE: 'saisie', ROUTINE: 'routine' }, $: (id) => (n[id] = n[id] || { value: 'Haut A' }), ecranCourant: 'routine', messageVerdict: () => '', sauverBrouillon: async () => { j.sauves++; },
      oublierBrouillon: async () => { j.oublies++; }, adopterLaRoutineEcrite: async () => {}, chargerRoutines: async () => {}, allerA: (r) => j.vers.push(r), rendreSaisie() {}, proposerLeRefusAilleurs() {}, poserProfil: async () => {} };
    vm.createContext(mainLibre(ctx)); vm.runInContext(extraire('enregistrerBrouillon'), ctx);
    return { j, ctx, b, champ: n, lancer: async () => { const p = vm.runInContext('enregistrerBrouillon()', ctx); await new Promise((r) => setTimeout(r)); return { p }; } };
  }
  test('⚠️ ce qui part est une copie ; la suite reste à l’écran, en brouillon', async () => {
    const e = editeur(), { p } = await e.lancer();
    e.b.exercices[0].series[0].reps = 5; e.champ['champ-nom-routine'].value = 'Haut du lundi';
    expect([e.j.envoye.nom, e.j.envoye.exercices[0].series[0].reps]).toEqual(['Haut A', 8]);
    e.j.repondre({ ok: true, routine: { id: 'r1' } }); await p;
    expect([e.j.oublies, e.j.sauves, e.j.vers, e.b.nom]).toEqual([0, 2, ['routine'], 'Haut du lundi']);
  });
  test('⚠️ l’envoi échoue : tout est là, et le prochain essai sait ce qui est peut-être arrivé', async () => {
    const e = editeur(), { p } = await e.lancer();
    e.b.nom = 'Haut du lundi'; e.j.envoye.envoyees = [['reçu ?']];
    e.j.repondre({ ok: false, erreur: 'reseau' }); await p;
    expect([e.b.envoyees, e.j.oublies, e.j.vers, e.ctx.enregistrementEnCours]).toEqual([[['reçu ?']], 0, [], false]);
  });
  test('partie sur un autre écran pendant l’envoi : elle n’est pas ramenée', async () => {
    const e = editeur(), { p } = await e.lancer();
    e.ctx.ecranCourant = 'exercice'; e.j.repondre({ ok: true, routine: { id: 'r1' } }); await p;
    expect([e.j.oublies, e.j.vers]).toEqual([1, []]);
  });
});

test('⚠️ l’ordre annulé dans l’éditeur s’écrit aussi ; rien de déplacé, rien à écrire', () => {
  const jouer = (bouge) => {
    let sauves = 0;
    const a = { id: 'a' }, c = { id: 'c' }, ctx = { reorgDepart: [a, c], reorgOrdre: null, seance: null, brouillon: { exercices: bouge ? [c, a] : [a, c] }, surfaceReorg: () => 'routine', sauverBrouillon: () => { sauves++; }, fermerReorganisation() {} };
    vm.createContext(mainLibre(ctx)); ['ordreDeplace', 'abandonnerLOrdre'].forEach((n) => vm.runInContext(extraire(n), ctx));
    vm.runInContext('abandonnerLOrdre()', ctx);
    return [ctx.brouillon.exercices.map((e) => e.id).join(''), sauves];
  };
  expect([jouer(true), jouer(false)]).toEqual([['ac', 1], ['ac', 0]]);
});

test('⚠️ une séance finie, rouverte pour la corriger, n’est jamais « encore ouverte »', () => {
  const s = (statut) => ({ id: 's', statut, debut: '2026-12-20T10:00:00Z', exercices: [] });
  const maintenant = new Date('2026-12-30T10:00:00Z');
  expect(Seance.finOubliee(s('en_cours'), {}, maintenant)).not.toBe(null);
  expect(Seance.finOubliee(s(Seance.TERMINEE), {}, maintenant)).toBe(null);
});
