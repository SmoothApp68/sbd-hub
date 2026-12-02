/** @jest-environment jsdom */
// Déc. 116 — la carte « Ouvert dans une autre fenêtre » (Rendu.rendreCarteLecture).
describe('la carte « Ouvert dans une autre fenêtre »', () => {
  let Rendu, cible;
  beforeEach(() => {
    jest.resetModules();
    document.body.innerHTML = '<div id="c" hidden></div>';
    cible = document.getElementById('c');
    require('../../v2/js/modele.js');
    require('../../v2/js/rendu.js');
    Rendu = window.THRendu;
  });
  test('les mots validés et le bouton « Utiliser ici »', () => {
    const clics = [];
    Rendu.rendreCarteLecture(cible, { seance: false, bouton: true, surUtiliser: () => clics.push(1) });
    expect(cible.hidden).toBe(false);
    expect(cible.textContent).toContain('Ouvert dans une autre fenêtre');
    expect(cible.textContent).toContain('Ici, tu peux lire, pas modifier.');
    expect(cible.textContent).not.toContain('Ta séance en cours');
    expect(cible.querySelector('button').textContent).toBe('Utiliser ici');
    cible.querySelector('button').click();
    expect(clics).toEqual([1]);
  });
  test('une séance en cours est dite avant qu’on touche', () => {
    Rendu.rendreCarteLecture(cible, { seance: true, bouton: true });
    expect(cible.textContent).toContain('Ta séance en cours est dans l’autre fenêtre.');
  });
  test('pendant la prise de main : « Un instant… », inerte', () => {
    Rendu.rendreCarteLecture(cible, { seance: false, bouton: true, occupe: true });
    const b = cible.querySelector('button');
    expect(b.textContent).toBe('Un instant…');
    expect(b.disabled).toBe(true);
  });
  test('sans navigator.locks : la carte n’a pas de bouton', () => {
    Rendu.rendreCarteLecture(cible, { seance: false, bouton: false });
    expect(cible.querySelector('button')).toBeNull();
    expect(cible.textContent).toContain('Ici, tu peux lire, pas modifier.');
  });
  test('sans vue : la carte est cachée et vide', () => {
    Rendu.rendreCarteLecture(cible, { bouton: true });
    Rendu.rendreCarteLecture(cible, null);
    expect(cible.hidden).toBe(true);
    expect(cible.children.length).toBe(0);
  });
});
