// tests/unit/v2-film-attendu.test.js — 27/12/2026, delta « Importer avant le film ». La carte, l'import qui la fait changer, et « Me prévenir » joué dans le vrai `app.js`.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const F = require('../../v2/js/film-attendu.js');
const Push = require('../../v2/js/push.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const APP = lire('v2/js/app.js');
const extraire = (n) => APP.match(new RegExp('^  (async )?function ' + n + '\\([\\s\\S]*?^  }', 'm'))[0];
const vue = (cartes, o) => F.carte(Object.assign({ an: 2026, cartes, dejaImporte: false, peutPrevenir: true }, o));
const boutons = (c) => c.accueil.carte.propositions.map((p) => p.libelle);

describe('la carte « Ton film arrive »', () => {
  test('⚠️ du 26 au 31 décembre, jamais avant ni après', () => {
    expect(['2026-12-25', '2026-12-26', '2026-12-31', '2027-01-01', '2027-12-26'].map(F.anneeAttendue)).toEqual([null, 2026, 2026, null, 2027]);
  });
  test('importer d’abord, être prévenu ensuite ; sans notifications possibles, importer seul', () => {
    expect(boutons(vue({}))).toEqual(['Importer', 'Me prévenir quand il est prêt']);
    expect(boutons(vue({}, { peutPrevenir: false }))).toEqual(['Importer']);
    expect(vue({}).accueil.fait).toBe(F.MOTS.arrive);
    expect([vue({}).accueil.precision, vue({}, { dejaImporte: true }).accueil.precision]).toEqual([F.MOTS.trou, F.MOTS.dejaImporte]);
  });
  test('⚠️ « Non » la ferme pour cette année, pas pour la suivante', () => {
    const non = F.avec({ autre: 1 }, 2026, { non: '2026-12-27' });
    expect(non.autre).toBe(1);
    expect(vue(non)).toBeNull();
    expect(vue(non, { an: 2027 })).not.toBeNull();
  });
  test('⚠️ prévenu mais rien importé : elle demande encore les séances ; importé et prévenu : elle se tait', () => {
    const prevenu = F.avec({}, 2026, { prevenir: '2026-12-27' }), importe = F.avec({}, 2026, { importe: '2026-12-27' });
    expect([vue(prevenu).accueil.fait, boutons(vue(prevenu))]).toEqual([F.MOTS.encore, ['Importer']]);
    expect([vue(importe).accueil.fait, boutons(vue(importe))]).toEqual([F.MOTS.importe, ['Me prévenir']]);
    expect(vue(importe, { peutPrevenir: false })).toBeNull();
    expect(vue(F.avec(prevenu, 2026, { importe: '2026-12-28' }))).toBeNull();
  });
  test('⚠️ un import ne compte que s’il met une séance dans l’année du film, et dans la fenêtre', () => {
    expect(F.apresImport({ a: 1 }, ['2025-03-01', '2026-06-02'], '2026-12-28')).toEqual({ a: 1, 'film:2026': { importe: '2026-12-28' } });
    expect(F.apresImport({}, ['2025-03-01'], '2026-12-28')).toBeNull();
    expect(F.apresImport({}, ['2026-06-02'], '2026-11-28')).toBeNull();
  });
  test('des réponses illisibles ne cassent rien', () => {
    [null, 'x', [], { 'film:2026': 'x' }].forEach((c) => expect(vue(c)).not.toBeNull());
  });
  test('la base et l’app nomment le même type ; elle ouvre l’écran des bilans', () => {
    const sql = lire('v2-atelier/migrations-proposees/v2_203_notification_du_film.sql');
    expect(sql).toContain("VALUES ('" + F.TYPE + "', 'Mon film de l’année', 'Ton film de l’année est prêt.', 'Ton film de l’année est prêt.', true, 7, '/progression/bilans')");
    expect(lire('functions/api/push.js')).toContain('TTL_PAR_TYPE = { ' + F.TYPE + ': 86400 }');
  });
});

// Le vrai geste, sur une fausse base qui range les types comme `notifs_reglages_poser` (les clés données s'ajoutent).
function telephone(o) {
  const opt = o || {}, defauts = { reaction: true, commentaire: true, guilde_debut: false, film: true }, base = { types: Object.assign({}, opt.types), appareils: opt.appareils || 0 }, ordre = [];
  const lus = () => ({ types: Object.keys(defauts).map((t) => ({ type: t, actif: t in base.types ? base.types[t] : defauts[t] })) });
  const ctx = {
    console: { warn: () => {} }, Object, Promise, FilmAttendu: F, generation: 1, generationValide: (g) => g === ctx.generation, faitEquilibre: null, repeindreLesEquilibres: () => {}, envPush: () => ({ Notification: ctx.racine.Notification }),
    racine: { THConfig: { PUSH_VAPID_PUBLIQUE: 'k' }, Notification: { permission: opt.permission || 'granted' } }, texteErreur: String, notifsOuvertes: () => true,
    etatNotifs: { reglages: lus(), abonne: false, occupe: false }, reponsesDesCartes: () => ({}), jourDuJour: () => '2026-12-28', notes: [],
    noterLesReponses: (...a) => { ctx.notes.push(a); },
    Push: { MOTS: Push.MOTS, pourquoiRate: Push.pourquoiRate, etat: (e, ouvert, abonne) => (opt.permission === 'denied' ? 'bloquees' : abonne ? 'actif' : 'inactif'), fuseauDeLAppareil: () => 'Europe/Paris', abonnementActuel: async () => ({ endpoint: 'e' }), desabonner: async () => {},
      abonner: async () => { ordre.push('abonner'); if (opt.refus) throw new Error('autorisation_refusee'); return { endpoint: 'e' }; } },
    Donnees: { unAppareilPush: async () => base.appareils > 0, lireReglagesNotifs: async () => lus(),
      poserReglagesNotifs: async (p) => { ordre.push('types'); if (opt.panne === 'types') throw new Error('réseau'); Object.assign(base.types, p.types); },
      poserAppareilPush: async () => { ordre.push('appareil'); if (opt.panne === 'appareil') throw new Error('réseau'); base.appareils++; }, quitterAppareilPush: async () => { base.appareils = Math.max(0, base.appareils - 1); } }
  };
  ctx.rangerCetAppareil = ctx.Donnees.poserAppareilPush;
  vm.createContext(ctx);
  vm.runInContext(['peutPrevenirDuFilm', 'mePrevenirDuFilm', 'nePlusPrevenirDuFilm'].map(extraire).join('\n'), ctx);
  return { ctx, base, ordre, actifs: () => lus().types.filter((t) => t.actif).map((t) => t.type) };
}
describe('« Me prévenir »', () => {
  test('⚠️ aucun appareil n’en recevait : seul le film s’allume, les types avant l’appareil, puis « Annuler » rend tout', async () => {
    const t = telephone();
    await t.ctx.mePrevenirDuFilm(2026);
    expect([t.actifs(), t.base.appareils, t.ordre]).toEqual([['film'], 1, ['abonner', 'types', 'appareil']]);
    const [cartes, , texte, , , aussi] = t.ctx.notes[0];
    expect([cartes, texte]).toEqual([{ 'film:2026': { prevenir: '2026-12-28' } }, F.MOTS.notePrevenir]);
    await aussi();
    expect([t.actifs(), t.base.appareils]).toEqual([['reaction', 'commentaire', 'film'], 0]);
  });
  test('⚠️ un autre appareil en recevait : ses réglages ne bougent pas', async () => {
    const t = telephone({ appareils: 1, types: { commentaire: false } });
    await t.ctx.mePrevenirDuFilm(2026);
    expect(t.actifs()).toEqual(['reaction', 'film']);
  });
  test('⚠️ refusé, bloqué ou en panne : rien n’est noté « prévenu »', async () => {
    const refus = telephone({ refus: true }), bloque = telephone({ refus: true, permission: 'denied' }), panne = telephone({ panne: 'appareil' });
    for (const t of [refus, bloque, panne]) { await t.ctx.mePrevenirDuFilm(2026); expect([t.ctx.notes, t.base.appareils, t.ctx.etatNotifs.occupe]).toEqual([[], 0, false]); }
    expect([refus, bloque, panne].map((t) => t.ctx.faitEquilibre && t.ctx.faitEquilibre.texte)).toEqual([null, F.MOTS.bloquees, Push.MOTS.echec]);
  });
  test('⚠️ l’appareil n’a pas pu s’inscrire : les autres types du compte reprennent leur valeur', async () => {
    const t = telephone({ panne: 'appareil', types: { commentaire: false } });
    await t.ctx.mePrevenirDuFilm(2026);
    expect([t.actifs(), t.ctx.etatNotifs.abonne]).toEqual([['reaction', 'film'], false]);
  });
  test('⚠️ proposé seulement si la base connaît le film, et là où rien n’est allumé', () => {
    expect(telephone().ctx.peutPrevenirDuFilm()).toBe(true);
    const sans = telephone(); sans.ctx.etatNotifs.reglages = { types: [{ type: 'reaction', actif: true }] };
    const allume = telephone(); allume.ctx.etatNotifs.abonne = true;
    expect([sans, allume, telephone({ permission: 'denied' })].map((t) => t.ctx.peutPrevenirDuFilm())).toEqual([false, false, false]);
  });
});

describe('les réglages des notifications, lus au lancement ou en entrant dans Réglages (R217-1)', () => {
  test('⚠️ raté au lancement, repris à l’entrée de Réglages ; un écran repeint ne boucle pas', async () => {
    const reseau = { la: false }, essais = [], ctx = {
      Promise, accorderLesNotifications: async () => {}, poserLesNotesDuProfil: () => {}, Rendu: { rendreProfil: () => {} }, Routeur: {}, GROUPES_DU_PROFIL: [], $: () => ({}), construireVueDuProfil: () => ({ sections: [] }), notifsOuvertes: () => true, userId: () => 'u', envPush: () => ({}), racine: {},
      ecranCourant: 'liste', montrer: (e) => { ctx.ecranCourant = e; }, etatNotifs: { charge: false, tente: false, abonne: false, reglages: null, message: '', occupe: false },
      racine: {}, enveloppeAndroid: () => 0, Push: { MOTS: Push.MOTS, deuxFoisInstallee: async () => false, abonnementActuel: async () => ({ endpoint: 'e' }), fuseauDeLAppareil: () => 'Europe/Paris' },
      Donnees: { appareilPushConnu: async () => { essais.push(1); if (!reseau.la) throw new Error('réseau'); return true; }, lireReglagesNotifs: async () => ({ types: [] }), poserAppareilPush: async () => {} }
    };
    vm.createContext(ctx);
    vm.runInContext(['rendreReglagesEcran', 'repeindreLesNotifs', 'chargerLesNotifications'].map(extraire).join('\n'), ctx);
    const passe = () => new Promise((f) => setTimeout(f, 20));
    await ctx.chargerLesNotifications();                                   // au lancement, sans réseau
    ctx.rendreReglagesEcran(); await passe();                              // toujours sans réseau : un essai, le repeint n'en ajoute pas
    expect([essais.length, ctx.etatNotifs.message]).toEqual([2, Push.MOTS.hors_ligne]);
    reseau.la = true; ctx.ecranCourant = 'liste'; ctx.rendreReglagesEcran(); await passe();
    expect([essais.length, ctx.etatNotifs.abonne, ctx.etatNotifs.message]).toEqual([3, true, '']);
    ctx.ecranCourant = 'liste'; ctx.rendreReglagesEcran(); await passe();  // lu une fois : rien de plus
    expect(essais.length).toBe(3);
  });
  test('R222-1 — « installée deux fois ? » ne répond jamais : les réglages se chargent quand même ; répond après un changement de compte : ignoré', async () => {
    let repondre, peints = 0;
    const neuf = () => ({ charge: false, tente: false, abonne: false, reglages: null, message: '', occupe: false, double: false }), ctx = {
      Promise, accorderLesNotifications: async () => {}, racine: {}, enveloppeAndroid: () => 7, notifsOuvertes: () => true, userId: () => 'u', envPush: () => ({}), etatNotifs: neuf(), repeindreLesNotifs: () => { peints++; },
      Push: { MOTS: Push.MOTS, deuxFoisInstallee: () => new Promise((f) => { repondre = f; }), abonnementActuel: async () => ({ endpoint: 'e' }), fuseauDeLAppareil: () => 'Europe/Paris' },
      Donnees: { appareilPushConnu: async () => true, lireReglagesNotifs: async () => ({ types: [] }), poserAppareilPush: async () => {} }
    };
    vm.createContext(ctx);
    vm.runInContext(extraire('chargerLesNotifications'), ctx);
    const passe = () => new Promise((f) => setTimeout(f, 20));
    ctx.chargerLesNotifications(); await passe();
    expect([ctx.etatNotifs.charge, ctx.etatNotifs.abonne, ctx.etatNotifs.occupe, peints]).toEqual([true, true, false, 1]);
    repondre(true); await passe();
    expect([ctx.etatNotifs.double, peints]).toEqual([true, 2]);
    ctx.etatNotifs = neuf(); ctx.chargerLesNotifications(); await passe();
    const ancien = repondre; ctx.etatNotifs = neuf(); ancien(true); await passe();
    expect(ctx.etatNotifs.double).toBe(false);
  });
});
