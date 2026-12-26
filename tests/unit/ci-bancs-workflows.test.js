/** @jest-environment node */
//
// CI sans gaspillage (27/11/2026) — ce que les workflows des bancs promettent, vérifié.
//
// Règle : on change la façon de lancer, jamais ce qui est vérifié. Ce test tient les promesses :
//   · un brouillon ne joue pas les bancs et ne porte JAMAIS la coche « banc-seance » ; le passage à « prête » les joue ;
//   · `npm test` n'est écarté du banc complet QUE par bancs.yml (le job `unit` le joue, lui, sans condition) ;
//   · les « trois verts » ont leur bouton ;
//   · les bancs de PR jouent sur une horloge fixe ET la nuit joue l'heure réelle et chaque frontière de date
//     (sans l'un, l'autre relâcherait une vérification) ;
//   · un banc qui date ses séances par `Date.now()` passe par `horloge.js`.
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const R = path.join(__dirname, '../..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const charger = (p) => yaml.load(lire(p));

const { decider, unPlusRecent } = require('../../.github/bancs-decision.js');

describe('bancs.yml', () => {
  const y = charger('.github/workflows/bancs.yml');
  test('le passage à « prête » joue les bancs, et chaque push d\'une PR prête aussi', () => {
    expect(y.on.pull_request.types).toEqual(['opened', 'synchronize', 'reopened', 'ready_for_review']);
  });
  test('⚠️ un envoi et « prête » en même temps (PR 1166) : le passage le plus récent joue, quel que soit l\'ordre, et personne ne l\'annule', () => {
    const pas = y.jobs.passages.steps.find((s) => s.id === 'bancs');
    // L'état lu maintenant, pas celui de l'évènement ; les deux passages ont chacun leur file.
    expect(JSON.stringify(pas.env)).not.toContain('draft');
    expect(y.concurrency.group).toContain("github.event.pull_request.draft && '-brouillon' || ''");
    expect(y.permissions).toEqual({ contents: 'read', 'pull-requests': 'read', actions: 'read' });
    const app = { evenement: 'pull_request', fichiers: ['v2/js/app.js'] };
    const passages = [{ run_number: 1831 }, { run_number: 1830 }];
    const reponses = passages.map((p) => decider({ ...app, brouillon: false, plusRecent: unPlusRecent(passages, p.run_number) }));
    expect(reponses).toEqual(['oui', 'remplace']);
    expect(decider({ ...app, brouillon: true, plusRecent: false })).toBe('brouillon');
    expect(decider({ evenement: 'pull_request', brouillon: false, plusRecent: false, surMain: true, fichiers: ['notes.md'] })).toBe('non');
    // du texte posé sur une branche de code : la rediriger vers main ne relance rien, les bancs jouent donc avant (base inconnue : aussi)
    expect(decider({ evenement: 'pull_request', brouillon: false, plusRecent: false, surMain: false, fichiers: ['notes.md'] })).toBe('oui');
    expect(decider({ evenement: 'pull_request', brouillon: false, plusRecent: false, fichiers: ['notes.md'] })).toBe('oui');
    expect(pas.env).toMatchObject({ BASE: '${{ github.event.pull_request.base.ref }}', PRINCIPALE: '${{ github.event.repository.default_branch }}' });
    expect(decider({ evenement: 'workflow_dispatch', brouillon: false, plusRecent: true, fichiers: [] })).toBe('oui');
  });
  test('⚠️ un brouillon ne porte pas la coche « banc-seance » : ni verte, ni sautée (GitHub lit « sautée » comme verte)', () => {
    const pas = y.jobs.passages.steps.find((s) => s.id === 'bancs');
    expect(pas.run).toContain('node .github/bancs-decision.js');
    // Même une PR de texte en brouillon ne se dit pas vérifiée.
    expect(decider({ evenement: 'pull_request', plusRecent: false, brouillon: true, fichiers: ['notes.md'] })).toBe('brouillon');
    const j = y.jobs['banc-seance'];
    expect(j.name).toContain("needs.passages.outputs.bancs == 'brouillon' && 'bancs pas joués (brouillon)' || needs.passages.outputs.bancs == 'remplace' && 'bancs joués par un passage plus récent' || 'banc-seance'");
    expect(j.if).toBe('${{ !cancelled() }}');
  });
  test('⚠️ la coche « banc-seance » réunit la séance ET les bancs courts (le vrai script, joué)', () => {
    const j = y.jobs['banc-seance'];
    expect(j.needs).toEqual(['passages', 'seance', 'bancs-courts']);
    const pas = j.steps.find((s) => /--assembler/.test(s.run || ''));
    expect(pas.env.COURTS).toBe('${{ needs.bancs-courts.result }}');
    const { spawnSync } = require('child_process');
    const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'verdict-'));
    const jouer = (BANCS, COURTS, code) => {
      fs.writeFileSync(path.join(d, 'node'), '#!/bin/bash\nexit ' + code + '\n', { mode: 0o755 });
      return spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', pas.run],
        { cwd: d, env: { ...process.env, PATH: d + ':' + process.env.PATH, BANCS, COURTS } }).status;
    };
    try {
      expect(jouer('oui', 'success', 0)).toBe(0);
      for (const c of ['failure', 'skipped', 'cancelled', '']) expect(jouer('oui', c, 0)).not.toBe(0);
      expect(jouer('oui', 'success', 1)).not.toBe(0);
      expect(jouer('', 'skipped', 1)).not.toBe(0);   // réponse vide : jamais vert par défaut
      expect(jouer('non', 'skipped', 1)).toBe(0);    // texte seul
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
  test('le bouton des trois verts : workflow_dispatch avec le nombre de passages', () => {
    const entree = y.on.workflow_dispatch.inputs.passages;
    expect(entree.default).toBe('3');
    expect(entree.options).toEqual(['1', '2', '3', '4', '5']);
    for (const j of ['bancs-courts', 'seance', 'banc-seance']) {
      expect(y.jobs[j].strategy.matrix.essai).toMatch(/fromJSON\(needs\.passages\.outputs\.liste\)/);
      expect(y.jobs[j].strategy['fail-fast']).toBe(false);
    }
  });
  test('l\'horloge des bancs de PR est fixe : un mercredi, au milieu du mois', () => {
    const h = y.env.BANC_HORLOGE;
    expect(h).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    const d = new Date(h + 'Z');
    expect(d.getUTCDay()).toBe(3);
    expect(d.getUTCDate()).toBeGreaterThanOrEqual(10);
    expect(d.getUTCDate()).toBeLessThanOrEqual(20);
  });
  // 23/12/2026 : le banc de séance se joue UNE fois par PR, réparti sur plusieurs machines, et rien n'est écarté sans être joué ailleurs.
  test('les bancs courts n\'écartent que npm test (job unit) et la séance (jobs « séance »)', () => {
    const courts = JSON.stringify(y.jobs['bancs-courts'].steps);
    expect(courts).toContain('tout.js --sans-npm-test --sans-seance --bilan');
    // Quatre machines : le bilan de l'année, le film de l'année, la vitesse, tous les autres. Rien de perdu : les deux tests qui suivent.
    expect(y.jobs['bancs-courts'].strategy.matrix.lot).toEqual(['autres', 'bilan', 'film', 'vitesse']);
    expect(y.jobs['bancs-courts'].env.LOT).toBe('${{ matrix.lot }}');
    expect(courts).toContain('npx jest tests/unit/v2-vivant-progression-mise-en-page.test.js');
  });
  // Le vrai lanceur, dont chaque banc est remplacé par un processus vide : on lit ce qu'il aurait joué, et le code qu'il rend.
  const lancerLeLot = (options, rouge) => {
    const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lots-')), faux = path.join(d, 'faux.js'), notes = path.join(d, 'joues.txt');
    fs.writeFileSync(notes, '');
    fs.writeFileSync(faux, `const cp = require('child_process'), vrai = cp.spawn;
      cp.spawn = (b, a, o) => { const nom = a.map((x) => x.split('/').pop()).join(' ') + ' ' + (o.env.LARGEUR || '');
        require('fs').appendFileSync(${JSON.stringify(notes)}, nom.trim() + '\\n');
        return vrai(b, ['-e', 'process.exit(' + (nom.trim() === ${JSON.stringify(rouge || '')} ? 1 : 0) + ')'], o); };`);
    const env = Object.assign({}, process.env, { BANC_SANS_VERROU: '1' });
    const p = require('child_process').spawnSync(process.execPath, ['-r', faux, path.join(R, 'tests/banc/tout.js'), '--sans-npm-test', '--sans-seance'].concat(options), { env, encoding: 'utf8' });
    const joues = fs.readFileSync(notes, 'utf8').split('\n').filter(Boolean).sort();
    fs.rmSync(d, { recursive: true, force: true });
    return { joues, code: p.status };
  };
  test('⚠️ les lots réunis jouent exactement ce que joue le lanceur sans option, chaque banc une fois', () => {
    const lots = y.jobs['bancs-courts'].strategy.matrix.lot.map((l) => lancerLeLot(['--bilan', l]).joues);
    expect([].concat(...lots).sort()).toEqual(lancerLeLot([]).joues);
    lots.forEach((l) => expect(l.length).toBeGreaterThan(0));
    expect(lots[3]).toEqual(['vitesse.js', 'vitesse.js --oui', 'vitesse.js --zeros']);
  });
  test('⚠️ un banc de vitesse rouge rend son lot rouge, et « banc-seance » avec lui', () => {
    expect(lancerLeLot(['--bilan', 'vitesse']).code).toBe(0);
    ['vitesse.js', 'vitesse.js --oui', 'vitesse.js --zeros'].forEach((b) => expect(lancerLeLot(['--bilan', 'vitesse'], b).code).toBe(1));
    const courts = y.jobs['bancs-courts'], pas = courts.steps.filter((s) => /tout\.js/.test(s.run || ''))[0];
    expect(pas.shell).toBe('bash');   // `pipefail`
    [courts['continue-on-error'], pas['continue-on-error']].forEach((c) => expect(c).toBeUndefined());
    const verdict = y.jobs['banc-seance'], script = verdict.steps.filter((s) => /--assembler/.test(s.run || ''))[0];
    expect(verdict.needs).toContain('bancs-courts');   // GitHub rend « failure » si une seule machine de la matrice échoue
    expect(script.env.COURTS).toBe('${{ needs.bancs-courts.result }}');
    const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'verdict-'));
    const rendre = (c) => require('child_process').spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', 'node() { :; }\n' + script.run],
      { cwd: d, env: Object.assign({}, process.env, { BANCS: 'oui', COURTS: c }), encoding: 'utf8' }).status;
    try { expect(['success', 'failure', 'cancelled', 'skipped'].map(rendre)).toEqual([0, 1, 1, 1]); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
  test('⚠️ les parties de la séance sont TOUTES lancées : 1/n à n/n, sans trou ni double', () => {
    const p = y.jobs.seance.strategy.matrix.partie;
    expect(p).toEqual(p.map((_, i) => (i + 1) + '/' + p.length));
    expect(JSON.stringify(y.jobs.seance.steps)).toContain('seance-rapide.js --partie');
  });
  test('⚠️ le verdict attend toutes les parties, joue même si l\'une est rouge, et assemble', () => {
    const j = y.jobs['banc-seance'];
    expect(j.needs).toEqual(expect.arrayContaining(['seance']));
    expect(j.if).toBe('${{ !cancelled() }}');
    expect(j.name).toContain("|| 'banc-seance' }}");
    const pas = j.steps.filter((s) => /--assembler/.test(s.run || ''))[0];
    expect(pas.if).toBeUndefined();
    expect(pas['continue-on-error']).toBeUndefined();
    expect(pas.shell).toBe('bash');   // `pipefail` : sans lui, `tee` avalerait le code de sortie
  });
});

describe('une PR de texte seul ne joue pas les bancs ; au moindre autre fichier, tous', () => {
  const { bancsNecessaires } = require('../../.github/bancs-necessaires.js');
  test.each([
    [['CLAUDE.md']], [['v2-atelier/specs/deltas/2026-12-26-essai.md', '.claude/rules/essai.md']],
    [['v2-atelier/maquettes/essai.html']], [['android/app/build.gradle', 'android/LISEZ-MOI.md']]
  ])('%j : aucun banc', (l) => expect(bancsNecessaires(l)).toBe(false));
  test.each([
    [['CLAUDE.md', 'v2/js/app.js']], [['v2/js/app.js']], [['tests/banc/seance-ecran.js', 'CLAUDE.md']], [['v2/notes.md']],
    [['v2/.well-known/assetlinks.json', 'android/app/build.gradle']], [['package-lock.json']], [['.github/workflows/bancs.yml']],
    [['.github/bancs-necessaires.js']], [['tests/unit/v2-voix.test.js']], [['v2-atelier/outils/estamper-sw.js']], [['notes.md.js']], [[]], [undefined]
  ])('⚠️ %j : TOUS les bancs', (l) => expect(bancsNecessaires(l)).toBe(true));
  test('la commande, sur un vrai commit de fusion : un .md et un fichier de l\'app → oui ; un .md seul → non', () => {
    const { execFileSync } = require('child_process');
    const os = require('os');
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'bancs-'));
    const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: d, encoding: 'utf8' });
    const ecrire = (f, t) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
    const dire = () => execFileSync(process.execPath, [path.join(R, '.github/bancs-necessaires.js')], { cwd: d, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    try {
      git('init', '-q', '-b', 'base'); ecrire('CLAUDE.md', 'a'); ecrire('v2/js/app.js', 'a'); git('add', '.'); git('commit', '-qm', 'base');
      expect(dire()).toBe('oui');   // pas de parent : liste illisible, tout tourne
      const fusionner = (nom, fichiers) => {
        git('checkout', '-q', '-b', nom, 'base'); fichiers.forEach((f) => ecrire(f, nom)); git('add', '.'); git('commit', '-qm', nom);
        git('checkout', '-q', '-B', 'fusion', 'base'); git('merge', '-q', '--no-ff', '-m', 'fusion', nom);
        return dire();
      };
      expect(fusionner('texte', ['CLAUDE.md', 'v2-atelier/specs/deltas/x é.md'])).toBe('non');
      expect(fusionner('mixte', ['CLAUDE.md', 'v2/js/app.js'])).toBe('oui');
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  });
  test('le câblage : la réponse vide ou absente joue tout, le verdict répond toujours', () => {
    const y = charger('.github/workflows/bancs.yml');
    for (const j of ['bancs-courts', 'seance']) expect(y.jobs[j].if).toBe("${{ needs.passages.outputs.bancs == 'oui' }}");
    expect(y.jobs['banc-seance'].if).toBe('${{ !cancelled() }}');
    expect(y.jobs.passages.outputs.bancs).toBe('${{ steps.bancs.outputs.bancs }}');
  });
  test('aucun banc ni outil de banc ne lit un fichier dispensé', () => {
    const fautes = [];
    const lireDossier = (dossier) => fs.readdirSync(path.join(R, dossier), { withFileTypes: true }).forEach((e) => {
      const f = dossier + '/' + e.name;
      if (e.isDirectory()) return lireDossier(f);
      if (!/\.js$/.test(f)) return;
      lire(f).split('\n').forEach((l, i) => {
        if (/(readFile|readdir|require|createReadStream|path\.join|path\.resolve)/.test(l) && /(\.md['"`]|maquettes|['"`/]android['"`/])/.test(l)) fautes.push(f + ':' + (i + 1));
      });
    });
    ['tests/banc', 'v2-atelier/banc', 'v2-atelier/outils'].forEach(lireDossier);
    expect(fautes).toEqual([]);
  });
  test('l\'enveloppe Android garde son propre workflow', () => {
    expect(charger('.github/workflows/android.yml').on.pull_request.paths).toContain('android/**');
  });
});

describe('test.yml : le job unit joue toujours npm test, sans condition', () => {
  const y = charger('.github/workflows/test.yml');
  test('npm test, sur chaque PR et sur main', () => {
    expect(y.jobs.unit.steps.some((s) => s.run === 'npm test' && !s.if)).toBe(true);
    expect(y.jobs.unit.if).toBeUndefined();
    expect(Object.keys(y.on)).toEqual(expect.arrayContaining(['push', 'pull_request']));
  });
});

describe('bancs-nuit.yml : ce que l\'horloge fixe retire des PR, la nuit le rejoue', () => {
  const y = charger('.github/workflows/bancs-nuit.yml');
  const chaqueNuit = y.jobs.nuit.strategy.matrix.include, chaqueLundi = y.jobs.semaine.strategy.matrix.include;
  const m = chaqueNuit.concat(chaqueLundi);
  test('une nuit sur sept joue tout, les autres l\'heure réelle ; aucun jour oublié, et lançable à la main', () => {
    expect(y.on.schedule.map((s) => s.cron)).toEqual(['23 1 * * 0,2-6', '23 1 * * 1']);
    expect('workflow_dispatch' in y.on).toBe(true);
    expect(y.jobs.nuit.if).toBeUndefined();
    // Seule la nuit ordinaire est dispensée : le lundi, le bouton et un déclencheur inconnu jouent tout.
    expect(y.jobs.semaine.if).toBe("${{ github.event.schedule != '" + y.on.schedule[0].cron + "' }}");
    expect(chaqueNuit.map((e) => [e.commande, e.horloge])).toEqual([['node tests/banc/tout.js --sans-npm-test', 'reelle']]);
  });
  test('l\'heure réelle : le séquentiel ET le complet', () => {
    const reelles = m.filter((e) => e.horloge === 'reelle');
    expect(reelles.map((e) => e.commande).sort()).toEqual([
      'node tests/banc/seance-rapide.js --sequentiel --rapport seq.json', 'node tests/banc/tout.js --sans-npm-test']);
  });
  // Instant local (Paris) → { jour de semaine, minutes avant la frontière }
  const frontieres = m.filter((e) => e.horloge !== 'reelle');
  const heure = (e) => e.horloge;
  const cherche = (re) => frontieres.filter((e) => re.test(e.nom));
  test('minuit à Paris : un jour ordinaire, 23 h 50', () => {
    const [e] = cherche(/minuit à Paris/); expect(heure(e)).toMatch(/T23:5\d:00$/);
  });
  test('minuit UTC : 00 h 50 à Paris, en hiver (23 h 50 UTC)', () => {
    const [e] = cherche(/minuit UTC/); expect(heure(e)).toMatch(/-(11|12|01|02)-\d\dT00:5\d:00$/);
  });
  test('le 1er du mois et dimanche → lundi : cinq minutes APRÈS, un 1er et un lundi tout neufs', () => {
    const [a] = cherche(/1er du mois/); expect(heure(a)).toMatch(/-01T00:0\d:00$/);
    const [b] = cherche(/dimanche/); expect(new Date(heure(b) + 'Z').getUTCDay()).toBe(1); expect(heure(b)).toMatch(/T00:0\d:00$/);
  });
  test('le passage lui-même est joué exprès : la section « minuit » du banc de séance', () => {
    expect(lire('tests/banc/seance-ecran.js')).toMatch(/══ minuit\. /);
  });
  test('les deux changements d\'heure : le dernier dimanche de mars (01 h 50) et d\'octobre (02 h 50)', () => {
    const [mars] = cherche(/mars/); const [oct] = cherche(/octobre/);
    const dm = new Date(heure(mars) + 'Z'), dO = new Date(heure(oct) + 'Z');
    expect([dm.getUTCDay(), dO.getUTCDay()]).toEqual([0, 0]);
    expect(dm.getUTCMonth()).toBe(2); expect(dm.getUTCDate() + 7).toBeGreaterThan(31);
    expect(dO.getUTCMonth()).toBe(9); expect(dO.getUTCDate() + 7).toBeGreaterThan(31);
    expect(heure(mars)).toMatch(/T01:5\d:00$/); expect(heure(oct)).toMatch(/T02:5\d:00$/);
  });
  test('chaque frontière joue le banc complet, et la nuit lit l\'heure réelle sans décalage de décor', () => {
    frontieres.forEach((e) => expect(e.commande).toBe('node tests/banc/tout.js --sans-npm-test'));
    for (const j of ['nuit', 'semaine']) expect(y.jobs[j].steps.some((s) => s.uses === './.github/actions/jouer-la-nuit')).toBe(true);
    const a = JSON.stringify(charger('.github/actions/jouer-la-nuit/action.yml').runs.steps);
    expect(a).toContain("date +'%Y-%m-%dT%H:%M:%S'");
    expect(a).toContain('PIPESTATUS[0]');   // sans lui, `tee` avalerait le code de sortie
  });
});

describe('une seule préparation des bancs', () => {
  test('la PR et la nuit passent par la même action, qui garde « aucun secret »', () => {
    const a = charger('.github/actions/preparer-banc/action.yml');
    expect(JSON.stringify(a.runs.steps)).toMatch(/SUPABASE/);
    // Le disque a fini d'écrire l'installation avant le premier banc : c'est le DERNIER geste de la préparation (25/12/2026).
    expect(a.runs.steps[a.runs.steps.length - 1].run).toMatch(/\bsync\b/);
    const usages = [y => y.jobs['bancs-courts'], y => y.jobs.seance].map((f) => f(charger('.github/workflows/bancs.yml')))
      .concat(Object.values(charger('.github/workflows/bancs-nuit.yml').jobs));
    usages.forEach((j) => expect(j.steps.some((s) => s.uses === './.github/actions/preparer-banc')).toBe(true));
  });
});

describe('un banc qui date ses séances passe par horloge.js', () => {
  test.each(['tete-3plus1.js', 'cibles-44-48.js', 'pouls.js', 'inscription-ecran.js'])('%s', (f) => {
    const s = lire('tests/banc/' + f);
    expect(s).toMatch(/tests\/banc\/horloge\.js/);
    expect(s).toMatch(/Horloge\.scriptNavigateur\(Horloge\.DECALAGE\)/);
  });
  // Le banc des cartes de reprise part de la même heure, et l'AVANCE dans le navigateur seulement (l'historique du décor a alors plus de quatre semaines).
  test('reprise-ecran.js : l’heure du banc, avancée', () => {
    const s = lire('tests/banc/reprise-ecran.js');
    expect(s).toMatch(/tests\/banc\/horloge\.js/);
    expect(s).toMatch(/Horloge\.scriptNavigateur\(Horloge\.DECALAGE \+ jours \* JOUR\)/);
    expect(s).not.toMatch(/Date\.now = |page\.clock/);
  });
});

describe('tout.js : les bancs partent à tour de rôle (26/12/2026)', () => {
  const { enFile } = require('../banc/tout.js');
  test('jamais plus de `places` à la fois, tous joués, résultats dans l\'ordre de la liste', async () => {
    let enCours = 0, pire = 0;
    const tache = (i) => async () => {
      enCours++; pire = Math.max(pire, enCours);
      for (let k = 0; k <= (i * 7) % 5; k++) await null;   // des durées différentes
      enCours--; return i;
    };
    const r = await enFile(Array.from({ length: 18 }, (_, i) => tache(i)), 4);
    expect(pire).toBe(4);
    expect(r).toEqual(Array.from({ length: 18 }, (_, i) => i));
    expect(await enFile([tache(0)], 4)).toEqual([0]);
  });
  test('⚠️ aucun banc de la liste ne part hors de la file', () => {
    const s = lire('tests/banc/tout.js');
    const liste = s.slice(s.indexOf('enFile((sansJest'), s.indexOf('], sansSeance'));
    expect(liste.match(/lancer\(/g).length).toBeGreaterThan(15);
    expect(liste.match(/lancer\(/g).length).toBe(liste.match(/\(\) => lancer\(/g).length);
  });
});

describe('un banc écrit est joué par tout.js', () => {
  test.each(['feuilles-215.js', 'activites-225.js', 'pouls.js', 'partage.js', 'bilan-annee.js', 'film-annee.js', 'reprise-ecran.js', 'inscription-ecran.js'])('%s', (f) => {
    expect(lire('tests/banc/tout.js')).toContain("'" + f + "'");
  });
});

describe('un module absent au chargement (25/12/2026)', () => {
  test('les annotations recopient les fichiers non reçus et l’écran au moment de l’exception, même loin du premier ❌', () => {
    const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'annoter-'));
    const resume = path.join(d, 'seance.txt'), journal = path.join(d, 'journal.txt');
    fs.writeFileSync(resume, '══ TOUT ══\n   ❌ un contrôle\n');
    const bruit = Array.from({ length: 80 }, (_, i) => '   ✅ contrôle ' + i);
    fs.writeFileSync(journal, ['   · fichier non reçu : /js/moteur.js — net::ERR_ABORTED · echelle', '   · fichier refusé : /js/plan.js — 503 · echelle']
      .concat(bruit, ['   ❌ [exception] echelle'], bruit, ['   · à l’écran au moment de l’exception : {"adresse":"/saisie"}'], bruit).join('\n'));
    const sortie = require('child_process').execFileSync(process.execPath, [path.join(R, '.github/annoter.js'), 'Séance 1', resume, journal], { encoding: 'utf8' });
    fs.rmSync(d, { recursive: true });
    const lignes = sortie.split('\n').filter((x) => /^::notice/.test(x));
    const rang = lignes.findIndex((x) => /fichiers et écran::/.test(x));
    expect(rang).toBeGreaterThanOrEqual(0);
    expect(rang).toBeLessThan(10);   // GitHub n'en garde que dix par pas
    ['/js/moteur.js — net::ERR_ABORTED', '/js/plan.js — 503', '{"adresse":"/saisie"}'].forEach((x) => expect(lignes[rang]).toContain(x));
  });
  test('⚠️ au banc de séance, le vrai service worker s’installe mais ne sert aucun fichier', async () => {
    const { creer, sansService } = require('../../v2-atelier/banc/serveur-pages.js');
    expect(lire('tests/banc/seance-ecran.js')).toMatch(/= creer\(\{[^}]*transformer: \{ '\/service-worker\.js': sansService \}/);
    const serveur = creer({ racine: path.join(R, 'v2'), transformer: { '/service-worker.js': sansService } });
    await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
    const prendre = async (f) => (await fetch('http://127.0.0.1:' + serveur.address().port + f)).text();
    const sw = await prendre('/service-worker.js'), js = await prendre('/js/palier.js');
    await new Promise((ok) => { serveur.close(ok); serveur.closeAllConnections(); });
    expect(sw).not.toMatch(/addEventListener\('fetch'/);
    ['install', 'activate', 'push'].forEach((e) => expect(sw).toContain("self.addEventListener('" + e + "'"));
    expect(js).toBe(lire('v2/js/palier.js'));   // rien d'autre ne change
    expect(() => sansService('// plus d’écouteur')).toThrow();
  });
});
