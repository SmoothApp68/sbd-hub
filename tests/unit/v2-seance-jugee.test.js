/** @jest-environment node */
//
// 23/12/2026 — UNE SÉANCE SE JUGE SUR CE QUI A ÉTÉ DEMANDÉ (specs/deltas/2026-12-23-seance-jugee-sur-la-demande.md).
// Peu de reps manquantes : la même charge, puis un cran de moins si ça se répète. Beaucoup (`zone.loin` : 2 en Lourd, 3 en Mix et en Hypertrophie, 4 en Séries longues) : la charge baisse dès la séance suivante. Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 7, 17)).toISOString();
const groupes = (seances) => seances.map((ss, i) => ({
  seance: { id: 'H' + i, debut: jour(i) },
  series: ss.map((t, j) => {
    const [cr, res] = t.split(':'); const [c, r] = cr.split('x');
    return { id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: +c, reps: +r, rpe: null, ressenti: res ? 'reste_' + res : null, validee_a: new Date(Date.parse(jour(i)) + j * 18e4).toISOString() };
  })
}));
const calcul = (seances, extra) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser',
  edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: seances.map((_, i) => 'H' + i) }, extra || {}));
const consigne = (seances, extra) => calcul(seances, extra).consigne;
const fois = (t, n) => Array(n).fill(t);

describe('combien de reps manquent : la charge baisse tout de suite, ou la même charge d’abord', () => {
  const bon = fois('80x9:1', 3);
  test('⚠️ DISCRIMINANT — 3 reps sous la zone ou plus (6 pour 9 à 12) : la charge baisse dès la séance suivante', () => {
    const c = consigne([bon, bon, fois('80x6:0', 3)]);
    expect(c.fondement.recul).toMatchObject({ cause: 'hors_zone', depuis: 80, seances: 1 });
    expect(c.ligne.charge).toBeLessThan(80);
    expect(c.fondement.recul.vers).toBe(c.ligne.charge);
  });
  test('⚠️ DISCRIMINANT — 1 ou 2 reps manquantes (8 pour 9 à 12) : une fois, la même charge ; deux fois sans rep gagnée, elle baisse', () => {
    const une = consigne([bon, bon, fois('80x8:0', 3)]);
    expect(une.ligne.charge).toBe(80);
    expect(une.fondement.recul).toBeFalsy();
    const deux = consigne([bon, bon, fois('80x8:0', 3), fois('80x8:0', 3)]);
    expect(deux.fondement.recul).toMatchObject({ cause: 'hors_zone', depuis: 80, seances: 2 });
    expect(deux.ligne.charge).toBeLessThan(80);
  });
  test('⚠️ une rep gagnée d’une séance à l’autre (7 puis 8) : la charge reste, elle rentre dans la zone', () => {
    expect(consigne([bon, bon, fois('80x7:0', 3), fois('80x8:0', 3)]).ligne.charge).toBe(80);
  });
  test('la meilleure série fait foi : 10, 6, 6 n’est pas « ratée de loin »', () => {
    expect((consigne([bon, bon, ['80x10:0', '80x6:0', '80x6:0']]).fondement || {}).recul).toBeFalsy();
  });
  test('⚠️ DISCRIMINANT — « loin » suit la zone : 2 reps en Lourd, 3 en Mix, 4 en Séries longues ; une de moins garde la charge', () => {
    const cas = (avant, faites) => consigne([fois('80x' + avant + ':1', 3), fois('80x' + avant + ':1', 3), fois('80x' + faites + ':0', 3)]).fondement.recul;
    expect(cas(4, 2)).toBeFalsy();
    expect(cas(4, 1)).toMatchObject({ seances: 1 });
    expect(cas(7, 4)).toBeFalsy();
    expect(cas(7, 3)).toMatchObject({ seances: 1 });
    expect(cas(11, 7)).toBeFalsy();
    expect(cas(11, 6)).toMatchObject({ seances: 1 });
    expect(cas(15, 10)).toBeFalsy();
    expect(cas(15, 9)).toMatchObject({ seances: 1 });
  });
  test('⚠️ dans la zone, jamais de recul immédiat : 12 demandées, 9 faites en 9 à 12, la charge est la bonne', () => {
    expect(consigne([fois('80x11:1', 3), fois('80x11:1', 3), fois('80x9:0', 3)]).fondement.recul).toBeFalsy();
  });
  test('une série arrêtée avec plus de réserve que la visée n’a pas manqué ses reps', () => {
    expect((consigne([bon, bon, fois('80x7:3_plus', 3)]).fondement || {}).recul).toBeFalsy();
  });
  test('la phrase dit les reps, sans reproche', () => {
    const t = JSON.stringify(calcul([bon, bon, fois('80x6:0', 3)]).libelles);
    expect(t.replace(/\s/g, ' ')).toMatch(/80 kg × 6/);
    expect(t).not.toMatch(/échec|raté|nul/i);
  });
  test('une séance que le coach ne suivait pas n’est jamais jugée', () => {
    expect((consigne([bon, bon, fois('80x6:0', 3)], { seancesSousConsigne: ['H0', 'H1'] }).fondement || {}).recul).toBeFalsy();
  });
  test('la vie n’est pas coincée : dix séances à la charge et aux reps proposées, on n’y reste pas sous la zone', () => {
    // La personne fait toujours 2 reps de moins que le bas de la zone à 80, et tient la zone à 72,5 et moins.
    const vie = [bon, bon]; const suite = [];
    for (let i = 0; i < 8; i++) {
      const k = consigne(vie), kg = k.ligne.charge; suite.push(kg);
      vie.push(fois(kg + 'x' + (kg > 75 ? 7 : 10) + ':' + (kg > 75 ? 0 : 1), 3));
    }
    expect(suite.filter((k) => k > 75).length).toBeLessThanOrEqual(3);
  });
});

describe('la recherche de charge et la règle des 3 reps ne se croisent jamais', () => {
  const o = { debutant: true, anciennete: 'moins_1_an', equipement: 'machine', objectif: 'forme', pas: 5 };
  test('⚠️ une consigne de recherche (rouverte) ne porte aucun recul ; une consigne qui recule n’ouvre aucune recherche', () => {
    const cas = [];
    [['40x10:1', '40x10:1'], ['40x16', '40x16'], ['40x5:0', '40x5:0'], ['40x0', '40x5:0'], ['40x7:0', '40x7:0']].forEach((a) => {
      [['40x10:1', '40x10:1'], ['40x5:0', '40x5:0'], ['50x6:0', '50x5:0'], ['50x0', '40x8:0'], ['60x12:3_plus', '60x12']].forEach((b) => {
        [['40x5:0', '40x5:0'], ['50x5:0', '50x4:0'], ['50x12:3_plus', '50x12']].forEach((c) => cas.push([a, b, c]));
      });
    });
    let rouvertes = 0, reculs = 0;
    cas.forEach((v) => {
      const k = consigne(v, o), f = k.fondement || {};
      if (f.rouvert) { rouvertes++; expect(k.etat).toBe('silence'); expect(f.recul).toBeFalsy(); }
      if (f.recul) { reculs++; expect(k.etat).not.toBe('silence'); expect(f.rouvert).toBeFalsy(); }
    });
    expect(rouvertes).toBeGreaterThan(0);
    expect(reculs).toBeGreaterThan(0);
  });
  test('⚠️ la recherche rouverte n’oublie pas une charge ratée il y a peu : jamais cette charge, ni plus lourd', () => {
    const v = [['40x10:1', '40x10:1'], ['50x4:0', '40x9:0'], ['40x16:3_plus', '40x15:3_plus']];
    const f = consigne(v, o).fondement || {};
    if (f.rouvert) {
      expect(f.rouvert.echec).toBe(50);
      const r = M.calagePremiereFois({ debutant: true, equipement: 'machine', reps: 10, series: [], depart: f.rouvert });
      expect(r.suivante.charge).toBeLessThan(50);
    } else expect(consigne(v, o).ligne.charge).toBeLessThan(50);
  });
});

describe('MOT1-1 — une vieille charge de machine n’est pas « le cran au-dessus »', () => {
  test('45 kg tenus, 80 kg faits il y a longtemps : le cran d’après reste voisin', () => {
    const c = consigne([['80x10:1', '80x10:1'], fois('45x12:2', 3), fois('45x12:2', 3), fois('45x12:2', 3)], { equipement: 'machine' });
    const proposee = Math.max(c.ligne.charge, c.haut ? c.haut.charge : 0);
    expect(proposee).toBeLessThan(65);
  });
});

describe('ce qui n’est pas une charge manquée', () => {
  test('⚠️ un gros cran (haltères légers) validé à son plancher : sous le bas de la zone exprès, la charge reste', () => {
    const o = { equipement: 'haltere', isolation: true };
    const v = [fois('8x15:1', 3), fois('8x15:1', 3)];
    const k = consigne(v, o), haut = k.haut || k.ligne;
    v.push(fois(haut.charge + 'x' + haut.vise + ':1', 3));
    const c = consigne(v, o);
    expect((c.fondement || {}).recul).toBeFalsy();
    expect(c.ligne.charge).toBeGreaterThanOrEqual(8);
  });
  test('⚠️ débutant en Force : 60 kg × 3 puis × 4 (une rep gagnée), pas de recul de 3 reps ; loin (× 1), la charge baisse tout de suite', () => {
    const o = { debutant: true, anciennete: 'moins_1_an', objectif: 'force', zone: 'lourd', prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }) };
    const bon = fois('57.5x5:2', 3);
    expect(consigne([bon, bon, fois('60x4:0', 3)], o).ligne.charge).toBe(60);
    const loin = consigne([bon, bon, fois('60x1:0', 3)], o);
    expect(loin.fondement.recul).toMatchObject({ depuis: 60, seances: 1 });
    expect(loin.ligne.charge).toBeLessThan(60);
  });
  test('C2 — le jour lourd se juge sur le lourd : deux séances légères ratées entre deux jours lourds ne le font pas baisser', () => {
    const lourd = fois('100x5:1', 3), volume = fois('70x9:1', 3);
    const c = consigne([lourd, volume, lourd, volume], { zonePlan: 'lourd' });
    expect(c.zone).toBe('lourd');
    expect(c.ligne.charge).toBeGreaterThanOrEqual(100);
  });
});

describe('« Prendre X kg » tient jusqu’au bout de l’exercice', () => {
  let n = 0; const id = () => 'p' + (++n);
  const CAT = { dc: { equipement: 'barre', muscles_primaires: ['pectoraux'], mouvement: 'couche' } };
  test('⚠️ la charge prise vaut pour toutes les séries qui restent, même après une série réussie, et les paris la portent', () => {
    const hist = [fois('80x10:1', 4), fois('80x10:1', 4)];
    const cons = calcul(hist); cons.seriesRoutine = 4;
    let se = Object.assign({}, S.creer({ id: 'S', userId: 'u', idSerie: id, debut: jour(2) }), { debut: jour(2) });
    se = S.ajouterExercice(se, 'dc', id, { series: 4 });
    const e = () => ({ seance: { id: 'S', debut: jour(2), edition: false, exercices: se.exercices, gestes: se.gestes || [], routine_id: null }, consignes: { dc: cons }, suites: {}, catalogue: CAT, precedents: {}, reculs: {},
      paris: [], reglage: 'normal', objectif: 'muscle', debutant: false, plus65: false, phase: 'maintien', anciennete: '1_3_ans', intention: 'progresser' });
    const lire = () => { const en = e(), p = T.planDeSeance(en); expect((T.verifierPlan(p, en) || {}).erreurs).toEqual([]); return p.exercices[0]; };
    const valider = (j, kg, r, res) => { se = S.modifierSerie(se, 0, j, { charge_kg: kg, reps: r }); if (res) se = S.definirEffort(se, 0, j, { ressenti: res }); se = S.valider(se, 0, j, new Date(Date.parse(jour(2)) + (j + 1) * 24e4)); };
    const kg0 = lire().lignes[0].charge;
    const serie = se.exercices[0].series[0].id;
    valider(0, kg0, 4, 'reste_0');
    const x = lire(), b = x.rate && x.rate.boutons.filter((q) => q.cle === 'prendre')[0];
    expect(b).toBeTruthy();
    const pris = x.rate.charge.kg;
    expect(pris).toBeLessThan(kg0);
    se = S.noterGeste(se, { geste: 'rate_prise', slug: 'dc', rang: 0, serie, bouton: 'prendre', kg: pris });
    const kgDe = (l) => (l.prerempli && l.prerempli.charge_kg !== undefined && l.prerempli.charge_kg !== null ? l.prerempli.charge_kg : l.charge);
    [1, 2, 3].forEach((j) => {
      const xj = lire();
      for (let q = j; q < 4; q++) expect(kgDe(xj.lignes[q])).toBe(pris);
      if (xj.paris[j]) expect(xj.paris[j].fondement.charge).toBe(pris);
      valider(j, pris, 10);
    });
  });
});

// ── La recherche de charge à l'écran ─────────────────────────────────────────────────────────────────────────────────────────────────
describe('la question d’effort et la charge de départ (revue des écrans, F14 à F16)', () => {
  let n = 0; const id = () => 'q' + (++n);
  const CAT = { sq: { equipement: 'barre', muscles_primaires: ['quadriceps'], mouvement: 'squat' } };
  const seance = () => S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'sq', id, { series: 3, reps_visees: 5 });
  const entrees = (se, h) => ({ seance: { id: 'S', debut: jour(0), edition: false, exercices: se.exercices, gestes: se.gestes },
    consignes: { sq: { consigne: { etat: 'silence', raison: 'premiere_fois', fondement: {} }, pas: 2.5 } }, catalogue: CAT, habituelles: h || {}, debutant: false, reglage: 'normal', objectif: 'force' });
  const plan = (se, h) => { const e = entrees(se, h), p = T.planDeSeance(e); expect((T.verifierPlan(p, e) || {}).erreurs).toEqual([]); return p.exercices[0]; };
  const pose = (se, j, v) => { const c = JSON.parse(JSON.stringify(se)); Object.assign(c.exercices[0].series[j], v); return c; };
  const faite = (se, j, kg, reps, ressenti) => pose(se, j, { charge_kg: kg, reps, ressenti: ressenti || null, validee: true, validee_a: jour(0) });

  test('⚠️ F14 — la réponse donnée, la rangée garde ses six boutons (`fine`)', () => {
    const avant = plan(faite(seance(), 0, 60, 5)).calage;
    expect(avant.question).toBe(0); expect(avant.fine).toBe(true);
    const apres = plan(faite(seance(), 0, 60, 5, 'reste_6_9')).calage;
    expect(apres.question).toBeNull(); expect(apres.fine).toBe(true);
  });
  test('⚠️ F15 — 100 kg × 4 et « 3-5 » en réserve : le saut suit l’estimation (112,5), jamais +25 %', () => {
    const r = M.calagePremiereFois({ equipement: 'barre', reps: 5, series: [{ charge: 100, reps: 4, ressenti: 'reste_3_5' }] });
    expect(r.suivante.charge).toBe(112.5);
  });
  ['tapée', 'déclarée'].forEach((mode) => {
    test('⚠️ F16 — charge ' + mode + ' (100 kg) : une chauffe validée ne l’efface pas, et la chauffe monte vers elle', () => {
      const h = mode === 'déclarée' ? { sq: 100 } : {};
      let se = seance(); if (mode === 'tapée') se = pose(se, 0, { charge_kg: 100 });
      const x0 = plan(se, h);
      expect(x0.surDemande.lignes.length).toBeGreaterThan(0);
      se = S.insererChauffes(se, 0, [[null, 10], [null, 5]], id);
      const x1 = plan(faite(se, 0, 20, 10), h);
      const chauffe = x1.lignes[1], travail = x1.lignes[2];
      expect(chauffe.calage).toBeFalsy();
      const x2 = plan(faite(faite(se, 0, 20, 10), 1, 60, 5), h), t2 = x2.lignes[2];
      if (mode === 'déclarée') { expect(t2.prerempli.charge_kg).toBe(97.5); }
      else expect(t2.calage).toBeFalsy();                       // la case porte déjà la charge tapée : rien d'autre ne s'y propose
      expect(travail.type).not.toBe('echauffement');
    });
  });
  test('« Je ne sais pas » : la montée cran par cran reste', () => {
    let se = S.insererChauffes(seance(), 0, [[null, 5], [null, 5]], id);
    expect(plan(se, { sq: 0 }).lignes[0].prerempli.charge_kg).toBe(20);
    expect(plan(faite(se, 0, 20, 5), { sq: 0 }).lignes[1].prerempli.charge_kg).toBe(22.5);
  });
  test('⚠️ une chauffe ajoutée après une série de travail : la question reste sur la série de travail', () => {
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'sq', id, { series: 3, reps_visees: 5 });
    se = faite(se, 0, 60, 5);
    se.exercices[0].series.splice(1, 0, Object.assign({}, se.exercices[0].series[1], { id: 'ch', type_serie: 'echauffement', reps_visees: 3 }));
    se = faite(se, 1, 40, 3);
    expect(plan(se).calage.question).toBe(0);
  });
});

// ── La relecture à froid du 23/12/2026 : un test par défaut trouvé ──────────────────────────────────────────────────────────────────
describe('relecture à froid — ce qui n’avait pas tenu', () => {
  const FORCE = { debutant: true, anciennete: 'moins_1_an', objectif: 'force', prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }) };
  const avecGestes = (seances, poses, extra) => {
    const g = groupes(seances); g.forEach((x, i) => { x.seance.gestes = poses[i] ? [{ geste: 'calage_question', slug: 'x' }] : []; });
    return M.consigneDExercice(g, {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'machine', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'forme', debutant: true,
      anciennete: 'moins_1_an', prudence: M.prudenceDeMontee({ debutant: true, objectif: 'forme' }), seancesSousConsigne: g.map((x) => x.seance.id) }, extra || {})).consigne;
  };
  test('⚠️ la zone ne fait pas la navette : deux séances ratées, un seul recul, la zone reste, et la charge ne redescend plus une fois tenue', () => {
    const bon = fois('20x10:1', 3), rate = fois('20x6:0', 3), o = { equipement: 'haltere' };
    const vie = [bon, bon, rate, rate], c = consigne(vie, o);
    expect(c.zone).toBe('hypertrophie');
    expect(c.fondement.recul).toMatchObject({ depuis: 20, seances: 1 });   // 20 kg tenus, puis 3 reps sous la zone : une séance suffit, gros cran ou pas
    vie.push(fois(c.ligne.charge + 'x' + c.ligne.vise + ':1', 3));
    const d = consigne(vie, o);
    expect(d.zone).toBe('hypertrophie');
    expect(d.ligne.charge).toBe(c.ligne.charge);
  });
  test('⚠️ une séance faite exprès dans une zone plus basse n’est pas relevée au bas de l’ancienne', () => {
    const lourd = fois('100x4:2', 3), v = [fois('80x10:1', 3), lourd, lourd, lourd, lourd];
    expect(consigne(v, { seancesSousConsigne: ['H3', 'H4'] }).zone).toBe('lourd');
  });
  test('⚠️ jamais 0 kg sur une machine, ni une barre plus légère que la barre', () => {
    const v = [fois('5x10:1', 3), fois('5x10:1', 3), fois('5x5:0', 3), fois('5x5:0', 3)];
    expect(consigne(v, { equipement: 'machine' }).ligne.charge).toBe(5);
    expect(M.chargeVoisine([], jour(3), 5, 'machine', -1)).toBeNull();
    expect(M.chargeVoisine([], jour(3), 20, 'barre', -1)).toBeNull();
    expect(M.chargeVoisine([], jour(3), 2.5, 'lest', -1)).toBe(0);
  });
  test('⚠️ débutant en Force : 4 faites quand l’écran demandait 4 (sans marge la fois d’avant) n’est pas un raté', () => {
    const v = [['65x5:2', '65x5:1', '65x5:1'], ['67.5x4:1', '67.5x4:1', '67.5x4:0'], ['67.5x4:2', '67.5x4:1', '67.5x4:0'], ['67.5x4:2', '67.5x4:1', '67.5x4:1']];
    // 27/12/2026 — l'écran ne demande plus 4 qu'au débutant de 65 ans et plus (la garde « à fond » reste) ; avant 65 ans il redemande 5, et 4 deux fois est un vrai recul (17/12).
    const c = consigne(v, Object.assign({}, FORCE, { plus65: true }));
    expect(c.fondement.recul).toBeFalsy();
    expect(c.ligne.charge).toBe(67.5);
    expect(consigne(v.slice(0, 2), FORCE).ligne).toMatchObject({ charge: 67.5, vise: 5 });
    expect(consigne(v, FORCE).fondement.recul).toMatchObject({ depuis: 67.5, vers: 65, cause: 'deux_rates' });
  });
  test('⚠️ « 3 ou + » sur une charge connue : le saut suit l’estimation, jamais 0 rep (100 kg × 5)', () => {
    const r = M.calagePremiereFois({ prudence: FORCE.prudence, debutant: true, equipement: 'barre', reps: 5, series: [], depart: { verdict: 'trop_legere', charge: 100, reps: 5, reserve: 3, fine: 3, tenue: 100, echec: null, zone: 'lourd', vise: 4 } });
    expect(r.suivante.charge).toBeGreaterThan(100);
    expect(r.suivante.charge).toBeLessThanOrEqual(115);
  });
  test('⚠️ deux questions sans réponse : la recherche ne se rouvre pas après une séance ordinaire ; des reps au-dessus de la zone la rouvrent', () => {
    const p = [true, true, false];
    expect(avecGestes([fois('5x10', 3), fois('5x10', 3), fois('5x11', 3)], p).etat).not.toBe('silence');
    expect(avecGestes([fois('5x10', 3), fois('5x10', 3), fois('5x18', 3)], p).fondement.rouvert).toBeTruthy();
    expect(avecGestes([fois('5x10', 3), fois('5x10', 3), fois('5x11:1', 3)], [true, false, false]).fondement.rouvert || null).toBeNull();
  });
  test('⚠️ une séance de recherche toute à 0 rep borne la suivante', () => {
    const c = consigne([fois('57.5x5:3_plus', 3), ['72.5x0', '70x0', '67.5x0'], fois('57.5x5:3_plus', 3)], FORCE), r = (c.fondement || {}).rouvert;
    expect(r).toBeTruthy();
    expect(r.echec).toBe(67.5);
    expect(M.calagePremiereFois({ prudence: FORCE.prudence, debutant: true, equipement: 'barre', reps: 5, series: [], depart: r }).suivante.charge).toBeLessThan(67.5);
  });
  test('⚠️ deux séances sous la zone se comptent comme une seule : la meilleure série et la réserve notée', () => {
    const bon = fois('80x10:1', 3), recul = (s) => (consigne([bon, bon, s, s]).fondement || {}).recul;
    expect(recul(['80x9:0', '80x8:0', '80x7:0'])).toBeFalsy();
    expect(recul(fois('80x8:3_plus', 3))).toBeFalsy();
    expect(recul(fois('80x8:0', 3))).toMatchObject({ seances: 2 });
  });
});

describe('relecture à froid — « Prendre X kg »', () => {
  let n = 0; const id = () => 'r' + (++n);
  const CAT = { dc: { equipement: 'barre', muscles_primaires: ['pectoraux'], mouvement: 'couche' } };
  const depart = (sansSerie) => {
    const cons = calcul([fois('80x10:1', 4), fois('80x10:1', 4)]); cons.seriesRoutine = 4;
    const a = { se: S.ajouterExercice(Object.assign({}, S.creer({ id: 'S', userId: 'u', idSerie: id }), { debut: jour(2) }), 'dc', id, { series: 4 }) };
    a.lire = (erreurs) => {
      const e = { seance: { id: 'S', debut: jour(2), edition: false, exercices: a.se.exercices, gestes: a.se.gestes || [], routine_id: null }, consignes: { dc: cons }, suites: {}, catalogue: CAT, precedents: {}, reculs: {}, paris: [],
        reglage: 'normal', objectif: 'muscle', debutant: false, plus65: false, phase: 'maintien', anciennete: '1_3_ans', intention: 'progresser' };
      const p = T.planDeSeance(e), err = (T.verifierPlan(p, e) || {}).erreurs; a.x = p.exercices[0]; if (erreurs) return err; expect(err).toEqual([]); return a.x.lignes.map((l) => l.charge);
    };
    a.valider = (j, kg, r, res) => { a.se = S.modifierSerie(a.se, 0, j, { charge_kg: kg, reps: r }); a.se = S.modifierSerie(a.se, 0, j, { ressenti: res }); a.se = S.valider(a.se, 0, j, new Date(Date.parse(jour(2)) + (j + 1) * 24e4)); };
    const serie = a.se.exercices[0].series[0].id;
    a.valider(0, 80, 4, 'reste_0'); a.lire(); a.pris = a.x.rate.charge.kg;
    a.se = S.noterGeste(a.se, Object.assign({ geste: 'rate_prise', slug: 'dc', rang: 0, bouton: 'prendre', kg: a.pris }, sansSerie ? {} : { serie }));
    return a;
  };
  test('⚠️ une série faite plus lourde ensuite : les lignes gardent la charge acceptée, sans élan qui la contredit', () => {
    const a = depart(); a.valider(1, 80, 10, 'reste_1');
    expect(a.lire().slice(2)).toEqual([a.pris, a.pris]);
  });
  test('⚠️ la série ratée supprimée : le geste tombe avec elle', () => {
    const a = depart(); a.se = S.retirerSerie(a.se, 0, 0);
    expect(a.lire()).toEqual([80, 80, 80]);
  });
  test('⚠️ un vieux geste sans série, une chauffe insérée au-dessus : la série faite garde sa ligne', () => {
    const a = depart(true); a.se = S.insererChauffes(a.se, 0, [[40, 8]], id);
    expect(a.lire().slice(1)).toEqual([80, a.pris, a.pris, a.pris]);
  });
  test('⚠️ une ligne abaissée sous une série d’après garde, pour le zéro d’avant, sa charge d’alors', () => {
    const a = depart(); a.se = Object.assign({}, a.se, { gestes: [] });
    a.valider(0, 80, 0, 'reste_0'); a.lire();
    expect(a.x.rate.cas).toBe('Z1');
    a.se = S.noterGeste(a.se, { geste: 'rate_ignoree', slug: 'dc', rang: 0, cas: 'Z1', boutons: ['prendre'] });
    a.valider(1, 80, 4, 'reste_0');
    a.se = S.noterGeste(a.se, { geste: 'rate_prise', slug: 'dc', rang: 1, bouton: 'prendre', kg: 50, serie: a.se.exercices[0].series[1].id });
    const e = a.lire(true);
    expect(e.filter((m) => /^I237/.test(m))).toEqual([]);   // le zéro de la première série se relit Z1, comme au moment du geste
  });
  test('la barre vide : rien de plus léger n’existe (I143, I205), la salle déclarée et le lest à part', () => {
    expect([M.rienDePlusLeger(20, 'barre'), M.rienDePlusLeger(22.5, 'barre'), M.rienDePlusLeger(10, 'halteres', { materiel: 'halteres', charges: [10, 14] }), M.rienDePlusLeger(2.5, 'lest')]).toEqual([true, false, true, false]);
    const c = calcul([fois('22.5x2:0', 3), fois('22.5x2:0', 3)], { zone: 'lourd' });
    expect(c.consigne.ligne === null || c.consigne.ligne.charge >= 20).toBe(true);
  });
  test('⚠️ I143 — la barre vide sous une estimation plus légère passe, 22,5 kg est refusé', () => {
    const plan = (kg) => ({ exercices: [{ slug: 'dc', consigne: { etat: 'nouvelle_zone', zone: 'hypertrophie', ligne: { charge: kg, vise: 9 }, fondement: { report: { origine: 'estimee', reserve: 1, depuis: { palier: 22.5, niveau: 2 } } } } }] });
    const i143 = (kg) => { const e = []; T.verifierReportDeZone(plan(kg), e, { catalogue: CAT }); return e.filter((m) => /^I143/.test(m)).length; };
    expect([i143(20), i143(22.5)]).toEqual([0, 1]);
  });
  test('I321 — un recul qui ne redescend pas est refusé', () => {
    const err = []; T.verifierChargeQuiRedescend({ exercices: [{ slug: 'x', consigne: { ligne: { charge: 80, vise: 9 }, fondement: { recul: { depuis: 80, vers: 80 } } } }] }, err);
    expect(err.length).toBe(1);
  });
});

describe('vies rejouées — ce que « Simuler des mois de séances » a trouvé', () => {
  const FORCE5 = { debutant: true, anciennete: 'moins_1_an', objectif: 'force', prudence: M.prudenceDeMontee({ debutant: true, objectif: 'force' }) };
  test('⚠️ une demande montée au-dessus de la zone (6 en 3-5) et manquée deux fois : la charge ne baisse pas', () => {
    const rate = ['35x6:0', '35x5:0', '35x3:0'];
    const h = [fois('35x5:1', 3), ['35x5:1', '35x5:1', '37.5x2:0'], ['35x5:1', '35x5:1', '35x5:1'], ['35x6:1', '35x6:1', '35x6:1'], rate, rate];
    expect(consigne(h.slice(0, 4), FORCE5).ligne.vise).toBeGreaterThan(5);   // la zone est étirée : la demande dépasse 5
    const c = consigne(h, FORCE5);
    expect(c.fondement.recul).toBeFalsy();
    expect(c.ligne.charge).toBe(35);
  });
  test('⚠️ très loin deux fois de suite (47,5 × 1, 0, 0) : la charge descend là où 5 reps sont faisables, pas d’un cran', () => {
    const c = consigne([fois('40x5:1', 3), ['47.5x2:0', '47.5x1:0', '47.5x1:0'], ['47.5x1:0', '47.5x1:0', '47.5x1:0']], FORCE5);
    expect(c.fondement.recul.cause).toBe('hors_zone');
    expect(c.ligne.charge).toBeLessThan(45);
  });
  test('⚠️ une charge déjà trouvée ne se remet pas en recherche sur une seule note « 3 ou + »', () => {
    const trouvee = fois('60x4:1', 3);
    expect((consigne([trouvee, trouvee, fois('60x4:3_plus', 3)], FORCE5).fondement || {}).rouvert).toBeFalsy();
  });
  test('⚠️ une décharge n’est jamais lue comme une charge trop légère', () => {
    const h = [fois('55x5', 3), fois('55x5', 3), fois('47.5x5:3_plus', 2)];
    const p = { debut: jour(2).slice(0, 10), fin: jour(2).slice(0, 10) };
    const lue = (extra) => ((calcul(h, Object.assign({}, FORCE5, extra)).consigne.fondement || {}).rouvert || {}).charge;
    expect(lue({})).toBe(47.5);   // sans la marque de la décharge, elle se lirait
    expect(lue({ periodesAllegees: [p] })).not.toBe(47.5);
  });
  test('⚠️ en séance, un cran intenable ne se propose pas (2,5 → 5 kg après 19 reps), un cran tenable oui', () => {
    const suite = (P, cran, reps, res) => M.reactionPour({ etat: 'progression', n: 3, zone: 'series_longues', palier: P, ligne: { charge: P, vise: 13 }, haut: null, fondement: {} },
      [{ charge_kg: P, reps, ressenti: res }], { cran, haut: null });
    const lire = (x) => JSON.stringify(x);
    expect(lire(suite(2.5, 5, 19, 'reste_3_plus'))).not.toMatch(/"propose"/);
    expect(lire(suite(50, 52.5, 19, 'reste_3_plus'))).toMatch(/"propose"/);
  });
  test('⚠️ un lest se juge sur la charge réelle : 5 → 10 kg à 80 kg de corps est tenable, le même écart sur un haltère non', () => {
    const suite = (corps) => JSON.stringify(M.reactionPour({ etat: 'progression', n: 3, zone: 'hypertrophie', palier: 5, ligne: { charge: 5, vise: 9 }, haut: null, fondement: {} },
      [{ charge_kg: 5, reps: 16, ressenti: 'reste_3_plus' }], { cran: 10, haut: null, corps }));
    expect(suite(80)).toMatch(/"propose"/);
    expect(suite(0)).not.toMatch(/"propose"/);
  });
});

describe('le report de zone et la plus petite charge', () => {
  const report = (auPlusLeger, niveau = 4) => M.reportDeZone({ seances: [{ debut: jour(0), palier: 125, niveau, reserve: null }], avant: jour(1), zoneAvant: 'lourd', zone: 'mix', reglage: 'normal',
    cran: (c, sens) => ({ '125-1': 120, '1201': 125 })[c + '' + sens] ?? null, auPlusLeger });
  test('⚠️ crans inconnus : la plus légère charge NOTÉE (120) n’est pas « la plus légère du matériel », aucune charge n’est dite (I143)', () => {
    expect(report(undefined).charge).toBeNull();
    expect(report(() => false).charge).toBeNull();
  });
  test('le matériel n’a rien de plus léger, le bas de la zone reste faisable : la plus légère', () => expect(report((c) => c === 120, 5).charge).toBe(120));
  test('⚠️ graine 1051 — la plus légère reste trop lourde pour le bas de la zone : pas de report', () => expect(report((c) => c === 120)).toBeNull());
});

describe('les verdicts gardés (`memoJugements`) — la vitesse ne change aucun verdict', () => {
  const Palier = require('../../v2/js/palier.js');
  // Des séances sans palier (trois charges différentes) : chacune demande la consigne d'avant.
  const vie = Array.from({ length: 14 }, (_, i) => (i % 3 === 1 ? ['60x9:1', '62.5x8:1', '65x6:0'] : i % 5 === 4 ? ['70x3:0', '60x12:1'] : fois((60 + 2.5 * (i % 4)) + 'x' + (8 + (i % 3)) + ':1', 3)));
  const contrat = (seances) => groupes(seances);
  const OPT = { reglage: 'normal', equipement: 'barre' };
  const neuf = () => { let m; jest.isolateModules(() => { ['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js')); m = require('../../v2/js/moteur.js'); }); return m; };
  const lire = (Mx, seances) => JSON.stringify(Mx.contratDe(contrat(seances), {}, 'charge_reps', OPT));
  test('⚠️ une histoire qui s’allonge, une séance du jour qui change : le même contrat qu’un calcul neuf', () => {
    expect(Palier).toBeTruthy();
    for (let k = 1; k <= vie.length; k++) {
      expect(lire(M, vie.slice(0, k))).toBe(lire(neuf(), vie.slice(0, k)));
      const change = vie.slice(0, k - 1).concat([['60x9:1', '55x12:1', '50x15:1']]);
      expect(lire(M, change)).toBe(lire(neuf(), change));
    }
  });
  test('⚠️ DISCRIMINANT — une séance ANCIENNE corrigée fait rejuger la suite', () => {
    lire(M, vie);
    const corrigee = vie.map((x, i) => (i < 4 ? fois('100x4:1', 3) : x));
    expect(lire(M, corrigee)).toBe(lire(neuf(), corrigee));
    expect(lire(M, corrigee)).not.toBe(lire(M, vie));
  });
});

// 24/12/2026 (specs/deltas/2026-12-24-une-charge-qui-n-avance-pas.md) — LE GAIN SE MESURE CONTRE LA MEILLEURE SÉANCE À CETTE CHARGE.
describe('une charge qui n’avance pas : la meilleure séance fait foi, jamais la dernière', () => {
  const bon = fois('80x9:1', 3), recul = (seances, extra) => (consigne(seances, extra).fondement || {}).recul || null;
  test('⚠️ DISCRIMINANT — 8, 7, 8 reps sous 9-12 : la dernière égale la meilleure sans la dépasser, la charge baisse', () => {
    expect(recul([bon, bon, fois('80x8:0', 3), fois('80x7:0', 3), fois('80x8:0', 3)])).toMatchObject({ cause: 'hors_zone', depuis: 80 });
  });
  test('7, puis 8 : la meilleure depuis la sortie de la zone est dépassée, la charge reste (les 9 d’avant ne comptent pas)', () => {
    expect(recul([bon, bon, fois('80x7:0', 3), fois('80x8:0', 3)])).toBeNull();
  });
  // 24 → 28 kg (deux haltères) : un gros cran, il s'installe sous sa zone tant qu'il avance.
  const H = { equipement: 'haltere', pas: 4 }, haut = ['24x12:1', '24x12:1'];
  test('⚠️ DISCRIMINANT — un gros cran qui fait 8, 7, 7 sans tenir ce qui est demandé : trois séances, il redescend', () => {
    const r = recul([haut, haut, ['28x8:0', '28x7:0'], ['28x7:0', '28x6:0'], ['28x7:0', '28x6:0']], H);
    expect(r).toMatchObject({ cause: 'hors_zone', depuis: 28, seances: 3 });
    expect(r.vers).toBeLessThan(28);
    expect(recul([haut, haut, ['28x8:0', '28x7:0'], ['28x7:0', '28x6:0']], H)).toBeNull();   // la deuxième séance : il garde sa chance
  });
  test('un gros cran qui avance d’une rep par séance (7, 8, 8 et 8) garde sa charge', () => {
    expect(recul([haut, haut, ['28x7:0', '28x6:0'], ['28x7:0', '28x7:0'], ['28x8:0', '28x7:0']], H)).toBeNull();
  });
  test('⚠️ DISCRIMINANT — les reps faites plus lourd ne comptent pas : une charge toute neuve garde sa chance (contradicteur)', () => {
    expect(recul([['90x10:1'], ['90x8:0'], ['90x7:0'], ['82.5x8:0']].map((s) => fois(s[0], 3)))).toBeNull();
    expect(recul([haut, haut, ['32x8:0', '32x8:0'], ['32x7:0', '32x7:0'], ['28x7:0', '28x7:0']], H)).toBeNull();
    expect(recul([haut, haut, ['32x8:0', '32x8:0'], ['28x7:0', '28x6:0'], ['28x7:0', '28x6:0']], H)).toBeNull();   // deux séances à 28, pas trois
  });
  test('⚠️ DISCRIMINANT — qui vient de tenir les reps demandées ne redescend pas : le coach en demande une de plus', () => {
    const s = [haut, haut, ['28x8:0', '28x7:0'], ['28x7:0', '28x6:0']], demande = consigne(s, H).ligne;
    expect(demande.charge).toBe(28);
    const suite = (reserve) => consigne(s.concat([Array(2).fill('28x' + demande.vise + reserve)]), H);
    const c = suite('');
    expect((c.fondement || {}).recul || null).toBeNull();
    expect(c.ligne).toMatchObject({ charge: 28, vise: demande.vise + 1 });
    // … sauf à sa limite (0 en réserve) : la même demande reviendrait sans fin.
    expect(suite(':0').fondement.recul).toMatchObject({ cause: 'hors_zone', depuis: 28, seances: 3 });
  });
});
