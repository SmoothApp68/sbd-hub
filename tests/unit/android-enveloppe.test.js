/** @jest-environment node */
//
// L'enveloppe Android (android/) : ce qu'elle dit doit rester ce que dit l'app web, et rien de secret n'y entre.

const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '../..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const MAIN = 'android/app/src/main/';

describe('l’enveloppe Android', () => {
  const web = JSON.parse(lire('v2/manifest.webmanifest'));
  const manifeste = lire(MAIN + 'AndroidManifest.xml');
  const textes = lire(MAIN + 'res/values/strings.xml');
  const couleurs = lire(MAIN + 'res/values/colors.xml');
  const texte = (nom) => (textes.match(new RegExp('<string name="' + nom + '"[^>]*>([^<]*)<')) || [])[1];

  test('même nom, même couleur et même orientation que le manifeste web', () => {
    const theme = (couleurs.match(/name="theme">([^<]*)</) || [])[1];
    expect(texte('app_name')).toBe(web.name);
    expect(theme.toUpperCase()).toBe(web.theme_color.toUpperCase());
    expect(theme.toUpperCase()).toBe(web.background_color.toUpperCase());
    expect(manifeste).toContain('android:value="' + web.orientation + '"');
  });

  test('un seul domaine, celui des adresses canoniques des pages publiques', () => {
    const site = 'https://' + texte('host');
    expect(texte('launch_url')).toBe(site + web.start_url);
    expect(textes).toContain('\\"site\\": \\"' + site + '\\"');
    expect(lire('v2/confidentialite.html')).toContain('rel="canonical" href="' + site + '/');
  });

  test('dix permissions d’Android et celle de Google (recevoir une notification), celles du repos écran éteint et en haut de l’écran, des notifications, de la lecture du widget et de la montre, et les mêmes que la CI', () => {
    const demandees = [...manifeste.matchAll(/<uses-permission android:name="android\.permission\.([A-Z_]+)"/g)].map((m) => m[1]).sort();
    expect(demandees).toEqual(['ACCESS_NETWORK_STATE', 'BLUETOOTH_CONNECT', 'BLUETOOTH_SCAN', 'FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_CONNECTED_DEVICE', 'FOREGROUND_SERVICE_SPECIAL_USE', 'INTERNET', 'POST_NOTIFICATIONS', 'POST_PROMOTED_NOTIFICATIONS', 'WAKE_LOCK']);
    expect((manifeste.match(/<uses-permission/g) || [])).toHaveLength(10);
    const ci = lire('.github/workflows/android.yml').match(/android\\\.permission\\\.\(([A-Z_|]+)\)/)[1].split('|').sort();
    expect(ci).toEqual(demandees);
  });

  test('l’identifiant ne bouge pas, et aucune signature n’est écrite dans le projet', () => {
    const gradle = lire('android/app/build.gradle');
    expect(gradle).toMatch(/applicationId 'app\.trainbase'/);
    expect(gradle).not.toMatch(/signingConfig|storePassword|keyPassword/);
  });

  test('le projet Google : les quatre valeurs publiques, cohérentes ; jamais la clé qui envoie', () => {
    const f = lire(MAIN + 'res/values/firebase.xml'), v = Object.fromEntries([...f.matchAll(/<string name="(\w+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]));
    expect(Object.keys(v).sort()).toEqual(['gcm_defaultSenderId', 'google_api_key', 'google_app_id', 'project_id']);
    expect(v.google_app_id.split(':').slice(0, 3)).toEqual(['1', v.gcm_defaultSenderId, 'android']);
    expect(v.google_api_key).toMatch(/^AIza[\w-]{35}$/);
    expect(f).not.toMatch(/private_key|client_email|BEGIN/);
  });
});
