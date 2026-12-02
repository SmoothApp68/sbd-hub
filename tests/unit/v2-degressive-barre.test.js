/** @jest-environment node */
//
// 02/12/2026 (I292, déc. 102 et 123, MOTEUR §9.15.3 delta, GRILLES-MODULABLES Q1 et CONTRADICTEUR-GRILLES) — LA DÉGRESSIVE À LA BARRE.
//   Barre (`plancherDeBarre(cleDePlancherDe(…)) !== null`, le roumain compris) : le coach ne remplit pas la ligne, une seule phrase, deux gestes, aucune annonce.
//   « Me pousser » : remplie, « 1 en réserve » (« 2 en réserve » au soulevé). Personne protégée, « Me ménager » ou zone à ménager : « 2 en réserve » (hors barre) et aucune dégressive proposée.
//   Ailleurs : « jusqu'au bout ».

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
const Profil = require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/semaine.js');
require('../../v2/js/generateur.js');

const NB = '\u00a0';
const DEBUT = '2026-12-02T10:00:00+00:00';
const PHRASE = 'Pas de dégressive à la barre : fais-la à la presse, ou fais-en une série normale.';
const CATALOGUE = {
  squat_barre: { equipement: 'barre', mesure: 'charge_reps', mouvement: 'squat', muscles_primaires: ['quadriceps'] },
  souleve_de_terre_barre: { equipement: 'barre', mesure: 'charge_reps', mouvement: 'souleve', muscles_primaires: ['dos'] },
  souleve_de_terre_roumain: { equipement: 'barre', mesure: 'charge_reps', mouvement: 'jambes_tendues', muscles_primaires: ['ischios'] },
  curl_halteres: { equipement: 'halteres', mesure: 'charge_reps', mouvement: 'curl', muscles_primaires: ['biceps'] }
};

function seanceDe(slug, nDeg) {
  let k = 0;
  const id = () => 's' + (++k);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, slug, id, { series: 1 });
  for (let i = 0; i < nDeg; i++) {
    se = S.ajouterSerie(se, 0, id);
    const j = se.exercices[0].series.findIndex((x) => x.id === 's' + k);
    se = S.changerType(se, 0, j, 'degressive');
  }
  return se;
}
const valider = (se, j, charge, reps) => S.valider(S.modifierSerie(se, 0, j, { charge_kg: charge, reps: reps }), 0, j, new Date(DEBUT));
function planDe(slug, charge, reps, extra, nDeg) {
  let se = seanceDe(slug, nDeg || 1);
  se = valider(se, 0, charge, reps);
  const e = Object.assign({ seance: { id: 'S1', debut: DEBUT, edition: false, exercices: se.exercices },
    consignes: { [slug]: null }, catalogue: CATALOGUE, reglage: 'normal', paris: [], suites: {} }, extra);
  const p = T.planDeSeance(e);
  return { e, p, x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
}

describe('I292 — la barre, par défaut : une ligne vide, une phrase, deux gestes, aucune annonce', () => {
  test('squat 100 × 8, réglage normal : rien de rempli', () => {
    const { x, erreurs } = planDe('squat_barre', 100, 8);
    expect(x.degressive.charge).toBeNull();
    expect(x.degressive.phrase).toBe(PHRASE);
    expect(x.degressive.gestes).toEqual(['serie_normale', 'retirer']);
    expect(x.degressive.annonce).toBeUndefined();   // T2 : jamais « puis baisse la charge et continue » sous une ligne vide
    expect(x.lignes[1].fantome).toEqual({ charge: null, reps: null, source: 'degressive' });
    expect(erreurs).toEqual([]);
  });

  test('le roumain (déc. 93, hors `estBarreLourde`) est une barre aussi', () => {
    const { x, erreurs } = planDe('souleve_de_terre_roumain', 80, 8);
    expect(x.degressive.charge).toBeNull();
    expect(x.degressive.phrase).toBe(PHRASE);
    expect(erreurs).toEqual([]);
  });

  test('au squat, la 2e baisse dit la MÊME phrase, jamais « À la barre lourde, une seule baisse. »', () => {
    const { x, erreurs } = planDe('squat_barre', 100, 8, {}, 2);
    expect(x.degressivesPlus).toHaveLength(1);
    expect(x.degressivesPlus[0].charge).toBeNull();
    expect(x.degressivesPlus[0].phrase).toBe(PHRASE);
    expect(erreurs).toEqual([]);
  });

  test('« Me ménager » et une personne protégée (70 ans) à la barre : toujours vide', () => {
    expect(planDe('squat_barre', 100, 8, { reglage: 'prudent' }).x.degressive.charge).toBeNull();
    const r = planDe('squat_barre', 100, 8, { reglage: 'franc', plus65: true });
    expect(r.x.degressive.charge).toBeNull();
    expect(r.erreurs).toEqual([]);
  });
});

describe('I292 — « Me pousser » : la barre est remplie, avec sa réserve', () => {
  test('squat en « Me pousser » : rempli, « 1 en réserve », annonce avec la réserve', () => {
    const { x, erreurs } = planDe('squat_barre', 100, 8, { reglage: 'franc' });
    expect(x.degressive.charge).toBe(80);   // 100 kg : 10 kg de chaque côté (−20 %), dans la fenêtre de −15 à −30 %
    expect(x.degressive.phrase).toContain('1 en réserve');
    expect(x.degressive.phrase).not.toMatch(/échec|jusqu.au bout/);
    expect(x.degressive.reserve).toBe(1);
    expect(x.degressive.annonce).toMatch(/^Dernière série : 8 reps, puis baisse à .*, 1 en réserve\.$/);
    expect(erreurs).toEqual([]);
  });

  test('soulevé en « Me pousser » : « 2 en réserve » (le plancher du soulevé)', () => {
    const { x, erreurs } = planDe('souleve_de_terre_barre', 140, 5, { reglage: 'franc' });
    expect(x.degressive.charge).not.toBeNull();
    expect(x.degressive.phrase).toContain('2 en réserve');
    expect(erreurs).toEqual([]);
  });

  test('le roumain en « Me pousser » : « 1 en réserve » (plancher 1, déc. 93)', () => {
    const { x } = planDe('souleve_de_terre_roumain', 80, 8, { reglage: 'franc' });
    expect(x.degressive.phrase).toContain('1 en réserve');
  });
});

describe('I292 — hors barre', () => {
  test('curl haltères, réglage normal : « jusqu\'au bout », sans réserve', () => {
    const { x, erreurs } = planDe('curl_halteres', 14, 10, {});
    expect(x.degressive.phrase).toBe('Dégressive : 10' + NB + 'kg, sans repos, jusqu\'au bout. Vise 4 à 6.');
    expect(x.degressive.reserve).toBeUndefined();
    expect(x.degressive.annonce).toBe('Dernière série : 10 reps, puis baisse à 10' + NB + 'kg et continue.');
    expect(erreurs).toEqual([]);
  });

  test('curl haltères à 70 ans : « 2 en réserve »', () => {
    const { x, erreurs } = planDe('curl_halteres', 14, 10, { plus65: true });
    expect(x.degressive.phrase).toBe('Dégressive : 10' + NB + 'kg, sans repos, 2 en réserve. Vise 4 à 6.');
    expect(x.degressive.annonce).toBe('Dernière série : 10 reps, puis baisse à 10' + NB + 'kg, 2 en réserve.');
    expect(erreurs).toEqual([]);
  });

  test('« Me ménager » et une zone à ménager : « 2 en réserve »', () => {
    expect(planDe('curl_halteres', 14, 10, { reglage: 'prudent' }).x.degressive.phrase).toContain('2 en réserve');
    const z = planDe('curl_halteres', 14, 10, { zonesMenagees: { curl_halteres: { choisie: true } } });
    expect(z.x.degressive.phrase).toContain('2 en réserve');
    expect(z.erreurs).toEqual([]);
  });

  test('« Me pousser » ne rouvre rien : une personne protégée garde « 2 en réserve »', () => {
    expect(planDe('curl_halteres', 14, 10, { reglage: 'franc', plus65: true }).x.degressive.phrase).toContain('2 en réserve');
  });
});

describe('I292 — la dégressive PROPOSÉE ne vient plus pour une personne protégée ni une zone à ménager', () => {
  const base = { polyarticulaire: false, zone: 'volume', phase: 'prise' };
  test('degressivePossible', () => {
    expect(M.degressivePossible(base)).toBe(true);
    expect(M.degressivePossible(Object.assign({ protegee: true }, base))).toBe(false);
    expect(M.degressivePossible(Object.assign({ zoneMenagee: true }, base))).toBe(false);
  });
});

describe('I292 — le « Pourquoi » cite ce que la source a mesuré', () => {
  test('Sødal 2023 : des 19-27 ans, à l\'échec, sur machine ; jamais « jusqu\'à l\'échec »', () => {
    // le texte est lu par les deux cartes (escalier, plafond) : voir v2-degressive-proposee et v2-plafond-propose
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    expect(src).toMatch(/Sødal et al\. 2023, des 19-27 ans, à l\\'échec, sur machine/);
    expect(src).not.toMatch(/jusqu\\'à l\\'échec/);
  });
});

describe('I292 — T2 et I144 amendé : une charge nulle n\'annonce rien', () => {
  test('DISCRIMINANT — un plan qui annoncerait « puis baisse la charge et continue » sous une ligne vide est refusé', () => {
    const { e, p } = planDe('squat_barre', 100, 8);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    p.exercices[0].degressive.annonce = 'Dernière série : 8 reps, puis baisse la charge et continue.';
    expect(T.verifierPlan(p, e).erreurs.some((t) => /^I144/.test(t))).toBe(true);
  });

  test('DISCRIMINANT — I292 refuse une dégressive remplie à la barre en réglage normal, et « jusqu\'à l\'échec »', () => {
    const { e, p } = planDe('squat_barre', 100, 8);
    const d = p.exercices[0].degressive;
    d.charge = 77.5;
    expect(T.verifierPlan(p, e).erreurs.some((t) => /^I292/.test(t))).toBe(true);
    const c = planDe('curl_halteres', 14, 10, {});
    c.p.exercices[0].degressive.phrase = 'Dégressive : 10 kg, sans repos, jusqu\'à l\'échec. Vise 4 à 6.';
    expect(T.verifierPlan(c.p, c.e).erreurs.some((t) => /^I292/.test(t))).toBe(true);
  });
});
