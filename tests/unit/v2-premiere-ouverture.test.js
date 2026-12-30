/** @jest-environment jsdom */
//
// 29/12/2026 — LA PREMIÈRE OUVERTURE (specs/deltas/2026-12-29-premiere-ouverture.md) : quelque chose à lire avant que l'app soit chargée, et la barre d'onglets
// jamais avant un écran prêt. Le passage de relais, image par image : tests/banc/arrivee-ecran.js, scénarios F.
const fs = require('fs');
const path = require('path');
const V2 = path.join(__dirname, '../../v2');
const lire = (f) => fs.readFileSync(path.join(V2, f), 'utf8');
const html = lire('index.html');
const corps = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');

let O, recus;
function ouvrir(chemin, stock) {
  jest.resetModules();
  localStorage.clear();
  Object.keys(stock || {}).forEach((k) => localStorage.setItem(k, stock[k]));
  history.replaceState(null, '', chemin);
  document.body.innerHTML = corps;
  ['config', 'client', 'auth', 'routeur', 'arrivee'].forEach((m) => require(path.join(V2, 'js', m + '.js')));
  window.THSecours = { montrer: jest.fn(), retirer: jest.fn() };
  O = require(path.join(V2, 'js/ouverture.js'));
}
const cache = (id) => document.getElementById(id).hidden;
const SESSION = { 'th-v2-auth': JSON.stringify({ user: { id: 'u1' } }) };

beforeEach(() => {
  recus = [];
  jest.useFakeTimers();
  performance.getEntriesByType = () => recus;
  Object.defineProperty(performance, 'timeOrigin', { configurable: true, get: () => Date.now() });
  const s = document.createElement('script'); s.type = 'texte'; s.src = 'https://x.test/js/app.js'; document.head.innerHTML = ''; document.head.appendChild(s);
});
afterEach(() => { O.finir(); jest.useRealTimers(); });

describe('ce qui se voit avant l’app', () => {
  test('un visiteur : la vraie page d’arrivée, tout de suite, sans écran d’attente', () => {
    ouvrir('/');
    expect([cache('vue-connexion'), cache('arrivee'), cache('entree'), cache('ouverture'), cache('onglets')]).toEqual([false, false, true, true, true]);
    expect(document.querySelector('.arr-titre').textContent).toBe(THArrivee.PROMESSE);
    jest.advanceTimersByTime(20000);
    expect(cache('ouverture')).toBe(true);
  });
  test('tous les autres : l’attente, jamais la page d’arrivée ; et rien avant 0,6 seconde', () => {
    [['/', SESSION], ['/profil', {}], ['/i/' + 'a'.repeat(32), {}], ['/', { [O ? O.CLE_INVITATION : 'th-v2-invitation-en-attente']: 'a'.repeat(32) }], ['/', { 'th-v2-code-attente': '{}' }]].forEach(([chemin, stock]) => {
      ouvrir(chemin, stock);
      expect([chemin, cache('ouverture'), cache('arrivee'), cache('onglets')]).toEqual([chemin, true, true, true]);
      jest.advanceTimersByTime(1000);
      expect([chemin, cache('ouverture'), document.getElementById('ouverture-titre').textContent]).toEqual([chemin, false, 'L’app se charge.']);
      O.finir();
      expect(cache('ouverture')).toBe(true);
    });
  });
  test('« ça avance » ne se dit que si ça avance ; plus rien pendant 30 secondes : « Réessayer », et l’app arrivée après reprend l’écran', () => {
    ouvrir('/', SESSION);
    const phrase = () => document.getElementById('ouverture-phrase').textContent;
    jest.advanceTimersByTime(11000);
    expect(phrase()).toBe('Ça prend du temps, mais ça avance.');
    jest.advanceTimersByTime(25000);
    expect(THSecours.montrer).toHaveBeenCalledTimes(1);
    O.finir();
    expect(THSecours.retirer).toHaveBeenCalledTimes(1);
  });
  test('le téléphone verrouillé pendant le chargement : la veille ne compte pas comme de l’attente, 30 vraies secondes après, si', () => {
    ouvrir('/', SESSION);
    jest.advanceTimersByTime(3000);
    jest.setSystemTime(Date.now() + 60000);
    jest.advanceTimersByTime(1000);
    expect(THSecours.montrer).not.toHaveBeenCalled();
    expect(document.getElementById('ouverture-phrase').textContent).toBe('La première fois seulement.');   // 4 secondes d'attente, pas 64
    jest.advanceTimersByTime(30000);
    expect(THSecours.montrer).toHaveBeenCalledTimes(1);
  });
  test('la même veille, un bouton touché : ni « Réessayer », ni la barre avant ses 3 secondes', () => {
    ouvrir('/');
    document.querySelector('.arr-connexion').click();
    jest.advanceTimersByTime(1000);
    jest.setSystemTime(Date.now() + 60000);
    jest.advanceTimersByTime(1000);
    expect([THSecours.montrer.mock.calls.length, document.querySelector('.ouv-barre')]).toEqual([0, null]);
    jest.advanceTimersByTime(1500);
    expect(document.querySelector('.ouv-barre')).not.toBeNull();
  });
  test('tout est reçu : on ne dit jamais « Réessayer » à la place de l’app', () => {
    ouvrir('/', SESSION);
    recus = [{ name: 'https://x.test/js/app.js' }];
    jest.advanceTimersByTime(60000);
    expect(THSecours.montrer).not.toHaveBeenCalled();
  });
});

describe('un bouton touché trop tôt', () => {
  test('il répond, le dernier touché gagne, la barre vient après 3 secondes, et l’app fait ce qui était promis', () => {
    ouvrir('/');
    const connexion = document.querySelector('.arr-connexion'), liste = document.querySelector('.arr-liste-seule'), bas = document.querySelector('.arr-sous').textContent;
    connexion.click(); liste.click();
    expect([connexion.textContent, liste.textContent]).toEqual(['Se connecter', 'Un instant…']);
    expect(document.querySelector('.ouv-barre')).toBeNull();
    jest.advanceTimersByTime(3300);
    expect(document.querySelector('.ouv-barre')).not.toBeNull();
    expect(document.querySelector('.arr-sous').textContent).toMatch(/la suite s’ouvre toute seule/);
    O.finir();
    expect([liste.textContent, document.querySelector('.arr-sous').textContent, document.querySelector('.ouv-barre')]).toEqual(['Rejoindre la liste', bas, null]);
    const g = { surListe: jest.fn(), surConnexion: jest.fn() };
    THArrivee.rendre(document.getElementById('arrivee'), THArrivee.vue(false, null), g);
    expect(document.querySelector('.arr-liste-seule')).toBe(liste);   // la même page, pas une copie
    O.rejouer(); O.rejouer();
    expect([g.surListe.mock.calls.length, g.surConnexion.mock.calls.length]).toEqual([1, 0]);
  });
});

test('une autre vue, ou la page remplacée par la liste d’attente, se redessine', () => {
  ouvrir('/');
  const a = document.getElementById('arrivee'), h1 = () => document.querySelector('.arr-titre');
  const un = h1();
  THArrivee.rendre(a, THArrivee.vue(false, { etat: 'valide', pseudo: 'camille' }), {});
  expect(h1()).not.toBe(un); expect(h1().textContent).toMatch(/^camille/);
  a.innerHTML = '<p>liste</p>';
  THArrivee.rendre(a, THArrivee.vue(false, { etat: 'valide', pseudo: 'camille' }), {});
  expect(h1()).not.toBeNull(); expect(a.querySelector('p')).toBeNull();
});

test('⚠️ l’image de la page d’arrivée est déjà en priorité haute quand elle se demande', () => {
  const img = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), vues = [];
  Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, get: img.get, set(v) { vues.push([v, this.fetchPriority]); img.set.call(this, v); } });
  try { ouvrir('/'); } finally { Object.defineProperty(HTMLImageElement.prototype, 'src', img); }
  expect(vues).toEqual([['/arrivee/film.webp', 'high']]);
});

test('la page : la barre d’onglets naît cachée, `ouverture.js` et ses cinq sources juste après l’écran de secours, tout dans la coquille', () => {
  expect(html).toMatch(/<nav class="onglets" id="onglets"[^>]* hidden>/);
  const ordre = html.match(/<script defer src="\/js\/[a-z0-9-]+\.js"/g).slice(0, 7).map((x) => x.match(/js\/(.+)\.js/)[1]);
  expect(ordre).toEqual(['secours', 'config', 'client', 'auth', 'routeur', 'arrivee', 'ouverture']);
  expect(lire('service-worker.js')).toContain("'./js/ouverture.js'");
  expect(lire('js/app.js')).toContain("var CLE_INVITATION_EN_ATTENTE = '" + O.CLE_INVITATION + "';");
});

test('la barre suit le poids : les gros scripts comptent pour ce qu’ils pèsent', () => {
  const app = 'https://x.test/js/app.js', petit = 'https://x.test/js/config.js?v=1';
  expect(O.part([app, petit], {})).toBe(0);
  expect(O.part([app, petit], { [petit]: true })).toBeLessThan(0.05);
  expect(O.part([app, petit], { [petit]: true, [app]: true })).toBe(1);
  const tailles = fs.readdirSync(path.join(V2, 'js')).map((f) => [f, fs.statSync(path.join(V2, 'js', f)).size]).sort((a, b) => b[1] - a[1]);
  expect(tailles.slice(0, 4).map((x) => x[0]).sort()).toEqual(Object.keys(O.POIDS).sort());
});
