/** @jest-environment node */
// Le pouls (23/12/2026, deltas pouls-en-direct et montre-retrouvee-seule) : lu en Bluetooth, montré à la fin, gardé sur le téléphone, jamais envoyé.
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
  test('un trou coupe la courbe ; une longue séance se réduit sans perdre ses bouts', () => {
    const t = P.troncons(serie(100, () => 100).concat(serie(100, () => 120, 300)));
    expect(t.length).toBe(2);
    const long = P.troncons(serie(5400, () => 110));
    expect(long.length).toBe(1);
    expect(long[0].length).toBeLessThanOrEqual(240);
    expect(long[0].every((p) => p.bpm === 110)).toBe(true);
    expect(P.troncons([])).toEqual([]);
  });
  test('⚠️ la réduction garde les pics : ce sont eux qu’on regarde', () => {
    const t = P.troncons(serie(5400, (i) => (i === 3000 ? 171 : i === 3100 ? 80 : 110)))[0];
    expect([t.some((p) => p.t === 3000 && p.bpm === 171), t.some((p) => p.t === 3100 && p.bpm === 80)]).toEqual([true, true]);
  });
});

// Une montre de papier, son minuteur à la main.
function bac(o) {
  const opt = o || {}, minuteurs = [], mesures = [], etats = [];
  let ecouteur = null, connexions = 0, enPanne = !!opt.enPanne, listes = 0, retenue = null;
  const appareil = { name: 'Montre A', gatt: {
    connected: false,
    connect: async () => {
      connexions++;
      if (retenue) await retenue.promesse;
      if (enPanne) throw new Error('hors de portée');
      appareil.gatt.connected = true;
      return { getPrimaryService: async () => ({ getCharacteristic: async () => ({
        addEventListener: (n, f) => { ecouteur = f; }, startNotifications: async () => {} }) }) };
    },
    disconnect: () => { const etait = appareil.gatt.connected; appareil.gatt.connected = false; if (etait) appareil.ongattserverdisconnected(); }
  } };
  const m = P.creer({
    bluetooth: opt.sans ? undefined : { requestDevice: async () => { listes++; if (opt.refus) { const e = new Error('x'); e.name = opt.refus; throw e; } return appareil; } },
    minuteur: (f, ms) => { minuteurs.push({ f, ms }); return minuteurs.length - 1; }, arreter: (id) => { minuteurs[id] = null; },
    maintenant: () => 1000000, surMesures: (l) => mesures.push(...l.map((x) => x.bpm)), surEtat: () => etats.push(m.etat())
  });
  return { m, mesures, appareil, etats, connexions: () => connexions, listes: () => listes, panne: (v) => { enPanne = v; },
    attentes: () => minuteurs.filter(Boolean).map((x) => x.ms),
    sonner: async (ms) => { const i = minuteurs.findIndex((x) => x && x.ms === ms); const f = minuteurs[i].f; minuteurs[i] = null; f(); await vider(); },
    retenir: () => { retenue = {}; retenue.promesse = new Promise((ok) => { retenue.lacher = () => { retenue = null; ok(); }; }); return retenue; },
    battre: (b) => ecouteur({ target: { value: trame(0, b) } }) };
}

describe('la montre tenue par le navigateur', () => {
  test('sans Web Bluetooth (iPhone), rien n’est possible', () => { expect(bac({ sans: true }).m.possible()).toBe(false); });
  test('connectée : chaque battement est rendu', async () => {
    const b = bac();
    expect(await b.m.connecter('s1')).toBe('');
    b.battre(132);
    expect([b.m.etat(), b.m.nom(), b.m.seance(), b.mesures]).toEqual(['direct', 'Montre A', 's1', [132]]);
  });
  test('liste refermée, Bluetooth ou montre muets : une phrase qui dit quoi faire', async () => {
    expect(await bac({ refus: 'NotFoundError' }).m.connecter('s')).toMatch(/Coupe puis relance la diffusion/);
    expect(await bac({ refus: 'NetworkError' }).m.connecter('s')).toMatch(/Bluetooth/);
    const b = bac({ enPanne: true });
    expect(await b.m.connecter('s')).toMatch(/Coupe puis relance la diffusion/);
    expect([b.m.etat(), b.m.connue()]).toEqual(['eteint', false]);
  });
  test('⚠️ une coupure se rattrape seule, de plus en plus espacée ; « Déconnecter » ne se rattrape pas', async () => {
    const b = bac();
    await b.m.connecter('s');
    b.panne(true);
    b.appareil.ongattserverdisconnected();
    expect(b.m.etat()).toBe('coupe');
    await b.sonner(P.ATTENTES_MS[0]); await b.sonner(P.ATTENTES_MS[1]);
    b.panne(false);
    await b.sonner(P.ATTENTES_MS[2]);
    expect(b.m.etat()).toBe('direct');
    b.m.oublier(); await vider();
    expect([b.m.etat(), b.attentes(), b.appareil.gatt.connected, b.m.connue()]).toEqual(['eteint', [], false, false]);
  });
  test('⚠️ reliée mais muette (diffusion coupée) : la liaison est dite perdue, et reprise', async () => {
    const b = bac();
    await b.m.connecter('s');
    await b.sonner(P.SILENCE_MS);
    expect([b.m.etat(), b.appareil.gatt.connected, b.attentes()]).toEqual(['coupe', false, [P.ATTENTES_MS[0]]]);
    await b.sonner(P.ATTENTES_MS[0]);
    expect(b.m.etat()).toBe('direct');
  });
  test('⚠️ arrêtée pendant la connexion : la liaison qui aboutit après est coupée, la montre reste libre', async () => {
    const b = bac(), r = b.retenir();
    const c = b.m.connecter('s'); await vider();
    b.m.arreter();
    r.lacher(); await c; await vider();
    expect([b.m.etat(), b.appareil.gatt.connected]).toEqual(['eteint', false]);
  });
  test('à la séance suivante, la même montre revient sans liste ; absente, on la cherche', async () => {
    const b = bac();
    await b.m.connecter('s1'); await b.m.finir();
    await b.m.reprendre('s2');
    expect([b.m.etat(), b.m.seance(), b.listes()]).toEqual(['direct', 's2', 1]);
    await b.m.finir(); b.panne(true);
    await b.m.reprendre('s3');
    expect([b.m.etat(), b.attentes()]).toEqual(['coupe', [P.ATTENTES_MS[0]]]);
  });
});

describe('⚠️ le pouls ne quitte pas le téléphone', () => {
  test('le module ne connaît ni réseau ni base ; les modules qui envoient ne le connaissent pas', () => {
    ['pouls', 'pouls-fin', 'montre-native'].forEach((f) => expect(lire('v2/js/' + f + '.js').replace(/\/\/.*$/gm, '')).not.toMatch(/fetch\(|supabase|XMLHttpRequest|sendBeacon|THAttente|THDonnees/i));
    ['donnees', 'attente', 'sync', 'export', 'assistant', 'parler', 'plan', 'moteur'].forEach((f) => {
      expect(lire('v2/js/' + f + '.js')).not.toMatch(/THPouls|THMontreNative|trainhub-pouls/);
    });
  });
  test('la page de confidentialité le dit', () => { expect(lire('v2/confidentialite.html')).toMatch(/gardé sur ce téléphone seulement/); });
});
