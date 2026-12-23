/** @jest-environment node */
//
// 23/12/2026 — LA PHRASE DE L'ANNÉE SUIT LE BUT (specs/deltas/2026-12-23-phrase-du-but-dans-le-bilan.md). Dates et profils inventés.
process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/poids.js');
const Bilans = require('../../v2/js/bilans.js');
const Annee = require('../../v2/js/annee.js');

const CAT = [['squat_barre', 'Squat (Barre)', 'barre', 'quadriceps'], ['curl_barre', 'Curl (Barre)', 'barre', 'biceps'], ['curl_halteres', 'Curl (Haltère)', 'haltere', 'biceps']]
  .map(([slug, nom, equipement, m]) => ({ slug, nom, equipement, mesure: 'charge_reps', muscles_primaires: [m], muscles_secondaires: [] }));
const serie = (slug, type, k) => ({ id: 's1' + k, session_id: 's1', exercise_slug: slug, charge_kg: 40, reps: 8, type_serie: type, rang: k });
const bilan = (slug, type) => Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026), aujourdhui: '2026-12-31',
  seances: [{ id: 's1', jour: '2026-03-02', titre: 'A', series: [serie(slug, type || 'travail', 0), serie('curl_halteres', 'travail', 1)] }],
  exercices: CAT, pesees: [], paris: [], salle: { jours: 180, minutes: 260 * 60 } });
const texte = (t) => t.map((x) => (Array.isArray(x) ? x[0] : x)).join('');

const PHRASES = [
  ['force', 'Ton année sous la barre.', '≈ 11 jours entiers sous la barre.'],
  ['les_deux', 'Ton année sous la barre.', '≈ 11 jours entiers sous la barre.'],
  ['muscle', 'Ton année, série après série.', '≈ 11 jours entiers, série après série.'],
  ['calisthenie', 'Ton année au poids du corps.', '≈ 11 jours entiers au poids du corps.'],
  ['forme', 'Ton année en mouvement.', '≈ 11 jours entiers en mouvement.'],
  [null, 'Ton année, série après série.', '≈ 11 jours entiers, série après série.']
];

describe.each(PHRASES)('but %s', (objectif, ouverture, heures) => {
  const vue = { bilan: bilan('squat_barre'), objectif, jeu: null, qui: 'profil-a' };
  test('l’ouverture 2D, l’ouverture 3D, son image et l’écran des heures disent la même chose', () => {
    const e = Annee.ecrans(vue);
    expect(e[0].titre).toBe(ouverture);
    expect(texte(e.find((x) => x.cle === 'salle').txt)).toBe('sur 180 jours. ' + heures);
    const o = Annee.ecrans3D(vue).ouverture;
    expect(o.donnees.phrase).toBe(ouverture);
    expect(o.image.titre).toBe(ouverture);
  });
});

describe('jamais « barre » à qui n’en a pas touché', () => {
  test.each(['force', 'les_deux'])('%s sans une série à la barre : la phrase de Muscle', (objectif) => {
    expect(Annee.ecrans({ bilan: bilan('curl_haltere'), objectif, jeu: null })[0].titre).toBe('Ton année, série après série.');
  });
  test('une chauffe à la barre ne suffit pas ; une série de travail hors des quatre grandes barres suffit', () => {
    expect(bilan('squat_barre', 'echauffement').aLaBarre).toBe(false);
    expect(bilan('curl_barre').aLaBarre).toBe(true);
    expect(Annee.ecrans({ bilan: bilan('curl_barre'), objectif: 'force', jeu: null })[0].titre).toBe('Ton année sous la barre.');
  });
  test('chaque fiche porte sa phrase', () => {
    Object.keys(Modele.SPECIALITES).forEach((k) => expect(typeof Modele.specialiteDe(k).annee.suite).toBe('string'));
  });
});
