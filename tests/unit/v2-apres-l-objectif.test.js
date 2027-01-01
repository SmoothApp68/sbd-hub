/**
 * @jest-environment jsdom
 */
// 26/12/2026 — APRÈS L'OBJECTIF (v2-atelier/specs/deltas/2026-12-26-apres-l-objectif.md) : atteint, la carte dit d'où la personne partait et ouvre sur la suite ;
// la feuille s'ouvre vide ; l'objectif atteint retapé tel quel se refuse avec le fait.
process.env.TZ = 'Europe/Paris';
const vm = require('vm');
require('../../v2/js/semaine.js');
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
const O = require('../../v2/js/objectif.js');
require('../../v2/js/rendu.js');
const Rendu = globalThis.THRendu;
const { extraire } = require('./aide-profil-ecran.js');

const BARRE = {};
const seance = (jour, charge, reps) => ({ id: jour, debut: jour + 'T10:00:00', series: [{ id: 's' + jour, rang: 1, type_serie: 'travail', charge_kg: charge, reps: reps }] });
const objectif = (extra) => Object.assign({ user_id: 'u', exercise_slug: 'squat', charge_kg: 100, reps: 5, pose_le: '2026-10-01T10:00:00.000Z', depart_kg: 90,
                                            projection: 'date', echeance: '2027-01-31', pari_id: null }, extra || {});
const AVANT = [seance('2026-09-20', 90, 5), seance('2026-10-20', 95, 5)];
const ATTEINT = AVANT.concat([seance('2026-12-20', 100, 5)]);
const LE = new Date(2026, 11, 26, 12);
const vue = (o, seances, plus) => O.vue(Object.assign({ objectif: o, seances: seances, options: BARRE, maintenant: LE }, plus || {}));

describe('ce que dit la carte', () => {
  test('atteint : le jour, puis d’où la personne partait', () => {
    expect(vue(objectif(), ATTEINT).ligne).toBe('Atteint le 20\u00a0décembre. Tu partais de ' + Modele.chargeFois(90, 5) + '.');
  });
  test.each([['inconnu', null], ['à zéro', 0], ['égal à l’objectif', 100], ['au-dessus', 105]])('départ %s : la phrase ne s’affiche pas', (_, d) => {
    expect(vue(objectif({ depart_kg: d }), ATTEINT).ligne).toBe('Atteint le 20\u00a0décembre.');
  });
  test('pas encore atteint : jamais « Tu partais de »', () => {
    expect(vue(objectif(), AVANT).ligne).not.toMatch(/partais/);
  });
  test('« Juste un carnet », date passée : ni date ni pari', () => {
    const v = vue(objectif({ projection: 'carnet', echeance: null }), AVANT, { carnet: true });
    expect([v.ligne, v.pari, v.rythme]).toEqual([null, null, null]);
  });
});

describe('le bouton et la feuille', () => {
  // `rendreCarteObjectif` n'est pas exportée : elle se joue sortie de `rendu.js`, avec le mot du bouton tel qu'il y est écrit.
  const RENDU = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/rendu.js'), 'utf8');
  const carte = (v) => {
    const el = (t, classe, texte) => { const n = document.createElement(t); if (classe) n.className = classe; if (texte !== undefined) n.textContent = texte; return n; };
    const f = RENDU.match(/^  function rendreCarteObjectif\b[\s\S]*?^  }/m)[0], mot = RENDU.match(/^  var OBJECTIF_SUIVANT = .*$/m)[0];
    const c = document.createElement('div');
    vm.runInNewContext(mot + f + '; rendreCarteObjectif(c, o);', { el, c, o: { vue: v, surPoser() {}, surParier() {} }, Math, String });
    return c;
  };
  test.each([['en cours', AVANT, 'Changer l’objectif'], ['atteint', ATTEINT, 'Objectif suivant']])('%s', (_, s, mot) => {
    const c = carte(s && vue(objectif(), s));
    expect(c.querySelector('.objectif-changer').textContent).toBe(mot);
    expect(c.querySelector('.section-t').textContent).toBe('MON OBJECTIF');
  });

  // `ouvrirFeuilleObjectif` d'`app.js`, jouée pour de vrai : ce que la feuille reçoit.
  const ouvrir = (o, seances) => {
    let recu = null;
    const bac = vm.createContext({ Modele, Objectif: O, Date, local: { exercices: [] }, objectifDe: () => o, faits: { seancesDeLExercice: () => null }, corpus: () => null,
      seancesPourObjectif: () => seances, coachSeTaitIci: () => false, Rendu: { rendreFeuilleObjectif: (_, v) => { recu = v; } }, $: () => null, ouvrirVoile() {}, fermerVoile() {} });
    vm.runInContext(extraire('ouvrirFeuilleObjectif') + '; ouvrirFeuilleObjectif("squat");', bac);
    return recu;
  };
  test('atteint : champs vides ; en cours : l’objectif d’avant ; aucun : une rep', () => {
    expect((({ suivant, existe, charge, reps }) => ({ suivant, existe, charge, reps }))(ouvrir(objectif(), ATTEINT))).toEqual({ suivant: true, existe: true, charge: '', reps: '' });
    expect((({ suivant, charge, reps }) => ({ suivant, charge, reps }))(ouvrir(objectif(), AVANT))).toEqual({ suivant: false, charge: '100', reps: 5 });
    expect((({ suivant, existe, charge, reps }) => ({ suivant, existe, charge, reps }))(ouvrir(null, AVANT))).toEqual({ suivant: false, existe: false, charge: '', reps: 1 });
  });
  test('la feuille porte le mot du bouton, et garde « Retirer l’objectif »', () => {
    const c = document.createElement('div');
    Rendu.rendreFeuilleObjectif(c, ouvrir(objectif(), ATTEINT));
    expect(c.textContent).toMatch(/^Objectif suivant/);
    expect(c.textContent).toMatch(/Retirer l’objectif/);
    expect([...c.querySelectorAll('input')].map((i) => i.value)).toEqual(['', '']);
  });

  // L'horloge est celle du test (`LE`) : sans elle, « le 20 déc. » devient « le 20 déc. 2026 » le 1er janvier.
  const Horloge = new Proxy(Date, { construct: (D, a) => (a.length ? new D(...a) : new D(LE)), get: (D, k) => (k === 'now' ? () => LE.getTime() : D[k]) });
  const poser = (o, seances, charge, reps) => {
    const ecrits = [];
    const bac = vm.createContext({ Modele, Objectif: O, Date: Horloge, Math, Number, local: { exercices: [] }, profil: null, objectifDe: () => o, faits: { seancesDeLExercice: () => null },
      corpus: () => null, seancesPourObjectif: () => seances, coachSeTaitIci: () => false, userId: () => 'u', Profil: { salleDeLExercice: () => null },
      Moteur: { idDObjectif: async () => 'p' }, ecrireObjectif: async (s, l) => { ecrits.push(l); } });
    return vm.runInContext(extraire('poserObjectif') + '; poserObjectif("squat", ' + JSON.stringify(charge) + ', ' + JSON.stringify(reps) + ');', bac).then((refus) => ({ refus, ecrits }));
  };
  test('atteint, retapé tel quel : refusé avec le fait, rien d’écrit', async () => {
    const r = await poser(objectif(), ATTEINT, '100', '5');
    expect(r.refus).toMatch(/^Déjà fait.: 100.kg.×.5, le 20.déc\.$/);
    expect(r.ecrits).toEqual([]);
  });
  test('en cours, retapé tel quel : rien ne change, sans refus (témoin)', async () => {
    expect(await poser(objectif(), AVANT, '100', '5')).toEqual({ refus: null, ecrits: [] });
  });
  test('la suite : un nouvel objectif, avec le record du jour pour départ', async () => {
    const r = await poser(objectif(), ATTEINT, '110', '5');
    expect(r.refus).toBeNull();
    expect(r.ecrits[0]).toMatchObject({ charge_kg: 110, reps: 5, depart_kg: 100 });
  });
});
