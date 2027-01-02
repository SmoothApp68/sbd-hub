//
// 211 — LES PREMIÈRES MINUTES : le coach DIT son mécanisme (il parie, il vérifie), sans rien inventer ni prévoir.
//   · le plan porte « Ma première prévision : 60 kg × 9. … » aux chiffres de la ligne (I26), jamais sur une première fois ;
//   · l'écran la montre sous la consigne quand le compte n'a aucun pari (le plan l'écrit, l'écran la lit) ;
//   · le « Pourquoi ? » de la 204 porte un point tant que l'appareil n'a jamais ouvert un « Pourquoi ».
// (Le récap — « Point de départ », « Ma première prévision tenu. » — est dans v2-recap-fin.test.js.)
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/rendu.js');
const Modele = window.THModele;

let n = 0;
const brute = (kg, reps) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'dc' });
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const groupes = (liste) => liste.map(([kg, reps], i) => ({ seance: { id: 'H' + i, debut: jourN(i) }, series: [brute(kg, reps), brute(kg, reps), brute(kg, reps)] }));
const planDe = (liste) => {
  let k = 0;
  const id = () => 'q-s' + (++k);
  let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'dc', id, { series: 3 });
  const avant = new Date(Date.parse(jourN(Math.max(liste.length - 1, 0))) + 3 * 864e5).toISOString();
  const c = M.consigneDExercice(groupes(liste), undefined, avant, OPTIONS);
  return T.planDeSeance({ seance: { id: 'S', debut: avant, edition: false, exercices: se.exercices }, consignes: { dc: c }, paris: [], suites: {} });
};

describe('211 — le plan porte le premier pari', () => {
  test('une consigne chiffrée : « Ma première prévision : 60 kg × 9. Celles que je vérifie… », aux chiffres de la ligne, I26 sans écart', () => {
    const p = planDe([[60, 9], [60, 9]]);
    const x = p.exercices[0];
    expect(x.consigne.etat).not.toBe('silence');
    expect(x.premierPari).not.toBeNull();
    const ligne = x.paris.filter(Boolean)[0];
    expect(x.premierPari.charge).toBe(ligne.fondement.charge);
    expect(x.premierPari.reps).toBe(ligne.valeur_predite);
    expect(x.premierPari.phrase).toMatch(/^Ma première prévision : .+ kg × \d+\. Celles que je vérifie sont dans Profil › À propos de mon coach\.$/);
    expect(T.verifierPhrases(p)).toEqual([]);
    expect(x.phrases.some((q) => q.ou === 'entete.premierPari')).toBe(true);
    expect(/bravo/i.test(x.premierPari.phrase)).toBe(false);
  });
  test('une première fois sur l’exercice (silence) : aucun pari, donc aucune phrase', () => {
    const x = planDe([]).exercices[0];
    expect(x.paris.filter(Boolean)).toHaveLength(0);
    expect(x.premierPari).toBeNull();
  });
});

const EXOS = [{ slug: 'dc', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', equipement: 'barre', muscles_primaires: ['pectoraux'] }];
const NB = ' ';
function rendre(extra) {
  let m = 0;
  const uuid = () => 'v-' + (++m);
  let s = S.creer({ id: 'S', userId: 'u', idSerie: uuid });
  s = S.ajouterExercice(s, 'dc', uuid);
  const cible = document.createElement('div');
  window.THRendu.rendreBlocsSeance(cible, s, Object.assign({
    blocs: Modele.blocsDeSeance(s, EXOS), modifier: false, selection: null, programme: false,
    surGrouper: () => {}, surDeplacerBloc: () => {}, surMenuBloc: () => {}, surMenuExercice: () => {},
    tourAtteint: () => 0, exercice: (slug) => EXOS.filter((e) => e.slug === slug)[0], precedent: () => null, fantome: () => ({}),
    libelles: () => ({ jaune: ['Aujourd’hui' + NB + ': 60' + NB + 'kg' + NB + '×' + NB + '9.'], gris: 'Mardi, 60' + NB + 'kg' + NB + '×' + NB + '9.' }),
    surPourquoi: () => {},
    surChamp: () => {}, surValider: () => {}, surNumero: () => {}, surEffort: () => {}, surNote: () => {},
    surRepos: () => {}, surSupprimerSerie: () => {}, surAjoutSerie: () => {}
  }, extra || {}));
  return cible;
}

describe('211 — l’écran lit : la ligne du premier pari et le point du « Pourquoi »', () => {
  test('26/12/2026 — le premier pari se lit une fois dans « Pourquoi ? », plus sous la consigne ; sans lui, rien', () => {
    const PHRASE = 'Ma première prévision' + NB + ': 60' + NB + 'kg' + NB + '×' + NB + '9. Celles que je vérifie sont dans Profil › À propos de mon coach.';
    expect(rendre({ premierPari: () => PHRASE }).textContent).not.toMatch(/premier pari/);
    const feuille = (premierPari) => window.THRendu.rendreFeuillePourquoi(document.createElement('div'), { nom: 'Squat',
      pourquoi: require('../../v2/js/pourquoi.js').feuille({ slug: 'x', consigne: { etat: 'silence', n: 3 }, lecture: null, plan: null, pourquoi: { etat: 'x' }, exercice: null, reglage: 'normal', debut: '2026-12-26T09:00:00Z', fini: false, premierPari }) });
    expect(feuille(PHRASE).querySelectorAll('.pq-note-pari')).toHaveLength(1);
    expect(feuille(PHRASE).querySelector('.pq-note-pari').textContent).toBe(PHRASE);
    expect(feuille(null).querySelector('.pq-note-pari')).toBeNull();
  });
  test('26/12/2026 — chauffe retirée d’habitude : « La chauffe » dit pourquoi et porte le geste qui la rend', () => {
    let clics = 0;
    const feuille = (pourquoi, exercice) => require('../../v2/js/pourquoi.js').feuille({ slug: 'x', consigne: { etat: 'silence', n: 3 }, lecture: null, plan: null, pourquoi, exercice, reglage: 'normal',
      debut: '2026-12-26T09:00:00Z', fini: false, premierPari: null });
    const f = (p, x) => window.THRendu.rendreFeuillePourquoi(document.createElement('div'), { nom: 'Curl', pourquoi: feuille(p, x || null), surRemettreLaChauffe: () => { clics++; } })
      .querySelector('[data-pq-section="chauffe"]');
    const s = f({ etat: 'x', chauffeJamais: { texte: 'Tu l’enlèves.', geste: 'Me la reproposer' } });
    expect(s.textContent).toMatch(/Pourquoi pas de chauffe.*Tu l’enlèves\..*Me la reproposer/);
    s.querySelector('.pq-chauffe-remise').click();
    expect(clics).toBe(1);
    const g = f({ etat: 'x', chauffeGeste: 'Descends en contrôlant.' }, { proposition: { dites: ['40 kg × 5'], muscle: null, second: true, dHabitude: true } });
    expect(g.textContent).toMatch(/Ce muscle a déjà travaillé.*une série d’échauffement suffit, 40 kg × 5, pour retrouver le geste\. Tu en ajoutes d’habitude.*c’est fait\. Descends en contrôlant\./);
    expect(g.querySelector('.pq-chauffe-remise')).toBeNull();
  });
  test('le point : tant que le « Pourquoi » n’a jamais été ouvert ; ensuite plus', () => {
    expect(rendre({ pourquoiNeuf: () => true }).querySelector('.lien-pourquoi').classList.contains('pourquoi-neuf')).toBe(true);
    expect(rendre({ pourquoiNeuf: () => false }).querySelector('.lien-pourquoi').classList.contains('pourquoi-neuf')).toBe(false);
    expect(rendre().querySelector('.lien-pourquoi').classList.contains('pourquoi-neuf')).toBe(false);
  });
});
