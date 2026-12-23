/** @jest-environment node */
//
// 16/12/2026 — Une page en LECTEUR (un autre onglet écrit sur l'appareil) ne dit PAS « Sauvegarde impossible » : le refus
// `LECTEUR` passe par la carte « Utiliser ici ». Le bandeau rouge reste pour toute autre erreur. Les quatre appels lui passent l'erreur.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const extraire = (nom) => src.match(new RegExp('function ' + nom + '\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}'))[0];
function charger(ecran) {
  const f = extraire('direSauvegardeImpossible');
  const dits = [], main = [];
  const ctx = { ecranCourant: ecran || 'liste', demanderLaMain: () => { main.push(1); return true; }, $: () => ({}), Rendu: { message: (c, t, k) => dits.push([t, k]) }, PHRASE_SAUVEGARDE_IMPOSSIBLE: 'Sauvegarde impossible sur cet appareil. Ne ferme pas l’app.' };
  vm.createContext(ctx);
  vm.runInContext(f, ctx);
  return { dire: (e) => ctx.direSauvegardeImpossible(e), dits, main };
}

describe('Le bandeau « Sauvegarde impossible »', () => {
  test('refus LECTEUR : rien n’est dit', () => {
    const m = charger();
    const e = new Error('Cette page n’est pas celle qui écrit sur l’appareil'); e.code = 'LECTEUR';
    m.dire(e);
    expect(m.dits).toEqual([]);
    expect(m.main).toEqual([]);   // la carte de l'accueil se voit : elle vibre
  });
  test('⚠️ refus LECTEUR hors de l’accueil : la carte ne s’y voit pas, la feuille « Utiliser ici » le dit', () => {
    const m = charger('seance');
    const e = new Error('x'); e.code = 'LECTEUR';
    m.dire(e);
    expect([m.dits.length, m.main.length]).toEqual([0, 1]);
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

describe('23/12/2026 — une séance ne se commence ni ne se modifie dans une fenêtre qui ne garde rien', () => {
  const monter = (peut, plus) => {
    const j = { feuille: null, voiles: 0, prises: 0, lectures: 0, departs: 0 };
    const ctx = Object.assign({ Promise, departEnCours: null, voileOuvert: null, seanceEnCoursBloque: () => false,
      Cache: { peutEnvoyer: () => ctx.peut }, peut, $: () => ({}), fermerVoile: () => {}, utiliserIci: () => { j.prises++; },
      ouvrirVoile: () => { j.voiles++; }, Rendu: { rendreFeuilleConfirmer: (c, v) => { j.feuille = v; } },
      demanderPuisCommencer: async (f) => { j.lectures++; await null; if (ctx.pendant) ctx.pendant(); return f(); },
      creer: () => { j.departs++; } }, plus);
    vm.createContext(ctx);
    vm.runInContext(['demanderLaMain', 'unSeulDepart', 'avantDeCommencer'].map(extraire).join('\n'), ctx);
    return { ctx, j };
  };
  test('⚠️ « Démarrer » en lecture : aucune séance, la feuille propose « Utiliser ici », qui prend la main', async () => {
    const { ctx, j } = monter(false);
    await ctx.avantDeCommencer(ctx.creer);
    expect([j.departs, j.lectures, j.voiles]).toEqual([0, 0, 1]);
    expect([j.feuille.titre, j.feuille.libelle]).toEqual(['Ouvert dans une autre fenêtre', 'Utiliser ici']);
    j.feuille.surConfirmer();
    expect(j.prises).toBe(1);
  });
  test('la main perdue pendant la lecture du serveur : aucune séance non plus', async () => {
    const { ctx, j } = monter(true, { pendant: () => { ctx.peut = false; } });
    await ctx.avantDeCommencer(ctx.creer);
    expect([j.departs, j.voiles]).toEqual([0, 1]);
  });
  test('la fenêtre qui écrit démarre comme avant ; « Modifier » passe par la même garde', async () => {
    const { ctx, j } = monter(true);
    await ctx.avantDeCommencer(ctx.creer);
    expect([j.departs, j.voiles]).toEqual([1, 0]);
    expect(extraire('modifierSeance')).toMatch(/^[^\n]*\n\s*if \(demanderLaMain\(\)\) return;/);
  });
});
