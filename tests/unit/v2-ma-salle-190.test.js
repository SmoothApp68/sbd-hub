/** @jest-environment node */
//
// 190 — « MA SALLE » : LE PLUS PETIT DISQUE ET LA BARRE DE TRACTION (MOTEUR §10 bis, SCHEMA-REEL v2_119).
//
//   1. le pas de la barre = 2 × le plus petit disque quand il est connu, 2,5 sinon — UNE fonction (`pasDeLaBarre`), lue par la
//      consigne, le dépassement (186), le calage de la première séance (187), les chauffes, la dégressive, les phrases ;
//   2. la saisie : « Je ne sais pas » écrit `null` (jamais `false`), les bornes doublent celles de la base ;
//   3. la barre de traction : une seule définition de « demande une barre » (profil.js), lue par le générateur, l'échange
//      d'exercice et la liste « hors de Ma salle » ; `false` retire, `true` permet à la maison, absent ne change rien.

process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/semaine.js');
const Profil = require('../../v2/js/profil.js');
require('../../v2/js/periode.js');   // MOTEUR §9.51 ter : le moteur lit `THPeriode` (comme index.html, qui le charge avant lui)
const M = require('../../v2/js/moteur.js');
const G = require('../../v2/js/generateur.js');
const fs = require('fs');
const path = require('path');

const CAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/cas-60-6-generateur.json'), 'utf8'));
const catalogue = () => {
  const c = {};
  Object.keys(CAS.catalogue).forEach((slug) => {
    const [equipement, primaires, secondaires] = CAS.catalogue[slug];
    c[slug] = { equipement, muscles_primaires: primaires.slice(), muscles_secondaires: secondaires.slice() };
  });
  return c;
};

afterEach(() => M.brancherDisquesDeLaSalle(null));
const lePlusPetit = (profil) => M.plusPetitDisquePresent(Profil.salleDe(profil));
const avec = (d) => M.brancherDisquesDeLaSalle(d === null ? null : () => ({ plus_petit_disque: d }));

// ── 1. le pas de la barre ─────────────────────────────────────────────────────────────────────────────────────────────
let n = 0;
const brute = (kg, reps) => ({ id: 'r' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'dc' });
const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
const jourN = (i) => new Date(Date.UTC(2026, 8, 1 + i * 3, 18)).toISOString();
const groupes = (l) => l.map(([kg, reps], i) => ({ seance: { id: 'H' + i, debut: jourN(i) }, series: reps.map((r) => brute(kg, r)) }));
const avantDe = (l) => new Date(Date.parse(jourN(l.length - 1)) + 3 * 864e5).toISOString();
const consigne = (l, o) => M.consigneDExercice(groupes(l), undefined, avantDe(l), Object.assign({}, OPTIONS, o || {}));
const TROIS = [12, 12, 12];
const sp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

describe('190 — le pas de la barre', () => {
  test.each([[0.5, 1], [1.25, 2.5], [2.5, 5], [5, 10], [0.25, 0.5], [null, 2.5], [undefined, 2.5], [0, 2.5], [-1, 2.5], ['x', 2.5]])(
    'pasDeLaBarre(%p) = %p', (d, pas) => { expect(M.pasDeLaBarre(d)).toBe(pas); });

  test('rien de branché : le défaut, inchangé', () => {
    avec(null);
    expect(M.ligneQuiEssaie(consigne([[40, TROIS], [40, TROIS], [40, TROIS]]).consigne).charge).toBe(42.5);
  });

  test.each([[0.5, 41], [1.25, 42.5], [2.5, 45], [null, 42.5]])('LA CONSIGNE : disque %p → la montée est de 2 × disque (40 → %p)', (d, vise) => {
    avec(d);
    expect(M.ligneQuiEssaie(consigne([[40, TROIS], [40, TROIS], [40, TROIS]]).consigne).charge).toBe(vise);
  });

  const VOLUME = [[40, [11, 10, 10]], [40, [11, 10, 10]], [40, [11, 10, 10]], [40, [11, 10, 10]]];
  // 12/12/2026 : le plafond d'un saut de plusieurs crans est à +10 % pour tous ; à 40 kg, deux crans de 5 kg (+12,5 %) le dépassent : la proposition plus haute part de 60 kg.
  const VOLUME60 = VOLUME.map(([, r]) => [60, r]);
  test.each([[0.5, 61, 62], [1.25, 62.5, 65], [2.5, 65, 65], [null, 62.5, 65]])(
    'LE DÉPASSEMENT (186) : disque %p → la proposition haute suit le cran (%p, puis %p)', (d, a, b) => {
      avec(d);
      const f = { reglage: 'franc' };
      expect(M.ligneQuiEssaie(consigne(VOLUME60.concat([[60, [14, 14, 14]]]), f).consigne).charge).toBe(a);
      expect(M.ligneQuiEssaie(consigne(VOLUME60.concat([[60, [15, 15, 15]]]), f).consigne).charge).toBe(b);
    });

  const calage = (ressenti) => M.calagePremiereFois({ equipement: 'barre', reps: 8, debutant: false, series: [{ charge: 20, reps: 8, ressenti }] }).suivante.charge;   // non-débutant : le débutant ne monte que d'un cran (décision 142)
  test.each([[0.5, 21, 25], [1.25, 22.5, 25], [2.5, 20, 30], [null, 22.5, 25]])(   // 27/12/2026 : 20 → 25 kg (+25 %) après 8 reps, 2 en réserve : hors de portée, même charge et plus de reps (`v2-bloc-tenable`)
    'LE CALAGE (187) : disque %p → +1 cran (%p) ou +2 crans (%p)', (d, un, deux) => {
      avec(d);
      expect(calage('reste_2')).toBe(un);
      expect(calage('reste_3_plus')).toBe(deux);
    });

  test('LES CHAUFFES et la DÉGRESSIVE lisent le même pas : un disque de 5 → des paliers de 10', () => {
    avec(5);
    // 20/11/2026 (MOTEUR §9.15 delta) — la montée du coach, à 85 kg : la dernière à 88 % (74,8) tombe à 70 au pas de 10, à 75 au pas de 5.
    expect(sp(M.propositionDeChauffes({ equipement: 'barre', reference: 85, premier: true }).phrase))
      .toBe('Chauffe : 20 kg × 10 · 40 kg × 6 · 70 kg × 2.');
    expect(M.degressiveDe({ equipement: 'barre', derniere_serie: 20, reps_travail: 8 }).phrase).toBe('Trop léger pour une dégressive.');
    avec(null);
    expect(sp(M.propositionDeChauffes({ equipement: 'barre', reference: 85, premier: true }).phrase))
      .toBe('Chauffe : 20 kg × 10 · 40 kg × 6 · 75 kg × 1.');
  });

  test('LA PHRASE « ta barre » ne promet un cran que si le disque est connu', () => {
    avec(null);
    expect(M.phraseApprochee('barre', null)).not.toMatch(/plus petit disque/);
    avec(2.5);
    expect(M.phraseApprochee('barre', null)).toMatch(/plus petit disque/);
  });

  test('une machine, un haltère, un poids du corps ne lisent pas le disque', () => {
    avec(5);
    expect(M.pasDeLaBarre(5)).toBe(10);
    expect(consigne([[40, TROIS], [40, TROIS], [40, TROIS]], { equipement: 'machine' }).consigne.haut.charge).not.toBe(50);
  });
});

// ── 2. la saisie ───────────────────────────────────────────────────────────────────────────────────────────────────────
describe('190 — la saisie : une seule fonction de geste', () => {
  test('« Je ne sais pas » écrit null, jamais false ni 0', () => {
    const d = Profil.poserReglageMateriel({ plus_petit_disque: 1.25 }, 'plus_petit_disque', 'inconnu');
    expect(d.plus_petit_disque).toBeNull();
    const t = Profil.poserReglageMateriel({ barre_traction: true }, 'barre_traction', 'inconnu');
    expect(t.barre_traction).toBeNull();
    expect(t.barre_traction).not.toBe(false);
  });
  test('Oui, Non, un disque proposé s’écrivent ; une valeur étrangère est sans effet', () => {
    expect(Profil.poserReglageMateriel({}, 'barre_traction', 'oui').barre_traction).toBe(true);
    expect(Profil.poserReglageMateriel({}, 'barre_traction', 'non').barre_traction).toBe(false);
    expect(Profil.poserReglageMateriel({}, 'plus_petit_disque', 1.25).plus_petit_disque).toBe(1.25);
    expect(Profil.poserReglageMateriel({}, 'plus_petit_disque', 3.3)).toEqual({});
    expect(Profil.poserReglageMateriel({}, 'cle_inconnue', 'oui')).toEqual({});
  });
  test('deux lignes, dans l’ordre', () => {
    expect(Profil.lignesMateriel({}).map((l) => l.cle)).toEqual(['disques', 'barre_kg', 'barre_traction']);
  });
  test('les lecteurs : absent ou nul = inconnu', () => {
    expect(lePlusPetit({ ma_salle: { plus_petit_disque: 1.25 } })).toBe(1.25);
    expect(lePlusPetit({ ma_salle: { plus_petit_disque: null } })).toBeNull();
    expect(lePlusPetit({})).toBeNull();
    expect(Profil.barreTractionDe({ ma_salle: { barre_traction: false } })).toBe(false);
    expect(Profil.barreTractionDe({ ma_salle: {} })).toBeNull();
    expect(Profil.sansBarreDeTraction({ ma_salle: { barre_traction: false } })).toBe(true);
    expect(Profil.sansBarreDeTraction({ ma_salle: { barre_traction: true } })).toBe(false);
    expect(Profil.sansBarreDeTraction({})).toBe(false);
  });
});

// ── 3. la barre de traction ────────────────────────────────────────────────────────────────────────────────────────────
describe('190 — ce qui demande une barre de traction', () => {
  const demande = Profil.demandeUneBarreDeTraction;
  test.each(['tractions', 'tractions_supination', 'traction_lestee', 'releve_de_genoux_suspendu', 'releve_de_jambes_suspendu',
    'rowing_inverse', 'muscle_up', 'toes_to_bar', 'front_lever'])('%s demande une barre', (slug) => { expect(demande(slug, {})).toBe(true); });
  test.each(['developpe_couche_barre', 'crunch', 'squat_barre', 'curl_biceps_barre', 'rowing_barre', 'releve_de_jambes_au_sol'])(
    '%s n’en demande pas', (slug) => { expect(demande(slug, {})).toBe(false); });
  test('les tractions assistées sur machine n’ont pas besoin d’une barre', () => {
    expect(demande('tractions_assistees', { equipement: 'machine' })).toBe(false);
  });
  test('estHorsDeMaSalle : sans barre, l’exercice sort ; avec ou inconnue, il reste', () => {
    expect(Profil.estHorsDeMaSalle('tractions', { equipement: 'aucun' }, null, true)).toBe(true);
    expect(Profil.estHorsDeMaSalle('tractions', { equipement: 'aucun' }, null, false)).toBe(false);
    expect(Profil.estHorsDeMaSalle('tractions', { equipement: 'aucun' }, null, undefined)).toBe(false);
    expect(Profil.estHorsDeMaSalle('crunch', { equipement: 'aucun' }, null, true)).toBe(false);
  });
  test('le générateur lit cette définition, il n’en tient pas une autre', () => {
    ['tractions', 'releve_de_genoux_suspendu', 'rowing_inverse', 'crunch', 'squat_barre'].forEach((s) =>
      expect(G.demandeUneBarreFixe(s, { equipement: 'aucun' })).toBe(demande(s, { equipement: 'aucun' })));
  });
});

describe('190 — le générateur et barre_traction', () => {
  const cat = catalogue();
  const slugs = (rs) => rs.reduce((t, r) => t.concat(r.exercices.map((x) => x.exercise_slug)), []);
  const BARRE = (s) => Profil.demandeUneBarreDeTraction(s, cat[s]);
  const programme = (materiel, barre) => {
    const e = { jours: 4, objectif: 'muscle', materiel, niveau: 'avance' };
    if (barre !== 'absent') e.barre_traction = barre;
    return slugs(G.generer(cat, e));
  };

  test.each(['salle_complete', 'maison_equipee', 'maison_minimal'])('%s, barre_traction false : aucun exercice à barre', (m) => {
    expect(programme(m, false).filter(BARRE)).toEqual([]);
  });
  test('salle complète, barre_traction false : le programme reste plein', () => {
    expect(programme('salle_complete', false).length).toBeGreaterThanOrEqual(programme('salle_complete', 'absent').length - 2);
  });
  test('salle complète, absent ou true : comme avant (des tractions)', () => {
    expect(programme('salle_complete', 'absent').filter(BARRE).length).toBeGreaterThan(0);
    expect(programme('salle_complete', true)).toEqual(programme('salle_complete', 'absent'));
  });
  test('maison minimale, absent : ni tractions ni relevé suspendu (G-maison-suspendu) ; true : permis', () => {
    expect(programme('maison_minimal', 'absent').filter(BARRE)).toEqual([]);
    expect(programme('maison_minimal', true).filter(BARRE).length).toBeGreaterThan(0);
  });
  test('maison équipée, true : une barre de traction est permise', () => {
    expect(programme('maison_equipee', true).filter(BARRE).length).toBeGreaterThan(0);
  });
  test('barre_traction null = inconnu = absent', () => {
    expect(programme('maison_minimal', null)).toEqual(programme('maison_minimal', 'absent'));
  });
  test('LE CATALOGUE : tout slug de suspension du catalogue est vu comme demandant une barre', () => {
    const suspendus = Object.keys(cat).filter((s) => /suspendu|traction/.test(s) && cat[s].equipement !== 'machine');
    expect(suspendus.length).toBeGreaterThan(0);
    suspendus.forEach((s) => expect(BARRE(s)).toBe(true));
  });
});

describe('205 — Mes disques : le plus petit disque PRÉSENT donne le cran, la feuille « Disques » décompose', () => {
  const tous = M.DISQUES_STANDARD;
  const sans = (...ks) => tous.filter((k) => ks.indexOf(k) < 0);

  test('la décomposition : 130/20 → 20+20+10+5, avec un 25 → 25+25+5 ; sans 25 → 20+20+15 ; 101,3 → introuvable ; barre vide ; sous la barre', () => {
    const presents = M.disquesPresentsDe({});
    expect(M.decomposerCharge(130, 20, presents)).toEqual({ ok: true, parCote: [20, 20, 10, 5] });
    expect(M.decomposerCharge(130, 20, sans(1, 0.5, 0.25))).toEqual({ ok: true, parCote: [25, 25, 5] });
    expect(M.decomposerCharge(130, 20, sans(25, 1, 0.5, 0.25))).toEqual({ ok: true, parCote: [20, 20, 15] });
    expect(M.decomposerCharge(101.3, 20, presents)).toEqual({ ok: false });
    expect(M.decomposerCharge(20, 20, presents)).toEqual({ ok: true, parCote: [] });
    expect(M.decomposerCharge(15, 20, presents)).toEqual({ ok: false });
    expect(M.decomposerCharge(115, 20, presents)).toEqual({ ok: true, parCote: [20, 20, 5, 2.5] });
    // Ce qu'on suppose suffit à poser toutes les charges.
    for (let kg = 20; kg <= 400; kg += 2.5) expect(M.decomposerCharge(kg, 20, presents).ok).toBe(true);
    // Un jeu de disques où le plus lourd d'abord échoue : le retour en arrière trouve 15 + 15.
    expect(M.decomposerCharge(80, 20, [20, 15])).toEqual({ ok: true, parCote: [15, 15] });
  });

  test('le défaut : 25, 15, 1, 0,5 et 0,25 absents ; le plus petit disque présent est « inconnu » (null) tant que rien n’est déclaré', () => {
    expect(M.disquesAbsentsDe({})).toEqual([25, 15, 1, 0.5, 0.25]);
    // L'ancien « plus petit disque » ne dit rien du 25 ni du 15 : absents aussi.
    expect(M.disquesPresentsDe({ plus_petit_disque: 0.5 })).toEqual([20, 10, 5, 2.5, 1.25, 1, 0.5]);
    expect(M.plusPetitDisquePresent({})).toBeNull();
    expect(lePlusPetit({})).toBeNull();
    expect(M.barreDeLaSalle({})).toBe(20);
    expect(M.barreDeLaSalle({ barre_kg: 15 })).toBe(15);
  });

  test('UNE fonction : disques_absents d’abord, sinon l’ancien plus_petit_disque ; le cran suit le disque présent', () => {
    const salle = (ma_salle) => ({ ma_salle });
    expect(lePlusPetit(salle({ plus_petit_disque: 0.5 }))).toBe(0.5);
    expect(lePlusPetit(salle({ disques_absents: [2.5, 1.25, 1, 0.5, 0.25] }))).toBe(5);
    expect(lePlusPetit(salle({ disques_absents: [1, 0.5, 0.25] }))).toBe(1.25);
    expect(lePlusPetit(salle({ disques_absents: [], plus_petit_disque: 2.5 }))).toBe(0.25);
    expect(M.pasDeLaBarre(lePlusPetit(salle({ disques_absents: [1.25, 1, 0.5, 0.25] })))).toBe(5);
  });

  test('la validation : un disque étranger, un doublon, une barre de 22 kg sont refusés ; la clé s’écrit triée', () => {
    expect(Profil.salleValide({ disques_absents: [3] })).toBeUndefined();
    expect(Profil.salleValide({ disques_absents: [1, 1] })).toBeUndefined();
    expect(Profil.salleValide({ barre_kg: 22 })).toBeUndefined();
    expect(Profil.salleValide({ disques_absents: [0.25, 25], barre_kg: 15 })).toMatchObject({ disques_absents: [25, 0.25], barre_kg: 15 });
  });

  test('la puce : un toucher grise, un autre rend ; la ligne « le plus petit disque » a disparu', () => {
    const l = Profil.lignesMateriel({}).find((x) => x.cle === 'disques');
    expect(l.multiple).toBe(true);
    expect(l.valeurs).toEqual(sans(25, 15, 1, 0.5, 0.25));
    expect(l.aide.replace(/\u00a0/g, ' ')).toMatch(/Sans réponse, je suppose 20 · 10 · 5 · 2,5 · 1,25 kg\.$/);
    let b = Profil.poserReglageMateriel({}, 'disques', 25);
    expect(b.disques_absents).toEqual([15, 1, 0.5, 0.25]);                       // le 25 s'allume
    b = Profil.poserReglageMateriel(b, 'disques', 25);
    expect(b.disques_absents).toEqual([25, 15, 1, 0.5, 0.25]);
    // À partir de l'ancien disque : 0,5 → on rend le 0,25, jamais l'ancienne valeur ne contredit les puces.
    b = Profil.poserReglageMateriel({ plus_petit_disque: 0.5 }, 'disques', 0.25);
    expect(b.disques_absents).toEqual([25, 15]);
    expect(b.plus_petit_disque).toBeNull();
    expect(Profil.lignesMateriel({}).some((x) => x.cle === 'plus_petit_disque')).toBe(false);
  });

  test('la barre : champsBarre écrit barre_kg et garde le reste de la salle ; 22 refusé', () => {
    const p = { ma_salle: { elastiques: [{ nom: 'Noir' }], disques_absents: [25] } };
    const c = Profil.champsBarre(p, 15);
    expect(c.ma_salle).toMatchObject({ barre_kg: 15, disques_absents: [25] });
    expect(c.ma_salle.elastiques.length).toBe(1);
    expect(Profil.champsBarre(p, 22)).toBeNull();
  });
});

describe('26/12/2026 — la dégressive n’enlève que des disques que la salle a (delta « les disques qu’on ne connaît pas »)', () => {
  const enleve = (salle, kg) => {
    M.brancherDisquesDeLaSalle(salle === null ? null : () => salle);
    return M.degressiveDe({ equipement: 'barre', derniere_serie: kg, reps_travail: 8, cran: 2.5 }).enleve;
  };
  test('⚠️ DISCRIMINANT : 140 kg, « pas de 15 » déclaré : jamais « Enlève 15 kg » ; avec un 15, si', () => {
    expect(enleve({ disques_absents: [25, 15, 1, 0.5, 0.25] }, 140)).toBe(20);
    expect(enleve({ disques_absents: [25, 1, 0.5, 0.25] }, 140)).toBe(15);
  });
  test('salle inconnue : ni 25 ni 15, seuls ou à deux', () => {
    for (let kg = 30; kg <= 300; kg += 2.5) {
      const e = enleve(null, kg);
      const p = [20, 10, 5, 2.5, 1.25];
      if (e !== undefined && e !== null) expect(p.indexOf(e) >= 0 || p.some((a) => p.indexOf(Math.round((e - a) * 100) / 100) >= 0)).toBe(true);
    }
  });
});
