/** @jest-environment node */
//
// 26/12/2026 — LES TENUES DE FORCE (specs/deltas/2026-12-26-la-planche.md) : le gainage en secondes, la version plus dure, l'essai (la ligne sous les reps : `v2-poids-du-corps-bornes`).
process.env.TZ = 'Europe/Paris';

const Mo = require('../../v2/js/modele.js');
['semaine', 'profil', 'palier', 'periode'].forEach((m) => require('../../v2/js/' + m + '.js'));
const M = require('../../v2/js/moteur.js');
require('../../v2/js/figure.js');
const Te = require('../../v2/js/tenues.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const sp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const JOUR = '2026-12-26T10:00:00Z';
const il = (j) => new Date(Date.parse(JOUR) - j * 86400000).toISOString();
const passees = (...l) => l.map(([j, ...durees]) => ({ debut: il(j), durees }));
const jour = (p, extra) => Te.duJour(Object.assign({ passees: p, aujourdHui: JOUR, n: 3, seuil: 30, routine: 30, repart: false, ouvre: true, reglage: 'normal', cote: false }, extra || {}));

const fiche = (slug, nom, echelle, rang, extra) => Object.assign({ slug, nom, equipement: 'aucun', charge: 'aucune', mesure: 'temps', nature: 'force', famille: 'tronc', muscles_primaires: ['abdominaux'],
  mouvement: echelle === 'planche' ? 'gainage' : 'gainage_lateral', echelle, echelle_rang: rang, echelle_seuil_s: 30 }, extra || {});
const INDEX = {};
[fiche('planche_genoux', 'Gainage sur les Genoux', 'planche', 1), fiche('planche', 'Gainage', 'planche', 2), fiche('gainage_coudes_en_avant', 'Gainage Coudes en Avant', 'planche', 3),
  fiche('planche_laterale', 'Gainage Latéral', 'planche_laterale', 2), fiche('planche_laterale_jambe_levee', 'Gainage Latéral Jambe Levée', 'planche_laterale', 3),
  fiche('l_sit_groupe', 'L-Sit Groupé', 'l_sit', 1, { nature: 'habilete', habilete: true }), fiche('l_sit', 'L-Sit', 'l_sit', 2, { nature: 'habilete', habilete: true })
].forEach((f) => { INDEX[f.slug] = f; });

describe('ce que le coach demande', () => {
  test('sous le seuil : la moyenne tenue, puis le pas de 5 s au-dessus, jamais plus que le seuil', () => {
    expect(jour(passees([4, 20, 18, 15])).vises).toEqual([20, 20, 20]);       // moyenne 17,7
    expect(jour(passees([4, 20, 20, 20])).vises).toEqual([25, 25, 25]);
    expect(jour(passees([4, 45, 29, 20])).vises).toEqual([30, 30, 30]);       // moyenne au-dessus du seuil, une série dessous : le seuil
  });
  test('tenu partout : les mêmes durées ou plus, jamais une demande qui monte sans fin', () => {
    const d = jour(passees([4, 45, 40, 35]));
    expect([d.vises, sp(Te.titre(d))]).toEqual([[45, 40, 35], '45 s ou plus']);
  });
  test('première fois : la durée de la routine ; 10 s quand la version d’en dessous est déjà faite', () => {
    expect(jour([]).vises).toEqual([30, 30, 30]);
    expect(jour([], { repart: true }).vises).toEqual([10, 10, 10]);
    expect(jour([], { routine: null }).vises).toEqual([10, 10, 10]);
  });
  test('« deux séances de suite » : une seule ne suffit pas, sauf en Franc ; une coupure de plus de 28 jours remet à zéro ; une seule série n’ouvre rien', () => {
    expect(jour(passees([4, 32, 31, 30])).acquise).toBe(false);
    expect(jour(passees([4, 32, 31, 30]), { reglage: 'franc' }).acquise).toBe(true);
    expect(jour(passees([8, 30, 30, 30], [4, 32, 31, 30])).acquise).toBe(true);
    expect(jour(passees([8, 30, 30, 29], [4, 32, 31, 30])).acquise).toBe(false);
    expect(jour(passees([44, 30, 30, 30], [4, 32, 31, 30])).acquise).toBe(false);
    expect(jour(passees([44, 30, 30, 30], [40, 32, 31, 30])).acquise).toBe(false);
    expect(jour(passees([8, 30, 30, 30], [4, 40])).acquise).toBe(false);
  });
  test('« + Série » : ni la demande ni la carte ne tombent (relecture du 26/12)', () => {
    const d = jour(passees([8, 35, 32, 30], [4, 45, 40, 35]), { n: 4 });
    expect([d.vises, d.acquise]).toEqual([[45, 40, 35, 35], true]);
    expect(sp(Te.carteTitre(d))).toBe('30 s sur toutes tes séries, deux séances de suite.');
  });
  test('après une coupure : la plus courte tenue, seuil au plus, et le « Pourquoi » le dit', () => {
    const d = jour(passees([200, 60, 60, 60]));
    expect([d.vises, d.acquise, sp(Te.titre(d))]).toEqual([[30, 30, 30], false, '30 s par série']);
    expect(jour(passees([40, 25, 22, 18])).vises).toEqual([15, 15, 15]);
    expect(sp(Te.pourquoi(d))).toContain('Je repars de ta tenue la plus courte, 30 s au plus.');
  });
  test('« un peu plus que ta moyenne » seulement quand c’est vrai ; une routine à une série ne promet pas la carte', () => {
    expect(sp(Te.pourquoi(jour(passees([4, 45, 45, 29]))))).toContain('Je vise 30 s sur chaque série.');
    expect(sp(Te.pourquoi(jour(passees([4, 20, 18, 15]))))).toContain('Je vise un peu plus que ta moyenne');
    expect(Te.dit(jour(passees([4, 20]), { n: 1 }))).toBeNull();
  });
  test('d’office ou non : 65 ans et plus jamais ; débutant et Forme seulement depuis la version facile', () => {
    expect(Te.plusDurDOffice({ premierRang: true, plus65: true, protegee: true })).toBe(false);
    expect(Te.plusDurDOffice({ premierRang: true, plus65: false, protegee: true })).toBe(true);
    expect(Te.plusDurDOffice({ premierRang: false, plus65: false, protegee: true })).toBe(false);
    expect(Te.plusDurDOffice({ premierRang: false, plus65: false, protegee: false })).toBe(true);
  });
  test('ce qui n’est pas ouvert n’est pas promis ; la convention est dite comme telle', () => {
    expect(sp(Te.dit(jour(passees([4, 20, 18, 15]))))).toBe('3 × 30 s, deux séances de suite : je te propose plus dur.');
    expect(Te.dit(jour(passees([4, 20, 18, 15]), { ouvre: false }))).toBeNull();
    expect(sp(Te.dit(jour([], { cote: true })))).toBe('Première fois ici. Tiens plus longtemps si tes hanches restent hautes.');
    expect(sp(Te.pourquoi(jour(passees([4, 45, 40, 35]))))).toContain('un repère de coachs, pas une règle prouvée');
  });
});

describe('la famille : une tenue de force n’est pas une figure', () => {
  test('le gainage est une tenue, le L-sit une figure, jamais les deux', () => {
    const lit = (s) => [Mo.estUneTenueDeForce(INDEX, s), Mo.estUneFigure(INDEX, s)];
    expect(lit('planche')).toEqual([true, false]);
    expect(lit('l_sit')).toEqual([false, true]);
    expect(Mo.tenueDeForce(INDEX, 'planche_laterale')).toEqual({ seuil: 30, premierRang: false, cote: true });
    expect(Mo.tenueDeForce(INDEX, 'l_sit')).toBeNull();
  });
  test('sans l’échelle en base (avant la migration) : rien ne change, ni tenue ni figure', () => {
    const sans = { planche: Object.assign({}, INDEX.planche, { echelle: null, echelle_rang: null, echelle_seuil_s: null }) };
    expect([Mo.estUneTenueDeForce(sans, 'planche'), Mo.estUneFigure(sans, 'planche')]).toEqual([false, false]);
  });
});

let nId = 0;
const seanceDe = (slug) => S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: () => 'l' + (++nId) }), slug, () => 'l' + (++nId), { series: 3 });
function entrees(se, slug, faits, extra) {
  const m = Mo.marcheSuivante(INDEX, slug);
  return Object.assign({
    seance: { id: 'S1', debut: JOUR, edition: false, exercices: se.exercices, gestes: se.gestes || [] }, consignes: {}, reglage: 'normal', paris: [], suites: {}, catalogue: INDEX, intention: 'progresser', modes: {},
    lestReponse: null, echelles: !m ? {} : { [slug]: { marche: m, nomCible: INDEX[m.cible[0]].nom, aide: false, cibleHabilete: false, cibleFaiteLe: null } }, marcheReponses: {}, essaisDeMarche: { seances: { 'planche|gainage_coudes_en_avant': ['Dos', 'Haut'] }, retours: {} },
    tenues: { [slug]: Object.assign({ passees: faits, seuil: 30, repart: false, cote: false, dOffice: true }) }
  }, extra || {});
}
const erreurs = (p, e) => T.verifierPlan(p, e).erreurs;
const ACQUIS = passees([8, 35, 32, 30], [4, 45, 40, 35]);

describe('dans le plan (I325)', () => {
  test('la carte : ses mots, son image, et la ligne grise se tait', () => {
    const e = entrees(seanceDe('planche'), 'planche', ACQUIS), p = T.planDeSeance(e), x = p.exercices[0];
    expect(sp(x.tenir.titre)).toBe('45 s ou plus');
    expect(x.tenir.dit).toBeNull();
    expect(x.lignes.map((l) => l.prerempli.duree_s)).toEqual([45, 40, 35]);
    expect(sp(x.carteMarche.titre)).toBe('30 s sur tes 3 séries, deux séances de suite.');
    expect(sp(x.carteMarche.detail)).toBe('Même gainage, coudes avancés sous ton nez : bien plus dur. Tu tiendras moins longtemps, c’est normal.');
    expect(x.carteMarche).toMatchObject({ oui: 'Essayer Coudes en Avant', non: 'Rester au Gainage', voir: 'Voir comment faire', cible: 'gainage_coudes_en_avant', tenue: true });
    expect(erreurs(p, e)).toEqual([]);
  });
  test.each([['une réponse déjà donnée', { marcheReponses: { planche: 'non' } }], ['la version plus dure faite il y a peu', { recente: true }], ['pas d’office', { dOffice: false }]])('pas de carte : %s', (_, q) => {
    const e = entrees(seanceDe('planche'), 'planche', ACQUIS, q.marcheReponses ? { marcheReponses: q.marcheReponses } : {});
    if (q.recente) e.echelles.planche.cibleFaiteLe = il(6);
    if (q.dOffice === false) e.tenues.planche.dOffice = false;
    const p = T.planDeSeance(e);
    expect(p.exercices[0].carteMarche).toBeNull();
    expect(p.exercices[0].tenir.dit).toBeNull();      // ni carte, ni promesse de carte
    expect(erreurs(p, e)).toEqual([]);
  });
  test('la version plus dure est déjà dans la séance : ni carte, ni promesse', () => {
    const se = S.ajouterExercice(seanceDe('planche'), 'gainage_coudes_en_avant', () => 'l' + (++nId), { series: 3 });
    const e = entrees(se, 'planche', passees([4, 20, 18, 15])), x = T.planDeSeance(e).exercices[0];
    expect([x.carteMarche, x.tenir.dit]).toEqual([null, null]);
  });
  test('une série de recul ne porte pas la durée, et la garde reste muette', () => {
    const se = seanceDe('planche');
    se.exercices[0].series[1].type_serie = 'recul';
    const e = entrees(se, 'planche', ACQUIS), p = T.planDeSeance(e);
    expect(p.exercices[0].tenir.vises.length).toBe(p.exercices[0].lignes.filter((l) => l.type === 'travail').length);
    expect(erreurs(p, e)).toEqual([]);
  });
  test('l’entretien : aucune durée demandée', () => {
    const e = entrees(seanceDe('planche'), 'planche', ACQUIS, { intention: 'entretien' }), p = T.planDeSeance(e);
    expect([p.exercices[0].tenir, p.exercices[0].carteMarche]).toEqual([null, null]);
  });
  test('la garde voit une série qui ne porte pas la durée dite, et une carte sans droit', () => {
    const e = entrees(seanceDe('planche'), 'planche', ACQUIS);
    const a = T.planDeSeance(e); a.exercices[0].lignes[1].prerempli.duree_s = 90;
    expect(erreurs(a, e).join(' ')).toContain('I325 — exercice 0 (planche) : les séries ne portent pas');
    const b = T.planDeSeance(e); e.tenues.planche.dOffice = false;
    expect(erreurs(b, e).join(' ')).toContain('I325 — exercice 0 (planche) : la carte');
  });
});

describe('l’essai, à la place des séries restantes', () => {
  const essai = () => S.essayerMarche(seanceDe('planche'), 0, 'gainage_coudes_en_avant', () => 'l' + (++nId), { bas: 10, nomDepart: 'Gainage', secondes: true });
  const planDe = (se) => { const e = entrees(se, 'gainage_coudes_en_avant', [], { echelles: {} }); return { e, p: T.planDeSeance(e) }; };
  const tenir = (se, k, s) => S.valider(S.modifierSerie(se, 0, k, { duree_s: s }), 0, k, new Date(JOUR));
  test('la version neuve part de 10 s, et le dit', () => {
    const se = essai();
    expect(se.exercices[0].exercise_slug).toBe('gainage_coudes_en_avant');
    const { e, p } = planDe(se), x = p.exercices[0];
    expect(x.tenir.vises).toEqual([10, 10, 10]);
    expect(sp(x.essaiMarche.texte)).toBe('Gainage remplacé pour aujourd’hui.');
    expect(erreurs(p, e)).toEqual([]);
  });
  test('la version plus dure déjà faite il y a longtemps : on repart de la plus courte', () => {
    const se = essai(), e = entrees(se, 'gainage_coudes_en_avant', passees([40, 25, 22, 20])), x = T.planDeSeance(e).exercices[0];
    expect(x.tenir.vises).toEqual([20, 20, 20]);
    expect(sp(x.tenir.titre)).toBe('20 s par série');
  });
  test('8 s à la première : la même version en moins dur d’abord, revenir est un geste', () => {
    const { e, p } = planDe(tenir(essai(), 0, 8));
    expect(sp(p.exercices[0].essaiMarche.repli.texte)).toBe('8 s, c’est court. Avance les coudes de moitié.');
    expect(erreurs(p, e)).toEqual([]);
  });
  test('tenue partout : la fin demande où la garder', () => {
    const { e, p } = planDe(tenir(tenir(tenir(essai(), 0, 14), 1, 12), 2, 11));
    const f = p.exercices[0].essaiMarche.fin;
    expect([f.titre, f.note].concat(f.choix.map((c) => c.texte + (c.conseil ? ' *' : ''))).map(sp)).toEqual(['Gainage Coudes en Avant à la place de Gainage ?',
      '14 s, 12 s et 11 s aujourd’hui. C’est le même exercice, en plus dur.', 'Juste aujourd’hui', 'Seulement dans « Dos »', 'Dans « Dos » et « Haut » *']);
    expect(erreurs(p, e)).toEqual([]);
  });
});
