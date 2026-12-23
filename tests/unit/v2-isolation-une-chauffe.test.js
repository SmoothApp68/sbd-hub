/** @jest-environment node */
//
// 23/12/2026 (MOTEUR §9.41, règle 4 retirée ; I323 étendu) — une isolation suit la montée de tout le monde, en tête de séance comme ailleurs, et hors barre
// elle n'a qu'UNE chauffe à toutes les reps. Avant : en tête, le coach annonçait « 20 kg × 15 » et la ligne posée se remplissait à 27,5 kg × 15.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/semaine.js');
require('../../v2/js/generateur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/parcours.js');
require('../../v2/js/faits.js');

const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const P = M.propositionDeChauffes;
const ext = (extra) => Object.assign({ equipement: 'machine', reference: 40, cran: 2.5, reps: 12, isolation: true, premier: true, premierExercice: true }, extra || {});

describe('la règle : la place dans la séance ne change pas la chauffe', () => {
  test('DISCRIMINANT — leg extension 40 × 12 en tête : 27,5 × 3 (avant : 20 × 15)', () => {
    expect(P(ext()).lignes).toEqual([[27.5, 3]]);
  });
  test('DISCRIMINANT — en tête ou plus tard, proposée ou demandée : la même, à tout matériel, toute charge, toutes reps', () => {
    ['machine', 'machine_smith', 'poulie', 'haltere', 'haltere_seul', 'barre'].forEach((equipement) => {
      [5, 8, 12, 20, 30, 60, 100, 150].forEach((reference) => {
        [3, 5, 6, 8, 9, 12, 15, 30, null].forEach((reps) => {
          [{}, { demande: true }, { duCoach: true }, { forme: true }].forEach((x) => {
            const e = ext(Object.assign({ equipement, reference, reps, cran: 2 }, x));
            expect(P(e).lignes).toEqual(P(Object.assign({}, e, { premierExercice: false })).lignes);
          });
        });
      });
    });
  });
  test('DISCRIMINANT — hors barre, une seule à toutes les reps (8 reps à 120 kg : trois sans la règle), à 70 % au plus', () => {
    ['machine', 'machine_smith', 'poulie', 'haltere', 'haltere_seul'].forEach((equipement) => {
      [8, 14, 20, 40, 80, 120].forEach((reference) => {
        [3, 5, 6, 8, 9, 12, null].forEach((reps) => {
          const l = P(ext({ equipement, reference, reps, cran: 2 })).lignes;
          expect(l.length).toBe(1);
          expect(l[0][0]).toBeGreaterThan(0);
          expect(l[0][0]).toBeLessThanOrEqual(0.70 * reference + 1e-9);
        });
      });
    });
  });
  test('un gros mouvement à 8 reps garde sa montée ; un curl à la barre garde la barre vide', () => {
    expect(P(ext({ isolation: false, reference: 120, reps: 8 })).lignes.length).toBeGreaterThan(1);
    expect(P(ext({ equipement: 'barre', reference: 30, reps: 10, cran: null })).lignes).toEqual([[20, 10]]);
  });
  test('« J’ai peu de temps » : rien, sauf demandée', () => {
    expect(P(ext({ peuDeTemps: true })).mode).toBe('rien');
    expect(P(ext({ peuDeTemps: true, demande: true })).lignes).toEqual([[27.5, 3]]);
  });
  test('le Pourquoi d’une isolation : une seule chauffe, sa vraie part, « + Chauffe » ; plus de « série légère de 15 »', () => {
    const t = sp(M.pourquoiDesChauffes(P(ext({ duCoach: true }))));
    expect(t).toBe('Dans le programme que je t’ai construit, je choisis tes chauffes. Tes séries visent 12 reps : une seule chauffe, à 27,5 kg, 69 % de 40 kg. ' +
      '« + Chauffe » en ajoute une. Ces pourcentages sont un repère de coach, pas une règle prouvée.');
  });
});

describe('au plan', () => {
  const EXT = { nom: 'Extension des jambes', equipement: 'machine', mesure: 'charge_reps', cran: 2.5, muscles_primaires: ['quadriceps'], muscles_secondaires: [], muscles_stabilisateurs: [] };
  let n = 0;
  const id = () => 'i' + (++n);
  const jouer = (se, vise) => {
    const k = { etat: 'progression', zone: 'hypertrophie', palier: 40, niveau: vise || 12, n: 3, ligne: { charge: 40, vise: vise || 12 }, haut: null, fondement: {} };
    const e = { seance: { id: 'S1', debut: '2026-10-20T10:00:00+00:00', edition: false, exercices: se.exercices, gestes: se.gestes || [] },
      consignes: { ext: { consigne: k, libelles: M.libellesConsigne(k), pas: 2.5 } }, catalogue: { ext: EXT }, reglage: null, paris: [], suites: {}, chauffesDuCoach: { ext: true } };
    const p = T.planDeSeance(e);
    return { e, p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  };
  const neuve = () => S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'ext', id, { series: 3 });
  const lignes = (x) => x.lignes.filter((l) => l.type === 'echauffement').map((l) => [l.fantome ? l.fantome.charge : null, l.prerempli ? l.prerempli.reps : null]);
  const poser = () => S.noterGeste(S.insererChauffes(neuve(), 0, jouer(neuve()).x.proposition.lignes, id), { geste: 'chauffes_ajoutees', slug: 'ext' });

  test('DISCRIMINANT — la chauffe posée est celle qu’on a vue (avant : 20 × 15 annoncé, 27,5 × 15 posé)', () => {
    const vue = jouer(neuve()).x.proposition.lignes;
    const r = jouer(poser());
    expect(lignes(r.x)).toEqual(vue);
    expect(r.erreurs).toEqual([]);
  });
  test('commencer plus léger : 15 kg tapés et validés sur la première ligne, puis « + Chauffe » repart de là', () => {
    let se = poser();
    const i = se.exercices[0].series.findIndex((s) => s.type_serie === 'echauffement');
    se = S.modifierSerie(se, 0, i, { charge_kg: 15, reps: 12 });
    se = S.valider(se, 0, i, '2026-10-20T10:05:00+00:00');
    se = S.noterGeste(S.insererChauffes(se, 0, [[null, null]], () => 'plus'), { geste: 'chauffe_plus', slug: 'ext', serie: 'plus' });
    const r = jouer(se);
    const plus = r.x.lignes.filter((l) => l.type === 'echauffement' && !l.validee);
    expect(plus.map((l) => l.fantome && l.fantome.charge)).toEqual([27.5]);
    expect(r.erreurs).toEqual([]);
  });
  test('I323 — deux chauffes proposées sur une isolation à 8 reps : une erreur', () => {
    const r = jouer(neuve(), 8);
    expect(r.erreurs).toEqual([]);
    r.p.exercices[0].proposition.lignes = [[20, 6], [27.5, 3]];
    expect(T.verifierPlan(r.p, r.e).erreurs.join('\n')).toMatch(/^I323 — .*compte 2 chauffes hors barre à 8 reps \(une isolation\)/m);
  });
});

describe('une seule chauffe se dit au singulier', () => {
  test('DISCRIMINANT — « Chauffe calée sur 200 kg : 140 kg × 3. » ; deux : « Chauffes calées sur … »', () => {
    const presse = { equipement: 'machine', reference: 200, cran: 5, reps: 10, coach: true };
    expect(sp(M.chauffesDe(Object.assign({ routine: [3] }, presse)).phrase)).toBe('Chauffe calée sur 200 kg : 140 kg × 3.');
    expect(sp(M.chauffesDe(Object.assign({}, presse, { reps: 8, routine: [6, 2] })).phrase)).toMatch(/^Chauffes calées sur 200 kg : /);
  });
  test('DISCRIMINANT — « Chauffe posée sur … » pour une, « Montée posée sur … » pour plusieurs ; sans charge connue aussi', () => {
    const ref = { charge: 200, source: 'saisie' };
    expect(sp(M.phraseDesChauffesPosees('posee', ref, 1))).toBe('Chauffe posée sur ta 1re série : 200 kg.');
    expect(sp(M.phraseDesChauffesPosees('posee', { charge: 90, source: 'plan' }, 1))).toBe('Chauffe posée sur ta charge de travail : 90 kg.');
    expect(sp(M.phraseDesChauffesPosees('posee', ref, 2))).toBe('Montée posée sur ta 1re série : 200 kg.');
    expect(M.phraseDesChauffesPosees('posee', null, 1)).toBe('Chauffe posée.');
    expect(M.phraseDesChauffesPosees('posee', null, 3)).toBe('Montée posée.');
  });
});

describe('les abdos : ce que les mesures contredisent n’est plus dit', () => {
  test('la reco ne dit plus que le squat et le soulevé les sollicitent déjà, ni l’inverse', () => {
    const source = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    const bloc = source.slice(source.indexOf("'reco.isolations.abdos'"), source.indexOf("'reco.isolations.avant_bras'"));
    expect(bloc).toMatch(/un travail direct des abdominaux est facultatif\. Le plafond/);
    expect(bloc).not.toMatch(/squat|soulevé/);
  });
});
