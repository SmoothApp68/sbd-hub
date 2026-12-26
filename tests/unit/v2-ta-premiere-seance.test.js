/** @jest-environment node */
//
// 25/12/2026 — « TA PREMIÈRE SÉANCE, COMMENT ÇA SE PASSE » (specs/deltas/2026-12-25-ta-premiere-seance.md) : à qui, jusqu'à quand, et ce que la feuille dit.
global.self = global;
const fs = require('fs'), path = require('path');
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil'].forEach((f) => require('../../v2/js/' + f + '.js'));
const G = require('../../v2/js/generateur.js');
const F = require('../../v2/js/fiches-machines.js');
const REEL = require('./fixtures/catalogue-reel-extrait.json');
// L'extrait n'a ni l'échelle du L-sit (le premier exercice d'un débutant en calisthénie) ni le mollet aux haltères (salle basique) : leurs lignes du vrai catalogue (R136-1).
const tenue = (slug, rang) => ({ slug, nom: slug, mesure: 'temps', charge: 'aucune', parent: null, equipement: 'aucun', muscles_primaires: ['abdominaux'], muscles_secondaires: [],
  muscles_stabilisateurs: ['quadriceps', 'triceps'], mouvement: null, habilete: true, schema_mouvement: null, nature: 'habilete', hors_salle: false, champs_series: [], type_elastique: null,
  accent_allonge: false, actif: true, echelle: 'l_sit', echelle_rang: rang, barre_charge_fixe: false });
const MOLLETS = Object.assign({}, REEL.find((x) => x.slug === 'extension_mollets_debout_machine'), { slug: 'extension_mollets_debout_haltere', nom: 'extension_mollets_debout_haltere', charge: 'absolue', equipement: 'haltere' });
const cat = global.THModele.indexerExercices(REEL.concat([tenue('l_sit_pieds_sol', 1), tenue('l_sit_groupe', 2), tenue('l_sit_hold', 3), MOLLETS]));

const EX = ['presse_a_cuisses', 'tirage_poitrine_poulie', 'rowing_poulie_assis', 'chest_press_machine', 'planche'].map((s) => ({ slug: s, nom: s }));
const o = (plus) => Object.assign({ debutant: true, enSalle: true, dejaVenu: false, duree: 'Environ 45 min (estimation)', exercices: EX }, plus);

test('⚠️ un débutant, en salle, sans aucune séance : le lien ; dès qu’une condition tombe, rien', () => {
  expect(F.premiereSeance(o()).lien).toBe('Ma première séance, comment ça se passe');
  [{ debutant: false }, { enSalle: false }, { dejaVenu: true }, { exercices: [] }, { dejaVenu: undefined }].forEach((x) => expect(F.premiereSeance(o(x))).toBeNull());
});
test('la feuille : la durée de la carte, le sac, l’arrivée, chaque exercice avec son image', () => {
  const p = F.premiereSeance(o());
  expect(p.duree).toBe('Environ 45 min (estimation), sans compter le vestiaire ni la marche.');
  expect(F.premiereSeance(o({ duree: null })).duree).toBeNull();
  expect(p.blocs.map((b) => b.titre)).toEqual(['Dans ton sac', 'En arrivant']);
  expect(p.exercices.map((e) => e.slug)).toEqual(EX.map((e) => e.slug));
});
test('s’arrêter après quatre exercices ne se dit que s’il y en a plus de quatre ; « tes machines » que s’il y en a', () => {
  expect(F.premiereSeance(o()).fin).toMatch(/après quatre exercices/);
  expect(F.premiereSeance(o({ exercices: EX.slice(0, 4) })).fin).toMatch(/avant la fin/);
  expect(F.premiereSeance(o()).blocs[1].texte).toMatch(/tes machines\.$/);
  expect(F.premiereSeance(o({ exercices: [EX[4]] })).blocs[1].texte).toMatch(/les lieux\.$/);
});
test('⚠️ tout exercice de la première séance d’un débutant en salle a sa ligne et son image (sauf deux tenues sans image : la ligne se lit seule), quel que soit son but', () => {
  const sans = new Set(), sansImage = new Set();
  ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => [1, 2, 3, 4, 5].forEach((jours) => [false, true].forEach((plus65) => ['salle_complete', 'salle_basique'].forEach((materiel) => {
    G.generer(cat, { objectif, famille: true, jours, anciennete: 'moins_1_an', materiel, plus65, debutant: true })[0].exercices.forEach((x) => {
      if (!F.GESTES[x.exercise_slug]) sans.add(x.exercise_slug);
      if (!fs.existsSync(path.join(__dirname, '../../v2', F.imageDe(x.exercise_slug)))) sansImage.add(x.exercise_slug);
    });
  }))));
  expect([...sans]).toEqual([]);
  expect([...sansImage].sort()).toEqual(['equilibre_une_jambe', 'l_sit_pieds_sol']);
  Object.keys(F.FICHES).forEach((slug) => expect([slug, typeof F.GESTES[slug]]).toEqual([slug, 'string']));
});
test('les limites : ni poids, ni nourriture, ni douleur, ni promesse, ni ordre, ni masculin ou féminin', () => {
  const tout = Object.values(F.GESTES).concat(JSON.stringify(F.premiereSeance(o()))).join(' ');
  expect(tout).not.toMatch(/maigr|gras|calorie|manger|repas|douleur|bless|santé|tu dois|il faut|bravo|\bassise?\b|\bdebout e|motivé/i);
  expect(tout).not.toMatch(/\bkg\b/);
});
