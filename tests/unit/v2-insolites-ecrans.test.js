// tests/unit/v2-insolites-ecrans.test.js
//
// 24/12/2026 — LES SUCCÈS INSOLITES À L'ÉCRAN ET DANS LA FILE. Les règles sont jugées dans `v2-insolites.test.js` ; ici, les VRAIES fonctions d'app.js (`aide-bac-app.js`)
// avec le vrai rendu : gagner à « Terminer », retourner une carte, porter un titre, et ce qui s'écrit. Une fenêtre qui lit seulement n'écrit rien, un jeu éteint ne montre
// rien, un secret ne se lit pas dans la page.

global.self = global;
['modele', 'profil', 'periode', 'moteur', 'semaine', 'routines', 'generateur', 'salles', 'seance', 'bilan', 'attente', 'routeur', 'jeu', 'social', 'rendu'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = global.THModele, Rendu = global.THRendu, A = global.THAttente, R = global.THRouteur;
const Faits = require('../../v2/js/faits.js');
const I = require('../../v2/js/insolites.js');
const T = require('../../v2/js/insolites-textes.js');
const { bac } = require('./aide-bac-app.js');

const FONCTIONS = ['relireInsolites', 'garderInsolites', 'insolitesEnFile', 'envoyerInsolites', 'poserInsolites', 'marquerLus', 'gagnerLesInsolites', 'texteInsolite', 'insoliteDuRecap',
  'insoliteDuGroupe', 'ouvrirInsolites', 'insolitesPermis', 'collectionDesInsolites', 'motDeLaPorteInsolites', 'motDeLaTuileNiveau', 'rendreInsolites', 'dessinerInsolites', 'retournerLaCarte', 'ouvrirLaCarte',
  'ouvrirFicheInsolite', 'rendreCompteur', 'nomsDesTitres', 'nomDuTitrePorte', 'motDeLaPorteTitres', 'compterLesTitres', 'poserLesTitres', 'rendreTitres', 'dessinerTitres',
  'choisirLeTitre', 'publierJeu', 'horsDuMateriel'];
const FICHES = require('./fixtures/catalogue-insolites.json'), INDEX = {};   // le vrai catalogue, les colonnes que les règles lisent
FICHES.forEach((f) => { INDEX[f.slug] = f; });
const ETAT = { niveau: { niveau: 83, omega: null }, titre: 'polyvalent', succes: { ids: [], nombre: 3, points: 30 }, muscles: {} };
// Une séance de musculation d'une heure : `faites` = [[exercice, combien de séries]].
const seance = (id, jour, faites) => ({ id, statut: 'terminee', debut: jour + 'T17:00:00Z', fin: jour + 'T18:00:00Z', salle: null, gestes: [], faites });
const lire = (n) => n.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const tour = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

// L'app en petit : le vrai code, une mémoire, une file (`envois`), et des tâches qu'on avance à la main (`avancer`).
function app(o) {
  document.body.innerHTML = '<div id="jeu-insolites"></div><div id="jeu-compteur"></div><div id="jeu-titres"></div><div id="feuille-contenu"></div>';
  const envois = [], taches = [], publies = [], a = {};
  const v = Object.assign({
    Object, Array, String, Number, Math, Date, Promise, JSON, console: { warn: (...x) => { a.averti = x; } },
    Insolites: I, Textes: T, Rendu, Modele: M, Moteur: global.THMoteur, Profil: global.THProfil, Social: global.THSocial, Attente: A, Routeur: R,
    Jeu: { titresEtCadresDetailles: () => ({ titres: [{ cle: 'polyvalent', niveau: 20, obtenu: true, manque: null }, { cle: 'athlete', niveau: 30, obtenu: false, manque: { cle: 'tronc', niveau: 22 } }] }) },
    allume: true, sobre: false, ecrit: true, CLE_INSOLITES: 'insolites', garde: null,
    Cache: { peutEnvoyer: () => v.ecrit, ecrireBrouillon: (cle, x) => { v.garde = [cle, x]; return Promise.resolve(); } },
    local: { insolites: [], insolitesLus: true, sallesPerso: [] }, attente: [], profil: { username: 'nom', materiel: null }, lectureDuCompte: { faite: true }, niveauSeancesCompletes: true,
    faits: Faits.creer(), seances: [],
    visiteInsolites: null, compteTitres: null, feuilleProfil: null, recap: null, ecranCourant: 'jeu',
    jeuAllume: () => v.allume, jeuVisible: () => v.allume && !v.sobre, userId: () => 'moi', uuid: () => 'e' + envois.length, etatDuJeuCourant: () => ETAT,
    poser: async (e) => { envois.push(e); }, $: (id) => document.getElementById(id), setTimeout: (f) => { taches.push(f); }, texteErreur: (e) => String(e && e.message),
    corpus: () => { const s = v.seances; return { seances: s, series: [], exercices: FICHES, journal: [], catalogue: () => INDEX, seriesDe: (id) => series(s.filter((x) => x.id === id)[0]) }; },
    montrer: (e) => { v.ecranCourant = e; }, allerA: (vue) => { a.route = vue; }, ouvrirVueDuJeu: (vue, rendre) => { a.route = vue; rendre(); },
    ouvrirFeuilleProfil: () => v.feuilleProfil(document.getElementById('feuille-contenu')), rendreJeu: () => { a.accueils = (a.accueils || 0) + 1; a.api.compterLesTitres(); },
    rendreProgression: (x) => { a.progression = x; }, oublierRecap: () => { v.recap = null; },
    demanderLaMain: () => !v.ecrit, poserProfil: (c) => { v.profil = Object.assign({}, v.profil, c); publies.push(c); return Promise.resolve(); }
  }, o);
  const series = (s) => (s ? s.faites : []).reduce((l, [slug, fois, champs]) => l.concat(Array.from({ length: fois }, (x, i) =>
    Object.assign({ id: s.id + '-' + (l.length + i), session_id: s.id, exercise_slug: slug, type_serie: 'travail', charge_kg: 60, reps: 8, rang: l.length + i + 1, validee_a: s.debut }, champs))), []);
  return Object.assign(a, { v, envois, publies, api: bac(v, FONCTIONS), avancer: () => { let n = 0; while (taches.length && n++ < 500) taches.shift()(); return n; },
    ecran: (id) => document.getElementById(id), lignes: () => v.local.insolites });
}
const ligne = (cle, lu, le) => ({ cle, gagne_le: le || '2026-12-26', lu: !!lu });

describe('à « Terminer »', () => {
  const S = [seance('a', '2026-12-26', [['developpe_couche_barre', 3]]), seance('b', '2026-12-28', [['developpe_couche_barre', 3], ['shrug_haltere', 3]])];

  test('ce que la séance gagne se garde face cachée, part en une entrée, et revient dans l’ordre', async () => {
    const a = app({ seances: S });
    const gains = await a.api.gagnerLesInsolites(S[1], false);
    expect(gains).toEqual(['comme_un_lundi', 'bof']);   // le 28/12 est un lundi ; la première heure est à la séance d'avant : déjà lue, sans annonce
    expect(a.lignes()).toHaveLength(3);
    expect(a.lignes()).toEqual(expect.arrayContaining([ligne('bof', false, '2026-12-28'), ligne('comme_un_lundi', false, '2026-12-28'), ligne('compteur_1', true, '2026-12-26')]));
    expect(a.envois).toHaveLength(1);
    expect(a.envois[0]).toMatchObject({ table: A.INSOLITES, op: A.UPSERT });
    expect(a.envois[0].donnees.every((l) => l.user_id === 'moi' && Object.keys(l).sort().join() === 'cle,gagne_le,lu,user_id')).toBe(true);
    expect(a.v.garde).toEqual(['insolites', { lignes: a.lignes(), lus: true }]);
    expect(await a.api.gagnerLesInsolites(S[1], false)).toEqual([]);   // une fois pour toutes
    expect(a.envois).toHaveLength(1);
  });

  test('tant que tout le compte n’est pas lu : ce que dit la séance seule, ni heures ni cumuls', async () => {
    for (const plus of [{ lectureDuCompte: { faite: false } }, { local: { insolites: [], insolitesLus: false, sallesPerso: [] } }]) {
      const a = app(Object.assign({ seances: S }, plus));
      expect(await a.api.gagnerLesInsolites(S[1], false)).toEqual(['comme_un_lundi', 'bof']);
      expect(a.lignes().some((l) => l.cle.indexOf('compteur_') === 0)).toBe(false);
    }
  });

  test('jeu éteint : rien ; « Faits seulement » : on gagne, face cachée', async () => {
    const e = app({ seances: S, allume: false });
    expect([await e.api.gagnerLesInsolites(S[1], false), e.envois, e.lignes()]).toEqual([[], [], []]);
    const f = app({ seances: S, sobre: true });
    expect(await f.api.gagnerLesInsolites(S[1], false)).toHaveLength(2);
  });

  test('⚠️ une règle qui casse ne retient jamais « Terminer »', async () => {
    const a = app({ seances: S, faits: { lectureDesInsolites: () => { throw new Error('cassé'); } } });
    expect(await a.api.gagnerLesInsolites(S[1], false)).toEqual([]);
    expect(a.averti).toBeTruthy();
  });

  test('une fenêtre qui lit seulement : rien ne se garde, rien ne part', async () => {
    const a = app({ seances: S, ecrit: false });
    await a.api.gagnerLesInsolites(S[1], false);
    expect([a.lignes(), a.envois, a.v.garde]).toEqual([[], [], null]);
  });
});

describe('le récap de la séance', () => {
  const dessine = (insolite) => {
    const c = document.createElement('div');
    Rendu.rendreRecap(c, { recap: { titre: 'Jambes', debut: '2026-12-28T17:00:00Z', fin: '2026-12-28T18:00:00Z', duree_min: 60, series: 3, volume_texte: '1 t', exercices: 1, records: [],
      phraseVolume: '1 t soulevée.' }, jeu: null, insolite, surFermer() {}, surVoir() {} });
    return c;
  };

  test('une seule blague, lue une fois montrée ; les autres attendent, et le bouton y mène', async () => {
    const a = app({ local: { insolites: [ligne('bof'), ligne('comme_un_lundi'), ligne('compteur_5'), ligne('titre_lourde')], insolitesLus: true, sallesPerso: [] }, recap: { insolite: 'bof' } });
    const vue = a.api.insoliteDuRecap(), c = dessine(vue);
    const bloc = c.querySelector('.in-recap');
    expect(lire(bloc)).toBe('Insolite Bof On t’a donné des kilos. Tu as haussé les épaules. Et 2 autres à retourner'.replace(/Insolite Bof On/, 'InsoliteBofOn').replace('épaules. Et', 'épaules.Et'));
    expect(bloc.compareDocumentPosition(c.querySelector('.recap-detail')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();   // avant « Détail », donc visible
    expect(a.lignes().filter((l) => l.lu).map((l) => l.cle)).toEqual(['bof']);
    a.api.insoliteDuRecap();   // le récap se redessine : rien de plus ne part
    await tour();
    expect(a.envois.map((e) => e.donnees.map((l) => l.cle + l.lu))).toEqual([['boftrue']]);
    bloc.querySelector('button').click();
    expect([a.route, a.v.recap, a.v.ecranCourant]).toEqual([R.INSOLITES, null, 'insolites']);
  });

  test('une marche se dit « Au compteur » ; la dernière carte n’a pas de bouton ; au singulier « 1 autre »', () => {
    const a = app({ local: { insolites: [ligne('compteur_12')], insolitesLus: true, sallesPerso: [] }, recap: { insolite: 'compteur_12' } });
    const b = dessine(a.api.insoliteDuRecap()).querySelector('.in-recap');
    expect(lire(b)).toMatch(/^12 hAu compteurTour du cadran/);
    expect(b.querySelector('button')).toBeNull();
    const s = app({ local: { insolites: [ligne('bof'), ligne('trois_sept')], insolitesLus: true, sallesPerso: [] }, recap: { insolite: 'bof' } });
    expect(lire(dessine(s.api.insoliteDuRecap()).querySelector('.in-recap button'))).toBe('Et 1 autre à retourner');
  });

  test('rien : jeu éteint, « Faits seulement », séance sans gain ; et jamais sur l’écran d’avant « Terminer »', () => {
    const l = () => ({ insolites: [ligne('bof')], insolitesLus: true, sallesPerso: [] });
    expect(app({ local: l(), recap: { insolite: 'bof' }, allume: false }).api.insoliteDuRecap()).toBeNull();
    const sobre = app({ local: l(), recap: { insolite: 'bof' }, sobre: true });
    expect([sobre.api.insoliteDuRecap(), sobre.lignes()[0].lu]).toEqual([null, false]);   // elle attend toujours
    expect(app({ local: l(), recap: { insolite: null } }).api.insoliteDuRecap()).toBeNull();
    expect(dessine(null).querySelector('.in-recap')).toBeNull();
  });
});

describe('« Haltère ego », au récap du groupe', () => {
  const DEUX = [{ moi: true, series: 3 }, { moi: false, series: 2 }];
  test('gagné et lu en se montrant, une seule fois ; le bloc reste tant que ce récap est ouvert', async () => {
    const a = app(), v = { le: '2026-12-26T18:00:00Z' };
    const b = a.api.insoliteDuGroupe(v, DEUX);
    expect([b.texte.nom, b.reste]).toEqual(['Haltère ego', 0]);
    expect(a.lignes()).toEqual([ligne('haltere_ego', true)]);
    expect(a.api.insoliteDuGroupe(v, DEUX).texte.nom).toBe('Haltère ego');   // il se redessine
    await tour();
    expect(a.envois).toHaveLength(1);
    expect(a.api.insoliteDuGroupe({ le: '2026-12-27T18:00:00Z' }, DEUX)).toBeNull();   // un autre récap : déjà gagné
  });
  test.each([['seul', [{ moi: true, series: 3 }], {}, {}], ['sans série à soi', [{ moi: true, series: 0 }, { moi: false, series: 2 }], {}, {}],
    ['un récap d’avant la sortie', DEUX, { le: '2026-10-01T18:00:00Z' }, {}], ['jeu éteint', DEUX, {}, { allume: false }], ['une fenêtre qui lit seulement', DEUX, {}, { ecrit: false }]])('%s : rien', (nom, membres, v, o) => {
    const a = app(o);
    expect([a.api.insoliteDuGroupe(Object.assign({ le: '2026-12-26T18:00:00Z' }, v), membres), a.lignes()]).toEqual([null, []]);
  });
});

describe('la collection', () => {
  const GAINS = [ligne('squat_legal', true, '2026-12-30'), ligne('bof', false, '2027-01-04'), ligne('double_file', false, '2026-12-25'), ligne('compteur_1', false, '2026-12-26'), ligne('indecision', false, '2027-01-04')];
  const ouvrir = (o) => { const a = app(Object.assign({ local: { insolites: GAINS, insolitesLus: true, sallesPerso: [] }, seances: [seance('a', '2026-12-26', [['developpe_couche_barre', 3]])] }, o)); a.api.rendreInsolites(); return a; };
  const cartes = (a) => Array.from(a.ecran('jeu-insolites').querySelectorAll('.in-carte'));

  test('les cartes à retourner d’abord, la plus récente devant ; puis le compteur, les grilles et ce qui reste', () => {
    const a = ouvrir(), e = a.ecran('jeu-insolites');
    expect(lire(e.querySelector('.j-entete'))).toBe('Insolites3 sur 35');   // retournés ou non ; les surprises et les heures n'y comptent pas
    expect(cartes(a).map((c) => c.getAttribute('aria-label') + ' ' + lire(c))).toEqual(Array(4).fill('Retourner la carte ?Touche pour retourner'));
    expect(lire(e.querySelector('#jeu-porte-compteur'))).toBe('Au compteur1 h›');
    expect(Array.from(e.querySelectorAll('.in-tete')).map(lire)).toEqual(['À faire un jour2 sur 25', 'À deviner1 sur 10']);
    expect(e.querySelector('.in-surprises')).toBeNull();   // gagnée, mais pas encore retournée
    expect(lire(e)).toContain('Et quelques surprises, dont on ne dit rien.');
  });

  test('⚠️ face cachée, un secret ou une surprise ne se lit nulle part dans la page', () => {
    const page = ouvrir().ecran('jeu-insolites').innerHTML;
    T.INSOLITES.filter((x) => x.famille !== 'visible').forEach((x) => [x.nom, x.blague, x.condition].concat(x.devinette || [], x.indice || []).forEach((t) => expect(page).not.toContain(t)));
    T.INSOLITES.filter((x) => x.famille === 'visible' && x.cle !== 'squat_legal').forEach((x) => expect(page).not.toContain(x.blague));   // la blague est la récompense
  });

  test('retourner : le nom, la blague, la date ; elle reste à sa place, garde le focus, et part « lue » une fois', async () => {
    const a = ouvrir();
    cartes(a)[1].click();   // le 4 janvier : Indécision, puis Bof, le plus courant
    const c = cartes(a)[1];
    expect(document.activeElement).toBe(c);
    expect([c.className, c.getAttribute('aria-label')]).toEqual(['in-carte vue neuve', null]);
    expect(Array.from(c.children).slice(1).map(lire)).toEqual(['Bof', 'On t’a donné des kilos. Tu as haussé les épaules.', '4 janv. 2027']);
    cartes(a)[0].click();
    expect(cartes(a).map((x) => x.className)).toEqual(['in-carte vue neuve', 'in-carte vue', 'in-carte', 'in-carte']);   // une seule s'anime
    await tour();
    expect(a.envois.map((e) => e.donnees.map((l) => [l.cle, l.lu]))).toEqual([[['bof', true]], [['indecision', true]]]);
    expect(a.v.garde[1].lignes.filter((l) => l.lu)).toHaveLength(3);
    a.v.ecranCourant = 'jeu';
    a.api.rendreInsolites();   // une autre visite : elles ont rejoint leur grille
    expect(cartes(a)).toHaveLength(2);
  });

  test('retouchée, elle ouvre sa fiche ; une marche d’heures ouvre « Au compteur »', () => {
    const a = ouvrir();
    cartes(a)[1].click();
    cartes(a)[1].click();
    expect(lire(a.ecran('feuille-contenu'))).toMatch(/^BofOn t’a donné des kilos/);
    const heure = cartes(a).length - 2;   // la surprise de Noël est la plus ancienne
    cartes(a)[heure].click();
    expect(cartes(a)[heure].textContent).toContain('Première heure');
    cartes(a)[heure].click();
    expect(a.route).toBe(R.COMPTEUR);
  });

  test('une synchronisation apporte une carte pendant la visite : elle s’ajoute, les autres ne bougent pas', () => {
    const a = ouvrir();
    cartes(a)[0].click();
    a.v.local.insolites = a.lignes().concat(ligne('chat_noir', false, '2026-11-13'));
    a.api.rendreInsolites();
    expect(cartes(a).map((c) => c.className)).toEqual(['in-carte vue', 'in-carte', 'in-carte', 'in-carte', 'in-carte']);
  });

  test('une fenêtre qui lit seulement : la carte se retourne, rien ne s’écrit', async () => {
    const a = ouvrir({ ecrit: false });
    cartes(a)[0].click();
    await tour();
    expect([cartes(a)[0].className, a.envois, a.v.garde]).toEqual(['in-carte vue neuve', [], null]);
  });

  test('ce que le matériel ne permet pas : à la fin, replié, hors du compte, et il reste comme on l’a laissé', () => {
    const a = ouvrir({ local: { insolites: [], insolitesLus: true, sallesPerso: [] }, profil: { materiel: 'maison_minimal' } });
    let d = a.ecran('jeu-insolites').querySelector('details');
    expect(d.open).toBe(false);
    expect(lire(d.querySelector('summary'))).toMatch(/^Les \d+ autresIls demandent un autre matériel que le tien\. Si tu en fais un quand même, il est à toi\.$/);
    expect(d.textContent).toContain('Ça roule, ma poulie');
    d.open = true;
    d.dispatchEvent(new Event('toggle'));
    a.api.dessinerInsolites();
    expect(a.ecran('jeu-insolites').querySelector('details').open).toBe(true);
  });

  test('les mots des portes de l’accueil', () => {
    expect(ouvrir().api.motDeLaPorteInsolites()).toBe('4 à retourner');
    // 25/12/2026 — la tuile « Niveau » du Profil le dit aussi, dès le premier écran.
    expect(ouvrir().api.motDeLaTuileNiveau()).toBe('4 cartes à retourner');
    expect(app({ local: { insolites: [ligne('bof')] } }).api.motDeLaTuileNiveau()).toBe('1 carte à retourner');
    expect(app({ local: { insolites: [ligne('bof', true)] } }).api.motDeLaTuileNiveau()).toBe('Mon niveau, mes succès');
    expect(app({ local: { insolites: [ligne('bof', true)], insolitesLus: true, sallesPerso: [] }, corpus: () => ({ catalogue: () => ({}) }) }).api.motDeLaPorteInsolites()).toBe('1 sur 35');   // pas de catalogue : tout
    expect(app({ local: { insolites: [ligne('titre_lourde'), ligne('bof')] } }).api.motDeLaPorteTitres(ETAT)).toBe('1 nouveau');
    expect(app({ local: { insolites: [ligne('titre_lourde'), ligne('titre_reps')] } }).api.motDeLaPorteTitres(ETAT)).toBe('2 nouveaux');
    expect(app().api.motDeLaPorteTitres(ETAT)).toBe('Polyvalent');
    expect(app().api.motDeLaPorteTitres(Object.assign({}, ETAT, { titre: null }))).toBe('');
  });
});

describe('la fiche d’une case', () => {
  const fiche = (c) => { const a = app(); a.api.ouvrirFicheInsolite(Object.assign({ le: null, fait: null }, c)); return a.ecran('feuille-contenu'); };
  const visible = { cle: 'galere', famille: 'visible', etat: 'non' }, secret = { cle: 'bof', famille: 'secret', etat: 'non' };
  test.each([
    ['visible, pas gagné', visible, 'Galère Ramer sur un rameur. La blague se lit quand on le gagne.'],
    ['visible, déjà fait un jour', Object.assign({}, visible, { fait: '2026-01-21' }), 'Galère Ramer sur un rameur. Déjà fait le 21 janv. 2026. La prochaine fois compte.'],
    ['visible, gagné', Object.assign({}, visible, { etat: 'gagne', le: '2026-12-26' }), 'Galère Tu as ramé. La mer n’est toujours pas venue. Ramer sur un rameur. Gagné le 26 déc. 2026.'],
    ['face cachée', Object.assign({}, visible, { etat: 'cachee', le: '2026-12-26' }), '? Galère C’est gagné. Retourne la carte, en haut de ta collection.'],
    ['un secret trouvé', Object.assign({}, secret, { etat: 'gagne', le: '2026-12-26' }), 'Bof On t’a donné des kilos. Tu as haussé les épaules. Des shrugs. Trouvé le 26 déc. 2026.'],
    ['un secret face cachée', Object.assign({}, secret, { etat: 'cachee', le: '2026-12-26' }), '? Un secret C’est gagné. Retourne la carte, en haut de ta collection.']
  ])('%s', (nom, c, dit) => {
    expect(Array.from(fiche(c).querySelector('.in-fiche').children).map(lire).filter(Boolean).join(' ')).toBe(dit);
  });
  test('un secret donne deux indices, l’un après l’autre, jamais la réponse ni la date', () => {
    const f = fiche(Object.assign({}, secret, { fait: true })), b = f.querySelector('button');
    expect(f.innerHTML).not.toMatch(/Bof|shrug|Un mouvement d’épaules|déjà fait/i);
    b.click();
    expect(document.activeElement.textContent).toMatch(/^Deuxième indice\s: Un mouvement d’épaules\.$/);   // il prend la place du bouton, et son focus
    expect(f.querySelector('button')).toBeNull();
    expect(lire(f)).toMatch(/Quand on ne sait pas quoi répondre\..*Tu l’as déjà fait un jour\. La prochaine fois compte\.$/);
    expect(f.innerHTML).not.toMatch(/Bof|shrug/i);
  });
});

describe('au compteur', () => {
  test('le total, les marches de la plus haute à la plus basse, la carte qui ne se gagne pas ; les lire les retourne', async () => {
    const S = [1, 2, 3, 4, 5].map((n) => seance('s' + n, '2026-12-0' + n, [['squat_barre', 3]]));
    const a = app({ seances: S, local: { insolites: [ligne('compteur_1', true, '2026-12-01'), ligne('compteur_5', false, '2026-12-05')], insolitesLus: true, sallesPerso: [] } });
    a.api.rendreCompteur();
    const e = a.ecran('jeu-compteur');
    expect(lire(e.querySelector('.j-entete'))).toBe('Au compteurdepuis le 1er déc. 2026');
    expect(lire(e.querySelector('.in-total'))).toBe('5 hde musculation, mises bout à bout.');
    expect(Array.from(e.querySelectorAll('.in-marches .in-nom')).map(lire)).toEqual(['Meuble en kit', 'Première heure']);
    expect(e.textContent).toContain('La prochaine marche ne se montre pas.');
    expect(lire(e)).not.toMatch(/12 h|Tour du cadran/);   // ⚠️ ni son nom, ni son chiffre : rien ne pousse à rester
    expect(lire(e.querySelector('.in-impossible'))).toMatch(/^Douze heures d’affiléeNe se gagne pas/);
    await tour();
    expect(a.envois.map((x) => x.donnees.map((l) => l.cle))).toEqual([['compteur_5']]);
  });
  test('toutes les séances effacées : les marches gagnées restent, avec leur date, et l’écran ne dit pas « depuis le » sans jour', () => {
    const a = app({ local: { insolites: [ligne('compteur_1', true, '2026-12-01')], insolitesLus: true, sallesPerso: [] } });
    a.api.rendreCompteur();
    const e = a.ecran('jeu-compteur');
    expect(lire(e.querySelector('.j-entete'))).toBe('Au compteur');
    expect(lire(e.querySelector('.in-marches'))).toMatch(/Première heure.*1er déc\. 2026$/);
  });
  test('sans une heure, l’adresse mène à la collection', () => {
    const a = app();
    a.api.rendreCompteur();
    expect([a.route, a.v.ecranCourant]).toEqual([R.INSOLITES, 'insolites']);
    expect(a.ecran('jeu-insolites').querySelector('#jeu-porte-compteur')).toBeNull();
  });
  test('chez soi, « la salle » ne se dit pas', () => {
    const a = app({ seances: [seance('a', '2026-12-01', [['squat_barre', 3]])], profil: { materiel: 'poids_du_corps' } });
    a.api.rendreCompteur();
    expect(a.ecran('jeu-compteur').textContent).not.toMatch(/salle|vestiaire/);
  });
});

describe('les titres', () => {
  // Le compte des médailles est celui de `repartitionDesMedailles`, jugé ailleurs : ici, `medailles` en donne `n` d'un type dans la fenêtre d'un jour.
  const compte = (medailles) => ({ cleDuJeu: () => compte.cle, lectureDesInsolites: Faits.creer().lectureDesInsolites, heuresParSeance: () => [],
    repartitionDesMedailles: (c, de, a) => ({ types: medailles.filter((m) => m[0] >= de && m[0] <= a).map((m) => ({ cle: m[1], n: m[2] })) }) });
  const S = [seance('a', '2026-10-02', [['squat_barre', 3]]), seance('b', '2026-12-26', [['squat_barre', 3]])];
  beforeEach(() => { compte.cle = 'k1'; jest.useFakeTimers({ now: new Date('2027-01-15T12:00:00Z'), doNotFake: ['nextTick', 'queueMicrotask'] }); });
  afterEach(() => jest.useRealTimers());
  const ecran = (a) => Array.from(a.ecran('jeu-titres').querySelectorAll('.in-choix')).map((l) => lire(l).replace(/(?<=[a-zé])(?=[A-Z«])/, ' | ') + (l.querySelector('input').checked ? ' ●' : '') + (l.querySelector('input').disabled ? ' (inactif)' : ''));

  test('comptés un mois à la fois, après l’affichage : ceux d’avant la sortie déjà lus, les neufs annoncés', async () => {
    const a = app({ seances: S, faits: compte([['2026-10-02', 'lourde', 10], ['2026-12-26', 'reps', 10], ['2026-12-26', 'serie', 2]]) });
    a.api.compterLesTitres();
    expect(a.lignes()).toEqual([]);
    expect(a.avancer()).toBe(6);   // octobre, novembre, décembre en deux, janvier, puis la fin
    expect(a.lignes()).toEqual([ligne('titre_lourde', true, '2027-01-15'), ligne('titre_reps', false, '2027-01-15')]);
    expect(a.accueils).toBe(1);   // redessiné une fois, pas en boucle
    await tour();
    expect(a.envois).toHaveLength(1);
  });

  test.each([['l’historique n’est pas prouvé complet', { niveauSeancesCompletes: false }], ['la table n’a jamais été lue', { local: { insolites: [], insolitesLus: false, sallesPerso: [] } }],
    ['jeu éteint', { allume: false }]])('⚠️ rien ne se compte : %s', (nom, plus) => {
    const a = app(Object.assign({ seances: S, faits: compte([['2026-10-02', 'lourde', 10]]) }, plus));
    a.api.compterLesTitres();
    expect([a.avancer(), a.lignes()]).toEqual([0, []]);
  });

  test('⚠️ l’historique change en route : on recommence, et l’ancien compte n’écrit rien ; un autre compte entre : il s’arrête', () => {
    const medailles = [['2026-10-02', 'lourde', 10]], a = app({ seances: S, faits: compte(medailles) });
    a.api.compterLesTitres();
    compte.cle = 'k2';
    medailles[0] = ['2026-10-02', 'lourde', 9];   // une séance supprimée
    a.avancer();
    expect(a.lignes()).toEqual([]);
    const b = app({ seances: S, faits: compte([['2026-10-02', 'lourde', 10]]) });
    b.api.compterLesTitres();
    b.v.compteTitres = null;   // `oublierLaMemoireDuCompte`
    b.avancer();
    expect(b.lignes()).toEqual([]);
  });

  test('l’écran : l’automatique, les gagnés, puis « Pas encore » une fois le compte fini ; ce qu’il montre devient lu', async () => {
    const a = app({ seances: S, faits: compte([['2026-12-26', 'reps', 10], ['2026-12-26', 'serie', 2]]) });
    a.api.rendreTitres();
    expect(ecran(a)).toEqual(['Polyvalent | Ton titre actuel. Il reste tant que tu n’as rien choisi. ●']);
    expect(a.ecran('jeu-titres').querySelector('#jeu-porte-medailles')).toBeNull();
    a.avancer();
    expect(ecran(a)).toEqual(['Polyvalent | Ton titre actuel. Il reste tant que tu n’as rien choisi. ●', 'Gratte-rep | ' + M.DITS_DES_TYPES.reps.phrase,
      'Fan de séries | Pas encore. 10 médailles : meilleure série (inactif)', 'Drôle d’oiseau | Pas encore. 5 insolites (inactif)', 'Phénomène | Pas encore. 10 insolites (inactif)', 'Hors catégorie | Pas encore. 15 insolites (inactif)']);
    expect(Array.from(a.ecran('jeu-titres').querySelectorAll('.j-titres .j-ligne')).map(lire)).toEqual(['Polyvalenttous les muscles à 20 · ✓', 'Athlètetous les muscles à 30 · Abdos à 22']);
    expect(a.lignes()).toEqual([ligne('titre_reps', true, '2027-01-15')]);
    a.ecran('jeu-titres').querySelector('#jeu-porte-medailles').click();
    expect([a.route, a.progression]).toEqual([R.PROGRESSION, true]);
  });

  test('choisir : écrit au profil, republié pour les amis, le focus reste ; revenir à l’automatique l’efface', () => {
    const a = app({ seances: S, faits: compte([]), local: { insolites: [ligne('titre_reps', true)], insolitesLus: true, sallesPerso: [] }, profil: { username: 'nom', jeu_niveau: 83, jeu_titre: 'polyvalent' } });
    a.api.rendreTitres();
    const choisir = (n) => { const i = a.ecran('jeu-titres').querySelectorAll('input')[n]; i.checked = true; i.dispatchEvent(new Event('change')); };
    choisir(1);
    expect(a.publies).toEqual([{ titre_actif: 'titre_reps' }, { jeu_niveau: 83, jeu_titre: 'titre_reps' }]);
    expect(lire(a.ecran('jeu-titres').querySelector('.in-amis'))).toBe('Ce que mes amis lisent83nomNiveau 83 · Gratte-rep');
    expect(ecran(a).slice(0, 2)).toEqual(['Polyvalent | Le titre de ton niveau. Il change tout seul.', 'Gratte-rep | ' + M.DITS_DES_TYPES.reps.phrase + ' ●']);
    expect(document.activeElement).toBe(a.ecran('jeu-titres').querySelectorAll('input')[1]);
    expect(a.api.nomDuTitrePorte(ETAT)).toBe('Gratte-rep');
    choisir(0);
    expect(a.publies.slice(2)).toEqual([{ titre_actif: null }, { jeu_niveau: 83, jeu_titre: 'polyvalent' }]);
  });

  test('choisi sur un autre téléphone, pas encore lu ici : il est porté, il se montre ; une clé inconnue (la v1) ne compte pas', () => {
    const a = app({ faits: compte([]), profil: { titre_actif: 'titre_force' } });
    a.api.rendreTitres();
    expect(ecran(a)[1]).toBe('Force tranquille | ' + M.DITS_DES_TYPES.force.phrase + ' ●');
    const b = app({ faits: compte([]), profil: { titre_actif: 'roi_du_squat' } });
    expect(b.api.nomDuTitrePorte(ETAT)).toBe('Polyvalent');
    b.api.rendreTitres();
    expect(ecran(b)[0]).toMatch(/●$/);
  });

  test('une fenêtre qui lit seulement : ni titre gagné, ni titre choisi, et l’écran ne se redessine pas sans fin', () => {
    const a = app({ seances: S, ecrit: false, faits: compte([['2026-12-26', 'reps', 10]]), local: { insolites: [ligne('titre_lourde', true)], insolitesLus: true, sallesPerso: [] } });
    a.api.compterLesTitres();
    a.avancer();
    expect([a.accueils, a.lignes()]).toEqual([undefined, [ligne('titre_lourde', true)]]);
    a.api.rendreTitres();
    const i = a.ecran('jeu-titres').querySelectorAll('input')[1];
    i.checked = true;
    i.dispatchEvent(new Event('change'));
    expect([a.publies, ecran(a)[0].endsWith('●')]).toEqual([[], true]);
  });
});
