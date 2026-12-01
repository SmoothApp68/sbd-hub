// anim-commande.test.js — la commande unique de la fabrique : construit + contrôle + code de sortie. N'écrit jamais dans v2/.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const CMD = path.join(RACINE, 'v2-atelier', 'animations', 'fabrique', 'fabriquer.js');
jest.setTimeout(180000);

const lancer = (args) => spawnSync(process.execPath, [CMD].concat(args), { cwd: RACINE, encoding: 'utf8' });
const sortie = fs.mkdtempSync(path.join(os.tmpdir(), 'anim-commande-'));
const empreinteV2 = () => execFileSync('git', ['status', '--porcelain', '--', 'v2'], { cwd: RACINE, encoding: 'utf8' });

test('une recette qui passe tout : code 0, le JSON écrit dans le dossier de sortie, au format 8, avec ses contrôles', () => {
  const avant = empreinteV2();
  const r = lancer(['curl_biceps_haltere', '--sortie', sortie, '--sans-camera']);
  expect(r.status).toBe(0);
  const J = JSON.parse(fs.readFileSync(path.join(sortie, 'curl_biceps_haltere.json'), 'utf8'));
  expect(J.format).toBe('trainhub-mouvement/8');
  expect(J.controles.map((c) => c.nom)).toEqual(expect.arrayContaining(['bras_dans_corps_cm', 'jambe_dans_jambe_cm', 'materiel_sous_la_peau_cm', 'coude_flexion_max_deg', 'sol_min_cm', 'prise_ecart_max_cm', 'saut_os_max_deg']));
  expect(empreinteV2()).toBe(avant);
});
test('une recette qui échoue à un contrôle : code 1, et l\'échec est nommé (la hanche du bas de squat, leçon 7)', () => {
  const r = lancer(['squat_barre', '--sortie', sortie, '--sans-camera']);
  expect(r.status).toBe(1);
  expect(r.stdout).toMatch(/hanche_flexion_max_deg/);
});
test('sans recette : le JSON de l\'app est contrôlé tel qu\'il est (poignet de rowing_elastique à 25,0° pour 25 : code 1)', () => {
  // jusqu'au lot C1, le même test lisait le pied détaché de rowing_elastique (recollé depuis : corrections-C1/pieds.js)
  const r = lancer(['rowing_elastique']);
  expect(r.status).toBe(1);
  expect(r.stdout).toMatch(/poignet_inclinaison_radiale_max_deg/);
  expect(r.stdout).not.toMatch(/articulations_disjointes_cm/);
});
test('un slug inconnu ou une option inconnue : code 2', () => {
  expect(lancer(['pas_un_exercice']).status).toBe(2);
  expect(lancer(['--nimporte']).status).toBe(2);
  expect(lancer([]).status).toBe(2);
});
test('--tous --recettes-seules : les trois recettes, un rapport JSON', () => {
  const rapport = path.join(sortie, 'r.json');
  const r = lancer(['--tous', '--recettes-seules', '--sortie', sortie, '--sans-camera', '--rapport', rapport]);
  expect([0, 1]).toContain(r.status);
  const R = JSON.parse(fs.readFileSync(rapport, 'utf8'));
  expect(R.resultats.map((x) => x.slug)).toEqual(['curl_biceps_haltere', 'developpe_couche_barre', 'squat_barre']);
});
test('la fabrique refuse d\'écrire dans v2/', () => {
  const r = lancer(['curl_biceps_haltere', '--sortie', path.join(RACINE, 'v2', 'mouvements'), '--sans-camera']);
  expect(r.status).not.toBe(0);
  expect(r.stderr).toMatch(/jamais dans v2/);
});
