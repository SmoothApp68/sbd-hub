/** @jest-environment node */
//
// 29/12/2026 — LA BARRE VIDE TROP LOURDE (specs/deltas/2026-12-29-barre-trop-lourde.md), maquette validée par Aurélien : la question avant la première série, la barre plus légère, les haltères, le retour.
// Le vrai chemin : la consigne, puis le plan, sur des séances INVENTÉES, pour plusieurs profils.
process.env.TZ = 'Europe/Paris';
['modele', 'palier', 'semaine', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const Faits = require('../../v2/js/faits.js');

const jour = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
const sain = (t) => (t === null || t === undefined ? t : String(t).replace(/[\u00a0\u202f]/g, ' '));
let nb = 0;
const CAT = {
  barre: { nom: 'Développé couché (barre)', equipement: 'barre', mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['pectoraux'] },
  halteres: { nom: 'Développé couché (haltères)', equipement: 'haltere', mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['pectoraux'] },
  un_bras: { nom: 'Développé couché un bras (haltère)', equipement: 'haltere_seul', unilateral: true, mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['pectoraux'] },
  par_jambe: { nom: 'Fentes (haltères)', equipement: 'haltere', unilateral: true, mesure: 'charge_reps', polyarticulaire: true, muscles_primaires: ['quadriceps'] }
};
const groupe = (slug, series, i, vise) => ({ seance: { id: 'H' + i, debut: jour(i), gestes: vise ? [{ geste: 'calage_question', slug, vise }] : [] }, series: series.map(([c, r, e]) => ({ id: 'r' + (++nb), rang: nb, session_id: 'H' + i, exercise_slug: slug, charge_kg: c, reps: r,
  ressenti: e || null, type_serie: 'travail', validee_a: jour(i) })) });
// `passe` : [[[charge, reps, effort], …], …], une liste par séance.
function seance(slug, passe, o) {
  o = Object.assign({ zone: 'hypertrophie', debutant: true, objectif: 'muscle', barre: 20, barres: {}, gestes: [], opt: {}, faites: 0 }, o || {});
  M.brancherBarreDeLaSalle(() => o.barre);
  const H = passe.map((s, i) => groupe(slug, s, i, o.vise)), debut = o.debut || jour(passe.length);
  let n = 0, se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: () => 'q' + (++n) }), slug, () => 'q' + (++n), { series: 3, reps_visees: 10 });
  o.gestes.forEach((g) => { se = S.noterGeste(se, g); });
  const opt = Object.assign({ slug, mesure: 'charge_reps', equipement: CAT[slug].equipement, reglage: 'normal', intention: 'progresser', edition: false, objectif: o.objectif, debutant: o.debutant, zonePlan: o.zone, seancesSousConsigne: [] }, o.opt);
  const c = M.consigneDExercice(H, {}, debut, opt);
  const e = { seance: { id: 'S', debut, edition: false, exercices: se.exercices, gestes: se.gestes }, consignes: { [slug]: c }, reglage: 'normal', paris: [], objectif: o.objectif, suites: {}, debutant: o.debutant,
    catalogue: CAT, barres: Object.assign({ declaree: false, freres: { barre: 'halteres' }, enAttente: {} }, o.barres) };
  const plan = T.planDeSeance(e), x = plan.exercices[0], v = T.verifierPlan(plan, e);
  expect(v.erreurs).toEqual([]);
  return { x, c: c.consigne, e, plan, b: x.carteBarre, titre: sain(x.demande.jaune[0]), gris: sain(x.demande.gris), gestes: x.carteBarre ? x.carteBarre.gestes.map((g) => sain(g.texte)) : null };
}
afterAll(() => M.brancherBarreDeLaSalle(null));

const PROFILS = [['débutant, muscle', {}], ['débutant, force et muscle', { objectif: 'les_deux' }], ['débutant, forme', { objectif: 'forme' }], ['plus d’un an, muscle', { debutant: false }], ['65 ans et plus', { debutant: false, opt: { plus65: true, protegee: true } }]];

describe('avant la première série', () => {
  test.each(PROFILS)('⚠️ %s : 20 kg × 5 puis 4 la dernière fois, le titre dit pourquoi et la question se pose', (nom, o) => {
    const r = seance('barre', [[[20, 5], [20, 4]]], o);
    expect(r.titre).toBe('20 kg, c’était trop lourd');
    expect(r.gris).toBe('La dernière fois : 5 et 4 reps. Je vise 9 à 12.');
    expect(r.b.titre).toBe('Ta salle a une barre plus légère ?');
    expect(r.gestes).toEqual(['Oui, 15 kg', 'Oui, 10 kg', 'Non, pas plus légère', 'Garder la barre de 20 kg']);
    expect(r.x.file.carte).toBe('calage');
  });
  test('⚠️ en Force aussi, dans sa zone : 1 rep n’y est pas, 3 y sont', () => {
    [true, false].forEach((debutant) => {
      expect(seance('barre', [[[20, 1], [20, 1]]], { zone: 'lourd', objectif: 'force', debutant }).gris).toBe('La dernière fois : 1 et 1 reps. Je vise 3 à 5.');
      expect(seance('barre', [[[20, 3], [20, 3]]], { zone: 'lourd', objectif: 'force', debutant }).b).toBeNull();
    });
  });
  test('⚠️ sans zone fixée : les reps que la recherche visait, puis la barre plus légère descend pour de bon', () => {
    [[[20, 5, 'reste_0'], [20, 4, 'reste_0']], [[20, 0], [20, 0]], [[20, 2], [20, 1]]].forEach((s) => {
      const o = { zone: null, vise: 10, opt: { zoneEcrite: 'hypertrophie' } };
      expect(seance('barre', [s], o).titre).toBe('20 kg, c’était trop lourd');
      const r = seance('barre', [s], Object.assign({ barre: 15, barres: { declaree: true } }, o));
      expect([r.b, !(r.x.lignes[0].charge >= 20)]).toEqual([null, true]);
      if (s[0][1] === 5) expect(r.titre).toBe('≈ 17,5 kg × 9');   // 20 kg × 5 à fond : 17,5 kg suffisent, comme l'essai suivant l'aurait dit
      if (s[0][1] === 2) expect(r.titre).toMatch(/15 kg × 9$/);
    });
    expect(sain(seance('barre', [[[20, 0], [20, 0]]], { zone: null, vise: 10, barre: 15, barres: { declaree: true } }).x.calage.libelles.titre)).toBe('Essai 1 : 15 kg × 10');
    // des séries de 5 choisies à la barre vide, sans recherche : la règle de charge les lit comme du lourd, la barre n'est pas « trop lourde »
    expect(seance('barre', [[[20, 5], [20, 5]]], { zone: null, opt: { zoneEcrite: 'hypertrophie' } }).b).toBeNull();
  });
  test('⚠️ à 0 rep : la même question', () => {
    const r = seance('barre', [[[20, 0], [20, 0]]]);
    expect(r.titre).toBe('20 kg, c’était trop lourd');
    expect(r.gris).toBe('La dernière fois : aucune rep. Je vise 9 à 12.');
  });
  test('⚠️ deux reps manquantes ne font pas une barre trop lourde ; deux séances sans gain, si', () => {
    expect(seance('barre', [[[20, 7], [20, 7]]]).b).toBeNull();
    expect(seance('barre', [[[20, 7], [20, 7]], [[20, 7], [20, 7]]]).b).toBeTruthy();
  });
  test('⚠️ une barre déjà tenue : un jour sans ne pose rien, deux de suite si', () => {
    const tenu = [[20, 10], [20, 10]], rate = [[20, 4], [20, 3]];
    expect(seance('barre', [tenu, rate]).b).toBeNull();
    expect(seance('barre', [tenu, rate, rate]).b).toBeTruthy();
  });
  test('jamais quand il reste des disques à enlever, ni après une première série, ni une fois la barre gardée', () => {
    expect(seance('barre', [[[40, 5], [40, 4]]]).b).toBeNull();
    const garde = seance('barre', [[[20, 5], [20, 4]]], { gestes: [{ geste: 'barre_gardee', slug: 'barre' }] });
    expect(garde.b).toBeNull();
    expect(garde.titre).toBe('20 kg × 5');
  });
  test('⚠️ « Ma salle » dit déjà le poids de la barre : plus de question, les haltères ; sans haltères possibles, rien', () => {
    const r = seance('barre', [[[20, 5], [20, 4]]], { barres: { declaree: true } });
    expect(r.b.titre).toBeNull();
    expect(r.gestes).toEqual(['Prendre des haltères', 'Garder la barre de 20 kg']);
    expect(seance('barre', [[[20, 5], [20, 4]]], { barres: { declaree: true, freres: {} } }).b).toBeNull();
    expect(seance('barre', [[[20, 5], [20, 4]]], { barres: { freres: {} } }).gestes[0]).toBe('Oui, 15 kg');
  });
});

describe('une barre plus légère', () => {
  test.each(PROFILS)('⚠️ %s : dès qu’elle est dite, le titre et les cases descendent', (nom, o) => {
    const r = seance('barre', [[[20, 1], [20, 1]]], Object.assign({ barre: 15, barres: { declaree: true } }, o));
    expect(r.b).toBeNull();
    expect(r.titre).toBe('15 kg × 9');
    expect(r.gris).toBe('La barre de 15 kg, sans disque.');
    expect(r.x.lignes.map((l) => l.charge)).toEqual([15, 15, 15]);
  });
});

describe('les haltères à la place', () => {
  const pris = { geste: 'barre_halteres', slug: 'barre', vers: 'halteres' };
  test('⚠️ « Les prochaines fois aussi ? » jusqu’à la réponse', () => {
    const r = seance('halteres', [], { gestes: [pris] });
    expect(r.b.titre).toBe('Les prochaines fois aussi ?');
    expect(sain(r.b.gris)).toBe('Pas de barre plus légère que 20 kg : on prend les haltères.');
    expect(r.gestes).toEqual(['Oui, changer ma routine', 'Juste aujourd’hui']);
    ['barre_routine', 'barre_aujourdhui'].forEach((geste) => expect(seance('halteres', [], { gestes: [pris, { geste, slug: 'barre', vers: 'halteres' }] }).b).toBeNull());
  });
  test('⚠️ aucune routine ne porte la barre (séance libre) : « changer ma routine » ne se demande pas ; routines pas encore lues : la question reste', () => {
    expect(seance('halteres', [], { gestes: [pris], barres: { aChanger: { barre: false } } }).b).toBeNull();
    expect(seance('halteres', [], { gestes: [pris], barres: { aChanger: { barre: true } } }).b).toBeTruthy();
    expect(seance('halteres', [], { gestes: [pris], barres: { aChanger: {} } }).b).toBeTruthy();
  });
  test('la charge à taper reste demandée en même temps, débutant ou non', () => {
    [true, false].forEach((debutant) => {
      const r = seance('halteres', [], { gestes: [pris], debutant });
      expect(r.x.calage.demandeHabituelle).toBe(true);
      expect(r.b.quoi).toBe('suite');
    });
  });
});

describe('le retour à la barre', () => {
  const attente = (o) => ({ enAttente: { halteres: Object.assign({ barre: 'barre', routines: ['R'], refuseLe: null, avant: null }, o || {}) } });
  const PRETE = [[[20, 10, 'reste_1'], [20, 10, 'reste_1'], [20, 10, 'reste_1']]];
  test.each(PROFILS)('⚠️ %s : la paire vaut la barre et toutes les séries tiennent la zone', (nom, o) => {
    const r = seance('halteres', PRETE, Object.assign({ barres: attente() }, o));
    expect(r.b.titre).toBe('Tu es prêt pour la barre');
    expect(sain(r.b.detail)).toBe('Tes deux haltères pèsent autant qu’elle : 20 kg.');
    expect(r.gestes).toEqual(['Repasser à la barre', 'Rester aux haltères']);
  });
  test('⚠️ jamais avant : plus léger, une série sous la zone, ou sans que la barre attende', () => {
    expect(seance('halteres', [[[18, 10, 'reste_1'], [18, 10, 'reste_1']]], { barres: attente() }).b).toBeNull();
    expect(seance('halteres', [[[20, 10, 'reste_1'], [20, 8, 'reste_1']]], { barres: attente() }).b).toBeNull();
    expect(seance('halteres', PRETE).b).toBeNull();
  });
  test('⚠️ un bras à la fois : 10 kg par bras valent la barre de 20 kg ; une fente aux deux haltères est déjà notée en paire', () => {
    const dix = [[[10, 10, 'reste_1'], [10, 10, 'reste_1'], [10, 10, 'reste_1']]], avec = (slug) => ({ barres: { enAttente: { [slug]: { barre: 'barre', routines: ['R'], refuseLe: null, avant: null } } } });
    expect(sain(seance('un_bras', dix, avec('un_bras')).b.detail)).toBe('Tu tiens 10 kg par bras, la barre pèse 20 kg.');
    expect(seance('par_jambe', dix, avec('par_jambe')).b).toBeNull();
    expect(sain(seance('par_jambe', PRETE, avec('par_jambe')).b.detail)).toBe('Tes deux haltères pèsent autant qu’elle : 20 kg.');
    // Le catalogue du plan, dans l'app, porte ce champ : sans lui le plan ne peut pas le savoir.
    const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(app.slice(app.indexOf('catalogue[slug] = { equipement: Moteur.equipementEffectif(')).slice(0, 1200)).toContain('unilateral: f.unilateral === true');
  });
  test('⚠️ la barre a raté au retour : il faut plus lourd aux haltères que la dernière fois', () => {
    expect(seance('halteres', PRETE, { barres: attente({ avant: 20 }) }).b).toBeNull();
    const r = seance('halteres', [[[22, 10, 'reste_1'], [22, 10, 'reste_1']]], { barres: attente({ avant: 20 }) });
    expect(sain(r.b.detail)).toBe('Tes deux haltères pèsent 22 kg, la barre 20 kg.');
  });
  test('« Rester aux haltères » : quatre semaines sans la question', () => {
    expect(seance('halteres', PRETE, { barres: attente({ refuseLe: jour(0) }) }).b).toBeNull();
    expect(seance('halteres', PRETE, { barres: attente({ refuseLe: new Date(Date.parse(jour(1)) - 29 * 864e5).toISOString() }) }).b).toBeTruthy();
  });
  test('⚠️ repassée à la barre : ce qu’elle avait donné avant ne dit plus rien, on cherche barre vide', () => {
    [[[20, 0], [20, 0]], [[20, 5], [20, 4]]].forEach((avant) => {
      const r = seance('barre', [avant], { opt: { barreRevenue: true } });
      expect(r.b).toBeNull();
      expect(sain(r.x.calage.libelles.titre)).toBe('Essai 1 : 20 kg × 10');
      expect(sain(r.x.calage.libelles.pourquoi)).toMatch(/^La barre vide, pour commencer\./);
    });
  });
});

describe('les gestes, relus d’une séance à l’autre', () => {
  const F = Faits.creer ? Faits.creer() : Faits;
  const corpus = (gestes, series) => {
    const seances = gestes.map((g, i) => ({ id: 'S' + i, debut: jour(i), fin: jour(i), statut: 'terminee', gestes: g }));
    const lignes = (series || []).map(([i, slug, c, r], n) => ({ id: 'l' + n, session_id: 'S' + i, exercise_slug: slug, rang: n, charge_kg: c, reps: r, type_serie: 'travail', validee_a: jour(i) }));
    return { seances, series: lignes, exercices: [], seriesDe: (id) => lignes.filter((l) => l.session_id === (id && id.id ? id.id : id)), catalogue: () => CAT };
  };
  const oui = { geste: 'barre_routine', slug: 'barre', vers: 'halteres', routines: ['R'] };
  test('⚠️ la barre attend après « Oui », plus après « Annuler » ni après le retour', () => {
    expect(F.barreEnAttente(corpus([[oui]]), 'halteres')).toEqual({ barre: 'barre', routines: ['R'], refuseLe: null, avant: null });
    expect(F.barreEnAttente(corpus([[oui, { geste: 'barre_aujourdhui', slug: 'barre', vers: 'halteres' }]]), 'halteres')).toBeNull();
    expect(F.barreEnAttente(corpus([[oui], [{ geste: 'barre_revenue', slug: 'halteres', vers: 'barre' }]]), 'halteres')).toBeNull();
    expect(F.barreEnAttente(corpus([[oui], [{ geste: 'barre_refusee', slug: 'halteres', vers: 'barre' }]]), 'halteres').refuseLe).toBe(jour(1));
  });
  test('⚠️ ratée au retour, elle attend de nouveau, avec ce que les haltères pesaient alors', () => {
    const c = corpus([[oui], [], [{ geste: 'barre_revenue', slug: 'halteres', vers: 'barre' }], [oui]], [[0, 'halteres', 12, 10], [1, 'halteres', 20, 10], [2, 'barre', 20, 4]]);
    expect(F.barreEnAttente(c, 'halteres').avant).toBe(20);
  });
  test('⚠️ « revenue » jusqu’à sa première séance', () => {
    const rev = [{ geste: 'barre_revenue', slug: 'halteres', vers: 'barre' }];
    expect(F.barreRevenue(corpus([[oui], rev], [[0, 'barre', 20, 4]]), 'barre', null)).toBe(true);
    expect(F.barreRevenue(corpus([[oui], rev, []], [[0, 'barre', 20, 4], [2, 'barre', 20, 9]]), 'barre', null)).toBe(false);
    expect(F.barreRevenue(corpus([[oui]], [[0, 'barre', 20, 4]]), 'barre', { id: 'S9', debut: jour(9), gestes: rev })).toBe(true);
  });
  test('⚠️ « Refaire mon programme » ne ramène pas une barre que des haltères remplacent', () => {
    expect(F.sansLesBarresQuittees(corpus([[oui]]), { barre: 1, halteres: 2 })).toEqual({ halteres: 2 });
    expect(F.sansLesBarresQuittees(corpus([[]]), { barre: 1, halteres: 2 })).toEqual({ barre: 1, halteres: 2 });
  });
  test('« Annuler » le remplacement efface aussi son geste', () => {
    let n = 0; const uid = () => 'z' + (++n);
    let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: uid }), 'barre', uid, { series: 2 });
    const ancien = se.exercices[0];
    se = S.noterGeste(se, { geste: 'barre_halteres', slug: 'barre', vers: 'halteres' });
    se = S.noterGeste(se, { geste: 'remplacement', slug: 'barre', vers: 'halteres' });
    se = S.remplacerExercice(se, 0, 'halteres', uid, null, 10);
    se = S.defaireLeRemplacement(se, 0, ancien);
    expect(se.gestes).toEqual([]);
    expect(se.exercices[0].exercise_slug).toBe('barre');
  });
});

describe('« Repasser à la barre » (30/12/2026)', () => {
  test('⚠️ un an et plus : pas de « charge habituelle ? », on part de la barre vide', () => {
    const r = seance('barre', [[[20, 2], [20, 1]]], { debutant: false, opt: { barreRevenue: true } });
    expect(r.x.calage.demandeHabituelle).toBe(false);
    expect(r.x.calage.suivante.charge).toBe(20);
  });
});
