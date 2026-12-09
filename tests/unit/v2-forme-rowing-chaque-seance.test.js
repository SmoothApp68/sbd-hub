/** @jest-environment node */
//
// Décision 167 — Forme : un tirage horizontal (le rowing) à CHAQUE séance ; le tirage vertical reste aux séances A et C, avant lui.
// La carte « Tirage et poussée, à l'horizontale » (SEUIL_TIRAGE 0,60) ne doit plus s'allumer sur le programme que l'app génère.
const fs = require('fs');
const path = require('path');
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));

let G, Eq;
beforeAll(() => {
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  require('../../v2/js/palier.js');
  require('../../v2/js/moteur.js');
  require('../../v2/js/profil.js');
  G = require('../../v2/js/generateur.js');
  Eq = require('../../v2/js/equilibres.js');
});

const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};
const entree = (jours) => {
  const base = CAS.generer.filter((x) => x.id === 'un_an_3j_forme_salle_complete')[0];
  return Object.assign(JSON.parse(JSON.stringify(base.entree)), { objectif: 'forme', famille: true, jours, anciennete: '1_a_3_ans' });
};
const motifs = (rt) => rt.exercices.map((x) => x.motif);

[2, 3].forEach((jours) => {
  describe(`Forme à ${jours} jours`, () => {
    let prog;
    beforeAll(() => { prog = G.generer(catalogue(), entree(jours)); });
    test('chaque séance porte UN tirage horizontal', () => {
      expect(prog).toHaveLength(jours);
      prog.forEach((rt) => expect(motifs(rt).filter((m) => m === 'forme_tirage')).toHaveLength(1));
    });
    test('le tirage vertical reste aux séances A et C (rangs pairs), avant le rowing', () => {
      prog.forEach((rt, i) => {
        const m = motifs(rt);
        expect(m.filter((x) => x === 'forme_tirage_vertical')).toHaveLength(i % 2 === 0 ? 1 : 0);
        if (i % 2 === 0) expect(m.indexOf('forme_tirage_vertical')).toBeLessThan(m.indexOf('forme_tirage'));
      });
    });
    test('séries : tirage horizontal = poussée (3 pour 3 par séance), donc au-dessus du seuil de la carte', () => {
      const s = (m) => prog.reduce((t, rt) => t + rt.exercices.filter((x) => x.motif === m).reduce((a, x) => a + x.series, 0), 0);
      expect(s('forme_tirage') / s('forme_poussee')).toBeGreaterThanOrEqual(Eq.SEUIL_TIRAGE + 0.2);
      expect(s('forme_tirage') / s('forme_poussee')).toBe(1);
    });
  });
});
