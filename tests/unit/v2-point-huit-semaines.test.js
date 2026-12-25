// tests/unit/v2-point-huit-semaines.test.js
//
// Le point des 8 semaines (25/12/2026, v2-atelier/specs/deltas/2026-12-25-point-des-huit-semaines.md) : quand il tombe, ce qu'il compare, le seul changement qu'il propose, les mots.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil', 'routines', 'seance', 'equilibres', 'generateur', 'point']
  .forEach((m) => require('../../v2/js/' + m + '.js'));
const P = window.THPoint, G = window.THGenerateur, Moteur = window.THMoteur, Modele = window.THModele;

const LUNDI = '2026-01-05';
const jour = (semaine, j = 0) => Moteur.ajouterJours(LUNDI, 7 * semaine + j);
const semaines = (...n) => n.map((k) => jour(k));
const suite = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const s = (semaine, charge_kg, reps) => ({ jour: jour(semaine), charge_kg, reps });
const ex = (slug, series, o) => Object.assign({ slug, mesure: 'charge_reps', porte: 0, series }, o);
const bornes = (n) => P.dernier(semaines(...suite(0, n - 1)), null, jour(n));
const relire = (o) => P.relire(Object.assign({ bornes: bornes(16), propose: true, seche: false, cartes: {}, exercices: [] }, o));
const plat = (slug, kg = 10, o) => ex(slug, suite(0, 15).map((k) => s(k, kg, 15)), o);
const monte = (slug) => ex(slug, suite(0, 15).map((k) => s(k, 40 + 2.5 * k, 9)));

describe('quand', () => {
  test('la 8e semaine finie, pas avant ; la 16e se compare aux 8 d’avant', () => {
    expect(P.dernier(semaines(...suite(0, 7)), null, jour(7, 6))).toBeNull();
    expect(P.dernier(semaines(...suite(0, 7)), null, jour(8))).toEqual({ debut: jour(0), fin: jour(7, 6), avant: null });
    expect(bornes(16)).toEqual({ debut: jour(8), fin: jour(15, 6), avant: { de: jour(0), a: jour(7, 6) } });
  });
  test('DISCRIMINANT — une semaine sans séance ne compte pas ; une vraie coupure fait repartir le compte', () => {
    expect(P.dernier(semaines(0, 1, 2, 4, 5, 6, 7, 8), null, jour(8))).toBeNull();
    expect(P.dernier(semaines(0, 1, 2, 4, 5, 6, 7, 8), null, jour(9)).fin).toBe(jour(8, 6));
    const coupe = suite(0, 5).concat(suite(12, 19));
    expect(P.dernier(semaines(...coupe), null, jour(18))).toBeNull();
    expect(P.dernier(semaines(...coupe), null, jour(20))).toEqual({ debut: jour(12), fin: jour(19, 6), avant: null });
  });
  test('coupure ouverte : rien ; après un bloc ou une priorité, le compte repart', () => {
    expect(P.dernier(semaines(...suite(0, 7)), null, jour(14))).toBeNull();
    expect(P.dernier(semaines(...suite(0, 15)), jour(9, 6), jour(16))).toBeNull();
    expect(P.dernier(semaines(...suite(0, 17)), jour(9, 6), jour(18)).debut).toBe(jour(10));
  });
});

describe('ce qui avance', () => {
  const x = (o) => ex('x', [], o);
  const etat = (a, b, o) => { const c = P.comparer(x(o), a, b); return c && c.etat; };
  test('la charge, les reps, la même chose, moins', () => {
    expect(etat([s(0, 40, 9)], [s(9, 42.5, 9)])).toBe('avance');
    expect(etat([s(0, 40, 9)], [s(9, 40, 10)])).toBe('avance');
    expect(etat([s(0, 40, 9)], [s(9, 40, 9)])).toBe('egal');
    expect(etat([s(0, 40, 9)], [s(9, 40, 8)])).toBe('moins');
    expect(etat([s(0, 10, 25)], [s(9, 10, 27)])).toBe('avance');
  });
  test('une aide qui baisse avance ; sans poids du corps connu, rien ne se dit', () => {
    expect(etat([s(0, -25, 8)], [s(9, -20, 8)], { porte: 70 })).toBe('avance');
    expect(etat([s(0, -25, 8)], [s(9, -25, 8)], { porte: null })).toBeNull();
  });
  test('au poids du corps, les reps ; une tenue, les secondes', () => {
    expect(etat([s(0, null, 8)], [s(9, null, 9)], { mesure: 'reps' })).toBe('avance');
    expect(etat([{ jour: jour(0), duree_s: 20 }], [{ jour: jour(9), duree_s: 15 }], { mesure: 'temps' })).toBe('moins');
  });
  test('DISCRIMINANT — un jour lourd ne se compare pas à un jour léger', () => {
    expect(etat([s(0, 100, 4)], [s(9, 60, 14)])).toBeNull();
    expect(etat([s(0, 100, 4), s(0, 70, 10)], [s(9, 100, 4), s(9, 75, 10)])).toBe('avance');
    // Contradicteur du 25/12 : le jour lourd n'est pas revenu, le jour léger tient. Ce n'est pas « moins ».
    expect(P.comparer(x(), [s(0, 100, 4), s(0, 70, 10)], [s(9, 70, 10)])).toMatchObject({ etat: 'egal', avant: { charge_kg: 70 } });
    expect(etat([s(0, 70, 10)], [s(9, 70, 10), s(9, 100, 4)])).toBe('egal');
  });
  test('DISCRIMINANT — une fourchette quittée en route n’est pas « à plat » : l’exercice n’est pas compté', () => {
    const passe = (n, coupe, a, b) => P.relire({ bornes: bornes(n), propose: true, cartes: {}, exercices: [ex('x', suite(0, n - 1).map((k) => (k < coupe ? s(k, ...a) : s(k, ...b))))] });
    expect(passe(16, 9, [10, 15], [14, 8])).toBeNull();
    expect(passe(16, 9, [60, 10], [80, 5])).toBeNull();
    expect(passe(8, 3, [10, 15], [14, 8])).toBeNull();
    // Fourchettes voisines : comparées seulement quand la meilleure série de la période est dans celle d'aujourd'hui (« ta meilleure série » reste vrai).
    expect(passe(16, 9, [40, 9], [40, 8])).toBeNull();
    expect(passe(16, 14, [60, 10], [65, 6])).toBeNull();
    expect(passe(16, 14, [40, 10], [40, 7])).toBeNull();
    expect(passe(16, 8, [40, 9], [40, 8]).lus[0]).toMatchObject({ etat: 'moins', avant: { reps: 9 }, apres: { reps: 8 } });
    // Monter dans l'ancienne fourchette avant de la quitter reste un progrès.
    expect(etat([s(0, 10, 15)], [s(8, 12, 15), s(12, 16, 7), s(13, 16, 7)])).toBe('avance');
  });
  test('au premier point : les deux premières semaines contre la suite', () => {
    const p = P.relire({ bornes: bornes(8), propose: true, cartes: {}, exercices: [ex('a', suite(0, 7).map((k) => s(k, 40 + k, 9))), ex('b', suite(0, 7).map((k) => s(k, 10, 15))), ex('c', [s(0, 10, 9), s(1, 10, 9)])] });
    expect(p.lus.map((l) => l.slug + ' ' + l.etat)).toEqual(['a avance', 'b egal']);
    expect(p.avancent).toBe(1);
  });
});

describe('le changement proposé', () => {
  test('le plus longtemps à plat d’abord', () => {
    const recent = ex('recent', suite(0, 15).map((k) => s(k, k < 6 ? 10 : 12, 15)));
    expect(relire({ exercices: [recent, plat('ancien'), monte('m')] }).candidats).toEqual([{ slug: 'ancien', retour: null }, { slug: 'recent', retour: null }]);
  });
  test('DISCRIMINANT — jamais pendant un essai du coach, ni un exercice gardé, trop peu fait ou reparti depuis', () => {
    const peu = ex('peu', suite(0, 12).map((k) => s(k, 10, 15)));
    const reparti = ex('reparti', suite(0, 15).map((k) => s(k, 10, 15)).concat(s(16, 12, 15)));
    expect(relire({ exercices: [plat('e', 10, { essai: true }), plat('g', 10, { garde: true }), peu, reparti] }).candidats).toEqual([]);
  });
  test('sèche, 65 ans et plus, Forme : le constat seul ; en sèche, tenir compte', () => {
    expect(relire({ exercices: [plat('a')], propose: false }).candidats).toEqual([]);
    const seche = relire({ exercices: [plat('a'), monte('m')], seche: true });
    expect([seche.candidats, seche.avancent, P.compte(seche)]).toEqual([[], 2, '2 exercices sur 2 tiennent ou avancent']);
    expect(['force', 'muscle', 'les_deux', 'calisthenie', null].map((o) => Modele.specialiteDe(o).changerAuPoint)).toEqual([true, true, true, true, true]);
    expect(Modele.specialiteDe('forme').changerAuPoint).toBe(false);
  });
  test('répondu : plus rien à ce point ; « Garder » se tait aussi au suivant, puis revient', () => {
    const cartes = P.avecReponse({}, bornes(16).fin, { slug: 'a', r: 'garder' });
    expect(cartes.variation['point:' + bornes(16).fin]).toEqual({ a: 'garder' });
    expect(relire({ exercices: [plat('a'), plat('b')], cartes }).candidats).toEqual([]);
    const long = (n) => ({ bornes: bornes(n), propose: true, cartes, exercices: [ex('a', suite(0, n - 1).map((k) => s(k, 10, 15)))] });
    expect(P.relire(long(24)).candidats).toEqual([]);
    expect(P.relire(long(32)).candidats).toEqual([{ slug: 'a', retour: null }]);
  });
  test('au point suivant, le changement se dit ; s’il n’a rien donné, le coach propose l’ancien', () => {
    const cartes = P.avecReponse({}, bornes(8).fin, { slug: 'vieux', r: 'changer', vers: 'neuf' });
    const neuf = (kg) => ex('neuf', suite(8, 15).map((k) => s(k, kg(k), 15)));
    expect(relire({ cartes, exercices: [neuf((k) => k), monte('m')] }).change).toMatchObject({ slug: 'neuf', etat: 'avance' });
    expect(relire({ cartes, exercices: [plat('a'), neuf(() => 7)] }).candidats[0]).toEqual({ slug: 'neuf', retour: 'vieux' });
    // Jamais d'aller-retour : revenu à l'ancien, le point suivant ne ramène pas le nouveau.
    const revenu = P.avecReponse(cartes, bornes(8).fin, { slug: 'neuf', r: 'changer', vers: 'a', retour: true });
    expect(relire({ cartes: revenu, exercices: [plat('a')] }).candidats).toEqual([{ slug: 'a', retour: null }]);
  });
});

describe('le remplaçant (`Generateur.changementAuPoint`)', () => {
  const f = (slug, equipement, prim, o) => Object.assign({ slug, nom: slug, mesure: 'charge_reps', charge: 'machine', equipement, muscles_primaires: prim, muscles_secondaires: [], muscles_stabilisateurs: [], mouvement: slug.split('_')[0], actif: true }, o);
  const cat = {};
  [f('elevation_laterale_haltere', 'haltere', ['deltoide_lateral'], { mouvement: 'elevation_laterale' }), f('elevation_laterale_poulie', 'poulie', ['deltoide_lateral'], { mouvement: 'elevation_laterale' }),
    f('developpe_couche_barre', 'barre', ['pectoraux'], { mouvement: 'developpe_couche' }), f('developpe_couche_haltere', 'haltere', ['pectoraux'], { mouvement: 'developpe_couche' })].forEach((x) => { cat[x.slug] = x; });
  const rts = (...slugs) => [{ id: 'r1', exercices: slugs.map((x) => ({ exercise_slug: x, series: [] })) }];
  const appel = (candidats, routines, o) => G.changementAuPoint(Object.assign({ candidats: candidats.map((slug) => (typeof slug === 'string' ? { slug, retour: null } : slug)), routines, catalogue: cat, profil: { materiel: 'salle_complete' }, faits: {}, reponses: {}, petits: {} }, o));
  test('même muscle, autre matériel ; jamais une barre', () => {
    expect(appel(['developpe_couche_barre', 'elevation_laterale_haltere'], rts('developpe_couche_barre', 'elevation_laterale_haltere')))
      .toEqual({ slug: 'elevation_laterale_haltere', vers: 'elevation_laterale_poulie', routines: ['r1'], retour: false });
  });
  test('ni une priorité, ni un exercice écarté, ni un exercice quitté', () => {
    const r = rts('elevation_laterale_haltere'), c = ['elevation_laterale_haltere'];
    expect(appel(c, r, { profil: { materiel: 'salle_complete', priorites: ['elevation_laterale_haltere'] } })).toBeNull();
    expect(appel(c, r, { profil: { materiel: 'salle_complete', exercices_ecartes: ['elevation_laterale_poulie'] } })).toBeNull();
    expect(appel(c, r, { reponses: { 'point:2026-01-01': { elevation_laterale_poulie: 'changer' } } })).toBeNull();
  });
  test('le retour à l’ancien passe, même quitté', () => {
    expect(appel([{ slug: 'elevation_laterale_poulie', retour: 'elevation_laterale_haltere' }], rts('elevation_laterale_poulie'), { reponses: { 'point:x': { elevation_laterale_haltere: 'changer' } } }))
      .toEqual({ slug: 'elevation_laterale_poulie', vers: 'elevation_laterale_haltere', routines: ['r1'], retour: true });
  });
});

describe('ce qui se montre', () => {
  const p = { fin: '2026-04-26', proposition: { slug: 'a' }, tard: false };
  test('la carte : 3 jours où elle s’est montrée, puis la ligne la garde', () => {
    const vu = { fin: p.fin, jours: ['2026-04-27', '2026-05-02', '2026-05-03'] };
    expect(P.carteAMontrer(p, null, '2026-04-27')).toBe(true);
    expect(P.carteAMontrer(p, vu, '2026-05-03')).toBe(true);
    expect(P.carteAMontrer(p, vu, '2026-05-04')).toBe(false);
    expect(P.ligneAMontrer(p, Object.assign({ ouvert: true }, vu), '2026-06-01')).toBe(true);
  });
  test('sans changement : jamais de carte ; la ligne part une fois ouverte, ou après 7 jours', () => {
    const calme = { fin: p.fin, proposition: null };
    expect(P.carteAMontrer(calme, null, '2026-04-27')).toBe(false);
    expect(P.ligneAMontrer(calme, { fin: p.fin, ligne: '2026-04-27' }, '2026-05-03')).toBe(true);
    expect(P.ligneAMontrer(calme, { fin: p.fin, ligne: '2026-04-27' }, '2026-05-04')).toBe(false);
    expect(P.ligneAMontrer(calme, { fin: p.fin, ligne: '2026-04-27', ouvert: true }, '2026-04-28')).toBe(false);
  });
});

describe('les mots', () => {
  const vue = (o, ...exercices) => Object.assign(relire({ exercices }), o);
  test('la maquette validée', () => {
    const p = vue({ proposition: { slug: 'a' } }, plat('a', 10, { serieEnPlus: true }), monte('m'), monte('n'));
    expect(P.faitDeLaCarte(p, 'Élévation Latérale (Haltères)')).toBe('8 semaines avec tes séances\u00a0: 2 exercices sur 3 avancent. Élévation Latérale (Haltères), pas encore. On change cet exercice\u00a0?');
    expect(P.aide(p)).toBe('2 exercices sur 3 avancent. Le coach te propose un seul changement.');
    expect(P.raison(p.lus[0], false)).toBe('10\u00a0kg\u00a0×\u00a015 depuis 8 semaines, même avec une série en plus. Même muscle, autre geste. La charge sera à retrouver.');
    expect(P.ligne(p)).toBe('Le coach te propose de changer un exercice');
  });
  test('rien à changer, un seul exercice, aucun qui avance', () => {
    expect(P.ligne(vue({}, monte('m'), plat('a')))).toBe('Le point\u00a0: 1 exercice sur 2 avance');
    expect(P.aide(vue({}, monte('m')))).toBe('1 exercice sur 1 avance. Rien à changer\u00a0: on continue.');
    expect(P.aide(vue({}, plat('a'), monte('m')))).toBe('1 exercice sur 2 avance. On continue.');
    expect(P.compte(vue({}, plat('a'), plat('b')))).toBe('Tes 2 exercices n’avancent pas encore');
  });
});
