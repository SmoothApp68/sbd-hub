// LES TRACTIONS SANS AIDE (24/12/2026, specs/deltas/2026-12-24-la-montee-des-tractions.md) : ce que le film de l'année met bout à bout.
'use strict';
['modele', 'semaine', 'palier', 'periode', 'moteur', 'poids', 'bilan', 'profil', 'parcours'].forEach((f) => require('../../v2/js/' + f + '.js'));
const Modele = require('../../v2/js/modele.js'), Bilans = require('../../v2/js/bilans.js');
const ex = (slug, o) => Object.assign({ slug, nom: slug, equipement: 'aucun', mouvement: 'tirage_vertical', mesure: 'reps', muscles_primaires: ['grand_dorsal'], muscles_secondaires: [] }, o);

test('au poids du corps ou lestée, jamais une machine, un élastique, une négative ni une tenue', () => {
  const oui = [ex('tractions'), ex('tractions_supination'), ex('tractions_leste', { mesure: 'charge_reps' }), ex('tractions_archer', { mouvement: null }), ex('traction_un_bras', { mouvement: null })];
  const non = [ex('traction_assistee', { equipement: 'machine' }), ex('tractions_elastique', { equipement: 'elastique' }), ex('traction_negative', { mouvement: null }), ex('tractions_isometriques', { mesure: 'temps' }),
    ex('tractions_sautees'), ex('tirage_poitrine_poulie', { equipement: 'poulie' }), ex('dips', { mouvement: 'poussee_verticale' }), undefined];
  expect(oui.map((x) => Modele.estTractionSansAide(x, { charge_kg: 10 }))).toEqual(oui.map(() => true));
  expect(non.map((x) => Modele.estTractionSansAide(x, {}))).toEqual(non.map(() => false));
  expect([{ charge_kg: -20 }, { elastique: 'rouge' }].map((s) => Modele.estTractionSansAide(oui[0], s))).toEqual([false, false]);
});

test('le bilan compte les reps des séries de travail de SA période', () => {
  const serie = (id, reps, o) => Object.assign({ id, exercise_slug: 'tractions', reps, type_serie: 'travail', rang: 1, session_id: 's' }, o);
  const b = Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026), aujourdhui: '2026-12-31', exercices: [ex('tractions')], pesees: [], paris: [], seances: [
    { id: 'a', jour: '2025-11-03', titre: null, series: [serie('1', 50)] }, { id: 'b', jour: '2026-03-02', titre: null, series: [serie('2', 8), serie('3', 5, { type_serie: 'echauffement' }), serie('4', 6, { charge_kg: 10 })] }] });
  expect(b.tractions).toBe(14);
  expect(b.tractionsDAffilee).toEqual({ avant: 50, pendant: 8 });   // le lest ne compte pas dans une série d'affilée
});
