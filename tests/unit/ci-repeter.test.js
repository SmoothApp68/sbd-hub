/** @jest-environment node */
//
// 30/12/2026 (.claude/rules/bancs-un-seul-passage.md) — CE QU'UNE PR CHANGE DANS LES BANCS SE REJOUE VINGT FOIS, au lieu de trois passages complets.
// Le doute vaut « trois passages », jamais « rien à rejouer » ; une seule répétition rouge suffit.
const fs = require('fs');
const os = require('os');
const path = require('path');
const yaml = require('js-yaml');
const T = require('../banc/tout.js');
const R = require('../banc/repeter.js');
const Rapide = require('../banc/seance-rapide.js');
const { lireBanc } = require('../banc/seance-sections.js');

const RACINE = path.join(__dirname, '../..');
const SEANCE = 'tests/banc/seance-ecran.js';
const vrai = lireBanc();
const codes = R.codesDesBancs();
const plan = (fichiers, diff, o) => R.planifier(fichiers, diff, Object.assign({ codes, banc: vrai }, o));
const noms = (p) => p.taches.map((t) => t.nom);
const ligneDe = (position) => vrai.source.slice(0, position).split('\n').length;
const change = (de, n = 1) => '@@ -' + de + ',' + n + ' +' + de + ',' + n + ' @@\n';

describe('le plan d’une PR', () => {
  test('aucun banc changé : rien à répéter', () => {
    for (const f of [['v2/js/app.js'], ['CLAUDE.md', 'v2/js/moteur.js'], ['tests/banc/mutations-pr2.json', 'v2/js/app.js'], ['tests/unit/v2-voix.test.js'], ['tests/banc/muter.js']]) expect(plan(f).mode).toBe('rien');
  });
  test('un banc court changé : lui, vingt fois', () => {
    const p = plan(['tests/banc/pouls.js', 'v2/js/app.js']);
    expect(p.mode).toBe('repeter');
    expect(noms(p)).toEqual(['banc du pouls']);
    expect(p.taches[0].fois * R.MACHINES).toBe(20);
  });
  test('⚠️ un banc joué sous plusieurs réglages : tous', () => {
    expect(noms(plan(['tests/banc/tete-3plus1.js']))).toEqual(['banc de la tête 3+1', 'banc de la tête 3+1 (360 px)']);
    expect(noms(plan(['tests/banc/vitesse.js']))).toHaveLength(3);
  });
  test('⚠️ un banc qui mesure du temps ou dessine en 3D rejoue SEUL, et plus souvent que les trois passages', () => {
    for (const f of ['vitesse.js', 'bilan-annee.js', 'film-annee.js']) plan(['tests/banc/' + f]).taches.forEach((t) => { expect(t.seul).toBe(true); expect(t.fois * R.MACHINES).toBeGreaterThan(3); });
  });
  test('un décor lu par des bancs : les bancs qui le lisent', () => {
    expect(noms(plan(['tests/banc/fixtures/film-personnes.js']))).toEqual(['banc du film de l’année']);
    expect(noms(plan(['tests/banc/fixtures/sw-chantier-18.js']))).toContain('banc du service worker');
  });
  test.each([
    [['tests/banc/garde-reseau.js']], [['tests/banc/horloge.js']], [['tests/banc/tout.js']], [['tests/banc/repeter.js']], [['tests/banc/seance-chaines.json']], [['v2-atelier/banc/serveur-pages.js']],
    [['.github/workflows/bancs.yml']], [['.github/actions/preparer-banc/action.yml']], [['tests/banc/faux-social.js']], [['tests/banc/un-fichier-inconnu.js', 'tests/banc/pouls.js']], [[]], [undefined]
  ])('⚠️ %j : ce que tous partagent, ou un doute : trois passages', (f) => expect(plan(f, '', { existe: () => true }).mode).toBe('trois'));
  test('⚠️ trop de choses à la fois : trois passages, jamais une partie seulement', () => {
    const p = plan(T.BANCS.map((b) => 'tests/banc/' + b.fichier));
    expect(p.mode).toBe('trois'); expect(p.raison).toMatch(/plafond/);
  });
  test('chaque banc que joue `tout.js` se répète', () => {
    T.BANCS.concat(T.SEULS).forEach((b) => {
      expect(fs.existsSync(path.join(RACINE, 'tests/banc', b.fichier))).toBe(true);
      const l = R.lecteurs('tests/banc/' + b.fichier, codes);
      expect(l).toContain('tests/banc/' + b.fichier);
      expect(b.duree).toBeGreaterThan(0);
    });
  });
});

describe('le banc de séance : les sections que les lignes changent', () => {
  const s = vrai.sections.find((x) => x.id === 'import-hevy');
  test('⚠️ DISCRIMINANT — une ligne dans une section : cette section, avec sa chaîne', () => {
    const p = plan([SEANCE], change(ligneDe(s.debut) + 2));
    expect(p.mode).toBe('repeter');
    expect(noms(p)).toContain('séance import-hevy');
    expect(p.taches.length).toBeLessThan(10);
  });
  test('⚠️ CHAQUE section : sa première et sa dernière ligne la trouvent', () => {
    const oubliees = vrai.sections.filter((x) => [x.debut, x.fin - 1].some((pos) => {
      const l = R.sectionsTouchees(vrai, R.plages(change(ligneDe(pos))));
      return !l || l.indexOf(x.id) < 0;
    })).map((x) => x.id);
    expect(oubliees).toEqual([]);
  });
  test('⚠️ une ligne retirée juste après une section : elle en faisait peut-être partie', () => {
    const l = R.sectionsTouchees(vrai, R.plages('@@ -1,2 +' + ligneDe(s.fin) + ',0 @@\n'));
    expect(l).toContain('import-hevy');
  });
  test('⚠️ hors de toute section (le décor, le faux serveur, la fin) : trois passages', () => {
    for (const pos of [10, vrai.sections[0].debut - 5, vrai.finale[0] + 2, vrai.source.length - 5]) expect(plan([SEANCE], change(ligneDe(pos))).mode).toBe('trois');
    expect(plan([SEANCE], '').mode).toBe('trois');   // diff illisible
  });
  test('⚠️ la section que seul un passage complet joue : trois passages', () => {
    const g = vrai.sections.find((x) => x.id === Rapide.SECTION_FUSIONNEE);
    expect(plan([SEANCE], change(ligneDe(g.debut))).mode).toBe('trois');
  });
  test.each([['une fonction', '  function deux() { return aide(); }'], ['une flèche', '  const deux = async () => aide();'], ['une valeur calculée', '  const { deux } = aide();']])('⚠️ (%s) une aide écrite dans une section : celles qui s’en servent aussi, de proche en proche', (_, declaration) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'repeter-')), f = path.join(d, 'b.js');
    fs.writeFileSync(f, ['(async () => {', '  const clore = async () => {};', '', "  console.log('\\n══ a. un ══');", '  function aide() { return 1; }', "  console.log('\\n══ b. deux ══');",
      declaration, "  console.log('\\n══ c. trois ══');", '  await deux;', "  console.log('\\n══ d. quatre ══');", '  await 0;', '  await clore();', '})();'].join('\n'));
    let b;
    try { b = lireBanc(f); } finally { fs.rmSync(d, { recursive: true }); }
    const ids = b.sections.map((x) => x.id);
    expect(R.sectionsTouchees(b, R.plages(change(5)))).toEqual(ids.slice(0, 3));
    expect(R.sectionsTouchees(b, R.plages(change(11)))).toEqual([ids[3]]);
  });
});

describe('la répétition elle-même', () => {
  const tache = (nom, fois, seul) => ({ nom, fichier: 'x.js', fois, seul, duree: 1 });
  const faux = (code) => ({ PLACES: 6, enFile: T.enFile, lancer: async (nom) => ({ nom, code: code(nom), duree: 1000, journal: '/j', texte: '   ❌ un contrôle' }) });
  test('⚠️ DISCRIMINANT — un seul rouge sur cinq rend la machine rouge, et le compte se lit', async () => {
    let n = 0;
    const r = await R.rejouer([tache('a', 5), tache('b', 2, true)], faux((nom) => (nom === 'a' && ++n === 3 ? 1 : 0)));
    expect(r.vert).toBe(false);
    expect(r.lignes[0]).toMatch(/❌ a · 1 rouge\(s\) sur 5/);
    expect(r.lignes[1]).toMatch(/✅ b · 0 rouge\(s\) sur 2/);
  });
  test('tout vert : verte ; rien joué : rouge', async () => {
    expect((await R.rejouer([tache('a', 5)], faux(() => 0))).vert).toBe(true);
    expect((await R.rejouer([], faux(() => 0))).vert).toBe(false);
  });
  test('⚠️ un banc seul n’a jamais de voisin', async () => {
    let enCours = 0, pire = 0;
    const t = { PLACES: 6, enFile: T.enFile, lancer: async (nom) => { enCours++; if (nom === 'v') pire = Math.max(pire, enCours); await new Promise((ok) => setTimeout(ok, 2)); enCours--; return { nom, code: 0, duree: 1, texte: '' }; } };
    await R.rejouer([tache('a', 5), tache('v', 2, true)], t);
    expect(pire).toBe(1);
  });
});

describe('bancs.yml joue la répétition', () => {
  const y = yaml.load(fs.readFileSync(path.join(RACINE, '.github/workflows/bancs.yml'), 'utf8'));
  test('quatre machines, celles que `repeter.js` attend', () => {
    const j = y.jobs.repetition;
    expect(j.strategy.matrix.part).toEqual(Array.from({ length: R.MACHINES }, (_, i) => (i + 1) + '/' + R.MACHINES));
    expect(j.if).toBe("${{ needs.passages.outputs.bancs == 'oui' && needs.passages.outputs.repeter == 'repeter' }}");
    expect(j.steps[0].with['fetch-depth']).toBe(2);
    expect(j.steps.some((s) => s.uses === './.github/actions/preparer-banc')).toBe(true);
    const pas = j.steps.find((s) => /repeter\.js --part/.test(s.run || ''));
    expect(pas.shell).toBe('bash'); expect(pas['continue-on-error']).toBeUndefined();
    expect(j['timeout-minutes'] * 60).toBeGreaterThan(R.BUDGET_S * 1.5);
  });
  test('⚠️ le vrai script du plan : une panne ou une réponse inconnue vaut « trois », et « trois » fait trois passages', () => {
    const { spawnSync } = require('child_process');
    const pas = y.jobs.passages.steps, d = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-'));
    const jouer = (id, env, faux) => {
      const sortie = path.join(d, 'sortie'); fs.writeFileSync(sortie, '');
      if (faux !== undefined) fs.writeFileSync(path.join(d, 'node'), '#!/bin/bash\n' + faux + '\n', { mode: 0o755 }); else fs.rmSync(path.join(d, 'node'), { force: true });
      const r = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', pas.find((s) => s.id === id).run], { cwd: d, env: { ...process.env, PATH: d + ':' + process.env.PATH, GITHUB_OUTPUT: sortie, ...env } });
      expect(r.status).toBe(0);
      return fs.readFileSync(sortie, 'utf8');
    };
    try {
      for (const m of ['rien', 'repeter', 'trois']) expect(jouer('repeter', { CHANGE: 'oui' }, 'echo ' + m)).toBe('mode=' + m + '\n');
      for (const f of ['exit 1', 'echo n’importe quoi', 'exit 0']) expect(jouer('repeter', { CHANGE: 'oui' }, f)).toBe('mode=trois\n');
      expect(jouer('repeter', { CHANGE: 'non' }, 'exit 1')).toBe('mode=rien\n');
      expect(jouer('liste', { DEMANDE: '', MODE: 'trois' })).toBe('n=3\nliste=[1,2,3]\n');
      expect(jouer('liste', { DEMANDE: '', MODE: 'repeter' })).toBe('n=1\nliste=[1]\n');
      expect(jouer('liste', { DEMANDE: '2', MODE: 'rien' })).toBe('n=2\nliste=[1,2]\n');
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
});
