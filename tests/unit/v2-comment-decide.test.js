/** @jest-environment jsdom */
// « Comment ton coach décide » (23/12/2026, specs/deltas/2026-12-23-comment-ton-coach-decide.md) : des séances d'exemple JOUÉES par le vrai coach.
const fs = require('fs');
const path = require('path');
const js = (f) => path.join(__dirname, '../../v2/js', f + '.js');
['modele', 'semaine', 'profil', 'palier', 'periode', 'generateur', 'bilan', 'moteur', 'reserve', 'seance', 'plan', 'comment-decide'].forEach((f) => require(js(f)));
const { THDecide: Decide, THMoteur: Moteur, THPlan: Plan, THModele: Modele, THProfil: Profil } = global;

const NIVEAUX = { debutant: { anciennete: 'moins_1_an' }, confirme: { anciennete: '3_a_5_ans' }, aine: { anciennete: '5_ans_plus', date_naissance: '1955-01-01' },
  prudent: { anciennete: '3_a_5_ans', rythme: 'prudent' }, franc: { anciennete: '3_a_5_ans', rythme: 'franc' } };
const JOUR = new Date('2026-12-23T10:00:00Z');
const entree = (objectif, profil) => {
  const p = Object.assign({ objectif }, profil);
  return { objectif: Profil.objectifDe(p), debutant: Profil.estDebutant(p), anciennete: Profil.ancienneteDuCoach(p), plus65: Profil.plus65DuProfil(p, JOUR) === true,
    reglage: Profil.rythmeDe(p), prudence: Profil.prudenceDuProfil(p, JOUR) };
};
const BUTS = ['muscle', 'force', 'les_deux', 'forme', 'calisthenie', null];
const CAS = [].concat(...BUTS.map((b) => Object.keys(NIVEAUX).map((n) => [b, n])));
const page = (b, n) => Decide.page(entree(b, NIVEAUX[n]));
const textes = (g) => [g.titre, g.intro, g.exemple.titre, g.exemple.note, ...g.exemple.seances.flatMap((s) => [s.fait, s.suite, ...s.series.map((x) => x.texte)]),
  g.regles.titre, ...g.regles.phrases, g.sources.titre, ...g.sources.phrases].filter(Boolean);

test.each(CAS)('%s, %s : quatre séances, un verbe chacune, une réponse, et une baisse après le jour sans', (b, n) => {
  const s = page(b, n).exemple.seances;
  expect(s).toHaveLength(4);
  s.forEach((x) => { expect(['Monte', 'Reste', 'Baisse']).toContain(x.verbe); expect(x.series.length).toBeGreaterThan(0); expect(x.suite).toBeTruthy(); });
  expect(s.some((x) => x.verbe === 'Monte')).toBe(true);
  expect(s[3].verbe).toBe('Baisse');
});

test.each(CAS)('%s, %s : les mots du coach, rien d\u2019interdit', (b, n) => {
  const t = textes(page(b, n)).join('\n');
  expect(t).not.toMatch(/undefined|null|NaN|c.est suffisant|suffit|tu dois|il faut|bravo|palier|en gardant/i);
});

test('chaque séance d\u2019exemple passe les invariants du plan', () => {
  const vrai = Plan.planDeSeance, fautes = [];
  let n = 0;
  Plan.planDeSeance = (e) => { const p = vrai(e); n++; const f = Plan.verifierPlan(p, e); if (f && f.length) fautes.push(f); return p; };
  try { CAS.forEach(([b, k]) => page(b, k)); } finally { Plan.planDeSeance = vrai; }
  expect(n).toBeGreaterThan(CAS.length * 4);
  expect(fautes).toEqual([]);
});

test('la page suit le moteur : une autre réponse du coach change la page', () => {
  const avant = page('muscle', 'confirme').exemple.seances[0].suite, vrai = Moteur.suiteDExercice;
  Moteur.suiteDExercice = (...a) => { const u = vrai(...a); if (u && u.apres.consigne.ligne) u.apres.consigne.ligne.charge = 60; return u; };
  let apres; try { apres = page('muscle', 'confirme').exemple.seances[0].suite; } finally { Moteur.suiteDExercice = vrai; }
  expect(apres).not.toBe(avant);
});

test('la zone de l\u2019exemple est celle de la fiche du but', () => {
  BUTS.filter((b) => b !== 'calisthenie').forEach((b) => {
    const z = Moteur.zoneDe(Modele.specialiteDe(b).programme.reps[0]);
    expect(page(b, 'confirme').exemple.titre).toContain('de ' + z.bas + ' à ' + z.haut + ' reps');
  });
  const c = Modele.specialiteDe('calisthenie').repsDuCorps;
  expect(page('calisthenie', 'confirme').exemple.titre).toBe('Tractions, de ' + c.bas + ' à ' + c.haut + ' reps');
});

test('l\u2019écran pose la page, sans rien décider', () => {
  require(js('rendu'));
  const c = document.createElement('div'), g = page('muscle', 'confirme');
  global.THRendu.rendreFeuilleCommentDecide(c, g);
  expect(c.querySelectorAll('.decide-seance')).toHaveLength(4);
  expect(c.querySelectorAll('.decide-serie.neuve').length).toBe(g.exemple.seances.flatMap((s) => s.series).filter((x) => x.neuve).length);
  textes(g).forEach((t) => expect(c.textContent).toContain(t));
});

test('« Les mots du coach », puis cette page, puis « À propos de ton coach » ; chargée et mise en cache', () => {
  const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8'), app = lire('js/app.js');
  const bloc = app.slice(app.indexOf("titre: 'LES MOTS DU COACH'"), app.indexOf("titre: 'MENTIONS'"));
  expect(bloc.indexOf('ouvrirMotsDuCoach')).toBeLessThan(bloc.indexOf('ouvrirCommentDecide'));
  expect(bloc.indexOf('ouvrirCommentDecide')).toBeLessThan(bloc.indexOf('ligneParisDuCoach()'));
  expect(lire('index.html')).toContain('/js/comment-decide.js');
  expect(lire('service-worker.js')).toContain("'./js/comment-decide.js'");
});

test('l’exemple suit le matériel de la personne ; sans rien à charger, des reps', () => {
  const titre = (n, materiel) => Decide.page(Object.assign(entree('muscle', NIVEAUX[n]), { materiel })).exemple.titre;
  expect(titre('confirme', 'salle_complete')).toMatch(/^Développé couché, /);
  expect(titre('confirme', 'maison_minimal')).toMatch(/aux haltères/);
  expect(titre('debutant', 'maison_equipee')).toMatch(/aux haltères/);
  expect(titre('confirme', 'poids_du_corps')).toMatch(/^Tractions/);
});

test('« Juste un carnet » : la page dit que le coach se tait', () => {
  const e = entree('muscle', NIVEAUX.confirme);
  expect(Decide.page(Object.assign({}, e, { intention: 'entretien' })).intro).toMatch(/^Tu as choisi « Juste un carnet » : je ne te propose rien/);
  expect(Decide.page(e).intro).toMatch(/^Je pars de/);
});

test('le jour sans du débutant : une vraie séance, dite comme un autre exemple', () => {
  const s = page('muscle', 'debutant').exemple.seances;
  expect(s[3].titre).toBe('Un autre exemple, un jour sans');
  expect(s[3].series.every((x) => !/× 1$/.test(x.texte))).toBe(true);
  s.slice(0, 3).forEach((x) => expect(x.titre).toBeNull());
});
