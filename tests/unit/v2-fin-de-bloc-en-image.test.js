//
// 26/12/2026 — LA FIN D'UN BLOC EN IMAGE (delta `2026-12-26-fin-de-bloc-en-image.md`).
//
//   · l'image dit ce qui a le plus avancé, aux mêmes reps ou à la même charge, chez un même exercice ;
//   · rien n'a avancé, ou une hausse à des reps différentes : aucune image, la carte d'avant ;
//   · la ligne de cet exercice passe en tête, en gras ; les autres gardent leur ordre ;
//   · une médaille seulement si elle a vraiment été gagnée pendant le bloc.
//
// Environnement jsdom (PAS de docblock `node`) : `rendu.js` se termine par `this`.

const fs = require('fs');
const path = require('path');
const vm = require('vm');
['modele', 'semaine', 'bilan', 'palier'].forEach((m) => require('../../v2/js/' + m + '.js'));
const M = require('../../v2/js/moteur.js');
['profil', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const V2 = path.join(__dirname, '../../v2');
const APP = fs.readFileSync(path.join(V2, 'js/app.js'), 'utf8');
const norm = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');

const BLOC = { id: 'b1', dossier: 'Force', zone: 'hypertrophie', semaines: 4, decharge: true, debut: '2026-11-23', statut: 'en_cours', exercices: ['squat', 'couche', 'pompe'] };
const NOMS = { squat: 'Squat (Barre)', couche: 'Développé Couché (Barre)', pompe: 'Pompe' };
const x = (a, b, plus) => Object.assign({ premiere: a, derniere: b, change: a[0] !== b[0] || a[1] !== b[1] }, plus);
const carte = (exercices, phases, corps) => M.carteFinDeBloc(BLOC, { exercices, paris: 0, tenus: 0, corps }, NOMS, null, phases);
const dit = (exercices, corps) => { const a = carte(exercices, false, corps).avance; return a && [a.slug, norm(a.valeur), norm(a.gain), a.ligne]; };

describe('ce qui a le plus avancé', () => {
  test('la plus grande part gagnée, aux mêmes reps', () => {
    expect(dit({ squat: x([140, 5], [145, 5]), couche: x([100, 5], [107.5, 5]) })).toEqual(['couche', '107,5 kg × 5', '+7,5 kg', 1]);
  });
  test('un kilo gagné passe devant des reps ; les reps parlent quand aucune charge ne monte', () => {
    expect(dit({ squat: x([140, 5], [142.5, 5]), couche: x([100, 5], [100, 9]) })).toEqual(['squat', '142,5 kg × 5', '+2,5 kg', 0]);
    expect(dit({ squat: x([140, 5], [140, 5]), pompe: x([0, 28], [0, 31]) }).slice(0, 1).concat(dit({ pompe: x([0, 28], [0, 31]) })[2])).toEqual(['pompe', '+3 reps']);
    expect(dit({ pompe: x([0, 9], [0, 10]) })[2]).toBe('+1 rep');
  });
  test('⚠️ rien quand la comparaison ne tient pas : reps différentes, baisse, une seule séance, bloc fait en montée, aide', () => {
    expect(dit({ squat: x([140, 8], [150, 5]) })).toBeNull();
    expect(dit({ squat: x([140, 5], [135, 5]) })).toBeNull();
    expect(dit({ squat: x([140, 5], [145, 5], { seanceUnique: true }) })).toBeNull();
    expect(dit({ squat: x([140, 5], [145, 5], { montee: true, progres: true }) })).toBeNull();
    expect(dit({ squat: x([-20, 5], [-10, 5]) })).toBeNull();
    expect(dit({ squat: x([140, 5], [140, 5]) })).toBeNull();
  });
  test('⚠️ un lest se mesure avec le corps : +2,5 kg aux dips ne passe pas devant +15 kg au couché ; du poids du corps à 5 kg, c’est un progrès', () => {
    const dips = x([5, 6], [7.5, 6]), couche = x([100, 5], [115, 5]);
    expect(dit({ pompe: dips, couche }, { pompe: 80, couche: 0 })).toEqual(['couche', '115 kg × 5', '+15 kg', 0]);
    expect(dit({ pompe: x([0, 6], [5, 6]) }, { pompe: 80 }).slice(0, 3)).toEqual(['pompe', '5 kg × 6', '+5 kg']);
    // Sans pesée, aucune part ne se lit : il passe après tout autre progrès, mais il se dit s'il est seul.
    expect(dit({ pompe: dips, couche: x([100, 5], [100, 6]) }, { pompe: null })[0]).toBe('couche');
    expect(dit({ pompe: dips }, { pompe: null })[2]).toBe('+2,5 kg');
    // Une barre notée 0 n'a pas de départ.
    expect(dit({ squat: x([0, 5], [60, 5]) }, { squat: 0 })).toBeNull();
  });
  test('les mots d’un bloc et d’une phase', () => {
    const e = { couche: x([100, 5], [107.5, 5]) };
    const b = carte(e).avance, p = carte(e, true).avance;
    expect([b.titre, b.nom, b.quand]).toEqual(['Bloc Hypertrophie terminé', 'Développé Couché', 'pendant ce bloc']);
    expect([p.titre, p.quand]).toEqual(['Phase terminée', 'pendant cette phase']);
  });
});

describe('la carte', () => {
  const rendre = (image) => {
    const k = carte({ squat: x([140, 5], [145, 5]), couche: x([100, 5], [107.5, 5]) });
    k.avance.image = image;
    const c = document.createElement('div');
    window.THRendu.rendreFinsDeCycleSaisie(c, [{ dossier: 'Force', fin: k }], {});
    return c;
  };
  const noms = (c) => [...c.querySelectorAll('.cfb-nom')].map((n) => n.textContent);
  test('avec l’image : elle remplace le titre, et sa ligne passe en tête', () => {
    const c = rendre('barre');
    expect(c.querySelector('.cfb-image img').getAttribute('src')).toBe('/blocs/barre.webp');
    expect(norm(c.querySelector('.cfb-image').textContent)).toBe('Bloc Hypertrophie terminéDéveloppé Couché107,5 kg × 5 +7,5 kg pendant ce bloc');
    expect(c.querySelectorAll('.cfb-titre').length).toBe(1);
    expect(noms(c)).toEqual(['Développé Couché (Barre)', 'Squat (Barre)']);
    expect(c.querySelector('.cfb-premiere .cfb-nom').textContent).toBe('Développé Couché (Barre)');
    // Hors ligne : les mots restent, sans image cassée.
    c.querySelector('img').dispatchEvent(new window.Event('error'));
    expect(c.querySelector('img')).toBeNull();
    expect(norm(c.querySelector('.cfb-avance').textContent)).toContain('+7,5 kg');
  });
  test('sans image : la carte d’avant, au mot près', () => {
    const c = rendre(null);
    expect(c.querySelector('.cfb-image')).toBeNull();
    expect(c.querySelector('.cfb-titre').textContent).toBe('Ton bloc Hypertrophie est terminé.');
    expect(noms(c)).toEqual(['Squat (Barre)', 'Développé Couché (Barre)']);
    expect(c.querySelector('.cfb-premiere')).toBeNull();
  });
});

test('l’image suit le matériel ; la médaille, seulement gagnée pendant le bloc avec cet exercice', () => {
  const src = /\n  var IMAGES_DE_BLOC[\s\S]*?\n  }\n/.exec(APP)[0];
  const lire = (equipement, records) => {
    const ctx = vm.createContext({ catalogueIndexe: () => ({ x: { equipement } }), corpus: () => ({}), faits: { recordsDeLaFenetre: () => records || [] } });
    vm.runInContext(src, ctx);
    return ctx.imageDeFinDeBloc({ slug: 'x', fenetre: { debut: 'a', fin: 'b' } });
  };
  expect(['barre', 'machine_smith', 'haltere', 'machine', 'poulie'].map((e) => lire(e))).toEqual(['barre', 'barre', 'halteres', 'machine', 'machine']);
  expect([lire('aucun'), lire('aucun', [{ slug: 'autre' }]), lire('aucun', [{ slug: 'x' }]), lire('elastique', [{ slug: 'x' }])]).toEqual([null, null, 'medaille', 'medaille']);
  fs.readdirSync(path.join(V2, 'blocs')).forEach((f) => expect(src).toContain("'" + f.replace('.webp', '') + "'"));
});
