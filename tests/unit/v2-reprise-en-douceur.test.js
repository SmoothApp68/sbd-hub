/**
 * @jest-environment jsdom
 */
//
// 23/12/2026 (Q64, MOTEUR « Delta du 23/12/2026 ») — « ON REPART EN DOUCEUR ? » : après une coupure de plus d'un an, le coach PROPOSE. « Oui » : 80 % au retour
// (l'exercice retrouvé, inchangé), puis un cran à chaque séance réussie avec au moins 2 reps gardées, exercice par exercice, jusqu'au premier ralentissement (deux séances
// de suite sans monter), relu dans l'historique. « Non » : rien ne change, et la question ne revient pas pour cette coupure. Le niveau n'est jamais touché.
// Le même jour (delta `2026-12-23-reprise-des-quatre-semaines.md`) : la carte dès QUATRE semaines, une TABLE de doses lue à un seul endroit (−10 % après 4 semaines,
// −20 % après 6, 80 % après un an), le cran le plus proche, et une MARCHE par séance jusqu'à la charge d'avant, par des séances d'épisode qui ne votent pas.

process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/reco.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const esp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// « Il y a n jours », en jours CIVILS : midi d'aujourd'hui, n jours de calendrier plus tôt. `Date.now() - n × 24 h` tombait un jour à côté entre 23 h et minuit quand un
// changement d'heure sépare les deux dates : « il y a 85 jours » valait 84, et la carte de plus de douze semaines devenait celle d'avant (test rouge chaque soir d'hiver).
const ilYA = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.toISOString(); };

describe('la coupure de la personne (`Moteur.coupureDuRetour`) : plus de quatre semaines, avant la séance de retour et 4 semaines après', () => {
  const c = (debuts, jour) => M.coupureDuRetour(debuts.map(midi), midi(jour));
  test('avant le retour : 29 jours oui, 28 non ; le seuil est la première ligne « sur Oui » de la table des doses', () => {
    expect(M.SEUIL_DE_LA_COUPURE).toBe(M.DOSES_DE_REPRISE.filter((d) => d.surOui)[0].apres);
    expect(c(['2026-11-02', '2026-11-03'], '2026-12-02')).toEqual({ avant: '2026-11-03', retour: null, remontee: 'marche', figure: 'choix' });
    expect(c(['2026-11-03'], '2026-12-01')).toBeNull();
    expect(c(['2025-11-30', '2025-12-01'], '2026-12-02')).toEqual({ avant: '2025-12-01', retour: null, remontee: 'cran', figure: 'dessous', moinsDeSeries: true });
    // La remontée que la carte dira : celle de la table pour CETTE coupure (un an tout juste : encore des marches).
    expect(c(['2025-12-02'], '2026-12-02').remontee).toBe('marche');
  });
  test('après le retour : encore 28 jours, plus au 29e ; les séances du retour ne la referment pas', () => {
    const h = ['2025-09-01', '2026-12-01', '2026-12-04', '2026-12-08'];
    expect(c(h, '2026-12-01')).toEqual({ avant: '2025-09-01', retour: '2026-12-01', remontee: 'cran', figure: 'dessous', moinsDeSeries: true });
    expect(c(h, '2026-12-29')).toEqual({ avant: '2025-09-01', retour: '2026-12-01', remontee: 'cran', figure: 'dessous', moinsDeSeries: true });
    expect(c(h, '2026-12-30')).toBeNull();
  });
  test('sans séance, ou sans trou : rien ; une séance à venir ne compte pas', () => {
    expect(c([], '2026-12-01')).toBeNull();
    expect(c(['2026-11-05', '2026-11-20'], '2026-12-01')).toBeNull();
    expect(c(['2026-06-01', '2026-11-20'], '2026-12-01')).toEqual({ avant: '2026-06-01', retour: '2026-11-20', remontee: 'marche', figure: 'dessous', moinsDeSeries: true });
    expect(c(['2025-09-01', '2027-01-01'], '2026-12-01')).toEqual({ avant: '2025-09-01', retour: null, remontee: 'cran', figure: 'dessous', moinsDeSeries: true });
  });
});

describe('les séances de musculation (`faits.debutsDesSeances`) : un an de vélo ne referme pas la coupure', () => {
  test('une séance de cardio seul ne compte pas ; une séance avec une série de travail, oui ; la séance en cours, non', () => {
    require('../../v2/js/semaine.js');
    const Faits = require('../../v2/js/faits.js');
    const CAT = { squat_barre: { slug: 'squat_barre', equipement: 'barre', mesure: 'charge_reps' }, velo_machine: { slug: 'velo_machine', equipement: 'machine', nature: 'cardio', mesure: 'distance_temps' } };
    const lignes = [['a', '2025-09-01', 'squat_barre'], ['b', '2026-05-01', 'velo_machine'], ['c', '2026-12-01', 'squat_barre', 'en_cours']];
    const c = { seances: lignes.map((l) => ({ id: l[0], debut: midi(l[1]), statut: l[3] || 'terminee' })), catalogue: () => CAT,
      seriesDe: (id) => lignes.filter((l) => l[0] === id).map((l) => ({ id: id + '1', session_id: id, exercise_slug: l[2], type_serie: 'travail', reps: 5, charge_kg: l[2] === 'squat_barre' ? 100 : null, validee_a: midi(l[1]) })) };
    expect(Faits.creer().debutsDesSeances(c)).toEqual([midi('2025-09-01')]);
  });
});

describe('la question : une réponse par coupure (`Profil.repriseAProposer`)', () => {
  const coupure = { avant: '2025-09-01', retour: null };
  const avec = (r, plus) => Object.assign({ cartes_semaine: r ? { reprise_douce: r } : {} }, plus || {});
  test('sans réponse : posée ; « Oui » comme « Non » donnés après la dernière séance d’avant : plus jamais pour cette coupure', () => {
    expect(Profil.repriseAProposer(avec(null), coupure)).toBe(true);
    expect(Profil.repriseAProposer(avec({ r: 'non', le: '2026-12-01' }), coupure)).toBe(false);
    expect(Profil.repriseAProposer(avec({ r: 'oui', le: '2026-12-01' }), coupure)).toBe(false);
  });
  test('une AUTRE coupure repose la question ; « Juste un carnet » : jamais ; sans coupure : jamais', () => {
    expect(Profil.repriseAProposer(avec({ r: 'non', le: '2024-01-10' }), coupure)).toBe(true);
    expect(Profil.repriseAProposer(avec(null, { intention: 'entretien' }), coupure)).toBe(false);
    expect(Profil.repriseAProposer(avec(null), null)).toBe(false);
  });
  test('la prudence porte le jour du « Oui », et rien sinon ; l’ancienneté et le niveau ne bougent pas', () => {
    const p = { anciennete: '3_a_5_ans', objectif: 'muscle' };
    const neutre = Profil.prudenceDuProfil(p, new Date('2026-12-01'));
    expect('douces' in neutre).toBe(false);
    expect(Profil.prudenceDuProfil(Object.assign({}, p, avec({ r: 'non', le: '2026-12-01' })), new Date('2026-12-01'))).toEqual(neutre);
    const oui = Object.assign({}, p, avec({ r: 'oui', le: '2026-12-01' }));
    expect(Profil.prudenceDuProfil(oui, new Date('2026-12-01'))).toEqual(Object.assign({}, neutre, { douces: [{ depuis: '2026-12-01', arret: null }] }));
    expect(Profil.estDebutant(oui)).toBe(false);
    expect(Profil.ancienneteDuCoach(oui)).toBe('3_a_5_ans');
  });
});

// ══ LA CONSIGNE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Un exercice à 100 kg, la dernière séance avant la coupure le 28/09/2025. Le « Oui » le 30/11/2026, le retour le 01/12, une séance tous les 3 jours.
const OUI = '2026-11-30';
const groupe = (id, jour, series) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: s[2] || null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: 'x' })) });
const trois = (kg, reps, reste) => [[kg, reps, reste], [kg, reps, reste], [kg, reps, reste]];
const AVANT_COUPURE = (reps, kg) => ['2025-09-14', '2025-09-21', '2025-09-28'].map((j, i) => groupe('a' + i, j, trois(kg || 100, reps, null)));
const options = (o) => Object.assign({ mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true,
  prudence: Object.assign(M.prudenceDeMontee({ debutant: false, objectif: 'muscle' }), o && o.depuis === null ? {} : { douceDepuis: (o && o.depuis) || OUI }) }, (o && o.plus) || {});
const calcul = (histoire, jour, o) => M.consigneDExercice(histoire, null, midi(jour), Object.assign(options(o), { seancesSousConsigne: histoire.map((g) => g.seance.id) }));
// `seances` : pour chaque séance du retour, ce qui a été fait. Rend les consignes : celle de chaque séance, et celle d'après.
function suivre(reps, seances, o) {
  let h = AVANT_COUPURE(reps, o && o.kg), jour = '2026-12-01';
  const sortie = [];
  for (let i = 0; i <= seances.length; i++) {
    const r = calcul(h, jour, o);
    sortie.push(r);
    if (i === seances.length) break;
    h = h.concat([groupe('n' + i, jour, seances[i](r.consigne))]);
    jour = plusJours(jour, 3);
  }
  return sortie;
}
const reussie = (reste) => (k) => trois(k.ligne.charge, k.ligne.vise, reste || 'reste_2');
const manquee = (k) => [[k.ligne.charge, k.ligne.vise - 1, 'reste_0'], [k.ligne.charge, k.ligne.vise - 2, 'reste_0'], [k.ligne.charge, k.ligne.vise - 2, 'reste_0']];
const charges = (l) => l.map((r) => r.consigne.ligne.charge);

describe('« Oui » : 80 % au retour, puis un cran à chaque séance réussie', () => {
  test('DISCRIMINANT — 100 kg × 8 : 80, 82,5, 85, 87,5 kg, aux reps d’avant ; sans « Oui » : la règle ordinaire, 82,5 kg au bas de la zone', () => {
    const oui = suivre(8, [reussie(), reussie(), reussie()]);
    expect(charges(oui)).toEqual([80, 82.5, 85, 87.5]);
    expect(oui.map((r) => r.consigne.haut)).toEqual([null, null, null, null]);
    const non = suivre(8, [reussie()], { depuis: null });
    expect(M.ligneQuiEssaie(non[1].consigne)).not.toBeNull();
    expect(non[1].consigne.ligne).toMatchObject({ charge: 82.5, vise: 6 });
    expect(non[1].consigne.fondement.parSeance).toBeUndefined();
    expect(M.ligneQuiEssaie(non[1].consigne).charge).toBe(82.5);
  });
  test('les reps DEMANDÉES suffisent : 100 kg × 6 (zone 6-8) remonte aussi séance par séance, aux mêmes reps', () => {
    const l = suivre(6, [reussie(), reussie()]);
    expect(l.map((r) => [r.consigne.ligne.charge, r.consigne.ligne.vise])).toEqual([[80, 6], [82.5, 6], [85, 6]]);
  });
  test('toute spécialité, toute zone : une machine en Hypertrophie ; « 3 ou plus » : un cran, jamais deux', () => {
    const l = suivre(10, [reussie('reste_3_plus'), reussie('reste_3_plus')], { plus: { equipement: 'machine', zone: 'hypertrophie', reglage: 'franc' } });
    expect(charges(l)).toEqual([80, 85, 90]);
  });
  test('moins de 2 reps gardées, ou réserve non notée : la charge ne monte pas d’office', () => {
    for (const reste of ['reste_1', 'reste_0', null]) {
      const k = suivre(8, [(c) => trois(c.ligne.charge, c.ligne.vise, reste)])[1].consigne;
      // Réserve non notée, haut de la zone atteint : la règle ordinaire monte, au BAS de la zone.
      expect([reste, k.ligne.charge, k.ligne.vise]).toEqual(reste === null ? [reste, 82.5, 6] : [reste, 80, 8]);
      expect(k.fondement.parSeance).toBeUndefined();
    }
  });
  test('le premier ralentissement — deux séances de suite sans monter — rend la règle ordinaire, pour cet exercice, définitivement', () => {
    const juste = (k) => trois(k.ligne.charge, 7, 'reste_1');
    const l = suivre(8, [reussie(), reussie(), juste, juste, juste, reussie(), reussie()]);
    // 80 au retour, 82,5, puis 85 trois fois (7 reps sur 8, 1 seule rep gardée : le coach garde la charge) : deux séances de suite sans monter.
    expect(charges(l).slice(0, 5)).toEqual([80, 82.5, 85, 85, 85]);
    expect(l.map((r) => r.consigne.fondement.repriseDouce === true)).toEqual([true, true, true, true, true, false, false, false]);
    // Ensuite, 2 reps gardées ne font plus monter d'office : la double progression, avec son test.
    expect(l.slice(5).map((r) => r.consigne.fondement.parSeance)).toEqual([undefined, undefined, undefined]);
    expect(l[5].consigne.ligne.charge).toBe(85);
  });
  test('un seul échec ne l’arrête pas ; aucun recul imposé (le recul après deux échecs reste celui du débutant en Force)', () => {
    const l = suivre(8, [reussie(), manquee, manquee]);
    expect(l[2].consigne.fondement.repriseDouce).toBe(true);
    expect(l[2].consigne.ligne.charge).toBe(82.5);
    expect(l[3].consigne.fondement.reculApresDeuxEchecs).toBeUndefined();
    expect(l[3].consigne.ligne.charge).toBe(82.5);
  });
  test('répondu après la séance de retour : la suite compte depuis la réponse ; un « Oui » de plus d’un an ne change plus rien', () => {
    expect(charges(suivre(8, [reussie(), reussie()], { depuis: '2026-12-02' }))).toEqual([80, 82.5, 85]);
    expect(suivre(8, [reussie()], { depuis: '2025-10-01' })[1].consigne.fondement.repriseDouce).toBeUndefined();
  });
  test('DISCRIMINANT — un gros cran (8 → 10 kg aux haltères, +25 %) : « Oui » ne va pas plus vite que « Non », les reps montent d’abord', () => {
    const o = { kg: 10, plus: { equipement: 'haltere', zone: 'hypertrophie', isolation: true } };
    const oui = suivre(12, [reussie()], o)[1].consigne, non = suivre(12, [reussie()], Object.assign({ depuis: null }, o))[1].consigne;
    expect(oui.ligne).toEqual({ charge: 8, vise: 13 });
    expect([oui.etat, oui.ligne, oui.haut]).toEqual([non.etat, non.ligne, non.haut]);
    expect(oui.fondement.parSeance).toBeUndefined();
  });
  test('un exercice repris des mois après le « Oui » n’est pas une reprise ; repris dans les 28 jours, si ; un exercice tout neuf n’a rien à reprendre', () => {
    const repris = (jour) => calcul(AVANT_COUPURE(8, 40).concat([groupe('n', jour, trois(32, 8, 'reste_2'))]), plusJours(jour, 3)).consigne.fondement.repriseDouce;
    expect([repris('2026-12-28'), repris('2026-12-29'), repris('2027-10-20')]).toEqual([true, undefined, undefined]);
    expect(calcul([groupe('n', '2026-12-10', trois(40, 8, 'reste_2'))], '2026-12-13').consigne.fondement.repriseDouce).toBeUndefined();
  });
  test('DISCRIMINANT — un lest se lit sur la charge réelle : 20 kg à 80 kg de corps repart au plus petit lest, 40 kg à 15 ; sans aucune pesée, la part du lest seul', () => {
    const retour = (kg, corps) => suivre(8, [], { kg, plus: { equipement: 'lest', corps } })[0].consigne;
    const k = retour(20, 80);
    expect(k.ligne.charge).toBeGreaterThan(0);
    expect(k.ligne.charge).toBeLessThanOrEqual(5);
    expect(retour(40, 80).ligne.charge).toBeLessThanOrEqual(16);      // 0,8 × 120 − 80
    expect(retour(40, 80).ligne.charge).toBeGreaterThan(10);
    expect(retour(20, null).ligne.charge).toBe(15);
    expect(retour(20, null).fondement.corps).toBeNull();
    expect(esp(M.pourquoiConsigne(k, 'normal', midi('2026-12-01')).etat)).toMatch(/^Exercice retrouvé : je pars plus léger, /);
    expect(charges(suivre(8, [reussie(), reussie()], { kg: 20, plus: { equipement: 'lest', corps: 80 } }))).toEqual([2.5, 5, 7.5]);   // un lest monte de 2,5 kg, jamais d'un coup vers une charge notée un jour
  });
  test('la reprise de plus de 12 semaines, lestée : un cran dessous (−2,5 % de la charge réelle)', () => {
    const h = ['2026-06-14', '2026-06-21', '2026-06-28'].map((j, i) => groupe('a' + i, j, trois(20, 8, null)));
    const k = M.consigneDExercice(h, null, midi('2026-12-01'), options({ depuis: null, plus: { equipement: 'lest', corps: 80 } })).consigne;
    expect([k.etat, k.ligne.charge < 20]).toEqual(['reprise_longue', true]);
  });
  test('ni aide ni poids du corps : la règle d’avant', () => {
    const aide = suivre(8, [reussie()], { kg: -30, plus: { equipement: 'machine' } });
    expect(aide[1].consigne.fondement.parSeance).toBeUndefined();
  });
  test('la phrase et le « Pourquoi » disent ce qui se passe, jamais l’absence ni sa durée', () => {
    const l = suivre(8, [reussie()]);
    expect(esp(l[1].libelles.gris)).toBe('Mardi : 80 kg × 8, 8, 8. Un cran de plus : 82,5 kg × 8.');
    const retour = esp(M.pourquoiConsigne(l[0].consigne, 'normal', midi('2026-12-01')).etat);
    expect(retour).toBe('Exercice retrouvé : je pars plus léger, 80 kg × 8, sans rep de plus. Je prends plus bas que ta dernière séance : ' +
      'ta charge remonte ensuite quand il te reste 2 reps ou plus sur ta dernière série, jusqu’à ce que ça ralentisse. En général, la force revient vite.');
    const suite = esp(M.pourquoiConsigne(l[1].consigne, 'normal', midi('2026-12-04')).etat);
    expect(suite).toBe('Il t’en restait 2 sur ta dernière série : un cran de plus, 82,5 kg × 8. Ta charge remonte comme ça quand il te reste 2 reps ou plus sur ta dernière série, jusqu’à ce que ça ralentisse.');
    expect([retour, suite].join(' ')).not.toMatch(/absen|coupure|pause|depuis un an|mois|%/i);
  });
  test('le débutant en Force profite de la même phrase : « pas encore au haut de ta zone » était faux', () => {
    const h = [groupe('a', '2026-11-28', trois(60, 5, 'reste_2'))];
    const k = M.consigneDExercice(h, null, midi('2026-12-01'), { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'lourd', debutant: true,
      prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }), seancesSousConsigne: ['a'] }).consigne;
    expect(esp(M.pourquoiConsigne(k, 'normal', midi('2026-12-01')).etat)).toBe('Il t’en restait 2 sur ta dernière série : un cran de plus, 62,5 kg × 5.');
  });
});

// ══ DÈS QUATRE SEMAINES : LA TABLE DES DOSES, UNE MARCHE PAR SÉANCE ══════════════════════════════════════════════════════════════════════
// Un exercice à 100 kg × 8, trois séances à 7 jours ; la dernière `fin` jours avant le retour du 01/12/2026 ; le « Oui » la veille ; une séance tous les 3 jours.
const histoireAvant = (fin, kg, reps) => [14, 7, 0].map((d, i) => groupe('a' + i, plusJours('2026-12-01', -fin - d), trois(kg || 100, reps || 8, null)));
function marches(fin, seances, o) {
  let h = histoireAvant(fin, o && o.kg, o && o.reps), jour = '2026-12-01';
  const sortie = [];
  for (let i = 0; i <= seances.length; i++) {
    const r = calcul(h, jour, o);
    sortie.push(Object.assign(r, { derniere: h[h.length - 1] }));   // la dernière séance de l'exercice : le « PRÉC. » du plan (I280)
    if (i === seances.length) break;
    h = h.concat([groupe('n' + i, jour, seances[i](r.consigne))]);
    jour = plusJours(jour, 3);
  }
  return sortie;
}
const lu = (l) => l.map((r) => [r.consigne.etat, r.consigne.ligne.charge, r.consigne.ligne.vise, r.consigne.palier]);
const faite = (reste) => (k) => trois(k.ligne.charge, k.ligne.vise, reste || null);

describe('la table des doses (`Moteur.doseDeReprise`) : une seule source', () => {
  const d = (j, oui) => { const l = M.doseDeReprise(j, oui); return l ? [l.part, l.remontee] : null; };
  test('sur « Oui » : rien jusqu’à 28 jours, −10 % de 29 à 42, −20 % au-delà ; après un an, 80 % et le cran par séance', () => {
    expect([d(28, true), d(29, true), d(42, true), d(43, true), d(365, true), d(366, true)])
      .toEqual([null, [0.9, 'marche'], [0.9, 'marche'], [0.8, 'marche'], [0.8, 'marche'], [0.8, 'cran']]);
  });
  test('sans « Oui » : rien avant un an, 80 % après (la décision du 14/12, pour tous)', () => {
    expect([d(43, false), d(365, false), d(366, false), d(null, true)]).toEqual([null, null, [0.8, 'cran'], null]);
  });
  test('les parts que I15 accepte sont celles de la table, rien d’autre', () => {
    expect(M.partsDeReprise()).toEqual([0.8, 0.9]);
  });
});

describe('« Oui » après quatre semaines et plus : la dose, puis une marche par séance jusqu’à la charge d’avant', () => {
  test('DISCRIMINANT — 5 semaines : 90 kg, puis 100 kg sans rep de plus, puis la progression ordinaire ; la charge de travail reste 100 kg tout du long', () => {
    expect(lu(marches(35, [faite(), faite(), faite()]))).toEqual([
      ['reprise_longue', 90, 8, 100], ['reprise_courte', 100, 8, 100], ['progression', 102.5, 6, 100], ['progression', 102.5, 7, 102.5]]);
  });
  test('DISCRIMINANT — 8 semaines : 80, 90, puis 100 kg : trois séances, pas huit', () => {
    const l = marches(56, [faite(), faite(), faite()]);
    expect(lu(l)).toEqual([['reprise_longue', 80, 8, 100], ['reprise_longue', 90, 8, 100], ['reprise_courte', 100, 8, 100], ['progression', 102.5, 6, 100]]);
    expect(l[0].consigne.fondement.retrouve).toEqual({ depuis: 100, part: 0.8, remontee: 'marche', suivante: 90 });
    expect(l[1].consigne.fondement.retrouve).toEqual({ depuis: 100, part: 0.9, remontee: 'marche', suivante: 100, faite: 80, lue: midi('2026-12-01') });
    expect(l[2].consigne.fondement.retour).toEqual({ faite: 90, lue: midi('2026-12-04') });
    expect(l.map((r) => r.consigne.haut)).toEqual([null, null, null, l[3].consigne.haut]);
  });
  test('« Non » ou sans réponse : la règle d’avant, la charge de travail sans rep de plus', () => {
    expect(lu(marches(56, [faite()], { depuis: null }))).toEqual([['reprise_courte', 100, 8, 100], ['progression', 102.5, 6, 100]]);
  });
  test('jusqu’à 28 jours : aucune dose, même avec un « Oui »', () => {
    expect(marches(28, [])[0].consigne.fondement.retrouve).toBeUndefined();
    expect(marches(29, [])[0].consigne.ligne.charge).toBe(90);
  });
  test('« ça force » (2 reps ou moins notées) garde la marche une séance ; « 3 ou + » la fait monter', () => {
    const l = marches(56, [faite('reste_2'), faite('reste_3_plus'), faite()]);
    expect(lu(l)).toEqual([['reprise_longue', 80, 8, 100], ['reprise_longue', 80, 8, 100], ['reprise_longue', 90, 8, 100], ['reprise_courte', 100, 8, 100]]);
    expect(l[1].consigne.fondement.retrouve).toEqual({ depuis: 100, part: 0.8, remontee: 'marche', suivante: 90, faite: 80, lue: midi('2026-12-01'), reserve: 2 });
  });
  test('DISCRIMINANT — deux séances de suite où ça force : l’épisode se ferme, la charge tenue devient la charge de travail', () => {
    const l = marches(56, [faite('reste_1'), faite('reste_2'), faite()]);
    expect(lu(l).slice(0, 3)).toEqual([['reprise_longue', 80, 8, 100], ['reprise_longue', 80, 8, 100], ['progression', 82.5, 6, 80]]);
    expect(l[2].consigne.fondement.retrouve).toBeUndefined();
  });
  test('DISCRIMINANT — des reps sous la visée ferment l’épisode : la séance vote, la progression ordinaire reprend à sa charge', () => {
    const l = marches(56, [faite(), manquee, faite()]);
    expect(lu(l).slice(0, 2)).toEqual([['reprise_longue', 80, 8, 100], ['reprise_longue', 90, 8, 100]]);
    expect([l[2].consigne.etat, l[2].consigne.ligne.charge, l[2].consigne.palier]).toEqual(['progression', 90, 90]);
  });
  test('qui reprend tout de suite sa charge d’avant n’ouvre aucun épisode', () => {
    const l = marches(56, [() => trois(100, 8, null), faite()]);
    expect([l[1].consigne.etat, l[1].consigne.palier]).toEqual(['progression', 100]);
  });
  test('qui prend moins que la marche proposée remonte à la première marche au-dessus de ce qu’il a fait', () => {
    expect(marches(56, [() => trois(70, 8, null)])[1].consigne.ligne.charge).toBe(80);
    expect(marches(56, [() => trois(85, 8, null)])[1].consigne.ligne.charge).toBe(90);
  });
  test('DISCRIMINANT — le cran le plus proche, un cran au moins dessous : une machine à 42 kg repart à 32 puis 37 kg ; des haltères de 14 kg à 12 kg, pas à 10', () => {
    expect(lu(marches(56, [faite(), faite()], { kg: 42, plus: { equipement: 'machine' } })).map((x) => x[1])).toEqual([32, 37, 42]);
    expect(lu(marches(56, [faite()], { kg: 14, plus: { equipement: 'haltere' } })).map((x) => x[1])).toEqual([12, 14]);
  });
  test('un lest : la dose sur le corps et le lest (80 kg + 20 kg : 10 kg de lest à −10 %, le plus petit lest à −20 %), puis les marches', () => {
    const o = { kg: 20, plus: { equipement: 'lest', corps: 80 } };
    expect(marches(35, [], o)[0].consigne.ligne.charge).toBe(10);
    const l = marches(56, [faite(), faite()], o);
    expect(lu(l).map((x) => x[1])).toEqual([2.5, 10, 20]);
    expect(l[0].consigne.fondement.corps).toBe(80);
  });
  test('ni aide ni poids du corps ni élastique : aucune dose, la règle d’avant', () => {
    expect(marches(56, [], { kg: -30, plus: { equipement: 'machine' } })[0].consigne.fondement.retrouve).toBeUndefined();
  });
  test('le « Pourquoi » dit la marche et la charge d’avant, jamais un pourcentage, une durée ni l’absence', () => {
    const l = marches(56, [faite('reste_2'), faite(), faite()]);
    const dit = l.map((r, i) => esp(M.pourquoiConsigne(r.consigne, 'normal', midi(plusJours('2026-12-01', 3 * i))).etat));
    expect(dit[0]).toBe('Reprise après une pause : je pars plus léger, 80 kg × 8, sans rep de plus. Si ta première série est facile, la charge remonte dès cette séance, sinon à la suivante, jusqu’à ta charge d’avant, 100 kg. En général, la force revient vite.');
    expect(dit[1]).toBe('Reprise : il t’en restait 2 à 80 kg, je garde 80 kg × 8. Ta charge d’avant : 100 kg. En général, la force revient vite.');
    expect(dit[2]).toBe('Reprise : tes reps sont passées à 80 kg, la charge remonte, 90 kg × 8, sans rep de plus. Ta charge d’avant : 100 kg. En général, la force revient vite.');
    expect(dit[3]).toBe('Reprise : tes reps sont passées à 90 kg, tu reprends ta charge d’avant, 100 kg × 8, sans rep de plus. La progression repart à la séance suivante. En général, la force revient vite.');
    expect(dit.join(' ')).not.toMatch(/absen|coupure|semaine|mois|%|jours/i);
  });
});

describe('le plan : la réserve affichée ne descend pas sous 2, et les invariants tiennent', () => {
  const CAT = { x: { slug: 'x', nom: 'X', equipement: 'machine', charge: 'machine', mesure: 'charge_reps', prim: ['quadriceps'], sec: ['fessiers'], muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers'], muscles_stabilisateurs: [] } };
  const plan = (r, jour, prudence) => {
    let n = 0;
    const se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 's' + (++n) }), 'x', () => 's' + (++n), { series: 3 });
    const e = { seance: { id: 'S', debut: midi(jour), edition: false, exercices: se.exercices }, consignes: { x: r }, precedents: r.derniere ? { x: r.derniere } : {}, catalogue: CAT, paris: [], suites: {}, reglage: 'normal', objectif: 'muscle', debutant: false, prudence };
    const p = T.planDeSeance(e);
    return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  };
  test('DISCRIMINANT — en Hypertrophie (1 en réserve d’habitude), la reprise en douceur affiche 2 ; après elle, 1', () => {
    const o = { plus: { equipement: 'machine', zone: 'hypertrophie' } };
    const l = suivre(10, [reussie(), reussie()], o), pru = options(o).prudence;
    l.forEach((r, i) => {
      const v = plan(r, plusJours('2026-12-01', 3 * i), pru);
      expect([i, v.erreurs]).toEqual([i, []]);
      expect([i, v.x.reserveAffichee]).toEqual([i, 2]);
    });
    const sans = suivre(10, [reussie(), reussie()], Object.assign({ depuis: null }, o));
    const v = plan(sans[1], '2026-12-04', options(Object.assign({ depuis: null }, o)).prudence);
    expect(v.erreurs).toEqual([]);
    expect(v.x.reserveAffichee).toBe(1);
  });
  test('la reprise en marches : aucun invariant ne casse (I15 lit la table), la réserve affichée est 2 tant que la charge est sous celle d’avant', () => {
    const o = { reps: 10, plus: { equipement: 'machine', zone: 'hypertrophie' } };
    const l = marches(56, [faite(), faite(), faite()], o), pru = options(o).prudence;
    const vus = l.map((r, i) => plan(r, plusJours('2026-12-01', 3 * i), pru));
    expect(vus.map((v) => v.erreurs)).toEqual([[], [], [], []]);
    expect(vus.map((v) => v.x.reserveAffichee)).toEqual([2, 2, 1, 1]);
    // I280 : la séance d'avant (une marche de l'épisode) est plus récente que celle du fondement (la charge de travail) ; la reprise dit elle-même l'avoir lue, rien d'autre n'est dû.
    expect(l[1].derniere.seance.debut > l[1].consigne.fondement.date).toBe(true);
    expect(vus[1].x.nonLues || []).toEqual([]);
  });
  test('I15 — une part hors de la table, une dose qui ne part pas de la charge de travail ou qui ne descend pas : refusées', () => {
    const r = marches(56, [])[0], pru = options().prudence;
    const avec = (retrouve, charge) => plan(Object.assign({}, r, { consigne: Object.assign({}, r.consigne, { ligne: Object.assign({}, r.consigne.ligne, charge === undefined ? {} : { charge }),
      fondement: Object.assign({}, r.consigne.fondement, { retrouve: Object.assign({}, r.consigne.fondement.retrouve, retrouve) }) }) }), '2026-12-01', pru).erreurs.filter((e) => /I15/.test(e));
    expect(avec({})).toEqual([]);
    expect(avec({ part: 0.7 }).length).toBe(1);
    expect(avec({ depuis: 90 }).length).toBe(1);
    expect(avec({}, 100).length).toBe(1);
  });
});

describe('l’écran', () => {
  const DEPART = 'Aux exercices avec une charge, je pars plus léger qu’avant. ', NIVEAU = ' Ton niveau ne change pas.';
  // Second lot : après plus de douze semaines, la carte dit aussi « moins de séries » (la colonne `moinsDeSeries` de la table).
  const SERIES = 'Ta première séance compte aussi moins de séries. ';
  const MARCHES = 'Si ta première série est facile, la charge remonte dès la séance, sinon à la suivante. Chaque exercice dit jusqu’où.';
  const PHRASE = DEPART + SERIES + 'Elle remonte quand il te reste 2 reps ou plus sur ta dernière série, jusqu’à ce que ça ralentisse.' + NIVEAU;
  const PHRASE_MARCHES = DEPART + MARCHES + NIVEAU;
  const f = (nom) => APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
  // La carte de l'accueil, sa réponse et « Annuler », sur le vrai code de l'app ; `ecrits` : ce qui part par la file du profil.
  function accueil(o) {
    const noeud = document.createElement('div'), ecrits = [];
    const ctx = { poserLaLigneDImport() {}, Accueil: require('../../v2/js/accueil.js'), FilmAttendu: { anneeAttendue: () => null }, Profil, Moteur: M, Modele: window.THModele, Rendu, Reco: window.THReco, console, Equilibres: { carteDeLAccueil: () => o.equilibre || null }, Date,
      seance: o.seance || null, profil: o.profil, niveauSeancesCompletes: o.complet !== false, niveauProfilLu: true, accueilPret: () => true, placeEnMemoire: () => null, garderLaPlace() {}, niveauDeLAccueil: () => null, bilanDeLAccueil: () => null, faitEquilibre: o.fait || null, garde: { active: false },
      etatRoutines: { code: o.routinesLues === false ? 'attente' : 'ok' },
      // Ce que le coach dosera (`chargesADoser`, jouée plus bas sur le vrai code) : ici, la réponse seule.
      chargesADoser: () => (o.sansCharge === true ? { doses: 0, charges: 0 } : o.doses || { doses: 4, charges: 4 }),
      faits: { debutsDesSeances: () => o.debuts }, corpus: () => ({}), $: () => noeud, jourDuJour: () => M.jourCivil(new Date()),
      reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, figuresDuJour: () => null, questionsDuJour: () => [], programmeDeLInscriptionAProposer: () => null, programmeAProposer: () => null, questionDuDossier: () => null, pointAMontrerSurLAccueil: () => null, prioriteAProposer: () => null, prioritesEnAttente: () => [], suiteDeLaFigure: () => null, descentesAProposer: () => null, pointDeLaPriorite: () => null, pisteDuJour: () => o.piste || null, accueilDeLaPiste: (p) => p.accueil, equilibres: () => (o.equilibre ? {} : null), contexteDeLAccueil: () => ({}),
      afficherLesEquilibres() {}, afficherParcours() {}, pasMaintenantEquilibre() {}, texteErreur: String,
      poserProfil: async (champs) => { ctx.profil = Object.assign({}, ctx.profil, champs); ecrits.push(champs); } };
    ctx.repeindreLesEquilibres = () => ctx.rendreCoachDeLAccueil();
    vm.createContext(ctx);
    vm.runInContext(['suiviDesReponses', 'noterLaReponse', 'noterLesReponses', 'lectureDeLaReprise', 'repriseDuJour', 'accueilDeLaReprise', 'repondreALaReprise', 'cartesDeLAccueil', 'rendreCoachDeLAccueil'].map(f).join('\n'), ctx);
    ctx.rendreCoachDeLAccueil();
    return { noeud, ecrits, ctx };
  }
  const debuts = [new Date(Date.now() - 500 * 864e5).toISOString()];
  test('la carte : le titre, la phrase, deux gestes ; ni la durée ni l’existence de l’absence', () => {
    const { noeud } = accueil({ profil: { cartes_semaine: {} }, debuts });
    expect(noeud.querySelector('.avis-nom').textContent).toBe('On repart en douceur ?');
    expect(noeud.querySelector('.coach-fait').textContent).toBe(PHRASE);
    expect([...noeud.querySelectorAll('.eq-actions button')].map((b) => b.textContent)).toEqual(['Oui', 'Non, comme d’habitude']);
    expect(noeud.querySelector('.coach-accueil').textContent.replace(noeud.querySelector('.src-replie').textContent, '')).not.toMatch(/absen|coupure|pause|longtemps|\bans?\b|mois|%/i);
  });
  test('la suite dite est celle de la coupure : une marche par séance dès quatre semaines, un cran par séance après plus d’un an', () => {
    const il = (n) => [ilYA(n)];
    const dit = (n) => accueil({ profil: { cartes_semaine: {} }, debuts: il(n) }).noeud.querySelector('.coach-fait');
    expect(dit(27)).toBeNull();
    expect(dit(30).textContent).toBe(PHRASE_MARCHES);
    expect(dit(84).textContent).toBe(PHRASE_MARCHES);
    expect(dit(85).textContent).toBe(DEPART + SERIES + MARCHES + NIVEAU);
    expect(dit(300).textContent).toBe(DEPART + SERIES + MARCHES + NIVEAU);
    expect(dit(366).textContent).toBe(PHRASE);
    // Les mots viennent du moteur, la carte n'en écrit aucun.
    expect(APP).not.toMatch(/On repart en douceur \?'|Non, comme d’habitude/);
  });
  test('la reco du coach sous la phrase : « Conseillé pour toi : Oui », sa raison, et d’où ça vient (étude, coachs, convention)', () => {
    const { noeud } = accueil({ profil: { cartes_semaine: {} }, debuts });
    const note = noeud.querySelector('.coach-accueil .reco-note');
    expect(note.querySelector('.reco-t').textContent).toBe('Conseillé pour toi : Oui');
    expect(note.querySelector('.reco-raison').textContent).toBe(window.THReco.pour('reprise', {}, { remontee: 'cran' }).raison);
    expect([...note.querySelectorAll('.src-type')].map((n) => n.textContent)).toEqual(['Étude', 'Pratique de coachs', 'Convention']);
    // Elle est entre la phrase et les deux gestes ; la raison ne dit ni l'absence de la personne ni un pourcentage.
    expect(note.previousElementSibling.className).toBe('coach-fait');
    expect(note.nextElementSibling.className).toBe('eq-actions');
    expect(note.querySelector('.reco-raison').textContent).not.toMatch(/%|tu n’es pas|ton absence|ta pause/i);
  });
  test('la raison dit ce que « Oui » change pour CETTE coupure : partir plus léger (dès quatre semaines), ou remonter à chaque séance (plus d’un an, où les deux réponses partent plus léger)', () => {
    const il = (n) => [ilYA(n)];
    const raison = (n) => accueil({ profil: { cartes_semaine: {} }, debuts: il(n) }).noeud.querySelector('.reco-raison').textContent;
    expect(raison(40)).toBe('Après plusieurs semaines sans s’entraîner, la force mesurée baisse un peu, et les coachs lus repartent plus léger. La taille de la baisse est un repère, pas une règle prouvée.');
    expect(raison(400)).toBe('Les deux réponses partent plus léger. Avec « Oui », la charge remonte à chaque séance tant qu’il te reste de la marge, comme le fait un des coachs lus. Ce rythme est un repère, pas une règle prouvée.');
    // Ce que la raison de plus d'un an affirme est vrai dans le moteur : sans « Oui », la dose vaut quand même ; et la source des coachs dit bien une remontée à chaque séance.
    expect(M.doseDeReprise(400, false)).toEqual(M.doseDeReprise(400, true));
    expect(M.doseDeReprise(40, false)).toBeNull();
    expect(window.THReco.pour('reprise', {}, {}).sources.filter((x) => x.type === 'coachs')[0].texte).toMatch(/remonte ensuite par paliers, à chaque séance/);
    expect(window.THReco.pour('reprise', {}, {}).raison).toBe(raison(40));
  });
  test('seulement à qui a une charge à reprendre : au poids du corps seul, aucune carte (elle ne changerait rien)', () => {
    expect(accueil({ profil: { cartes_semaine: {} }, debuts, sansCharge: true }).noeud.hidden).toBe(true);
    // Les candidats, sur de vraies séries : une charge ou un lest comptent ; une aide, un élastique, le corps seul ou une chauffe, non.
    const Faits = require('../../v2/js/faits.js');
    const corpusDe = (charge_kg, exo, type) => ({ seances: [{ id: 's', debut: '2026-01-05T17:00:00.000Z', statut: 'terminee' }], catalogue: () => ({ x: exo }),
      seriesDe: () => [{ exercise_slug: 'x', charge_kg, reps: 8, type_serie: type || 'travail', validee_a: '2026-01-05T17:05:00.000Z' }] });
    const a = (kg, exo, type) => Faits.creer().exercicesACharge(corpusDe(kg, exo, type), ['x'], '2026-01-05').length === 1;
    expect(a(60, { equipement: 'barre', charge: 'externe' })).toBe(true);
    expect(a(10, { equipement: 'poids_du_corps', charge: 'ajoutee' })).toBe(true);
    expect(a(20, { equipement: 'machine', charge: 'assistance' })).toBe(false);
    expect(a(15, { equipement: 'elastique', charge: 'elastique' })).toBe(false);
    expect(a(null, { equipement: 'poids_du_corps', charge: 'corps' })).toBe(false);
    expect(a(60, { equipement: 'barre', charge: 'externe' }, 'echauffement')).toBe(false);
  });
  test('l’ordre des cartes de l’accueil : le fait qu’on vient de noter (une question de la reprise se pose dessous), puis la reprise, puis la piste du blocage, puis les équilibres', () => {
    const piste = { accueil: { tete: 'Où ça lâche d’habitude ?', fait: 'x', detail: [], autres: 0, carte: { cle: 'pistes', propositions: [] } } };
    const equilibre = { tete: 'Le coach te dit', fait: 'y', detail: [], autres: 0, carte: { cle: 'eq', propositions: [] } };
    const tete = (o) => { const n = accueil(Object.assign({ profil: { cartes_semaine: {} } }, o)).noeud; return (n.querySelector('.avis-nom') || n.querySelector('.coach-pose span')).textContent; };
    const recent = [new Date(Date.now() - 5 * 864e5).toISOString()];
    // Sous une note, seule une question de la reprise se pose (elle décide de la séance qui vient) ; la piste et les équilibres attendent.
    const sousLaNote = (o) => { const n = accueil(Object.assign({ profil: { cartes_semaine: {} }, fait: { texte: 'Noté.' } }, o)).noeud;
      return [n.firstElementChild.querySelector('span').textContent, (n.querySelector('.avis-nom') || { textContent: null }).textContent]; };
    expect(sousLaNote({ debuts, piste, equilibre })).toEqual(['Noté.', 'On repart en douceur ?']);
    expect(sousLaNote({ debuts: recent, piste, equilibre })).toEqual(['Noté.', null]);
    // « Où ça lâche ? » répondu : l'exercice à essayer vient tout de suite sous sa note (delta « Où ça lâche ? et sa suite »), la reprise passant toujours devant.
    const suite = { texte: 'Noté.', suite: 'piste' };
    expect(sousLaNote({ debuts: recent, piste, equilibre, fait: suite })).toEqual(['Noté.', 'Où ça lâche d’habitude ?']);
    expect(sousLaNote({ debuts, piste, equilibre, fait: suite })).toEqual(['Noté.', 'On repart en douceur ?']);
    expect(sousLaNote({ debuts: recent, equilibre, fait: suite })).toEqual(['Noté.', null]);
    expect(tete({ debuts, piste, equilibre })).toBe('On repart en douceur ?');
    expect(tete({ debuts: recent, piste, equilibre })).toBe('Où ça lâche d’habitude ?');
    expect(tete({ debuts: recent, equilibre })).toBe('Le coach te dit');
  });
  test('« Oui » et « Non » s’écrivent datés dans `cartes_semaine`, à côté des autres réponses ; « Annuler » les retire', async () => {
    const jour = M.jourCivil(new Date());
    for (const [i, r, dit] of [[0, 'oui', 'Noté : on repart en douceur.'], [1, 'non', 'Noté : on repart comme d’habitude.']]) {
      const { noeud, ecrits, ctx } = accueil({ profil: { cartes_semaine: { autre: { r: 'oui', le: '2025-01-01' } } }, debuts });
      noeud.querySelectorAll('.eq-actions button')[i].click();
      await Promise.resolve();
      // La réponse se range sous SA coupure (le dernier jour d'avant), à côté des autres cartes.
      const avant = M.jourCivil(debuts[0]);
      expect(ecrits).toEqual([{ cartes_semaine: { autre: { r: 'oui', le: '2025-01-01' }, reprises_douces: { [avant]: { r, le: jour } } } }]);
      expect(noeud.textContent).toContain(dit);
      noeud.querySelector('[data-annuler-equilibre]').click();
      await new Promise((ok) => setTimeout(ok, 0));
      expect(ctx.profil.cartes_semaine).toEqual({ autre: { r: 'oui', le: '2025-01-01' } });
      expect(noeud.querySelector('.avis-nom').textContent).toBe('On repart en douceur ?');
    }
  });
  test('jamais en séance, jamais sur une liste de séances incomplète, jamais sans coupure', () => {
    expect(accueil({ profil: {}, debuts, seance: { id: 'S' } }).noeud.hidden).toBe(true);
    expect(accueil({ profil: {}, debuts, complet: false }).noeud.hidden).toBe(true);
    expect(accueil({ profil: {}, debuts: [new Date(Date.now() - 5 * 864e5).toISOString()] }).noeud.hidden).toBe(true);
  });
  test('sans historique — sous « Ta charge habituelle ? », une ligne, les 28 premiers jours seulement', () => {
    expect(M.sansHistorique([], new Date())).toBe(true);
    expect(M.sansHistorique([ilYA(27), ilYA(3)], new Date())).toBe(true);
    expect(M.sansHistorique([ilYA(28), ilYA(3)], new Date())).toBe(false);
    const carte = (debutsCarte, cartes) => {
      const ctx = { habituelleTapee: null, Profil: window.THProfil, profil: { cartes_semaine: cartes || null }, Modele: window.THModele, Moteur: M, Date, faits: { debutsDesSeances: () => debutsCarte }, corpus: () => ({}), carteEnAttente: () => false,
        planDeLExercice: () => ({ slug: 'x', calage: { demandeHabituelle: true, saisieEnLigne: true, libelles: { question: 'Ta charge habituelle ?', pour: 'Pour 8 reps environ', passer: 'Je ne sais pas' } } }) };
      vm.createContext(ctx);
      vm.runInContext(f('habituelleDe'), ctx);
      return ctx.habituelleDe(0);
    };
    expect(carte([]).reprise).toBe('Tu reprends après une longue pause ? Prends nettement moins qu’avant : je m’ajuste à ce que tu fais.');
    expect(carte([ilYA(40)]).reprise).toBeNull();
    // 30/12/2026 — qui a répondu à « Tu t'entraînes en ce moment ? » ne la lit plus.
    expect(['oui', 'non'].map((r) => carte([], { en_ce_moment: { r, le: '2027-01-02' } }).reprise)).toEqual([null, null]);
    const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');
    expect(RENDU).toMatch(/if \(hab\.reprise\) b\.appendChild\(el\('div', 'consigne-dit habituelle-pour habituelle-reprise', hab\.reprise\)\);/);
  });
});

// 23/12/2026 — vu en lançant l'app sur un historique arrêté depuis cinq semaines : la carte ne se posait pas à l'ouverture. À l'entrée, les séances sont lues AVANT le
// profil ; l'accueil était repeint par `chargerProfil` avant que « le profil du serveur est lu » (`niveauProfilLu`, lu par `repriseDuJour`) soit vrai, et plus rien ne le
// redessinait ensuite. On joue `chargerProfil` lui-même : au moment où la carte du coach se repeint, le profil du serveur doit être lu.
describe('à l’ouverture de l’app : la carte du coach de l’accueil se repeint une fois le profil du serveur lu', () => {
  const extraire = (nom) => {
    const m = APP.match(new RegExp('\\n  (?:async )?function ' + nom + '\\([\\s\\S]*?\\n  }\\n'));
    if (!m) throw new Error('introuvable : ' + nom);
    return m[0];
  };
  // `chargerProfil` joué sur le vrai code ; `enAttente` : un geste du profil attend encore son envoi à l'ouverture, `envoi` dit ce que l'envoi en fait.
  const ouvrir = async (enAttente, envoi) => {
    const rien = () => {};
    const vus = [];
    const ctx = {
      Donnees: { monProfil: async () => ({ id: 'u1', intention: 'progresser' }) },
      profil: null, ecranCourant: 'liste', Date, console, Object, Promise,
      generation: 1, versionProfil: 0, ligneACreer: false, pseudoAInscrire: null, profilAEnvoyer: enAttente || false, niveauProfilLu: false,
      userId: () => 'u1', generationValide: () => vm.runInContext('generation', ctx) === 1, identifiantDuProfil: async () => 'u1', mesuresSuiventLeProfil: async () => {}, accordMesuresLu: false, vidanger: () => {}, sauverProfilLocal: async () => {},
      rendreProfilEcran: rien, rendreBandeauQuestionnaire: rien, rendreBandeauPhase: rien, rendreCarteCycles: rien, preparerLesFiches: rien, jeuSuitLeProfil: rien,
      parcoursSuitLeProfil: rien, Questionnaire: require('../../v2/js/questionnaire.js'), refermerLInscriptionFinie: () => {}, ouvrirQuestionnaireSiDu: rien, evaluerLeNiveau: rien, rendreProchaineSeance: rien, majAFaireDeProgramme: rien,
      rendreBoutonParler: rien,
      envoyerProfil: async () => { if (envoi) vm.runInContext(envoi, ctx); }
    };
    vm.createContext(ctx);
    ctx.rendreCoachDeLAccueil = () => { vus.push(vm.runInContext('niveauProfilLu', ctx)); };
    ['niveauSuitLeProfil', 'accueilSuitLeProfil', 'chargerProfil'].forEach((n) => vm.runInContext(extraire(n), ctx));
    await ctx.chargerProfil();
    return { vus, lu: vm.runInContext('niveauProfilLu', ctx) };
  };
  test('`chargerProfil` : quand `rendreCoachDeLAccueil` joue, `niveauProfilLu` est déjà vrai (`repriseDuJour` peut répondre)', async () => {
    expect((await ouvrir(false)).vus).toEqual([true]);
  });
  // Vu au banc `reprise-ecran.js` : « Oui » à la carte des charges, l'app rouverte aussitôt, et plus aucune carte de reprise de toute l'ouverture.
  test('DISCRIMINANT — une réponse attend encore son envoi à l’ouverture : une fois partie, le profil du serveur est lu et l’accueil se repeint', async () => {
    const parti = await ouvrir({ cartes_semaine: {} }, 'profilAEnvoyer = false; profil = { id: "u1", cartes_semaine: {} };');
    expect(parti).toEqual({ vus: [true], lu: true });
  });
  test('l’envoi n’est pas passé (le geste attend toujours) ou le compte a changé pendant l’envoi : rien n’est adopté, rien ne suit', async () => {
    expect(await ouvrir({ cartes_semaine: {} }, null)).toEqual({ vus: [], lu: false });
    expect(await ouvrir({ cartes_semaine: {} }, 'profilAEnvoyer = false; generation = 2;')).toEqual({ vus: [], lu: false });
  });
  test('et `repriseDuJour` attend bien ce fait (sinon le test du dessus ne garde rien)', () => {
    expect(extraire('lectureDeLaReprise')).toMatch(/&& niveauProfilLu\b/);
    expect(extraire('repriseDuJour')).toMatch(/!\(auDepart === true \|\| lectureDeLaReprise\(\)\)\) return null;/);
  });
});
