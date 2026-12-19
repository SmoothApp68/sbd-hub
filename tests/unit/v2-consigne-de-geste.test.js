'use strict';
// X07 (Q57 B, carte du 16/12 « A ») — une consigne de geste par mouvement testé, lue par `mouvement` et `equipement`, jamais par slug.
const Modele = require('../../v2/js/modele.js');

const index = {
  squat_barre: { slug: 'squat_barre', mouvement: 'squat', equipement: 'barre' },
  squat_machine: { slug: 'squat_machine', mouvement: 'squat', equipement: 'machine' },
  squat_goblet: { slug: 'squat_goblet', mouvement: 'squat', equipement: 'haltere' },
  souleve_de_terre_barre: { slug: 'souleve_de_terre_barre', mouvement: 'souleve_de_terre', equipement: 'barre' },
  souleve_de_terre_sumo: { slug: 'souleve_de_terre_sumo', mouvement: 'souleve_de_terre', equipement: 'barre' },
  souleve_kettlebell: { slug: 'souleve_kettlebell', mouvement: 'souleve_de_terre', equipement: 'kettlebell' },
  developpe_couche: { slug: 'developpe_couche', mouvement: 'developpe_couche', equipement: 'barre' },
  sans_mouvement: { slug: 'sans_mouvement', equipement: 'barre' }
};

describe('consigne de geste (X07)', () => {
  test('squat et soulevé à la barre : la consigne tournée vers la barre ou le sol, avec sa source', () => {
    expect(Modele.consigneDeGeste(index, 'squat_barre').texte).toBe('Envoie la barre vers le plafond.');
    expect(Modele.consigneDeGeste(index, 'souleve_de_terre_barre').texte).toBe('Pousse le sol pour décoller la barre.');
    expect(Modele.consigneDeGeste(index, 'souleve_de_terre_sumo').texte).toBe('Pousse le sol pour décoller la barre.');
    expect(Modele.consigneDeGeste(index, 'squat_barre').source).toMatch(/^Source faible/);
  });
  test('rien hors barre, rien pour un mouvement sans source, rien sans mouvement', () => {
    ['squat_machine', 'squat_goblet', 'souleve_kettlebell', 'developpe_couche', 'sans_mouvement', 'inconnu'].forEach(s => {
      expect(Modele.consigneDeGeste(index, s)).toBeNull();
    });
    expect(Modele.consigneDeGeste(null, 'squat_barre')).toBeNull();
  });
  test('aucun mot de partie du corps dans les consignes', () => {
    ['squat_barre', 'souleve_de_terre_barre'].forEach(s => {
      expect(Modele.consigneDeGeste(index, s).texte).not.toMatch(/talons|pieds|dos|fessiers|genoux|hanches|épaules/i);
    });
  });
});
