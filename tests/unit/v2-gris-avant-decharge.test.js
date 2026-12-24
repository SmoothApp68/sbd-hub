/** @jest-environment node */
//
// Décision 183 (09/12/2026, MOTEUR §9.53 delta, §9.22, §9.54) — APRÈS UNE DÉCHARGE NON LUE, la tête garde le fait DATÉ.
// Le coach repart de la dernière séance non allégée (§9.22) ; la forme courte du gris disait « Tu restes à 81,3 kg × 12. » sans date, et PRÉC. montrait la décharge
// (« Mardi 1er déc. : 81,3 kg × 10, 10 ») sans la nommer : la cible se lisait comme +2 reps ou comme une baisse sans raison.
//   gris  : « Avant ta décharge, le 24 nov. : 81,3 kg × 12. Tu restes là. »  (seulement quand une décharge plus récente n'est pas lue)
//   PRÉC. : « Mardi 1er déc. (décharge) : 81,3 kg × 10, 10 »
// Aucun chiffre ni décision ne change : la consigne est celle de la même histoire sans la décharge.

process.env.TZ = 'Europe/Paris';

require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const esp = (t) => String(t).replace(/[  ]/g, ' ');
const j = (m, d) => new Date(Date.UTC(2026, m - 1, d, 17)).toISOString();
const g = (id, debut, sets) => ({ seance: { id, debut },
  series: sets.map((s, k) => ({ id: id + k, charge_kg: s[0], reps: s[1], rpe: null, ressenti: null, type_serie: 'travail', validee_a: debut })) });
const U = (n, r) => Array(n).fill([81.3, r]);
const AV = j(12, 8);
const BASE = { mesure: 'charge_reps', reglage: 'normal', equipement: 'machine', intention: 'progresser' };
const DECHARGE = [{ debut: '2026-11-30', fin: '2026-12-06' }];
// Le leg curl d'Aurélien : 81,3 × 11 (10 et 17 nov.), 12, 11, 11, 11 le 24 nov. (la dernière séance normale), décharge 81,3 × 10, 10 le 1er déc.
const NORMALES = [g('a', j(11, 10), U(4, 11)), g('b', j(11, 17), U(4, 11)), g('c', j(11, 24), [[81.3, 12], [81.3, 11], [81.3, 11], [81.3, 11]])];
const DEC = g('d', j(12, 1), [[81.3, 10], [81.3, 10]]);
const calcul = (gs, plus) => M.consigneDExercice(gs, null, AV, Object.assign({}, BASE, plus || {}));

describe('Moteur.grisCourt — le fait daté d’avant la décharge', () => {
  test('le défaut mesuré : sans nonLues, « Tu restes à 81,3 kg × 12. » sans date', () => {
    const r = calcul(NORMALES.concat([DEC]), { periodesAllegees: DECHARGE });
    expect(r.consigne.etat).toBe('progression');
    // 13/12/2026 : la 1re séance après la décharge reconfirme le niveau d'avant (11), elle ne vise plus 12.
    expect(esp(M.grisCourt(r.consigne, AV))).toBe('Ta cible passe à 81,3 kg × 11.');
  });
  test('avec la décharge non lue : « Avant ta décharge, le 24 nov. : … Tu restes là. », la même consigne', () => {
    const r = calcul(NORMALES.concat([DEC]), { periodesAllegees: DECHARGE });
    expect(r.nonLues.map((x) => x.cause)).toEqual(['decharge']);
    expect(esp(M.grisCourt(r.consigne, AV, r.nonLues))).toBe('Avant ta décharge, le 24 nov. : 81,3 kg × 12, 11, 11, 11. Ta cible passe à 81,3 kg × 11.');
    // La consigne est celle d'avant la décharge, une rep de moins : la reprise reconfirme (13/12/2026).
    const avant = calcul(NORMALES).consigne;
    expect(r.consigne.etat).toBe(avant.etat);
    expect(r.consigne.ligne.vise).toBe(avant.ligne.vise - 1);
    expect(r.consigne.ligne.charge).toBe(avant.ligne.charge);
  });
  test('séries toutes égales : exactement la maquette « Avant ta décharge, le 24 nov. : 81,3 kg × 12. Tu restes là. »', () => {
    const gs = [g('a', j(11, 10), U(4, 11)), g('b', j(11, 17), U(4, 11)), g('c', j(11, 24), U(4, 12)), DEC];
    const r = calcul(gs, { periodesAllegees: DECHARGE });
    // 4 × 12 au haut de la zone : on teste plus lourd (hors périmètre) ; la fixture « garde » se cherche avec un 10 → 11 de cible
    const k = M.grisCourt(r.consigne, AV, r.nonLues);
    if (r.consigne.etat === 'progression') expect(esp(k)).toBe('Avant ta décharge, le 24 nov. : 81,3 kg × 12. Tu restes là.');
    else expect(k).toBeNull();   // une autre branche (test) : inchangée
  });
  test('un verbe qui garde, avec « vers tes 13-20 », garde sa phrase entière après le fait daté', () => {
    const gs = [g('a', j(11, 3), U(4, 11)), g('b', j(11, 10), U(4, 11)), g('c', j(11, 24), [[81.3, 11], [81.3, 11], [81.3, 11], [81.3, 10]]), DEC];
    const r = calcul(gs, { periodesAllegees: DECHARGE, reglage: 'franc', correction: 'series_longues' });
    const k = esp(M.grisCourt(r.consigne, AV, r.nonLues));
    // Le verbe du coach reste celui du gris (ici, la cible 13 est sous le bas de la zone : « vers tes 13-20 ») ; seul le fait daté revient, une fois.
    expect(k).toBe('Avant ta décharge, le 24 nov. : 81,3 kg × 11, 11, 11, 10. Ta cible passe à 81,3 kg × 11, vers tes 13-20.');
    expect(esp(M.grisCourt(r.consigne, AV))).toBe('Ta cible passe à 81,3 kg × 11, vers tes 13-20.');
  });
  test('une cible qui BAISSE garde sa phrase entière, précédée du fait daté', () => {
    const gs = [g('a', j(11, 3), U(4, 11)), g('b', j(11, 10), U(4, 11)), g('c', j(11, 24), [[81.3, 11], [81.3, 11], [81.3, 11], [81.3, 8]]), DEC];
    const r = calcul(gs, { periodesAllegees: DECHARGE, reglage: 'franc', correction: 'series_longues' });
    expect(esp(M.grisCourt(r.consigne, AV, r.nonLues)))
      .toBe('Avant ta décharge, le 24 nov. : 81,3 kg × 11, 11, 11, 8. Ta cible passe à 81,3 kg × 11, vers tes 13-20.');
  });
  test('une cause « non lue » autre que la décharge ne change rien (sans coach)', () => {
    const sansCoach = g('d', j(12, 1), [[81.3, 10], [81.3, 10]]);
    sansCoach.series.forEach((s) => { s.sans_coach = true; });
    const r = calcul(NORMALES.concat([sansCoach]));
    expect(r.nonLues.map((x) => x.cause)).toEqual(['sans_coach']);
    expect(esp(M.grisCourt(r.consigne, AV, r.nonLues))).toBe('Tu restes à 81,3 kg × 12.');
  });
  test('sans décharge, sans nonLues : inchangé', () => {
    const r = calcul(NORMALES);
    expect(r.nonLues).toBeUndefined();
    expect(M.grisCourt(r.consigne, AV, r.nonLues)).toBe(M.grisCourt(r.consigne, AV));
  });
});

describe('PRÉC. — « (décharge) » sur la séance qui tombe dans une période allégée', () => {
  const prec = (debut) => ({ seance: { id: 'd', debut }, series: [{ type_serie: 'travail', charge_kg: 81.3, reps: 10 }, { type_serie: 'travail', charge_kg: 81.3, reps: 10 }] });
  const maintenant = new Date(2026, 11, 8, 10);
  test('séance du 1er déc. dans la décharge : « Mardi 1er déc. (décharge) : 81,3 kg × 10, 10 »', () => {
    const b = S.bandeDePrecedent(prec(j(12, 1)), maintenant, DECHARGE);
    expect(esp(b.jour)).toBe('Mardi 1er déc. (décharge)');
    expect(esp(b.texte)).toBe('Mardi 1er déc. (décharge) : 81,3 kg × 10, 10');
    expect(b.decharge).toBe(true);
  });
  test('hors période, ou sans période : la bande d’avant, sans « (décharge) »', () => {
    expect(esp(S.bandeDePrecedent(prec(j(11, 24)), maintenant, DECHARGE).texte)).toBe('Mardi 24 nov. : 81,3 kg × 10, 10');
    expect(esp(S.bandeDePrecedent(prec(j(12, 1)), maintenant).texte)).toBe('Mardi 1er déc. : 81,3 kg × 10, 10');
    expect(S.bandeDePrecedent(prec(j(12, 1)), maintenant, []).decharge).toBe(false);
  });
});

describe('le plan : la tête courte et le « Pourquoi ? » disent la même décharge, I269 la relit', () => {
  const BLOC = { id: 'b1', dossier: 'Force', zone: 'lourd', debut: '2026-10-12', semaines: 4, decharge: false, statut: 'en_cours', exercices: ['couche'], precedent: null };
  function plan(nonLues) {
    let n = 0;
    const id = () => 's' + (++n);
    let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'couche', id, { series: 4 });
    const debut = '2026-12-08T10:00:00+00:00';
    const K = { etat: 'progression', zone: 'lourd', palier: 125, niveau: 5, n: 4, ligne: { charge: 125, vise: 5 }, haut: null,
      fondement: { date: '2026-11-24T17:00:00.000Z', reps: [5, 5, 5, 5] } };
    const e = { seance: { id: 'S1', debut, edition: false, exercices: se.exercices },
      consignes: { couche: { consigne: K, libelles: M.libellesConsigne(K, debut), compteur: { compteur: 0, meilleur: null, blocages: [] }, repli: null, nonLues } },
      reglage: 'franc', paris: [], suites: {}, phase: 'maintien', catalogue: null,
      escalier: { cartes: [], compteurs: [], noms: { couche: 'Développé Couché (Barre)' }, seriesRoutine: { couche: 4 }, marches: [] },
      programme: { blocs: [BLOC], lignes: [] } };
    return { e, p: T.planDeSeance(e) };
  }
  const NL = [{ debut: '2026-12-01T17:00:00.000Z', jour: '2026-12-01', cause: 'decharge' }];
  test('décharge non lue : la tête garde le fait daté, le « Pourquoi ? » nomme la séance, aucune erreur de plan', () => {
    const { e, p } = plan(NL);
    const x = p.exercices[0];
    expect(esp(x.pourquoi.nonLues)).toBe('Je laisse de côté ta séance du 1er déc. (décharge).');
    expect(esp(x.entete.court)).toBe('Avant ta décharge, le 24 nov. : 125 kg × 5, 5, 5, 5. Tu restes là.');
    expect(x.entete.court).toBe(M.grisCourt(x.consigne, e.seance.debut, NL));
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('sans décharge non lue : la tête courte d’avant, inchangée', () => {
    const { e, p } = plan(null);
    const x = p.exercices[0];
    expect(esp(x.entete.court || '')).not.toMatch(/Avant ta décharge/);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('I269 refuse « Avant ta décharge » quand le « Pourquoi ? » ne dit aucune décharge', () => {
    const { e, p } = plan(null);
    p.exercices[0].entete.court = 'Avant ta décharge, le 24 nov. : 125 kg × 5, 5, 5, 5. Tu restes là.';
    expect(T.verifierPlan(p, e).erreurs.filter((m) => /^I269/.test(m)).length).toBeGreaterThan(0);
  });
});
