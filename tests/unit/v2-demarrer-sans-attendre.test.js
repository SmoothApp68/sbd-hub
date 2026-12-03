// Q64 / ECR-13 (02/12/2026) — « DÉMARRER » N'ATTEND PLUS LE RÉSEAU, et la création ne part jamais sans la réponse.
// ECRAN-SAISIE §7 duovicies.1 ter, delta Q64. L'écran s'ouvre tout de suite ; la lecture des autres séances ouvertes part
// en parallèle ; la ligne `sessions` n'est envoyée qu'après la réponse (ou le plafond `DELAI_AVANT_COMMENCER`).
// Le défaut de la première version (banc [D2A] S2a) : une vérification « fraîche » de 10 minutes faisait créer la séance
// de B alors que celle de A, commencée depuis, était vivante : l'index `sessions_une_seule_en_cours` la refusait, et la
// vidange fermait la séance de A sans question. Ici le cas D2A est joué par la vraie `commencerSansAttendre`.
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// o.autres : ce que la base répond ; o.lecture = 'jamais' : le réseau ne répond pas (réseau lent).
function contexte(options) {
  const o = Object.assign({ enLigne: true, autres: [], lecture: 'repond' }, options);
  const ctx = {
    commence: 0, feuilles: 0, vidanges: [], retirees: 0, fermees: [], abandons: 0,
    sessionActive: { user: 'u' }, generation: 1, seance: null, fenetre: null,
    racine: { navigator: { onLine: o.enLigne } },
    console: { warn: () => {} }, texteErreur: String, setTimeout, clearTimeout,
    generationValide: (g) => g === ctx.generation,
    lireActivite: async (lignes) => lignes.map((l) => ({ ligne: l, series: [], activite: l.debut, vivante: !!l.vivante })),
    Seance: { feuilleAutreAppareil: () => ({ titre: 't', aide: 'a', libelle: 'La terminer et commencer', libelleAnnuler: 'Annuler' }) },
    Rendu: { rendreFeuilleConfirmer: (_, f) => { ctx.feuilles++; ctx.fenetre = f; }, vider: (n) => { n.innerHTML = ''; } },
    blocs: { innerHTML: '' }, $: (id) => (id === 'blocs-seance' ? ctx.blocs : {}), ouvrirVoile: () => {}, fermerVoile: () => {},
    // La vidange réelle ne part pas tant que `retenueDeCreation` est posé : on note ce qu'elle voit.
    vidanger: async () => { ctx.vidanges.push(vm.runInContext('retenueDeCreation', ctx) === null ? 'part' : 'retenue'); },
    abandonnerSeance: async () => { ctx.abandons++; ctx.seance = null; ctx.vue = 'saisie'; },
    Donnees: {
      seancesEnCours: () => (o.lecture === 'jamais' ? new Promise(() => {}) : Promise.resolve(o.autres)),
      refermerSeance: async (id) => { ctx.fermees.push(id); }
    }
  };
  vm.createContext(ctx);
  [constante('DELAI_AVANT_COMMENCER'), constante('retenueDeCreation')]
    .forEach((c) => { if (c) vm.runInContext(c.replace(/^  var /, 'var '), ctx); });
  ['libererLaCreation', 'attendreLaCreation', 'commencerSansAttendre'].forEach((n) => { vm.runInContext(extraire(n), ctx); });
  ctx.attendre = () => vm.runInContext('attendreLaCreation()', ctx);
  ctx.demarrer = (commencer) => vm.runInContext('commencerSansAttendre', ctx)(commencer || (async () => {
    ctx.commence++; ctx.seance = { id: 'b-1' }; ctx.blocs.innerHTML = '<div class="ligne-serie"></div>';
  }));
  return ctx;
}

describe('Q64 — l\'écran s\'ouvre tout de suite, l\'envoi attend la réponse', () => {
  test('⚠️ DISCRIMINANT (D2A S2a) — une séance vivante ailleurs : la feuille du cas 2 s\'ouvre, RIEN n\'est parti', async () => {
    const c = contexte({ autres: [{ id: 'a-1', debut: '2026-12-02T10:00:00Z', vivante: true }] });
    await c.demarrer();
    expect(c.commence).toBe(1);                 // l'écran est ouvert
    expect(c.feuilles).toBe(1);                 // la feuille du cas 2
    expect(c.vidanges).toEqual([]);             // la création n'est pas partie : le serveur n'aura rien à refuser
    expect(vm.runInContext('retenueDeCreation', c)).not.toBeNull();
  });

  test('« Annuler » : la séance locale est abandonnée, l\'envoi est libéré, l\'autre n\'est pas touchée', async () => {
    const c = contexte({ autres: [{ id: 'a-1', debut: '2026-12-02T10:00:00Z', vivante: true }] });
    await c.demarrer();
    expect(c.blocs.innerHTML).not.toBe('');
    await c.fenetre.surAnnuler();
    expect(c.abandons).toBe(1);
    expect(c.blocs.innerHTML).toBe('');         // banc D2A S2a : aucune `.ligne-serie` ne reste dans le DOM
    expect(c.fermees).toEqual([]);
    expect(c.vidanges).toEqual(['part']);       // ne part que la suppression, la création a été retirée de la file
    expect(vm.runInContext('retenueDeCreation', c)).toBeNull();
  });

  test('« La terminer et commencer » : l\'autre est refermée PUIS l\'envoi part ; la séance locale reste', async () => {
    const c = contexte({ autres: [{ id: 'a-1', debut: '2026-12-02T10:00:00Z', vivante: true }] });
    await c.demarrer();
    await c.fenetre.surConfirmer();
    expect(c.fermees).toEqual(['a-1']);
    expect(c.abandons).toBe(0);
    expect(c.seance).toEqual({ id: 'b-1' });
    expect(c.vidanges).toEqual(['part']);
  });

  test('aucune autre séance : l\'écran est ouvert, l\'envoi part aussitôt la réponse, pas de feuille', async () => {
    const c = contexte();
    await c.demarrer();
    expect(c.commence).toBe(1);
    expect(c.feuilles).toBe(0);
    expect(c.vidanges).toEqual(['part']);
  });

  test('une séance ouverte mais abandonnée (non vivante) : pas de feuille, comme avant', async () => {
    const c = contexte({ autres: [{ id: 'v-1', debut: '2026-12-01T08:00:00Z', vivante: false }] });
    await c.demarrer();
    expect(c.feuilles).toBe(0);
    expect(c.vidanges).toEqual(['part']);
  });

  test('⚠️ réseau muet : l\'écran s\'ouvre SANS attendre ; l\'envoi attend le plafond (1,5 s) puis part, comme avant', async () => {
    const c = contexte({ lecture: 'jamais' });
    const t0 = Date.now();
    const fin = c.demarrer();
    await sleep(100);
    expect(c.commence).toBe(1);                 // sur main : rien avant 1,5 s
    expect(c.vidanges).toEqual([]);             // la création est retenue
    await fin;
    expect(Date.now() - t0).toBeGreaterThanOrEqual(1400);
    expect(c.vidanges).toEqual(['part']);
    expect(c.feuilles).toBe(0);
  });

  test('hors ligne : aucune retenue, comme avant', async () => {
    const c = contexte({ enLigne: false, lecture: 'jamais' });
    await c.demarrer();
    expect(c.commence).toBe(1);
    expect(vm.runInContext('retenueDeCreation', c)).toBeNull();
  });

  test('la création qui échoue libère l\'envoi (jamais une file bloquée)', async () => {
    const c = contexte();
    await expect(c.demarrer(async () => { throw new Error('boum'); })).rejects.toThrow('boum');
    expect(vm.runInContext('retenueDeCreation', c)).toBeNull();
  });

  test('le compte change pendant la lecture : plus de feuille, plus de libération sur le nouveau compte', async () => {
    const c = contexte({ autres: [{ id: 'a-1', debut: '2026-12-02T10:00:00Z', vivante: true }] });
    const fin = c.demarrer(async () => { c.seance = { id: 'b-1' }; c.generation++; vm.runInContext('retenueDeCreation = null', c); });
    await fin;
    expect(c.feuilles).toBe(0);
  });
});

describe('Q64 — rejoindre un groupe (MUTATION 106 b du banc [groupe])', () => {
  // `rejoindreAvec` démarre une séance ; `apresCreationPourLeGroupe` → `rejoindre` attend, DANS la création, que la
  // ligne `sessions` soit partie (la base doit connaître la séance avant `groupeRejoindre`).
  test('⚠️ la création qui attend l\'envoi ne bloque pas la lecture : « rejoindre » part APRÈS la libération, sans interblocage', async () => {
    const c = contexte();
    const ordre = [];
    await c.demarrer(async () => {
      c.commence++; c.seance = { id: 'b-1' };
      await c.attendre();            // ce que fait `rejoindre`
      ordre.push('rejoindre : vidanges=' + c.vidanges.join(','));
    });
    expect(ordre).toEqual(['rejoindre : vidanges=part']);   // la vidange a eu lieu AVANT le geste du groupe
  });

  test('une séance vivante ailleurs : « rejoindre » attend la réponse à la feuille, « La terminer et commencer » le libère', async () => {
    const c = contexte({ autres: [{ id: 'a-1', debut: '2026-12-02T10:00:00Z', vivante: true }] });
    const ordre = [];
    c.demarrer(async () => {
      c.commence++; c.seance = { id: 'b-1' };
      await c.attendre();
      ordre.push('rejoindre');
    });
    await sleep(100);
    expect(c.feuilles).toBe(1);
    expect(ordre).toEqual([]);
    await c.fenetre.surConfirmer();
    await sleep(20);
    expect(ordre).toEqual(['rejoindre']);
  });

  test('le changement de compte libère ceux qui attendent', async () => {
    const c = contexte({ lecture: 'jamais' });
    c.demarrer(async () => { c.seance = { id: 'b-1' }; });
    await sleep(20);
    let libere = false;
    c.attendre().then(() => { libere = true; });
    vm.runInContext('retenueDeCreation.fini(); retenueDeCreation = null', c);
    await sleep(20);
    expect(libere).toBe(true);
  });
});

describe('Q64 — le câblage dans app.js', () => {
  test('rejoindre, inviter et quitter attendent la création retenue avant de vider la file', () => {
    expect(extraire('rejoindre')).toMatch(/await attendreLaCreation\(\);\s+await vidanger\(\)/);
    expect(extraire('inviterAuGroupe')).toMatch(/await attendreLaCreation\(\);\s+await vidanger\(\)/);
    expect(APP).toMatch(/attendreLaCreation\(\), attendre\(/);
  });
  test('la vidange s\'arrête tant que la création est retenue, AVANT de passer en cours', () => {
    const v = extraire('vidanger');
    const i = v.indexOf('if (retenueDeCreation) return;');
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(v.indexOf('vidangeEnCours = true;'));
  });
  test('« Démarrer » et « Refaire » passent par commencerSansAttendre ; l\'activité d\'un autre sport garde la vérification d\'avant', () => {
    expect(extraire('demarrerSeance')).toMatch(/commencerSansAttendre\(/);
    expect(extraire('refaireSeance')).toMatch(/commencerSansAttendre\(/);
    expect(extraire('enregistrerActivite')).toMatch(/avantDeCommencer\(/);
  });
  test('le changement de compte oublie la retenue', () => {
    expect(APP).toMatch(/retenueDeCreation\.fini\(\);\s+\/\/ Q64[^\n]*\n\s+retenueDeCreation = null;/);
  });
});
