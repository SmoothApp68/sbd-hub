// « Brancher tout ce qui est écrit en dur » (20/12/2026), PR 1 : un chiffre ou un mot lu sur sa source, jamais recopié.
/** @jest-environment node */
const fs = require('fs');
const path = require('path');
const Modele = require('../../v2/js/modele.js');

const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('Modele.enLettres : UN lexique des nombres en lettres', () => {
  test('masculin, féminin, au-delà de dix les chiffres', () => {
    expect(Modele.enLettres(1)).toBe('un');
    expect(Modele.enLettres(1, 'f')).toBe('une');
    expect(Modele.enLettres(7)).toBe('sept');
    expect(Modele.enLettres(8)).toBe('huit');   // « les undefined groupes » : le lexique s'arrêtait à six
    expect(Modele.enLettres(10, 'f')).toBe('dix');
    expect(Modele.enLettres(11)).toBe('11');
    expect(Modele.enLettres(0)).toBe('0');
  });
  test('depuisLettres est l’inverse, et la regex lit les mêmes mots', () => {
    for (let n = 1; n <= Modele.NOMBRE_EN_LETTRES_MAX; n++) {
      expect(Modele.depuisLettres(Modele.enLettres(n))).toBe(n);
      expect(Modele.depuisLettres(Modele.enLettres(n, 'f'))).toBe(n);
      expect(new RegExp('^(' + Modele.motsDeNombresPourRegex() + ')$').test(Modele.enLettres(n, 'f'))).toBe(true);
    }
    expect(Modele.depuisLettres('12')).toBe(12);
    expect(Modele.depuisLettres('beaucoup')).toBeNull();
  });
});

describe('plus aucune copie du lexique « un… dix » hors de modele.js', () => {
  test.each(['moteur.js', 'plan.js', 'social.js', 'parcours.js', 'rendu.js', 'app.js', 'profil.js', 'generateur.js'])('%s', (f) => {
    expect(lire(f)).not.toMatch(/'trois',\s*'quatre',\s*'cinq'/);
  });
});

describe('la phrase de « Ton parcours » nomme 7 et 8 groupes', () => {
  test('aucun « undefined »', () => {
    const src = lire('parcours.js');
    expect(src).not.toMatch(/MOTS\[/);
    expect(src).toMatch(/enLettres/);
  });
});

describe('la porte « Muscles » du jeu compte les jauges du jeu', () => {
  test('app.js passe Jeu.ORDRE_DES_MUSCLES.length, rendu.js n’écrit aucun chiffre', () => {
    expect(lire('app.js')).toMatch(/nombreDeMuscles: Jeu\.ORDRE_DES_MUSCLES\.length/);
    expect(lire('rendu.js')).not.toMatch(/porteJeu\('Muscles', '\d/);
  });
  test('8 groupes + le cardio', () => {
    require('../../v2/js/semaine.js');
    const Jeu = require('../../v2/js/jeu.js');
    expect(Jeu.ORDRE_DES_MUSCLES.length).toBe(global.THSemaine.ZONES.length + 1);
  });
});

describe('des chiffres lus sur leurs constantes', () => {
  test('guilde et groupe : le plafond vient de Social', () => {
    expect(lire('social.js')).not.toMatch(/complète : 30 membres/);
    expect(lire('app.js')).not.toMatch(/complet : 6 personnes/);
  });
  test('les séances conseillées écrivent leur plage depuis `cles`', () => {
    const f = Modele.specialiteDe('muscle').reco.seances;
    ['intermediaire', 'avance'].forEach((n) => {
      const c = f[n].cles;
      expect(f[n].raison).toContain(c[0] + ' à ' + c[c.length - 1] + ' séances');
    });
  });
});
