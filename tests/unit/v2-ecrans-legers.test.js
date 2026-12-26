/**
 * 26/12/2026 — des écrans plus légers (`.claude/rules/ecrans-legers.md`) : un seul bouton plein, le calcul au « Pourquoi ? », pas de cadre autour
 * d'un geste secondaire, rien de trop petit.
 * @jest-environment jsdom
 */
const fs = require('fs'), path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');
const CSS = lire('styles.css'), APP = lire('js/app.js');
['periode', 'modele', 'profil', 'palier', 'moteur', 'semaine', 'seance', 'routines', 'plan', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const R = window.THRendu, S = window.THSeance, P = window.THPlan;
const regle = (sel) => { const i = CSS.indexOf('\n' + sel + '{'); return i < 0 ? '' : CSS.slice(i, CSS.indexOf('}', i)); };

describe('1 — un seul « Terminer » plein', () => {
  const haut = (compte, extra) => { const c = document.createElement('div');
    R.rendreBandeauSeance(c, Object.assign({ titre: 'Haut A', debut: new Date().toISOString(), compte: Object.assign({ travail: 0, prevues: 4 }, compte), surTerminer: () => {} }, extra));
    return c.querySelector('.bandeau-fin').classList.contains('principal'); };
  test('le haut se remplit quand la DERNIÈRE série est cochée, chauffes comprises ; jamais en correction ni sans série', () => {
    expect(haut({ series: 5, validees: 4 })).toBe(false);
    expect(haut({ series: 5, validees: 5 })).toBe(true);
    expect(haut({ series: 5, validees: 5 }, { edition: true })).toBe(false);
    expect(haut({ series: 0, validees: 0 })).toBe(false);
  });
  test('le bas lit le même compte, à l’inverse', () => {
    expect(S.toutEstCoche({ series: 2, validees: 2 })).toBe(true);
    expect(APP).toMatch(/bas\.className = \(!enEdition\(\) && Seance\.toutEstCoche\(Seance\.compter\(seance\)\) \? 'discret' : 'principal'\)/);
  });
  test('la chauffe à accepter n’a ni bandeau, ni bouton plein ; ses deux gestes restent écrits', () => {
    expect(regle('.proposition-exercice.chauffes-ligne')).toMatch(/border:0;border-radius:0;background:none/);
    expect(regle('.proposition-exercice.chauffes-ligne button')).toMatch(/min-height:48px;padding:0 9px;border:0;background:none/);
  });
});

describe('4 — le calcul de « Si ça passe » se lit au « Pourquoi ? »', () => {
  const tete = (consigne, extra) => { const x = Object.assign({ slug: 'couche', entete: { jaune: ['Aujourd\'hui : 100 kg × 5.', 'Si ça passe, 102,5 kg × 3.'], gris: 'Lundi : 100 kg × 6.' },
    consigne: Object.assign({ etat: 'test_propose' }, consigne), pourquoi: { etat: 'On teste le cran au-dessus.' }, lignes: [] }, extra);
    P.tetesDuPlan({ exercices: [x] }, {}); return x.tete.tue; };
  test('la phrase grise se tait, parce que la feuille la porte', () => { expect(tete()).toBe(true); });
  test('sans feuille, ou sans « Si ça passe », elle reste', () => {
    expect(tete({}, { pourquoi: null })).toBe(false);
    expect(tete({}, { entete: { jaune: ['100 kg × 6'], gris: 'Une rep de plus.' } })).toBe(false);
  });
  test.each([['repli', { repli: { charge: 95 } }], ['cran choisi', { cranChoisi: true }], ['séries allégées', { alleger: {} }], ['séries d’un retour', { retourSeries: {} }],
    ['plus léger après une activité', { veilleLegere: true }], ['montée', { etat: 'montee' }],
    ['charge tenue après un zéro', { etat: 'tenue_apres_zero' }], ['un état que personne n’a rangé', { etat: 'etat_neuf' }]])('ce que le coach a changé reste sous les yeux : %s', (_, c) => { expect(tete(c)).toBe(false); });
});

describe('la consigne d’une routine : une phrase', () => {
  test('lue en entier par un lecteur d’écran ; coupée, un toucher la montre, le suivant ouvre la note', () => {
    const ouvertes = [];
    const CAT = [{ slug: 'dc', nom: 'Couché', mesure: 'charge_reps' }];
    const seance = { id: 's', exercices: [{ exercise_slug: 'dc', note: 'Coudes serrés', groupe_superset: null, series: [{ id: 'a', type_serie: 'travail' }] }] };
    const c = document.createElement('div');
    R.rendreBlocsSeance(c, seance, { blocs: window.THModele.blocsDeSeance(seance, CAT), exercice: () => CAT[0], tourAtteint: () => 0, precedent: () => null, fantome: () => ({}),
      surChamp() {}, surValider() {}, surNumero() {}, surMenuBloc() {}, surAjoutSerie() {}, surRepos() {}, surNote: (i) => ouvertes.push(i) });
    const b = c.querySelector('.consigne-ligne');
    expect(b.textContent).toBe('Consigne\u00a0: Coudes serrés');
    expect(b.getAttribute('aria-label')).toBe('Consigne, Couché : Coudes serrés. Modifier');
    Object.defineProperty(b, 'scrollHeight', { value: 80 }); Object.defineProperty(b, 'clientHeight', { value: 44 });
    b.click();
    expect(b.classList.contains('entiere')).toBe(true);
    expect(ouvertes).toEqual([]);
    b.click();
    expect(ouvertes).toEqual([0]);
  });
});

describe('5 — un cadre pour une carte ou un choix, jamais pour un geste secondaire', () => {
  const carte = (c) => { const n = document.createElement('div');
    R.rendreCoachDeLAccueil(n, { accueil: { tete: 'Le coach te dit', fait: 'x', detail: [], autres: 0, carte: Object.assign({ cle: 'k' }, c) }, surProposition() {}, surPlusTard() {} });
    return n.querySelector('.coach-accueil').classList.contains('au-choix'); };
  test('la carte du coach : une réponse, deux textes ; plusieurs réponses, ou de même poids, gardent leur contour', () => {
    expect(carte({ propositions: [{ type: 'a', libelle: 'Répondre' }] })).toBe(false);
    expect(carte({ propositions: [{ type: 'a', libelle: 'A' }, { type: 'b', libelle: 'B' }] })).toBe(true);
    expect(carte({ propositions: [{ type: 'a', libelle: 'A' }], egales: true })).toBe(true);
    expect(regle('.coach-accueil:not(.au-choix) .eq-actions button')).toMatch(/border:0/);
  });
  test.each(['.barre-sem .barre-fl', '.rl-rangee', '.note-sous-nom.consigne-ligne', '.routine-rangee:not(.prochaine-routine) .demarrer', '.discret.btn-parler'])('%s : sans contour', (sel) => {
    expect(regle(sel)).toMatch(/border:0/);
  });
  test('sans contour, la cible reste au pouce', () => {
    ['.rl-rangee', '.note-sous-nom.consigne-ligne', '.routine-actions .demarrer'].forEach((sel) => expect(regle(sel)).toMatch(/min-height:44px/));
  });
});

describe('6 — rien sous 13 px dans ce que ces écrans ont retouché', () => {
  test.each(['.routine-meta', '.routine-noms', '.routine-attente', '.coach-lien', '.note-sous-nom.consigne-ligne', '.rl-rangee', '.proposition-exercice.chauffes-ligne button', '.resume-v'])('%s', (sel) => {
    const t = /font(?:-size)?:[^;]*?(\d+)px/.exec(regle(sel));
    expect(Number(t && t[1])).toBeGreaterThanOrEqual(13);
  });
});
