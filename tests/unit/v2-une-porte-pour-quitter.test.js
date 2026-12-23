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
    setTimeout, Attente, Seance, Sync, Quitter, texteErreur: String, demanderLaMain: () => false }, etat);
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
  test('⚠️ une séance passée en correction est gardée avec le compte ; une séance en cours, non', () => {
    const b = bac({ CLE_PROFIL_ENVOI: 'p', CLE_PROFIL: 'q', CLE_FILE_GROUPE: 'g', CLE_CONNUES: 'c', Profil: { lireEnAttente: () => null },
      Social: { fileDeMessages: () => [] } }, ['gardesDuCompte', 'preparerGardesDuCompte']);
    const lues = JSON.parse(b.jouer('JSON.stringify(gardesDuCompte())')).map((x) => x.magasin + ':' + x.cle);
    expect(lues).toEqual(expect.arrayContaining(['brouillon:seance', 'brouillon:c']));
    b.base.__v = { 'brouillon:seance': { id: 's1', statut: Seance.TERMINEE }, 'brouillon:c': { s1: ['x'] } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject({ 'brouillon:seance': { id: 's1' }, 'brouillon:c': { s1: ['x'] } });
    b.base.__v = { 'brouillon:seance': { id: 's1', statut: 'en_cours' }, 'brouillon:c': { s1: ['x'] } };
    expect(b.jouer('preparerGardesDuCompte(__v)')).toMatchObject({ 'brouillon:seance': null, 'brouillon:c': null });
  });
  test('⚠️ le téléphone refuse de garder : on ne quitte pas, la session reste', async () => {
    const j = [];
    const b = bac({ Cache: { changerDeCompte: () => Promise.reject(new Error('plein')) }, Auth: { deconnecter: () => j.push('jeton') }, racine: {}, departs: 0,
      idUtilisateur: () => 'A', arreterLEntree: () => j.push('dit'), rendreEntree: () => j.push('connexion') }, ['deconnecter', 'viderEtatDuCompte']);
    await b.jouer('deconnecter()');
    expect(j).toEqual(['dit']);
  });
  test('⚠️ « Tout effacer » que le téléphone refuse se dit sur l’écran de connexion', async () => {
    const noeuds = {};
    const b = bac({ Cache: { viderTout: () => Promise.reject(new Error('panne')) }, racine: {}, departs: 0, idUtilisateur: () => 'A', PHRASE_PAS_EFFACE: 'pas effacé',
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
    const b = bac({ seance: seance(), correctionsRetenues: { x1: { charge_kg: 180 } }, enEdition: () => false },
      ['validerSerie', 'retirerLaCorrection', 'appliquerCorrectionsRetenues', 'avecLesCorrections']);
    await b.jouer('validerSerie(0, 0)');
    expect(b.base.seance.exercices[0].series[0]).toMatchObject({ charge_kg: 180, validee_a: null });
    b.base.seance = seance({ charge_kg: 82.5 });   // retapée, revalidée
    b.jouer('appliquerCorrectionsRetenues()');
    expect(b.base.seance.exercices[0].series[0].charge_kg).toBe(82.5);
  });
  test('⚠️ REN1-4 — la correction tapée part avec le brouillon et revient avec lui', async () => {
    let disque = null;
    const b = bac({ seance: seance(), correctionsRetenues: { x1: { charge_kg: 90 } }, suppressionDifferee: null, seanceLue: true, fileLue: true, brouillonRetenu: false,
      Cache: { ecrireBrouillon: async (c, v) => { disque = v; } } }, ['sauverSeance', 'adopterLaLecture', 'avecLesCorrections']);
    await b.jouer('sauverSeance()');
    expect(disque.corrections).toEqual({ x1: { charge_kg: 90 } });
    expect(b.base.seance.corrections).toBe(undefined);
    b.base.seance = null; b.base.seanceLue = false; b.base.__r = { seance: disque, seanceLue: true };
    b.jouer('adopterLaLecture(__r)');
    expect(b.base.seance.exercices[0].series[0].charge_kg).toBe(90);
    expect(b.base.seance.corrections).toBe(undefined);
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
      URL: { revokeObjectURL: (u) => j.revoquees.push(u) }, Cache: { ecrireLot: async (m, l) => { l.forEach((x) => j.gardes.push(x.session_id + x.ordre)); } } },
    ['viderPhotosFin', 'envoyerPhotosFin']);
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
    local: { seances: [{ id: 's1' }], series: [], records: [] }, Cache: { lireTout: async () => [], remplacerTout: async () => {}, supprimer: async () => {} },
    retirerLeBrouillonFini: async () => { brouillon = 0; } }, ['supprimerSeance']);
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
