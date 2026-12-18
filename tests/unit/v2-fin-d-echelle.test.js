/** @jest-environment node */
//
// FIN D'UNE ÉCHELLE (12/12/2026, maquette validée par Aurélien, MOTEUR §9.17 bis delta).
// La dernière marche se DIT (un fait, aucun « bravo »), la personne répond, rien ne change sans son oui ; une réponse ne s'efface
// jamais en silence ; une marche écartée n'est jamais une fin.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');

const ex = (slug, nom, echelle, rang, mesure, extra) => Object.assign({ slug, nom, echelle, echelle_rang: rang, mesure: mesure || 'reps', charge: 'aucune', nature: 'force' }, extra || {});
const CAT = [
  ex('tractions', 'Tractions', 'tractions', 3),
  ex('tractions_leste', 'Tractions Lestées', 'tractions', 4, 'charge_reps', { charge: 'ajoutee' }),
  ex('tractions_archer', 'Tractions Archer', 'tractions', 5, 'reps', { nature: 'habilete' }),
  ex('traction_un_bras', 'Tractions Un Bras', 'tractions', 7, 'reps', { nature: 'habilete' }),
  ex('dips_torse', 'Dips Torse', 'dips_torse', 3),
  ex('muscle_up', 'Muscle-Up', 'muscle_up', 3),
  ex('tractions_explosives', 'Tractions Explosives', 'muscle_up', 1),
  ex('front_lever', 'Front Lever', 'front_lever', 5, 'temps'),
  ex('front_lever_groupe', 'Front Lever Groupé', 'front_lever', 1, 'temps', { echelle_seuil_s: 20 }),
  ex('pompes', 'Pompes', 'pompes', 3),
  ex('pompes_une_main', 'Pompes à Une Main', 'pompes', 7),
  ex('pompes_pike', 'Pompes Pike', 'pompes_pike', 1),
  ex('pompes_equilibre_libre', 'Pompes en Équilibre Libre', 'pompes_pike', 4),
  ex('poirier', 'Poirier', 'poirier', 2, 'temps'),
  ex('poirier_contre_mur', 'Poirier contre le Mur', 'poirier', 1, 'temps'),
  ex('l_sit', 'L-Sit', 'l_sit', 3, 'temps'), ex('v_sit', 'V-Sit', 'l_sit', 4, 'temps')
];
const INDEX = Modele.indexerExercices(CAT);
const fait = (...slugs) => (s) => slugs.indexOf(s) >= 0;

describe('finDeLEchelle — trois causes de « rien au-dessus », jamais confondues', () => {
  test('la vraie dernière marche', () => {
    const f = Modele.finDeLEchelle(INDEX, 'traction_un_bras', {});
    expect(f).toMatchObject({ echelle: 'tractions', rang: 7, cause: 'sommet' });
  });
  test('une marche qui n’est pas la dernière : aucune fin', () => {
    expect(Modele.finDeLEchelle(INDEX, 'tractions', {})).toBeNull();
  });
  test('un exercice hors échelle : aucune fin', () => {
    expect(Modele.finDeLEchelle(INDEX, 'squat_barre', {})).toBeNull();
  });
  test('le rang au-dessus est une habileté que l\u2019objectif ne propose pas : cause `objectif`', () => {
    expect(Modele.marcheSuivante(INDEX, 'tractions_archer', {})).toMatchObject({ type: 'habilete', proposable: false });
    const f = Modele.finDeLEchelle(INDEX, 'tractions_archer', {});
    expect(f).toMatchObject({ rang: 5, cause: 'objectif' });
    const c = Modele.carteDuSommet(INDEX, 'tractions_archer', { reponses: {}, seances: 0, fait: () => false });
    expect(c.phrase).toBe('Tractions Archer : dernière marche de l\u2019échelle Tractions que ton objectif propose.');
  });
  test('une marche LESTÉE n\u2019a pas de fin : la charge continue', () => {
    expect(Modele.finDeLEchelle(INDEX, 'tractions_leste', {})).toBeNull();
  });
  test('une option `ecartee` (la zone à ménager, retirée le 18/12/2026) n’est plus lue : la marche suivante reste, la fin ne se pose pas', () => {
    const m = Modele.marcheSuivante(INDEX, 'tractions', {});
    expect(m).not.toBeNull();
    expect(Modele.marcheSuivante(INDEX, 'tractions', { ecartee: () => true })).toEqual(m);
    expect(Modele.finDeLEchelle(INDEX, 'tractions', { ecartee: () => true })).toBeNull();
  });
});

describe('carteDuSommet — la phrase, les réponses, le retour', () => {
  const base = { reponses: {}, seances: 10, fait: fait('tractions', 'dips_torse') };
  test('la phrase est un fait, sans « bravo »', () => {
    const c = Modele.carteDuSommet(INDEX, 'traction_un_bras', base);
    expect(c.phrase).toBe('Tractions Un Bras : dernière marche de l’échelle Tractions.');
    expect(JSON.stringify(c)).not.toMatch(/bravo|félicit|bien jou/i);
  });
  test('sans réponse, la carte se pose ; « Garder » la ferme tant que le sommet est le même', () => {
    const c = Modele.carteDuSommet(INDEX, 'traction_un_bras', base);
    const rep = Modele.reponseDuSommet({}, c, 'garder', '2026-12-12');
    expect(rep['sommet:tractions']).toMatchObject({ r: 'garder', le: '2026-12-12', rang: 7, cause: 'sommet' });
    expect(Modele.carteDuSommet(INDEX, 'traction_un_bras', Object.assign({}, base, { reponses: rep }))).toBeNull();
  });
  test('« Ne plus m’en parler » vaut pour l’échelle, même si le sommet change', () => {
    const rep = { 'sommet:tractions': { r: 'silence', le: '2026-12-12', rang: 5, cause: 'objectif', slug: 'tractions_archer' } };
    expect(Modele.carteDuSommet(INDEX, 'traction_un_bras', Object.assign({}, base, { reponses: rep }))).toBeNull();
  });
  test('un sommet qui change rappelle la réponse d’avant (jamais en silence)', () => {
    const rep = { 'sommet:tractions': { r: 'garder', le: '2026-12-12', rang: 5, cause: 'objectif', slug: 'tractions_archer', seances: 3 } };
    const c = Modele.carteDuSommet(INDEX, 'traction_un_bras', Object.assign({}, base, { reponses: rep }));
    expect(c).not.toBeNull();
    expect(c.rappel).toBe('Tu avais répondu pour Tractions Archer ; ta dernière marche est maintenant Tractions Un Bras.');
  });
  test('« Plus tard » revient après 4 séances de l’échelle, pas avant', () => {
    const rep = { 'sommet:tractions': { r: 'plus_tard', le: '2026-12-12', rang: 7, cause: 'sommet', slug: 'traction_un_bras', seances: 10 } };
    const avec = (n) => Modele.carteDuSommet(INDEX, 'traction_un_bras', Object.assign({}, base, { reponses: rep, seances: n }));
    expect(avec(10)).toBeNull(); expect(avec(13)).toBeNull(); expect(avec(14)).not.toBeNull();
    expect(Modele.SOMMET_SEANCES_PLUS_TARD).toBe(4);
  });
  test('« Changer ma décision » (r = null) efface la réponse : la carte revient', () => {
    const c = Modele.carteDuSommet(INDEX, 'traction_un_bras', base);
    const rep = Modele.reponseDuSommet({}, c, 'garder', '2026-12-12');
    const efface = Modele.reponseDuSommet(rep, { echelle: 'tractions' }, null, '2026-12-13');
    expect(efface['sommet:tractions']).toBeUndefined();
    expect(Modele.carteDuSommet(INDEX, 'traction_un_bras', Object.assign({}, base, { reponses: efface }))).not.toBeNull();
  });
  test('la réponse s’écrit dans une COPIE : l’objet d’origine ne bouge pas', () => {
    const avant = { autre: { r: 'oui' } };
    const c = Modele.carteDuSommet(INDEX, 'traction_un_bras', base);
    const apres = Modele.reponseDuSommet(avant, c, 'silence', '2026-12-12');
    expect(avant).toEqual({ autre: { r: 'oui' } });
    expect(apres.autre).toEqual({ r: 'oui' });
  });
  test('seancesDeLEchelle compte des séances distinctes de l’échelle, hors échauffement', () => {
    const series = [
      { session_id: 'a', exercise_slug: 'tractions', type_serie: 'travail' }, { session_id: 'a', exercise_slug: 'tractions', type_serie: 'travail' },
      { session_id: 'b', exercise_slug: 'tractions_archer', type_serie: 'travail' }, { session_id: 'c', exercise_slug: 'tractions', type_serie: 'echauffement' },
      { session_id: 'd', exercise_slug: 'dips_torse', type_serie: 'travail' }
    ];
    expect(Modele.seancesDeLEchelle(INDEX, 'tractions', series)).toBe(2);
  });
});

describe('propositionDeSuite — une voisine, prérequis lus comme des FAITS', () => {
  test('prérequis tenus : une proposition ouverte, avec son départ prudent', () => {
    const p = Modele.propositionDeSuite(INDEX, 'tractions', { fait: fait('tractions', 'dips_torse'), reponses: {} });
    expect(p).toMatchObject({ ouverte: true, vers: 'muscle_up', depart: 'tractions_explosives' });
    expect(p.prerequis).toEqual(['Tractions', 'Dips Torse']);
  });
  test('prérequis manquant : fermée, et dit lequel', () => {
    const p = Modele.propositionDeSuite(INDEX, 'tractions', { fait: fait('tractions'), reponses: {} });
    expect(p.ouverte).toBe(false);
    expect(p.manque.map((m) => m.echelle)).toEqual(['dips_torse']);
  });
  test('« Je l’ai déjà fait » (déclaré) ouvre la voisine', () => {
    const rep = Modele.declarerUnPrerequis({}, 'dips_torse', 3, '2026-12-12');
    expect(rep['declare:dips_torse']).toMatchObject({ rang: 3, declare: true });
    const p = Modele.propositionDeSuite(INDEX, 'tractions', { fait: fait('tractions'), reponses: rep });
    expect(p.ouverte).toBe(true);
  });
  test('jamais de back lever, jamais de planche depuis les seules pompes', () => {
    const vers = [].concat.apply([], Object.keys(Modele.VOISINES).map((k) => Modele.VOISINES[k].map((v) => v.vers)));
    expect(vers).not.toContain('back_lever');
    Object.keys(Modele.VOISINES).forEach((k) => Modele.VOISINES[k].forEach((v) => {
      if (v.vers === 'planche_street') expect(v.prerequis.map((p) => p.echelle)).toContain('l_sit');
    }));
    const p = Modele.propositionDeSuite(INDEX, 'pompes', { fait: fait('pompes'), reponses: {} });
    expect(p.vers).not.toBe('planche_street');
    expect(p.vers).not.toBe('back_lever');
  });
  test('sans voisine : null (l’app le dit)', () => {
    expect(Modele.propositionDeSuite(INDEX, 'front_lever', { fait: () => true, reponses: {} })).toBeNull();
  });
});

describe('vueEchellesDeLaSemaine — la carte du sommet est dans la vue', () => {
  test('`sommet` rendu pour l’échelle arrivée au sommet, et `null` sans `reponses` (appelant d’avant)', () => {
    const faites = { traction_un_bras: { meilleur: '3', quand: null, derniere: '2026-12-01' } };
    const items = [{ echelle: 'tractions', exercices: { traction_un_bras: { semaine: '3 reps', avant: null, reps: [3] } }, nouvelle: null }];
    const o = { faites, coachActif: false, objectif: null, reponses: {}, seancesDe: () => 5, fait: () => true };
    const v = Modele.vueEchellesDeLaSemaine(INDEX, items, o);
    expect(v[0].sommet.phrase).toMatch(/dernière marche de l’échelle/);
    const v2 = Modele.vueEchellesDeLaSemaine(INDEX, items, Object.assign({}, o, { reponses: undefined }));
    expect(v2[0].sommet).toBeNull();
  });
  test('la page de l’échelle dit la décision gardée', () => {
    const faites = { traction_un_bras: { meilleur: null, quand: null, derniere: '2026-12-01' } };
    const rep = { 'sommet:tractions': { r: 'garder', le: '2026-12-12', rang: 7, cause: 'sommet', slug: 'traction_un_bras' } };
    const v = Modele.vueEchelle(INDEX, 'traction_un_bras', faites, {}, false, null, { reponses: rep });
    expect(v.decision).toMatch(/^Décision : garder cet exercice, le /);
    expect(v.decision).toBe('Décision : garder cet exercice, le ' + Modele.jourDit('2026-12-12') + '');
    expect(v.decision.endsWith('..')).toBe(false);
    expect(Modele.vueEchelle(INDEX, 'traction_un_bras', faites, {}, false, null, {}).decision).toBeUndefined();
  });
});
