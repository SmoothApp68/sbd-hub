//
// 173 (refonte « Vivant », lot 2) — la Progression : le volume par muscle en barres (mêmes nombres), le mois en héros
// (même texte), le dernier record en pastille (même texte), « Peser » et « Tous mes exercices » (deux portes de plus).
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/rendu.js');

function sommaire(extra) {
  const cible = document.createElement('div');
  const vue = Object.assign({
    mois: { titre: 'Septembre', kg: 13000, series: 40, records: 14, surChoix: () => {} },
    records: { dernier: { texte: 'Couché 130 kg × 4', date: '22 sept.' }, surChoix: () => {} },
    volume: { dit: '18 séries cette semaine', surChoix: () => {} },
    poids: { resume: { poids: 96.8, date: new Date(2026, 9, 20), variation: { valeur: -0.4, depuis: new Date(2026, 9, 13) }, nb: 5 }, surChoix: () => {} },
    exercices: { quand: '3 exercices', lignes: [{ slug: 'dc', nom: 'Couché', mesure: '100 kg × 5', jour: new Date(2026, 9, 20) }] }
  }, extra || {});
  window.THRendu.rendreSommaire(cible.appendChild(document.createElement('div')), vue);
  window.THRendu.rendreBilans(cible.appendChild(document.createElement('div')), Object.assign({ parcours: {}, revueDesBlocs: [] }, vue));   // le mois est dans « Bilans » (25/12/2026)
  return cible;
}

describe('la Progression « Vivant » (173)', () => {
  test('le volume par muscle : une ligne qui mène à son écran', () => {
    let va = 0;
    const l = sommaire({ volume: { dit: '18 séries cette semaine', surChoix: () => { va++; } } }).querySelector('.som-volume');
    expect(l.querySelector('small').textContent).toBe('18 séries cette semaine');
    l.click();
    expect(va).toBe(1);
  });

  test('le mois garde sa phrase, le chiffre en héros', () => {
    const c = sommaire();
    const l = c.querySelector('.bloc-heros');
    expect(l.textContent).toBe('13 t soulevées · 14 records');
    expect(l.querySelector('.bh-premier .bh-n').textContent).toBe('13 t');
  });

  test('le dernier record sur une ligne ; sans record, la ligne le dit et ne mène nulle part', () => {
    const l = sommaire().querySelector('.som-records');
    expect(l.querySelector('small').textContent).toBe('Le dernier : Couché 130 kg × 4, le 22 sept.');
    expect(l.disabled).toBe(false);
    const vide = sommaire({ records: { dernier: null, surChoix: null } }).querySelector('.som-records');
    expect(vide.querySelector('small').textContent).toBe('Aucun record pour l’instant.');
    expect(vide.disabled).toBe(true);
  });

  test('le poids : la valeur, l’écart et sa date ; une seule pesée dit sa date ; aucune le dit', () => {
    const ligne = (resume) => sommaire({ poids: { resume, surChoix: () => {} } }).querySelector('.som-poids').textContent.replace(/\u00a0/g, ' ');
    expect(ligne({ poids: 96.8, date: new Date(2026, 9, 20), variation: { valeur: -0.4, depuis: new Date(2026, 9, 13) }, nb: 5 })).toBe('Poids de corps−0,4 kg depuis le 13 oct.96,8 kg');
    expect(ligne({ poids: 96.8, date: new Date(2026, 9, 20), variation: null, nb: 1 })).toMatch(/^Poids de corpsle 20 oct\.( 2026)?96,8 kg$/);
    expect(ligne(null)).toBe('Poids de corpsAucune pesée enregistrée.');
  });

  test('« Peser » et « Tous mes exercices » appellent leur porte ; sans porte, rien ne s\'ajoute', () => {
    let peser = 0, tous = 0;
    const c = sommaire({
      poids: { resume: { poids: 96.8, date: new Date(2026, 9, 20), variation: null, nb: 1 }, surChoix: () => {}, surPeser: () => { peser++; } },
      exercices: { quand: '1 exercice', lignes: [], surTous: () => { tous++; } }
    });
    c.querySelector('.som-peser').click();
    c.querySelector('.bloc-tous').click();
    expect([peser, tous]).toEqual([1, 1]);
    const sans = sommaire();
    expect(sans.querySelector('.som-peser')).toBeNull();
    expect(sans.querySelector('.bloc-tous')).toBeNull();
  });
});
