//
// « Des exercices en plus ? » (23/12/2026, maquette validée par Aurélien le 20/12) : UNE règle d'utilité lue sur une table de données
// (`Modele.ISOLATIONS_EN_PLUS`) et sur la fiche de spécialité (`isolationsEnPlus`), jamais un nom de but dans la logique ; la reco est celle de
// `THReco` ; le choix s'écrit (`profiles.isolations_en_plus`, la liste elle-même) et le générateur pose UNE place par choix.
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));

let Modele, Profil, Reco, G;
beforeAll(() => {
  require('../../v2/js/modele.js');
  require('../../v2/js/semaine.js');
  require('../../v2/js/periode.js');
  require('../../v2/js/bilan.js');
  require('../../v2/js/profil.js');
  require('../../v2/js/palier.js');
  require('../../v2/js/moteur.js');
  Reco = require('../../v2/js/reco.js');
  G = require('../../v2/js/generateur.js');
  Modele = global.THModele; Profil = global.THProfil;
});

const CTX = { aujourdhui: new Date(2026, 11, 23) };
const p = (o) => Object.assign({ objectif: 'muscle', anciennete: '1_a_3_ans', priorites: [], jours: 4 }, o);
const etats = (profil) => Object.fromEntries(Reco.lignesDesIsolations(profil, CTX).map((l) => [l.cle, l.etat]));

describe('la règle d’utilité', () => {
  test('débutant, 3 séances : rien n’est utile, les abdos restent facultatifs, 4 séries au plus', () => {
    const prof = p({ anciennete: 'moins_1_an', jours: 3 });
    expect(etats(prof)).toEqual({ abdos: 'facultatif', avant_bras: 'pas_utile', trapezes: 'pas_utile', arriere: 'pas_utile' });
    expect(Reco.lignesDesIsolations(prof, CTX)[0].seriesMax).toBe(4);
    expect(Reco.pour('isolations', prof, CTX).cles).toEqual([]);
  });
  test('avancé, 5 séances : l’arrière d’épaule devient utile, 8 séries au plus', () => {
    const prof = p({ anciennete: '3_a_5_ans', jours: 5 });
    expect(etats(prof).arriere).toBe('utile');
    expect(etats(prof).abdos).toBe('facultatif');
    expect(Reco.lignesDesIsolations(prof, CTX).filter((l) => l.cle === 'arriere')[0].seriesMax).toBe(8);
    expect(Reco.pour('isolations', prof, CTX).cles).toEqual(['arriere']);
  });
  test('épaules et bras en priorité : l’arrière d’épaule et l’avant-bras sont utiles, même sans l’ancienneté', () => {
    const prof = p({ anciennete: '1_a_3_ans', jours: 3, priorites: ['epaules', 'bras'] });
    expect(etats(prof).arriere).toBe('utile');
    expect(etats(prof).avant_bras).toBe('utile');
    expect(etats(prof).trapezes).toBe('pas_utile');
    const r = Reco.pour('isolations', prof, CTX);
    expect(r.cles.sort()).toEqual(['arriere', 'avant_bras']);
    expect(r.sources.length).toBeGreaterThan(0);   // chaque reco porte sa source lue au registre du moteur
  });
  test('le dos en priorité rend les trapèzes utiles', () => {
    expect(etats(p({ priorites: ['dos'] })).trapezes).toBe('utile');
  });
  test('ancienneté inconnue : rien de deviné (pas d’« avancé »)', () => {
    expect(etats(p({ anciennete: null, jours: 6 })).arriere).toBe('pas_utile');
  });
  test('seuls les buts dont la fiche porte l’écran l’ont (Muscle, Les deux) : jamais un nom de but dans la règle', () => {
    expect(Reco.lignesDesIsolations(p({ objectif: 'muscle' }), CTX)).not.toBeNull();
    expect(Reco.lignesDesIsolations(p({ objectif: 'les_deux' }), CTX)).not.toBeNull();
    ['force', 'forme', 'calisthenie'].forEach((o) => expect(Reco.lignesDesIsolations(p({ objectif: o }), CTX)).toBeNull());
    expect(Reco.pour('isolations', p({ objectif: 'force' }), CTX)).toBeNull();
    expect(Reco.isolationsProposees(p({ objectif: 'force' }), CTX)).toEqual([]);
  });
  test('chaque ligne de la table a sa source au registre du moteur', () => {
    Modele.ISOLATIONS_EN_PLUS.forEach((d) => expect(global.THMoteur.sourcesDeRegles([d.source]).length).toBeGreaterThan(0));
  });
});

describe('le choix', () => {
  const proposees = ['abdos', 'arriere'];
  test('seule une clé que la règle propose se bascule ; une inconnue est sans effet', () => {
    expect(Profil.basculerIsolation(null, 'arriere', proposees)).toEqual(['arriere']);
    expect(Profil.basculerIsolation(['arriere'], 'arriere', proposees)).toEqual([]);
    expect(Profil.basculerIsolation(['arriere'], 'lombaires', proposees)).toEqual(['arriere']);
  });
  test('la colonne EST la liste : vide en base = pas répondu, liste vide = aucun, sinon les clés choisies', () => {
    expect(Profil.isolationsDe({})).toBeNull();
    expect(Profil.isolationsDe({ isolations_en_plus: [] })).toEqual([]);
    expect(Profil.isolationsAAjouter({ isolations_en_plus: ['arriere', 'lombaires', 'arriere'] }, proposees)).toEqual(['arriere']);
    expect(Profil.isolationsAAjouter({ isolations_en_plus: [] }, proposees)).toEqual([]);
    expect(Profil.isolationsAAjouter({}, proposees)).toEqual([]);
    expect(Profil.isolationsDe({ isolations_en_plus: 'oui' })).toBeNull();   // l'ancien texte oui/non n'est pas une liste
  });
  test('la colonne est préparée (une liste de clés connues, sans doublon) et refusée sinon', () => {
    expect(Profil.preparerChamps({}, { isolations_en_plus: ['arriere', 'arriere', 'x'] }, new Date()).isolations_en_plus).toEqual(['arriere']);
    expect(Profil.preparerChamps({}, { isolations_en_plus: [] }, new Date()).isolations_en_plus).toEqual([]);
    expect(Profil.preparerChamps({}, { isolations_en_plus: 'bof' }, new Date()).isolations_en_plus).toBeUndefined();
    expect(Profil.preparerChamps({ isolations_en_plus: ['arriere'] }, { isolations_en_plus: ['arriere'] }, new Date()).isolations_en_plus).toBeUndefined();   // inchangée : rien à envoyer
  });
});

describe('le générateur', () => {
  const catalogue = () => {
    const c = {};
    Object.keys(CAS.catalogue).forEach((slug) => {
      const [equipement, primaires, secondaires] = CAS.catalogue[slug];
      c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
    });
    c.curl_poignets_haltere = { equipement: 'haltere', muscles_primaires: ['avant_bras'], muscles_secondaires: [] };
    c.shrug_haltere = { equipement: 'haltere', muscles_primaires: ['trapezes'], muscles_secondaires: ['avant_bras'] };
    return c;
  };
  const base = () => Object.assign(JSON.parse(JSON.stringify(CAS.generer.filter((x) => x.id === 'profil_d_5j_muscle')[0].entree)), { objectif: 'muscle', jours: 4 });
  const slugs = (prog) => [].concat(...prog.map((rt) => rt.exercices.map((x) => x.exercise_slug)));
  test('sans choix, rien de plus ; avec un choix, UNE place de plus, dans la séance la plus courte qui n’a pas cette famille', () => {
    const sans = G.generer(catalogue(), base());
    const avec = G.generer(catalogue(), Object.assign(base(), { isolations: ['avant_bras'] }));
    expect(slugs(sans)).not.toContain('curl_poignets_haltere');
    expect(slugs(avec).filter((s) => s === 'curl_poignets_haltere')).toHaveLength(1);
    expect(slugs(avec).length).toBe(slugs(sans).length + 1);
    const plus = avec.filter((rt) => rt.exercices.some((x) => x.exercise_slug === 'curl_poignets_haltere'))[0];
    const idx = avec.indexOf(plus);
    expect(sans[idx].exercices.length).toBe(Math.min(...sans.map((rt) => rt.exercices.length)));
  });
  test('une clé inconnue ne pose rien', () => {
    expect(slugs(G.generer(catalogue(), Object.assign(base(), { isolations: ['lombaires'] })))).toEqual(slugs(G.generer(catalogue(), base())));
  });
});

describe('le questionnaire', () => {
  let Q;
  beforeAll(() => { require('../../v2/js/construction-par-cibles.js'); });
  test('l’écran suit le volume : seulement quand le programme se construit, et pour un but dont la fiche le porte', () => {
    require('../../v2/js/autre-sport.js');
    require('../../v2/js/ma-priorite.js');
    Q = require('../../v2/js/questionnaire.js');
    const ctx = (o) => Object.assign({ objectif: 'muscle', aDesRoutines: false, programme: 'construis', aDesSeances: false }, o);
    expect(Q.ecransVisibles(ctx({}))).toContain(Q.ISOLATIONS);
    expect(Q.ecransVisibles(ctx({ objectif: 'force' }))).not.toContain(Q.ISOLATIONS);
    // 30/12/2026 — rien à proposer (un débutant sans priorité) : la question ne se pose pas, elle s'affichait vide.
    expect(Q.isolationsProposees({ objectif: 'force', depuis: 'commence', priorites: [] })).toEqual([]);
    expect(Q.isolationsProposees({ objectif: 'muscle', depuis: '3_a_5_ans', seances: 4, priorites: [] }).length).toBeGreaterThan(0);
    expect(Q.ecransVisibles(ctx({ isolations: false }))).not.toContain(Q.ISOLATIONS);
    expect(Q.ecransVisibles(ctx({ isolations: true }))).toContain(Q.ISOLATIONS);
    expect(Q.ecransVisibles(ctx({ programme: 'deduit' }))).not.toContain(Q.ISOLATIONS);
  });
});

describe('la durée que chaque exercice ajoute', () => {
  let Construction, Q;
  beforeAll(() => { require('../../v2/js/construction-par-cibles.js'); Construction = require('../../v2/js/construction.js'); Q = require('../../v2/js/questionnaire.js'); });
  const catalogue = () => {
    const c = {};
    Object.keys(CAS.catalogue).forEach((slug) => {
      const [equipement, primaires, secondaires] = CAS.catalogue[slug];
      c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
    });
    c.curl_poignets_haltere = { equipement: 'haltere', muscles_primaires: ['avant_bras'], muscles_secondaires: [] };
    return c;
  };
  const entree = () => Object.assign(JSON.parse(JSON.stringify(CAS.generer.filter((x) => x.id === 'profil_d_5j_muscle')[0].entree)), { objectif: 'muscle', jours: 4 });
  // Une durée de substitution : 2 min par série. Ce qui compte ici : la différence se lit sur la séance qui a reçu l'exercice, jamais un nombre écrit à la main.
  const ctx = { structureDe: (rt) => rt.exercices, Moteur: { dureeEstimee: (ex) => ex.reduce((t, l) => t + (Number(l.series) || 0) * 120, 0) } };
  test('les minutes sont la différence des durées estimées, arrondie, jamais un nombre fixe', () => {
    const m = Construction.dureesDesIsolations(catalogue(), entree(), ctx, ['avant_bras', 'lombaires']);
    expect(m.avant_bras).toBeGreaterThanOrEqual(1);
    expect(m.lombaires).toBeNull();   // une clé que le générateur ne pose pas : pas d'estimation, jamais « +N min » inventé
    const triple = { structureDe: ctx.structureDe, Moteur: { dureeEstimee: (ex) => ex.reduce((t, l) => t + (Number(l.series) || 0) * 360, 0) } };
    expect(Construction.dureesDesIsolations(catalogue(), entree(), triple, ['avant_bras']).avant_bras).toBe(m.avant_bras * 3);
  });
  test('l’écran dit les minutes quand elles sont connues, et se tait sinon', () => {
    const rep = { objectif: 'muscle', anciennete: '3_a_5_ans', seances: 5, priorites: [] };
    const textes = (minutes) => Q.vueDe(Q.ISOLATIONS, { rep, minutes, visibles: [Q.ISOLATIONS] }).blocs.filter((b) => b.type === 'voix').map((b) => b.texte).join(' | ');
    expect(textes({ arriere: 4 })).toMatch(/4 min de plus dans la séance qui le reçoit/);
    expect(textes(null)).not.toMatch(/ min de plus/);
  });
});
