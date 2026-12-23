/**
 * @jest-environment node
 */
// Carnet corporel, étape 3 — les photos restent SUR LE TÉLÉPHONE (décision d'Aurélien, 17/12/2026).
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../../v2/js/photos.js');

const V2 = path.join(__dirname, '..', '..', 'v2');
const lire = (f) => fs.readFileSync(path.join(V2, f), 'utf8');

describe('photos.js — les règles', () => {
  test('trois poses, et seules celles-là', () => {
    expect(P.POSES.map((p) => p.cle)).toEqual(['face', 'profil', 'dos']);
    expect(P.poseValide('face')).toBe(true);
    expect(P.poseValide('selfie')).toBe(false);
    expect(P.libelleDePose('dos')).toBe('Dos');
  });

  test('la saisie refuse un jour absent, futur, ou une pose inconnue — jamais en silence', () => {
    expect(P.saisie({ jour: '', pose: 'face' }, '2026-12-17').erreur).toMatch(/jour/);
    expect(P.saisie({ jour: '2026-12-18', pose: 'face' }, '2026-12-17').erreur).toMatch(/futur/);
    expect(P.saisie({ jour: '2026-12-17', pose: 'x' }, '2026-12-17').erreur).toMatch(/face, profil ou dos/);
    expect(P.saisie({ jour: '2026-12-17', pose: 'profil' }, '2026-12-17')).toEqual({ jour: '2026-12-17', pose: 'profil' });
  });

  test('la réduction : le grand côté plafonne à 1080, jamais d\u2019agrandissement', () => {
    expect(P.dimensionsMax(4000, 3000)).toEqual({ largeur: 1080, hauteur: 810 });
    expect(P.dimensionsMax(3000, 4000)).toEqual({ largeur: 810, hauteur: 1080 });
    expect(P.dimensionsMax(800, 600)).toEqual({ largeur: 800, hauteur: 600 });
  });

  test('trier : la plus récente d\u2019abord ; à jour égal, la dernière ajoutée', () => {
    const l = [
      { id: 'a', jour: '2026-11-01', ajoutee_a: '2026-11-01T08:00:00Z' },
      { id: 'b', jour: '2026-12-01', ajoutee_a: '2026-12-01T08:00:00Z' },
      { id: 'c', jour: '2026-12-01', ajoutee_a: '2026-12-01T09:00:00Z' }
    ];
    expect(P.trier(l).map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  test('precedente : la plus proche AVANT, de la MÊME pose', () => {
    const l = [
      { id: 'f1', jour: '2026-10-01', pose: 'face', ajoutee_a: 'a' },
      { id: 'd1', jour: '2026-11-01', pose: 'dos', ajoutee_a: 'a' },
      { id: 'f2', jour: '2026-11-15', pose: 'face', ajoutee_a: 'a' },
      { id: 'f3', jour: '2026-12-01', pose: 'face', ajoutee_a: 'a' }
    ];
    expect(P.precedente(l, l[3]).id).toBe('f2');
    expect(P.precedente(l, l[0])).toBeNull();
    expect(P.precedente(l, l[1])).toBeNull();
  });

  test('une base par compte', () => {
    expect(P.nomDeLaBase('u1')).not.toBe(P.nomDeLaBase('u2'));
    expect(P.nomDeLaBase('u1')).toBe('trainhub-photos-u1');
  });

  test('reduire ré-encode par un canevas (donc sans métadonnées) et applique l\u2019orientation', async () => {
    const appels = [];
    const bitmap = { width: 4000, height: 3000, close: () => appels.push('close') };
    const env = {
      createImageBitmap: async (f, opt) => { appels.push(['bitmap', opt]); return bitmap; },
      creerCanevas: (l, h) => ({
        getContext: () => ({ drawImage: (b, x, y, w, hh) => appels.push(['dessin', w, hh]) }),
        toBlob: (ok, type, q) => { appels.push(['blob', type, q]); ok({ taille: 1 }); }
      })
    };
    const r = await P.reduire({ nom: 'x' }, env);
    expect(r).toEqual({ blob: { taille: 1 }, largeur: 1080, hauteur: 810 });
    expect(appels).toContainEqual(['bitmap', { imageOrientation: 'from-image' }]);
    expect(appels).toContainEqual(['dessin', 1080, 810]);
    expect(appels).toContainEqual(['blob', 'image/jpeg', 0.85]);
  });
});

describe('photos — rien ne part du téléphone', () => {
  test('photos.js n\u2019ouvre aucune connexion réseau ni la base distante', () => {
    const src = lire('js/photos.js');
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|supabase|Donnees\.|Attente\./);
  });

  test('le code qui câble les photos n\u2019écrit ni dans la file ni dans la base', () => {
    const app = lire('js/app.js');
    const debut = app.indexOf('Carnet corporel, étape 3 : les photos');
    const fin = app.indexOf('Fenêtre d\'un muscle', debut);
    const bloc = app.slice(debut, fin);
    expect(bloc.length).toBeGreaterThan(500);
    expect(bloc).not.toMatch(/Attente\.|Donnees\.|poser[A-Z]\w*\(|supabase|fetch\(/);
  });

  // 23/12/2026 (M32) — la perte se dit, et la protection du navigateur se demande à l'ajout (jamais présentée comme une garantie).
  test('l\u2019écran dit que les photos se perdent avec le téléphone ou l\u2019app, et l\u2019ajout demande la protection du stockage', () => {
    const rendu = lire('js/rendu.js');
    expect(rendu).toMatch(/Si tu changes de téléphone ou si tu supprimes l’app, elles sont perdues\./);
    const app = lire('js/app.js');
    const ajout = app.slice(app.indexOf('async function ajouterUnePhoto'), app.indexOf('function ouvrirUnePhoto'));
    expect(ajout).toMatch(/demanderPersistance\(\)/);
  });

  test('« Tout effacer » en quittant supprime aussi la base de photos du compte', () => {
    const app = lire('js/app.js');
    expect(app).toMatch(/Photos\(\)\.toutEffacer\(racine\.indexedDB, ancien\)/);
  });

  test('la mémoire du compte libère les aperçus', () => {
    const app = lire('js/app.js');
    const f = app.slice(app.indexOf('function oublierLaMemoireDuCompte'));
    expect(f.slice(0, 400)).toMatch(/oublierLesPhotos\(\)/);
  });

  test('câblage : le script est chargé, mis en cache, et l\u2019onglet existe', () => {
    expect(lire('index.html')).toMatch(/<script src="\/js\/photos\.js"><\/script>/);
    expect(lire('service-worker.js')).toMatch(/'\.\/js\/photos\.js'/);
    expect(lire('index.html')).toMatch(/id="carnet-photos"/);
    expect(lire('js/rendu.js')).toMatch(/cle: 'photos', libelle: 'Photos'/);
  });
});
