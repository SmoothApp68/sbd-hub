/** @jest-environment node */
//
// Carnet (10/12/2026, relevé du carnet sur le compte test, PR « Saisie sûre ») — QUATRE GESTES QUI NE DOIVENT PLUS TROMPER.
//
//   D1 — la ligne touchée ne bouge pas après une validation (`tenirLaLigne`) : un second toucher rapide tombait sur la coche voisine.
//   D2 — une série validée qu'on corrige passe par la question de vraisemblance, à la sortie de la case (`questionDeCorrection`).
//   D8 — reprendre une séance amène à la série qui attend (`Seance.serieOuReprendre`).
//   D9 — « Passer » un repos reste passé après la réouverture de l'app (`noterReposPasse`, `reposDejaPasse`).
//
// Les fonctions sont les VRAIES, extraites de app.js et jouées dans un bac à sable (comme v2-repos-recharge.test.js).

const fs = require('fs');
const path = require('path');
const vm = require('vm');

require('../../v2/js/modele.js');
const Seance = require('../../v2/js/seance.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const RENDU = fs.readFileSync(path.join(__dirname, '../../v2/js/rendu.js'), 'utf8');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (?:async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans v2/js/app.js : ' + nom);
  return m[0];
}

const T0 = Date.parse('2026-12-10T18:00:00.000Z');
const iso = (ms) => new Date(T0 + ms).toISOString();
function seanceAvec(validees) {
  const exo = (slug) => ({ exercise_slug: slug, series: [0, 1, 2].map((k) => ({ id: slug + k,
    charge_kg: 100, reps: 5, type_serie: 'travail', validee_a: null, source: 'app' })) });
  const s = { id: 's1', statut: Seance.EN_COURS, exercices: [exo('a'), exo('b')] };
  validees.forEach(([i, j, ms]) => { s.exercices[i].series[j].validee_a = iso(ms); });
  return s;
}

describe('la série à faire suit l’ordre de l’écran', () => {
  const S = (v) => ({ type_serie: 'travail', validee_a: v || null });
  const ordre = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([iExo, iSerie]) => ({ iExo, iSerie }));   // un superset, par tours
  const seance = (a) => ({ exercices: [{ series: [S(a), S()] }, { series: [S(), S()] }] });
  test('⚠️ superset : après A1 vient B1, pas A2', () => {
    expect(Seance.serieOuReprendre(seance('2026-12-23T10:00:00Z'), ordre)).toEqual({ iExo: 1, iSerie: 0 });
    expect(Seance.serieOuReprendre(seance('2026-12-23T10:00:00Z'))).toEqual({ iExo: 0, iSerie: 1 });
  });
  test('rien de validé : `prochaineSerie` dit la première, `serieOuReprendre` rien', () => {
    expect(Seance.prochaineSerie(seance(), ordre)).toEqual({ iExo: 0, iSerie: 0 });
    expect(Seance.serieOuReprendre(seance(), ordre)).toBe(null);
  });
});

describe('D8 — `Seance.serieOuReprendre` : la série qui attend après la dernière validée', () => {
  test('rien de validé : `null` (la séance s’ouvre en haut)', () => {
    expect(Seance.serieOuReprendre(seanceAvec([]))).toBe(null);
  });
  test('la suivante dans le même exercice', () => {
    expect(Seance.serieOuReprendre(seanceAvec([[0, 0, 0], [0, 1, 1000]]))).toEqual({ iExo: 0, iSerie: 2 });
  });
  test('l’exercice fini : la première série de l’exercice suivant', () => {
    expect(Seance.serieOuReprendre(seanceAvec([[0, 0, 0], [0, 1, 1000], [0, 2, 2000]]))).toEqual({ iExo: 1, iSerie: 0 });
  });
  test('DISCRIMINANT — c’est la DERNIÈRE validée qui compte, pas la première série vide de la séance', () => {
    // a1 sautée, puis b0 validée : on reprend à b1, pas à a1.
    expect(Seance.serieOuReprendre(seanceAvec([[0, 0, 0], [1, 0, 5000]]))).toEqual({ iExo: 1, iSerie: 1 });
  });
  test('rien après la dernière validée : la première série pas faite de la séance', () => {
    expect(Seance.serieOuReprendre(seanceAvec([[1, 0, 0], [1, 1, 1000], [1, 2, 2000]]))).toEqual({ iExo: 0, iSerie: 0 });
  });
  test('tout est fait : `null`', () => {
    const toutes = [];
    [0, 1].forEach((i) => [0, 1, 2].forEach((j) => toutes.push([i, j, (i * 3 + j) * 1000])));
    expect(Seance.serieOuReprendre(seanceAvec(toutes))).toBe(null);
  });
});

describe('D9 — « Passer » reste passé à la reprise', () => {
  function bac(seance) {
    const stock = {};
    const ctx = {
      JSON, Number, Seance, seance,
      racine: { localStorage: { setItem: (k, v) => { stock[k] = String(v); }, getItem: (k) => (k in stock ? stock[k] : null) } },
    };
    vm.createContext(ctx);
    vm.runInContext("var CLE_REPOS_PASSE = 'th-v2-repos-passe';\n" + extraire('noterReposPasse') + '\n' + extraire('reposDejaPasse'), ctx);
    return { ctx, stock };
  }
  test('DISCRIMINANT — le repos passé de la dernière validation ne se réarme pas', () => {
    const s = seanceAvec([[0, 0, 0], [0, 1, 90000]]);
    const { ctx, stock } = bac(s);
    expect(ctx.reposDejaPasse(T0 + 90000)).toBe(false);
    ctx.noterReposPasse();
    expect(JSON.parse(stock['th-v2-repos-passe'])).toEqual({ seance: 's1', depuis: T0 + 90000 });
    expect(ctx.reposDejaPasse(Seance.reposAReprendre(s, () => 180, new Date(T0 + 100000)).depuis)).toBe(true);
  });
  test('une validation de plus : le repos suivant s’arme comme toujours', () => {
    const s = seanceAvec([[0, 0, 0], [0, 1, 90000]]);
    const { ctx } = bac(s);
    ctx.noterReposPasse();
    s.exercices[0].series[2].validee_a = iso(200000);
    expect(ctx.reposDejaPasse(Seance.reposAReprendre(s, () => 180, new Date(T0 + 210000)).depuis)).toBe(false);
  });
  test('une autre séance n’hérite pas du repos passé', () => {
    const s = seanceAvec([[0, 0, 0]]);
    const { ctx } = bac(s);
    ctx.noterReposPasse();
    ctx.seance = Object.assign({}, s, { id: 's2' });
    expect(ctx.reposDejaPasse(T0)).toBe(false);
  });
  test('app.js le branche : « Passer » le note, la reprise le lit', () => {
    expect(APP).toMatch(/noterReposPasse\(\);\s*\n\s*eteindreChrono\(\);/);
    expect(extraire('reprendreChrono')).toMatch(/reposDejaPasse\(r\.depuis\)/);
  });
});

describe('D1 — la ligne touchée reste à sa place après une validation', () => {
  function bac() {
    let haut = 300;                       // la position de la ligne à l'écran
    const defile = [];
    const ecouteurs = {};
    const ligne = { getBoundingClientRect: () => ({ top: haut }) };
    const ctx = {
      Date, Number, Math,
      doc: {
        querySelector: () => ligne,
        addEventListener: (g, f) => { (ecouteurs[g] = ecouteurs[g] || []).push(f); },
        removeEventListener: (g, f) => { ecouteurs[g] = (ecouteurs[g] || []).filter((x) => x !== f); },
      },
      racine: { scrollY: 0, scrollBy: (x, y) => { defile.push(y); haut -= y; ctx.racine.scrollY += y; } },
    };
    vm.createContext(ctx);
    vm.runInContext("var TENUE_DE_LIGNE_MS = 1500, ECART_TOLERE_PX = 3; var ligneTenue = null; var GESTES_QUI_LACHENT = ['touchstart', 'pointerdown', 'wheel', 'keydown', 'focusin'];\n" +
      ['lacherLaLigne', 'positionDeLaPage', 'tenirLaLigne', 'recalerLaLigne'].map(extraire).join('\n'), ctx);
    return { ctx, defile, ecouteurs, redessin: () => ctx.recalerLaLigne(), bouger: (d) => { haut += d; },
      defilerAilleurs: (d) => { ctx.racine.scrollY += d; haut -= d; } };
  }
  test('DISCRIMINANT — une ligne disparue au-dessus (−33 px) : au redessin, la page défile de −33, la ligne revient sous le doigt', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    b.bouger(-33);
    b.redessin();
    expect(b.defile).toEqual([-33]);
  });
  test('une ligne apparue au-dessus (+40 px) : la page défile de +40', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    b.bouger(40);
    b.redessin();
    expect(b.defile).toEqual([40]);
  });
  test('deux redessins de suite : chacun compense ce qui a bougé depuis le précédent', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    b.bouger(-33); b.redessin();
    b.bouger(-20); b.redessin();
    expect(b.defile).toEqual([-33, -20]);
  });
  test('un geste de la personne lâche la ligne : plus aucun défilement', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    (b.ecouteurs.touchstart || []).slice().forEach((f) => f());
    b.bouger(-33);
    b.redessin();
    expect(b.defile).toEqual([]);
    expect((b.ecouteurs.touchstart || []).length).toBe(0);
  });
  test('DISCRIMINANT — un défilement venu d’ailleurs (l’app, un banc) lâche la ligne : la page n’est pas ramenée', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    b.defilerAilleurs(400);
    b.redessin();
    expect(b.defile).toEqual([]);
  });
  test('rien n’a bougé : rien ne défile', () => {
    const b = bac();
    b.ctx.tenirLaLigne(0, 1);
    b.redessin(); b.redessin();
    expect(b.defile).toEqual([]);
  });
  test('app.js le branche : chaque toucher de ✓ tient sa ligne, chaque redessin la recale, le défilement voulu du recul la lâche', () => {
    expect(extraire('validerSerieSansRebond')).toMatch(/tenirLaLigne\(iExo, iSerie\);\s*\n\s*return validerSerie\(iExo, iSerie\);/);
    expect(extraire('rendreSeance')).toMatch(/recalerLaLigne\(\);/);
    expect(extraire('montrerLeReculSuivant')).toMatch(/lacherLaLigne\(\);/);
  });
});

describe('D2 — corriger une série validée', () => {
  // 26/12/2026 — vider les reps d'une série validée puis quitter la case l'envoyait sans reps (« 72,5 kg × »).
  const Modele = globalThis.THModele;
  const corriger = (mesure, avant, retenue, elastique) => {
    const ctx = vm.createContext({ Modele, Seance, correctionsRetenues: { x: retenue }, catalogueIndexe: () => ({ a: { slug: 'a', mesure } }), elastiqueDeLaGrille: () => !!elastique,
      questionsDesCorrections: () => ({}), questionDeCorrection: () => null, poserQuestionDeSaisie: () => {}, sauverSeance: () => {},
      seance: { id: 's', exercices: [{ exercise_slug: 'a', series: [Object.assign({ id: 'x', validee_a: iso(0) }, avant)] }] } });
    vm.runInContext(['casesPerduesPar', 'retirerLaCorrection', 'reglerLaCorrection'].map(extraire).join('\n'), ctx);
    const ecrite = vm.runInContext('reglerLaCorrection(0, 0)', ctx), s = ctx.seance.exercices[0].series[0];
    return { ecrite, charge: s.charge_kg, reps: s.reps, reste: Object.keys(ctx.correctionsRetenues) };
  };
  test('⚠️ une case obligatoire vidée garde sa valeur ; l’autre case corrigée s’écrit', () => {
    const s = { charge_kg: 72.5, reps: 8 };
    expect(corriger('charge_reps', s, { reps: '' })).toEqual({ ecrite: false, charge: 72.5, reps: 8, reste: [] });
    expect(corriger('charge_reps', s, { charge_kg: '' })).toEqual({ ecrite: false, charge: 72.5, reps: 8, reste: [] });
    expect(corriger('charge_reps', s, { charge_kg: '75,5', reps: '' })).toEqual({ ecrite: true, charge: 75.5, reps: 8, reste: [] });
    expect(corriger('charge_reps', s, { reps: '0' })).toMatchObject({ ecrite: true, reps: 0 });
  });
  test('une case facultative ou déjà vide s’écrit vide', () => {
    expect(corriger('charge_reps', { charge_kg: null, reps: 8 }, { reps: '9', charge_kg: '' })).toMatchObject({ ecrite: true, charge: null, reps: 9 });
    const g = Modele.gabaritDe({ mesure: 'distance_temps' });
    expect(Seance.casesPerdues(g, { duree_s: 600, distance_m: 2000 }, { duree_s: null, distance_m: 2000 })).toEqual([]);
    expect(Seance.casesPerdues(g, { duree_s: 600, distance_m: null }, { duree_s: null, distance_m: null }).length).toBeGreaterThan(0);
    expect(Seance.casesPerdues(Modele.gabaritDe({ mesure: 'temps' }), { duree_s: 30 }, { duree_s: null })).toEqual(['duree']);
  });
  test('la case d’une série VALIDÉE sélectionne son chiffre au toucher ; une série pas encore validée garde le curseur (rendu.js)', () => {
    expect(RENDU).toMatch(/setSelectionRange\(0, input\.value\.length\)/);
    expect(RENDU).toMatch(/if \(o\.selectionne !== true \|\| input\.value === ''\) return;/);
    expect(RENDU).toMatch(/selectionne: !!s\.faite && !vue\.programme/);
  });
  test('une correction qui appelle la question est retenue à la frappe et posée à la sortie (app.js)', () => {
    // 11/12 — RIEN ne s'écrit pendant la frappe d'une série validée (« 8 » en tapant « 89 » s'écrivait) : tout attend la sortie.
    expect(APP).toMatch(/correctionsRetenues\[s0\.id\] = Object\.assign\(\{\}, correctionsRetenues\[s0\.id\] \|\| \{\}, defObjet\(champ, valeur\)\);\s*\n\s*await sauverSeance\(\);\s*\n\s*return;/);
    expect(extraire('reglerLaCorrection')).toMatch(/if \(q\) \{ poserQuestionDeSaisie\(iExo, iSerie, 'correction', q\); sauverSeance\(\); return false; \}/);
    expect(APP).toMatch(/if \(reglerLaCorrection\(i, j\)\) \{/);
    expect(extraire('repondreQuestionDeSaisie')).toMatch(/e\.mode === 'correction'/);
    // une correction sans sortie de case (« Enregistrer », « Terminer ») se règle avant que la séance parte : écrite, ou sa question posée
    expect(extraire('montrerLaCorrectionEnAttente')).toMatch(/^[^\n]*\n\s*reglerLesCorrections\(\);/);
    expect(extraire('enregistrerEdition')).toMatch(/montrerLaCorrectionEnAttente\(\)\) return;/);
  });
  test('`questionDeCorrection` lit la valeur tapée, pas celle de la série écrite', () => {
    const vus = [];
    const ctx = {
      seance: { exercices: [{ exercise_slug: 'dc', series: [{ charge_kg: 85, reps: 9 }] }] },
      elastiqueDeLaGrille: () => null,
      saisieDeLaSerie: () => ({ charge: 85, reps: 9, type: 'travail', equipement: 'barre' }),
      contexteDeVraisemblance: () => ({ cible: 9 }),
      Modele: global.THModele,
      faits: { vraisemblanceDeLaSerie: (s) => { vus.push(s); return s.reps > 22 ? { genre: 'reps_haut', texte: 'x', boutons: [] } : null; } },
    };
    vm.createContext(ctx);
    vm.runInContext(extraire('questionDeCorrection'), ctx);
    expect(ctx.questionDeCorrection(0, 0, { reps: '89' })).toEqual(expect.objectContaining({ genre: 'reps_haut' }));
    expect(vus[0].reps).toBe(89);
    expect(ctx.questionDeCorrection(0, 0, { reps: '8' })).toBe(null);
  });
});
