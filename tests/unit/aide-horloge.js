'use strict';
// Un test qui écrit une date en toutes lettres (« le 28 oct. ») fixe le jour où il se joue : l'app ajoute l'année dès qu'elle n'est plus la nôtre.
// Seule la date est figée ; les attentes (`setTimeout`, promesses) restent réelles.
const RESTE_REEL = ['hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback',
  'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'];
function auJour(jour) {
  beforeAll(() => { jest.useFakeTimers({ now: new Date(jour), doNotFake: RESTE_REEL }); });
  afterAll(() => { jest.useRealTimers(); });
}
module.exports = { auJour };
