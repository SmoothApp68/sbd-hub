/** @jest-environment node */
//
// 25/12/2026 — UN GROS MOUVEMENT ENGAGE UN GRAND MUSCLE OU PLIE DEUX ARTICULATIONS (specs/deltas/2026-12-25-un-gros-mouvement.md).
// L'app comptait les muscles : trois ou plus, « gros mouvement ». L'oiseau et le face pull en listent trois, tous à l'épaule : repos de 2 min, une chauffe de plus, et premiers absents
// d'une séance courte. Les muscles ci-dessous sont ceux du catalogue.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const CATALOGUE = require('./fixtures/catalogue-reel-extrait.json');

const e = (prim, sec, stab, equipement, slug) => ({ prim, sec: sec || [], stab: stab || [], equipement: equipement || 'haltere', slug: slug || 'x' });
const OISEAU = e(['deltoide_posterieur'], ['haut_du_dos', 'trapezes']);
const FACE_PULL = e(['deltoide_posterieur'], ['trapezes', 'haut_du_dos'], [], 'poulie');

describe('petit mouvement : une seule articulation, sans grand muscle', () => {
  test.each([
    ['oiseau aux haltères', OISEAU],
    ['face pull', FACE_PULL],
    ['élévation latérale, poitrine appuyée', e(['deltoide_lateral'], ['deltoide_posterieur', 'trapezes'])],
    ['élévation en Y', e(['trapezes'], ['deltoide_posterieur', 'haut_du_dos'])],
    ['abduction de hanche debout', e(['abducteurs'], ['fessiers'], ['abdominaux'], 'poulie')],
    ['shrug Kelso', e(['haut_du_dos'], ['trapezes'], ['avant_bras'])],
    ['planche latérale (les autres muscles tiennent, ils ne bougent pas)', e(['abdominaux'], [], ['deltoide_anterieur', 'abducteurs'], 'aucun')],
    ['roue abdominale', e(['abdominaux'], [], ['grand_dorsal', 'deltoide_anterieur'], 'aucun')]
  ])('⚠️ DISCRIMINANT — %s : isolation', (_, x) => {
    expect(M.estPolyarticulaire(x)).toBe(false);
    expect(M.estIsolation(x)).toBe(true);
    expect(M.familleDeRepos(x)).toBe('isolation');
  });
});

describe('gros mouvement : rien ne change', () => {
  test.each([
    ['squat', e(['quadriceps', 'fessiers'], ['adducteurs'], ['bas_du_dos', 'abdominaux'], 'barre'), 'grand'],
    ['développé couché', e(['pectoraux'], ['triceps', 'deltoide_anterieur'], [], 'barre'), 'grand'],
    ['⚠️ hip thrust : un grand muscle suffit', e(['fessiers'], [], ['ischio_jambiers', 'abdominaux'], 'barre'), 'grand'],
    ['soulevé roumain aux haltères', e(['ischio_jambiers', 'fessiers'], ['bas_du_dos'], ['avant_bras']), 'poly'],
    ['⚠️ dips triceps : épaule et coude', e(['triceps'], ['pectoraux', 'deltoide_anterieur'], [], 'aucun'), 'poly'],
    ['⚠️ rowing debout : épaule et coude', e(['deltoide_lateral', 'deltoide_posterieur', 'trapezes'], ['biceps'], ['avant_bras'], 'poulie'), 'poly'],
    ['⚠️ rowing oiseau : épaule et coude', e(['deltoide_posterieur'], ['haut_du_dos', 'trapezes', 'biceps']), 'poly'],
    ['⚠️ poirier : l’avant de l’épaule porte tout le corps', e(['deltoide_anterieur', 'deltoide_lateral'], [], ['abdominaux', 'pectoraux', 'triceps', 'trapezes'], 'aucun'), 'poly'],
    ['développé épaules', e(['deltoide_anterieur'], ['deltoide_lateral', 'triceps'], [], 'machine'), 'poly']
  ])('%s', (_, x, famille) => expect(M.familleDeRepos(x)).toBe(famille));

  test('un exercice à deux muscles reste une isolation, même avec un grand muscle (écarté, extension de jambes)', () => {
    expect(M.familleDeRepos(e(['pectoraux'], ['deltoide_anterieur']))).toBe('isolation');
    expect(M.familleDeRepos(e(['quadriceps']))).toBe('isolation');
  });
  test('sans muscle connu : ni l’un ni l’autre', () => {
    expect(M.estPolyarticulaire(e([]))).toBe(false);
    expect(M.estIsolation(e([]))).toBe(false);
  });
});

describe('ce que la personne voit', () => {
  test('⚠️ DISCRIMINANT — repos conseillé après un face pull × 15 : 1 min 30, plus 2 min', () => {
    expect(M.reposConseilleDeBase({ famille: M.familleDeRepos(FACE_PULL), reps: 15, garde: M.GARDE_DE_ROUTINE }).s).toBe(90);
  });
  test('chaque muscle du catalogue est rangé à une articulation : aucun ne manque en silence', () => {
    const seul = (m) => M.estPolyarticulaire({ prim: ['deltoide_lateral', 'trapezes', m] }) || M.estPolyarticulaire({ prim: ['biceps', 'biceps', m] });
    const muscles = new Set();
    CATALOGUE.forEach((f) => ['muscles_primaires', 'muscles_secondaires', 'muscles_stabilisateurs'].forEach((k) => (f[k] || []).forEach((m) => muscles.add(m))));
    expect(muscles.size).toBeGreaterThanOrEqual(15);
    muscles.forEach((m) => expect([m, seul(m)]).toEqual([m, true]));   // deux articulations différentes avec l'épaule ou avec le coude
  });
});
