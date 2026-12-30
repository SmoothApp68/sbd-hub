/** @jest-environment node */
//
// 23/12/2026 — PERTE DE SÉANCE : DEUX FAÇONS DE DÉCIDER SUR UNE SEULE VUE DE L'ÉTAT LOCAL (relecture du code).
//
// A. SÉANCE RESSUSCITÉE. Une séance commencée avec du réseau (donc `en_cours` en base), terminée hors ligne (le brouillon
//    s'efface, la fin attend dans la file), app fermée puis rouverte AVEC du réseau : `resoudreSeanceEnCoursDistante` voit
//    une séance `en_cours` « étrangère » (elle n'est plus le brouillon local) et la REPREND ; « Abandonner » la supprime
//    alors en base, séries comprises. La fin, elle, était dans la file.
//    RACINE : « étrangère » ne se décidait que sur le brouillon. Une séance dont la file porte encore un envoi est celle de
//    CET appareil : son sort est dans la file, jamais une lecture du serveur.
//
// B. FILE EFFACÉE. La session se termine pendant un envoi (`sessionTerminee` → `viderEtatDuCompte('session')`) : la mémoire
//    est vidée, le disque RESTE (c'est la promesse), mais la vidange en vol n'était pas invalidée (la génération ne changeait
//    que pour « changement » et « quitter ») ; son succès retirait l'entrée d'une file vide EN MÉMOIRE et `ecrireLaFile`
//    écrivait cette file vide PAR-DESSUS le disque : les séances hors ligne étaient perdues.
//    RACINE : la mémoire vidée n'est plus la vérité, mais les écrivains la prenaient pour elle. Désormais toute vidange de la
//    mémoire invalide ce qui est en vol (`nouvelleGeneration`), et remet `fileLue` / `seanceLue` à faux : le disque se relit
//    et se fond avant la moindre écriture.
//
// CAUSE COMMUNE : décider (reprendre, écrire) sur la mémoire seule, alors que la file du disque est la promesse d'envoi.
//
// Le bac exécute les VRAIES fonctions d'`app.js` (extraites du source), avec le vrai `attente.js`.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const Attente = require('../../v2/js/attente.js');

function extraire(nom) {
  const re = new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm');
  const m = APP.match(re);
  return m ? m[0] : null;
}
const bouchon = () => new Proxy(function () { return Promise.resolve(); }, {
  get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : bouchon())
});
function contexte(base, fonctions) {
  const ctx = vm.createContext(new Proxy(base, {
    has: () => true,
    get: (t, k) => {
      if (k in t) return t[k];
      if (k === 'compteDuMoment') return () => () => true;
      if (typeof k === 'symbol' || k === 'undefined') return undefined;
      return bouchon();
    }
  }));
  fonctions.forEach((n) => { const src = extraire(n); if (!src) throw new Error('fonction introuvable : ' + n); vm.runInContext(src, ctx); });
  return ctx;
}
const tick = () => new Promise((r) => setImmediate(r));

const ENTREE = () => Attente.poser([], { table: Attente.SESSIONS, op: Attente.UPSERT, id: 's1',
  donnees: { id: 's1', statut: 'terminee', fin: '2026-12-23T10:00:00Z' } });

// ═══ B. LA FILE NE S'EFFACE PAS QUAND LA SESSION SE TERMINE PENDANT UN ENVOI ═════════════════════════════════════════════
function bacFile(options) {
  const disque = { attente: ENTREE(), seance: { id: 's2' }, ecritures: [] };
  let finirEnvoi;
  const envoi = new Promise((r) => { finirEnvoi = r; });
  const A = Object.assign({}, Attente, { envoyer: () => envoi });
  const base = {
    console: { warn: () => {}, log: () => {}, error: () => {} },
    JSON, Object, Array, Promise, Date, Math, String, Number, Error,
    racine: { localStorage: null, sessionStorage: null, THFaits: { creer: () => ({ oublierDates: () => {} }) } },
    Attente: A,
    Cache: {
      peutEnvoyer: () => true,
      lireLeLocal: () => Promise.resolve({ seance: disque.seance, attente: disque.attente.slice(), seanceLue: true, fileLue: true }),
      ecrireAttente: (f) => { if (options && options.plein) return Promise.reject(new Error('QuotaExceededError')); disque.ecritures.push(f.length); disque.attente = f.slice(); return Promise.resolve(); },
      ecrireBrouillon: (c, v) => { if (c === 'seance') disque.seance = v; return Promise.resolve(); },
      changerDeCompte: () => Promise.resolve({ rendue: [] })
    },
    Quitter: { effacerReglagesDuCompte: () => {} },
    enEdition: () => false, modificationAnnulable: () => false, demanderLaMain: () => false, correctionsRetenues: {},
    Seance: { partEnBase: () => true, modifierSerie: (s) => s },
    attente: ENTREE(), seance: { id: 's1' }, generation: 0, generationRoutines: 0, vidangeEnCours: false, vidangeARelancer: false, syncEnCours: false,
    fileLue: true, seanceLue: true, brouillonRetenu: false, journalDecide: true, profilAEnvoyer: false, envoisDeSeries: 0,
    sessionActive: { user: { id: 'A' }, expires_at: 9999999999 }, compteEnMemoire: 'A', entreeFaitePour: 'A', finsDeSession: 0, entreeEnCoursDepuis: 0,
    local: { seances: [] }, routines: [],
    envoyerLesErreurs: () => {}, rendreEtatSync: () => {}, texteErreur: (e) => String(e && e.message),
    stockageSur: () => null, semerSeance: () => {}, demanderPersistance: () => {}, suppressionDifferee: null, fileEnvoyable: (f) => f, MESURES: () => [], mesureEnVol: null,
    executer: () => Promise.resolve(), refermerSeancesSauf: () => Promise.resolve()
  };
  const ctx = contexte(base, ['nouvelleGeneration', 'viderEtatDuCompte', 'oublierLaMemoireDuCompte', 'localVide',
    'vidanger', 'ecrireLaFile', 'reprendreLaLectureLocale', 'adopterLaLecture', 'chargerSeanceLocale', 'poser',
    'retirerLeBrouillonFini', 'abandonnerSeance', 'idsSeriesDe', 'sauverSeance', 'avecLesCorrections'].filter((n) => extraire(n)));
  // les fonctions d'une ligne, que `extraire` ne sait pas lire
  vm.runInContext('function generationValide(g) { return g === generation; }', ctx);
  return { base, ctx, disque, finirEnvoi };
}

describe('B — la session se termine pendant un envoi : la file du disque reste', () => {
  test('⚠️ DISCRIMINANT — la vidange en vol ne réécrit PAS une file vide par-dessus le disque', async () => {
    const b = bacFile();
    const vidange = vm.runInContext('vidanger()', b.ctx);                 // l'envoi est en vol
    await tick();
    await vm.runInContext("viderEtatDuCompte('session')", b.ctx);         // la session se termine : mémoire vidée, disque gardé
    expect(b.base.attente).toEqual([]);
    b.finirEnvoi(null);                                                   // le serveur répond (succès ou non) APRÈS
    await vidange; await tick();
    expect(b.disque.attente).toHaveLength(1);                             // la promesse d'envoi est intacte
    expect(b.disque.ecritures).not.toContain(0);
  });

  test('⚠️ DISCRIMINANT — une écriture depuis la mémoire vidée garde ce que le disque porte (file et brouillon)', async () => {
    const b = bacFile();
    await vm.runInContext("viderEtatDuCompte('session')", b.ctx);
    await vm.runInContext('ecrireLaFile()', b.ctx).catch(() => {});
    await vm.runInContext('sauverSeance()', b.ctx).catch(() => {});
    expect(b.disque.attente.map((e) => e.cle)).toEqual(['sessions:s1']);
    expect(b.disque.seance).toEqual({ id: 's2' });
  });

  test('⚠️ DISCRIMINANT — R58-1 : la session finit pendant la réparation de la séance, à l’ouverture : rien ne casse, le disque garde tout', async () => {
    const b = bacFile();
    b.base.uuid = () => 'neuf';
    vm.runInContext(extraire('reparerIdentifiantsManquants'), b.ctx);
    b.base.sauverSeance = async () => { await tick(); };
    const reparation = vm.runInContext('reparerIdentifiantsManquants()', b.ctx);
    await vm.runInContext("viderEtatDuCompte('session')", b.ctx);
    await expect(reparation).resolves.toBeUndefined();
    expect(b.disque.attente.map((e) => e.cle)).toEqual(['sessions:s1']);
    expect(b.disque.seance).toEqual({ id: 's2' });
  });

  test('⚠️ DISCRIMINANT — un geste posé avant que le disque soit relu se fond avec la file, il ne la remplace pas', async () => {
    const b = bacFile();
    b.base.sessionActive = null;
    await vm.runInContext("viderEtatDuCompte('memoire')", b.ctx);
    b.base.op = { table: Attente.SESSIONS, op: Attente.UPSERT, id: 's9', donnees: { id: 's9' } };
    await Promise.all([vm.runInContext('poser(op)', b.ctx), vm.runInContext('chargerSeanceLocale()', b.ctx)]);
    expect(b.disque.attente.map((e) => e.cle).sort()).toEqual(['sessions:s1', 'sessions:s9']);
    expect(b.base.attente.map((e) => e.cle).sort()).toEqual(['sessions:s1', 'sessions:s9']);
  });
});

describe('stockage plein à « Terminer »', () => {
  test('⚠️ DISCRIMINANT — la file refusée par le disque : le brouillon, dernière copie de la séance, reste', async () => {
    const b = bacFile({ plein: true });
    await vm.runInContext('retirerLeBrouillonFini()', b.ctx);
    expect(b.disque.seance).toEqual({ id: 's2' });
  });
  test('⚠️ DISCRIMINANT — le brouillon retenu ne se remplace pas, et s’efface dès que la file s’écrit', async () => {
    const o = { plein: true }, b = bacFile(o);
    b.base.seance = null;
    await vm.runInContext('retirerLeBrouillonFini()', b.ctx);
    b.base.seance = { id: 's3' };
    await vm.runInContext('sauverSeance()', b.ctx);
    expect(b.disque.seance).toEqual({ id: 's2' });
    b.base.seance = null; o.plein = false;
    await vm.runInContext('ecrireLaFile()', b.ctx);
    expect(b.disque.seance).toBe(null);
  });
  test('⚠️ DISCRIMINANT — « Abandonner » écrit la suppression dans la file AVANT d’effacer le brouillon', async () => {
    const o = { plein: true }, b = bacFile(o);
    b.base.sessionActive = null;
    b.base.seance = { id: 's2', exercices: [] };
    await vm.runInContext('abandonnerSeance()', b.ctx);
    expect(b.disque.seance).toEqual({ id: 's2' });      // rien n’est effacé tant que la suppression n’est pas sur le disque
    o.plein = false;
    await vm.runInContext('ecrireLaFile()', b.ctx);
    expect(b.disque.attente.map((e) => e.cle + ':' + e.op)).toContain('sessions:s2:' + Attente.SUPPRIMER);
    expect(b.disque.seance).toBe(null);
  });
  test('la file écrite : le brouillon s’efface ; toutes les fins de séance passent par là', async () => {
    const b = bacFile();
    b.base.seance = null;
    await vm.runInContext('retirerLeBrouillonFini()', b.ctx);
    expect(b.disque.seance).toBe(null);
    ['terminerSeance', 'quitterLaModification', 'abandonnerSeance'].forEach((n) => {
      expect(extraire(n)).toContain('retirerLeBrouillonFini()');
      expect(extraire(n)).not.toContain("ecrireBrouillon('seance', null)");
    });
  });
});

// ═══ A. UNE SÉANCE TERMINÉE HORS LIGNE NE REVIENT PAS « EN COURS » ═══════════════════════════════════════════════════════
function bacResurrection(fileDeLAppareil, vivantes) {
  const j = { reprises: 0, feuilles: 0, refermees: [] };
  const base = {
    console: { warn: () => {}, log: () => {}, error: () => {} },
    JSON, Object, Array, Promise, Date, Math, String, Number, Error,
    Attente,
    seance: null, attente: fileDeLAppareil, generation: 0, fileLue: true, seanceLue: true, sessionActive: { user: { id: 'A' } },
    Donnees: {
      seancesEnCours: () => Promise.resolve([{ id: 's1', debut: '2026-12-23T08:00:00Z', statut: 'en_cours' }]),
      refermerSeance: (id) => { j.refermees.push(id); return Promise.resolve(); }
    },
    departEnCours: null, demanderLaMain: () => false, seanceEnCoursBloque: () => false,
    lireActivite: (lignes) => Promise.resolve(lignes.map((l) => ({ ligne: l, series: [], activite: l.debut, vivante: vivantes }))),
    reprendreDistante: () => { j.reprises++; return Promise.resolve(); },
    horsLigne: () => false,
    Rendu: { rendreFeuilleConfirmer: () => { j.feuilles++; } },
    Seance: { feuilleAutreAppareil: () => ({}) },
    $: () => ({}), ouvrirVoile: () => {}, fermerVoile: () => {}, texteErreur: (e) => String(e && e.message)
  };
  const ctx = contexte(base, ['resoudreSeanceEnCoursDistante', 'avantDeCommencer', 'unSeulDepart', 'demanderPuisCommencer', 'seancesEtrangeres', 'seancesDeLAppareil', 'reprendreLaLectureLocale'].filter((n) => extraire(n)));
  vm.runInContext('function generationValide(g) { return g === generation; }', ctx);
  vm.runInContext('var DELAI_AVANT_COMMENCER = 1500;', ctx);
  return { base, ctx, j };
}

describe('A — la séance terminée hors ligne ne revient pas « en cours » à la réouverture', () => {
  test('⚠️ DISCRIMINANT — sa fin est dans la file : elle n’est ni reprise, ni refermée, ni proposée', async () => {
    const b = bacResurrection(ENTREE());
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(0);
    expect(b.j.feuilles).toBe(0);
    expect(b.j.refermees).toEqual([]);
  });

  test('même chose avant de commencer une autre séance : sa fin en file ne se lit pas comme « un autre appareil »', async () => {
    const b = bacResurrection(ENTREE(), true);
    let commence = 0;
    b.base.commencerDeTest = () => { commence++; return Promise.resolve(); };
    await vm.runInContext('avantDeCommencer(commencerDeTest)', b.ctx);
    expect(commence).toBe(1);
    expect(b.j.feuilles).toBe(0);
  });

  test('témoin — une séance ouverte en base que la file ne connaît pas (un autre appareil, un plantage) se reprend comme avant', async () => {
    const b = bacResurrection([]);
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(1);
  });

  test('⚠️ DISCRIMINANT — abandonnée hors ligne : sa suppression est dans la file, elle ne revient pas', async () => {
    const b = bacResurrection(Attente.poser([], { table: Attente.SESSIONS, op: Attente.SUPPRIMER, id: 's1' }));
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(0);
  });

  test('⚠️ DISCRIMINANT — terminée ET montée pendant la lecture du serveur : la réponse périmée ne la rouvre pas', async () => {
    const b = bacResurrection([]);
    b.base.seance = { id: 's1' };
    const lire = b.base.Donnees.seancesEnCours;
    b.base.Donnees.seancesEnCours = () => { b.base.seance = null; return lire(); };
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(0);
  });

  test('⚠️ DISCRIMINANT — la file du téléphone illisible : on ne sait pas à qui est la séance, on ne touche à rien', async () => {
    const b = bacResurrection([]);
    b.base.fileLue = false;
    b.base.Cache = { peutEnvoyer: () => true, lireLeLocal: () => Promise.reject(new Error('disque muet')) };
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(0);
    expect(b.j.refermees).toEqual([]);
  });

  test('⚠️ DISCRIMINANT — des séries en attente ne tranchent rien : la séance vraiment ouverte se reprend, avec elles', async () => {
    const file = Attente.poser([], { table: Attente.SETS, op: Attente.REMPLACER, id: 's1', connues: ['a', 'b', 'c'],
      donnees: [{ id: 'a', reps: 8 }, { id: 'c', reps: 6 }] });
    const b = bacResurrection(file);
    await vm.runInContext('resoudreSeanceEnCoursDistante()', b.ctx);
    expect(b.j.reprises).toBe(1);
    // base : a (ancienne), b (retirée ici), z (d’un autre appareil) ; la file : a corrigée, c nouvelle
    const l = Attente.seriesAvecLaFile(file, 's1', [{ id: 'a', reps: 5 }, { id: 'b' }, { id: 'z' }]);
    expect(l).toEqual([{ id: 'z' }, { id: 'a', reps: 8 }, { id: 'c', reps: 6 }]);
    expect(extraire('reprendreDistante')).toContain('Attente.seriesAvecLaFile(attente, distante.id');
  });
});
