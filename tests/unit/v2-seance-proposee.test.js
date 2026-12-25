// tests/unit/v2-seance-proposee.test.js
//
// « Le coach te propose une séance » (25/12/2026, v2-atelier/specs/deltas/2026-12-25-seance-proposee.md) : les zones de chaque but, la séance prise dans une vraie semaine du
// créateur de programme, le conseil, les faits, le temps demandé, et ce que la séance garde (les chauffes, son geste).
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.
const fs = require('fs');
const path = require('path');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles', 'deraille', 'seance', 'seance-proposee', 'rendu']
  .forEach((m) => require('../../v2/js/' + m + '.js'));
const P = window.THSeanceProposee, M = window.THModele, Moteur = window.THMoteur, Seance = window.THSeance, Rendu = window.THRendu;
const cat = M.indexerExercices(JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/catalogue-reel-extrait.json'), 'utf8')));

const structure = (rt) => Moteur.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: l.groupe_superset === undefined ? null : l.groupe_superset,
  repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), cat);
const semaine = (o, minutes) => window.THConstruction.construireLeProgramme(cat, Object.assign({ jours: 4, objectif: 'muscle', materiel: 'salle_complete', anciennete: '3_a_5_ans',
  plus65: null, faits: {}, priorites: [], ecartes: [] }, o), { cible: minutes, declaree: minutes, priorites: [], catalogue: cat, refusPaires: [], structureDe: structure });
const e = (slug, series) => ({ exercise_slug: slug, series: series || 3 });
const cles = (o) => P.zonesDuBut(o).map((z) => z.cle);
const ctx = (o) => Object.assign({ frais: {}, dernier: {}, suivante: [], catalogue: cat, voulu: 60 }, o);

describe('les zones, lues dans la fiche du but', () => {
  test('chaque but a les siennes, sans programme en cours puis avec', () => {
    const table = {};
    [null, 'muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((b) => { table[b] = [cles({ objectif: b }).join(' '), cles({ objectif: b, enCours: true }).join(' ')]; });
    expect(table).toEqual({
      null: ['haut bas pousser tirer tout', 'haut bas pousser tirer'],
      muscle: ['haut bas pousser tirer tout', 'haut bas pousser tirer'],
      force: ['tout haut bas', 'haut bas'],
      les_deux: ['tout haut bas', 'haut bas'],
      forme: ['tout', 'tout'],
      calisthenie: ['tout haut bas', 'tout haut bas']
    });
    expect(cles({ objectif: 'calisthenie', simple: true })).toEqual(['tout']);
    expect(P.zonesDuBut({ objectif: 'calisthenie' }).map((z) => z.nom)).toEqual(['Tout le corps', 'Haut du corps', 'Jambes']);
  });
  test('DISCRIMINANT — l’assistance : toujours en Force (sauf « Tout le corps », avec ses barres), seulement avec un programme en cours en Force et muscle', () => {
    const avec = (o) => P.zonesDuBut(o).map((z) => z.cle + ':' + z.avec).join(' ');
    expect(avec({ objectif: 'force' })).toBe('tout:null haut:muscle bas:muscle');
    expect(avec({ objectif: 'force', enCours: true })).toBe('haut:muscle bas:muscle');
    expect(avec({ objectif: 'les_deux' })).toBe('tout:null haut:null bas:null');
    expect(avec({ objectif: 'les_deux', enCours: true })).toBe('haut:muscle bas:muscle');
  });
});

describe('la séance sort d’une vraie semaine du créateur', () => {
  test('sur le vrai catalogue : « pousser » n’a aucun tirage, « tirer » aucune poussée, « haut » aucune jambe, à 45, 60 et 90 min', () => {
    const etage = (slug) => { const z = window.THSemaine.zoneDuMuscle(cat[slug].muscles_primaires[0]); return z && z.etage; };
    [45, 60, 90].forEach((min) => {
      const s6 = semaine({ jours: 6 }, min), s4 = semaine({}, min);
      const pousser = P.versionsDe('pousser', s6, cat), tirer = P.versionsDe('tirer', s6, cat), haut = P.versionsDe('haut', s4, cat), bas = P.versionsDe('bas', s4, cat);
      expect([pousser.length, tirer.length, haut.length, bas.length]).toEqual([2, 2, 2, 2]);
      const muscles = (l) => l.flatMap((rt) => rt.exercices.flatMap((x) => cat[x.exercise_slug].muscles_primaires));
      expect(muscles(pousser)).not.toEqual(expect.arrayContaining(['grand_dorsal']));
      expect(muscles(pousser)).not.toEqual(expect.arrayContaining(['biceps']));
      expect(muscles(tirer)).not.toEqual(expect.arrayContaining(['pectoraux']));
      haut.forEach((rt) => rt.exercices.forEach((x) => expect(etage(x.exercise_slug)).not.toBe('bas')));
      bas.forEach((rt) => rt.exercices.forEach((x) => expect(etage(x.exercise_slug)).not.toBe('haut')));
    });
  });
  test('l’assistance n’a plus les barres du programme, le roumain compris, mais garde le même mouvement aux haltères', () => {
    const rt = { exercices: ['squat_barre', 'developpe_couche_barre', 'souleve_de_terre_roumain_barre', 'souleve_de_terre_roumain_haltere', 'developpe_militaire_barre', 'leg_curl_assis'].map((s) => e(s)) };
    expect(P.sansLesBarres(rt, cat).exercices.map((x) => x.exercise_slug)).toEqual(['souleve_de_terre_roumain_haltere', 'developpe_militaire_barre', 'leg_curl_assis']);
    expect(rt.exercices).toHaveLength(6);
    expect([P.tempsDeConstruction(30, true), P.tempsDeConstruction(90, true), P.tempsDeConstruction(30, false)]).toEqual([45, 90, 30]);
  });
  test('DISCRIMINANT — deux exercices : proposés quand c’est le temps qui manque, jamais quand c’est le matériel', () => {
    const v = (n) => ({ exercices: Array.from({ length: n }, () => e('squat_barre')) });
    expect(P.versionsUtiles([v(2), v(3)], () => { throw new Error('inutile'); }).map((x) => x.exercices.length)).toEqual([3]);
    expect(P.versionsUtiles([v(2)], () => [v(4)])).toHaveLength(1);
    expect(P.versionsUtiles([v(2)], () => [v(2)])).toEqual([]);
    expect(P.versionsUtiles([v(1)], () => [v(4)])).toEqual([]);
  });
});

describe('le conseil', () => {
  const haut = { cle: 'haut', versions: [{ minutes: 45, exercices: [e('developpe_couche_barre'), e('rowing_poulie_assis')] }] };
  const bas = { cle: 'bas', versions: [{ minutes: 45, exercices: [e('squat_barre'), e('leg_curl_assis')] }] };
  const tout = { cle: 'tout', versions: [{ minutes: 45, exercices: [e('squat_barre'), e('developpe_couche_barre')] }] };
  test('rien de lu : tout le corps, ou aucun conseil ; une seule zone : aucun conseil', () => {
    expect(P.zoneConseillee([haut, bas, tout], ctx())).toBe('tout');
    expect(P.zoneConseillee([haut, bas], ctx())).toBe(null);
    expect(P.zoneConseillee([haut], ctx({ dernier: { pectoraux: '2026-12-20' } }))).toBe(null);
  });
  test('ce qui a travaillé hier passe après, puis la prochaine séance, puis ce qui a travaillé il y a le plus longtemps', () => {
    const jambes = { frais: { quadriceps: true, ischios: true, fessiers: true }, dernier: { quadriceps: '2026-12-24' } };
    expect(P.zoneConseillee([bas, tout, haut], ctx(jambes))).toBe('haut');
    expect(P.zoneConseillee([bas, haut], ctx({ dernier: { quadriceps: '2026-12-18' }, suivante: [e('developpe_couche_barre')] }))).toBe('bas');
    expect(P.zoneConseillee([bas, haut], ctx({ dernier: { quadriceps: '2026-12-20', pectoraux: '2026-12-17' } }))).toBe('haut');
  });
  test('DISCRIMINANT — le temps dit par la personne passe avant tout : une séance trop longue ne se conseille pas et passe derrière', () => {
    const long = { cle: 'tout', versions: [{ minutes: 60, exercices: tout.versions[0].exercices }] }, court = { cle: 'bas', versions: [{ minutes: 31, exercices: bas.versions[0].exercices }] };
    expect(P.zoneConseillee([long, court], ctx({ voulu: 30 }))).toBe('bas');
    expect(P.zoneConseillee([long, court], ctx({ voulu: 60 }))).toBe('tout');
    const v = [{ n: 'a', minutes: 55, exercices: [e('squat_barre')] }, { n: 'b', minutes: 34, exercices: [e('leg_curl_assis')] }];
    expect(P.classer(v, ctx({ voulu: 30 })).map((x) => x.rt.n)).toEqual(['b', 'a']);
    expect(P.classer(v, ctx({ voulu: 60 })).map((x) => x.rt.n)).toEqual(['a', 'b']);   // toutes tiennent : le gros mouvement d'abord
  });
});

describe('ce que la personne a travaillé, et les mots', () => {
  const s = (jour, slugs) => ({ jour, slugs });
  test('l’écart est celui de la semaine décalée : 2 jours, 3 pour un débutant', () => {
    const seances = [s('2026-12-22', ['squat_barre'])];
    expect(P.travailRecent(seances, cat, '2026-12-24', false).frais).toEqual({});
    expect(Object.keys(P.travailRecent(seances, cat, '2026-12-24', true).frais)).toContain('quadriceps');
    expect(P.travailRecent(seances, cat, '2026-12-24', false).dernier.quadriceps).toBe('2026-12-22');
  });
  test('un fait, jamais une récupération supposée', () => {
    const r = P.travailRecent([s('2026-12-24', ['squat_barre', 'leg_curl_assis', 'extension_jambes'])], cat, '2026-12-25', false);
    expect(P.faitDeLaZone('haut', r, null, '2026-12-25')).toBe('Tu as travaillé les jambes hier, pas le haut du corps.');
    expect(P.faitDeLaZone('bas', r, null, '2026-12-25')).toBe('Tu as travaillé les jambes hier.');
    expect(P.faitDeLaZone('haut', r, { nom: 'Bas A', zones: null, etages: { bas: true } }, '2026-12-25')).toBe('Tes jambes restent tranquilles pour Bas A, ta prochaine séance.');
    expect(P.faitDeLaZone('bas', { jour: null, etages: {} }, { nom: 'Bas A', zones: 'les quadriceps', etages: { bas: true } }, '2026-12-25'))
      .toBe('Bas A, ta prochaine séance, travaille aussi les quadriceps. Tu choisiras juste après.');
  });
  test('la durée dite est la vraie : plus courte ou plus longue que demandé, elle le dit', () => {
    expect(P.introDeLaSeance(4, 44, 45, false).replace(/\u00a0/g, ' ')).toBe('4 exercices, environ 45 min.');
    expect(P.introDeLaSeance(4, 34, 30, false)).not.toMatch(/Plus long/);
    expect(P.introDeLaSeance(5, 56, 30, false).replace(/\u00a0/g, ' ')).toBe('5 exercices, environ 55 min. Plus long que tes 30 min : le coach garde les mouvements principaux. Tu peux en retirer.');
    expect(P.introDeLaSeance(4, 40, 90, false)).toMatch(/C’est tout ce que le coach prévoit pour ces muscles en une séance\.$/);
    expect(P.introDeLaSeance(2, 40, 0, false)).not.toMatch(/Plus long|C’est tout/);
  });
  test('le temps proposé d’avance : 30 min avec un programme en cours, sinon le temps déclaré', () => {
    expect([P.tempsPropose(true, 90), P.tempsPropose(false, 90), P.tempsPropose(false, 70), P.tempsPropose(false, null)]).toEqual([30, 90, 60, 60]);
  });
  test('un compte neuf : seulement ce que le profil ne sait pas', () => {
    expect(P.manques({})).toEqual(['objectif', 'anciennete', 'materiel']);
    expect(P.manques({ objectif: 'force', materiel: 'salle_complete' })).toEqual(['anciennete']);
    expect(P.manques({ anciennete: '1_a_3_ans', materiel: 'salle_complete' })).toEqual([]);
  });
});

describe('un programme en cours, et « Tu veux en faire un programme ? »', () => {
  const jour = '2026-12-25', routines = [{ id: 'r1' }];
  test('une routine faite il y a 28 jours au plus ; une routine abandonnée ou une séance libre ne comptent pas', () => {
    const x = (seances) => P.programmeEnCours({ routines, seances, blocs: [], jour });
    expect(x([{ routine_id: 'r1', debut: '2026-11-27T10:00:00Z' }])).toBe(true);
    expect(x([{ routine_id: 'r1', debut: '2026-11-20T10:00:00Z' }])).toBe(false);
    expect(x([{ routine_id: null, debut: '2026-12-24T10:00:00Z' }])).toBe(false);
    expect(x([{ routine_id: 'partie', debut: '2026-12-24T10:00:00Z' }])).toBe(false);
  });
  test('après la 3e séance du coach, une seule fois, jamais avec un programme en cours', () => {
    const du = (n) => Array.from({ length: n }, () => ({ gestes: [{ geste: P.GESTE }] })).concat([{ gestes: null }, { gestes: [{ geste: 'retrait' }] }]);
    expect(P.carteDuProgramme({ seances: du(2), cartes: {} })).toBe(null);
    expect(P.carteDuProgramme({ seances: du(3), cartes: null }).fait).toMatch(/^Tu as fait 3 séances/);
    expect(P.carteDuProgramme({ seances: du(4), cartes: {} }).fait).toMatch(/^Tu as fait 4 séances/);
    expect(P.carteDuProgramme({ seances: du(4), cartes: { [P.CARTE]: { r: 'non' } } })).toBe(null);
    expect(P.carteDuProgramme({ seances: du(4), cartes: {}, enCours: true })).toBe(null);
  });
});

describe('ce que la séance garde', () => {
  test('DISCRIMINANT — les chauffes du coach voyagent avec l’exercice sans routine ; le geste survit à une relecture', () => {
    const routine = (id) => ({ id: null, nom: 'Haut du corps', exercices: [{ id, exercise_slug: 'squat_barre', chauffes_du_coach: true, series: [{ type: 'travail', reps_visees: 8 }] }] });
    const creer = (id) => Seance.creer({ id: 's', userId: 'u', routine: routine(id), idSerie: () => 'x' });
    expect(creer(undefined).exercices[0].chauffes_du_coach).toBe(true);
    expect(creer('ligne-1').exercices[0].chauffes_du_coach).toBe(undefined);   // avec une routine, la marque se lit sur sa ligne
    const s = Seance.noterGeste(creer(undefined), { geste: P.GESTE });
    expect(Seance.ligneSession(s).gestes.map((g) => g.geste)).toEqual([P.GESTE]);
  });
});

describe('les écrans', () => {
  const VOIX = /(^|[^\p{L}])(je|j[’']|me|m[’']|mon|ma|mes|moi)(?!\p{L})/iu;
  const choix = (l) => l.map((x) => Object.assign({ choisi: false, surChoix: () => {} }, x));
  test('choisir : les zones, le temps, le matériel, « Voir la séance » ; sans séance, le bouton est éteint et une phrase le dit', () => {
    const c = document.createElement('div'), clics = [];
    const vue = { zones: choix([{ nom: 'Haut du corps', conseille: true, choisi: true }, { nom: 'Pousser', sous: 'pecs, épaules, triceps' }]), temps: choix([{ libelle: '30 min', choisi: true }]),
      materiels: choix([{ libelle: 'Salle complète' }]), fait: '', vide: '', surVoir: () => clics.push('voir'), surRetour: () => clics.push('retour'),
      barres: { texte: P.phraseDesBarres(true), libelle: 'Les faire quand même : choisir tes exercices', surClic: () => clics.push('barres') } };
    Rendu.rendreSeanceProposee(c, vue);
    expect(c.textContent).toContain('Conseillé');
    expect(c.textContent).not.toMatch(VOIX);
    expect(Array.from(c.querySelectorAll('[aria-pressed="true"],[aria-checked="true"]')).length).toBe(2);
    const bouton = (t) => Array.from(c.querySelectorAll('button')).find((b) => b.textContent === t);
    ['Voir la séance', 'Retour', 'Les faire quand même : choisir tes exercices'].forEach((t) => bouton(t).click());
    expect(clics).toEqual(['voir', 'retour', 'barres']);
    Rendu.rendreSeanceProposee(c, Object.assign(vue, { zones: [], surVoir: null, vide: 'Avec ce temps et ce matériel, le coach n’a pas de séance à te proposer.' }));
    expect(bouton('Voir la séance').disabled).toBe(true);
    expect(c.textContent).toContain('n’a pas de séance à te proposer');
  });
  test('la séance : chaque ligne s’ouvre sur « Changer » et « Retirer », la question vient avant la liste', () => {
    const c = document.createElement('div'), q = P.motsDeLaQuestion({ nom: 'Haut B', zones: 'les pectoraux' });
    Rendu.rendreLaSeanceProposee(c, { titre: 'Haut du corps', intro: P.introDeLaSeance(2, 30, 30, true), question: { titre: q.titre, texte: q.texte,
      choix: [{ libelle: q.place, sous: q.conseil, choisi: true, surChoix: () => {} }, { libelle: q.plus, sous: '', choisi: false, surChoix: () => {} }] },
    lignes: [{ nom: 'Développé couché', series: '3 séries', visee: '80 kg × 8', repere: '', ouvert: true, surOuvrir: () => {}, surChanger: () => {}, surRetirer: () => {} },
      { nom: 'Rowing', series: '3 séries', visee: 'première fois', repere: '9 reps', ouvert: false, surOuvrir: () => {}, surChanger: () => {}, surRetirer: null }],
    erreur: '', surRemettre: null, surAutre: () => {}, surGarder: () => {}, surCommencer: () => {}, surRetour: () => {} });
    expect(c.textContent).not.toMatch(VOIX);
    expect(c.textContent.indexOf('Celle-ci à la place de Haut B')).toBeLessThan(c.textContent.indexOf('Développé couché'));
    expect(Array.from(c.querySelectorAll('.prop-outils button')).map((b) => b.getAttribute('aria-label'))).toEqual(['Changer Développé couché', 'Retirer Développé couché']);
    expect(Array.from(c.querySelectorAll('button')).map((b) => b.textContent)).toEqual(expect.arrayContaining(['Commencer', 'Une autre', 'Garder en routine', 'Retour']));
  });
});

// 25/12/2026 — construire une semaine essaie plus de mille versions d'une séance : `fichesDe` (app.js) ne donne à `routineDeduite` que les fiches de la séance.
describe('une séance se construit avec ses seules fiches', () => {
  test('le même résultat qu’avec tout le catalogue, pour chaque but', () => {
    const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
    const fichesDe = new Function('catalogueIndexe', app.match(/^  function fichesDe\b[\s\S]*?^  }/m)[0] + '; return fichesDe;')(() => cat);
    const tout = Object.keys(cat).map((k) => cat[k]), R = window.THRoutines;
    let vues = 0;
    ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => semaine({ objectif }, 45).forEach((rt) => {
      const d = { nom: rt.nom, exercices: rt.exercices.map((l) => Object.assign({ chauffes: 0 }, l)) };
      expect(fichesDe(rt).length).toBeLessThanOrEqual(rt.exercices.length);
      expect(R.routineDeduite(d, { exercices: fichesDe(rt), routines: [], existants: [] })).toEqual(R.routineDeduite(d, { exercices: tout, routines: [], existants: [] }));
      vues++;
    }));
    expect(vues).toBeGreaterThan(10);
    // Les deux chemins qui essaient des versions la lisent.
    ['structureDuProgramme', 'structureProposee'].forEach((f) => expect(app.match(new RegExp('^  function ' + f + '\\b[\\s\\S]*?^  }', 'm'))[0]).toContain('exercices: fichesDe(rt)'));
  });
  test('sans les reconstructions des remèdes, que personne ne lit ici : les mêmes séances, moins d’essais', () => {
    const C = window.THConstruction, Ci = window.THCibles, vrai = Ci.remplir;
    let tours = 0;
    Ci.remplir = function () { tours++; return vrai.apply(this, arguments); };
    try {
      let epargnes = 0;
      ['muscle', 'force', 'les_deux', 'forme', 'calisthenie'].forEach((objectif) => [30, 60].forEach((minutes) => {
        const entree = { jours: 4, objectif, materiel: 'salle_complete', anciennete: '3_a_5_ans', plus65: null, faits: {}, priorites: [], ecartes: [] };
        const ctxC = { declaree: minutes, cible: null, priorites: [], catalogue: cat, refusPaires: [], structureDe: structure };
        tours = 0; const avec = C.construireAvecFaits(cat, entree, ctxC).routines, n = tours;
        tours = 0; const seules = C.construireLeProgramme(cat, entree, ctxC);
        expect(seules).toEqual(avec);
        expect(tours).toBeLessThanOrEqual(1);
        epargnes += n - tours;
      }));
      expect(epargnes).toBeGreaterThan(0);
    } finally { Ci.remplir = vrai; }
  });
});

test('une construction en panne ne laisse pas l’écran sur « Le coach prépare ta séance… » : il finit, et l’erreur remonte', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const f = (nom) => app.match(new RegExp('^  function ' + nom + '\\b.*(?:\\}$|[\\s\\S]*?^  }$)', 'm'))[0];
  const file = [], dessins = [], erreurs = [];
  const propose = { minutes: 45, materiel: 'salle_complete', semaines: {} };
  const preparer = new Function('propose', 'racine', 'setTimeout', 'versionsEnMinutes', 'rendreSeanceProposee', f('cleDeSemaine') + '\n' + f('preparerLesSemaines') + '; return preparerLesSemaines;')(
    propose, { requestAnimationFrame: (g) => file.push(g) }, (g) => file.push(g),
    (z) => { if (z.jours === 4) throw new Error('panne'); propose.semaines[[z.jours, z.avec, 45, 'salle_complete'].join('|')] = [{}]; }, () => dessins.push(Object.keys(propose.semaines).length));
  preparer([{ jours: 4, avec: null }, { jours: 3, avec: null }]);
  for (let n = 0; file.length && n < 50; n++) { try { file.shift()(); } catch (x) { erreurs.push(x.message); } }
  expect([dessins, erreurs]).toEqual([[2], ['panne']]);
});
