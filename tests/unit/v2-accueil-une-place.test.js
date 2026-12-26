// tests/unit/v2-accueil-une-place.test.js — 26/12/2026, delta « L'accueil : les cartes dans une seule liste ». La liste, l'app et la règle écrite disent le même ordre.
const fs = require('fs');
const path = require('path');
const Accueil = require('../../v2/js/accueil.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const APP = lire('v2/js/app.js');
const cles = Accueil.CARTES.map((c) => c.cle);
const seance = Accueil.CARTES.filter((c) => c.famille === 'seance').map((c) => c.cle);

// `pretes` : les cartes qui ont quelque chose à dire. Rend la carte choisie et les cartes lues.
const jouer = (etat, pretes) => {
  const lues = [];
  const choix = Accueil.choisir(etat, (cle) => { lues.push(cle); return pretes.indexOf(cle) >= 0 ? { de: cle } : null; });
  return { choix, lues };
};

describe('la place de l’accueil : une liste, une carte', () => {
  test('la règle écrite dit les mêmes cartes, dans le même ordre, avec la même famille', () => {
    const ecrites = lire('.claude/rules/accueil-une-place.md').split('\n').map((l) => /^\| (\d+) \| `(\w+)` \| (\w+) \|/.exec(l)).filter(Boolean);
    expect(ecrites.map((m) => [m[1], m[2], m[3]])).toEqual(Accueil.CARTES.map((c, i) => [String(i + 1), c.cle, c.famille]));
  });
  test('l’app a ce que dit chaque carte de la liste, et aucune carte hors de la liste', () => {
    const corps = APP.match(/^  function cartesDeLAccueil\(\) \{[\s\S]*?^  }/m)[0];
    expect([...corps.matchAll(/^      (\w+): function \(/gm)].map((m) => m[1]).sort()).toEqual(cles.slice().sort());
    expect(new Set(cles).size).toBe(cles.length);
  });
  test('⚠️ la première prête gagne, et rien n’est lu après elle (lire une carte peut la noter « vue »)', () => {
    cles.forEach((cle, i) => {
      const { choix, lues } = jouer({}, cles.slice(i));
      expect(choix).toEqual({ cle, vue: { de: cle } });
      expect(lues).toEqual(cles.slice(0, i + 1));
    });
    expect(jouer({}, []).choix).toBeNull();
  });
  test('⚠️ sous « Noté… Annuler », ou la place déjà servie : seules les cartes de la séance qui vient, les autres pas même lues', () => {
    [{ note: true }, { servie: true }].forEach((etat) => {
      expect(jouer(etat, cles).choix.cle).toBe(seance[0]);
      const sans = jouer(etat, cles.filter((c) => seance.indexOf(c) < 0));
      expect([sans.choix, sans.lues]).toEqual([null, seance]);
    });
  });
  test('⚠️ la suite d’une carte se pose sous sa note, seule à être lue avec celles de la séance qui vient', () => {
    const attente = cles.filter((c) => seance.indexOf(c) < 0);
    attente.forEach((suite) => {
      expect(jouer({ note: true, suite }, attente)).toEqual({ choix: { cle: suite, vue: { de: suite } }, lues: [...seance, suite] });
      expect(jouer({ note: true, suite }, cles).choix.cle).toBe(seance[0]);
      expect(jouer({ note: true, suite }, attente.filter((c) => c !== suite)).choix).toBeNull();
    });
    expect(jouer({ enSeance: true, note: true, suite: attente[0] }, cles).lues).toEqual([]);
  });
  test('en séance : aucune carte, aucune lecture', () => {
    expect(jouer({ enSeance: true }, cles)).toEqual({ choix: null, lues: [] });
  });
  test('les cartes de la séance qui vient sont devant toutes les autres', () => {
    expect(cles.slice(0, seance.length)).toEqual(seance);
  });
});
