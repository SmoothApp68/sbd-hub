/** @jest-environment node */
// 23/12/2026 — LA PREMIÈRE OUVERTURE. La politique de sécurité est dans la page (`<meta http-equiv>`), et Chromium coupe alors son chargement
// en avance : sans `defer`, chaque script attend la fin du précédent pour être demandé (14 s mesurées en 4G lente, 5 s avec `defer`).
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const Modele = require('../../v2/js/modele.js');

describe('les scripts de la page se demandent tous ensemble', () => {
  const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '');
  const balises = html.match(/<script\b[^>]*>/g) || [];

  test('chaque balise porte `src` et `defer`, aucune `async` (l’ordre d’exécution est celui des balises)', () => {
    expect(balises.length).toBeGreaterThan(50);
    expect(balises.filter((b) => !/\ssrc="/.test(b) || !/\sdefer(\s|>)/.test(b) || /\sasync(\s|>|=)/.test(b))).toEqual([]);
  });

  test('l’écran de secours passe en premier, l’app en dernier, et la politique reste dans la page', () => {
    expect(balises[0]).toContain('/js/secours.js');
    expect(balises[balises.length - 1]).toContain('/js/app.js');
    expect(html).toMatch(/<meta http-equiv="Content-Security-Policy"/i);
  });
});

describe('Modele.freresDe — rangé une fois par catalogue', () => {
  const catalogue = () => ({
    squat_barre: { mouvement: 'squat' }, hack_squat: { mouvement: 'squat' }, front_squat: { mouvement: 'squat' },
    curl: { mouvement: 'curl' }, planche: { mouvement: null }, vide: null
  });

  test('mêmes frères qu’avant : triés, sans l’exercice lui-même, vide sans mouvement ni fiche', () => {
    const c = catalogue();
    expect(Modele.freresDe(c, 'squat_barre')).toEqual(['front_squat', 'hack_squat']);
    expect(Modele.freresDe(c, 'curl')).toEqual([]);
    expect(Modele.freresDe(c, 'planche')).toEqual([]);
    expect(Modele.freresDe(c, 'vide')).toEqual([]);
    expect(Modele.freresDe(c, 'inconnu')).toEqual([]);
    expect(Modele.freresDe(null, 'squat_barre')).toEqual([]);
  });

  test('le catalogue n’est parcouru qu’une fois, quel que soit le nombre d’appels', () => {
    let parcours = 0;
    const c = new Proxy(catalogue(), { ownKeys: (o) => { parcours += 1; return Reflect.ownKeys(o); } });
    for (let i = 0; i < 100; i += 1) { Modele.freresDe(c, 'squat_barre'); Modele.freresDe(c, 'curl'); }
    expect(parcours).toBe(1);
  });

  test('la liste rendue est neuve : la modifier ne change pas la réponse suivante', () => {
    const c = catalogue();
    Modele.freresDe(c, 'squat_barre').push('intrus');
    expect(Modele.freresDe(c, 'squat_barre')).toEqual(['front_squat', 'hack_squat']);
  });

  test('un autre catalogue a ses propres frères', () => {
    const c = catalogue(); Modele.freresDe(c, 'squat_barre');
    const d = Object.assign(catalogue(), { presse: { mouvement: 'squat' } });
    expect(Modele.freresDe(d, 'squat_barre')).toEqual(['front_squat', 'hack_squat', 'presse']);
  });
});
