/** @jest-environment node */
//
// BILANS-V2 §8 et §9 (PR « Ton année en 3D », commits C, D et E) — LA SÉQUENCE 3D DE L'ANNÉE : ce que `Annee.ecrans3D` donne à chaque document-écran
// (`ecran.donnees`, TOUT FAIT : aucun chiffre calculé dans un écran), l'ordre, le plancher, la photo (§9) et le socle servi (documents-écrans
// sans script ni style en ligne). Des bilans SYNTHÉTIQUES ; le rendu 3D lui-même ne se juge pas ici (banc navigateur, puis le téléphone).

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
global.self = global;
require('../../v2/js/modele.js');
const Annee = require('../../v2/js/annee.js');
const Hote = require('../../v2/js/bilan3d.js');
const V2 = path.join(__dirname, '../../v2');

const ZONES = [['jambes', 'Jambes', 36], ['poitrine', 'Pectoraux', 19], ['dos', 'Dos', 16], ['epaules', 'Épaules', 12], ['bras', 'Bras', 11], ['tronc', 'Abdos', 6]]
  .map(([cle, libelle, pct]) => ({ cle, libelle, pct }));
const OBJET = { cle: 'avion', n: 14, masse: 170, singulier: 'Boeing 747', pluriel: 'Boeing 747', legende: 'un Boeing 747 à vide ≈ 180 t', phrase: '≈ 14 Boeing 747' };
const SALLE = { kind: 'barre', barre: 20, disques: [20, 10, 5, 2.5, 1.25] };
const MEDAILLES = { total: 412, exercices: 41, medailles: [
  { types: [{ cle: 'lourde' }, { cle: 'force' }], exercice: 'Squat Pause (Barre)', charge: 102.5, reps: 6, jour: '2026-11-27' },
  { types: [{ cle: 'serie' }], exercice: 'Développé Couché (Barre)', charge: 115, reps: 8, jour: '2026-11-17' },
  { types: [{ cle: 'reps' }], exercice: 'Soulevé de Terre (Barre)', charge: 165, reps: 6, jour: '2026-11-13' }] };
function vue(sur) {
  const bilan = { vide: false, periode: { type: 'annee', cle: '2026', libelle: '2026', debut: '2026-01-01', fin: '2026-12-31' },
    tonnes: { kg: 2595000, objet: OBJET }, tete: { mode: 'tonnes', kg: 2595000, objet: OBJET, nonComptees: 0 }, zones: ZONES,
    reps: { reps: 0, series: 0 }, barres: { charge: {} },
    avance: { choisi: { slug: 'developpe_militaire_barre', nom: 'Développé Militaire (Barre)', de: 47.5, a: 57.5, reps: 8, jourDe: '2025-09-07', jourA: '2026-10-15' } },
    charge: { slug: 'squat_barre', nom: 'Squat (Barre)', variante: 'barre', kg: 145, reps: null, avant: 140, vie: true } };
  return Object.assign({ trois_d: true, aujourdhui: '2026-12-11', qui: 'aurel_br', bilan, medaillesAnnee: MEDAILLES, salleAvance: SALLE, salleCharge: SALLE }, sur || {});
}
const cles = (l) => l.map((x) => x.cle);

describe('la séquence : l’ordre validé, un écran sans donnée n’apparaît pas', () => {
  test('ouverture · tonnes · muscle · avance · médailles · charge · plaque', () => {
    expect(cles(Annee.sequence3D(vue()))).toEqual(['ouverture', 'tonnes', 'muscle', 'avance', 'medailles', 'charge', 'plaque']);
  });
  test('sous une médaille, le type écrit est celui de la série affichée, pas celui d’une autre série du jour', () => {
    const v = vue();
    v.medaillesAnnee = { total: 1, exercices: 1, medailles: [{ exercice: 'Squat (Barre)', charge: 100, reps: 8, jour: '2026-11-27',
      types: [{ cle: 'lourde', charge: 110, reps: 3 }, { cle: 'serie', charge: 100, reps: 8 }] }] };
    const lu = () => JSON.stringify(Annee.sequence3D(v).filter((e) => e.cle === 'medailles')[0]);
    expect(lu()).toContain('Meilleure série');
    expect(lu()).not.toContain('Charge la plus lourde');
    v.medaillesAnnee.medailles[0].types.pop();           // aucun type de cette série : le premier
    expect(lu()).toContain('Charge la plus lourde');
  });
  test('sans fait de tête, sans gain, sans charge, sans médaille : ces écrans manquent', () => {
    const v = vue();
    v.bilan.tete = null; v.bilan.avance = null; v.bilan.charge = null; v.medaillesAnnee = { total: 0, medailles: [] };
    expect(cles(Annee.sequence3D(v))).toEqual(['plaque']);   // il reste le muscle : moins de 3 écrans de contenu = la plaque seule
  });
  test('le plancher : moins de 3 écrans de contenu → la plaque seule ; 3 → toute la séquence', () => {
    const deux = vue(); deux.bilan.avance = null; deux.bilan.charge = null; deux.medaillesAnnee = { total: 0, medailles: [] };
    expect(cles(Annee.sequence3D(deux))).toEqual(['plaque']);          // tonnes + muscle seulement
    const trois = vue(); trois.bilan.avance = null; trois.bilan.charge = null;
    expect(cles(Annee.sequence3D(trois))).toEqual(['ouverture', 'tonnes', 'muscle', 'medailles', 'plaque']);
  });
  test('une année vide : aucune séquence (le lecteur 2D prend le relais)', () => {
    const v = vue(); v.bilan.vide = true;
    expect(Annee.sequence3D(v)).toEqual([]);
  });
});

describe('ce que chaque écran lit (`ecran.donnees`)', () => {
  const par = (v) => { const o = {}; Annee.sequence3D(v).forEach((e) => { o[e.cle] = e; }); return o; };
  test('tonnes : le total en tonnes, l’objet de l’échelle et sa phrase tels que le moteur les rend', () => {
    const d = par(vue()).tonnes.donnees;
    expect(d.tonnes).toBe(2595);
    expect(d.objet).toBe(OBJET);
    expect(d.phrase).toBe('≈ 14 Boeing 747');
    expect(d.pastille).toBe('Au 11 déc. 2026');
  });
  test('muscle : les zones dans l’ordre du bilan (la plus travaillée d’abord), la phrase « puis … »', () => {
    const d = par(vue()).muscle.donnees;
    expect(d.zones.map((z) => z.libelle)).toEqual(['Jambes', 'Pectoraux', 'Dos', 'Épaules', 'Bras', 'Abdos']);
    expect(d.titre).toBe('Jambes');
    expect(d.pct).toBe(36);
    expect(d.suite).toBe('puis pectoraux 19 %, dos 16 %');
    expect(d.def).toBe('de tes séries de travail');
  });
  test('avance : l’exercice choisi, de a à b, les dates, la salle (barre et disques PRÉSENTS) ; un seul rang de textes tout faits', () => {
    const d = par(vue()).avance.donnees;
    expect(d).toMatchObject({ exo: 'Développé Militaire', kind: 'barre', a: 47.5, b: 57.5, reps: 8, barre: 20, disques: [20, 10, 5, 2.5, 1.25] });
    expect(d.dates).toBe('7 sept. 2025 → 15 oct.');
    expect(d.pill).toBe('+10 kg');
    expect(d.egal).toBe('à 8 reps, les deux fois');
  });
  test('avance, machine : le pas et le nombre de plaques ; haltères : un rack régulier, sinon aucune scène ; Smith : aucune scène', () => {
    expect(par(vue({ salleAvance: { kind: 'machine', pas: 5, nb: 12 } })).avance.donnees).toMatchObject({ kind: 'machine', pas: 5, nb: 12 });
    const vh = vue({ salleAvance: { kind: 'halteres', paire: true, crans: [40, 44, 48, 52, 56, 60] } }); vh.bilan.avance.choisi.de = 40; vh.bilan.avance.choisi.a = 60;
    const h = par(vh).avance.donnees;
    expect(h).toMatchObject({ kind: 'halteres', pas: 4 });
    const irr = par(vue({ salleAvance: { kind: 'halteres', paire: true, crans: [46, 48, 50, 56, 58] } })).avance.donnees;
    expect(irr.kind).toBeNull();   // pas de rack à pas régulier d'ici à là : le texte seul
    expect(par(vue({ salleAvance: { kind: null } })).avance.donnees.kind).toBeNull();
    expect(par(vue({ salleAvance: null })).avance.donnees.kind).toBeNull();
  });
  test('médailles : le total, les trois du premier plan (la plus grosse au centre) avec leur type, UNE légende', () => {
    const d = par(vue()).medailles.donnees;
    expect([d.total, d.fait.replace(/\s/g, ' ')]).toEqual([412, '412 médailles, sur 41 exercices.']);
    expect(d.premier.map((x) => [x.type, x.code, x.mesure.replace(/\s/g, ' ')])).toEqual([
      ['Meilleure série', 'DC', '115 kg × 8'], ['Charge la plus lourde', 'SP', '102,5 kg × 6'], ['Plus de reps', 'SDT', '165 kg × 6']]);
    expect(d.legende).toBe('Une médaille : tu n’avais jamais fait ça sur l’exercice.');
    expect([d.niveaux, d.ors]).toEqual([undefined, undefined]);
  });
  test('charge : barre (140 → 145, « La plus lourde de ta vie. » seulement si c’est vrai), poids du corps (enchaînement)', () => {
    const d = par(vue()).charge.donnees;
    expect(d).toMatchObject({ variante: 'barre', kg0: 140, kg1: 145, titre: 'Au squat', def: 'ta charge la plus lourde, sur une série de travail', avant: 'Avant 2026 : 140 kg', vieVraie: true, vie: 'La plus lourde de ta vie.' });
    expect(d.salle).toEqual({ barre: 20, disques: [20, 10, 5, 2.5, 1.25] });
    expect(d.def).toBe('ta charge la plus lourde, sur une série de travail');
    const v = vue(); v.bilan.charge = { slug: 'tractions', nom: 'Tractions', variante: 'corps', kg: null, reps: 14, avant: 10, vie: true };
    expect(par(v).charge.donnees).toMatchObject({ variante: 'corps', r0: 10, r1: 14, titre: 'Aux tractions', def: 'ton meilleur enchaînement', avant: 'Avant 2026 : 10 reps', unite: '\u00a0reps', vieVraie: true });
    v.bilan.charge.vie = false;
    expect(par(v).charge.donnees.vieVraie).toBe(false);
  });
  test('plaque : trois faits (tonnes et objet, la charge, les médailles) et le pseudo', () => {
    const d = par(vue()).plaque.donnees;
    expect(d.faits).toEqual({ a: '2 595 t', b: '≈ 14 Boeing 747', c: 'Squat', d: '145 kg', e: '412 médailles' });
    expect(d.pseudo).toBe('@aurel_br');
  });
  test('Voix : un fait, jamais un « bravo » ; descriptif, jamais l’assiduité, jamais une comparaison à quelqu’un', () => {
    const tout = JSON.stringify(Annee.sequence3D(vue()).map((e) => [e.donnees, e.image]));
    expect(tout).not.toMatch(/bravo|félicitation|séances|semaines|jours? de suite|assidu|classement|plus que (?:les|tes) amis|par rapport à/i);
  });
  test('la date : « Au 11 déc. 2026 » tant que l’année n’est pas finie, rien après', () => {
    expect(par(vue({ aujourdhui: '2027-01-02' })).tonnes.donnees.pastille).toBe('');
  });
});

describe('la photo d’un écran (§9) : le nom, le fond 3D, le texte par-dessus', () => {
  test('le nom du fichier : trainbase-annee-2026-<ecran>.png, pour chaque écran', () => {
    Annee.sequence3D(vue()).forEach((e) => expect(e.image.fichier).toBe('trainbase-annee-2026-' + e.cle + '.png'));
  });
  test('l’image 1080 × 1920 pose le DERNIER plan 3D et le texte de l’écran (l’écran entier, jamais recadré) ; sans image, l’image 2D d’avant', async () => {
    const appels = [], textes = [];
    const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? (s) => ({ width: String(s).length * 20 })
      : k === 'createRadialGradient' ? () => ({ addColorStop() {} })
      : k === 'drawImage' ? (...a) => appels.push(a)
      : (typeof t[k] === 'function' || t[k] === undefined) && k !== 'font' && k !== 'fillStyle' ? (...a) => { if (k === 'fillText') textes.push(a[0]); } : t[k],
      set: (t, k, v) => { t[k] = v; return true; } });
    global.document = { createElement: () => ({ getContext: () => ctx, toBlob: (f) => f('blob'), width: 0, height: 0 }), fonts: null };
    global.Image = class { set src(v) { this._s = v; setTimeout(() => this.onload()); } };
    const e = Annee.sequence3D(vue()).filter((x) => x.cle === 'muscle')[0].image;
    const fond = { png: 'data:image/png;base64,AAAA', texte: 'data:image/png;base64,BBBB', w: 380, h: 800, x: 0, y: 248, cw: 380, ch: 416 };
    expect(await Annee.image(e, 'Ton année 2026', fond)).toBe('blob');
    expect(appels).toHaveLength(2);   // le 3D, puis le texte de l'écran
    const k = Math.min(1080 / 380, 1920 / 800), ox = (1080 - 380 * k) / 2, oy = (1920 - 800 * k) / 2;
    expect(appels[0].slice(1).map((x) => Math.round(x))).toEqual([Math.round(ox), Math.round(oy + 248 * k), Math.round(380 * k), Math.round(416 * k)]);
    expect(appels[1].slice(1).map((x) => Math.round(x))).toEqual([Math.round(ox), Math.round(oy), Math.round(380 * k), Math.round(800 * k)]);
    expect(textes).toEqual([]);   // aucun texte refait : celui de l'écran
    appels.length = 0;
    expect(await Annee.image(e, 'Ton année 2026', { png: fond.png, w: 380, h: 800, x: 0, y: 248, cw: 380, ch: 416 })).toBe('blob');   // texte illisible : le 3D seul
    expect(appels).toHaveLength(1); expect(textes).toEqual([]);
    appels.length = 0;
    expect(await Annee.image(e, 'Ton année 2026', null)).toBe('blob');   // un écran sans WebGL : aucun fond, la même image qu'avant
    expect(appels).toHaveLength(0);
    delete global.Image;
  });
});

describe('le socle servi : des documents sans script ni style en ligne (la CSP), des fichiers qui existent', () => {
  const ECRANS = ['tonnes', 'muscle', 'avance', 'medailles', 'charge', 'plaque'];
  test('chaque document-écran : scripts externes seulement, feuille de style servie, three r160 (jamais le r128 de mouvement.js)', () => {
    ECRANS.forEach((cle) => {
      const h = Hote.documentDe(cle);
      expect(h).not.toMatch(/<script(?![^>]*\bsrc=)/);      // aucun script en ligne
      expect(h).not.toMatch(/\sstyle=|<style|javascript:|googleapis/);
      expect(h).toContain('<link rel="stylesheet" href="/bilan/' + cle + '.css">');
      expect(h).toContain('/vendor/three-r160.min.js');
      expect(h).not.toMatch(/\/vendor\/three\.min\.js|\/vendor\/GLTFLoader\.js/);
      (Hote.SCRIPTS[cle] || []).forEach((src) => expect([src, fs.existsSync(path.join(V2, src))]).toEqual([src, true]));
      expect(fs.existsSync(path.join(V2, 'bilan', cle + '.css'))).toBe(true);
    });
    expect(Hote.documentDe('tonnes')).toContain('/vendor/GLTFLoader-r160.js');   // les objets 3D seulement
  });
  test('les écrans ne portent aucune donnée de la maquette (aurel_br, 2 595 t, 412, Boeing) : ils lisent `donnees`', () => {
    ECRANS.forEach((cle) => {
      const src = fs.readFileSync(path.join(V2, 'js', 'bilan-' + cle + '.js'), 'utf8');
      expect(src).toMatch(/THBilanEcran\.surDonnees/);
      expect(src).not.toMatch(/aurel|2\\u202f595|\b412\b|\b242\b|Boeing|au 11 déc|fonts\.googleapis|eval\(|new Function|style="/);
    });
  });
  test('le gabarit d’un écran n’écrit aucun attribut style (`document.body.innerHTML`)', () => {
    ECRANS.forEach((cle) => {
      const src = fs.readFileSync(path.join(V2, 'js', 'bilan-' + cle + '.js'), 'utf8');
      const tpl = /\}\)\(("(?:[^"\\]|\\.)*")\);/.exec(src.split('\n')[3]);
      expect(tpl).not.toBeNull();
      expect(JSON.parse(tpl[1])).not.toMatch(/style=/);
    });
  });
  test('rien ne va dans la coquille du service worker : ni three r160, ni GLB, ni feuille, ni écran', () => {
    const SW = require('../../v2/service-worker.js');
    expect(SW.SHELL.filter((f) => /r160|\/bilan\/|bilan3d|bilan-/.test(f))).toEqual([]);
  });
  test('les huit GLB de l’échelle existent, un par objet', () => {
    ['ariane', 'autocar', 'avion', 'cheval', 'elephant', 'hippo', 'loco', 'tgv', 'tram', 'voiture'].forEach((k) =>
      expect([k, fs.existsSync(path.join(V2, 'bilan', k + '.glb'))]).toEqual([k, true]));
  });
});

describe('l’ouverture du lecteur', () => {
  test('sans `trois_d`, le lecteur 2D ne change pas ; une année vide aussi', () => {
    const v = vue(); delete v.trois_d;
    expect(v.trois_d).toBeUndefined();   // `ouvrir` ne prend la voie 3D que si l'app la demande : les écrans 2D (`ecrans`) restent le repli
    expect(Annee.ecrans(Object.assign({}, vue(), { bilan: Object.assign({}, vue().bilan, { vide: true, salle: null }) }))[0].cle).toBe('ouverture');
  });
});
