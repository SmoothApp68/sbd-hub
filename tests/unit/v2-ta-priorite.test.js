// tests/unit/v2-ta-priorite.test.js
//
// « Ta priorité », les tractions (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite.md) : ce que « oui » change dans les séances, ce qu'« Arrêter » rend, les reps
// du chemin, et ce que l'écran dit.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles', 'priorite']
  .forEach((m) => require('../../v2/js/' + m + '.js'));
const P = window.THPriorite, R = window.THRoutines, Moteur = window.THMoteur;
const fiche = (slug, equipement, prim, sec, o) => Object.assign({ slug, nom: slug, mesure: 'charge_reps', charge: 'machine', equipement, muscles_primaires: prim, muscles_secondaires: sec, muscles_stabilisateurs: [], mouvement: null, actif: true }, o);
const tirage = { mouvement: 'tirage_vertical' };
const cat = {};
[fiche('tractions', 'aucun', ['grand_dorsal'], ['biceps'], Object.assign({ mesure: 'reps', charge: 'aucune' }, tirage)),
  fiche('traction_assistee', 'machine', ['grand_dorsal'], ['biceps'], Object.assign({ charge: 'assistance' }, tirage)),
  fiche('tractions_elastique', 'elastique', ['grand_dorsal'], ['biceps'], Object.assign({ charge: 'assistance' }, tirage)),
  fiche('traction_negative', 'aucun', ['grand_dorsal'], ['biceps'], { mesure: 'reps', charge: 'aucune' }),
  fiche('tirage_poitrine_poulie', 'poulie', ['grand_dorsal'], ['biceps'], tirage),
  fiche('developpe_couche_barre', 'barre', ['pectoraux'], ['triceps', 'deltoide_anterieur'], { charge: 'libre' }),
  fiche('developpe_couche_haltere', 'halteres', ['pectoraux'], ['triceps', 'deltoide_anterieur'], { charge: 'libre' }),
  fiche('rowing_poulie_assis', 'poulie', ['haut_du_dos'], ['biceps']),
  fiche('curl_biceps_haltere', 'halteres', ['biceps'], []), fiche('elevation_laterale_haltere', 'halteres', ['deltoide_lateral'], []),
  fiche('extension_triceps_poulie_haute', 'poulie', ['triceps'], []), fiche('tapis', 'cardio', [], [], { mesure: 'temps' }),
  fiche('squat_barre', 'barre', ['quadriceps'], ['fessiers'], { charge: 'libre' }), fiche('leg_curl_allonge_machine', 'machine', ['ischio_jambiers'], [])
].forEach((x) => { cat[x.slug] = x; });

const l = (slug, n, reps, o) => Object.assign({ id: 'id-' + slug, exercise_slug: slug, repos_cible_s: 90, groupe_superset: null, note: null, zone: null,
  series: Array.from({ length: n }, () => R.enSaisie({ type_serie: 'travail', reps_visees: reps })) }, o);
const rt = (nom, ...exercices) => ({ id: nom, nom, dossier: 'Mon programme', exercices });
const semaine = () => [
  rt('Haut A', l('tirage_poitrine_poulie', 3, 9), l('developpe_couche_haltere', 3, 9), l('rowing_poulie_assis', 3, 9), l('curl_biceps_haltere', 4, 12)),
  rt('Bas A', l('squat_barre', 3, 8)),
  rt('Haut B', l('traction_assistee', 3, 8), l('developpe_couche_haltere', 3, 9), l('elevation_laterale_haltere', 4, 15)),
  rt('Bas B', l('leg_curl_allonge_machine', 3, 10))];
const faits = (o) => Object.assign({ n: 1, protegee: false, plus65: false, barre: true, possible: () => true, catalogue: cat, priorites: ['tractions'], barreDevant: false, limiteS: null, dureeDe: null }, o);
const dit = (exercices) => exercices.map((e) => e.exercise_slug + ' ' + e.series.map((s) => s.reps).join(','));
const poser = (routines, o) => {
  const c = P.changements(routines, faits(o)), apres = routines.map((r) => { const s = c.seances.find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
  return { c, apres, ops: c.seances.map((s) => s.op) };
};

describe('ce que « oui » change', () => {
  test('la maquette validée : une traction réussie, but Muscle, quatre séances', () => {
    const { c, apres } = poser(semaine());
    expect(c.fois).toBe(2);
    expect(dit(apres[0].exercices)).toEqual(['tractions 1,1,1', 'traction_assistee 8,8,8', 'developpe_couche_haltere 9,9,9', 'rowing_poulie_assis 9,9,9', 'curl_biceps_haltere 12,12,12,12']);
    expect(dit(apres[2].exercices)).toEqual(['tractions 1,1,1', 'traction_assistee 8,8,8', 'developpe_couche_haltere 9,9,9', 'elevation_laterale_haltere 15,15,15,15']);
    expect(apres[1]).toEqual(semaine()[1]);
    expect(P.comparer(semaine()[0].exercices, apres[0].exercices)).toEqual([
      { slug: 'tractions', fois: '3\u00a0×\u00a01', avant: null, sens: 'plus', premier: true },
      { slug: 'traction_assistee', fois: '3\u00a0×\u00a08', avant: null, sens: 'plus', premier: false },
      { slug: 'tirage_poitrine_poulie', fois: '3\u00a0×\u00a09', avant: null, sens: 'moins', premier: false }]);
  });
  test('un second « oui » ne change rien : jamais deux fois les tractions', () => {
    const { apres } = poser(semaine());
    expect(P.changements(apres, faits()).seances).toEqual([]);
  });
  test('de 3 à 5 : la moitié du meilleur, la première série un peu plus haute', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => P.repsDuJour(n, 3, false))).toEqual([[1, 1, 1], [1, 1, 1], [2, 1, 1], [2, 2, 2], [3, 2, 2], null]);
    expect(P.repsDuJour(5, 3, true)).toEqual([1, 1, 1]);
  });
  test('zéro traction : l’aide, puis les descentes le second jour ; jamais une traction entière', () => {
    const { apres } = poser(semaine(), { n: 0 });
    expect(dit(apres[0].exercices)[0]).toBe('traction_assistee 8,8,8');
    expect(dit(apres[2].exercices).slice(0, 2)).toEqual(['traction_negative 3,3', 'traction_assistee 8,8,8']);
    expect(dit(apres[0].exercices).concat(dit(apres[2].exercices)).some((x) => /^tractions /.test(x))).toBe(false);
  });
  test('DISCRIMINANT — débutant, but Forme, 65 ans et plus : l’aide seule, même avec une traction ; ni descente', () => {
    const { apres } = poser(semaine(), { protegee: true });
    const tout = [].concat(...apres.map((r) => dit(r.exercices)));
    expect(tout.filter((x) => /^traction/.test(x))).toEqual(['traction_assistee 8,8,8', 'traction_assistee 8,8,8']);
  });
  test('but Force : après la barre lourde, jamais devant', () => {
    const s = [rt('A', l('developpe_couche_barre', 5, 5), l('tirage_poitrine_poulie', 3, 8)), rt('B', l('squat_barre', 5, 5))];
    expect(dit(poser(s, { barreDevant: true }).apres[0].exercices)[1]).toBe('tractions 1,1,1');
  });
  test('un échauffement écrit en tête reste devant ; un superset n’est jamais coupé en deux', () => {
    const s = [rt('A', l('tapis', 1, null), l('curl_biceps_haltere', 3, 12, { groupe_superset: 1 }), l('extension_triceps_poulie_haute', 3, 12, { groupe_superset: 1 }), l('tirage_poitrine_poulie', 3, 9))];
    const ex = poser(s).apres[0].exercices;
    expect(ex.map((e) => e.exercise_slug)).toEqual(['tapis', 'tractions', 'curl_biceps_haltere', 'extension_triceps_poulie_haute', 'traction_assistee']);
    expect([ex[1].groupe_superset, ex[2].groupe_superset === ex[3].groupe_superset]).toEqual([null, true]);
  });
  test('un seul jour qui tire : la seconde séance du haut reçoit les tractions seules', () => {
    const s = [rt('A', l('tirage_poitrine_poulie', 3, 9)), rt('B', l('squat_barre', 3, 8)), rt('C', l('developpe_couche_haltere', 3, 9))];
    const { apres, c } = poser(s);
    expect([c.fois, dit(apres[2].exercices)]).toEqual([2, ['tractions 1,1,1', 'developpe_couche_haltere 9,9,9']]);
    expect(poser([s[0], s[1]]).c.fois).toBe(1);
  });
  test('ce qui empêche se dit : pas de barre, pas d’aide pour un débutant, pas de séance du haut, six d’affilée', () => {
    const m = (r, o) => P.changements(r, faits(o)).manque;
    expect([m(semaine(), { barre: false }), m(semaine(), { protegee: true, possible: () => false }), m([semaine()[1]]), m(semaine(), { n: 6 })]).toEqual(['barre', 'aide', 'seances', 'fini']);
    ['barre', 'aide', 'seances', 'fini'].forEach((k) => expect(P.MANQUES[k]).toBeTruthy());
  });
  test('sans aide possible, la poulie reste et les descentes s’ajoutent', () => {
    const { apres } = poser(semaine().slice(0, 1), { possible: (s) => s === 'traction_negative' });
    expect(dit(apres[0].exercices).slice(0, 3)).toEqual(['tractions 1,1,1', 'traction_negative 3,3', 'tirage_poitrine_poulie 9,9,9']);
  });
});

describe('en séance : les reps écrites par le chemin', () => {
  const S = (jour, reps, note) => ({ seance: { id: 's' + jour, debut: '2026-12-' + jour + 'T10:00:00Z', statut: 'terminee', titre: 'Haut A' },
    series: reps.map((r, i) => ({ id: jour + '-' + i, type_serie: 'travail', charge_kg: null, reps: r, rang: i + 1, ressenti: note || null, exercise_slug: 'tractions', validee_a: '2026-12-' + jour + 'T10:0' + i + ':00Z' })) });
  const lu = (seances, o) => Moteur.consigneDExercice(seances, undefined, '2026-12-25T10:00:00Z', Object.assign({ slug: 'tractions', mesure: 'reps', objectif: 'muscle', equipement: 'poids_du_corps', intention: 'progresser', reglage: 'normal' }, o));
  const dite = (r) => [r.libelles.jaune.join('').replace(/\u00a0/g, ' '), r.consigne.ligne.vises, r.consigne.fondement.auCorps.cote];
  const sur = (n) => ({ chemin: { vises: P.repsDuJour(n, 3, false) } });
  test('DISCRIMINANT — deux séances de 1, 1, 1 : « 1 rep ou plus », jamais 2 partout ni « une version plus facile »', () => {
    const s = [S(18, [1, 1, 1]), S(22, [1, 1, 1])];
    expect(dite(lu(s, sur(1)))).toEqual(['1 rep ou plus', [1, 1, 1], null]);
    expect(lu(s, {}).consigne.fondement.auCorps.cote).toBe('facile');   // la règle générale, inchangée
  });
  test('après 2, 1, 1 : toujours 1 ; à 3, la première monte à 2 et les autres restent à 1', () => {
    expect(dite(lu([S(18, [1, 1, 1]), S(22, [2, 1, 1])], sur(2)))).toEqual(['1 rep ou plus', [1, 1, 1], null]);
    expect(dite(lu([S(18, [2, 1, 1]), S(22, [3, 1, 1])], sur(3)))).toEqual(['2 reps ou plus', [2, 1, 1], null]);
  });
  test.each([[3], [4], [5]])('⚠️ après une coupure, à %s d’affilée : une rep par série, même si le chemin en vise plus', (n) => {
    const avant = (j, reps) => { const g = S(1, reps); return Object.assign({}, g, { seance: Object.assign({}, g.seance, { id: 'v' + j, debut: '2026-10-' + j + 'T18:00:00.000Z' }) }); };
    const r = lu([avant('10', [n, 1, 1]), avant('14', [n, 1, 1])], sur(n));
    expect(r.consigne.etat).toMatch(/^reprise_/);
    expect(dite(r)[0]).toBe('1 rep par série');
    expect(r.libelles.gris).toMatch(/Pour reprendre, une rep propre par série\./);
  });
  test('la phrase et le « Pourquoi » disent le chemin', () => {
    const r = lu([S(22, [1, 1, 1])], sur(1));
    expect(r.libelles.gris).toMatch(/Si ta première série monte bien, ajoute une rep\./);
    expect(Moteur.pourquoiDuCorps(r.consigne)).toMatch(/ta priorité/);
  });
});

describe('la durée', () => {
  const dureeDe = (ex) => ex.reduce((t, e) => t + e.series.length * 180, 0);
  test('la séance tient : rien n’est retiré', () => {
    expect(poser(semaine(), { dureeDe, limiteS: 60 * 60 }).ops.map((o) => o.moins)).toEqual([[], []]);
  });
  test('DISCRIMINANT — elle déborde : des séries courtes en moins, jamais sous deux, jamais les tractions, l’aide ni un gros mouvement', () => {
    const { apres, ops } = poser(semaine(), { dureeDe, limiteS: 39 * 60 });
    expect(ops[0].moins.map((m) => m.s)).toEqual(['curl_biceps_haltere']);   // jamais le rowing : c'est du dos
    const large = semaine(); large[1].exercices.push(l('curl_biceps_haltere', 6, 12));
    const p = poser(large, { dureeDe, limiteS: 39 * 60 });
    expect(p.ops[0].moins).toEqual([{ s: 'curl_biceps_haltere', de: 4, a: 2 }]);
    expect(dit(p.apres[0].exercices).filter((x) => !/^curl/.test(x))).toEqual(dit(apres[0].exercices).filter((x) => !/^curl/.test(x)));
  });
});

describe('« Arrêter » rend les séances d’avant', () => {
  const sansIds = (r) => R.signatureDesExercices(r.exercices);
  const rendre = (apres, ops) => apres.map((r) => { const s = P.retours(apres, ops).find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
  test.each([[0], [1], [2], [4]])('à %i traction(s), à l’identique, même après un passage par la base', (n) => {
    const large = semaine(); large[1].exercices.push(l('curl_biceps_haltere', 6, 12)); large[0].exercices[0].note = 'prise large';
    const { apres, ops } = poser(large, { n, dureeDe: (ex) => ex.reduce((t, e) => t + e.series.length * 180, 0), limiteS: 39 * 60 });
    expect(rendre(apres, JSON.parse(JSON.stringify(ops))).map(sansIds)).toEqual(large.map(sansIds));
  });
  test('des tractions déjà là (3 × 5) reviennent telles quelles', () => {
    const s = [rt('A', l('developpe_couche_haltere', 3, 9), l('tractions', 4, 3))];
    const { apres, ops } = poser(s, { n: 4 });
    expect(dit(apres[0].exercices)).toEqual(['tractions 2,2,2', 'traction_assistee 8,8,8,8', 'developpe_couche_haltere 9,9,9']);
    expect(rendre(apres, ops).map(sansIds)).toEqual(s.map(sansIds));
  });
  test('DISCRIMINANT — ce que la personne a changé depuis reste', () => {
    const { apres, ops } = poser(semaine());
    apres[0].exercices = apres[0].exercices.concat([l('extension_triceps_poulie_haute', 3, 12)]).filter((e) => e.exercise_slug !== 'rowing_poulie_assis');
    expect(dit(rendre(apres, ops)[0].exercices)).toEqual(['tirage_poitrine_poulie 9,9,9', 'developpe_couche_haltere 9,9,9', 'curl_biceps_haltere 12,12,12,12', 'extension_triceps_poulie_haute 12,12,12']);
    expect(P.retours([], ops)).toEqual([]);   // la routine supprimée : ignorée
  });
});

describe('où elle en est', () => {
  const g = (jour, reps, charge) => ({ seance: { debut: jour + 'T10:00:00Z' }, series: reps.map((r) => ({ type_serie: 'travail', reps: r, charge_kg: charge === undefined ? null : charge })) });
  const jour = new Date('2026-12-25T12:00:00Z');
  test('le meilleur : douze semaines, jamais une série aidée, sinon le nombre déclaré', () => {
    expect(P.meilleur([g('2026-12-01', [1, 2, 1]), g('2026-05-01', [9])], jour, 0)).toBe(2);
    expect(P.meilleur([g('2026-12-01', [8], -20)], jour, 1)).toBe(1);
    expect(P.meilleur([], jour, null)).toBe(null);
    expect([P.vuEnSeance([], jour), P.vuEnSeance([g('2026-12-01', [1])], jour), P.vuEnSeance([g('2026-12-01', [0])], jour)]).toEqual([false, true, false]);
  });
  test('les étapes et la ligne de Programme', () => {
    expect(P.etapes(1).map((x) => x.etat)).toEqual(['faite', 'ici', 'apres']);
    expect([0, 1, 2, 3, 6].map(P.ligneDuProgramme)).toEqual(['vers ta première', 'vers 3 d’affilée', 'vers 3 d’affilée', 'vers 6 d’affilée', '6 d’affilée, c’est fait']);
  });
  test('le chemin est en service tant que la priorité est cochée et que ses séances sont dans le programme', () => {
    const { apres, ops } = poser(semaine()), cartes = { ta_priorite: { r: 'oui', cle: 'tractions', le: '2026-12-25', n: 1, ops } };
    expect(P.enCours(cartes, ['tractions'], apres).dossier).toBe('Mon programme');
    expect([P.enCours(cartes, ['dos'], apres), P.enCours(cartes, ['tractions'], []), P.enCours({ ta_priorite: { r: 'tard', le: 'x' } }, ['tractions'], apres), P.enCours({}, [], apres)]).toEqual([null, null, null, null]);
  });
});

describe('le branchement dans l’app (le vrai code d’app.js)', () => {
  const vm = require('vm');
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const f = (n) => { const m = new RegExp('^  (async )?function ' + n + '\\(', 'm').exec(app); if (!m) throw new Error(n); return app.slice(m.index, app.indexOf('\n  }\n', m.index) + 5).replace(/\n  \/\/[\s\S]*$/, ''); };
  const bac = (o) => {
    const ctx = Object.assign({ Priorite: P, Moteur, Profil: window.THProfil, Object, Date, Promise, Array, profil: { intention: 'progresser', priorites: [], cartes_semaine: {} }, vu: true, enCours: null,
      changees: [{}], n: 1, etatRoutines: { code: 'ok' }, premiereLecture: () => false, prioriteEnCours: () => ctx.enCours, tractionsVues: () => ctx.vu, meilleurDeTractions: () => ctx.n,
      faitsDeLaPriorite: () => ({}), routinesDuProgramme: () => ({ routines: [] }), reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, journal: [] }, o);
    vm.createContext(ctx);
    return ctx;
  };
  test('⚠️ DISCRIMINANT — la carte de l’accueil : une traction vue en séance, une seule fois, jamais en carnet, à 65 ans, ni sans rien à changer', () => {
    const lire = (o) => { const c = bac(Object.assign({ Priorite: Object.assign({}, P, { changements: () => ({ seances: (o && o.rien) ? [] : [{}] }) }) }, o)); vm.runInContext(f('prioriteAProposer'), c); return vm.runInContext('prioriteAProposer()', c); };
    expect(lire()).toBe(1);
    expect(lire({ vu: false })).toBeNull();
    expect(lire({ rien: true })).toBeNull();
    expect(lire({ enCours: {} })).toBeNull();
    expect(lire({ etatRoutines: { code: 'charge' } })).toBeNull();
    expect(lire({ profil: { intention: 'entretien' } })).toBeNull();
    expect(lire({ profil: { intention: 'progresser', cartes_semaine: { ta_priorite: { r: 'tard' } } } })).toBeNull();
    expect(lire({ profil: { intention: 'progresser', date_naissance: '1950-01-01' } })).toBeNull();
  });
  test('⚠️ DISCRIMINANT — « oui » écrit la priorité et le journal AVANT les séances ; « Annuler » rend les deux', async () => {
    const c = bac({ Modele: window.THModele, profil: { priorites: ['bras'], cartes_semaine: { autre: { r: 'non' } } }, rendreLaPrioriteAffichee: () => {} });
    c.poserProfil = (x) => { c.journal.push('profil'); c.profil = Object.assign({}, c.profil, x); return Promise.resolve(); };
    c.ecrireDesRoutines = () => { c.journal.push('routines'); return {}; };
    c.direLeGesteDesRoutines = (t, g, r, rendre) => { c.rendre = rendre; };
    vm.runInContext([f('suiviDesReponses'), f('ecrireLaPriorite')].join('\n'), c);
    vm.runInContext("ecrireLaPriorite({ priorites: ['tractions', 'bras'] }, { r: 'oui' }, [], '')", c);
    expect(c.journal).toEqual(['profil', 'routines']);
    expect(c.profil).toEqual({ priorites: ['tractions', 'bras'], cartes_semaine: { autre: { r: 'non' }, ta_priorite: { r: 'oui' } } });
    await c.rendre.rendre();
    expect(c.profil).toEqual({ priorites: ['bras'], cartes_semaine: { autre: { r: 'non' } } });
  });
  test('le chemin des reps : les tractions seulement, jamais pour les protégés ni hors chemin', () => {
    const lire = (o, a) => { const c = bac(o); vm.runInContext(f('cheminDesTractions'), c); return vm.runInContext('cheminDesTractions(' + a + ')', c); };
    expect(lire({ enCours: {}, n: 4 }, '"tractions", null, false')).toEqual({ vises: [2, 2] });
    expect(lire({ enCours: {} }, '"traction_assistee", null, false')).toBeNull();
    expect(lire({ enCours: {} }, '"tractions", null, true')).toBeNull();
    expect(lire({}, '"tractions", null, false')).toBeNull();
    expect(lire({ enCours: {}, n: 6 }, '"tractions", null, false')).toBeNull();
  });
  test('sur le chemin, aucune étiquette de reps (« 4-12 reps » contredirait « 1 rep ou plus »)', () => {
    const o = { auCorps: { chemin: true, bas: 4, haut: 12 } };
    expect(Moteur.etiquetteZone({ zone: 'mix', fondement: o })).toBeNull();
    expect(Moteur.etiquetteZone({ zone: 'mix', fondement: { auCorps: { bas: 4, haut: 12 } } })).toBe('4-12 reps');
  });
  test('ce qui a bougé : les séances depuis le début, et l’aide de la première à la dernière', () => {
    const g = (id, jour, kg) => ({ seance: { id, debut: '2026-12-' + jour + 'T18:00:00.000Z' }, series: [{ type_serie: 'travail', reps: 8, charge_kg: kg }] });
    expect(P.suivi([{ slug: 'traction_assistee', groupes: [g('c', 20, -20), g('b', 12, -25), g('a', '01', -40)] }, { slug: 'tractions', groupes: [g('c', 20, null)] }], '2026-12-10'))
      .toEqual({ seances: 2, aide: { debut: 25, fin: 20 } });
  });
});
