/** @jest-environment node */
//
// 23/12/2026 — MÉDAILLES, NIVEAUX ET DATES (relecture complète du 23/12). Chaque test reproduit un défaut constaté : il échouait avant.

process.env.TZ = 'Europe/Paris';
global.self = global;
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const Modele = require('../../v2/js/modele.js');
['profil', 'periode', 'moteur', 'semaine', 'generateur', 'bilan', 'palier', 'seance', 'jeu', 'routines'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Faits = require('../../v2/js/faits.js');
const Eq = require('../../v2/js/equilibres.js');
const F = (Faits.creer ? Faits : global.THFaits).creer();
const { THMoteur: Moteur, THJeu: Jeu, THSeance: Seance } = global;

const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const J = (jour, h) => jour + 'T' + (h || '10') + ':00:00.000Z';
const run = (duree, distance, slug) => ({ exercise_slug: slug || 'course_a_pieds', type_serie: 'travail', duree_s: duree, distance_m: distance });
const medailles = (histo, series, options) => series.map((_, i) => Modele.recordsBattus(histo, { debut: J('2026-12-20'), series }, i, options || {}))
  .map((r) => (r.records.length ? r.records[0].niveau : null));

describe('MOD-3 — une séance qui bat un record porte toujours UNE médaille', () => {
  const histo = [{ debut: J('2026-12-01'), series: [270, 275, 280, 285, 278].map((d) => run(d, 1000)) }];
  test('4 × 1 km en 4:46, 4:25, 4:50, 4:22 : la médaille va au meilleur kilomètre', () => {
    expect(medailles(histo, [286, 265, 290, 262].map((d) => run(d, 1000)))).toEqual([null, null, null, 'or']);
  });
  test('quel que soit l’ordre des séries, il y a une gagnante et une seule', () => {
    const permuter = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => permuter(l.filter((_, k) => k !== i)).map((r) => [x].concat(r))));
    permuter([286, 265, 290, 262]).forEach((ordre) => {
      const m = medailles(histo, ordre.map((d) => run(d, 1000)));
      expect(m.filter(Boolean)).toHaveLength(1);
      expect(ordre[m.findIndex(Boolean)]).toBe(262);
    });
  });
  test('une distance jamais faite passe avant l’allure', () => {
    expect(medailles(histo, [run(262, 1000), run(1500, 5000)])).toEqual([null, 'or']);
  });
});

describe('MOD-4 — la première fois sans aide sur une machine à assistance', () => {
  const A = (kg, reps) => ({ exercise_slug: 'traction_assistee', type_serie: 'travail', charge_kg: kg, reps });
  const histo = [{ debut: J('2026-12-01'), series: [A(-15, 8)] }];
  const o = { equipement: 'machine' };
  test('de 15 kg d’aide à zéro : argent, comme de 15 à 10', () => {
    expect(medailles(histo, [A(-10, 8)], o)).toEqual(['argent']);
    expect(medailles(histo, [A(0, 8)], o)).toEqual(['argent']);
    const r = Modele.recordsBattus(histo, { debut: J('2026-12-20'), series: [A(0, 8)] }, 0, o).records;
    expect(nb(Modele.phraseDeRecord(r, 'traction', J('2026-12-20'))[0])).toBe('Nouveau poids : poids du corps × 8.');
  });
  test('au poids du corps, la règle ne change pas : un premier 0 après du lesté n’est pas un « nouveau poids »', () => {
    expect(medailles([{ debut: J('2026-12-01'), series: [A(10, 5)] }], [A(null, 5)], { corps: true })).toEqual([null]);
  });
});

describe('FAI-2 — le journal après une correction : une médaille par exercice et par séance', () => {
  const l = (set_id, type, extra) => Object.assign({ set_id, session_id: 's1', exercise_slug: 'couche', type, battu_le: J('2026-12-20') }, extra);
  // 100 × 5 (or), puis la 2e série corrigée à 105 × 5 : ses lignes s'ajoutent, celles de la 1re restent.
  const journal = [l('a', 'charge_max', { valeur: 100 }), l('a', 'charge_a_reps', { valeur: 100, reps: 5 }),
                   l('b', 'charge_max', { valeur: 105 }), l('b', 'charge_a_reps', { valeur: 105, reps: 5 })];
  const corpus = (j) => ({ seances: [], series: [], seriesDe: () => [], catalogue: () => ({}), journal: j });
  const succes = (j) => Jeu.etatDuJeu({ aujourdhui: new Date(J('2026-12-21')), seances: [], series: [], catalogue: {}, journal: j, maximums: [], exercicesFaits: 0 });

  test('le jeu, la lecture du journal et le fil n’en comptent qu’une, la plus lourde', () => {
    expect(Modele.medaillesDuJournal(journal).map((m) => [m.id, m.niveau])).toEqual([['b', 'or']]);
    expect(F.recordsDuJournal(corpus(journal)).map((x) => x.set_id)).toEqual(['b', 'b']);
    // Le journal d'une autre personne arrive sans `session_id`.
    const social = journal.map((x) => { const y = Object.assign({}, x); delete y.session_id; return y; });
    expect(F.medaillesDuSocial(corpus([]), social).map((m) => m.serieId)).toEqual(['b']);
    expect(succes(journal)).toEqual(succes(journal.slice(2)));
  });
  test('deux séances, ou deux exercices, gardent chacun la leur', () => {
    const autres = journal.concat(l('c', 'charge_max', { session_id: 's2', battu_le: J('2026-12-22'), valeur: 100 }), l('d', 'charge_max', { exercise_slug: 'squat', valeur: 90 }));
    expect(Modele.medaillesDuJournal(autres).map((m) => m.id)).toEqual(['b', 'c', 'd']);
  });
  test('avant la bascule du jeu, l’acquis reste : une par série', () => {
    const vieux = journal.map((x) => Object.assign({}, x, { battu_le: J('2026-11-20') }));
    expect(Modele.medaillesDuJournal(vieux)).toHaveLength(2);
  });
});

describe('DAT-1 — le record du soir même compte', () => {
  test('la dernière hausse, lue le jour du record, est ce jour', () => {
    const series = { s1: [{ session_id: 's1', exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 100, reps: 5 }],
                     s2: [{ session_id: 's2', exercise_slug: 'squat_barre', type_serie: 'travail', charge_kg: 110, reps: 5 }] };
    const c = { seances: [{ id: 's1', debut: J('2026-10-01'), statut: 'terminee' }, { id: 's2', debut: J('2026-12-20', '17'), statut: 'terminee' }],
                series: series.s1.concat(series.s2), seriesDe: (id) => series[id], catalogue: () => ({ squat_barre: { slug: 'squat_barre', equipement: 'barre' } }) };
    expect(F.derniereHausseDuRecord(c, 'squat_barre', '2026-12-20')).toBe('2026-12-20');
    expect(F.derniereHausseDuRecord(c, 'squat_barre', '2026-12-19')).toBe('2026-10-01');
  });
});

describe('DAT-2, DAT-5, MOD-7 — un jour nu est ce jour, partout', () => {
  const dans = (tz, code) => execFileSync(process.execPath, ['-e', 'global.self=global;const M=require("./v2/js/modele.js");require("./v2/js/periode.js");const Mo=require("./v2/js/moteur.js");process.stdout.write(JSON.stringify(' + code + '))'],
    { cwd: path.join(__dirname, '../..'), env: Object.assign({}, process.env, { TZ: tz }) }).toString();
  test('naissance, pesée, fin de semaine : le même jour en Guadeloupe, à Tahiti et à Paris', () => {
    ['America/Guadeloupe', 'Pacific/Tahiti', 'Europe/Paris', 'Pacific/Wallis'].forEach((tz) => {
      expect(nb(JSON.parse(dans(tz, '[M.dateCourte("1990-03-01"),M.dateLongue("2024-10-01")]')).join('|'))).toBe('1er mars 1990|Mardi 1er octobre 2024');
    });
  });
  test('la semaine de mesure lancée le lundi 28 décembre finit le dimanche 3 janvier, à Wallis comme à Paris', () => {
    ['Pacific/Wallis', 'Pacific/Auckland', 'Europe/Paris'].forEach((tz) => {
      expect(JSON.parse(dans(tz, '[Mo.ajouterJours("2026-12-28",6),Mo.ajouterJours("2026-12-28",7),Mo.ajouterJours("2026-03-30",-8)]')))
        .toEqual(['2027-01-03', '2027-01-04', '2026-03-22']);
    });
  });
  test('un instant garde son jour local ; une date illisible ne s’écrit pas', () => {
    expect(nb(Modele.dateCourte('2026-12-20T23:30:00Z'))).toBe('21 déc. 2026');
    expect(Modele.dateCourte('')).toBe('');
    expect(Modele.dateLongue('nimporte')).toBe('');
  });
});

describe('FAI-3, FAI-4 — une séance se juge sur ce que la routine prévoyait ce jour-là', () => {
  const cat = { squat_barre: { muscles_primaires: ['quadriceps'] }, tapis: { muscles_primaires: [], muscles_secondaires: [], muscles_stabilisateurs: [] } };
  const T = (n) => Array.from({ length: n }, () => ({ type_serie: 'travail' }));
  test('le prévu ne compte que la musculation, sans les chauffes, un exercice répété compte une fois', () => {
    const r = { id: 'r', exercices: [{ exercise_slug: 'tapis', series: T(4) }, { exercise_slug: 'squat_barre', series: T(3).concat({ type_serie: 'echauffement' }) },
                                     { exercise_slug: 'squat_barre', series: T(2) }] };
    expect(Eq.prevuDeLaRoutine(r, cat)).toEqual([{ slug: 'squat_barre', n: 5 }]);
    expect(Eq.prevuDeLaRoutine(null, cat)).toBeNull();
  });
  test('le prévu naît avec la séance, part en base et revient', () => {
    const s = Seance.creer({ id: 's', routine: { id: 'r', exercices: [] }, prevu: [{ slug: 'squat_barre', n: 5 }], idSerie: () => 'x' });
    const ligne = Seance.ligneSession(s);
    expect(ligne.prevu).toEqual([{ slug: 'squat_barre', n: 5 }]);
    expect(Seance.ligneSession(Seance.reprendre(ligne, [])).prevu).toEqual(ligne.prevu);
    expect(Seance.ligneSession(Seance.creer({ id: 's' })).prevu).toBeNull();
  });
});

describe('FAI-5, FAI-6, FAI-10 — les mémoires se vident quand ce qu’elles lisent change', () => {
  test('la clé du jeu change à comptes égaux (une séance corrigée), et reste sinon', () => {
    const cat = {}, c = { seances: [{ id: 's' }], series: [{ id: 'x', distance_m: 3000 }], journal: [], catalogue: () => cat };
    const avant = F.cleDuJeu(c);
    expect(F.cleDuJeu(c)).toBe(avant);
    ['seances', 'series', 'journal'].forEach((k) => expect(F.cleDuJeu(Object.assign({}, c, { [k]: c[k].slice() }))).not.toBe(avant));
  });
  // L'app n'est pas un module : on lit que ses trois mémoires passent par ces clés.
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const corps = (nom) => { const i = app.indexOf('function ' + nom + '('); return app.slice(i, app.indexOf('\n  }\n', i)); };
  test('le bloc du jeu et le récap lisent la même signature des séries écrites', () => {
    expect(corps('signatureDesSeries')).toMatch(/JSON\.stringify\(Seance\.lignes\(seance\)\)/);
    ['jeuDeLaFeuille', 'recapDeFin'].forEach((f) => { expect(corps(f)).toMatch(/signatureDesSeries\(\)/); expect(corps(f)).toMatch(/faits\.cleDuJeu\(c\)/); });
    expect(corps('etatDuJeuCourant')).toMatch(/faits\.cleDuJeu\(c\)/);
  });
  test('la clé de « Ta semaine » se construit depuis l’entrée elle-même', () => {
    expect(corps('equilibres')).toMatch(/JSON\.stringify\(Object\.assign\(\{\}, entree/);
  });
});
