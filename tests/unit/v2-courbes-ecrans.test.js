//
// 206 — LES COURBES À L'ÉCRAN : « Mes exercices » en tête de Statistiques (mini-courbes), ce qui se relit dans Bilans, et la
// courbe en tête de la page d'exercice (périodes, toucher un point → bulle), l'historique replié par mois.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
const Courbe = require('../../v2/js/courbe.js');
require('../../v2/js/rendu.js');

const J = (a, m, j) => new Date(a, m, j, 18, 0, 0);
const P = (d, valeur, extra) => Object.assign({ debut: d.toISOString(), valeur, charge: null, reps: null, record: false }, extra || {});

function sommaire(extra) {
  const cible = document.createElement('div');
  const pts = [P(J(2026, 5, 1), 141), P(J(2026, 6, 1), 145), P(J(2026, 9, 28), 152, { record: true })];
  const vue = Object.assign({
    records: { dernier: null, surChoix: null },
    volume: { quand: '19-25 oct.', zones: [], surChoix: () => {} },
    poids: { resume: null, surChoix: () => {} },
    exercices: { legende: 'Force estimée par séance, 6 derniers mois', lignes: [
      { slug: 'squat', nom: 'Squat', mesure: '141 → 152 kg', mini: Courbe.mini(pts) },
      { slug: 'dc', nom: 'Développé couché', mesure: '102 kg', mini: Courbe.mini([P(J(2026, 9, 1), 102)]) }
    ], surExercice: () => {}, surTous: () => {} }
  }, extra || {});
  window.THRendu.rendreSommaire(cible, vue);
  return cible;
}

// 25/12/2026 — « Bilans », un écran à lui.
function bilans(extra) {
  const cible = document.createElement('div');
  window.THRendu.rendreBilans(cible, Object.assign({
    mois: { titre: 'Octobre', kg: 22000, records: 28, surChoix: () => {} },
    parcours: { phrase: 'Ta phrase.', surChoix: () => {} },
    annee: { an: 2026, suite: ' en mouvement', surChoix: () => {}, detail: () => {} },
    revueDesBlocs: [], winter: null
  }, extra || {}));
  return cible;
}
const titres = (c) => [...c.querySelectorAll('.bloc-quoi,.ligne-mene-nom')].map((e) => e.firstChild.textContent);

describe('206 — Statistiques en courbes', () => {
  test('l\'ordre : Tes exercices, Records, Volume, Poids ; rien de ce qui est dans Bilans', () => {
    const c = sommaire();
    expect(titres(c)).toEqual(['Mes exercices', 'Records', 'Volume par muscle', 'Poids de corps']);
  });

  test('une ligne par exercice : nom, « 141 → 152 kg », mini-courbe ; sans deux points, pas de courbe', () => {
    const c = sommaire();
    const l = [...c.querySelectorAll('.bloc-exo')];
    expect(l.map((x) => x.querySelector('.bloc-exo-nom').textContent)).toEqual(['Squat', 'Développé couché']);
    expect(l[0].querySelector('.bloc-exo-val').textContent).toBe('141 → 152 kg');
    expect(l[0].querySelector('svg.bloc-exo-mini polyline')).not.toBeNull();
    expect(l[0].querySelector('svg circle.record')).not.toBeNull();
    expect(l[1].querySelector('svg')).toBeNull();
  });

  test('toucher une ligne ouvre la page de l\'exercice ; « Tous mes exercices » sa porte', () => {
    const vus = []; let tous = 0;
    const c = sommaire({ exercices: { lignes: [{ slug: 'squat', nom: 'Squat', mesure: '1 kg', mini: null }], surExercice: (s) => vus.push(s), surTous: () => { tous++; } } });
    c.querySelector('.bloc-exo').click();
    c.querySelector('.bloc-tous').click();
    expect([vus, tous]).toEqual([['squat'], 1]);
  });

  test('Bilans, l’ordre : l’année d’abord, le mois, le parcours, Winter Arc en dernier ; chaque ligne s’ouvre d’un toucher', () => {
    const vus = [], note = (x) => () => vus.push(x);
    const c = bilans({ mois: { titre: 'Octobre', kg: 1, surChoix: note('mois') }, parcours: { phrase: 'Ta phrase.', surChoix: note('parcours') },
      annee: { an: 2026, suite: '', surChoix: note('année'), detail: () => {} }, winter: { etat: 'proposer', surActiver: note('winter') } });
    expect(titres(c)).toEqual(['Mon année 2026', 'Octobre', 'Mon parcours', 'Winter Arc']);
    [...c.querySelectorAll('button')].forEach((b) => b.click());
    expect(vus).toEqual(['année', 'mois', 'parcours', 'winter']);
  });

  test('12/12/2026 — DISCRIMINANT : plus de bloc de saison, même si une vue en porte une', () => {
    const saison = { saison: { titre: 'Fall Arc 2026', surChoix: () => {} } };
    [sommaire(saison), bilans(saison)].forEach((c) => {
      expect(c.querySelector('.bloc-saison')).toBeNull();
      expect(c.textContent).not.toMatch(/Fall Arc|Winter Arc|saison/);
    });
  });

  test('⚠️ sans contenu, ni « Mon année », ni « Mon parcours » : le mois seul', () => {
    expect(titres(bilans({ parcours: { phrase: '' }, annee: null }))).toEqual(['Octobre']);
    expect(titres(bilans({ parcours: { phrase: '', cartes: 1 }, annee: null }))).toEqual(['Octobre', 'Mon parcours']);
  });
});

function page(extra, nb) {
  const cible = document.createElement('div');
  const maintenant = J(2026, 10, 1);
  const pts = [P(J(2026, 4, 20), 141, { charge: 120, reps: 5 }), P(J(2026, 6, 20), 146, { charge: 125, reps: 5 }),
    P(J(2026, 8, 20), 150, { charge: 128, reps: 5, record: true }), P(J(2026, 9, 28), 152, { charge: 130, reps: 5, record: true })];
  const fenetre = Courbe.dansLaPeriode(pts, '6m', maintenant);
  const vue = Object.assign({
    nom: 'Squat', mesure: 'charge_reps', onglet: 'resume', historique: [],
    courbe: { nom: 'Squat', genre: 'charge', geo: Courbe.geometrie(fenetre), resume: Courbe.resume(fenetre), periode: '6m',
      force: { valeur: 152, charge: 130, reps: 5, date: J(2026, 9, 28).toISOString(), mode: 'projection' }, trajet: Courbe.trajet(fenetre, 'charge', maintenant),
      aujourdhui: '2026-11-01', periodeLongue: '6 mois', periodes: Courbe.PERIODES, surPeriode: () => {} },
    volume: {}, table: []
  }, extra || {});
  window.THRendu.rendrePageExercice(cible, vue);
  return cible;
}

const { auJour } = require('./aide-horloge.js');
describe('206 — la courbe de la page d\'exercice', () => {
  auJour('2026-11-01T18:00:00');
  test('en tête du Résumé : la force de la fiche, d\'où elle vient, le trajet sur la période', () => {
    const c = page();
    const n = (e) => e.textContent.replace(/\u00a0/g, ' ');
    expect(n(c.querySelector('.courbe-val'))).toBe('≈ 152 kg');
    expect(n(c.querySelector('.courbe-sous'))).toBe('force estimée · d’après 130 kg × 5, le 28 oct.');
    expect(n(c.querySelector('.courbe-trajet'))).toBe('141 → 152 kg, du 20 mai au 28 oct.');
    expect(c.querySelector('.courbe-carte').compareDocumentPosition(c.querySelector('.exo-titre')) & 4).toBeTruthy();
  });

  test('quatre périodes ; la période choisie est marquée ; toucher appelle le choix', () => {
    const choisies = [];
    const base = Courbe.dansLaPeriode([P(J(2026, 4, 20), 141), P(J(2026, 9, 28), 152)], '6m', J(2026, 10, 1));
    const c2 = page({ courbe: { nom: 'Squat', genre: 'charge', geo: Courbe.geometrie(base), resume: Courbe.resume(base), periode: '6m',
      force: null, trajet: Courbe.trajet(base, 'charge', J(2026, 10, 1)), periodeLongue: '6 mois', periodes: Courbe.PERIODES, surPeriode: (k) => choisies.push(k) } });
    const b = [...c2.querySelectorAll('.courbe-per-b')];
    expect(b.map((x) => x.textContent)).toEqual(['3 mois', '6 mois', '1 an', 'Tout']);
    expect(b.map((x) => x.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
    b[3].click();
    expect(choisies).toEqual(['tout']);
  });

  test('un point pâle par séance, un trait, les records en ambre', () => {
    const c = page();
    expect(c.querySelectorAll('.courbe-pale').length).toBe(4);
    expect(c.querySelectorAll('polyline.courbe-trait').length).toBe(1);
    expect(c.querySelectorAll('.courbe-rec').length).toBe(2);
    expect(c.querySelector('svg.courbe-svg').getAttribute('aria-label')).toMatch(/^Force estimée par séance, Squat, sur 6 mois, de 141\s?kg à 152\s?kg ; 2 records$/);
  });

  test('toucher un point : la bulle dit la date, la meilleure série, la force estimée et le record', () => {
    const c = page();
    const bulle = c.querySelector('.courbe-bulle');
    expect(bulle.classList.contains('on')).toBe(false);
    const cibles = [...c.querySelectorAll('.courbe-cible')];
    expect(cibles).toHaveLength(4);
    cibles[3].dispatchEvent(new window.Event('click'));
    expect(bulle.textContent.replace(/\u00a0/g, ' ')).toBe('Le 28 oct. · 130 kg × 5 · force estimée 152 kg · record');
    expect(bulle.classList.contains('on')).toBe(true);
  });

  test('au poids du corps et sur un maintien : meilleures reps, meilleures secondes — pas de « max estimé »', () => {
    const base = Courbe.dansLaPeriode([P(J(2026, 4, 20), 12, { reps: 12 }), P(J(2026, 9, 28), 14, { reps: 14 })], '6m', J(2026, 10, 1));
    const c = page({ courbe: { nom: 'Tractions', genre: 'reps', geo: Courbe.geometrie(base), resume: Courbe.resume(base), periode: '6m',
      periodeLongue: '6 mois', periodes: Courbe.PERIODES, surPeriode: () => {} } });
    expect(c.querySelector('.courbe-sous').textContent).toBe('meilleures reps · +2 reps du 20\u00a0mai au 28\u00a0oct.');
    expect(c.querySelector('.courbe-note').textContent).not.toMatch(/10 reps ou moins/);
  });

  test('une seule séance sur la période : on le dit, les périodes restent', () => {
    const un = Courbe.dansLaPeriode([P(J(2026, 9, 28), 152)], '6m', J(2026, 10, 1));
    const c = page({ courbe: { nom: 'Squat', genre: 'charge', geo: Courbe.geometrie(un), resume: Courbe.resume(un), periode: '6m',
      force: { valeur: 152, charge: 130, reps: 5, date: J(2026, 9, 28).toISOString(), mode: 'projection' }, trajet: Courbe.trajet(un, 'charge', J(2026, 10, 1)),
      periodeLongue: '6 mois', periodes: Courbe.PERIODES, surPeriode: () => {} } });
    expect(c.querySelector('.courbe-vide').textContent).toBe('Une seule séance sur cette période.');
    expect(c.querySelectorAll('.courbe-per-b')).toHaveLength(4);
    expect(c.querySelector('svg.courbe-svg')).toBeNull();
  });

  test('sans courbe (exercice sans mesure chiffrée), rien ne s\'ajoute', () => {
    expect(page({ courbe: null }).querySelector('.courbe-carte')).toBeNull();
  });

  test('l\'historique est replié par mois : le plus récent ouvert, les autres fermés, le compte dit', () => {
    const s = (id, d) => ({ id, titre: 'Séance', debut: d.toISOString(), note: '', record: 0, blocs: [] });
    const c = page({ onglet: 'historique', historique: [s('a', J(2026, 9, 28)), s('b', J(2026, 9, 21)), s('c', J(2026, 8, 20))], surSeance: () => {} });
    const m = [...c.querySelectorAll('details.exo-mois')];
    expect(m.map((x) => x.open)).toEqual([true, false]);
    expect(m.map((x) => x.querySelector('summary').textContent)).toEqual(['octobre 2026 · 2 séances', 'septembre 2026 · 1 séance']);
    expect(c.querySelectorAll('.exo-jour')).toHaveLength(3);
  });
});
