/** @jest-environment jsdom */
//
// 23/12/2026 (ECRAN-PROFIL, carnet corporel) — la prise dite dans la feuille, la marge du ruban sous la liste dès qu'un écart s'y lit.
global.self = global;
require('../../v2/js/modele.js');
const Poids = require('../../v2/js/poids.js');
const Corps = require('../../v2/js/corps.js');
require('../../v2/js/rendu.js');
const R = global.THRendu;
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

const liste = (mesures, options) => {
  const n = document.createElement('div');
  const serie = Corps.serieEnPesees(mesures.map(([date, valeur_cm]) => ({ date, zone: 'bras', cote: 'gauche', valeur_cm })), 'bras', 'gauche');
  R.rendreListePesees(n, Poids.dernieres(serie, 12), serie.length, options);
  return sp(n.textContent);
};
const mesures = { titre: 'Dernières mesures', unite: 'cm', pluriel: 'mesures', note: Corps.MARGE_DU_RUBAN };

test('DISCRIMINANT — deux mesures : la marge du ruban est dite, une seule fois', () => {
  const t = liste([['2026-11-01', 38], ['2026-12-01', 38.5]], mesures);
  expect(t.split('Un écart de moins de 1 cm peut venir du ruban.').length).toBe(2);
});
test('une seule mesure : aucun écart, aucune marge ; les pesées n’en disent rien', () => {
  expect(liste([['2026-12-01', 38]], mesures)).not.toMatch(/ruban/);
  expect(liste([['2026-11-01', 38], ['2026-12-01', 38.5]])).not.toMatch(/ruban/);
});
test('DISCRIMINANT — la feuille dit comment prendre la mesure', () => {
  const n = document.createElement('div');
  R.rendreFeuilleMensurations(n, { champs: Corps.champs(), indices: {}, conseil: Corps.CONSEIL_DE_PRISE, jour: '2026-12-23', max: '2026-12-23', surValider: () => null, surAnnuler: () => {} });
  expect(sp(n.textContent)).toMatch(/En centimètres\. Même heure, même endroit, ruban posé sans serrer\. Laisse vide ce que tu n’as pas mesuré\./);
});
