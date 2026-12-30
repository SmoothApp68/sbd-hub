#!/usr/bin/env node
// tests/banc/repeter.js — ce qu'une PR change dans les bancs, rejoué vingt fois (30/12/2026, remplace « trois passages verts de suite »).
//
//   node tests/banc/repeter.js --plan          dit quoi faire de cette PR (HEAD^1 → HEAD) et pourquoi ; écrit `mode=…` pour bancs.yml
//   node tests/banc/repeter.js --part 1/4      une machine sur quatre : un quart des répétitions
//   options : --base REF (défaut HEAD^1)
//
// POURQUOI. Trois passages complets rejouaient tout, surtout ce que la PR n'avait pas touché : un contrôle neuf qui échoue une fois sur dix y passait inaperçu 73 fois sur 100. Rejoué vingt
// fois, 12 fois sur 100. Trois réponses, et une seule qui ne rejoue rien :
//
//   rien      la PR ne change aucun banc : un passage, comme avant ;
//   repeter   elle change des bancs ou des sections que l'on sait nommer : un passage, plus vingt exécutions de CEUX-LÀ ;
//   trois     elle change ce que tous les bancs lisent (décor, serveur, découpage), du code de la séance hors de toute section, ou trop de choses à la fois : TROIS passages complets.
//
// ⚠️ LE DOUTE VAUT « TROIS ». Un fichier inconnu, une liste illisible, un découpage qui échoue : jamais « rien à rejouer ».
// ⚠️ Aucune relance : une seule répétition rouge rend le job rouge, avec son compte (« 3 rouges sur 20 »).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RACINE = path.join(__dirname, '../..');
const MACHINES = 4;            // la matrice de bancs.yml
const PAR_MACHINE = 5;         // 4 × 5 = vingt fois
const BUDGET_S = 900;          // ce qu'une machine peut rejouer ; au-delà, trois passages complets coûtent moins
const SEANCE = 'tests/banc/seance-ecran.js';
const DOSSIERS = /^(tests\/banc|v2-atelier\/banc)\//;
// Ce qu'aucun banc ne lit : le banc de mutation et ses listes, les outils de mesure lancés à la main, le texte, et les bancs Python de la conception.
const SANS_EFFET = /(^tests\/banc\/(mutations-[^/]*\.json|muter\.js|journal-mesure\.js)$|\.(md|py)$|^v2-atelier\/banc\/(concordance68|notes-ia|rejeu-fil)\/)/;
// Ce qui lance ou découpe les bancs : le changer change tous les bancs. (Aussi en CI : la préparation et le workflow.)
const PARTAGES = /^(tests\/banc\/(tout|repeter|seance-rapide|seance-sections|verrou)\.js|tests\/banc\/seance-chaines\.json|\.github\/workflows\/bancs\.yml|\.github\/actions\/preparer-banc\/.*)$/;

const git = (args) => execFileSync('git', args, { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 28 });
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');

// Ceux qui lisent `fichier`, directement ou par un autre fichier : son nom écrit dans leur code (`'x.js'`, `./x`). Les lanceurs nomment tous les bancs sans les lire.
const LANCEURS = /^tests\/banc\/(tout|repeter|muter|seance-rapide|seance-sections)\.js$/;
function lecteurs(fichier, codes) {
  const vus = new Set([fichier]);
  const aVoir = [fichier];
  while (aVoir.length) {
    const nom = path.basename(aVoir.pop()).replace(/\.js$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cite = new RegExp('[\'"`/]' + nom + '\\.js[\'"`]|\\./' + nom + '[\'"`]');
    Object.keys(codes).forEach((f) => { if (!vus.has(f) && !LANCEURS.test(f) && cite.test(codes[f])) { vus.add(f); aVoir.push(f); } });
  }
  return [...vus];
}

// Les plages de lignes NEUVES d'un diff `-U0` : { de, a, retrait } (retrait : des lignes sont parties juste après `de`).
function plages(diff) {
  return diff.split('\n').map((l) => /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(l)).filter(Boolean).map((m) => {
    const n = m[3] === undefined ? 1 : Number(m[3]), de = Number(m[2]);
    return { de, a: n ? de + n - 1 : de, retrait: (m[1] === undefined ? 1 : Number(m[1])) > 0, vide: n === 0 };
  });
}

// Les sections que ces lignes changent. `null` : une ligne au moins est hors de toute section (décor, faux serveur, aides) — donc tout le banc.
function sectionsTouchees(banc, lignes) {
  const debuts = [0];
  for (let i = 0; i < banc.source.length; i++) if (banc.source[i] === '\n') debuts.push(i + 1);
  const premiere = banc.sections.length ? banc.sections[0].debut : Infinity, finale = banc.finale[0];
  const touchees = new Set(), noms = new Set();
  for (const p of lignes) {
    let de = debuts[p.vide ? Math.min(p.de, debuts.length - 1) : p.de - 1], a = p.vide ? de : (debuts[p.a] || banc.source.length) - 1;
    while (!p.vide && de < a && /\s/.test(banc.source[de])) de++;   // le retrait d'une ligne n'est pas le code d'avant
    if (de < premiere || a >= finale) return null;
    let dedans = false;
    banc.sections.forEach((s, i) => {
      if (de <= s.fin && a >= s.debut) {
        dedans = true; touchees.add(s.id);
        s.instructions.slice(1).filter((st) => de <= st.end && a >= st.start).forEach((st) => nomsDe(st).forEach((n) => noms.add(n)));
      } else if (p.retrait && a >= s.fin && (!banc.sections[i + 1] || de <= banc.sections[i + 1].debut)) {
        // Entre deux sections il n'y a que des commentaires, mais ce qui est PARTI de là pouvait être du code : les deux voisines.
        touchees.add(s.id); if (banc.sections[i + 1]) touchees.add(banc.sections[i + 1].id);
      }
    });
    if (!dedans && !p.vide && banc.source.slice(de, a).split('\n').some((l) => l.trim() && !/^\/\//.test(l.trim()))) return null;
  }
  // Une aide écrite dans une section sert à d'autres : celles qui la nomment, de proche en proche.
  let grandit = true;
  while (grandit) {
    grandit = false;
    banc.sections.forEach((s) => s.instructions.slice(1).forEach((st) => {
      const code = banc.source.slice(st.start, st.end);
      if (![...noms].some((n) => new RegExp('(^|[^\\w$.])' + n.replace(/\$/g, '\\$') + '(?![\\w$])').test(code))) return;
      if (!touchees.has(s.id)) { touchees.add(s.id); grandit = true; }
      if (st.type === 'FunctionDeclaration') nomsDe(st).forEach((n) => { if (!noms.has(n)) { noms.add(n); grandit = true; } });
    }));
  }
  return banc.sections.map((s) => s.id).filter((id) => touchees.has(id));
}
function nomsDe(st) {
  if (st.type === 'FunctionDeclaration') return [st.id.name];
  if (st.type !== 'VariableDeclaration') return [];
  const noms = [];
  const prendre = (p) => {
    if (!p) return;
    if (p.type === 'Identifier') noms.push(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach((q) => prendre(q.value || q.argument));
    else if (p.type === 'ArrayPattern') p.elements.forEach(prendre);
    else prendre(p.argument || p.left);
  };
  st.declarations.forEach((d) => prendre(d.id));
  return noms;
}

// Ce qu'une machine joue : les bancs qui supportent des voisins par la file, les autres seuls, ensuite.
function taches(bancs, seuls, sections, rapide) {
  const l = bancs.map((b) => ({ nom: b.nom, fichier: b.fichier, args: b.args, env: b.env, duree: b.duree, fois: PAR_MACHINE }));
  sections.forEach((id) => {
    const p = rapide.planReduit([id], rapide.CHAINES);
    if (l.some((t) => t.joue && p.membres.every((m) => t.joue.indexOf(m) >= 0))) return;   // déjà dans la chaîne d'une autre
    l.push({ nom: 'séance ' + id, fichier: 'seance-rapide.js', args: ['--sections', id], joue: p.membres, fois: PAR_MACHINE,
      duree: p.membres.concat(p.prealables).reduce((t, s) => t + rapide.dureeDe(s, rapide.CHAINES.durees), 0) });
  });
  // Un banc seul coûte sa durée entière : deux fois par machine (huit en tout), une fois s'il est long (quatre : une de plus que les trois passages).
  return l.concat(seuls.map((b) => ({ nom: b.nom, fichier: b.fichier, args: b.args, env: b.env, duree: b.duree, seul: true, fois: b.duree > 300 ? 1 : 2 })));
}
function coutParMachine(l, places) {
  const enFile = l.filter((t) => !t.seul), seuls = l.filter((t) => t.seul);
  return Math.max(0, ...enFile.map((t) => t.duree), enFile.reduce((s, t) => s + t.duree * t.fois, 0) / places) + seuls.reduce((s, t) => s + t.duree * t.fois, 0);
}

/** Le plan d'une PR. `fichiers` : ce qu'elle change ; `diffDeLaSeance` : son diff `-U0` du banc de séance. */
function planifier(fichiers, diffDeLaSeance, o) {
  const opt = o || {}, tout = opt.tout || require('./tout.js'), rapide = opt.rapide || require('./seance-rapide.js');
  const codes = opt.codes || codesDesBancs(), existe = opt.existe || ((f) => fs.existsSync(path.join(RACINE, f)));
  const trois = (raison) => ({ mode: 'trois', raison, taches: [] });
  if (!fichiers || !fichiers.length) return trois('la liste des fichiers de la PR est vide ou illisible');
  const concernes = fichiers.filter((f) => (DOSSIERS.test(f) || PARTAGES.test(f)) && !SANS_EFFET.test(f));
  if (!concernes.length) return { mode: 'rien', raison: 'la PR ne change aucun banc', taches: [] };
  const partage = concernes.find((f) => PARTAGES.test(f));
  if (partage) return trois(partage + ' lance ou découpe tous les bancs');
  const connus = {};
  tout.BANCS.forEach((b) => { (connus['tests/banc/' + b.fichier] = connus['tests/banc/' + b.fichier] || []).push(b); });
  tout.SEULS.forEach((b) => { (connus['tests/banc/' + b.fichier] = connus['tests/banc/' + b.fichier] || []).push(b); });
  const aRejouer = new Set();
  let sections = [];
  for (const f of concernes) {
    if (f === SEANCE) {
      const s = sectionsTouchees(opt.banc || require('./seance-sections.js').lireBanc(), plages(diffDeLaSeance || ''));
      if (!s) return trois(f + ' change hors de toute section (décor, faux serveur ou aide commune)');
      if (s.indexOf(rapide.SECTION_FUSIONNEE) >= 0) return trois('la section « ' + rapide.SECTION_FUSIONNEE + ' » ne se joue que dans un passage complet');
      if (!plages(diffDeLaSeance || '').length) return trois(f + ' change, et son diff est illisible');
      sections = s;
      continue;
    }
    if (!existe(f)) continue;   // retiré : ceux qui le lisaient ont changé aussi, ou ne démarrent plus
    const par = lecteurs(f, codes);
    if (par.indexOf(SEANCE) >= 0) return trois(f + ' est lu par le banc de séance');
    const bancs = par.filter((x) => connus[x]);
    if (!bancs.length) return trois(f + ' : aucun banc connu ne le lit');
    bancs.forEach((x) => aRejouer.add(x));
  }
  const choisis = tout.BANCS.filter((b) => aRejouer.has('tests/banc/' + b.fichier)), seuls = tout.SEULS.filter((b) => aRejouer.has('tests/banc/' + b.fichier));
  const l = taches(choisis, seuls, sections, rapide);
  if (!l.length) return { mode: 'rien', raison: 'la PR ne change que des commentaires, ou retire des bancs', taches: [] };
  const cout = Math.round(coutParMachine(l, opt.places || 6));
  if (cout > BUDGET_S) return trois(l.length + ' bancs ou sections à rejouer, environ ' + cout + ' s par machine (plafond ' + BUDGET_S + ')');
  return { mode: 'repeter', raison: l.map((t) => t.nom + ' × ' + t.fois * MACHINES).join(', ') + ' (environ ' + cout + ' s par machine)', taches: l };
}
function codesDesBancs() {
  const codes = {};
  const voir = (d) => fs.readdirSync(path.join(RACINE, d), { withFileTypes: true }).forEach((e) => {
    const f = d + '/' + e.name;
    if (e.isDirectory()) { if (e.name !== 'node_modules') voir(f); return; }
    if (!/\.js$/.test(f)) return;
    codes[f] = lire(f).replace(/^\s*\/\/.*$/gm, '');   // un nom dans un commentaire n'est pas une lecture
  });
  ['tests/banc', 'v2-atelier/banc'].forEach(voir);
  return codes;
}
function planDeLaPR(base) {
  try {
    const fichiers = git(['diff', '--name-only', '--no-renames', '-z', base, 'HEAD']).split('\0').filter(Boolean);
    return planifier(fichiers, git(['diff', '-U0', '--no-color', '--no-ext-diff', base, 'HEAD', '--', SEANCE]));
  } catch (e) { return { mode: 'trois', raison: 'plan impossible : ' + String(e && e.message || e).split('\n')[0], taches: [] }; }
}

/** Joue la part d'une machine ; rend les lignes du résumé et le verdict. */
async function rejouer(l, tout) {
  const jouer = (t) => async () => Object.assign(await tout.lancer(t.nom, [path.join(__dirname, t.fichier)].concat(t.args || []), t.env), { tache: t.nom });
  const fois = (choix) => { const s = []; for (let i = 0; i < PAR_MACHINE; i++) choix.forEach((t) => { if (i < t.fois) s.push(jouer(t)); }); return s; };
  const r = (await tout.enFile(fois(l.filter((t) => !t.seul)), tout.PLACES)).concat(await tout.enFile(fois(l.filter((t) => t.seul)), 1));
  const lignes = l.map((t) => {
    const miens = r.filter((x) => x.tache === t.nom), rouges = miens.filter((x) => x.code !== 0);
    return '   ' + (rouges.length || miens.length !== t.fois ? '❌' : '✅') + ' ' + t.nom + ' · ' + rouges.length + ' rouge(s) sur ' + miens.length +
      ' · ' + miens.map((x) => Math.round(x.duree / 1000)).join(', ') + ' s' + rouges.map((x) => '\n        code ' + x.code + ' · journal ' + x.journal +
        x.texte.split('\n').filter((y) => /❌|✕|\[exception\]/.test(y)).slice(0, 6).map((y) => '\n        ' + y.trim().slice(0, 300)).join('')).join('');
  });
  return { lignes, vert: r.length > 0 && r.length === l.reduce((s, t) => s + t.fois, 0) && r.every((x) => x.code === 0) };
}

module.exports = { planifier, plages, sectionsTouchees, lecteurs, rejouer, taches, coutParMachine, codesDesBancs, planDeLaPR, MACHINES, PAR_MACHINE, BUDGET_S };

if (require.main === module) (async () => {
  const a = process.argv.slice(2), val = (n) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
  const plan = planDeLaPR(val('--base') || 'HEAD^1');
  console.error('Répétition : ' + plan.mode + ' — ' + plan.raison);
  if (a.indexOf('--plan') >= 0) return console.log(plan.mode);
  const part = /^(\d+)\/(\d+)$/.exec(val('--part') || '');
  if (!part || Number(part[2]) !== MACHINES || Number(part[1]) < 1 || Number(part[1]) > MACHINES) throw new Error('--part attend k/' + MACHINES);
  if (plan.mode !== 'repeter') throw new Error('rien à répéter ici (« ' + plan.mode + ' ») : bancs.yml ne devait pas lancer cette machine');
  await require('./verrou.js').prendre();
  const debut = Date.now(), r = await rejouer(plan.taches, require('./tout.js'));
  console.log('\n══ TOUT CE QUE LA PR CHANGE DANS LES BANCS, REJOUÉ (machine ' + part[1] + ' sur ' + MACHINES + ') ══\n' + r.lignes.join('\n'));
  console.log('\n   ' + Math.round((Date.now() - debut) / 1000) + ' s au total\n\n' + (r.vert ? '✅ tout passe' : '❌ en échec : une répétition rouge est un défaut à chercher, dans le banc ou dans l’app ; ne pas relancer'));
  process.exit(r.vert ? 0 : 1);
})().catch((e) => { console.error(e && e.stack || e); process.exit(2); });
