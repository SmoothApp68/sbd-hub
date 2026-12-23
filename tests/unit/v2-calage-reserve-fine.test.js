// 23/12/2026 (décision d'Aurélien, coach en direct PR 3, MOTEUR « Delta du 23/12/2026 — la réserve fine pendant la recherche de charge ») : PENDANT la recherche de charge, la question
// « Il t'en restait combien ? » a six réponses (0 · 1 · 2 · 3-5 · 6-9 · 10 ou +) et le saut suit la réponse. `reste_3_plus` garde son sens (3 ou plus) ; pour tout autre lecteur
// les trois valeurs fines valent « 3 ou + ». jsdom : `rendu.js` se termine par `this`.
const fs = require('fs');
const path = require('path');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const M = require('../../v2/js/moteur.js');
const Palier = window.THPalier;
const Seance = require('../../v2/js/seance.js');

const FINES = ['reste_3_5', 'reste_6_9', 'reste_10_plus'];
const cal = (equipement, charge, reps, ressenti) => M.calagePremiereFois({ equipement, reps: 10, debutant: true, series: [{ charge, reps, ressenti }] }).suivante;

describe('la réserve fine : une lecture, plusieurs lecteurs', () => {
  test('pour la grille de partout, les trois valeurs fines valent « 3 ou + » ; reste_3_plus ne change pas', () => {
    FINES.concat(['reste_3_plus']).forEach((r) => {
      expect(Palier.reserveDeSerie({ ressenti: r })).toBe(3);
      expect(Palier.cranDeSerie({ ressenti: r })).toBe('facile');
    });
    expect(Palier.reserveDeSerie({ ressenti: 'reste_2' })).toBe(2);
  });
  test('la réserve fine (en reps) : le milieu de la case, 10 ou + est un plancher ; un RPE reste borné à la grille', () => {
    expect([0, 1, 2].map((n) => Palier.resteFinDeSerie({ ressenti: 'reste_' + n }))).toEqual([0, 1, 2]);
    expect(Palier.resteFinDeSerie({ ressenti: 'reste_3_plus' })).toBe(3);
    expect(Palier.resteFinDeSerie({ ressenti: 'reste_3_5' })).toBe(4);
    expect(Palier.resteFinDeSerie({ ressenti: 'reste_6_9' })).toBe(7.5);
    expect(Palier.resteFinDeSerie({ ressenti: 'reste_10_plus' })).toBe(12);
    expect(Palier.resteFinDeSerie({ rpe: 6 })).toBe(3);
    expect(Palier.resteFinDeSerie({})).toBeNull();
    expect(Palier.resteFinDeSerie(null)).toBeNull();
  });
  test('la saisie accepte les trois valeurs, rien d’autre', () => {
    FINES.forEach((r) => expect(Seance.RESSENTIS).toContain(r));
    expect(Seance.RESSENTIS).toHaveLength(7);
  });
});

describe('le saut suit la réponse', () => {
  test('barre, 40 kg × 10 : « 10 ou + » monte plus que « 3 ou + » (52,5 contre 50) ; 6-9 monte au moins de 25 % ; 3-5, une réponse bornée, suit l’estimation (45)', () => {
    expect(cal('barre', 40, 10, 'reste_3_plus').charge).toBe(50);
    expect(cal('barre', 40, 10, 'reste_3_5').charge).toBe(45);
    expect(cal('barre', 40, 10, 'reste_6_9').charge).toBeGreaterThanOrEqual(50);
    expect(cal('barre', 40, 10, 'reste_10_plus').charge).toBeGreaterThan(cal('barre', 40, 10, 'reste_3_plus').charge);
  });
  test('machine : même ordre, au cran du matériel (jamais un pourcentage brut)', () => {
    const t = ['reste_3_5', 'reste_6_9', 'reste_10_plus'].map((r) => cal('machine', 40, 10, r).charge);
    expect(t[0]).toBeLessThanOrEqual(t[1]);
    expect(t[1]).toBeLessThanOrEqual(t[2]);
    t.forEach((c) => expect(c % 5).toBe(0));
  });
  test('la réponse monte plus loin : plus la réserve dite est haute, jamais moins', () => {
    ['barre', 'haltere', 'machine', 'poulie'].forEach((eq) => {
      const ordre = ['reste_2', 'reste_3_5', 'reste_6_9', 'reste_10_plus'].map((r) => cal(eq, 40, 10, r).charge);
      for (let i = 1; i < ordre.length; i++) expect(ordre[i]).toBeGreaterThanOrEqual(ordre[i - 1]);
    });
  });
  test('les séries d’avant ne changent pas : reste_2 = un cran, reste_0 = ne monte pas, sans réponse = la visée tient', () => {
    expect(cal('barre', 40, 10, 'reste_2')).toMatchObject({ charge: 42.5, pourquoi: 'un_cran' });
    expect(cal('barre', 40, 10, null)).toMatchObject({ charge: 40, pourquoi: 'tenue' });
    expect(cal('barre', 40, 10, 'reste_0').charge).toBeLessThanOrEqual(40);
  });
  test('la fourchette de la ligne décide de la cible : le milieu de la zone, jamais un nombre recopié', () => {
    const lourd = M.calagePremiereFois({ equipement: 'barre', reps: 4, debutant: true, series: [{ charge: 80, reps: 4, ressenti: 'reste_10_plus' }] }).suivante;
    const mix = M.calagePremiereFois({ equipement: 'barre', reps: 8, debutant: true, series: [{ charge: 80, reps: 8, ressenti: 'reste_10_plus' }] }).suivante;
    expect(lourd.charge).toBeGreaterThan(80);
    expect(mix.charge).toBeGreaterThan(80);
  });
});

describe('l’écran : six boutons pendant la recherche, quatre ailleurs', () => {
  function barre(vue) {
    const cible = document.createElement('div');
    window.THRendu.rendreRepos(cible, { restant: 59, cible: 60, pas: 15, question: Object.assign({ cle: 'a', serie: '30 kg × 11', choisi: null, surChoix() {}, surPasser() {} }, vue) });
    return Array.from(cible.querySelectorAll('.repos-q button')).map((b) => b.textContent);
  }
  test('hors recherche : 0 · 1 · 2 · 3 ou + · Passer', () => {
    expect(barre({})).toEqual(['0', '1', '2', '3 ou +', 'Sans réponse']);
  });
  test('pendant la recherche (tout profil, `fine`) : 0 · 1 · 2 · 3-5 · 6-9 · 10 ou + · Passer', () => {
    expect(barre({ fine: true })).toEqual(['0', '1', '2', '3-5', '6-9', '10 ou +', 'Sans réponse']);
  });
});

describe('la base : la migration élargit seulement la contrainte', () => {
  const sql = fs.readFileSync(path.join(__dirname, '../../v2-atelier/migrations-proposees/v2_168_ressenti_reste_fin.sql'), 'utf8');
  test('les sept valeurs, dans une transaction, avec un contrôle avant et après, sans toucher aucune ligne', () => {
    ['reste_3_plus', 'reste_2', 'reste_1', 'reste_0', 'reste_3_5', 'reste_6_9', 'reste_10_plus'].forEach((v) => expect(sql).toContain("'" + v + "'"));
    expect(sql).toMatch(/^BEGIN;/m);
    expect(sql).toMatch(/^COMMIT;/m);
    expect(sql).not.toMatch(/\b(UPDATE|DELETE|INSERT|TRUNCATE|DROP TABLE)\b/);
    expect(sql).toMatch(/RAISE EXCEPTION/);
  });
  test('les valeurs de la saisie sont exactement celles de la contrainte', () => {
    const dansSql = (sql.match(/ARRAY\[([^\]]+)\]/)[1].match(/reste_\w+/g)).sort();
    expect(dansSql).toEqual(Seance.RESSENTIS.slice().sort());
  });
});
