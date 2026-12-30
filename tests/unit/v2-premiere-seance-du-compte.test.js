/** La première séance du compte se lit dans les faits : `faits.recapDeLaSeance(...).premiere`. « Terminer » y dit « Point de départ » (30/12/2026 ; v2-recap-fin). */
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
const Faits = require('../../v2/js/faits.js');

const ID = (n) => 'e0b1c2d3-0000-4000-8000-00000000000' + n;

const faits = Faits.creer();
describe('la première séance du compte', () => {
  test('« première » : aucune autre séance dans le compte', () => {
    const s1 = { id: ID(1), debut: '2026-12-01T10:00:00Z', fin: '2026-12-01T11:00:00Z', exercices: [] };
    const s2 = { id: ID(2), debut: '2026-12-03T10:00:00Z', fin: '2026-12-03T11:00:00Z', exercices: [] };
    const corpus = (seances) => ({ seances, series: [], exercices: [], catalogue: () => ({}), seriesDe: () => [] });
    expect(faits.recapDeLaSeance(corpus([s1]), s1).premiere).toBe(true);
    expect(faits.recapDeLaSeance(corpus([s1, s2]), s2).premiere).toBe(false);
    expect(faits.recapDeLaSeance(corpus([s1, s2]), s1).premiere).toBe(false);
  });
});
