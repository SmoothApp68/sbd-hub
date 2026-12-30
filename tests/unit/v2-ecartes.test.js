//
// 60-4 (5/7) — « JE N'EN VEUX PAS » DANS L'ÉDITEUR, ET LES EXERCICES ÉCARTÉS EN FIN DE LISTE
// (ECRAN-SAISIE §7 quindecies.9, MOTEUR §9.19 ; décidé le 08/10/2026).
//
//   · `Profil.ecartesALaFin` : une partition stable — jamais un filtre — appliquée APRÈS le
//     rangement par matériel ; la même liste de frères (`freresDe`) pour « Machine prise », « Remplacer » et le geste ;
//   · le rendu : l'entrée « Je n'en veux pas » du menu ⋯ (à côté de « Remplacer »), la mention « écarté » sous un frère
//     et sous un résultat du catalogue ;
//   · les gestes (`app.js`, bac `vm`, vrais modules) : le premier frère qui n'est ni écarté ni déjà dans la routine
//     remplace, et RIEN n'est écrit avant « Enregistrer » : ni la routine, ni l'écarté (il reste dans le brouillon) ; aucun frère :
//     la feuille de « Remplacer » s'ouvre ; rien en séance.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

const { brancherRegroupements } = require('./aide-regroupements.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const mainLibre = require('./helpers-main.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
const Routines = require('../../v2/js/routines.js');
const Seance = require('../../v2/js/seance.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/rendu.js');
['modele', 'semaine', 'periode', 'moteur', 'profil', 'seance', 'generateur'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Generateur = globalThis.THGenerateur;
const Rendu = () => window.THRendu;

const texte = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const slugs = (l) => l.map((x) => x.slug);

// ═══ LA RÈGLE (`profil.js`) ═════════════════════════════════════════════════
describe('Profil.ecartesALaFin — une partition stable, jamais un filtre', () => {
  const liste = [{ slug: 'a' }, { slug: 'b' }, { slug: 'c' }, { slug: 'd' }, { slug: 'e' }];

  test('les écartés passent APRÈS tout le reste, chacun dans l’ordre où il était ; rien n’est retiré', () => {
    expect(slugs(Profil.ecartesALaFin(liste, ['b', 'd']))).toEqual(['a', 'c', 'e', 'b', 'd']);
    expect(slugs(Profil.ecartesALaFin(liste, ['d', 'b']))).toEqual(['a', 'c', 'e', 'b', 'd']);   // l'ordre de la LISTE, pas celui des écartés
    expect(Profil.ecartesALaFin(liste, ['a', 'b', 'c', 'd', 'e'])).toHaveLength(5);
  });

  test('sans écarté (ou un écarté qui n’y est pas) : la liste reçue, la même référence', () => {
    expect(Profil.ecartesALaFin(liste, [])).toBe(liste);
    expect(Profil.ecartesALaFin(liste, null)).toBe(liste);
    expect(Profil.ecartesALaFin(liste, undefined)).toBe(liste);
    expect(slugs(Profil.ecartesALaFin(liste, ['zzz']))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  test('la liste reçue n’est jamais modifiée', () => {
    const copie = JSON.parse(JSON.stringify(liste));
    Profil.ecartesALaFin(liste, ['a']);
    expect(liste).toEqual(copie);
  });

  test('`ecartesDe` : la liste valide du profil, sinon aucune', () => {
    expect(Profil.ecartesDe({ exercices_ecartes: ['x', 'y'] })).toEqual(['x', 'y']);
    expect(Profil.ecartesDe({ exercices_ecartes: ['x', 'x', '', 3, ' y'] })).toEqual(['x']);
    expect(Profil.ecartesDe({ exercices_ecartes: null })).toEqual([]);
    expect(Profil.ecartesDe({})).toEqual([]);
    expect(Profil.ecartesDe(null)).toEqual([]);
  });
});

// ═══ LE RENDU ═══════════════════════════════════════════════════════════════
describe('le rendu : l’entrée du menu et la mention « écarté »', () => {
  const menu = (extra) => {
    const cible = document.createElement('div');
    Rendu().rendreFeuilleExoRoutine(cible, Object.assign({ nom: 'Développé couché', peutGrouper: true, estGroupe: false,
      surRemplacer: () => {}, surGrouper: () => {}, surDegrouper: () => {}, surReorganiser: null, surSupprimer: () => {} }, extra));
    return cible;
  };

  test('« Je n’en veux pas » est dans le menu ⋯, juste après « Remplacer » ; il porte son geste', () => {
    let appels = 0;
    const cible = menu({ surNeVeuxPas: () => { appels++; } });
    expect(Array.from(cible.querySelectorAll('button')).map(texte)).toEqual(
      ['Changer d’exercice', 'Je n’en veux pas', 'Grouper avec le suivant', 'Dégrouper', 'Réorganiser…', 'Supprimer l’exercice']);
    cible.querySelectorAll('button')[1].click();
    expect(appels).toBe(1);
  });

  test('sans le geste (le menu d’avant) : l’entrée est absente', () => {
    expect(Array.from(menu({}).querySelectorAll('button')).map(texte)).not.toContain('Je n’en veux pas');
  });

  test('un frère écarté porte la mention « écarté » ; les autres gardent leur phrase', () => {
    const cible = document.createElement('div');
    Rendu().rendreFeuilleMachinePrise(cible, { titre: 'Remplacer', nom: 'Développé couché', tard: null, chercher: 'Chercher dans le catalogue',
      freres: [{ nom: 'Haltères', fait: null, surChoisir: () => {} }, { nom: 'Machine', fait: null, ecarte: true, surChoisir: () => {} }] });
    const sous = Array.from(cible.querySelectorAll('.choix-mp .mp-sous')).map(texte);
    expect(sous).toEqual(['Première fois ici', 'écarté · Première fois ici']);
    // Il reste PROPOSÉ : c'est un bouton comme les autres.
    expect(cible.querySelectorAll('.choix-mp.frere, .frere').length).toBe(2);
  });

  test('un résultat du catalogue écarté porte « écarté » ; il reste cliquable', () => {
    const cible = document.createElement('div');
    const choisis = [];
    Rendu().rendreResultatsExo(cible, [{ slug: 'a', nom: 'Aaa' }, { slug: 'b', nom: 'Bbb' }], (e) => choisis.push(e.slug), ['b']);
    const boutons = Array.from(cible.querySelectorAll('.resultat'));
    expect(boutons.map((b) => b.firstChild.textContent)).toEqual(['Aaa', 'Bbb']);
    expect(boutons[0].querySelector('.resultat-mention')).toBeNull();
    expect(texte(boutons[1].querySelector('.resultat-mention'))).toBe('écarté');
    boutons[1].click();
    expect(choisis).toEqual(['b']);
  });

  test('sans écartés (l’appel d’avant) : aucune mention', () => {
    const cible = document.createElement('div');
    Rendu().rendreResultatsExo(cible, [{ slug: 'a', nom: 'Aaa' }], () => {});
    expect(cible.querySelector('.resultat-mention')).toBeNull();
  });

  test('« Machine prise » en séance n’a PAS de « Je n’en veux pas » (un refus y est souvent passager)', () => {
    const cible = document.createElement('div');
    Rendu().rendreFeuilleMachinePrise(cible, { nom: 'Développé couché', tard: { apres: 'Rowing', surChoisir: () => {} },
      freres: [{ nom: 'Haltères', fait: null, surChoisir: () => {} }] });
    expect(texte(cible)).not.toMatch(/n’en veux pas/);
  });
});

// ═══ LES GESTES (`app.js`) ══════════════════════════════════════════════════
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}
const FONCTIONS = ['ecartesALEcran', 'champsDesRefus', 'ouvrirFeuilleExoRoutine', 'propositionDeRecul', 'ouvrirReculsDansLEditeur', 'ouvrirRemplacerDansLEditeur', 'remplacerDansLEditeur', 'renumeroterBrouillon',
  'freresDe', 'cousinsDe', 'neVeutPasDansLEditeur', 'remplacantDuRefus', 'nomsEnPhrase', 'annoncerDansLEditeur', 'faitsDesFreres', 'sansBarresParalleles', 'horsDuMateriel', 'nomExoBrouillon', 'mesuresDuRemplacement'];

const CATALOGUE = [
  { slug: 'dc-barre', nom: 'Développé couché (barre)', mesure: 'charge_reps', mouvement: 'developpe_couche', equipement: 'barre' },
  { slug: 'dc-halteres', nom: 'Développé couché (haltères)', mesure: 'charge_reps', mouvement: 'developpe_couche', equipement: 'haltere' },
  { slug: 'dc-machine', nom: 'Développé couché (machine)', mesure: 'charge_reps', mouvement: 'developpe_couche', equipement: 'machine' },
  { slug: 'dc-smith', nom: 'Développé couché (Smith)', mesure: 'charge_reps', mouvement: 'developpe_couche', equipement: 'machine_smith' },
  { slug: 'rowing-barre', nom: 'Rowing (barre)', mesure: 'charge_reps', mouvement: 'rowing', equipement: 'barre' },
  { slug: 'squat-barre', nom: 'Squat (barre)', mesure: 'charge_reps', mouvement: 'squat', equipement: 'barre' },
  { slug: 'curl', nom: 'Curl', mesure: 'charge_reps', mouvement: null, equipement: 'haltere' }
];
const ligne = (type, reps, charge) => ({ id: 'set-' + type + reps, type_serie: type, note: null, rpe: null, ressenti: null,
  validee_a: null, reps, charge_kg: charge === undefined ? null : charge, duree_s: null, distance_m: null });
const exo = (id, slug, series, extra) => Object.assign({ id, exercise_slug: slug, series, repos_cible_s: 120, groupe_superset: null, note: null }, extra || {});

function bac(options) {
  const o = options || {};
  const journal = { ecritures: 0, voile: 0, ferme: 0, rendus: 0, profil: [], feuilles: [], voix: [] };
  const profil = { id: 'u1', materiel: o.materiel || null, exercices_ecartes: o.ecartes || null };
  const noeuds = { 'voix-routine': { id: 'voix-routine', textContent: '', hidden: true } };
  const ctx = {
    // 18/12/2026 — « Séries plus légères » : aucune proposition dans ces bancs (leurs tests : v2-reculs-proposes).
    Moteur: { propositionDeReculs: () => null }, Plan: { cleDePlancherDe: () => null }, pastillesDe: () => ({ menager: false, choisie: 2 }), poserReserveGrosse: async () => {},
    faits: { remplacementsDe: () => ({}) }, corpus: () => ({}), entreeDuProgramme: () => ({ objectif: 'muscle', materiel: o.materiel || null, faits: {} }), catalogueIndexe: () => Modele.indexerExercices(CATALOGUE),
    Routines, Seance, Modele, Generateur, Profil, profil,
    local: { exercices: CATALOGUE },
    derniereSeanceDe: (slug) => (slug === 'dc-machine' && !o.jamaisFait ? { charge_kg: 70, reps: 8, date: '2026-09-30T10:00:00Z' } : null),
    vues: { routine: { hidden: false } }, construit: null, sauverBrouillon: () => { journal.sauves = (journal.sauves || 0) + 1; return Promise.resolve(); },
    brouillon: { id: 'r1', nom: 'Push', exercices: o.exercices || [
      exo('e0', 'squat-barre', [ligne('travail', 5, 100)]),
      exo('e1', 'dc-barre', [ligne('echauffement', 10, 40), ligne('travail', 8, 80)], { repos_cible_s: null, note: 'Pause' }),
      exo('e2', 'rowing-barre', [ligne('travail', 10, 60)], { repos_cible_s: 90 })
    ], existantes: [] },
    Donnees: new Proxy({}, { get: () => () => { journal.ecritures++; return Promise.resolve({}); } }),
    poserProfil: (champs) => { journal.profil.push(JSON.parse(JSON.stringify(champs))); Object.assign(ctx.profil, champs); return Promise.resolve(); },
    Rendu: {
      rendreFeuilleExoRoutine: (c, v) => { ctx.__menu = v; },
      rendreFeuilleMachinePrise: (c, v) => { journal.feuilles.push(v); ctx.__feuille = v; },
      message: () => {}
    },
    $: (id) => noeuds[id] || { id, value: '', focus: () => {} },
    ouvrirVoile: () => { journal.voile++; },
    poserCran: () => {}, fermerVoile: () => { journal.ferme++; },
    apresEditeur: () => { journal.rendus++; return Promise.resolve(); },
    ouvrirReorganisation: () => {},
    ouvrirCatalogue: () => {},
    Date, Object
  };
  vm.createContext(mainLibre(ctx));
  FONCTIONS.forEach((f) => vm.runInContext(extraire(f), ctx));
  return { ctx, journal, noeud: noeuds['voix-routine'], appel: (code) => vm.runInContext(code, ctx),
           slugs: () => ctx.brouillon.exercices.map((e) => e.exercise_slug) };
}

describe('les gestes : « Je n’en veux pas » dans l’éditeur', () => {
  test('le menu ⋯ porte le geste : il ferme la feuille, puis remplace', () => {
    const b = bac();
    b.appel('ouvrirFeuilleExoRoutine(1)');
    expect(typeof b.ctx.__menu.surNeVeuxPas).toBe('function');
    const avant = b.journal.ferme;
    b.ctx.__menu.surNeVeuxPas();
    expect(b.journal.ferme).toBe(avant + 1);
    expect(b.slugs()[1]).not.toBe('dc-barre');
  });

  test('⚠️ DISCRIMINANT — le remplaçant est LE PREMIER FRÈRE de la feuille de « Remplacer » : le déjà fait d’abord', () => {
    const b = bac();
    b.appel('ouvrirRemplacerDansLEditeur(1)');
    const premier = b.ctx.__feuille.freres[0].nom;                       // ce que « Remplacer » montre en tête
    b.appel('neVeutPasDansLEditeur(1)');
    expect(premier).toBe('Développé couché (machine)');                  // le seul fait
    expect(b.slugs()).toEqual(['squat-barre', 'dc-machine', 'rowing-barre']);
  });

  test('la place est celle de l’exercice : rang, séries et repos gardés, la charge de départ retirée ; rien n’est écrit en base', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    const e = b.ctx.brouillon.exercices[1];
    expect(e.series.map((l) => [l.type_serie, l.reps, l.charge_kg])).toEqual([['echauffement', 10, null], ['travail', 8, null]]);
    expect(e.repos_cible_s).toBeNull();
    expect(e.note).toBe('Pause');
    expect(b.journal.rendus).toBeGreaterThan(0);                         // l'éditeur est redessiné (et le brouillon sauvé sur l'appareil)
    expect(b.journal.ecritures).toBe(0);                                 // rien en base avant « Enregistrer »
  });

  test('⚠️ DISCRIMINANT — le refus reste dans le brouillon, rien n’est écrit au profil ; la phrase dit quand il compte', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.brouillon.refus).toEqual(['dc-barre']);
    expect(b.noeud.textContent).toBe('Développé couché (machine) remplace Développé couché (barre). Une fois ta routine enregistrée, je ne te proposerai plus Développé couché (barre).');
    expect(b.noeud.hidden).toBe(false);
  });

  // La presse refusée donnait une autre presse : c'est la machine que la personne ne veut pas, pas son nom.
  test('jamais un autre modèle de la machine refusée, même déjà fait ; au but Force, la barre refusée garde l’ordre de « Remplacer »', () => {
    const cat = [['presse', 'Presse à Cuisses (Machine)', 'squat', 'machine'], ['presse-h', 'Presse à Cuisses Horizontale (Machine)', 'squat', 'machine'], ['hack', 'Hack Squat (Machine)', 'squat', 'machine'],
      ['squat', 'Squat (Barre)', 'squat', 'barre'], ['front', 'Front Squat (Barre)', 'squat', 'barre'], ['goblet', 'Goblet Squat (Haltères)', 'squat', 'haltere']]
      .map(([slug, nom, mouvement, equipement]) => ({ slug, nom, mouvement, equipement, mesure: 'charge_reps' }));
    const choix = (slug, freres, coach, objectif) => {
      const ctx = { Modele, Object, profil: { objectif }, catalogueIndexe: () => Modele.indexerExercices(cat), ecartesALEcran: () => [], entreeDuProgramme: () => ({}),
        freresDe: () => freres.map(([sl, fait]) => ({ slug: sl, fait: !!fait })), Generateur: { remplacantDuCoach: () => coach } };
      vm.createContext(mainLibre(ctx)); vm.runInContext(extraire('remplacantDuRefus'), ctx);
      return vm.runInContext('remplacantDuRefus([], ' + JSON.stringify(slug) + ')', ctx);
    };
    expect(Modele.memePoste(Modele.indexerExercices(cat), 'presse', 'presse-h')).toBe(true);
    expect(choix('presse', [['presse-h', true], ['hack', true]], 'goblet', 'muscle')).toBe('hack');      // déjà fait, sur un autre poste
    expect(choix('presse', [['presse-h', true], ['hack']], 'goblet', 'muscle')).toBe('goblet');          // rien d'autre de fait : le choix de l'aperçu
    expect(choix('presse', [['presse-h', true], ['hack']], null, 'muscle')).toBe('hack');                // le coach n'a rien : le premier frère d'un autre poste
    expect(choix('squat', [['front'], ['goblet']], 'goblet', 'force')).toBe('front');                    // Force : une barre pour une barre (20/12/2026)
    expect(choix('squat', [['front'], ['goblet']], 'goblet', 'muscle')).toBe('goblet');
  });

  test('un frère ÉCARTÉ n’est pas pris : on passe au suivant ; il reste dans la feuille, en dernier, avec sa mention', () => {
    const b = bac({ ecartes: ['dc-machine'] });
    b.appel('ouvrirRemplacerDansLEditeur(1)');
    expect(b.ctx.__feuille.freres.map((f) => [f.nom, !!f.ecarte])).toEqual([
      ['Développé couché (haltères)', false], ['Développé couché (Smith)', false], ['Développé couché (machine)', true]]);
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.slugs()[1]).toBe('dc-halteres');
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.brouillon.refus).toEqual(['dc-barre']);
  });

  test('un frère déjà dans la routine n’est pas pris', () => {
    const b = bac({ exercices: [
      exo('e0', 'dc-barre', [ligne('travail', 8, 80)]), exo('e1', 'dc-machine', [ligne('travail', 8, 70)]),
      exo('e2', 'dc-halteres', [ligne('travail', 8, 30)]) ] });
    b.appel('neVeutPasDansLEditeur(0)');
    expect(b.slugs()).toEqual(['dc-smith', 'dc-machine', 'dc-halteres']);
  });

  test('aucun frère possible : la feuille de « Remplacer » s’ouvre, l’exercice reste, et il est écarté quand même', () => {
    const b = bac({ ecartes: ['dc-halteres', 'dc-machine', 'dc-smith'] });
    const voiles = b.journal.voile;
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.slugs()).toEqual(['squat-barre', 'dc-barre', 'rowing-barre']);
    expect(b.journal.voile).toBe(voiles + 1);
    expect(b.ctx.__feuille.titre).toBe('Changer d’exercice');
    expect(b.ctx.__feuille.nom).toBe('Développé couché (barre)');
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.brouillon.refus).toEqual(['dc-barre']);
    expect(b.noeud.hidden).toBe(true);                                   // pas de phrase : rien n'a été remplacé
  });

  test('un exercice sans frère au catalogue : la feuille de « Remplacer » aussi, et l’écart est écrit', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(0)');                                 // le squat n'a pas de frère
    expect(b.slugs()).toEqual(['squat-barre', 'dc-barre', 'rowing-barre']);
    expect(b.ctx.__feuille.titre).toBe('Changer d’exercice');
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.brouillon.refus).toEqual(['squat-barre']);
  });

  test('l’exercice était déjà écarté (une routine qui le contenait) : rien n’est réécrit, le remplacement a lieu', () => {
    const b = bac({ ecartes: ['dc-barre'] });
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.journal.profil).toEqual([]);
    expect(b.slugs()[1]).toBe('dc-machine');
  });

  test('refuser encore ne revient pas au premier refusé : l’éditeur range déjà ses refus en fin de liste', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.slugs()[1]).toBe('dc-halteres');
    expect(b.ctx.brouillon.refus).toEqual(['dc-barre', 'dc-machine']);
    b.appel('ouvrirRemplacerDansLEditeur(1)');
    expect(b.ctx.__feuille.freres.filter((f) => f.ecarte).map((f) => f.nom)).toEqual(['Développé couché (machine)', 'Développé couché (barre)']);
  });

  test('⚠️ DISCRIMINANT — hors de l’éditeur, un refus pas enregistré n’existe pas (la séance ouverte ensuite)', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    b.ctx.vues.routine.hidden = true;
    expect(b.appel('ecartesALEcran()')).toEqual([]);
  });

  test('une place inconnue : rien ne se passe', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(9)');
    expect(b.journal.profil).toEqual([]);
    expect(b.journal.rendus).toBe(0);
  });

  test('l’annonce s’efface : `annoncerDansLEditeur("")` cache la phrase', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.noeud.hidden).toBe(false);
    b.appel("annoncerDansLEditeur('')");
    expect(b.noeud.textContent).toBe('');
    expect(b.noeud.hidden).toBe(true);
  });
});

// ═══ L'ENREGISTREMENT ═══════════════════════════════════════════════════════
describe('« Enregistrer » écrit les refus, et lui seul', () => {
  function bacEnregistrer(brouillon, options) {
    const o = options || {}, ecrits = [], questions = [];
    const noeuds = {}, noeud = (id) => (noeuds[id] = noeuds[id] || { id, value: 'Push', textContent: '', disabled: false });
    const ctx = {
      Profil, profil: { id: 'u1', exercices_ecartes: o.ecartes || null }, brouillon, Modele, ecranCourant: 'routine', routines: [], attente: [], enregistrementEnCours: false, uuid: () => 'n1',
      Attente: { ROUTINE_EXOS: 'x', PLAN: 'p' }, Donnees: {}, Routeur: { SAISIE: 's' }, $: noeud, Date, Object, Promise,
      Routines: { nomPropre: (x) => x, dossierPropre: (x) => x || null, valider: () => ({ valide: true }), identifier: () => {},
                  enregistrer: async () => (o.panne ? { ok: false, erreur: 'reseau' } : { ok: true, routine: { id: 'r1' } }), messageErreur: () => 'Pas de réseau.', suiteDeLEnvoi: () => false },
      messageVerdict: () => '', sauverBrouillon: async () => {}, oublierBrouillon: async () => {}, adopterLaRoutineEcrite: async () => {}, chargerRoutines: async () => {}, allerA: () => {}, rendreSaisie: () => {},
      poserProfil: async (c) => { ecrits.push(JSON.parse(JSON.stringify(c))); }, proposerLeRefusAilleurs: (refuses, id) => { questions.push([Array.from(refuses), id]); }
    };
    vm.createContext(mainLibre(ctx));
    ['champsDesRefus', 'enregistrerBrouillon'].forEach((n) => vm.runInContext(extraire(n), ctx));
    return { ecrits, questions, enregistrer: () => vm.runInContext('enregistrerBrouillon()', ctx) };
  }
  const brouillon = (slugs, refus) => ({ id: 'r1', nom: 'Push', refus, exercices: slugs.map((s) => ({ exercise_slug: s })) });

  test('les refus rejoignent les écartés du profil, à la suite', async () => {
    const b = bacEnregistrer(brouillon(['dc-machine'], ['dc-barre']), { ecartes: ['curl'] });
    await b.enregistrer();
    expect(b.ecrits).toEqual([{ exercices_ecartes: ['curl', 'dc-barre'] }]);
  });
  test('⚠️ DISCRIMINANT — un exercice refusé puis remis dans la routine n’est pas écarté', async () => {
    const b = bacEnregistrer(brouillon(['dc-barre', 'curl'], ['dc-barre', 'dc-machine']));
    await b.enregistrer();
    expect(b.ecrits).toEqual([{ exercices_ecartes: ['dc-machine'] }]);
  });
  test('l’enregistrement échoue, ou rien n’a été refusé, ou il était déjà écarté : rien ne s’écrit au profil', async () => {
    for (const b of [bacEnregistrer(brouillon(['dc-machine'], ['dc-barre']), { panne: true }), bacEnregistrer(brouillon(['dc-machine'])),
      bacEnregistrer(brouillon(['dc-machine'], ['dc-barre']), { ecartes: ['dc-barre'] })]) {
      await b.enregistrer();
      expect(b.ecrits).toEqual([]);
    }
  });
  test('la question pour les autres séances vient après l’écriture, avec les seuls exercices sortis de la routine ; un échec n’en pose aucune', async () => {
    const b = bacEnregistrer(brouillon(['dc-barre', 'curl'], ['dc-barre', 'dc-machine'])), panne = bacEnregistrer(brouillon(['dc-machine'], ['dc-barre']), { panne: true });
    await b.enregistrer(); await panne.enregistrer();
    expect(b.questions).toEqual([[['dc-machine'], 'r1']]);
    expect(panne.questions).toEqual([]);
  });
});

// 27/12/2026 (delta 2026-12-27-un-refus-partout) — un refus dit une fois : l'éditeur n'écrit que la routine ouverte, la question propose les autres.
describe('« Changer aussi les autres séances ? »', () => {
  const rt = (id, nom, slugs, dossier) => ({ id, nom, dossier: dossier === undefined ? 'Mon programme' : dossier, archivee_a: null, exercices: slugs.map((s, i) => exo(id + i, s, [ligne('travail', 8, 60)], { note: 'n' })) });
  const PROGRAMME = () => [rt('a', 'Corps entier A', ['dc-machine', 'curl']), rt('b', 'Corps entier B', ['squat-barre', 'dc-barre']), rt('c', 'Corps entier C', ['dc-barre', 'dc-machine']), rt('d', 'Ancienne', ['dc-barre'], 'Autre dossier')];
  const PECS = CATALOGUE.map((e) => (/^dc-/.test(e.slug) ? Object.assign({}, e, { muscles_primaires: ['pectoraux'] }) : e));
  function bacAilleurs(o) {
    const j = { feuille: null, voile: 0, ecrites: [], rendus: 0 };
    let n = 0;
    const ctx = { routines: (o && o.routines) || PROGRAMME(), profil: { objectif: 'muscle', materiel: null, exercices_ecartes: ['dc-barre'], intention: (o && o.intention) || 'progresser' }, construit: null, brouillon: null,
      vues: { routine: { hidden: true }, saisie: { hidden: false } }, local: { exercices: CATALOGUE }, Modele, Profil, Routines, Seance, Generateur, Moteur: { coachSeTait: (i) => i === 'suivre' }, FichesMachines: {},
      faits: { remplacementsDe: () => ({}) }, corpus: () => ({}), derniereSeanceDe: () => null, entreeDuProgramme: () => ({ objectif: 'muscle', materiel: null, faits: {} }), catalogueIndexe: () => Modele.indexerExercices((o && o.catalogue) || PECS),
      Rendu: { rendreFeuilleConfirmer: (c, v) => { j.feuille = v; } }, $: (id) => id, ouvrirVoile: () => { j.voile++; }, fermerVoile: () => {}, rendreSaisie: () => { j.rendus++; }, routineDeLaSeance: () => null, uuid: () => 'u' + (++n),
      ecrireDesRoutines: (l) => { j.ecrites.push(l); return { ecriture: Promise.resolve() }; }, texteErreur: String, console, Object, Date };
    vm.createContext(mainLibre(ctx));
    ['ecartesALEcran', 'freresDe', 'faitsDesFreres', 'sansBarresParalleles', 'horsDuMateriel', 'mesuresDuRemplacement', 'remplacantDuRefus', 'routinesQuiPortent', 'remplacantsDans', 'remplacerDansLesRoutines', 'nomsEnPhrase', 'entreGuillemets', 'proposerLeRefusAilleurs'].forEach((f) => vm.runInContext(extraire(f), ctx));
    vm.runInContext(/^ {2}var slugsDeLaRoutine = .*$/m.exec(APP)[0], ctx);
    return { j, ctx, demander: (refuses, id) => vm.runInContext('proposerLeRefusAilleurs(' + JSON.stringify(refuses) + ',' + JSON.stringify(id) + ')', ctx) };
  }
  test('elle nomme les séances du même dossier et ce que chacune recevrait, jamais un exercice déjà dedans ; l’autre dossier ne compte pas', () => {
    const b = bacAilleurs(); b.demander(['dc-barre'], 'a');
    expect(b.j.feuille.titre).toBe('Changer aussi les autres séances ?');
    expect(b.j.feuille.aide.length).toBe(3);                          // la machine est déjà dans C : les deux séances ne reçoivent pas la même chose
    expect(b.j.feuille.aide[0]).toBe('Je te conseille ces changements\u00a0: ce sont les mêmes muscles.');
    expect(b.j.feuille.aide[1]).toMatch(/^Corps entier B\u00a0: .+ à la place de Développé couché \(barre\)\.$/);
    expect(b.j.feuille.aide[2]).toMatch(/^Corps entier C\u00a0: .+ à la place de Développé couché \(barre\)\.$/);
    expect(b.j.feuille.libelleAnnuler).toBe('Non, seulement «\u00a0Corps entier A\u00a0»');
    expect(b.j.feuille.conseil).toBe(true);                            // « Oui » est la réponse conseillée : le bouton jaune
    expect(b.j.ecrites).toEqual([]);                                   // rien n'est écrit avant la réponse
  });
  test('« Oui » écrit ces séances, avec ce que la question avait dit ; séries et place gardées, la note de l’ancien exercice non', async () => {
    const b = bacAilleurs(); b.demander(['dc-barre'], 'a'); b.j.feuille.surConfirmer();
    await new Promise((r) => setTimeout(r, 0));
    const [liste] = b.j.ecrites;
    expect(liste.map((x) => x.rt.id)).toEqual(['b', 'c']);
    liste.forEach((x) => {
      const k = x.rt.exercices.findIndex((e) => e.exercise_slug === 'dc-barre'), neuve = x.voulues[k];
      expect(x.voulues.map((e) => e.exercise_slug)).not.toContain('dc-barre');
      expect(new Set(x.voulues.map((e) => e.exercise_slug)).size).toBe(2);
      expect([neuve.series.length, neuve.note, neuve.series[0].charge_kg]).toEqual([1, null, null]);
      expect(b.j.feuille.aide.join()).toContain(x.rt.nom + '\u00a0: ' + Modele.nommer(Modele.indexerExercices(CATALOGUE), neuve.exercise_slug));
    });
    expect(b.j.rendus).toBe(1);
  });
  test('la même chose partout : une seule phrase, qui dit pourquoi la question', () => {
    const b = bacAilleurs({ routines: PROGRAMME().slice(0, 2) }); b.demander(['dc-barre'], 'a');
    expect(b.j.feuille.aide).toMatch(/^Développé couché \(barre\) est encore dans «\u00a0Corps entier B\u00a0»\. Je te conseille d’y mettre Développé couché \(.+\) à la place\u00a0: ce sont les mêmes muscles\.$/);
  });
  test('le pourquoi du conseil est vrai : sans muscle principal en commun, « le plus proche », jamais « les mêmes muscles »', () => {
    const autres = PECS.map((e) => (e.slug === 'dc-barre' ? Object.assign({}, e, { muscles_primaires: ['ailleurs'] }) : e));
    const seule = bacAilleurs({ routines: PROGRAMME().slice(0, 2), catalogue: autres }); seule.demander(['dc-barre'], 'a');
    expect(seule.j.feuille.aide).toMatch(/à la place\u00a0: c’est l’exercice le plus proche\.$/);
    const deux = bacAilleurs({ catalogue: autres }); deux.demander(['dc-barre'], 'a');
    expect(deux.j.feuille.aide[0]).toBe('Je te conseille ces changements\u00a0: ce sont les exercices les plus proches.');
  });
  test('« Oui » écrit les séances du moment, pas celles lues à l’ouverture de la feuille (une synchronisation est passée)', () => {
    const b = bacAilleurs(); b.demander(['dc-barre'], 'a');
    const neuves = PROGRAMME(); b.ctx.routines = neuves; b.j.feuille.surConfirmer();
    expect(b.j.ecrites[0].map((x) => neuves.indexOf(x.rt))).toEqual([1, 2]);
  });
  test('« Non » n’écrit rien', () => { const b = bacAilleurs(); b.demander(['dc-barre'], 'a'); b.j.feuille.surAnnuler(); expect(b.j.ecrites).toEqual([]); });
  test('aucune question : exercice nulle part ailleurs, rien de refusé, « Juste un carnet »', () => {
    [[bacAilleurs(), ['curl']], [bacAilleurs(), []], [bacAilleurs({ intention: 'suivre' }), ['dc-barre']], [bacAilleurs({ routines: PROGRAMME().slice(0, 1).concat(PROGRAMME().slice(3)) }), ['dc-barre']]]
      .forEach(([b, refuses]) => { b.demander(refuses, 'a'); expect(b.j.feuille).toBeNull(); });
  });
});

describe('les gestes : le catalogue et « Machine prise » rangent les écartés en fin de liste', () => {
  // 126 (ES §7 quindecies.11) — le rangement (matériel, écartés) est un critère de `Routines.chercher` : l'app lui passe
  // ses options (`optionsDuCatalogue` : le matériel déclaré, les écartés), elle ne range plus après coup.
  function bacCatalogue(profil) {
    const ctx = { Profil, profil, faitsDuCatalogue: null, faits: { seancesParExercice: () => ({}), remplacementsDe: () => ({}) }, corpus: () => ({}), construit: null, brouillon: null, vues: { routine: { hidden: true } },
                  local: { alias: [] } };
    vm.createContext(mainLibre(ctx));
    ['ecartesALEcran', 'optionsDuCatalogue'].forEach((n) => vm.runInContext(extraire(n), ctx));
    return ctx;
  }
  const liste = [{ slug: 'a', nom: 'Aaa', equipement: 'machine' }, { slug: 'b', nom: 'Bbb', equipement: 'haltere' },
    { slug: 'c', nom: 'Ccc', equipement: 'machine' }];
  const rangee = (c) => slugs(Routines.chercher(liste, '', vm.runInContext('optionsDuCatalogue()', c)));

  test('sans matériel ni écarté : aucun rangement (comme avant)', () => {
    const o = vm.runInContext('optionsDuCatalogue()', bacCatalogue({ materiel: null }));
    expect([o.equipements, o.ecartes]).toEqual([null, []]);
    expect(rangee(bacCatalogue({ materiel: null }))).toEqual(['a', 'b', 'c']);
    expect(rangee(bacCatalogue(null))).toEqual(['a', 'b', 'c']);
  });

  test('⚠️ DISCRIMINANT — sans matériel mais avec un écarté : il passe en fin de liste (la sortie anticipée ne le saute pas)', () => {
    expect(rangee(bacCatalogue({ materiel: null, exercices_ecartes: ['a'] }))).toEqual(['b', 'c', 'a']);
  });

  test('avec matériel et écartés : ce qu’il a, ce qu’il n’a pas, puis les écartés', () => {
    // Maison, minimum : pas de machine ('a', 'c' passent après 'b') ; 'b' est écarté : il passe tout à la fin.
    expect(rangee(bacCatalogue({ materiel: 'maison_minimal', exercices_ecartes: ['b'] }))).toEqual(['a', 'c', 'b']);
    expect(rangee(bacCatalogue({ materiel: 'maison_minimal' }))).toEqual(['b', 'a', 'c']);
  });

  test('« Machine prise » en séance : l’écarté est le dernier frère, avec sa mention', () => {
    const ctx = {
      faits: { remplacementsDe: () => ({}) }, corpus: () => ({}), Profil, Modele, Generateur, Seance, profil: { materiel: null, exercices_ecartes: ['dc-halteres'] },
      local: { exercices: CATALOGUE },
      seance: { exercices: [{ exercise_slug: 'dc-barre', series: [] }] },
      faitsDesFreres: () => ({}), poserCran: () => {}, fermerVoile: () => {}, remplacerDansLaSeance: () => {}, demanderRemplacement: () => {}, construit: null, brouillon: null, vues: { routine: { hidden: true } }
    };
    vm.createContext(mainLibre(ctx));
    ['ecartesALEcran', 'sansBarresParalleles', 'horsDuMateriel', 'freresDe', 'cousinsDe', 'blocsPourPlusTard', 'vueMachinePrise'].forEach((n) => vm.runInContext(extraire(n), ctx));
    ctx.blocs = [{ exercices: [{ slug: 'dc-barre', nom: 'Développé couché (barre)', series: [] }] }];
    const v = vm.runInContext('vueMachinePrise(blocs, 0, 0)', ctx);
    expect(v.freres.map((f) => [f.nom, !!f.ecarte])).toEqual([
      ['Développé couché (machine)', false], ['Développé couché (Smith)', false], ['Développé couché (haltères)', true]]);
  });
});

// ═══ LA REVUE ADVERSE DE 60-4 : les trous de test ═══════════════════════════
describe('revue adverse — « Je n’en veux pas » : ce que les tests ne tenaient pas', () => {
  test('⚠️ DISCRIMINANT — tous les frères sont DÉJÀ dans la routine : aucun n’est pris, la feuille de « Remplacer » s’ouvre (le garde `deja_dans_la_seance`)', () => {
    const b = bac({ exercices: [
      exo('e0', 'dc-barre', [ligne('travail', 8, 80)]), exo('e1', 'dc-halteres', [ligne('travail', 8, 30)]),
      exo('e2', 'dc-machine', [ligne('travail', 8, 70)]), exo('e3', 'dc-smith', [ligne('travail', 8, 60)]) ] });
    b.appel('neVeutPasDansLEditeur(0)');
    expect(b.slugs()).toEqual(['dc-barre', 'dc-halteres', 'dc-machine', 'dc-smith']);       // rien n'est remplacé
    expect(b.ctx.__feuille.titre).toBe('Changer d’exercice');
    expect(b.noeud.hidden).toBe(true);
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.brouillon.refus).toEqual(['dc-barre']);                // écarté quand même
  });

  test('⚠️ DISCRIMINANT — « Je n’en veux pas » n’est dans AUCUN menu de séance (le bloc, le bloc d’un superset, l’exercice d’un superset)', () => {
    const menus = [
      (c) => Rendu().rendreFeuilleBloc(c, { superset: false, noms: 'Squat', surMachinePrise: () => {}, surRemplacer: () => {},
        surGrouper: () => {}, peutGrouper: true, surAjouterApres: () => {}, surReorganiser: () => {}, surProgression: () => {}, surSupprimer: () => {} }),
      (c) => Rendu().rendreFeuilleBloc(c, { superset: true, noms: 'Squat · Curl', surGrouper: () => {}, peutGrouper: false, surAjouterApres: () => {},
        surReorganiser: () => {}, surProgression: () => {}, surSupprimer: () => {} }),
      (c) => Rendu().rendreFeuilleExercice(c, { nom: 'Squat', surMachinePrise: () => {}, surRemplacer: () => {},
        surDegrouper: () => {}, surProgression: () => {}, surSupprimer: () => {} })
    ];
    menus.forEach((rendre) => {
      const cible = document.createElement('div');
      rendre(cible);
      expect(cible.querySelectorAll('button').length).toBeGreaterThan(3);
      expect(texte(cible)).not.toMatch(/n’en veux pas/);
    });
  });

  test('la phrase d’un geste précédent s’efface à l’ouverture du menu d’un exercice (elle ne reste pas sur un état qui a changé)', () => {
    const b = bac();
    b.appel('neVeutPasDansLEditeur(1)');
    expect(b.noeud.hidden).toBe(false);
    b.appel('ouvrirFeuilleExoRoutine(2)');
    expect(b.noeud.textContent).toBe('');
    expect(b.noeud.hidden).toBe(true);
  });

  test('la phrase est AU-DESSUS des exercices et collante (sous une longue routine, elle resterait hors de l’écran)', () => {
    const html = fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8');
    expect(html.indexOf('id="voix-routine"')).toBeGreaterThan(0);
    expect(html.indexOf('id="voix-routine"')).toBeLessThan(html.indexOf('id="exos-routine"'));
    expect(html).toMatch(/id="voix-routine" class="q-voix voix-collante"/);
    const css = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
    expect(css).toMatch(/\.voix-collante\{position:sticky;/);
  });
});

describe('revue adverse — le catalogue : la mention, la limite de 30, la remise à zéro', () => {
  const CAT = [];
  for (let i = 1; i <= 35; i++) CAT.push({ slug: 'curl' + i, nom: 'Curl ' + (i < 10 ? '0' : '') + i, equipement: 'haltere' });

  // 126 — le champ vide montre les suggestions (ES §7 quindecies.11) : la liste se lit en tapant « curl ».
  function bacCat(profil) {
    const rendus = [];
    const ctx = {
      Profil, Routines, Modele, profil, local: { exercices: CAT, alias: [] }, seance: null, vues: { seance: { hidden: true }, routine: { hidden: true } },
      brouillon: null, construit: null,
      faits: { seancesParExercice: () => ({ frais: 1 }), remplacementsDe: () => ({}) }, corpus: () => ({}),
      $: () => ({ value: 'curl', focus: () => {} }),
      Rendu: { rendreResultatsExo: (c, liste, choisir, ecartes) => rendus.push({ slugs: liste.map((x) => x.slug), ecartes }), message: () => {},
               rendreFiltresExo: () => {}, rendreOngletsExo: () => {} },
      // 67B — les filtres du catalogue (leurs tests : `v2-catalogue-filtres`).
      filtresCatalogue: { equipement: null, muscle: null }, FILTRES_CATALOGUE: { equipement: { tous: 'Tout le matériel', libelle: (c) => c }, muscle: { tous: 'Tous les muscles', libelle: (c) => c } }, descriptionExo: () => '', ouvrirChoixFiltre: () => {}, retirerFiltre: () => {},
      poserCran: () => {}, fermerVoile: () => {}, ouvrirVoile: () => {}, faitsDuCatalogue: { vieux: 1 }, contexteDuCatalogue: null,
      intentionCatalogue: { apres: null, remplace: null, apercu: null, rattacher: null }, rendus,
      indiceOuNul: (v) => (v === undefined || v === null ? null : v)
    };
    vm.createContext(mainLibre(ctx));
    ['ecartesALEcran', 'optionsDuCatalogue', 'contexteCatalogue', 'slugsDesLignes', 'mentionsExo', 'rendreCatalogue', 'ouvrirCatalogue']
      .forEach((n) => vm.runInContext(extraire(n), ctx));
    brancherRegroupements(ctx, vm, extraire);
    return ctx;
  }

  test('⚠️ DISCRIMINANT — le catalogue passe la liste des écartés au rendu (la mention « écarté » en dépend)', () => {
    const c = bacCat({ exercices_ecartes: ['curl3', 'curl9'] });
    vm.runInContext('rendreCatalogue()', c);
    expect(c.rendus[0].ecartes).toEqual(['curl3', 'curl9']);
    expect(c.rendus[0].slugs.indexOf('curl3')).toBe(-1);                   // rangé en fin de liste, donc hors des 30 premiers…
    expect(c.rendus[0].slugs.length).toBe(30);
  });

  test('⚠️ DISCRIMINANT — la limite de 30 s’applique APRÈS le rangement : un écarté reste TROUVABLE en tapant son nom, et sans écarté la liste d’avant', () => {
    // 126 — l'écarté est le premier critère de l'ordre de `Routines.chercher` (`options.ecartes`), avant la limite.
    const trente = Routines.chercher(CAT, 'curl', { ecartes: ['curl3'] });
    expect(trente.length).toBe(30);
    expect(slugs(trente)).not.toContain('curl3');                              // en fin de liste : hors des 30
    expect(slugs(Routines.chercher(CAT, 'Curl 03', { ecartes: ['curl3'] }))).toContain('curl3');   // …mais trouvable par son nom
    expect(slugs(Routines.chercher(CAT, 'curl', { ecartes: ['curl3'], limite: 100 })).slice(-1)).toEqual(['curl3']);
    expect(slugs(Routines.chercher(CAT, 'curl')).slice(0, 3)).toEqual(['curl1', 'curl2', 'curl3']);
  });

  test('l’ouverture du catalogue remet à zéro les exercices faits relevés (un balayage UNE FOIS par ouverture)', () => {
    const c = bacCat({ exercices_ecartes: ['curl3'] });
    vm.runInContext('ouvrirCatalogue(null, null)', c);
    // Remis à zéro puis relevé de nouveau (ici par la liste de l'ouverture) : jamais le relevé de la fois d'avant.
    expect(c.faitsDuCatalogue).toEqual({ frais: 1 });
  });
});
