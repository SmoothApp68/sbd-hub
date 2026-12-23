// La reco du coach sur un choix (18/12/2026) : UNE source pure, `THReco`. Chaque reco porte sa raison et sa source ; sans source lue,
// pas de reco ; un désaccord ne bloque pas et ne fait aucun reproche.
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Reco = require('../../v2/js/reco.js');
const Moteur = global.THMoteur;

const AUJ = new Date(2026, 11, 18);
const CTX = { aujourdhui: AUJ };
const p = (o) => Object.assign({ objectif: 'muscle', anciennete: '3_a_5_ans', date_naissance: '1990-01-01' }, o);

describe('séances par semaine', () => {
  test('le débutant : 2 à 3, quel que soit l’objectif', () => {
    ['force', 'muscle', 'forme', 'les_deux', 'calisthenie'].forEach((o) => {
      const r = Reco.pour('seances', p({ objectif: o, anciennete: 'moins_1_an' }), CTX);
      expect(r.cles).toEqual([2, 3]);
      expect(r.raison).toMatch(/Tu commences/);
      expect(r.sources.map((x) => x.auteur)).toContain('ACSM');
    });
  });
  test('la forme : 2 à 3', () => {
    expect(Reco.pour('seances', p({ objectif: 'forme', anciennete: '3_a_5_ans' }), CTX).cles).toEqual([2, 3]);
  });
  test('le muscle : 3 à 4 entre 1 et 3 ans, 4 à 6 au-delà (ACSM 2009)', () => {
    expect(Reco.pour('seances', p({ anciennete: '1_a_3_ans' }), CTX).cles).toEqual([3, 4]);
    expect(Reco.pour('seances', p({ anciennete: '3_a_5_ans' }), CTX).cles).toEqual([4, 5, 6]);
    expect(Reco.pour('seances', p({ anciennete: 'plus_5_ans' }), CTX).cles).toEqual([4, 5, 6]);
  });
  test('la force : 3 à 4, mais rien sans ancienneté connue', () => {
    expect(Reco.pour('seances', p({ objectif: 'force' }), CTX).cles).toEqual([3, 4]);
    expect(Reco.pour('seances', p({ objectif: 'force', anciennete: null }), CTX)).toBeNull();
  });
  test('sans source lue, pas de reco (calisthénie confirmée, objectif inconnu)', () => {
    expect(Reco.pour('seances', p({ objectif: 'calisthenie' }), CTX)).toBeNull();
    expect(Reco.pour('seances', p({ objectif: null }), CTX)).toBeNull();
  });
});

describe('rythme de progression', () => {
  test('65 ans et plus connus : Me ménager', () => {
    const r = Reco.pour('rythme', p({ date_naissance: '1955-05-05' }), CTX);
    expect(r.cles).toEqual(['prudent']);
    expect(r.sources.map((x) => x.type)).toEqual(['etude', 'convention']);   // l'âge : l'ACSM, puis notre seuil ; plus de source sur les tendons (relue le 23/12/2026)
    expect(r.raison).not.toMatch(/tendon/);
  });
  test('sinon Normal, dit comme un fait sur l’app, jamais « meilleur »', () => {
    const r = Reco.pour('rythme', p(), CTX);
    expect(r.cles).toEqual(['normal']);
    expect(r.sources.map((x) => x.type)).toEqual(['convention']);
    expect(r.raison).not.toMatch(/meilleur|mieux/i);
  });
  test('âge inconnu : jamais deviné, donc Normal', () => {
    expect(Reco.pour('rythme', p({ date_naissance: null }), CTX).cles).toEqual(['normal']);
  });
});

describe('décharge prévue : la règle du moteur est lue, pas recopiée', () => {
  const cas = [
    ['muscle', 'moins_1_an'], ['muscle', '1_a_3_ans'], ['muscle', '3_a_5_ans'], ['force', '1_a_3_ans'],
    ['forme', 'plus_5_ans'], ['les_deux', '1_a_3_ans'], ['calisthenie', 'moins_1_an']
  ];
  test.each(cas)('%s · %s suit Moteur.dechargeParDefaut', (objectif, anciennete) => {
    const r = Reco.pour('decharge', { objectif, anciennete }, CTX);
    expect(r.cles).toEqual([Moteur.dechargeParDefaut({ objectif, anciennete })]);
    expect(r.raison.length).toBeGreaterThan(10);
  });
});

describe('forme commune', () => {
  test('un choix inconnu : null', () => {
    expect(Reco.pour('phase', p(), CTX)).toBeNull();
    expect(Reco.pour('toString', p(), CTX)).toBeNull();
  });
  test('chaque reco a une raison d’une phrase et une source', () => {
    ['seances', 'rythme', 'decharge'].forEach((c) => {
      const r = Reco.pour(c, p({ anciennete: '1_a_3_ans' }), CTX);
      expect(typeof r.raison).toBe('string');
      expect(r.sources.length).toBeGreaterThan(0);
      r.sources.forEach((x) => expect(['Étude', 'Pratique de coachs', 'Convention']).toContain(x.etiquette));
      expect(r.raison).not.toMatch(/bravo|il faut|tu dois|tu devrais/i);
    });
  });
  test('désaccord : aucune ligne si le choix suit la reco, une ligne sans reproche sinon', () => {
    const r = Reco.pour('seances', p({ anciennete: 'moins_1_an' }), CTX);
    expect(Reco.divergence('seances', 3, r)).toBeNull();
    const plus = Reco.divergence('seances', 5, r);
    expect(plus).toMatch(/Ton choix est gardé/);
    expect(plus).not.toMatch(/mal|erreur|trop/i);
    expect(Reco.divergence('seances', 5, null)).toBeNull();
    expect(Reco.divergence('decharge', 'continuer', Reco.pour('decharge', { objectif: 'force', anciennete: '1_a_3_ans' }, CTX))).toMatch(/Tu continues/);
  });
  test('profilDesReponses : « Je commence » est débutant, les clés du profil sont gardées', () => {
    expect(Reco.profilDesReponses({ depuis: 'commence', objectif: 'force', naissance: '1990-01-01' }))
      .toEqual({ objectif: 'force', anciennete: 'moins_1_an', date_naissance: '1990-01-01' });
    expect(Reco.profilDesReponses({ depuis: '1_a_3_ans' }).anciennete).toBe('1_a_3_ans');
  });
});

describe('le rendu : la note « Conseillé pour toi »', () => {
  test('la feuille du bloc montre la reco de la décharge, sa raison et sa source repliée', () => {
    require('../../v2/js/rendu.js');
    const Rendu = window.THRendu;
    const cible = document.createElement('div');
    const vue = Reco.vue('decharge', p({ anciennete: 'moins_1_an' }), 'decharge', CTX);
    Rendu.rendreFeuilleProgramme(cible, { dossier: 'A', zones: [], semainesPossibles: [4], semaines: 4, decharge: true, debuts: [], exercices: [], reco: vue });
    const note = cible.querySelector('.reco-note');
    expect(note).not.toBeNull();
    expect(note.textContent).toMatch(/Conseillé pour toi/);
    expect(note.querySelector('.reco-raison').textContent.length).toBeGreaterThan(10);
  });
  test('sans reco, aucune note', () => {
    const Rendu = window.THRendu;
    const cible = document.createElement('div');
    Rendu.rendreFeuilleProgramme(cible, { dossier: 'A', zones: [], semainesPossibles: [4], semaines: 4, decharge: true, debuts: [], exercices: [], reco: null });
    expect(cible.querySelector('.reco-note')).toBeNull();
  });
});

describe('« Ajuster le bloc » EN COURS (relecture du 23/12/2026, REN2-3) : seulement ce qui s\'écrit', () => {
  const rendre = (plus) => {
    const cible = document.createElement('div');
    window.THRendu.rendreFeuilleProgramme(cible, Object.assign({ dossier: 'A', zones: [{ cle: 'mix', texte: 'Mix' }], zone: 'mix', semainesPossibles: [4, 6], semaines: 4, decharge: true,
      debuts: [], exercices: [], reco: Reco.vue('decharge', p({}), 'decharge', CTX) }, plus));
    return { champs: Array.from(cible.querySelectorAll('[data-champ]')).map((x) => x.getAttribute('data-champ')), bouton: cible.querySelector('.valider-programme').textContent, notes: cible.querySelectorAll('.reco-note').length };
  };
  test('en cours : la zone seulement, « Enregistrer » ; ni durée, ni décharge, ni début, ni leur reco', () => {
    expect(rendre({ enCours: true })).toEqual({ champs: ['zone'], bouton: 'Enregistrer', notes: 0 });
  });
  test('un nouveau bloc garde ses quatre champs', () => {
    expect(rendre({})).toEqual({ champs: ['zone', 'semaines', 'decharge', 'debut'], bouton: 'Lancer le programme', notes: 1 });
  });
});

describe('décharge : « Continuer » par défaut sous 3 ans (T02 Q10 A, Q11 A)', () => {
  test.each([['muscle', 'continuer'], ['forme', 'continuer'], ['calisthenie', 'continuer'], [null, 'continuer'], ['force', 'decharge'], ['les_deux', 'decharge']])(
    '%s · 1_a_3_ans → %s', (o, attendu) => {
      expect(Moteur.dechargeParDefaut({ objectif: o, anciennete: '1_a_3_ans' })).toBe(attendu);
    });
  test('au-delà de 3 ans, Décharge pour tous', () => {
    ['muscle', 'forme', 'calisthenie', null].forEach((o) => expect(Moteur.dechargeParDefaut({ objectif: o, anciennete: '3_a_5_ans' })).toBe('decharge'));
  });
});

describe('durée du bloc : pratique de coachs, par niveau seulement', () => {
  const P = (anciennete, objectif) => ({ objectif: objectif || 'muscle', anciennete });
  test('débutant 6, intermédiaire 4 à 5, avancé 4, dans la plage 3 à 6 de l’app', () => {
    expect(Reco.pour('bloc', P('moins_1_an'), CTX).cles).toEqual([6]);
    expect(Reco.pour('bloc', P('1_a_3_ans'), CTX).cles).toEqual([4, 5]);
    expect(Reco.pour('bloc', P('plus_5_ans', 'force'), CTX).cles).toEqual([4]);
  });
  test('ancienneté inconnue : aucune reco, jamais devinée', () => {
    expect(Reco.pour('bloc', { objectif: 'muscle' }, CTX)).toBeNull();
  });
  test('la source est dite « pratique de coachs » et la raison dit qu’aucune étude ne compare', () => {
    const r = Reco.pour('bloc', P('1_a_3_ans'), CTX);
    expect(r.sources[0].type).toBe('coachs');
    expect(r.raison).toMatch(/Aucune étude/);
  });
  test('désaccord sans reproche', () => {
    const v = Reco.vue('bloc', P('plus_5_ans'), 6, CTX);
    expect(v.dit).toBe('4 semaines');
    expect(v.divergence).toMatch(/Tu choisis 6 semaines/);
    expect(Reco.vue('bloc', P('plus_5_ans'), 4, CTX).divergence).toBeNull();
  });
  test('le rendu pose la note sous « Durée du bloc », seulement s’il y en a une', () => {
    require('../../v2/js/rendu.js');
    const Rendu = window.THRendu;
    const cible = document.createElement('div');
    const vue = Reco.vue('bloc', P('1_a_3_ans'), 4, CTX);
    Rendu.rendreFeuilleProgramme(cible, { dossier: 'A', zones: [], semainesPossibles: [4, 5], semaines: 4, decharge: true, debuts: [], exercices: [], recoSemaines: vue });
    expect(cible.querySelectorAll('.reco-note').length).toBe(1);
    expect(cible.textContent).toMatch(/Conseillé pour toi : 4 à 5 semaines/);
  });
});
