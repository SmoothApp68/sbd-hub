/**
 * 02/01/2027 — DES PRÉVISIONS VRAIMENT VÉRIFIÉES (maquette validée, specs/deltas/2027-01-02-previsions-verifiees.md).
 * Une prévision ne compte que si l'effort a été dit : reps faites + ce qu'il restait, contre reps prévues + réserve visée.
 */
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
const Bilan = require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
const Palier = require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/poids.js');
const Faits = require('../../v2/js/faits.js');
const { bac } = require('./aide-bac-app.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const bornes = (ressenti) => Palier.bornesDeReserve({ ressenti });
const q = (observee, ressenti, o) => Object.assign({ predite: 8, observee, reserveVisee: 2, reste: bornes(ressenti) }, o);

describe('le verdict : 80 kg × 8 prévus, il en resterait 2, donc 10 reps possibles', () => {
  test.each([
    [8, 'reste_2', 'juste'], [8, 'reste_1', 'juste'], [9, 'reste_2', 'juste'],
    [8, 'reste_0', 'haute'], [6, 'reste_2', 'haute'],
    [9, 'reste_3_plus', 'basse'], [10, 'reste_2', 'basse'], [8, 'reste_6_9', 'basse'], [8, 'reste_10_plus', 'basse'],
    // « 3 ou plus » : 11, ou 14. On ne tranche pas quand les deux bouts ne disent pas pareil.
    [8, 'reste_3_plus', null], [8, 'reste_3_5', null], [5, 'reste_3_plus', null]
  ])('%i reps, %s : %s', (reps, ressenti, attendu) => { expect(Bilan.verdictDePrevision(q(reps, ressenti))).toBe(attendu); });
  test('⚠️ sans effort dit, sans réserve visée, en décharge, un jour sans, sans observation : pas comptée', () => {
    expect(Bilan.verdictDePrevision(q(8, null))).toBeNull();
    [{ reserveVisee: null }, { reserveVisee: undefined }, { allegee: true }, { jourSans: true }, { observee: null }].forEach((o) => expect([o, Bilan.verdictDePrevision(q(8, 'reste_2', o))]).toEqual([o, null]));
  });
  test('un RPE se lit tel quel : 8,5 laisse 1,5 ; 6 laisse 4, jamais borné à 3', () => {
    expect(Palier.bornesDeReserve({ rpe: 8.5 })).toEqual([1.5, 1.5]);
    expect(Palier.bornesDeReserve({ rpe: 6 })).toEqual([4, 4]);
    expect(Bilan.verdictDePrevision(q(8, null, { reste: [4, 4] }))).toBe('basse');
    expect(Palier.bornesDeReserve({ type_serie: 'echec', reps: 5 })).toEqual([0, 0]);
    expect(Palier.bornesDeReserve({})).toBeNull();
    expect(Palier.bornesDeReserve(null)).toBeNull();
  });
});

describe('les mots du compte', () => {
  const c = { verifies: 40, juste: 27, basse: 5, haute: 8 };
  test('les vrais nombres, jamais ramenés à 10 ; rien sous 10', () => {
    expect(Bilan.valeurParis(c)).toBe('27 justes sur 40');
    expect(Bilan.valeurParis({ verifies: 10, juste: 1, basse: 0, haute: 9 })).toBe('1 juste sur 10');
    expect(Bilan.valeurParis({ verifies: 9, juste: 9, basse: 0, haute: 0 })).toBeNull();
    expect(Bilan.phrasePeu({ verifies: 9 })).toBe('9 prévisions vérifiées. Je donne le compte à partir de 10.');
    expect(Bilan.phrasePeu({ verifies: 1 })).toBe('1 prévision vérifiée. Je donne le compte à partir de 10.');
    expect(Bilan.phrasePeu(c)).toBeNull();
  });
  test('une case vide ne se dit pas', () => {
    expect(Bilan.partsDuCompte({ verifies: 3, juste: 2, basse: 0, haute: 1 }).map((x) => x.n + ' ' + x.mot)).toEqual(['2 justes', '1 trop haute']);
  });
});

describe('la page : une ligne par prévision vérifiée, autant que le compte', () => {
  const CAT = { squat_barre: { slug: 'squat_barre', nom: 'Squat (Barre)' }, tractions: { slug: 'tractions', nom: 'Tractions' } };
  const faits = Faits.creer(), corpus = { catalogue: () => CAT };
  const P = (o) => Object.assign({ date: '2026-12-18T10:00:00Z', seance: 's1', exercice: 'squat_barre', charge: 100, kg: 100 }, q(8, 'reste_2'), o);
  const page = (paris) => faits.parisDuCoach(corpus, paris, new Date('2027-01-02T10:00:00Z'));
  const nb = (s) => s.replace(/[\u00a0\u202f]/g, ' ');
  test('prévu, fait, et l’écart en reps possibles', () => {
    const r = page([P({}), P({ observee: 8, reste: [0, 0], date: '2026-12-20T10:00:00Z' }), P({ observee: 9, reste: [3, Infinity] }), P({ reste: null })]);
    expect(r.verifies).toBe(3);
    expect(r.lignes.map((l) => l.etat)).toEqual(['Trop haute', 'Juste', 'Trop basse']);
    expect(nb(r.lignes[0].prevu)).toBe('Prévu 100 kg × 8, il t’en resterait 2');
    expect(nb(r.lignes[0].fait)).toBe('Fait 100 kg × 8, il t’en restait 0');
    expect(nb(r.lignes[0].explication)).toBe('Je prévoyais 10 reps possibles. D’après ta réponse, tu pouvais en faire 8.');
    expect(r.lignes[1].explication).toBeNull();
    expect(nb(r.lignes[2].fait)).toBe('Fait 100 kg × 9, il t’en restait 3 ou plus');
    expect(nb(r.lignes[2].explication)).toBe('Je prévoyais 10 reps possibles. D’après ta réponse, tu pouvais en faire 12 au moins.');
  });
  test('⚠️ un pari d’un autre appareil n’a pas sa charge : celle de sa série se lit ; au poids du corps, des reps seules', () => {
    expect(nb(page([P({ charge: null, kg: '82.5' })]).lignes[0].prevu)).toContain('82,5 kg × 8');
    expect(nb(page([P({ exercice: 'tractions', charge: null, kg: null })]).lignes[0].prevu)).toBe('Prévu 8 reps, il t’en resterait 2');
  });
  test('rien de vérifié : null', () => { expect(page([P({ reste: null })])).toBeNull(); expect(page([])).toBeNull(); });
});

describe('les données : ce qui descend suffit sur un téléphone neuf, et le signal des reculs ne change pas', () => {
  test('la série, la réserve visée et les deux drapeaux descendent avec les paris légers', () => {
    const d = lire('js/donnees.js'), f = d.slice(d.indexOf('  function seancesAvecPari()'), d.indexOf('  function parisEscalier()'));
    ['set_observe', 'reserve_visee:fondement->reserve_visee', 'allegee:fondement->allegee', 'jourSans:fondement->jourSans'].forEach((c) => expect(f).toContain(c));
    expect(f).not.toContain('charge:fondement');
  });
  test('⚠️ `parisRatesALaSuite` ne lit ni l’effort, ni le verdict', () => {
    const s = lire('js/faits.js'), i = s.indexOf('    function parisRatesALaSuite(');
    expect(s.slice(i, s.indexOf('return sortie;', i))).not.toMatch(/reste|verdict|reserveVisee|kg/);
  });
  test('⚠️ un pari d’un autre appareil sur une série interrompue ne juge plus rien ; sans interruption, il compte comme avant', () => {
    const SQ = 'squat_barre', jour = (n) => '2026-12-' + n + 'T10:00:00Z';
    const jouer = (cause) => {
      const local = {
        seances: [{ id: 's1', debut: jour(10) }, { id: 's2', debut: jour(14), gestes: cause ? [{ geste: 'rate_cause', slug: SQ, serie: 'b', reps: 4, cause }] : [] }, { id: 's3', debut: jour(18) }],
        series: [{ id: 'b', session_id: 's2', exercise_slug: SQ, charge_kg: 100, reps: 4, ressenti: 'reste_0' }, { id: 'c', session_id: 's3', exercise_slug: SQ, charge_kg: 100, reps: 4, ressenti: 'reste_0' }],
        // s2 vient d'un autre appareil : ses champs sont nommés à la descente, sans fondement ni charge.
        parisLegers: [{ id: 'p2', session_id: 's2', module: 'moteur.consigne', exercise_slug: SQ, valeur_predite: 6, valeur_observee: 4, set_observe: 'b', reserve_visee: 2, allegee: null, jourSans: null }],
        predictions: [{ id: 'p3', module: 'moteur.consigne', exercise_slug: SQ, valeur_predite: 6, valeur_observee: 4, set_observe: 'c', fondement: { seance: 's3', charge: 100, reserve_visee: 2 } }]
      };
      const A = bac({ local, Moteur: global.THMoteur, Palier, faits: { seriesAilleurs: () => ({ exos: {} }) }, corpus: () => ({}), Object, Number, seriesParId: { liste: null, n: 0, par: {} } },
        ['parisDeConsigneConnus', 'duFondement', 'serieParId']);
      const paris = A.parisDeConsigneConnus();
      return [Bilan.compterParis(paris).haute, Faits.creer().parisRatesALaSuite(paris)[SQ].n];
    };
    expect(jouer(null)).toEqual([2, 2]);
    expect(jouer('force')).toEqual([2, 2]);
    expect(jouer('coupe')).toEqual([1, 1]);
  });
});
