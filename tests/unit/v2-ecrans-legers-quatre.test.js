/** @jest-environment jsdom */
'use strict';

// Écrans allégés, troisième lot (`v2-atelier/specs/deltas/2026-12-26-ecrans-legers-quatre.md`) : page d'un exercice, « Pourquoi ? », Volume, Statistiques.
require('../../v2/js/periode.js');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/silhouettes.js');
require('../../v2/js/moteur.js');
require('../../v2/js/rendu.js');
const fs = require('fs'), path = require('path');
const Modele = window.THModele, Semaine = window.THSemaine, Rendu = window.THRendu;
const net = (t) => t.replace(/\u00a0/g, ' ');
const rien = () => {};
const L = (reps, charge) => ({ reps, charge, date: '2026-12-01', deduit: false });

describe('les records à la vue', () => {
  const vus = (t) => Modele.recordsALaVue(t).map((l) => l.charge + 'x' + l.reps);
  test('une ligne dépassée par une autre (plus lourd, autant de reps ou plus) ne se montre pas', () => {
    expect(vus([L(3, 100), L(5, 110), L(8, 90)])).toEqual(['110x5', '90x8']);
  });
  test('cinq au plus, la plus lourde et la plus longue comprises, de la plus lourde à la plus légère', () => {
    const r = vus([1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => L(n, 200 - n * 5)));
    expect(r.length).toBe(5);
    expect([r[0], r[4]]).toEqual(['195x1', '140x12']);
    expect(r.map(parseFloat)).toEqual(r.map(parseFloat).sort((a, b) => b - a));
  });
  test('refait plus tard à la même charge : le record garde le jour de la première fois, dans les deux sens de lecture', () => {
    const dates = { a: '2026-01-16', b: '2026-12-14' };
    const serie = (id) => ({ id, exercise_slug: 'squat', charge_kg: 100, reps: 5, type_serie: 'travail', validee_a: dates[id] });
    [['a', 'b'], ['b', 'a']].forEach((ordre) => {
      expect(Modele.tableParReps(ordre.map(serie), 'charge_reps', (x) => dates[x.id])[0].date).toBe('2026-01-16');
    });
  });
  test('aucune série : rien', () => { expect(vus([])).toEqual([]); });
});

describe('des séries sur une ligne', () => {
  test('« kg » se dit une fois ; un texte sans charge reste entier', () => {
    expect(net(Modele.enUneLigne(['140\u00a0kg × 6', '142,5\u00a0kg × 5', '12 reps']))).toBe('140 kg × 6 · 142,5 × 5 · 12 reps');
  });
  test('la chauffe n’y est pas ; une séance de chauffes seules les montre', () => {
    const s = (charge, travail) => ({ estTravail: travail, charge, reps: 5, mesure: 'charge_reps' });
    expect(Modele.seriesEnLigne([s(60, false), s(100, true)])).toBe(Modele.formatMesure(s(100, true)));
    expect(Modele.seriesEnLigne([s(60, false)])).toBe(Modele.formatMesure(s(60, false)));
  });
});

describe('la page d’un exercice', () => {
  const page = (extra) => {
    const c = document.createElement('div');
    Rendu.rendrePageExercice(c, Object.assign({ nom: 'Squat', mesure: 'charge_reps', onglet: 'resume', annee: 2027, sousTitre: '', surOnglet: rien,
      derniere: { charge: 100, reps: 5, date: '2026-12-22' }, record: null, table: [], historique: [] }, extra || {}));
    return c;
  };
  test('une date d’une autre année garde son année', () => {
    expect(net(page().querySelector('.exo-derniere small').textContent)).toBe('22 déc. 2026');
    expect(net(page({ annee: 2026 }).querySelector('.exo-derniere small').textContent)).toBe('22 déc.');
  });
  test('« Poser un objectif » est une ligne ; sans rien à comparer, aucune ligne à ouvrir', () => {
    let pose = 0;
    const c = page({ objectif: { vue: null, surPoser: () => { pose++; } }, record: { charge: 100, reps: 5, date: '2026-12-22' }, table: [L(5, 100)] });
    c.querySelector('.objectif-changer').click();
    expect(pose).toBe(1);
    expect(c.querySelector('.exo-comparer')).toBeNull();
  });
});

describe('Mes records, les mots', () => {
  test.each([[100, 'le plus lourd'], [-25, 'le moins d’aide']])('%s kg : « %s »', (kg, mot) => {
    const c = document.createElement('div');
    Rendu.rendrePageExercice(c, { nom: 'X', mesure: 'charge_reps', onglet: 'resume', annee: 2026, sousTitre: '', surOnglet: rien, teteRecords: {}, table: [L(8, kg)], historique: [] });
    expect(c.querySelector('.exo-rec').children[1].textContent).toBe(mot);
  });
});

describe('Volume par muscle', () => {
  const zones = [{ zone: 'dos', libelle: 'Dos', series: 6, muscles: [{ muscle: 'grand_dorsal', libelle: 'Grand dorsal', series: 6 }], horsTable: false }];
  test('les huit groupes sont là ; un groupe à 0 se voit et ne s’ouvre pas ; une semaine vide reste vide', () => {
    const tous = Semaine.tousLesGroupes(zones), c = document.createElement('div'), ouverts = [];
    expect(tous.map((z) => z.zone).sort()).toEqual(Semaine.ZONES.map((z) => z.cle).sort());
    expect(Semaine.tousLesGroupes([])).toEqual([]);
    Rendu.rendreReleveZones(c, tous, null, (z) => ouverts.push(z), rien);
    const t = [...c.querySelectorAll('.zone-tete')];
    expect(t.map((b) => b.disabled)).toEqual([false].concat(Semaine.ZONES.slice(1).map(() => true)));
    expect(t[1].querySelector('.zone-valeur').textContent).toBe('0');
    t.forEach((b) => b.click());
    expect(ouverts).toEqual(['dos']);
  });
  test('la comparaison est fermée ; le choix du dessin est dans les réglages, et sans choix il suit « Sexe »', () => {
    const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
    expect(lire('index.html')).toMatch(/<details id="comparer-periodes" class="pc-ouvre">/);
    const app = lire('js/app.js');
    expect(app).toMatch(/libelle: 'Dessin du corps', facultatif: true, valeur: DESSINS_DU_CORPS\[lireSilhouette\(\)\]/);
    expect(app).toMatch(/return choisie \|\| \(profil && profil\.sexe\);/);
  });
});

describe('Un affichage agrandi, un lecteur d’écran', () => {
  test('une ligne de Records qui ouvre sa séance est un bouton', () => {
    const c = document.createElement('div'), ouvertes = [];
    Rendu.rendreRecordsDuMois(c, { titre: 'décembre', records: [{ texte: 'Couché 100 kg × 5', types: [], date: '12 déc.', seanceId: 's1' }], surSeance: (id) => ouvertes.push(id), surPrendre: rien });
    const l = c.querySelector('.ligne-mois.lien');
    expect(l.tagName).toBe('BUTTON');
    l.click();
    expect(ouvertes).toEqual(['s1']);
  });
  test('sous 350 px, « PRÉC. » laisse sa place aux kilos', () => {
    const css = fs.readFileSync(path.join(__dirname, '../../v2/styles.css'), 'utf8');
    const etroit = css.slice(css.indexOf('@media (max-width:350px)')).split('\n}')[0];
    expect(etroit).toMatch(/grid-template-columns:30px 1fr 44px 44px 48px/);
    expect(etroit).toMatch(/\.prec,.*display:none/);
  });
});
