/** @jest-environment node */
//
// 16/12/2026 — Une page en LECTEUR (un autre onglet écrit sur l'appareil) ne dit PAS « Sauvegarde impossible » : le refus
// `LECTEUR` passe par la carte « Utiliser ici ». Le bandeau rouge reste pour toute autre erreur. Les quatre appels lui passent l'erreur.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

function charger() {
  const f = src.match(/function direSauvegardeImpossible\(erreur\) \{[\s\S]*?\n  \}/)[0];
  const dits = [];
  const ctx = { $: () => ({}), Rendu: { message: (c, t, k) => dits.push([t, k]) }, PHRASE_SAUVEGARDE_IMPOSSIBLE: 'Sauvegarde impossible sur cet appareil. Ne ferme pas l’app.' };
  vm.createContext(ctx);
  vm.runInContext(f, ctx);
  return { dire: (e) => ctx.direSauvegardeImpossible(e), dits };
}

describe('Le bandeau « Sauvegarde impossible »', () => {
  test('refus LECTEUR : rien n’est dit', () => {
    const m = charger();
    const e = new Error('Cette page n’est pas celle qui écrit sur l’appareil'); e.code = 'LECTEUR';
    m.dire(e);
    expect(m.dits).toEqual([]);
  });
  test('une vraie panne (quota, base, lecture ratée, sans erreur) : le bandeau reste', () => {
    const m = charger();
    m.dire(new Error('QuotaExceededError'));
    const nonLue = new Error('x'); nonLue.code = 'SEANCE_NON_LUE'; m.dire(nonLue);
    m.dire();
    expect(m.dits.length).toBe(3);
    expect(m.dits[0][1]).toBe('erreur');
  });
  test('aucun appel ne se fait sans l’erreur, sauf la lecture sans erreur connue', () => {
    const appels = src.match(/direSauvegardeImpossible\([^)]*\)/g).filter((a) => a !== 'direSauvegardeImpossible(erreur)');
    expect(appels).toEqual(['direSauvegardeImpossible(e)', 'direSauvegardeImpossible(e)', 'direSauvegardeImpossible(e)', 'direSauvegardeImpossible(r.erreur)', 'direSauvegardeImpossible(e)']);
  });
});
