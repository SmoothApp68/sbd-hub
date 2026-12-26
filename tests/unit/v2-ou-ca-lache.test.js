/** @jest-environment node */
/**
 * « Où ça lâche ? » et sa suite (26/12/2026, specs/deltas/2026-12-26-ou-ca-lache-et-la-suite.md) : une barre qui cale encore, une question, un échange dans la séance
 * de cette barre, six semaines, deux chiffres, un choix.
 */
const fs = require('fs');
const path = require('path');
const ROWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8'));
let O, M, S, J, cat;
const copie = (slug, neuf, plus) => Object.assign({}, ROWS.find((r) => r.slug === slug), { slug: neuf, nom: neuf }, plus);

beforeAll(() => {
  ['modele', 'profil', 'palier', 'moteur', 'semaine', 'periode', 'routines', 'generateur', 'equilibres', 'cibles', 'seance', 'construction-par-cibles', 'journal-seances', 'priorite', 'point', 'ou-ca-lache']
    .forEach((f) => { const p = path.join(__dirname, '../../v2/js/' + f + '.js'); if (fs.existsSync(p)) require(p); });
  O = global.THOuCaLache; J = global.THJournalSeances; M = global.THModele; S = global.THSeance || require('../../v2/js/seance.js');
  cat = M.indexerExercices(ROWS.concat([
    copie('squat_barre', 'squat_avant', { muscles_primaires: ['quadriceps'], muscles_secondaires: ['fessiers', 'adducteurs'] }),
    copie('curl_biceps_haltere', 'curl_poignets', { muscles_primaires: ['avant_bras'], muscles_secondaires: [], mouvement: null }),
    copie('souleve_de_terre_barre', 'souleve_de_terre_deficit_barre'), copie('souleve_de_terre_barre', 'souleve_de_terre_avec_pause'),
    copie('souleve_de_terre_barre', 'souleve_de_terre_rack_pull'), copie('souleve_de_terre_barre', 'souleve_de_terre_sumo')
  ].filter((x) => !ROWS.some((r) => r.slug === x.slug))));
});

const ligne = (slug, n = 3, reps = 12, plus) => Object.assign({ id: 'l-' + slug, exercise_slug: slug, repos_cible_s: 75, note: 'coudes serrés', groupe_superset: null, zone: null, chauffes_du_coach: null,
  series: Array.from({ length: n }, () => ({ type_serie: 'travail', reps, charge_kg: null, duree_s: null, distance_m: null })) }, plus);
const routine = (id, ...slugs) => ({ id, nom: 'Séance ' + id, dossier: 'P', exercices: slugs.map((s) => (typeof s === 'string' ? ligne(s) : s)).map((l, rang) => Object.assign(l, { rang })) });
const HAUT = () => routine('H', ligne('developpe_couche_barre', 4, 6), 'tirage_poitrine_poulie', 'curl_biceps_haltere', 'extension_triceps_poulie_haute');
const PROFIL = (plus) => Object.assign({ objectif: 'les_deux', materiel: 'salle_complete' }, plus);
const demander = (barre, ou, routines, plus) => O.echange(Object.assign({ barre, choix: O.choixDe(O.table(cat, barre, 'les_deux', false), ou), routines, catalogue: cat, profil: PROFIL(), cartes: {}, gardes: {}, rang: 1 }, plus));
const noms = (l) => l.map((x) => x.exercise_slug);
// « Oui » : la réponse écrite, avec l'échange au journal. « Remettre » : les séances rendues.
const accepte = (barre, e, cartes) => J.poser(Object.assign({}, cartes, { pistes: O.avecReponse(cartes, barre, { ou: 'x', r: 'oui', de: e.de, vers: e.vers, depuis: '2026-11-04' }) }), O.qui(barre), [e.op]);
const remettre = (barre, e, routines) => J.arreter(routines, accepte(barre, e, {}), O.qui(barre)).routines;

describe('à qui la question se pose', () => {
  test.each(['force', 'muscle', 'les_deux'])('%s : les trois barres ont leurs choix', (but) => {
    expect(O.table(cat, 'developpe_couche_barre', but, false).map((c) => c.cle)).toEqual(['bas', 'milieu', 'haut']);
    expect(O.table(cat, 'squat_barre', but, false).map((c) => c.cle)).toEqual(['hanches', 'bas']);
    expect(O.table(cat, 'souleve_de_terre_barre', but, false).map((c) => c.cle)).toEqual(['sol', 'genoux', 'verrouillage', 'prise']);
  });
  test.each(['forme', 'calisthenie', 'sans_reponse', 'inconnu'])('%s : la fiche du but ne l’ouvre pas', (but) => expect(O.table(cat, 'souleve_de_terre_barre', but, false)).toBeNull());
  test('une personne protégée, un haltère, une machine, un autre mouvement, ou une variante de la table : rien', () => {
    expect(O.table(cat, 'developpe_couche_barre', 'force', true)).toBeNull();
    const poses = Object.keys(cat).filter((s) => O.table(cat, s, 'force', false));
    poses.forEach((s) => expect(cat[s].equipement).toBe('barre'));
    Object.values(O.TABLE).flat().forEach((c) => expect(poses).not.toContain(c.vers));
    expect(poses).toContain('developpe_couche_barre');
  });
  test('chaque variante existe au catalogue des tests, et dit d’où vient l’idée', () => {
    Object.values(O.TABLE).flat().forEach((c) => {
      if (c.conseil) return expect(O.conseil(c)).toMatch(/craie.*tiens la dernière rep/);
      expect(['coachs', 'nous']).toContain(c.source);
      if (c.vers !== 'squat_avec_pause_barre') expect(cat[c.vers]).toBeTruthy();
      expect(O.precision(c, 3)).toMatch(/aucune étude ne l[ea] prouve\.$/);
    });
  });
});

describe('l’échange', () => {
  test('couché, « en haut » : la prise serrée prend la place de l’extension triceps, avec autant de séries, dans la séance du couché', () => {
    const e = demander('developpe_couche_barre', 'haut', [routine('B', 'squat_barre', 'extension_triceps_poulie_haute'), HAUT()]);
    expect([e.de, e.vers, e.routine, e.series]).toEqual(['extension_triceps_poulie_haute', 'developpe_couche_prise_serree', 'H', 3]);
    expect(e.voulues.map((l) => l.exercise_slug)).toEqual(['developpe_couche_barre', 'tirage_poitrine_poulie', 'developpe_couche_prise_serree', 'curl_biceps_haltere']);
    const neuve = e.voulues[2];
    expect(neuve.series.map((s) => [s.type_serie, s.reps, s.charge_kg])).toEqual([1, 2, 3].map(() => ['travail', M.specialiteDe('les_deux').programme.reps[1], null]));
    // Les autres lignes sont celles d'avant, pas des copies refaites.
    expect(e.voulues[0].series).toHaveLength(4);
  });
  test('« Remettre » rend la ligne telle qu’elle était : séries, reps, repos et note', () => {
    const h = HAUT(), e = demander('developpe_couche_barre', 'haut', [h]);
    const rendue = remettre('developpe_couche_barre', e, [Object.assign({}, h, { exercices: e.voulues })])[0].exercices[3];
    expect([rendue.exercise_slug, rendue.repos_cible_s, rendue.note, rendue.series.map((s) => s.reps)]).toEqual(['extension_triceps_poulie_haute', 75, 'coudes serrés', [12, 12, 12]]);
  });
  test('la variante déjà enlevée : rien à remettre ; l’ancien exercice déjà revenu : la variante seule part', () => {
    const h = HAUT(), e = demander('developpe_couche_barre', 'haut', [h]);
    const rendue = (exercices) => noms(remettre('developpe_couche_barre', e, [Object.assign({}, h, { exercices })])[0].exercices);
    expect(rendue(h.exercices)).toEqual(noms(h.exercices));
    expect(rendue(e.voulues.concat([ligne('extension_triceps_poulie_haute')])))
      .toEqual(['developpe_couche_barre', 'tirage_poitrine_poulie', 'curl_biceps_haltere', 'extension_triceps_poulie_haute']);
  });
  test('ce qui ne bouge jamais : un superset, une priorité, un exercice gardé, le journal de « Ta priorité », une variante déjà au programme', () => {
    const autre = (l) => routine('H', 'developpe_couche_barre', l);
    expect(demander('developpe_couche_barre', 'haut', [autre(ligne('extension_triceps_poulie_haute', 3, 12, { groupe_superset: 1 }))])).toBeNull();
    expect(demander('developpe_couche_barre', 'haut', [HAUT()], { gardes: { extension_triceps_poulie_haute: true } })).toBeNull();
    expect(demander('developpe_couche_barre', 'haut', [HAUT()], { profil: PROFIL({ priorites: ['bras'] }) })).toBeNull();
    expect(demander('developpe_couche_barre', 'haut', [HAUT()], { cartes: { ta_priorite_muscles: { bras: { ops: [{ r: 'H', o: 1, plus: [], avant: [], monte: [{ s: 'extension_triceps_poulie_haute', de: 2, a: 3 }] }] } } } })).toBeNull();
    expect(demander('developpe_couche_barre', 'haut', [HAUT(), routine('X', 'developpe_couche_prise_serree')])).toBeNull();
    // Témoin : sans ces raisons, l'échange se fait.
    expect(demander('developpe_couche_barre', 'haut', [autre('extension_triceps_poulie_haute')])).not.toBeNull();
  });
  test('aucune réponse ne finit dans le vide : la question ne se pose que si chacune mène à un échange, à « déjà là » ou à un conseil', () => {
    const issues = (barre, rts, plus) => O.table(cat, barre, 'les_deux', false).map((choix) => O.issue(Object.assign({ barre, choix, routines: rts, catalogue: cat, profil: PROFIL(), cartes: {}, gardes: {} }, plus)));
    const quoi = (l) => l.map((x) => x && x.quoi);
    // Le roumain du même jour laisse sa place à un soulevé : les quatre réponses mènent quelque part.
    const plein = issues('souleve_de_terre_barre', [routine('T', 'souleve_de_terre_barre', 'souleve_de_terre_roumain_haltere')]);
    expect([quoi(plein), O.seDemande(plein)]).toEqual([['echange', 'echange', 'echange', 'conseil'], true]);
    // Rien à échanger : la prise a son conseil, les autres rien ; pas de question.
    const vide = issues('souleve_de_terre_barre', [routine('T', 'souleve_de_terre_barre')]);
    expect([quoi(vide), O.seDemande(vide)]).toEqual([[null, null, null, 'conseil'], false]);
    // La variante est déjà au programme : c'est dit, et une question sans aucun échange ne se pose pas.
    const deja = issues('developpe_couche_barre', [HAUT(), routine('B', 'developpe_couche_avec_pause')]);
    expect([quoi(deja), O.seDemande(deja)]).toEqual([['deja', 'echange', 'echange'], true]);
    expect(O.seDemande([{ quoi: 'deja' }, { quoi: 'conseil' }])).toBe(false);
    expect(O.seDemande([{ quoi: 'echange' }, null])).toBe(false);
    expect(O.deja(O.choixDe(O.TABLE.developpe_couche, 'bas'))).toBe('Noté. Couché avec pause\u00a0: c’est ce que je t’aurais proposé, et c’est déjà dans ton programme. Il ne change pas.');
  });
  test('seules les grandes barres ont la question : ni un soulevé partiel, ni un sumo', () => {
    ['souleve_de_terre_rack_pull', 'souleve_de_terre_sumo'].forEach((s) => expect([!!cat[s], O.table(cat, s, 'force', false)]).toEqual([true, null]));
  });
  test('un soulevé ne prend que la place d’un exercice du même geste : ni l’extension de jambes, ni le leg curl', () => {
    const jour = (...l) => [routine('T', 'souleve_de_terre_barre'), routine('S', 'tirage_poitrine_poulie', ...l)];
    expect(demander('souleve_de_terre_barre', 'sol', jour('extension_jambes', 'leg_curl_assis', 'leg_curl_allonge_machine'))).toBeNull();
    expect(demander('souleve_de_terre_barre', 'sol', jour('extension_jambes', 'souleve_de_terre_roumain_haltere')).de).toBe('souleve_de_terre_roumain_haltere');
  });
  test('jamais plus de séries que la barre', () => {
    const e = demander('developpe_couche_barre', 'haut', [routine('H', 'developpe_couche_barre', ligne('extension_triceps_poulie_haute', 5))]);
    expect([e.series, e.moins, e.voulues[1].series.length]).toEqual([3, true, 3]);
    expect(O.precision(O.choixDe(O.TABLE.developpe_couche, 'haut'), 3, true)).toMatch(/^3 séries\. /);
  });
  test('un second soulevé : à la place d’un roumain, jamais le jour du squat, jamais en plus dans la séance du soulevé', () => {
    const R = 'souleve_de_terre_roumain_haltere', dead = (...l) => routine('T', 'souleve_de_terre_barre', 'leg_curl_assis', 'leg_curl_allonge_machine', ...l);
    expect(demander('souleve_de_terre_barre', 'sol', [dead()])).toBeNull();
    // Un hip thrust ne charge pas le bas du dos : un soulevé à sa place serait une charge de plus.
    expect(demander('souleve_de_terre_barre', 'sol', [dead('hip_thrust_barre')])).toBeNull();
    expect(demander('souleve_de_terre_barre', 'sol', [dead(R)]).ailleurs).toBe(false);
    expect(demander('souleve_de_terre_barre', 'sol', [dead(), routine('S', 'squat_barre', R)])).toBeNull();
    const e = demander('souleve_de_terre_barre', 'sol', [dead(), routine('B', 'developpe_couche_barre', R)]);
    expect([e.routine, e.de, e.ailleurs]).toEqual(['B', R, true]);
    expect(O.proposition(O.choixDe(O.TABLE.souleve_de_terre, 'sol'), 'Soulevé roumain', e.nom)).toMatch(/à la place du soulevé roumain de «.Séance B.»\.$/);
  });
  test('une variante du squat ou du couché reste dans la séance de sa barre', () => {
    expect(demander('squat_barre', 'hanches', [routine('S', 'squat_barre'), routine('B', 'tirage_poitrine_poulie', 'extension_jambes')])).toBeNull();
    expect(demander('developpe_couche_barre', 'haut', [routine('H', 'developpe_couche_barre'), routine('B', 'squat_barre', 'extension_triceps_poulie_haute')])).toBeNull();
  });
  test('la variante passe avant les petits exercices ; « Remettre » rend l’ancien à son rang', () => {
    const h = routine('H', 'developpe_couche_barre', 'tirage_poitrine_poulie', 'curl_biceps_haltere', 'extension_mollets_assis', 'extension_triceps_poulie_haute');
    const e = demander('developpe_couche_barre', 'haut', [h]);
    expect(e.voulues.map((l) => l.exercise_slug)).toEqual(['developpe_couche_barre', 'tirage_poitrine_poulie', 'developpe_couche_prise_serree', 'curl_biceps_haltere', 'extension_mollets_assis']);
    expect(noms(remettre('developpe_couche_barre', e, [Object.assign({}, h, { exercices: e.voulues })])[0].exercices)).toEqual(noms(h.exercices));
    // Le roumain vient avant les petits : le soulevé prend sa place, pas une de plus loin, même sans aucun petit exercice.
    const R = 'souleve_de_terre_roumain_haltere', place = (...l) => demander('souleve_de_terre_barre', 'sol', [routine('T', 'souleve_de_terre_barre', R, ...l)]).voulues.map((x) => x.exercise_slug);
    expect(place('tirage_poitrine_poulie', 'curl_biceps_haltere')).toEqual(['souleve_de_terre_barre', 'souleve_de_terre_deficit_barre', 'tirage_poitrine_poulie', 'curl_biceps_haltere']);
    expect(place('tirage_poitrine_poulie')).toEqual(['souleve_de_terre_barre', 'souleve_de_terre_deficit_barre', 'tirage_poitrine_poulie']);
    // Jamais au milieu d'un superset.
    const g = routine('H', 'developpe_couche_barre', ligne('tirage_poitrine_poulie', 3, 12, { groupe_superset: 1 }), ligne('curl_biceps_haltere', 3, 12, { groupe_superset: 1 }), 'extension_triceps_poulie_haute');
    expect(noms(demander('developpe_couche_barre', 'haut', [g]).voulues)).toEqual(['developpe_couche_barre', 'developpe_couche_prise_serree', 'tirage_poitrine_poulie', 'curl_biceps_haltere']);
  });
});

describe('où en est l’essai', () => {
  const essai = { depuis: '2026-11-04' };   // un mercredi
  const sem = (n, d = 0) => global.THMoteur.ajouterJours('2026-11-04', 7 * n + d);
  const jours = (n) => Array.from({ length: n }, (_, i) => sem(i));
  test('une semaine compte quand la barre ET la variante ont été faites ; celle d’aujourd’hui, seulement finie', () => {
    expect(O.compte(essai, [], [], '2026-11-04')).toMatchObject({ faites: 0, semaine: 1, dort: false });
    expect(O.compte(essai, jours(2), jours(2), sem(1))).toMatchObject({ faites: 1, semaine: 2 });
    expect(O.compte(essai, jours(1), jours(3), sem(3))).toMatchObject({ faites: 1 });
    // La barre abandonnée : l'essai dort, il ne reste pas « semaine 1 » pour toujours.
    expect(O.compte(essai, [], jours(30), sem(30)).dort).toBe(true);
    expect(O.compte(essai, jours(6), jours(6), sem(5))).toMatchObject({ faites: 5, semaine: 6 });
    expect(O.compte(essai, jours(6), jours(6), sem(5, 5))).toMatchObject({ faites: 6, semaine: 6 });
  });
  test('la variante qu’on ne fait plus laisse l’essai dormir ; une vraie coupure fait repartir le compte', () => {
    expect(O.compte(essai, jours(8), jours(1), sem(8)).dort).toBe(true);
    const apres = [sem(0), sem(1), sem(9), sem(10)];
    expect(O.compte(essai, apres, apres, sem(11))).toMatchObject({ faites: 2, depuis: sem(9), dort: false });
  });
  test('en cours : « oui », sans fin, et la variante encore dans la séance', () => {
    const e = demander('developpe_couche_barre', 'haut', [HAUT()]), avec = Object.assign(HAUT(), { exercices: e.voulues });
    const c = (plus) => { const x = accepte('developpe_couche_barre', e, {}); return { pistes: { developpe_couche_barre: Object.assign(x.pistes.developpe_couche_barre, plus) } }; };
    expect(O.enCours(c(), [avec])).toHaveLength(1);
    expect(O.enCours(c(), [HAUT()])).toEqual([]);
    expect(O.enCours(c({ fin: '2026-12-20' }), [avec])).toEqual([]);
    expect(O.enCours(c({ r: 'non' }), [avec])).toEqual([]);
    expect(O.enCours({}, [avec])).toEqual([]);
    // Une séance réécrite entière par le coach : l'essai s'arrête, sa réponse reste (la question ne revient pas).
    const apres = J.sansLesSeances(c(), ['H']);
    expect([O.enCours(apres, [avec]), apres.pistes.developpe_couche_barre.r, apres.pistes.developpe_couche_barre.ops]).toEqual([[], 'oui', []]);
    expect(O.enCours(c(), [Object.assign({}, avec, { exercices: avec.exercices.slice(1) })])).toEqual([]);   // la barre n'est plus au programme
  });
});

describe('ce que le coach dit', () => {
  const c = () => O.choixDe(O.TABLE.developpe_couche, 'haut');
  const series = (d, kg, reps) => Array.from({ length: 6 }, (_, i) => ({ jour: global.THMoteur.ajouterJours(d, 7 * i), charge_kg: kg, reps }));
  const essai = { depuis: '2026-11-04' };
  const dit = (kg, reps, seche) => O.retour(c(), O.bilan(essai, series('2026-09-23', 80, 6).concat(series('2026-11-04', kg, reps))), 'Extension Triceps (Poulie Haute)', 'couché', seche);
  const net = (t) => t.replace(/[\u00a0\u202f]/g, ' ');
  test('la barre a avancé : les deux chiffres, garder d’abord, et jamais « grâce à »', () => {
    const r = dit(82.5, 6);
    expect(net(r.fait)).toBe('Couché : 80 kg × 6 avant, 82,5 kg × 6 après 6 semaines de prise serrée. Tu la gardes ?');
    expect(r.propositions.map((p) => p.type)).toEqual(['piste:garder', 'piste:remettre']);
    expect(r.detail.join(' ')).toMatch(/Je ne sais pas si c’est elle/);
  });
  test('rien n’a bougé : remettre d’abord ; en sèche, tenir est le but, aucun conseil', () => {
    const r = dit(80, 6);
    expect(net(r.fait)).toBe('Couché : toujours 80 kg × 6 après 6 semaines de prise serrée. Je remettrais l’extension triceps.');
    expect(r.propositions[0].type).toBe('piste:remettre');
    expect(dit(80, 6, true)).toMatchObject({ egales: true });
    expect(dit(80, 6, true).fait).not.toMatch(/Je remettrais/);
  });
  test('un jour léger qui monte ne cache pas la barre lourde qui baisse', () => {
    const l = series('2026-09-23', 100, 4).concat(series('2026-09-25', 75, 10), series('2026-11-04', 92.5, 4), series('2026-11-06', 77.5, 10));
    expect(O.repere(l, '2026-11-04')).toEqual({ charge_kg: 100, reps: 4 });
    const b = O.bilan(essai, l);
    expect([b.etat, b.avant.charge_kg, b.apres.charge_kg]).toEqual(['moins', 100, 92.5]);
  });
  test('rien de comparable : le coach le dit et laisse choisir', () => {
    const r = O.retour(c(), O.bilan(essai, []), 'Extension Triceps', 'couché', false);
    expect(r.egales).toBe(true);
    expect(r.fait).toMatch(/pas de quoi comparer/);
  });
  test('la feuille en séance dit quand le coach revient', () => {
    const quand = (faites) => net(O.feuille({ avant: { charge_kg: 80, reps: 6 } }, c(), { faites, semaine: faites + 1 }, 'Extension Triceps', 'couché').lignes[1]);
    expect(quand(1)).toMatch(/Dans 4 semaines, je te montre/);
    expect(quand(4)).toMatch(/À la fin de la semaine prochaine/);
    expect(quand(5)).toMatch(/À la fin de la semaine, /);
  });
  test('la question cite les essais déjà acceptés, et seulement eux', () => {
    expect(net(O.question('développé couché', 9, ['plus de repos', 'une série en plus']))).toBe('Ton développé couché n’a pas bougé depuis 9 séances, même avec plus de repos et une série en plus. Où ça lâche ?');
    expect(O.question('squat', 8, [])).not.toMatch(/même avec/);
  });
  test('une réponse n’efface pas celle d’une autre barre', () => {
    const cartes = { pistes: { squat_barre: { ou: null, le: '2026-12-01' } } };
    expect(O.avecReponse(cartes, 'developpe_couche_barre', { ou: 'bas' })).toEqual({ squat_barre: { ou: null, le: '2026-12-01' }, developpe_couche_barre: { ou: 'bas' } });
    expect(cartes.pistes.developpe_couche_barre).toBeUndefined();
  });
});

describe('un essai et une priorité dans la même séance', () => {
  // La priorité prend le curl, d'abord ou après l'essai ; chacun s'arrête dans les deux ordres : la séance de départ revient, sans une ligne perdue ni en double.
  const priorite = (rt, o) => { const op = J.nouvelOp('H', o), ex = rt.exercices.slice(); J.retirerUneLigne(ex, noms(ex).indexOf('curl_biceps_haltere'), op); op.plus.push('elevation_laterale_haltere'); return [op, Object.assign({}, rt, { exercices: ex.concat([ligne('elevation_laterale_haltere')]) })]; };
  test.each([[true, true], [true, false], [false, true], [false, false]])('essai d’abord : %s, essai arrêté d’abord : %s', (dAbord, arretDAbord) => {
    const B = 'developpe_couche_barre', depart = HAUT();
    let rt = depart, cartes = {};
    const essayer = () => { const e = demander(B, 'haut', [rt], { cartes, rang: J.rangSuivant(cartes) }); cartes = accepte(B, e, cartes); rt = Object.assign({}, rt, { exercices: e.voulues }); };
    const prioriser = () => { const [op, apres] = priorite(rt, J.rangSuivant(cartes)); cartes = J.poser(cartes, 'muscle:epaules', [op]); rt = apres; };
    (dAbord ? [essayer, prioriser] : [prioriser, essayer]).forEach((f) => f());
    expect(noms(rt.exercices).slice().sort()).toEqual(['developpe_couche_barre', 'developpe_couche_prise_serree', 'elevation_laterale_haltere', 'tirage_poitrine_poulie']);
    let r = { routines: [rt], cartes };
    (arretDAbord ? [O.qui(B), 'muscle:epaules'] : ['muscle:epaules', O.qui(B)]).forEach((q) => { r = J.arreter(r.routines, r.cartes, q); });
    expect(noms(r.routines[0].exercices).slice().sort()).toEqual(noms(depart.exercices).slice().sort());
    expect(r.cartes.pistes[B].ops).toEqual([]);
  });
});

describe('« Remettre » pendant la séance', () => {
  test('la fin de séance n’a rien à demander, que des séries soient faites ou non', () => {
    let n = 0;
    const id = () => 'q' + (++n);
    const avant = HAUT(), e = demander('developpe_couche_barre', 'haut', [avant]), avec = Object.assign({}, avant, { exercices: e.voulues.map((l, rang) => Object.assign({}, l, { rang, id: l.id || 'neuve' })) });
    const seance = S.creer({ id: 's', userId: 'U', routine: avec, routineDepart: avec, idSerie: id });
    const rendue = HAUT(), V = e.voulues.findIndex((l) => l.exercise_slug === e.vers);
    const finie = (s) => Object.assign({}, s, { exercices: s.exercices.map((x) => Object.assign({}, x, { series: x.series.map((q) => Object.assign({}, q, { reps: 8, charge_kg: 20, validee_a: '2026-12-26T10:00:00Z' })) })) });
    // Séries faites : la variante reste (un fait), et tient la ligne de l'extension.
    expect(S.ecartsRoutine(finie(S.essaiRemis(seance, V, e.de)), rendue).ecarts).toEqual([]);
    // Rien de fait : l'extension revient dans la séance.
    expect(S.ecartsRoutine(finie(S.essaiRemis(S.remplacerExercice(seance, V, e.de, id), V, e.de)), rendue).ecarts).toEqual([]);
    // Témoin : sans la marque, un vrai « Remplacer » par un autre exercice demande.
    expect(S.ecartsRoutine(finie(S.remplacerExercice(seance, V, 'extension_mollets_assis', id)), rendue).ecarts.length).toBeGreaterThan(0);
    // Un vrai écart à côté : « Reporter » écrit l'ajout, et garde l'extension revenue, jamais la variante.
    [S.essaiRemis(seance, V, e.de), S.essaiRemis(S.remplacerExercice(seance, V, e.de, id), V, e.de)].forEach((s) => {
      const v = S.ecartsRoutine(finie(S.ajouterExercice(s, 'extension_mollets_assis', id)), rendue);
      expect(v.ecarts.map((x) => x.type)).toEqual(['ajoute']);
      expect(v.voulues.map((l) => l.exercise_slug)).toEqual(['developpe_couche_barre', 'tirage_poitrine_poulie', 'curl_biceps_haltere', 'extension_triceps_poulie_haute', 'extension_mollets_assis']);
      expect(v.voulues[3].repos_cible_s).toBe(75);
    });
  });
});
