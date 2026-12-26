// Le nom de l'app (18/12/2026 ; un B majuscule depuis le 26/12/2026) : « TrainBase » partout où la personne le lit. « TrainHub » ne subsiste que dans les
// IDENTIFIANTS INTERNES (noms de cache, de base locale, format des mouvements), jamais dans un texte, une page
// publique, un fichier exporté ou le manifeste.
const fs = require('fs');
const path = require('path');
const racine = path.join(__dirname, '..', '..', 'v2');

function fichiers(dossier, sortie) {
  fs.readdirSync(dossier, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dossier, e.name);
    if (e.isDirectory()) { if (['mouvements', 'vendor', 'fonts', 'icons'].indexOf(e.name) < 0) fichiers(p, sortie); }
    else if (/\.(js|html|css|webmanifest)$/.test(e.name)) sortie.push(p);
  });
  return sortie;
}

// Identifiants internes gardés exprès : changer l'un d'eux ferait perdre des données ou un cache à l'appareil.
const INTERNES = /trainhub-v2(-ecrivain|-<|-\[|-310|-\d)?|trainhub-photos-|trainhub-pouls-|trainhub-partage|trainhub-mouvement\/8|\^trainhub-v2-/g;

describe('le nom de l\'app', () => {
  test('aucun « TrainHub » lisible dans l\'app servie', () => {
    const restes = [];
    fichiers(racine, []).forEach((p) => {
      fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
        const sans = l.replace(INTERNES, '');
        if (/train(<b>)?hub/i.test(sans)) restes.push(path.relative(racine, p) + ':' + (i + 1) + ' ' + sans.trim().slice(0, 100));
      });
    });
    expect(restes).toEqual([]);
  });

  // « TRAINBASE » (gravures en capitales) et « trainbase » (adresses, paquet, noms de fichiers) restent permis.
  test('jamais « Trainbase » avec un petit b, ni en deux couleurs, dans l\'app, l\'enveloppe Android et la fonction du coach', () => {
    const depot = path.join(racine, '..');
    const lus = fichiers(racine, []).concat(['android/app/src/main/res/values/strings.xml', 'supabase/functions/demander-coach/index.ts',
      'v2-atelier/outils/pages-publiques.js'].map((f) => path.join(depot, f)));
    const restes = [];
    lus.forEach((p) => {
      fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
        if (/Train(<b>)?base/.test(l) || /(fillText|measureText)\('base'/.test(l)) restes.push(path.relative(depot, p) + ':' + (i + 1));
      });
    });
    expect(restes).toEqual([]);
  });

  // Le nom en deux couleurs s'y pose en deux morceaux de texte : aucune recherche dans le code ne le voit. On lit donc la page dessinée.
  test('la page d\'arrivée dessinée porte « TrainBase », sur invitation comme sans', () => {
    const Arrivee = require('../../v2/js/arrivee.js');
    [null, { etat: 'valide', pseudo: 'profil A' }, { etat: 'morte' }].forEach((invitation) => {
      const cible = document.createElement('div');
      Arrivee.rendre(cible, Arrivee.vue(false, invitation), {});
      expect(cible.querySelector('.entree-marque').textContent).toBe('TrainBase');
      expect(cible.textContent).not.toMatch(/Trainbase/);
    });
  });

  test('le manifeste s\'appelle TrainBase et porte une icône masquable à part', () => {
    const m = JSON.parse(fs.readFileSync(path.join(racine, 'manifest.webmanifest'), 'utf8'));
    expect(m.name).toBe('TrainBase');
    expect(m.short_name).toBe('TrainBase');
    const masquables = m.icons.filter((i) => i.purpose === 'maskable');
    expect(masquables.length).toBe(1);
    m.icons.forEach((i) => expect(fs.existsSync(path.join(racine, i.src))).toBe(true));
    // une icône « any » n'est jamais aussi masquable : le même fichier ne sert pas aux deux (zone sûre différente)
    expect(new Set(m.icons.map((i) => i.src)).size).toBe(m.icons.length);
  });
});
