/** @jest-environment node */
//
// Lot « câblage » G7 — « gestes du coach » : la liste fermée de `seance.js` (qui valide l'écriture) et le filtre de `plan.js`
// (qui lit les gestes de réaction). Avant : deux définitions du même nom, rien ne les rapprochait. Maintenant : chaque geste de la
// liste est lu par le préfixe de réaction OU lu à part (`GESTES_LUS_A_PART`), jamais ni l'un ni l'autre, jamais les deux.
// Aucun comportement ne change : le filtre reste le préfixe seul.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const P = require('../../v2/js/plan.js');

const DE_REACTION = ['rate_prise', 'rate_ignoree', 'rate_cause', 'forme_ajustee', 'forme_gardee', 'paris_cran', 'paris_retente', 'cran_tente', 'cran_tente_annule',
  'cran_zero_tente', 'cran_zero_tente_annule'];
const A_PART = ['veille_legere', 'veille_legere_annulee', 'gros_retente', 'gros_retente_annulee'];

describe('la liste fermée et le filtre de réaction', () => {
  test('partition : chaque geste de la liste est de réaction ou lu à part, jamais les deux, jamais aucun', () => {
    expect(S.GESTES_DU_COACH.length).toBeGreaterThan(0);
    S.GESTES_DU_COACH.forEach((g) => {
      const reaction = P.PREFIXES_DE_REACTION.test(g);
      const aPart = P.GESTES_LUS_A_PART.indexOf(g) >= 0;
      expect({ g, reaction, aPart, classe: reaction !== aPart }).toEqual({ g, reaction, aPart, classe: true });
    });
    P.GESTES_LUS_A_PART.forEach((g) => expect(S.GESTES_DU_COACH).toContain(g));
  });
  test('épinglage : 15 gestes, 11 de réaction, 4 lus à part (changer le périmètre est une décision)', () => {
    expect(S.GESTES_DU_COACH.slice().sort()).toEqual(DE_REACTION.concat(A_PART).sort());
    expect(S.GESTES_DU_COACH.filter((g) => P.PREFIXES_DE_REACTION.test(g)).sort()).toEqual(DE_REACTION.slice().sort());
    expect(P.GESTES_LUS_A_PART.slice().sort()).toEqual(A_PART.slice().sort());
  });
  test('gestesDuCoach rend les gestes de réaction, dans l’ordre de la séance, et ignore les autres', () => {
    const gestes = [{ geste: 'serie_comptee' }].concat(S.GESTES_DU_COACH.map((g) => ({ geste: g })), [{ geste: 'note_prise' }, { geste: 'chauffes_auto' }, null, { geste: 3 }]);
    const lus = P.gestesDuCoach({ gestes }).map((g) => g.geste);
    expect(lus).toEqual(S.GESTES_DU_COACH.filter((g) => DE_REACTION.indexOf(g) >= 0));
    expect(P.gestesDuCoach({})).toEqual([]);
    expect(P.gestesDuCoach(null)).toEqual([]);
  });
  test('chaque geste lu à part a son lecteur', () => {
    expect(typeof P.veilleLegereDesGestes).toBe('function');
    expect(typeof P.retenteDe).toBe('function');
  });
});
