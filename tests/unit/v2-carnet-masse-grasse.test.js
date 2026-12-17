'use strict';
// CARNET CORPOREL, étape 1 (17/12/2026) — la masse grasse saisie par la personne, facultative.
//   · la règle pure (`peseeDuProfil` 4e argument, `graisseValide`) ;
//   · la lecture (`normaliser` → `dernieres`) ;
//   · le câblage : la colonne est lue, `poserPesee` ne l'envoie que si elle est tapée et ne l'efface jamais.
const fs = require('fs');
const path = require('path');
require('../../v2/js/modele.js');
const Poids = require('../../v2/js/poids.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('masse grasse — la règle pure', () => {
  test('vide ou absente : la pesée ne porte pas la clé', () => {
    expect(Poids.peseeDuProfil(80, '2026-12-17', '2026-12-17', null).pesee).toEqual({ date: '2026-12-17', poids_kg: 80 });
    expect(Poids.peseeDuProfil(80, '2026-12-17', '2026-12-17', '').pesee).toEqual({ date: '2026-12-17', poids_kg: 80 });
    expect(Poids.peseeDuProfil(80, '2026-12-17', '2026-12-17').pesee).toEqual({ date: '2026-12-17', poids_kg: 80 });
  });
  test('une valeur dans les bornes est gardée au dixième', () => {
    expect(Poids.peseeDuProfil(80, '2026-12-17', '2026-12-17', 18.46).pesee.masse_grasse_pct).toBe(18.5);
  });
  test('hors bornes ou illisible : refus qui dit les bornes, jamais ignoré en silence', () => {
    [3, 70, 2, 99, 'abc'].forEach((v) => {
      expect(Poids.peseeDuProfil(80, '2026-12-17', '2026-12-17', v).erreur)
        .toBe('Un pourcentage de masse grasse entre 3 et 70, ou laisse vide.');
    });
  });
  test('le refus du poids passe avant celui de la masse grasse', () => {
    expect(Poids.peseeDuProfil(5, '2026-12-17', '2026-12-17', 999).erreur).toMatch(/^Un poids entre/);
  });
});

describe('masse grasse — la lecture', () => {
  const lignes = [
    { date: '2026-12-10', poids_kg: 82.8, source: 'app', masse_grasse_pct: null },
    { date: '2026-12-15', poids_kg: 82.1, source: 'app', masse_grasse_pct: '17.9' },
    { date: '2026-12-17', poids_kg: 82.6, source: 'app', masse_grasse_pct: 500 }
  ];
  test('`dernieres` rend la masse grasse valide, null sinon', () => {
    const d = Poids.dernieres(Poids.filtrerParMois(lignes, 0, new Date(2026, 11, 17)), 3);
    expect(d.map((x) => x.graisse)).toEqual([null, 17.9, null]);
  });
  test('le poids, l’écart et la tendance ne bougent pas', () => {
    const d = Poids.dernieres(Poids.filtrerParMois(lignes, 0, new Date(2026, 11, 17)), 3);
    expect(d.map((x) => x.poids)).toEqual([82.6, 82.1, 82.8]);
  });
});

describe('masse grasse — le câblage', () => {
  test('la colonne est lue au serveur', () => {
    expect(lire('donnees.js')).toMatch(/from\('body_weight_log'\)\.select\('id, date, poids_kg, source, masse_grasse_pct'\)/);
  });
  test('`poserPesee` n’envoie la colonne que si elle est tapée, et garde celle du jour sinon', () => {
    const app = lire('app.js');
    const i = app.indexOf('async function poserPesee(');
    const corps = app.slice(i, app.indexOf('async function poserPeseesImportees('));
    expect(corps).toMatch(/donneesEnvoyees\.masse_grasse_pct = pesee\.masse_grasse_pct/);
    expect(corps).toMatch(/duJour\.masse_grasse_pct/);
    expect(corps).toMatch(/donnees: donneesEnvoyees/);
  });
  test('la feuille passe la masse grasse à `peseeDuProfil`', () => {
    const app = lire('app.js');
    expect(app).toMatch(/Poids\.peseeDuProfil\(Modele\.lireNombre\(texte\), jour, jourDuJour\(\), /);
  });
});
