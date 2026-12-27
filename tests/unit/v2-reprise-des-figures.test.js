/**
 * @jest-environment jsdom
 */
//
// 23/12/2026 (second lot de la reprise, specs/deltas/2026-12-23-reprise-des-figures.md) — LA REPRISE D'UNE FIGURE après une coupure de plus de quatre semaines.
// La carte de l'accueil pose le choix (« Garder ma figure » ou la marche d'en dessous, de même poids, sans « Conseillé » ; au-delà de douze semaines la marche d'en
// dessous est proposée) ; la séance de reprise n'a pas de « fais mieux que la dernière fois », ne sert ni de « dernière fois » ni à la carte de la marche suivante,
// et ne change jamais la routine. La personne reprend sa figure d'elle-même quand elle veut.
//
// A  la table et l'état (`Moteur.repriseDeLaFigure`) ;            B  les mots de la carte ;
// C  la réponse dans le profil ;                                  D  les deux séances de reprise dans le plan, et I53 à I55 ;
// E  le geste de la séance, « Reprendre ma figure », la fin ;     F  les faits ;
// G  l'accueil et la création de la séance, sur le vrai code de l'app.

process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
const Mo = require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/reco.js');
require('../../v2/js/rendu.js');
const Faits = require('../../v2/js/faits.js');
const Rendu = window.THRendu;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();

// Un extrait du catalogue : le front lever (figures de force), le L-sit au bas de son échelle, un écart (souplesse), une barre.
const fiche = (slug, nom, echelle, rang, seuil, extra) => Object.assign({
  slug, nom, mesure: 'temps', charge: 'aucune', nature: 'habilete', habilete: true, actif: true, echelle, echelle_rang: rang, echelle_seuil_s: seuil }, extra || {});
const INDEX = {};
[fiche('fl_groupe', 'Front Lever Groupé', 'front_lever', 1, 20),
  fiche('fl_avance', 'Front Lever Groupé Avancé', 'front_lever', 2, 12),
  fiche('fl_jambe', 'Front Lever Une Jambe', 'front_lever', 3, 10),
  fiche('l_sit_groupe', 'L-Sit Groupé', 'l_sit', 1, 30),
  fiche('ecart_a', 'Écart Facial Assis', 'ecart_facial', 1, null, { nature: 'mobilite', habilete: false }),
  fiche('ecart_b', 'Écart Facial', 'ecart_facial', 2, null, { nature: 'mobilite', habilete: false }),
  { slug: 'squat', nom: 'Squat (Barre)', mesure: 'charge_reps', charge: 'externe', nature: 'force', actif: true }
].forEach((x) => { INDEX[x.slug] = x; });
const DESSOUS = { slug: 'fl_avance', nom: 'Front Lever Groupé Avancé', seuil: 12 };

describe('A — la table et l’état de la reprise d’une figure', () => {
  test('la table des doses dit ce que la carte propose : le choix de 4 à 12 semaines, la marche d’en dessous au-delà', () => {
    expect(M.DOSES_DE_REPRISE.map((d) => [d.apres, d.figure])).toEqual([[28, 'choix'], [42, 'choix'], [84, 'dessous'], [365, 'dessous']]);
    const c = (jours) => M.coupureDuRetour([new Date(Date.parse('2026-12-20T17:00:00Z') - jours * 864e5).toISOString()], midi('2026-12-20'));
    expect(c(28)).toBeNull();
    expect(c(29).figure).toBe('choix');
    expect(c(84).figure).toBe('choix');
    expect(c(85).figure).toBe('dessous');
    expect(c(400).figure).toBe('dessous');
  });

  const etat = (o) => M.repriseDeLaFigure(Object.assign({ dernier: 10, revenue: false, places: [], dessous: DESSOUS }, o));
  const rep = (r) => ({ r, le: '2026-12-20' });
  test('sans réponse, sur « Non », jamais faite, ou déjà revenue : un jour ordinaire', () => {
    expect(etat({ reponse: null })).toBeNull();
    expect(etat({ reponse: rep('non') })).toBeNull();
    expect(etat({ reponse: rep('garder'), dernier: null })).toBeNull();
    expect(etat({ reponse: rep('garder'), revenue: true })).toBeNull();
    expect(etat({ reponse: rep('dessous_tenu'), revenue: true })).toBeNull();
    expect(etat({ reponse: { r: 'autre', le: '2026-12-20' } })).toBeNull();
  });
  test('« Garder ma figure » : la figure, sans max ; au bas de l’échelle il ne reste que cela', () => {
    expect(etat({ reponse: rep('garder') })).toEqual({ mode: 'garder' });
    expect(etat({ reponse: rep('dessous'), dessous: null })).toEqual({ mode: 'garder' });
    expect(etat({ reponse: rep('dessous_tenu'), dessous: null })).toEqual({ mode: 'garder' });
  });
  test('la marche d’en dessous « pour une séance » : une seule, puis la figure revient sans max', () => {
    expect(etat({ reponse: rep('dessous') })).toEqual({ mode: 'dessous', slug: 'fl_avance', nom: 'Front Lever Groupé Avancé', seuil: 12, encore: false });
    expect(etat({ reponse: rep('dessous'), places: [6] })).toEqual({ mode: 'garder' });
    expect(etat({ reponse: rep('dessous'), places: [14] })).toEqual({ mode: 'garder' });
  });
  test('DISCRIMINANT — au-delà de douze semaines : la marche d’en dessous jusqu’à tenir son seuil, trois séances au plus', () => {
    const r = rep('dessous_tenu');
    expect(etat({ reponse: r })).toMatchObject({ mode: 'dessous', encore: false });
    // Seuil tenu (12 s) : la figure revient la fois d'après, sans max.
    expect(etat({ reponse: r, places: [12] })).toEqual({ mode: 'garder' });
    // Pas tenu : encore la marche d'en dessous.
    expect(etat({ reponse: r, places: [8] })).toMatchObject({ mode: 'dessous', encore: true });
    expect(etat({ reponse: r, places: [8, 9] })).toMatchObject({ mode: 'dessous', encore: true });
    expect(etat({ reponse: r, places: [8, 12] })).toEqual({ mode: 'garder' });
    // Trois séances sans le tenir : la figure revient, et la première tenue juge (un jour ordinaire).
    expect(M.FIGURE_SEANCES_DE_LA_MARCHE).toBe(3);
    expect(etat({ reponse: r, places: [8, 9, 9] })).toBeNull();
    // Une marche sans seuil au catalogue : une séance suffit.
    expect(etat({ reponse: r, places: [8], dessous: Object.assign({}, DESSOUS, { seuil: null }) })).toEqual({ mode: 'garder' });
  });
});

describe('B — les mots de la carte (`Moteur.invitationDeFigures`)', () => {
  const FL = { nom: 'Front Lever Une Jambe', dernier: 10, dessous: { nom: 'Front Lever Groupé Avancé', seuil: 12 } };
  const LS = { nom: 'L-Sit Groupé', dernier: 20, dessous: null };
  const inv = (figure, figures, reglage) => M.invitationDeFigures({ figure }, figures, reglage || 'normal');
  test('de 4 à 12 semaines : deux façons, sans reco ; la durée dite est celle du calcul (la part du réglage)', () => {
    const i = inv('choix', [FL]);
    expect(i.tete).toBe('On repart en douceur ?');
    expect(i.fait).toBe('Front Lever Une Jambe : tu gardes ta figure avec des tenues de 6 s, sans chercher ton max, ou tu reprends par la marche d’en dessous pour une séance : Front Lever Groupé Avancé. Ton niveau ne change pas.');
    expect(i.choix.map((c) => [c.r, c.libelle])).toEqual([['garder', 'Garder ma figure'], ['dessous', 'Front Lever Groupé Avancé']]);
    expect(i.non).toBe('Non, comme d’habitude');
    expect(i.note).toBe('Les deux façons se pratiquent. Aucun coach lu ne dit laquelle est la meilleure : à toi de choisir.');
    expect(inv('choix', [FL], 'franc').fait).toMatch(/des tenues de 7 s/);
    expect(inv('choix', [FL], 'prudent').fait).toMatch(/des tenues de 5 s/);
    expect(M.dureeVisee(10, 'normal')).toBe(6);
  });
  test('au-delà de douze semaines : la marche d’en dessous proposée, « Oui », et ce qui la fait revenir', () => {
    const i = inv('dessous', [FL]);
    expect(i.fait).toBe('Front Lever Une Jambe : je te propose la marche d’en dessous à la place, pour ta première séance : Front Lever Groupé Avancé. Si tu la tiens 12 s, je te repropose ta figure la fois d’après. Ton niveau ne change pas.');
    expect(i.choix.map((c) => [c.r, c.libelle])).toEqual([['dessous_tenu', 'Oui']]);
    expect(i.note).toBe('Un repère de gymnastique et de pratiquants. Aucune étude ne dit comment reprendre une figure : à toi de choisir.');
  });
  test('au bas de l’échelle : il ne reste que « garder », une proposition', () => {
    ['choix', 'dessous'].forEach((f) => {
      const i = inv(f, [LS]);
      expect(i.fait).toBe('L-Sit Groupé : je te propose des tenues de 12 s pour ta première séance, sans chercher ton max. Ton niveau ne change pas.');
      expect(i.choix.map((c) => [c.r, c.libelle])).toEqual([['garder', 'Oui']]);
    });
  });
  test('plusieurs figures : UNE carte, une réponse pour toutes, les libellés au pluriel', () => {
    const i = inv('choix', [FL, LS]);
    expect(i.fait).toBe('Front Lever Une Jambe : tu gardes ta figure avec des tenues de 6 s, sans chercher ton max, ou tu reprends par la marche d’en dessous pour une séance : Front Lever Groupé Avancé. ' +
      'L-Sit Groupé : tu gardes ta figure avec des tenues de 12 s, sans chercher ton max. Ton niveau ne change pas.');
    expect(i.choix.map((c) => c.libelle)).toEqual(['Garder mes figures', 'Les marches d’en dessous']);
    expect(inv('dessous', [FL, LS]).choix.map((c) => c.r)).toEqual(['dessous_tenu']);
  });
  test('jamais la durée ni l’existence de l’absence, aucun pourcentage, aucun « Conseillé », aucun article devant un nom d’exercice', () => {
    [inv('choix', [FL]), inv('dessous', [FL]), inv('choix', [FL, LS]), inv('dessous', [LS])].forEach((i) => {
      const tout = [i.tete, i.fait, i.note].concat(i.choix.map((c) => c.libelle + ' ' + c.note)).join(' ');
      expect(tout).not.toMatch(/absen|coupure|pause|longtemps|semaines?|mois|\bans?\b|%|Conseill/i);
      expect(tout).not.toMatch(/\b(le|du|au) (Front|L-Sit)/);
    });
  });
  test('rien à dire : aucune figure tenue, ou une coupure sans proposition', () => {
    expect(inv('choix', [])).toBeNull();
    expect(inv('choix', [{ nom: 'Front Lever', dernier: null, dessous: null }])).toBeNull();
    expect(M.invitationDeFigures({ remontee: 'marche' }, [FL], 'normal')).toBeNull();
    expect(M.invitationDeFigures(null, [FL], 'normal')).toBeNull();
  });
});

describe('C — la réponse dans le profil', () => {
  const coupure = { avant: '2026-11-01' };
  const p = (cartes, extra) => Object.assign({ cartes_semaine: cartes }, extra || {});
  test('après la carte des charges répondue « Oui » ; jamais après « Non » ; directement sans charge au programme', () => {
    expect(Profil.figuresAProposer(p({}), coupure, true)).toBe(false);
    expect(Profil.figuresAProposer(p({ reprise_douce: { r: 'oui', le: '2026-12-20' } }), coupure, true)).toBe(true);
    expect(Profil.figuresAProposer(p({ reprise_douce: { r: 'non', le: '2026-12-20' } }), coupure, true)).toBe(false);
    expect(Profil.figuresAProposer(p({}), coupure, false)).toBe(true);
    // Un « Oui » d'une coupure d'avant ne vaut pas pour celle-ci.
    expect(Profil.figuresAProposer(p({ reprise_douce: { r: 'oui', le: '2026-10-01' } }), coupure, true)).toBe(false);
  });
  test('une réponse vaut pour sa coupure : elle ne se redemande pas, une autre coupure la repose', () => {
    const rep = { reprise_figures: { r: 'garder', le: '2026-12-20', figures: ['fl_jambe'] } };
    expect(Profil.figuresAProposer(p(rep), coupure, false)).toBe(false);
    expect(Profil.figuresAProposer(p(rep), { avant: '2027-03-01' }, false)).toBe(true);
    expect(Profil.figuresAProposer(p({ reprise_figures: { r: 'non', le: '2026-12-20', figures: ['fl_jambe'] } }), coupure, false)).toBe(false);
  });
  test('jamais en « Juste un carnet »', () => {
    expect(M.coachSeTait('entretien')).toBe(true);
    expect(Profil.figuresAProposer(p({}, { intention: 'entretien' }), coupure, false)).toBe(false);
    expect(Profil.figuresAProposer(p({}, { intention: 'progresser' }), coupure, false)).toBe(true);
  });
  test('la réponse ne vaut que pour les figures que la carte nommait ; une réponse mal formée ne vaut rien', () => {
    const prof = p({ reprise_figures: { r: 'dessous', le: '2026-12-20', figures: ['fl_jambe'] } });
    expect(Profil.reponsePourLaFigure(prof, 'fl_jambe')).toEqual({ r: 'dessous', le: '2026-12-20' });
    expect(Profil.reponsePourLaFigure(prof, 'l_sit_groupe')).toBeNull();
    expect(Profil.reponseDesFigures(p({ reprise_figures: { r: 'peut-être', le: '2026-12-20', figures: ['fl_jambe'] } }))).toBeNull();
    expect(Profil.reponseDesFigures(p({ reprise_figures: { r: 'garder', le: 'hier' } }))).toBeNull();
    expect(Profil.reponseDesFigures(p({ reprise_figures: { r: 'garder', le: '2026-12-20' } }))).toEqual({ r: 'garder', le: '2026-12-20', figures: [] });
  });
});

// ── Le plan ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
function figPlan(opts) {
  const o = Object.assign({ slug: 'fl_jambe', reglage: 'normal', tenues: [8, 10], faites: [null, null, null], dessous: 'Front Lever Groupé Avancé', seuil: 10,
    gestes: [], reprise: undefined, aLaPlaceDe: undefined, echelles: {}, tordre: null }, opts || {});
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, o.slug, id, { series: o.faites.length });
  o.faites.forEach((d, i) => {
    if (d !== null) se.exercices[0].series[i] = Object.assign({}, se.exercices[0].series[i], { duree_s: d, validee_a: '2026-12-21T10:0' + i + ':00Z' });
  });
  const fig = { tenues: o.tenues, dessous: o.dessous, seuil: o.seuil };
  if (o.reprise !== undefined) fig.reprise = o.reprise;
  if (o.aLaPlaceDe !== undefined) fig.aLaPlaceDe = o.aLaPlaceDe;
  const e = {
    seance: { id: 'S1', debut: '2026-12-21T10:00:00Z', edition: false, exercices: se.exercices, gestes: o.gestes },
    consignes: {}, reglage: o.reglage, paris: [], suites: {},
    catalogue: { [o.slug]: { equipement: 'poids_du_corps', mesure: 'temps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [], muscles_stabilisateurs: [], nom: INDEX[o.slug].nom } },
    intention: 'progresser', modes: {}, lestReponse: null, echelles: o.echelles, figures: { [o.slug]: fig }, marcheReponses: {}
  };
  const plan = T.planDeSeance(e);
  if (o.tordre) o.tordre(plan.exercices[0], plan);
  return { e, plan, x: plan.exercices[0], erreurs: T.verifierPlan(plan, e).erreurs };
}
const vises = (x) => x.lignes.map((l) => (l.vise === undefined ? undefined : l.vise));
const fant = (x) => x.lignes.map((l) => (l.prerempli ? l.prerempli.duree_s : undefined));
const etiq = (x) => x.lignes.map((l) => l.etiquette || null);
const GARDEE = [{ geste: 'reprise_figure', slug: 'fl_jambe' }];
const A_LA_PLACE = { slug: 'fl_avance', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], tenues: [], dessous: 'Front Lever Groupé', seuil: 12,
  aLaPlaceDe: { slug: 'fl_jambe', nom: 'Front Lever Une Jambe', encore: false } };

describe('D — la figure gardée : aucune tenue max ce jour-là', () => {
  test('DISCRIMINANT — toutes les lignes sont des tenues à la part du max de la DERNIÈRE fois, une seule phrase', () => {
    const { x, erreurs } = figPlan({ gestes: GARDEE });
    expect(x.lignes.map((l) => l.tenue)).toEqual(['tenue', 'tenue', 'tenue']);
    expect(vises(x)).toEqual([6, 6, 6]);
    expect(fant(x)).toEqual([6, 6, 6]);
    expect(etiq(x)).toEqual([null, null, null]);
    expect(x.lignes[0].phraseAvant).toBe('Reprise : pas de max aujourd\'hui. Tes tenues : 6 s, d\'après ton dernier max, 10 s.');
    expect(x.lignes.map((l) => l.phraseApres || null)).toEqual([null, null, null]);
    expect(x.figure).toMatchObject({ dernier: 10, max: null, vise: 6, part: 60, reprise: { mode: 'garder' } });
    expect(erreurs).toEqual([]);
    // Le témoin, sans le geste : un jour ordinaire, la tenue max d'abord.
    const t = figPlan({});
    expect(t.x.lignes.map((l) => l.tenue)).toEqual(['max', 'tenue', 'tenue']);
    expect(t.x.figure.reprise).toBeNull();
    expect(t.erreurs).toEqual([]);
  });
  test('une tenue faite plus longue ne devient pas un max : la cible ne bouge pas', () => {
    const { x, erreurs } = figPlan({ gestes: GARDEE, faites: [9, null, null] });
    expect(vises(x)).toEqual([6, 6, 6]);
    expect(x.figure.max).toBeNull();
    expect(x.lignes[0].phraseAvant).toMatch(/^Reprise : pas de max/);
    expect(erreurs).toEqual([]);
  });
  test('les trois réglages : 10 s la dernière fois donnent 5, 6 et 7 s', () => {
    ['prudent', 'normal', 'franc'].forEach((r, k) => {
      const { x, erreurs } = figPlan({ gestes: GARDEE, reglage: r });
      expect(vises(x)).toEqual([[5, 6, 7][k], [5, 6, 7][k], [5, 6, 7][k]]);
      expect(erreurs).toEqual([]);
    });
  });
  test('jamais tenue avant : rien à garder, un jour ordinaire (« Première fois ici »)', () => {
    const { x, erreurs } = figPlan({ gestes: GARDEE, tenues: [] });
    expect(x.lignes[0].tenue).toBe('max');
    expect(x.figure.reprise).toBeNull();
    expect(erreurs).toEqual([]);
  });
});

describe('D — la marche d’en dessous à la place de la figure', () => {
  test('DISCRIMINANT — avant la première tenue : « Jusqu’à 12 s, pas plus. », le fantôme est le seuil, et « Reprendre ma figure »', () => {
    const { x, erreurs } = figPlan(A_LA_PLACE);
    expect(x.lignes.map((l) => l.tenue)).toEqual(['max', 'tenue', 'tenue']);
    expect(etiq(x)).toEqual([null, 'après ta première tenue', null]);
    expect(fant(x)).toEqual([12, null, null]);
    expect(x.lignes[0].phraseAvant).toBe('Reprise : la marche d\'en dessous à la place de Front Lever Une Jambe, pour cette séance. Jusqu\'à 12 s, pas plus.');
    expect(x.figure.reprise).toEqual({ mode: 'place', de: 'fl_jambe', nom: 'Front Lever Une Jambe', seuil: 12, encore: false, reprendre: 'Reprendre ma figure' });
    expect(erreurs).toEqual([]);
  });
  test('la figure déjà revenue dans la séance : plus de « Reprendre ma figure » sur la marche d’en dessous, et le plan ne peut pas le prétendre', () => {
    const revenue = (tordre) => {
      const o = figPlan(Object.assign({}, A_LA_PLACE, { tenues: [], faites: [12] }));
      // La séance porte aussi la figure (reprise après une tenue) : on rejoue le plan sur cette séance.
      o.e.seance.exercices = o.e.seance.exercices.concat([{ exercise_slug: 'fl_jambe', series: [] }]);
      const plan = T.planDeSeance(o.e);
      if (tordre) tordre(plan.exercices[0]);
      return { x: plan.exercices[0], erreurs: T.verifierPlan(plan, o.e).erreurs.filter((e) => /exercice 0 /.test(e) || /fl_avance/.test(e)) };
    };
    expect(revenue().x.figure.reprise.reprendre).toBeNull();
    expect(revenue().erreurs.filter((e) => /I5[345]/.test(e))).toEqual([]);
    expect(revenue((x) => { x.figure.reprise.reprendre = 'Reprendre ma figure'; }).erreurs.some((e) => /I54 .*ne dit pas les faits/.test(e))).toBe(true);
  });
  test('après la première tenue : la mesure du jour, sans comparaison à « la dernière fois »', () => {
    const { x, erreurs } = figPlan(Object.assign({}, A_LA_PLACE, { tenues: [9], faites: [12, null, null] }));
    expect(x.lignes[0].phraseApres).toBe('12 s aujourd\'hui. Tes tenues : 7 s.');
    expect(vises(x)).toEqual([null, 7, 7]);
    expect(x.figure).toMatchObject({ max: 12, vise: 7, battu: null });
    expect(erreurs).toEqual([]);
  });
  test('le seuil pas tenu la dernière fois : « encore », la même marche', () => {
    const { x, erreurs } = figPlan(Object.assign({}, A_LA_PLACE, { aLaPlaceDe: { slug: 'fl_jambe', nom: 'Front Lever Une Jambe', encore: true } }));
    expect(x.lignes[0].phraseAvant).toBe('Reprise : encore la marche d\'en dessous à la place de Front Lever Une Jambe, pour cette séance. Jusqu\'à 12 s, pas plus.');
    expect(erreurs).toEqual([]);
  });
  test('une séance de reprise ne sert pas à la carte de la marche suivante', () => {
    const ech = { fl_avance: { marche: { type: 'marche', cible: ['fl_jambe'], proposable: true }, nomCible: 'Front Lever Une Jambe', aide: false, cibleHabilete: true, cibleFaiteLe: null, dansLaRoutine: true } };
    // Le témoin : un jour ordinaire, deux séances au seuil (12 s puis 12 s aujourd'hui) ouvrent la carte.
    const t = figPlan({ slug: 'fl_avance', tenues: [12], faites: [12, null, null], dessous: 'Front Lever Groupé', seuil: 12, echelles: ech });
    expect(t.x.carteMarche).toBeTruthy();
    const { x, erreurs } = figPlan(Object.assign({}, A_LA_PLACE, { tenues: [12], faites: [12, null, null], echelles: ech }));
    expect(x.carteMarche).toBeFalsy();
    expect(erreurs).toEqual([]);
  });
});

describe('D — la reprise à poser à la création de la séance (`Plan.figuresAReprendre`)', () => {
  const faitsDe = (r, extra) => Object.assign({ reponse: { r, le: '2026-12-20' }, revenue: false, places: [], dessous: DESSOUS }, extra || {});
  test('« Garder » : le geste seul ; la marche d’en dessous : elle prend la place ; « Non » ou rien : rien', () => {
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('garder') }).plan)).toEqual([{ iExo: 0, par: null }]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('dessous') }).plan)).toEqual([{ iExo: 0, par: 'fl_avance' }]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('dessous_tenu', { places: [8] }) }).plan)).toEqual([{ iExo: 0, par: 'fl_avance' }]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('dessous_tenu', { places: [12] }) }).plan)).toEqual([{ iExo: 0, par: null }]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('non') }).plan)).toEqual([]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('garder', { revenue: true }) }).plan)).toEqual([]);
    expect(T.figuresAReprendre(figPlan({}).plan)).toEqual([]);
    ['garder', 'dessous', 'non'].forEach((r) => expect(figPlan({ reprise: faitsDe(r) }).erreurs).toEqual([]));
  });
  test('jamais sur une séance qui porte déjà le geste, ni sur un exercice commencé', () => {
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('garder'), gestes: GARDEE }).plan)).toEqual([]);
    expect(T.figuresAReprendre(figPlan({ reprise: faitsDe('garder'), faites: [9, null, null] }).plan)).toEqual([]);
    expect(figPlan({ reprise: faitsDe('garder'), faites: [9, null, null] }).erreurs).toEqual([]);
  });
  test('tant que le geste n’est pas posé, la séance reste celle d’un jour ordinaire (le geste est la seule source)', () => {
    const { x } = figPlan({ reprise: faitsDe('garder') });
    expect(x.lignes[0].tenue).toBe('max');
    expect(x.figure.reprise).toBeNull();
  });
});

describe('D — I53 à I55 amendés, cassés exprès', () => {
  const casse = (opts, tordre) => figPlan(Object.assign({}, opts, { tordre })).erreurs;
  test('figure gardée : une tenue max, une autre cible, une autre phrase, ou la reprise effacée du plan', () => {
    expect(casse({ gestes: GARDEE }, (x) => { x.lignes[0].tenue = 'max'; }).some((e) => /I53 .*tenue max sur une figure gardée/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE }, (x) => { x.lignes[1].vise = 9; }).some((e) => /I54 .*la tenue 1 vise 9 s/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE }, (x) => { x.figure.vise = 10; }).some((e) => /I54 .*la durée visée est 10 s/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE }, (x) => { x.lignes[0].phraseAvant = 'Ton dernier max : 10 s. Essaie de faire mieux, proprement.'; }).some((e) => /I55 .*n’est pas celle des faits/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE }, (x) => { x.figure.reprise = null; }).some((e) => /I53 .*n’est pas celle du geste de la séance \(garder\)/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE }, (x) => { x.figure.max = 12; }).some((e) => /I54 .*un max du jour/.test(e))).toBe(true);
  });
  test('un jour ordinaire ne se fait pas passer pour une reprise', () => {
    expect(casse({}, (x) => { x.figure.reprise = { mode: 'garder' }; }).some((e) => /I53 .*n’est pas celle du geste de la séance \(aucune\)/.test(e))).toBe(true);
  });
  test('à la place d’une figure : le fantôme, la phrase, le nom ou une carte de marche suivante', () => {
    expect(casse(A_LA_PLACE, (x) => { x.lignes[0].prerempli.duree_s = 20; }).some((e) => /I54 .*le seuil de la marche est 12 s/.test(e))).toBe(true);
    expect(casse(A_LA_PLACE, (x) => { x.lignes[0].phraseAvant = 'Première fois ici : autant que tu peux, proprement.'; }).some((e) => /I55 .*n’est pas celle des faits/.test(e))).toBe(true);
    expect(casse(A_LA_PLACE, (x) => { x.figure.reprise.nom = 'Front Lever'; }).some((e) => /I54 .*ne dit pas les faits/.test(e))).toBe(true);
    expect(casse(A_LA_PLACE, (x) => { x.carteMarche = { secondes: true }; }).some((e) => /I55 .*marche suivante sur une séance de reprise/.test(e))).toBe(true);
  });
  test('la reprise à poser se recalcule des faits', () => {
    const faits = { reponse: { r: 'dessous', le: '2026-12-20' }, revenue: false, places: [], dessous: DESSOUS };
    expect(casse({ reprise: faits }, (x) => { x.figureAReprendre = { mode: 'garder' }; }).some((e) => /I53 .*n’est pas celle des faits/.test(e))).toBe(true);
    expect(casse({ reprise: faits }, (x) => { x.figureAReprendre = null; }).some((e) => /I53 .*n’est pas celle des faits/.test(e))).toBe(true);
    expect(casse({ gestes: GARDEE, reprise: faits }, (x) => { x.figureAReprendre = { mode: 'garder' }; }).some((e) => /I53 .*la porte déjà/.test(e))).toBe(true);
  });
});

// ── La séance ───────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('E — le geste de la séance, « Reprendre ma figure », la fin de séance', () => {
  let n = 0;
  const id = () => 'n' + (++n);
  const ligne = (slug) => ({ id: 'r-' + slug, exercise_slug: slug, repos_cible_s: 90, note: null, groupe_superset: null, zone: null, series: [1, 2, 3].map(() => ({ type_serie: 'travail', reps: null })) });
  const routine = { id: 'R', nom: 'Haut', exercices: ['fl_jambe', 'l_sit_groupe'].map(ligne) };
  const depart = () => S.creer({ id: 'S1', userId: 'u', routine, routineDepart: routine, idSerie: id });
  const tenir = (s, iExo, durees) => Object.assign({}, s, { exercices: s.exercices.map((e, i) => (i !== iExo ? e : Object.assign({}, e, {
    series: e.series.map((q, k) => (durees[k] ? Object.assign({}, q, { duree_s: durees[k], validee_a: '2026-12-21T10:0' + k + ':00Z' }) : q)) }))) });

  test('le geste garde `de` ; sa lecture : gardée, à la place, ou rien', () => {
    const s = S.noterGeste(S.noterGeste(depart(), { geste: 'reprise_figure', slug: 'l_sit_groupe' }), { geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' });
    expect(s.gestes).toEqual([{ geste: 'reprise_figure', slug: 'l_sit_groupe' }, { geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }]);
    expect(S.repriseDeFigure(s, 'l_sit_groupe')).toEqual({ de: null, revenue: false });
    // La figure `fl_jambe` est dans cette séance (la routine de départ) : elle y est « revenue ».
    expect(S.repriseDeFigure(s, 'fl_avance')).toEqual({ de: 'fl_jambe', revenue: true });
    expect(S.repriseDeFigure({ gestes: s.gestes }, 'fl_avance')).toEqual({ de: 'fl_jambe', revenue: false });
    expect(S.repriseDeFigure(s, 'fl_jambe')).toBeNull();
    expect(S.repriseDeFigure({ gestes: null }, 'fl_jambe')).toBeNull();
    expect(S.figuresRemplaceesPourLaReprise(s)).toEqual([{ slug: 'fl_avance', de: 'fl_jambe' }]);
    // Un exercice ne tient pas sa propre place.
    expect(S.noterGeste(depart(), { geste: 'reprise_figure', slug: 'fl_jambe', de: 'fl_jambe' }).gestes).toEqual([{ geste: 'reprise_figure', slug: 'fl_jambe' }]);
  });
  test('poser la reprise : le geste seul pour la figure gardée ; la marche d’en dessous prend la place, mêmes lignes, vides', () => {
    const g = S.poserLaRepriseDeFigure(depart(), 0, null, id);
    expect(g.exercices.map((e) => e.exercise_slug)).toEqual(['fl_jambe', 'l_sit_groupe']);
    expect(g.gestes).toEqual([{ geste: 'reprise_figure', slug: 'fl_jambe' }]);
    const d = S.poserLaRepriseDeFigure(depart(), 0, 'fl_avance', id);
    expect(d.exercices.map((e) => e.exercise_slug)).toEqual(['fl_avance', 'l_sit_groupe']);
    expect(d.exercices[0].series.length).toBe(3);
    expect(d.exercices[0].series.every((q) => !S.partEnBase(q))).toBe(true);
    expect(d.gestes).toEqual([{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }]);
    // Ce n'est pas un « remplacement » de la personne : `equilibres.js` n'y lit aucune habitude.
    expect(d.gestes.some((x) => x.geste === 'remplacement')).toBe(false);
  });
  test('jamais deux fois, jamais sur un exercice commencé, jamais si la marche d’en dessous est déjà dans la séance', () => {
    const g = S.poserLaRepriseDeFigure(depart(), 0, null, id);
    expect(S.poserLaRepriseDeFigure(g, 0, 'fl_avance', id)).toBe(g);
    const commence = tenir(depart(), 0, [9]);
    expect(S.poserLaRepriseDeFigure(commence, 0, 'fl_avance', id)).toBe(commence);
    const avec = S.ajouterExercice(depart(), 'fl_avance', id, { series: 2 });
    expect(S.poserLaRepriseDeFigure(avec, 0, 'fl_avance', id)).toBe(avec);
  });
  test('DISCRIMINANT — la fin de séance ne propose pas de changer la routine : la figure y est à sa place', () => {
    const d = tenir(tenir(S.poserLaRepriseDeFigure(depart(), 0, 'fl_avance', id), 0, [12, 7, 7]), 1, [20, 12, 12]);
    expect(S.ecartsRoutine(d, routine).ecarts).toEqual([]);
    // Le témoin : la même séance sans le geste du coach est un écart (un exercice retiré, un autre ajouté).
    const sans = Object.assign({}, d, { gestes: [] });
    expect(S.ecartsRoutine(sans, routine).ecarts.length).toBeGreaterThan(0);
  });
  test('DISCRIMINANT — « Reprendre ma figure » : la figure revient GARDÉE (sans max) sur les lignes pas faites ; la routine ne change pas', () => {
    const d = S.poserLaRepriseDeFigure(depart(), 0, 'fl_avance', id);
    const r = S.reprendreSaFigure(d, 0, id);
    expect(r.exercices.map((e) => e.exercise_slug)).toEqual(['fl_jambe', 'l_sit_groupe']);
    // Le geste de la marche d'en dessous s'efface avec elle ; celui de la figure gardée le remplace.
    expect(r.gestes).toEqual([{ geste: 'reprise_figure', slug: 'fl_jambe' }]);
    expect(S.repriseDeFigure(r, 'fl_jambe')).toEqual({ de: null, revenue: false });
    expect(S.ecartsRoutine(tenir(tenir(r, 0, [6, 6, 6]), 1, [20, 12, 12]), routine).ecarts).toEqual([]);
    // Après une tenue faite sur la marche d'en dessous : elle reste (son geste aussi : elle a tenu la place ce jour-là), la figure prend les lignes qui restaient.
    const apres = S.reprendreSaFigure(tenir(d, 0, [12]), 0, id);
    expect(apres.exercices.map((e) => [e.exercise_slug, e.series.length])).toEqual([['fl_avance', 1], ['fl_jambe', 2], ['l_sit_groupe', 3]]);
    expect(apres.gestes).toEqual([{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }, { geste: 'reprise_figure', slug: 'fl_jambe' }]);
    expect(S.repriseDeFigure(apres, 'fl_avance')).toEqual({ de: 'fl_jambe', revenue: true });
    // L'exercice du coach n'est pas un ajout de la personne : la fin de séance ne propose rien.
    expect(S.ecartsRoutine(tenir(tenir(apres, 1, [6, 6]), 2, [20, 12, 12]), routine).ecarts).toEqual([]);
    // Une seule fois : la figure revenue, il n'y a plus rien à reprendre.
    expect(S.reprendreSaFigure(apres, 0, id)).toBe(apres);
    // Sur un exercice qui ne tient la place de personne : rien.
    const g = S.poserLaRepriseDeFigure(depart(), 0, null, id);
    expect(S.reprendreSaFigure(g, 0, id)).toBe(g);
    expect(S.reprendreSaFigure(depart(), 1, id).gestes || []).toEqual([]);
  });
});

// ── Les faits ───────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('F — les faits', () => {
  // `seances` : de la plus récente à la plus ancienne (l'ordre du corpus).
  const corpus = (seances) => ({ seances: seances.map((s) => ({ id: s.id, debut: midi(s.jour), statut: 'terminee', gestes: s.gestes || [] })), catalogue: () => INDEX,
    seriesDe: (idS) => (seances.filter((s) => s.id === idS)[0].series || []).map(([slug, d], k) => ({ exercise_slug: slug, duree_s: d, type_serie: 'travail', validee_a: midi('2026-01-01'), rang: k })) });
  const F = Faits.creer();
  test('DISCRIMINANT — une séance de reprise n’est pas « la dernière fois »', () => {
    const c = corpus([
      { id: 'c', jour: '2026-12-21', gestes: [{ geste: 'reprise_figure', slug: 'fl_jambe' }], series: [['fl_jambe', 6], ['fl_jambe', 6]] },
      { id: 'b', jour: '2026-10-02', series: [['fl_jambe', 10], ['fl_jambe', 6]] },
      { id: 'a', jour: '2026-09-25', series: [['fl_jambe', 8]] }]);
    expect(F.tenuesDeLExercice(c, 'fl_jambe').map((t) => t.max)).toEqual([8, 10]);
    // Le témoin : sans le geste, la séance compte.
    c.seances[0].gestes = [];
    expect(F.tenuesDeLExercice(c, 'fl_jambe').map((t) => t.max)).toEqual([8, 10, 6]);
  });
  test('la marche d’en dessous faite à la place d’une figure ne compte pas non plus dans SES tenues', () => {
    const c = corpus([
      { id: 'c', jour: '2026-12-21', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], series: [['fl_avance', 12], ['fl_avance', 7]] },
      { id: 'a', jour: '2026-06-01', series: [['fl_avance', 15]] }]);
    expect(F.tenuesDeLExercice(c, 'fl_avance').map((t) => t.max)).toEqual([15]);
  });
  test('depuis la réponse : la figure revenue, et les séances où la marche d’en dessous a tenu sa place (la plus récente en dernier)', () => {
    const c = corpus([
      { id: 'd', jour: '2026-12-28', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], series: [['fl_avance', 12]] },
      { id: 'c', jour: '2026-12-21', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], series: [['fl_avance', 8], ['fl_avance', 5]] },
      { id: 'b', jour: '2026-09-01', series: [['fl_jambe', 10]] }]);
    expect(F.repriseDeLaFigure(c, 'fl_jambe', '2026-12-20')).toEqual({ revenue: false, places: [8, 12] });
    // La réponse et la séance le MÊME jour (on répond à la carte, puis on s'entraîne) : la séance compte.
    expect(F.repriseDeLaFigure(c, 'fl_jambe', '2026-12-21')).toEqual({ revenue: false, places: [8, 12] });
    // Une séance d'avant la réponse ne compte pas ; sans jour de réponse, rien.
    expect(F.repriseDeLaFigure(c, 'fl_jambe', '2026-12-22')).toEqual({ revenue: false, places: [12] });
    expect(F.repriseDeLaFigure(c, 'fl_jambe', null)).toEqual({ revenue: false, places: [] });
    // La séance à l'écran (rouverte en Modification) ne se lit pas elle-même.
    expect(F.repriseDeLaFigure(c, 'fl_jambe', '2026-12-20', 'd')).toEqual({ revenue: false, places: [8] });
    // La figure tenue depuis (sa séance de retour, ou reprise d'elle-même) : revenue.
    const r = corpus([{ id: 'e', jour: '2026-12-30', gestes: [{ geste: 'reprise_figure', slug: 'fl_jambe' }], series: [['fl_jambe', 6]] }, { id: 'b', jour: '2026-09-01', series: [['fl_jambe', 10]] }]);
    expect(F.repriseDeLaFigure(r, 'fl_jambe', '2026-12-20').revenue).toBe(true);
    expect(F.repriseDeLaFigure(r, 'fl_jambe', '2026-12-31').revenue).toBe(false);
    // Le geste posé mais la marche jamais tenue ce jour-là (la personne a repris sa figure) : aucune séance à sa place.
    const v = corpus([{ id: 'c', jour: '2026-12-21', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], series: [['fl_jambe', 9]] }]);
    expect(F.repriseDeLaFigure(v, 'fl_jambe', '2026-12-20')).toEqual({ revenue: true, places: [] });
  });
  test('les figures à reprendre : celles du programme déjà tenues, avec leur marche d’en dessous ; jamais la souplesse, jamais une barre', () => {
    const c = corpus([{ id: 'a', jour: '2026-09-01', series: [['fl_jambe', 10], ['l_sit_groupe', 20], ['ecart_b', 40], ['fl_groupe', 0]] }]);
    expect(F.figuresAReprendre(c, ['squat', 'fl_jambe', 'l_sit_groupe', 'ecart_b', 'fl_avance', 'fl_jambe', 'inconnu'])).toEqual([
      { slug: 'fl_jambe', nom: 'Front Lever Une Jambe', dernier: 10, dessous: { slug: 'fl_avance', nom: 'Front Lever Groupé Avancé', seuil: 12 } },
      { slug: 'l_sit_groupe', nom: 'L-Sit Groupé', dernier: 20, dessous: null }]);
    expect(Mo.estUneFigure(INDEX, 'ecart_b')).toBe(true);
    expect(Mo.figureQuiSeReprend(INDEX, 'ecart_b')).toBe(false);
    expect(Mo.figureQuiSeReprend(INDEX, 'fl_jambe')).toBe(true);
    expect(Mo.figureQuiSeReprend(INDEX, 'squat')).toBe(false);
    expect(F.figuresAReprendre(c, [])).toEqual([]);
  });
  test('DISCRIMINANT — une figure déjà tenue depuis l’arrêt n’est plus à reprendre (séance commencée sans répondre à la carte)', () => {
    // L'arrêt : dernière séance le 01/09. La personne revient le 10/10 et tient sa figure comme un jour ordinaire ; le L-sit, lui, n'a pas encore été refait.
    const c = corpus([{ id: 'b', jour: '2026-10-10', series: [['fl_jambe', 8]] }, { id: 'a', jour: '2026-09-01', series: [['fl_jambe', 10], ['l_sit_groupe', 20]] }]);
    expect(F.figuresAReprendre(c, ['fl_jambe', 'l_sit_groupe'], '2026-09-01').map((f) => f.slug)).toEqual(['l_sit_groupe']);
    // Sans le jour de l'arrêt, ou le jour même de la dernière séance d'avant : les deux.
    expect(F.figuresAReprendre(c, ['fl_jambe', 'l_sit_groupe']).map((f) => f.slug)).toEqual(['fl_jambe', 'l_sit_groupe']);
    expect(F.figuresAReprendre(c, ['fl_jambe', 'l_sit_groupe'], '2026-10-10').map((f) => f.slug)).toEqual(['fl_jambe', 'l_sit_groupe']);
    // Une séance de reprise (la figure gardée, sans max) compte aussi : elle a été tenue.
    const g = corpus([{ id: 'b', jour: '2026-10-10', gestes: [{ geste: 'reprise_figure', slug: 'fl_jambe' }], series: [['fl_jambe', 6]] }, { id: 'a', jour: '2026-09-01', series: [['fl_jambe', 10]] }]);
    expect(F.figuresAReprendre(g, ['fl_jambe'], '2026-09-01')).toEqual([]);
    // La marche d'en dessous tenue à sa place : la figure elle-même reste à reprendre (la réponse donnée dit la suite).
    const d = corpus([{ id: 'b', jour: '2026-10-10', gestes: [{ geste: 'reprise_figure', slug: 'fl_avance', de: 'fl_jambe' }], series: [['fl_avance', 12]] }, { id: 'a', jour: '2026-09-01', series: [['fl_jambe', 10]] }]);
    expect(F.figuresAReprendre(d, ['fl_jambe'], '2026-09-01').map((f) => f.slug)).toEqual(['fl_jambe']);
  });
});

// ── L'app ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('G — l’accueil et la création de la séance, sur le vrai code de l’app', () => {
  const f = (nom) => APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
  const FIGURES = [{ slug: 'fl_jambe', nom: 'Front Lever Une Jambe', dernier: 10, dessous: { slug: 'fl_avance', nom: 'Front Lever Groupé Avancé', seuil: 12 } }];
  function accueil(o) {
    const noeud = document.createElement('div'), ecrits = [];
    const ctx = { poserLaLigneDImport() {}, Accueil: require('../../v2/js/accueil.js'), FilmAttendu: { anneeAttendue: () => null }, Profil, Moteur: M, Modele: Mo, Rendu, Reco: window.THReco, console, Equilibres: { carteDeLAccueil: () => null }, Date,
      seance: o.seance || null, profil: o.profil, niveauSeancesCompletes: true, niveauProfilLu: true, accueilPret: () => true, placeEnMemoire: () => null, garderLaPlace() {}, niveauDeLAccueil: () => null, bilanDeLAccueil: () => null, faitEquilibre: null, garde: { active: false },
      etatRoutines: { code: o.routinesLues === false ? 'attente' : 'ok' }, routines: [{ exercices: [{ exercise_slug: 'squat' }, { exercise_slug: 'fl_jambe' }] }],
      Routines: { visibles: (r) => r, enService: (r) => r },
      chargesADoser: () => (o.charge === true ? { doses: 1, charges: 1 } : { doses: 0, charges: 0 }),
      faits: { debutsDesSeances: () => [new Date(Date.now() - (o.jours || 40) * 864e5).toISOString()],
               figuresAReprendre: (c, slugs, depuis) => { ctx.slugsLus = slugs; ctx.depuisLu = depuis; return o.figures === undefined ? FIGURES : o.figures; } },
      corpus: () => ({}), $: () => noeud, jourDuJour: () => M.jourCivil(new Date()),
      reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, questionsDuJour: () => [], programmeDeLInscriptionAProposer: () => null, programmeAProposer: () => null, questionDuDossier: () => null, pointAMontrerSurLAccueil: () => null, prioriteAProposer: () => null, prioritesEnAttente: () => [], suiteDeLaFigure: () => null, descentesAProposer: () => null, pointDeLaPriorite: () => null, pisteDuJour: () => null, equilibres: () => null, contexteDeLAccueil: () => ({}),
      afficherParcours() {}, pasMaintenantEquilibre() {}, texteErreur: String,
      poserProfil: async (champs) => { ctx.profil = Object.assign({}, ctx.profil, champs); ecrits.push(champs); } };
    ctx.repeindreLesEquilibres = () => ctx.rendreCoachDeLAccueil();
    vm.createContext(ctx);
    vm.runInContext(['suiviDesReponses', 'noterLaReponse', 'noterLesReponses', 'lectureDeLaReprise', 'repriseDuJour', 'accueilDeLaReprise', 'repondreALaReprise', 'figuresDuJour', 'accueilDesFigures', 'repondreAuxFigures', 'cartesDeLAccueil', 'rendreCoachDeLAccueil'].map(f).join('\n'), ctx);
    ctx.rendreCoachDeLAccueil();
    return { noeud, ecrits, ctx };
  }
  const boutons = (noeud) => [...noeud.querySelectorAll('.eq-actions button')];
  const aujourdhui = () => M.jourCivil(new Date());

  test('DISCRIMINANT — sans charge au programme, la carte des figures vient directement : deux boutons de même poids, une note, aucun « Conseillé »', () => {
    const { noeud, ctx } = accueil({ profil: { cartes_semaine: {} } });
    expect(noeud.querySelector('.avis-nom').textContent).toBe('On repart en douceur ?');
    expect(noeud.querySelector('.coach-fait').textContent).toMatch(/^Front Lever Une Jambe : tu gardes ta figure avec des tenues de 6 s/);
    expect(boutons(noeud).map((b) => [b.textContent, b.className])).toEqual([['Garder ma figure', 'oui'], ['Front Lever Groupé Avancé', 'oui'], ['Non, comme d’habitude', 'discret']]);
    expect(noeud.querySelector('[data-note-sans-reco] .reco-raison').textContent).toBe(M.MOTS_DE_LA_FIGURE.noteChoix);
    expect(noeud.textContent).not.toMatch(/Conseillé/);
    expect(noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_figures');
    // Les figures lues sont celles du programme, pas encore tenues depuis le dernier jour d'avant la coupure.
    expect(ctx.slugsLus).toEqual(['squat', 'fl_jambe']);
    expect(ctx.depuisLu).toBe(M.jourCivil(new Date(Date.now() - 40 * 864e5)));
    // Les mots viennent du moteur, l'app n'en écrit aucun.
    expect(APP).not.toMatch(/Garder ma figure|Les deux façons se pratiquent|marche d’en dessous à la place/);
  });
  test('avec une charge : la carte des charges d’abord ; après « Oui », la carte des figures ; après « Non », rien', async () => {
    const a = accueil({ profil: { cartes_semaine: {} }, charge: true });
    expect(a.noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_douce');
    const oui = accueil({ profil: { cartes_semaine: { reprise_douce: { r: 'oui', le: aujourdhui() } } }, charge: true });
    expect(oui.noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_figures');
    const non = accueil({ profil: { cartes_semaine: { reprise_douce: { r: 'non', le: aujourdhui() } } }, charge: true });
    expect(non.noeud.hidden).toBe(true);
  });
  const tour = () => new Promise((ok) => setTimeout(ok, 0));
  test('DISCRIMINANT — « Oui » aux charges : la carte des figures vient TOUT DE SUITE, sous « Noté… » ; « Non » : la note seule', async () => {
    const a = accueil({ profil: { cartes_semaine: {} }, charge: true });
    boutons(a.noeud)[0].click();
    await tour();
    // La note d'abord, la carte des figures dessous : « Démarrer » touché aussitôt, la personne a vu la question.
    expect(a.noeud.firstElementChild.getAttribute('data-coach-pose')).toBe('fait');
    expect(a.noeud.firstElementChild.textContent).toMatch(/^Noté : on repart en douceur\./);
    expect(a.noeud.querySelectorAll('.coach-accueil').length).toBe(1);
    expect(a.noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_figures');
    // La carte des charges ne s'est jamais redessinée sous sa propre note (le profil porte la réponse avant le repeint).
    expect(a.noeud.textContent).not.toMatch(/Aux exercices avec une charge/);
    // Répondre aux figures : leur note seule, plus aucune question.
    boutons(a.noeud)[0].click();
    await tour();
    expect(a.noeud.querySelector('[data-coach-pose]').textContent).toMatch(M.MOTS_DE_LA_FIGURE.noteGarder);
    expect(a.noeud.querySelector('.coach-accueil')).toBeNull();
    // « Annuler » : la carte des figures revient, le « Oui » aux charges reste.
    a.noeud.querySelector('[data-annuler-equilibre]').click();
    await tour();
    // La réponse se range par coupure (`reprises_douces`), jamais sous l'ancienne clé, qui reste seulement lue.
    expect(a.ctx.profil.cartes_semaine.reprise_douce).toBeUndefined();
    expect(Object.values(a.ctx.profil.cartes_semaine.reprises_douces).map((x) => x.r)).toEqual(['oui']);
    expect(a.noeud.querySelector('[data-coach-pose]')).toBeNull();
    expect(a.noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_figures');
    // « Annuler » sous la carte des figures, sur la note des charges : la carte des charges revient.
    const b = accueil({ profil: { cartes_semaine: {} }, charge: true });
    boutons(b.noeud)[0].click();
    await tour();
    b.noeud.querySelector('[data-annuler-equilibre]').click();
    await tour();
    expect(b.noeud.querySelector('[data-coach-pose]')).toBeNull();
    expect(b.noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_douce');
    const non = accueil({ profil: { cartes_semaine: {} }, charge: true });
    boutons(non.noeud)[1].click();
    await tour();
    expect(non.noeud.querySelector('[data-coach-pose]').textContent).toMatch(/^Noté : on repart comme d’habitude\./);
    expect(non.noeud.querySelector('.coach-accueil')).toBeNull();
  });
  test('la note tient toujours la place des cartes qui peuvent attendre : la piste n’est même pas lue sous elle', () => {
    const a = accueil({ profil: { cartes_semaine: { reprise_figures: { r: 'garder', le: aujourdhui(), figures: ['fl_jambe'] } } } });
    let lues = 0;
    a.ctx.pisteDuJour = () => { lues++; return null; };
    a.ctx.faitEquilibre = { texte: 'Noté.', calme: true };
    a.ctx.rendreCoachDeLAccueil();
    expect(a.noeud.querySelector('[data-coach-pose]').textContent).toBe('Noté.');
    expect(a.noeud.querySelector('.coach-accueil')).toBeNull();
    expect(lues).toBe(0);
    a.ctx.faitEquilibre = null;
    a.ctx.rendreCoachDeLAccueil();
    expect(lues).toBe(1);
  });
  test('au-delà de douze semaines : la marche d’en dessous proposée, « Oui » et « Non, comme d’habitude », sans « Conseillé »', () => {
    const { noeud } = accueil({ profil: { cartes_semaine: {} }, jours: 120 });
    expect(noeud.querySelector('.coach-fait').textContent).toMatch(/je te propose la marche d’en dessous à la place, pour ta première séance : Front Lever Groupé Avancé\. Si tu la tiens 12 s/);
    expect(boutons(noeud).map((b) => b.textContent)).toEqual(['Oui', 'Non, comme d’habitude']);
    expect(noeud.querySelector('[data-note-sans-reco] .reco-raison').textContent).toBe(M.MOTS_DE_LA_FIGURE.noteRepere);
    expect(noeud.textContent).not.toMatch(/Conseillé/);
  });
  test('la réponse s’écrit datée, avec les figures que la carte nommait ; elle se dit, s’annule, et ne se redemande pas', async () => {
    for (const [i, r, note] of [[0, 'garder', M.MOTS_DE_LA_FIGURE.noteGarder], [1, 'dessous', M.MOTS_DE_LA_FIGURE.noteDessous], [2, 'non', M.MOTS_DE_LA_FIGURE.noteNon]]) {
      const { noeud, ecrits, ctx } = accueil({ profil: { cartes_semaine: { autre: 1 } } });
      boutons(noeud)[i].click();
      await new Promise((ok) => setTimeout(ok, 0));
      expect(ecrits).toEqual([{ cartes_semaine: { autre: 1, reprise_figures: { r, le: aujourdhui(), figures: ['fl_jambe'] } } }]);
      expect(noeud.querySelector('[data-coach-pose]').textContent).toMatch(note);
      // « Annuler » remet les cartes d'avant.
      noeud.querySelector('[data-annuler-equilibre]').click();
      await new Promise((ok) => setTimeout(ok, 0));
      expect(ecrits[1]).toEqual({ cartes_semaine: { autre: 1 } });
      ctx.rendreCoachDeLAccueil();
      expect(noeud.querySelector('.coach-accueil').getAttribute('data-equilibre')).toBe('reprise_figures');
    }
    const rep = accueil({ profil: { cartes_semaine: { reprise_figures: { r: 'garder', le: aujourdhui(), figures: ['fl_jambe'] } } } });
    expect(rep.noeud.hidden).toBe(true);
    const long = accueil({ profil: { cartes_semaine: {} }, jours: 120 });
    boutons(long.noeud)[0].click();
    await new Promise((ok) => setTimeout(ok, 0));
    expect(long.ecrits[0].cartes_semaine.reprise_figures.r).toBe('dessous_tenu');
  });
  test('jamais en séance, sans figure à reprendre, sans coupure, ni avant la lecture des routines', () => {
    expect(accueil({ profil: { cartes_semaine: {} }, seance: { id: 's' } }).noeud.hidden).toBe(true);
    expect(accueil({ profil: { cartes_semaine: {} }, figures: [] }).noeud.hidden).toBe(true);
    expect(accueil({ profil: { cartes_semaine: {} }, jours: 20 }).noeud.hidden).toBe(true);
    expect(accueil({ profil: { cartes_semaine: {} }, routinesLues: false }).noeud.hidden).toBe(true);
  });

  test('à la création de la séance : le plan dit quoi poser, la séance le pose une fois, puis rien ; « Reprendre ma figure » passe par la séance', async () => {
    let poses = 0, gestes = 0;
    const ctx = { seance: { id: 's', exercices: [{ exercise_slug: 'a' }, { exercise_slug: 'fl_jambe' }] }, enEdition: () => false, uuid: () => 'u', planActuel: () => ({ p: 1 }),
      Plan: { figuresAReprendre: () => ctx.aPoser },
      Seance: { poserLaRepriseDeFigure: (s, iExo, par, idSerie) => { poses++; return Object.assign({}, s, { pose: [iExo, par, typeof idSerie] }); },
                reprendreSaFigure: (s, iExo) => (iExo === 1 ? Object.assign({}, s, { reprise: iExo }) : s) },
      apresGeste: async () => { gestes++; } };
    vm.createContext(ctx);
    vm.runInContext([f('poserLaRepriseDesFigures'), f('reprendreMaFigure')].join('\n'), ctx);
    ctx.aPoser = [];
    await ctx.poserLaRepriseDesFigures();
    expect([poses, gestes]).toEqual([0, 0]);
    ctx.aPoser = [{ iExo: 1, par: 'fl_avance' }];
    await ctx.poserLaRepriseDesFigures();
    expect(ctx.seance.pose).toEqual([1, 'fl_avance', 'function']);
    expect([poses, gestes]).toEqual([1, 1]);
    await ctx.reprendreMaFigure(0);
    expect(gestes).toBe(1);
    await ctx.reprendreMaFigure(1);
    expect([ctx.seance.reprise, gestes]).toEqual([1, 2]);
    // Le départ d'une séance appelle la pose juste après la semaine allégée, jamais le rendu.
    expect(APP).toMatch(/await appliquerAllegee\(\);\n[^\n]*\n\s*await poserLaRepriseDesFigures\(\);/);
    expect(APP.match(/poserLaRepriseDesFigures\(/g).length).toBe(2);
  });
  test('les faits donnés au plan : la réponse pour CETTE figure, ce qui s’est fait depuis, la marche d’en dessous ; le nom de la figure dont l’exercice tient la place', () => {
    expect(APP).toMatch(/var repF = Modele\.figureQuiSeReprend\(index, slug\) \? Profil\.reponsePourLaFigure\(profil, slug\) : null;/);
    expect(APP).toMatch(/figures\[slug\]\.reprise = \{ reponse: repF, revenue: depuisF\.revenue, places: depuisF\.places,/);
    expect(APP).toMatch(/faits\.repriseDeLaFigure\(corpus\(\), slug, repF\.le, seance\.id\)/);
    expect(APP).toMatch(/var placeF = Seance\.repriseDeFigure\(seance, slug\);/);
  });
  test('l’écran de séance : « Reprendre ma figure » sur la phrase, le mot vient du plan', () => {
    const hote = document.createElement('div');
    const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(RENDU).toMatch(/info\.message\.reprendre && typeof vue\.surReprendreFigure === 'function'/);
    expect(RENDU).not.toMatch(/Reprendre ma figure'/);
    expect(APP).not.toMatch(/'Reprendre ma figure'/);
    expect(APP).toMatch(/surReprendreFigure: function \(i\) \{ return reprendreMaFigure\(i\); \}/);
    expect(hote.children.length).toBe(0);
  });
});
