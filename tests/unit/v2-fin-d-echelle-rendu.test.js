// Fin d'une échelle — le DESSIN (rendu.js) : la carte du sommet sous « Tes échelles », ses gestes, la proposition, la décision de la page.
// Environnement jsdom : `modele.js` et `rendu.js` se terminent par `this`.

require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/modele.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Rendu = () => window.THRendu;

const sommet = (extra) => Object.assign({
  echelle: 'tractions', nom: 'Tractions', slug: 'traction_un_bras', rang: 7, cause: 'sommet', seances: 5,
  phrase: 'Tractions Un Bras : dernière marche de l’échelle Tractions.', rappel: null, suite: null
}, extra || {});
const vue = (s, surSommet) => ({ libelle: '12 au 18 oct.', surOuvrir: () => {}, surSommet,
  echelles: [{ echelle: 'tractions', nom: 'Tractions', marche: { slug: 'traction_un_bras', nom: 'Tractions Un Bras' }, fait: null, nouvelle: null, suite: null, ouvre: 'traction_un_bras', sommet: s }] });
const rendre = (v) => { const c = document.createElement('div'); Rendu().rendreCarteEchelles(c, v); return c; };

describe('rendreCarteEchelles — la carte du sommet', () => {
  test('la phrase est un fait, les quatre gestes sont là, sans « bravo »', () => {
    const c = rendre(vue(sommet()));
    expect(c.querySelector('.ce-sommet-phrase').textContent).toBe('Tractions Un Bras : dernière marche de l’échelle Tractions.');
    const boutons = Array.from(c.querySelectorAll('.ce-sommet-actions .ce-sommet-btn')).map((b) => b.firstChild.textContent);
    expect(boutons).toEqual(['Garder cet exercice', 'Voir la suite', 'Plus tard', 'Ne plus m’en parler']);
    expect(c.textContent).not.toMatch(/bravo|félicit/i);
  });
  test('sans sommet : aucune carte', () => {
    expect(rendre(vue(null)).querySelector('.ce-sommet')).toBeNull();
  });
  test('un geste envoie la carte et la réponse', () => {
    const recus = [];
    const c = rendre(vue(sommet(), (carte, g) => recus.push([carte.echelle, g])));
    c.querySelectorAll('.ce-sommet-actions .ce-sommet-btn')[0].click();
    c.querySelectorAll('.ce-sommet-actions .ce-sommet-btn')[3].click();
    expect(recus).toEqual([['tractions', { r: 'garder' }], ['tractions', { r: 'silence' }]]);
  });
  test('« Voir la suite » ouvre la proposition sans rien écrire ; « Ouvrir » écrit et ouvre le départ', () => {
    const recus = [];
    const s = sommet({ suite: { ouverte: true, vers: 'muscle_up', nom: 'Muscle-Up', depart: 'tractions_explosives', nomDepart: 'Tractions Explosives', prerequis: ['Tractions', 'Dips Torse'] } });
    const c = rendre(vue(s, (carte, g) => recus.push(g)));
    const panneau = c.querySelector('.ce-sommet-suite');
    expect(panneau.hidden).toBe(true);
    c.querySelectorAll('.ce-sommet-actions .ce-sommet-btn')[1].click();
    expect(panneau.hidden).toBe(false);
    expect(recus).toEqual([]);
    expect(panneau.textContent).toMatch(/Prérequis tenus : Tractions, Dips Torse\./);
    expect(panneau.textContent).toMatch(/Rien n’est ajouté à tes séances avant ton oui\./);
    panneau.querySelector('.ce-sommet-btn.p').click();
    expect(recus).toEqual([{ r: 'suite', vers: 'muscle_up', ouvrir: 'tractions_explosives' }]);
  });
  test('24/12/2026 — le passage à la barre : ses mots, « Voir cet exercice » écrit la réponse et ouvre l’exercice', () => {
    const recus = [];
    const s = sommet({ cause: 'passage', suite: { ouverte: true, passage: true, vers: 'squat_barre', nom: 'Squat (Barre)', depart: 'squat_barre', nomDepart: 'Squat (Barre)', prerequis: [], fait: 'Un fait.', note: 'Une note.' } });
    const c = rendre(vue(s, (carte, g) => recus.push(g)));
    const p = c.querySelector('.ce-sommet-suite');
    expect(p.textContent).toMatch(/Squat \(Barre\)Un fait\.Une note\./);
    expect(p.textContent).not.toMatch(/Prérequis/);
    p.querySelector('.ce-sommet-btn.p').click();
    expect(recus).toEqual([{ r: 'suite', vers: 'squat_barre', ouvrir: 'squat_barre' }]);
  });
  test('prérequis manquant : « Je l’ai déjà fait » ; sans voisine : le fait', () => {
    const recus = [];
    const s = sommet({ suite: { ouverte: false, vers: 'muscle_up', nom: 'Muscle-Up', manque: [{ echelle: 'dips_torse', rang: 3, nom: 'Dips Torse' }] } });
    const c = rendre(vue(s, (carte, g) => recus.push(g)));
    const b = c.querySelector('.ce-sommet-suite .ce-sommet-btn');
    expect(b.textContent).toMatch(/Je l’ai déjà fait : Dips Torse/);
    b.click();
    expect(recus).toEqual([{ declare: { echelle: 'dips_torse', rang: 3 } }]);
    expect(rendre(vue(sommet())).querySelector('.ce-sommet-suite').textContent).toBe('Aucune échelle voisine n’est ouverte pour l’instant.');
  });
  test('un rappel s’affiche quand le sommet a changé', () => {
    const c = rendre(vue(sommet({ rappel: 'Tu avais répondu pour Tractions Archer ; ta dernière marche est maintenant Tractions Un Bras.' })));
    expect(c.querySelector('.ce-sommet .ce-gris').textContent).toMatch(/^Tu avais répondu pour Tractions Archer/);
  });
});

describe('rendreTonEchelle — la décision gardée', () => {
  test('dite sur la page, « Changer ma décision » la rend', () => {
    let change = 0;
    const cible = document.createElement('div');
    const v = { echelle: 'tractions', marches: [], phrase: null, decision: 'Décision : garder cet exercice, le 12 déc.', surChanger: () => { change++; } };
    Rendu().rendrePageExercice(cible, { nom: 'x', tonEchelle: v, surMarche: () => {} });
    const p = cible.querySelector('.te-decision');
    expect(p).not.toBeNull();
    expect(p.textContent).toBe('Décision : garder cet exercice, le 12 déc.');
    cible.querySelector('.te-changer').click();
    expect(change).toBe(1);
  });
});
