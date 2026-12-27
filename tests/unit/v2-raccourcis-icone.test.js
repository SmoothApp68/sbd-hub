/** @jest-environment node */
// Les raccourcis de l'icône Android (23/12/2026) : chaque adresse de `shortcuts.xml` doit être un geste que l'app web connaît.
const fs = require('fs');
const path = require('path');
const R = require('../../v2/js/routeur.js');

const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const MAIN = 'android/app/src/main/';
const raccourcis = lire(MAIN + 'res/xml/shortcuts.xml');
const textes = lire(MAIN + 'res/values/strings.xml');
const texte = (n) => (textes.match(new RegExp('<string name="' + n + '"[^>]*>([^<]*)<')) || [])[1];
const adresses = [...raccourcis.matchAll(/android:data="([^"]+)"/g)].map((m) => m[1]);

describe('lancement par l’icône : le routeur', () => {
  test('lit un geste connu, ignore le reste', () => {
    expect(R.lancementDemande('?lancer=demarrer')).toBe('demarrer');
    expect(R.lancementDemande('?x=1&lancer=pesee')).toBe('pesee');
    expect(R.lancementDemande('?lancer=n-importe-quoi')).toBeNull();
    expect(R.lancementDemande('')).toBeNull();
    expect(R.lancementDemande(undefined)).toBeNull();
  });
  test('retire le paramètre sans toucher aux autres', () => {
    expect(R.sansLancement('/', '?lancer=demarrer')).toBe('/');
    expect(R.sansLancement('/saisie', '?a=1&lancer=pesee&b=2')).toBe('/saisie?a=1&b=2');
    expect(R.sansLancement('/', '')).toBe('/');
  });
});

describe('shortcuts.xml', () => {
  test('trois raccourcis, tous sur le domaine de l’app et dans l’app (targetClass)', () => {
    expect(adresses).toHaveLength(3);
    adresses.forEach((a) => expect(a.startsWith('https://' + texte('host') + '/')).toBe(true));
    expect((raccourcis.match(/android:targetClass="app\.trainbase\.LauncherActivity"/g) || [])).toHaveLength(3);
  });
  test('chaque adresse est un geste que l’app sait faire', () => {
    adresses.forEach((a) => {
      const u = new URL(a);
      const geste = R.lancementDemande(u.search);
      if (geste) expect(R.LANCEMENTS).toContain(geste);
      else expect(R.analyser(u.pathname).vue).toBe(R.SAISIE);   // « Choisir une séance » = la bibliothèque, sans paramètre
    });
    expect(adresses.map((a) => R.lancementDemande(new URL(a).search)).filter(Boolean).sort()).toEqual(R.LANCEMENTS.filter((g) => g !== 'partage').sort());   // `partage` vient du menu « Partager », pas de l’icône
  });
  test('libellés et icônes existent, le manifeste branche le fichier', () => {
    ['demarrer', 'choisir', 'pesee'].forEach((k) => {
      expect(texte('raccourci_' + k + '_court')).toBeTruthy();
      expect(texte('raccourci_' + k + '_long')).toBeTruthy();
      expect(fs.existsSync(path.join(__dirname, '../..', MAIN + 'res/drawable/ic_raccourci_' + k + '.xml'))).toBe(true);
    });
    expect(lire(MAIN + 'AndroidManifest.xml')).toMatch(/android\.app\.shortcuts[\s\S]{0,80}@xml\/shortcuts/);
  });
});

describe('l’app fait le geste du raccourci', () => {
  const vm = require('vm');
  const app = lire('v2/js/app.js');
  const extraire = (n) => app.match(new RegExp('^  (async )?function ' + n + '\\b[\\s\\S]*?^  }', 'm'))[0];
  const bac = (geste, o) => {
    const faits = [];
    const ctx = Object.assign({
      Routeur: R, lancementADonner: geste, seance: null, routines: [], etatRoutines: { code: 'jamais' },
      racine: { history: { state: null, replaceState: (a, b, u) => faits.push('url ' + u) }, location: { pathname: '/', search: '?lancer=' + geste }, performance: { timeOrigin: 1000 }, THFichierRecu: require('../../v2/js/fichier-recu.js') },
      mainDuPartage: null, voileOuvert: null, prendreLaMainDuPartage: async () => false, ecranCourant: 'liste', fichierRecu: async () => null, questionnaire: null, vues: { questionnaire: { hidden: true } }, importHevy: { etape: 'choix' },
      Import: { MESSAGES: { partageVide: 'vide', recuAttend: 'attends' } }, partageLisible: false, rafraichirImport: () => {}, ouvrirImport: () => faits.push('import'), ouvrirImportDepuisLeQuestionnaire: () => faits.push('import du questionnaire'),
      ecranTenu: () => false, ouvrirPeseeProfil: () => faits.push('pesee'),
      chargerRoutines: async () => { faits.push('lit'); ctx.routines = [{ id: 'r1' }]; ctx.etatRoutines = { code: 'ok' }; },
      laSeanceDAujourdhui: () => ({ routine: ctx.routines[0] }), demarrerRoutineParId: (id) => faits.push('demarre ' + id),
      allerA: () => faits.push('bibliotheque'), rendreSaisie: () => {}
    }, o || {});
    ctx.faits = faits; vm.createContext(ctx); vm.runInContext(extraire('retirerLeLancement') + '\n' + extraire('appliquerLeLancement') + '\n' + extraire('ouvrirLePartage'), ctx);
    return { faits, ctx, faire: () => vm.runInContext('appliquerLeLancement()', ctx), partage: () => vm.runInContext('ouvrirLePartage()', ctx) };
  };
  test('⚠️ à froid, il attend les routines puis démarre ; une seule fois', async () => {
    const b = bac('demarrer');
    await b.faire(); await b.faire();
    expect(b.faits).toEqual(['url /', 'lit', 'demarre r1']);
  });
  test('sans programme : la bibliothèque', async () => {
    const b = bac('demarrer', { chargerRoutines: async () => {} });
    await b.faire();
    expect(b.faits).toEqual(['url /', 'bibliotheque']);
  });
  test('une séance commencée pendant la lecture n’est jamais remplacée', async () => {
    const b = bac('demarrer');
    b.ctx.chargerRoutines = async () => { b.ctx.routines = [{ id: 'r1' }]; b.ctx.seance = { id: 's' }; };
    await b.faire();
    expect(b.faits).toEqual(['url /']);
  });
  test('un écran tenu : le geste est oublié, pas gardé pour plus tard', async () => {
    const b = bac('pesee', { ecranTenu: () => true });
    await b.faire();
    expect(b.faits).toEqual(['url /']);
    expect(b.ctx.lancementADonner).toBeNull();
  });
  test('⚠️ un fichier partagé ouvre l’import, même une séance en cours, même si l’adresse ne le dit plus', async () => {
    const recu = { fichierRecu: async () => ({ le: 900 }), ecranTenu: () => true };
    for (const geste of ['partage', null]) { const b = bac(geste, recu); await b.faire(); expect(b.faits).toEqual([]); await b.partage(); expect(b.faits.pop()).toBe('import'); }
    const q = bac(null, Object.assign({}, recu, { questionnaire: {}, vues: { questionnaire: { hidden: false } } })); await q.partage();
    expect(q.faits.pop()).toBe('import du questionnaire');
  });
  test('⚠️ app déjà ouverte : la fenêtre du partage prend la main et se recharge ; elle n’ouvre rien avant', async () => {
    const b = bac('partage', { prendreLaMainDuPartage: async () => true, fichierRecu: async () => ({ le: 2000 }) });
    await b.faire(); await b.partage();
    expect(b.faits).toEqual([]);
  });
  test('⚠️ l’autre fenêtre ne lit pas un fichier arrivé après elle', async () => {
    const b = bac(null, { fichierRecu: async () => ({ le: 2000 }) }); await b.partage();
    expect(b.faits).toEqual([]);
  });
  test('un partage dont le fichier n’est pas arrivé : l’import le dit', async () => {
    const b = bac('partage'); await b.partage();
    expect([b.faits.pop(), b.ctx.importHevy.erreur]).toEqual(['import', 'vide']);
  });
  test('⚠️ un partage ouvre l’import tout de suite et dit qu’il attend ; les séances à jour, il se lit', async () => {
    const b = bac('partage', { fichierRecu: async () => ({}) }); await b.faire();
    expect([b.faits.pop(), b.ctx.importHevy.attente, b.ctx.importHevy.occupe, b.ctx.partageLisible]).toEqual(['import', 'attends', true, false]);
    await b.partage();
    expect([b.faits.pop(), b.ctx.importHevy.attente, b.ctx.importHevy.occupe, b.ctx.partageLisible]).toEqual(['import', null, false, true]);
  });
  test('la personne est partie ailleurs pendant la lecture des routines : rien ne démarre', async () => {
    const b = bac('demarrer');
    b.ctx.chargerRoutines = async () => { b.ctx.routines = [{ id: 'r1' }]; b.ctx.racine.location.pathname = '/profil'; };
    await b.faire(); expect(b.faits).toEqual(['url /']);
  });
  test('la pesée ouvre sa feuille', async () => {
    const b = bac('pesee'); await b.faire();
    expect(b.faits).toEqual(['url /', 'pesee']);
  });
  test('⚠️ branché sur l’ouverture, jamais sur la ré-entrée (déverrouillage)', () => {
    expect(extraire('entrerVraiment')).toMatch(/appliquerLeLancement\(\)[\s\S]*await synchroniser\(\)[\s\S]*ouvrirLePartage\(\)/);   // le raccourci n'attend pas le réseau
    expect(extraire('reentrer')).not.toMatch(/appliquerLeLancement/);
  });
});
