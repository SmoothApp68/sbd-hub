/** @jest-environment jsdom */
//
// 23/12/2026 (seconde relecture : RJA-1 à RJA-6, RJB-1, RJB-4, SWK-1, SEQ-8, APP4-4, REN1-4, SOC-2, AND-3) — UNE SEULE PORTE POUR
// QUITTER UN COMPTE, et rien de non envoyé n'est effacé sans le dire. Les vraies fonctions, exécutées ; chaque cas échoue sans sa correction.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const APP = lire('app.js');
['modele.js', 'semaine.js', 'attente.js', 'sync.js', 'seance.js'].forEach((f) => require('../../v2/js/' + f));
const Attente = global.THAttente || self.THAttente, Seance = self.THSeance, Sync = self.THSync;
const Quitter = require('../../v2/js/quitter.js');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[^\\n]*}$', 'm')) ||
    APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('fonction absente : ' + nom);
  return m[0];
}
function bac(etat, noms) {
  const base = Object.assign({ console: { warn() {}, log() {} }, JSON, Object, Array, Promise, Date, Math, String, Number, Error, Set,
    setTimeout, compteDuMoment: () => () => true, Attente, Seance, Sync, Quitter, texteErreur: String, demanderLaMain: () => false }, etat);
  const bouchon = () => new Proxy(function () { return Promise.resolve(); }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : bouchon()) });
  const ctx = vm.createContext(new Proxy(base, { has: () => true,
    get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' || k === 'undefined' ? undefined : bouchon()) }));
  noms.forEach((n) => vm.runInContext(extraire(n), ctx));
  return { base, jouer: (code) => vm.runInContext(code, ctx) };
}

describe('la fenêtre de « Quitter » dit tout ce qui n’est que sur le téléphone', () => {
  const vue = (tel, file) => Quitter.fenetreDeSortie(file || [], false, 0, 0, tel);
  const S = [{ table: 'sessions', id: 's1' }];
  test('⚠️ une photo, une vidéo, une correction : chacune ouvre la fenêtre, avec ses mots', () => {
    expect(vue({ photos: 1 }).titre).toBe('1 photo pas encore envoyée.');
    expect(vue({ photos: 1 }).perte).toBe('Les effacer de ce téléphone : elle sera perdue.');
    expect(vue({ photos: 2, videos: 1 }).titre).toBe('2 photos et 1 vidéo pas encore envoyées.');
    expect(vue({ modification: true })).toMatchObject({ titre: 'Des modifications pas encore enregistrées.',
      aide: 'Gardées ici, tu les retrouveras à ta prochaine connexion sur ce téléphone.' });
  });
  test('avec une séance : le titre d’avant, et une ligne pour chaque autre chose', () => {
    const v = vue({ photos: 1, modification: true, ailleurs: 2 }, S);
    expect(v.titre).toBe('1 séance pas encore envoyée.');
    expect(v.aussi).toEqual(['Et 1 photo pas encore envoyée.', 'Et des modifications pas encore enregistrées.',
      'Et 2 photos ou vidéos d’un autre compte, gardées ici.']);
  });
  test('rien à dire : pas de fenêtre ; les photos d’un autre compte ne l’ouvrent pas (elles restent)', () => {
    expect(vue({ photos: 0, videos: 0, ailleurs: 3 })).toBe(null);
    expect(vue({}, S).aussi).toBe(undefined);
  });
  test('⚠️ une photo seule est d’abord envoyée, puis recomptée', async () => {
    let photos = 1; const j = [];
    const d = { file: () => [], enLigne: () => true, medias: async () => ({ photos }), envoyer: async () => { j.push('envoi'); photos = 0; },
      fenetre: async () => { j.push('fenetre'); }, deconnecter: async () => { j.push('quitte'); } };
    expect(await Quitter.quitter(d)).toBe('quitte');
    expect(j).toEqual(['envoi', 'quitte']);
  });
});

describe('une fenêtre qui n’a pas la main ne quitte rien, ne coche rien', () => {
  test.each([['demanderDeconnexion'], ['demanderSuppressionCompte'], ['quitterSansRienPerdre'], ['supprimerCompte'], ['abandonnerSeance'],
    ['terminerSeance'], ['enregistrerEdition']])('⚠️ %s demande la main et s’arrête', async (nom) => {
    const j = [];
    const b = bac({ demanderLaMain: () => { j.push('main'); return true; }, userId: () => 'A', seance: { id: 's' },
      Quitter: { quitter: () => j.push('quitter') }, ouvrirFeuilleProfil: () => j.push('feuille'), Donnees: { supprimerCompte: () => j.push('base') },
      sauverSeance: () => j.push('ecrit') }, [nom]);
    await b.jouer(nom + '()');
    expect(j).toEqual(['main']);
    expect(b.base.seance).toEqual({ id: 's' });
  });
});

describe('ce qui attend survit au départ', () => {
  test('⚠️ PER-3 — la séance ouverte est gardée avec le compte, en cours comme en correction, avec ce qui l’accompagne ; sans elle, rien', () => {
    const b = bac({ CLE_PROFIL_ENVOI: 'p', CLE_PROFIL: 'q', CLE_FILE_GROUPE: 'g', CLE_CONNUES: 'c', CLE_CONSIGNES: 'k', CLE_PAGE_DE_FIN: 'f', Profil: { lireEnAttente: () => null },
      CLE_BROUILLON: 'routine', CLE_CREATION: 'programme', CLE_APPAREILS_A_RETIRER: 'r', Routines: { brouillonsASignaler: (l) => (l && l.brouillons) || [] }, Social: { fileDeMessages: () => [] } }, ['gardesDuCompte', 'preparerGardesDuCompte']);
    const lues = JSON.parse(b.jouer('JSON.stringify(gardesDuCompte())')).map((x) => x.magasin + ':' + x.cle);
    expect(lues).toEqual(expect.arrayContaining(['brouillon:seance', 'brouillon:c']));
    b.base.__v = { 'brouillon:seance': { id: 's1', statut: Seance.TERMINEE }, 'brouillon:c': { s1: ['x'] } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject({ 'brouillon:seance': { id: 's1' }, 'brouillon:c': { s1: ['x'] } });
    b.base.__v = { 'brouillon:seance': { id: 's1', statut: 'en_cours' }, 'brouillon:c': { s1: ['x'] }, 'brouillon:k': { p: 1 }, 'brouillon:f': { seance: 's1' } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject(b.base.__v);
    b.base.__v = { 'brouillon:c': { s1: ['x'] }, 'brouillon:k': { p: 1 } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject({ 'brouillon:seance': null, 'brouillon:c': null, 'brouillon:k': null });
  });
  test('⚠️ le téléphone refuse de garder : on ne quitte pas, la session reste', async () => {
    const j = [];
    const b = bac({ Cache: { changerDeCompte: () => Promise.reject(new Error('plein')) }, Auth: { deconnecter: () => j.push('jeton') }, racine: {}, departs: 0, finsDeSession: 0,
      idUtilisateur: () => 'A', arreterLEntree: () => j.push('dit'), rendreEntree: () => j.push('connexion') }, ['deconnecter', 'viderEtatDuCompte']);
    await b.jouer('deconnecter()');
    expect(j).toEqual(['dit']);
  });
  test('⚠️ « Tout effacer » que le téléphone refuse se dit sur l’écran de connexion', async () => {
    const noeuds = {};
    const b = bac({ Cache: { viderTout: () => Promise.reject(new Error('panne')) }, racine: {}, departs: 0, finsDeSession: 0, idUtilisateur: () => 'A', PHRASE_PAS_EFFACE: 'pas effacé',
      $: (id) => (noeuds[id] = noeuds[id] || { value: 'a@b.c', textContent: '' }) }, ['deconnecter', 'viderEtatDuCompte']);
    await b.jouer("deconnecter({ effacer: 'telephone' })");
    expect([noeuds['erreur-connexion'].textContent, noeuds['champ-email'].value]).toEqual(['pas effacé', '']);
  });
  test('⚠️ une lecture du serveur ne retire pas la série validée pendant qu’elle attendait', () => {
    const b = bac({}, ['reporterSurLaListe', 'idsRetires']);
    b.base.a = [{ id: 1 }, { id: 2 }]; b.base.r = [{ id: 1 }, { id: 9 }]; b.base.c = [{ id: 1 }, { id: 2 }, { id: 3 }];
    expect(b.jouer('reporterSurLaListe(a, r, c)').map((x) => x.id).sort()).toEqual([1, 3, 9]);
    expect(b.jouer('reporterSurLaListe(a, r, a)')).toBe(b.base.r);
  });
});

describe('une correction ne vaut que pour une série validée', () => {
  const serie = (o) => Object.assign({ id: 'x1', type_serie: 'travail', charge_kg: 80, reps: 8, validee_a: '2026-12-23T10:00:00Z' }, o);
  const seance = (o) => ({ id: 's', statut: 'en_cours', exercices: [{ exercise_slug: 'e', series: [serie(o)] }] });
  test('⚠️ SWK-1 — décochée après avoir tapé 180 : 180 reste dans la case, plus rien ne revient à « Terminer »', async () => {
    const b = bac({ casesPerduesPar: () => [], seance: seance(), correctionsRetenues: { x1: { charge_kg: 180 } }, enEdition: () => false },
      ['validerSerie', 'retirerLaCorrection', 'reglerLesCorrections']);
    await b.jouer('validerSerie(0, 0)');
    expect(b.base.seance.exercices[0].series[0]).toMatchObject({ charge_kg: 180, validee_a: null });
    b.base.seance = seance({ charge_kg: 82.5 });   // retapée, revalidée
    b.jouer('reglerLesCorrections()');
    expect(b.base.seance.exercices[0].series[0].charge_kg).toBe(82.5);
  });
  test('⚠️ REN1-4, PER-1 — la correction tapée part avec le brouillon et revient RETENUE : la question se repose, 180 ne s’écrit pas seul', async () => {
    let disque = null;
    const b = bac({ casesPerduesPar: () => [], seance: seance(), correctionsRetenues: { x1: { charge_kg: 90 } }, suppressionDifferee: null, seanceLue: true, fileLue: true, brouillonRetenu: false,
      Cache: { ecrireBrouillon: async (c, v) => { disque = v; } } }, ['sauverSeance', 'adopterLaLecture', 'retirerLaCorrection', 'reglerLaCorrection', 'reglerLesCorrections', 'questionsDesCorrections']);
    b.base.questionsDeSaisie = { seance: null, liste: {} };
    await b.jouer('sauverSeance()');
    expect(disque.corrections).toEqual({ x1: { charge_kg: 90 } });
    expect(b.base.seance.corrections).toBe(undefined);
    b.base.seance = null; b.base.seanceLue = false; b.base.correctionsRetenues = {}; b.base.__r = { seance: disque, seanceLue: true };
    b.jouer('adopterLaLecture(__r)');
    const charge = () => b.base.seance.exercices[0].series[0].charge_kg, posees = [];
    expect([charge(), b.base.correctionsRelues, b.base.seance.corrections]).toEqual([80, true, undefined]);
    b.base.questionDeCorrection = () => ({ genre: 'hausse' }); b.base.poserQuestionDeSaisie = (i, j, mode) => posees.push(mode);
    expect([b.jouer('reglerLesCorrections()'), charge(), posees]).toEqual([0, 80, ['correction']]);
    b.base.questionDeCorrection = () => null;
    expect([b.jouer('reglerLesCorrections()'), charge(), Object.keys(b.base.correctionsRetenues)]).toEqual([1, 90, []]);
    expect(extraire('rendreSeance')).toMatch(/correctionsRelues = false;\s*if \(reglerLesCorrections\(\)\)/);
  });
  test('⚠️ C47-1 — la question posée voyage avec la correction : relue sans historique, elle attend toujours, rien ne s’écrit', async () => {
    let disque = null;
    const b = bac({ casesPerduesPar: () => [], seance: seance(), correctionsRetenues: { x1: { charge_kg: 180 } }, suppressionDifferee: null, seanceLue: true, fileLue: true, brouillonRetenu: false,
      CHAMP_DE_LA_QUESTION: { hausse: 'charge_kg' }, semerSeance: () => {}, questionsDeSaisie: { seance: null, liste: {} },
      questionDeCorrection: () => ({ genre: 'hausse', texte: '180 kg ?', boutons: [] }), Cache: { ecrireBrouillon: async (c, v) => { disque = JSON.parse(JSON.stringify(v)); } } },
    ['sauverSeance', 'adopterLaLecture', 'retirerLaCorrection', 'reglerLaCorrection', 'reglerLesCorrections', 'questionsDesCorrections',
      'poserQuestionDeSaisie', 'questionDe', 'cleDeQuestion', 'retirerQuestionDeSaisie']);
    b.jouer('reglerLesCorrections()'); await new Promise((r) => setTimeout(r));
    expect(disque.questions.x1.q.texte).toBe('180 kg ?');
    // Le compte revient : la mémoire est neuve, l’historique n’est pas là, la règle n’a rien à dire.
    Object.assign(b.base, { seance: null, seanceLue: false, correctionsRetenues: {}, questionsDeSaisie: { seance: null, liste: {} }, questionDeCorrection: () => null,
      __r: { seance: disque, seanceLue: true } });
    b.jouer('adopterLaLecture(__r)');
    const charge = () => b.base.seance.exercices[0].series[0].charge_kg;
    expect([b.jouer('reglerLesCorrections()'), charge(), b.jouer('questionDe(0, 0)').mode, b.base.seance.questions]).toEqual([0, 80, 'correction', undefined]);
    b.jouer('retirerQuestionDeSaisie(0, 0)');   // retapée : la question se refait sur la nouvelle valeur
    expect([b.jouer('reglerLesCorrections()'), charge()]).toEqual([1, 180]);
    expect(extraire('rendreSeance')).toMatch(/correctionsRelues && seance && !premiereLecture\(\)/);
  });
});

describe('RJA-1 — la création partie, la séance abandonnée', () => {
  const creation = () => Attente.poser([], { table: Attente.SESSIONS, op: 'upsert', id: 's1', creation: true, donnees: {} });
  const abandon = (f) => Attente.poser(f, { table: Attente.SESSIONS, op: Attente.SUPPRIMER, id: 's1' });
  test('⚠️ envoi parti : la suppression voyage, même après un geste de plus, même demandée deux fois', () => {
    let f = Attente.marquerParti(creation(), creation()[0].cle);
    f = Attente.poser(f, { table: Attente.SESSIONS, op: 'upsert', id: 's1', donnees: { titre: 'x' } });
    const partie = f[0];
    f = abandon(abandon(f));
    expect(f).toHaveLength(1);
    expect(f[0].op).toBe(Attente.SUPPRIMER);
    expect(Attente.apresSucces(f, partie)).toHaveLength(1);   // le succès de l'envoi d'avant ne l'emporte pas
  });
  test('jamais partie : rien ne voyage, comme avant', () => { expect(abandon(creation())).toEqual([]); });
  test('la vidange marque la création avant de l’envoyer', () => {
    expect(extraire('vidanger')).toMatch(/op\.table === Attente\.SESSIONS && op\.creation\)\) && !op\.parti/);
  });
});

test('⚠️ SEQ-8 — « Annuler » un essai garde le superset d’aujourd’hui, pas celui d’avant', () => {
  const depart = { exercise_slug: 'a', groupe_superset: 1, series: [{ id: 'q' }] };
  const s = { id: 's', exercices: [{ exercise_slug: 'b', series: [{ id: 'm' }], groupe_superset: null, essai_marche: { depart: 'a', origine: depart } },
    { exercise_slug: 'c', groupe_superset: 1, series: [{ id: 'c1' }] }, { exercise_slug: 'd', groupe_superset: 1, series: [{ id: 'd1' }] }] };
  const r = Seance.annulerEssaiMarche(s, 0);
  expect(r.exercices[0].exercise_slug).toBe('a');
  expect(r.exercices[0].groupe_superset || null).toBe(null);
});

describe('RJB — une photo ne part qu’avec sa séance', () => {
  const monter = () => {
    const j = { gardes: [], revoquees: [] };
    const b = bac({ photosFin: [{ url: 'a', seance: 's1' }, { url: 'b', seance: 's2' }], videoFin: null, userId: () => 'A', uuid: () => 'u',
      URL: { revokeObjectURL: (u) => j.revoquees.push(u) }, Cache: { lireBrouillon: async () => null, ecrireLot: async (m, l) => { l.forEach((x) => j.gardes.push(x.session_id + x.ordre)); } }, mediasSansPlace: [], toastRecap: null },
    ['viderPhotosFin', 'retirerPhotoFin', 'envoyerPhotosFin', 'entreeDePhoto', 'rangerLesMedias', 'poserLesMediasSansPlace']);
    return { b, j };
  };
  test('⚠️ « Terminer » rouvert garde les siennes ; l’envoi laisse celles d’une autre', async () => {
    const { b, j } = monter();
    b.jouer("viderPhotosFin('s1')");
    expect(b.base.photosFin.map((p) => p.url)).toEqual(['a']);
    const autre = monter();
    await autre.b.jouer("envoyerPhotosFin('s2')");
    expect(autre.j.gardes).toEqual(['s20']);
    expect(j.revoquees).toEqual(['b']);
  });
  test('⚠️ abandonner les oublie', () => { expect(extraire('abandonnerSeance')).toMatch(/viderPhotosFin\(\);/); });
});

test('⚠️ APP4-4 — supprimer la séance ouverte en correction la ferme', async () => {
  let brouillon = 1;
  const b = bac({ seance: { id: 's1', statut: 'terminee' }, chrono: null, correctionsRetenues: {}, attente: [], poser: async () => {},
    local: { seances: [{ id: 's1' }], series: [], records: [] }, Cache: { lireTout: async () => [], remplacerTout: async () => {}, supprimer: async () => {} }, mediasSansPlace: [], toastRecap: null,
    retirerLeBrouillonFini: async () => { brouillon = 0; } }, ['supprimerSeance', 'lireLesMedias', 'sortirLesMedias', 'poserLesMediasSansPlace']);
  await b.jouer("supprimerSeance('s1')");
  expect([b.base.seance, brouillon]).toEqual([null, 0]);
});

describe('SOC-2 — le groupe d’une personne ne reste pas à la suivante', () => {
  test('⚠️ la mémoire repart neuve (muet compris) et les trois endroits dessinés se vident', () => {
    document.body.innerHTML = '<div id="groupe-corps"><input value="secret"></div><div id="groupe-accueil">x</div><div id="groupe-seance">y</div>';
    const b = bac({ $: (id) => document.getElementById(id), grp: { muet: true, vue: {}, file: [1], moi: {} } }, ['groupeNeuf', 'oublierGroupe']);
    b.jouer('oublierGroupe()');
    expect(b.base.grp).toMatchObject({ muet: false, vue: null, moi: null });
    expect(document.body.textContent + document.querySelectorAll('input').length).toBe('0');
  });
  test('⚠️ une lecture partie pour le compte d’avant n’écrit rien chez le suivant', async () => {
    let rendre;
    const b = bac({ grp: { file: [], enCours: false, moi: null }, generation: 1, userId: () => 'A', rejeuDemande: false, envoyerFileGroupe: async () => {},
      Donnees: { groupeMoi: () => new Promise((r) => { rendre = r; }) } }, ['chargerGroupe']);
    b.jouer('function generationValide(g) { return g === generation; }');
    const p = b.jouer('chargerGroupe()'); await new Promise((r) => setTimeout(r));
    b.base.generation = 2; rendre({ id: 'groupe de A' }); await p;
    expect(b.base.grp.moi).toBe(null);
  });
  test('⚠️ le champ se refait vide quand la personne ou le groupe change, jamais sinon', () => {
    const Rendu = require('../../v2/js/rendu.js') || self.THRendu;
    const c = document.createElement('div'), api = Rendu.rendreGroupeVue ? Rendu : self.THRendu;
    const vue = (pour) => ({ mode: 'discussion', pour, retour: 'Séances', pastilles: [], muet: false, repos: null, rapides: [], messages: [], max: 280,
      surRetour() {}, surMuet() {}, surEnvoyer() {}, surChoisir() {} });
    api.rendreGroupeVue(c, vue('A g1'));
    c.querySelector('#groupe-texte').value = 'secret';
    api.rendreGroupeVue(c, vue('A g1'));
    expect(c.querySelector('#groupe-texte').value).toBe('secret');
    api.rendreGroupeVue(c, vue('B g2'));
    expect(c.querySelector('#groupe-texte').value).toBe('');
  });
});

describe('AND-3 — le téléphone ne reçoit plus les notifications du compte parti', () => {
  const monter = (base) => {
    const j = [];
    return { j, b: bac({ notifsOuvertes: () => true, envPush: () => ({}), Donnees: { quitterAppareilPush: base },
      Push: { abonnementActuel: async () => ({ endpoint: 'e' }), desabonner: async () => { j.push('desabonne'); } } }, ['quitterLesNotifications']) };
  };
  test('⚠️ sans réseau, ou au profit d’un autre compte : l’abonnement du navigateur tombe quand même', async () => {
    const x = monter(() => Promise.reject(new Error('hors ligne')));
    await x.b.jouer('quitterLesNotifications(true)');
    const y = monter(() => { throw new Error('jamais appelée'); });
    await y.b.jouer('quitterLesNotifications(false)');
    expect([x.j, y.j]).toEqual([['desabonne'], ['desabonne']]);
  });
  test('⚠️ une seule porte : « quitter » et « changement », jamais la session qui se termine seule', () => {
    const v = extraire('viderEtatDuCompte');
    expect(v).toMatch(/if \(pour === 'changement'\) \{[^}]*quitterLesNotifications\(false\)/);
    expect(v).toMatch(/if \(pour === 'quitter'\) \{\s*await quitterLesNotifications\(true\)/);
    expect(APP.match(/quitterLesNotifications\(/g)).toHaveLength(3);
  });
});

describe('PER-2, PER-3 — la page de fin n’est jamais perdue', () => {
  const monter = (o) => {
    const j = { disque: null, medias: [], rendus: 0, n: 0 };
    const b = bac(Object.assign({ seance: { id: 's1' }, photosFin: [], videoFin: null, PHOTOS_MAX: 4, CLE_PAGE_DE_FIN: 'f', feuille: { quoi: 'fin' }, rendreFeuille: () => { j.rendus++; },
      generation: 1, generationValide: () => true, userId: () => 'A', uuid: () => 'u' + (++j.n), local: { seances: [] }, Seance: { TERMINEE: 'terminee' }, mediasSansPlace: [], toastRecap: null, URL: { createObjectURL: (x) => 'url:' + x, revokeObjectURL() {} },
      Cache: { ecrireBrouillon: async (c, v) => { j.disque = v; }, lireBrouillon: async () => j.disque, ecrireLot: async (m, l) => { j.medias = l; } },
      Donnees: { reduirePhoto: () => new Promise((ok, non) => { j.finir = ok; j.rater = non; }) } }, o),
    ['ajouterPhotoFin', 'poserPhotoFin', 'retirerPhotoFin', 'redessinerLaFin', 'garderLaPageDeFin', 'reprendreLaPageDeFin', 'viderPhotosFin', 'envoyerPhotosFin', 'rangerLaPageRestee', 'entreeDePhoto', 'ceQuiNEstPasEcrit', 'oublierLaPageDeFin',
      'lireLesMedias', 'rangerLesMedias', 'sortirLesMedias', 'poserLesMediasSansPlace', 'phraseDesMediasEnMemoire']);
    return { b, j };
  };
  // 30/12/2026 — le téléphone plein à « Enregistrer » (delta 2026-12-30-fin-de-seance-et-editeur).
  const plein = async () => { throw new Error('plein'); };
  const unePhoto = async (sansPage) => {
    const { b, j } = monter(), ecrireLot = b.base.Cache.ecrireLot, ecrirePage = b.base.Cache.ecrireBrouillon;
    b.base.Cache.supprimer = async () => {}; b.base.Cache.lireTout = async () => j.medias; b.base.Modele = require('../../v2/js/modele.js') || self.THModele;
    if (sansPage) b.base.Cache.ecrireBrouillon = plein;
    const p = b.jouer("ajouterPhotoFin('brute', true)"); j.finir('petite'); await p;
    b.base.Cache.ecrireLot = plein;
    expect(await b.jouer("envoyerPhotosFin('s1')")).toBe(false);
    return { b, j, rendre: () => { b.base.Cache.ecrireLot = ecrireLot; b.base.Cache.ecrireBrouillon = ecrirePage; } };
  };
  test('⚠️ plein : la page de fin garde sa copie, une autre séance ne l’efface pas ; la photo partie, elle s’efface', async () => {
    const { b, j } = await unePhoto(false);
    expect((await b.jouer('lireLesMedias()')).map((m) => [m.id, m.session_id, m.copie_gardee])).toEqual([['u1', 's1', true]]);
    expect(b.jouer("phraseDesMediasEnMemoire('s1')")).toBe(null);
    b.base.seance = { id: 's2' }; await b.jouer('garderLaPageDeFin()'); await b.jouer('oublierLaPageDeFin()');
    expect(j.disque.seance).toBe('s1');
    b.base.seance = null; await b.jouer("sortirLesMedias(['u1'])");
    expect([j.disque, b.base.mediasSansPlace]).toEqual([null, []]);
  });
  test('⚠️ l’app rouverte range la photo d’une séance finie, sous le même identifiant ; jamais celle d’une séance inconnue', async () => {
    const { b, j, rendre } = await unePhoto(false);
    b.base.mediasSansPlace = []; b.base.seance = null; rendre();
    await b.jouer('reprendreLaPageDeFin()'); expect([j.medias, j.disque.seance]).toEqual([[], 's1']);
    b.base.local.seances = [{ id: 's1', statut: 'terminee' }];
    await b.jouer('reprendreLaPageDeFin()');
    expect([j.medias.map((m) => [m.id, m.session_id, m.blob, m.user_id]), j.disque]).toEqual([[['u1', 's1', 'petite', 'A']], null]);
  });
  test('⚠️ rien nulle part : la phrase le dit, « Quitter » ne promet pas, et la place revenue la range', async () => {
    const { b, j, rendre } = await unePhoto(true);
    expect(b.jouer("phraseDesMediasEnMemoire('s1')")).toBe('Ta photo n’est pas encore partie\u00a0: ne ferme pas l’app.');
    expect(b.jouer("phraseDesMediasEnMemoire('s2')")).toBe(null);
    expect(await b.jouer('garderLaPageDeFin(true)')).toEqual({ photos: 1, videos: 0 });
    const m = b.base.mediasSansPlace[0]; b.base.mediasSansPlace = [m, Object.assign({}, m, { id: 'x' })];
    expect(b.jouer("phraseDesMediasEnMemoire('s1')")).toBe('Tes photos ne sont pas encore parties\u00a0: ne ferme pas l’app.');
    b.base.mediasSansPlace = [m, Object.assign({}, m, { id: 'v', genre: 'video' })];
    expect(b.jouer("phraseDesMediasEnMemoire('s1')")).toBe('Ta photo et ta vidéo ne sont pas encore parties\u00a0: ne ferme pas l’app.');
    rendre(); expect(await b.jouer('rangerLesMedias(mediasSansPlace)')).toBe(true);
    expect([j.medias.length, b.base.mediasSansPlace]).toEqual([2, []]);
  });
  test('⚠️ choisie, elle est là tout de suite ; « Enregistrer » avant la réduction la garde telle quelle', async () => {
    const { b, j } = monter();
    b.jouer("ajouterPhotoFin('brute', true)");
    expect([b.base.photosFin.length, b.base.photosFin[0].url, j.rendus]).toEqual([1, null, 1]);
    await b.jouer("envoyerPhotosFin('s1')");
    expect(j.medias[0]).toMatchObject({ session_id: 's1', selfie: true, a_reduire: { fichier: 'brute' } });
    j.finir('petite'); await new Promise((r) => setTimeout(r));
    expect([j.disque, j.rendus]).toEqual([null, 1]);   // la réduction qui finit après ne ramène rien
  });
  test('une photo illisible le dit et ne part pas', async () => {
    const { b, j } = monter(); const p = b.jouer("ajouterPhotoFin('brute', false)");
    j.rater(new Error('x')); await p;
    expect(b.base.photosFin[0].illisible).toBe(true);
    await b.jouer("envoyerPhotosFin('s1')");
    expect(j.medias).toEqual([]);
  });
  test('⚠️ réduite, elle est sur le téléphone ; l’app rouverte la retrouve, pour SA séance seulement', async () => {
    const { b, j } = monter(); const p = b.jouer("ajouterPhotoFin('brute', true)");
    j.finir('petite'); await p;
    expect(j.disque).toMatchObject({ seance: 's1', photos: [{ blob: 'petite', selfie: true }] });
    b.base.photosFin = []; b.base.seance = { id: 's2' }; await b.jouer('reprendreLaPageDeFin()');
    expect(b.base.photosFin).toEqual([]);
    b.base.seance = { id: 's1' }; await b.jouer('reprendreLaPageDeFin()'); await new Promise((r) => setTimeout(r));
    expect(b.base.photosFin[0]).toMatchObject({ url: 'url:petite', selfie: true });
  });
  test('la vidéo choisie s’écrit au départ seulement, et revient', async () => {
    const v = { etape: 'choix', seance: 's1', fichier: 'film', duree: 40, debut: 5, fin: 20 };
    const { b, j } = monter({ videoFin: v });
    await b.jouer('garderLaPageDeFin()'); expect(j.disque).toBe(null);
    await b.jouer('garderLaPageDeFin(true)'); b.base.videoFin = null; await b.jouer('reprendreLaPageDeFin()');
    expect(b.base.videoFin).toMatchObject({ etape: 'choix', fichier: 'film', debut: 5, fin: 20, url: 'url:film', seance: 's1' });
  });
  test('⚠️ C47-2 — téléphone plein : ce qui n’est pas écrit se dit, les photos passent sans la vidéo', async () => {
    const photo = (n) => ({ fichier: n, blob: n, seance: 's1' });
    const { b, j } = monter({ photosFin: [photo('a'), photo('b')], videoFin: { etape: 'choix', seance: 's1', fichier: 'film' } });
    const ecrire = b.base.Cache.ecrireBrouillon;
    b.base.Cache.ecrireBrouillon = async (c, v) => { if (v && v.video) throw new Error('plein'); return ecrire(c, v); };
    expect(await b.jouer('garderLaPageDeFin(true)')).toEqual({ photos: 0, videos: 1 });
    expect(j.disque.photos).toHaveLength(2);
    j.disque.photos.pop(); b.base.Cache.ecrireBrouillon = async () => { throw new Error('plein'); };
    expect(await b.jouer('garderLaPageDeFin(true)')).toEqual({ photos: 1, videos: 1 });
  });
});

describe('PER-3, PER-4 — ce que dit la fenêtre', () => {
  const S = [{ table: 'sessions', id: 's1' }];
  test('⚠️ une séance en cours ouvre la fenêtre et fait le titre ; le reste a sa ligne', () => {
    expect(Quitter.fenetreDeSortie([], false, 0, null, { seance: true })).toMatchObject({ titre: 'Ta séance n’est pas terminée.',
      aide: 'Gardée ici, tu la retrouveras à ta prochaine connexion sur ce téléphone.', perte: 'L’effacer de ce téléphone : ce qui n’est pas coché sera perdu.' });
    expect(Quitter.fenetreDeSortie([], false, 0, null, { seance: true, photos: 1 }).aussi).toEqual(['Et 1 photo pas encore envoyée.']);
    expect(Quitter.fenetreDeSortie([], false, 0, null, { seance: true, photos: 1, pasGardes: { photos: 1, videos: 0 } }).aussi)
      .toEqual(['Et 1 photo pas encore envoyée.', 'Pas assez de place ici pour 1 photo\u00a0: elle ne sera pas gardée.']);
    expect(Quitter.fenetreDeSortie(S, false, 0, null, { seance: true }).aussi).toEqual(['Et ce qui n’est pas encore coché dans ta séance en cours.']);
  });
  test('⚠️ ce qui attend pour un autre compte se compte à part, une seule fois', () => {
    const liste = [{ magasin: 'meta', cle: 'p', dit: 'changement' }, { magasin: 'meta', cle: 'q' }, { magasin: 'brouillon', cle: 'g', dit: 'changement' },
      { magasin: 'brouillon', cle: 'seance', dit: 'seance' }, { magasin: 'brouillon', cle: 'c' }];
    const gardes = { A: { 'brouillon:seance': { id: 's1' }, 'brouillon:c': { s1: ['x'] }, 'meta:p': { phase: 'seche' }, 'meta:q': { id: 'A' }, 'brouillon:g': [1, 2] } };
    expect(Quitter.pourUnAutreCompte({ A: S }, gardes, liste)).toEqual({ seances: 1, changements: 3 });
    expect(Quitter.pourUnAutreCompte(null, null, liste)).toEqual({ seances: 0, changements: 0 });
  });
});

test('⚠️ PER-3 — la séance gardée ici, terminée ailleurs : l’app le dit ; pas si un geste d’ici attend encore', () => {
  const jouer = (statut, touchees) => {
    const j = [];
    const b = bac({ seance: { id: 's1', statut: 'en_cours' }, enEdition: () => false, seancesTouchees: () => touchees || {}, local: { seances: [{ id: 's1', statut }] },
      $: () => ({ hidden: true }), ouvrirVoile: () => {}, Rendu: { rendreFeuilleConfirmer: (c, v) => j.push(v.titre) } }, ['direLaSeanceTermineeAilleurs']);
    b.jouer('direLaSeanceTermineeAilleurs()'); return j;
  };
  expect(jouer('terminee')).toEqual(['Cette séance est déjà terminée']);
  expect(jouer('en_cours')).toEqual([]);
  expect(jouer('terminee', { s1: 'upsert' })).toEqual([]);
});
