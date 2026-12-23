'use strict';
// UNE VARIABLE JAMAIS DÉCLARÉE NE SE VOIT QU'EN JOUANT LA LIGNE (23/12/2026) : dans la scène des tonnes, `for(x=…)` sans `var` faisait tomber l'écran
// des voitures et des autocars, donc le bilan de toute personne entre 60 et 137 t, et l'app disait « 3D indisponible sur cet appareil ».
// Ici, chaque fichier servi est lu en entier : un nom qui n'est ni déclaré, ni du navigateur, ni un module de l'app, échoue.
const fs = require('fs'), path = require('path');
const nomsLibres = require('acorn-globals');
const V2 = path.join(__dirname, '../../v2');
const DU_NAVIGATEUR = ['self', 'window', 'document', 'top', 'module', 'require', 'this', 'caches', 'indexedDB', 'DOMParser', 'Path2D', 'createImageBitmap',
  'getComputedStyle', 'matchMedia', 'requestAnimationFrame', 'fetch', 'Response', 'TextEncoder', 'MessageChannel', 'THREE'];
const connus = new Set(Object.getOwnPropertyNames(globalThis).concat(DU_NAVIGATEUR));
const inconnus = (source) => nomsLibres(source).map((x) => x.name).filter((n) => !connus.has(n) && !/^TH[A-Z]/.test(n));

test.each(fs.readdirSync(path.join(V2, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f).concat('service-worker.js'))('%s : chaque variable est déclarée', (f) => {
  expect(inconnus(fs.readFileSync(path.join(V2, f), 'utf8'))).toEqual([]);
});
test('le contrôle voit bien la faute d\'origine', () => {
  expect(inconnus('function f(a){for(x=a;x<3;x++)g(x);} function g(){}')).toEqual(['x']);
});
