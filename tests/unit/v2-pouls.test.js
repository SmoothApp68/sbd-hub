/** @jest-environment node */
// Le pouls en direct (23/12/2026, delta 2026-12-23-pouls-en-direct.md) : lu en Bluetooth, montré, gardé sur le téléphone, jamais envoyé.
const fs = require('fs');
const path = require('path');
const P = require('../../v2/js/pouls.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const trame = (...o) => new DataView(Uint8Array.from(o).buffer);
const serie = (n, f, t0) => Array.from({ length: n }, (_, i) => ({ t: (t0 || 0) + i, bpm: f(i) }));
const vider = async () => { for (let i = 0; i < 20; i++) await null; };

describe('la trame de la montre', () => {
  test('8 bits, 16 bits, contact perdu, trame vide, zéro', () => {
    expect(P.lireMesure(trame(0x00, 132))).toBe(132);
    expect(P.lireMesure(trame(0x06, 132))).toBe(132);
    expect(P.lireMesure(trame(0x01, 0x04, 0x01))).toBe(260);
    expect(P.lireMesure(trame(0x04, 132))).toBe(null);
    expect(P.lireMesure(trame(0x01, 132))).toBe(null);
    expect(P.lireMesure(trame(0x00, 0))).toBe(null);
    expect(P.lireMesure(trame(0x00))).toBe(null);
    expect(P.lireMesure(null)).toBe(null);
  });
});

describe('les faits d’une séance', () => {
  test('une mesure par seconde au plus, jamais avant le début', () => {
    const pts = [];
    expect(P.ajouterMesure(pts, 1000, 500, 90)).toBe(false);
    expect(P.ajouterMesure(pts, 1000, 3100, 90)).toBe(true);
    expect(P.ajouterMesure(pts, 1000, 3900, 91)).toBe(false);
    expect(pts).toEqual([{ t: 2, bpm: 90 }]);
  });
  test('moyenne, plus haut, plus bas ; rien sous une minute de mesures', () => {
    expect(P.resume(serie(P.MESURES_MIN - 1, () => 100))).toBe(null);
    expect(P.resume(serie(100, (i) => (i < 50 ? 96 : 141)))).toEqual({ moyenne: 119, haut: 141, bas: 96 });
  });
  test('le pouls au début du repos : la mesure la plus proche, sinon rien', () => {
    const pts = serie(100, (i) => 100 + i);
    expect(P.auMoment(pts, 40.4)).toBe(140);
    expect(P.auMoment(pts, 105)).toBe(199);
    expect(P.auMoment(pts, 200)).toBe(null);
    expect(P.auMoment([], 3)).toBe(null);
  });
  test('un trou coupe la courbe ; une longue séance se réduit sans perdre ses bouts', () => {
    const t = P.troncons(serie(100, () => 100).concat(serie(100, () => 120, 300)));
    expect(t.length).toBe(2);
    const long = P.troncons(serie(5400, () => 110));
    expect(long.length).toBe(1);
    expect(long[0].length).toBeLessThanOrEqual(240);
    expect(long[0].every((p) => p.bpm === 110)).toBe(true);
    expect(P.troncons([])).toEqual([]);
  });
  test('les changements d’exercice : l’entrée de chacun, un superset ne hachure pas la courbe', () => {
    const s = (slug, sec) => ({ exercise_slug: slug, validee_a: new Date(sec * 1000).toISOString() });
    expect(P.changements([s('b', 200), s('a', 100), s('a', 300), s('b', 400), { exercise_slug: 'c', validee_a: null }], 0))
      .toEqual([{ t: 100, slug: 'a' }, { t: 200, slug: 'b' }]);
  });
});

// Une montre de papier, son minuteur à la main.
function bac(o) {
  const opt = o || {}, minuteurs = [], mesures = [];
  let quand = 1000000, ecouteur = null, connexions = 0, enPanne = !!opt.enPanne;
  const appareil = { name: 'Montre A', gatt: {
    connected: false,
    connect: async () => {
      connexions++;
      if (enPanne) throw new Error('hors de portée');
      appareil.gatt.connected = true;
      return { getPrimaryService: async () => ({ getCharacteristic: async () => ({
        addEventListener: (n, f) => { ecouteur = f; }, startNotifications: async () => {} }) }) };
    },
    disconnect: () => { appareil.gatt.connected = false; appareil.ongattserverdisconnected(); }
  } };
  const m = P.creer({
    bluetooth: opt.sans ? undefined : { requestDevice: async () => { if (opt.refus) { const e = new Error('x'); e.name = opt.refus; throw e; } return appareil; } },
    minuteur: (f, ms) => { minuteurs.push({ f, ms }); return minuteurs.length; }, arreter: (id) => { minuteurs[id - 1].f = () => {}; },
    maintenant: () => quand, surMesure: (b) => mesures.push(b), surEtat: () => {}
  });
  return { m, minuteurs, mesures, appareil, connexions: () => connexions, panne: (v) => { enPanne = v; },
    battre: (b) => ecouteur({ target: { value: trame(0, b) } }), avancer: (ms) => { quand += ms; } };
}

describe('la connexion', () => {
  test('sans Web Bluetooth (iPhone), rien n’est possible', () => { expect(bac({ sans: true }).m.possible()).toBe(false); });
  test('connectée : le pouls s’affiche, puis s’efface quand il a vieilli', async () => {
    const b = bac();
    expect(await b.m.connecter()).toBe('');
    expect([b.m.etat(), b.m.nom(), b.m.bpm()]).toEqual(['direct', 'Montre A', null]);
    b.battre(132);
    expect(b.m.bpm()).toBe(132);
    b.avancer(P.FRAICHEUR_MS + 1);
    expect(b.m.bpm()).toBe(null);
    expect(b.mesures).toEqual([132]);
  });
  test('liste refermée : aucun reproche ; Bluetooth ou montre muets : une phrase', async () => {
    expect(await bac({ refus: 'NotFoundError' }).m.connecter()).toBe('');
    expect(await bac({ refus: 'NetworkError' }).m.connecter()).toMatch(/Bluetooth/);
    const b = bac({ enPanne: true });
    expect(await b.m.connecter()).toMatch(/diffuse sa fréquence cardiaque/);
    expect(b.m.etat()).toBe('eteint');
  });
  test('⚠️ une coupure se rattrape seule, de plus en plus espacée ; « Déconnecter » ne se rattrape pas', async () => {
    const b = bac();
    await b.m.connecter();
    b.panne(true);
    b.appareil.ongattserverdisconnected();
    expect(b.m.etat()).toBe('coupe');
    b.minuteurs[0].f(); await vider();
    b.minuteurs[1].f(); await vider();
    expect(b.minuteurs.map((x) => x.ms)).toEqual(P.ATTENTES_MS.slice(0, 3));
    b.panne(false);
    b.minuteurs[2].f(); await vider();
    expect(b.m.etat()).toBe('direct');
    const n = b.minuteurs.length;
    b.m.arreter(); await vider();
    expect([b.m.etat(), b.minuteurs.length, b.appareil.gatt.connected]).toEqual(['eteint', n, false]);
  });
});

describe('⚠️ le pouls ne quitte pas le téléphone', () => {
  test('le module ne connaît ni réseau ni base ; les modules qui envoient ne le connaissent pas', () => {
    expect(lire('v2/js/pouls.js').replace(/\/\/.*$/gm, '')).not.toMatch(/fetch\(|supabase|XMLHttpRequest|sendBeacon|THAttente|THDonnees/i);
    ['donnees', 'attente', 'sync', 'export', 'assistant', 'parler', 'plan', 'moteur'].forEach((f) => {
      expect(lire('v2/js/' + f + '.js')).not.toMatch(/THPouls|trainhub-pouls/);
    });
  });
  test('la page de confidentialité le dit', () => { expect(lire('v2/confidentialite.html')).toMatch(/gardé sur ce téléphone seulement/); });
});
