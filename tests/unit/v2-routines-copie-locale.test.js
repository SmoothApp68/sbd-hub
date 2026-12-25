//
// Les routines ont un magasin local (`cache.js`, créé à la version 9) : à froid sans réseau, on démarre depuis la copie du téléphone.
// Voir `v2-seance-hors-reseau.test.js` pour le défaut. Environnement jsdom (rendu.js).
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
require('../../v2/js/routines.js');
const { bac } = require('./aide-bac-app.js');
const ligneRoutine = (id, nom) => ({ id, nom, dossier: null, rang: 1, routine_exercises: [] });
const boutons = (c) => Array.from(c.querySelectorAll('button')).map((b) => b.textContent.trim());

describe('à froid, sans réseau, AVEC la copie du téléphone', () => {
  // `chargerRoutines` réel : le réseau échoue, la copie locale sert.
  function chargement(gardees, reseau) {
    const vrais = {
      routines: [], etatRoutines: { code: 'jamais', message: '' }, generationRoutines: 0, derniereLectureRoutines: 0, lectureDesRoutines: null,
      routinesDuTelephone: false, verificationSeance: null,
      routinesPretes: () => true, relireLaSeanceAvecLesRoutines: () => {},
      normaliserRoutine: (r) => r, texteErreur: (e) => String(e.message || e), console: { warn: () => {} },
      Promise, Date, attente: [], racine: window, DELAI_ROUTINES_MS: 40, vues: { routine: { hidden: true } },
      Donnees: { mesRoutines: reseau },
      Cache: { lireTout: async (m) => (m === 'routines' ? gardees.slice() : []), remplacerTout: async (m, l) => { gardees.length = 0; l.forEach((x) => gardees.push(x)); } }
    };
    const f = bac(vrais, ['chargerRoutines', 'lireLesRoutines', 'memoriserLesRoutines', 'routinesDeLAppareil', 'routinesALEcran']);
    return { f, vrais };
  }
  test('le réseau échoue : les routines viennent du téléphone, l’état est « ok », « Démarrer » existe', async () => {
    const gardees = [ligneRoutine('r1', 'Haut A')];
    const { f, vrais } = chargement(gardees, async () => { throw new Error('Failed to fetch'); });
    expect(await f.chargerRoutines()).toBe(true);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Haut A']);
    expect(vrais.etatRoutines.code).toBe('ok');
    expect(vrais.routinesDuTelephone).toBe(true);
    document.body.innerHTML = '<div id="c"></div>';
    window.THRendu.rendreListeRoutines(document.getElementById('c'), vrais.routines, { surDemarrer: () => {}, surSeanceLibre: () => {}, catalogue: [] });
    expect(boutons(document.getElementById('c')).some((t) => /^Démarrer/.test(t))).toBe(true);
  });
  test('le réseau répond : la copie est REMPLACÉE par la lecture fraîche', async () => {
    const gardees = [ligneRoutine('vieille', 'Ancienne')];
    const { f, vrais } = chargement(gardees, async () => [ligneRoutine('r2', 'Bas B')]);
    expect(await f.chargerRoutines()).toBe(true);
    expect(vrais.routinesDuTelephone).toBe(false);
    expect(gardees.map((r) => r.id)).toEqual(['r2']);
  });
  test('ni réseau ni copie : échec, comme avant', async () => {
    const { f, vrais } = chargement([], async () => { throw new Error('Failed to fetch'); });
    expect(await f.chargerRoutines()).toBe(false);
    expect(vrais.etatRoutines.code).toBe('echec');
  });
});

describe('17/12 — le réseau PEND (ni réponse ni échec) : « Démarrer » ne l’attend pas', () => {
  function chargement(gardees, reseau, extra, plus) {
    const vrais = Object.assign({
      routines: [], etatRoutines: { code: 'jamais', message: '' }, generationRoutines: 0, derniereLectureRoutines: 0, lectureDesRoutines: null,
      routinesDuTelephone: false, verificationSeance: null, seance: null, duplication: null, renommage: null,
      vues: { routine: { hidden: true } }, ecranCourant: 'saisie', Promise, Date, attente: [], JSON, racine: window, DELAI_ROUTINES_MS: 40,
      rendreSaisie: () => {}, routinesPretes: () => true, relireLaSeanceAvecLesRoutines: () => {},
      normaliserRoutine: (r) => r, texteErreur: (e) => String(e.message || e), console: { warn: () => {} },
      Donnees: { mesRoutines: reseau },
      Cache: { lireTout: async (m) => (m === 'routines' ? gardees.slice() : []), remplacerTout: async (m, l) => { gardees.length = 0; l.forEach((x) => gardees.push(x)); } }
    }, extra || {});
    const f = bac(vrais, ['chargerRoutines', 'lireLesRoutines', 'appliquerRoutinesLues', 'relectureRoutinesPermise', 'signatureDesRoutines', 'memoriserLesRoutines', 'routinesDeLAppareil', 'routinesALEcran'].concat(plus || []));
    return { f, vrais };
  }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

  test('la lecture pend : la copie du téléphone sert après le délai, l’état est « ok », et la lecture tardive la remplace', async () => {
    const gardees = [ligneRoutine('r1', 'Haut A')];
    let rendre; const lecture = new Promise((r) => { rendre = r; });
    let rendus = 0;
    const { f, vrais } = chargement(gardees, () => lecture, { rendreSaisie: () => { rendus++; } });
    const t0 = Date.now();
    expect(await f.chargerRoutines()).toBe(true);
    expect(Date.now() - t0).toBeLessThan(500);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Haut A']);
    expect(vrais.etatRoutines.code).toBe('ok');
    expect(vrais.routinesDuTelephone).toBe(true);
    rendre([ligneRoutine('r2', 'Bas B')]);
    await attendre(20);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Bas B']);
    expect(vrais.routinesDuTelephone).toBe(false);
    expect(rendus).toBe(1);
  });
  test('la vérification « séance ouverte ailleurs » pend, la lecture répond : Démarrer arrive au délai, avec les routines fraîches', async () => {
    const { f, vrais } = chargement([], async () => [ligneRoutine('r3', 'Pecs')], { verificationSeance: new Promise(() => {}) });
    expect(await f.chargerRoutines()).toBe(true);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Pecs']);
    expect(vrais.routinesDuTelephone).toBe(false);
  });
  test('la lecture pend et il n’y a PAS de copie : on attend la lecture, comme avant', async () => {
    let rendre; const lecture = new Promise((r) => { rendre = r; });
    const { f, vrais } = chargement([], () => lecture);
    const attente = f.chargerRoutines();
    await attendre(120);
    expect(vrais.etatRoutines.code).toBe('charge');
    rendre([ligneRoutine('r4', 'Jambes')]);
    expect(await attente).toBe(true);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Jambes']);
  });
  test('une lecture tardive ne remplace rien si un éditeur s’est ouvert entre-temps', async () => {
    let rendre; const lecture = new Promise((r) => { rendre = r; });
    const { f, vrais } = chargement([ligneRoutine('r1', 'Haut A')], () => lecture);
    await f.chargerRoutines();
    vrais.vues.routine.hidden = false;
    rendre([ligneRoutine('r2', 'Bas B')]);
    await attendre(20);
    expect(vrais.routines.map((r) => r.nom)).toEqual(['Haut A']);
  });
  // 25/12/2026 — l'accueil avait lancé la lecture et ne redessine que l'accueil : Programme, ouvert pendant ce temps, restait sur « Chargement… ».
  test('Programme ouvert pendant une lecture lancée ailleurs attend CETTE lecture et se redessine ; ouvert ailleurs, rien', async () => {
    for (const cachee of [false, true]) {
      let rendre, lectures = 0, rendus = 0; const lecture = new Promise((r) => { rendre = r; });
      const { f, vrais } = chargement([], () => { lectures++; return lecture; },
        { rendreSaisie: () => { rendus++; }, vues: { routine: { hidden: true }, saisie: { hidden: cachee } } }, ['chargerSiBesoin']);
      const accueil = f.chargerRoutines();
      const programme = f.chargerSiBesoin();
      await attendre(5);
      rendre([ligneRoutine('r5', 'Haut A')]);
      await accueil; await programme;
      expect([lectures, rendus, vrais.routines.length]).toEqual([1, cachee ? 0 : 1, 1]);
      await f.chargerSiBesoin();
      expect(lectures).toBe(1);   // la liste est bonne : rien de plus
    }
  });
});

describe('cache.js : le magasin `routines`', () => {
  const CACHE = fs.readFileSync(path.join(__dirname, '../../v2/js/cache.js'), 'utf8');
  test('créé à la migration (version 9 ou plus), et listé dans MAGASINS (donc vidé par « Quitter » et par le changement de compte)', () => {
    expect(Number(/var VERSION = (\d+);/.exec(CACHE)[1])).toBeGreaterThanOrEqual(9);
    expect(CACHE).toMatch(/createObjectStore\('routines', \{ keyPath: 'id' \}\)/);
    expect(/var MAGASINS = \[([^\]]*)\]/.exec(CACHE)[1]).toMatch(/'routines'/);
  });
  test('la coquille du service worker porte cache.js', () => {
    expect(fs.readFileSync(path.join(__dirname, '../../v2/service-worker.js'), 'utf8')).toMatch(/'\.\/js\/cache\.js'/);
  });
});
