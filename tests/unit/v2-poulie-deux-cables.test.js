/** @jest-environment node */
//
// 14/12/2026 (décision d'Aurélien, maquette « poulie à deux câbles » v5, MOTEUR §10.1 delta) — à la poulie, la charge notée est le TOTAL des deux piles
// sur un exercice à deux câbles (écartés, élévation latérale, oiseau), UNE pile sinon ; jamais sur une variante « Un Bras ».
global.self = global;
require('../../v2/js/modele.js');
const Modele = global.THModele;

const poulie = (slug) => ({ slug, equipement: 'poulie', mesure: 'charge_reps', nature: 'force' });
const aide = (e) => Modele.grilleDe(e).aide;

describe('poulie : un ou deux câbles', () => {
  test('les écartés, l\'élévation latérale et l\'oiseau : le total des deux câbles', () => {
    ['ecartes_poulie', 'ecartes_poulie_basse', 'ecarte_poulie_haute', 'ecarte_couche_poulie', 'ecarte_incline_poulie', 'ecarte_assis_poulie',
      'elevation_laterale_poulie', 'oiseau_poulie'].forEach((s) => {
      expect([s, Modele.deuxCables(poulie(s)), aide(poulie(s))]).toEqual([s, true, 'kg, total des deux câbles']);
    });
  });
  test('un pushdown, un tirage, une variante « Un Bras » : une pile, jamais le double', () => {
    ['triceps_poulie_haute', 'tirage_vertical_poulie', 'ecarte_un_bras_poulie', 'elevation_laterale_un_bras_poulie', 'oiseau_un_bras_poulie',
      'elevation_laterale_manchette_poulie', 'elevation_laterale_derriere_dos_poulie', 'extension_triceps_croisee_poulie'].forEach((s) => {
      expect([s, Modele.deuxCables(poulie(s)), aide(poulie(s))]).toEqual([s, false, 'kg, une pile']);
    });
  });
  test('ni une barre ni une machine ne portent l\'une de ces aides ; les haltères gardent la leur', () => {
    expect(aide({ slug: 'ecartes_poulie', equipement: 'machine', mesure: 'charge_reps' })).toBeUndefined();
    expect(Modele.deuxCables({ slug: 'ecartes_poulie', equipement: 'machine' })).toBe(false);
    expect(aide({ slug: 'curl_biceps_haltere', equipement: 'haltere', mesure: 'charge_reps' })).toBe('kg, les deux haltères');
  });
  test('la liste ne contient que des slugs à la poulie sans « un bras »', () => {
    Modele.EXERCICES_A_DEUX_CABLES.forEach((s) => expect(/un_bras|manchette|derriere/.test(s)).toBe(false));
  });
});
