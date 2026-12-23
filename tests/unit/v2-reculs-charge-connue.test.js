//
// 23/12/2026 (M49, delta « la carte des séries plus légères attend une charge connue ») — la carte « Une grosse série, puis des séries plus légères ? » ne nomme que les
// barres dont la charge est connue, vit 7 jours depuis la première, une fois par bloc ; jamais en décharge, en semaine allégée, en reprise ni la dernière semaine.
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/periode.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');

const COUCHE = global.THModele.BARRES[1];
const BLOC = { id: 'b1', statut: 'en_cours', debut: '2026-12-07', semaines: 4 };
const travail = (reps) => ({ type_serie: 'travail', reps });
const seance = (jour, reps, ressenti, kg) => ({ seance: { debut: jour + 'T10:00:00Z' },
  series: [{ type_serie: 'travail', charge_kg: kg || 100, reps, ressenti: ressenti || null, validee_a: jour + 'T10:10:00Z' }] });
const barre = (nom, groupes, plus) => Object.assign({ slug: nom.toLowerCase(), nom, routine_id: 'r1', reps: 4, plus65: false, periodes: [], depart: false, groupes,
  proposition: M.propositionDeReculs({ famille: COUCHE, series: [travail(4), travail(4), travail(4)], nom, objectif: 'les_deux', debutant: false, plus65: false }) }, plus || {});
const carte = (jour, barres, reponses, bloc) => M.invitationDeReculs([bloc || BLOC], jour, reponses || {}, barres);
const noms = (c) => c && c.candidats.map((x) => x.nom);

describe('la carte attend une charge connue', () => {
  test('la toute première séance : aucune barre faite, aucune carte', () => {
    expect(carte('2026-12-07', [barre('Couché', []), barre('Squat', [])])).toBeNull();
  });
  test('faite une fois dans sa zone : la carte vient à la séance d’après, avec cette barre seulement', () => {
    expect(noms(carte('2026-12-09', [barre('Couché', [seance('2026-12-07', 4)]), barre('Squat', [])]))).toEqual(['Couché']);
  });
  test('le jour même de sa première séance, la barre n’est pas encore connue', () => {
    expect(carte('2026-12-07', [barre('Couché', [seance('2026-12-07', 4)])])).toBeNull();
  });
  test('une charge donnée au questionnaire suffit dès le premier jour', () => {
    expect(noms(carte('2026-12-07', [barre('Couché', [], { depart: true })]))).toEqual(['Couché']);
  });
  test('trop légère (3 ou + en réserve), ou une séance sous la zone : pas encore connue', () => {
    expect(carte('2026-12-09', [barre('Couché', [seance('2026-12-07', 4, 'reste_3_plus')])])).toBeNull();
    expect(carte('2026-12-09', [barre('Couché', [seance('2026-12-07', 2)])])).toBeNull();
  });
  test('un bloc en 10 reps juste avant : la charge reste connue quand le bloc passe en 4', () => {
    expect(noms(carte('2026-12-07', [barre('Couché', [seance('2026-12-03', 10, null, 80)])]))).toEqual(['Couché']);
  });
  test('10 reps faites DANS le bloc pour 4 demandées : la charge est trop légère', () => {
    expect(carte('2026-12-10', [barre('Couché', [seance('2026-12-08', 10, null, 40)])])).toBeNull();
  });
});

describe('7 jours, une fois par bloc', () => {
  const faiteLe8 = () => barre('Couché', [seance('2026-12-08', 4)]);
  test('ouverte du lendemain de la séance au 7ᵉ jour ; une barre faite une fois par semaine la voit', () => {
    expect(carte('2026-12-09', [faiteLe8()])).not.toBeNull();
    expect(carte('2026-12-15', [faiteLe8()])).not.toBeNull();
    expect(carte('2026-12-16', [faiteLe8()])).toBeNull();
  });
  test('un bloc déjà en route à la livraison : ses barres étaient connues au premier jour, la carte ne surgit pas au milieu', () => {
    expect(carte('2026-12-18', [barre('Couché', [seance('2026-12-01', 4), seance('2026-12-14', 4)])])).toBeNull();
  });
  test('une barre connue après les 7 jours attend le bloc suivant : elle ne rouvre pas la carte', () => {
    const connue = barre('Couché', [seance('2026-12-01', 4)]);
    expect(carte('2026-12-17', [connue, barre('Squat', [seance('2026-12-15', 4)])])).toBeNull();
  });
  test('répondue : plus rien dans ce bloc, même pour une barre connue ensuite', () => {
    const barres = [faiteLe8(), barre('Squat', [seance('2026-12-10', 4)])];
    ['oui', 'non'].forEach((r) => expect(carte('2026-12-11', barres, { reculs_b1: { r } })).toBeNull());
  });
  test('la dernière semaine du bloc se tait', () => {
    expect(carte('2026-12-29', [barre('Couché', [seance('2026-12-28', 4)])])).toBeNull();
  });
});

describe('jamais sur une reprise', () => {
  test('la barre reprise après une longue absence se tait, et ne revient pas les jours suivants', () => {
    const avant = ['2026-08-03', '2026-08-06', '2026-08-10', '2026-08-13'].map((j) => seance(j, 4));
    expect(carte('2026-12-08', [barre('Couché', avant)])).toBeNull();
    expect(carte('2026-12-10', [barre('Couché', avant.concat(seance('2026-12-08', 4)))])).toBeNull();
  });
  test('une séance de semaine allégée ne fait pas connaître une charge', () => {
    const b = barre('Couché', [seance('2026-12-08', 4)], { periodes: [{ debut: '2026-12-07', fin: '2026-12-13' }] });
    expect(carte('2026-12-10', [b])).toBeNull();
  });
});

describe('le plan : une seule question à la fois', () => {
  const S = require('../../v2/js/seance.js');
  const P = require('../../v2/js/plan.js');
  const DEBUT = '2026-12-09T10:00:00+00:00';
  function plan(plus) {
    let k = 0;
    const id = () => 'q-s' + (++k);
    const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'dc', id, { series: 3 });
    const programme = { blocs: [BLOC], decharges: { blocs: [BLOC], reponses: {}, population: { objectif: 'les_deux', anciennete: '3_a_5_ans' } },
      reculs: { reponses: {}, candidats: [barre('Couché', [seance('2026-12-07', 4)])] } };
    return P.planDeSeance({ seance: { id: 'S', debut: DEBUT, edition: false, exercices: se.exercices }, consignes: { dc: null }, paris: [], suites: {},
      escalier: { cartes: plus && plus.cartes ? plus.cartes : [] }, objectif: 'les_deux', programme: Object.assign(programme, plus && plus.programme) });
  }
  test('charge connue, rien d’autre à demander : la carte est là', () => {
    expect(noms(plan().invitationReculs)).toEqual(['Couché']);
  });
  test('la question sur l’effort est posée : elle passe d’abord', () => {
    const bloc = Object.assign({}, BLOC, { zone: 'mix' });
    const p = plan({ programme: { blocs: [bloc], effort: { reponses: {}, population: { objectif: 'les_deux', debutant: false, plus65: false } } } });
    expect(p.invitationEffort).toMatchObject({ etat: 'a_choisir' });
    expect(p.invitationReculs).toBeNull();
  });
  test('semaine allégée : aucune carte', () => {
    const p = plan({ cartes: [{ reponse: 'acceptee', debut: '2026-12-08', fin: '2026-12-14' }] });
    expect(p.allegee).not.toBeNull();
    expect(p.invitationReculs).toBeNull();
  });
});
