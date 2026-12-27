/** @jest-environment node */
//
// 24/12/2026 — LE FILM DU WINTER ARC (specs/deltas/2026-12-24-film-du-winter-arc.md) : ce qui a avancé, une scène par mouvement, la fin courte sans comparaison, le bouton de la carte.
// Des personnes inventées (`tests/banc/fixtures/winter-personnes.js`) ; le film lui-même se joue au navigateur (`tests/banc/film-annee.js`).
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path');
const Modele = require('../../v2/js/modele.js');
const { PERSONNES, corpus, filmDe, Faits, Film } = require('../banc/fixtures/winter-personnes.js');
const film = (avant, depuis, sur) => { const w = filmDe(Object.assign({ avant, depuis }, sur)); return w && Film.faitsDuWinterArc(w); };
const court = (avant, depuis, sur) => !!film(avant, depuis, sur).court;

describe('ce qui a avancé depuis le départ', () => {
  test('même charge et plus de reps, ou plus lourd sans que la série vaille moins', () => {
    const m = (de, a) => !court([['militaire'].concat(de)], [['militaire'].concat(a)]);
    expect([m([57.5, 8], [57.5, 9]), m([57.5, 8], [60, 8]), m([57.5, 8], [70, 4])]).toEqual([true, true, true]);
    expect(m([57.5, 8], [62.5, 3])).toBe(false);
    expect(m([57.5, 8], [55, 12])).toBe(false);   // plus léger : jamais
    expect(m([57.5, 8], [57.5, 8])).toBe(false);
  });
  test('la meilleure des séries qui avancent, pas la plus lourde', () => {
    const f = film([['militaire', 100, 5]], [['militaire', 105, 1], ['militaire', 102.5, 6], ['militaire', 100, 6]]);
    expect(f.mouvements[0].apres).toBe('102,5\u00a0kg × 6');
  });
  test('un lest se compare corps compris ; sans pesée, il faut autant de reps', () => {
    const av = [['tractions_lestees', 10, 6]], de = [['tractions_lestees', 15, 5]];
    expect(court(av, de)).toBe(false);
    expect(court(av, de, { pesees: [] })).toBe(true);
    expect(court(av, [['tractions_lestees', 15, 6]], { pesees: [] })).toBe(false);
  });
  test('au poids du corps, plus de reps', () => {
    expect(court([['pompes', null, 12]], [['pompes', null, 13]])).toBe(false);
    expect(court([['pompes', null, 12]], [['pompes', null, 12]])).toBe(true);
  });
  test('au-delà de 20 reps, l’estimation ne sait plus : il faut autant de reps', () => {
    expect(court([['militaire', 40, 30]], [['militaire', 42.5, 20]])).toBe(true);
    expect(court([['militaire', 40, 30]], [['militaire', 42.5, 30]])).toBe(false);
  });
  test('un départ sans lest se lit parmi les séries sans lest, même quand une série lestée a été faite', () => {
    const f = film([['tractions', null, 9]], [['tractions', 5, 5], ['tractions', null, 12]]);
    expect(f.mouvements[0]).toMatchObject({ gain: 'reps', apres: '12 reps' });
  });
  test('la série de janvier ne compte pas : le film est celui du contrat', () => {
    expect(filmDe({ avant: [['squat', 100, 5]], depuis: [['squat', 105, 5]], jour: '2027-01-20' }).fin).toBe('2026-12-31');
  });
});

describe('une scène par mouvement, sur son matériel', () => {
  const vus = (nom) => PERSONNES.find((p) => p.nom === nom).faits.mouvements.map((m) => [m.nom, m.genre, m.place, m.gain]);
  test('barre, haltères, pile, barre de traction, tapis, kettlebell : lus au catalogue', () => {
    expect(vus('deux barres')).toEqual([['Développé militaire', 'barre', 'epaules', 'charge'], ['Développé couché', 'barre', 'banc', 'reps']]);
    expect(vus('quatre matériels')).toEqual([['Développé incliné', 'halteres', 'tete', 'charge'], ['Tirage vertical', 'machine', undefined, 'charge'], ['Tractions', 'corps', 'traction', 'reps'], ['Soulevé de terre', 'barre', 'sol', 'reps']]);
    expect(vus('poids du corps et lest').map((x) => x[2])).toEqual(['traction', 'dips', 'mains', 'buste']);
    expect(vus('le reste de la salle').map((x) => x.slice(1, 3))).toEqual([['barre', 'debout'], ['halteres', 'sol'], ['machine', undefined], ['halteres', 'sol']]);
  });
  test('au-dessus de la tête : la barre part des épaules, sauf ce qui se tire du sol', () => {
    const barre = (mouvement) => Modele.placeDuGeste({ mouvement }).barre;
    expect(['developpe_epaules', 'push_press', 'jete', 'thruster'].map(barre)).toEqual(['epaules', 'epaules', 'epaules', 'epaules']); expect(barre('arrache')).toBe('tete');
  });
  test('un disque aux pompes ou au crunch se pose là où est le corps ; sur une machine, sur le tapis', () => {
    const w = filmDe({ avant: [['gainage_disque', 5, 12]], depuis: [['gainage_disque', 10, 12]] }), m = w.mouvements[0];
    const place = (equipement, corps) => Film.faitsDuWinterArc(Object.assign({}, w, { mouvements: [Object.assign({}, m, { equipement, place: { barre: 'sol', corps } })] })).mouvements[0].place;
    expect([place('disque', 'mains'), place('disque', 'buste'), place('disque', 'dips'), place('machine', 'mains')]).toEqual(['mains', 'buste', 'tapis', 'tapis']);
  });
  test('chaque place du catalogue a son dessin dans le film', () => {
    const scene = require('fs').readFileSync(require('path').join(__dirname, '../../v2/annee/hiver.js'), 'utf8'), places = scene.match(/var PLACES = \{(.*)\};/)[1];
    ['sol', 'tete', 'epaules', 'banc', 'debout', 'traction', 'dips', 'tapis', 'buste', 'mains'].forEach((x) => expect(places).toMatch(new RegExp('\\b' + x + ': \\{')));
  });
  test('aux haltères : le texte dit la charge notée, chaque haltère porte la sienne', () => {
    expect(film([['incline', 36, 8]], [['incline', 44, 7]]).mouvements[0]).toMatchObject({ apres: '44\u00a0kg × 7', kgAvant: 18, kg: 22, paire: true });
  });
  test('une pile trop haute pour se lire : ses kilos en disques, jamais une pile fausse', () => {
    expect(film([['presse', 200, 10]], [['presse', 205, 10]]).mouvements[0]).toMatchObject({ genre: 'corps', place: 'tapis', lest: true, de: 200, a: 205 });
  });
});

describe('rien n’a avancé, rien avant, rien depuis', () => {
  const de = (nom) => { const f = PERSONNES.find((p) => p.nom === nom).faits; return { serie: f.mouvements.map((m) => m.nom + ' ' + m.apres).join().replace(/\u00a0/g, ' '), dit: f.courtDit.replace(/\u00a0/g, ' '), dates: f.dates.replace(/\u00a0/g, ' '), f }; };
  test('moins lourd qu’avant : la plus lourde série depuis le départ, sans comparaison', () => {
    const x = de('rien n’a avancé'); expect(x).toMatchObject({ serie: 'Squat 95 kg × 5', dit: 'Ta plus lourde série depuis le 9 décembre' }); expect(x.f.mouvements[0]).toMatchObject({ gain: null, avant: '' });
  });
  test('un mouvement tenu passe devant un plus lourd qui a baissé', () => { expect(de('une barre tenue, l’autre pas')).toMatchObject({ serie: 'Développé couché 80 kg × 5', dit: 'Peu de gens peuvent en dire autant.' }); });
  test('« point de départ » : seulement si le mouvement n’a aucune série avant, pas seulement en novembre', () => {
    expect(de('rien avant').dit).toBe('Ton point de départ');
    const c = corpus([['squat', 140, 5]], [['squat', 60, 8]]); c.seances[1].debut = '2026-06-12T17:00:00Z';
    expect(Faits.creer().filmDeWinterArc(c, {}, { debut: '2026-12-09', mouvements: ['squat'] }, '2027-01-02').court).toMatchObject({ tenu: false, premiere: false });
  });
  test('le total : dès trois séances, la charge effective, ou les reps au poids du corps', () => {
    expect(de('une barre tenue, l’autre pas').dates).toMatch(/· 3,5 t$/); expect(de('rien avant, au poids du corps').dates).toMatch(/· 45 reps$/); expect(de('rien avant').dates).not.toContain('·');
    expect(filmDe({ avant: [], depuis: [['tractions_lestees', 10, 5]], fois: 3 }).court.total).toEqual({ kg: 1350 });
    expect(filmDe({ avant: [], depuis: [['tractions_lestees', 10, 5]], fois: 3, pesees: [] }).court.total).toBeNull();
  });
  test('la dernière phrase : ces films-là seulement', () => { PERSONNES.forEach((p) => expect(p.faits.suite.join(' ')).toBe(p.faits.court ? 'Ce n’était que l’échauffement.' : '')); });
  test('aucune série depuis : pas de film', () => { expect(film([['squat', 100, 5]], [])).toBeNull(); });
});

describe('le bouton, dans la carte du Winter Arc', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const bouton = (ouvert, jour, sur) => {
    const ctx = Object.assign({ reglageDuFilm: (cle) => (cle === 'FILM_DU_WINTER_ARC_OUVERT' && ouvert ? '1' : null), winterSansFilm: false, garde: { active: false }, faits: { filmDeWinterArc: () => ({}) }, corpus: () => ({}), profil: {}, jouerLeWinterArc() {} }, sur);
    return !!new Function(...Object.keys(ctx), /^  function filmDuWinterArc[\s\S]*?^  }/m.exec(app)[0] + '\nreturn filmDuWinterArc({ debut: "2026-12-09" }, "' + jour + '");')(...Object.values(ctx));
  };
  test('dès le 1er janvier, seulement ouvert, seulement s’il y a une série, plus après une panne', () => {
    expect([bouton(true, '2027-01-01'), bouton(true, '2026-12-31'), bouton(false, '2027-01-01')]).toEqual([true, false, false]);
    expect(bouton(true, '2027-01-01', { faits: { filmDeWinterArc: () => null } })).toBe(false);
    expect(bouton(true, '2027-01-01', { winterSansFilm: true })).toBe(false);
  });
  test('ouvert à tous (accord d’Aurélien, 27/12) : seule la date le retient', () => {
    expect(fs.readFileSync(path.join(__dirname, '../../v2/js/config.js'), 'utf8')).toMatch(/FILM_DU_WINTER_ARC_OUVERT: true/);
  });
  test('l’attente et le titre disent le Winter Arc, jamais l’année', () => {
    const d = Film.documentDuFilm(PERSONNES[0].faits);
    expect(d).toMatch(/Ton Winter Arc/); expect(d).not.toMatch(/Ton année/); expect(d).not.toContain('Tenir trois séances');
  });
});

describe('les disques dessinés sont ceux de la salle (retour d’Aurélien du 26/12 : « j’ai pas de poids de 25 »)', () => {
  const w = (ma_salle) => { const f = filmDe({ avant: [['squat', 100, 5]], depuis: [['squat', 145, 5]], profil: { ma_salle } }); return [f.mouvements[0].disques, f.mouvements[0].salle.disques]; };
  test('déclarés : exactement ceux de la salle, 25 et 15 compris', () => {
    expect(w({ disques_absents: [1, 0.5, 0.25] })[0]).toEqual([25, 20, 15, 10, 5, 2.5, 1.25]);
    expect(w({ disques_absents: [25, 15, 1.25, 1, 0.5, 0.25] })[0]).toEqual([20, 10, 5, 2.5]);
  });
  test('chaque disque qu’une salle peut avoir a sa taille dans le film : sans elle, la scène plante', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/annee/objets.js'), 'utf8');
    const tailles = new Function('return ' + /var TAILLE = (\{[^}]*\});/.exec(src)[1])();
    w({ disques_absents: [] })[0].forEach((kg) => expect([kg, Array.isArray(tailles[kg])]).toEqual([kg, true]));
  });
});
