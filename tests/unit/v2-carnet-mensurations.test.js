'use strict';
// CARNET CORPOREL, étape 2 (17/12/2026, migration v2_131) — les mensurations.
//   · la règle pure (`THCorps`) : les champs, la saisie (bornes de la base), la lecture d'une zone comme une pesée ;
//   · la fusion avec la file ; · le câblage : un seul écrivain, une seule courbe (celle du poids).
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
require('../../v2/js/poids.js');
const Corps = require('../../v2/js/corps.js');
const Poids = require('../../v2/js/poids.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('les champs', () => {
  test('dix zones, quatorze champs : bras, avant-bras, cuisse et mollet des deux côtés (comme Hevy)', () => {
    expect(Corps.ZONES.map((z) => z.cle)).toEqual(['taille', 'abdomen', 'poitrine', 'epaules', 'cou', 'hanches', 'bras', 'avant_bras', 'cuisse', 'mollet']);
    expect(Corps.champs().map((c) => c.cle)).toEqual(['taille', 'abdomen', 'poitrine', 'epaules', 'cou', 'hanches',
      'bras:gauche', 'bras:droit', 'avant_bras:gauche', 'avant_bras:droit', 'cuisse:gauche', 'cuisse:droit', 'mollet:gauche', 'mollet:droit']);
  });
  test('la base (v2_166) énumère les MÊMES zones et les mêmes zones à deux côtés que corps.js', () => {
    const sql = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_166_mensurations_cou_avant_bras_abdomen.sql'), 'utf8');
    const liste = (m) => m[1].match(/'([a-z_]+)'/g).map((x) => x.replace(/'/g, ''));
    const zones = liste(sql.match(/zone_check CHECK \(zone IN\s*\(([^)]*)\)/));
    expect(zones.slice().sort()).toEqual(Corps.ZONES.map((z) => z.cle).sort());
    const deux = liste(sql.match(/\(zone IN \(([^)]*)\) AND cote IN/));
    expect(deux.slice().sort()).toEqual(Corps.ZONES.filter((z) => z.deuxCotes).map((z) => z.cle).sort());
  });
  test('la clé d’un champ se relit sur la ligne : une seule écriture', () => {
    expect(Corps.cleDeChamp({ zone: 'bras', cote: 'droit' })).toBe('bras:droit');
    expect(Corps.cleDeChamp({ zone: 'taille', cote: 'aucun' })).toBe('taille');
  });
});

describe('la saisie', () => {
  const j = '2026-12-17';
  test('les mesures tapées deviennent des lignes ; le vide n’est pas une mesure', () => {
    const r = Corps.saisie({ taille: '84,5', 'bras:gauche': '38', 'bras:droit': '', poitrine: '  ' }, j, j);
    expect(r.lignes).toEqual([
      { date: j, zone: 'taille', cote: 'aucun', valeur_cm: 84.5 },
      { date: j, zone: 'bras', cote: 'gauche', valeur_cm: 38 }]);
  });
  test('hors des bornes de la base, ou illisible : refus qui dit la mesure, jamais ignoré en silence', () => {
    ['4', '251', 'abc', '-3'].forEach((v) => {
      const r = Corps.saisie({ taille: '80', 'cuisse:droit': v }, j, j);
      expect(r.erreur).toMatch(/^Une mesure entre 5 et 250 cm, ou laisse vide \(cuisse droite\)\.$/);
      expect(r.lignes).toBeUndefined();
    });
  });
  test('rien de tapé, une date impossible ou future : refus', () => {
    expect(Corps.saisie({}, j, j).erreur).toBe('Une mesure au moins.');
    expect(Corps.saisie({ taille: '80' }, '2026-02-30', j).erreur).toBe('Une date valide.');
    expect(Corps.saisie({ taille: '80' }, '2026-12-18', j).erreur).toBe('Une date passée ou aujourd’hui.');
  });
  test('au dixième', () => { expect(Corps.saisie({ taille: '84,46' }, j, j).lignes[0].valeur_cm).toBe(84.5); });
});

describe('la lecture : la courbe, la fenêtre et le résumé sont ceux du poids', () => {
  const lignes = [
    { date: '2026-09-05', zone: 'bras', cote: 'gauche', valeur_cm: 37.5 },
    { date: '2026-11-05', zone: 'bras', cote: 'gauche', valeur_cm: 38 },
    { date: '2026-12-03', zone: 'bras', cote: 'gauche', valeur_cm: 38.5 },
    { date: '2026-12-03', zone: 'bras', cote: 'droit', valeur_cm: 39 },
    { date: '2026-12-03', zone: 'taille', cote: 'aucun', valeur_cm: 84 },
    { date: '2026-12-04', zone: 'taille', cote: 'aucun', valeur_cm: 500 }
  ];
  test('une zone et un côté : sa série seulement, sous la forme d’une pesée', () => {
    const s = Corps.serieEnPesees(lignes, 'bras', 'gauche');
    expect(s.map((x) => x.poids_kg)).toEqual([37.5, 38, 38.5]);
    expect(Poids.courbe(Poids.normaliser(s), 300, 104).points).toHaveLength(3);
  });
  test('le résumé : la dernière valeur, sa date, l’écart depuis la mesure précédente', () => {
    const r = Corps.resumeDe(lignes, 'bras', 'gauche');
    expect(r.valeur).toBe(38.5);
    expect(r.variation.valeur).toBe(0.5);
    expect(Corps.resumeDe(lignes, 'mollet', 'gauche')).toBeNull();
  });
  test('une valeur hors bornes en base n’entre dans aucune série', () => {
    expect(Corps.serieEnPesees(lignes, 'taille', 'aucun').map((x) => x.poids_kg)).toEqual([84]);
  });
  test('les mesures déjà prises, dans l’ordre d’affichage', () => {
    expect(Corps.choixMesures(lignes).map((c) => c.cle)).toEqual(['taille', 'bras:gauche', 'bras:droit']);
  });
});

describe('la fusion avec la file', () => {
  const a = { date: '2026-12-17', zone: 'taille', cote: 'aucun', valeur_cm: 83 };
  const serveur = { date: '2026-12-17', zone: 'taille', cote: 'aucun', valeur_cm: 84 };
  const autre = { date: '2026-12-10', zone: 'bras', cote: 'droit', valeur_cm: 38 };
  test('une mesure en attente remplace celle du serveur pour la même clé', () => {
    const r = Corps.fondreEnAttente([serveur, autre], [a], { [Corps.cleDe(a)]: true });
    expect(r).toHaveLength(2);
    expect(r.filter((l) => l.zone === 'taille')[0].valeur_cm).toBe(83);
  });
  test('sans attente, le serveur fait foi', () => {
    expect(Corps.fondreEnAttente([serveur], [a], {})).toEqual([serveur]);
  });
});

describe('le câblage', () => {
  test('un seul écrivain : `enregistrerMensuration`, appelée par `executer` seulement', () => {
    const app = lire('app.js'), don = lire('donnees.js');
    expect(don).toMatch(/from\('body_measurements'\)\.upsert\(ligne, \{ onConflict: 'user_id,date,zone,cote' \}\)/);
    expect((app.match(/Donnees\.enregistrerMensuration\(/g) || []).length).toBe(1);
    expect(app).toMatch(/op\.table === Attente\.MENSURATIONS\) return Donnees\.enregistrerMensuration\(op\.donnees\)/);
  });
  test('la lecture pagine sur la clé complète, pas sur la date seule', () => {
    const don = lire('donnees.js');
    const corps = don.slice(don.indexOf('async function mesMensurations'), don.indexOf('async function enregistrerMensuration'));
    expect(corps).toMatch(/\.range\(/);
    expect(corps).toMatch(/order\('date'.*order\('zone'.*order\('cote'/s);
  });
  test('l’écran réutilise la courbe, la fenêtre et la liste du poids', () => {
    const app = lire('app.js');
    const f = app.slice(app.indexOf('function rendreMensurations('), app.indexOf('function ouvrirMensurations('));
    expect(f).toMatch(/Poids\.courbe\(/);
    expect(f).toMatch(/Poids\.filtrerParMois\(/);
    expect(f).toMatch(/Poids\.dernieres\(/);
  });
  test('le module est servi et mis en cache', () => {
    expect(fs.readFileSync(path.join(__dirname, '../../v2/index.html'), 'utf8')).toMatch(/\/js\/corps\.js/);
    expect(fs.readFileSync(path.join(__dirname, '../../v2/service-worker.js'), 'utf8')).toMatch(/\.\/js\/corps\.js/);
  });
});
