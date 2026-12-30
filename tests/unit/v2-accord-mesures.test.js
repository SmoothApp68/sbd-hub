/** @jest-environment node */
//
// 30/12/2026 — L'ACCORD POUR LES MESURES DU CORPS (specs/deltas/2026-12-30-accord-pour-les-mesures.md) : jamais une mesure notée sans lui, « Pas maintenant » met de côté sans
// effacer, le retrait efface partout et ne se dit fait que quand la base l'a fait. Les fonctions d'`app.js` sont les VRAIES, dans un bac à sable ; données inventées.
const fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('../../v2/js/corps.js');
const Attente = require('../../v2/js/attente.js');
const Poids = require('../../v2/js/poids.js');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => { const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b(?:[^\\n]*\\}$|[\\s\\S]*?^  \\})', 'm')); if (!m) throw new Error('introuvable : ' + nom); return m[0]; };

const ACCORD1 = '2027-01-05T08:00:00.000Z', RETRAIT = '2027-02-01T08:00:00.000Z', ACCORD2 = '2027-02-10T08:00:00.000Z';
const P = (accord, question, retrait) => ({ mesures_accord_a: accord || null, mesures_question_a: question || null, mesures_retrait_a: retrait || null });
const pesee = (date, kg, posee) => ({ table: Attente.PESEES, op: Attente.UPSERT, id: 'pesee-' + date, cle: 'p' + date, posee_a: posee, donnees: { date, poids_kg: kg } });
const SERIE = { table: Attente.SETS, op: Attente.UPSERT, id: 's1', cle: 's1', posee_a: '2027-01-20T08:00:00.000Z', donnees: { id: 's1' } };

describe('la règle', () => {
  test('trois états ; seul « Pas maintenant » coupe la lecture (un compte d’avant garde ses mesures tant qu’on ne lui a pas demandé)', () => {
    expect([null, {}, P(ACCORD1), P(null, ACCORD1), P(ACCORD1, ACCORD1)].map(C.etatAccord)).toEqual(['a_demander', 'a_demander', 'donne', 'cote', 'donne']);
    expect([null, {}, P(ACCORD1), P(null, ACCORD1)].map(C.mesuresLisibles)).toEqual([true, true, true, false]);
  });
  test('⚠️ DISCRIMINANT — accepté sans réseau sur un téléphone, retiré ENSUITE sur l’autre : l’ancien accord qui arrive en retard ne rallume rien', () => {
    expect(C.accordDonne(P(ACCORD1, null, RETRAIT))).toBe(false);
    expect(C.accordDonne(P(ACCORD2, null, RETRAIT))).toBe(true);
  });
  test('un accord redonné passe toujours après le retrait, même si l’horloge du téléphone retarde', () => {
    const d = C.instantDeLAccord(P(null, null, RETRAIT), new Date('2027-02-01T07:58:00.000Z'));
    expect(C.accordDonne(P(d, null, RETRAIT))).toBe(true);
    expect(C.instantDeLAccord(P(), new Date(ACCORD1))).toBe(ACCORD1);
  });
});

function bac(o) {
  const b = Object.assign({ avant: P(ACCORD1), file: [], cache: [], cacheM: [], base: { pesees: [], mensurations: [] }, rpc: 'ok' }, o || {});
  const j = { champs: [], feuilles: [], rpc: 0, messages: [], retires: [], confirme: [], vidanges: 0, scores: 0, ecrans: 0, fermetures: 0 };
  b.ligne = Object.assign({}, b.avant);
  const ctx = {
    console: { warn: () => {}, log: () => {} }, Promise, Date, Object, Array, Error, setTimeout: (f, ms) => (b.minuteurs || (b.minuteurs = [])).push([f, ms]),
    Attente, Poids, Corps: () => C,
    profil: b.avant, attente: b.file, local: { pesees: b.cache.slice(), mensurations: b.cacheM.slice() },
    retraitMesures: false, mesureEnVol: b.enVol || null, questionMesuresPosee: false, journalDecide: true, seance: null,
    scoresPublies: { squat: 1 }, poidsRondPublie: 80, ecranCourant: b.ecran || 'reglages', CLE_DECALAGE_POIDS: 'dec-', CLE_MENSURATIONS: 'mens', Routeur: { POIDS: 'poids' },
    racine: { localStorage: { removeItem: (k) => j.retires.push(k) } },
    idUtilisateur: () => 'u1', userId: () => 'u1', compteDuMoment: () => () => b.compte !== 'autre', texteErreur: String,
    Cache: { lireTout: async () => b.cache.slice(), remplacerTout: async (n, l) => { b.cache = l.slice(); }, lireBrouillon: async () => b.cacheM.slice(), ecrireBrouillon: async (k, l) => { b.cacheM = l.slice(); } },
    Donnees: {
      toutesLesPesees: async () => b.base.pesees, mesMensurations: async () => b.base.mensurations, monProfil: async () => { if (b.rpc === 'muet') throw new Error('réseau'); return b.ligne; },
      retirerMesures: async () => { j.rpc++; j.pendant = vm.runInContext('retraitMesures', ctx);
        if (b.rpc === 'refus' || b.rpc === 'muet') throw new Error('500');
        b.ligne = P(null, null, RETRAIT); b.base = { pesees: [], mensurations: [] };
        if (b.rpc === 'reponse_perdue') throw new Error('réponse perdue'); }
    },
    Rendu: { message: (n, t) => j.messages.push(t), rendreFeuilleAccord: (n, f) => j.feuilles.push(f), rendreFeuilleConfirmer: (n, f) => j.confirme.push(f) },
    $: () => ({}), ouvrirVoile: () => {}, fermerVoile: () => { j.fermetures++; }, ouvrirFeuilleProfil: () => ctx.feuilleProfil({}), feuilleProfil: null, demanderLaMain: () => false, ouvrirExport: () => { j.export = true; },
    corpsDuProfil: () => ({}), rendreProfilEcran: () => { j.ecrans++; }, rendrePoids: () => { j.ecrans++; }, allerA: () => {}, rendreEtatSync: () => {}, ecrireLaFile: async () => {}, vidanger: () => { j.vidanges++; },
    gestesEnVol: {}, publierScoresForce: async () => { j.scores++; },
    sauverProfilLocal: async () => {}, poserProfil: async (c) => { j.champs.push(c); ctx.profil = Object.assign({}, ctx.profil, c); }
  };
  vm.createContext(ctx);
  ['MESURES', 'mesuresSuiventLeProfil', 'jeterLesMesures', 'lignesEnAttente', 'protegeesEtEnVol', 'aDesMesures', 'demanderLAccordMesures', 'ecrireLAccord', 'ouvrirLesMesures', 'demanderDeGarderLesMesures',
   'confirmerLeRetrait', 'retirerLAccord', 'dansLeDelai', 'fileEnvoyable', 'accordAvantLEnvoi'].forEach((n) => vm.runInContext(extraire(n), ctx));
  return { b, j, ctx };
}
const tour = () => new Promise((r) => setImmediate(r));
const L = [{ id: 'a', date: '2027-01-10', poids_kg: 80 }], M = [{ id: 'm', date: '2027-01-10', zone: 'taille', valeur_cm: 84 }];

describe('la demande', () => {
  test('sans aucune mesure : « Noter mes mesures du corps » ; « Pas maintenant » n’écrit rien et ne note rien', async () => {
    const { j, ctx } = bac({ avant: P() }); let suite = 0;
    ctx.demanderLAccordMesures(() => { suite++; });
    expect(j.feuilles[0].textes).toBe(C.ACCORD.noter);
    j.feuilles[0].surRefus(); await tour();
    expect([j.champs, suite, j.fermetures]).toEqual([[], 0, 1]);
  });
  test('« J’accepte » écrit la date, puis enchaîne sur ce qui était demandé', async () => {
    const { j, ctx } = bac({ avant: P() }); let suite = 0;
    ctx.demanderLAccordMesures(() => { suite++; expect(C.accordDonne(ctx.profil)).toBe(true); });
    j.feuilles[0].surAccord(); await tour();
    expect(suite).toBe(1);
    expect(Object.keys(j.champs[0])).toEqual(['mesures_accord_a', 'mesures_question_a']);
  });
  test('⚠️ DISCRIMINANT — « Pas maintenant » avec des mesures : plus aucun lecteur ne les reçoit, la copie du téléphone et la base les gardent, le social est retiré ; « J’accepte » les rend', async () => {
    const { b, j, ctx } = bac({ avant: P(), cache: L, cacheM: M, base: { pesees: L, mensurations: M } });
    ctx.ouvrirLesMesures();
    expect(j.feuilles[0].textes).toBe(C.ACCORD.garder);
    j.feuilles[0].surRefus(); await tour();
    expect([ctx.local.pesees, ctx.local.mensurations, b.cache, b.cacheM, b.base.pesees, j.scores, j.rpc]).toEqual([[], [], L, M, L, 1, 0]);
    ctx.demanderLAccordMesures(null);
    expect(j.feuilles[1].textes).toBe(C.ACCORD.garder);          // mises de côté : on parle de garder, pas de commencer
    j.feuilles[1].surAccord(); await tour();
    expect([ctx.local.pesees, ctx.local.mensurations]).toEqual([L, M]);
  });
  test('l’écran Mesures ne demande qu’une fois par ouverture, jamais à qui n’a rien, a accepté ou a déjà dit « Pas maintenant »', () => {
    const { j, ctx } = bac({ avant: P(), cache: L });
    ctx.ouvrirLesMesures(); ctx.ouvrirLesMesures();
    expect(j.feuilles.length).toBe(1);
    [{ avant: P() }, { avant: P(ACCORD1), cache: L }, { avant: P(null, ACCORD1), cache: L }].forEach((o) => { const x = bac(o); x.ctx.ouvrirLesMesures(); expect(x.j.feuilles).toEqual([]); });
  });
  test('⚠️ les quatre saisies passent par l’accord, avant toute écriture', () => {
    ['ouvrirMensurations', 'ouvrirPeseeProfil', 'importerMesuresHevy'].forEach((n) => expect(extraire(n)).toMatch(new RegExp('if \\(!(?:C|Corps\\(\\))\\.accordDonne\\(profil\\)\\) return demanderLAccordMesures\\(' + n + '\\);')));
    expect(extraire('continuerQuestionnaire')).toMatch(/if \(Corps\(\)\.accordDonne\(profil\)\) peser\(\); else demanderLAccordMesures\(peser\);/);
    expect((APP.match(/[^.\w]poserPesee\(/g) || []).length).toBe(3);          // la fonction et ses deux appelants
    expect((APP.match(/[^.\w]poserMensurations\(/g) || []).length).toBe(2);
  });
});

describe('le retrait', () => {
  test('⚠️ DISCRIMINANT — réussi : la file perd ses mesures et garde la série, la copie, la mémoire et le décalage secret partent, l’accord en attente est remplacé', async () => {
    const { b, j, ctx } = bac({ cache: L, cacheM: M, file: [pesee('2027-01-10', 80, ACCORD1), SERIE] });
    await ctx.retirerLAccord();
    expect(j.pendant).toBe(true);                                  // rien ne partait pendant l'effacement
    expect(ctx.attente).toEqual([SERIE]);
    expect([b.cache, b.cacheM, ctx.local.pesees, ctx.local.mensurations, j.retires]).toEqual([[], [], [], [], ['dec-u1']]);
    expect(j.champs).toEqual([{ mesures_accord_a: null, mesures_question_a: null, bilan_corps: null }]);
    expect([C.etatAccord(ctx.profil), ctx.profil.mesures_retrait_a, ctx.retraitMesures, ctx.scoresPublies, j.confirme.length]).toEqual(['a_demander', RETRAIT, false, null, 0]);
  });
  test.each(['refus', 'muet'])('⚠️ DISCRIMINANT — %s : rien n’est effacé ici, l’accord reste, et la feuille dit qu’elle n’a pas la confirmation', async (rpc) => {
    const { b, j, ctx } = bac({ rpc, cache: L, file: [pesee('2027-01-10', 80, ACCORD1)] });
    await ctx.retirerLAccord();
    expect([ctx.attente.length, b.cache, ctx.local.pesees, j.champs, C.accordDonne(ctx.profil), ctx.retraitMesures]).toEqual([1, L, L, [], true, false]);
    expect(j.confirme[0].aide).toContain(C.ACCORD.retrait.echec);
  });
  test('⚠️ la base a effacé mais sa réponse s’est perdue : sa date de retrait fait foi, le téléphone suit', async () => {
    const { b, j, ctx } = bac({ rpc: 'reponse_perdue', cache: L });
    await ctx.retirerLAccord();
    expect([b.cache, ctx.local.pesees, j.confirme.length]).toEqual([[], [], 0]);
  });
  test('un envoi de mesure déjà parti finit AVANT l’effacement ; un envoi sans fin n’efface rien et le dit', async () => {
    let finir; const enVol = new Promise((r) => { finir = r; });
    const x = bac({ enVol }); const fini = x.ctx.retirerLAccord(); await tour();
    expect(x.j.rpc).toBe(0); finir(null); await fini; expect(x.j.rpc).toBe(1);
    const y = bac({ enVol: new Promise(() => {}), cache: L }); const f2 = y.ctx.retirerLAccord(); await tour();
    y.b.minuteurs[0][0](); await f2;
    expect([y.j.rpc, y.ctx.local.pesees, y.j.confirme.length]).toEqual([0, L, 1]);
  });
  test('un autre compte entre pendant l’attente : rien ne s’écrit chez lui', async () => {
    const { b, j, ctx } = bac({ cache: L }); const f = ctx.retirerLAccord(); b.compte = 'autre'; await f;
    expect([j.champs, b.cache, ctx.local.pesees]).toEqual([[], L, L]);
  });
});

describe('le second téléphone', () => {
  const adopter = async (x, avant, apres) => { x.ctx.profil = apres; await x.ctx.mesuresSuiventLeProfil(avant); };
  test('⚠️ DISCRIMINANT — retiré ailleurs : la copie et les pesées qui attendaient partent, la série reste', async () => {
    const x = bac({ cache: L, cacheM: M, file: [pesee('2027-01-10', 80, ACCORD1), SERIE] });
    await adopter(x, P(ACCORD1), P(null, null, RETRAIT));
    expect([x.ctx.attente, x.b.cache, x.b.cacheM, x.ctx.local.pesees]).toEqual([[SERIE], [], [], []]);
  });
  test('⚠️ DISCRIMINANT — retiré puis redonné : seules les pesées saisies AVANT le retrait tombent ; celles d’après restent, et la base est relue', async () => {
    const vieille = pesee('2027-01-10', 80, '2027-01-10T07:00:00.000Z'), neuve = pesee('2027-02-11', 78, '2027-02-11T07:00:00.000Z');
    const base = [{ id: 'b', date: '2027-02-10', poids_kg: 78.5 }];
    const x = bac({ cache: L, file: [vieille, neuve, SERIE], base: { pesees: base, mensurations: [] } });
    await adopter(x, P(ACCORD1), P(ACCORD2, null, RETRAIT));
    expect(x.ctx.attente).toEqual([neuve, SERIE]);
    expect(x.ctx.local.pesees.map((l) => l.poids_kg).sort()).toEqual([78, 78.5]);
    expect(x.b.cache.map((l) => l.poids_kg).sort()).toEqual([78, 78.5]);
  });
  test('un retrait déjà connu ne rejette rien une seconde fois', async () => {
    const x = bac({ cache: L, file: [pesee('2027-02-11', 78, '2027-02-11T07:00:00.000Z')] });
    await adopter(x, P(ACCORD2, null, RETRAIT), P(ACCORD2, null, RETRAIT));
    expect([x.ctx.attente.length, x.ctx.local.pesees]).toEqual([1, L]);
  });
  test('une mesure attend pendant un retrait, ou quand la base est muette ; une série part', () => {
    const x = bac(), file = [pesee('2027-01-10', 80, ACCORD1), SERIE];
    expect(x.ctx.fileEnvoyable(file)).toEqual(file);
    expect(x.ctx.fileEnvoyable(file, true)).toEqual([SERIE]);
    x.ctx.retraitMesures = true; expect(x.ctx.fileEnvoyable(file)).toEqual([SERIE]);
  });
  // La vraie vidange. `x.b.ligne` est la base ; `partis`, ce qui s'est écrit.
  const vidange = async (o) => {
    const x = bac(o), partis = [];
    Object.assign(x.ctx, { envoyerLesErreurs: () => {}, envoyerLesMedias: () => {}, vidangeEnCours: false, vidangeARelancer: false, sessionActive: {}, generation: 1, generationValide: () => true, fileLue: true,
      executer: async (op) => { partis.push(op.cle); }, refermerSeancesSauf: null, envoisDeSeries: 0, rafraichirSocial: async () => {}, constaterJournalRempli: async () => {}, issueSociale: () => null, sessionExpiree: () => false, noterGesteSocial: () => {}, gestesEnVol: {}, profilAEnvoyer: false });
    x.ctx.Cache.peutEnvoyer = () => true;
    vm.runInContext(extraire('vidanger'), x.ctx);
    if (o.pendant) o.pendant(x);
    await vm.runInContext('vidanger()', x.ctx);
    return { x, partis };
  };
  test('⚠️ DISCRIMINANT (Codex, 1458) — l’app est restée ouverte hors réseau, l’accord est retiré ailleurs : au retour, la pesée d’avant ne se réécrit pas, la série part', async () => {
    const { x, partis } = await vidange({ cache: L, file: [pesee('2027-01-10', 80, ACCORD1), SERIE], pendant: (y) => { y.b.ligne = P(null, null, RETRAIT); } });
    expect(partis).toEqual(['s1']);
    expect([x.ctx.attente, x.b.cache, C.accordDonne(x.ctx.profil)]).toEqual([[], [], false]);
  });
  test('la base ne répond pas sur l’accord : la pesée attend, la série part ; accord inchangé : tout part', async () => {
    const muet = await vidange({ rpc: 'muet', file: [pesee('2027-01-10', 80, ACCORD1), SERIE] });
    expect([muet.partis, muet.x.ctx.attente.map((e) => e.cle)]).toEqual([['s1'], ['p2027-01-10']]);
    expect((await vidange({ file: [pesee('2027-01-10', 80, ACCORD1), SERIE] })).partis).toEqual(['p2027-01-10', 's1']);
  });
});
