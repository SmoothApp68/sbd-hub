/** @jest-environment node */
//
// 20/12/2026 — LA PISTE DU BLOCAGE : à une barre principale qui stagne, la question « où ça lâche ? » ne s'ouvre que si la fiche du but le veut
// (Force, Muscle, Les deux), que la personne n'est pas protégée, et que le mouvement a un lien NOMMÉ par une source. Un seul lecteur : `Modele.pisteDeBlocage`.
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
let M, cat;
beforeAll(() => { require('../../v2/js/modele.js'); M = global.THModele; cat = M.indexerExercices(ROWS); });

describe('Modele.pisteDeBlocage', () => {
  test.each(['force', 'muscle', 'les_deux'])('%s : le soulevé de terre à la barre a sa question et ses choix sourcés', (but) => {
    const t = M.pisteDeBlocage(cat, 'souleve_de_terre_barre', but, false);
    expect(t).not.toBeNull();
    expect(t.choix.map((c) => c.cle)).toEqual(['sol', 'genoux', 'verrouillage', 'prise']);
    expect(t.source).toMatch(/Aucune étude/);
  });
  test.each(['forme', 'calisthenie', 'sans_reponse', 'inconnu'])('%s : la fiche du but ne l\'ouvre pas', (but) => {
    expect(M.pisteDeBlocage(cat, 'souleve_de_terre_barre', but, false)).toBeNull();
  });
  test('une personne protégée (débutant, 65 ans et plus, « Me ménager ») : rien', () => {
    expect(M.pisteDeBlocage(cat, 'developpe_couche_barre', 'force', true)).toBeNull();
  });
  test('seulement la barre : le même mouvement à l\'haltère ou à la machine n\'a pas de question', () => {
    const autres = Object.keys(cat).filter((s) => cat[s].equipement !== 'barre' && ['developpe_couche', 'squat', 'souleve_de_terre'].indexOf(M.mouvementDe(cat, s)) >= 0);
    expect(autres.length).toBeGreaterThan(0);
    autres.forEach((s) => expect(M.pisteDeBlocage(cat, s, 'force', false)).toBeNull());
  });
  test('un mouvement sans lien sourcé (tractions, rowing) n\'a aucune question', () => {
    Object.keys(cat).filter((s) => ['tractions', 'rowing'].indexOf(M.mouvementDe(cat, s)) >= 0).forEach((s) => expect(M.pisteDeBlocage(cat, s, 'force', false)).toBeNull());
  });
  test('chaque choix nomme des muscles du catalogue, et chaque table dit sa source', () => {
    const libelles = Object.keys(require('../../v2/js/semaine.js') && global.THSemaine.LIBELLES_MUSCLE);
    Object.keys(M.PISTES_DE_BLOCAGE).forEach((m) => {
      const t = M.PISTES_DE_BLOCAGE[m];
      expect(t.source.length).toBeGreaterThan(10);
      t.choix.forEach((c) => c.muscles.forEach((x) => expect(libelles).toContain(x)));
    });
  });
});
