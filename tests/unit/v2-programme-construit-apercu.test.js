//
// 60-4 (4/7) — L'APERÇU DU PROGRAMME CONSTRUIT ET SA CRÉATION (QUESTIONNAIRE-COACH-V2 §5 bis).
//
//   · le moteur : la cible de durée du programme (G8, MOTEUR §9.18) et le « ≈ 69 min » ;
//   · le générateur : « Remplacer » (SEULE la place change), les mentions sous un exercice, les phrases du haut ;
//   · le rendu : une carte par séance, le nom, la durée, la ligne « pourquoi », séries × reps, « Créer ce programme » ;
//   · les gestes (`app.js`, rejoués dans un bac `vm` avec les VRAIS modules) : RIEN n'est écrit à l'ouverture ;
//     « Je n'en veux pas » change une place et écrit l'écarté au geste ; « Créer » passe par le chemin de 8a (le
//     dossier « Mon programme », jamais de charge ni de chauffe), puis écrit le dossier et la date ; deux taps ne
//     créent pas deux fois ; une panne au milieu garde le même dossier et ne recrée rien.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const mainLibre = require('./helpers-main.js');
const path = require('path');
const vm = require('vm');
const R = require('./helpers-programmes-de-reference');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
const Routines = require('../../v2/js/routines.js');
const { baseDeRoutines } = require('./aide-base-routines.js');
const Profil = require('../../v2/js/profil.js');
const Generateur = require('../../v2/js/generateur.js');
require('../../v2/js/construction-par-cibles.js');
require('../../v2/js/equilibres.js');
const Construction = require('../../v2/js/construction.js');
// 99 — les jours prévus d'une routine du programme, lus sur le préfixe de son nom (MOTEUR §9.24, v2_084).
const Deraille = require('../../v2/js/deraille.js');
require('../../v2/js/rendu.js');
const Rendu = () => window.THRendu;

const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));
// 193-2 : ces tests éprouvent les gestes de l'aperçu sur le gabarit D'AVANT (`famille: false`), celui des 32 cas de 60-6 ; les familles de force
// ont les leurs (`v2-generateur-force.test.js`).
const cas = (id) => { const c = CAS.generer.find((x) => x.id === id); return c && Object.assign({}, c, { entree: Object.assign({}, c.entree, { famille: false }) }); };
const clone = (o) => JSON.parse(JSON.stringify(o));
const texte = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const NBSP = ' ';

// Le catalogue de l'app (slug, nom, mesure, équipement, muscles), tiré de celui du fichier de cas.
const CATALOGUE = Object.keys(CAS.catalogue).map((slug) => {
  const [equipement, primaires, secondaires] = CAS.catalogue[slug];
  return { slug, nom: slug.replace(/_/g, ' '), mesure: 'charge_reps', equipement,
           muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
});
const INDEX = Modele.indexerExercices(CATALOGUE);
const nom = (slug) => Modele.nommer(INDEX, slug);
const cat = () => {
  const c = {};
  CATALOGUE.forEach((e) => { c[e.slug] = { equipement: e.equipement, muscles_primaires: e.muscles_primaires.slice(),
                                           muscles_secondaires: e.muscles_secondaires.slice() }; });
  return c;
};

// ═══ LE MOTEUR ══════════════════════════════════════════════════════════════
describe('le moteur : la cible de durée du programme (G8) et le « ≈ N min »', () => {
  test('« C’est mon maximum », « Moins en ce moment » et « Ça varie » tiennent la durée déclarée ; « J’ai de la marge » ou rien : pas de raccourci', () => {
    expect(Moteur.cibleDuProgramme('max', 60)).toBe(60);
    expect(Moteur.cibleDuProgramme('moins', 45)).toBe(45);
    expect(Moteur.cibleDuProgramme('varie', 75)).toBe(75);
    expect(Moteur.cibleDuProgramme('marge', 60)).toBeNull();
    expect(Moteur.cibleDuProgramme(null, 60)).toBeNull();
    expect(Moteur.cibleDuProgramme(undefined, 60)).toBeNull();
  });

  test('il faut une durée déclarée valide (10 à 300, entière) ; « Juste un carnet » se tait', () => {
    expect(Moteur.cibleDuProgramme('max', null)).toBeNull();
    expect(Moteur.cibleDuProgramme('max', 5)).toBeNull();
    expect(Moteur.cibleDuProgramme('max', 301)).toBeNull();
    expect(Moteur.cibleDuProgramme('max', 62.5)).toBeNull();
    expect(Moteur.cibleDuProgramme('max', '75')).toBe(75);
    expect(Moteur.cibleDuProgramme('max', 60, 'entretien')).toBeNull();
    expect(Moteur.cibleDuProgramme('max', 60, 'progresser')).toBe(60);
  });

  test('« ≈ 69 min », insécables, arrondi à la minute comme les autres phrases de durée', () => {
    expect(Moteur.texteDureeCourte(4140)).toBe('≈' + NBSP + '69' + NBSP + 'min');
    expect(Moteur.texteDureeCourte(3610)).toBe('≈' + NBSP + '60' + NBSP + 'min');
    expect(Moteur.texteDureeEstimee(4140)).toBe('Environ 69 min (estimation)');
  });
});

// ═══ LE GÉNÉRATEUR : ce que le coach dit de l'aperçu ════════════════════════
describe('le générateur : « Remplacer », les mentions et les phrases', () => {
  const entree = () => Object.assign({ faits: {}, priorites: [], ecartes: [] }, clone(cas('neuf_4j_les_deux').entree));

  test('« Remplacer » : SEULE la place touchée change — les séries restent, les reps suivent le nouvel exercice, rien ne s’écarte', () => {
    const c = cat(), e = entree();
    const avant = Generateur.generer(c, e);
    const copie = clone(avant);
    const apres = Generateur.remplacePar(c, avant, e, 0, 0, 'developpe_couche_haltere');
    expect(avant).toEqual(copie);                                   // rien n'est modifié en place
    const x = apres[0].exercices[0], v = avant[0].exercices[0];
    expect(x.exercise_slug).toBe('developpe_couche_haltere');
    expect(x.series).toBe(v.series);
    expect(x.motif).toBe('couche');
    expect(x.reps).toBe(9);                                         // lourd seulement à la barre : un principal hors barre prend les reps d'un secondaire
    expect(v.reps).toBe(5);
    // Les autres places, les autres séances : identiques.
    expect(apres[0].exercices.slice(1)).toEqual(avant[0].exercices.slice(1));
    expect(apres.slice(1)).toEqual(avant.slice(1));
    expect(e.ecartes).toEqual([]);
  });

  test('un slug hors catalogue, une place inconnue : rien ne change', () => {
    const c = cat(), e = entree(), avant = Generateur.generer(c, e);
    expect(Generateur.remplacePar(c, avant, e, 0, 0, 'inconnu')).toEqual(avant);
    expect(Generateur.remplacePar(c, avant, e, 9, 0, 'developpe_couche_haltere')).toEqual(avant);
    expect(Generateur.remplacePar(c, avant, e, 0, 99, 'developpe_couche_haltere')).toEqual(avant);
  });

  test('les mentions sous un exercice : « demande une barre fixe » (hors des salles) ; plus de « sans série lourde · ton genou » (18/12/2026)', () => {
    const genou = { menager: ['genou'], materiel: 'salle_complete' };
    expect(Generateur.mentionsDeLigne({ motif: 'squat', barre_fixe: false }, genou)).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'squat' }, { menager: ['genou', 'dos'] })).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'hip_thrust' }, { menager: ['hanche'] })).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'tirage_vertical', barre_fixe: true }, { materiel: 'poids_du_corps' }))
      .toEqual(['demande une barre fixe']);
    expect(Generateur.mentionsDeLigne({ motif: 'tirage_vertical', barre_fixe: true }, { materiel: 'salle_complete' })).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'rowing', barre_fixe: true }, { materiel: 'poids_du_corps' }))
      .toEqual(['demande une barre fixe']);
    // R3 (60-5) : la condition est l'EXERCICE, jamais l'étiquette du matériel.
    expect(Generateur.mentionsDeLigne({ motif: 'tirage_vertical', barre_fixe: true }, { materiel: 'maison_equipee' })).toEqual(['demande une barre fixe']);
    expect(Generateur.mentionsDeLigne({ motif: 'tirage_vertical', barre_fixe: true }, { materiel: 'maison_minimal' })).toEqual(['demande une barre fixe']);
    expect(Generateur.mentionsDeLigne({ motif: 'tirage_vertical', barre_fixe: true }, { materiel: 'salle_basique' })).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'rowing', barre_fixe: false }, { materiel: 'maison_equipee' })).toEqual([]);
    expect(Generateur.mentionsDeLigne({ motif: 'rowing', barre_fixe: false }, { materiel: 'poids_du_corps' })).toEqual([]);
  });

  test('les phrases du haut : le nombre de séances, la barre fixe — au mot près ; aucune phrase de zone à ménager (18/12/2026)', () => {
    const c = cat();
    const e = Object.assign(entree(), { menager: ['genou'] });
    const rts = Generateur.generer(c, e);
    const p = Generateur.phrasesDeLApercu(rts, e, nom);
    expect(p.titre).toBe('4 séances par semaine.');
    expect(p).not.toHaveProperty('zones');
    expect(JSON.stringify(p)).not.toMatch(/ménages/);
    expect(p.barreFixe).toBe('');
    // Le total du programme, quand toutes les séances ne sont pas à créer.
    expect(Generateur.phrasesDeLApercu(rts.slice(2), e, nom, 4).titre).toBe('4 séances par semaine.');
  });

  test('la barre fixe : une phrase quand le programme contient une traction ou un rowing inversé, « demande » / « demandent »', () => {
    const c = cat();
    const e = Object.assign(clone(cas('neuf_3j_poids_du_corps').entree), { faits: {}, priorites: [], ecartes: [] });
    const rts = Generateur.generer(c, e);
    const p = Generateur.phrasesDeLApercu(rts, e, nom);
    const fixes = [];
    rts.forEach((rt) => rt.exercices.forEach((x) => { if (x.barre_fixe && fixes.indexOf(nom(x.exercise_slug)) < 0) fixes.push(nom(x.exercise_slug)); }));
    if (fixes.length) {
      expect(p.barreFixe).toBe(fixes.join(' et ') + (fixes.length > 1 ? ' demandent' : ' demande') +
        ' une barre fixe. Sans barre : touche-le, puis Remplacer.');
    } else {
      expect(p.barreFixe).toBe('');
    }
    expect(Generateur.phrasesDeLApercu(rts, Object.assign({}, e, { materiel: 'salle_complete' }), nom).barreFixe).toBe('');
  });

  // ═══ R3 (60-5) : LA BARRE FIXE SE DIT SELON L'EXERCICE, PAS SELON LE MATÉRIEL ══════════════════════════════
  // Les exercices qui demandent une barre (`demandeUneBarreFixe` : tractions, rowing inversé, et — 190 — le relevé de genoux
  // suspendu) : la phrase et la mention s'affichent dès que le programme en contient un, pour tout matériel sauf les deux
  // salles. Ces tests suivent les tractions : le relevé suspendu est écarté d'office (`SANS_RELEVE`), sauf là où il est le sujet.
  describe('la barre fixe : l’exercice présent décide, jamais l’étiquette du matériel (R3)', () => {
    const SANS_RELEVE = 'releve_de_genoux_suspendu';
    const avec = (materiel, extra) => {
      const e = Object.assign(clone(cas('neuf_4j_les_deux').entree), { faits: { tractions: 5 }, priorites: [], ecartes: [SANS_RELEVE] }, extra || {}, { materiel });
      return { e, rts: Generateur.generer(cat(), e) };
    };
    const fixes = (rts) => [].concat.apply([], rts.map((rt) => rt.exercices.filter((x) => x.barre_fixe).map((x) => x.exercise_slug)));

    test('⚠️ DISCRIMINANT — maison équipée avec une traction : la phrase, et la mention sous la ligne', () => {
      const { e, rts } = avec('maison_equipee');
      expect(fixes(rts)).toEqual(['tractions']);
      const p = Generateur.phrasesDeLApercu(rts, e, nom);
      expect(p.barreFixe).toBe(nom('tractions') + ' demande une barre fixe. Sans barre : touche-le, puis Remplacer.');
      const ligne = [].concat.apply([], rts.map((rt) => rt.exercices)).find((x) => x.exercise_slug === 'tractions');
      expect(Generateur.mentionsDeLigne(ligne, e)).toEqual(['demande une barre fixe']);
    });

    test('⚠️ DISCRIMINANT — maison équipée SANS traction (rowing aux haltères) : pas de phrase, pas de mention', () => {
      const { e, rts } = avec('maison_equipee', { ecartes: ['tractions', 'rowing_inverse', 'releve_de_genoux_suspendu'] });
      expect(fixes(rts)).toEqual([]);
      expect(Generateur.phrasesDeLApercu(rts, e, nom).barreFixe).toBe('');
      rts.forEach((rt) => rt.exercices.forEach((x) => expect(Generateur.mentionsDeLigne(x, e)).toEqual([])));
      const noms = [].concat.apply([], rts.map((rt) => rt.exercices.map((x) => x.exercise_slug)));
      expect(noms).toContain('rowing_haltere');
    });

    test('les salles : jamais, même avec une traction au programme', () => {
      ['salle_complete', 'salle_basique'].forEach((m) => {
        const { e, rts } = avec(m);
        expect(fixes(rts)).toContain('tractions');
        expect(Generateur.phrasesDeLApercu(rts, e, nom).barreFixe).toBe('');
        [].concat.apply([], rts.map((rt) => rt.exercices)).forEach((x) => expect(Generateur.mentionsDeLigne(x, e)).toEqual([]));
      });
    });

    test('poids du corps (rowing inversé + tractions) : « demandent », au pluriel — comme avant', () => {
      const { e, rts } = avec('poids_du_corps', { faits: {} });
      expect(fixes(rts).sort()).toEqual(['rowing_inverse', 'tractions']);
      expect(Generateur.phrasesDeLApercu(rts, e, nom).barreFixe).toBe(
        nom('rowing_inverse') + ' et ' + nom('tractions') + ' demandent une barre fixe. Sans barre : touche-le, puis Remplacer.');
    });

    test('⚠️ DISCRIMINANT (60-6, S5) — matériel non renseigné avec une traction : PAS de phrase, pas de mention', () => {
      [null, '', undefined].forEach((vide) => {
        const { e, rts } = avec(vide);
        expect(fixes(rts)).toEqual(['tractions']);                      // la traction est bien au programme : le chemin est joué
        expect(Generateur.phrasesDeLApercu(rts, e, nom).barreFixe).toBe('');
        [].concat.apply([], rts.map((rt) => rt.exercices)).forEach((x) => expect(Generateur.mentionsDeLigne(x, e)).toEqual([]));
      });
    });

    test('⚠️ DISCRIMINANT (60-6, S5) — les MÊMES routines avec « maison équipée » au lieu de « non renseigné » : la phrase se dit', () => {
      const { e, rts } = avec(null);
      expect(Generateur.phrasesDeLApercu(rts, e, nom).barreFixe).toBe('');
      const maison = Object.assign({}, e, { materiel: 'maison_equipee' });
      expect(Generateur.phrasesDeLApercu(rts, maison, nom).barreFixe).toContain('demande une barre fixe');
      const ligne = [].concat.apply([], rts.map((rt) => rt.exercices)).find((x) => x.exercise_slug === 'tractions');
      expect(Generateur.mentionsDeLigne(ligne, e)).toEqual([]);
      expect(Generateur.mentionsDeLigne(ligne, maison)).toEqual(['demande une barre fixe']);
    });

    test('une traction posée par « Remplacer » en maison équipée : la mention suit (l’exercice, pas la place)', () => {
      const { e, rts } = avec('maison_equipee', { ecartes: ['tractions', 'releve_de_genoux_suspendu'] });
      const i = rts[0].exercices.findIndex((x) => x.motif === 'tirage_vertical');
      const apres = Generateur.remplacePar(cat(), rts, e, 0, i, 'tractions');
      expect(apres[0].exercices[i].barre_fixe).toBe(true);
      expect(Generateur.mentionsDeLigne(apres[0].exercices[i], e)).toEqual(['demande une barre fixe']);
      expect(Generateur.phrasesDeLApercu(apres, e, nom).barreFixe).toContain(nom('tractions') + ' demande une barre fixe');
    });
  });
});

// ═══ LE RENDU ═══════════════════════════════════════════════════════════════
describe('le rendu de l’aperçu', () => {
  const vue = (extra) => Object.assign({
    titre: '4 séances par semaine.',
    voix: ['Je te propose tes charges à chaque séance. Touche un exercice pour le changer.', 'Tractions demande une barre fixe. Sans barre : touche-le, puis Remplacer.'],
    routines: [
      { nom: 'Haut A', duree: '≈' + NBSP + '69' + NBSP + 'min', pourquoi: 'Poitrine 10 · Dos 6 séries',
        exercices: [{ nom: 'Développé couché', series: '4' + NBSP + '×' + NBSP + '5', mentions: [], neuf: false },
                    { nom: 'Squat', series: '4' + NBSP + '×' + NBSP + '9', mentions: ['demande une barre fixe'], neuf: true }] },
      { nom: 'Bas A', duree: '≈' + NBSP + '50' + NBSP + 'min', pourquoi: '', exercices: [] }
    ],
    erreur: '', enCours: false, libelleCreer: 'Créer ce programme',
    surExercice: () => {}, surCreer: () => {}, surPasMaintenant: () => {}
  }, extra);

  test('la limite dépassée (R50-1) : sa phrase après la voix, puis complétée sur place, sans rien redessiner', () => {
    const cible = document.createElement('div');
    let poser = null;
    Rendu().rendreApercuProgramme(cible, Object.assign(vue(), { limite: (f) => { poser = f; f('Trop long.'); } }));
    const voix = Array.from(cible.querySelectorAll('.apercu-voix')), carte = cible.querySelector('.ap-routine');
    expect(texte(voix[voix.length - 1])).toBe('Trop long.');
    poser('Trop long. Avec 60 min, tout tient.');
    expect(texte(voix[voix.length - 1])).toBe('Trop long. Avec 60 min, tout tient.');
    expect(cible.querySelector('.ap-routine')).toBe(carte);
  });

  test('le titre, la voix du coach, une carte par séance, chaque exercice en bouton avec séries × reps', () => {
    const cible = document.createElement('div');
    Rendu().rendreApercuProgramme(cible, vue());
    expect(texte(cible.querySelector('.feuille-t'))).toBe('4 séances par semaine.');
    expect(Array.from(cible.querySelectorAll('.q-voix')).map(texte)).toEqual([
      'Je te propose tes charges à chaque séance. Touche un exercice pour le changer.',
      'Tractions demande une barre fixe. Sans barre : touche-le, puis Remplacer.']);
    const cartes = cible.querySelectorAll('.ap-routine');
    expect(cartes.length).toBe(2);
    expect(texte(cartes[0].querySelector('.ap-nom'))).toBe('Haut A');
    expect(cartes[0].querySelector('.ap-duree').textContent).toBe('≈' + NBSP + '69' + NBSP + 'min');
    expect(texte(cartes[0].querySelector('.ap-pourquoi'))).toBe('Poitrine 10 · Dos 6 séries');
    expect(cartes[1].querySelector('.ap-pourquoi')).toBeNull();
    const ex = cartes[0].querySelectorAll('.ap-ex');
    expect(Array.from(ex).map((b) => [texte(b.querySelector('.ap-ex-nom')), texte(b.querySelector('.ap-ex-series'))]))
      .toEqual([['Développé couché', '4 × 5'], ['Squat', '4 × 9']]);
    expect(texte(ex[1].querySelector('.ap-ex-mention'))).toBe('demande une barre fixe');
    expect(ex[1].classList.contains('neuf')).toBe(true);
    expect(ex[0].classList.contains('neuf')).toBe(false);
  });

  test('toucher un exercice rend ses indices ; « Créer ce programme » et « Pas maintenant » sont les deux boutons du pied', () => {
    const cible = document.createElement('div');
    const touches = []; let cree = 0, ferme = 0;
    Rendu().rendreApercuProgramme(cible, vue({ surExercice: (i, k) => touches.push([i, k]), surCreer: () => { cree++; },
      surPasMaintenant: () => { ferme++; } }));
    cible.querySelectorAll('.ap-routine')[0].querySelectorAll('.ap-ex')[1].click();
    expect(touches).toEqual([[0, 1]]);
    const pied = cible.querySelector('.feuille-menu');
    expect(Array.from(pied.querySelectorAll('button')).map(texte)).toEqual(['Créer ce programme', 'Pas maintenant']);
    pied.querySelectorAll('button')[0].click();
    pied.querySelectorAll('button')[1].click();
    expect([cree, ferme]).toEqual([1, 1]);
  });

  test('66D — « Ce que j’ai changé · N » : une ligne par changement, « Retirer » / « Remettre » rendent leur indice ; sans ligne, aucun bloc', () => {
    const cible = document.createElement('div');
    const touches = [];
    Rendu().rendreApercuProgramme(cible, vue({
      changements: { titre: 'Ce que j’ai changé · 1', lignes: [
        { texte: 'DOS A revient.', retire: false, libelle: 'Retirer' },
        { texte: 'Pectoraux : rien d’ajouté.', retire: true, libelle: 'Remettre' }] },
      surChangement: (n) => touches.push(n) }));
    const bloc = cible.querySelector('.ap-changements');
    expect(texte(bloc.querySelector('.ap-chg-titre'))).toBe('Ce que j’ai changé · 1');
    const lignes = bloc.querySelectorAll('.ap-chg');
    expect(Array.from(lignes).map((l) => [texte(l.querySelector('.ap-chg-texte')), texte(l.querySelector('button')),
      l.classList.contains('retire')])).toEqual([['DOS A revient.', 'Retirer', false], ['Pectoraux : rien d’ajouté.', 'Remettre', true]]);
    lignes[1].querySelector('button').click();
    lignes[0].querySelector('button').click();
    expect(touches).toEqual([1, 0]);
    // Le bloc vient après la voix et avant les cartes.
    const ordre = Array.from(cible.children).map((n) => n.className);
    expect(ordre.indexOf('ap-changements')).toBeGreaterThan(ordre.lastIndexOf('q-voix apercu-voix'));
    expect(ordre.indexOf('ap-changements')).toBeLessThan(ordre.indexOf('apercu-programme'));
    const sans = document.createElement('div');
    Rendu().rendreApercuProgramme(sans, vue({ changements: null }));
    expect(sans.querySelector('.ap-changements')).toBeNull();
    Rendu().rendreApercuProgramme(sans, vue({ changements: { titre: 'Ce que j’ai changé · 0', lignes: [] } }));
    expect(sans.querySelector('.ap-changements')).toBeNull();
  });

  test('66D — une séance reprise porte « ◆ reprise » (hors du nom) ; deux voisins au même `paire` : un bloc « Superset », les indices gardés', () => {
    const cible = document.createElement('div');
    const touches = [];
    const ex = (nom, paire, neuf) => ({ nom, series: '3' + NBSP + '×' + NBSP + '10', mentions: [], neuf: !!neuf, paire });
    Rendu().rendreApercuProgramme(cible, vue({
      routines: [{ nom: 'DOS B', reprise: true, duree: '≈' + NBSP + '51' + NBSP + 'min', pourquoi: '',
        exercices: [ex('Tractions', null), ex('Rowing poulie assis', 1), ex('Développé couché haltère', 1, true),
                    ex('Extension triceps poulie', null, true), ex('Curl', 2)] }],
      surExercice: (i, k) => touches.push([i, k]) }));
    const carte = cible.querySelector('.ap-routine');
    expect(texte(carte.querySelector('.ap-nom'))).toBe('DOS B');
    expect(texte(carte.querySelector('.ap-reprise'))).toBe('◆ reprise');
    const paires = carte.querySelectorAll('.ap-paire');
    expect(paires.length).toBe(1);                          // le « Curl » seul de son groupe n'est pas une paire
    expect(texte(paires[0].querySelector('.ap-paire-t'))).toBe('Superset');
    expect(Array.from(paires[0].querySelectorAll('.ap-ex-nom')).map(texte)).toEqual(['Rowing poulie assis', 'Développé couché haltère']);
    expect(paires[0].querySelectorAll('.ap-ex')[1].classList.contains('neuf')).toBe(true);
    expect(Array.from(carte.querySelectorAll('.ap-ex-nom')).map(texte)).toEqual(['Tractions', 'Rowing poulie assis',
      'Développé couché haltère', 'Extension triceps poulie', 'Curl']);
    paires[0].querySelectorAll('.ap-ex')[1].click();
    carte.querySelectorAll('.ap-ex')[3].click();
    expect(touches).toEqual([[0, 2], [0, 3]]);
    const sansReprise = document.createElement('div');
    Rendu().rendreApercuProgramme(sansReprise, vue());
    expect(sansReprise.querySelector('.ap-reprise')).toBeNull();
    expect(sansReprise.querySelector('.ap-paire')).toBeNull();
  });

  test('02/01/2027 — la paire porte son geste dans sa séance : aucun bloc en haut ; séparée, le même cadre éteint, la question sous elle, la paire reste sous le doigt', () => {
    const cible = document.createElement('div'), fen = document.createElement('div');
    fen.className = 'fen'; fen.appendChild(cible); document.body.appendChild(fen);
    const gestes = [];
    const ex = (nom, plus) => Object.assign({ nom, series: '3 × 10', mentions: [] }, plus);
    const dessiner = (separes) => Rendu().rendreApercuProgramme(cible, vue({
      surSupersets: (cle) => { gestes.push(cle); dessiner(true); },
      routines: [{ nom: 'A', duree: '', pourquoi: '', exercices: separes
        ? [ex('Curl', { paire: 'p', superset: { id: 'p', etat: 'separes', titre: 'Séparés', detail: null, boutons: [{ cle: 'r', libelle: 'Remettre' }] } }),
           ex('Extension', { paire: 'p', question: { id: 'p', texte: 'Pourquoi ? (facultatif)', boutons: [{ cle: 'q', libelle: 'Trop loin' }] },
             notes: [{ id: 'n', etat: 'note', titre: 'X et y : séparés', boutons: [{ cle: 'rn', libelle: 'Remettre' }] }] })]
        : [ex('Curl', { paire: 1, superset: { id: 'p', etat: 'ensemble', titre: 'Superset', detail: '≈ 3 min de moins', boutons: [{ cle: 's', libelle: 'Les séparer' }] } }), ex('Extension', { paire: 1 })] }] }));
    dessiner(false);
    expect(cible.querySelector('.ap-changements')).toBeNull();
    expect(Array.from(cible.querySelectorAll('.ap-paire-tete > *')).map(texte)).toEqual(['Superset· ≈ 3 min de moins', 'Les séparer']);
    cible.querySelector('.ap-paire-geste').click();
    expect(gestes).toEqual(['s']);
    expect(Array.from(cible.querySelectorAll('.ap-paire.separes')).map((p) => Array.from(p.querySelectorAll('.ap-paire-t,.ap-paire-d,.ap-ex-nom,.ap-paire-geste')).map(texte)))
      .toEqual([['Séparés', 'Remettre', 'Curl', 'Extension', 'Pourquoi ? (facultatif)', 'Trop loin'], ['X et y : séparés', 'Remettre']]);
    expect(texte(document.activeElement)).toBe('Remettre');
    fen.remove();
  });

  test('66D — le bouton « Retirer » se touche au doigt (44 px), et les styles de l’aperçu v2 existent', () => {
    const css = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
    expect(css).toMatch(/\.ap-chg-geste\{[^}]*min-height:44px/);
    expect(css).toMatch(/\.ap-paire-geste\{[^}]*min-height:44px/);
    ['.ap-changements{', '.ap-chg.retire{', '.ap-reprise{', '.ap-paire{', '.ap-paire-t{', '.ap-ex.neuf .ap-ex-nom::before{']
      .forEach((sel) => expect([sel, css.indexOf(sel) >= 0]).toEqual([sel, true]));
  });

  test('pendant l’écriture : « Création… », éteint ; l’erreur est dite', () => {
    const cible = document.createElement('div');
    Rendu().rendreApercuProgramme(cible, vue({ enCours: true, erreur: 'Pas de réseau : rien n’a été enregistré.' }));
    const creer = cible.querySelector('.apercu-creer');
    expect(texte(creer)).toBe('Création…');
    expect(creer.disabled).toBe(true);
    expect(texte(cible.querySelector('.erreur'))).toBe('Pas de réseau : rien n’a été enregistré.');
    expect(cible.querySelector('.erreur').getAttribute('role')).toBe('alert');
  });
});

// ═══ LES GESTES (`app.js`) ══════════════════════════════════════════════════
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(n) {
  const m = APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + n);
  return m[0];
}
const FONCTIONS = ['gardesDuProgramme', 'freresDe', 'cousinsDe', 'brouillonDeStructure', 'routineArrivee', 'userId', 'creerDansUnDossier', 'ouvrirBibliothequeSur',
  'nomsReserves', 'messageVerdict', 'gardeMesReculs',
  'profilDuProgramme', 'champsEnAttente', 'ecrireLesReponsesEnAttente', 'poserPourLeProgramme', 'oublierLApercu', 'garderMesChoix', 'mettrePartout', 'remettreLeModele', 'voirDansLApercu',
  'entreeDuProgramme', 'programmeEnPlusDeTemps', 'aUnHistorique', 'habitudesDuProgramme', 'construitDuNeuf', 'cleDeLEssai', 'reprendreUnEssai', 'garderLaCreationEntamee', 'cibleDuProgrammeConstruit', 'fichesDe', 'structureDuProgramme', 'parSerieDeConstruction', 'finirLAssemblage', 'remedeDuProgramme', 'essayerUnRemede', 'assemblerLeProgramme',
  'basculerChangement', 'gererLesSupersets', 'ligneDeRetouche', 'deduiteDuProgramme', 'ctxDeConstruction', 'lectureDuProgramme', 'structureDuBrouillon',
  'departRecentDe', 'zoneEcriteDeLaLigne', 'seriesFois', 'rendreApercuDuProgramme', 'ouvrirApercuProgramme', 'ouvrirExerciceDuProgramme',
  'cardioAProposer', 'cardioLaisse', 'enleverLeCardio', 'ecarterDansLeProgramme', 'placesAChanger', 'sansToucherAuxCreees', 'ecarterUnePlace', 'phraseDuRefus', 'nomsEnPhrase', 'entreGuillemets', 'remplacerDansLeProgramme', 'poserDansLeProgramme', 'versLeCatalogueDuProgramme',
  'creerLeProgramme', 'blocsQueLeProgrammeArrete', 'blocsEnCours', 'creerLaPhaseDuProgramme', 'phaseDuProgramme', 'ecartesALEcran', 'champsDesRefus',
  'reponsesDesCartes', 'contexteDesReponses', 'cartesSansLeJournal', 'noterLeJournalDuProgramme', 'tractionsDans', 'proposerLaFigure', 'figuresSansJournal', 'faitsDeLaPriorite', 'dossierSuivi', 'routinesDuProgramme', 'programmeActuelEnSlugs', 'versionsGardees', 'phraseDesTractionsAPoser', 'proposerLaSuiteDuProgramme', 'proposerLesTractions', 'aDesSeries', 'estUneBarre', 'prioritesSansEffet', 'musclesLaisses', 'barresSansJournal', 'prioritesAMontrer', 'prioriteEnCours', 'musclesEnCours', 'musclesMontres', 'prioriteMontree'];

function bac(options) {
  const o = options || {};
  const journal = { feuilles: [], voile: 0, ferme: 0, saisie: 0, chargements: 0,
                    profil: [], catalogue: [], confirmer: [], choix: [], machine: [], rendreSaisie: 0, blocs: [], arrets: [], apres: [] };
  // Les routines écrites, dans l'ordre où elles arrivent en base.
  const base = baseDeRoutines({
    liste: (o.routines || []).map((r) => ({ id: r.id, nom: r.nom, dossier: r.dossier, rang: r.rang })),
    avant: () => !!(o.panne && o.panne(journal.routines.length)), apres: (n) => !!(o.reponsePerdue && o.reponsePerdue(n))
  });
  Object.defineProperties(journal, {
    routines: { get: () => base.reussies },
    exercices: { get: () => base.reussies.map((r) => r.routine_exercises) },
    series: { get: () => [].concat.apply([], journal.exercices).map((e) => e.routine_sets) },
    seriesDe: { get: () => { const m = {}; [].concat.apply([], journal.exercices).forEach((e) => { m[e.id] = e.routine_sets; }); return m; } }
  });
  const Donnees = base.ecrivain;
  const profil = Object.assign({ seances_par_semaine: 4, objectif: 'les_deux', phase: null, materiel: 'salle_complete',
    priorites: null, zones_a_menager: null, exercices_ecartes: null, temps_reponse: null, duree_seance_min: null,
    intention: 'progresser' }, o.profil || {});
  const ctx = {
    Equilibres: global.THEquilibres, CARDIO_FACULTATIF: 'cardio_facultatif', repondreALaCarte: async (cle, r) => { (journal.reponses || (journal.reponses = [])).push([cle, r]); },
    JournalSeances: require('../../v2/js/journal-seances.js'), Priorite: require('../../v2/js/priorite.js'), Routines, Modele, Moteur, Profil, Plan: require('../../v2/js/plan.js'), Construction, Generateur: o.generateur || GENERATEUR_D_AVANT, Donnees, Deraille,
    Seance: o.freres ? { freresProposes: () => o.freres.map((f) => Object.assign({ deja_dans_la_seance: false }, f)), foisChoisi: () => 0, phraseDeLHabitude: () => null } : { freresProposes: () => [], foisChoisi: () => 0, phraseDeLHabitude: () => null },
    Rendu: {
      rendreApercuProgramme: (c, v) => { journal.feuilles.push(v); ctx.__vue = v; },
      rendreFeuilleChoix: (c, v) => { journal.choix.push(v); ctx.__choix = v; },
      rendreFeuilleMachinePrise: (c, v) => { journal.machine.push(v); ctx.__machine = v; },
      rendreFeuilleConfirmer: (c, v) => { journal.confirmer.push(v); }
    },
    // 66D — sans historique par défaut (`habitudes` nul) : le gabarit, comme en 60-4.
    reponsesEnAttente: null, TOUCHER_L_APERCU: /var TOUCHER_L_APERCU = '([^']+)'/.exec(APP)[1], FichesMachines: require('../../v2/js/fiches-machines.js'),
    lireSilhouette: () => null, imageDuGeste: (s, d) => d + '/' + s, quitterLeGeste: () => {}, rendreLeGesteDansLaFeuille: (exo, retour) => { journal.geste = { exo, retour }; },
    faits: { seancesDEntrainement: () => o.seances || [], versionGardee: () => null, essaiAZero: () => null, cardioACote: () => o.cardioACote || 0, remplacementsDe: () => ({}), historiqueDesExercices: () => (o.faits || {}), sansLesBarresQuittees: (c, l) => l, recentsDesExercices: () => (o.recents || {}), faitsDesMarches: () => ({}), marchesTenues: () => (o.marchesTenues || o.faits || {}), habitudes: () => o.habitudes || null,
             programmeDeduit: () => o.deduit || [], derniereSeance: () => o.derniere || null,
             datesDeLaFenetre: () => o.fenetre || null },
    Semaine: globalThis.THSemaine, Periode: globalThis.THPeriode,
    Questionnaire: { joursValides: (n) => typeof n === 'number' && n >= 2 && n <= 6 && Math.floor(n) === n,
      // lot 5, n° 5 : la phrase est celle de `THQuestionnaire` (la source unique) ; ce test la compare à la vraie plus bas
      phraseDeLaPremiereSeance: (avec) => require('../../v2/js/questionnaire.js').phraseDeLaPremiereSeance(avec) },
    volumeDuCoach: () => o.volume || {},
    corpus: () => ({}),
    sportDeLaPersonne: () => o.sport || null,
    catalogueIndexe: () => INDEX,
    local: { pesees: [], exercices: o.catalogueVide ? [] : CATALOGUE, blocs: o.blocs || [] },
    jourDuJour: () => '2026-11-02',
    questionDEffort: (q) => (o.effort ? { choix: q.choix || 'garder', bloc: q.bloc } : null),
    arreterLeBloc: async (b) => { journal.arrets.push(b.id); ctx.local.blocs = ctx.local.blocs.map((x) => (x.id === b.id ? Object.assign({}, x, { statut: 'arrete' }) : x)); },
    creerBloc: async (b) => { if (o.panneBloc) throw new Error('Failed to fetch'); journal.blocs.push(b); },
    profil,
    // Le vrai `poserProfil` met `profil` à jour AVANT son premier `await` et ne rejette jamais : hors ligne, l'envoi
    // échoue et le drapeau reste levé, mais l'état local garde le geste.
    poserProfil: (champs) => {
      journal.profil.push(clone(champs));
      Object.assign(ctx.profil, champs);
      return Promise.resolve();
    },
    routines: o.nonLues ? [] : (o.routines || []).slice(),
    etatRoutines: o.nonLues ? { code: 'echec', message: 'Pas de réseau.' } : { code: 'ok' },
    adopterLaRoutineEcrite: async () => {},
    chargerRoutines: async () => {
      journal.chargements++;
      if (o.chargementHS && o.chargementHS()) { ctx.etatRoutines = { code: 'echec', message: 'Pas de réseau.' }; return false; }
      if (o.retenirRechargement && journal.chargements > 0) await new Promise((r) => { ctx.__lacher = r; });
      ctx.etatRoutines = { code: 'ok' };
      ctx.routines = (o.routines || []).concat(journal.routines.map((l) => Object.assign({}, l, { exercices: Routines.exercicesDeLaBase(l) })));
      return true;
    },
    sessionActive: { user: { id: 'u1' } },
    uuid: () => 'id-' + Math.random().toString(16).slice(2),
    enregistrementEnCours: false,
    construit: null,
    DOSSIER_DU_PROGRAMME: /var DOSSIER_DU_PROGRAMME = '([^']+)'/.exec(APP)[1],
    faitsDesFreres: () => ({}),
    horsDuMateriel: () => null,
    ouvrirCatalogue: (a, r, apercu) => { journal.catalogue.push({ a, r, apercu }); ctx.__catalogue = apercu; },
    $: (id) => ({ id, querySelectorAll: () => [] }),
    voileOuvert: null,
    ouvrirVoile: (noeud, apres) => { journal.voile++; ctx.voileOuvert = noeud; ctx.__apres = apres; },
    poserCran: () => {}, fermerVoile: () => { journal.ferme++; ctx.voileOuvert = null; const a = ctx.__apres; ctx.__apres = null; if (a) a(); },
    dossiersReplies: {}, memoriserDossiersReplies: () => {},
    afficherSaisie: async () => { journal.saisie++; },
    rendreSaisie: () => { journal.rendreSaisie++; },
    vues: { saisie: { hidden: false }, routine: { hidden: true } }, brouillon: null,
    seance: null,
    chargesDeDepartDuQuestionnaire: [],
    chauffesPrevuesDeLaRoutine: () => [],
    parSerieDeLaPersonne: () => null,
    proposerLeSport: () => { journal.sport = (journal.sport || 0) + 1; }, setTimeout: (f) => f(), ecritureDesSeances: null,   // « Un autre sport à côté » : la feuille d'après
    cardioDuProgramme: () => ({ jours: [], semaines: {} }),   // 199 : un fait lu dans les séances ; ce harnais n'en a pas
    // Ce que l'aperçu remet à après le dessin : gardé ici, joué par `apresLeDessin()`.
    racine: { requestAnimationFrame: (f) => f() }, setTimeout: (f) => { journal.apres.push(f); },
    Date, Math, Promise, Object
  };
  vm.createContext(mainLibre(ctx));
  FONCTIONS.forEach((f) => vm.runInContext(extraire(f), ctx));
  // L'historique vide : le nombre de tractions est celui du profil.
  if (o && o.tractions !== undefined) { ctx.nombreDeTractions = () => o.tractions; ctx.faitDesLestees = () => false; ctx.ouvrirLaPriorite = () => { journal.feuilleDesTractions = true; }; }
  return { ctx, journal, base, vue: () => ctx.__vue, appel: (code) => vm.runInContext(code, ctx) };
}

// 193-2 : l'app construit Force et Les deux (avec barre) par les familles ; ce harnais éprouve les gestes de l'aperçu sur le gabarit d'avant.
const GENERATEUR_D_AVANT = Object.assign({}, Generateur, {
  generer: (c, e) => Generateur.generer(c, Object.assign({}, e, { famille: false }))
});

const NOMS_4J = ['Haut A, surtout pectoraux', 'Bas A, surtout quadriceps', 'Haut B, surtout épaules', 'Bas B, surtout fessiers et ischios'];

describe('les gestes : ouvrir l’aperçu', () => {
  test('les 4 séances du générateur, leur nom, leur ligne « pourquoi » (celle du fichier de cas) ; RIEN n’est écrit', async () => {
    const b = bac({ profil: { objectif: 'les_deux' } });
    await b.appel('ouvrirApercuProgramme()');
    const v = b.vue();
    expect(v.titre).toBe('Ton programme de départ : 4 séances par semaine.');
    expect(v.routines.map((r) => r.nom)).toEqual(NOMS_4J);
    const attendu = R.reference().gabarit.neuf_4j_les_deux;
    expect(v.routines.map((r) => r.pourquoi)).toEqual(attendu.map((r) => r.pourquoi));
    expect(v.routines[0].exercices.map((x) => x.nom)).toEqual(attendu[0].exercices.map((e) => nom(e.exercise_slug)));
    expect(v.routines[0].exercices[0].series).toBe('4' + NBSP + '×' + NBSP + '5');
    expect(v.routines.every((r) => /^≈ \d+ min$/.test(r.duree))).toBe(true);
    expect(v.libelleCreer).toBe('Créer ce programme');
    // Lot 5, n° 5 : sans historique, l'aperçu dit la même chose que le récapitulatif (on ne « propose » pas une charge qu'on n'a pas).
    expect(v.voix.slice(0, 2)).toEqual(['À ta première séance, on trouve ta charge ensemble. Tu peux toujours taper autre chose.', 'Touche un nom pour changer l’exercice, l’image pour voir le geste.']);
    expect(v.voix.join(' ')).not.toMatch(/Je te propose tes charges/);
    expect(b.journal.voile).toBe(1);
    expect(b.journal.routines).toEqual([]);
    expect(b.journal.profil).toEqual([]);
  });

  test('les jours viennent du profil (bornés) : 6 jours, 2 jours ; sans réponse, 3', async () => {
    for (const [jours, attendu] of [[6, 6], [2, 2], [9, 6], [1, 2], [null, 3]]) {
      const b = bac({ profil: { seances_par_semaine: jours } });
      await b.appel('ouvrirApercuProgramme()');
      expect(b.vue().routines.length).toBe(attendu);
    }
  });

  test('un exercice écarté du profil n’est pas proposé', async () => {
    const b = bac({ profil: { exercices_ecartes: ['developpe_couche_barre'] } });
    await b.appel('ouvrirApercuProgramme()');
    const noms = [].concat.apply([], b.vue().routines.map((r) => r.exercices.map((x) => x.nom)));
    expect(noms).not.toContain(nom('developpe_couche_barre'));
  });

  test('le catalogue n’est pas arrivé : on ne montre pas un programme vide', async () => {
    const b = bac({ catalogueVide: true });
    await b.appel('ouvrirApercuProgramme()');
    expect(b.journal.feuilles).toEqual([]);
    expect(b.journal.confirmer.length).toBe(1);
    expect(b.journal.confirmer[0].titre).toBe('Le catalogue arrive');
    expect(b.ctx.construit).toBeNull();
  });

  test('« Pas maintenant » ferme sans rien écrire', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surPasMaintenant();
    expect(b.ctx.construit).toBeNull();
    expect(b.journal.routines).toEqual([]);
    expect(b.journal.profil).toEqual([]);
  });
});

describe('les gestes : le niveau, les 2 jours et la priorité « Tronc » (60-6)', () => {
  const noms = (b) => [].concat.apply([], b.vue().routines.map((r) => r.exercices.map((x) => x.nom)));
  const ouvrir = async (profil) => {
    const b = bac({ profil });
    await b.appel('ouvrirApercuProgramme()');
    return b;
  };

  test('⚠️ DISCRIMINANT — « moins d’un an » : ni tractions ni relevé de genoux suspendu ; « 1 à 3 ans » : ils reviennent', async () => {
    const debutant = noms(await ouvrir({ seances_par_semaine: 3, objectif: 'forme', anciennete: 'moins_1_an' }));
    expect(debutant).not.toContain(nom('tractions'));
    expect(debutant).not.toContain(nom('releve_de_genoux_suspendu'));
    const assidu = noms(await ouvrir({ seances_par_semaine: 3, objectif: 'forme', anciennete: '1_a_3_ans' }));
    // 23/12 : les tractions ne viennent que si l'historique en montre ; le relevé, lui, revient avec l'ancienneté.
    expect(assidu).not.toContain(nom('tractions'));
    expect(assidu).toContain(nom('releve_de_genoux_suspendu'));
  });

  test('l’ancienneté non répondue n’est pas « débutant »', async () => {
    const nulle = noms(await ouvrir({ seances_par_semaine: 3, objectif: 'forme', anciennete: null }));
    expect(nulle).toContain(nom('releve_de_genoux_suspendu'));
  });

  test('un débutant qui a déjà fait les tractions les garde', async () => {
    const b = bac({ profil: { seances_par_semaine: 4, objectif: 'muscle', anciennete: 'moins_1_an' }, faits: { tractions: 20 } });
    await b.appel('ouvrirApercuProgramme()');
    expect(noms(b)).toContain(nom('tractions'));
  });

  test('« Je n’en veux pas » sur le tirage d’un débutant ne donne jamais des tractions', async () => {
    const b = await ouvrir({ seances_par_semaine: 3, objectif: 'forme', anciennete: 'moins_1_an' });
    const r = b.vue().routines.findIndex((rt) => rt.exercices.some((x) => x.nom === nom('tirage_poitrine_poulie')));
    const k = b.vue().routines[r].exercices.findIndex((x) => x.nom === nom('tirage_poitrine_poulie'));
    expect(r).toBeGreaterThanOrEqual(0);
    b.vue().surExercice(r, k);
    b.ctx.__choix.surChoix('refuser');
    expect(noms(b)).not.toContain(nom('tractions'));
    expect(b.vue().routines[r].exercices[k].nom).not.toBe(nom('tirage_poitrine_poulie'));
  });

  test('2 jours : « Corps entier A » et « Corps entier B », du couché dans les deux', async () => {
    const b = await ouvrir({ seances_par_semaine: 2, objectif: 'force' });
    const rts = b.vue().routines;
    expect(rts.map((r) => r.nom)).toEqual(['Corps entier A', 'Corps entier B']);
    rts.forEach((r) => expect(r.exercices.some((x) => /developpe couche/.test(x.nom) && !/incline/.test(x.nom))).toBe(true));
  });

  test('la priorité « Tronc » : plus de séries d’abdos dans la semaine qu’avec aucune priorité', async () => {
    const ABDOS = [nom('releve_de_genoux_suspendu'), nom('crunch_poulie')];
    const abdos = (b) => b.vue().routines.reduce((t, r) => t + r.exercices.filter((x) => ABDOS.includes(x.nom)).reduce((a, x) => a + parseInt(x.series, 10), 0), 0);
    const avec = await ouvrir({ seances_par_semaine: 4, objectif: 'muscle', priorites: ['tronc'] });
    const sans = await ouvrir({ seances_par_semaine: 4, objectif: 'muscle' });
    expect(abdos(avec)).toBeGreaterThan(abdos(sans));
  });
});

describe('les gestes : le temps (G8)', () => {
  const duree = (v) => v.routines.map((r) => Number(/(\d+)/.exec(r.duree)[1]));
  const series = (v) => v.routines.map((r) => r.exercices.reduce((t, x) => t + Number(/^(\d+)/.exec(x.series)[1]), 0));

  test('« J’ai de la marge » : rien n’est raccourci, même avec une durée déclarée', async () => {
    const a = bac({ profil: { temps_reponse: 'marge', duree_seance_min: 30 } });
    await a.appel('ouvrirApercuProgramme()');
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    expect(series(a.vue())).toEqual(series(b.vue()));
    expect(duree(a.vue())).toEqual(duree(b.vue()));
  });

  test('« C’est mon maximum » + 45 min : chaque séance passe par le raccourci — moins de séries, jamais plus longue, les muscles gardés', async () => {
    const plein = bac();
    await plein.appel('ouvrirApercuProgramme()');
    const court = bac({ profil: { temps_reponse: 'max', duree_seance_min: 45 } });
    await court.appel('ouvrirApercuProgramme()');
    const d0 = duree(plein.vue()), d1 = duree(court.vue());
    d1.forEach((m, i) => { expect(m).toBeLessThanOrEqual(d0[i]); });
    expect(d1.some((m, i) => m < d0[i])).toBe(true);
    expect(series(court.vue()).reduce((a, c) => a + c, 0)).toBeLessThan(series(plein.vue()).reduce((a, c) => a + c, 0));
    expect(court.vue().routines.length).toBe(4);
    // Chaque séance garde son premier exercice (jamais retiré).
    court.vue().routines.forEach((r, i) => { expect(r.exercices[0].nom).toBe(plein.vue().routines[i].exercices[0].nom); });
  });

  test('« Moins en ce moment » et « Ça varie » raccourcissent de même ; sans durée déclarée, jamais', async () => {
    for (const t of ['moins', 'varie']) {
      const plein = bac();
      await plein.appel('ouvrirApercuProgramme()');
      const court = bac({ profil: { temps_reponse: t, duree_seance_min: 45 } });
      await court.appel('ouvrirApercuProgramme()');
      expect(series(court.vue()).reduce((a, c) => a + c, 0)).toBeLessThan(series(plein.vue()).reduce((a, c) => a + c, 0));
    }
    const sans = bac({ profil: { temps_reponse: 'max', duree_seance_min: null } });
    await sans.appel('ouvrirApercuProgramme()');
    const plein = bac();
    await plein.appel('ouvrirApercuProgramme()');
    expect(series(sans.vue())).toEqual(series(plein.vue()));
  });

  test('« Juste un carnet » : le coach se tait, rien n’est raccourci', async () => {
    const carnet = bac({ profil: { temps_reponse: 'max', duree_seance_min: 30, intention: 'entretien' } });
    await carnet.appel('ouvrirApercuProgramme()');
    const plein = bac();
    await plein.appel('ouvrirApercuProgramme()');
    expect(series(carnet.vue())).toEqual(series(plein.vue()));
  });
});

describe('les gestes : « Je n’en veux pas »', () => {
  const ouvrir = async (options) => {
    const b = bac(options);
    await b.appel('ouvrirApercuProgramme()');
    return b;
  };

  test('toucher un exercice ouvre la feuille : « Je n’en veux pas », « Remplacer », « Annuler » — les phrases de la spec', async () => {
    const b = await ouvrir();
    b.vue().surExercice(0, 0);
    const c = b.ctx.__choix;
    expect(c.titre).toBe(nom('developpe_couche_barre'));
    expect(c.aide).toBe('Haut A, surtout pectoraux · 4' + NBSP + '×' + NBSP + '5');
    expect(c.options.map((o) => [o.cle, o.libelle, o.sous])).toEqual([
      ['refuser', 'Je n’en veux pas', 'Je le remplace par un exercice du même mouvement, et je ne te le proposerai plus.'],
      ['remplacer', 'Remplacer', 'Tu choisis dans le catalogue. La ligne de la séance se met à jour.']]);
    c.surAnnuler();
    expect(b.vue().titre).toBe('Ton programme de départ : 4 séances par semaine.');           // l'aperçu est revenu
    expect(b.journal.profil).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — SEULE la place touchée change : les autres séances restent identiques, les séries de la place aussi', async () => {
    const b = await ouvrir();
    const avant = clone(b.vue().routines);
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    const apres = b.vue().routines;
    expect(apres[0].exercices[0].nom).not.toBe(avant[0].exercices[0].nom);
    expect(apres[0].exercices[0].series).toBe(avant[0].exercices[0].series.replace(/×\u00a05/, '×\u00a09'));   // les mêmes séries ; les reps suivent l'exercice (plus à la barre)
    expect(apres[0].exercices.slice(1)).toEqual(avant[0].exercices.slice(1));
    expect(apres.slice(1).map((r) => [r.nom, r.pourquoi, r.exercices.map((x) => x.nom)]))
      .toEqual(avant.slice(1).map((r) => [r.nom, r.pourquoi, r.exercices.map((x) => x.nom)]));
  });

  test('⚠️ DISCRIMINANT — rien n’est écarté au geste ; la phrase du coach dit quand ; l’exercice neuf est marqué', async () => {
    const b = await ouvrir();
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    expect(b.journal.profil).toEqual([]);
    const v = b.vue();
    const neuf = v.routines[0].exercices[0].nom;
    expect(v.voix[v.voix.length - 1]).toBe(Modele.teteDuNom(neuf) + ' remplace ' + nom('developpe_couche_barre') + '. Une fois ton programme créé, je ne te proposerai plus ' + nom('developpe_couche_barre') + '.');
    expect(v.routines[0].exercices[0].neuf).toBe(true);
    expect(v.routines[0].exercices.slice(1).every((x) => !x.neuf)).toBe(true);
    expect(b.journal.routines).toEqual([]);                        // rien d'autre n'est écrit
  });

  test('un second refus s’ajoute : les écartés restent dans l’ordre où on les a écartés', async () => {
    const b = await ouvrir();
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    expect(b.ctx.construit.refus.length).toBe(2);
    expect(b.ctx.construit.refus[0]).toBe('developpe_couche_barre');
    expect(b.ctx.__vue.routines[0].exercices.map((x) => x.nom)).not.toContain(nom('developpe_couche_barre'));
  });

  test('⚠️ DISCRIMINANT — « Créer » écrit les refus avec le dossier, en une fois ; quitter l’aperçu n’écarte rien', async () => {
    const b = await ouvrir();
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    await b.vue().surCreer();
    expect(b.journal.profil.length).toBe(1);
    expect(b.journal.profil[0].exercices_ecartes).toEqual(['developpe_couche_barre']);
    expect(b.journal.profil[0].programme_construit_dossier).toBe('Mon programme');
    const c = await ouvrir();
    c.vue().surExercice(0, 0);
    c.ctx.__choix.surChoix('refuser');
    c.vue().surPasMaintenant();
    expect(c.ctx.construit).toBeNull();
    expect(c.journal.profil).toEqual([]);
    expect(c.appel('ecartesALEcran()')).toEqual([]);
  });

  test('⚠️ DISCRIMINANT (R130-5) — refait pendant une priorité : le journal des séances d’avant se vide, celui du programme neuf s’écrit', async () => {
    const vieille = { id: 'v1', nom: 'Haut A', dossier: 'Mon ancien programme', rang: 0, exercices: [{ exercise_slug: 'curl_biceps_haltere' }] };
    const b = await ouvrir({ generateur: Generateur, routines: [vieille], profil: { objectif: 'muscle', priorites: ['bras'], cartes_semaine: { autre: 1, ta_priorite_muscles: { bras: { le: 'j', n: 6, ops: [{ r: 'v1' }] } } } } });
    const marquees = [].concat(...b.ctx.construit.routines.map((r) => r.exercices)).filter((l) => l.pour && l.pour.zones.bras).length;
    expect(marquees).toBeGreaterThan(0);
    expect(b.journal.profil).toEqual([]);
    await b.vue().surCreer();
    const cartes = b.journal.profil.map((x) => x.cartes_semaine).filter(Boolean);
    expect(cartes[0]).toEqual({ autre: 1, ta_priorite: { fin: '2026-11-02' }, ta_priorite_muscles: {} });
    const bras = cartes[cartes.length - 1].ta_priorite_muscles.bras, ids = b.ctx.routines.map((r) => r.id);
    expect([bras.le, bras.ops.length > 0, bras.ops.every((o) => o.r !== 'v1' && ids.indexOf(o.r) >= 0)]).toEqual(['2026-11-02', true, true]);
    // « Arrêter » rend exactement ce qui a été ajouté.
    const P = require('../../v2/js/priorite.js'), apres = require('../../v2/js/journal-seances.js').defaire(b.ctx.routines, bras.ops, []).routines;
    expect(P.seriesDuMuscle(apres, 'bras', INDEX)).toBe(bras.n);
  });

  test('⚠️ DISCRIMINANT (R139-2) — feuille fermée pendant l’écriture, ou panne au milieu : les séances créées gardent leur journal', async () => {
    const profil = { objectif: 'muscle', priorites: ['bras'] }, dernier = (b) => b.journal.profil.map((x) => x.cartes_semaine).filter((c) => c && c.ta_priorite_muscles).pop();
    const temoin = await ouvrir({ generateur: Generateur, profil });
    await temoin.vue().surCreer();
    const attendu = dernier(temoin).ta_priorite_muscles.bras;
    let b;
    b = await ouvrir({ generateur: Generateur, profil, panne: (n) => { if (n === 2) b.ctx.construit = null; return false; } });
    await b.vue().surCreer();
    expect(dernier(b).ta_priorite_muscles.bras.ops.length).toBe(attendu.ops.length);
    // En panne à la dernière séance : le journal de celles qui sont là ; l'essai suivant l'écrit en entier.
    let coupe = true;
    const total = temoin.ctx.routines.length, p = await ouvrir({ generateur: Generateur, profil, panne: (n) => coupe && n === total });
    await p.vue().surCreer();
    const la = p.ctx.routines.map((r) => r.id), partiel = dernier(p);
    if (partiel) expect(partiel.ta_priorite_muscles.bras.ops.every((o) => la.indexOf(o.r) >= 0)).toBe(true);
    coupe = false;
    await p.vue().surCreer();
    expect([dernier(p).ta_priorite_muscles.bras.ops.length, dernier(p).ta_priorite_muscles.bras.n]).toEqual([attendu.ops.length, attendu.n]);
  });

  test('⚠️ DISCRIMINANT (R139-3) — tractions en priorité : l’aperçu n’annonce la suite que si la feuille aura quelque chose à changer', async () => {
    for (const o of ['muscle', 'forme']) {
      const b = await ouvrir({ generateur: Generateur, profil: { objectif: o, priorites: ['tractions'] }, tractions: 1 });
      const dite = b.appel('phraseDesTractionsAPoser(construit.routines)');
      await b.vue().surCreer();
      // En Forme, l'aide seule : ce catalogue n'en a pas, le coach n'a rien à montrer et n'annonce rien.
      expect([o, /juste après/.test(dite), b.journal.feuilleDesTractions === true]).toEqual([o, o === 'muscle', o === 'muscle']);
      if (o === 'forme') { expect(dite).toBe(''); continue; }
      // Déjà servies : la même règle dit « déjà », la feuille ne s'ouvrirait pas.
      const posees = b.appel('Priorite.changements(routines, faitsDeLaPriorite(1, true))').seances;
      b.ctx.routines = b.ctx.routines.map((r) => { const x = posees.find((y) => y.routine_id === r.id); return x ? Object.assign({}, r, { exercices: x.voulues }) : r; });
      expect(b.appel('tractionsDans(routines)')).toBe('deja');
    }
  });

  test('⚠️ DISCRIMINANT (PRO-N2) — une création coupée en route : les refus dits entre les deux essais s’écrivent à la reprise', async () => {
    let coupe = true;
    const b = await ouvrir({ panne: (n) => coupe && n === 2 });
    await b.vue().surCreer();
    expect(b.journal.profil.map((x) => [x.programme_construit_dossier, x.exercices_ecartes])).toEqual([['Mon programme', undefined]]);
    const refuse = b.ctx.construit.routines[2].exercices[0].exercise_slug;
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    coupe = false;
    await b.vue().surCreer();
    expect(b.journal.profil.length).toBe(2);
    expect(Object.keys(b.journal.profil[1])).toEqual(['exercices_ecartes']);
    expect(b.journal.profil[1].exercices_ecartes).toContain(refuse);
  });

  test('un exercice refusé puis remis par « Remplacer » : il est dans le programme créé, il n’est pas écarté', async () => {
    const b = await ouvrir();
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    b.appel("poserDansLeProgramme(0, 0, 'developpe_couche_barre')");
    await b.vue().surCreer();
    expect(b.journal.profil.map((x) => x.exercices_ecartes)).toEqual([undefined]);
  });

  test('une place sans remplaçant disparaît, et la phrase le dit', async () => {
    // Le catalogue réduit à un seul exercice du motif : le refus ne trouve rien.
    const b = await ouvrir({ profil: { materiel: 'poids_du_corps', objectif: 'forme', seances_par_semaine: 2 } });
    const v0 = b.vue();
    const k = v0.routines[0].exercices.length - 1;
    // On écarte jusqu'à épuisement du motif de la dernière place.
    let guard = 0;
    while (guard++ < 12 && b.vue().routines[0].exercices.length === k + 1) {
      b.vue().surExercice(0, k);
      b.ctx.__choix.surChoix('refuser');
    }
    const phrase = b.vue().voix[b.vue().voix.length - 1];
    expect(phrase).toMatch(/Une fois ton programme créé, je ne te proposerai plus .+\.$/);
    expect(b.vue().routines[0].exercices.length).toBeLessThanOrEqual(k + 1);
  });
});

describe('les gestes : « Remplacer »', () => {
  test('la feuille de l’éditeur : les frères, « Chercher dans le catalogue » ; un frère prend la place, rien ne s’écarte', async () => {
    const b = bac({ freres: [{ slug: 'developpe_couche_haltere', fait: null }] });
    await b.appel('ouvrirApercuProgramme()');
    const avant = clone(b.vue().routines);
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('remplacer');
    const m = b.ctx.__machine;
    expect(m.titre).toBe('Remplacer');
    expect(m.nom).toBe(nom('developpe_couche_barre'));
    expect(m.chercher).toBe('Chercher dans le catalogue');
    expect(m.freres.map((f) => f.nom)).toEqual([nom('developpe_couche_haltere')]);
    m.freres[0].surChoisir();
    const apres = b.vue().routines;
    expect(apres[0].exercices[0].nom).toBe(nom('developpe_couche_haltere'));
    expect(apres[0].exercices[0].neuf).toBe(true);
    expect(apres[0].exercices.slice(1)).toEqual(avant[0].exercices.slice(1));
    expect(b.journal.profil).toEqual([]);                          // « Remplacer » n'écarte rien
  });

  test('le catalogue : l’aperçu reste en mémoire, le choix prend la place, la fermeture rouvre l’aperçu', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(1, 0);
    b.ctx.__choix.surChoix('remplacer');
    b.ctx.__machine.surCatalogue();
    expect(b.journal.catalogue.length).toBe(1);
    const apercu = b.ctx.__catalogue;
    expect([apercu.i, apercu.k]).toEqual([1, 0]);
    expect(b.ctx.construit).not.toBeNull();
    // L'ouverture du catalogue ferme le voile de l'aperçu : il ne perd pas son état.
    b.ctx.fermerVoile();
    expect(b.ctx.construit).not.toBeNull();
    // La fermeture du catalogue rouvre l'aperçu.
    const voiles = b.journal.voile;
    apercu.retour();
    expect(b.journal.voile).toBe(voiles + 1);
    expect(b.vue().titre).toBe('Ton programme de départ : 4 séances par semaine.');
    // Puis le choix prend la place.
    b.appel("poserDansLeProgramme(1, 0, 'squat_barre')");
    expect(b.vue().routines[1].exercices[0].nom).toBe(nom('squat_barre'));
  });

  test('fermer l’aperçu après le catalogue (retour) puis « Pas maintenant » : l’état est libéré', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 1);
    b.ctx.__choix.surChoix('remplacer');
    b.ctx.__machine.surCatalogue();
    b.ctx.fermerVoile();
    b.ctx.__catalogue.retour();
    b.vue().surPasMaintenant();
    expect(b.ctx.construit).toBeNull();
  });
});

describe('les gestes : « Créer ce programme »', () => {
  const creees = (b) => b.journal.routines.map((l) => [l.nom, l.dossier, l.rang]);

  test('chaque séance, dans l’ordre, dans « Mon programme », par le chemin de « Créer la routine » : jamais de charge, jamais de chauffe', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const attendu = cas('neuf_4j_les_deux').attendu;
    await b.vue().surCreer();
    expect(creees(b)).toEqual([['Haut A, surtout pectoraux', 'Mon programme', 0], ['Bas A, surtout quadriceps', 'Mon programme', 1], ['Haut B, surtout épaules', 'Mon programme', 2], ['Bas B, surtout fessiers et ischios', 'Mon programme', 3]]);
    const toutes = [].concat.apply([], b.journal.series);
    expect(toutes.every((l) => l.charge_cible_kg === null)).toBe(true);
    expect(toutes.every((l) => l.type_serie === 'travail')).toBe(true);
    // Les séries × reps de l'aperçu sont celles de la première routine écrite (son premier exercice : 4 × 5).
    const premier = b.journal.series[0];
    expect(premier.length).toBe(attendu[0].exercices[0][3]);
    expect(premier.every((l) => l.reps_visees === attendu[0].exercices[0][4])).toBe(true);
    expect(b.journal.exercices[0].length).toBe(attendu[0].exercices.length);
    // Puis : le dossier réel et la date, au profil ; la bibliothèque s'ouvre dessus.
    expect(b.journal.profil.length).toBe(1);
    expect(b.journal.profil[0].programme_construit_dossier).toBe('Mon programme');
    expect(b.journal.profil[0].programme_construit_le).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(b.journal.ferme).toBe(1);
    expect(b.journal.saisie).toBe(1);
    expect(b.ctx.construit).toBeNull();
  });

  test('⚠️ DISCRIMINANT — la durée montrée est celle de la structure ÉCRITE (les repos de la création, sans les recalculer ailleurs)', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const montrees = b.vue().routines.map((r) => Number(/(\d+)/.exec(r.duree)[1]));
    await b.vue().surCreer();
    // La durée, relue sur les lignes ÉCRITES : les exercices (repos, superset) et leurs séries.
    const reecrites = b.journal.routines.map((_, i) => {
      const exos = b.journal.exercices[i].slice().sort((x, y) => x.rang - y.rang);
      const struct = Moteur.structureDeRoutine(exos.map((e) => ({
        exercise_slug: e.exercise_slug, repos_cible_s: e.repos_cible_s, groupe_superset: e.groupe_superset,
        series: b.journal.seriesDe[e.id]
      })), INDEX);
      return Math.round(Moteur.dureeEstimee(struct) / 60);
    });
    expect(montrees.length).toBe(4);
    montrees.forEach((m) => { expect(m).toBeGreaterThan(0); });
    expect(reecrites).toEqual(montrees);
  });

  test('« Mon programme » existe déjà : « Mon programme (2) » ; un nom déjà pris : « (2) »', async () => {
    const b = bac({ routines: [{ id: 'x', nom: 'Haut A, surtout pectoraux', dossier: 'Mon programme', rang: 4, exercices: [] }] });
    await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().routines[0].nom).toBe('Haut A, surtout pectoraux (2)');           // l'aperçu dit le nom qui sera ÉCRIT
    await b.vue().surCreer();
    expect(creees(b)[0]).toEqual(['Haut A, surtout pectoraux (2)', 'Mon programme (2)', 5]);
    expect(b.journal.profil[0].programme_construit_dossier).toBe('Mon programme (2)');
  });

  test('⚠️ DISCRIMINANT — deux taps rapides n’écrivent pas deux fois', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const creer = b.vue().surCreer;
    await Promise.all([creer(), creer()]);
    expect(b.journal.routines.length).toBe(4);
    expect(b.journal.profil.length).toBe(1);
  });

  test('une panne au milieu : les créées quittent l’aperçu, l’erreur est dite, la reprise reste dans le MÊME dossier et ne recrée rien', async () => {
    let coupe = true;
    const b = bac({ panne: (deja) => coupe && deja === 2 });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(creees(b).map((c) => c[0])).toEqual(['Haut A, surtout pectoraux', 'Bas A, surtout quadriceps']);
    const v = b.vue();
    expect(v.erreur).toBe(Routines.MESSAGES.reseau);
    expect(v.routines.map((r) => r.nom)).toEqual(['Haut B, surtout épaules', 'Bas B, surtout fessiers et ischios']);
    expect(v.titre).toBe('Ton programme de départ : 4 séances par semaine.');               // le programme reste de 4 séances
    expect(v.libelleCreer).toBe('Créer ce programme');
    expect(b.journal.ferme).toBe(0);
    // Le dossier et la date partent dès la PREMIÈRE routine créée : un programme à moitié écrit, abandonné, garde sa trace.
    expect(b.journal.profil.length).toBe(1);
    expect(b.journal.profil[0].programme_construit_dossier).toBe('Mon programme');
    const dateDuProfil = b.journal.profil[0].programme_construit_le;
    expect(b.journal.rendreSaisie).toBe(1);                        // la bibliothèque derrière montre déjà ce qui est créé
    coupe = false;
    await b.vue().surCreer();
    expect(creees(b).map((c) => [c[0], c[1]])).toEqual([['Haut A, surtout pectoraux', 'Mon programme'], ['Bas A, surtout quadriceps', 'Mon programme'],
      ['Haut B, surtout épaules', 'Mon programme'], ['Bas B, surtout fessiers et ischios', 'Mon programme']]);
    expect(b.journal.profil.length).toBe(1);                       // pas réécrit à la reprise : la date reste celle de la création
    expect(b.ctx.profil.programme_construit_le).toBe(dateDuProfil);
    expect(b.journal.ferme).toBe(1);
  });

  test('hors ligne : rien n’est écrit, l’aperçu reste ouvert avec le message', async () => {
    const b = bac({ panne: () => true });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines).toEqual([]);
    expect(b.vue().erreur).toBe(Routines.MESSAGES.reseau);
    expect(b.vue().routines.length).toBe(4);
    expect(b.journal.profil).toEqual([]);
    expect(b.journal.ferme).toBe(0);
  });

  test('un exercice refusé avant « Créer » n’est pas dans les routines écrites', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    const neuf = b.vue().routines[0].exercices[0].nom;
    await b.vue().surCreer();
    const premiers = b.journal.exercices[0].slice().sort((x, y) => x.rang - y.rang);
    expect(premiers.map((e) => e.exercise_slug)).not.toContain('developpe_couche_barre');
    expect(nom(premiers[0].exercise_slug)).toBe(neuf);
  });

  test('la fermeture pendant l’écriture : rien n’est ramené, mais le dossier et la date s’écrivent quand même', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const p = b.vue().surCreer();
    b.ctx.fermerVoile();
    await p;
    expect(b.journal.routines.length).toBe(4);
    expect(b.journal.profil.length).toBe(1);
    expect(b.journal.saisie).toBe(0);                              // on n'a ramené personne dans la bibliothèque
  });

  test('⚠️ DISCRIMINANT — le compte change pendant l’envoi d’une séance : ni les séances suivantes, ni le dossier, ni la date ne partent chez l’autre', async () => {
    const b = bac({ panne: () => { b.ctx.sessionActive = { user: { id: 'u2' } }; b.ctx.construit = null; return false; } });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines.length).toBe(1);                     // celle qui était déjà partie
    expect(b.journal.profil).toEqual([]);
    expect(b.journal.saisie).toBe(0);
  });
});

// ═══ LA REVUE ADVERSE DE 60-4 ═══════════════════════════════════════════════
describe('revue adverse — la fenêtre du rechargement final', () => {
  const tic = () => new Promise((r) => setTimeout(r, 0));

  test('⚠️ DISCRIMINANT — pendant le rechargement, l’aperçu reste « en cours » : ni second « Créer », ni exercice touchable, rien écrit deux fois', async () => {
    const b = bac({ retenirRechargement: true });
    await b.appel('ouvrirApercuProgramme()');
    const creer = b.vue().surCreer;
    const p = creer();
    for (let n = 0; n < 80 && !b.ctx.__lacher; n++) await tic();
    expect(b.ctx.__lacher).toBeDefined();                            // les quatre routines sont écrites, la bibliothèque se relit
    expect(b.ctx.construit.enCours).toBe(true);
    expect(b.ctx.construit.faites.filter(Boolean).length).toBe(4);   // posées routine par routine, pas après le retour
    const choix = b.journal.choix.length;
    b.vue().surExercice(0, 0);                                       // ignoré
    expect(b.journal.choix.length).toBe(choix);
    await creer();                                                   // ignoré : rien ne s'écrit une seconde fois
    expect(b.journal.routines.length).toBe(4);
    b.ctx.__lacher();
    await p;
    expect(b.journal.routines.length).toBe(4);
    expect(b.journal.ferme).toBe(1);
  });
});

describe('revue adverse — la réponse du serveur se perd', () => {
  const QUATRE = [['Haut A, surtout pectoraux', 'Mon programme', 0], ['Bas A, surtout quadriceps', 'Mon programme', 1], ['Haut B, surtout épaules', 'Mon programme', 2], ['Bas B, surtout fessiers et ischios', 'Mon programme', 3]];
  const enBase = (b) => b.base.liste.map((r) => [r.nom, r.dossier, r.rang]);
  test('⚠️ DISCRIMINANT — la routine est arrivée : la bibliothèque relue le dit, la création continue sans la refaire', async () => {
    const b = bac({ reponsePerdue: (n) => n === 0 });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(enBase(b)).toEqual(QUATRE);
    expect(b.journal.ferme).toBe(1);
  });
  test('⚠️ DISCRIMINANT — la bibliothèque ne se relit pas non plus : l’erreur est dite, le réessai ne fait pas de « Haut A (2) »', async () => {
    let coupe = true;
    const b = bac({ reponsePerdue: () => coupe, chargementHS: () => coupe });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.vue().erreur).toBe(Routines.MESSAGES.reseau);
    expect(b.vue().routines.length).toBe(4);
    coupe = false;
    await b.vue().surCreer();
    expect(enBase(b)).toEqual(QUATRE);
  });
});

describe('revue adverse — le dossier et le profil', () => {
  test('⚠️ DISCRIMINANT — hors ligne dès l’ouverture : rien n’est écrit, le dossier n’est pas figé sur une bibliothèque vide', async () => {
    let hs = true;
    const existante = { id: 'x', nom: 'Haut A, surtout pectoraux', dossier: 'Mon programme', rang: 0, exercices: [] };
    const b = bac({ nonLues: true, routines: [existante], chargementHS: () => hs });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines).toEqual([]);
    expect(b.vue().erreur).toBe('Pas de réseau : rien n’a été enregistré.');
    expect(b.ctx.construit.dossier).toBeNull();                      // pas figé sur « Mon programme »
    hs = false;
    await b.vue().surCreer();
    expect(b.journal.routines.every((l) => l.dossier === 'Mon programme (2)')).toBe(true);   // l'existant est vu : un NOUVEAU dossier
    expect(b.journal.routines.map((l) => l.nom)).toEqual(['Haut A, surtout pectoraux (2)', 'Bas A, surtout quadriceps', 'Haut B, surtout épaules', 'Bas B, surtout fessiers et ischios']);
    expect(b.ctx.profil.programme_construit_dossier).toBe('Mon programme (2)');
  });

  test('PRG-1 — réponse perdue et relecture en panne, puis retouche : la séance déjà écrite est réécrite, jamais doublée', async () => {
    let perdue = true, hs = false;
    const b = bac({ reponsePerdue: () => { if (!perdue) return false; perdue = false; hs = true; return true; }, chargementHS: () => hs });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.base.liste.length).toBe(1);
    const retire = b.appel('construit.routines[0].exercices[0].exercise_slug');
    b.appel('ecarterDansLeProgramme(0, 0)');
    hs = false;
    b.ctx.etatRoutines = { code: 'echec', message: 'Pas de réseau.' };
    await b.vue().surCreer();
    expect(b.base.liste.length).toBe(4);
    expect(new Set(b.base.liste.map((r) => r.dossier)).size).toBe(1);
    expect(new Set(b.base.liste.map((r) => r.nom)).size).toBe(4);
    expect(b.base.liste.map((r) => r.nom).join()).not.toContain('(2)');
    expect(b.base.exercices(b.base.liste[0].id).map((e) => e.exercise_slug)).not.toContain(retire);
  });

  test('le profil reçoit le dossier dès la première routine créée, avant la fin de l’écriture', async () => {
    const b = bac({ panne: (deja) => deja === 1 });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines.length).toBe(1);
    expect(b.ctx.profil.programme_construit_dossier).toBe('Mon programme');
    expect(b.ctx.profil.programme_construit_le).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('revue adverse — l’aperçu : sorties, séances vidées, remplaçant déjà là, écartés vivants', () => {
  test('« Remplacer » a un « Annuler » qui revient à l’aperçu, tel quel', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('remplacer');
    expect(typeof b.ctx.__machine.surAnnuler).toBe('function');
    const rendus = b.journal.feuilles.length;
    b.ctx.__machine.surAnnuler();
    expect(b.journal.feuilles.length).toBe(rendus + 1);
    expect(b.vue().titre).toBe('Ton programme de départ : 4 séances par semaine.');
    expect(b.journal.profil).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — une séance VIDÉE par les refus sort du programme : jamais « ≈ 0 min », jamais une routine vide écrite', async () => {
    const vide = Object.assign({}, Generateur, {
      neVeuxPas: (cat, rts, e, r, k) => { const res = Generateur.neVeuxPas(cat, rts, e, r, k); if (r === 0) res.routines[0].exercices = []; return res; }
    });
    const b = bac({ generateur: vide });
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    const v = b.vue();
    expect(v.routines.map((r) => r.nom)).toEqual(['Bas A', 'Haut B', 'Bas B']);
    expect(v.titre).toBe('Ton programme de départ : 3 séances par semaine.');
    expect(v.routines.every((r) => r.exercices.length > 0 && !/≈\u00a00\u00a0min/.test(r.duree))).toBe(true);
    expect(v.libelleCreer).toBe('Créer ce programme');
    await v.surCreer();
    expect(b.journal.routines.map((l) => l.nom)).toEqual(['Bas A', 'Haut B', 'Bas B']);
  });

  test('toutes les séances vidées, une à une : l’aperçu se ferme au dernier refus, rien n’est écrit', async () => {
    const vide = Object.assign({}, Generateur, {
      neVeuxPas: (cat, rts, e, r, k) => { const res = Generateur.neVeuxPas(cat, rts, e, r, k); res.routines[r].exercices = []; return res; }
    });
    const b = bac({ generateur: vide });
    await b.appel('ouvrirApercuProgramme()');
    for (let n = 0; n < 3; n++) {
      b.vue().surExercice(0, 0);
      b.ctx.__choix.surChoix('refuser');
      expect(b.journal.ferme).toBe(0);
    }
    expect(b.vue().routines.length).toBe(1);
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    expect(b.journal.ferme).toBe(1);
    expect(b.journal.routines).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — « Remplacer » par un exercice DÉJÀ dans la séance : rien ne change (pas de séries additionnées), le coach le dit', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const avant = clone(b.vue().routines);
    const autre = b.ctx.construit.routines[0].exercices[1].exercise_slug;
    b.appel("poserDansLeProgramme(0, 0, '" + autre + "')");
    const apres = b.vue();
    expect(apres.routines[0].exercices.map((x) => [x.nom, x.series])).toEqual(avant[0].exercices.map((x) => [x.nom, x.series]));
    expect(apres.voix[apres.voix.length - 1]).toBe(nom(autre) + ' est déjà dans cette séance.');
    expect(apres.routines[0].exercices.every((x) => !x.neuf)).toBe(true);
  });

  test('⚠️ DISCRIMINANT — un écarté ajouté au profil depuis l’ouverture (un autre appareil) n’est PAS effacé par un refus', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.ctx.profil.exercices_ecartes = ['curl_marteau_haltere'];       // arrivé après l'ouverture
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    await b.vue().surCreer();
    expect(b.journal.profil[0].exercices_ecartes).toEqual(['curl_marteau_haltere', 'developpe_couche_barre']);
  });
});

describe('revue adverse — le motif suit l’exercice', () => {
  const entree = () => Object.assign({ faits: {}, priorites: [], ecartes: [] }, clone(cas('neuf_4j_les_deux').entree));

  test('⚠️ DISCRIMINANT — « Remplacer » : le motif SUIT l’exercice (il se lit sur ce que l’exercice est, pas sur la place)', () => {
    const c = cat(), e = entree();
    const rts = Generateur.generer(c, e);
    // Un développé couché posé sur la place du squat : le motif devient « couche ».
    const iSquat = rts[1].exercices.findIndex((x) => x.motif === 'squat');
    const sansGenou = Generateur.remplacePar(c, rts, e, 1, iSquat, 'developpe_couche_barre');
    expect(sansGenou[1].exercices[iSquat].motif).toBe('couche');
    // Un squat posé sur la place du couché : le motif devient « squat ».
    const iCouche = rts[0].exercices.findIndex((x) => x.motif === 'couche');
    const avecGenou = Generateur.remplacePar(c, rts, e, 0, iCouche, 'squat_barre');
    expect(avecGenou[0].exercices[iCouche].motif).toBe('squat');
    // Un candidat de la place reste sur la place (le haltère reste « couche »).
    expect(Generateur.remplacePar(c, rts, e, 0, iCouche, 'developpe_couche_haltere')[0].exercices[iCouche].motif).toBe('couche');
  });

  // ═══ R4/R6 (60-5) : LE RACCOURCI DE LA DURÉE NE COUPE JAMAIS UN EXERCICE MÉNAGÉ ═════════════════════════════
  describe('l’aperçu : G8 — le raccourci de la durée', () => {
    const PROFIL = { objectif: 'force', temps_reponse: 'max', duree_seance_min: 30 };
    const ouvrir = async (profil) => { const b = bac({ profil }); await b.appel('ouvrirApercuProgramme()'); return b; };
    // Le programme TEL QUE LE GÉNÉRATEUR L'ÉCRIT, avant le raccourci : la référence des séries.
    const complet = (b) => GENERATEUR_D_AVANT.generer(cat(), b.ctx.construit.entree);
    const seriesDe = (rts) => { const m = {}; rts.forEach((rt, i) => rt.exercices.forEach((x) => { m[i + ':' + x.exercise_slug] = x.series; })); return m; };

    test('⚠️ la cible inatteignable (10 min) : la durée AFFICHÉE est la durée réelle, jamais la cible', async () => {
      const b = await ouvrir(Object.assign({}, PROFIL, { duree_seance_min: 10 }));
      const minutes = b.vue().routines.map((r) => Number(/(\d+)/.exec(r.duree)[1]));
      // Une séance de jambes avec squat, presse et leur travail entier ne tient pas en 10 min, même resserrée (30/12/2026) : la carte le dit.
      expect(Math.max.apply(null, minutes)).toBeGreaterThan(10);
      b.vue().routines.forEach((r) => expect(r.duree).toMatch(/^≈[\u00a0 ]\d+[\u00a0 ]min$/));
    });

    test('« J’ai de la marge » : aucun raccourci, aucune exemption à faire — rien ne change', async () => {
      const b = await ouvrir(Object.assign({}, PROFIL, { temps_reponse: 'marge' }));
      expect(seriesDe(b.ctx.construit.routines)).toEqual(seriesDe(complet(b)));
    });

  });

  test('le marqueur « neuf » suit le SLUG, pas l’indice (une fusion de voisins ne le déplace pas)', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    const neuf = b.vue().routines[0].exercices.filter((x) => x.neuf);
    expect(neuf.length).toBe(1);
    expect(Object.keys(b.ctx.construit.neuf)[0]).toMatch(/^0:[a-z_]+$/);
  });

  test('le nom de la feuille d’un exercice est le nom ÉCRIT de la séance (« Haut A (2) » quand « Haut A » existe)', async () => {
    const b = bac({ routines: [{ id: 'x', nom: 'Haut A, surtout pectoraux', dossier: null, rang: 0, exercices: [] }] });
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    expect(b.ctx.__choix.aide).toMatch(/^Haut A, surtout pectoraux \(2\) · /);
  });

  test('« Je n’en veux pas » sans remplaçant : une phrase sans genre (« sort de ton programme »)', async () => {
    const aucun = Object.assign({}, Generateur, {
      neVeuxPas: (cat2, rts, e2, r, k) => { const res = Generateur.neVeuxPas(cat2, rts, e2, r, k); res.routines[r].exercices.splice(k, 1); return res; }
    });
    const b = bac({ generateur: aucun });
    await b.appel('ouvrirApercuProgramme()');
    const ancien = b.vue().routines[0].exercices[0].nom;
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('refuser');
    const v = b.vue();
    expect(v.voix[v.voix.length - 1]).toBe(Modele.teteDuNom(ancien) + ' sort de ton programme. Une fois ton programme créé, je ne te proposerai plus ' + Modele.teteDuNom(ancien) + '.');
  });
});

describe('revue adverse — « Remplacer » dans l’aperçu range les écartés en fin de liste, avec leur mention', () => {
  test('⚠️ DISCRIMINANT — la VRAIE liste (`freresDe`) : le frère écarté passe en dernier et porte `ecarte`, les autres non', async () => {
    const b = bac({ freres: [{ slug: 'developpe_couche_haltere', fait: null }, { slug: 'chest_press_machine', fait: null },
                             { slug: 'pompes', fait: null }],
                    profil: { exercices_ecartes: ['developpe_couche_haltere'] } });
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surExercice(0, 0);
    b.ctx.__choix.surChoix('remplacer');
    const freres = b.ctx.__machine.freres;
    expect(freres.map((f) => [f.nom, !!f.ecarte])).toEqual([
      [nom('chest_press_machine'), false], [nom('pompes'), false], [nom('developpe_couche_haltere'), true]]);
    freres[2].surChoisir();                                              // un écarté se choisit encore : jamais caché
    expect(b.vue().routines[0].exercices[0].nom).toBe(nom('developpe_couche_haltere'));
  });
});

// ═══ 66D — « CONSTRUIS-LE-MOI » AVEC UN HISTORIQUE (QUESTIONNAIRE-COACH-V2 §5 quater.5) ════════════════════════
// Un historique forgé : deux séances déduites (« Haut », cochée ; « Bas », décochée — elle revient), des habitudes,
// un muscle avec son fait du coach. Les règles sont celles du générateur (leurs cas sont dans `v2-generateur-fin`) :
// ici, le CÂBLAGE — le choix, l'assemblage, « Retirer » / « Remettre », les retouches, la création.
const HISTORIQUE = () => ({
  habitudes: { seances_par_semaine: 2, seances: 16, taille_de_seance: 16, reps: {}, series: {} },
  deduit: [
    { nom: 'Haut', fois: 8, derniere: '2026-10-01', cochee: true, exercices: [
      { exercise_slug: 'developpe_couche_barre', series: 4, reps: 6, chauffes: 2 },
      { exercise_slug: 'rowing_poulie_assis', series: 3, reps: 10, chauffes: 0 },
      { exercise_slug: 'developpe_couche_haltere', series: 3, reps: 10, chauffes: 0 },
      { exercise_slug: 'curl_biceps_haltere', series: 3, reps: 12, chauffes: 0 },
      { exercise_slug: 'extension_triceps_poulie_haute', series: 3, reps: 12, chauffes: 0 }] },
    { nom: 'Bas', fois: 5, derniere: '2026-08-20', cochee: false, exercices: [
      { exercise_slug: 'squat_barre', series: 4, reps: 5, chauffes: 2 },
      { exercise_slug: 'presse_a_cuisses', series: 3, reps: 10, chauffes: 0 },
      { exercise_slug: 'leg_curl_assis', series: 3, reps: 12, chauffes: 0 }] }],
  derniere: '2026-10-01T18:00:00.000Z',
  volume: { pectoraux: { moyenne: 6, seuil: 6, max: 9, fenetres: 8 } },
  profil: { seances_par_semaine: 2 }
});

const { auJour } = require('./aide-horloge.js');
describe('66D — « Construis-le-moi » avec un historique : le choix, l’aperçu, Retirer / Remettre', () => {
  auJour('2026-10-20T18:00:00');
  test('27/12/2026 — « Je n’en veux pas » d’un exercice fait dans les deux séances : il sort des deux, et n’y revient pas quand l’aperçu se recalcule', async () => {
    const o = HISTORIQUE();
    o.deduit[1].exercices.push({ exercise_slug: 'curl_biceps_haltere', series: 2, reps: 12, chauffes: 0 });
    const b = bac(o), qui = () => b.ctx.construit.routines.map((r) => r.exercices.filter((x) => x.exercise_slug === 'curl_biceps_haltere').length);
    await b.appel('ouvrirApercuProgramme()');
    expect(qui()).toEqual([1, 1]);
    b.appel('ecarterDansLeProgramme(0, ' + b.ctx.construit.routines[0].exercices.map((x) => x.exercise_slug).indexOf('curl_biceps_haltere') + ')');
    expect(qui()).toEqual([0, 0]);
    expect(b.ctx.construit.annonce).toContain('«\u00a0Haut\u00a0» et «\u00a0Bas\u00a0»');
    expect(Object.keys(b.ctx.construit.neuf).map((k) => k.slice(0, 2))).toEqual(['0:', '1:']);
    b.appel('assemblerLeProgramme()');
    expect(qui()).toEqual([0, 0]);
  });
  test('mots PR 6 : la voix dit les DATES de la fenêtre quand le fait les donne', async () => {
    const o = HISTORIQUE(); o.fenetre = { debut: '2026-07-19', fin: '2026-10-10' };
    const b = bac(o);
    await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().voix[0]).toBe('Ce sont tes séances du 19\u00a0juil. au 10\u00a0oct.');
  });
  test('le programme déduit complété : le titre, la voix des 12 semaines, « Ce que j’ai changé · 2 », la reprise marquée ; rien n’est écrit', async () => {
    const b = bac(HISTORIQUE());
    await b.appel('ouvrirApercuProgramme()');
    const v = b.vue();
    expect(v.titre).toBe('2 séances par semaine.');
    expect(v.voix.slice(0, 2)).toEqual(['Ce sont tes séances des 12 dernières semaines.',
      'Je te propose tes charges à chaque séance.']);
    // « Bas » revient (G3) ; le tirage rattrape la poussée (G5 : 3 séries de rowing pour 7 de couché) jusqu'à 5 séries.
    expect(v.changements).toEqual({ titre: 'Ce que j’ai changé · 2',
      lignes: [{ texte: 'Bas revient.', retire: false, libelle: 'Retirer' },
               { texte: nom('rowing_poulie_assis') + ' : 3 → 5 séries dans Haut.', retire: false, libelle: 'Retirer' }] });
    expect(v.routines.map((r) => [r.nom, r.reprise])).toEqual([['Haut', false], ['Bas', true]]);
    expect(v.routines[0].exercices.map((x) => x.nom)).toEqual(['developpe_couche_barre', 'rowing_poulie_assis',
      'developpe_couche_haltere', 'curl_biceps_haltere', 'extension_triceps_poulie_haute'].map(nom));
    expect(b.journal.routines).toEqual([]);
    expect(b.journal.profil).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — sans habitudes, sans séance déduite ou sans aucun fait du coach : le gabarit, « Ton programme de départ »', async () => {
    for (const manque of [{ habitudes: null }, { deduit: [] }, { volume: { pectoraux: null } }]) {
      const b = bac(Object.assign(HISTORIQUE(), manque));
      await b.appel('ouvrirApercuProgramme()');
      expect([JSON.stringify(manque), b.vue().titre, b.vue().changements]).toEqual(
        [JSON.stringify(manque), 'Ton programme de départ : 2 séances par semaine.', null]);
    }
  });

  test('le fait du coach se lit jusqu’à la semaine de la DERNIÈRE séance comprise : `avant` = le lundi qui suit', async () => {
    const vus = [];
    const b = bac(HISTORIQUE());
    b.ctx.volumeDuCoach = (avant) => { vus.push(avant); return HISTORIQUE().volume; };
    await b.appel('ouvrirApercuProgramme()');
    // La dernière séance, le jeudi 1er octobre 2026 : sa semaine commence le lundi 28 septembre ; `avant` est le 5 octobre.
    expect(vus.length).toBe(1);
    const d = new Date(vus[0]);
    expect([d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getDay()]).toEqual([2026, 10, 5, 1]);
  });

  test('« Retirer » puis « Remettre » : la reprise refusée ne revient pas, aucune autre à sa place ; rien n’est écrit', async () => {
    const b = bac(HISTORIQUE());
    await b.appel('ouvrirApercuProgramme()');
    b.vue().surChangement(0);
    let v = b.vue();
    expect(v.routines.map((r) => r.nom)).toEqual(['Haut']);
    // La ligne retirée passe à la fin, avec « Remettre ».
    expect(v.changements.titre).toBe('Ce que j’ai changé · 1');
    expect(v.changements.lignes.map((l) => [l.texte, l.libelle])).toEqual([
      [nom('rowing_poulie_assis') + ' : 3 → 5 séries dans Haut.', 'Retirer'], ['Bas ne revient pas.', 'Remettre']]);
    expect(v.titre).toBe('1 séance par semaine.');
    b.vue().surChangement(1);
    v = b.vue();
    expect(v.routines.map((r) => r.nom)).toEqual(['Haut', 'Bas']);
    expect(v.changements.lignes.map((l) => [l.texte, l.retire])).toEqual([['Bas revient.', false],
      [nom('rowing_poulie_assis') + ' : 3 → 5 séries dans Haut.', false]]);
    expect(b.journal.profil).toEqual([]);
    expect(b.journal.routines).toEqual([]);
  });

  test('« Je n’en veux pas » survit à un « Retirer » : la retouche est réappliquée, rien n’est écrit avant « Créer »', async () => {
    const b = bac(HISTORIQUE());
    await b.appel('ouvrirApercuProgramme()');
    const k = b.vue().routines[0].exercices.findIndex((x) => x.nom === nom('curl_biceps_haltere'));
    b.vue().surExercice(0, k);
    b.ctx.__choix.surChoix('refuser');
    const remplace = b.vue().routines[0].exercices[k];
    expect(remplace.nom).not.toBe(nom('curl_biceps_haltere'));
    expect(remplace.neuf).toBe(true);
    expect(b.journal.profil).toEqual([]);
    b.vue().surChangement(0);                                            // « Bas revient. » → retirée
    const v = b.vue();
    expect(v.routines.map((r) => r.nom)).toEqual(['Haut']);
    expect(v.routines[0].exercices[k].nom).toBe(remplace.nom);
    expect(v.routines[0].exercices.some((x) => x.nom === nom('curl_biceps_haltere'))).toBe(false);
    expect(b.journal.profil).toEqual([]);
    await b.vue().surCreer();
    expect(b.journal.profil[0].exercices_ecartes).toEqual(['curl_biceps_haltere']);
  });

  test('le temps manque (« C’est mon maximum », 40 min) : les paires antagonistes, groupées ; la création les écrit en superset, les chauffes gardées', async () => {
    const b = bac(Object.assign(HISTORIQUE(), { profil: { seances_par_semaine: 2, temps_reponse: 'max', duree_seance_min: 40 } }));
    await b.appel('ouvrirApercuProgramme()');
    const v = b.vue();
    const haut = v.routines[0].exercices.map((x) => [x.nom, x.paire]);
    // Jamais la barre lourde (le couché à la barre, premier) ; chaque paire, deux voisins au même groupe.
    expect(haut[0]).toEqual([nom('developpe_couche_barre'), null]);
    const groupes = haut.filter((x) => x[1] !== null).map((x) => x[1]);
    expect(groupes.length).toBeGreaterThanOrEqual(2);
    // Ces paires se disent dans leur séance, avec « Les séparer », même sans réponse à la question (25/12/2026), et nulle part ailleurs (02/01/2027).
    expect(v.changements.lignes.some((l) => /superset/.test(l.texte))).toBe(false);
    expect(v.supersets).toBeUndefined();
    const dite = v.routines[0].exercices.filter((x) => x.superset);
    expect(dite.length).toBe(groupes.length / 2);
    expect(dite[0].superset.detail).toMatch(/^≈ \d+ min de moins$/);
    expect(dite[0].superset.boutons.map((x) => x.libelle)).toEqual(['Les séparer']);
    await b.vue().surCreer();
    const exos = b.journal.exercices[0].slice().sort((x, y) => x.rang - y.rang);
    const paires = {};
    exos.forEach((e) => { if (e.groupe_superset !== null) (paires[e.groupe_superset] = paires[e.groupe_superset] || []).push(e); });
    expect(Object.keys(paires).length).toBeGreaterThanOrEqual(1);
    Object.keys(paires).forEach((g) => {
      expect(paires[g].length).toBe(2);
      expect(paires[g][0].repos_cible_s).toBe(null);                  // le membre non final : le repos du superset
      expect(paires[g][1].repos_cible_s).toBeGreaterThan(0);
    });
    // Les chauffes de la personne restent : deux au couché à la barre.
    const couche = exos.find((e) => e.exercise_slug === 'developpe_couche_barre');
    expect(b.journal.seriesDe[couche.id].filter((s) => s.type_serie === 'echauffement').length).toBe(2);
  });
});

// 193-2 (commit 2) — la famille (Les deux, 4 jours) jusqu'à la routine écrite : la zone du jour sur la ligne, la grosse série puis
// ses reculs en séries de type `recul`, et JAMAIS une charge. Le générateur est le vrai (pas celui d'avant).
describe('193-2 — les familles jusqu’à la routine écrite', () => {
  const famille = (o) => bac(Object.assign({ generateur: Generateur }, o || {}));

  test('Les deux 4 jours : chaque barre lourde porte sa zone, séries égales sans recul d’office (18/12/2026), aucune charge', async () => {
    const b = famille();
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines.length).toBe(4);
    const lignes = [].concat.apply([], b.journal.exercices);
    expect(lignes.some((l) => l.zone === 'lourd')).toBe(true);
    expect(lignes.every((l) => l.zone === null || ['lourd', 'mix', 'hypertrophie', 'volume', 'series_longues'].indexOf(l.zone) >= 0)).toBe(true);
    // option B : un accessoire à reps (hors tenue) porte la zone de ses reps, jamais Lourd ni Mix
    expect(lignes.filter((l) => !l.zone && l.exercise_slug && l.series).length).toBeLessThan(lignes.length);
    const series = [].concat.apply([], b.journal.series);
    expect(series.some((s) => s.type_serie === 'recul')).toBe(false);
    expect(series.every((s) => s.charge_cible_kg === null)).toBe(true);
    // Un recul suit toujours une série de travail du même exercice (jamais en tête d'un exercice).
    Object.keys(b.journal.seriesDe).forEach((id) => {
      const s = b.journal.seriesDe[id];
      const rangs = s.map((x) => x.type_serie);
      const premierRecul = rangs.indexOf('recul');
      if (premierRecul >= 0) expect(rangs.slice(0, premierRecul).length).toBeGreaterThan(0);
    });
  });

  test('« Remplacer » sur une barre : ses deux places changent, dans deux séances, avec leurs zones', async () => {
    const b = famille();
    await b.appel('ouvrirApercuProgramme()');
    const rs = b.ctx.construit.routines;
    const places = [];
    rs.forEach((rt, i) => rt.exercices.forEach((x, k) => { if (x.exercise_slug === 'squat_barre') places.push([i, k]); }));
    expect(places.length).toBe(2);
    await b.appel('poserDansLeProgramme(' + places[0][0] + ',' + places[0][1] + ",'belt_squat_machine')");
    const apres = b.ctx.construit.routines;
    expect(JSON.stringify(apres)).not.toContain('squat_barre');
    expect(JSON.stringify(apres).split('belt_squat_machine').length - 1).toBe(2);
    expect(Object.keys(b.ctx.construit.neuf).length).toBe(2);
  });

  test('le raccourci retire des séries (jamais la dernière d\'une barre lourde) ; la ligne écrite suit', async () => {
    const plein = famille();
    await plein.appel('ouvrirApercuProgramme()');
    const court = famille({ profil: { temps_reponse: 'max', duree_seance_min: 40 } });
    await court.appel('ouvrirApercuProgramme()');
    const nb = (b) => [].concat.apply([], b.ctx.construit.routines.map((rt) => rt.exercices.map((x) => x.series || 0))).reduce((x, y) => x + y, 0);
    expect(nb(court)).toBeLessThan(nb(plein));
    court.ctx.construit.routines.forEach((rt) => rt.exercices.forEach((x) => {
      expect(x.reculs || 0).toBe(0);
      if (x.zone === 'lourd') expect(x.series).toBeGreaterThanOrEqual(1);
    }));
    await court.vue().surCreer();
    const ecrites = [].concat.apply([], court.journal.series).filter((s) => s.type_serie === 'recul').length;
    expect(ecrites).toBe(0);
  });

  test('la PHASE : Les deux 4 jours créent UN bloc de 5 semaines, la dernière allégée, sur les barres lourdes, sans zone de bloc', async () => {
    const b = famille();
    await b.appel('ouvrirApercuProgramme()');
    const lourdes = [];
    b.ctx.construit.routines.forEach((rt) => rt.exercices.forEach((x) => { if (x.zone === 'lourd' && lourdes.indexOf(x.exercise_slug) < 0) lourdes.push(x.exercise_slug); }));
    await b.vue().surCreer();
    expect(b.journal.blocs.length).toBe(1);
    const bloc = b.journal.blocs[0];
    expect(bloc).toMatchObject({ dossier: 'Mon programme', semaines: 5, decharge: true, sansZones: true, debut: '2026-11-02' });
    expect(bloc.exercices).toEqual(lourdes);
    expect(bloc.exercices.length).toBeGreaterThan(0);
    // créé APRÈS la dernière routine écrite
    expect(b.journal.routines.length).toBe(4);
  });

  test('l’effort du premier bloc : une ligne dans l’aperçu, « le même » sans y toucher ; le choix part avec la phase ; sans phase, pas de ligne', async () => {
    const b = famille({ effort: true });
    await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().effort.texte.replace(/\u00a0/g, ' ')).toBe('Effort : le même chaque semaine');
    b.ctx.construit.effort = 'monter';
    await b.appel('rendreApercuDuProgramme()');
    expect(b.vue().effort.texte).toMatch(/plus facile au début, plus dur à la fin/);
    await b.vue().surCreer();
    expect(b.journal.blocs[0].effort).toBe('monter');
    const f = famille({ effort: true, profil: { objectif: 'forme' } });
    await f.appel('ouvrirApercuProgramme()');
    expect(f.vue().effort).toBeNull();
  });

  test('Force 4 jours aussi ; Muscle et Forme : aucune phase', async () => {
    const f = famille({ profil: { objectif: 'force' } });
    await f.appel('ouvrirApercuProgramme()');
    await f.vue().surCreer();
    expect(f.journal.blocs.length).toBe(1);
    for (const objectif of ['muscle', 'forme']) {
      const m = famille({ profil: { objectif } });
      await m.appel('ouvrirApercuProgramme()');
      await m.vue().surCreer();
      expect(m.journal.blocs.length).toBe(0);
    }
  });

  test('pas de phase : débutant, « Juste un carnet », panne pendant les routines, sans le générateur de familles', async () => {
    const cas0 = async (o) => { const b = famille(o); await b.appel('ouvrirApercuProgramme()'); await b.vue().surCreer(); return b.journal.blocs.length; };
    expect([1, await cas0({ profil: { anciennete: 'moins_1_an' } })]).toEqual([1, 0]);
    expect([3, await cas0({ profil: { intention: 'entretien' } })]).toEqual([3, 0]);
    expect([4, await cas0({ generateur: GENERATEUR_D_AVANT })]).toEqual([4, 0]);
    expect([5, await cas0({ panne: (n) => n === 2 })]).toEqual([5, 0]);
  });

  // 27/12/2026 — l'ancienne phase posait sa décharge et sa carte de fin sur le programme neuf.
  describe('un programme neuf arrête les blocs en cours', () => {
    const bloc = (id, dossier, debut, statut) => ({ id, dossier, statut: statut || 'en_cours', zone: 'lourd', debut, semaines: 5, exercices: ['squat_barre'] });
    const PHRASE = /en cours s.arrête(nt)? quand tu crées ce programme/;
    const dit = (b) => b.vue().voix.filter((t) => PHRASE.test(t));

    test('⚠️ DISCRIMINANT — l’aperçu le dit, la création arrête l’ancien puis pose le sien ; rien ne s’arrête avant « Créer »', async () => {
      const b = famille({ blocs: [bloc('x', 'Mon programme', '2026-10-20'), bloc('y', 'Sèche', '2026-05-01', 'termine')] });
      await b.appel('ouvrirApercuProgramme()');
      expect(dit(b)).toEqual(['Ton bloc en cours s’arrête quand tu crées ce programme.']);
      expect(b.journal.arrets).toEqual([]);
      await b.vue().surCreer();
      expect(b.journal.arrets).toEqual(['x']);
      expect(b.journal.blocs.length).toBe(1);          // l'ancien portait le même nom de dossier : la phase neuve naît quand même
    });

    test('un but sans phase, un historique, un débutant : l’ancien s’arrête aussi ; plusieurs blocs : la phrase est au pluriel', async () => {
      for (const o of [{ profil: { objectif: 'muscle' } }, { profil: { anciennete: 'moins_1_an' } }]) {
        const b = famille(Object.assign({ blocs: [bloc('x', 'A', '2026-10-20'), bloc('z', 'B', '2026-10-27')] }, o));
        await b.appel('ouvrirApercuProgramme()');
        expect(dit(b)).toEqual(['Tes blocs en cours s’arrêtent quand tu crées ce programme.']);
        await b.vue().surCreer();
        expect(b.journal.arrets).toEqual(['x', 'z']);
      }
    });

    test('⚠️ le compte change pendant l’arrêt du premier bloc : ni le second, ni la phase neuve, ni la réponse du vélo ne partent chez l’autre', async () => {
      const b = famille({ blocs: [bloc('x', 'A', '2026-10-20'), bloc('z', 'B', '2026-10-27')] });
      const arreter = b.ctx.arreterLeBloc;
      b.ctx.arreterLeBloc = async (x) => { await arreter(x); b.ctx.sessionActive = { user: { id: 'u2' } }; };
      await b.appel('ouvrirApercuProgramme()');
      b.ctx.construit.sansCardio = true;
      await b.vue().surCreer();
      expect(b.journal.arrets).toEqual(['x']);
      expect(b.journal.blocs).toEqual([]);
      expect(b.journal.reponses).toBeUndefined();
    });

    test('un bloc déjà fini se referme sans phrase ; une panne pendant les routines n’arrête rien ; un programme pour un sport non plus', async () => {
      const fini = famille({ blocs: [bloc('x', 'A', '2026-08-01')] });
      await fini.appel('ouvrirApercuProgramme()');
      expect(dit(fini)).toEqual([]);
      await fini.vue().surCreer();
      expect(fini.journal.arrets).toEqual(['x']);
      const panne = famille({ blocs: [bloc('x', 'A', '2026-10-20')], panne: (n) => n === 2 });
      await panne.appel('ouvrirApercuProgramme()');
      await panne.vue().surCreer();
      expect(panne.journal.arrets).toEqual([]);
      expect(await panne.appel('blocsQueLeProgrammeArrete({ sport: { cle: "course" } })')).toEqual([]);
      expect(await panne.appel('blocsQueLeProgrammeArrete({})')).toHaveLength(1);
    });

    test('⚠️ le vélo enlevé de toutes les séances puis « Créer » : la réponse se garde, le lien de « Ma semaine » se tait ; sans y toucher, rien ne s’écrit', async () => {
      for (const enleve of [true, false]) {
        const b = famille();
        await b.appel('ouvrirApercuProgramme()');
        b.ctx.construit.routines[0].exercices.push({ exercise_slug: 'velo_machine', facultatif: true, series: 1, duree_s: 600 });
        if (enleve) b.appel('enleverLeCardio(0, construit.routines[0].exercices.length - 1)');
        await b.vue().surCreer();
        expect(b.journal.routines.length).toBe(4);
        expect(b.journal.reponses).toEqual(enleve ? [['cardio_facultatif', 'non']] : undefined);
      }
    });

    test('la feuille fermée pendant l’écriture : le programme est créé, l’ancien s’arrête et la phase neuve naît', async () => {
      const b = famille({ blocs: [bloc('x', 'A', '2026-10-20')], retenirRechargement: true });
      await b.appel('ouvrirApercuProgramme()');
      const fin = b.vue().surCreer();
      for (let i = 0; i < 200 && !b.ctx.__lacher; i++) await new Promise((r) => setTimeout(r, 0));
      b.ctx.construit = null;
      b.ctx.__lacher();
      await fin;
      expect(b.journal.arrets).toEqual(['x']);
      expect(b.journal.blocs.length).toBe(1);
    });
  });

  test('une panne du bloc ne défait pas les routines écrites', async () => {
    const b = famille({ panneBloc: true });
    await b.appel('ouvrirApercuProgramme()');
    await b.vue().surCreer();
    expect(b.journal.routines.length).toBe(4);
    expect(b.ctx.construit).toBeNull();
  });

  test('l’aperçu : « 3 × 4 », la zone sous la ligne, les phrases de la famille sous « Comment il est construit »', async () => {
    const b = famille();
    await b.appel('ouvrirApercuProgramme()');
    const v = b.vue();
    const haut = v.routines[0].exercices[0];
    expect(haut.series).toBe('3\u00a0\u00d7\u00a04');
    expect(haut.mentions).toEqual(['zone Lourd (3-5)']);
    expect(v.routines[1].exercices[0].series).toBe('3\u00a0\u00d7\u00a04');
    const bas = v.routines[3].exercices[0];
    expect(bas.series).toBe('3\u00a0\u00d7\u00a04');
    // 23/12/2026 (M23) — ce qui explique la construction est replié ; devant, il ne reste que ce qu'il faut savoir ou faire.
    expect(v.construction.some((t) => /^Dans la semaine/.test(t))).toBe(true);
    expect(v.construction.some((t) => /grosse série puis des reculs/.test(t))).toBe(false);
    expect(v.construction.some((t) => /Chaque jour a sa zone/.test(t))).toBe(true);
    expect(v.voix.some((t) => /^Dans la semaine|Chaque jour a sa zone/.test(t))).toBe(false);
    // le haut de l'aperçu d'avant (Muscle, Forme) ne change pas
    const m = famille({ profil: { objectif: 'muscle' } });
    await m.appel('ouvrirApercuProgramme()');
    expect(m.vue().voix.concat(m.vue().construction).some((t) => /Dans la semaine/.test(t))).toBe(false);
    m.vue().routines.forEach((r) => r.exercices.forEach((x) => expect(x.series).not.toMatch(/recul/)));
  });

  test('« Je n’en veux pas » sur une barre : ses deux places changent ensemble', async () => {
    const b = famille();
    await b.appel('ouvrirApercuProgramme()');
    const rs = b.ctx.construit.routines;
    const places = [];
    rs.forEach((rt, i) => rt.exercices.forEach((x, k) => { if (x.exercise_slug === 'squat_barre') places.push([i, k]); }));
    await b.appel('ecarterDansLeProgramme(' + places[0][0] + ',' + places[0][1] + ')');
    expect(JSON.stringify(b.ctx.construit.routines)).not.toContain('squat_barre');
    expect(b.ctx.construit.routines.length).toBe(4);
    // les DEUX places sont marquées « neuf » (une par séance concernée)
    expect(Object.keys(b.ctx.construit.neuf).length).toBe(2);
  });

  // 27/12/2026 — création coupée : la séance déjà écrite garde sa barre en base, l'aperçu ne la change ni ne la nomme, même liée.
  test('une séance déjà créée ne bouge pas quand la place liée change : « Je n’en veux pas » et « Remplacer »', async () => {
    for (const geste of ['ecarterDansLeProgramme', 'poserDansLeProgramme']) {
      const b = famille();
      await b.appel('ouvrirApercuProgramme()');
      const places = [];
      b.ctx.construit.routines.forEach((rt, i) => rt.exercices.forEach((x, k) => { if (x.exercise_slug === 'squat_barre') places.push([i, k]); }));
      expect(places.length).toBe(2);
      const [creee, reste] = places, avant = JSON.stringify(b.ctx.construit.routines[creee[0]]);
      b.ctx.construit.faites[creee[0]] = true;
      await b.appel(geste + '(' + reste + (geste === 'poserDansLeProgramme' ? ",'belt_squat_machine')" : ')'));
      expect(JSON.stringify(b.ctx.construit.routines[creee[0]])).toBe(avant);
      expect(b.ctx.construit.routines[reste[0]].exercices[reste[1]].exercise_slug).not.toBe('squat_barre');
      expect(Object.keys(b.ctx.construit.neuf).map((m) => +m.split(':')[0])).toEqual([reste[0]]);
      if (geste === 'ecarterDansLeProgramme') expect(b.ctx.construit.annonce).toMatch(/^[^«]+ remplace [^«]+\. Une fois/);   // une seule séance change : aucune n'est nommée
    }
  });

  // 27/12/2026 — le même exercice dans deux séances SANS lien : il restait dans l'autre, et la création ne l'écartait pas alors que l'aperçu l'avait promis.
  describe('« Je n’en veux pas » vaut dans toutes les séances', () => {
    const cinq = async () => {
      const b = famille({ profil: { objectif: 'muscle', seances_par_semaine: 5, anciennete_muscu: '1_a_3_ans', duree_seance_min: 60 } });
      await b.appel('ouvrirApercuProgramme()');
      return b;
    };
    const placesDe = (b, slug) => [].concat.apply([], b.ctx.construit.routines.map((rt, i) => rt.exercices.map((x, k) => (x.exercise_slug === slug ? [i, k] : null)).filter(Boolean)));
    const enDouble = (b) => {
      const tous = [].concat.apply([], b.ctx.construit.routines.map((rt) => rt.exercices.filter((x) => !x.lien).map((x) => x.exercise_slug)));
      return tous.filter((s, i) => tous.indexOf(s) !== i)[0];
    };
    test('les deux places changent, la phrase nomme les séances, et l’exercice est écarté à la création', async () => {
      const b = await cinq(), slug = enDouble(b), places = placesDe(b, slug);
      expect(places.length).toBe(2);
      const noms = places.map((p) => b.vue().routines[p[0]].nom), series = places.map((p) => Modele.seriesDeLaLigne(b.ctx.construit.routines[p[0]].exercices[p[1]]));
      b.appel('ecarterDansLeProgramme(' + places[1] + ')');
      expect(placesDe(b, slug)).toEqual([]);
      places.forEach((p, n) => expect(Modele.seriesDeLaLigne(b.ctx.construit.routines[p[0]].exercices[p[1]])).toBe(series[n]));
      expect(Object.keys(b.ctx.construit.neuf).length).toBe(2);
      const dit = b.ctx.construit.annonce;
      noms.forEach((n) => expect(dit).toContain('«\u00a0' + n + '\u00a0»'));
      expect(dit).toMatch(/^.+ remplace .+ dans .*\. Une fois ton programme créé, je ne te proposerai plus .+\.$/);
      expect(b.ctx.construit.refus).toEqual([slug]);
      await b.vue().surCreer();
      expect(b.ctx.profil.exercices_ecartes).toEqual([slug]);
      expect([].concat.apply([], b.journal.exercices).map((l) => l.exercise_slug)).not.toContain(slug);
    });
    test('une seule séance le porte : la phrase d’avant, sans nom de séance', async () => {
      const b = await cinq(), tous = [].concat.apply([], b.ctx.construit.routines.map((rt) => rt.exercices.map((x) => x.exercise_slug)));
      const seul = tous.filter((s) => tous.indexOf(s) === tous.lastIndexOf(s))[0], p = placesDe(b, seul)[0];
      b.appel('ecarterDansLeProgramme(' + p + ')');
      expect(b.ctx.construit.annonce).toMatch(/^[^«]+ remplace [^«]+\. Une fois ton programme créé/);
      expect(placesDe(b, seul)).toEqual([]);
    });
    test('« Remplacer » parle de la place : l’autre séance garde l’exercice', async () => {
      const b = await cinq(), slug = enDouble(b), p = placesDe(b, slug);
      await b.appel('poserDansLeProgramme(' + p[0] + ",'belt_squat_machine')");
      expect(placesDe(b, slug).length).toBe(1);
      expect(b.ctx.construit.refus || []).toEqual([]);
    });
    test('ce que dit la phrase quand les séances ne reçoivent pas la même chose', async () => {
      const b = await cinq(), dit = (g, x) => b.appel('phraseDuRefus(' + JSON.stringify(x || 'crunch') + ', ' + JSON.stringify(g) + ')');
      const court = (x) => Modele.teteDuNom(nom(x)), fin = (x) => ' Une fois ton programme créé, je ne te proposerai plus ' + x + '.';
      expect(dit([{ vers: 'planche', seances: ['A'] }, { vers: 'developpe_couche_barre', seances: ['B'] }])).toBe(court('planche') + ' remplace ' + court('crunch') + ' dans «\u00a0A\u00a0», ' + court('developpe_couche_barre') + ' dans «\u00a0B\u00a0».' + fin(court('crunch')));
      expect(dit([{ vers: 'planche', seances: ['A'] }, { vers: null, seances: ['B'] }])).toBe(court('planche') + ' remplace ' + court('crunch') + ' dans «\u00a0A\u00a0». ' + court('crunch') + ' sort de «\u00a0B\u00a0».' + fin(court('crunch')));
      expect(dit([{ vers: null, seances: ['A', 'B'] }])).toBe(court('crunch') + ' sort de ton programme.' + fin(court('crunch')));
      // Deux noms que seul le matériel sépare : en entier.
      expect(dit([{ vers: 'developpe_couche_machine', seances: ['A'] }], 'developpe_couche_barre')).toBe(nom('developpe_couche_machine') + ' remplace ' + nom('developpe_couche_barre') + '.' + fin(nom('developpe_couche_barre')));
    });
  });
});

// 23/12/2026 — le nombre choisi quand l'historique n'a pas ce nombre de séances types.
// 24/12/2026 (B11-7) — la limite dépassée : le remède dit est refait sur le même programme, avec la durée dite, et tout y tient.
describe('« C\'est mon maximum » dépassé : le remède dit est vrai', () => {
  // Ce que l'aperçu affiche : la phrase tout de suite, puis la même complétée ; `tours` : les essais joués, un par un.
  const lire = (b) => {
    if (!b.vue().limite) return { dit: null, tours: 0 };
    const v = { textes: [], tours: 0 };
    b.vue().limite((t) => v.textes.push(t));
    while (b.journal.apres.length) { b.journal.apres.shift()(); v.tours++; }
    return { dit: v.textes[v.textes.length - 1], textes: v.textes, tours: v.tours };
  };
  const phrase = (b) => lire(b).dit;
  const ouvert = async (o, profil) => {
    const b = bac(Object.assign({}, o, { profil: Object.assign({ temps_reponse: 'max' }, profil) }));
    await b.appel('ouvrirApercuProgramme()');
    return b;
  };
  test('ses propres séances : aucun exercice ne part, la vraie durée et la durée où tout tient', async () => {
    const profil = { seances_par_semaine: 2 };
    const dit = phrase(await ouvert(HISTORIQUE(), Object.assign({ duree_seance_min: 30 }, profil)));
    expect(dit).toMatch(/je garde les grands mouvements et un exercice par muscle\./);
    const minutes = /Avec (\d+) min par séance, tout tient/.exec(dit);
    expect(minutes).not.toBeNull();
    expect(phrase(await ouvert(HISTORIQUE(), Object.assign({ duree_seance_min: Number(minutes[1]) }, profil)))).toBeNull();
  });
  // 30/12/2026 (accord d'Aurélien) — un programme construit du neuf TIENT dans la limite, et l'aperçu dit ce que ça coûte.
  test('DISCRIMINANT — construit du neuf : 30 min demandées, 30 min au plus, et ce qui est parti se dit', async () => {
    const b = await ouvert({}, { objectif: 'force', seances_par_semaine: 3, duree_seance_min: 30 });
    b.vue().routines.forEach((r) => expect(Number(/(\d+)/.exec(r.duree)[1])).toBeLessThanOrEqual(30));
    const v = lire(b);
    expect(v.dit).toMatch(/^Pour tenir en 30\smin, j’ai retiré .+\. Par semaine, je garde le squat.+ \d\sfois\. Tu fais \d+\sséries par semaine\. En 45\smin, tu en ferais \d+\.$/);
    // Les séries dites sont celles de l'aperçu, et 45 min en donne vraiment plus.
    const n = b.ctx.construit.routines.reduce((t, rt) => t + rt.exercices.reduce((a, l) => a + Modele.seriesDeLaLigne(l), 0), 0);
    expect(Number(/Tu fais (\d+)/.exec(v.dit)[1])).toBe(n);
    expect(Number(/tu en ferais (\d+)/.exec(v.dit)[1])).toBeGreaterThan(n);
  });
  test('R50-1 — l\'aperçu se dessine sans attendre : la durée d\'abord, jamais deux programmes construits dans un tour, puis le remède sur place, gardé au dessin suivant', async () => {
    const b = await ouvert({}, { objectif: 'force', seances_par_semaine: 2, duree_seance_min: 10 });
    let construits = 0;
    const parTour = [];
    b.ctx.Construction = Object.assign({}, Construction, { remedesAEssayer: (...a) => Construction.remedesAEssayer(...a).map((e) => ({ remede: e.remede, tient: () => { construits++; return e.tient(); } })) });
    const textes = [];
    b.vue().limite((t) => textes.push(t));
    expect([textes.length, construits]).toEqual([1, 0]);
    expect(textes[0]).toMatch(/Je ne peux pas retirer plus\.$/);
    while (b.journal.apres.length) { const avant = construits; b.journal.apres.shift()(); parTour.push(construits - avant); }
    expect(parTour.length).toBeGreaterThan(1);
    expect(Math.max(...parTour)).toBe(1);   // « En N min, tu en ferais… » a son tour à lui, sans remède
    const fin = textes[textes.length - 1];
    expect(textes.length).toBe(3);   // le remède, et ce que donnerait plus de temps
    expect(fin).toMatch(/tout tient/);
    expect(fin).toMatch(/tu en ferais/);
    b.appel('rendreApercuDuProgramme()');
    const deuxieme = lire(b);
    expect([deuxieme.textes, deuxieme.tours]).toEqual([[fin], 0]);
  });
  test('un exercice écarté pendant la recherche : l\'ancienne s\'arrête, la phrase dite est celle du nouveau programme', async () => {
    const b = await ouvert({}, { objectif: 'force', duree_seance_min: 30 });
    const vieux = [];
    b.vue().limite((t) => vieux.push(t));
    b.appel('ecarterDansLeProgramme(0, 1)');
    const neuf = lire(b);
    expect(vieux.length).toBe(1);
    expect(neuf.dit).toMatch(/tu en ferais/);
  });
});

// 25/12/2026 (specs/deltas/2026-12-25-programme-de-ceux-qui-s-entrainent.md) — un but qui change construit pour ce but.
describe('le but a changé depuis le dernier programme', () => {
  const NEUF = 'Ton but a changé : je construis 2 séances pour lui, au lieu de repartir des tiennes.';
  const avec = (profil) => { const o = HISTORIQUE(); o.profil = Object.assign({ seances_par_semaine: 2 }, profil); o.fenetre = { debut: '2026-07-09', fin: '2026-10-01' }; return o; };
  const ouvre = async (profil, arguments_) => { const b = bac(avec(profil)); await b.appel('ouvrirApercuProgramme(' + (arguments_ || '') + ')'); return b; };
  test('demandé en changeant de but : construit du neuf, le dit, et « Garder mes 2 séances » y revient sans rien écrire', async () => {
    const b = await ouvre({}, 'null, true');
    expect(b.vue().routines.map((r) => r.nom)).not.toEqual(['Haut', 'Bas']);
    expect(b.vue().voix).toContain(NEUF);
    expect(b.vue().bascule.libelle).toBe('Garder mes 2 séances');
    b.vue().bascule.surClic(); await new Promise((r) => setTimeout(r, 0));
    expect(b.vue().routines.map((r) => r.nom)).toEqual(['Haut', 'Bas']);
    expect(b.vue().voix).toContain('Tu gardes tes 2 séances. Elles datent d\u2019avant ton nouveau but.');
    expect(b.vue().bascule.libelle).toBe('Construire pour mon nouveau but');
    b.vue().bascule.surClic(); await new Promise((r) => setTimeout(r, 0));
    expect(b.vue().voix).toContain(NEUF);
    expect(b.journal.routines).toEqual([]);
    expect(b.journal.profil).toEqual([]);
  });
  test('« Refaire » plus tard : le but changé depuis le dernier programme, dans la fenêtre de ses séances, compte aussi', async () => {
    const b = await ouvre({ programme_construit_le: '2026-06-01T10:00:00Z', objectif_depuis: '2026-09-20T10:00:00Z' });
    expect(b.vue().voix).toContain(NEUF);
  });
  test.each([
    ['aucun programme construit : un premier but n\u2019est pas un changement', { objectif_depuis: '2026-09-20T10:00:00Z' }],
    ['le but date d\u2019avant le programme', { programme_construit_le: '2026-09-25T10:00:00Z', objectif_depuis: '2026-09-20T10:00:00Z' }],
    ['toutes les séances lues ont été faites pour ce but', { programme_construit_le: '2026-05-01T10:00:00Z', objectif_depuis: '2026-06-20T10:00:00Z' }]
  ])('%s : on repart de ses séances', async (_, profil) => {
    const b = await ouvre(profil);
    expect(b.vue().routines.map((r) => r.nom)).toEqual(['Haut', 'Bas']);
    expect(b.vue().voix.join(' ')).not.toMatch(/nouveau but|Ton but a changé/);
  });
  test('sans historique, rien à dire', async () => {
    const b = bac({}); await b.appel('ouvrirApercuProgramme(null, true)');
    expect(b.vue().voix.join(' ')).not.toMatch(/Ton but a changé/);
    expect(b.vue().bascule || null).toBeNull();
  });
});

describe('l\u2019aperçu dit ce qui a été demandé et n\u2019y est pas', () => {
  test('en sèche, avec un historique : la priorité ne reçoit rien, et l\u2019aperçu le dit', async () => {
    const o = HISTORIQUE(); o.profil = { seances_par_semaine: 2, phase: 'seche', priorites: ['bras'] };
    const b = bac(o); await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().voix.filter((t) => /^Priorité /.test(t))).toEqual(['Priorité bras : en sèche, je garde toutes tes séries, je n\u2019en ajoute pas.']);
  });
  test('1 séance choisie : le nombre construit et la raison', async () => {
    const b = bac({ profil: { seances_par_semaine: 1 } }); await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().routines.length).toBe(2);
    expect(b.vue().voix).toContain('Tu as choisi 1 séance par semaine, et je construis de 2 à 6 : voici 2 séances, à faire à tour de rôle.');
  });
});

describe('le nombre choisi et les séances qui reviennent', () => {
  const avec = (n) => { const o = HISTORIQUE(); o.profil = { seances_par_semaine: n }; return o; };
  test('5 choisies, 2 qui reviennent : on en construit 5, on le dit, et « Garder mes 2 séances » y revient ; rien n’est écrit', async () => {
    const b = bac(Object.assign(avec(5), { seances: [{}] }));
    await b.appel('ouvrirApercuProgramme()');
    let v = b.vue();
    expect(v.routines.length).toBe(5);
    expect(v.voix).toContain('Tu as choisi 5 séances et je n\u2019en lis que 2 qui reviennent chez toi : j\u2019en construis 5.');
    expect(v.titre).toBe('Ton programme : 5 séances par semaine.');
    expect(v.voix.join(' ')).not.toMatch(/À ta première séance/);   // 30/12/2026 : ce n'est pas sa première
    expect(v.bascule.libelle).toBe('Garder mes 2 séances');
    v.bascule.surClic(); await new Promise((r) => setTimeout(r, 0));
    v = b.vue();
    expect(v.routines.map((r) => r.nom)).toEqual(['Haut', 'Bas']);
    expect(v.voix).toContain('Tu gardes tes 2 séances, pas les 5 que tu avais choisies.');
    expect(v.bascule.libelle).toBe('Construire 5 séances');
    v.bascule.surClic(); await new Promise((r) => setTimeout(r, 0));
    expect(b.vue().routines.length).toBe(5);
    expect(b.journal.voile).toBe(1);
    expect(b.journal.routines).toEqual([]);
    expect(b.journal.profil).toEqual([]);
  });
  test('PRG-6 — voir l\u2019autre côté et revenir garde les retouches des deux ; un refus fait d\u2019un côté suit de l\u2019autre', async () => {
    const b = bac(avec(5));
    const basculer = async () => { b.vue().bascule.surClic(); await new Promise((r) => setTimeout(r, 0)); };
    const slugs = () => b.vue().routines.map((r) => r.exercices.map((x) => x.slug || x.nom));
    await b.appel('ouvrirApercuProgramme()');
    const premier = b.appel('construit.routines[0].exercices[0].exercise_slug');
    b.appel('ecarterDansLeProgramme(0, 0)');
    const retouche = slugs();
    await basculer();
    expect(b.vue().routines.length).toBe(2);
    const refuse = b.appel('construit.routines[0].exercices[0].exercise_slug');
    b.appel('ecarterDansLeProgramme(0, 0)');
    const garde = slugs();
    await basculer();
    expect(b.vue().routines.length).toBe(5);
    if (refuse === premier) expect(slugs()).toEqual(retouche);
    expect(b.appel('construit.routines.map(function (r) { return r.exercices.map(function (x) { return x.exercise_slug; }); })').flat()).not.toContain(refuse);
    expect(b.appel('construit.routines.map(function (r) { return r.exercices.map(function (x) { return x.exercise_slug; }); })').flat()).not.toContain(premier);
    await basculer();
    expect(slugs()).toEqual(garde);
    expect(b.journal.profil).toEqual([]);
    // Les deux refus restent dits, quel que soit le côté retrouvé : la création les écrit au profil.
    await basculer();
    expect(b.appel('construit.refus')).toEqual(expect.arrayContaining([premier, refuse]));
    expect(b.appel('construit.entree.ecartes')).toEqual(expect.arrayContaining([premier, refuse]));
  });
  test('le compte y est : rien de plus, aucun bouton', async () => {
    const b = bac(avec(2));
    await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().bascule).toBeNull();
    expect(b.vue().voix.join(' ')).not.toMatch(/Tu as choisi/);
  });
  test('la phrase quand il y en a plus que choisi : les laissées de côté, ou toutes gardées', () => {
    const G = globalThis.THGenerateur;
    expect(G.nombreDeSeances(2, ['A', 'B', 'C'], ['A', 'B'], false))
      .toEqual({ phrase: 'Tu as choisi 2 séances : je laisse de côté «\u00a0C\u00a0».', bouton: null });
    expect(G.nombreDeSeances(2, ['A', 'B', 'C'], ['A', 'B', 'C'], false).phrase)
      .toBe('Tu as choisi 2 séances, mais 3 reviennent chaque semaine chez toi : je les garde toutes.');
    expect(G.nombreDeSeances(3, ['A'], ['X', 'Y', 'Z'], false).bouton).toBe('Garder ma séance');
    expect(G.nombreDeSeances(null, ['A'], ['A'], false)).toBeNull();
  });
});

describe('25/12/2026 — une paire séparée le reste quand l’aperçu se reconstruit', () => {
  test('⚠️ DISCRIMINANT — sans réponse à « Enchaîner des exercices ? », rien ne s’écrit au profil et la paire ne revient pas ; « Remettre » efface la séparation', async () => {
    const b = bac({ generateur: Generateur, profil: { objectif: 'muscle', seances_par_semaine: 3, anciennete: '1_a_3_ans', temps_reponse: 'max', duree_seance_min: 45 } });
    await b.appel('ouvrirApercuProgramme()');
    const p = clone(b.appel('construit.paires'))[0];
    expect(p).toBeTruthy();
    const cadres = () => [].concat(...b.vue().routines.map((rt) => [].concat(...rt.exercices.map((x) => (x.superset ? [x.superset] : []).concat(x.notes || [])))));
    const ensemble = () => clone(b.appel('construit.paires')).some((x) => x.a === p.a && x.b === p.b) && cadres().some((c) => c.boutons[0].cle === 'separer:' + p.routine + ':' + p.a + ':' + p.b);
    expect(ensemble()).toBe(true);
    b.ctx.__cle = 'separer:' + p.routine + ':' + p.a + ':' + p.b;
    b.appel('gererLesSupersets(__cle)');
    expect(ensemble()).toBe(false);
    // Séparée, elle reste à sa place, avec « Remettre » et la raison facultative.
    expect(cadres().filter((c) => c.boutons[0].cle === 'remettre:' + p.a + ':' + p.b).map((c) => [c.routine, c.etat, c.question.texte])).toEqual([[p.routine, 'separes', 'Pourquoi ? (facultatif)']]);
    await b.appel('ouvrirApercuProgramme({ garder: false })');
    expect(clone(b.appel('construit.entree.refus_stables'))).toEqual([[p.a, p.b]]);
    expect(ensemble()).toBe(false);
    expect(b.journal.profil).toEqual([]);
    b.ctx.__cle = 'remettre:' + p.a + ':' + p.b;
    b.appel('gererLesSupersets(__cle)');
    expect(clone(b.appel('construit.entree.refus_stables'))).toEqual([]);
  });
});

// 30/12/2026 — « Refaire mon programme » : rien avant « Créer », les choix gardés et dits, l'image et le nom (delta `2026-12-30-seance-et-refaire-mon-programme.md`).
describe('« Refaire mon programme » : l’aperçu', () => {
  const attente = (rep, ecrans) => ({ rep, manque: [], ecrans: ecrans || ['temps'], gestes: {}, champs: {} });
  const ouvrir = async (b, a) => {
    b.ctx.__a = a; b.ctx.Questionnaire = require('../../v2/js/questionnaire.js');
    a.champs = b.appel('champsEnAttente(__a)');
    await b.appel('ouvrirApercuProgramme(null, false, null, __a)');
  };
  test('⚠️ DISCRIMINANT — l’aperçu suit les réponses neuves, le profil ne bouge qu’à « Créer ce programme »', async () => {
    const b = bac({ profil: { seances_par_semaine: 4 } });
    await ouvrir(b, attente({ seances: 2, duree: 45 }));
    expect(b.vue().routines).toHaveLength(2);
    expect(b.journal.profil).toEqual([]);
    expect(b.ctx.profil.seances_par_semaine).toBe(4);
    b.vue().surCreer(); await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
    expect(b.journal.profil[0]).toEqual({ seances_par_semaine: 2, duree_seance_min: 45, temps_reponse: 'max' });
    expect(b.ctx.reponsesEnAttente).toBeNull();
  });
  test('« Garder mon programme actuel » oublie les réponses : ni le profil, ni l’aperçu suivant ne les lisent', async () => {
    const b = bac({ profil: { seances_par_semaine: 4 }, routines: [{ id: 'r1', nom: 'Haut', dossier: 'Mon programme', rang: 0, exercices: [] }] });
    await ouvrir(b, attente({ seances: 2, duree: 45 }));
    expect(b.vue().libelleRefus).toBe('Garder mon programme actuel');
    expect(b.vue().titre).toBe('Ton nouveau programme : 2 séances par semaine.');
    b.vue().surPasMaintenant();
    expect(b.ctx.reponsesEnAttente).toBeNull();
    await b.appel('ouvrirApercuProgramme()');
    expect(b.vue().routines).toHaveLength(4);
    expect(b.journal.profil).toEqual([]);
  });
  test('un format changé dans l’aperçu attend avec les réponses ; sans réponses en attente, il s’écrit tout de suite', async () => {
    const b = bac();
    await ouvrir(b, attente({ seances: 3, duree: 60 }));
    b.appel("poserPourLeProgramme({ format_semaine: 'ppl' })");
    expect(b.journal.profil).toEqual([]);
    expect(b.appel('profilDuProgramme()').format_semaine).toBe('ppl');
    b.appel('oublierLApercu()');
    b.appel("poserPourLeProgramme({ format_semaine: 'ppl' })");
    expect(b.journal.profil).toEqual([{ format_semaine: 'ppl' }]);
  });
  test('⚠️ DISCRIMINANT — la presse choisie à la première séance est gardée, et dite ; « Remettre » la rend pour ce programme', async () => {
    const profil = { seances_par_semaine: 2, objectif: 'muscle', anciennete: 'moins_1_an', cartes_semaine: { modele_presse: { r: 'presse_a_cuisses_horizontal', le: '2026-12-27' } } };
    const avecLHorizontale = (b) => { const ix = Modele.indexerExercices(CATALOGUE.concat(Object.assign({}, INDEX.presse_a_cuisses, { slug: 'presse_a_cuisses_horizontal', nom: 'Presse à Cuisses Horizontale (Machine)' }))); b.ctx.catalogueIndexe = () => ix; return b; };
    const slugs = (b) => [].concat(...b.ctx.construit.routines.map((rt) => rt.exercices.map((l) => l.exercise_slug)));
    const temoin = avecLHorizontale(bac({ profil: Object.assign({}, profil, { cartes_semaine: null }) }));
    await temoin.appel('ouvrirApercuProgramme()');
    expect(slugs(temoin)).toContain('presse_a_cuisses');
    expect(temoin.vue().gardes).toEqual([]);
    const b = avecLHorizontale(bac({ profil }));
    await b.appel('ouvrirApercuProgramme()');
    expect(slugs(b)).toContain('presse_a_cuisses_horizontal');
    expect(slugs(b)).not.toContain('presse_a_cuisses');
    expect(b.vue().gardes.map((g) => [g.texte, g.remettre])).toEqual([['Presse horizontale, à la place de la presse inclinée', 'Remettre l’inclinée']]);
    b.vue().gardes[0].surRemettre();
    expect(slugs(b)).toEqual(slugs(temoin));
    expect(b.vue().gardes).toEqual([]);
    expect(b.journal.profil).toEqual([]);   // la réponse reste
  });
  test('l’image ouvre le geste dans la feuille, et le retour rend l’aperçu', async () => {
    const b = bac();
    await b.appel('ouvrirApercuProgramme()');
    const v = b.vue(), x = v.routines[0].exercices[0], n = b.journal.feuilles.length;
    expect(x.exo.slug).toBeTruthy();
    v.voir.surVoir(x.exo);
    expect(b.journal.geste.exo).toBe(x.exo);
    b.journal.geste.retour();
    expect(b.journal.feuilles.length).toBe(n + 1);
  });
});
