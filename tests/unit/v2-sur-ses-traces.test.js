/** @jest-environment jsdom */
'use strict';
// 23/12/2026 — « Sur ses traces » (delta 2026-12-23-sur-ses-traces) : deux carnets calés sur le même niveau. Personnes et chiffres inventés.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'periode', 'palier', 'moteur', 'social', 'routines', 'rendu', 'traces'].forEach((m) => require('../../v2/js/' + m + '.js'));
const T = window.THTraces, R = window.THRendu;
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const M = new Date(2026, 11, 23, 12);
const ex = (slug, o) => Object.assign({ slug, nom: slug, equipement: 'aucun', charge: 'aucune', mesure: 'reps' }, o);
const marche = (slug, nom, echelle, rang, o) => ex(slug, Object.assign({ nom, echelle, echelle_rang: rang }, o));
const index = {};
[ex('squat', { nom: 'Squat (Barre)', equipement: 'barre', charge: 'absolue', mesure: 'charge_reps' }),
  ex('presse', { nom: 'Presse', equipement: 'machine', charge: 'machine', mesure: 'charge_reps' }),
  ex('tirage', { nom: 'Tirage', equipement: 'poulie', charge: 'absolue', mesure: 'charge_reps' }),
  ex('pigeon', { nom: 'Pigeon', mesure: 'temps', famille: 'etirement' }),
  ex('planche', { nom: 'Planche', mesure: 'temps', famille: 'tronc' }),
  marche('tractions_elastique', 'Tractions à l’élastique', 'tractions', 1, { equipement: 'elastique', charge: 'assistance', mesure: 'charge_reps' }),
  marche('tractions', 'Tractions', 'tractions', 3),
  marche('tractions_leste', 'Tractions lestées', 'tractions', 4, { charge: 'ajoutee', mesure: 'charge_reps' }),
  marche('soutien', 'Soutien', 'dips', 1, { mesure: 'temps' }), marche('dips', 'Dips', 'dips', 3),
  marche('pompes_declinees', 'Pompes déclinées', 'pompes', 4), marche('pompes_serrees', 'Pompes serrées', 'pompes', 4), marche('pompes', 'Pompes', 'pompes', 3),
  marche('traction_explosive', 'Tractions explosives', 'muscle_up', 1, { echelle_voie: 'tirer' }), marche('dips_barre', 'Dips barre droite', 'muscle_up', 1, { echelle_voie: 'pousser' }),
  marche('traction_poitrine', 'Tractions poitrine', 'muscle_up', 2, { echelle_voie: 'tirer' }), marche('muscle_up', 'Muscle-up', 'muscle_up', 4)
].forEach((x) => { index[x.slug] = x; });
// `[semaines avant aujourd'hui, slug, charge, reps, durée, élastique]` → un carnet
function carnet(lignes) {
  const c = { seances: [], exercices: {} };
  lignes.slice().sort((a, b) => b[0] - a[0]).forEach((l, i) => {
    c.seances.push(['s' + i, new Date(M.getTime() - l[0] * 7 * 86400000 - 3600000).toISOString()]);
    (c.exercices[l[1]] = c.exercices[l[1]] || []).push([i, l[2] === undefined ? null : l[2], l[3] === undefined ? null : l[3], l[4] || null, l[5] || null, 1]);
  });
  return c;
}
const lire = (moi, lui) => T.lire(index, carnet(moi), carnet(lui), M);
const texte = (c, s) => T.texteSerie(index, s, c.slug).replace(/[\u00a0\u202f]/g, ' ');

describe('le croisement', () => {
  const moi = [[8, 'squat', 95, 5], [1, 'squat', 100, 5]];
  const lui = [[40, 'squat', 80, 5], [36, 'squat', 95, 5], [30, 'squat', 100, 5], [28, 'squat', 100, 5], [25, 'squat', 102.5, 5], [19, 'squat', 107.5, 4], [13, 'squat', 107.5, 6], [6, 'squat', 115, 4], [5, 'squat', 90, 8]];
  test('il y était à la première séance où il a fait au moins ma charge et mes reps ; sa suite, une étape par vrai premier niveau', () => {
    const c = lire(moi, lui).lui[0];
    expect(Math.round((M - c.quand) / (7 * 86400000))).toBe(30);
    expect(texte(c, c.niveau)).toBe('100 kg × 5');
    expect(c.suite.map((j) => [j.semaine, texte(c, j.serie)])).toEqual([[5, '102,5 kg × 5'], [11, '107,5 kg × 4'], [17, '107,5 kg × 6'], [24, '115 kg × 4']]);
    expect(c.charge).toBe(true);
    expect(T.texteEntre(c.entre)).toBe('5 séances entre-temps, le plus souvent des séries de 4 à 5 reps.');
    expect(c.avant[c.avant.length - 1]).toEqual({ x: 0, y: c.suit[c.suit.length - 1].y });   // les deux courbes se touchent au même niveau
  });
  test('DISCRIMINANT — déjà plus loin à sa première séance notée : aucune date inventée, l’exercice n’est pas proposé', () => {
    expect(lire(moi, [[30, 'squat', 110, 5], [10, 'squat', 120, 5]]).lui).toEqual([]);
    expect(lire(moi, [[30, 'squat', 100, 5], [10, 'squat', 120, 5]]).lui).toEqual([]);   // tout juste à mon niveau dès le premier jour
    // SOIR-2 : des séries lourdes et courtes d'abord, puis longues et légères : la série légère n'est pas le jour où il est arrivé à mon niveau
    expect(lire([[1, 'squat', 100, 8]], [[30, 'squat', 140, 3], [10, 'squat', 110, 8], [5, 'squat', 150, 5]]).lui).toEqual([]);
  });
  test('l’autre sens, la même fonction : où en est l’ami, quand j’y étais', () => {
    const l = lire([[60, 'squat', 60, 5], [50, 'squat', 70, 5], [40, 'squat', 80, 5], [1, 'squat', 100, 5]], [[6, 'squat', 60, 5], [1, 'squat', 70, 5]]);
    expect(l.lui).toEqual([]);
    expect(texte(l.moi[0], l.moi[0].niveau)).toBe('70 kg × 5');
    expect(l.moi[0].suite.map((j) => j.semaine)).toEqual([10, 49]);
  });
  test('un niveau de plus de 3 mois n’est pas « aujourd’hui »', () => {
    expect(lire([[20, 'squat', 100, 5]], lui).lui).toEqual([]);
  });
  test('la suite se borne à un an ; rien dans l’année : la première étape d’après', () => {
    expect(lire([[1, 'squat', 100, 5]], [[150, 'squat', 80, 5], [140, 'squat', 100, 5], [130, 'squat', 105, 5], [20, 'squat', 130, 5]]).lui[0].suite.map((j) => j.semaine)).toEqual([10]);
    expect(lire([[1, 'squat', 100, 5]], [[150, 'squat', 80, 5], [140, 'squat', 100, 5], [20, 'squat', 130, 5]]).lui[0].suite.map((j) => j.semaine)).toEqual([120]);
  });
  test('ni machine, ni poulie, ni étirement ; un gainage tenu, si', () => {
    const l = lire([['presse', 100, 5], ['tirage', 50, 5], ['pigeon', null, null, 60], ['planche', null, null, 60]].map((x) => [1].concat(x)),
      [].concat(...['presse', 'tirage'].map((s) => [[9, s, 40, 5], [6, s, 100, 5], [3, s, 120, 5]]), ...['pigeon', 'planche'].map((s) => [[9, s, null, null, 30], [6, s, null, null, 60], [3, s, null, null, 90]])));
    expect(l.lui.map((c) => c.slug)).toEqual(['planche']);
    expect(T.texteEntre(l.lui[0].entre)).toBe('1 séance entre-temps.');
    expect(T.texteEntre({ seances: 6, habituel: { de: 60, a: 90, secondes: true } }).replace(/\u00a0/g, ' ')).toBe('6 séances entre-temps, le plus souvent des tenues de 1 min à 1 min 30.');
  });
});

describe('les échelles', () => {
  test('des tractions au lest : une marche plus haute est une suite', () => {
    const c = lire([[1, 'tractions', null, 9]], [[20, 'tractions', null, 7], [16, 'tractions', null, 9], [10, 'tractions', null, 12], [4, 'tractions_leste', 5, 5], [2, 'tractions_leste', 10, 6]]).lui[0];
    expect([texte(c, c.niveau)].concat(c.suite.map((j) => texte(c, j.serie)))).toEqual(['9 tractions', '12 tractions', 'Tractions lestées, 5 kg × 5', 'Tractions lestées, 10 kg × 6']);
    expect(c.charge).toBe(false);
  });
  test('même marche, deux exercices : jamais comparés, chacun nommé', () => {
    const l = lire([[1, 'pompes_declinees', null, 12]], [[20, 'pompes', null, 10], [10, 'pompes_serrees', null, 8], [2, 'pompes_serrees', null, 20]]);
    expect([l.lui, l.moi, l.egaux]).toEqual([[], [], []]);
    expect(l.echelles).toMatchObject([{ moi: l.echelles[0].lui, nommer: true, slugMoi: 'pompes_declinees', slugLui: 'pompes_serrees' }]);
  });
  test('jamais des reps contre des secondes', () => {
    const l = lire([[1, 'soutien', null, null, 30]], [[20, 'dips', null, 5], [2, 'dips', null, 12]]);
    expect([l.lui, l.moi, l.communs]).toEqual([[], [], 0]);
  });
  test('moins d’aide = plus dur, quel que soit le signe noté ; un élastique sans kilos ne se range pas face à un autre', () => {
    const c = lire([[1, 'tractions_elastique', -20, 8]], [[20, 'tractions_elastique', 35, 8], [12, 'tractions_elastique', -20, 8], [4, 'tractions_elastique', 10, 8]]).lui[0];
    expect(c.suite.map((j) => j.serie.c)).toEqual([10]);
    expect(lire([[1, 'tractions_elastique', null, 8, null, 'Noir']], [[20, 'tractions_elastique', null, 5, null, 'Rouge'], [12, 'tractions_elastique', null, 9, null, 'Rouge'], [4, 'tractions_elastique', null, 12, null, 'Rouge']]).lui).toEqual([]);
  });
  test('deux colonnes (muscle-up) : tirer ne se compare pas à pousser', () => {
    const l = lire([[1, 'dips_barre', null, 10]], [[20, 'traction_explosive', null, 5], [10, 'traction_poitrine', null, 5]]);
    expect(l.lui).toEqual([]);
    expect(l.echelles[0].nommer).toBe(true);
    const c = lire([[1, 'dips_barre', null, 10]], [[30, 'dips_barre', null, 6], [20, 'dips_barre', null, 10], [10, 'traction_poitrine', null, 5], [4, 'muscle_up', null, 1]]).lui[0];
    expect(c.suite.map((j) => j.serie.slug)).toEqual(['muscle_up']);
  });
  test('les exercices demandés : les miens qui se comparent, et toutes les marches de mes échelles', () => {
    expect(T.exercicesADemander(index, carnet([[1, 'tractions', null, 5], [1, 'squat', 100, 5], [1, 'presse', 100, 5], [1, 'inconnu', 1, 1]])))
      .toEqual(['squat', 'tractions', 'tractions_elastique', 'tractions_leste']);
  });
});

test('« chacun face à son départ » : seulement quand les deux ont monté', () => {
  const haut = [[20, 'squat', 95, 5], [2, 'squat', 100, 5]], plat = [[20, 'squat', 50, 5], [2, 'squat', 50, 5]];
  expect(lire(haut, plat).departs).toEqual([]);
  expect(lire(haut, [[20, 'squat', 50, 5], [2, 'squat', 55, 5]]).departs).toHaveLength(1);
});
test('les dates : ce mois-ci, cette année, avant', () => {
  const t = (d) => T.texteQuand(d.getTime(), M).replace(/\u00a0/g, ' ');
  expect([t(new Date(2026, 11, 3, 10)), t(new Date(2026, 7, 3)), t(new Date(2025, 9, 3))]).toEqual(['le 3 déc.', 'en août', 'en octobre 2025']);
});

describe('mon carnet (faits.js)', () => {
  test('sans échauffement ni séance en cours, dans l’ordre des dates', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/faits.js'), 'utf8');
    const i = src.indexOf('    function carnetPartage(c)'), f = src.slice(i, src.indexOf('\n    }\n', i) + 6);
    const s = [{ id: 'b', debut: '2026-12-02T10:00:00Z', visibilite: 'mutuels', statut: 'terminee' }, { id: 'p', debut: '2026-12-03T10:00:00Z', statut: 'en_cours' }, { id: 'a', debut: '2026-12-01T10:00:00Z', statut: 'terminee' }];
    const series = { a: [{ exercise_slug: 'squat', charge_kg: 90, reps: 5, type_serie: 'travail' }, { exercise_slug: 'squat', charge_kg: 40, reps: 5, type_serie: 'echauffement' }],
      b: [{ exercise_slug: 'squat', charge_kg: 100, reps: 5, type_serie: 'travail' }], p: [{ exercise_slug: 'squat', charge_kg: 200, reps: 5, type_serie: 'travail' }] };
    const c = new Function('Modele', 'seancesAvecSeries', f + 'return carnetPartage;')(window.THModele, () => s.map((x) => ({ id: x.id, debut: x.debut, series: series[x.id] })))({ seances: s });
    expect(c.seances.map((x) => x[0])).toEqual(['a', 'b']);
    expect(c.exercices.squat.map((l) => l.slice(0, 3))).toEqual([[0, 90, 5], [1, 100, 5]]);
  });
});

describe('aucune piste', () => {
  test('la raison dite est la vraie', () => {
    const p = (moi, lui) => T.pourquoiRien(index, carnet(moi), lui);
    expect(p([[1, 'squat', 100, 5]], ['presse'])).toBe('Pas encore d’exercice en commun.');
    expect(p([[1, 'presse', 100, 5]], ['presse'])).toBe('Rien qui se compare pour l’instant : d’une machine à l’autre, le même poids ne veut pas dire la même charge.');
    expect(p([[1, 'pigeon', null, null, 30]], ['pigeon'])).toBe('Rien qui se compare pour l’instant.');
  });
});

describe('l’écran', () => {
  const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
  function ouvrir(moi, lui, o) {
    document.body.innerHTML = '<div id="c"></div>';
    const cible = document.getElementById('c'), a = { etat: 'ok', profil: { id: 'u', pseudo: 'alizee', je_suis: 'accepte', me_suit: true } }, vu = { allees: [], demandes: [] };
    const social = { ami: a };
    const f = new Function('social', 'Social', 'Traces', 'Modele', 'Donnees', 'faits', 'corpus', 'userId', 'nomSocial', 'kgSocial', 'erreurSociale', 'dessinerAmi', 'allerA', 'allerAmi', 'rendreDetail', 'Routeur',
      extraire('chargerComparaison') + extraire('vueComparaison') + 'return { charger: chargerComparaison, vue: vueComparaison };')(
      social, window.THSocial, T, window.THModele, Object.assign({ socialSeriesCommunes: async (id, slugs) => { vu.demandes.push(slugs); return carnet(lui); }, socialExercicesAmi: async () => [{ exercise_slug: 'presse', seances: 3 }] }, o),
      { carnetPartage: () => carnet(moi) }, () => ({ catalogue: () => index }), () => 'moi', (s) => index[s].nom, window.THModele.kgTexte, () => 'Il faut le réseau.', () => R.rendreComparaison(cible, f.vue()), () => vu.allees.push('moi'), (p) => vu.allees.push(p), () => {}, {});
    return { cible, vu, social, charger: () => f.charger(a), t: () => cible.textContent.replace(/[\u00a0\u202f]/g, ' ') };
  }
  const passe = (n) => { const d = new Date(); return Math.round((M - d) / 86400000 / 7) + n; };
  test('la phrase, le glissement, la séance de ce jour-là', async () => {
    const e = ouvrir([[passe(1), 'squat', 100, 5]], [[passe(40), 'squat', 90, 5], [passe(30), 'squat', 100, 5], [passe(25), 'squat', 105, 5], [passe(10), 'squat', 110, 5]]);
    await e.charger();
    expect(e.t()).toMatch(/Tu es à 100 kg × 5\. alizee y était (en|le) [^.]+\.?.*Voici la suite de son carnet\./);
    expect(e.t()).toContain('même charge');
    expect(e.t()).toMatch(/5 semaines après105 kg × 5Première fois à ce niveau dans son carnet\./);
    const r = e.cible.querySelector('#traces-semaine');
    r.value = r.max; r.dispatchEvent(new Event('input'));
    expect(e.t()).toMatch(/20 semaines après110 kg × 52 séances entre-temps/);
    e.cible.querySelector('#traces-voir').click();
    expect(e.vu.allees).toEqual(['alizee']);
    expect(e.social.voirSeance.session_id).toBe('s3');
    r.value = 0; r.dispatchEvent(new Event('input'));
    expect(e.t()).toContain('Le point commun de vos deux carnets');
    expect(e.cible.querySelector('[data-sens="moi"]').disabled).toBe(true);
    expect(e.t()).not.toMatch(/devant|derrière|gagn|score|même force|avance|retard|marche suivante/i);
  });
  test('un ami qui commence : l’écran s’ouvre « Sur les tiennes »', async () => {
    const e = ouvrir([[passe(60), 'squat', 60, 5], [passe(50), 'squat', 70, 5], [passe(40), 'squat', 80, 5], [passe(1), 'squat', 100, 5]], [[passe(1), 'squat', 70, 5]]);
    await e.charger();
    expect(e.cible.querySelector('[data-sens="moi"]').getAttribute('aria-pressed')).toBe('true');
    expect(e.t()).toMatch(/alizee est à 70 kg × 5\. Tu y étais/);
    e.cible.querySelector('#traces-voir').click();
    expect(e.vu.allees).toEqual(['moi']);
  });
  test('deux exercices du même nom court gardent leur nom entier ; les autres restent courts (SOIR-3)', async () => {
    index.couche_b = ex('couche_b', { nom: 'Développé Couché (Barre)', equipement: 'barre', charge: 'absolue', mesure: 'charge_reps' });
    index.couche_h = ex('couche_h', { nom: 'Développé Couché (Haltères)', equipement: 'haltere', charge: 'absolue', mesure: 'charge_reps' });
    const lui = ['couche_b', 'couche_h', 'squat'].reduce((l, s) => l.concat([[passe(30), s, 40, 5], [passe(20), s, 60, 5], [passe(5), s, 70, 5]]), []);
    const e = ouvrir(['couche_b', 'couche_h', 'squat'].map((s) => [passe(1), s, 60, 5]), lui);
    await e.charger();
    const noms = [...e.cible.querySelectorAll('[data-piste]')].map((b) => b.textContent);
    delete index.couche_b; delete index.couche_h;
    expect(noms.sort()).toEqual(['Développé Couché (Barre)', 'Développé Couché (Haltères)', 'Squat']);
  });
  test('au même niveau, sans croisement, sans exercice en commun, en panne', async () => {
    const egal = ouvrir([[passe(1), 'tractions', null, 9]], [[passe(1), 'tractions', null, 9]]); await egal.charger();
    expect(egal.t()).toContain('Sur « Tractions », toi et alizee êtes au même niveau. La suite s’écrira avec vos séances.');
    const loin = ouvrir([[passe(1), 'squat', 100, 5]], [[passe(1), 'squat', 200, 5]]); await loin.charger();
    expect(loin.t()).toContain('Vos carnets ne se sont pas encore croisés');
    const rien = ouvrir([[passe(1), 'presse', 100, 5]], []); await rien.charger();
    expect(rien.t()).toContain('Voici ce que chacun fait le plus.');
    expect(rien.t()).toContain('Presse3 séances');
    const panne = ouvrir([], [], { socialSeriesCommunes: async () => { throw new Error('x'); } }); await panne.charger();
    expect(panne.t()).toContain('Il faut le réseau.');
  });
});
