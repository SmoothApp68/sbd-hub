// 27/12/2026 — « BRAVO », À DEUX MOMENTS (`.claude/rules/bravo.md`, deltas/2026-12-27-bravo-deux-moments.md) : l'objectif choisi est atteint ; la première fois sur une version plus dure
// au poids du corps. Le fait d'abord, une fois par séance au plus, et le mot nulle part ailleurs.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const JS = path.join(__dirname, '../../v2/js');
['periode', 'modele', 'semaine', 'poids', 'palier', 'moteur', 'profil', 'seance', 'bilan', 'objectif', 'routines', 'plan', 'faits'].forEach((f) => { if (fs.existsSync(path.join(JS, f + '.js'))) require(path.join(JS, f + '.js')); });
const { THModele: Modele, THFaits, THObjectif: Objectif } = globalThis;

const corps = (slug, nom, echelle, echelle_rang, plus) => Object.assign({ slug, nom, mesure: 'reps', charge: 'aucune', equipement: 'aucun', nature: 'force', echelle, echelle_rang, muscles_primaires: ['dos'] }, plus || {});
const CATALOGUE = [
  corps('tractions_elastique', 'Tractions (Élastique)', 'tractions', 1, { mesure: 'charge_reps', charge: 'assistance', equipement: 'elastique' }),
  corps('traction_negative', 'Tractions Négatives', 'tractions', 2),
  corps('tractions', 'Tractions', 'tractions', 3),
  corps('tractions_leste', 'Tractions Lestées', 'tractions', 4, { mesure: 'charge_reps', charge: 'ajoutee' }),
  corps('traction_archer', 'Tractions Archer', 'tractions', 5, { nature: 'habilete' }),
  corps('pompes', 'Pompes', 'pompes', 3), corps('pompes_serrees', 'Pompes Prise Serrée', 'pompes', 4), corps('muscle_up_negatif', 'Muscle-Up Négatif', 'muscle_up', 2, { nature: 'habilete' }),
  corps('muscle_up_elastique', 'Muscle-Up (Élastique)', 'muscle_up', 1, { mesure: 'charge_reps', charge: 'assistance', equipement: 'elastique', nature: 'habilete' }),
  corps('dragon_flag', 'Dragon Flag', null, null, { nature: 'habilete' }),
  corps('grenouille', 'Grenouille d’Équilibre', 'planche_street', 1, { nature: 'habilete', mesure: 'temps' }),
  { slug: 'couche', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', charge: 'externe', equipement: 'barre', nature: 'force', muscles_primaires: ['pectoraux'] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);
let n = 0;
const serie = (reps, charge, plus) => Object.assign({ id: 's' + (++n), rang: 1, type_serie: 'travail', reps, charge_kg: charge === undefined ? null : charge, faite: true, validee_a: '2026-12-27T10:10:00.000Z' }, plus || {});
const seance = (jour, exos) => ({ id: 'se-' + jour, debut: jour + 'T10:00:00.000Z', fin: jour + 'T11:00:00.000Z', statut: 'terminee',
  exercices: exos.map(([slug, series]) => ({ exercise_slug: slug, series: series.map((x) => (x.validee_a ? Object.assign(x, { validee_a: jour + 'T10:10:00.000Z' }) : x)) })) });
// Le corpus : les séances passées, et celle du jour une fois enregistrée ou non.
const recap = (passees, jour, plus, options) => {
  const lignes = {};
  passees.forEach((s) => { lignes[s.id] = [].concat(...s.exercices.map((e) => e.series.map((x) => Object.assign({ exercise_slug: e.exercise_slug, session_id: s.id }, x)))); });
  const c = Object.assign({ seances: passees, series: [].concat(...Object.values(lignes)), exercices: CATALOGUE, catalogue: () => INDEX, seriesDe: (id) => lignes[id] || [], journal: [], pesees: [], mensurations: [], objectifs: null }, plus || {});
  return THFaits.creer().recapDeLaSeance(c, jour, options === undefined ? { bravo: true } : options);
};
const dits = (r) => r.records.concat(r.mieux).filter((x) => x.bravo).map((x) => [x.nom, x.bravo]);
const AVANT = [seance('2026-12-01', [['tractions_elastique', [serie(8, -20)]]]), seance('2026-12-20', [['tractions_elastique', [serie(9, -15)]]])];
const OBJECTIF = { exercise_slug: 'couche', charge_kg: 90, reps: 5, pose_le: '2026-12-10T10:00:00.000Z', depart_kg: 85, projection: 'date', echeance: '2027-01-31' };
const COUCHE = [seance('2026-12-05', [['couche', [serie(5, 85)]]])];

describe('la première fois sur une version plus dure', () => {
  test('des tractions à l’élastique, puis la vraie : le fait, puis « Bravo », une seule fois, sur sa ligne', () => {
    const r = recap(AVANT, seance('2026-12-27', [['tractions', [serie(2), serie(1)]]]));
    expect(dits(r)).toEqual([['Tractions', 'Première fois : Tractions. Bravo.']]);
    expect(r.records[0].phrase[0]).toBeNull();                          // dite une fois, pas deux
    expect(r.records[0].phrase[1]).toMatch(/^Avant : Tractions \(Élastique\)/);
  });
  test('une figure de son échelle se félicite aussi, quand on y est monté', () => {
    expect(dits(recap([seance('2026-12-01', [['tractions', [serie(8)]]])], seance('2026-12-27', [['traction_archer', [serie(2)]]])))).toEqual([['Tractions Archer', 'Première fois : Tractions Archer. Bravo.']]);
  });
  test.each([
    ['rien avant sur l’échelle (dix ans de tractions, l’app est neuve)', COUCHE, 'tractions', serie(12), null],
    ['la version d’avant faite le même jour seulement', COUCHE, 'tractions', serie(3), ['tractions_elastique', [serie(8, -20)]]],
    ['une figure sans échelle', AVANT, 'dragon_flag', serie(3), null],
    ['le premier barreau d’une échelle', AVANT, 'grenouille', serie(null, null, { duree_s: 10 }), null],
    ['une descente seule', AVANT, 'traction_negative', serie(4), null],
    ['une descente seule, même d’une figure', [seance('2026-12-01', [['muscle_up_elastique', [serie(3, -20)]]])], 'muscle_up_negatif', serie(3), null],
    ['la même chose avec les mains plus serrées', [seance('2026-12-01', [['pompes', [serie(20)]]])], 'pompes_serrees', serie(12), null],
    ['une charge ajoutée', [seance('2026-12-01', [['tractions', [serie(12)]]])], 'tractions_leste', serie(5, 5), null],
    ['une version moins dure que celles déjà faites', [seance('2026-12-01', [['tractions_leste', [serie(5, 10)]]])], 'tractions', serie(8), null],
    ['un élastique noté sur la série', AVANT, 'tractions', serie(5, null, { elastique: 'vert' }), null],
    ['une série importée', AVANT, 'tractions', serie(3, null, { validee_a: null }), null],
    ['aucune rep', AVANT, 'tractions', serie(0), null]
  ])('jamais : %s', (_, passees, slug, s, avant) => {
    expect(dits(recap(passees, seance('2026-12-27', (avant ? [avant] : []).concat([[slug, [s]]]))))).toEqual([]);
  });
  test('la vraie traction déjà faite avec un élastique noté sur la série : la première sans aide compte', () => {
    const passees = [seance('2026-12-01', [['tractions_elastique', [serie(8, -20)]]]), seance('2026-12-15', [['tractions', [serie(6, null, { elastique: 'vert' })]]])];
    expect(dits(recap(passees, seance('2026-12-27', [['tractions', [serie(2)]]])))).toEqual([['Tractions', 'Première fois : Tractions. Bravo.']]);
  });
  test('la deuxième fois, plus rien', () => {
    expect(dits(recap(AVANT.concat([seance('2026-12-24', [['tractions', [serie(1)]]])]), seance('2026-12-27', [['tractions', [serie(3)]]])))).toEqual([]);
  });
});

describe('l’objectif choisi est atteint', () => {
  const jour = () => seance('2026-12-27', [['couche', [serie(5, 80), serie(5, 90)]]]);
  test('au récap, sur la ligne de sa série, la phrase puis le mot', () => {
    const r = recap(COUCHE, jour(), { objectifs: [OBJECTIF] });
    expect(dits(r)).toEqual([['Développé Couché', 'Ton objectif est atteint. Bravo.']]);
    expect(r.records.concat(r.mieux).filter((x) => x.bravo)[0].mesure.replace(/\s/g, ' ')).toBe('90 kg × 5');
  });
  test('il passe devant la première fois : un seul « Bravo » par séance', () => {
    const s = seance('2026-12-27', [['tractions', [serie(2)]], ['couche', [serie(5, 90)]]]);
    expect(dits(recap(AVANT.concat(COUCHE), s, { objectifs: [OBJECTIF] }))).toEqual([['Développé Couché', 'Ton objectif est atteint. Bravo.']]);
  });
  test('sans médaille ni progrès dit ce jour-là, la ligne existe quand même', () => {
    const vieux = [seance('2026-09-05', [['couche', [serie(5, 100)]]])];   // un ancien record au-dessus : la série ne bat rien
    const r = recap(vieux, seance('2026-12-27', [['couche', [serie(5, 90)]]]), { objectifs: [OBJECTIF] });
    expect(r.records).toEqual([]);
    expect(r.mieux).toEqual([{ nom: 'Développé Couché', mesure: expect.stringMatching(/^90.kg.×.5$/), phrase: [], bravo: 'Ton objectif est atteint. Bravo.' }]);
  });
  test('jamais deux fois : déjà atteint à une séance d’avant ; une séance d’après n’efface pas celle du jour', () => {
    const avant = COUCHE.concat([seance('2026-12-20', [['couche', [serie(5, 90)]]])]);
    expect(dits(recap(avant, jour(), { objectifs: [OBJECTIF] }))).toEqual([]);
    const apres = COUCHE.concat([seance('2026-12-30', [['couche', [serie(5, 95)]]])]);
    expect(dits(recap(apres, jour(), { objectifs: [OBJECTIF] })).length).toBe(1);
  });
  test('pas atteint, ou plus d’objectif : rien ; la série corrigée à la baisse emporte le mot', () => {
    const s = jour();
    expect(dits(recap(COUCHE, s, { objectifs: [] }))).toEqual([]);
    s.exercices[0].series[1].reps = 4;
    expect(dits(recap(COUCHE, s, { objectifs: [OBJECTIF] }))).toEqual([]);
  });
  const LE = (j) => new Date(2026, 11, j, 20);
  const vue = (le, plus, s) => Objectif.vue(Object.assign({ objectif: OBJECTIF, seances: [{ id: 'x', debut: '2026-12-27T10:00:00.000Z', series: [s || serie(5, 90)] }], options: {}, maintenant: le }, plus || {})).ligne;
  test('sur la page de l’exercice : le jour même seulement, à la fin', () => {
    const fait = 'Atteint le 27\u00a0décembre. Tu partais de ' + Modele.chargeFois(85, 5) + '.';
    expect(vue(LE(27))).toBe(fait + ' Bravo.');
    expect(vue(LE(28))).toBe(fait);
    expect(vue(LE(27), { carnet: true })).toBe(fait);
    expect(vue(LE(28), {}, serie(5, 90, { validee_a: '2026-12-27T23:30:00.000Z' }))).toBe(fait + ' Bravo.');   // la série passe minuit (0 h 30 à Paris) : c'est aujourd'hui
    expect(vue(LE(27), {}, serie(5, 90, { validee_a: null }))).toBe(fait);
  });
});

describe('nulle part ailleurs', () => {
  test('sans l’option (le partage, « Juste un carnet ») : la forme d’avant, sans le champ', () => {
    const r = recap(AVANT, seance('2026-12-27', [['tractions', [serie(2)]]]), {}, null);
    expect(JSON.stringify(r)).not.toMatch(/bravo/i);
    expect(r.records.length).toBe(1);
  });
  test('un record ordinaire se dit en fait', () => {
    expect(JSON.stringify(recap(COUCHE, seance('2026-12-27', [['couche', [serie(6, 90)]]])))).not.toMatch(/bravo/i);
  });
  test('le mot ne s’écrit qu’une fois dans l’app, et trois appels le demandent (le récap deux fois, la page de l’exercice)', () => {
    const sansCommentaires = (t) => t.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    const code = fs.readdirSync(JS).filter((f) => /\.js$/.test(f)).map((f) => [f, sansCommentaires(fs.readFileSync(path.join(JS, f), 'utf8'))]);
    expect(code.filter(([, t]) => /\bBravo\b/.test(t)).map(([f, t]) => [f, t.match(/\bBravo\b/g).length])).toEqual([['modele.js', 1]]);
    expect(code.filter(([, t]) => /\b(?:Modele|M)\.bravo\(/.test(t)).map(([f, t]) => [f, t.match(/\b(?:Modele|M)\.bravo\(/g).length])).toEqual([['faits.js', 2], ['objectif.js', 1]]);
  });
});
