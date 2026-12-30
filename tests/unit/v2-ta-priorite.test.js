// tests/unit/v2-ta-priorite.test.js
//
// « Ma priorité », les tractions (25/12/2026, v2-atelier/specs/deltas/2026-12-25-ta-priorite.md) : ce que « oui » change dans les séances, ce qu'« Arrêter » rend, les reps
// du chemin, et ce que l'écran dit.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const fs = require('fs');
const mainLibre = require('./helpers-main.js');
const path = require('path');
['modele', 'semaine', 'palier', 'periode', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles', 'journal-seances', 'priorite']
  .forEach((m) => require('../../v2/js/' + m + '.js'));
const P = window.THPriorite, J = window.THJournalSeances, R = window.THRoutines, Moteur = window.THMoteur;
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
const retours = (rts, ops) => J.changees(rts, J.defaire(rts, ops, []).routines);   // ce qu'« Arrêter » rend, séance par séance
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
    expect(p.ops[0].moins).toEqual([expect.objectContaining({ s: 'curl_biceps_haltere', de: 4, a: 2 })]);
    expect(dit(p.apres[0].exercices).filter((x) => !/^curl/.test(x))).toEqual(dit(apres[0].exercices).filter((x) => !/^curl/.test(x)));
  });
});

describe('« Arrêter » rend les séances d’avant', () => {
  const sansIds = (r) => R.signatureDesExercices(r.exercices);
  const rendre = (apres, ops) => apres.map((r) => { const s = retours(apres, ops).find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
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
    expect(retours([], ops)).toEqual([]);   // la routine supprimée : ignorée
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
    const ctx = Object.assign({ Priorite: P, JournalSeances: J, Moteur, Modele: window.THModele, Profil: window.THProfil, seuilDeLaFigureEnCours: () => ctx.seuilFigure || null, Object, Date, Promise, Array, profil: { intention: 'progresser', priorites: [], cartes_semaine: {} }, vu: true, enCours: null,
      changees: [{}], n: 1, etatRoutines: { code: 'ok' }, premiereLecture: () => false, prioriteEnCours: () => ctx.enCours, faitDesLestees: () => ctx.lestees === true, tractionsAMettre: () => (ctx.rien ? [] : [{}]), nombreDeTractions: () => ctx.n, tractionsVues: () => ctx.vu, meilleurDeTractions: () => ctx.n,
      faitsDeLaPriorite: () => ({}), routinesDuProgramme: () => ({ routines: [] }), reponsesDesCartes: () => ctx.profil.cartes_semaine || {}, journal: [] }, o);
    vm.createContext(mainLibre(ctx));
    return ctx;
  };
  test('⚠️ DISCRIMINANT — la carte de l’accueil : une traction vue en séance, une seule fois, jamais en carnet, à 65 ans, ni sans rien à changer', () => {
    const lire = (o) => { const c = bac(o); vm.runInContext(f('prioriteAProposer'), c); return vm.runInContext('prioriteAProposer()', c); };
    expect(lire()).toBe(1);
    expect(lire({ vu: false })).toBeNull();
    expect(lire({ rien: true })).toBeNull();
    expect(lire({ enCours: { n: 1 } })).toBeNull();
    expect(lire({ enCours: { n: 0 } })).toBe(1);                       // partie de zéro : la première réussie, une fois
    expect(lire({ enCours: { n: 0, passe: true } })).toBeNull();
    expect(lire({ etatRoutines: { code: 'charge' } })).toBeNull();
    expect(lire({ profil: { intention: 'entretien' } })).toBeNull();
    expect(lire({ profil: { intention: 'progresser', cartes_semaine: { ta_priorite: { r: 'tard' } } } })).toBeNull();
    expect(lire({ profil: { intention: 'progresser', date_naissance: '1950-01-01' } })).toBeNull();
  });
  test('⚠️ DISCRIMINANT — « oui » écrit la priorité et le journal AVANT les séances ; « Annuler » rend les deux', async () => {
    const c = bac({ Modele: window.THModele, profil: { priorites: ['bras'], cartes_semaine: { autre: { r: 'non' } } }, rendreLaPrioriteAffichee: () => {}, prioriteMontree: () => false });
    c.poserProfil = (x) => { c.journal.push('profil'); c.profil = Object.assign({}, c.profil, x); return Promise.resolve(); };
    c.ecrireDesRoutines = () => { c.journal.push('routines'); return {}; };
    c.direLeGesteDesRoutines = (t, g, r, rendre) => { c.rendre = rendre; };
    vm.runInContext([f('suiviDesReponses'), f('ecrireLaPriorite')].join('\n'), c);
    vm.runInContext("ecrireLaPriorite({ priorites: ['tractions', 'bras'] }, [], '', { ta_priorite: { r: 'oui' } })", c);
    expect(c.journal).toEqual(['profil', 'routines']);
    expect(c.profil).toEqual({ priorites: ['tractions', 'bras'], cartes_semaine: { autre: { r: 'non' }, ta_priorite: { r: 'oui' } } });
    await c.rendre.rendre();
    expect(c.profil).toEqual({ priorites: ['bras'], cartes_semaine: { autre: { r: 'non' } } });
  });
  test('25/12/2026 — le geste qui arrête la DERNIÈRE priorité date sa fin (le point des 8 semaines repart après) ; tant qu’un muscle court, rien', () => {
    const finie = (muscles, etat) => {
      const c = bac({ Modele: window.THModele, profil: { priorites: ['tractions', 'bras'], cartes_semaine: {} }, rendreLaPrioriteAffichee: () => {}, prioriteMontree: () => true, routines: [], jourDuJour: () => '2026-04-01',
        Routines: { enService: (r) => r }, Profil: window.THProfil, Priorite: Object.assign({}, window.THPriorite, { musclesEnCours: () => muscles }) });
      c.poserProfil = (x) => { c.profil = Object.assign({}, c.profil, x); return Promise.resolve(); };
      c.ecrireDesRoutines = () => ({}); c.direLeGesteDesRoutines = () => {}; c.etat = etat;
      vm.runInContext([f('suiviDesReponses'), f('resteUnePriorite'), f('avecLaReponse'), f('ecrireLaPriorite')].join('\n'), c);
      vm.runInContext("ecrireLaPriorite({ priorites: ['bras'] }, [], '', etat ? { ta_priorite: etat } : {})", c);
      return c.profil.cartes_semaine.ta_priorite;
    };
    expect(finie({}, { r: 'tard' })).toEqual({ r: 'tard', fin: '2026-04-01' });
    expect(finie({}, null)).toEqual({ fin: '2026-04-01' });
    expect(finie({ bras: {} }, { r: 'tard' })).toEqual({ r: 'tard' });
  });
  test('⚠️ DISCRIMINANT — une figure en cours, une traction : la séance s’ouvre avec ses reps, pour TOUTES les figures (le muscle-up n’a pas de repère chiffré)', () => {
    require('../../v2/js/figure.js');
    const M = window.THModele, F = window.THFigure, liens = M.LIENS_DE_FIGURES;
    const seuils = Object.keys(liens).map((cle) => [cle, F.seuilDesTractions(cle, ['base:tractions:reps'])]);
    expect(seuils.filter((s) => s[1] !== null)).toEqual([['muscle_up', 5], ['muscle_up_anneaux', 5], ['front_lever', 8], ['back_lever', 5], ['drapeau', 8]]);
    seuils.forEach(([cle, seuil]) => {
      const c = bac({ Figure: F, n: 1, figureEnCours: () => ({ cle, etapes: ['base:tractions:reps'] }) });
      vm.runInContext([f('seuilDeLaFigureEnCours').trim().split('\n')[0], f('cheminDesTractions')].join('\n'), c);
      expect([cle, vm.runInContext("cheminDesTractions('tractions', null, false)", c)]).toEqual([cle, seuil === null ? null : { vises: [1, 1] }]);
    });
  });
  test('le chemin des reps : les tractions seulement, jamais pour les protégés ni hors chemin', () => {
    const lire = (o, a) => { const c = bac(o); vm.runInContext(f('cheminDesTractions'), c); return vm.runInContext('cheminDesTractions(' + a + ')', c); };
    expect(lire({ enCours: {}, n: 4 }, '"tractions", null, false')).toEqual({ vises: [2, 2] });
    expect(lire({ enCours: {} }, '"traction_assistee", null, false')).toBeNull();
    expect(lire({ enCours: {} }, '"tractions", null, true')).toBeNull();
    expect(lire({}, '"tractions", null, false')).toBeNull();
    // Une figure qui en demande huit : le chemin continue au-delà de six (26/12/2026).
    expect([lire({ enCours: {}, n: 7 }, '"tractions", null, false'), lire({ seuilFigure: 8, n: 7 }, '"tractions", null, false')]).toEqual([null, { vises: [4, 3] }]);
    expect(lire({ enCours: {}, n: 6 }, '"tractions", null, false')).toBeNull();
    expect(lire({ enCours: {}, n: 4, lestees: true }, '"tractions", null, false')).toBeNull();   // R119-2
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

  // ── La relecture du 25/12 (R119) ──
  const G = (jour, reps, o) => ({ seance: { id: 's' + jour, debut: '2026-12-' + jour + 'T10:00:00Z', statut: 'terminee', titre: 'Haut A' },
    series: reps.map((r, i) => Object.assign({ id: jour + '-' + i, type_serie: 'travail', charge_kg: null, reps: r, rang: i + 1, ressenti: null, exercise_slug: 'tractions', validee_a: '2026-12-' + jour + 'T10:0' + i + ':00Z' }, o)) });
  test('R119-1 — la suite lit la séance du jour : après 3, 1, 1, la prochaine fois en vise 2, et l’annonce passe la garde du plan', () => {
    const Plan = require('../../v2/js/plan.js');
    const c = bac({ enCours: {}, corpus: () => ({}), faits: { seancesDeLExercice: () => [G('20', [1, 1, 1])] } });
    delete c.nombreDeTractions;
    vm.runInContext([f('nombreDeTractions'), f('cheminDesTractions')].join('\n'), c);
    c.jour = G('24', [3, 1, 1]);
    expect(vm.runInContext("cheminDesTractions('tractions', '2026-12-25T10:00:00Z', false)", c)).toEqual({ vises: [1, 1] });
    const chemin = vm.runInContext("cheminDesTractions('tractions', '2026-12-25T10:00:00Z', false, jour)", c);
    expect(chemin).toEqual({ vises: [2, 1] });
    expect(app).toMatch(/options = Object\.assign\(\{\}, options, \{ chemin: cheminDesTractions\(slug, instantDuCalcul\(\), options\.protegee === true, faits\.groupeDuJour\(seance, faites\)\) \}\);/);
    const suivante = Moteur.consigneDExercice([G('20', [1, 1, 1]), c.jour], undefined, '2026-12-25T10:00:00Z', { slug: 'tractions', mesure: 'reps', objectif: 'muscle', equipement: 'aucun', intention: 'progresser', reglage: 'normal', chemin }).consigne;
    const fautes = (suite, k) => Plan.verifierPlan({ exercices: [{ slug: 'tractions', lignes: [], constat: { suite, suiteLignes: { ligne: k.ligne, auCorps: k.fondement.auCorps } } }] }, {}).erreurs.filter((x) => /^I164/.test(x));
    expect(fautes('La prochaine fois : 2 reps ou plus.', suivante)).toEqual([]);
    expect(fautes('La prochaine fois : 3 reps ou plus.', suivante)).toHaveLength(1);
  });
  test('R119-3 — la réserve notée compte : 5 reps avec 3 en réserve, elle en tient 8 ; jamais plus du double de ce qui est fait', () => {
    const quand = '2026-12-25T10:00:00Z';
    const cinq = [G('20', [5, 5, 5], { rpe: 7 })];
    expect([P.meilleur(cinq, quand, null), P.tient(cinq, quand, null)]).toEqual([5, 8]);
    expect(P.repsDuJour(P.tient(cinq, quand, null), 3, false)).toBeNull();
    expect(P.changements(semaine(), faits({ n: 8 })).manque).toBe('fini');
    expect(P.tient([G('20', [1, 1, 1], { rpe: 5 })], quand, null)).toBe(2);
  });
  test('R119-5 — faire 3 sur « 1 rep ou plus » ne pose aucune question ; 6, oui ; hors du chemin, rien ne change', () => {
    const F = require('../../v2/js/faits.js').creer ? require('../../v2/js/faits.js').creer({}) : require('../../v2/js/faits.js');
    const q = (reps, o) => F.vraisemblanceDeLaSerie({ reps, charge: null, type: 'travail' }, Object.assign({ historique: [], cible: 1 }, o));
    expect(q(3, { sansQuestionSous: P.FIN })).toBeNull();
    expect(q(6, { sansQuestionSous: P.FIN }).texte).toMatch(/6 reps/);
    expect(q(3).texte).toMatch(/3 reps/);
  });
});

describe('les séances qui sortent de l’ordinaire (relecture du 25/12)', () => {
  const lestee = fiche('tractions_leste', 'aucun', ['grand_dorsal'], ['biceps'], Object.assign({ charge: 'ajoutee' }, tirage));
  const avecLest = Object.assign({}, cat, { tractions_leste: lestee });
  const ops = (r) => r.ops;
  const rendues = (x) => { const v = retours(x.apres, JSON.parse(JSON.stringify(ops(x)))); return x.apres.map((r) => { const s = v.find((y) => y.routine_id === r.id); return s ? s.voulues : r.exercices; }); };
  const sign = (e) => R.signatureDesExercices(e);
  test('R119-2 — des tractions lestées faites sortent du chemin ; prévues seulement, elles ne sont jamais remplacées', () => {
    expect(P.lestees(avecLest)).toEqual(['tractions_leste']);
    expect(P.changements(semaine(), faits({ lestees: true })).manque).toBe('lestees');
    const { apres } = poser([rt('Haut A', l('tractions_leste', 4, 5), l('rowing_poulie_assis', 3, 9)), rt('Haut B', l('developpe_couche_haltere', 3, 9))], { catalogue: avecLest });
    expect(dit(apres[0].exercices)).toContain('tractions_leste 5,5,5,5');
  });
  const lies = () => [rt('Haut A', l('developpe_couche_haltere', 3, 9, { groupe_superset: 1 }), l('tirage_poitrine_poulie', 3, 9, { groupe_superset: 1 }), l('curl_biceps_haltere', 3, 12)),
    rt('Haut B', l('rowing_poulie_assis', 3, 9))];
  test('R119-4 — l’aide garde le superset du tirage qu’elle remplace, et l’arrêt le rend', () => {
    const x = poser(lies()), e = x.apres[0].exercices, liens = R.liens(e), i = e.findIndex((y) => y.exercise_slug === 'traction_assistee');
    expect(e[i - 1].exercise_slug).toBe('developpe_couche_haltere');
    expect(liens[i - 1]).toBe(true);
    expect(sign(rendues(x)[0])).toBe(sign(lies()[0].exercices));
  });
  test('R119-4 — des tractions sorties d’un superset : c’est dit, et l’arrêt le rend', () => {
    const avant = () => [rt('Haut A', l('developpe_couche_haltere', 3, 9, { groupe_superset: 1 }), l('tractions', 3, 5, { groupe_superset: 1 }), l('curl_biceps_haltere', 3, 12)), rt('Haut B', l('rowing_poulie_assis', 3, 9))];
    const x = poser(avant());
    expect(x.c.seances[0].separes).toEqual(['developpe_couche_haltere']);
    expect(sign(rendues(x)[0])).toBe(sign(avant()[0].exercices));
  });
  test('un exercice présent deux fois garde ses deux lignes à l’arrêt', () => {
    const avant = () => [rt('Haut A', l('tirage_poitrine_poulie', 3, 9), l('developpe_couche_haltere', 3, 9), l('tirage_poitrine_poulie', 2, 15)), rt('Haut B', l('tractions', 3, 5), l('rowing_poulie_assis', 3, 9), l('tractions', 2, 3))];
    const x = poser(avant());
    expect(rendues(x).map(sign)).toEqual(avant().map((r) => sign(r.exercices)));
  });
  test('R119-6 — une série enlevée pour tenir la durée revient telle quelle, à sa place : 12, 10, 8, 6 et non 12, 10, 8, 8', () => {
    const dureeDe = (ex) => ex.reduce((t, e) => t + e.series.length * 180, 0);
    const avant = () => { const s = semaine(); s[1].exercices.push(l('curl_biceps_haltere', 6, 12)); const c = s[0].exercices[3];
      c.series = [12, 10, 8, 6].map((r) => R.enSaisie({ type_serie: 'travail', reps_visees: r })).concat(R.enSaisie({ type_serie: 'degressive', reps_visees: 15 })); return s; };
    const x = poser(avant(), { dureeDe, limiteS: 42 * 60 });
    expect(x.ops[0].moins.length).toBe(1);
    expect(dit(x.apres[0].exercices)).not.toContain(dit(avant()[0].exercices)[3]);
    expect(rendues(x).map(sign)).toEqual(avant().map((r) => sign(r.exercices)));
    // La personne a changé ce compte depuis : on n'y touche pas.
    x.apres[0].exercices = x.apres[0].exercices.map((e) => (e.exercise_slug === 'curl_biceps_haltere' ? Object.assign({}, e, { series: e.series.slice(0, 1) }) : e));
    expect(rendues(x)[0].find((e) => e.exercise_slug === 'curl_biceps_haltere').series).toHaveLength(1);
  });
  test('partie de zéro, puis la première réussie : les deux étapes se défont ensemble', () => {
    const un = poser(semaine(), { n: 0 }), deux = poser(un.apres, { n: 1 });
    expect(dit(deux.apres[0].exercices)[0]).toBe('tractions 1,1,1');
    expect(rendues({ apres: deux.apres, ops: un.ops.concat(deux.ops) }).map(sign)).toEqual(semaine().map((r) => sign(r.exercices)));
  });

  // ── Vu en ligne le 25/12, avec le compte test ──
  test('une ligne neuve porte le repos conseillé (sinon aucun minuteur en séance) ; une aide qui remplace garde le repos d’avant', () => {
    const x = poser([rt('Haut A', l('tractions', 3, 8), l('developpe_couche_haltere', 3, 9)), rt('Bas A', l('squat_barre', 3, 8))]);
    const aide = x.apres[0].exercices.find((e) => e.exercise_slug === 'traction_assistee');
    expect(aide.repos_cible_s).toBe(R.reposParDefaut({ prim: ['grand_dorsal'], sec: ['biceps'], stab: [], equipement: 'machine' }, [{ type_serie: 'travail', reps_visees: 8 }]));
    expect(aide.repos_cible_s).toBeGreaterThanOrEqual(60);
    expect(poser(semaine()).apres[0].exercices.find((e) => e.exercise_slug === 'traction_assistee').repos_cible_s).toBe(90);
  });
  test('le journal ne garde pas la copie de la base (`routine_sets`), et l’arrêt rend quand même tout', () => {
    const avant = () => semaine().map((r) => Object.assign(r, { exercices: r.exercices.map((e) => Object.assign(e, { routine_sets: e.series.map((s, k) => ({ id: 'x' + k })) })) }));
    const x = poser(avant());
    expect(JSON.stringify(x.ops)).not.toMatch(/routine_sets/);
    expect(rendues(x).map(sign)).toEqual(semaine().map((r) => sign(r.exercices)));
  });
  test('la priorité que les tractions avaient prise revient à l’arrêt, s’il reste une place, et la feuille le dit', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8'), i = app.indexOf('\n  function ouvrirLArretDeLaPriorite(');
    const j = app.indexOf('\n  function avecLaReponse('), joints = app.slice(j, app.indexOf('\n', j + 1));
    const f = app.slice(i, app.indexOf('\n  }\n', i) + 5), vm = require('vm');
    const jouer = (cedees, prio, liste) => {
      let vue, ecrit;
      const ctx = { seance: null, routines: [], Priorite: P, voileOuvert: null, profil: { priorites: prio }, Modele: window.THModele, $: () => null, fermerVoile() {}, ouvrirVoile() {}, montrerLaFeuille() {}, jourDuJour: () => '2026-12-25',
        Routines: { enService: (r) => r }, Profil: { choixDe: (p) => p.priorites, champsDuChoix: (l) => ({ priorites: l }), PRIORITES_MAX: 2, libelleDePriorite: (c) => c }, prioriteEnCours: () => ({ ops: [], cedees }), musclesEnCours: () => ({}), aDesSeries: () => false, MaPriorite: require('../../v2/js/ma-priorite.js'), musclesQuiChangent: () => ({}), phraseDesManques: () => '',
        JournalSeances: J, poserLesMuscles: (r, cartes) => ({ routines: r, cartes, servis: [], manques: [] }), reponsesDesCartes: () => ({}),
        lignesDesSeances: () => [], ecrituresDe: () => [], Rendu: { rendreFeuilleDePriorite: (_, v) => { vue = v; } }, ecrireLaPriorite: (c) => { ecrit = c; } };
      vm.runInNewContext(joints + f + ';ouvrirLArretDeLaPriorite(' + JSON.stringify(liste) + ')', ctx);
      vue.surOui();
      return [ecrit.priorites, vue.note];
    };
    expect(jouer(['bras'], ['tractions', 'squat_barre'])).toEqual([['squat_barre', 'bras'], 'bras revient en priorité.']);
    expect(jouer(undefined, ['tractions'])).toEqual([[], null]);
    expect(jouer(['bras'], ['tractions', 'squat_barre'], ['pectoraux'])).toEqual([['pectoraux'], null]);   // la personne vient d'en choisir d'autres
    expect(jouer(['bras', 'epaules'], ['tractions', 'squat_barre'])[0]).toHaveLength(2);
  });
});

describe('un muscle en priorité, dans les séances de la personne', () => {
  const entree = (o) => Object.assign({ jours: 4, objectif: 'muscle', phase: 'maintien', materiel: 'salle', anciennete: 'plus_3_ans', faits: {}, ecartes: [], priorites: [] }, o);
  const f = (o) => Object.assign(faits(), { entree: entree(), programme: ['Haut A', 'Bas A', 'Haut B', 'Bas B'], jour: '2026-12-26', dossier: 'Mon programme' }, o);
  // `etat` : les muscles ; `o.tractions` : le journal du chemin. Les réponses entières vivent dans `cartes`.
  const changer = (rts, etat, voulu, o) => {
    const m = P.muscles(rts, { ta_priorite: { r: 'oui', ops: (o && o.tractions) || [] }, ta_priorite_muscles: etat }, voulu, f(o));
    return Object.assign(m, { etat: m.cartes.ta_priorite_muscles, tractions: J.lire(m.cartes, 'tractions') });
  };
  const tout = (rts) => rts.map((r) => r.nom + ' : ' + dit(r.exercices).join(' | '));
  const direct = (rts, z) => P.seriesDuMuscle(rts, z, cat);

  test('deux séries de plus par semaine, sur ses exercices, et rien d’autre ne bouge', () => {
    const m = changer(semaine(), {}, { ajouter: ['poitrine'] });
    expect(m.manques).toEqual([]);
    expect(direct(m.routines, 'poitrine') - direct(semaine(), 'poitrine')).toBe(2);
    expect(m.etat.poitrine).toEqual(expect.objectContaining({ le: '2026-12-26', n: 6 }));
    expect(dit(m.routines[0].exercices)).toContain('developpe_couche_haltere 9,9,9,9');
    expect(m.routines[1]).toEqual(semaine()[1]);
  });
  test('⚠️ DISCRIMINANT — arrêter rend les séances d’avant, à la série près', () => {
    ['poitrine', 'bras', 'epaules', 'dos', 'fessiers_ischios'].forEach((z) => {
      const m = changer(semaine(), {}, { ajouter: [z] });
      if (m.manques.length) return;
      expect(tout(m.routines)).not.toEqual(tout(semaine()));
      expect(tout(changer(m.routines, m.etat, { retirer: [z] }).routines)).toEqual(tout(semaine()));
    });
  });
  test('⚠️ DISCRIMINANT — deux muscles puis l’un des deux s’arrête, dans un ordre ou dans l’autre : l’autre garde ses séries, et tout revient à la fin', () => {
    [['bras', 'dos'], ['dos', 'bras']].forEach(([a, b]) => {
      const un = changer(semaine(), {}, { ajouter: [a] }), deux = changer(un.routines, un.etat, { ajouter: [b] });
      const gain = direct(deux.routines, b) - direct(un.routines, b);
      const reste = changer(deux.routines, deux.etat, { retirer: [a] });
      expect(Object.keys(reste.etat)).toEqual([b]);
      expect(gain).toBeGreaterThan(0);
      expect(tout(changer(reste.routines, reste.etat, { retirer: [b] }).routines)).toEqual(tout(semaine()));
    });
  });
  test('⚠️ DISCRIMINANT — tractions et muscle ensemble, avec une durée qui coupe des séries : les deux arrêts, dans les deux ordres, rendent tout', () => {
    const serre = { limiteS: 10, dureeDe: (ex) => ex.reduce((n, e) => n + e.series.length, 0) };
    const t = P.changements(semaine(), Object.assign(faits(serre), { rang: 1 }));
    const rts = semaine().map((r) => { const s = t.seances.find((x) => x.routine_id === r.id); return s ? Object.assign({}, r, { exercices: s.voulues }) : r; });
    const chemin = t.seances.map((s) => s.op), dosees = P.AIDES.concat('tractions', 'traction_negative');
    ['bras', 'poitrine', 'epaules'].forEach((z) => {
      const m = changer(rts, {}, { ajouter: [z] }, Object.assign({ tractions: chemin, dosees }, serre));
      if (m.manques.length) return;
      expect(dit(m.routines[0].exercices)[0]).toBe('tractions 1,1,1');
      // le muscle d'abord, puis les tractions
      const a = changer(m.routines, m.etat, { retirer: [z] }, { tractions: m.tractions });
      expect(tout(J.defaire(a.routines, a.tractions, []).routines)).toEqual(tout(semaine()));
      // les tractions d'abord, puis le muscle
      const d = J.defaire(m.routines, m.tractions, m.etat[z].ops);
      expect(tout(J.defaire(d.routines, d.autres, []).routines)).toEqual(tout(semaine()));
    });
  });
  test('⚠️ DISCRIMINANT — deux priorités ont touché le même exercice : arrêter la première décale le journal de la seconde, qui se défait ensuite', () => {
    const curl = (n) => [rt('Haut A', l('curl_biceps_haltere', n, 12))];
    const chemin = { r: 'Haut A', o: 1, plus: [], avant: [], monte: [], moins: [{ s: 'curl_biceps_haltere', de: 4, a: 3, series: [{ i: 3, e: { type_serie: 'travail', reps: 12, reps_visees: 12 } }] }] };
    const bras = { r: 'Haut A', o: 2, plus: [], avant: [], monte: [{ s: 'curl_biceps_haltere', de: 3, a: 4 }], moins: [] };
    const d = J.defaire(curl(4), [chemin], [bras]);
    expect([d.routines[0].exercices[0].series.length, d.autres[0].monte[0]]).toEqual([5, { s: 'curl_biceps_haltere', de: 4, a: 5 }]);
    expect(J.defaire(d.routines, d.autres, []).routines[0].exercices[0].series).toHaveLength(4);
    const e = J.defaire(curl(4), [bras], [chemin]);
    expect(J.defaire(e.routines, e.autres, []).routines[0].exercices[0].series).toHaveLength(4);
    expect(bras.monte[0]).toEqual({ s: 'curl_biceps_haltere', de: 3, a: 4 });   // le journal reçu n'est pas touché
  });
  test('⚠️ DISCRIMINANT — le dos en priorité ne touche pas à l’aide du chemin des tractions', () => {
    const rts = [rt('Haut B', l('traction_assistee', 3, 8), l('rowing_poulie_assis', 4, 9), l('developpe_couche_haltere', 3, 9))], o = { programme: ['Haut B'], entree: entree({ jours: 2 }) };
    expect(dit(changer(rts, {}, { ajouter: ['dos'] }, o).routines[0].exercices)).toContain('traction_assistee 8,8,8,8');
    expect(dit(changer(rts, {}, { ajouter: ['dos'] }, Object.assign({ dosees: P.AIDES }, o)).routines[0].exercices)).toContain('traction_assistee 8,8,8');
  });
  test('ce que la personne a changé depuis reste', () => {
    const m = changer(semaine(), {}, { ajouter: ['poitrine'] });
    const change = m.routines.map((r) => Object.assign({}, r, { exercices: r.exercices.map((e) => (e.exercise_slug === 'developpe_couche_haltere' ? Object.assign({}, e, { series: e.series.slice(0, 2) }) : e)) }));
    expect(tout(changer(change, m.etat, { retirer: ['poitrine'] }).routines)).toEqual(tout(change));
  });
  test('en sèche rien ne s’ajoute, et la phrase le dit', () => {
    const m = changer(semaine(), {}, { ajouter: ['poitrine'] }, { entree: entree({ phase: 'seche' }) });
    expect(m.manques).toEqual([{ zone: 'poitrine', cause: 'seche' }]);
    expect(tout(m.routines)).toEqual(tout(semaine()));
    expect(P.phraseDesManques([{ nom: 'Pectoraux', cause: 'seche' }])).toBe('Pectoraux\u00a0: en sèche, je garde tes séries et je n’en ajoute pas. Quand ta sèche est finie, je te montre ce que je peux ajouter.');
  });
  test('« en cours » se lit : un programme refait arrête ; un muscle laissé tel quel ne vaut que pour ce programme', () => {
    const c = { ta_priorite_muscles: { bras: { le: 'x', n: 4, ops: [{ r: 'Haut A' }] }, dos: { non: 'Mon programme' } } };
    expect(Object.keys(P.musclesEnCours(c, semaine()))).toEqual(['bras']);
    expect(P.musclesEnCours(c, [])).toEqual({});
    expect([P.musclesSansEffet(c, 'Mon programme'), P.musclesSansEffet(c, 'Autre')]).toEqual([['dos'], []]);
  });
  describe('le branchement (relecture de la PR 1330, le vrai code d’app.js)', () => {
    const vm = require('vm'), app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    const f2 = (n) => { const i = app.indexOf('\n  function ' + n + '('); const ligne = app.slice(i, app.indexOf('\n', i + 1)); return / }$/.test(ligne) ? ligne : app.slice(i, app.indexOf('\n  }\n', i) + 5); };
    const bac = (cartes, priorites, chemin, plus) => {
      const m = changer(semaine(), {}, { ajouter: ['bras'] });
      const c = { Priorite: P, JournalSeances: J, Routines: R, Modele: window.THModele, MaPriorite: require('../../v2/js/ma-priorite.js'), racine: { THCibles: require('../../v2/js/construction-par-cibles.js') }, Moteur, Profil: window.THProfil, seance: null, voileOuvert: null, routines: cartes.bras ? m.routines : semaine(), $: () => null, fermerVoile() {}, ouvrirVoile() {}, montrerLaFeuille() {},
        profil: { priorites, cartes_semaine: { ta_priorite_muscles: cartes.bras ? Object.assign({}, cartes, { bras: m.etat.bras }) : cartes } }, jourDuJour: () => '2026-12-26', entreeDuProgramme: () => entree(plus),
        faitsDeLaPriorite: () => faits(), prioriteEnCours: () => chemin || null, dureeEnMinutesDe: () => 30, lignesDesSeances: (s) => s, ecrituresDe: (s) => s.map((x) => ({ rt: { nom: x.routine_id, exercices: [] }, voulues: x.voulues })),
        Rendu: { rendreFeuilleDePriorite: (_, v) => { c.vue = v; } }, ecrireLaPriorite: (champs, t, texte, cartes) => { c.ecrit = { champs, muscles: cartes.ta_priorite_muscles, texte }; } };
      c.reponsesDesCartes = () => c.profil.cartes_semaine; c.routinesDuProgramme = () => ({ routines: c.routines }); c.tractionsVues = () => true; c.nombreDeTractions = () => 1; c.meilleurDeTractions = () => 1; c.ouvrirPrioritesProfil = () => {};
      vm.createContext(mainLibre(c));
      vm.runInContext(['musclesEnCours', 'avecLaReponse', 'finirLaSeanceDAbord', 'aDesSeries', 'estUneBarre', 'prioritesSansEffet', 'musclesLaisses', 'barresSansJournal', 'figuresSansJournal', 'faitsDeLaFigure', 'tenuesDeLaFigure', 'figureEnPriorite', 'prioritesAMontrer', 'phraseDeLaBarre', 'dossierDeLaPriorite', 'musclesQuiChangent', 'poserLesMuscles', 'phraseDesManques', 'plusLongue', 'tempsDeLaPriorite', 'nomsDesSeances', 'rendreLaPrioriteAffichee', 'ouvrirLesMuscles', 'ouvrirLArretDeLaPriorite', 'ouvrirLaPriorite', 'prioritesAvecLesTractions'].map(f2).join('\n'), c);
      return c;
    };
    test('⚠️ DISCRIMINANT R130-1 — arrêter Bras ne propose pas Dos, refusé plus tôt ; « Valider » au Profil, si', () => {
      const c = bac({ bras: true, dos: { non: 'Mon programme' } }, ['bras', 'dos']);
      vm.runInContext("ouvrirLesMuscles(['dos'], { arret: true })", c);
      expect([c.vue.titre, c.vue.oui]).toEqual(['Bras\u00a0: arrêter la priorité', 'Arrêter']);
      c.vue.surOui();
      expect(c.ecrit.champs.priorites).toEqual(['dos']);
      expect(c.ecrit.muscles).toEqual({ dos: { non: 'Mon programme' } });
      vm.runInContext("ouvrirLesMuscles(['bras', 'dos'])", c);
      expect(c.vue.titre).toBe('Ma priorité\u00a0: dos');
    });
    test('⚠️ DISCRIMINANT R130-2 — un « Pas maintenant » reste noté quand les tractions s’arrêtent', () => {
      const c = bac({ dos: { non: 'Mon programme' } }, ['tractions', 'dos'], { ops: [], cedees: [] });
      vm.runInContext('ouvrirLArretDeLaPriorite(null)', c);
      c.vue.surOui();
      expect(c.ecrit.muscles).toEqual({ dos: { non: 'Mon programme' } });
    });
    const NON = { non: 'Mon programme' }, SECHE = 'Bras\u00a0: en sèche, je garde tes séries et je n’en ajoute pas. Quand ta sèche est finie, je te montre ce que je peux ajouter.';
    // « Mollets » n'est travaillé par aucune séance et le catalogue du test n'a aucun exercice pour lui : la règle le refuse.
    test('⚠️ DISCRIMINANT R130-4 — en sèche : la feuille s’ouvre et dit pourquoi rien ne s’ajoute', () => {
      const c = bac({ bras: undefined }, ['bras'], null, { phase: 'seche' });
      c.routines = semaine(); c.profil.cartes_semaine.ta_priorite_muscles = { bras: NON };
      vm.runInContext("ouvrirLesMuscles(['bras'])", c);
      expect([c.vue.titre, c.vue.aide, c.vue.oui, c.vue.non]).toEqual(['Ma priorité\u00a0: bras', SECHE, undefined, 'Fermer']);
    });
    test('⚠️ DISCRIMINANT R130-4 — deux muscles, un seul servi : le titre et « Fait » ne nomment que lui, l’autre a sa raison et reste noté', () => {
      const c = bac({ dos: NON, mollets: NON }, ['dos', 'mollets']);
      vm.runInContext("ouvrirLesMuscles(['dos', 'mollets'])", c);
      expect(c.vue.titre).toBe('Ma priorité\u00a0: dos');
      expect(c.vue.note).toMatch(/^Mollets\u00a0: je n’ai pas/);
      c.vue.surOui();
      expect(c.ecrit.texte).toMatch(/^Fait\u00a0: Dos en priorité dans /);
      expect([c.ecrit.champs.priorites, c.ecrit.muscles.mollets, c.ecrit.muscles.dos.ops.length > 0]).toEqual([['dos', 'mollets'], NON, true]);
    });
    test('⚠️ DISCRIMINANT R130-4 — tractions et un muscle refusé : le titre ne nomme que les tractions, la note dit pourquoi', () => {
      const c = bac({ mollets: NON }, ['tractions', 'mollets']);
      vm.runInContext("ouvrirLaPriorite(null, true, ['tractions', 'mollets'])", c);
      expect([c.vue.titre, /^Mollets\u00a0: je n’ai pas/.test(c.vue.note)]).toEqual(['Ma priorité\u00a0: tractions', true]);
    });
    test('un muscle sort, celui qui le remplace ne peut pas être servi : rien n’est annoncé pour lui, et il reste noté', () => {
      const c = bac({ bras: true }, ['bras']);
      vm.runInContext("ouvrirLesMuscles(['mollets'])", c);
      expect([c.vue.titre, c.vue.oui]).toEqual(['Changer ma priorité', 'Changer cette séance']);
      c.vue.surOui();
      expect([c.ecrit.texte, c.ecrit.muscles]).toEqual(['Fait\u00a0: Bras, plus en priorité.', { mollets: NON }]);
    });
    test('un muscle cédé aux tractions sans ses séries revient en priorité sans en ajouter', () => {
      const c = bac({}, ['tractions'], { ops: [], cedees: ['dos'] });
      vm.runInContext('ouvrirLArretDeLaPriorite(null)', c);
      expect([c.vue.seances, c.vue.note]).toEqual([[], 'Dos revient en priorité.']);
      const s = bac({}, ['tractions'], { ops: [], cedees: ['dos'], cedeesServies: ['dos'] });
      vm.runInContext('ouvrirLArretDeLaPriorite(null)', s);
      expect(s.vue.seances.length).toBeGreaterThan(0);
    });
  });
  test('⚠️ DISCRIMINANT R130-3 — un ajout ne coupe jamais le superset d’un exercice de travail et de sa finition', () => {
    const c = Object.assign({ crunch: fiche('crunch', 'aucun', ['abdominaux'], []) }, cat), ex = [l('leg_curl_allonge_machine', 3, 10, { groupe_superset: 1 }), l('crunch', 3, 12, { groupe_superset: 1 }), l('crunch', 3, 12)];
    expect(R.placeDAjout({ exercices: ex }, 'squat_barre', c).index).toBe(2);
    expect(R.placeDAjout({ exercices: [l('leg_curl_allonge_machine', 3, 10), l('crunch', 3, 12)] }, 'squat_barre', c).index).toBe(1);
  });
  // R130-5 (25/12/2026) — « Changer de format » réécrit les séances sous le même identifiant : leur journal ne vaut plus.
  describe('les séances réécrites sortent du journal', () => {
    const cartes = { autre: 1, ta_priorite: { r: 'oui', cle: 'tractions', le: 'j', n: 1, ops: [{ r: 'a' }, { r: 'b' }] },
      ta_priorite_muscles: { bras: { le: 'j', n: 6, ops: [{ r: 'a' }] }, dos: { le: 'j', n: 9, ops: [{ r: 'a' }, { r: 'b' }] }, mollets: { non: 'Mon programme' } } };
    const gel = JSON.stringify(cartes);
    test('⚠️ DISCRIMINANT — une séance réécrite : ses lignes partent, les autres restent, un « non » aussi', () => {
      expect(P.sansLesSeances(cartes, ['a'])).toEqual({ autre: 1, ta_priorite: { r: 'oui', cle: 'tractions', le: 'j', n: 1, ops: [{ r: 'b' }] },
        ta_priorite_muscles: { dos: { le: 'j', n: 9, ops: [{ r: 'b' }] }, mollets: { non: 'Mon programme' } } });
      expect(JSON.stringify(cartes)).toBe(gel);
    });
    test('un programme refait vide tout, et plus rien n’est en cours', () => {
      const s = P.sansLesSeances(cartes, null, 'k'), service = [{ id: 'a', exercices: [{ exercise_slug: 'tractions' }] }];
      expect([s.ta_priorite.ops, s.ta_priorite.fin, s.ta_priorite_muscles]).toEqual([[], 'k', { mollets: { non: 'Mon programme' } }]);
      expect([P.enCours(cartes, ['tractions'], service) !== null, P.enCours(s, ['tractions'], service), P.musclesEnCours(s, service)]).toEqual([true, null, {}]);
    });
    test('⚠️ DISCRIMINANT R169-1 — le programme d’avant revient : chaque priorité retrouve son début et son nombre de départ, et `fin` ne vaut plus', () => {
      const J = globalThis.THJournalSeances, s = P.sansLesSeances(cartes, null, 'k');
      expect(P.reprendre(s, J.retenir(cartes, 'sport'))).toEqual(cartes);
      const bras = { ta_priorite: { r: 'tard', le: 'j' }, ta_priorite_muscles: { bras: { le: 'j', n: 6, ops: [{ r: 'a' }] } } };
      expect(P.reprendre(P.sansLesSeances(bras, null, 'k'), J.retenir(bras, 'sport'))).toEqual(bras);
      expect(P.reprendre(s, {})).toBe(s);
    });
    test('⚠️ DISCRIMINANT — `fin` s’écrit quand la DERNIÈRE séance sort, pas avant ; un « tard » le garde à côté', () => {
      const un = P.sansLesSeances(cartes, ['b'], 'k'), deux = P.sansLesSeances(un, ['a'], 'k2');
      expect([un.ta_priorite.fin, deux.ta_priorite]).toEqual([undefined, { r: 'oui', cle: 'tractions', le: 'j', n: 1, ops: [], fin: 'k2' }]);
      const seul = P.sansLesSeances({ ta_priorite: { r: 'tard', le: 'j' }, ta_priorite_muscles: { bras: { ops: [{ r: 'a' }] } } }, ['a'], 'k');
      expect(seul).toEqual({ ta_priorite: { r: 'tard', le: 'j', fin: 'k' }, ta_priorite_muscles: {} });
    });
    test('⚠️ DISCRIMINANT R137-1 — changement de format : une séance réécrite, une en trop rangée ; les deux sortent et `fin` est noté', async () => {
      const vm = require('vm'), APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
      const lire = (n) => APP.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'))[0], ecrits = [], rien = () => {};
      const R2 = Object.assign({}, R, { lignesAReprendre: () => [], enregistrer: async (b) => ({ ok: true, routine: b }) });
      const f = { prevues: [{ exercices: [1] }], choisi: {}, dossier: 'Mon programme' };
      const ctx = Object.assign({ Priorite: P, Routines: R2, Modele: { copieProfonde: (x) => JSON.parse(JSON.stringify(x)) }, Deraille: { joursValides: () => false }, Cache: { peutEnvoyer: () => true }, Donnees: {},
        formatDuProfil: f, enregistrementEnCours: false, etatRoutines: { code: 'ok' }, routines: [{ id: 'a', dossier: 'Mon programme' }, { id: 'b', dossier: 'Mon programme' }],
        profil: { cartes_semaine: { ta_priorite_muscles: { bras: { ops: [{ r: 'a' }, { r: 'b' }] } } } }, jourDuJour: () => 'k', userId: () => 'u', uuid: () => 'z', DOSSIER_DU_PROGRAMME: 'Mon programme',
        appairerLesSeances: () => ({ paires: ['a'], enTrop: ['b'], noms: ['A'] }), changementInacheve: () => null, routinesDuProgrammeConstruit: () => ctx.routines, routineArrivee: () => true, garderLesAnciennes: async () => true,
        deduiteDuProgramme: () => ({}), brouillonDe: (r) => Object.assign({}, r), creerDansUnDossier: async (g, choisies) => { choisies.forEach((x) => x.surFaite()); }, console, Promise, Object },
        ...['rendreAvantApres', 'noterLeChangement', 'chargerRoutines', 'adopterLaRoutineEcrite', 'rangerDansLOrdre', 'ecrireLeFormat', 'oublierLeChangement', 'fermerVoile', 'ouvrirBibliothequeSur', 'noterLeJournalDuProgramme', 'proposerLaSuiteDuProgramme'].map((n) => ({ [n]: rien })));
      ctx.poserProfil = (c) => { ecrits.push(c.cartes_semaine); Object.assign(ctx.profil, c); return Promise.resolve(); };
      vm.createContext(mainLibre(ctx));
      ['reponsesDesCartes', 'cartesSansLeJournal', 'sortirDuJournal', 'remplacerMesSeances'].forEach((n) => vm.runInContext(lire(n), ctx));
      await vm.runInContext('remplacerMesSeances()', ctx);
      expect(f.erreur).toBe('');
      expect(ecrits).toEqual([{ ta_priorite_muscles: { bras: { ops: [{ r: 'b' }] } } }, { ta_priorite: { fin: 'k' }, ta_priorite_muscles: {} }]);
    });
    test('rien à changer rend les mêmes réponses : aucune écriture', () => {
      const tard = { ta_priorite: { r: 'tard', le: 'j' } };
      expect([P.sansLesSeances(cartes, ['z']) === cartes, P.sansLesSeances(tard, null) === tard, P.sansLesSeances({}, null)]).toEqual([true, true, {}]);
    });
  });
});

describe('le programme que le coach vient d’écrire (delta `2026-12-25-ta-priorite-creation.md`)', () => {
  const ligne = (slug, pour) => Object.assign({ exercise_slug: slug }, pour ? { pour } : {});
  const f = { jour: 'j', catalogue: cat };
  const ecrites = () => [rt('A', l('developpe_couche_haltere', 3, 9), l('curl_biceps_haltere', 4, 12)), rt('B', l('squat_barre', 3, 8), l('extension_triceps_poulie_haute', 3, 12))];
  const seances = (rs, marques) => rs.map((r) => ({ id: r.id, exercices: r.exercices, lignes: r.exercices.map((e) => ligne(e.exercise_slug, marques[e.exercise_slug])) }));
  test('⚠️ DISCRIMINANT — une série en plus et une place neuve : le journal les nomme, « Arrêter » retire exactement cela', () => {
    const rs = ecrites(), j = P.journalDuProgramme(seances(rs, { curl_biceps_haltere: { base: 3, zones: { bras: 1 } }, extension_triceps_poulie_haute: { base: 0, zones: { bras: 3 } } }), ['bras'], f);
    expect(j.bras.ops.map((o) => [o.r, o.plus, o.monte])).toEqual([['A', [], [{ s: 'curl_biceps_haltere', de: 3, a: 4 }]], ['B', ['extension_triceps_poulie_haute'], []]]);
    const rendu = J.defaire(rs, j.bras.ops, []).routines;
    expect(rendu.map((r) => dit(r.exercices))).toEqual([['developpe_couche_haltere 9,9,9', 'curl_biceps_haltere 12,12,12'], ['squat_barre 8,8,8']]);
    expect(P.seriesDuMuscle(rendu, 'bras', cat)).toBe(j.bras.n);
  });
  test('une série que la suite de la construction a reprise n’est plus au journal ; un exercice retiré dans l’aperçu non plus', () => {
    const rs = ecrites();
    rs[0].exercices[1].series.pop();   // le raccourci a repris la série en plus
    expect(P.journalDuProgramme(seances(rs, { curl_biceps_haltere: { base: 3, zones: { bras: 1 } } }), ['bras'], f)).toEqual({});
    const s = seances(ecrites(), { curl_biceps_haltere: { base: 3, zones: { bras: 1 } } });
    s[0].exercices = s[0].exercices.slice(0, 1);
    expect(P.journalDuProgramme(s, ['bras'], f)).toEqual({});
    // Une place neuve que la personne a enlevée dans l'aperçu : « Arrêter » ne nommera pas un exercice absent.
    const v = seances(ecrites(), { extension_triceps_poulie_haute: { base: 0, zones: { bras: 3 } } });
    v[1].exercices = v[1].exercices.slice(0, 1);
    expect(P.journalDuProgramme(v, ['bras'], f)).toEqual({});
  });
  test('⚠️ DISCRIMINANT R139-1 — deux muscles sur la même ligne : des parts qui se suivent, et les deux arrêts rendent tout, dans les deux ordres', () => {
    const rs = [rt('A', l('developpe_couche_haltere', 5, 9))], marque = { developpe_couche_haltere: { base: 3, zones: { poitrine: 1, epaules: 1 } } };
    [['poitrine', 'epaules'], ['epaules', 'poitrine']].forEach((ordre) => {
      const j = P.journalDuProgramme(seances(rs, marque), ordre, f), n = (r) => r[0].exercices[0].series.length;
      expect([j.poitrine, j.epaules].map((x) => x.ops[0].monte[0].de).sort()).toEqual([3, 4]);
      const un = J.defaire(rs, j[ordre[0]].ops, j[ordre[1]].ops), deux = J.defaire(un.routines, un.autres, []);
      expect([n(un.routines), n(deux.routines)]).toEqual([4, 3]);
    });
  });
  test('⚠️ DISCRIMINANT R139-1 — une place neuve à deux muscles va au premier servi par la construction, quel que soit l’ordre du profil', () => {
    const s = () => seances([rt('A', l('developpe_couche_haltere', 3, 9))], { developpe_couche_haltere: { base: 0, zones: { poitrine: 2, epaules: 1 } } });
    const plus = (ordre) => { const j = P.journalDuProgramme(s(), ordre, f); return Object.keys(j).filter((z) => j[z].ops[0].plus.length); };
    expect(plus(['epaules', 'poitrine'])).toEqual(plus(['poitrine', 'epaules']));
    expect(plus(['epaules', 'poitrine'])).toEqual([window.THSemaine.ZONES.map((z) => z.cle).filter((z) => z === 'poitrine' || z === 'epaules')[0]]);
  });
  test('deux muscles, une seule série restante', () => {
    // Une des deux séries a été reprise ensuite : une seule reste à rendre, jamais comptée deux fois.
    const court = P.journalDuProgramme(seances([rt('A', l('developpe_couche_haltere', 4, 9))], { developpe_couche_haltere: { base: 3, zones: { poitrine: 1, epaules: 1 } } }), ['poitrine', 'epaules'], f);
    expect([Object.keys(court), court[Object.keys(court)[0]].ops[0].monte]).toEqual([[expect.any(String)], [{ s: 'developpe_couche_haltere', de: 3, a: 4 }]]);
  });
  test('sans marque, sans priorité : aucun journal', () => {
    expect([P.journalDuProgramme(seances(ecrites(), {}), ['bras'], f), P.journalDuProgramme(null, null, f)]).toEqual([{}, {}]);
  });
  test.each(['bras', 'mollets', 'epaules'])('la vraie construction marque ses lignes (%s) : son journal rend le compte sans la priorité', (z) => {
    const vrai = require('./helpers-programmes-de-reference.js').catalogue();
    Object.keys(vrai).forEach((s) => { vrai[s].slug = s; });
    const G = window.THConstruction, ex = (r) => r.exercices.filter((x) => x.reps).map((x) => l(x.exercise_slug, x.series, x.reps));
    const e = { jours: 2, objectif: 'muscle', phase: 'maintien', materiel: 'salle_complete', anciennete: '1_a_3_ans', faits: {}, ecartes: [], priorites: [z], duree_seance_min: 45 };
    const b = G.construireAvecFaits(vrai, e, { cible: 45, declaree: 45, priorites: e.priorites, catalogue: vrai, structureDe: (r) => Moteur.structureDeRoutine(ex(r), vrai), refusPaires: [], refusStables: [], supersets: null });
    const rs = b.routines.map((r) => rt(r.nom, ...ex(r)));
    const j = P.journalDuProgramme(b.routines.map((r, i) => ({ id: r.nom, lignes: r.exercices, exercices: rs[i].exercices })), [z], { jour: 'j', catalogue: vrai });
    const rendu = J.defaire(rs, j[z].ops, []).routines;
    // Une ligne « prioritaire » sans marque serait une série que rien ne sait rendre.
    expect(b.routines.flatMap((r) => r.exercices).filter((x) => x.prioritaire && !x.pour)).toEqual([]);
    expect(P.seriesDuMuscle(rs, z, vrai)).toBeGreaterThan(j[z].n);
    expect(P.seriesDuMuscle(rendu, z, vrai)).toBe(j[z].n);
  });
});
