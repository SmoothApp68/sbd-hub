/** @jest-environment node */
//
// « UNE SEULE TABLE DES COUPURES DE REPS » (MOTEUR §9.51 quinquies, 15/11/2026) — PR A, aucun changement visible.
//
// `Modele.COUPURES_DE_REPS` DÉCRIT une série par ses reps (5 reps ou moins · 6 à 8 · 9 à 12 · 13 et plus) ; `ZONES` et `RANGEMENT`
// (moteur.js) PRESCRIVENT. Les deux ne se lisent pas l'une l'autre (décrire le passé par une table de prescription, c'est réécrire
// l'histoire dès qu'on retouche une zone) : CE TEST est le lien. Il rougit si une borne diverge, sauf écart NOMMÉ ci-dessous.

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const Modele = require('../../v2/js/modele.js');
const Moteur = require('../../v2/js/moteur.js');

const C = Modele.COUPURES_DE_REPS;

// 13/12/2026 (zones 9-12, règle 3) : les deux écarts nommés d'avant (le 8, et les 13-14 sans zone) n'existent plus — ZONES, RANGEMENT et la description
// disent la même chose (≤ 5 · 6 à 8 · 9 à 12 · 13+). Le test ci-dessous le prouve rep par rep.

describe('coupures de reps — la table et son lien avec la prescription du coach', () => {
  test('la table est figée et ses trois bornes sont celles du tour de table', () => {
    expect(C).toEqual({ lourdMax: 5, milieuMax: 8, hautMax: 12 });
    expect(Object.isFrozen(C)).toBe(true);
  });

  test('LIEN — chaque borne de description est la borne haute de la zone du coach qui porte son nom (Lourd, Mix, Hypertrophie)', () => {
    const haut = (cle) => Moteur.ZONES.filter((z) => z.cle === cle)[0].haut;
    expect([C.lourdMax, C.milieuMax, C.hautMax]).toEqual([haut('lourd'), haut('mix'), haut('hypertrophie')]);
  });

  test('LIEN — le rangement du coach change de zone à la borne lourde et à la borne haute de la description', () => {
    const rg = (r) => Moteur.RANGEMENT.filter((x) => r <= x.jusqua)[0].cle;
    expect(rg(C.lourdMax)).toBe('lourd');
    expect(rg(C.lourdMax + 1)).not.toBe('lourd');
    expect(rg(C.hautMax)).toBe('hypertrophie');
    expect(rg(C.hautMax + 1)).toBe('series_longues');
  });

  test('aucun écart : le rangement du coach et la bande de description se confondent, rep par rep, et toute rep de 9 à 20 est dans une zone', () => {
    const rg = (r) => Moteur.RANGEMENT.filter((x) => r <= x.jusqua)[0].cle;
    const BANDE_DE_ZONE = { lourd: 'lourdes', mix: 'moyennes', hypertrophie: 'hautes', series_longues: 'longues' };
    for (let r = 3; r <= 30; r++) expect([r, BANDE_DE_ZONE[rg(r)]]).toEqual([r, Modele.bandeDeReps(r)]);
    const dansUneZone = (r) => Moteur.ZONES.some((z) => r >= z.bas && r <= z.haut);
    for (let r = 3; r <= 20; r++) expect([r, dansUneZone(r)]).toEqual([r, true]);
  });

  test('r = 1 à 30 : une seule bande par rep, des bandes contiguës et ordonnées', () => {
    const attendu = (r) => (r <= 5 ? 'lourdes' : r <= 8 ? 'moyennes' : r <= 12 ? 'hautes' : 'longues');
    for (let r = 1; r <= 30; r++) expect([r, Modele.bandeDeReps(r)]).toEqual([r, attendu(r)]);
    let derniere = -1;
    for (let r = 1; r <= 30; r++) {
      const i = Modele.BANDES_DE_REPS.indexOf(Modele.bandeDeReps(r));
      expect(i).toBeGreaterThanOrEqual(derniere);
      derniere = i;
    }
  });

  test('reps absentes, nulles, négatives ou illisibles : aucune bande devinée', () => {
    [null, undefined, '', 0, -3, NaN, 'abc', 0.4].forEach((v) => expect([v, Modele.bandeDeReps(v)]).toEqual([v, null]));
    expect(Modele.bandeDeReps('8')).toBe('moyennes');
  });

  test('estSerieLourde : 1 à 5 reps seulement (la copie de faits.js, à 6, est la PR D)', () => {
    for (let r = 1; r <= 30; r++) expect([r, Modele.estSerieLourde(r)]).toEqual([r, r <= 5]);
    expect(Modele.estSerieLourde(0)).toBe(false);
    expect(Modele.estSerieLourde(null)).toBe(false);
  });

  test('libelleDeBande : fabriqué depuis la table, jamais retapé', () => {
    expect(Modele.BANDES_DE_REPS.map(Modele.libelleDeBande)).toEqual(['5 reps ou moins', '6 à 8', '9 à 12', '13 et plus']);
    expect(Modele.libelleDeBande('force')).toBeNull();
  });

  test('PR D — plus aucune copie : faits.js lit `estSerieLourde`, plan.js et bilans.js aussi (zéro écart accepté)', () => {
    const lire = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/' + f), 'utf8');
    expect(/REPS_LOURDES_MAX\s*=/.test(lire('faits.js'))).toBe(false);
    expect(lire('faits.js')).toMatch(/Modele\.estSerieLourde\(reps\)/);
    expect(/REPS_LOURDES_MAX\s*=/.test(lire('plan.js'))).toBe(false);
    expect(/force['"],\s*jusqua:\s*\d+/.test(lire('bilans.js'))).toBe(false);
  });
});
