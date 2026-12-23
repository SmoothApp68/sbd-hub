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
    expect(adresses.map((a) => R.lancementDemande(new URL(a).search)).filter(Boolean).sort()).toEqual([...R.LANCEMENTS].sort());
  });
  test('libellés et icônes existent, le manifeste branche le fichier', () => {
    ['demarrer', 'choisir', 'pesee'].forEach((k) => {
      expect(texte('raccourci_' + k + '_court')).toBeTruthy();
      expect(texte('raccourci_' + k + '_long')).toBeTruthy();
      expect(fs.existsSync(path.join(__dirname, '../..', MAIN + 'res/drawable/ic_raccourci_' + k + '.xml'))).toBe(true);
    });
    expect(lire(MAIN + 'AndroidManifest.xml')).toMatch(/android\.app\.shortcuts[\s\S]{0,80}@xml\/shortcuts/);
  });
  test('l’app lit le paramètre une fois, après la synchronisation', () => {
    const app = lire('v2/js/app.js');
    expect(app).toMatch(/Routeur\.lancementDemande\(rechercheAuChargement\)/);
    expect((app.match(/appliquerLeLancement\(\)/g) || [])).toHaveLength(2);   // sa déclaration et son seul appel
  });
});
