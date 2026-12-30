/** @jest-environment node */
//
// 30/12/2026 (specs/deltas/2026-12-30-profil-avant-l-historique.md) — UNE SÉANCE NE COMMENCE PAS SANS SAVOIR POUR QUI, et valider une série ne rejuge pas tout l'historique.
// Le vrai code d'`app.js` et de `moteur.js`, joué hors du navigateur.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const APP = lire('app.js'), MOTEUR = lire('moteur.js');
const extraire = (source, nom) => {
  const m = source.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable : ' + nom);
  return m[0];
};

const LIGNE = { id: 'u1', objectif: 'force', intention: 'progresser' };
function telephone(o) {
  const ctx = Object.assign({
    Promise, Object, profil: null, profilAEnvoyer: false, profilEnvoiLu: true, versionProfil: 0, generation: 1,
    sessionActive: { user: { id: 'u1' } }, gardes: [], lectures: 0,
    userId: () => 'u1', idDeSession: (s) => (s && s.user && s.user.id) || null,
    Auth: { sessionCourante: async () => ({ user: { id: 'u1' } }) },
    Donnees: { monProfil: async () => { ctx.lectures++; return ctx.reponse(); } }, reponse: () => Object.assign({}, LIGNE),
    mesuresSuiventLeProfil: async () => {}, accordMesuresLu: false, vidanger: () => {}, sauverProfilLocal: async () => { ctx.gardes.push(ctx.profil); }
  }, o || {});
  vm.createContext(ctx);
  ['generationValide', 'compteDuMoment'].forEach((n) => vm.runInContext((APP.match(new RegExp('^  function ' + n + '\\(.*$', 'm')) || [''])[0], ctx));
  vm.runInContext(extraire(APP, 'lirePremierProfil'), ctx);
  ctx.jouer = () => vm.runInContext('lirePremierProfil()', ctx);
  return ctx;
}

describe('la première lecture du profil (`lirePremierProfil`)', () => {
  test('téléphone neuf : le profil est là, et gardé sur le téléphone', async () => {
    const t = telephone(); await t.jouer();
    expect(t.profil).toMatchObject({ objectif: 'force' });
    expect(t.gardes).toHaveLength(1);
  });
  test.each([
    ['le téléphone a déjà sa copie', { profil: { id: 'u1', objectif: 'muscle' } }],
    ['un geste attend son envoi', { profilAEnvoyer: { objectif: 'muscle' } }],
    ['ce qui attend n’a pas pu se lire', { profilEnvoiLu: false }]
  ])('⚠️ %s : rien n’est lu, rien ne change', async (_, o) => {
    const t = telephone(o), avant = t.profil; await t.jouer();
    expect(t.lectures).toBe(0); expect(t.profil).toBe(avant); expect(t.gardes).toEqual([]);
  });
  test('⚠️ la session du navigateur est à un autre compte : rien n’est lu', async () => {
    const t = telephone({ Auth: { sessionCourante: async () => ({ user: { id: 'u2' } }) } }); await t.jouer();
    expect(t.lectures).toBe(0); expect(t.profil).toBeNull();
  });
  test('⚠️ pas de ligne : elle n’est ni inventée ni créée (`chargerProfil` reste seul à le faire)', async () => {
    const t = telephone({ reponse: () => null }); await t.jouer();
    expect(t.profil).toBeNull(); expect(t.gardes).toEqual([]);
  });
  test('⚠️ DISCRIMINANT — un geste posé pendant la lecture est plus récent qu’elle', async () => {
    const t = telephone(); t.reponse = () => { t.versionProfil++; return Object.assign({}, LIGNE); }; await t.jouer();
    expect(t.profil).toBeNull();
  });
  test('⚠️ DISCRIMINANT — le compte change pendant la lecture : la ligne de l’un n’entre pas chez l’autre', async () => {
    const t = telephone(); t.reponse = () => { t.generation++; return Object.assign({}, LIGNE); }; await t.jouer();
    expect(t.profil).toBeNull(); expect(t.gardes).toEqual([]);
  });
  test('⚠️ `chargerProfil` a répondu avant elle : sa ligne reste', async () => {
    const t = telephone(), neuve = { id: 'u1', objectif: 'muscle' };
    t.reponse = () => { t.profil = neuve; return Object.assign({}, LIGNE); }; await t.jouer();
    expect(t.profil).toBe(neuve);
  });
});

describe('les suites de verdicts gardées (`garderLesJugements`)', () => {
  const memoire = () => {
    const ctx = {}; vm.createContext(ctx);
    vm.runInContext('var memoJugements = []; ' + MOTEUR.match(/var MEMO_JUGEMENTS_MAX = \d+;/)[0], ctx);
    ['debutCommun', 'jugementsConnus', 'garderLesJugements'].forEach((n) => vm.runInContext(extraire(MOTEUR, n), ctx));
    ctx.garder = (entete, cles) => ctx.garderLesJugements({ entete, cles, verdicts: cles.map((c) => 'v' + c) });
    return ctx;
  };
  const histoire = (x) => [x + '1', x + '2', x + '3'];
  test('⚠️ DISCRIMINANT — une séance de quinze exercices, quinze séries chacun : la suite du premier exercice est encore là', () => {
    const m = memoire(), noms = Array.from({ length: 15 }, (_, i) => 'e' + i);
    noms.forEach((e) => ['', 'aperçu'].forEach((v) => m.garder(e + v, histoire(e))));
    noms.forEach((e) => { for (let s = 1; s <= 15; s++) m.garder(e, histoire(e).concat(['jour ' + s])); });
    expect(Array.from(m.jugementsConnus('e0', histoire('e0')))).toEqual(['ve01', 've02', 've03']);
    expect(m.memoJugements.length).toBe(30);   // une par exercice et par réglage, jamais une par série
  });
  test('⚠️ une ancienne séance qui change n’efface pas la suite d’avant (deux histoires différentes)', () => {
    const m = memoire(); m.garder('e', ['a', 'b', 'c']); m.garder('e', ['a', 'B', 'c']);
    expect(m.memoJugements.length).toBe(2);
    expect(Array.from(m.jugementsConnus('e', ['a', 'b', 'c']))).toEqual(['va', 'vb', 'vc']);
  });
  test('⚠️ deux histoires sans rien en commun ne se chassent pas, même d’une seule séance', () => {
    const m = memoire(); m.garder('e', ['a']); m.garder('e', ['z']);
    expect(m.memoJugements.length).toBe(2);
  });
  test('⚠️ DISCRIMINANT — plus de place : celle qui vient de servir reste, la plus longtemps oubliée sort', () => {
    const m = memoire(), max = m.MEMO_JUGEMENTS_MAX;
    for (let i = 0; i < max; i++) m.garder('e' + i, histoire('e' + i));
    m.jugementsConnus('e0', histoire('e0'));
    m.garder('neuf', histoire('n'));
    expect(m.memoJugements.length).toBe(max);
    expect(m.jugementsConnus('e0', histoire('e0'))).toHaveLength(3);
    expect(m.jugementsConnus('e1', histoire('e1'))).toHaveLength(0);
  });
});
