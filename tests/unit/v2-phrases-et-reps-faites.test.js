/** @jest-environment node */
//
// 23/12/2026 — LES PHRASES DISENT LES REPS FAITES, ET LA SÉANCE OUVERTE SUIT LA CARTE DE LA DÉCHARGE (specs/deltas/2026-12-23-phrases-et-reps-faites.md).
// Séances SYNTHÉTIQUES.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const groupes = (seances) => seances.map((ss, i) => ({
  seance: { id: 'H' + i, debut: jour(i) },
  series: ss.map(([c, r], j) => ({ id: i + '-' + j, session_id: 'H' + i, exercise_slug: 'x', rang: j + 1, type_serie: 'travail', charge_kg: c, reps: r, rpe: null, ressenti: null, validee_a: jour(i) }))
}));
const consigne = (seances, extra) => M.consigneDExercice(groupes(seances), {}, jour(seances.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal',
  intention: 'progresser', edition: false, objectif: 'muscle', debutant: false, anciennete: '1_3_ans', seancesSousConsigne: seances.map((_, i) => 'H' + i) }, extra || {})).consigne;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const pourquoi = (c, n) => M.pourquoiConsigne(c, 'normal', jour(n));
const gris = (c, n) => sain(M.grisCourt(c, jour(n)));
const f = (c, ...reps) => reps.map((r) => [c, r]);

describe('« une rep de plus » ne se dit que si aucune série ne l’a déjà faite', () => {
  test('⚠️ 11, 10, 10 : la cible 11 est déjà faite une fois, elle se demande à toutes les séries', () => {
    const h = [f(60, 9, 9, 9), f(60, 11, 10, 10)], c = consigne(h);
    expect(c.ligne).toMatchObject({ charge: 60, vise: 11 });
    expect(gris(c, 2)).toMatch(/À toutes tes séries : 60 kg × 11\.$/);
  });
  test('10, 10, 10 : une rep de plus', () => {
    const h = [f(60, 9, 9, 9), f(60, 10, 10, 10)];
    expect(gris(consigne(h), 2)).toMatch(/Une rep de plus : 60 kg × 11\.$/);
  });
});

describe('la semaine d’après une décharge : la cible relue est celle qui a été demandée', () => {
  const semaine = [{ debut: jour(2).slice(0, 10), fin: jour(2).slice(0, 10) }];
  const h = [f(60, 9, 9, 9), f(60, 10, 10, 10), f(60, 8, 8), f(60, 10, 10, 10)];
  test('au retour, la même cible ; la fois d’après, une rep de plus et non « tu restes »', () => {
    expect(consigne(h.slice(0, 3), { periodesAllegees: semaine }).ligne.vise).toBe(10);
    const c = consigne(h, { periodesAllegees: semaine });
    expect(c.ligne.vise).toBe(11);
    expect(c.fondement.cibleAvant).toBe(10);
    expect(gris(c, 4)).toMatch(/Une rep de plus : 60 kg × 11\.$/);
  });
});

describe('la zone : l’habitude dite est celle des reps faites', () => {
  const z = (cle) => M.zoneParCle(cle);
  test('⚠️ des 10 en zone 6 à 8 : le vrai nombre, et pourquoi la zone ne suit pas', () => {
    const h = [...Array(4).fill(f(40, 7, 7, 7)), ...Array(4).fill(f(40, 10, 10, 10))];
    const c = consigne(h);
    expect(c.zone).toBe('mix');
    expect(c.fondement.habitude.valeur).toBe(10);
    expect(sain(pourquoi(c, 8).zone)).toContain('tu fais 10 reps d\'habitude : au-dessus, c\'est la charge qui monte, pas la zone.');
  });
  test('dans la zone, rien de plus ; en dessous, la charge baisse', () => {
    expect(M.horsDeLaZoneSuivie(7, z('mix'))).toBe('');
    expect(sain(M.horsDeLaZoneSuivie(10, z('mix')))).toBe(' : au-dessus, c\'est la charge qui monte, pas la zone');
    expect(sain(M.horsDeLaZoneSuivie(4, z('mix')))).toBe(' : en dessous, c\'est la charge qui baisse, pas la zone');
  });
});

describe('la carte « Décharge / Continuer » dans une séance ouverte', () => {
  let k = 0; const id = () => 's' + (++k);
  const seance = () => S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'x', id, { series: 4 });
  const ids = (s) => s.exercices[0].series.map((q) => q.id);
  test('⚠️ « Continuer » rend les lignes retirées, à leur place, et une série faite ne bouge pas', () => {
    const s = seance(), avant = ids(s);
    let a = S.allegerSeries(s, [{ iExo: 0, iSerie: 3 }, { iExo: 0, iSerie: 2 }]);
    expect(ids(a)).toEqual(avant.slice(0, 2));
    a = S.valider(S.modifierSerie(a, 0, 0, { charge_kg: 60, reps: 8 }), 0, 0, new Date(jour(1)));
    const r = S.rendreSeriesAllegees(a);
    expect(ids(r)).toEqual(avant);
    expect(r.exercices[0].series[0]).toMatchObject({ charge_kg: 60, reps: 8 });
    expect(r.exercices[0].allegees).toBeUndefined();
  });
  test('retirées en deux fois : tout revient dans l’ordre ; sans rien à rendre, rien ne change', () => {
    const s = seance(), avant = ids(s);
    const a = S.allegerSeries(S.allegerSeries(s, [{ iExo: 0, iSerie: 3 }]), [{ iExo: 0, iSerie: 1 }]);
    expect(ids(S.rendreSeriesAllegees(a))).toEqual(avant);
    expect(ids(S.rendreSeriesAllegees(s))).toEqual(avant);
  });
  test('⚠️ DISCRIMINANT — des échauffements posés entre-temps : la grosse série reste devant ses séries plus légères', () => {
    const s = seance(), avant = ids(s);
    let a = S.allegerSeries(s, [{ iExo: 0, iSerie: 3 }, { iExo: 0, iSerie: 2 }]);
    a = JSON.parse(JSON.stringify(a));
    a.exercices[0].series.unshift({ id: 'e1', type_serie: 'echauffement' }, { id: 'e2', type_serie: 'echauffement' });
    expect(ids(S.rendreSeriesAllegees(a))).toEqual(['e1', 'e2'].concat(avant));
    // et retirés : une chauffe présente à l'allègement, supprimée depuis
    const b = JSON.parse(JSON.stringify(s));
    b.exercices[0].series.unshift({ id: 'e1', type_serie: 'echauffement' });
    const c = JSON.parse(JSON.stringify(S.allegerSeries(b, [{ iExo: 0, iSerie: 3 }])));
    c.exercices[0].series.shift();
    expect(ids(S.rendreSeriesAllegees(c))).toEqual(avant);
  });
  test('deux programmes en décharge la même semaine : une seule carte, la réponse vaut pour les deux', () => {
    const bloc = (id) => ({ id, statut: 'en_cours', decharge: true, semaines: 4, debut: '2026-10-05', zone: 'mix' });
    expect(M.invitationDeDecharge([bloc('A'), bloc('B'), Object.assign(bloc('C'), { debut: '2026-10-19' })], '2026-10-27', {}, {}, [])).toMatchObject({ bloc: 'A', blocs: ['A', 'B'] });
  });
});
