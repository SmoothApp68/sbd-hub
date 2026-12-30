/** @jest-environment node */
//
// 23/12/2026 — UN MATÉRIEL ÉCRIT DANS LE CODE EXISTE DANS LA BASE (v2-atelier/specs/deltas/2026-12-23-materiel-connu-et-refus.md).
// L'échelle du débutant nommait `smith` et `poids_du_corps` : la base dit `machine_smith` et `aucun`. Une clé inconnue ne casse rien, elle rend
// le rang par défaut en silence. Ici, on lit la SOURCE de tout `v2/js` (l'arbre du code, jamais une recherche de texte) et on refuse :
//   · une comparaison du champ `equipement` (ou d'une variable `equipement…`) à un mot inconnu ;
//   · une table ou une liste de matériels (deux mots connus au moins) qui porte un mot inconnu.
const fs = require('fs');
const path = require('path');
const { parse } = require('@babel/parser');
require('../../v2/js/modele.js');
const Profil = require('../../v2/js/profil.js');
const Moteur = (['semaine', 'palier', 'moteur'].forEach((f) => require('../../v2/js/' + f + '.js')), globalThis.THMoteur);

const JS = path.join(__dirname, '../../v2/js');
const CONNUS = new Set(Profil.EQUIPEMENTS.concat([Moteur.EQUIPEMENT_HALTERE_SEUL], Moteur.EQUIPEMENTS_UN_COTE));

// Des listes qui parlent d'autre chose que du champ `equipement`, chacune avec sa raison et TOUS les mots qu'elle a le droit de porter.
const AUTRE_NOTION = {
  'bilan-avance.js': { raison: 'les familles de charge du bilan (haltères au pluriel, lest)', mots: ['halteres', 'lest'] },
  'mouvement.js': { raison: 'les couleurs du dessin', mots: ['fond', 'noyau', 'noyauBras', 'muscle', 'muscleBras', 'prim', 'sec', 'stab', 'lisere', 'contour', 'sol', 'repere',
    'banc', 'potence', 'coussin', 'fonte', 'cable', 'corde', 'bande'] },
  'notes-ia.js': { raison: 'les mots de variante lus dans une note', mots: ['avec', 'sans', 'halteres', 'prise', 'serre', 'large', 'neutre', 'incline', 'couche', 'assis',
    'assise', 'debout', 'unilateral', 'vertical', 'horizontal'] },
  'profil.js': { raison: 'les mots de salle des surnoms', mots: ['squat', 'banc', 'fonte', 'rack', 'tirage', 'charge', 'serie', 'chauffe', 'tempo', 'gainage', 'presse',
    'traction', 'poids', 'force', 'rep', 'magnesie', 'plateau', 'collier'] },
  'moteur.js': { raison: 'la phrase par défaut de la table des phrases', mots: ['defaut'] }
};

const texteDe = (n) => (n && n.type === 'StringLiteral' ? n.value : null);
const estLeMateriel = (n) => !!n && ((/^(Optional)?MemberExpression$/.test(n.type) && !n.computed && /^equipement/.test(n.property.name)) ||
  (n.type === 'Identifier' && /^equipement/.test(n.name)));

// `[{ ligne, mot }]` : les mots inconnus d'une source.
function inconnus(source, permis) {
  const ok = (m) => CONNUS.has(m) || (permis || []).includes(m), sortie = [];
  const juger = (n, mots) => { if (mots.filter((m) => CONNUS.has(m)).length >= 2) mots.filter((m) => !ok(m)).forEach((mot) => sortie.push({ ligne: n.loc.start.line, mot })); };
  const aller = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(aller); return; }
    if (n.type === 'ObjectExpression') {
      juger(n, n.properties.filter((p) => p.key && !p.computed).map((p) => p.key.name || p.key.value));
      n.properties.forEach((p) => {
        const v = p.key && (p.key.name || p.key.value) === 'equipement' ? texteDe(p.value) : null;
        if (v !== null && !CONNUS.has(v)) sortie.push({ ligne: p.loc.start.line, mot: v });
      });
    }
    if (n.type === 'ArrayExpression') juger(n, n.elements.map(texteDe).filter((x) => x !== null));
    if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) {
      const g = texteDe(n.left), mot = g === null ? texteDe(n.right) : g;
      if (mot && estLeMateriel(g === null ? n.left : n.right) && !ok(mot)) sortie.push({ ligne: n.loc.start.line, mot });
    }
    Object.keys(n).forEach((k) => { if (k !== 'loc' && !/Comments$/.test(k)) aller(n[k]); });
  };
  aller(parse(source).program);
  return sortie;
}

test('aucun fichier de `v2/js` ne nomme un matériel que la base ne connaît pas', () => {
  const fautes = {};
  fs.readdirSync(JS).filter((f) => f.endsWith('.js')).forEach((f) => {
    const l = inconnus(fs.readFileSync(path.join(JS, f), 'utf8'), (AUTRE_NOTION[f] || {}).mots);
    if (l.length) fautes[f] = l;
  });
  expect(fautes).toEqual({});
});

test('DISCRIMINANT — la lecture refuse les mots qui étaient là, et toute autre forme du même défaut', () => {
  const mots = (s) => inconnus(s).map((x) => x.mot);
  expect(mots('var E = { machine: 0, poulie: 0, poids_du_corps: 1, haltere: 1, smith: 2, barre: 3 };')).toEqual(['poids_du_corps', 'smith']);
  expect(mots("var L = ['barre', 'haltere', 'cable'];")).toEqual(['cable']);
  expect(mots("if (f.equipement === 'smith' || 'halteres' !== equipement) x();")).toEqual(['smith', 'halteres']);
  expect(mots("var f = { equipement: 'dumbbell' };")).toEqual(['dumbbell']);
  expect(mots("if (f.equipement === 'machine_smith') x({ barre: 1, disque: 2 });")).toEqual([]);
});

test('une exception qui ne sert plus sort de la liste', () => {
  Object.keys(AUTRE_NOTION).forEach((f) => {
    const vus = new Set(inconnus(fs.readFileSync(path.join(JS, f), 'utf8')).map((x) => x.mot));
    expect([f, AUTRE_NOTION[f].mots.filter((m) => !vus.has(m))]).toEqual([f, []]);
  });
});

test('l’échelle du débutant a un rang pour CHAQUE matériel de la base (jamais le rang par défaut en silence)', () => {
  const m = /var ECHELLE_DU_MATERIEL = \{([^}]+)\}/.exec(fs.readFileSync(path.join(JS, 'generateur.js'), 'utf8'));
  expect(m[1].split(',').map((x) => x.split(':')[0].trim()).sort()).toEqual(Profil.EQUIPEMENTS.slice().sort());
});
