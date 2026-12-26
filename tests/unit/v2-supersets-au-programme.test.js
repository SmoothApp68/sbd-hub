// « Enchaîner des exercices ? » (23/12/2026) — le choix et les paires séparées (`profiles.supersets`, v2_173), les paires que le coach propose sur
// « Oui » sans attendre le manque de temps (V7 amendé), rien après « Non » (V11), « Les séparer » (la paire, par ses deux slugs), « trop loin »
// (les deux mêmes types de matériel), les phrases du bloc de l'aperçu, la reco du coach (le temps limité) et la note de la dégressive.
const fs = require('fs');
const path = require('path');
require('../../v2/js/periode.js');
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
const Moteur = require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
const Profil = require('../../v2/js/profil.js');
const G = require('../../v2/js/generateur.js');
const Reco = require('../../v2/js/reco.js');

const DONNEES = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-66d-generateur.json'), 'utf8'));
const copie = (x) => JSON.parse(JSON.stringify(x));
const base = (nom, plus) => Object.assign(copie(DONNEES.cas.filter((c) => c.nom === nom)[0].entree), { catalogue: DONNEES.catalogue }, plus || {});
const groupes = (s) => s.routines[0].exercices.filter((x) => x.groupe_superset !== null).map((x) => x.exercise_slug + ':' + x.groupe_superset);
const CURL = 'curl_biceps_haltere', EXT = 'extension_triceps_poulie_haute', TRACT = 'tractions', DEV = 'developpe_couche_haltere';

describe('associer — « Oui », « Non » et les paires séparées', () => {
  test('sans réponse et sans manque de temps : aucune paire (comme avant)', () => {
    expect(groupes(G.associer(base('associer-sans-manque-de-temps')))).toEqual([]);
  });
  test('« Oui » sans manque de temps : les paires permises, V7 amendé, V6 à V11 vides', () => {
    const e = base('associer-sans-manque-de-temps', { supersets: 'oui' });
    const s = G.associer(e);
    expect(groupes(s)).toEqual([TRACT + ':1', DEV + ':1', CURL + ':2', EXT + ':2']);
    expect(G.verifierAssociation(e, s)).toEqual([]);
  });
  test('« Non » avec un manque de temps : aucune paire nouvelle ; une paire posée de force se voit (V11)', () => {
    const e = base('associer-haut', { supersets: 'non' });
    const s = G.associer(e);
    expect(groupes(s)).toEqual([]);
    expect(G.verifierAssociation(e, s)).toEqual([]);
    const t = copie(s);
    t.routines[0].exercices.filter((x) => x.exercise_slug === CURL || x.exercise_slug === EXT).forEach((x) => { x.groupe_superset = 7; });
    // les deux sont déjà contigus dans la sortie d'origine : la faute est V11, pas V7
    expect(G.verifierAssociation(e, t)).toContain('V11 un superset alors que la personne a dit non');
  });
  test('une paire séparée (ses deux slugs, dans n\'importe quel ordre) n\'est plus proposée, même avec un autre nom de séance', () => {
    const e = base('associer-sans-manque-de-temps', { supersets: 'oui', refus_stables: [[EXT, CURL]] });
    e.routines[0].nom = 'Une séance renommée';
    const s = G.associer(e);
    expect(groupes(s)).toEqual([TRACT + ':1', DEV + ':1']);
    expect(G.verifierAssociation(e, s)).toEqual([]);
    const t = copie(G.associer(base('associer-sans-manque-de-temps', { supersets: 'oui' })));
    expect(G.verifierAssociation(e, t)).toContain('V11 une paire que la personne a séparée');
  });
  test('« trop loin » écarte aussi les paires qui demandent les deux MÊMES types de matériel, et rien d\'autre', () => {
    const cat = DONNEES.catalogue;
    expect(cat[CURL].equipement).toBe('haltere');
    expect(cat[EXT].equipement).toBe('poulie');
    const sep = G.separationsDesPaires(cat, [[CURL, EXT, 'trop_loin']]);
    expect(sep(CURL, EXT)).toBe('separee');
    expect(sep('curl_marteau_haltere', 'extension_triceps_corde')).toBe('loin');     // haltère + poulie
    expect(sep('curl_biceps_poulie', 'extension_triceps_poulie_haute')).toBeNull();   // poulie + poulie : un autre couple de types
    // pas envie : la paire seule
    const seule = G.separationsDesPaires(cat, [[CURL, EXT, 'pas_envie']]);
    expect(seule('curl_marteau_haltere', 'extension_triceps_corde')).toBeNull();
    expect(seule(CURL, EXT)).toBe('separee');
  });
  test('« Oui » sans aucune paire valable : on le dit (jamais forcé), et on dit que « trop loin » en a écarté', () => {
    const e = base('associer-sans-manque-de-temps', { supersets: 'oui', refus_stables: [[CURL, EXT, 'trop_loin'], [TRACT, DEV, 'trop_loin']] });
    const s = G.associer(e);
    expect(groupes(s)).toEqual([]);
    const j = s.journal.filter((x) => x.type === 'aucune_paire')[0];
    expect(j.routine).toBe('Haut');
    expect(j.ecartees_trop_loin).toBeGreaterThan(0);
  });
  test('une paire habituelle se garde après un « Non » (décision 266 : un « Non » ne défait pas ce que la personne fait déjà)', () => {
    const e = base('associer-sans-manque-de-temps', { supersets: 'non' });
    e.routines[0].exercices.forEach((x) => {
      if (x.exercise_slug === CURL || x.exercise_slug === EXT) { x.groupe_superset = 1; x.superset_habituel = { n: 5, m: 6 }; }
    });
    expect(groupes(G.associer(e))).toEqual([CURL + ':1', EXT + ':1']);
  });
});

describe('lignesDesSupersets — les phrases du bloc de l\'aperçu', () => {
  const nommer = (s) => ({ [CURL]: 'Curl biceps haltère', [EXT]: 'Extension triceps poulie haute' }[s] || s);
  const e = base('associer-sans-manque-de-temps', { supersets: 'oui' });
  const s = G.associer(e), paires = G.pairesDuCoach(s.routines);
  test('une ligne par paire, avec ses minutes et « Les séparer »', () => {
    const v = G.lignesDesSupersets({ choix: 'oui', paires, cartes: s.routines, separees: [], derniere: null, nommer });
    expect(v.titre).toBe('Enchaîner des exercices · 2');
    // les minutes de la séance affichée (arrondies vers le bas) ; sous la minute, ou sans elles, on ne les dit pas
    expect(G.lignesDesSupersets({ choix: 'oui', paires, cartes: s.routines, separees: [], derniere: null, nommer, gainDe: () => 150 }).lignes[1].texte).toMatch(/: ≈ 2 min de moins\.$/);
    expect(G.lignesDesSupersets({ choix: 'oui', paires, cartes: s.routines, separees: [], derniere: null, nommer, gainDe: () => 20 }).lignes[1].texte).toMatch(/dans Haut\.$/);
    expect(v.lignes[1].boutons).toEqual([{ cle: 'separer:Haut:' + CURL + ':' + EXT, libelle: 'Les séparer' }]);
  });
  test('la raison est facultative : deux puces juste après un geste, puis « Remettre »', () => {
    const v = G.lignesDesSupersets({ choix: 'oui', paires: [], cartes: s.routines, separees: [[CURL, EXT, 'trop_loin']], derniere: [CURL, EXT], nommer });
    expect(v.lignes.map((l) => l.texte)).toEqual([
      expect.stringMatching(/^Il ne reste aucune paire dans tes séances\. Celles qui demandent les mêmes types de matériel/),
      'Curl biceps haltère et extension triceps poulie haute : séparés. Pourquoi ? C’est facultatif.',
      'Curl biceps haltère et extension triceps poulie haute : séparés (trop loin).']);
    expect(v.lignes[1].boutons.map((b) => b.cle)).toEqual(['raison:pas_envie', 'raison:trop_loin']);
    expect(v.lignes[2].boutons[0].cle).toBe('remettre:' + CURL + ':' + EXT);
  });
  test('une paire que la personne fait déjà est dans sa séance : on ne dit pas « aucune paire » à côté d’elle', () => {
    const cartes = [{ nom: 'Haut', exercices: [{ exercise_slug: CURL, groupe_superset: 1, superset_habituel: { n: 8, m: 8 } }, { exercise_slug: EXT, groupe_superset: 1, superset_habituel: { n: 8, m: 8 } }] }];
    const v = G.lignesDesSupersets({ choix: 'oui', paires: [], cartes, separees: [], derniere: null, nommer });
    expect(v.lignes[0].texte).toBe('Je garde les paires que tu fais déjà. Je n’en ai pas d’autre à te proposer.');
  });
  test('⚠️ DISCRIMINANT (25/12/2026) — sans réponse, les paires du coach se disent et se séparent aussi ; « Non », ou rien d\'enchaîné : rien', () => {
    const v = G.lignesDesSupersets({ choix: null, paires, cartes: s.routines, separees: [], derniere: null, nommer });
    expect(v.lignes.map((l) => l.boutons[0].libelle)).toEqual(['Les séparer', 'Les séparer']);
    expect(G.lignesDesSupersets({ choix: 'non', paires, cartes: s.routines, separees: [[CURL, EXT]], derniere: null, nommer })).toBeNull();
    expect(G.lignesDesSupersets({ choix: null, paires: [], cartes: [], separees: [], derniere: null, nommer })).toBeNull();
  });
  test('séparer puis remettre, sur les séances affichées : la paire se défait et se refait telle quelle, l\'autre et les retouches ne bougent pas', () => {
    const cartes = copie(s.routines);
    cartes[0].exercices[0].series = 9;                                   // une retouche de la personne
    const separee = G.accorderAuxSeparations(cartes, paires, G.separationsDesPaires(DONNEES.catalogue, [[EXT, CURL]]));
    expect(groupes({ routines: separee })).toEqual([TRACT + ':1', DEV + ':1']);
    expect(separee[0].exercices[0].series).toBe(9);
    const remise = G.accorderAuxSeparations(separee, paires, G.separationsDesPaires(DONNEES.catalogue, []));
    expect(remise).toEqual(cartes);
  });
  test('une paire retouchée depuis (plus contiguë) ne se dit pas', () => {
    const cartes = copie(s.routines);
    cartes[0].exercices.forEach((x) => { if (x.exercise_slug === EXT) x.groupe_superset = null; });
    const v = G.lignesDesSupersets({ choix: 'oui', paires, cartes, separees: [], derniere: null, nommer });
    expect(v.titre).toBe('Enchaîner des exercices · 1');
  });
});

describe('profil — `profiles.supersets`', () => {
  test('une valeur valide : le choix et des paires sans doublon, la raison connue seulement', () => {
    expect(Profil.supersetsValides({ choix: 'oui', refus: [['a', 'b', 'trop_loin'], ['b', 'a'], ['c', 'd', 'inconnue'], ['e', 'e'], 'x'] }))
      .toEqual({ choix: 'oui', refus: [['a', 'b', 'trop_loin'], ['c', 'd']] });
    expect(Profil.supersetsValides({ choix: 'peut-être' })).toBeNull();
    expect(Profil.supersetsValides(['oui'])).toBeNull();
    expect(Profil.supersetsValides(null)).toBeNull();
  });
  test('au plus 40 paires (le CHECK de la base) : la plus ancienne s\'efface, jamais celle qu\'on vient de séparer', () => {
    const refus = Array.from({ length: 60 }, (_, i) => ['a' + i, 'b' + i]);
    expect(Profil.supersetsValides({ choix: 'oui', refus }).refus).toHaveLength(40);
    const plein = { supersets: { choix: 'oui', refus: refus.slice(0, 40) } };
    const apres = Profil.avecPaireSeparee(plein, 'neuf', 'autre');
    expect(apres.refus).toHaveLength(40);
    expect(apres.refus[39]).toEqual(['neuf', 'autre']);
    expect(apres.refus[0]).toEqual(['a1', 'b1']);
  });
  test('séparer puis remettre : la même entrée, la raison la plus récente gagne', () => {
    const p = { supersets: { choix: 'oui', refus: [] } };
    const a = Profil.avecPaireSeparee(p, 'x', 'y');
    expect(a.refus).toEqual([['x', 'y']]);
    const b = Profil.avecPaireSeparee({ supersets: a }, 'y', 'x', 'pas_envie');
    expect(b.refus).toEqual([['y', 'x', 'pas_envie']]);
    expect(Profil.sansPaireSeparee({ supersets: b }, 'x', 'y').refus).toEqual([]);
  });
  test('⚠️ DISCRIMINANT (25/12/2026) — le droit d\'enchaîner : une seule lecture, qui dit « non » au débutant, à 65 ans et plus sans « Oui », et à qui a dit « Non »', () => {
    const refus = [['a', 'b']], jour = new Date('2026-12-25'), ne = { jeune: '1992-05-01', age: '1955-05-01' };
    const lire = (choix, x) => Profil.supersetsPourConstruire(Object.assign({ objectif: 'muscle', anciennete: '1_a_3_ans', date_naissance: ne.jeune },
      choix ? { supersets: { choix, refus } } : {}, x), jour);
    expect([lire('oui'), lire('non'), lire(null)]).toEqual([{ choix: 'oui', refus }, { choix: 'non', refus }, { choix: null, refus: [] }]);
    ['oui', 'non', null].forEach((c) => expect(lire(c, { anciennete: 'moins_1_an' }).choix).toBe('non'));
    expect([lire('oui', { date_naissance: ne.age }).choix, lire(null, { date_naissance: ne.age }).choix]).toEqual(['oui', 'non']);
    expect(lire(null, { date_naissance: null }).choix).toBeNull();   // pas de date : rien de deviné
    // Un but sans la question : « Non » vaut toujours, un vieux « Oui » ne fait pas enchaîner sans manque de temps.
    expect([lire('oui', { objectif: 'forme' }).choix, lire('non', { objectif: 'forme' }).choix]).toEqual([null, 'non']);
  });
});

describe('THReco — supersets et dégressive', () => {
  test('conseillé « Oui » quand le temps est limité, jamais sans réponse ni avec de la marge', () => {
    const v = Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans', temps: 'moins' }, null, { aujourdhui: new Date('2026-12-23') });
    expect(v.cles).toEqual(['oui']);
    expect(v.dit).toBe('Oui, pour gagner du temps');
    expect(v.sources.map((x) => x.cle || x.type)).toBeTruthy();
    expect(Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans', temps: 'max' }, null, {}).cles).toEqual(['oui']);
    expect(Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans', temps: 'marge' }, null, {})).toBeNull();
    expect(Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans' }, null, {})).toBeNull();
    // 25/12/2026 : aucune étude lue à 65 ans et plus, pas de conseil.
    expect(Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans', temps: 'max', date_naissance: '1955-05-01' }, null, { aujourdhui: new Date('2026-12-25') })).toBeNull();
  });
  test('la reco cite une étude lue : auteurs, année, effectif ; aucun chiffre qui n\'est pas dans la source', () => {
    ['reco.supersets.temps', 'reco.degressive.temps'].forEach((k) => {
      const [src] = Moteur.sourcesDeRegles([k]);
      expect(src.type).toBe('etude');
      expect(src.texte).toMatch(/méta-analyse/);
    });
    expect(Moteur.SOURCES['reco.supersets.temps'].effectif).toBe('méta-analyse, 19 études, 313 personnes');
    expect(Moteur.SOURCES['reco.degressive.temps'].effectif).toBe('méta-analyse, 6 études, 142 personnes');
  });
  test('si la personne choisit « Non » alors que la reco dit « Oui » : une ligne, aucun reproche', () => {
    const v = Reco.vue('supersets', { objectif: 'muscle', anciennete: '3_a_5_ans', temps: 'moins' }, 'non', {});
    expect(v.divergence).toBe('Tu choisis de ne pas enchaîner : je ne te propose aucune paire. Ton choix est gardé.');
  });
  test('la dégressive : une note, jamais pour un débutant ni pour 65 ans et plus', () => {
    const v = Reco.vue('degressive', { debutant: false, plus65: false }, null, { aujourdhui: new Date('2026-12-23') });
    expect(v.dit).toBe('une option si le temps te manque');
    expect(v.raison).toMatch(/six études et 142 personnes de 19 à 27 ans/);
    expect(Reco.vue('degressive', { debutant: true }, null, {})).toBeNull();
    expect(Reco.vue('degressive', { plus65: true }, null, {})).toBeNull();
  });
});

describe('le raccourci de temps après une réponse', () => {
  test('`raccourcirRoutine` ne groupe aucune paire avec `sansSuperset` (les autres étapes compensent)', () => {
    const structure = base('associer-haut').structures[0];
    const sans = Moteur.raccourcirRoutine(structure, 40, [], { sansSuperset: true });
    const avec = Moteur.raccourcirRoutine(structure, 40, []);
    expect(sans.journal.filter((j) => j.quoi === 'superset')).toEqual([]);
    expect(avec.journal.filter((j) => j.quoi === 'superset').length).toBeGreaterThan(0);
    // la suite compense : la séance sans paire du raccourci tient autant que possible la cible
    expect(Moteur.dureeEstimee(sans.exercices)).toBeLessThanOrEqual(Moteur.dureeEstimee(structure));
  });
});

describe('« J’ai peu de temps » lit la réponse (CTD-2, 23/12/2026)', () => {
  const vm = require('vm');
  const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const corps = APP.match(/^  function optionsDeLaCoupe\b[\s\S]*?^  }/m)[0];
  const paires = (supersets, plus) => {
    const e = base('associer-haut');
    const ctx = { racine: {}, Profil, Generateur: G, profil: Object.assign({ objectif: 'muscle', anciennete: '1_a_3_ans', supersets }, plus), parSerieDeLaPersonne: () => null, INDEX: e.catalogue };
    vm.createContext(ctx);
    vm.runInContext(corps, ctx);
    return Moteur.raccourcirRoutine(e.structures[0], 40, [], vm.runInContext('optionsDeLaCoupe(null, null, [], INDEX)', ctx))
      .journal.filter((j) => j.quoi === 'superset').map((j) => [j.slug, j.avec]);
  };
  test('⚠️ DISCRIMINANT — « Non » : aucune paire ; sans réponse ou « Oui » : comme avant ; une paire séparée ne revient pas', () => {
    const avant = paires(null);
    expect(avant.length).toBeGreaterThan(0);
    expect(paires({ choix: 'non', refus: [] })).toEqual([]);
    expect(paires({ choix: 'oui', refus: [] })).toEqual(avant);
    expect(paires({ choix: 'oui', refus: [[avant[0][1], avant[0][0]]] })).not.toContainEqual(avant[0]);
    expect(paires(null, { anciennete: 'moins_1_an' })).toEqual([]);      // 25/12/2026 : le débutant, et 65 ans et plus sans « Oui »
    expect(paires(null, { date_naissance: '1950-01-01' })).toEqual([]);
  });
});

describe('« Pourquoi » du superset (MOTEUR, delta du 23/12/2026)', () => {
  test('un exercice, puis deux : les noms, le temps gagné, l\'effort ressenti ; jamais « plus de reps », aucun chiffre', () => {
    const un = Moteur.pourquoiSuperset({ avec: ['Triceps (Poulie)'] });
    expect(un).toContain('avec Triceps (Poulie)\u00a0: tu te reposes après le tour, donc ta séance est plus courte.');
    expect(un).toContain('C\u2019est un gain de temps, pas un gain de muscle.');
    expect(un).not.toMatch(/reps|\d/);
    expect(Moteur.pourquoiSuperset({ avec: ['A', 'B', 'C'] })).toContain('avec A, B et C');
    expect(Moteur.pourquoiSuperset({ avec: [] })).toBeNull();
    expect(Moteur.pourquoiSuperset(null)).toBeNull();
  });
});

describe('Q41 — deux poulies d\'abord, à économie égale', () => {
  test('le curl à la poulie part avec le triceps à la poulie, pas avec celui aux haltères, pourtant plus proche', () => {
    const cat = { dev: { slug: 'dev', muscles_primaires: ['pectoraux'], equipement: 'machine', mesure: 'charge_reps' },
      curl: { slug: 'curl', muscles_primaires: ['biceps'], equipement: 'poulie', mesure: 'charge_reps' },
      th: { slug: 'th', muscles_primaires: ['triceps'], equipement: 'haltere', mesure: 'charge_reps' },
      tp: { slug: 'tp', muscles_primaires: ['triceps'], equipement: 'poulie', mesure: 'charge_reps' } };
    const l = ['dev', 'curl', 'th', 'tp'];
    const e = (c) => ({ catalogue: c, cible_min: null, supersets: 'oui',
      routines: [{ nom: 'A', exercices: l.map((s) => ({ exercise_slug: s, groupe_superset: null })) }],
      structures: [l.map((s) => ({ slug: s, mesure: 'charge_reps', tr: 3, ch: 0, deg: 0, duree: null, repos: 90, prim: c[s].muscles_primaires, sec: [], stab: [] }))] });
    const paire = (c) => G.associer(e(c)).journal.filter((j) => j.type === 'superset').map((j) => j.a + '+' + j.b);
    expect(paire(cat)).toEqual(['curl+tp']);
    const sansPoulie = JSON.parse(JSON.stringify(cat)); sansPoulie.tp.equipement = 'machine';
    expect(paire(sansPoulie)).toEqual(['curl+th']);
  });
});

describe('V12 — jamais un exercice qui charge le bas du dos dans une paire du coach', () => {
  const m = (slug, equipement, prim, sec, stab) => ({ slug, equipement, mesure: 'charge_reps', muscles_primaires: prim, muscles_secondaires: sec, muscles_stabilisateurs: stab });
  const CAT = {
    presse: m('presse', 'machine', ['quadriceps'], ['fessiers', 'adducteurs'], []),
    penche: m('penche', 'barre', ['haut_du_dos', 'grand_dorsal'], ['biceps'], ['abdominaux', 'bas_du_dos']),
    assis: m('assis', 'poulie', ['haut_du_dos', 'grand_dorsal'], ['biceps'], ['avant_bras']),
    couche: m('couche', 'haltere', ['pectoraux'], ['triceps', 'deltoide_anterieur'], []) };
  const entree = (l) => ({ catalogue: CAT, cible_min: null, supersets: 'oui',
    routines: [{ nom: 'A', exercices: l.map((s) => ({ exercise_slug: s, series: 3, groupe_superset: null })) }],
    structures: [l.map((s) => ({ slug: s, mesure: 'charge_reps', tr: 3, ch: 0, deg: 0, duree: null, repos: 120, prim: CAT[s].muscles_primaires, sec: CAT[s].muscles_secondaires, stab: CAT[s].muscles_stabilisateurs }))] });
  test('le rowing penché et le couché aux haltères ne s\'enchaînent pas ; le rowing assis à la poulie, oui', () => {
    expect(groupes(G.associer(entree(['presse', 'penche', 'couche'])))).toEqual([]);
    expect(groupes(G.associer(entree(['presse', 'assis', 'couche'])))).toEqual(['assis:1', 'couche:1']);
  });
  test('le vérificateur le refuse', () => {
    const e = entree(['presse', 'penche', 'couche']), s = JSON.parse(JSON.stringify({ routines: e.routines }));
    s.routines[0].exercices[1].groupe_superset = s.routines[0].exercices[2].groupe_superset = 1;
    expect(G.verifierAssociation(e, s)).toEqual(['V8 un gros mouvement à la barre en superset', 'V12 un exercice qui charge le bas du dos en superset']);
  });
});

describe('la question se pose à qui construit un programme, avec ou sans historique', () => {
  require('../../v2/js/construction-par-cibles.js');
  require('../../v2/js/autre-sport.js');
  require('../../v2/js/ma-priorite.js');
  const Q = require('../../v2/js/questionnaire.js');
  const vus = (c) => Q.ecransVisibles(Object.assign({ objectif: 'muscle', refaire: true, anciennete: '3_a_5_ans' }, c));
  test('« Refaire mon programme » : posée aussi à qui a déjà des séances (le volume et les exercices en plus, non)', () => {
    const avec = vus({ aDesSeances: true });
    expect(avec).toContain(Q.SUPERSETS);
    expect(avec).not.toContain(Q.VOLUME);
    expect(avec).not.toContain(Q.ISOLATIONS);
    expect(vus({ aDesSeances: false })).toEqual(expect.arrayContaining([Q.VOLUME, Q.ISOLATIONS, Q.SUPERSETS]));
  });
  test('au questionnaire : seulement sous « Construis-le-moi », jamais sous « Garder ce que je fais » ni avec des routines', () => {
    const c = { refaire: false, aDesSeances: true, historique: 'non_note' };
    expect(vus(Object.assign({}, c, { aDesRoutines: false, programme: 'construis' }))).toContain(Q.SUPERSETS);
    expect(vus(Object.assign({}, c, { aDesRoutines: false, programme: 'deduit' }))).not.toContain(Q.SUPERSETS);
    expect(vus(Object.assign({}, c, { aDesRoutines: true, programme: 'construis' }))).not.toContain(Q.SUPERSETS);
  });
  test('jamais au débutant, ni pour un but qui n\'a pas la question', () => {
    expect(vus({ aDesSeances: true, anciennete: Profil.ANCIENNETE_DEBUTANT })).not.toContain(Q.SUPERSETS);
    expect(vus({ aDesSeances: true, objectif: 'forme' })).not.toContain(Q.SUPERSETS);
  });
});
