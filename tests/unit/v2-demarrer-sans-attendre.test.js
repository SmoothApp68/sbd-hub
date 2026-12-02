// Q64 / ECR-13 (02/12/2026) — « DÉMARRER » N'ATTEND PLUS LE RÉSEAU quand la dernière lecture des séances ouvertes
// (celle du lancement) date de moins de 10 minutes et n'a trouvé aucune autre séance. ECRAN-SAISIE §7 duovicies.1 ter, delta Q64.
//
// Le chemin réel : `resoudreSeanceEnCoursDistante` (lancement) note la lecture, `avantDeCommencer` (« Démarrer ») la lit.
// Le réseau lent est un `seancesEnCours` qui ne répond jamais : sur main, « Démarrer » attend alors DELAI_AVANT_COMMENCER.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
function extraire(nom) {
  const re = new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm');
  const m = APP.match(re);
  return m ? m[0] : '';
}
const constante = (nom) => (APP.match(new RegExp('^  var ' + nom + '[^\\n]*', 'm')) || [''])[0];

const MIN = 60 * 1000;

function contexte(options) {
  const o = Object.assign({ enLigne: true, lancement: [], apres: 'jamais' }, options);
  const ctx = {
    horloge: 1000000,
    appels: 0, commence: 0, feuilles: 0,
    sessionActive: { user: 'u' }, generation: 1, seance: null,
    racine: { navigator: { onLine: o.enLigne } },
    console: { warn: () => {} },
    texteErreur: String,
    setTimeout, clearTimeout,
    Date: { now: () => ctx.horloge },
    generationValide: (g) => g === ctx.generation,
    lireActivite: async (lignes) => lignes.map((l) => ({ ligne: l, series: [], activite: l.debut, vivante: !!l.vivante })),
    Seance: { feuilleAutreAppareil: () => ({ titre: 't', aide: 'a', libelle: 'l', libelleAnnuler: 'x' }) },
    Rendu: { rendreFeuilleConfirmer: () => { ctx.feuilles++; } },
    $: () => ({}), ouvrirVoile: () => {}, fermerVoile: () => {}, rendreSaisie: () => {},
    reprendreDistante: async () => {}, refermerSeancesSauf: async () => {},
    Donnees: {
      // Le lancement lit ce que `lancement` dit ; ensuite le réseau ne répond jamais (réseau lent).
      seancesEnCours: () => {
        ctx.appels++;
        if (ctx.appels === 1) return Promise.resolve(o.lancement);
        if (o.apres === 'jamais') return new Promise(() => {});
        return Promise.resolve([]);
      },
      refermerSeance: async () => {}
    }
  };
  vm.createContext(ctx);
  [constante('DELAI_AVANT_COMMENCER'), constante('FRAICHEUR_VERIF_DISTANTE_MS'), constante('verifDistante')]
    .forEach((c) => { if (c) vm.runInContext(c.replace(/^  var /, 'var '), ctx); });
  ['noterVerifDistante', 'verifDistanteFraiche', 'resoudreSeanceEnCoursDistante', 'avantDeCommencer']
    .forEach((n) => { const f = extraire(n); if (f) vm.runInContext(f, ctx); });
  vm.runInContext('var verifDistante = (typeof verifDistante === "undefined") ? null : verifDistante;', ctx);
  ctx.demarrer = async () => {
    const t0 = process.hrtime.bigint();
    await vm.runInContext('avantDeCommencer(function () { commence++; })', ctx);
    return Number(process.hrtime.bigint() - t0) / 1e6;
  };
  return ctx;
}

describe('Q64 — « Démarrer » après une vérification récente', () => {
  test('⚠️ DISCRIMINANT — lecture du lancement vide, il y a 4 min : aucune attente, aucune seconde lecture', async () => {
    const c = contexte();
    await vm.runInContext('resoudreSeanceEnCoursDistante()', c);
    expect(c.appels).toBe(1);
    c.horloge += 4 * MIN;
    const ms = await c.demarrer();
    expect(c.commence).toBe(1);
    expect(c.appels).toBe(1);        // rien n'est relu
    expect(ms).toBeLessThan(300);    // sur main : ~1 500 ms
    expect(c.feuilles).toBe(0);
  });

  test('juste sous la limite (9 min 59 s) : sans attente ; à 10 min pile : attente comme avant', async () => {
    const c = contexte();
    await vm.runInContext('resoudreSeanceEnCoursDistante()', c);
    c.horloge += 10 * MIN - 1000;
    expect(await c.demarrer()).toBeLessThan(300);
    const d = contexte();
    await vm.runInContext('resoudreSeanceEnCoursDistante()', d);
    d.horloge += 10 * MIN;
    const ms = await d.demarrer();
    expect(d.appels).toBe(2);
    expect(ms).toBeGreaterThanOrEqual(1400);
  });
});

describe('Q64 — témoins : ce qui attend comme avant', () => {
  test('TÉMOIN — vérification vieille de 11 min, réseau qui ne répond pas : 1,5 s puis on commence', async () => {
    const c = contexte();
    await vm.runInContext('resoudreSeanceEnCoursDistante()', c);
    c.horloge += 11 * MIN;
    const ms = await c.demarrer();
    expect(c.appels).toBe(2);
    expect(ms).toBeGreaterThanOrEqual(1400);
    expect(c.commence).toBe(1);
  });

  test('TÉMOIN — aucune vérification faite (lancement pas fini ou en échec) : on attend, et une séance vivante ailleurs pose la question', async () => {
    const c = contexte({ apres: 'rapide' });
    // Pas de lancement : la première lecture est celle de « Démarrer » (elle voit une séance vivante).
    c.Donnees.seancesEnCours = () => { c.appels++; return Promise.resolve([{ id: 'ailleurs', debut: 'x', vivante: true }]); };
    await vm.runInContext('avantDeCommencer(function () { commence++; })', c);
    expect(c.appels).toBe(1);
    expect(c.feuilles).toBe(1);
    expect(c.commence).toBe(0);
  });

  test('TÉMOIN — le lancement a trouvé une séance ouverte ailleurs : la vérification ne compte pas, « Démarrer » relit et demande', async () => {
    const c = contexte({ lancement: [{ id: 'ailleurs', debut: 'x', vivante: true }] });
    c.Donnees.refermerSeance = async () => {};
    await vm.runInContext('resoudreSeanceEnCoursDistante()', c);
    c.feuilles = 0;
    c.Donnees.seancesEnCours = () => { c.appels++; return Promise.resolve([{ id: 'ailleurs', debut: 'x', vivante: true }]); };
    await vm.runInContext('avantDeCommencer(function () { commence++; })', c);
    expect(c.appels).toBe(2);
    expect(c.feuilles).toBe(1);
    expect(c.commence).toBe(0);
  });

  test('TÉMOIN — compte changé depuis la lecture (génération) : la vérification ne vaut plus', async () => {
    const c = contexte();
    await vm.runInContext('resoudreSeanceEnCoursDistante()', c);
    c.generation++;
    const ms = await c.demarrer();
    expect(c.appels).toBe(2);
    expect(ms).toBeGreaterThanOrEqual(1400);
  });

  test('TÉMOIN — hors ligne : on commence tout de suite, sans lire, comme avant', async () => {
    const c = contexte({ enLigne: false });
    const ms = await c.demarrer();
    expect(c.appels).toBe(0);
    expect(c.commence).toBe(1);
    expect(ms).toBeLessThan(300);
  });

  test('une lecture de « Démarrer » qui ne trouve rien rafraîchit la vérification (le « Démarrer » suivant ne relit pas)', async () => {
    const c = contexte({ apres: 'rapide' });
    c.appels = 1; // pas de lancement : le premier « Démarrer » lit
    await c.demarrer();
    expect(c.appels).toBe(2);
    await c.demarrer();
    expect(c.appels).toBe(2);
    expect(c.commence).toBe(2);
  });

  test('la mémoire du compte oublie la vérification', () => {
    expect(extraire('oublierLaMemoireDuCompte')).toMatch(/verifDistante = null/);
  });
});
