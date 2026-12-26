/** @jest-environment node */
//
// 13/12/2026 — « Comment veux-tu travailler tes muscles ? » : la question du volume (but Muscle, programme construit, sans historique).
// Une liste (`Profil.VOLUMES`), une colonne facultative (`profiles.volume_programme`), un écran facultatif, un lecteur (`entree.reglage`).
process.env.TZ = 'Europe/Paris';
const Modele = require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/moteur.js');
require('../../v2/js/autre-sport.js');
require('../../v2/js/ma-priorite.js');
const Q = require('../../v2/js/questionnaire.js');
['semaine', 'palier', 'routines', 'equilibres', 'construction', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));

const MAINTENANT = new Date(2026, 11, 13, 10, 30);
const CONSTRUIS = { aDesSeances: false, aDesRoutines: false, programme: 'construis', objectif: 'muscle' };

describe('la liste des trois façons', () => {
  test('UNE liste : mêmes clés que le réglage de volume de la construction (le CHECK de la colonne)', () => {
    expect(Profil.VOLUMES.map((v) => v.cle)).toEqual(global.THCibles.REGLAGES);
  });
  test('aucun nombre de séries ni de pourcentage dans les phrases : on parle de ce que la personne ressent', () => {
    Profil.VOLUMES.forEach((v) => { expect(v.libelle + ' ' + v.sous).not.toMatch(/\d|séries par muscle|%/); });
  });
  test('volumeDe : la clé, ou null (pas répondu, illisible)', () => {
    expect(Profil.volumeDe({ volume_programme: 'charge' })).toBe('charge');
    expect(Profil.volumeDe({ volume_programme: 'enorme' })).toBeNull();
    expect(Profil.volumeDe({})).toBeNull();
    expect(Profil.volumeDe(null)).toBeNull();
  });
});

describe('l’écriture : une des trois clés, jamais autre chose', () => {
  test('preparerChamps écrit une clé valide qui change, rien sinon', () => {
    expect(Profil.preparerChamps({}, { volume_programme: 'leger' }, MAINTENANT)).toEqual({ volume_programme: 'leger' });
    expect(Profil.preparerChamps({ volume_programme: 'leger' }, { volume_programme: 'leger' }, MAINTENANT)).toEqual({});
    expect(Profil.preparerChamps({}, { volume_programme: 'enorme' }, MAINTENANT)).toEqual({});
  });
  test('DISCRIMINANT — la file du profil laisse partir une clé valide (ou null) et retient le reste (un 23514 bloquerait toute la ligne)', () => {
    expect(Profil.champsEcrits({ volume_programme: 'standard' }).volume_programme).toBe('standard');
    expect(Profil.champsEcrits({ volume_programme: null }).volume_programme).toBeNull();
    expect(Profil.champsEcrits({ volume_programme: 'enorme' })).not.toHaveProperty('volume_programme');
  });
});

describe('l’écran : quand il existe', () => {
  const ids = (c) => Q.ecransVisibles(c);
  test('Muscle, « Construis-le-moi », sans historique : il suit le choix du programme (les jours sont sur l’écran du temps)', () => {
    const v = ids(CONSTRUIS);
    expect(v).toContain('volume');
    expect(v.slice(v.indexOf('programme') + 1, v.indexOf('volume') + 1)).toEqual(['tractions', 'volume']);
  });
  test('DISCRIMINANT — jamais hors Muscle, ni avec un historique, ni sans « Construis-le-moi », ni en parcours court', () => {
    expect(ids(Object.assign({}, CONSTRUIS, { objectif: 'force' }))).not.toContain('volume');
    expect(ids(Object.assign({}, CONSTRUIS, { objectif: 'les_deux' }))).not.toContain('volume');
    expect(ids(Object.assign({}, CONSTRUIS, { aDesSeances: true, historique: 'import' }))).not.toContain('volume');
    expect(ids(Object.assign({}, CONSTRUIS, { programme: 'deduit' }))).not.toContain('volume');
    expect(ids(Object.assign({}, CONSTRUIS, { aDesRoutines: null }))).not.toContain('volume');
    expect(ids(Object.assign({}, CONSTRUIS, { court: true }))).not.toContain('volume');
  });
  test('« Refaire mon programme » : Muscle sans historique, oui ; avec un historique ou hors Muscle, non', () => {
    expect(ids({ objectif: 'muscle', aDesSeances: false, refaire: true })).toContain('volume');
    expect(ids({ objectif: 'muscle', aDesSeances: true, refaire: true })).not.toContain('volume');
    expect(ids({ objectif: 'force', aDesSeances: false, refaire: true })).not.toContain('volume');
  });
  test('la vue : trois choix aux libellés de la liste, facultative (« Continuer » allumé sans réponse)', () => {
    const rep = Q.reponsesInitiales({}, {});
    const v = Q.vueDe('volume', { rep, aDesSeances: false, faits: null, visibles: ids(CONSTRUIS) });
    expect(v.titre).toBe('Comment veux-tu travailler tes muscles ?');
    const bloc = v.blocs.find((b) => b.cle === 'volume');
    expect(bloc.options.map((o) => o.libelle)).toEqual(Profil.VOLUMES.map((o) => o.libelle));
    expect(Q.ecranPret('volume', rep)).toBe(true);
  });
});

describe('ce que l’écran écrit et ce que le récapitulatif dit', () => {
  const ecrit = (rep) => Q.champsDeLEcran('volume', rep, {}, { maintenant: MAINTENANT }).champs;
  test('un choix s’écrit ; aucun choix n’écrit rien', () => {
    expect(ecrit(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'volume', 'charge'))).toEqual({ volume_programme: 'charge' });
    expect(ecrit(Q.reponsesInitiales({}, {}))).toEqual({});
  });
  test('un profil déjà répondu pré-remplit l’écran', () => {
    expect(Q.reponsesInitiales({ volume_programme: 'leger' }, {}).volume).toBe('leger');
  });
  test('le récapitulatif a sa ligne (le défaut dit « par défaut »), seulement quand l’écran existe', () => {
    const lignes = (rep, c) => Q.vueDe('recap', { rep, aDesSeances: false, faits: null, visibles: ids(c) }).blocs[0].lignes;
    const ids = (c) => Q.ecransVisibles(c);
    const avec = lignes(Q.appliquerChoix(Q.reponsesInitiales({}, {}), 'volume', 'leger'), CONSTRUIS).find((l) => l.ecran === 'volume');
    expect(avec.valeur).toBe('Tranquille');
    expect(lignes(Q.reponsesInitiales({}, {}), CONSTRUIS).find((l) => l.ecran === 'volume').valeur).toMatch(/par défaut/);
    expect(lignes(Q.reponsesInitiales({}, {}), Object.assign({}, CONSTRUIS, { objectif: 'force' })).find((l) => l.ecran === 'volume')).toBeUndefined();
  });
});
