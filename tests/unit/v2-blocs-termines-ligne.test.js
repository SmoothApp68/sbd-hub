//
// « BLOCS TERMINÉS » (12/12/2026) — la ligne de Progression : visible seulement s'il existe un bloc terminé ; elle déplie une carte en
// LECTURE SEULE (aucun bouton), le titre daté, les lignes du bilan, les paris, « Records du bloc ». Aucun `innerHTML`, rien n'est écrit.
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/rendu.js');

const CARTE = {
  titre: 'Ton bloc Hypertrophie du 2 nov. au 6 déc.', quand: 'Hypertrophie, du 2 nov. au 6 déc.', entete: 'Pendant ce bloc',
  lignes: [{ nom: 'Squat', valeur: '135 kg × 4 → 137,5 kg × 3' }, { nom: 'Développé couché', valeur: '135 kg × 4, inchangé' }],
  paris: 'Le coach avait fait 2 paris sur ce bloc : 1 a tenu.', pari: null,
  medailles: { total: 5, or: 1, argent: 1, bronze: 3, liste: [
    { texte: 'Squat 140 kg × 3', niveau: 'or', date: '27 nov.' }, { texte: 'Curl 30 kg × 8', niveau: 'argent', date: '20 nov.' },
    { texte: 'Presse 200 kg × 8', niveau: 'bronze', date: '13 nov.' }, { texte: 'Rowing 80 kg × 8', niveau: 'bronze', date: '12 nov.' },
    { texte: 'Tirage 70 kg × 8', niveau: 'bronze', date: '11 nov.' }] }
};
function sommaire(blocs) {
  const cible = document.createElement('div');
  window.THRendu.rendreSommaire(cible, {
    mois: { titre: 'Septembre', kg: 13000, records: 14, surChoix: () => {} },
    records: { dernier: null, surChoix: null },
    volume: { quand: '19-25 oct.', zones: [], vide: 'Aucune séance.', surChoix: () => {} },
    poids: { resume: null, surChoix: () => {} },
    exercices: { quand: '', lignes: [] },
    revueDesBlocs: blocs
  });
  return cible;
}

describe('la ligne « Blocs terminés » de Progression', () => {
  test('⚠️ DISCRIMINANT — sans bloc terminé, la ligne n’existe pas', () => {
    expect(sommaire([]).querySelector('.bloc-blocs-termines')).toBeNull();
    expect(sommaire(undefined).querySelector('.bloc-blocs-termines')).toBeNull();
  });
  test('avec un bloc : « Blocs terminés », ses dates, repliée ; elle déplie la carte', () => {
    const c = sommaire([CARTE]);
    const ligne = c.querySelector('.bloc-blocs-termines');
    expect(ligne.querySelector('.bloc-quoi').textContent).toBe('Blocs terminés');
    expect(ligne.querySelector('.bloc-quand').textContent).toBe('Hypertrophie, du 2 nov. au 6 déc.');
    const tete = ligne.querySelector('.retro-tete'), liste = ligne.querySelector('.retro-liste');
    expect(liste.hidden).toBe(true);
    tete.click();
    expect(liste.hidden).toBe(false);
    expect(tete.getAttribute('aria-expanded')).toBe('true');
  });
  test('la carte : titre daté, lignes, paris tels que dits, records du bloc ; AUCUN bouton d’action', () => {
    const k = sommaire([CARTE]).querySelector('.carte-bloc-lu');
    expect(k.querySelector('.cfb-titre').textContent).toBe(CARTE.titre);
    expect([...k.querySelectorAll('.cfb-nom')].map((n) => n.textContent.trim()).slice(0, 2)).toEqual(['Squat', 'Développé couché']);
    expect(k.textContent).toContain('Le coach avait fait 2 paris sur ce bloc : 1 a tenu.');
    expect(k.textContent).toContain('Records du bloc');
    expect(k.textContent).toContain('5 médailles : 1 or, 1 argent, 3 bronze.');
    expect(k.textContent).toContain('Et 2 autres.');
    expect(k.querySelectorAll('button')).toHaveLength(0);
    expect(k.textContent).not.toMatch(/Commencer|Ajuster|Arrêter/);
  });
  test('Q66 — « Charges tenues sur 3 semaines. » se lit sous les lignes, avant les paris ; absente, aucun paragraphe vide', () => {
    const k = sommaire([Object.assign({}, CARTE, { tenues: 'Charges tenues sur 3 semaines.' })]).querySelector('.carte-bloc-lu');
    expect([...k.querySelectorAll('.cfb-paris')].map((n) => n.textContent).slice(0, 2)).toEqual(['Charges tenues sur 3 semaines.', CARTE.paris]);
    expect(sommaire([CARTE]).querySelector('.cfb-tenues')).toBeNull();
  });
  test('plusieurs blocs : une carte chacun, dans l’ordre reçu ; la ligne dit le plus récent', () => {
    const a = Object.assign({}, CARTE, { titre: 'Ton bloc Mix du 5 oct. au 1er nov.', quand: 'Mix, du 5 oct. au 1er nov.' });
    const c = sommaire([CARTE, a]);
    expect(c.querySelectorAll('.carte-bloc-lu')).toHaveLength(2);
    expect(c.querySelector('.bloc-blocs-termines .bloc-quand').textContent).toBe(CARTE.quand);
  });
  test('sans record : une phrase, pas de liste', () => {
    const k = sommaire([Object.assign({}, CARTE, { medailles: { total: 0, or: 0, argent: 0, bronze: 0, liste: [] } })]).querySelector('.carte-bloc-lu');
    expect(k.textContent).toContain('Aucun record pendant ce bloc.');
  });
});
