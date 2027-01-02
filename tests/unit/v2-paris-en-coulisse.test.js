/**
 * « Les paris en coulisse » (29/11/2026, maquette paris-en-coulisse validée) — le compte « le coach en a tenu N sur M »
 * quitte le récap de fin de séance, le mois et l'année ; il vit à UN endroit : Profil › À propos › À propos de mon coach.
 *   · la page lit `faits.parisDuCoach` (un compte depuis le début, jamais par période) et ne calcule rien ;
 *   · 02/01/2027 : « juste », « trop basse », « trop haute » (la règle : `v2-previsions-verifiees`) ; 10 lignes, « Voir plus anciens » ;
 *   · sans prévision vérifiée : une phrase, jamais « 0 sur 0 » ;
 *   · rien n'est écrit : le rendu et le fait ne touchent pas aux paris (`predictions` reste immuable).
 */
const fs = require('fs');
const path = require('path');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/modele.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Bilan = require('../../v2/js/bilan.js');
const Rendu = () => window.THRendu;
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');

const VERDICTS = ['juste', 'basse', 'haute'], ETATS = ['Juste', 'Trop basse', 'Trop haute'];
const ligne = (nom, v, k) => ({ nom, verdict: VERDICTS[v], etat: ETATS[v], quand: 'mardi ' + k + ' nov.', prevu: 'prévu 100 kg × 5, il t’en resterait 2', fait: 'Fait 100 kg × 5, il t’en restait 0',
  explication: v ? 'Je prévoyais 7 reps possibles. D’après ta réponse, tu pouvais en faire 5.' : null });
const PARIS = (n, o) => Object.assign({ verifies: 40, peu: null, valeur: '27 justes sur 40', parts: Bilan.partsDuCompte({ verifies: 40, juste: 27, basse: 5, haute: 8 }),
  lignes: Array.from({ length: n }, (_, k) => ligne('Exo ' + k, k % 3, k + 1)) }, o);
const P = Bilan.PARIS_DU_COACH;
const rendre = (paris) => {
  const c = document.createElement('div');
  Rendu().rendreFeuilleParisDuCoach(c, Object.assign({}, P, { paris }));
  return c;
};

describe('la page « À propos de mon coach »', () => {
  test('le compte, la barre des trois, ce que je compte, puis les dix dernières prévisions', () => {
    const c = rendre(PARIS(14));
    expect(c.querySelector('.feuille-t').textContent).toBe('À propos de mon coach');
    expect(c.querySelector('.paris-intro').textContent).toBe(P.intro);
    expect(c.querySelector('.paris-compte').textContent).toBe('40prévisions vérifiées');
    expect(Array.from(c.querySelectorAll('.paris-barre i')).map((i) => i.style.flexGrow)).toEqual(['27', '5', '8']);
    expect(Array.from(c.querySelectorAll('.paris-legende span')).map((x) => x.textContent)).toEqual(['27 justes', '5 trop basses', '8 trop hautes']);
    expect(c.querySelectorAll('.paris-regle')).toHaveLength(3);
    expect(c.textContent).toContain(P.horsCompte);
    expect(c.querySelectorAll('.paris-ligne')).toHaveLength(10);
  });
  test('« Voir plus anciens » montre la suite, puis disparaît', () => {
    const c = rendre(PARIS(14));
    const plus = c.querySelector('.paris-plus');
    expect(plus.hidden).toBe(false);
    plus.click();
    expect(c.querySelectorAll('.paris-ligne')).toHaveLength(14);
    expect(plus.hidden).toBe(true);
    expect(rendre(PARIS(6)).querySelector('.paris-plus').hidden).toBe(true);
  });
  test('chaque ligne dit son verdict et, si elle n’est pas juste, l’écart en clair, sans jugement', () => {
    const c = rendre(PARIS(3)), lignes = Array.from(c.querySelectorAll('.paris-ligne'));
    expect(lignes.map((l) => l.querySelector('.paris-etat').textContent)).toEqual(ETATS);
    expect(lignes.map((l) => !!l.querySelector('.paris-explication'))).toEqual([false, true, true]);
    expect(c.textContent).not.toMatch(/bravo|échec|raté|pas réussi|atteinte|0 sur 0/i);
  });
  test('moins de 10 vérifiées : la liste, sans compte ni barre', () => {
    const peu = '4 prévisions vérifiées. Je donne le compte à partir de 10.', c = rendre(PARIS(4, { verifies: 4, peu, valeur: null }));
    expect(c.querySelector('.paris-peu').textContent).toBe(peu);
    expect(c.querySelector('.paris-barre')).toBeNull();
    expect(c.querySelectorAll('.paris-ligne')).toHaveLength(4);
  });
  test('aucune vérifiée : la phrase et la règle, ni compte ni liste', () => {
    const c = rendre(null);
    expect(c.querySelector('.paris-peu').textContent).toBe('Aucune prévision vérifiée pour l’instant.');
    expect(c.textContent).toContain(P.horsCompte);
    expect(c.querySelector('.paris-valeur')).toBeNull();
    expect(c.querySelector('.paris-liste')).toBeNull();
  });
});

describe('le compte ne vit plus que là (lecteurs retirés)', () => {
  test('« Trop haute » en ambre, jamais en rouge (styles.css)', () => {
    const css = lire('styles.css');
    expect(css).toMatch(/\.paris-haute\{--verdict:var\(--accent\)\}/);
    expect(css.slice(css.indexOf('.paris-intro'))).not.toMatch(/#[a-f0-9]{3,6}|red|rouge/i);
  });
  test('ni le récap, ni la carte du mois ou de l’année, ni le bloc de Progression ne lisent le compte', () => {
    expect(lire('js/rendu.js')).not.toMatch(/Ce que le coach avait visé|recap-pari|recap-premier|paris tenus/);
    expect(lire('js/annee.js')).not.toMatch(/Le détail des paris|Et le coach|b\.coach|vue\.paris|cle: 'coach'/);
    expect(lire('js/bilans.js')).not.toMatch(/sortie\.coach|compteLe|compterParis/);
    expect(lire('js/faits.js')).not.toMatch(/phrasePremierPari|Bilan\.PHRASE_PREMIER/);
    const app = lire('js/app.js');
    expect(app).not.toMatch(/vue\.paris\b|bm\.coach/);
  });
  test('un seul écrivain du compte : la ligne du Profil et la page passent par `faits.parisDuCoach`, aucune écriture', () => {
    const app = lire('js/app.js');
    const a = app.slice(app.indexOf('function ligneParisDuCoach'), app.indexOf('function ouvrirMentions'));
    expect((a.match(/faits\.parisDuCoach\(/g) || []).length).toBe(1);
    const b = app.slice(app.indexOf('function ouvrirParisDuCoach'), app.indexOf('function ouvrirMotsDuCoach'));
    expect(b).toMatch(/faits\.parisDuCoach\(/);
    expect(a + b).not.toMatch(/poser|ajouterRecords|upsert|insert|ecrire/i);
  });
});
