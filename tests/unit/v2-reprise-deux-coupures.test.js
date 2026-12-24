/** @jest-environment node */
//
// 24/12/2026 (relecture de nuit, REP-1 à REP-4 ; delta `2026-12-24-reprise-une-reponse-par-coupure.md`) — quatre défauts de la reprise que les tests d'UNE reprise ne voyaient pas :
//   REP-1. Un « Oui » suivi d'un retour plus de 28 jours après était oublié : la fenêtre se comptait depuis le « Oui », pas depuis le retour de la personne.
//   REP-2. La carte se proposait encore à qui avait déjà refait ses charges (elle lisait tout l'historique).
//   REP-3. Une seule réponse était gardée : répondre à une seconde coupure effaçait la première, dont la séance de reprise redevenait une séance ordinaire
//          (80 kg devenait « ta charge de travail », ou la part se prenait deux fois : 72,5 kg).
//   REP-4. Sur des séries à charges montantes le coach se tait, la carte promettait quand même.
// La règle : UNE RÉPONSE PAR COUPURE (`cartes_semaine.reprises_douces`), et la carte demande au coach ce qu'il dosera (`chargesADoser`).
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), vm = require('vm');
const Modele = require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const Faits = require('../../v2/js/faits.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const midi = (j) => new Date(j + 'T17:00:00Z').toISOString();
const plusJours = (j, n) => new Date(Date.parse(j + 'T17:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const groupe = (id, jour, series, slug) => ({ seance: { id, debut: midi(jour) },
  series: series.map((s, j) => ({ id: id + '-' + j, session_id: id, rang: j, charge_kg: s[0], reps: s[1], rpe: null, ressenti: null, type_serie: 'travail', validee_a: midi(jour), exercise_slug: slug || 'x' })) });
const trois = (kg, reps) => [[kg, reps], [kg, reps], [kg, reps]];
// Un exercice hebdomadaire à 100 kg × 8, dont la dernière séance tombe le jour `fin`.
const hebdo = (fin, slug) => [14, 7, 0].map((d, i) => groupe((slug || 'x') + '-a' + i, plusJours(fin, -d), trois(100, 8), slug));
const profil = (cartes) => ({ anciennete: '3_a_5_ans', objectif: 'muscle', intention: 'progresser', cartes_semaine: cartes || {} });
const OPTIONS = { mesure: 'charge_reps', reglage: 'normal', equipement: 'barre', intention: 'progresser', zone: 'mix', debutant: false, plancherDesChutes: true };
// La consigne d'un jour : la prudence vient du PROFIL (ses réponses) et des séances de la personne (`autres` : des séances sans cet exercice).
const resultat = (h, jour, p, autres) => {
  const debuts = h.map((g) => g.seance.debut).concat((autres || []).map(midi)).sort();
  const prudence = Profil.prudenceDuProfil(p, new Date(midi(jour)), debuts);
  return M.consigneDExercice(h, null, midi(jour), Object.assign({}, OPTIONS, { prudence, seancesSousConsigne: h.map((g) => g.seance.id) }));
};
const consigne = (h, jour, p, autres) => resultat(h, jour, p, autres).consigne;
const lu = (c) => [c.etat, c.ligne ? c.ligne.charge : null, c.ligne ? c.ligne.vise : null];
const AVANT = '2026-06-01';

describe('REP-1 — une réponse vaut pour sa coupure : la fenêtre se compte depuis le retour de la personne, pas depuis le « Oui »', () => {
  const OUI = plusJours(AVANT, 35);
  const p = profil({ reprises_douces: { [AVANT]: { r: 'oui', le: OUI } } });
  test('DISCRIMINANT — « Oui », puis retour 3, 28, 29 ou 40 jours après : la reprise est dosée à chaque fois (elle était oubliée dès le 29e jour)', () => {
    const vus = [3, 28, 29, 40].map((n) => lu(consigne(hebdo(AVANT), plusJours(OUI, n), p)));
    expect(vus).toEqual([['reprise_longue', 90, 8], ['reprise_longue', 80, 8], ['reprise_longue', 80, 8], ['reprise_longue', 80, 8]]);
  });
  test('la carte et le calcul lisent la même durée de vie : tant que le calcul dose, la carte n’est pas reposée', () => {
    [3, 29, 40].forEach((n) => {
      const jour = plusJours(OUI, n), coupure = M.coupureDuRetour(hebdo(AVANT).map((g) => g.seance.debut), midi(jour));
      expect([n, Profil.repriseAProposer(p, coupure)]).toEqual([n, false]);
    });
  });
  test('ce que la fenêtre écarte toujours : un exercice refait plus de 28 jours après le RETOUR de la personne n’est plus une reprise', () => {
    const retour = plusJours(OUI, 1), autres = [retour, plusJours(retour, 7), plusJours(retour, 14)];
    const vus = [20, 28, 29, 45].map((n) => lu(consigne(hebdo(AVANT), plusJours(retour, n), p, autres)));
    expect(vus).toEqual([['reprise_longue', 90, 8], ['reprise_longue', 90, 8], ['reprise_courte', 100, 8], ['reprise_courte', 100, 8]]);
  });
  test('la réponse rangée sous l’ancienne clé se lit pareil', () => {
    const vieux = profil({ reprise_douce: { r: 'oui', le: OUI } });
    expect([3, 29].map((n) => lu(consigne(hebdo(AVANT), plusJours(OUI, n), vieux)))).toEqual([['reprise_longue', 90, 8], ['reprise_longue', 80, 8]]);
  });
});

describe('REP-3 — deux coupures : la réponse à la seconde ne réécrit pas la reprise de la première', () => {
  // 100 kg × 8, sept semaines d'arrêt, « Oui », UNE séance de reprise à 80 kg, puis cinq semaines d'arrêt.
  const OUI1 = plusJours(AVANT, 49), R1 = plusJours(AVANT, 50), J2 = plusJours(R1, 36), VEILLE = plusJours(J2, -1);
  const premiere = { [AVANT]: { r: 'oui', le: OUI1 } };
  const c1 = consigne(hebdo(AVANT), R1, profil({ reprises_douces: premiere }));
  const h2 = hebdo(AVANT).concat([groupe('r1', R1, trois(c1.ligne.charge, c1.ligne.vise))]);
  const SECONDES = { 'aucune réponse': {}, '« Non, comme d’habitude »': { [R1]: { r: 'non', le: VEILLE } }, '« Oui »': { [R1]: { r: 'oui', le: VEILLE } } };
  test('le décor : la première reprise part bien à 80 kg', () => {
    expect(lu(c1)).toEqual(['reprise_longue', 80, 8]);
  });
  test.each(Object.keys(SECONDES))('DISCRIMINANT — au second retour, %s : 90 kg × 8, une seule baisse lue sur 100 kg, puis 100 kg', (nom) => {
    const p = profil({ reprises_douces: Object.assign({}, premiere, SECONDES[nom]) });
    const c = consigne(h2, J2, p);
    expect(lu(c)).toEqual(['reprise_longue', 90, 8]);
    expect(c.fondement.retrouve.depuis).toBe(100);
    // La suite : la marche suivante est la charge d'avant, jamais 80 kg « charge de travail », jamais une seconde part.
    const h3 = h2.concat([groupe('r2', J2, trois(c.ligne.charge, c.ligne.vise))]);
    expect(lu(consigne(h3, plusJours(J2, 3), p)).slice(1)).toEqual([100, 8]);
  });
  // Trouvé en rejouant des vies à deux « Oui » : le contrôle I280 sonnait 22 fois. Sous un second « Oui », la dose se lit sur la charge d'avant (100 kg, le 1er juin) et la séance
  // de reprise d'entre deux (80 kg) n'est lue pour rien : le coach le dit. Sans second « Oui », la reprise continue, cette séance est lue pour la marche : rien à dire.
  test('DISCRIMINANT — sous un second « Oui », le « Pourquoi » dit la séance de reprise qu’il ne lit pas ; sinon elle est lue pour la marche', () => {
    const vus = Object.keys(SECONDES).map((nom) => {
      const r = resultat(h2, J2, profil({ reprises_douces: Object.assign({}, premiere, SECONDES[nom]) }));
      return [nom, r.consigne.fondement.retrouve.lue || null, (r.nonLues || []).map((x) => x.jour + ' ' + x.cause), Modele.espacesNormaux(M.pourquoiNonLues(r.nonLues || null) || '')];
    });
    expect(vus).toEqual([
      ['aucune réponse', midi(R1), [], ''],
      ['« Non, comme d’habitude »', midi(R1), [], ''],
      ['« Oui »', null, [R1 + ' reprise'], 'Je laisse de côté ta séance du 21 juil. (reprise).']]);
  });
  test('la première réponse rangée sous l’ancienne clé, la seconde sous la nouvelle : les deux sont lues, la même charge', () => {
    Object.keys(SECONDES).forEach((nom) => {
      const p = profil({ reprise_douce: { r: 'oui', le: OUI1 }, reprises_douces: SECONDES[nom] });
      expect([nom].concat(lu(consigne(h2, J2, p)))).toEqual([nom, 'reprise_longue', 90, 8]);
    });
  });
  test('ce que la règle remplace : une seule réponse gardée donnait 80 kg dits « charge de travail », ou 72,5 kg', () => {
    // La forme d'avant le 24/12, écrasée par la seconde réponse : ce cas ne s'écrit plus (la carte range par coupure), il reste lisible tel qu'il était.
    expect(lu(consigne(h2, J2, profil({ reprise_douce: { r: 'non', le: VEILLE } })))).toEqual(['reprise_courte', 80, 8]);
    expect(lu(consigne(h2, J2, profil({ reprise_douce: { r: 'oui', le: VEILLE } })))).toEqual(['reprise_longue', 72.5, 8]);
  });
  test('deux reprises menées au bout : la seconde repart de la charge retrouvée par la première', () => {
    const p1 = profil({ reprises_douces: premiere });
    let h = h2, jour = R1;
    for (let i = 0; i < 2; i++) { jour = plusJours(jour, 3); const c = consigne(h, jour, p1); h = h.concat([groupe('m' + i, jour, trois(c.ligne.charge, c.ligne.vise))]); }
    expect(h.slice(-2).map((g) => g.series[0].charge_kg)).toEqual([90, 100]);
    const retour = plusJours(jour, 50), p2 = profil({ reprises_douces: Object.assign({}, premiere, { [jour]: { r: 'oui', le: retour } }) });
    expect(lu(consigne(h, retour, p2))).toEqual(['reprise_longue', 80, 8]);
  });
});

// Trouvé sur des vies tirées au hasard, à six coupures. Chaque « Oui » fait rejouer la consigne de sa séance de retour, sur un historique où les reprises d'avant sont DÉJÀ
// marquées. Ce rejeu ne lit que CE « Oui » : avec tous les « Oui » du profil, les reprises d'avant se relisaient une seconde fois sur des séances déjà neutres, leur
// première séance n'était plus retrouvée, et une reprise fermée par des reps manquées restait ouverte.
describe('trois reprises à la suite : chaque retour se rejoue avec SON « Oui », sur les reprises d’avant déjà lues', () => {
  const VIE = [['2026-01-05', 100, 7], ['2026-01-12', 100, 6], ['2026-01-19', 100, 7], ['2026-03-10', 80, 7, 'reste_2'], ['2026-04-15', 90, 7, 'reste_2'],
    ['2026-04-22', 90, 8, 'reste_0'], ['2026-05-28', 80, 8, 'reste_0'], ['2026-06-04', 80, 7, null]];
  const h = VIE.map((v, i) => ({ seance: { id: 'v' + i, debut: midi(v[0]) },
    series: [0, 1, 2].map((j) => ({ id: 'v' + i + '-' + j, session_id: 'v' + i, rang: j, charge_kg: v[1], reps: v[2], rpe: null, ressenti: v[3] || null, type_serie: 'travail', validee_a: midi(v[0]), exercise_slug: 'x' })) }));
  const p = profil({ reprises_douces: { '2026-01-19': { r: 'oui', le: '2026-03-09' }, '2026-03-10': { r: 'oui', le: '2026-04-15' }, '2026-04-22': { r: 'oui', le: '2026-05-28' } } });
  test('DISCRIMINANT — la troisième reprise finit à 80 kg × 7 (une rep sous la visée) : après un nouvel arrêt sans réponse, le coach repart de 80 kg × 7 (il rendait 90 kg × 8)', () => {
    expect(lu(consigne(h, '2026-07-19', p))).toEqual(['reprise_courte', 80, 7]);
  });
  test('et la séance d’avant restait bien une séance de la reprise : 80 kg × 8 demandés le 4 juin', () => {
    expect(lu(consigne(h.slice(0, 7), '2026-06-04', p))).toEqual(['reprise_longue', 80, 8]);
  });
});

// Trouvé en rejouant des vies entières (une vie de 135 séances, deux « Oui » : 17 minutes au lieu de 8). Chaque « Oui » fait rejouer la consigne de sa séance de retour ;
// la première écriture y relisait tous les « Oui » d'avant, et le calcul doublait à chaque « Oui » de l'année. Le temps ne se teste pas (il dépend de la machine) : on compte
// les lectures de « cette séance vote-t-elle ? », qui suivent le nombre de consignes calculées.
describe('le coût : une relecture par « Oui », jamais une relecture dans une relecture', () => {
  // Une vie : N coupures de 30 jours, « Oui » à chacune, une séance de reprise entre deux ; puis les lectures que coûte UNE consigne.
  const lectures = (n) => {
    const h = hebdo(AVANT), cartes = {};
    let jour = AVANT;
    for (let k = 0; k < n; k++) {
      const avant = h[h.length - 1].seance.debut.slice(0, 10);
      jour = plusJours(avant, 30);
      cartes[avant] = { r: 'oui', le: jour };
      const c = consigne(h, jour, profil({ reprises_douces: Object.assign({}, cartes) }));
      h.push(groupe('r' + k, jour, trois(c.ligne.charge, c.ligne.vise)));
    }
    const vrai = Modele.vote;
    let lues = 0;
    Modele.vote = function () { lues++; return vrai.apply(this, arguments); };
    try { return [lu(consigne(h, plusJours(jour, 3), profil({ reprises_douces: cartes }))), lues]; } finally { Modele.vote = vrai; }
  };
  test('DISCRIMINANT — huit « Oui » au lieu de quatre : le calcul ne fait pas plus de cinq fois le travail (il en faisait seize fois plus)', () => {
    const [c4, n4] = lectures(4), [c8, n8] = lectures(8);
    expect([c4, c8]).toEqual([['reprise_courte', 100, 8], ['reprise_courte', 100, 8]]);
    expect(n4).toBeGreaterThan(100);
    expect(n8 / n4).toBeLessThan(5);
  });
});

describe('le profil : une réponse par coupure, l’ancienne forme toujours lue, la liste courte', () => {
  const C1 = { avant: '2026-06-01', retour: null }, C2 = { avant: '2026-09-10', retour: null };
  test('`reponsesDeLaReprise` : toutes les réponses, de la plus ancienne à la plus récente ; l’ancienne forme sans sa coupure', () => {
    const p = profil({ reprise_douce: { r: 'non', le: '2026-03-02' }, reprises_douces: { '2026-09-10': { r: 'non', le: '2026-10-20' }, '2026-06-01': { r: 'oui', le: '2026-07-20' } } });
    expect(Profil.reponsesDeLaReprise(p)).toEqual([{ r: 'non', le: '2026-03-02', avant: null }, { r: 'oui', le: '2026-07-20', avant: '2026-06-01' }, { r: 'non', le: '2026-10-20', avant: '2026-09-10' }]);
  });
  test('une entrée illisible n’est pas une réponse : clé qui n’est pas un jour, réponse inconnue, date d’avant sa coupure', () => {
    const p = profil({ reprises_douces: { hier: { r: 'oui', le: '2026-07-20' }, '2026-06-01': { r: 'peut-être', le: '2026-07-20' }, '2026-06-02': { r: 'oui', le: '2026-05-01' }, '2026-06-03': null } });
    expect(Profil.reponsesDeLaReprise(p)).toEqual([]);
    expect(Profil.reponsesDeLaReprise({ cartes_semaine: { reprises_douces: 'oui' } })).toEqual([]);
  });
  test('la question se repose à chaque coupure, jamais deux fois pour la même', () => {
    const p = profil({ reprises_douces: { '2026-06-01': { r: 'oui', le: '2026-07-20' } } });
    expect([Profil.repriseAProposer(p, C1), Profil.repriseAProposer(p, C2), Profil.repriseAProposer(p, null)]).toEqual([false, true, false]);
    expect(Profil.reponsePourLaCoupure(p, C1)).toEqual({ r: 'oui', le: '2026-07-20', avant: '2026-06-01' });
    // L'ancienne forme répond à la coupure qu'elle suit, pas à une coupure commencée après elle.
    const vieux = profil({ reprise_douce: { r: 'non', le: '2026-07-20' } });
    expect([Profil.repriseAProposer(vieux, C1), Profil.repriseAProposer(vieux, C2)]).toEqual([false, true]);
    expect(Profil.repriseAProposer(Object.assign(profil({}), { intention: 'carnet' }), C1)).toBe(M.coachSeTait('carnet') ? false : true);
  });
  test('DISCRIMINANT — répondre range la réponse sous SA coupure : celle d’avant reste, l’ancienne clé n’est jamais réécrite', () => {
    const p = profil({ reprise_douce: { r: 'oui', le: '2026-03-02' }, reprises_douces: { '2026-06-01': { r: 'oui', le: '2026-07-20' } } });
    expect(Profil.reprisesAvecLaReponse(p, C2, 'non', '2026-10-20')).toEqual({ '2026-06-01': { r: 'oui', le: '2026-07-20' }, '2026-09-10': { r: 'non', le: '2026-10-20' } });
    // Changer d'avis sur la même coupure : une seule entrée, la dernière.
    expect(Profil.reprisesAvecLaReponse(p, C1, 'non', '2026-07-22')).toEqual({ '2026-06-01': { r: 'non', le: '2026-07-22' } });
  });
  test('la liste reste courte : une réponse de plus d’un an ne change plus aucun calcul, elle n’est plus lue ni réécrite', () => {
    const p = profil({ reprises_douces: { '2025-01-10': { r: 'oui', le: '2025-03-01' }, '2026-06-01': { r: 'oui', le: '2026-07-20' } } });
    expect(Profil.reponsesDeLaReprise(p, new Date(midi('2026-10-20'))).map((x) => x.avant)).toEqual(['2026-06-01']);
    expect(Object.keys(Profil.reprisesAvecLaReponse(p, C2, 'oui', '2026-10-20'))).toEqual(['2026-06-01', '2026-09-10']);
    // La borne est celle du moteur (au-delà d'un an sans l'exercice, la dose vaut pour tous, avec ou sans « Oui »).
    const limite = plusJours('2026-07-20', M.SEUIL_EXERCICE_RETROUVE);
    expect([limite, plusJours(limite, 1)].map((j) => Profil.reponsesDeLaReprise(p, new Date(midi(j))).length)).toEqual([1, 0]);
    expect(Profil.aDitOuiALaReprise(p, new Date(midi(limite)))).toBe(true);
    expect(Profil.aDitOuiALaReprise(p, new Date(midi(plusJours(limite, 1))))).toBe(false);
  });
  test('la prudence : un « Oui » par arrêt, le « Non » d’une coupure n’en pose aucun, et deux réponses au même arrêt n’en font qu’une (la plus récente)', () => {
    const debuts = ['2026-05-25', '2026-06-01', '2026-07-21', '2026-09-10'].map(midi), jour = new Date(midi('2026-10-21'));
    const douces = (cartes) => Profil.prudenceDuProfil(profil(cartes), jour, debuts).douces;
    expect(douces({ reprises_douces: { '2026-06-01': { r: 'oui', le: '2026-07-20' }, '2026-09-10': { r: 'oui', le: '2026-10-20' } } })).toEqual([
      { depuis: '2026-07-20', arret: { avant: '2026-06-01', retour: '2026-07-21' } }, { depuis: '2026-10-20', arret: { avant: '2026-09-10', retour: null } }]);
    expect(douces({ reprises_douces: { '2026-06-01': { r: 'oui', le: '2026-07-20' }, '2026-09-10': { r: 'non', le: '2026-10-20' } } })).toEqual([
      { depuis: '2026-07-20', arret: { avant: '2026-06-01', retour: '2026-07-21' } }]);
    // L'ancienne clé dit « Oui », la nouvelle dit « Non » pour le même arrêt, plus tard : c'est « Non ».
    expect(douces({ reprise_douce: { r: 'oui', le: '2026-07-18' }, reprises_douces: { '2026-06-01': { r: 'non', le: '2026-07-20' } } })).toBeUndefined();
  });
});

describe('deux appareils répondent chacun de leur côté : la colonne se fusionne par coupure', () => {
  // Ce que chaque appareil enverrait : `cartes_semaine` entière, fusionnée par clé avec la ligne de la base (`Profil.fusionnerParCle`, `_avant` : sa ligne d'avant le geste).
  const envoyer = (base, avant, ici) => Profil.fusionnerParCle({ cartes_semaine: ici }, { cartes_semaine: base }, { _avant: { cartes_semaine: avant } }).cartes_semaine;
  const A = { '2026-06-01': { r: 'oui', le: '2026-07-20' } };
  test('DISCRIMINANT — chacun répond à une coupure que l’autre n’a pas vue : les deux réponses restent', () => {
    const tel1 = { autre: { r: 'oui', le: '2026-01-01' } };
    const base = Object.assign({}, tel1, { reprises_douces: A });                                       // le téléphone 2 a déjà envoyé sa réponse à la première coupure
    const ici = Object.assign({}, tel1, { reprises_douces: Profil.reprisesAvecLaReponse(profil(tel1), { avant: '2026-09-10' }, 'non', '2026-10-20') });
    expect(envoyer(base, tel1, ici).reprises_douces).toEqual({ '2026-06-01': { r: 'oui', le: '2026-07-20' }, '2026-09-10': { r: 'non', le: '2026-10-20' } });
  });
  test('les deux répondent à la MÊME coupure : une seule réponse, entière, celle du dernier envoi (jamais le « Oui » de l’un avec la date de l’autre)', () => {
    const ici = { reprises_douces: { '2026-06-01': { r: 'non', le: '2026-07-22' } } };
    expect(envoyer({ reprises_douces: A }, {}, ici).reprises_douces).toEqual({ '2026-06-01': { r: 'non', le: '2026-07-22' } });
  });
  test('une réponse retirée par « Annuler » sur un appareil ne retire pas celle de l’autre', () => {
    const avant = { reprises_douces: { '2026-09-10': { r: 'oui', le: '2026-10-20' } } };
    expect(envoyer({ reprises_douces: Object.assign({}, A, avant.reprises_douces) }, avant, { reprises_douces: {} }).reprises_douces).toEqual(A);
  });
});

describe('REP-2 et REP-4 — la carte ne promet que ce que le calcul fera (`chargesADoser`, sur le vrai code de l’app)', () => {
  const f = (nom) => APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
  // « Il y a n jours », en jours civils (voir `v2-reprise-en-douceur.test.js`).
  const ilYA = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return M.jourCivil(d.toISOString()); };
  const CAT = { x: { slug: 'x', equipement: 'barre', charge: 'externe', mesure: 'charge_reps' }, y: { slug: 'y', equipement: 'barre', charge: 'externe', mesure: 'charge_reps' },
    corps: { slug: 'corps', equipement: 'poids_du_corps', charge: 'corps', mesure: 'reps' } };
  // L'app, réduite à ce que lit `chargesADoser` : les vrais Profil, Moteur et faits ; la consigne hors séance est le vrai calcul du moteur avec la prudence qu'on lui passe.
  function app(groupes, routine, cartes) {
    const seances = [], series = [], parSeance = {};
    groupes.forEach((g) => { if (!parSeance[g.seance.id]) { parSeance[g.seance.id] = []; seances.push({ id: g.seance.id, debut: g.seance.debut, statut: 'terminee' }); }
      g.series.forEach((s) => { parSeance[g.seance.id].push(s); series.push(s); }); });
    const corpus = { seances, series, catalogue: () => CAT, seriesDe: (id) => parSeance[id] || [] };
    const histoire = (slug) => groupes.filter((g) => g.series[0].exercise_slug === slug).sort((a, b) => (a.seance.debut < b.seance.debut ? -1 : 1));
    const ctx = { Profil, Moteur: M, faits: Faits.creer(), Date, profil: profil(cartes), local: { seances, series }, routines: [{ id: 'r', exercices: routine.map((slug) => ({ exercise_slug: slug })) }],
      Routines: { enService: (r) => r }, corpus: () => corpus, jourDuJour: () => M.jourCivil(new Date()), reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, dosesMemo: null, appels: 0,
      consigneDeLExercice: (slug, plus) => { ctx.appels++; const h = histoire(slug);
        return M.consigneDExercice(h, null, new Date().toISOString(), Object.assign({}, OPTIONS, plus, { seancesSousConsigne: h.map((g) => g.seance.id) })); } };
    vm.createContext(ctx);
    vm.runInContext(f('chargesADoser'), ctx);
    ctx.coupure = M.coupureDuRetour(ctx.faits.debutsDesSeances(corpus), new Date());
    return ctx;
  }
  const stable = (slug, fin) => [14, 7, 0].map((d, i) => groupe('s' + i + '-' + fin, plusJours(fin, -d), trois(100, 8), slug));
  test('le cas ordinaire : cinq semaines d’arrêt, deux exercices à charge au programme : le coach dosera les deux', () => {
    const fin = ilYA(35), a = app(stable('x', fin).concat(stable('y', fin)), ['x', 'y', 'corps']);
    expect(a.chargesADoser(a.coupure)).toEqual({ doses: 2, charges: 2 });
    expect(M.invitationDeReprise(a.coupure, a.chargesADoser(a.coupure)).fait).toMatch(/^Aux exercices avec une charge, je pars plus léger qu’avant\. /);
  });
  test('DISCRIMINANT (REP-2) — elle est revenue et a déjà refait ses charges : plus rien à doser, plus de carte', () => {
    const fin = ilYA(45), retour = ilYA(5);
    const refait = (slug) => stable(slug, fin).concat([groupe('n-' + slug + retour, retour, trois(100, 8), slug)]);
    const a = app(refait('x').concat(refait('y')), ['x', 'y']);
    expect(a.coupure).not.toBeNull();
    expect(a.chargesADoser(a.coupure)).toEqual({ doses: 0, charges: 2 });
    // Une seule des deux refaite : la carte reste, et ne promet que pour l'autre.
    const b = app(refait('x').concat(stable('y', fin)), ['x', 'y']);
    expect(b.chargesADoser(b.coupure)).toEqual({ doses: 1, charges: 2 });
    const fait = M.invitationDeReprise(b.coupure, b.chargesADoser(b.coupure)).fait;
    expect(fait).toMatch(/^Je pars plus léger qu’avant sur un exercice\. /);
    expect(fait).not.toMatch(/Aux exercices avec une charge|première séance/);
  });
  test('DISCRIMINANT (REP-4) — des séries à charges montantes : le coach n’y a pas de charge de travail à doser, la carte ne promet rien', () => {
    const fin = ilYA(100);
    const montantes = [28, 21, 14, 7, 0].map((d, i) => groupe('p' + i, plusJours(fin, -d), [[80, 12], [90, 10], [100, 8], [110, 6]], 'x'));
    const a = app(montantes, ['x']);
    expect(a.chargesADoser(a.coupure)).toEqual({ doses: 0, charges: 1 });
    // Avec un exercice que le coach sait doser à côté : la phrase dit le nombre, sans « moins de séries » pour tous.
    const b = app(montantes.concat(stable('y', fin)), ['x', 'y']);
    expect(b.chargesADoser(b.coupure)).toEqual({ doses: 1, charges: 2 });
    // La suite de la phrase (comment la charge remonte) est celle de la carte entière : elle se lit, elle ne se recopie pas ici.
    expect(M.invitationDeReprise(b.coupure, { doses: 3, charges: 5 }).fait.indexOf('Je pars plus léger qu’avant sur 3 exercices. ' + M.MOTS_DE_LA_REPRISE.marche)).toBe(0);
  });
  test('sans programme : les candidats sont les exercices pratiqués à l’arrêt, pas ceux laissés de côté depuis des mois', () => {
    const fin = ilYA(40), a = app(stable('x', fin).concat(stable('y', plusJours(fin, -200))), []);
    expect(a.faits.exercicesACharge(a.corpus(), [], a.coupure.avant)).toEqual(['x']);
    expect(a.chargesADoser(a.coupure)).toEqual({ doses: 1, charges: 1 });
  });
  test('après plus d’un an : la carte reste (le « Oui » y change la remontée), même sans rien demander de plus au départ', () => {
    const a = app(stable('x', ilYA(400)), ['x']);
    expect(a.coupure.remontee).toBe('cran');
    expect(a.chargesADoser(a.coupure)).toEqual({ doses: 1, charges: 1 });
  });
  test('le « Oui » supposé ne s’écrit nulle part, et le calcul n’est pas refait tant que rien ne change', () => {
    const fin = ilYA(35), a = app(stable('x', fin), ['x']);
    a.chargesADoser(a.coupure);
    const appels = a.appels;
    a.chargesADoser(a.coupure);
    expect(a.appels).toBe(appels);
    expect(a.profil.cartes_semaine).toEqual({});
    // Une réponse à une coupure d'avant ne se perd pas dans le « Oui » supposé.
    const b = app(stable('x', fin), ['x'], { reprises_douces: { '2026-01-05': { r: 'non', le: '2026-02-20' } } });
    expect(b.chargesADoser(b.coupure)).toEqual({ doses: 1, charges: 1 });
    expect(b.profil.cartes_semaine).toEqual({ reprises_douces: { '2026-01-05': { r: 'non', le: '2026-02-20' } } });
  });
  test('`Moteur.repriseSurOui` : le retour à la dose pas encore fait, ou la reprise au cran ; ni une consigne ordinaire, ni un silence, ni une marche déjà faite', () => {
    expect(M.repriseSurOui({ etat: 'reprise_longue', fondement: { retrouve: { depuis: 100, part: 0.9 } } })).toBe(true);
    expect(M.repriseSurOui({ etat: 'progression', fondement: { repriseDouce: true } })).toBe(true);
    expect(M.repriseSurOui({ etat: 'reprise_longue', fondement: { retrouve: { depuis: 100, part: 0.9, faite: 80 } } })).toBe(false);
    expect(M.repriseSurOui({ etat: 'reprise_courte', fondement: {} })).toBe(false);
    expect(M.repriseSurOui({ etat: 'silence', raison: 'premiere_fois' })).toBe(false);
    expect(M.repriseSurOui(null)).toBe(false);
  });
});
