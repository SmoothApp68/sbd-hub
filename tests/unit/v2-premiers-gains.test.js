/**
 * La phrase des premiers gains (T02 Q1, décision d'Aurélien du 17/12/2026, M07 §6) : dite UNE fois, au récap de la première séance d'un
 * DÉBUTANT. Elle se lit dans les faits (aucune colonne) : `faits.recapDeLaSeance(...).premiere` et `Profil.phraseDesPremiersGains`.
 */
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Seance = require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
const Faits = require('../../v2/js/faits.js');

const PHRASE = 'Au début, tes gains de force viennent en grande partie du système nerveux : tu apprends le geste.';
const ID = (n) => 'e0b1c2d3-0000-4000-8000-00000000000' + n;

const faits = Faits.creer();
describe('la phrase des premiers gains', () => {
  test('un débutant la reçoit, personne d’autre', () => {
    expect(Profil.phraseDesPremiersGains({ anciennete: 'moins_1_an' })).toBe(PHRASE);
    ['1_a_3_ans', '3_a_5_ans', 'plus_5_ans', null, undefined].forEach((a) => {
      expect(Profil.phraseDesPremiersGains({ anciennete: a })).toBeNull();
    });
    expect(Profil.phraseDesPremiersGains(null)).toBeNull();
  });

  test('un fait et sa suite : aucune promesse, rien sur le miroir ni la masse', () => {
    expect(PHRASE).not.toMatch(/miroir|masse|plus tard|bientôt|\d/i);
  });

  test('« première » : aucune autre séance dans le compte', () => {
    const s1 = { id: ID(1), debut: '2026-12-01T10:00:00Z', fin: '2026-12-01T11:00:00Z', exercices: [] };
    const s2 = { id: ID(2), debut: '2026-12-03T10:00:00Z', fin: '2026-12-03T11:00:00Z', exercices: [] };
    const corpus = (seances) => ({ seances, series: [], exercices: [], catalogue: () => ({}), seriesDe: () => [] });
    expect(faits.recapDeLaSeance(corpus([s1]), s1).premiere).toBe(true);
    expect(faits.recapDeLaSeance(corpus([s1, s2]), s2).premiere).toBe(false);
    expect(faits.recapDeLaSeance(corpus([s1, s2]), s1).premiere).toBe(false);
  });

  test('le récap la montre seulement quand l’app la donne, et jamais sur un partage', () => {
    const rendu = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(rendu).toMatch(/o && o\.accord && vue\.premiersGains/);
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app).toMatch(/r && r\.premiere \? Profil\.phraseDesPremiersGains\(profil\)/);
  });
});
