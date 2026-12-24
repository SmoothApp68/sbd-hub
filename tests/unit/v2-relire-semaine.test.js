/** @jest-environment node */
//
// 66A — « LE COACH RELIT TA SEMAINE » (QUESTIONNAIRE-COACH-V2 §5 ter) : `Generateur.relireSemaine` rejoue les onze cas
// de la référence (`fixtures/relire66.py`, `fixtures/cas-66-relire.json`) À L'IDENTIQUE — Aurélien et Profil D au
// 10/10/2026, et huit synthétiques. Un écart se rapporte : il ne se corrige pas dans le cas.
//
// Puis ses invariants (`verifierRelecture`, R1 à R4) : vides sur les onze cas, et chacun MORD sur une sortie trafiquée.
// Puis sa pureté : l'entrée n'est pas touchée (la sèche retire des séries sur une copie).
//
// Environnement node, fuseau Europe/Paris (`jest.globalSetup.js`) : « lundi », « le 14 sept. » se disent en jours
// du calendrier local.

const fs = require('fs');
const path = require('path');

global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/parcours.js');            // 76 : la relecture lit son repère squat ÷ couché
const G = require('../../v2/js/generateur.js');

const DONNEES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-66-relire.json'), 'utf8'));
const SOURCE = fs.readFileSync(path.join(__dirname, '../../v2/js/generateur.js'), 'utf8');

// L'entrée d'un cas : le catalogue commun du fichier, comme `main()` de la référence.
const entreeDe = (cas) => JSON.parse(JSON.stringify(Object.assign({}, cas.entree, { catalogue: DONNEES.catalogue })));
const cas = (nom) => DONNEES.cas.filter((c) => c.nom === nom)[0];
const relu = (nom) => { const e = entreeDe(cas(nom)); return { e, s: G.relireSemaine(e) }; };
const copie = (x) => JSON.parse(JSON.stringify(x));

describe('184 (B6) — le militaire aux haltères est une poussée dans la relecture', () => {
  const pousseeDe = (e) => /(\d+) séries? de tirage pour (\d+) de poussée/.exec(G.relireSemaine(e).semaine.verifs.join(' | '));
  test('le même militaire, à la barre ou aux haltères : la même poussée comptée', () => {
    const e = entreeDe(cas('profil_d-maintien'));
    const nb = (x) => e.routines.reduce((t, r) => t + r.exercices.filter((y) => y.exercise_slug === x).reduce((u, y) => u + y.series.length, 0), 0);
    // On pose un militaire à la barre dans une routine, puis on le remplace par son frère aux haltères.
    e.routines[0].exercices.push({ exercise_slug: 'developpe_militaire_barre', groupe_superset: null,
      series: [{ type_serie: 'travail' }, { type_serie: 'travail' }, { type_serie: 'travail' }] });
    const barre = pousseeDe(copie(e));
    e.routines[0].exercices[e.routines[0].exercices.length - 1].exercise_slug = 'developpe_militaire_haltere';
    expect(nb('developpe_militaire_haltere')).toBe(3);
    const halteres = pousseeDe(copie(e));
    expect(barre).not.toBeNull();
    expect(halteres[2]).toBe(barre[2]);
    // Et sans le militaire, il y a trois séries de poussée de moins : le test compte bien quelque chose.
    e.routines[0].exercices.pop();
    expect(Number(barre[2]) - Number(pousseeDe(copie(e))[2])).toBe(3);
  });
});

describe('66A — relireSemaine : les onze cas de la référence, à l’identique', () => {
  test('le fichier a onze cas (le 11ᵉ, `trois-priorites`, depuis 66B), chacun avec son nom, son pourquoi, son entrée et son attendu', () => {
    expect(DONNEES.reference).toBe('relire66.py');
    expect(DONNEES.cas.map((c) => c.nom)).toEqual(['aurel-seche-avant', 'aurel-seche-apres', 'profil_d-maintien',
      'femme-force-deja-priorite', 'muscle-retards-par-muscle', 'sexe-inconnu', 'constats', 'seche-deux-muscles',
      'sans-barre', 'priorite-deplacements', 'trois-priorites']);
    DONNEES.cas.forEach((c) => {
      expect([c.nom, typeof c.pourquoi === 'string' && c.pourquoi.length > 0, !!c.entree, !!c.attendu])
        .toEqual([c.nom, true, true, true]);
    });
  });

  DONNEES.cas.forEach((c) => {
    test(c.nom + ' — ' + c.pourquoi, () => {
      expect(G.relireSemaine(entreeDe(c))).toEqual(c.attendu);
    });
  });

  test('Aurélien en sèche : les mollets, 9 séries pour 6,4 → 3 séries retirées, mardi 4 → 3, vendredi 5 → 3', () => {
    const { s } = relu('aurel-seche-avant');
    const p = s.semaine.propositions;
    expect(p.map((x) => x.muscle)).toEqual(['mollets']);
    expect(p[0].phrase).toBe('En sèche, tes mollets dépassent ton plus haut volume habituel : 9 séries par semaine pour 6,4.');
    expect(p[0].question).toBe('Retirer 3 séries ? Tes barres ne bougent pas.');
    expect(p[0].lignes.map((l) => [l.de, l.a])).toEqual([[4, 3], [5, 3]]);
    // Son squat vaut 1,04 fois son couché : un fait et une proposition, jamais l'étiquette « en retard » (179, D1).
    expect(s.historique.barres.filter((b) => b.retard)).toEqual([]);
    expect(s.historique.ratio).not.toBeNull();
    expect(s.historique.ratio.phrase).toMatch(/^Ton squat vaut 1,04 × ton couché ; repère de pratiquants 1,21\.$/);
    // Ses trois priorités (dos, jambes, épaules) sont prises (66B) : pas de bouton de priorité, le gris le dit.
    expect(s.historique.ratio.proposition).toBeNull();
    expect(s.historique.ratio.gris).toMatch(/ Tes priorités sont déjà prises : tu peux en changer dans ton profil\.$/);
    // Après son geste : plus de proposition.
    expect(relu('aurel-seche-apres').s.semaine.propositions).toEqual([]);
  });

  // 66B (E1) — LA PLACE DES PRIORITÉS, lue dans `Profil.PRIORITES_MAX` (jamais un 3 en dur).
  test('trois priorités : deux sans le squat → proposition ; trois → aucune, et le gris renvoie au profil ; trois dont le squat → « C’est déjà ta priorité. »', () => {
    const avec = (priorites) => { const e = entreeDe(cas('priorite-deplacements')); e.priorites = priorites; return G.relireSemaine(e).historique.ratio; };
    const deux = avec(['dos']);
    expect(deux.proposition && deux.proposition.type).toBe('priorite');
    expect(deux.gris).not.toMatch(/priorit/);
    const trois = avec(['dos', 'epaules', 'jambes']);
    expect(trois.proposition).toBeNull();
    expect(trois.gris).toMatch(/\. Tes priorités sont déjà prises : tu peux en changer dans ton profil\.$/);
    const dont = avec(['dos', 'squat_barre', 'jambes']);
    expect(dont.proposition).toBeNull();
    expect(dont.gris).toMatch(/\. C'est déjà ta priorité\.$/);
    // La limite est celle du profil, lue à l'appel.
    expect(globalThis.THProfil.PRIORITES_MAX).toBe(2);
    expect(SOURCE).toMatch(/Profil\.PRIORITES_MAX/);
  });

  test('Profil D : hors sèche, aucun retrait ; 1,32 → pas de retard ; le militaire de plus de 12 mois « pas encore dépassé »', () => {
    const { s } = relu('profil_d-maintien');
    expect(s.semaine.propositions).toEqual([]);
    expect(s.historique.ratio).toBeNull();
    const militaire = s.historique.barres.filter((b) => b.slug === 'developpe_militaire_barre')[0];
    expect(militaire.detail).toMatch(/^record en octobre 2025, pas encore dépassé · /);
  });
});

describe('66A — verifierRelecture : les invariants R1 à R4', () => {
  test('vide sur les onze cas', () => {
    DONNEES.cas.forEach((c) => {
      const e = entreeDe(c);
      expect([c.nom, G.verifierRelecture(e, G.relireSemaine(e))]).toEqual([c.nom, []]);
    });
  });

  test('R1 — un retrait qui AJOUTE une série se voit ; un retrait qui vide un exercice aussi', () => {
    const { e, s } = relu('aurel-seche-avant');
    const ajoute = copie(s);
    ajoute.semaine.propositions[0].lignes[0].a = ajoute.semaine.propositions[0].lignes[0].de + 1;
    expect(G.verifierRelecture(e, ajoute)).toEqual(['R1 une proposition de sèche ajoute ou vide un exercice']);
    const vide = copie(s);
    vide.semaine.propositions[0].lignes[1].a = 0;
    expect(G.verifierRelecture(e, vide)).toEqual(['R1 une proposition de sèche ajoute ou vide un exercice']);
  });

  test('R2 — un retrait hors sèche se voit', () => {
    const { e, s } = relu('aurel-seche-avant');
    const maintien = copie(e);
    maintien.profil.phase = 'maintien';
    expect(G.verifierRelecture(maintien, s)).toEqual(['R2 retrait hors sèche']);
  });

  test('R3 — une proposition sans « non » se voit', () => {
    const { e, s } = relu('aurel-seche-avant');
    const sansNon = copie(s);
    delete sansNon.semaine.propositions[0].non;
    expect(G.verifierRelecture(e, sansNon)).toEqual(['R3 une proposition sans « oui » ni « non »']);
  });

  test('R3 — la priorité de « Ton historique » sans « non » se voit aussi (66A bis)', () => {
    const { e, s } = relu('priorite-deplacements');
    expect(s.historique.ratio.proposition.type).toBe('priorite');
    const sansNon = copie(s);
    delete sansNon.historique.ratio.proposition.non;
    expect(G.verifierRelecture(e, sansNon)).toEqual(['R3 une proposition sans « oui » ni « non »']);
    const sansOui = copie(s);
    sansOui.historique.ratio.proposition.oui = '';
    expect(G.verifierRelecture(e, sansOui)).toEqual(['R3 une proposition sans « oui » ni « non »']);
  });

  test('R4 — un repère de ratio avec l’objectif Muscle se voit', () => {
    const { e, s } = relu('muscle-retards-par-muscle');
    expect(s.historique.ratio).toBeNull();
    const avecRatio = copie(s);
    avecRatio.historique.ratio = copie(relu('aurel-seche-avant').s.historique.ratio);
    expect(G.verifierRelecture(e, avecRatio)).toEqual(['R4 un repère de ratio hors Force / Les deux']);
  });
});

describe('66A — relireSemaine est pure', () => {
  test('l’entrée n’est pas modifiée (copie profonde comparée avant et après), sur les onze cas', () => {
    DONNEES.cas.forEach((c) => {
      const e = entreeDe(c);
      const avant = copie(e);
      G.relireSemaine(e);
      G.verifierRelecture(e, G.relireSemaine(e));
      expect([c.nom, e]).toEqual([c.nom, avant]);
    });
  });

  test('`aujourdhui` en date locale (l’instant de l’écran) ou en jour civil : la même relecture', () => {
    ['priorite-deplacements', 'aurel-seche-avant', 'profil_d-maintien'].forEach((nom) => {
      const e = entreeDe(cas(nom));
      e.aujourdhui = new Date(2026, 9, 10, 20, 30);
      expect([nom, G.relireSemaine(e)]).toEqual([nom, cas(nom).attendu]);
    });
  });

  test('deux relectures de la même entrée rendent la même chose', () => {
    const e = entreeDe(cas('seche-deux-muscles'));
    expect(G.relireSemaine(e)).toEqual(G.relireSemaine(e));
  });

  test('ni horloge, ni DOM, ni réseau, ni stockage dans le module', () => {
    const code = SOURCE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const interdits = [/\bDate\.now\b/, /\bnew\s+Date\s*\(\s*\)/, /\bdocument\b/, /\bwindow\b/, /\bfetch\b/,
      /\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/];
    expect(interdits.filter((r) => r.test(code)).map(String)).toEqual([]);
  });

  test('elle lit les définitions existantes, elle ne les recopie pas', () => {
    const code = SOURCE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    ['Modele.estTravailPrevuAvecReculs', 'Semaine.sommeDesSeries', 'Semaine.libelleMuscle', 'Moteur.estPolyarticulaire',
      'Semaine.porteDuVolume', 'Moteur.motsDesMuscles', 'Modele.nombre', 'Modele.arrondi',
      'Modele.chargeFois', 'Modele.quand', 'Modele.moisAnnee', 'Modele.freresDe', 'Periode.moisAvant']   // MOTEUR §9.51 ter : « un record d'au moins 12 mois » est une date calendaire, `THPeriode.moisAvant`
      .forEach((f) => expect([f, code.indexOf(f + '(') >= 0]).toEqual([f, true]));
    // Un seul compte de séries dans tout le générateur : `musclesPonderes` est la table du jeu (24/12/2026).
    expect(code.indexOf('musclesPonderes')).toBe(-1);
    // Ni les poids, ni les mois, ni les libellés, ni les singuliers recopiés.
    ['0.25', "'janvier'", "'sept.'", "'Deltoïde latéral'", 'SINGULIERS', 'LIBELLES'].forEach((x) =>
      expect([x, code.indexOf(x) >= 0]).toEqual([x, false]));
  });

  test('les tables de la relecture, une fois, exportées', () => {
    expect(G.BARRES.map((b) => b[0])).toEqual(['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_barre',
      'developpe_militaire_barre']);
    // 76 : plus de repère squat ÷ couché ici — c'est celui de « Ton parcours » (`parcours.js`).
    expect(G.RATIO_SQUAT_COUCHE).toBeUndefined();
    expect([/\bvar (RATIO|REPERE)_SQUAT_COUCHE\b/.test(SOURCE), /comp[ée]titeurs|van den Hoek/.test(SOURCE)]).toEqual([false, false]);
    expect([G.SECHE_DEPASSEMENT, G.PAR_SEANCE, G.PEU_TRAVAILLE]).toEqual([1.3, 11, 2]);
    ['SECHE_DEPASSEMENT', 'PAR_SEANCE', 'PEU_TRAVAILLE', 'MUSCLES_SUIVIS',
      'TIRAGE', 'BARRES'].forEach((t) => {
      expect([t, (SOURCE.match(new RegExp('\\bvar ' + t + '\\b', 'g')) || []).length]).toEqual([t, 1]);
    });
    // Les barres du fait (`faits.js`) sont celles de la relecture, dans le même ordre.
    const Faits = require('../../v2/js/faits.js');
    expect(Faits.creer().BARRES_DU_BILAN).toEqual(G.BARRES.map((b) => b[0]));
  });
});

// ── 76 — UN SEUL REPÈRE SQUAT ÷ COUCHÉ ──────────────────────────────────────
// La relecture et « Ton parcours » lisent le même repère (1,21 homme, 1,52 femme) avec la même lecture : « en dessous »
// sous 95 % du repère. Couché 100 kg, le squat fait le rapport ; la relecture dit le retard exactement quand le
// parcours lit « en dessous ».
describe('76 — la relecture et le parcours donnent la même lecture du squat ÷ couché', () => {
  const P = require('../../v2/js/parcours.js');
  const relecture = (sexe, squat) => {
    const e = entreeDe(cas('priorite-deplacements'));
    e.profil.sexe = sexe;
    e.barres.squat_barre.record.charge = squat;
    const h = G.relireSemaine(e).historique;
    return { retard: h.ratio !== null, ratio: h.ratio };   // 179 (D1) : plus d'étiquette `retard` — la lecture « en dessous » est le ratio présent
  };

  test('homme 1,14 → en dessous, 1,15 → proche ; femme 1,44 → en dessous, 1,45 → proche — dans les deux modules', () => {
    [['homme', 114, 1.14, 'en dessous'], ['homme', 115, 1.15, 'proche'],
     ['femme', 144, 1.44, 'en dessous'], ['femme', 145, 1.45, 'proche']].forEach(([sexe, squat, rapport, lu]) => {
      expect([sexe, rapport, P.repereSquatCouche(rapport, sexe).lecture]).toEqual([sexe, rapport, lu]);
      const r = relecture(sexe, squat);
      expect([sexe, rapport, r.retard, r.ratio !== null]).toEqual([sexe, rapport, lu === 'en dessous', lu === 'en dessous']);
    });
  });

  test('les phrases : « environ 1,21 » (homme), « environ 1,52 » (femme), et les carnets d’entraînement', () => {
    expect(relecture('homme', 114).ratio.phrase)
      .toBe('Ton squat vaut 1,14 × ton couché ; repère de pratiquants 1,21.');
    expect(relecture('femme', 144).ratio.phrase)
      .toBe('Ton squat vaut 1,44 × ton couché ; repère de pratiquants 1,52.');
    expect(relecture('homme', 114).ratio.gris).toMatch(/^Ces repères viennent de carnets d'entraînement, et ta morphologie peut jouer\. Ce qu'on voit chez toi : /);
  });

  test('sexe non précisé : pas de repère, ni dans le parcours ni dans la relecture', () => {
    expect(P.repereSquatCouche(1.0, null)).toEqual({ repere: null, lecture: null });
    expect(relecture(null, 100).ratio).toBeNull();
  });
});
