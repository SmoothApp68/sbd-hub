/** @jest-environment jsdom */
'use strict';
// La vidéo de séance (23/12/2026) : les plafonds de l'app sont ceux de la base, l'extrait reste dans ses bornes, l'écran ne télécharge rien tout seul.
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../', f), 'utf8');
const V = require('../../v2/js/video.js');
['modele', 'semaine', 'palier', 'moteur', 'routines', 'rendu'].forEach((m) => { try { require('../../v2/js/' + m + '.js'); } catch (e) { /* ordre des modules */ } });
const Rendu = () => window.THRendu;
const L = V.LIMITES;

describe('les plafonds : un seul endroit dans l’app, les mêmes dans la base (v2_177)', () => {
  const sql = lire('v2-atelier/migrations-proposees/v2_177_video_de_seance.sql');
  test('durée, poids, nombre, place et type', () => {
    expect(Number(/duree_s <= ([\d.]+)/.exec(sql)[1])).toBeGreaterThanOrEqual(L.secondes);
    expect(Number(/duree_s <= ([\d.]+)/.exec(sql)[1])).toBeLessThan(L.secondes + 1);
    expect(Number(/SET file_size_limit = (\d+)/.exec(sql)[1])).toBe(L.octets);
    expect(Number(/genre = 'video'\) >= (\d+)/.exec(sql)[1])).toBe(L.parPersonne);
    expect(Number(/genre = 'video' AND ordre = (\d+)/.exec(sql)[1])).toBe(L.ordre);
    expect(sql).toContain("ARRAY['image/webp','image/jpeg','" + V.TYPE + "']");
  });
  test('à son débit, l’extrait le plus long tient dans le plafond, avec de la marge', () => {
    expect(L.debit / 8 * L.secondes).toBeLessThan(L.octets * 0.7);
  });
  test('la place de la vidéo vient après celles des photos', () => {
    expect(Number(/PHOTOS_MAX = (\d+)/.exec(lire('v2/js/app.js'))[1])).toBe(L.ordre);
  });
});

describe('l’extrait', () => {
  test('une vidéo courte est prise en entier ; une longue commence à ses 30 premières secondes', () => {
    expect(V.borner(12.34, 0, 12.34)).toEqual({ debut: 0, fin: 12.3 });
    expect(V.borner(90, 0, 90)).toEqual({ debut: 0, fin: 30 });
  });
  test('l’autre borne suit celle qu’on bouge, jamais plus de 30 s ni moins de 1 s', () => {
    expect(V.borner(90, 50, 30, 'debut')).toEqual({ debut: 50, fin: 51 });
    expect(V.borner(90, 0, 70, 'fin')).toEqual({ debut: 40, fin: 70 });
    expect(V.borner(90, 90, 90, 'debut')).toEqual({ debut: 89, fin: 90 });
    expect(V.borner(90, 40, 0, 'fin')).toEqual({ debut: 0, fin: 1 });
  });
  test('quoi qu’on fasse, l’extrait tient dans la vidéo', () => {
    for (let d = 0.5; d < 100; d += 7.3) for (let a = 0; a <= d; a += 3.1) for (let b = 0; b <= d; b += 4.7) ['debut', 'fin'].forEach((t) => {
      const e = V.borner(d, a, b, t);
      expect(e.debut).toBeGreaterThanOrEqual(0);
      expect(e.fin).toBeLessThanOrEqual(d + 0.051);
      expect(e.fin - e.debut).toBeLessThanOrEqual(L.secondes + 0.051);
      expect(e.fin - e.debut).toBeGreaterThan(0);
    });
  });
  test('les dimensions : 960 px au plus, paires, jamais agrandies', () => {
    expect(V.dimensions(1920, 1080)).toEqual({ largeur: 960, hauteur: 540 });
    expect(V.dimensions(2160, 3840)).toEqual({ largeur: 540, hauteur: 960 });
    expect(V.dimensions(641, 359)).toEqual({ largeur: 642, hauteur: 360 });
  });
});

describe('les écrans', () => {
  const carte = (extra) => Object.assign({ session_id: 's1', pseudo: 'leo', couleur: '#8fb98f', quand: 'hier', titre: 'Haut A', tonnes: '7,4 t', medailles: [], jaiReagi: false,
    surProfil() {}, surVoir() {}, surReagir() {}, surCommentaires() {}, legende: null, photos: [], reactionsNoms: [], nbCommentaires: 0, mienne: false }, extra);
  const fil = (c) => { const d = document.createElement('div'); Rendu().rendreFil(d, { etat: 'ok', cartes: [c] }); return d; };
  test('dans le fil : une ligne avec la durée, aucune balise vidéo, et un toucher l’ouvre', () => {
    const sur = jest.fn();
    const d = fil(carte({ video: { duree: '0:12', sur } }));
    const b = d.querySelector('.s-video');
    expect(b.textContent).toBe('▶ Vidéo · 0:12');
    expect(d.querySelector('video')).toBeNull();
    b.click();
    expect(sur).toHaveBeenCalled();
    expect(fil(carte({ video: null })).querySelector('.s-video')).toBeNull();
  });
  test('la photo d’un autre se signale, la sienne se supprime', () => {
    const sur = jest.fn();
    const d = fil(carte({ photos: [{ url: 'https://x/y.webp', surSignaler: sur }] }));
    d.querySelector('[aria-label="Signaler cette photo"]').click();
    expect(sur).toHaveBeenCalled();
    expect(fil(carte({ mienne: true, photos: [{ url: 'https://x/y.webp', surSupprimer() {} }] })).querySelector('.s-photo-sup').textContent).toBe('Supprimer');
  });
  test('la vidéo ouverte : muette, dans la page, « Signaler » chez un autre, « Supprimer » en deux touchers chez soi', async () => {
    const d = document.createElement('div'), retirer = jest.fn(async () => false);
    Rendu().rendreFeuilleVideo(d, { titre: 'Vidéo de leo', url: 'blob:x', surSignaler() {} });
    const v = d.querySelector('video');
    expect(v.muted && v.hasAttribute('playsinline') && v.controls).toBe(true);
    expect(d.textContent).toContain('Signaler');
    Rendu().rendreFeuilleVideo(d, { titre: 'Ta vidéo', url: 'blob:x', surSupprimer: retirer });
    const b = Array.from(d.querySelectorAll('button')).pop();
    b.click(); expect(retirer).not.toHaveBeenCalled();
    b.click(); await Promise.resolve(); await Promise.resolve();
    expect(retirer).toHaveBeenCalledTimes(1);
    expect(b.textContent).toBe('Pas supprimée, réessaie');
  });
});

describe('le câblage', () => {
  const app = lire('v2/js/app.js');
  test('la file garde le genre et la durée jusqu’à l’envoi', () => {
    expect(app).toMatch(/genre: m\.genre, duree_s: m\.duree_s/);
  });
  test('20 vidéos en ligne : celle qui y est déjà sort de la file, une nouvelle attend', async () => {
    const src = ['  async function lireLesMedias(', '  function sortirLesMedias(', '  async function poserLesMediasSansPlace(', '  function envoyerLesMedias(', '  async function envoyerLaFileDesMedias('].map((f) => { const i = app.indexOf(f); return app.slice(i, app.indexOf('\n  }\n', i) + 5); }).join('\n');
    const envoyes = [];
    const Donnees = { maPlaceMedias: async () => null, mesVideos: async () => Array.from({ length: 20 }, (_, k) => ({ chemin: 'moi/s/v' + k + '.mp4' })), seanceEnLigne: async () => true,
      plafondDeVideos: () => false, envoyerPhotosSeance: async (s, moi, lot) => { lot.forEach((m) => envoyes.push(m.id)); } };
    const file = ['v19', 'neuve'].map((id) => ({ id, genre: 'video', user_id: 'moi', session_id: 's', ordre: 4 })).concat([{ id: 'p', user_id: 'moi', session_id: 's', ordre: 0 }]);
    const attend = await new Function('Donnees', 'Cache', 'Video', 'mediasEnCours', 'mediasARelancer', 'mediasDits', 'sessionActive', 'userId', 'dessinerFil', 'texteErreur', 'mediasSansPlace',
      src + '; return envoyerLesMedias(false).then(function () { return mediasDits; });')(
      Donnees, { peutEnvoyer: () => true, lireTout: async () => file }, () => V, null, false, [], true, () => 'moi', () => {}, String, []);
    expect(envoyes.sort()).toEqual(['p', 'v19']);
    expect(attend).toEqual([{ quoi: 'videos', mo: undefined }]);
  });
  test('la bibliothèque ne se charge qu’à la demande, avec sa licence', () => {
    expect(require('../../v2/service-worker.js').SHELL.filter((f) => /mediabunny/.test(f))).toEqual([]);
    expect(lire('v2/index.html')).not.toMatch(/mediabunny/);
    expect(lire('v2/vendor/mediabunny.js').slice(0, 300)).toMatch(/Mozilla Public License 2\.0/);
    expect(lire('v2/vendor/LICENSE-mediabunny.txt')).toMatch(/Mozilla Public License/);
  });
  test('la page laisse lire une vidéo du téléphone et du stockage, rien d’autre', () => {
    const base = /https:\/\/[a-z0-9]+\.supabase\.co/.exec(lire('v2/js/config.js'))[0];
    expect(/media-src ([^;]*);/.exec(lire('v2/index.html'))[1]).toBe("'self' blob: " + base);
  });
});
