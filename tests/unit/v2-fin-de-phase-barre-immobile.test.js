/** @jest-environment jsdom */
//
// 27/12/2026 — v2-atelier/specs/deltas/2026-12-27-lot-du-programme.md. À la fin d'une phase, une barre qui n'a pas monté depuis deux phases le dit, et mène quelque part : la semaine de mesure quand
// la carte la propose, sinon « En faire ma priorité ».
const { bac } = require('./aide-bac-app.js');
['modele', 'semaine', 'bilan', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles', 'journal-seances', 'figure', 'priorite', 'ma-priorite']
  .forEach((f) => { try { require('../../v2/js/' + f + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } });
const M = global.THMoteur, Modele = global.THModele, Profil = global.THProfil;
const COUCHE = 'developpe_couche_barre', SQUAT = 'squat_barre';
const jour = (n) => { const d = new Date(2026, 5, 1 + n, 18); return d.toISOString(); };
const civil = (n) => M.jourCivil(jour(n));
const phase = (i) => ({ id: 'p' + i, debut: civil(35 * i), semaines: 5, decharge: true, zone: 'lourd', dossier: 'D', exercices: [SQUAT, COUCHE], statut: 'termine', precedent: i ? 'p' + (i - 1) : null });
// Une séance par semaine, quatre semaines, puis la décharge. `v` : [[kg, reps], …] ; `extra` : ce qu'une séance porte en plus.
const seances = (i, v, extra) => v.map(([kg, reps], s) => Object.assign({ date: jour(35 * i + 7 * s + 1), palier: kg, niveau: reps, zone: 'lourd' }, extra));
const stable = (i, kg, reps) => seances(i, [[kg, reps], [kg, reps], [kg, reps], [kg, reps]]);
const lire = (couche, squat, n) => {
  const p = n === undefined ? 1 : n, bloc = phase(p), avant = Array.from({ length: p }, (_, k) => phase(p - 1 - k));
  const bilan = M.bilanDuBloc(bloc, { [COUCHE]: couche, [SQUAT]: squat || [] }, [], null, avant);
  return { bloc, bilan, x: bilan.exercices[COUCHE], plates: M.barresSansMonter(bloc, bilan), carte: M.carteFinDeBloc(bloc, bilan, { [COUCHE]: 'Développé Couché (Barre)', [SQUAT]: 'Squat (Barre)' }, null, true, 'force') };
};
const texte = (t) => t.replace(/[\u00a0\u202f]/g, ' ');

describe('depuis combien de phases', () => {
  test('⚠️ « 100 kg × 4 depuis deux phases », puis « trois »', () => {
    expect(texte(lire(stable(0, 100, 4).concat(stable(1, 100, 4))).carte.lignes[0].valeur)).toBe('100 kg × 4 depuis deux phases');
    expect(texte(lire(stable(0, 100, 4).concat(stable(1, 100, 4), stable(2, 100, 4)), null, 2).carte.lignes[0].valeur)).toBe('100 kg × 4 depuis trois phases');
  });
  test('une seule phase : « inchangé », comme avant', () => {
    const r = lire(stable(0, 100, 4), seances(0, [[130, 4], [132.5, 4]]), 0);
    expect(texte(r.carte.lignes[1].valeur)).toBe('100 kg × 4, inchangé');
    expect(r.plates).toEqual([]);
  });
  test('⚠️ une rep ou un kilo de plus un seul jour, dans l\'une des deux phases : elle a monté', () => {
    [[100, 5], [102.5, 4], [102.5, 3]].forEach((mieux) => [0, 1].forEach((i) => {
      const l = [stable(0, 100, 4), stable(1, 100, 4)]; l[i][2] = Object.assign({}, l[i][2], { palier: mieux[0], niveau: mieux[1] });
      expect(lire(l[0].concat(l[1])).plates).toEqual([]);
    }));
  });
  test('elle a monté puis elle stagne : la suite des phases s\'arrête là', () => {
    const r = lire(stable(0, 95, 4).concat(stable(1, 100, 4), stable(2, 100, 4)), null, 2);
    expect(r.x.sansMonter).toEqual({ phases: 2, memes: 2 });
  });
  test('⚠️ la phase commence plus bas puis retrouve l\'ancienne charge : la ligne montre la montée de la phase, on n\'y ajoute pas « pas monté »', () => {
    const r = lire(stable(0, 100, 4).concat(seances(1, [[97.5, 4], [100, 4], [100, 4]])));
    expect(texte(r.carte.lignes[0].valeur)).toBe('97,5 kg × 4 → 100 kg × 4');
    expect(r.plates).toEqual([]);
  });
  test('⚠️ une charge qui a baissé : la ligne montre la baisse, et la barre reste une barre qui n\'a pas monté', () => {
    const r = lire(stable(0, 100, 4).concat(seances(1, [[100, 4], [100, 4], [97.5, 4]])));
    expect(texte(r.carte.lignes[0].valeur)).toBe('100 kg × 4 → 97,5 kg × 4');
    expect(r.plates).toEqual([{ slug: COUCHE, memes: false }]);
  });
  test('⚠️ une seule séance dans une phase, une phase en montée, une autre zone : on ne dit rien', () => {
    expect(lire(stable(0, 100, 4).slice(0, 1).concat(stable(1, 100, 4))).plates).toEqual([]);
    expect(lire(seances(0, [[100, 4], [100, 4]], { montee: true }).concat(stable(1, 100, 4))).plates).toEqual([]);
    expect(lire(seances(0, [[100, 4], [100, 4]], { zone: 'mix' }).concat(stable(1, 100, 4))).plates).toEqual([]);
  });
  const le = (n, kg, reps, extra) => Object.assign({ date: jour(n), palier: kg, niveau: reps, zone: 'lourd' }, extra);
  test('une décharge faite (plus léger, ou moins de reps) ne change rien', () => {
    expect(lire(stable(0, 100, 4).concat(le(29, 80, 4), stable(1, 100, 4), le(64, 80, 4))).plates).toEqual([{ slug: COUCHE, memes: true }]);
  });
  test('⚠️ elle a levé plus pendant la semaine de décharge passée, ou après la phase, carte encore ouverte : on ne dit pas qu\'elle n\'a pas monté', () => {
    [29, 64].forEach((n) => expect(lire(stable(0, 100, 4).concat(stable(1, 100, 4), le(n, 105, 4))).plates).toEqual([]));
    const ouverte = (n) => { const b = Object.assign(phase(1), { statut: 'en_cours' });
      return M.barresSansMonter(b, M.bilanDuBloc(b, { [COUCHE]: stable(0, 100, 4).concat(stable(1, 100, 4), le(n, 100, 5)) }, [], null, [phase(0)])); };
    expect(ouverte(71)).toEqual([]);
    expect(lire(stable(0, 100, 4).concat(stable(1, 100, 4), le(71, 100, 5))).plates).toEqual([{ slug: COUCHE, memes: true }]);   // la phase rangée se lit jusqu'à sa fin, pas après
  });
  test('un essai à une rep pendant la semaine de mesure, une recherche sans charge trouvée : pas une montée', () => {
    [le(36, 115, 1), le(36, 105, 4, { cherchee: true })].forEach((s) => {
      const bloc = Object.assign(phase(1), { debut: civil(42) }), l = stable(0, 100, 4).concat(s, stable(1, 100, 4).map((x, i) => le(43 + 7 * i, 100, 4)));
      expect(M.barresSansMonter(bloc, M.bilanDuBloc(bloc, { [COUCHE]: l }, [], null, [phase(0)]))).toEqual([{ slug: COUCHE, memes: true }]);
    });
  });
  test('⚠️ une vraie coupure entre deux phases (plus de 28 jours sans la barre) : la suite repart de zéro', () => {
    const apres = (trou) => { const d = 23 + trou, bloc = Object.assign(phase(1), { debut: civil(d - 1) });
      return M.barresSansMonter(bloc, M.bilanDuBloc(bloc, { [COUCHE]: stable(0, 100, 4).slice(0, 4).concat([0, 7, 14, 21].map((n) => le(d + n - 1, 100, 4))) }, [], null, [phase(0)])); };
    expect(apres(28)).toEqual([{ slug: COUCHE, memes: true }]);
    expect(apres(29)).toEqual([]);
  });
  test('⚠️ deux zones : si l\'une a monté, la barre a bougé', () => {
    const mix = (i, kg) => seances(i, [[kg, 6], [kg, 6]], { zone: 'mix' });
    expect(lire(stable(0, 100, 4).concat(mix(0, 85), stable(1, 100, 4), mix(1, 87.5))).plates).toEqual([]);
    expect(lire(stable(0, 100, 4).concat(mix(0, 85), stable(1, 100, 4), mix(1, 85))).plates).toEqual([{ slug: COUCHE, memes: true }]);
  });
  test('un petit exercice ne reçoit pas cette ligne', () => {
    const bloc = Object.assign(phase(1), { exercices: ['curl_barre'] });
    const bilan = M.bilanDuBloc(bloc, { curl_barre: stable(0, 30, 10).concat(stable(1, 30, 10)) }, [], null, [phase(0)]);
    expect(bilan.exercices.curl_barre.sansMonter).toBeUndefined();
  });
});

describe('les mots', () => {
  const prop = { propose: true, voie: 'programme', raison: null };
  test('la mesure dit pourquoi elle est proposée', () => {
    expect(M.phraseProposeTest(prop, { noms: ['couché'], memes: true })).toBe('Deux phases sont faites, la décharge aussi. Ton couché n’a pas bougé\u00a0: je te propose de mesurer tes quatre barres, une par jour.');
    expect(texte(M.phraseProposeTest(prop, { noms: ['squat', 'couché'], memes: false }))).toContain('Ton squat et ton couché n’ont pas monté : je te propose');
  });
  test('⚠️ à la quatrième phase, « deux phases de plus » : la ligne au-dessus peut dire « depuis quatre phases »', () => {
    const quatre = (o) => M.phraseProposeTest(M.testProposable(Object.assign({ programme: true, phasesFaites: 4, allegeeTerminee: true }, o)), { noms: ['couché'], memes: true });
    expect(quatre()).toContain('Deux phases de plus sont faites, la décharge aussi. Ton couché');
    expect(quatre({ allegeeTerminee: false, dechargePassee: true })).toContain('Deux phases de plus sont faites, sans décharge.');
    expect(quatre({ phasesFaites: 2 })).toContain('Deux phases sont faites, la décharge aussi. Ton couché');
  });
  test('sans barre immobile, ou sans décharge faite : la phrase d\'avant', () => {
    expect(M.phraseProposeTest(prop, { noms: [], memes: true })).toBe(M.phraseProposeTest(prop));
    const sans = Object.assign({}, prop, { raison: 'sans_allegee' });
    expect(M.phraseProposeTest(sans, { noms: ['couché'], memes: true })).toBe(M.phraseProposeTest(sans));
  });
  test('⚠️ aucune prévision vérifiée : aucune phrase ; une seule : elle reste', () => {
    const r = lire(stable(0, 100, 4).concat(stable(1, 100, 4)));
    expect(r.carte.paris).toBeNull();
    expect(M.carteFinDeBloc(r.bloc, Object.assign({}, r.bilan, { paris: { verifies: 2, juste: 1, basse: 0, haute: 1 } }), {}, null, true, 'force').paris).toContain('2 prévisions vérifiées');
  });
});

describe('ce que l\'app en fait', () => {
  const blocs = [phase(0), phase(1), phase(2)];
  const suite = (o) => bac(Object.assign({ local: { blocs }, Moteur: { blocAPhases: () => true }, routines: [] }, o), ['blocsQuiSeSuivent', 'phasesDAvant']);
  test('les phases d\'avant : finies, sans trou ; un maillon perdu se dit', () => {
    expect(suite().phasesDAvant(blocs[2]).map((b) => b.id)).toEqual(['p1', 'p0']);
    expect(suite({ local: { blocs: [phase(0), Object.assign(phase(1), { statut: 'arrete' }), phase(2)] } }).phasesDAvant(blocs[2])).toEqual([]);
    expect(suite({ Moteur: { blocAPhases: () => false } }).phasesDAvant(blocs[2])).toEqual([]);
    expect(suite({ local: { blocs: [phase(1), phase(2)] } }).blocsQuiSeSuivent(blocs[2])).toMatchObject({ manque: true, blocs: [{ id: 'p2' }, { id: 'p1' }] });
    expect(suite().blocsQuiSeSuivent(blocs[2])).toMatchObject({ manque: false, blocs: [{ id: 'p2' }, { id: 'p1' }, { id: 'p0' }] });
  });
  const peut = (o) => bac(Object.assign({ seance: null, routinesPretes: () => true, Profil, profil: { priorites: [] }, pisteDuJour: () => null, essaisDePlace: () => [], essaiDuCoachSur: () => false, essaisDuCoach: () => ({}),
    Routines: { enService: () => [] }, routines: [], reponsesDesCartes: () => ({}), poserLesMuscles: (_r, _c, v) => ({ servis: v.ajouter }) }, o), ['peutDevenirMaPriorite']).peutDevenirMaPriorite(COUCHE);
  test('⚠️ le lien n\'existe que si l\'avant / après changerait vraiment une séance, et que rien d\'autre ne change déjà', () => {
    expect(peut()).toBe(true);
    expect(peut({ profil: { priorites: ['dos'] } })).toBe(true);
    [{ seance: {} }, { routinesPretes: () => false }, { profil: { priorites: [SQUAT] } }, { profil: { priorites: [], figure_visee: 'front_lever' } }, { profil: { priorites: ['dos', 'epaules'] } },
      { pisteDuJour: () => ({ slug: COUCHE }) }, { essaisDePlace: () => [{ barre: COUCHE, compte: { dort: false } }] }, { essaiDuCoachSur: () => true },
      { poserLesMuscles: () => ({ servis: [], manques: [{ zone: COUCHE, cause: 'plein' }] }) }].forEach((o) => expect(peut(o)).toBe(false));
    expect(peut({ pisteDuJour: () => ({ slug: SQUAT }), essaisDePlace: () => [{ barre: COUCHE, compte: { dort: true } }] })).toBe(true);
  });
});

describe('la carte', () => {
  require('../../v2/js/rendu.js');
  const R = window.THRendu;
  const carte = (plus, v) => {
    const r = lire(stable(0, 100, 4).concat(stable(1, 100, 4)), seances(1, [[130, 4], [132.5, 4]]));
    const n = document.createElement('div');
    R.rendreFinsDeCycleSaisie(n, [{ dossier: 'D', fin: Object.assign(r.carte, plus) }], v || {});
    return n;
  };
  const boutons = (n) => [...n.querySelectorAll('button')].map((b) => texte(b.textContent));
  test('« En faire ma priorité › » dans la ligne de cette barre ; le toucher la donne', () => {
    const vus = [], n = carte({ priorite: { slug: COUCHE, ligne: 1 } }, { surPrioriteDuBloc: (s) => vus.push(s) });
    const lien = n.querySelector('.cfb-priorite');
    expect(texte(lien.textContent)).toBe('En faire ma priorité ›');
    expect(lien.closest('.cfb-ligne').textContent).toContain('Développé Couché (Barre)');
    lien.click();
    expect(vus).toEqual([COUCHE]);
    expect(n.querySelectorAll('.cfb-commencer').length).toBe(1);
  });
  test('⚠️ la mesure proposée est le geste principal, juste sous sa phrase ; « Commencer » passe derrière', () => {
    const faits = [], n = carte({ test: { phrase: 'P', faire: 'Faire la semaine de mesure' } }, { surFaireTest: (d) => faits.push('mesure ' + d), surCommencerBloc: (d) => faits.push('phase ' + d) });
    expect(boutons(n)).toEqual(['Faire la semaine de mesure', 'Commencer une phase de 5 semaines', 'Arrêter le programme']);
    expect(n.querySelector('.cfb-test').nextElementSibling.classList.contains('cfb-faire-test')).toBe(true);
    expect([...n.querySelectorAll('.cfb-commencer')].map((b) => b.textContent)).toEqual(['Faire la semaine de mesure']);
    n.querySelectorAll('button')[0].click(); n.querySelectorAll('button')[1].click();
    expect(faits).toEqual(['mesure D', 'phase D']);
  });
});
