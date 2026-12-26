/**
 * 26/12/2026 — des écrans plus légers, la suite (`v2-atelier/specs/deltas/2026-12-26-ecrans-legers-suite.md`) : Mon parcours et l'éditeur de routine.
 * Le Profil a ses tests dans v2-profil-reglages.
 * @jest-environment jsdom
 */
global.self = global;
['periode', 'modele', 'profil', 'palier', 'moteur', 'semaine', 'bilan', 'seance', 'routines', 'plan', 'parcours', 'rendu'].forEach((m) => { global['TH_' + m] = require('../../v2/js/' + m + '.js'); });
window.THParcours = window.THParcours || global.TH_parcours;
const R = window.THRendu, Parcours = global.TH_parcours, Modele = window.THModele;
const REEL = require('./fixtures/cas-75-reel.json');

describe('Mon parcours', () => {
  const p = Parcours.parcours({ aujourdhui: REEL.aujourdhui, sexe: REEL.sexe, priorites: REEL.priorites, catalogue: REEL.catalogue,
    series: REEL.series.map((l) => ({ debut: l[0], seance: l[1], slug: REEL.slugs[l[2]], reps: l[3], charge: l[4] })) });
  const dessiner = (parcours, plus) => { const c = document.createElement('div');
    R.rendreParcours(c, Object.assign({ parcours, nomsCourts: Parcours.NOM_COURT, equilibres: null, surExercice() {} }, plus)); return c; };

  test('les grands mouvements tiennent dans une carte, et tout le reste est fermé', () => {
    const c = dessiner(p);
    expect(c.querySelectorAll('.pc-lift').length).toBe(p.courbes.length);
    expect(new Set([...c.querySelectorAll('.pc-lift')].map((n) => n.parentNode)).size).toBe(1);
    const ouvre = [...c.querySelectorAll('details')];
    expect(ouvre.length).toBeGreaterThan(3);
    expect(ouvre.some((d) => d.open)).toBe(false);
  });
  test('un muscle sans comparaison ne prend pas sa ligne : il est nommé dans la dernière, et s’y retrouve', () => {
    const zones = p.zones.map((z, i) => (i === 1 || i === 2 ? Object.assign({}, z, { verdict: null, raison: 'pas assez de séances' }) : z));
    const c = dessiner(Object.assign({}, p, { zones })), sans = c.querySelector('.pc-sans');
    const devant = [...c.querySelectorAll('.pc-groupe')].filter((n) => !sans.contains(n)).map((n) => n.dataset.zone);
    expect(devant).toEqual(zones.filter((z) => z.verdict).map((z) => z.zone));
    [zones[1], zones[2]].forEach((z) => {
      expect(sans.querySelector('summary').textContent).toContain(z.libelle);
      expect(sans.querySelector('[data-zone="' + z.zone + '"]')).not.toBeNull();
    });
  });
  test('un compte neuf : ce qu’il faut pour comparer, une seule fois, avec le nombre de la règle', () => {
    const vide = Parcours.parcours({ aujourdhui: REEL.aujourdhui, sexe: REEL.sexe, priorites: [], catalogue: REEL.catalogue, series: [] });
    const t = dessiner(vide).textContent;
    expect(t.split('Pour comparer un muscle').length).toBe(2);
    expect(t).toContain(Parcours.MIN_SEANCES + ' séances d’un même exercice');
  });
  test('tous mes exercices : chacun ouvre sa page', () => {
    const vus = [], c = dessiner(p, { surExercice: (s) => vus.push(s) });
    const lignes = [...c.querySelectorAll('.pc-tous-ligne')];
    expect(lignes.length).toBe(p.exercices.length);
    lignes[0].click();
    expect(vus).toEqual([p.exercices[0].slug]);
  });
});

describe('l’éditeur de routine', () => {
  const CAT = [{ slug: 'dc', nom: 'Couché', mesure: 'charge_reps' }, { slug: 'row', nom: 'Rowing', mesure: 'charge_reps' }, { slug: 'lat', nom: 'Élévations', mesure: 'charge_reps' }, { slug: 'curl', nom: 'Curl', mesure: 'charge_reps' }];
  const ex = (slug, reps, plus) => Object.assign({ exercise_slug: slug, repos_cible_s: 120, groupe_superset: null, series: reps.map((r, i) => ({ id: slug + i, type_serie: 'travail', reps: r })) }, plus);
  const routine = { id: null, exercices: [ex('dc', [5, 5, 5], { zone: 'lourd', note: 'Coudes serrés' }), ex('row', [10, 8, 8]), ex('lat', [15, 15], { groupe_superset: 1 }), ex('curl', [12, 12], { groupe_superset: 1 })] };
  const dessiner = (exoOuvert, plus) => {
    const c = document.createElement('div'), ouverts = [];
    R.rendreBlocsSeance(c, null, Object.assign({ programme: true, blocs: Modele.blocsDeSeance(routine, CAT, { entrelacer: true }), exoOuvert, surOuvrirExo: (i) => ouverts.push(i),
      exercice: (s) => CAT.find((x) => x.slug === s), reglage: () => null, precedent: () => null, chargeProgramme: () => null, tourAtteint: () => 0, fantome: () => ({}),
      libelleDeZone: (z) => (z === 'lourd' ? 'Lourd · 3 à 5' : 'Automatique'),
      surChamp() {}, surValider() {}, surNumero() {}, surMenuBloc() {}, surAjoutSerie() {}, surRepos() {}, surNote() {}, surZone() {} }, plus));
    return { c, ouverts };
  };
  const lignes = (c) => [...c.querySelectorAll('.prog-exo')];

  test('fermé : une ligne par exercice, qui dit séries, repos, zone et note ; aucun champ', () => {
    const { c, ouverts } = dessiner(null);
    expect(lignes(c).map((b) => b.querySelector('.prog-nom').textContent)).toEqual(['Couché', 'Rowing', 'Élévations', 'Curl']);
    expect(lignes(c)[0].querySelector('.prog-resume').textContent).toBe('3 × 5 · repos 2:00 · Lourd');
    expect(lignes(c)[0].querySelector('.prog-note').textContent).toBe('Coudes serrés');
    expect(lignes(c)[1].querySelector('.prog-resume').textContent).toBe('10, 8, 8 reps · repos 2:00');
    expect(c.querySelector('.prog-superset').textContent).toBe('Superset · 2 tours');
    expect(c.querySelector('input')).toBeNull();
    lignes(c)[1].click();
    expect(ouverts).toEqual([1]);
  });
  test('un seul ouvert : lui seul a ses séries, les autres restent dans l’ordre ; « Replier » le referme', () => {
    const { c, ouverts } = dessiner(1);
    expect([...c.children].map((n) => n.className.split(' ')[0])).toEqual(['prog-pliee', expect.not.stringMatching(/^prog/), 'prog-pliee']);
    expect(lignes(c).map((b) => b.dataset.iexo)).toEqual(['0', '2', '3']);
    c.querySelector('.prog-replier').click();
    expect(ouverts).toEqual([null]);
  });
  test('un superset s’ouvre en entier, par l’un ou l’autre', () => {
    [2, 3].forEach((i) => expect(lignes(dessiner(i).c).map((b) => b.dataset.iexo)).toEqual(['0', '1']));
  });
  test('des reps pas encore écrites ne deviennent jamais « 0 »', () => {
    routine.exercices.push(ex('dc', [null, '']));
    expect(lignes(dessiner(null).c)[4].querySelector('.prog-resume').textContent).toBe('2 séries · repos 2:00');
    routine.exercices.pop();
  });
  test('le menu « ⋯ » : dupliquer, supprimer, fermer', () => {
    const dits = [], c = document.createElement('div');
    R.rendreFeuilleMenuRoutine(c, { nom: 'Haut A', surDupliquer: () => dits.push('d'), surSupprimer: () => dits.push('s'), surFermer: () => dits.push('f') });
    ['.menu-dupliquer', '.menu-supprimer'].forEach((s) => c.querySelector(s).click());
    expect(dits).toEqual(['d', 's']);
  });
});
