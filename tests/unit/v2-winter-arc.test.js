/** @jest-environment node */
//
// 12/12/2026 — WINTER ARC (BILANS-V2 delta § Winter Arc ; maquette-saison-v2) : un défi FACULTATIF, un contrat (`profiles.winter_arc`, v2_159) ;
// UNE fonction de « meilleure série de travail sur une fenêtre » lue par le départ et par l'arrivée ; UN écran de « Ton année » seulement si un
// mouvement a monté ; la file du profil comme seul écrivain. Des fixtures SYNTHÉTIQUES.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
require('../../v2/js/bilans.js');
const Bilans = global.THBilans;
const Faits = require('../../v2/js/faits.js');
const Annee = require('../../v2/js/annee.js');
const Hote = require('../../v2/js/bilan3d.js');
const V2 = path.join(__dirname, '../../v2');

const CATALOGUE = [
  { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] },
  { slug: 'developpe_couche_barre', nom: 'Développé Couché (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: [] },
  { slug: 'souleve_de_terre_barre', nom: 'Soulevé de Terre (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['ischios'], muscles_secondaires: [] },
  { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['deltoide_anterieur'], muscles_secondaires: [] },
  { slug: 'tractions', nom: 'Tractions', equipement: 'aucun', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'tractions_assistees', nom: 'Tractions assistées', equipement: 'machine', charge: 'assistance', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] },
  { slug: 'tapis', nom: 'Tapis', equipement: 'machine', mesure: 'distance_temps', muscles_primaires: [], muscles_secondaires: [] }
];
const INDEX = Modele.indexerExercices(CATALOGUE);
const AUJ = new Date(2026, 11, 31, 12);
const ANNEE = Bilans.periodeDeLAnnee(2026);

let n = 0;
function seance(jour, series) {
  const id = 's' + (++n);
  return { id, jour, series: series.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: x[0], charge_kg: x[1], reps: x[2],
    type_serie: x[3] || 'travail', rang: i + 1 })) };
}
function corpusDe(seances) {
  const sc = [], series = [];
  seances.slice().sort((a, b) => (a.jour < b.jour ? 1 : -1)).forEach((s) => {
    sc.push({ id: s.id, debut: s.jour + 'T17:00:00Z', fin: s.jour + 'T18:00:00Z', statut: 'terminee' });
    s.series.forEach((x) => series.push(x));
  });
  return { seances: sc, series, exercices: CATALOGUE, seriesDe: (id) => series.filter((x) => x.session_id === id), catalogue: () => INDEX, journal: [] };
}
const CONTRAT = { debut: '2026-12-10', mouvements: ['squat_barre', 'developpe_militaire_barre', 'tractions', 'souleve_de_terre_barre'], phrase: 'Une barre à la fois.' };
// novembre : le départ ; décembre : l'arrivée.
function corpus(sur) {
  return corpusDe([
    seance('2026-10-30', [['squat_barre', 200, 1]]),                       // hors du mois d'avant : ne compte pas
    seance('2026-11-03', [['squat_barre', 130, 5], ['squat_barre', 137.5, 3], ['squat_barre', 100, 5, 'echauffement'], ['developpe_militaire_barre', 57.5, 8], ['tractions', null, 9]]),
    seance('2026-11-24', [['squat_barre', 137.5, 2], ['developpe_militaire_barre', 55, 8]]),
    seance('2026-12-03', [['squat_barre', 150, 3]]),                       // avant l'activation (10 déc.) : ne compte pas dans l'arrivée
    seance('2026-12-14', [['squat_barre', 137.5, 4], ['developpe_militaire_barre', 62.5, 3], ['tractions', null, 9], ['souleve_de_terre_barre', 180, 3]])
  ].concat(sur || []));
}

describe('UNE fonction : la meilleure série de travail sur une fenêtre', () => {
  const f = Faits.creer(), c = corpus();
  test('la plus lourde ; à charge égale, le plus de reps ; l’échauffement ne compte pas ; la fenêtre est inclusive', () => {
    expect(f.meilleureSerieDeTravail(c, 'squat_barre', '2026-11-01', '2026-11-30')).toEqual({ charge: 137.5, reps: 3, jour: '2026-11-03' });
    expect(f.meilleureSerieDeTravail(c, 'squat_barre', '2026-11-03', '2026-11-03')).toEqual({ charge: 137.5, reps: 3, jour: '2026-11-03' });
    expect(f.meilleureSerieDeTravail(c, 'squat_barre', '2026-10-30', '2026-10-30').charge).toBe(200);
  });
  test('au poids du corps : le plus de reps, sans charge ; une fenêtre sans série : null, jamais inventé', () => {
    expect(f.meilleureSerieDeTravail(c, 'tractions', '2026-11-01', '2026-11-30')).toEqual({ charge: null, reps: 9, jour: '2026-11-03' });
    expect(f.meilleureSerieDeTravail(c, 'souleve_de_terre_barre', '2026-11-01', '2026-11-30')).toBeNull();
  });
  test('une seule définition : faits.js la déclare une fois, le départ et l’arrivée l’appellent', () => {
    const src = fs.readFileSync(path.join(V2, 'js/faits.js'), 'utf8');
    expect(src.match(/function meilleureSerieDeTravail\(/g)).toHaveLength(1);
    const dep = src.slice(src.indexOf('function departDeWinterArc'), src.indexOf('function meilleurQueLeDepart'));
    const clo = src.slice(src.indexOf('function clotureDeWinterArc'), src.indexOf('function choixDeWinterArc'));
    expect(dep).toMatch(/meilleureSerieDeTravail\(/);
    expect(clo).toMatch(/meilleurQueLeDepart\(/);
  });
});

describe('le départ : le mois calendaire qui précède `debut`', () => {
  const f = Faits.creer();
  test('par mouvement, la plus lourde de novembre ; sans série, la première séance depuis `debut` ; sinon OMIS', () => {
    const d = f.departDeWinterArc(corpus(), CONTRAT);
    expect(d.mois).toBe('2026-11');
    expect(d.mouvements.map((m) => [m.slug, m.mesure])).toEqual([
      ['squat_barre', '137,5\u00a0kg × 3'], ['developpe_militaire_barre', '57,5\u00a0kg × 8'], ['tractions', '9 reps'], ['souleve_de_terre_barre', '180\u00a0kg × 3']]);   // pas de soulevé en novembre : sa première séance du contrat
    expect(d.mouvements.filter((m) => m.premiere).map((m) => m.slug)).toEqual(['souleve_de_terre_barre']);
  });
  test('un contrat posé en janvier relit décembre ; un exercice assisté ne se nomme pas', () => {
    const d = f.departDeWinterArc(corpus(), { debut: '2027-01-02', mouvements: ['squat_barre', 'tractions_assistees'], phrase: '' });
    expect(d.mois).toBe('2026-12');
    expect(d.mouvements.map((m) => m.slug)).toEqual(['squat_barre']);
  });
  test('la carte : proposée du 1er décembre au 20 février, active jusqu’à un mois après la fin de l’hiver, sinon rien', () => {
    expect(f.etatDeWinterArc(null, '2026-12-01')).toBe('proposer');
    expect(f.etatDeWinterArc(null, '2026-12-31')).toBe('proposer');
    expect(f.etatDeWinterArc(null, '2026-11-30')).toBeNull();
    expect(f.etatDeWinterArc(null, '2027-01-02')).toBe('proposer');
    expect(f.etatDeWinterArc(null, '2027-02-20')).toBe('proposer');
    expect(['2027-02-21', '2027-03-20', '2027-03-21', '2027-10-01'].map((j) => f.etatDeWinterArc(null, j))).toEqual([null, null, null, null]);
    expect(f.etatDeWinterArc(CONTRAT, '2026-12-12')).toBe('actif');
    expect(f.etatDeWinterArc(CONTRAT, '2027-01-05')).toBe('actif');
    expect(f.etatDeWinterArc(CONTRAT, '2027-04-20')).toBe('actif');
    expect(f.etatDeWinterArc(CONTRAT, '2027-04-21')).toBeNull();
    expect(f.etatDeWinterArc(CONTRAT, '2027-12-05')).toBe('proposer');   // un contrat d’il y a un an n’est pas celui de cette année
  });
});

describe('le dernier jour : le 20 mars qui suit le départ (décision d’Aurélien, 27/12/2026)', () => {
  test('en décembre, celui de l’année d’après ; en janvier, celui de l’année ; une seule fonction', () => {
    const f = Faits.creer();
    expect(['2026-12-01', '2026-12-31', '2027-01-02', '2027-03-20', '2027-03-21'].map(f.finDeWinterArc)).toEqual(['2027-03-20', '2027-03-20', '2027-03-20', '2027-03-20', '2028-03-20']);
    ['js/faits.js', 'js/app.js'].forEach((x) => expect(fs.readFileSync(path.join(V2, x), 'utf8').match(/contrat\.debut[^\n]{0,40}12-31/)).toBeNull());
  });
});

describe('la clôture : seuls les mouvements qui ont monté', () => {
  const f = Faits.creer();
  test('charge plus haute ou plus de reps à charge égale ; une série égale, plus basse ou sans départ n’est pas montrée', () => {
    const c = corpus();
    const k = f.clotureDeWinterArc(c, CONTRAT, null, '2026-12-31');
    // squat : 137,5 × 3 → 150 ? NON : la série du 3 déc. est AVANT l'activation ; 137,5 × 4 est plus de reps à charge égale ; militaire : 57,5 × 8 → 62,5 × 3 est plus lourd mais vaut moins, il n'a pas avancé ;
    // tractions : 9 → 9 (égal) ; soulevé : sans départ.
    expect(k.mouvements.map((m) => [m.slug, m.depart.mesure, m.arrivee.mesure])).toEqual([
      ['squat_barre', '137,5\u00a0kg × 3', '137,5\u00a0kg × 4']]);
    expect(k.phrase).toBe('Une barre à la fois.');
    expect(k.debut).toBe('2026-12-10');
  });
  test('au poids du corps, plus de reps seulement ; une baisse n’est jamais dite', () => {
    const c = corpus([seance('2026-12-20', [['tractions', null, 11], ['developpe_militaire_barre', 50, 5]])]);
    const k = f.clotureDeWinterArc(c, CONTRAT, null, '2026-12-31');
    expect(k.mouvements.map((m) => m.slug)).toEqual(['squat_barre', 'tractions']);
    expect(k.mouvements[1].arrivee.mesure).toBe('11 reps');
  });
  test('rien n’a monté, pas de contrat, ou un contrat d’une autre année : aucun écran (null)', () => {
    const rien = corpusDe([seance('2026-11-03', [['squat_barre', 140, 5]]), seance('2026-12-14', [['squat_barre', 135, 5]])]);
    expect(f.clotureDeWinterArc(rien, CONTRAT, null, '2026-12-31')).toBeNull();
    expect(f.clotureDeWinterArc(corpus(), null, null, '2026-12-31')).toBeNull();
    expect(f.clotureDeWinterArc(corpus(), CONTRAT, 2026, '2027-01-02')).toBeNull();   // le bilan 2026 ne clôt pas un défi qui finit en mars
    expect(f.clotureDeWinterArc(corpus(), CONTRAT, 2027, '2027-12-31')).toMatchObject({ fin: '2027-03-20' });
    expect(f.clotureDeWinterArc(corpus(), CONTRAT, 2028, '2028-12-31')).toBeNull();
  });
  test('l’arrivée ne lit pas le futur : la fenêtre s’arrête au jour donné', () => {
    expect(f.clotureDeWinterArc(corpus(), CONTRAT, null, '2026-12-12')).toBeNull();
  });
});

describe('le choix du contrat : les priorités d’abord, puis couché et soulevé ; quatre au plus', () => {
  const f = Faits.creer();
  test('défaut coché = priorités qui sont des exercices + couché + soulevé (s’ils sont au catalogue), au plus 4', () => {
    const k = f.choixDeWinterArc(corpus(), ['squat_barre', 'tractions', 'developpe_militaire_barre'], '2026-12-12');
    expect(k.coches).toEqual(['squat_barre', 'tractions', 'developpe_militaire_barre', 'developpe_couche_barre']);
    expect(k.propose.map((x) => x.slug).slice(0, 4)).toEqual(k.coches);
    const sans = f.choixDeWinterArc(corpus(), ['jambes'], '2026-12-12');   // « jambes » est un muscle, pas un exercice
    expect(sans.coches).toEqual(['developpe_couche_barre', 'souleve_de_terre_barre']);
    expect(sans.propose.map((x) => x.slug)).not.toContain('tractions_assistees');
    expect(sans.propose.map((x) => x.slug)).not.toContain('tapis');
  });
});

describe('le contrat s’écrit par la file du profil, borné', () => {
  test('champsEcrits : 1 à 4 mouvements, une phrase de 140 au plus ; null abandonne ; le reste ne part pas', () => {
    const ok = Profil.champsEcrits({ winter_arc: { debut: '2026-12-10', mouvements: ['a', 'b', 'a', 'c', 'd', 'e'], phrase: '  Une   phrase ' + 'x'.repeat(200) } });
    expect(ok.winter_arc.mouvements).toEqual(['a', 'b', 'c', 'd']);
    expect(ok.winter_arc.phrase.length).toBe(140);
    expect(Profil.champsEcrits({ winter_arc: null })).toEqual({ winter_arc: null });
    expect(Profil.champsEcrits({ winter_arc: { debut: '2026-12-10', mouvements: [] } })).toEqual({});
    expect(Profil.champsEcrits({ winter_arc: { debut: 'demain', mouvements: ['a'] } })).toEqual({});
    expect(Profil.champsEcrits({ winter_arc: 'oui' })).toEqual({});
    expect(Profil.champsEcrits({ winter_arc: { debut: '2026-12-10', mouvements: ['a'] } }).winter_arc.phrase).toBe('');
  });
  test('colonne facultative, lue et nommée au refus', () => {
    const d = fs.readFileSync(path.join(V2, 'js/donnees.js'), 'utf8');
    expect(d).toMatch(/COLONNES_FACULTATIVES = \[[^\]]*'winter_arc'/);
    expect(d).toMatch(/'coach_parler_accord_a, ' \+[\s\S]*?'winter_arc, ' \+[\s\S]*?'volume_programme, ' \+[\s\S]*?'figure_visee, ' \+[\s\S]*?'reglages_exercices, ' \+[\s\S]*?'apercu_inconnus, ' \+[\s\S]*?'isolations_en_plus, ' \+[\s\S]*?'supersets';/);
    expect(Profil.phraseRefusProfil(['winter_arc'])).toMatch(/Winter Arc/);
  });
  test('seule la file écrit : `winter_arc:` n’apparaît que dans un `poserProfil({` (hors profil.js et donnees.js)', () => {
    const fautes = [];
    fs.readdirSync(path.join(V2, 'js')).filter((f) => /\.js$/.test(f) && f !== 'profil.js' && f !== 'donnees.js').forEach((f) => {
      fs.readFileSync(path.join(V2, 'js', f), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).forEach((l, k) => {
        if (/\bwinter_arc\s*:/.test(l) && !/\b(?:poserProfil|ecrireProfil)\(\{/.test(l)) fautes.push(f + ':' + (k + 1) + ' ' + l.trim().slice(0, 100));
      });
    });
    expect(fautes).toEqual([]);
  });
});

describe('« Ton année » : UN écran de plus, avant la plaque, seulement si un mouvement a monté', () => {
  const f = Faits.creer(), c = corpus();
  const bilan = f.bilanDePeriode(c, ANNEE, AUJ, {});
  const vueDe = (winterArc) => ({ trois_d: true, aujourdhui: '2026-12-31', qui: 'aurel_br', bilan, winterArc,
    medaillesAnnee: { total: 0, niveaux: { or: 0, argent: 0, bronze: 0 }, medailles: [] }, ors: null });
  const k = f.clotureDeWinterArc(c, CONTRAT, null, '2026-12-31');
  const cles = (l) => l.map((x) => x.cle);

  test('lecteur 2D : « winter » juste avant la plaque ; sans clôture, aucun écran', () => {
    const avec = cles(Annee.ecrans(vueDe(k)));
    expect(avec.indexOf('winter')).toBe(avec.length - 2);
    expect(avec[avec.length - 1]).toBe('plaque');
    expect(cles(Annee.ecrans(vueDe(null)))).not.toContain('winter');
    expect(cles(Annee.ecrans(vueDe(undefined)))).not.toContain('winter');
  });
  test('l’écran dit des faits : « départ → arrivée » par mouvement qui a monté, la phrase de la personne, ni reproche ni « bravo »', () => {
    const e = Annee.ecrans(vueDe(k)).find((x) => x.cle === 'winter');
    expect(e.lignes).toEqual([
      { n: 'Squat', v: '137,5\u00a0kg × 3 → 137,5\u00a0kg × 4' }]);
    expect(e.total).toEqual(['« Une barre à la fois. »']);
    expect(e.txt[0]).toBe('De ta plus lourde série de novembre à ta meilleure depuis le ' + Modele.jourDit('2026-12-10'));
    const tout = JSON.stringify(e);
    expect(tout).not.toMatch(/bravo|manqu|échec|raté|série de jours|assidu|objectif atteint|tractions|souleve/i);
  });
  test('une série plus lourde de janvier compte, une d’après le 20 mars non, et l’écran dit les dates du contrat', () => {
    const j = f.clotureDeWinterArc(corpus([seance('2027-01-05', [['squat_barre', 160, 3]]), seance('2027-03-22', [['squat_barre', 170, 3]])]), CONTRAT, 2027, '2027-04-02');
    expect(j.fin).toBe('2027-03-20');
    expect(j.mouvements[0].arrivee).toMatchObject({ charge: 160, reps: 3 });
    const e = Annee.ecrans(Object.assign(vueDe(j), { aujourdhui: '2027-04-02' })).find((x) => x.cle === 'winter');
    expect(e.txt[0].replace(/\u00a0/g, ' ')).toBe('De ta plus lourde série de novembre à ta meilleure du 10 déc. 2026 au 20 mars 2027.');
  });
  test('lecteur 3D : « winter » avant la plaque, même sous le plancher (il ne compte pas pour le plancher) ; rien sans clôture', () => {
    expect(cles(Annee.sequence3D(vueDe(k)))).toEqual(expect.arrayContaining(['winter', 'plaque']));
    const seq = cles(Annee.sequence3D(vueDe(k)));
    expect(seq[seq.length - 2]).toBe('winter');
    expect(cles(Annee.sequence3D(vueDe(null)))).not.toContain('winter');
    const s = Annee.ecrans3D(vueDe(k));
    expect(s.sousPlancher).toBe(cles(s.contenu).length < 3);
    if (s.sousPlancher) expect(cles(Annee.sequence3D(vueDe(k)))).toEqual(['winter', 'plaque']);
    const w = s.winter;
    expect(w.donnees.lignes).toHaveLength(1);
    expect(w.donnees.phrase).toBe('« Une barre à la fois. »');
    expect(w.image).toMatchObject({ cle: 'winter', fichier: 'trainbase-annee-2026-winter.png' });
  });
  test('le document-écran : sans three, sans WebGL, sans script ni style en ligne, fichiers servis, aucune donnée de maquette', () => {
    const h = Hote.documentDe('winter');
    expect(h).not.toMatch(/<script(?![^>]*\bsrc=)/);
    expect(h).not.toMatch(/\sstyle=|<style|javascript:/);
    expect(h).toContain('<link rel="stylesheet" href="/bilan/texte.css">');
    expect(h).not.toContain('three');
    (Hote.SCRIPTS.winter).forEach((src) => expect([src, fs.existsSync(path.join(V2, src))]).toEqual([src, true]));
    expect(fs.existsSync(path.join(V2, 'bilan/texte.css'))).toBe(true);
    const src = fs.readFileSync(path.join(V2, 'js/bilan-texte.js'), 'utf8');
    expect(src).toMatch(/THBilanEcran\.surDonnees/);
    expect(src).toMatch(/sans3d: true/);
    expect(src).not.toMatch(/aurel|innerHTML|eval\(|new Function|style=/);
  });
  test('rien dans la coquille du service worker', () => {
    expect(require('../../v2/service-worker.js').SHELL.filter((x) => /winter/.test(x))).toEqual([]);
  });
});

describe('la carte de Progression lit, ne calcule pas', () => {
  const rendu = fs.readFileSync(path.join(V2, 'js/rendu.js'), 'utf8');
  const bloc = rendu.slice(rendu.indexOf('function blocWinterArc'), rendu.indexOf('PR 6 des mots (lexique fermé, MAQUETTE-PR6'));
  test('aucune série, aucun formateur de poids, aucun calcul de série dans le rendu ; « Abandonner » n’écrit rien lui-même', () => {
    expect(bloc).not.toMatch(/meilleureSerie|departDe|clotureDe|kgTexte|Math\.|poserProfil|THDonnees/);
    expect(bloc).toMatch(/Abandonner/);
    expect(bloc).toMatch(/Activer le Winter Arc/);
  });
  test('la carte dit le dernier jour, avant et après l’activation, jamais « fin d’année »', () => {
    expect(bloc).not.toMatch(/fin d’année|31 décembre|1er janvier/);
    expect(bloc.match(/jourDit\(v\.jusquAu/g)).toHaveLength(2);
  });
  test('aucun reproche : ni série de jours, ni assiduité, ni « manqué » dans la carte et la feuille', () => {
    expect(bloc).not.toMatch(/série de jours|assidu|manqu|échec|raté|bravo|streak/i);
  });
  test('app.js : écrit par poserProfil, activable quand faits.etatDeWinterArc le dit, abandon = null', () => {
    const app = fs.readFileSync(path.join(V2, 'js/app.js'), 'utf8');
    expect(app).toMatch(/poserProfil\(\{ winter_arc: \{ debut: jourDuJour\(\), mouvements: slugs, phrase: phrase \} \}\)/);
    expect(app).toMatch(/poserProfil\(\{ winter_arc: null \}\)/);
    expect(app).toMatch(/faits\.etatDeWinterArc\(contrat/);
    expect(app).toMatch(/vue\.winterArc = faits\.clotureDeWinterArc\(/);
  });
});
