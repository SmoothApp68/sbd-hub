'use strict';
// L'app installée reste en mémoire : rouverte un autre jour, elle montre ce jour-là, pas celui où l'écran a été dessiné (23/12/2026).
// Le parcours complet, dans un navigateur, est la section `minuit` du banc de séance ; ici, les fonctions d'app.js elles-mêmes.
const fs = require('fs'), path = require('path'), vm = require('vm');
global.THModele = require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
const SRC = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const extraire = (nom) => {
  const m = SRC.match(new RegExp('^  function ' + nom + '\\b[\\s\\S]*?^  }', 'm'));
  if (!m) throw new Error('introuvable dans app.js : ' + nom);
  return m[0];
};
const DIMANCHE = new Date(2027, 1, 28, 23, 50).getTime(), LUNDI = new Date(2027, 2, 1, 8, 0).getTime();

function bac(plus) {
  const rendus = [], annonces = [];
  let t = DIMANCHE;
  class Horloge extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }
  const ctx = Object.assign({
    Semaine, Date: Horloge, lundiAffiche: null, sessionActive: {}, feuille: null, voileOuvert: null, ecranCourant: 'volume',
    Moteur: { jourCivil: (v) => new Date(v).toDateString() }, doc: { activeElement: null },
    racine: { location: { pathname: '/progression/volume' } }, Routeur: { analyser: (p) => p },
    jourDessine: new Date(DIMANCHE).toDateString(), rendreRoute: (r) => rendus.push(r),
    jourDesAnnonces: new Date(DIMANCHE).toDateString(), userId: () => 'moi', annoncerLesBilans: (u) => annonces.push(u)
  }, plus);
  vm.createContext(ctx);
  vm.runInContext(['poserLaSemaine', 'lundiALEcran', 'suivreLeJour'].map(extraire).join('\n') +
    SRC.match(/\n  var ECRANS_A_REDESSINER = [^;]*;/)[0], ctx);
  return { ctx, rendus, annonces, demain: () => { t = LUNDI; } };
}

describe('la semaine à l\'écran', () => {
  test('« la semaine en cours » suit le jour ; une semaine passée choisie reste', () => {
    const b = bac();
    b.ctx.poserLaSemaine(b.ctx.lundiALEcran());
    expect(b.ctx.lundiALEcran().getDate()).toBe(22);
    b.demain();
    expect(b.ctx.lundiALEcran().getMonth()).toBe(2);
    expect(b.ctx.lundiALEcran().getDate()).toBe(1);
    b.ctx.poserLaSemaine(new Date(2027, 1, 15));
    expect(b.ctx.lundiALEcran().getDate()).toBe(15);
  });
});

describe('le retour au premier plan', () => {
  test('le même jour : rien ; un autre jour : l\'écran se redessine par sa route', () => {
    const b = bac();
    b.ctx.suivreLeJour(); expect(b.rendus).toEqual([]);
    b.demain(); b.ctx.suivreLeJour(); expect(b.rendus).toEqual(['/progression/volume']);
  });
  test('un autre jour : les bilans prêts s\'annoncent, comme à l\'ouverture (la nuit du 31 décembre)', () => {
    const b = bac();
    b.ctx.suivreLeJour(); expect(b.annonces).toEqual([]);
    b.demain(); b.ctx.suivreLeJour(); expect(b.annonces).toEqual(['moi']);
  });
  test('minuit passé pendant une séance : l\'écran est déjà du jour, l\'annonce attendait quand même', () => {
    const b = bac({ jourDessine: new Date(LUNDI).toDateString() });
    b.demain(); b.ctx.suivreLeJour();
    expect([b.rendus, b.annonces]).toEqual([[], ['moi']]);
  });
  test('avant la première synchronisation, rien ne s\'annonce : elle le fera', () => {
    const b = bac({ jourDesAnnonces: null });
    b.demain(); b.ctx.suivreLeJour(); expect(b.annonces).toEqual([]);
  });
  test.each([
    ['une séance en cours', { ecranCourant: 'seance' }], ['l\'éditeur de routine', { ecranCourant: 'routine' }],
    ['le questionnaire', { ecranCourant: 'questionnaire' }], ['le récap', { ecranCourant: 'recap' }],
    ['une feuille ouverte', { feuille: {} }], ['un voile ouvert', { voileOuvert: {} }],
    ['un champ sous le doigt', { doc: { activeElement: { tagName: 'INPUT' } } }], ['pas de session', { sessionActive: null }]
  ])('%s : jamais touché', (_, plus) => {
    const b = bac(plus);
    b.demain(); b.ctx.suivreLeJour();
    expect([b.rendus, b.annonces]).toEqual([[], []]);
  });
});
