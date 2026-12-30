/** @jest-environment node */
//
// 30/12/2026 — OÙ SE MET LE LEST (v2-atelier/specs/deltas/2026-12-30-ou-se-met-le-lest.md) : au relevé de jambes, la carte disait « une ceinture ou un gilet », qui ne chargent pas les jambes ; et
// « Pas de lest » y fermait aussi les tractions et les dips.
const fs = require('fs'), path = require('path');
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Mo = require('../../v2/js/modele.js'), M = require('../../v2/js/moteur.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

// Les versions lestées du catalogue qui ont un exercice sans lest (`charge = ajoutee`, `parent`), lues le 30/12/2026.
const LESTEES = { tractions_leste: 'tractions', tractions_prise_neutre_lestees: 'tractions_prise_neutre', tractions_supination_lestees: 'tractions_supination', dips_torse_lestes: 'dips_torse',
  dips_triceps_lestes: 'dips_triceps', muscle_up_leste: 'muscle_up', pompes_lestees: 'pompes', dips_banc_lestes: 'dips_banc', crunch_leste: 'crunch', crunch_decline_disque: 'crunch_decline',
  sit_up_decline_leste_disque: 'sit_up_decline', extension_dos_hyperextension_lestee: 'extension_dos_hyperextension', pistol_squat_leste: 'pistol_squat', rotation_russe_leste: 'rotation_russe',
  releve_jambes_suspendu_leste_lest_cheville: 'releve_de_jambes_suspendu', kickback_fessier_quatre_pattes_lest_cheville: 'kickback_fessier_quatre_pattes' };
const carte = (leste, o) => sp(M.carteLestDetail(Object.assign({ leste }, o)));

describe('l’endroit du poids', () => {
  test('⚠️ chaque version lestée du catalogue a le sien ; une version inconnue n’en invente pas', () => {
    Object.keys(LESTEES).forEach((s) => expect([s, !!Mo.lestDe(s)]).toEqual([s, true]));
    expect(Mo.lestDe('inconnue')).toBeNull();
    expect(carte('inconnue')).toBe('Au haut de ta zone, un lest te fait continuer en force. On commence à 2,5 kg et on cherche ta charge pendant la séance.');
  });
  test('⚠️ la ceinture ou le gilet : tractions, dips et muscle-up seulement', () => {
    const ceinture = Object.keys(LESTEES).filter((s) => /ceinture/.test(carte(s)));
    expect(ceinture.sort()).toEqual(['dips_torse_lestes', 'dips_triceps_lestes', 'muscle_up_leste', 'tractions_leste', 'tractions_prise_neutre_lestees', 'tractions_supination_lestees']);
  });
  test('⚠️ les jambes se chargent aux chevilles : 1 kg pour commencer, et 1 kg à la fois', () => {
    const slug = 'releve_jambes_suspendu_leste_lest_cheville';
    expect(carte(slug)).toBe('Au haut de ta zone, un lest te fait continuer en force. Avec des poids aux chevilles, on commence à 1 kg et on cherche ta charge pendant la séance.');
    expect(carte(slug, { variante: 'Toes to Bar' })).toBe('Le haut de ta zone tient. Une variante plus dure : du lest, avec des poids aux chevilles (1 kg pour commencer, et on cherche ta charge ensemble), ou Toes to Bar, sans matériel.');
    const eq = M.equipementEffectif({ slug, charge: 'ajoutee', equipement: 'aucun' });
    expect([M.estLest(eq), M.estLest(M.equipementEffectif({ slug: 'tractions_leste', charge: 'ajoutee' })), M.estLest('barre')]).toEqual([true, true, false]);
    const premier = (equipement) => M.calagePremiereFois({ debutant: false, prudence: null, equipement, salle: null, mesure: 'charge_reps', corps: 70, isolation: false, reps: 10, habituelle: null, prochain: 'travail', plancher: M.plancherDuCalage(equipement, null), series: [], chauffes: 0 }).suivante.charge;
    expect([premier(eq), premier(M.EQUIPEMENT_LEST)]).toEqual([1, 2.5]);
  });
});

describe('la phrase', () => {
  test('⚠️ « avec tes reps en réserve » seulement quand l’effort est noté', () => {
    const titre = (notee) => sp(M.carteLestTitre({ corps: true, niveau: 12, notee }));
    expect(titre(true)).toBe('Ta première série arrive à 12 reps, avec tes reps en réserve, deux séances de suite.');
    [false, undefined].forEach((n) => expect(titre(n)).toBe('Ta première série arrive à 12 reps, deux séances de suite.'));
  });
});

describe('« Pas de lest »', () => {
  const INDEX = {};
  Object.keys(LESTEES).forEach((s) => { INDEX[LESTEES[s]] = { slug: LESTEES[s], charge: 'corps' }; INDEX[s] = { slug: s, charge: 'ajoutee', parent: LESTEES[s] }; });
  const extraire = (nom) => APP.match(new RegExp('^  function ' + nom + '\\b[\\s\\S]*?^  }|^  function ' + nom + '\\b.*}$', 'm'))[0];
  const une = (nom) => APP.split('\n').filter((l) => l.indexOf('  function ' + nom + '(') === 0)[0];
  const reponse = (profil, slug) => {
    const ctx = { profil, Modele: Mo, Moteur: M, seance: null, catalogueIndexe: () => INDEX, dansLeProgramme: () => false, faits: { datesDesExercices: () => ({}) }, corpus: () => ({}), varianteDe: () => null, demoEscalier: () => false, demoMarche: null };
    const src = [extraire('lestReponseDe'), une('lestPropre'), extraire('lestReponseDeLExercice'), extraire('marcheReponsesDe')].join('\n');
    // eslint-disable-next-line no-new-func
    return new Function('ctx', 'with (ctx) { ' + src + '; return lestReponseDeLExercice; }')(ctx)(slug);
  };
  test('⚠️ aux tractions : tractions, dips et pompes se taisent, pas le relevé de jambes', () => {
    const p = { lest_reponse: 'non' };
    expect(['tractions', 'dips_torse', 'pompes'].map((s) => reponse(p, s))).toEqual(['non', 'non', 'non']);
    expect(['releve_de_jambes_suspendu', 'crunch'].map((s) => reponse(p, s))).toEqual([null, null]);
  });
  test('⚠️ au relevé de jambes : lui seul se tait', () => {
    const p = { marche_reponses: { releve_de_jambes_suspendu: { r: 'non', le: '2026-12-30T10:00:00Z' } } };
    expect(['releve_de_jambes_suspendu', 'tractions', 'dips_torse', 'crunch'].map((s) => reponse(p, s))).toEqual(['non', null, null, null]);
  });
});
