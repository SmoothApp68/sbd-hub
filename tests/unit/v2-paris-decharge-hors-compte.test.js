/**
 * « Les mots disent vrai », PR 3 bis (MOTEUR §9.46) — les paris de Décharge (`fondement.allegee`) ne sont pas
 * comptés dans « le coach en a tenu N sur M », À LA LECTURE SEULEMENT, par UN seul prédicat (`Bilan.compteLe`).
 *   · le compte (`Bilan.compterParis`) les ignore ; un pari sans drapeau (écrit avant lui) compte ;
 *   · le compte du coach (`faits.parisDuCoach`, Profil › À propos de ton coach, « Les paris en coulisse » 29/11/2026) et le premier pari s'y rangent ;
 *   · `faits.parisRatesALaSuite` les lit toujours : un raté de Décharge reste un signal de forme ;
 *   · le dénominateur à 0 : le bloc des paris disparaît (pas de « 0 sur 0 »).
 */
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/periode.js');
require('../../v2/js/parcours.js');
require('../../v2/js/poids.js');
const Bilans = require('../../v2/js/bilans.js');
const Faits = require('../../v2/js/faits.js');

const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const D = (o) => Object.assign({ allegee: true }, o);

describe('Bilan.compterParis / compteLe', () => {
  test('les paris de Décharge ne comptent ni vérifiés ni tenus', () => {
    const p = [{ predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2] }, { predite: 8, observee: 6, reserveVisee: 2, reste: [2, 2] }, D({ predite: 6, observee: 8, reserveVisee: 2, reste: [2, 2] }), D({ predite: 6, observee: 6, reserveVisee: 2, reste: [2, 2] })];
    expect(Bilan.compterParis(p)).toEqual({ verifies: 2, juste: 1, basse: 0, haute: 1 });
  });
  test('le drapeau absent, faux ou non booléen : le pari compte (écrit avant le drapeau)', () => {
    const p = [{ predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2] }, { predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2], allegee: false }, { predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2], allegee: undefined }, { predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2], allegee: null }];
    expect(Bilan.compterParis(p)).toEqual({ verifies: 4, juste: 4, basse: 0, haute: 0 });
    expect(Bilan.compteLe({ predite: 1, observee: 1, reserveVisee: 2, reste: [2, 2] })).toBe(true);
    expect(Bilan.compteLe(D({}))).toBe(false);
    expect(Bilan.compteLe(null)).toBe(false);
  });
  test('que des paris de Décharge : 0 vérifié (dénominateur 0)', () => {
    expect(Bilan.compterParis([D({ predite: 6, observee: 8, reserveVisee: 2, reste: [2, 2] })])).toEqual({ verifies: 0, juste: 0, basse: 0, haute: 0 });
  });
});

describe('le compte du coach (`faits.parisDuCoach`) et le premier pari', () => {
  const CAT = [{ slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] }];
  const SEANCE = { id: 's1', user_id: 'u', debut: '2026-11-02T10:00:00Z', fin: '2026-11-02T11:00:00Z', titre: 'Bas', statut: 'terminee', source: 'app',
    exercices: [{ exercise_slug: 'squat_barre', series: [
      { id: 'a', type_serie: 'travail', charge_kg: 100, reps: 8, validee_a: '2026-11-02T10:10:00Z', source: 'app' }] }] };
  const corpus = () => ({ seances: [SEANCE], series: [], exercices: CAT, seriesDe: () => [],
    catalogue: () => { const i = {}; CAT.forEach((e) => { i[e.slug] = e; }); return i; }, journal: [] });
  const faits = Faits.creer();
  const P = (o) => Object.assign({ date: '2026-11-02T10:00:00Z', seance: 's1', exercice: 'squat_barre', charge: 100 }, o);
  const coach = (paris) => faits.parisDuCoach(corpus(), paris, new Date('2026-11-27T10:00:00Z'));

  test('une séance de Décharge seule : aucun compte (la page dit qu\u2019elle est vide)', () => {
    expect(coach([D(P({ predite: 6, observee: 8, reserveVisee: 2, reste: [2, 2] }))])).toBeNull();
  });
  test('le jour sans non plus : un pari tenu à peu de frais n\u2019est pas une vérification', () => {
    expect(coach([P({ predite: 6, observee: 8, reserveVisee: 2, reste: [2, 2], jourSans: true })])).toBeNull();
  });
  test('mélange : seuls les paris comptés sont dans le compte et les lignes', () => {
    const r = coach([P({ predite: 8, observee: 6, reserveVisee: 2, reste: [2, 2] }), D(P({ predite: 6, observee: 8, reserveVisee: 2, reste: [2, 2] }))]);
    expect(r.verifies).toBe(1);
    expect(r.lignes).toHaveLength(1);
    expect(r.lignes[0].verdict).toBe('haute');
  });
  test('un pari sans drapeau compte', () => {
    expect(coach([P({ predite: 8, observee: 8, reserveVisee: 2, reste: [2, 2] })]).verifies).toBe(1);
  });
  test('le premier pari du compte ne retient pas un pari de Décharge', () => {
    expect(faits.premierPariDuCompte(corpus(), [{ seance: 's1', allegee: true }])).toBeNull();
    expect(faits.premierPariDuCompte(corpus(), [{ seance: 's1', allegee: true }, { seance: 's1' }])).toBe('s1');
  });
});

describe('le bilan de période ne porte plus de compte du coach (un seul compte, depuis le début)', () => {
  const bilan = (paris) => Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDuMois('2026-10'), aujourdhui: '2026-10-31',
    seances: [], exercices: [], pesees: [], paris });
  test('`coach` n\u2019existe plus, même avec des paris dans l\u2019entrée', () => {
    const b = bilan([{ jour: '2026-10-10', predite: 8, observee: 8 }]);
    expect(b.coach).toBeUndefined();
  });
  test('l\u2019entrée du bilan ne porte plus les paris (faits.entreeDuBilan)', () => {
    expect(lire('faits.js')).not.toMatch(/observee: q\.observee, allegee: q\.allegee === true/);
  });
});

describe('parisRatesALaSuite : un raté de Décharge reste un signal', () => {
  test('deux séances ratées dont une de Décharge : toujours n = 2', () => {
    const faits = Faits.creer();
    const r = faits.parisRatesALaSuite([
      { seance: 'b', date: '2026-11-09', exercice: 'squat_barre', predite: 8, observee: 6, charge: 100 },
      D({ seance: 'a', date: '2026-11-02', exercice: 'squat_barre', predite: 6, observee: 4, charge: 90 })], 'cours', []);
    expect(r.squat_barre.n).toBe(2);
  });
  test('le source de parisRatesALaSuite ne lit pas le drapeau', () => {
    const src = lire('faits.js');
    const corps = src.slice(src.indexOf('function parisRatesALaSuite'), src.indexOf('function parisRatesALaSuite') + 1800);
    expect(corps).not.toMatch(/allegee|compteLe/);
  });
});

describe('le câblage de l’app', () => {
  test('`parisDeConsigneConnus` et `parisDeConsigneDuCompte` reprennent `fondement.allegee`', () => {
    const app = lire('app.js');
    const a = app.slice(app.indexOf('function parisDeConsigneConnus'), app.indexOf('function parisDeConsigneDuCompte'));
    const b = app.slice(app.indexOf('function parisDeConsigneDuCompte'), app.indexOf('function premierPariDeLExercice'));
    expect(a).toMatch(/allegee: duFondement\(x\.l, 'allegee'\) === true/);
    expect(b).toMatch(/allegee: duFondement\(x\.l, 'allegee'\) === true/);
  });
});
