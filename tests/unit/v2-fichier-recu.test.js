/** @jest-environment node */
// Le fichier partagé depuis une autre app (23/12/2026) : le service worker le range, l'app le lit une fois, rien ne se perd en route.
const fs = require('fs');
const path = require('path');
const F = require('../../v2/js/fichier-recu.js');
const SW = require('../../v2/service-worker.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');

function cachesDePapier() {
  const magasins = {};
  return { magasins, has: async (n) => n in magasins, delete: async (n) => { const la = n in magasins; delete magasins[n]; return la; }, keys: async () => Object.keys(magasins),
    open: async (n) => { const m = (magasins[n] = magasins[n] || {}); return { put: async (k, r) => { m[k] = r; }, match: async (k) => (m[k] ? m[k].clone() : undefined), keys: async () => Object.keys(m), delete: async (k) => { const la = k in m; delete m[k]; return la; } }; } };
}
const poster = (f, recherche, texte, origine) => {
  const corps = new FormData(); if (f) corps.append('fichier', f); if (texte) corps.append('texte', texte);
  const url = new URL('https://exemple.test/partage' + (recherche || ''));
  return SW.recevoirPartage(new Request(url, { method: 'POST', body: corps, headers: origine ? { origin: origine } : {} }), url);
};
beforeEach(() => { global.caches = cachesDePapier(); global.self = Object.assign(global.self || {}, { location: { origin: 'https://exemple.test' } }); });

test('le même cache et la même clé des deux côtés', () => {
  expect([F.NOM_DU_CACHE, F.CLE]).toEqual([SW.CACHE_PARTAGE, SW.CLE_PARTAGE]);
});
test('un fichier partagé : rangé, l’app s’ouvre, il se lit, puis s’oublie', async () => {
  const r = await poster(new File(['title,start_time\n'], 'workouts é.csv', { type: 'text/csv' }), '?enveloppe=4');
  expect([r.status, r.headers.get('location')]).toEqual([303, 'https://exemple.test/?lancer=partage&enveloppe=4']);
  const recu = await F.lire(caches, Date.now());
  expect([await recu.fichier.text(), recu.texte]).toEqual(['title,start_time\n', false]);
  await F.oublier(caches, recu.cle);
  expect(await F.lire(caches, Date.now())).toBeNull();
});
test('un texte partagé (une séance copiée) arrive dans SON champ, et se dit texte', async () => {
  await poster(null, '', 'Push Squat');
  const recu = await F.lire(caches, Date.now());
  expect([await recu.fichier.text(), recu.texte]).toEqual(['Push Squat', true]);
});
test('un fichier avec un mot d’accompagnement : c’est le fichier qui compte', async () => {
  await poster(new File(['a,b'], 'a.csv'), '', 'Mon export');
  const recu = await F.lire(caches, Date.now());
  expect([await recu.fichier.text(), recu.texte]).toEqual(['a,b', false]);
});
test('⚠️ l’app Android nomme les champs comme le service worker les lit (sans nom, la bibliothèque en met un autre et le texte se perd)', () => {
  const brut = /name="share_target"[^>]*>([^<]+)</.exec(lire('android/app/src/main/res/values/strings.xml'))[1];
  const p = JSON.parse(brut.replace(/\\"/g, '"')).params, sw = lire('v2/service-worker.js');
  expect(sw).toContain("recu.get('" + p.files[0].name + "')");
  expect(sw).toContain("recu.get('" + p.text + "')");
});
test('rien reçu, ou une adresse trafiquée : l’app s’ouvre quand même, sur elle-même', async () => {
  const r = await poster(null, '?enveloppe=4%26x');
  expect(r.headers.get('location')).toBe('https://exemple.test/?lancer=partage');
  expect(await F.lire(caches, Date.now())).toBeNull();
});
test('⚠️ une page d’un autre site ne dépose rien ; un second fichier n’écrase pas le premier, le plus récent d’abord', async () => {
  await poster(new File(['pub'], 'a.csv'), '', null, 'https://autre.test');
  expect(await F.lire(caches, Date.now())).toBeNull();
  const horloge = jest.spyOn(Date, 'now');
  horloge.mockReturnValue(1000); await poster(new File(['un'], 'a.csv'));
  horloge.mockReturnValue(2000); await poster(new File(['deux'], 'b.csv'), '', null, 'https://exemple.test');
  horloge.mockRestore();
  const deux = await F.lire(caches, 3000); expect(await deux.fichier.text()).toBe('deux');
  await F.oublier(caches, deux.cle);
  expect(await (await F.lire(caches, 3000)).fichier.text()).toBe('un');
});
test('un fichier oublié depuis plus d’un jour ne rouvre pas l’import', async () => {
  await poster(new File(['x'], 'a.csv'));
  expect(await F.lire(caches, Date.now() + F.GARDE_MS + 1)).toBeNull();
  expect(await (await caches.open(F.NOM_DU_CACHE)).keys()).toEqual([]);
});
test('⚠️ une mise à jour de l’app garde le fichier en attente', () => {
  expect(lire('v2/service-worker.js')).toMatch(/nom === CACHE_V2 \|\| nom === CACHE_PARTAGE \? null/);
});
test('⚠️ l’app Android poste au même endroit, sous le même nom', () => {
  const cible = JSON.parse(lire('android/app/src/main/res/values/strings.xml').match(/name="share_target"[^>]*>([^<]*)</)[1].replace(/\\"/g, '"'));
  expect(new URL(cible.action).pathname).toBe('/partage');
  expect([cible.method, cible.enctype, cible.params.files]).toEqual(['POST', 'multipart/form-data', [{ name: 'fichier', accept: ['*/*'] }]]);
  expect(lire('android/app/src/main/AndroidManifest.xml')).toMatch(/METADATA_SHARE_TARGET"\s+android:resource="@string\/share_target"/);
  expect(lire('functions/partage.js')).toContain("'/?lancer=partage'");
});

// 27/12/2026 — l'app déjà ouverte (delta 2026-12-27-partager-app-ouverte.md).
test('⚠️ vu, le fichier reste gardé, avec son heure ; il n’ouvre plus l’import tout seul', async () => {
  await poster(new File(['a,b'], 'a.csv'));
  const recu = await F.lire(caches, Date.now());
  expect([recu.vu, F.aOuvrir(recu, { chargeeLe: recu.le + 1 })]).toEqual([false, true]);
  await F.marquerVu(caches, recu);
  const relu = await F.lire(caches, Date.now());
  expect([await relu.fichier.text(), relu.vu, relu.le, relu.texte, relu.cle]).toEqual(['a,b', true, recu.le, false, recu.cle]);
  expect(F.aOuvrir(relu, { chargeeLe: recu.le + 1 })).toBe(false);
  expect(F.aOuvrir(relu, { chargeeLe: recu.le + 1, surLImport: true })).toBe(true);
});
test('⚠️ une fenêtre ouverte avant l’arrivée du fichier ne le prend pas ; celle du partage, toujours', () => {
  expect(F.aOuvrir({ le: 2000 }, { chargeeLe: 1000 })).toBe(false);
  expect(F.aOuvrir({ le: 2000 }, { chargeeLe: 1000, geste: true })).toBe(true);
  expect(F.aOuvrir(null, { chargeeLe: 1000, geste: true })).toBe(false);
});
test('⚠️ un autre compte entre : le fichier déjà vu part, celui qui attend reste ; « Quitter » efface tout', async () => {
  const horloge = jest.spyOn(Date, 'now');
  horloge.mockReturnValue(1000); await poster(new File(['vu'], 'a.csv'));
  await F.marquerVu(caches, await F.lire(caches, 1500));
  horloge.mockReturnValue(2000); await poster(new File(['neuf'], 'b.csv'));
  horloge.mockRestore();
  await F.oublierLesVus(caches);
  const reste = await F.lire(caches, 3000);
  expect(await reste.fichier.text()).toBe('neuf');
  await F.oublier(caches, reste.cle);
  expect(await F.lire(caches, 3000)).toBeNull();
  await poster(new File(['x'], 'c.csv'));
  await F.oublier(caches);
  expect(await F.lire(caches, Date.now())).toBeNull();
});
test('⚠️ un fichier partagé pendant qu’une autre fenêtre lit les précédents : il n’est pas effacé, et c’est lui qui compte', async () => {
  const magasin = await caches.open(F.NOM_DU_CACHE), poser = (cle, le, texte) => magasin.put(F.CLE + '/' + cle, new Response(texte, { headers: { 'x-recu-le': String(le), 'x-genre': 'fichier' } }));
  await poser('1', 1000, 'ancien');
  const cles = magasin.keys;
  magasin.keys = async () => { magasin.keys = cles; await poser('2', 2005, 'neuf'); return cles(); };   // il arrive 5 ms après le début de la lecture
  caches.open = async () => magasin;
  await F.lire(caches, 2000);
  expect(await (await F.lire(caches, 3000)).fichier.text()).toBe('neuf');
});
