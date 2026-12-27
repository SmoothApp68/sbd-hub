// tests/unit/v2-accueil-une-place.test.js — 26/12/2026, delta « L'accueil : les cartes dans une seule liste ». La liste, l'app et la règle écrite disent le même ordre.
const fs = require('fs');
const path = require('path');
require('../../v2/js/moteur.js');
const Accueil = require('../../v2/js/accueil.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const APP = lire('v2/js/app.js');
const cles = Accueil.CARTES.map((c) => c.cle);
const seance = Accueil.CARTES.filter((c) => c.famille === 'seance').map((c) => c.cle);

const echeance = Accueil.CARTES.filter((c) => c.famille === 'echeance').map((c) => c.cle);
const devant = [...seance, ...echeance];   // lues même sous une note ; les autres attendent

const JOUR = '2026-12-26';
// `pretes` : les cartes qui ont quelque chose à dire. Rend la carte choisie et les cartes lues.
const jouer = (etat, pretes) => {
  const lues = [];
  const choix = Accueil.choisir(Object.assign({ pret: true, jour: JOUR }, etat), (cle) => { lues.push(cle); return pretes.indexOf(cle) >= 0 ? { de: cle } : null; });
  return { choix, lues };
};

describe('la place de l’accueil : une liste, une carte', () => {
  test('la règle écrite dit les mêmes cartes, dans le même ordre, avec la même famille', () => {
    const ecrites = lire('.claude/rules/accueil-une-place.md').split('\n').map((l) => /^\| (\d+) \| `(\w+)` \| (\w+) \|/.exec(l)).filter(Boolean);
    expect(ecrites.map((m) => [m[1], m[2], m[3]])).toEqual(Accueil.CARTES.map((c, i) => [String(i + 1), c.cle, c.famille]));
  });
  test('l’app a ce que dit chaque carte de la liste, et aucune carte hors de la liste', () => {
    const corps = APP.match(/^  function cartesDeLAccueil\(\) \{[\s\S]*?^  }/m)[0];
    expect([...corps.matchAll(/^      (\w+): function \(/gm)].map((m) => m[1]).sort()).toEqual(cles.slice().sort());
    expect(new Set(cles).size).toBe(cles.length);
  });
  test('⚠️ la première prête gagne, et rien n’est lu après elle (lire une carte peut la noter « vue »)', () => {
    cles.forEach((cle, i) => {
      const { choix, lues } = jouer({}, cles.slice(i));
      expect(choix).toEqual({ cle, vue: { de: cle } });
      expect(lues).toEqual(cles.slice(0, i + 1));
    });
    expect(jouer({}, []).choix).toBeNull();
  });
  test('⚠️ avant que tout soit lu : seules les cartes de la séance qui vient ; sous « Noté… Annuler », celles à échéance aussi ; les autres pas même lues', () => {
    [[{ pret: false }, seance], [{ note: true }, devant]].forEach(([etat, permises]) => {
      expect(jouer(etat, cles).choix.cle).toBe(seance[0]);
      const sans = jouer(etat, cles.filter((c) => permises.indexOf(c) < 0));
      expect([sans.choix, sans.lues]).toEqual([null, permises]);
    });
  });
  test('⚠️ la suite d’une carte se pose sous sa note, seule à être lue avec celles de la séance qui vient', () => {
    const attente = cles.filter((c) => devant.indexOf(c) < 0);
    attente.forEach((suite) => {
      expect(jouer({ note: true, suite }, attente)).toEqual({ choix: { cle: suite, vue: { de: suite } }, lues: [...devant, suite] });
      expect(jouer({ note: true, suite }, cles).choix.cle).toBe(seance[0]);
      expect(jouer({ note: true, suite }, attente.filter((c) => c !== suite)).choix).toBeNull();
    });
    expect(jouer({ enSeance: true, note: true, suite: attente[0] }, cles).lues).toEqual([]);
  });
  test('en séance : aucune carte, aucune lecture', () => {
    expect(jouer({ enSeance: true }, cles)).toEqual({ choix: null, lues: [] });
  });
  test('les cartes de la séance qui vient, puis celles à échéance, sont devant toutes les autres', () => {
    expect(cles.slice(0, devant.length)).toEqual(devant);
  });
});

// Go oui d'Aurélien, 26/12/2026 (delta « L'accueil : une carte par jour »).
describe('une carte par jour, et trois jours sans réponse', () => {
  // Un téléphone : `cartes` = ce qui a quelque chose à dire (`cle` ou `cle: id`). `ouvrir(jour)` rend la carte montrée.
  const telephone = (cartes) => {
    const t = { cartes, memoire: null, ouvrir: (jour, etat) => {
      const choix = Accueil.choisir(Object.assign({ pret: true, jour, memoire: t.memoire }, etat), (cle) => (cle in t.cartes ? { id: t.cartes[cle] } : null));
      if (choix) t.memoire = JSON.parse(JSON.stringify(Accueil.montree(t.memoire, choix, jour, etat && etat.suite)));
      return choix && choix.cle;
    } };
    return t;
  };
  const le = (j) => '2026-12-' + String(j).padStart(2, '0');
  test('⚠️ répondue, la place reste vide jusqu’au lendemain ; « Annuler » la rend', () => {
    const t = telephone({ bilan: '2026-11', piste: 'squat' });
    expect(t.ouvrir(le(1))).toBe('bilan');
    delete t.cartes.bilan;
    expect(t.ouvrir(le(1))).toBeNull();
    t.cartes.bilan = '2026-11';
    expect(t.ouvrir(le(1))).toBe('bilan');
    delete t.cartes.bilan;
    expect(t.ouvrir(le(2))).toBe('piste');
  });
  test('⚠️ R93-2 — « Compris » sur le niveau, puis un bilan trouvé après coup : il attend le lendemain, même app fermée et rouverte', () => {
    const t = telephone({ niveau: undefined });
    expect(t.ouvrir(le(1), { pret: false })).toBeNull();   // rien à toucher avant la fin de la synchronisation
    expect(t.ouvrir(le(1))).toBe('niveau');
    delete t.cartes.niveau; t.cartes.bilan = '2026-11';
    expect([t.ouvrir(le(1)), t.ouvrir(le(2))]).toEqual([null, 'bilan']);
  });
  test('⚠️ répondue, la même carte sur un autre sujet attend le lendemain aussi', () => {
    const t = telephone({ piste: 'squat' });
    t.ouvrir(le(1)); t.cartes.piste = 'bench';
    expect([t.ouvrir(le(1)), t.ouvrir(le(2))]).toEqual([null, 'piste']);
  });
  test('⚠️ une carte plus importante arrivée dans la journée attend le lendemain', () => {
    const t = telephone({ equilibres: 'jours' });
    t.ouvrir(le(1)); t.cartes.niveau = undefined;
    expect([t.ouvrir(le(1)), t.ouvrir(le(2))]).toEqual(['equilibres', 'niveau']);
  });
  test('⚠️ une question de la séance qui vient passe toujours, et ne prend pas le jour', () => {
    const t = telephone({ bilan: '2026-11' });
    t.ouvrir(le(1)); t.cartes.reprise = undefined;
    expect(t.ouvrir(le(1))).toBe('reprise');
    delete t.cartes.reprise;
    expect(t.ouvrir(le(1))).toBe('bilan');
  });
  test('⚠️ une carte à échéance se montre tous les jours, même le jour d’une autre, et ne prend pas le jour', () => {
    const t = telephone({ bilan: '2026-11' });
    t.ouvrir(le(26)); t.cartes.film = '2026';
    expect([26, 27, 28, 29, 30, 31].map((j) => t.ouvrir(le(j)))).toEqual(Array(6).fill('film'));
    delete t.cartes.film;
    expect(t.ouvrir(le(31))).toBe('bilan');
    t.cartes.film = '2026'; t.cartes.reprise = undefined;
    expect(t.ouvrir(le(31))).toBe('reprise');
  });
  test('⚠️ ignorée trois jours, elle laisse la place une semaine, puis revient pour trois jours', () => {
    const t = telephone({ questions: 'sexe', equilibres: 'jours' }), vues = [];
    for (let j = 1; j <= 14; j++) vues.push(t.ouvrir(le(j)));
    const q = 'questions', e = 'equilibres';
    expect(vues).toEqual([q, q, q, e, e, e, null, null, null, q, q, q, e, e]);
  });
  test('⚠️ on compte les jours où elle s’est montrée, une fois par jour, pas les jours passés', () => {
    const t = telephone({ questions: 'sexe', equilibres: 'jours' });
    expect([1, 1, 1, 8, 8, 20, 21].map((j) => t.ouvrir(le(j)))).toEqual(['questions', 'questions', 'questions', 'questions', 'questions', 'questions', 'equilibres']);
  });
  // « Où ça lâche ? » (delta 2026-12-26-ou-ca-lache-et-la-suite.md) : la question, puis l'exercice à essayer, sur le même sujet.
  test.each([1, 2, 3])('⚠️ répondue le jour %i, sa suite vient sous la note, y est encore app rouverte, le lendemain, et a ses trois jours à elle', (n) => {
    const t = telephone({ piste: 'squat', equilibres: 'jours' }), vues = [];
    for (let j = 1; j <= n; j++) t.ouvrir(le(j));
    expect([t.ouvrir(le(n), { note: true }), t.ouvrir(le(n), { note: true, suite: 'piste' }), t.ouvrir(le(n))]).toEqual([null, 'piste', 'piste']);
    for (let j = n + 1; j <= n + 10; j++) vues.push(t.ouvrir(le(j)));
    const p = 'piste', e = 'equilibres';
    expect(vues).toEqual([p, p, e, e, e, null, null, null, p, p]);
  });
  test('⚠️ le retour des six semaines est un autre sujet que la question', () => {
    const corps = APP.match(/^  function cartesDeLAccueil\(\) \{[\s\S]*?^  }/m)[0], sujet = /piste: function \(\) \{[\s\S]*?id: ([^,]+),/.exec(corps)[1];
    const id = (etape) => new Function('piste', 'return ' + sujet)({ slug: 'squat', etape });
    expect([id('question') === id('proposition'), id('retour') === id('question')]).toEqual([true, false]);
  });
  test('un autre sujet repart de zéro', () => {
    const t = telephone({ piste: 'squat', equilibres: 'jours' });
    [1, 2, 3].forEach((j) => t.ouvrir(le(j)));
    t.cartes.piste = 'bench';
    expect(t.ouvrir(le(4))).toBe('piste');
  });
  test('⚠️ les deux points ne reviennent pas : Programme les garde', () => {
    ['point', 'priorite_point'].forEach((cle) => {
      const t = telephone({ [cle]: 'a' });
      expect([1, 2, 3, 4, 10, 31].map((j) => t.ouvrir(le(j)))).toEqual([cle, cle, cle, null, null, null]);
      t.cartes[cle] = 'b';
      expect(t.ouvrir('2027-02-20')).toBe(cle);
    });
  });
  test('une mémoire illisible ne bloque rien', () => {
    [null, 'x', 3, {}, { vues: 'x' }].forEach((memoire) => expect(jouer({ memoire }, ['bilan']).choix.cle).toBe('bilan'));
  });
  test('⚠️ changer de jour fait tomber « Noté… Annuler »', () => {
    expect(APP.match(/^  function suivreLeJour\([\s\S]*?^  }/m)[0]).toMatch(/faitEquilibre = null/);
  });
});
