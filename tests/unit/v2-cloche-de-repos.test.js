/** @jest-environment node */
// La cloche de fin de repos (235) et son moteur (24/12/2026, F11 et L29) : trois dings, et jamais un moteur cru sur parole.
const fs = require('fs');
const path = require('path');
const C = require('../../v2/js/cloche.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

// Un moteur de son imité. `figee` : l'horloge n'avance plus. `obeit` : une relance le ranime.
function monter({ sourdine = false, ctx = true, etat = 'running', figee = false, obeit = true, neufObeit = true, lenteur = 0 } = {}) {
  const moteurs = [], etatDuMonde = { sourdine };
  function Moteur() {
    const premier = !moteurs.length, a = this;
    let debut = Date.now(), base = 10;
    Object.assign(a, { state: premier ? etat : 'suspended', figee: premier && figee, obeit: premier ? obeit : neufObeit, destination: { id: 'dest' }, oscs: [], gains: [], gestes: [] });
    Object.defineProperty(a, 'currentTime', { get: () => (a.state === 'running' && !a.figee ? base + (Date.now() - debut) / 1000 : base) });
    a.arreter = (etatNeuf) => { base = a.currentTime; a.state = etatNeuf; if (a.onstatechange) a.onstatechange(); };
    a.suspend = () => { a.gestes.push('suspend'); base = a.currentTime; a.state = 'suspended'; return Promise.resolve(); };
    a.resume = () => { a.gestes.push('resume'); if (!a.obeit) return new Promise(() => {}); return lenteur ? new Promise((ok) => setTimeout(ok, lenteur)).then(repartir) : repartir(); };
    const repartir = () => { debut = Date.now(); a.figee = false; a.state = 'running'; return Promise.resolve(); };
    a.close = () => { a.gestes.push('close'); a.state = 'closed'; return Promise.resolve(); };
    a.createOscillator = () => { const o = { frequency: { value: 0 }, starts: [], stops: [], connect(x) { o.vers = x; }, start(t) { o.starts.push(t); }, stop(t) { o.stops.push(t); } }; a.oscs.push(o); return o; };
    a.createGain = () => {
      const g = { debranche: false, gain: { value: 1, rampes: [], setValueAtTime() {}, exponentialRampToValueAtTime(v, t) { g.gain.rampes.push([v, t]); } }, connect(x) { g.vers = x; }, disconnect() { g.debranche = true; } };
      a.gains.push(g); return g;
    };
    moteurs.push(a);
  }
  const racine = { setTimeout: (f, ms) => setTimeout(f, ms) };
  if (ctx) racine.webkitAudioContext = Moteur;
  return { cloche: C.creer({ racine, muet: () => etatDuMonde.sourdine }), moteurs, etatDuMonde };
}
const maitres = (a) => a.gains.filter((g) => g.vers && g.vers.id === 'dest');
const passer = (ms) => jest.advanceTimersByTimeAsync(ms);
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('le son', () => {
  test('trois dings aux bons instants, trois partiels chacun, aucune saturation', () => {
    const { cloche, moteurs } = monter();
    cloche.sonner();
    const a = moteurs[0];
    expect(a.oscs).toHaveLength(9);
    expect([...new Set(a.oscs.map((o) => o.starts[0]))].map((t) => +(t - 10).toFixed(2))).toEqual([0, 0.35, 0.7]);
    for (let d = 0; d < 3; d++) a.oscs.slice(d * 3, d * 3 + 3).forEach((o, i) => expect(o.frequency.value).toBeCloseTo(1320 * [1, 2.76, 5.4][i], 5));
    a.oscs.forEach((o) => { expect(o.type).toBe('sine'); expect(o.stops[0]).toBeGreaterThan(o.starts[0] + 0.6); });
    expect(maitres(a)).toHaveLength(3);
    maitres(a).forEach((g, i) => {
      expect(g.gain.rampes[0][0]).toBeCloseTo(0.9, 5);
      expect(g.gain.rampes[0][1] - (10 + [0, 0.35, 0.7][i])).toBeCloseTo(0.005, 5);
      expect(g.gain.rampes[1][1] - g.gain.rampes[0][1]).toBeCloseTo(0.6, 5);
    });
    const poids = a.oscs.slice(0, 3).map((o) => o.vers.gain.value);
    expect(poids[0]).toBeGreaterThan(poids[1]); expect(poids[1]).toBeGreaterThan(poids[2]);
    expect(poids.reduce((x, y) => x + y, 0)).toBeLessThanOrEqual(1.0000001);
  });
  test('un moteur sain n’est ni mis en pause ni relancé', async () => {
    const { cloche, moteurs } = monter();
    const parti = cloche.sonner();
    await passer(1000);
    expect(await parti).toBe(true);
    cloche.auToucher(); cloche.reveiller(); cloche.auRetour();
    await passer(1000);
    expect(moteurs[0].gestes).toEqual([]);
  });
  test('sans moteur de son : rien ne casse, et on le sait', async () => {
    expect(await monter({ ctx: false }).cloche.sonner()).toBe(false);
  });
});

describe('F11 : l’iPhone après un verrouillage ou un appel', () => {
  test('⚠️ interrompu : la série suivante relance le moteur (avant, seul « en pause » l’était)', async () => {
    const { cloche, moteurs } = monter();
    cloche.reveiller();
    moteurs[0].arreter('interrupted');
    cloche.reveiller();
    await passer(1000);
    expect(moteurs[0].state).toBe('running');
    expect(await Promise.race([cloche.sonner(), passer(1000).then(() => 'rien')])).toBe(true);
  });
  test('⚠️ « en marche » mais l’horloge arrêtée : au retour, pause puis relance, et la cloche part', async () => {
    const { cloche, moteurs } = monter();
    cloche.reveiller();
    moteurs[0].figee = true;
    cloche.auRetour();
    await passer(1000);
    expect(moteurs[0].gestes).toEqual(['suspend', 'resume']);
    cloche.sonner();
    expect(maitres(moteurs[0])).toHaveLength(3);
  });
  test('⚠️ figé sans que la page ait bougé : la cloche le voit elle-même et le relance', async () => {
    const { cloche, moteurs } = monter({ figee: true });
    const parti = cloche.sonner();
    await passer(1500);
    expect(await parti).toBe(true);
    expect(maitres(moteurs[0]).some((g) => g.debranche)).toBe(false);
  });
  test('⚠️ la relance ne suffit pas : le toucher suivant refait un moteur neuf, une seule fois', async () => {
    const { cloche, moteurs } = monter({ obeit: false });
    cloche.reveiller();
    moteurs[0].arreter('interrupted');
    cloche.auRetour();
    await passer(1000);
    expect(moteurs).toHaveLength(1);
    cloche.auToucher(); cloche.auToucher();
    await passer(1000);
    expect(moteurs).toHaveLength(2);
    expect(moteurs[0].state).toBe('closed');
    cloche.auToucher();
    expect(moteurs).toHaveLength(2);
    cloche.sonner();
    expect(maitres(moteurs[1])).toHaveLength(3);
  });
  test('⚠️ rien ne marche : la cloche dit non, et ne sonnera pas en retard au réveil suivant', async () => {
    const { cloche, moteurs } = monter({ figee: true, obeit: false });
    const parti = cloche.sonner();
    await passer(2000);
    expect(await parti).toBe(false);
    expect(maitres(moteurs[0]).every((g) => g.debranche)).toBe(true);
  });
  test('⚠️ CEC-3 : un moteur lent à repartir, mais vivant, sonne tout de suite au retour', async () => {
    const { cloche, moteurs } = monter({ lenteur: 900 });
    cloche.reveiller();
    cloche.auRetour();
    const parti = cloche.sonner();
    expect(maitres(moteurs[0])).toHaveLength(3);
    await passer(2000);
    expect(await parti).toBe(true);
    expect(moteurs[0].gestes).toEqual([]);
    expect(maitres(moteurs[0]).some((g) => g.debranche)).toBe(false);
  });
  test('⚠️ CEC-3 : arrêté puis reparti après le délai, il est gardé, et la cloche suivante sonne', async () => {
    const { cloche, moteurs } = monter({ lenteur: 900 });
    cloche.reveiller();
    moteurs[0].arreter('interrupted');
    cloche.auRetour();
    await passer(2000);
    cloche.auToucher();
    await passer(500);
    expect(moteurs).toHaveLength(1);
    cloche.sonner();
    expect(maitres(moteurs[0])).toHaveLength(3);
  });
  test('une cloche qui sonne pendant le retour n’est pas coupée ; la sourdine ne réveille rien', async () => {
    const { cloche, moteurs, etatDuMonde } = monter();
    cloche.sonner();
    await passer(200);
    cloche.auRetour();
    expect(moteurs[0].gestes).toEqual([]);
    await passer(5000);
    etatDuMonde.sourdine = true;
    cloche.auRetour(); cloche.auToucher(); cloche.reveiller();
    expect(moteurs[0].gestes).toEqual([]);
  });
});

describe('le branchement dans l’app', () => {
  test('au retour au premier plan et à chaque toucher ; un seul moteur de son', () => {
    expect(APP).toMatch(/if \(pageVisible\(\)\) cloche\.auRetour\(\)/);
    expect(APP).toMatch(/addEventListener\('click', cloche\.auToucher, true\)/);
    expect(APP).not.toMatch(/AudioContext/);
  });
  test('la sourdine coupe le son, jamais la vibration, qui suit les trois dings', () => {
    const f = APP.match(/function signalerEcheance\(\) \{[\s\S]*?\n  \}/)[0];
    expect(f).toMatch(/if \(!sourdine\) sonnerCloche\(\);\s+if \(vibrer\(VIBRATION_ECHEANCE\)/);
    expect(APP).toMatch(/VIBRATION_ECHEANCE = \[200, 150, 200, 150, 200\]/);
  });
});
