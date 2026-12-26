//
// 26/12/2026 — UNE MÉDAILLE EN MAIN (delta `2026-12-26-medaille-en-main.md`).
//
//   · dans Records, la médaille se prend, la ligne ouvre toujours la séance ;
//   · devant : la série ; derrière : l'exercice, la date, « Avant » quand on le connaît ;
//   · à plat d'abord, la 3D quand elle est prête ; sans 3D, la médaille à plat reste et se retourne ;
//   · fermer rend la mémoire, et la scène ne se dessine plus quand elle est immobile.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

const fs = require('fs');
const path = require('path');
const V2 = path.join(__dirname, '../../v2');
const lire = (f) => fs.readFileSync(path.join(V2, f), 'utf8');
['modele', 'semaine', 'palier', 'moteur', 'profil', 'rendu', 'medaille'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Rendu = window.THRendu;
const Medaille = require('../../v2/js/medaille.js');
const Modele = require('../../v2/js/modele.js');
const APP = lire('js/app.js');
const SCENE = lire('js/medaille-scene.js');
const mots = (l) => l.map((x) => x.t.replace(/[\u00a0\u202f]/g, ' '));

describe('Records', () => {
  const rendre = (plus) => {
    const c = document.createElement('div'), prises = [], seances = [];
    Rendu.rendreRecordsDuMois(c, Object.assign({ titre: 'Décembre 2026', surPrecedent() {}, surSuivant: null, indice: true,
      surPrendre: (x) => prises.push(x.seanceId), surSeance: (id) => seances.push(id),
      records: [{ seanceId: 's1', texte: 'Squat 142,5 kg × 5', types: 'Plus de reps', date: '22 déc.' }] }, plus));
    return { c, prises, seances };
  };
  test('la médaille se prend, la ligne ouvre la séance', () => {
    const { c, prises, seances } = rendre();
    const m = c.querySelector('.medaille-prendre');
    expect(m.getAttribute('aria-label')).toBe('Prendre la médaille en main\u00a0: Squat 142,5 kg × 5');
    m.click();
    expect([prises, seances]).toEqual([['s1'], []]);
    c.querySelector('.medaille-rang .lien').click();
    expect([prises, seances]).toEqual([['s1'], ['s1']]);
  });
  test('l’indice se dit jusqu’à la première prise, jamais sans médaille', () => {
    expect(rendre().c.querySelector('.medailles-indice')).not.toBeNull();
    expect(rendre({ indice: false }).c.querySelector('.medailles-indice')).toBeNull();
    expect(rendre({ records: [] }).c.querySelector('.medailles-indice')).toBeNull();
    // Un indice de l'appareil : changer de compte ne le fait pas revenir.
    expect(lire('js/quitter.js')).toMatch(/CLES_DE_L_APPAREIL = \[[^\]]*'th-v2-medaille-prise'/);
  });
});

describe('ce qui est gravé', () => {
  test('devant, chaque mesure tient en une ou deux lignes', () => {
    const f = (s) => mots(Medaille.devant(Modele.formatMesure(Object.assign({ type_serie: 'travail' }, s))));
    expect(f({ charge_kg: 142.5, reps: 5 })).toEqual(['142,5 kg', '× 5']);
    expect(f({ reps: 31 })).toEqual(['31', 'reps']);
    expect(f({ duree_s: 150 })).toHaveLength(1);
    expect(f({ duree_s: 1200, distance_m: 3200 })).toHaveLength(2);
  });
  test('derrière : le nom, la date, et « Avant » seulement s’il existe', () => {
    expect(mots(Medaille.derriere(['Squat'], '22 déc.', '142,5 kg × 4'))).toEqual(['Squat', '22 déc.', 'Avant', '142,5 kg × 4']);
    expect(mots(Medaille.derriere(['Développé', 'Couché'], '4 déc.', null))).toEqual(['Développé', 'Couché', '4 déc.']);
  });
  test('« Avant » se lit dans la phrase de la médaille, sans la refaire', () => {
    const re = new RegExp(/var valeur = \/(.+)\/\.exec\(avant/.exec(APP)[1]);
    const vu = (records, types) => re.exec(Modele.phraseDeRecord(records, 'Squat', '2026-12-22', (s) => s, types)[1])[1].replace(/\u00a0/g, ' ');
    expect(vu([{ type: 'reps_a_charge', valeur: 5, charge: 142.5, ancien: 4, ancien_le: '2026-10-13' }])).toBe('4 reps');
    expect(vu([{ type: 'charge_a_reps', valeur: 142.5, reps: 4, ancien: 137.5, ancien_le: '2026-10-13' }])).toBe('137,5 kg à 4 reps');
    expect(vu([{ type: 'reps_a_charge', valeur: 5, charge: 100, ancien: 4, ancien_le: '2026-10-13' }],
      [{ cle: 'serie', charge: 100, reps: 5, valeur: 500, ancien: 480, ancien_charge: 60, ancien_reps: 8, ancien_le: '2026-10-13' }])).toBe('60 kg × 8');
  });
});

describe('la fenêtre', () => {
  // jsdom ne grave pas : un canevas sans contexte suffit ici (la gravure se voit au banc d'écran). La scène se branche avant que le document ne charge.
  beforeAll(() => { window.HTMLCanvasElement.prototype.getContext = () => null; });
  test('à plat tout de suite ; la 3D prend la place quand elle est prête ; fermer l’arrête et rend tout', () => {
    const hote = document.createElement('div');
    document.body.appendChild(hote);
    const m = Medaille.poser(hote, [Medaille.devant('31 reps'), Medaille.derriere(['Pompe'], '15 déc.', null)]);
    expect(hote.querySelectorAll('.medaille-plate canvas').length).toBe(1);
    const cadre = hote.querySelector('iframe'), scene = { tourner: jest.fn(), arreter: jest.fn() };
    expect(cadre.getAttribute('srcdoc')).not.toMatch(/<style|style=|onload/);   // la CSP les refuse
    Object.defineProperty(cadre, 'contentWindow', { value: { THMedailleScene: { creer: () => scene } } });
    cadre.dispatchEvent(new window.Event('load'));
    expect(hote.classList.contains('en-3d')).toBe(true);
    m.retourner();
    expect(scene.tourner).toHaveBeenCalledTimes(1);
    m.fermer();
    expect(scene.arreter).toHaveBeenCalledTimes(1);
    expect(hote.childNodes.length).toBe(0);
  });
  test('sans 3D : la médaille à plat reste, et se retourne', () => {
    const hote = document.createElement('div');
    document.body.appendChild(hote);
    const m = Medaille.poser(hote, [Medaille.devant('31 reps'), Medaille.derriere(['Pompe'], '15 déc.', null)]);
    const cadre = hote.querySelector('iframe'), face = hote.querySelector('canvas');
    Object.defineProperty(cadre, 'contentWindow', { value: {} });
    cadre.dispatchEvent(new window.Event('load'));
    expect(hote.querySelector('iframe')).toBeNull();
    expect(hote.classList.contains('en-3d')).toBe(false);
    m.retourner();
    expect(hote.querySelector('canvas')).not.toBe(face);
    m.fermer();
  });
  test('les mots de la fenêtre et ses trois boutons', () => {
    const c = document.createElement('div'), g = { surRetourner: jest.fn(), surSeance: jest.fn(), surFermer: jest.fn() };
    Rendu.rendreMedaille(c, { nom: 'Squat', mesure: '142,5 kg × 5', types: 'Plus de reps', date: '22 déc.', avant: 'Avant : 4 reps, le 13 oct.' }, g);
    expect([...c.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['Touche pour la retourner', 'Voir la séance', 'Fermer']);
    c.querySelectorAll('button').forEach((b) => b.click());
    expect([g.surRetourner, g.surSeance, g.surFermer].map((f) => f.mock.calls.length)).toEqual([1, 1, 1]);
    expect(c.querySelector('#medaille-nom').textContent).toBe('Squat');
  });
  test('⚠️ la scène ne se dessine plus quand elle est immobile, et ne touche pas au three de l’app', () => {
    expect(SCENE.match(/requestAnimationFrame/g)).toHaveLength(1);
    expect(SCENE).toContain('if (tenu || but !== null || Math.abs(v) > 0.0008) demander();');
    expect(Medaille.documentDeLaScene()).toContain('/vendor/three-r160.min.js');
    expect(lire('index.html')).not.toContain('medaille-scene.js');
    const SHELL = lire('service-worker.js');
    expect(SHELL).toContain("'./js/medaille.js'");
    expect(SHELL).not.toContain("'./js/medaille-scene.js'");
  });
});

test('⚠️ changer de compte médaille ouverte : le cadre 3D s’arrête et rien du compte d’avant ne reste dans la page', () => {
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const fonction = /\n  var medaillePosee = null;\n  function lacherLaMedaille\(\) \{[\s\S]*?\n  \}/.exec(app)[0];
  const contenu = { textContent: 'Squat, 130 kg × 4' };
  let fermee = 0;
  const lacher = new Function('$', 'fermer', fonction + '\nmedaillePosee = { fermer: fermer }; return lacherLaMedaille;')(() => contenu, () => { fermee++; });
  lacher(); lacher();
  expect([fermee, contenu.textContent]).toEqual([1, '']);
  // `apresVoile` est vidé juste avant : la fermeture de la fenêtre ne peut plus le faire.
  expect(app).toMatch(/apresVoile = null;[^\n]*lacherLaMedaille\(\);[^\n]*fermerVoile\(\);/);
  expect(app).toContain('ouvrirVoile(noeud, lacherLaMedaille)');
});
