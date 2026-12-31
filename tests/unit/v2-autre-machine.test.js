/** @jest-environment node */
// 31/12/2026 (maquette validée par Aurélien, delta `2026-12-31-autre-machine.md`) — AUTRE SALLE, AUTRES MACHINES : une séance marquée est NEUTRE pour la charge, les
// records et les paris de la machine d'habitude ; elle compte toujours dans le volume.
process.env.TZ = 'Europe/Paris';
global.self = global;
const Mo = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/poids.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
require('../../v2/js/salles.js');
const A = require('../../v2/js/autre-machine.js');
const Priorite = require('../../v2/js/priorite.js');

const CAT = {
  rowing: { slug: 'rowing', nom: 'Rowing', equipement: 'machine', mesure: 'charge_reps' },
  tirage: { slug: 'tirage', nom: 'Tirage', equipement: 'poulie', mesure: 'charge_reps' },
  smith: { slug: 'smith', nom: 'Squat guidé', equipement: 'machine_smith', mesure: 'charge_reps' },
  couche: { slug: 'couche', nom: 'Couché', equipement: 'barre', mesure: 'charge_reps' },
  curl: { slug: 'curl', nom: 'Curl', equipement: 'haltere', mesure: 'charge_reps' },
  pompes: { slug: 'pompes', nom: 'Pompes', equipement: 'poids_du_corps', mesure: 'reps' },
  perso: { slug: 'perso', nom: 'Mon truc', equipement: null, mesure: 'charge_reps', proprietaire: 'u1' }
};
const JOUR = 86400000, DEPART = Date.parse('2026-10-05T17:00:00Z');
const quand = (i) => new Date(DEPART + i * 4 * JOUR).toISOString();
const groupe = (i, series, ailleurs) => ({ seance: { id: 's' + i, debut: quand(i), routine_id: 'r' },
  series: series.map(([kg, reps], j) => ({ id: 's' + i + '-' + j, session_id: 's' + i, exercise_slug: 'rowing', charge_kg: kg, reps, type_serie: 'travail', ressenti: null, validee_a: quand(i), rang: j + 1, autre_machine: !!ailleurs })) });
const trois = (kg, reps) => [[kg, reps], [kg, reps], [kg, reps]];
const consigne = (l, n) => M.consigneDExercice(l, {}, quand(n), { slug: 'rowing', mesure: 'charge_reps', reglage: 'normal', equipement: 'machine', objectif: 'muscle', debutant: false,
  zonePlan: 'hypertrophie', zonesDeRoutine: { r: 'hypertrophie' }, seancesSousConsigne: l.map((g) => g.seance.id) });
const seance = (slugs, plus) => Object.assign({ id: 'jour', debut: quand(40), exercices: slugs.map((slug, i) => ({ exercise_slug: slug, occurrence: null,
  series: [0, 1].map((k) => ({ id: slug + i + k, exercise_slug: slug, charge_kg: 50, reps: 10, type_serie: 'travail', validee_a: k ? null : quand(40), autre_machine: false })) })), gestes: [] }, plus);
const marques = (s) => s.exercices.filter(S.occurrenceAutreMachine).map((x) => x.exercise_slug);

describe('la charge de chez soi ne bouge pas', () => {
  const CHEZ_SOI = [groupe(0, trois(80, 9)), groupe(1, trois(80, 10)), groupe(2, trois(80, 10))];
  const ref = consigne(CHEZ_SOI, 4).consigne;
  test('le témoin : sans marque, une séance bien plus légère change la consigne', () => {
    const k = consigne(CHEZ_SOI.concat([groupe(3, trois(60, 11))]), 4).consigne;
    expect(k.fondement.date === ref.fondement.date && k.ligne.vise === ref.ligne.vise && k.ligne.charge === ref.ligne.charge).toBe(false);
  });
  test.each([['plus légère', trois(60, 12)], ['plus lourde', trois(110, 12)], ['ratée', [[80, 4], [80, 2], [80, 0]]], ['0 rep, puis repli', [[80, 0], [60, 8], [50, 10]]]])(
    '⚠️ DISCRIMINANT — marquée, %s : même charge, même cible, même séance de départ', (_n, series) => {
      const r = consigne(CHEZ_SOI.concat([groupe(3, series, true)]), 4);
      expect([r.consigne.ligne.charge, r.consigne.ligne.vise, r.consigne.fondement.date]).toEqual([ref.ligne.charge, ref.ligne.vise, ref.fondement.date]);
    });
  test('⚠️ marquée APRÈS COUP, avec une séance chez soi depuis : la charge se recalcule sans elle', () => {
    const suite = groupe(4, trois(80, 11));
    const sans = consigne(CHEZ_SOI.concat([suite]), 5).consigne, avec = consigne(CHEZ_SOI.concat([groupe(3, trois(55, 12), true), suite]), 5).consigne;
    expect([avec.ligne.charge, avec.ligne.vise]).toEqual([sans.ligne.charge, sans.ligne.vise]);
  });
  test('un exercice fait seulement ailleurs : aucune charge à donner chez soi', () => {
    const k = consigne([groupe(0, trois(110, 10), true)], 1).consigne;
    expect(k.ligne && k.ligne.charge ? k.ligne.charge : null).toBeNull();
  });
});

describe('les records', () => {
  const avant = [{ debut: quand(0), series: groupe(0, trois(80, 10)).series }];
  const battus = (kg, ailleurs, hist) => Mo.recordsBattus(hist || avant, { debut: quand(1), series: groupe(1, [[kg, 10]], ailleurs).series }, 0, {});
  const vide = battus(80, true);
  test('le témoin : 100 kg sur sa machine est un record', () => expect(battus(100, false)).not.toEqual(vide));
  test('⚠️ DISCRIMINANT — 100 kg sur une autre machine n’en est pas un', () => expect(battus(100, true)).toEqual(vide));
  test('⚠️ et il ne sert pas de base : 85 kg chez soi bat encore les 80', () => {
    const ailleurs = avant.concat([{ debut: new Date(DEPART + JOUR).toISOString(), series: groupe(9, trois(120, 10), true).series }]);
    expect(battus(85, false, ailleurs)).toEqual(battus(85, false));
  });
});

test('le volume : une série marquée reste une série de travail, au même poids', () => {
  const [a] = groupe(0, [[60, 10]]).series, [b] = groupe(0, [[60, 10]], true).series;
  expect([Mo.estTravail(b), Mo.chargeEffective(b, CAT.rowing, 80)]).toEqual([Mo.estTravail(a), Mo.chargeEffective(a, CAT.rowing, 80)]);
});
test('l’aide de la machine à tractions ne se compare pas à celle d’une autre machine', () => {
  const g = (i, kg, ailleurs) => ({ seance: { id: 'a' + i, debut: quand(i) }, series: groupe(i, [[kg, 6]], ailleurs).series });
  const suivi = (l) => Priorite.suivi([{ slug: 'traction_assistee', groupes: l }], '2026-10-01').aide;
  expect(suivi([g(0, -40), g(1, -35)])).toEqual({ debut: 40, fin: 35 });
  expect(suivi([g(0, -40), g(1, -35), g(2, -10, true)])).toEqual({ debut: 40, fin: 35 });
});

describe('la liste', () => {
  test('machine, poulie et barre guidée cochées ; exercice sans matériel décoché ; jamais barre, haltères ni poids du corps', () => {
    expect(A.liste(seance(Object.keys(CAT)), CAT)).toEqual([{ slug: 'rowing', coche: true }, { slug: 'tirage', coche: true }, { slug: 'smith', coche: true }, { slug: 'perso', coche: false }]);
    expect(A.possible(seance(['couche', 'curl', 'pompes', 'perso']), CAT)).toBe(false);
  });
  test('⚠️ « Valider » marque les cochées, séries faites comprises ; charges, reps et validation intactes', () => {
    const s = seance(['rowing', 'couche', 'tirage']), p = A.poser(s, ['rowing'], CAT);
    expect(marques(p)).toEqual(['rowing']);
    const nu = (x) => x.exercices.map((e) => e.series.map((q) => [q.id, q.charge_kg, q.reps, q.validee_a]));
    expect(nu(p)).toEqual(nu(s));
    expect(marques(s)).toEqual([]);   // jamais sur place
    expect(A.liste(p, CAT).map((x) => x.coche)).toEqual([true, false]);
  });
  test('⚠️ une machine ajoutée ensuite suit, sauf si peu étaient cochées ou si elle a été remise chez soi', () => {
    const ajoute = (s, slug) => Object.assign({}, s, { exercices: s.exercices.concat(seance([slug]).exercices) });
    expect(marques(A.suivre(ajoute(A.poser(seance(['rowing']), ['rowing'], CAT), 'tirage'), CAT))).toEqual(['rowing', 'tirage']);
    expect(marques(A.suivre(ajoute(A.poser(seance(['rowing']), ['rowing'], CAT), 'couche'), CAT))).toEqual(['rowing']);
    expect(marques(A.suivre(ajoute(A.poser(seance(['rowing', 'smith']), ['rowing'], CAT), 'tirage'), CAT))).toEqual(['rowing']);
    const remise = A.retirer(A.poser(seance(['rowing', 'smith']), ['rowing', 'smith'], CAT), 'rowing');
    expect(marques(A.suivre(ajoute(remise, 'tirage'), CAT))).toEqual(['smith', 'tirage']);
  });
  test('« C’est ma machine » rend la séance comme avant la marque', () => {
    const s = seance(['rowing']), r = A.retirer(A.poser(s, ['rowing'], CAT), 'rowing');
    expect(marques(r)).toEqual([]);
    expect(r.exercices[0].series.map((q) => [q.charge_kg, q.reps, q.validee_a, q.autre_machine])).toEqual(s.exercices[0].series.map((q) => [q.charge_kg, q.reps, q.validee_a, q.autre_machine]));
  });
  test('la marque part toujours en base, faux compris', () => {
    const l = S.lignes(A.poser(seance(['rowing', 'couche']), ['rowing'], CAT)), de = (slug) => l.filter((x) => x.exercise_slug === slug).map((x) => x.autre_machine);
    expect([de('rowing').length > 0 && de('rowing').every((x) => x === true), de('couche').length > 0 && de('couche').every((x) => x === false)]).toEqual([true, true]);
  });
});

describe('la question de fin', () => {
  const passe = (i, salle, plus) => Object.assign({ id: 'p' + i, debut: quand(i), salle, gestes: [] }, plus);
  const MOI = [0, 1, 2, 3, 4, 5].map((i) => passe(i, 'Ma salle'));
  const q = (salle, o) => { o = o || {}; const m = o.marquees || []; return A.question({ seance: o.seance || seance(['rowing', 'couche']), seances: o.seances || MOI, salle, sallesPerso: [], catalogue: CAT,
    seriesDe: (id) => [{ id: id + 'x', exercise_slug: 'rowing', autre_machine: m.indexOf(id) >= 0 }] }); };
  test('⚠️ la salle d’habitude, aucune salle, trop peu de séances, aucune machine : pas de question', () => {
    expect([q('Ma salle'), q(''), q('Lyon', { seances: MOI.slice(0, 2) }), q('Lyon', { seance: seance(['couche', 'curl']) })]).toEqual([null, null, null, null]);
  });
  test('une autre salle : « C’étaient d’autres machines ? »', () => expect(q('Lyon')).toEqual({ sorte: 'machines' }));
  test('déjà marquée en séance : rien à demander', () => expect(q('Lyon', { seance: A.poser(seance(['rowing']), ['rowing'], CAT) })).toBeNull());
  test('⚠️ « Non, les mêmes » se retient pour cette salle, pas pour une autre', () => {
    const l = MOI.concat([passe(6, 'Lyon', { gestes: [{ geste: 'memes_machines', salle: 'Lyon' }] })]);
    expect([q('Lyon', { seances: l }), q('Nice', { seances: l })]).toEqual([null, { sorte: 'machines' }]);
  });
  const LYON = [6, 7, 8, 9].map((i) => passe(i, 'Lyon')), ids = LYON.map((s) => s.id);
  test('⚠️ quatre « Oui » de suite au même endroit : « C’est ta nouvelle salle ? », avec les séances à reprendre', () => {
    const r = q('Lyon', { seances: MOI.concat(LYON), marquees: ids });
    expect([r.sorte, r.seances.slice().sort()]).toEqual(['nouvelle', ids]);
    expect(q('Lyon', { seances: MOI.concat(LYON.slice(1)), marquees: ids })).toEqual({ sorte: 'machines' });
    expect(q('Lyon', { seances: MOI.concat(LYON), marquees: ids.slice(0, 3) })).toEqual({ sorte: 'machines' });
  });
  test('« Non, de passage » : la nouvelle salle ne se repropose pas', () => {
    const l = MOI.concat(LYON.slice(0, 3), [passe(9, 'Lyon', { gestes: [{ geste: 'salle_de_passage', salle: 'Lyon' }] })]);
    expect(q('Lyon', { seances: l, marquees: ids })).toEqual({ sorte: 'machines' });
  });
  test('⚠️ « Oui, repars de ces machines » : elle devient la salle d’habitude, l’ancienne pose la question', () => {
    const l = MOI.concat(LYON.slice(0, 3), [passe(9, 'Lyon', { gestes: [{ geste: 'nouvelle_salle', salle: 'Lyon' }] })]);
    expect([q('Lyon', { seances: l }), q('Ma salle', { seances: l })]).toEqual([null, { sorte: 'machines' }]);
  });
  test('⚠️ « Oui, repars de ces machines » avec une liste validée le jour même : la marque ne revient pas au geste d’après', () => {
    const s = A.redevenirSiennes(A.poser(seance(['rowing', 'tirage']), ['rowing', 'tirage'], CAT));
    expect(marques(A.suivre(s, CAT))).toEqual([]);
  });
  test('« Annuler » après « ta nouvelle salle » : seules les séries d’avant reprennent leur marque', () => {
    const s = A.poser(seance(['rowing', 'tirage']), ['rowing'], CAT), ids = {};
    s.exercices.forEach((x) => x.series.forEach((r) => { if (r.autre_machine) ids[r.id] = true; }));
    const siennes = A.redevenirSiennes(s);
    expect([marques(siennes), marques(A.remettre(siennes, ids))]).toEqual([[], ['rowing']]);
  });
});

describe('ce qui se lit dans l’app', () => {
  const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const sortir = (nom) => APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
  test('⚠️ R268-1 — le point des 8 semaines : une semaine ailleurs ne fait ni avancer ni reculer', () => {
    const Point = require('../../v2/js/point.js') && global.THPoint;
    const point = (f) => {
      const l = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [kg, ailleurs] = f(i); const g = groupe(i, trois(kg, 10), ailleurs); g.seance.debut = new Date(DEPART + i * 7 * JOUR).toISOString(); return g; });
      const bornes = { debut: '2026-10-05', fin: '2026-11-29' }, rien = () => null;
      const lus = new Function('catalogueIndexe', 'periodesAllegeesDuRendu', 'Poids', 'jourDuJour', 'Profil', 'profil', 'essaisDuCoach', 'Modele', 'faits', 'Seance', 'Moteur', 'modeDe', 'essaiDuCoachSur', 'essaiDePlaceDe', 'periodesSerieDePlusDe',
        sortir('exercicesDuPoint') + '; return exercicesDuPoint;')(() => CAT, () => [], { dernierPoidsConnu: rien }, rien, { prioritesDe: () => [] }, {}, () => ({ marches: [] }), Mo, { seancesDeLExercice: () => l }, S,
        Object.assign({}, M, { coachSeTait: () => false }), rien, () => false, rien, () => [])([{ exercices: [{ exercise_slug: 'rowing' }] }], {}, bornes);
      return Point.relire({ bornes, seche: false, propose: true, cartes: {}, exercices: lus });
    };
    const avance = (f) => point(f).lus.map((x) => x.etat);
    expect([avance((i) => [i < 4 ? 80 : 90]), avance(() => [80])]).toEqual([['avance'], ['egal']]);
    expect(avance((i) => [i === 6 ? 110 : 80, i === 6])).toEqual(['egal']);
    expect(avance((i) => [i < 3 ? 80 : i < 5 ? 90 : 60, i >= 5])).toEqual(['avance']);
  });
  test('⚠️ marquée après coup : l’objectif se relit, les records du journal restent', () => {
    const Sync = require('../../v2/js/sync.js');
    const a = [{ id: 'x', charge_kg: 100, reps: 5 }, { id: 'y', charge_kg: 100, reps: 5, autre_machine: false }], b = [Object.assign({}, a[0], { autre_machine: true }), a[1]];
    expect([Sync.seriesQuiChangentDeMachine(a, b), Sync.seriesQuiChangentDeMachine(b, a), Sync.seriesQuiChangentDeMachine(a, a), Sync.seriesQuiEffacent(a, b)]).toEqual([['x'], ['x'], [], []]);
    expect(sortir('reobserverLesParisCorriges')).toMatch(/ailleurs\.forEach\(function \(id\) \{ touchees\[id\] = true; \}\)/);
  });
  test('le bilan d’un bloc (`chargesDeTravailDe`) ne lit pas la séance marquée', () => {
    const l = [groupe(0, trois(80, 9)), groupe(1, trois(80, 10))], o = { slug: 'rowing', mesure: 'charge_reps', equipement: 'machine', zonePlan: 'hypertrophie' }, de = (x) => M.chargesDeTravailDe(x, {}, o).map((y) => [y.date, y.palier]);
    expect(de(l.concat([groupe(2, trois(120, 10), true)]))).toEqual(de(l));
  });
});

test('« La dernière fois ailleurs » : sa plus lourde série, la salle, le jour', () => {
  const p = { seance: { debut: '2026-12-28T17:00:00Z', salle: 'Salle de Lyon' }, series: [{ charge_kg: 65, reps: 12, type_serie: 'travail' }, { charge_kg: 70, reps: 10, type_serie: 'travail' }] };
  expect(A.derniereAilleurs(p).replace(/[\u00a0\u202f]/g, ' ')).toMatch(/^La dernière fois ailleurs : 70 kg × 10, Salle de Lyon, 28 décembre( 2026)?\.$/);
  expect(A.derniereAilleurs(null)).toBeNull();
});
