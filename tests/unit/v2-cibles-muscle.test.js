/** @jest-environment node */
//
// PR 4a « création de programme » — `THCibles.ciblesPour` : les cibles de volume par muscle (Muscle seulement), en lecture.
// Toutes les plages sont des CONVENTIONS de Trainbase (K) ; le plafond de 11 par séance est un consensus de coachs (C).
let T, G;
beforeAll(() => {
  ['modele', 'semaine', 'palier', 'moteur', 'profil', 'generateur', 'construction-par-cibles'].forEach((f) => require('../../v2/js/' + f + '.js'));
  T = global.THCibles; G = global.THGenerateur;
});
const muscle = (o) => T.ciblesPour(Object.assign({ objectif: 'muscle' }, o || {}));
const GROS = ['pectoraux', 'dos', 'quadriceps'];

describe('4a — ciblesPour : le périmètre', () => {
  test('Muscle seulement : les autres buts rendent null (leur construction est intacte)', () => {
    ['force', 'les_deux', 'forme', 'calisthenie', 'sans_reponse', undefined, null].forEach((o) => expect(T.ciblesPour({ objectif: o })).toBeNull());
    expect(T.ciblesPour()).toBeNull();
  });
  test('le plafond par séance est celui du générateur (une seule constante)', () => {
    expect(muscle().parSeance).toBe(G.PAR_SEANCE);
  });
});

describe('4a — les trois réglages des gros muscles (8-10 · 11-13 · 14-18)', () => {
  test('léger, standard, chargé : pectoraux, dos, quadriceps', () => {
    [['leger', 8, 10], ['standard', 11, 13], ['charge', 14, 18]].forEach(([r, lo, hi]) => GROS.forEach((g) => {
      const c = muscle({ reglage: r }).groupes[g];
      expect([c.min, c.max]).toEqual([lo, hi]);
    }));
  });
  test('sans réglage ou réglage inconnu : standard', () => {
    expect(muscle().reglage).toBe('standard');
    expect(muscle({ reglage: 'extreme' }).reglage).toBe('standard');
  });
  test('la cible est le milieu de la plage ; les trois plages ne se chevauchent pas', () => {
    const bornes = T.REGLAGES.map((r) => muscle({ reglage: r }).groupes.pectoraux);
    expect(bornes.map((b) => b.cible)).toEqual([9, 12, 16]);
    expect(bornes[0].max).toBeLessThan(bornes[1].min);
    expect(bornes[1].max).toBeLessThan(bornes[2].min);
  });
});

describe('4a — les autres muscles : plages propres coupées en trois, bornées par le réglage', () => {
  test('chaque groupe : min ≤ cible ≤ max ≤ plafond, et léger ≤ standard ≤ chargé', () => {
    const par = T.REGLAGES.map((r) => muscle({ reglage: r }).groupes);
    Object.keys(T.PLAGES).forEach((g) => {
      par.forEach((gr) => { const c = gr[g]; expect(c.min).toBeLessThanOrEqual(c.cible); expect(c.cible).toBeLessThanOrEqual(c.max); expect(c.max).toBeLessThanOrEqual(c.plafond); });
      expect(par[0][g].cible).toBeLessThanOrEqual(par[1][g].cible);
      expect(par[1][g].cible).toBeLessThanOrEqual(par[2][g].cible);
    });
  });
  test('les plages publiées : biceps 8-20, triceps 6-14, mollets 8-16, ischios 6-14 sur l’ensemble des réglages (avant plafond)', () => {
    const tous = (g) => { const v = T.REGLAGES.map((r) => muscle({ reglage: r }).groupes[g]); return [v[0].min, v[2].max]; };
    expect(tous('triceps')).toEqual([6, 14]);
    expect(tous('mollets')).toEqual([8, 16]);
    expect(tous('ischio_jambiers')).toEqual([6, 14]);
    expect(tous('biceps')[0]).toBe(8);
    expect(tous('biceps')[1]).toBe(18);        // 20 coupé par le plafond de « chargé »
  });
  test('deltoïdes : l’antérieur n’a AUCUNE cible (compté par le pressing) ; latéral 8-20 (18 sous le plafond du réglage chargé) ; postérieur 4-12', () => {
    const c = muscle();
    expect(c.groupes.deltoide_anterieur).toBeUndefined();
    expect(c.sansCible).toContain('deltoide_anterieur');
    const tous = (g) => { const v = T.REGLAGES.map((r) => muscle({ reglage: r }).groupes[g]); return [v[0].min, v[2].max]; };
    expect(tous('deltoide_lateral')).toEqual([8, 18]);
    expect(tous('deltoide_posterieur')).toEqual([4, 12]);
  });
  test('le dos compte le grand dorsal ET le haut du dos', () => {
    expect(muscle().groupes.dos.muscles).toEqual(['grand_dorsal', 'haut_du_dos']);
  });
});

describe('4a — les plafonds : 20 · 22 avec une priorité · « chargé » ≤ 18 même avec priorité', () => {
  test('aucune plage ne dépasse 20 sans priorité, dans aucun réglage', () => {
    T.REGLAGES.forEach((r) => Object.values(muscle({ reglage: r }).groupes).forEach((c) => { expect(c.max).toBeLessThanOrEqual(20); expect(c.plafond).toBeLessThanOrEqual(20); }));
  });
  test('une zone prioritaire : plafond 22, cible au HAUT de la plage ; les autres muscles ne bougent pas', () => {
    const sans = muscle({ reglage: 'standard' }).groupes, avec = muscle({ reglage: 'standard', priorites: ['poitrine'] }).groupes;
    expect(avec.pectoraux.prioritaire).toBe(true);
    expect(avec.pectoraux.plafond).toBe(22);
    expect(avec.pectoraux.cible).toBe(avec.pectoraux.max);
    expect(avec.pectoraux.cible).toBeGreaterThan(sans.pectoraux.cible);
    expect(avec.dos).toEqual(sans.dos);
    expect(avec.quadriceps).toEqual(sans.quadriceps);
  });
  test('« chargé » reste plafonné à 18 MÊME avec une priorité', () => {
    const c = muscle({ reglage: 'charge', priorites: ['poitrine', 'dos', 'quadriceps', 'bras'] }).groupes;
    Object.values(c).forEach((g) => { expect(g.max).toBeLessThanOrEqual(18); expect(g.plafond).toBe(18); });
  });
  test('une priorité qui n’est pas une zone (une barre) ne change aucune cible', () => {
    expect(muscle({ priorites: ['squat_barre', 'tractions'] })).toEqual(muscle());
  });
  test('le 26 de la spécialisation n’est PAS dans cette PR (PR 5, affiché seulement)', () => {
    expect(T.PLAFOND_PRIORITE).toBe(22);
    Object.values(muscle({ reglage: 'standard', priorites: ['poitrine'] }).groupes).forEach((g) => expect(g.plafond).toBeLessThan(26));
  });
});

describe('4a — la zone prioritaire désigne les bons muscles', () => {
  test.each([['dos', ['dos']], ['quadriceps', ['quadriceps']], ['fessiers_ischios', ['fessiers', 'ischio_jambiers']], ['mollets', ['mollets']], ['bras', ['biceps', 'triceps']],
    ['epaules', ['deltoide_lateral', 'deltoide_posterieur']], ['tronc', ['abdominaux']]])('%s', (zone, groupes) => {
    const c = muscle({ priorites: [zone] }).groupes;
    expect(Object.keys(c).filter((g) => c[g].prioritaire).sort()).toEqual(groupes.slice().sort());
  });
});

describe('4a — étiquetage honnête', () => {
  test('le fichier dit K pour les plages, C pour le plafond de séance, et ne cite pas « la science »', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/construction-par-cibles.js'), 'utf8');
    expect(src).toMatch(/K — TOUTES les plages/);
    expect(src).toMatch(/C — le plafond de 11/);
    expect(src).not.toMatch(/la science/i);
  });
  test('pur : aucune lecture de DOM, de réseau ni d’app.js', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/construction-par-cibles.js'), 'utf8');
    expect(src).not.toMatch(/document\.|fetch\(|XMLHttpRequest|localStorage/);
    expect(require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8')).not.toMatch(/THCibles/);
  });
});
