'use strict';
// Un ajout = un fichier neuf (24/12/2026). Toutes les PR écrivaient à la fin de CLAUDE.md et de MOTEUR-PROGRESSION-V2.md : chaque
// fusion mettait les autres en conflit et relançait leurs contrôles. Les PR ouvertes ce jour-là gardent leur texte où il est.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '../..'), SPECS = path.join(R, 'v2-atelier/specs'), DELTAS = path.join(SPECS, 'deltas');
const DERNIER_JOUR = 20261224;
const date = (j, m, a) => Number(a) * 10000 + Number(m) * 100 + Number(j);
const tardifs = (texte, motif) => texte.split('\n').filter((l) => {
  const m = l.match(motif);
  return m && date(m[1], m[2], m[3]) > DERNIER_JOUR;
}).map((l) => l.slice(0, 120));
const TITRE = /^(?:#+\s.*|\*\*)Delta du (\d{1,2})(?:er)?\/(\d{2})\/(\d{4})/;
const PUCE = /^- \*\*[^*]+\*\* \((\d{2})\/(\d{2})\/(\d{4})/;
const DU_DOSSIER = { 'README.md': true };

test('le motif voit un ajout tardif, et laisse ceux d\'avant', () => {
  expect(tardifs('## Delta du 25/12/2026 — x', TITRE).length).toBe(1);
  expect(tardifs('### Delta du 24/12/2026 (fin) — x', TITRE)).toEqual([]);
  expect(tardifs('- **Une règle** (02/01/2027, MOTEUR) : x', PUCE).length).toBe(1);
  expect(tardifs('- **Une règle** (23/12/2026, MOTEUR) : x', PUCE)).toEqual([]);
});
test('un delta de spec est un fichier de v2-atelier/specs/deltas/, plus un titre dans une spec', () => {
  const fautes = fs.readdirSync(SPECS).filter((n) => /\.md$/.test(n))
    .flatMap((n) => tardifs(fs.readFileSync(path.join(SPECS, n), 'utf8'), TITRE).map((l) => n + ' : ' + l));
  expect(fautes).toEqual([]);
});
test('une règle permanente neuve est un fichier de .claude/rules/, plus une puce de CLAUDE.md', () => {
  expect(tardifs(fs.readFileSync(path.join(R, 'CLAUDE.md'), 'utf8'), PUCE)).toEqual([]);
});
test('chaque delta : un nom daté, un titre, et la spec qu\'il complète, qui existe', () => {
  const fautes = [];
  fs.readdirSync(DELTAS).filter((n) => !DU_DOSSIER[n]).forEach((n) => {
    if (!/^20\d\d-[01]\d-[0-3]\d-[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(n)) { fautes.push(n + ' : nom'); return; }
    const t = fs.readFileSync(path.join(DELTAS, n), 'utf8');
    if (!/^# \S/.test(t)) fautes.push(n + ' : titre');
    const l = (t.match(/^Complète : (.+)$/m) || [])[1] || '';
    const specs = l.match(/[A-Z0-9_-]+\.md/g) || [];
    if (!specs.length) fautes.push(n + ' : « Complète : » sans spec');
    specs.forEach((s) => { if (!fs.existsSync(path.join(SPECS, s))) fautes.push(n + ' : ' + s + ' n\'existe pas'); });
  });
  expect(fautes).toEqual([]);
});
// 30/12/2026 — CLAUDE.md et 55 fiches se lisaient en entier à chaque session (171 000 caractères) : les consignes se noyaient. Une fiche se
// charge avec les fichiers que son `paths:` vise ; l'index (README.md) les nomme toutes, et ce qui se lit toujours est plafonné.
const REGLES = path.join(R, '.claude/rules');
const fiches = () => fs.readdirSync(REGLES).filter((n) => !DU_DOSSIER[n]).map((n) => {
  const t = fs.readFileSync(path.join(REGLES, n), 'utf8'), m = t.match(/^---\npaths:\n((?: {2}- "[^"\n]+"\n)+)---\n\n(?=# )/);
  return { nom: n.replace(/\.md$/, ''), texte: t, vise: m ? m[1].match(/"[^"]+"/g).map((x) => x.slice(1, -1)) : null };
});
const LIGNE = /^- `([a-z0-9-]+)` : \S.*$/;
const index = () => fs.readFileSync(path.join(REGLES, 'README.md'), 'utf8').split('\n').map((l) => (l.match(LIGNE) || [])[1]).filter(Boolean);
test('chaque fiche qui vise des fichiers a sa ligne dans l\'index, à sa place dans l\'alphabet', () => {
  expect(index()).toEqual(fiches().filter((f) => f.vise).map((f) => f.nom).sort());
});
test('un `paths:` est bien écrit, et vise des fichiers qui existent', () => {
  const fautes = [];
  fiches().forEach((f) => {
    if (!f.vise && /^---/.test(f.texte)) fautes.push(f.nom + ' : en-tête illisible, la fiche se chargerait toujours');
    (f.vise || []).filter((v) => !fs.existsSync(path.join(R, v.replace(/\/\*\*$/, '')))).forEach((v) => fautes.push(f.nom + ' : ' + v + ' n\'existe pas'));
  });
  expect(fautes).toEqual([]);
});
test('ce qui se lit à chaque session reste court : CLAUDE.md sous 200 lignes, le tout sous 35 000 caractères', () => {
  const claude = fs.readFileSync(path.join(R, 'CLAUDE.md'), 'utf8'), readme = fs.readFileSync(path.join(REGLES, 'README.md'), 'utf8');
  expect(claude.split('\n').length).toBeLessThan(200);
  expect(fiches().filter((f) => !f.vise).reduce((n, f) => n + f.texte.length, claude.length + readme.length)).toBeLessThan(35000);
});
test('chaque règle : un nom simple, .md', () => {
  expect(fs.readdirSync(path.join(R, '.claude/rules')).filter((n) => !DU_DOSSIER[n] && !/^[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(n))).toEqual([]);
});
test('chaque spec renvoie au dossier des deltas', () => {
  const HISTORIQUES = ['PROMPT-CLAUDE-CODE-BILAN-ANNEE-3D.md', 'ETAT-DES-LIEUX-2026-09-18.md', 'BILANS-V2-DELTA-BROUILLON.md'];
  expect(fs.readdirSync(SPECS).filter((n) => /\.md$/.test(n) && HISTORIQUES.indexOf(n) < 0)
    .filter((n) => !/\]\(deltas\//.test(fs.readFileSync(path.join(SPECS, n), 'utf8')))).toEqual([]);
});
