//
// 24/12/2026 — « Tes médailles » dans Progression (maquette « Où tombent tes médailles »). Delta `2026-12-24-ou-tombent-tes-medailles.md`.
const Modele = require('../../v2/js/modele.js');
['semaine', 'bilan', 'periode', 'profil', 'palier', 'moteur', 'seance', 'poids', 'parcours', 'bilans', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Faits = require('../../v2/js/faits.js');

const type = (cle, n) => ({ cle, libelle: Modele.nomsDesTypes([{ cle }]), n });
const J = (d) => new Date(d + 'T12:00:00').toISOString();

// Une séance de squat par jour donné, 2,5 kg de plus à chaque fois : une médaille par séance, sauf la première.
function corpusDe(jours) {
  const seances = jours.map((d, i) => ({ id: 's' + i, debut: J(d), fin: J(d), statut: 'terminee' }));
  const series = jours.map((d, i) => ({ id: 'x' + i, session_id: 's' + i, exercise_slug: 'sq', type_serie: 'travail', charge_kg: 60 + 2.5 * i, reps: 5, rang: 1 }));
  const fiche = { slug: 'sq', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre', muscles_primaires: ['quadriceps'], muscles_secondaires: [] };
  return { seances: seances.slice().reverse(), series, exercices: [fiche], journal: [], seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => ({ sq: fiche }) };
}
const jours = (an, nb) => Array.from({ length: nb }, (_, i) => an + '-03-' + String(i + 1).padStart(2, '0'));

describe('le type qui domine', () => {
  test('le premier type, son compte, son surnom et sa phrase', () => {
    expect(Modele.typeQuiDomine({ total: 160, types: [type('serie', 62), type('force', 54)] }))
      .toEqual({ cle: 'serie', fait: 'Surtout ta meilleure série\u00a0: 62 fois.', dit: 'Fan de séries. Une bonne série, et tu lances déjà la suivante.' });
  });
  test('DISCRIMINANT — rien sous 10 médailles, ni quand le second est à moins de 10 %', () => {
    expect(Modele.typeQuiDomine({ total: 9, types: [type('lourde', 9)] })).toBeNull();
    expect(Modele.typeQuiDomine({ total: 10, types: [type('lourde', 10)] })).not.toBeNull();
    expect(Modele.typeQuiDomine({ total: 40, types: [type('reps', 21), type('serie', 20)] })).toBeNull();
    expect(Modele.typeQuiDomine({ total: 40, types: [type('reps', 22), type('serie', 20)] })).not.toBeNull();
    expect(Modele.typeQuiDomine({ total: 0, types: [] })).toBeNull();
  });
  test('chaque type qu’une médaille peut nommer a sa phrase ; ni le journal d’un ami, ni le dénivelé', () => {
    expect(Object.keys(Modele.DITS_DES_TYPES).sort()).toEqual(['aide', 'allure', 'corps', 'distance', 'etages', 'force', 'lourde', 'marche', 'reps', 'serie', 'temps']);
    Object.keys(Modele.DITS_DES_TYPES).forEach((k) => expect(Modele.nomsDesTypes([{ cle: k }])).not.toBe(''));
  });
});

describe('ce que lit Progression', () => {
  const f = Faits.creer();
  test('l’année en cours, le même compte que la répartition', () => {
    const c = corpusDe(jours('2026', 14)), v = f.medaillesDuSommaire(c, new Date(2026, 11, 24));
    expect(v).toMatchObject({ an: 2026, total: 13, exercices: [{ libelle: 'Squat', n: 13 }], groupes: [{ libelle: 'Quadriceps', n: 13 }] });
    expect(v.total).toBe(f.repartitionDesMedailles(c, '2026-01-01', '2026-12-31').total);
  });
  test('en janvier, l’année d’avant reste tant que la nouvelle n’a pas de médaille', () => {
    expect(f.medaillesDuSommaire(corpusDe(jours('2026', 14)), new Date(2027, 0, 2))).toMatchObject({ an: 2026, total: 13 });
    expect(f.medaillesDuSommaire(corpusDe(jours('2026', 14).concat(['2027-01-02'])), new Date(2027, 0, 2))).toMatchObject({ an: 2027, total: 1 });
  });
  test('peu de médailles : les types seulement ; aucune : pas de bloc', () => {
    expect(f.medaillesDuSommaire(corpusDe(jours('2026', 4)), new Date(2026, 11, 24))).toMatchObject({ total: 3, domine: null, exercices: [], groupes: [] });
    expect(f.medaillesDuSommaire(corpusDe(['2026-03-01']), new Date(2026, 11, 24))).toBeNull();
  });
});

describe('le bloc', () => {
  const rendre = (medailles) => {
    const cible = document.createElement('div');
    window.THRendu.rendreSommaire(cible, { records: { dernier: null }, medailles: (poser) => poser(medailles), volume: { quand: '', zones: [] }, poids: { resume: null }, exercices: { lignes: [] } });
    return cible;
  };
  test('fermées, sous « Records » : le total ; ouvertes, la phrase, les trois listes, la première barre mise en avant', () => {
    const c = rendre({ an: 2026, total: 48, domine: { fait: 'Surtout ta charge la plus lourde : 29 fois.', dit: 'Mode bourrin.' },
      types: [type('lourde', 29), type('force', 22)], exercices: [{ libelle: 'Squat', n: 8 }], groupes: [{ libelle: 'Dos', n: 9 }] });
    const b = c.querySelector('.bloc-medailles');
    expect(b.previousElementSibling.textContent).toContain('Records');
    expect(b.tagName).toBe('DETAILS');
    expect(b.open).toBe(false);
    expect(b.querySelector('summary').textContent).toBe('Mes médaillesen 202648');
    expect([...b.querySelectorAll('.bm-titre')].map((x) => x.textContent)).toEqual(['Par type de record', 'Par exercice', 'Par groupe de muscles']);
    expect(b.querySelectorAll('.bm-domine').length).toBe(1);
  });
  test('rien ne domine : ni phrase, ni barre mise en avant ; sans médaille, aucun bloc', () => {
    const c = rendre({ an: 2026, total: 1, domine: null, types: [type('reps', 1)], exercices: [], groupes: [] });
    expect(c.querySelector('.bloc-medailles .ligne-mene-val').textContent).toBe('1');
    expect(c.querySelector('.bm-dit,.bm-domine')).toBeNull();
    expect(c.querySelectorAll('.bm-titre').length).toBe(1);
    expect(rendre(null).querySelector('.bloc-medailles')).toBeNull();
  });
  test('l’écran redessiné avant l’arrivée du bloc : le retardataire ne se pose pas', () => {
    const cible = document.createElement('div'), poseurs = [];
    const vue = { records: { dernier: null }, medailles: (p) => poseurs.push(p), volume: { quand: '', zones: [] }, poids: { resume: null }, exercices: { lignes: [] } };
    window.THRendu.rendreSommaire(cible, vue);
    window.THRendu.rendreSommaire(cible, vue);
    const v = { an: 2026, total: 1, domine: null, types: [type('reps', 1)], exercices: [], groupes: [] };
    poseurs.forEach((p) => p(v));
    expect(cible.querySelectorAll('.bloc-medailles').length).toBe(1);
  });
});
