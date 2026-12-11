// Carnet (11/12/2026, Aurélien) — LE DÉPARTAGE DE LA RECHERCHE (ECRAN-SAISIE §7 quindecies.11, critères 7 et 8) :
// à égalité, le matériel habituel d'abord, puis le nom le plus court (la version de base), puis l'alphabet.
// Relevé du carnet : « Élévation Latérale (Haltère) » sortait 8e sur 14, derrière ses variantes plus longues.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
const Routines = require('../../v2/js/routines.js');

const ex = (slug, nom, equipement) => ({ slug, nom, nature: 'force', hors_salle: false, equipement, muscles_primaires: ['epaules'] });
const CATALOGUE = [
  ex('el_appui', 'Élévation Latérale Appui Poitrine (Haltère)', 'haltere'),
  ex('el_assis', 'Élévation Latérale Assis (Haltère)', 'haltere'),
  ex('el_elastique', 'Élévation Latérale (Élastique)', 'elastique'),
  ex('el_haltere', 'Élévation Latérale (Haltère)', 'haltere'),
  ex('el_poulie', 'Élévation Latérale (Poulie)', 'poulie'),
  ex('ef_barre', 'Élévation Frontale (Barre)', 'barre'),
  ex('ef_haltere', 'Élévation Frontale (Haltère)', 'haltere'),
  ex('dc_barre', 'Développé Couché (Barre)', 'barre'),
  ex('curl_haltere', 'Curl Biceps (Haltère)', 'haltere')
];
const slugs = (l) => l.map((e) => e.slug);

describe('le départage : matériel habituel, puis nom le plus court, puis alphabet', () => {
  test('DISCRIMINANT — sans historique, la version de base passe devant ses variantes longues', () => {
    const r = slugs(Routines.chercher(CATALOGUE, 'élévation lat', {}));
    expect(r.indexOf('el_haltere')).toBeLessThan(r.indexOf('el_appui'));
    expect(r.indexOf('el_haltere')).toBeLessThan(r.indexOf('el_assis'));
    // Avant (l'alphabet du nom entier) : « appui » < « assis » < « elastique » < « haltere ».
    expect(r.slice(0, 3)).toEqual(['el_poulie', 'el_haltere', 'el_elastique']);
  });
  test('DISCRIMINANT — à égalité, le matériel le plus fait passe d’abord (les haltères)', () => {
    const r = slugs(Routines.chercher(CATALOGUE, 'élévation lat', { faits: { curl_haltere: 12, dc_barre: 3 } }));
    expect(r[0]).toBe('el_haltere');
    expect(r.indexOf('el_assis')).toBeLessThan(r.indexOf('el_poulie'));
  });
  test('le matériel habituel peut être la barre : « Élévation Frontale (Barre) » avant la version haltère', () => {
    expect(slugs(Routines.chercher(CATALOGUE, 'élévation front', { faits: { dc_barre: 20, curl_haltere: 2 } })))
      .toEqual(['ef_barre', 'ef_haltere']);
    expect(slugs(Routines.chercher(CATALOGUE, 'élévation front', { faits: { dc_barre: 2, curl_haltere: 20 } })))
      .toEqual(['ef_haltere', 'ef_barre']);
  });
  test('ce que tu fais passe toujours devant le départage (le critère « déjà fait » ne bouge pas)', () => {
    const r = slugs(Routines.chercher(CATALOGUE, 'élévation lat', { faits: { el_appui: 1, curl_haltere: 30 } }));
    expect(r[0]).toBe('el_appui');
  });
});
