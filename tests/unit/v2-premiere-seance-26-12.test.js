/** @jest-environment node */
// 26/12/2026 — la première séance d'un débutant : « Je commence » gardé au Profil, la raison de la machine sans disque,
// la fourchette lisible dans la case EFFORT, les kilos sous une tonne.
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
const M = require('../../v2/js/moteur.js');
const Q = require('../../v2/js/questionnaire.js');
const fs = require('fs');

describe('« Je commence » reste « Je commence » tant que la durée le dit', () => {
  const debute = { historique_declare: 'debutant', anciennete: 'moins_1_an' };
  test('gardé ; la durée parle passé un an ou hors du coaching de débutant', () => {
    expect(Q.depuisDe(debute)).toBe(Q.COMMENCE);
    expect(Q.depuisDe({ historique_declare: 'debutant' })).toBe(Q.COMMENCE);
    expect(Q.depuisDe(Object.assign({}, debute, { anciennete: '1_a_3_ans' }))).toBe('1_a_3_ans');
    expect(Q.depuisDe(Object.assign({}, debute, { debutant_fin: '2026-12-01' }))).toBe('moins_1_an');
    expect(Q.depuisDe({ anciennete: 'moins_1_an' })).toBe('moins_1_an');
    expect(Q.DEPUIS[0]).toMatchObject({ cle: Q.COMMENCE, libelle: 'Je commence' });
  });
});

describe('La première proposition ne parle pas d’une réponse jamais demandée', () => {
  test('machine qui pèse déjà sans disque : « Sans disque, pour commencer. »', () => {
    const c = M.calagePremiereFois({ equipement: 'machine', reps: 9, debutant: true, series: [], departVide: true });
    expect(c.suivante).toMatchObject({ charge: 0, pourquoi: 'vide' });
    const mots = M.libellesCalage(c);
    expect(mots.pourquoi).toMatch(/^Sans disque, pour commencer\./);
    expect(mots.pourquoi).not.toMatch(/Sans ta réponse/);
  });
});

describe('La case EFFORT : une seule écriture', () => {
  test('le chiffre seul, sans signe (30/12/2026) : « 3 à 5 », « 6 à 9 », « 10+ », « 2 », « 3+ », « 0 »', () => {
    const src = fs.readFileSync(require.resolve('../../v2/js/rendu.js'), 'utf8');
    const corps = src.match(/function texteEffort\(serie\) \{[\s\S]*?\n  \}/)[0];
    const texte = new Function('nombreFr', corps + '; return texteEffort;')(String);
    const lu = (ressenti) => texte({ ressenti });
    expect(['reste_3_5', 'reste_6_9', 'reste_10_plus', 'reste_2', 'reste_3_plus', 'reste_0'].map(lu))
      .toEqual(['3\u00a0à\u00a05', '6\u00a0à\u00a09', '10+', '2', '3+', '0']);
  });
});
