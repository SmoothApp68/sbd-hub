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

// ── PR 2 : les mots et les tables suivent leur source ──────────────────────────────────────────────────────────────
describe('PR 2 — un seul nom par barre, une seule liste de tranches', () => {
  test('Modele.nomDeBarre : court, long, majuscule', () => {
    expect(Modele.nomDeBarre('souleve_de_terre_barre', 'court')).toBe('soulevé');
    expect(Modele.nomDeBarre('souleve_de_terre_barre', 'long', true)).toBe('Soulevé de terre');
    expect(Modele.nomDeBarre('developpe_couche_barre', 'court', true)).toBe('Couché');
    expect(Modele.nomDeBarre('inconnu', 'court')).toBeNull();
  });
  test('les grandes barres du niveau sont des barres connues, et aucun écran ne recopie leurs noms', () => {
    Object.keys(Modele.BARRES_DU_NIVEAU).forEach((k) => expect(Modele.BARRES).toContain(Modele.BARRES_DU_NIVEAU[k]));
    expect(lire('annee.js')).not.toMatch(/Soulevé',\s*\n?\s*developpe_militaire_barre/);
    expect(lire('rendu.js')).not.toMatch(/NOMS_DES_GRANDS\s*=/);
    expect(lire('profil.js')).not.toMatch(/NOM_BARRE_PLATEAU\s*=/);
  });
  test('les tables par ancienneté n’ont que des clés de la liste du profil', () => {
    const Profil = require('../../v2/js/profil.js');
    const Moteur = require('../../v2/js/moteur.js');
    const Objectif = require('../../v2/js/objectif.js');
    const cles = Profil.ANCIENNETES.map((a) => a.cle);
    Object.keys(Moteur.FENETRES_DE_STAGNATION).forEach((k) => expect(cles).toContain(k));
    Object.keys(Objectif.PLAFONDS).forEach((k) => expect(cles).toContain(k));
    expect(Object.keys(Moteur.FENETRES_DE_STAGNATION).sort()).toEqual(cles.slice().sort());
    expect(Object.keys(Objectif.PLAFONDS).sort()).toEqual(cles.slice().sort());
  });
  test('l’âge de la prudence se lit sur PRUDENCE.agePlafondBas dans les textes', () => {
    const Moteur = require('../../v2/js/moteur.js');
    expect(Moteur.PRUDENCE.agePlafondBas).toBe(65);
    expect(lire('reco.js')).not.toMatch(/'À 65 ans/);
    expect(lire('generateur.js')).not.toMatch(/avant 65 ans\.'/);
  });
});

describe('PR 4 — les noms de séance par défaut vivent dans UNE table', () => {
  const G = require('../../v2/js/generateur.js');
  test('la table donne les noms d\'avant, et le générateur n\'écrit plus un nom à la main', () => {
    expect(G.nomDeSeance('haut', 'A')).toBe('Haut A');
    expect(G.nomDeSeance('jambes', 'B')).toBe('Jambes B');
    expect(G.nomDeSeance('corps', 'C')).toBe('Corps entier C');
    expect(G.NOMS_DE_SEANCE.basLeger).toBe('Bas léger (facultatif)');
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/generateur.js'), 'utf8')
      .replace(/var NOMS_DE_SEANCE = \{[\s\S]*?\n  \};/, '');
    expect(src).not.toMatch(/'(Haut|Bas|Jambes|Corps entier|Séance) [A-F]'/);
  });
});
