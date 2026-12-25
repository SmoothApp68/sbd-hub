/**
 * La musique du film se fabrique sur le téléphone, avant le départ. Un son posé trop tôt se calcule pendant tout le morceau, même muet :
 * chaque bande ne pose un son qu'à l'approche de son heure, et les bandes d'un même film se fabriquent en même temps.
 * Delta : v2-atelier/specs/deltas/2026-12-25-la-musique-se-prepare-plus-vite.md
 */
const fs = require('fs');
const path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/annee', f), 'utf8');

const T = { S1: 18, S2: 24, bandes: 8, DS: .7, TA: 25, G1: 27, G2: 28, avance: true, crans: 4, TC: 32, C1: 32, C2: 36, heures: 30, cardio: 'velo', TM: 38, O1: 38, O2: 41, E1: 42, med: 20,
  TF: 45, F1: 47, F2: 50, T1: 2, T2: 9, L1: 10, P2: 13 };
const FILM = { DUREE: 54, CHOCS: [[5, .4, 0, .6], [30, .4]], PASSAGES: [[0, 0, 9, 11], [0, 0, 28, 30]], K: { T, n: 1000, compte: (t) => t * 80, frappes: [31], clics: [37], grince: 38 },
  AUBE: 44, M: [{ de: 4, a: 20, saute: 14, leve: 12, coups: [6, 7], heures: [], tombe: true, choc: 18 }, { de: 20, a: 40, saute: 32, coups: [], heures: [22, 23, 24] }] };
const ASCENSION = { DUREE: 46, CHOCS: [[12, .4]], alt: (t) => t * 10, K: { HT: 460, passes: [{ t: 15 }], clics: [30], frappes: [35] } };
const ESCALE = { DUREE: 14, ARRIVE: 11, coups: () => [2, 4, 6, 8] };

// un faux atelier de son : il note l'heure de chaque son posé avant que le calcul ne parte
function jouer(fichier, nom) {
  const poses = []; let parti = false, arrets = 0;
  const reglage = () => new Proxy({}, { get: (o, c) => (c in o ? o[c] : () => {}), set: (o, c, v) => { o[c] = v; return true; } });
  const noeud = () => { const n = { connect() {}, stop() {}, start(a) { if (!parti) poses.push(a || 0); } }; ['gain', 'frequency', 'detune', 'Q', 'pan', 'threshold', 'ratio'].forEach((c) => { n[c] = reglage(); }); return n; };
  class Atelier {
    constructor() { ['Gain', 'Oscillator', 'BiquadFilter', 'BufferSource', 'Convolver', 'DynamicsCompressor', 'StereoPanner'].forEach((c) => { this['create' + c] = noeud; }); this.destination = {}; }
    createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
    suspend() { arrets++; return new Promise(() => {}); }
    resume() {}
    startRendering() { parti = true; return Promise.resolve({}); }
  }
  new Function('window', 'Film', 'Ascension', 'Escale', 'FAITS', lire(fichier) + ';return ' + nom)({ OfflineAudioContext: Atelier }, FILM, ASCENSION, ESCALE, {}).fabriquer();
  return { poses, arrets };
}

test.each([['son.js', 'Son'], ['masse-son.js', 'Son'], ['hiver-son.js', 'Son'], ['ascension-son.js', 'SonAscension'], ['escale-son.js', 'SonEscale']])('%s : aucun son posé avant son heure', (fichier, nom) => {
  const r = jouer(fichier, nom);
  expect(r.poses.length).toBeGreaterThan(0);
  expect(r.arrets).toBeGreaterThan(4);
  expect(Math.max(...r.poses)).toBeLessThan(2.1);
});

test('les bandes d’un film se demandent toutes d’un coup, sans s’attendre', () => {
  const demandees = [], sans = { getContext: () => ({}) };
  const bande = (n) => ({ fabriquer: () => { demandees.push(n); return new Promise(() => {}); } });
  const scene = (o) => Object.assign({ DUREE: 20, CHAPITRES: [{ cle: 'x', nom: 'X', de: 0, a: 20 }], CHOCS: [], ESSAI: [1], HEURES: [[0, 0], [20, 20]], K: {}, creer() {}, dessiner() {}, taille() {}, alleger() {} }, o);
  const Son = new Function('document', 'Film', 'Son', 'Escale', 'SonEscale', 'Ascension', 'SonAscension', lire('montage.js').replace('var Film, Son;', '') + ';return Son')(
    { createElement: () => sans, getElementById: () => sans }, scene({ COUPE: 12, COUPE_ESCALE: 8 }), bande('film'), scene(), bande('escale'), scene(), bande('tractions'));
  Son.fabriquer();
  expect(demandees.sort()).toEqual(['escale', 'film', 'tractions']);
});
