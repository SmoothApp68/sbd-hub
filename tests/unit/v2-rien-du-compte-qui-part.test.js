/** @jest-environment node */
//
// 23/12/2026 (relecture du code, points D et E) — CE QU'UN COMPTE LAISSE EN PARTANT.
//
//   D · « Tout effacer » et « Supprimer mon compte » laissaient les photos du corps sur le téléphone : `deconnecter` ne
//       lisait l'identifiant du compte que pour « Garder », et l'effacement des photos attendait cet identifiant. Le test
//       d'avant lisait le TEXTE de l'appel : il passait. Ceux-ci exécutent les vraies fonctions.
//   E · l'aperçu d'un import Hevy (et d'autres écrans en cours) survivait au changement de compte. La liste de
//       `oublierLaMemoireDuCompte` n'était tenue par personne : la GARDE du bas refuse toute variable d'état d'`app.js` qui
//       n'est ni remise à zéro là, ni inscrite ici avec sa raison.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
require('../../v2/js/attente.js');
const Quitter = require('../../v2/js/quitter.js');

function extraire(nom) {
  const m = APP.match(new RegExp('^  (async )?function ' + nom + '\\b[^\\n]*}$', 'm')) ||
    APP.match(new RegExp('^  (async )?function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('fonction absente : ' + nom);
  return m[0];
}

// Le bac : les vraies fonctions de départ, un cache et des photos de papier ; tout nom inconnu est un bouchon.
function bac(etat) {
  const journal = { photos: [], pouls: [], viderTout: 0, changements: [], effacement: [] };
  const vide = { length: 0, key: () => null, getItem: () => null, setItem() {}, removeItem() {} };
  const base = Object.assign({
    console: { warn() {}, log() {} }, JSON, Object, Array, Promise, Date, Math, String, Number, Error, Quitter,
    racine: { localStorage: vide, sessionStorage: vide, indexedDB: 'idb', THFaits: { creer: () => ({}) } },
    Cache: {
      viderTout: () => { journal.viderTout++; return Promise.resolve(); },
      changerDeCompte: (ancien, nouveau) => { journal.changements.push([ancien, nouveau]); return Promise.resolve({}); }
    },
    Photos: () => ({ toutEffacer: (idb, id) => { journal.photos.push([idb, id]); return Promise.resolve(); } }),
    Pouls: () => ({ toutEffacer: (idb, id) => { journal.pouls.push([idb, id]); return Promise.resolve(); } }),
    Auth: { deconnecter: () => Promise.resolve() },
    Donnees: { supprimerCompte: (id) => { journal.effacement.push(id); return Promise.resolve(); } },
    Routeur: { CONNEXION: 'connexion' },
    sessionActive: { user: { id: 'A' } }, compteEnMemoire: 'A', departs: 0, finsDeSession: 0, generation: 0, generationRoutines: 0,
    userId: () => 'A', photosFin: [], URL: { revokeObjectURL: (u) => { journal.revoquees = (journal.revoquees || []).concat(u); } },
    demanderLaMain: () => false,
    voileOuvert: null, apresVoile: null, gardeOverlay: null
  }, etat || {});
  const bouchon = () => new Proxy(function () { return Promise.resolve(); }, {
    get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : bouchon())
  });
  const ctx = vm.createContext(new Proxy(base, {
    has: () => true,
    get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' || k === 'undefined' ? undefined : bouchon())
  }));
  ['deconnecter', 'viderEtatDuCompte', 'oublierLaMemoireDuCompte', 'supprimerCompte', 'nouvelleGeneration', 'stockageSur',
   'localVide', 'idUtilisateur', 'fermerVoile', 'viderPhotosFin', 'retirerPhotoFin', 'manqueNeuf', 'intentionNeuve', 'widgetInconnu']
    .forEach((n) => vm.runInContext(extraire(n), ctx));
  return { base, ctx, journal };
}
const quitterAvec = (b, choix, file) => Quitter.quitter({
  file: () => file, enLigne: () => false, envoyer: async () => {}, fenetre: async () => choix,
  deconnecter: (o) => { b.base.__o = o; return vm.runInContext('deconnecter(__o)', b.ctx); }
});
const ENVOI = [{ cle: 'sessions:s1', table: 'sessions', op: 'upsert', id: 's1' }];

describe('D — les photos du corps partent quand on demande d’effacer, et seulement là', () => {
  test('⚠️ DISCRIMINANT — « Tout effacer » efface les photos du compte et tout le cache', async () => {
    const b = bac();
    expect(await quitterAvec(b, 'effacer', ENVOI)).toBe('quitte');
    expect(b.journal.photos).toEqual([['idb', 'A']]);
    expect(b.journal.pouls).toEqual([['idb', 'A']]);
    expect(b.journal.viderTout).toBe(1);
  });

  test('⚠️ DISCRIMINANT — « Supprimer mon compte » efface ses photos, sans toucher aux séances gardées d’un autre compte', async () => {
    const b = bac();
    await vm.runInContext('supprimerCompte()', b.ctx);
    expect(b.journal.effacement).toEqual(['A']);
    expect(b.journal.photos).toEqual([['idb', 'A']]);
    expect(b.journal.pouls).toEqual([['idb', 'A']]);
    expect(b.journal.viderTout).toBe(0);                    // viderTout jetait aussi les files gardées des autres
    expect(b.journal.changements).toEqual([[null, null]]);  // rien du compte supprimé n'est gardé
  });

  test('« Quitter » sans rien en attente, et « Garder… et quitter » : les photos restent (elles ne sont nulle part ailleurs)', async () => {
    const simple = bac();
    expect(await quitterAvec(simple, null, [])).toBe('quitte');
    expect([simple.journal.viderTout, simple.journal.photos]).toEqual([0, []]);
    expect(simple.journal.changements).toEqual([['A', null]]);   // 23/12/2026 (RJA-2) — ce qui attend reste, même sans fenêtre
    const garde = bac();
    expect(await quitterAvec(garde, 'garder', ENVOI)).toBe('quitte');
    expect([garde.journal.changements, garde.journal.photos]).toEqual([[['A', null]], []]);
  });

  test('« Supprimer mon compte » que la base refuse : rien ne s’efface', async () => {
    const b = bac({ Donnees: { supprimerCompte: () => Promise.reject(new Error('non')) },
      corpsDuProfil: () => ({ insertBefore() {}, firstChild: null }), rendreProfilEcran() {}, Rendu: { message() {}, el: () => ({}) } });
    await vm.runInContext('supprimerCompte()', b.ctx);
    expect([b.journal.photos, b.journal.viderTout, b.journal.changements]).toEqual([[], 0, []]);
  });
});

describe('E — les écrans en cours du compte qui part', () => {
  test('⚠️ DISCRIMINANT — la session se termine : l’import Hevy, les photos de fin, ce qui était tapé ou ouvert ne passent pas au suivant', () => {
    const b = bac({
      importHevy: { etape: 'en_cours', lignes: [{ seance: { titre: 'à A' } }] }, importDuQuestionnaire: { rep: {} },
      photosFin: [{ url: 'blob:1' }], construit: { routines: ['A'] }, brouillonLocal: { nom: 'A' },
      brouillonDeNote: { texte: 'note de A' }, etatWidget: { connu: true, existe: true, lien: 'secret-de-A' },
      manque: { saisies: { x: 80 }, ouverts: {}, plusTard: true, message: null, enCours: false }
    });
    vm.runInContext("viderEtatDuCompte('session')", b.ctx);
    expect([b.base.importHevy, b.base.importDuQuestionnaire, b.base.construit, b.base.brouillonLocal, b.base.brouillonDeNote])
      .toEqual([null, null, null, null, null]);
    expect(b.base.photosFin).toHaveLength(0);
    expect(b.journal.revoquees).toEqual(['blob:1']);
    expect(b.base.etatWidget.lien).toBe(null);
    expect(Object.keys(b.base.manque.saisies)).toEqual([]);
  });

  test('la feuille ouverte se ferme, sans jouer sa suite (elle redessinerait un écran sans données)', () => {
    let suites = 0;
    const noeud = { hidden: false, classList: { remove() {} } };
    const b = bac({ voileOuvert: noeud, apresVoile: () => { suites++; } });
    vm.runInContext("viderEtatDuCompte('session')", b.ctx);
    expect([noeud.hidden, suites]).toEqual([true, 0]);
  });
});

// ═══ LA GARDE ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// Une variable d'état d'`app.js` (déclarée au premier niveau, réécrite ailleurs) est soit remise à zéro par
// `oublierLaMemoireDuCompte` / `viderEtatDuCompte` (ou une fonction `oublier…` qu'elles appellent), soit inscrite ici.
const RESTENT = {
  'l’écran, la navigation, un réglage de vue : rien du compte': `vues etat lundiAffiche gardes sortie zoneOuverte moisCalendrier
    periodeRadar periodePoids ongletCarnet ecranCourant ecranAvant ongletDeLaFiche ongletAffiche barresMesurees ligneTenue
    aFaireTout avisOuvert filtresCatalogue ongletCatalogue regroupementOuvert ficheEnEntier periodeCourbe groupeProfilOuvert modeDuGraphique
    filtreMesExos gardeGroupe gardeParler parlerDepuis dernierToucherOk appuiEnCours cranDuVoile VUES_ONGLET`,
  'refermée par `montrer` dès qu’on quitte l’écran': 'modeModifier selectionGroupe reorgOrdre reorgDepart reorgEnCours mouvementEnCours jetonMouvement',
  'l’appareil et la page : la mise à jour, le son, les écouteurs, le stockage': `persistanceDemandee natifVu resultatTestAlerte ecouteSortie appuiBranches winterSansFilm
    reorgBranches avisBranches majEnregistrement majAvaitControleur majPrete majDerniere erreursEnvoyeesA pannesNotees`,
  'un verrou, un compteur ou un minuteur, relevé par son propre geste': `envoisDeSeries enregistrementEnCours gardeSuspendue planNonVerifie changementEnCours
    gesteRoutineEnCours minuterieRecherche lectureManuelle priseDeMainEnCours reponseEnCours reculsEnCours reactionPerimee
    routinesATardivesEnAttente derniereRetentativeRoutines routinesDeLAccueilDemandees routinesDuProfilDemandees entreeEnCours entreeEnCoursPour entreeEnCoursDepuis
    versionConsignes versionObjectifs videoEnRoute enReduction retourEnCours pariEnCours exportEnCours verificationSeance`,
  'liée à l’identifiant d’UNE séance : une autre séance l’ignore': `conseilArrete notesIA consignesSauvees phaseGelee objectifGele prioritesGelees debutantGele
    prudenceGelee volumeGele reserveGelee routinesHeritees reculsHerites routinesFigees reculsFiges refusMontre finsDeMarcheVoulues
    replisEcrits escalierObserves habituelleTapee`,
  'l’écran de connexion, avant tout compte': 'modeEntree sondePseudo pseudoPris codeEtat minuteurCode',
  'le geste demandé par le raccourci de l’icône : lu avec l’adresse, avant tout compte, pris une fois à la première entrée': 'lancementADonner',
  'la main demandée une fois pour le fichier partagé qui a ouvert cette page : un fait de la fenêtre, pas du compte': 'mainDuPartage',
  'l’année du lien d’essai du film : lue avec l’adresse, avant tout compte, prise une fois à la première entrée': 'filmADonner',
  'les outils de développement (rejeu, démonstrations)': `rejeuEnCours rejeuDemande rejeuSortie rejeuBranche demoMarche demoReponse demoMarches demoSerieDePlus
    demoDegressive demoPlafond demoLestSlug demoLest`,
  'le pouls en direct : vidé par `oublierLePouls`, que la liste appelle': 'pouls erreurPouls montreSuivie chercheDepuis reveilDeLaMontre',
  'la liste d’attente, sans compte : remis à faux à chaque ouverture de la page d’arrivée': 'listeOuverte'
};
const inscrites = new Set(Object.values(RESTENT).join(' ').split(/\s+/).filter(Boolean));

function variablesDEtat() {
  const lignes = APP.split('\n').map((l) => l.replace(/\/\/ .*$/, ''));
  const noms = {};
  lignes.forEach((l, i) => {
    if (!/^  var /.test(l)) return;
    let d = 0, cur = '', q = null; const parts = [];
    for (const c of l.slice(6)) {
      if (q) { cur += c; if (c === q) q = null; continue; }
      if (c === '\'' || c === '"') { q = c; cur += c; continue; }
      if ('([{'.includes(c)) d++;
      if (')]}'.includes(c)) d--;
      if (c === ';' && d === 0) break;
      if (c === ',' && d === 0) { parts.push(cur); cur = ''; continue; }
      cur += c;
    }
    parts.push(cur);
    parts.forEach((p) => { const m = /^\s*([A-Za-z_$][\w$]*)\s*(?:=\s*([\s\S]*))?$/.exec(p); if (m) noms[m[1]] = { i, init: m[2] || '' }; });
  });
  return Object.keys(noms).filter((n) => {
    const v = noms[n], ecrit = new RegExp('(^|[^.\\w$])' + n + '\\s*(=[^=]|\\+\\+|--|\\+=|\\|\\|=)');
    const declare = new RegExp('var [^;]*\\b' + n + '\\s*=');
    if (lignes.some((l, i) => i !== v.i && ecrit.test(l) && !declare.test(l))) return true;
    return /^[{[]/.test(v.init) &&
      new RegExp('\\b' + n + '(\\.\\w+|\\[[^\\]]+\\])\\s*=[^=]|\\b' + n + '\\.(push|splice)\\(').test(lignes.join('\n'));
  });
}
function remises() {
  const vus = new Set(), aVoir = ['viderEtatDuCompte', 'oublierLaMemoireDuCompte'];
  let texte = '';
  while (aVoir.length) {
    const n = aVoir.pop();
    if (vus.has(n)) continue;
    vus.add(n);
    let c; try { c = extraire(n); } catch (e) { continue; }
    texte += '\n' + c.replace(/\/\/ .*$/gm, '');
    for (const m of c.matchAll(/\b([a-z]\w+)\(/g)) aVoir.push(m[1]);
  }
  return (n) => new RegExp('(^|[^.\\w$])' + n + '\\s*(=[^=]|\\+\\+)', 'm').test(texte);
}

describe('LA GARDE — une variable d’état est remise à zéro au départ du compte, ou inscrite avec sa raison', () => {
  const etats = variablesDEtat(), remise = remises();
  test('aucune oubliée', () => {
    expect(etats.length).toBeGreaterThan(200);
    expect(etats.filter((n) => !remise(n) && !inscrites.has(n))).toEqual([]);
  });
  test('la liste dit ce qui est : aucune inscription sans variable', () => {
    expect([...inscrites].filter((n) => !etats.includes(n))).toEqual([]);
  });
});
