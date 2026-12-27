/** @jest-environment jsdom */
//
// 24/12/2026 — LE FILM FINIT SUR SA FIN (specs/deltas/2026-12-24-le-film-finit-sur-sa-fin.md) : rien ne se colle après lui. Le résultat du Winter Arc
// se lit dans sa carte de Progression ; les écrans de l'année, par « Ton année en détail », seulement quand « Ton année » joue un film.

process.env.TZ = 'Europe/Paris';

const fs = require('fs');
const path = require('path');
const Modele = require('../../v2/js/modele.js');
const Annee = require('../../v2/js/annee.js');
const Film = require('../../v2/js/annee-film.js');
require('../../v2/js/periode.js');
require('../../v2/js/rendu.js');
const F = require('../banc/fixtures/film-annee.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const APP = lire('js/app.js');
const extraire = (nom) => APP.match(new RegExp('^  function ' + nom + '\\b[\\s\\S]*?^  }', 'm'))[0];
const sp = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');

function sommaire(sur) {
  const cible = document.createElement('div');
  window.THRendu.rendreBilans(cible, Object.assign({ mois: { titre: 'Décembre' }, parcours: {}, revueDesBlocs: [] }, sur));
  return cible;
}

describe('le film finit sur sa fin', () => {
  test('ni bouton, ni message « suite », même avec un contrat Winter Arc', () => {
    ['js/annee-film.js', 'js/annee.js', 'annee/lecteur.js'].forEach((f) => expect(lire(f)).not.toMatch(/Voir la suite|surSuite|'suite'/));
    expect(Film.suite).toBeUndefined();
  });
});

const carte = (fin, jour, mouvements) => {
  const depart = { mois: '2026-11', phrase: 'Une barre à la fois.', mouvements: [{ slug: 'squat', nom: 'Squat (Barre)', mesure: '137,5 kg × 3' }, { slug: 'dips', nom: 'Dips', mesure: '9 reps' }] };
  if (mouvements) depart.mouvements = mouvements;
  const demande = [];
  const ctx = { profil: {}, Profil: { winterArcDe: () => ({ debut: '2026-12-10' }) }, corpus: () => 'corpus', Modele, Moteur: { jourCivil: () => jour || '2026-12-24' },
    nomDuMois: () => 'novembre', ouvrirWinterArc() {}, abandonnerWinterArc() {}, filmDuWinterArc: () => null, winterSansFilm: false,
    faits: { etatDeWinterArc: () => 'actif', departDeWinterArc: () => depart, finDeWinterArc: require('../banc/fixtures/winter-personnes.js').Faits.creer().finDeWinterArc, clotureDeWinterArc: (...a) => { demande.push(a.slice(2)); return fin; } } };
  const v = new Function(...Object.keys(ctx), extraire('carteWinterArc') + '\nreturn carteWinterArc();')(...Object.values(ctx));
  return { v, demande };
};
describe('la carte du Winter Arc dit le résultat', () => {
  const monte = { debut: '2026-12-10', fin: '2026-12-24', mouvements: [{ slug: 'squat', arrivee: { mesure: '137,5 kg × 4' } }] };
  test('« départ → arrivée » pour ce qui a monté ; le reste garde son départ, sans un mot', () => {
    const { v } = carte(monte);
    expect(v.lignes.map((l) => l.v)).toEqual(['137,5 kg × 3 → 137,5 kg × 4', '9 reps']);
    expect(sp(v.sous)).toBe('Ta plus lourde série de travail de novembre, puis ta meilleure depuis le 10 déc. :');
    const texte = sommaire({ winter: v }).querySelector('.bloc-winter').textContent;
    expect(texte).toContain('137,5 kg × 3 → 137,5 kg × 4');
    expect(sp(texte)).toContain('Il va jusqu’au 20 mars.');
  });
  test('en avril, le contrat est fini : ses dates, jamais « depuis »', () => {
    const { v } = carte(Object.assign({}, monte, { fin: '2027-03-20' }), '2027-04-02');
    expect(sp(v.sous)).toBe('Ta plus lourde série de travail de novembre, puis ta meilleure du 10 déc. 2026 au 20 mars 2027 :');
    expect(sommaire({ winter: v }).querySelector('.bloc-winter').textContent).not.toContain('Il va jusqu’au');
  });
  test('rien n’a monté : le départ seul', () => {
    const { v, demande } = carte(null, '2027-01-05');
    expect(v.lignes.map((l) => l.v)).toEqual(['137,5 kg × 3', '9 reps']);
    expect(sp(v.sous)).toBe('Ta plus lourde série de travail de novembre :');
    expect(demande).toEqual([[null, '2027-01-05']]);
  });
});

describe('la carte sans série le mois d’avant (27/12/2026)', () => {
  const squat = { slug: 'squat', nom: 'Squat (Barre)', mesure: '60 kg × 5', premiere: true }, dips = { slug: 'dips', nom: 'Dips', mesure: '9 reps' };
  test('tout part de la première séance ; un mouvement sur deux ; rien encore', () => {
    expect(sp(carte(null, '2027-01-20', [squat]).v.sous)).toBe('Ta première séance du défi sur chaque mouvement :');
    const melange = carte(null, '2027-01-20', [squat, dips]).v;
    expect(sp(melange.sous)).toBe('Ta plus lourde série de travail de novembre :');
    expect(melange.lignes.map((l) => l.n)).toEqual([Modele.nomParle('Squat (Barre)') + ', première séance du défi', 'Dips']);
    const rien = carte(null, '2027-01-20', []).v;
    expect([sp(rien.sous), rien.vide]).toEqual(['Pas de série de travail en novembre sur ces mouvements.', 'Ton départ sera ta première séance du défi sur chacun.']);
  });
});

describe('« Ton année en détail »', () => {
  test('une année qui a un film : oui ; sans les scènes qu’il faut : non', async () => {
    expect(await Annee.aUnFilm(F.vue({}))).toBe(true);
    expect(await Annee.aUnFilm(F.vue({}, { zones: F.ZONES.slice(0, 1) }))).toBe(false);
  });
  test('demandé une seule fois ; posé sous « Ton année », jamais dans un écran redessiné entre-temps', () => {
    const demandes = [], ouverts = [];
    const c = sommaire({ annee: { an: 2026, suite: '', surChoix() { ouverts.push('film'); }, detail: (poser) => demandes.push(poser) } });
    expect(demandes).toHaveLength(1);
    expect(c.querySelector('.bloc-annee-detail')).toBeNull();
    demandes[0]({ surChoix: () => ouverts.push('detail') });
    expect(c.querySelector('.bloc-annee').nextSibling).toBe(c.querySelector('.bloc-annee-detail'));
    c.querySelector('.bloc-annee-detail').click();
    expect(ouverts).toEqual(['detail']);
    c.textContent = '';
    demandes[0]({ surChoix() {} });
    expect(c.children).toHaveLength(0);
  });
  test('film fermé : rien n’est demandé ; ouvert : le détail s’ouvre sans le film', async () => {
    const jouer = async (reglage, oui) => {
      const poses = [], ouverts = [], vues = [];
      const ctx = { reglageDuFilm: () => reglage, Bilans: { periodeDeLAnnee: (an) => an }, vueDuBilan: (p) => { vues.push(p); return {}; },
        Annee: { aUnFilm: () => Promise.resolve(oui) }, ouvrirBilan: (p, o) => ouverts.push([p, o]) };
      new Function(...Object.keys(ctx), 'poser', extraire('detailDeLAnnee') + '\ndetailDeLAnnee(2026, poser);')(...Object.values(ctx), (d) => poses.push(d));
      await new Promise((r) => setTimeout(r));
      poses.forEach((d) => d.surChoix());
      return { vues: vues.length, ouverts };
    };
    expect(await jouer(null, true)).toEqual({ vues: 0, ouverts: [] });
    expect(await jouer('1', false)).toEqual({ vues: 1, ouverts: [] });
    expect(await jouer('1', true)).toEqual({ vues: 1, ouverts: [[2026, { detail: true }]] });
    expect(extraire('vueDuBilan')).toMatch(/vue\.film = o\.detail \? null : reglageDuFilm\(\)/);
  });
});
