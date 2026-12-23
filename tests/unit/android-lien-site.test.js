/** @jest-environment node */
//
// Le lien entre trainbase.dev et l'app Android (`v2/.well-known/assetlinks.json`, Digital Asset Links).
//
// Android compare l'empreinte de la clé qui a signé l'app INSTALLÉE à celles de ce fichier : une empreinte fausse, ou absente, et
// l'app s'ouvre avec une barre d'adresse. La clé est celle de Google (Play App Signing), pas la clé d'importation d'Aurélien :
// l'empreinte se copie dans la Play Console, « Signature d'application ». Elle est publique, ce n'est pas un secret.

const fs = require('fs');
const path = require('path');

const V2 = path.join(__dirname, '../../v2');
const liens = JSON.parse(fs.readFileSync(path.join(V2, '.well-known/assetlinks.json'), 'utf8'));

describe('le site reconnaît l’app Android', () => {
  test('une seule déclaration : ouvrir toutes les adresses du site et parler avec la page, pour app.trainbase', () => {
    expect(liens).toHaveLength(1);
    expect(liens[0].relation).toEqual(['delegate_permission/common.handle_all_urls', 'delegate_permission/common.use_as_origin']);
    expect([liens[0].target.namespace, liens[0].target.package_name]).toEqual(['android_app', 'app.trainbase']);
  });

  test('des empreintes SHA-256 bien formées, sans doublon', () => {
    const e = liens[0].target.sha256_cert_fingerprints;
    expect(e.length).toBeGreaterThan(0);
    e.forEach((x) => expect(x).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/));
    expect(new Set(e).size).toBe(e.length);
  });

  test('hors de la coquille du service worker : jamais une vieille copie', () => {
    expect(fs.readFileSync(path.join(V2, 'service-worker.js'), 'utf8')).not.toMatch(/assetlinks/);
  });
});
