'use strict';
// 23/12/2026 — une photo ou une vidéo n'est jamais perdue sans un mot (SOC-5) et une place pleine se dit (BDD-1). Les vraies fonctions d'app.js.
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
const muet = jest.spyOn(console, 'warn').mockImplementation(() => {});
afterAll(() => muet.mockRestore());
const tour = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setTimeout(r, 0)); };

function appareil(o) {
  const vu = Object.assign({ garde: new Map(), envoyes: [], dits: null, essais: 0 }, {});
  const bac = Object.assign({
    Cache: { peutEnvoyer: () => true, lireTout: async () => [...vu.garde.values()], supprimer: async (m, ids) => { ids.forEach((id) => vu.garde.delete(id)); },
      ecrireLot: async (m, l) => { l.forEach((x) => { if ((x.a_reduire && o.sansPlace) || o.refuse) throw new Error('quota'); vu.garde.set(x.id, x); }); } },
    Donnees: { maPlaceMedias: async () => o.place || null, mesMedias: async () => o.enLigne || [], mesVideos: async () => [], seanceEnLigne: async () => true, plafondDeVideos: () => false,
      reduirePhoto: async (f) => { if (o.illisible) throw new Error('x'); return 'petite ' + f; },
      envoyerPhotosSeance: async (s, moi, lot) => { for (const m of lot) { vu.envoyes.push(m.id + ':' + m.blob); await m.apres(); } } },
    Video: () => ({ LIMITES: { ordre: 4, parPersonne: 20 }, possible: () => true, phraseDe: (e) => 'phrase ' + e.cle,
      preparer: () => { vu.essais++; return new Promise((ok, non) => { vu.finir = () => ok({ blob: 'petite', secondes: 12 }); vu.rater = (cle) => non({ cle }); }); } }),
    URL: { revokeObjectURL() {}, createObjectURL: () => 'u' }, texteErreur: String, uuid: () => 'v1', userId: () => 'moi', sessionActive: true, seance: null,
    dessinerFil() {}, redessinerVideoFin() {}, videoFin: null, videoEnRoute: null, enReduction: {}, REDUCTIONS_MAX: 3, mediasEnCours: null, mediasARelancer: false, mediasDits: [],
    mediasSansPlace: [], toastRecap: null, garderLaPageDeFin: async () => {}, compteDuMoment: () => () => true }, o.bac);
  const noms = ['lireLesMedias', 'rangerLesMedias', 'sortirLesMedias', 'poserLesMediasSansPlace', 'preparerVideoFin', 'entreeDeVideo', 'mediaGarde', 'garderLaVideo', 'mediaNonReduit', 'reprendreLesReductions', 'envoyerVideoFin', 'oublierVideoFin',
    'envoyerLesMedias', 'envoyerLaFileDesMedias'];
  const f = new Function(...Object.keys(bac), noms.map(extraire).join('\n') + '\nreturn { envoyerVideoFin, envoyerLesMedias, choisir: function (v) { videoFin = v; }, ' +
    'enRoute: function () { return videoEnRoute; }, dits: function () { return mediasDits; }, enMemoire: function () { return mediasSansPlace; } };')(...Object.values(bac));
  return Object.assign(vu, f);
}
const choisie = () => ({ etape: 'choix', duree: 40, debut: 5, fin: 20, fichier: 'originale', url: 'u', seance: 's' });

describe('« Enregistrer » pendant la réduction (SOC-5)', () => {
  test('l’original est gardé tout de suite, « Quitter » n’attend que lui ; réduite, elle le remplace et part', async () => {
    const t = appareil({});
    t.choisir(choisie()); t.envoyerVideoFin('s');
    await t.enRoute();
    expect(t.garde.get('v1')).toMatchObject({ user_id: 'moi', session_id: 's', genre: 'video', a_reduire: { fichier: 'originale', debut: 5, fin: 20 } });
    expect(t.envoyes).toEqual([]);
    t.finir(); await tour();
    expect(t.envoyes).toEqual(['v1:petite']);
    expect(t.garde.size).toBe(0);
  });
  test('⚠️ l’app fermée pendant la réduction : à la réouverture elle reprend, puis part', async () => {
    const avant = appareil({});
    avant.choisir(choisie()); avant.envoyerVideoFin('s'); await avant.enRoute();
    const apres = appareil({});
    avant.garde.forEach((m, id) => apres.garde.set(id, m));
    apres.envoyerLesMedias(false); await tour();
    expect(apres.essais).toBe(1);
    apres.envoyerLesMedias(false); await tour();
    expect(apres.essais).toBe(1);                    // déjà en cours : pas deux fois
    apres.finir(); await tour();
    expect(apres.envoyes).toEqual(['v1:petite']);
  });
  test('⚠️ elle ne se réduit pas : le fil le dit, avec la raison ; sans réseau pour l’outil, elle attend sans compter un essai', async () => {
    const t = appareil({});
    t.choisir(choisie()); t.envoyerVideoFin('s'); await tour();
    t.rater('lourde'); await tour();
    expect(t.dits()).toEqual([{ quoi: 'echec', id: 'v1', texte: 'Ta vidéo n’est pas partie. phrase lourde' }]);
    const u = appareil({});
    u.garde.set('v1', { id: 'v1', user_id: 'moi', session_id: 's', genre: 'video', a_reduire: { fichier: 'o', debut: 0, fin: 5, essais: 1 } });
    u.envoyerLesMedias(false); await tour(); u.rater('chargement'); await tour();
    expect(u.garde.get('v1').a_reduire.essais).toBe(1);
    expect(u.dits()).toEqual([]);
  });
  test('⚠️ l’original gardé, la version réduite refusée par le disque : c’est elle qui part, réduite une seule fois ; l’original reste une copie', async () => {
    const o = { refuse: true, bac: {} }, t = appareil(o);
    t.garde.set('p1', { id: 'p1', user_id: 'moi', session_id: 's', genre: 'photo', ordre: 0, a_reduire: { fichier: 'f', essais: 0 } });
    let vu = null;
    o.enLigne = []; o.place = { octets: 9, max: 9 };   // aucune place en ligne : elle attend
    t.envoyerLesMedias(false); await tour();
    vu = t.enMemoire();
    expect(vu.map((m) => [m.id, m.blob, m.a_reduire, m.copie_gardee])).toEqual([['p1', 'petite f', null, true]]);
    expect(t.garde.get('p1').a_reduire.essais).toBe(0);
    o.place = null; t.envoyerLesMedias(false); await tour();
    expect(t.envoyes).toEqual(['p1:petite f']);
    expect([t.garde.size, t.enMemoire()]).toEqual([0, []]);
  });
  test('trois fermetures : elle s’arrête et le dit ; pendant une séance, elle attend', async () => {
    const entree = (essais) => ({ id: 'v1', user_id: 'moi', session_id: 's', genre: 'video', a_reduire: { fichier: 'o', debut: 0, fin: 5, essais } });
    const t = appareil({}); t.garde.set('v1', entree(3)); t.envoyerLesMedias(false); await tour();
    expect([t.essais, t.dits()[0].texte]).toEqual([0, 'Ta vidéo n’est pas partie. phrase interrompue']);
    const u = appareil({ bac: { seance: { id: 'x' } } }); u.garde.set('v1', entree(1)); u.envoyerLesMedias(false); await tour();
    expect(u.essais).toBe(0);
  });
  test('la séance supprimée pendant la réduction : rien ne revient. Pas de place pour l’original : la petite part quand même', async () => {
    const t = appareil({});
    t.choisir(choisie()); t.envoyerVideoFin('s'); await t.enRoute();
    t.garde.clear(); t.finir(); await tour();
    expect(t.envoyes).toEqual([]);
    const u = appareil({ sansPlace: true });
    u.choisir(choisie()); u.envoyerVideoFin('s'); await tour(); u.finir(); await tour();
    expect(u.envoyes).toEqual(['v1:petite']);
  });
});

describe('PER-2 — « Enregistrer » avant que la photo soit réduite', () => {
  const photo = (essais) => ({ id: 'p1', user_id: 'moi', session_id: 's', genre: 'photo', ordre: 0, a_reduire: { fichier: 'originale', essais } });
  test('⚠️ gardée telle quelle, elle se réduit ensuite et part, même une séance ouverte', async () => {
    const t = appareil({ bac: { seance: { id: 'x' } } });
    t.garde.set('p1', photo(0)); t.envoyerLesMedias(true); await tour();
    expect([t.envoyes, t.garde.size]).toEqual([['p1:petite originale'], 0]);
  });
  test('illisible : le fil le dit, avec le bon mot', async () => {
    const t = appareil({ illisible: true });
    t.garde.set('p1', photo(0)); t.envoyerLesMedias(true); await tour();
    expect(t.dits()).toEqual([{ quoi: 'echec', id: 'p1', texte: 'Ta photo n’est pas partie. Ton téléphone n’arrive pas à la lire.' }]);
  });
});

describe('la place en ligne (v2_192)', () => {
  const photo = (id) => ({ id, user_id: 'moi', session_id: 's', genre: 'photo', ordre: 0, blob: 'b' });
  test('⚠️ pleine : rien ne part, le fil dit combien ; une photo déjà en ligne sort de la file ; une place rendue, le reste part', async () => {
    const place = { octets: 104857600, max: 104857600, tout_plein: false };
    const t = appareil({ place, enLigne: [{ chemin: 'moi/s/p1.webp' }] });
    t.garde.set('p1', photo('p1')); t.garde.set('p2', photo('p2'));
    await t.envoyerLesMedias(false);
    expect(t.envoyes).toEqual(['p1:b']);
    expect(t.dits()).toEqual([{ quoi: 'place', mo: 100 }]);
    place.octets = 5; await t.envoyerLesMedias(false);
    expect(t.envoyes).toEqual(['p1:b', 'p2:b']);
    expect(t.dits()).toEqual([]);
  });
  test('la place de tout le monde pleine : une autre phrase ; rien en attente, rien à dire', async () => {
    const place = { octets: 0, max: 104857600, tout_plein: true };
    const t = appareil({ place }); t.garde.set('p1', photo('p1')); await t.envoyerLesMedias(false);
    expect([t.envoyes, t.dits()[0].quoi]).toEqual([[], 'tous']);
    const u = appareil({ place }); await u.envoyerLesMedias(false);
    expect(u.dits()).toEqual([]);
  });
});
