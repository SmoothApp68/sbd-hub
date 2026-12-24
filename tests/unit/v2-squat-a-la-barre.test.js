/** @jest-environment node */
//
// 24/12/2026 — LE SQUAT À LA BARRE PROPOSÉ EN HAUT DE L'ÉCHELLE DES JAMBES (réponse d'Aurélien, T02 Q39 B ; v2-atelier/specs/deltas/2026-12-24-squat-a-la-barre.md).

const Mo = require('../../v2/js/modele.js');
const e = (slug, rang, o) => Object.assign({ slug, nom: slug, echelle: 'squat_poids_du_corps', echelle_rang: rang, nature: 'force', mesure: 'reps', charge: 'aucune' }, o || {});
const INDEX = {};
[e('squat_poids_du_corps', 1), e('split_squat_bulgare_poids_du_corps', 2), e('pistol_squat', 3, { nature: 'habilete', nom: 'Pistol Squat' }),
  e('pistol_squat_leste', 4, { nature: 'habilete', charge: 'ajoutee' }),
  { slug: 'squat_barre', nom: 'Squat (Barre)', mouvement: 'squat', equipement: 'barre', mesure: 'charge_reps' },
  { slug: 'squat_barre_basse', nom: 'Squat Barre Basse', mouvement: 'squat', equipement: 'barre', mesure: 'charge_reps' },
  { slug: 'goblet', nom: 'Goblet', mouvement: 'squat', equipement: 'haltere', mesure: 'charge_reps' }].forEach((x) => { INDEX[x.slug] = x; });
const carte = (slug, o) => Mo.carteDuSommet(INDEX, slug, Object.assign({ objectif: 'calisthenie', reponses: {}, seances: 6, tenue: true, coachActif: true, peutCharger: () => true, fait: () => false }, o || {}));

describe('le passage à la barre', () => {
  test('le pistol tenu, une barre dans la salle : la carte, une proposition, aucune promesse', () => {
    const c = carte('pistol_squat');
    expect(c).toMatchObject({ echelle: 'squat_poids_du_corps', cause: 'passage', rang: 3, phrase: 'Pistol Squat : tu es en haut de cette échelle au poids du corps.' });
    expect(c.suite).toMatchObject({ ouverte: true, passage: true, vers: 'squat_barre', depart: 'squat_barre', nom: 'Squat (Barre)' });
    expect(c.suite.note).toMatch(/aucune étude/);
    expect(c.suite.note).toMatch(/Rien n’est ajouté à tes séances avant ton oui\./);
  });
  test('rien si la marche n’est pas tenue, plus bas dans l’échelle, sans barre déclarée ou sous un coach muet', () => {
    expect(carte('pistol_squat', { tenue: false })).toBeNull();
    expect(carte('split_squat_bulgare_poids_du_corps')).toBeNull();
    expect(carte('pistol_squat', { peutCharger: () => false })).toBeNull();
    expect(carte('pistol_squat', { peutCharger: undefined })).toBeNull();
    expect(carte('pistol_squat', { coachActif: false })).toBeNull();
  });
  test('le pistol lesté : la personne est déjà plus haut, la proposition reste', () => {
    expect(carte('pistol_squat_leste', { tenue: false }).cause).toBe('passage');
  });
  test('DISCRIMINANT — jamais à qui a déjà fait un squat à la barre, l’autre barre comprise ; un goblet ne compte pas', () => {
    expect(carte('pistol_squat', { fait: (s) => s === 'squat_barre' })).toBeNull();
    expect(carte('pistol_squat', { fait: (s) => s === 'squat_barre_basse' })).toBeNull();
    expect(carte('pistol_squat', { fait: (s) => s === 'goblet' })).not.toBeNull();
  });
  test('la réponse tient : « Garder » et « Ne plus m’en parler » la font taire', () => {
    const c = carte('pistol_squat');
    ['garder', 'silence', 'suite'].forEach((r) => expect(carte('pistol_squat', { reponses: Mo.reponseDuSommet({}, c, r, '2026-12-24') })).toBeNull());
    expect(carte('pistol_squat', { seances: 20, reponses: Mo.reponseDuSommet({}, c, 'plus_tard', '2026-12-24') })).not.toBeNull();
  });
});
