/** @jest-environment node */
// Les reps au poids du corps : des bornes, la première série décide, le petit max (23/12/2026, specs/deltas/2026-12-23-poids-du-corps.md).
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/reserve.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
const esp = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');

const FIN = '2026-12-10T10:00:00+00:00', JOUR = 86400000;
// `[7, 6, 5]` : les reps ; `[[7, 1], 6]` : 7 reps, 1 en réserve. La dernière séance est à 4 jours, chaque autre une semaine plus tôt.
const histoire = (seances, ecarts) => {
  let t = Date.parse(FIN) - 4 * JOUR;
  const quand = seances.map(() => 0);
  for (let i = seances.length - 1; i >= 0; i--) { quand[i] = t; t -= ((ecarts && ecarts[i]) || 7) * JOUR; }
  return seances.map((reps, i) => ({ seance: { id: 'g' + i, debut: new Date(quand[i]).toISOString() },
    series: reps.map((r, j) => { const [n, reste] = Array.isArray(r) ? r : [r, null];
      return { id: 'g' + i + 's' + j, rang: j + 1, charge_kg: null, reps: n, rpe: null, ressenti: reste === null ? null : reste >= 3 ? 'reste_3_plus' : 'reste_' + reste, type_serie: 'travail', exercise_slug: 'tractions' }; }) }));
};
const consigne = (seances, o, ecarts) => M.consigneDExercice(histoire(seances, ecarts), undefined, FIN, Object.assign({ mesure: 'reps', equipement: 'poids_du_corps', intention: 'progresser', reglage: 'normal', objectif: 'muscle', lestPossible: false }, o));
const corps = (seances, o, ecarts) => consigne(seances, o, ecarts).consigne;
const gris = (seances, o, ecarts) => esp(consigne(seances, o, ecarts).libelles.gris);

describe('les bornes viennent du but', () => {
  test('muscle, force, calisthénie, forme', () => {
    const b = (objectif) => { const c = corps([[7, 6, 5]], { objectif }).fondement.auCorps; return [c.bas, c.haut, c.plafond]; };
    expect([b('muscle'), b('les_deux'), b(null), b('force'), b('calisthenie'), b('forme')])
      .toEqual([[4, 12, 30], [4, 12, 30], [4, 12, 30], [3, 8, 12], [4, 8, 12], [4, 15, 30]]);
  });
  test('une zone choisie déplace le haut, jamais sous 8', () => {
    expect(corps([[7, 6, 5]], { correction: 'mix' }).fondement.auCorps.haut).toBe(8);
    expect(corps([[7, 6, 5]], { correction: 'lourd' }).fondement.auCorps.haut).toBe(8);
    expect(corps([[7, 6, 5]], { correction: 'series_longues' }).fondement.auCorps.haut).toBe(20);
  });
  test('la phrase : quoi viser (24/12/2026), la réserve, la dernière fois ; jamais les bornes', () => {
    const r = consigne([[7, 6, 5]]);
    expect(r.libelles.jaune.map(esp)).toEqual(['7 reps ou plus']);
    expect(esp(r.libelles.gris)).toMatch(/^Première série : 7 reps ou plus\. Garde \d reps? en réserve\. La dernière fois : 7, 6 et 5\. Les séries suivantes peuvent baisser\.$/);
  });
  // 26/12/2026 (delta 2026-12-26-la-planche) — les reps disent ce qu'elles ouvrent, quand il reste quelque chose à ouvrir ; sinon, la dernière fois.
  test('« je te propose plus dur » : le haut de la zone, deux séances (une en Franc), jamais sans suite possible', () => {
    expect(gris([[7, 6, 5]], { ouvrePlusDur: true })).toMatch(/Garde \d reps? en réserve\. À 12 reps à ta première série, deux séances de suite, je te propose plus dur\./);
    expect(gris([[7, 6, 5]], { ouvrePlusDur: true, reglage: 'franc' })).toContain('À 12 reps à ta première série, je te propose plus dur.');
    expect(gris([[7, 6, 5]], { ouvrePlusDur: false })).toContain('La dernière fois : 7, 6 et 5.');
  });
  test('24/12/2026 — le titre dit le nombre du plan, la réserve du plan, à tout but et toute population', () => {
    const lu = (s, o) => { const r = consigne(s, o); return [esp(r.libelles.jaune.join('')), r.consigne.ligne.vise, r.consigne.fondement.auCorps.reserve, esp(r.libelles.gris)]; };
    [[[[9, 9]], { correction: 'hypertrophie' }, 9, 1], [[[[9, 2], 9]], { correction: 'hypertrophie' }, 10, 1], [[[9, 9]], { correction: 'hypertrophie', protegee: true }, 9, 2],
      [[[7, 6, 5]], { objectif: 'force' }, 7, 2], [[[13, 12]], { objectif: 'forme' }, 13, 1]].forEach(([s, o, n, reserve]) => {
      const [titre, vise, garde, texte] = lu(s, o);
      expect([titre, vise, garde]).toEqual([n + ' reps ou plus', n, reserve]);
      expect(texte).toContain('Garde ' + reserve + (reserve > 1 ? ' reps' : ' rep') + ' en réserve. La dernière fois : ');
    });
  });
  test('au-delà du plafond : le coach dit d’arrêter là, sans promettre une réserve que la personne n’aura pas', () => {
    const r = consigne([[[12, 3], 12, 12]], { objectif: 'calisthenie' });
    expect(r.consigne.ligne.vise).toBe(12);
    expect(r.libelles.jaune.map(esp)).toEqual(['12 reps, pas plus']);
    expect(esp(r.libelles.gris)).toBe('Première série : 12 reps propres, et tu t\'arrêtes là, même s\'il t\'en reste. La dernière fois : 12, 12 et 12.');
    // au plafond juste : la réserve tient encore
    const pile = consigne([[12, 12, 12]], { objectif: 'calisthenie' });
    expect(esp(pile.libelles.gris)).toMatch(/autant que tu peux proprement, jusqu'à 12 reps, avec \d en réserve/);
  });
  test('la première fois : autant que possible, jusqu’au haut, avec sa réserve', () => {
    expect(gris([])).toBe('Première fois ici : autant que tu peux proprement, jusqu\'à 12 reps, avec 2 en réserve.');
  });
});

describe('la première série décide', () => {
  test('la ligne suit la dernière fois, série par série', () => {
    expect(corps([[7, 6, 5]]).ligne.vises).toEqual([7, 6, 5]);
  });
  test('12, 11, 9 deux séances de suite ouvre la version plus dure, malgré la dernière série à 9', () => {
    expect(corps([[12, 11, 9]]).fondement.auCorps.cote).toBeNull();
    expect(corps([[12, 11, 9], [12, 10, 9]]).fondement.auCorps.cote).toBe('dur');
  });
  test('Franc : une seule séance suffit pour monter', () => {
    expect(corps([[12, 11, 9]], { reglage: 'franc' }).fondement.auCorps.cote).toBe('dur');
  });
  test('tout de suite, au haut avec 3 ou plus en réserve', () => {
    expect(corps([[7, 6, 5], [[12, 3], 11, 9]]).fondement.auCorps).toMatchObject({ cote: 'dur', uneSeance: true });
  });
  test('une coupure remet le compte des deux séances à zéro', () => {
    expect(corps([[12, 11, 9], [12, 10, 9]], null, [0, 90]).fondement.auCorps.cote).toBeNull();
  });
  test('le lest : la carte quand il est possible et sans réponse', () => {
    expect(corps([[12, 11, 9], [12, 10, 9]], { lestPossible: true, lestReponse: null })).toMatchObject({ etat: 'carte_lest', fondement: { carteLest: { niveaux: [12, 12], haut: 12 } } });
    expect(corps([[12, 11, 9], [12, 10, 9]], { lestPossible: true, lestReponse: 'non' }).etat).toBe('corps_reps');
  });
});

describe('le petit max', () => {
  test('la moitié du max, une rep au moins', () => {
    expect(corps([[[2, 0], 1, 1]]).ligne.vise).toBe(1);
    expect(corps([[[4, 0], 3, 2]]).ligne.vise).toBe(2);
  });
  test('deux séances propres : une rep de plus ; une seule : la même', () => {
    expect(corps([[[2, 1], 2, 2]]).ligne.vise).toBe(2);
    expect(corps([[[2, 2], 2, 2], [[2, 2], 2, 2]]).ligne.vise).toBe(3);
  });
  test('une rep de plus ratée ne revient pas avant quatre semaines', () => {
    expect(corps([[[3, 0], 2, 1], [[2, 2], 2, 2], [[2, 2], 2, 2]]).ligne.vise).toBe(2);
    expect(corps([[[3, 0], 2, 1], [[2, 2], 2, 2], [[2, 2], 2, 2]], { }, [7, 21, 7]).ligne.vise).toBe(3);
  });
  test('la version plus facile : deux séances de suite, ou tout de suite sans marge à 2 reps', () => {
    expect(corps([[3, 2, 2]]).fondement.auCorps.cote).toBeNull();
    expect(corps([[3, 2, 2], [3, 3, 2]]).fondement.auCorps.cote).toBe('facile');
    expect(corps([[[2, 0], 1, 1]]).fondement.auCorps.cote).toBe('facile');
  });
  test('protégé : aucun nombre donné, donc aucun pari', () => {
    expect(corps([[3, 2, 2]], { protegee: true }).ligne).toEqual({ charge: 0, vise: null });
  });
  test('en Force, 3 reps avec 2 en réserve n’est pas un petit max', () => {
    expect(corps([[3, 3, 2]], { objectif: 'force' }).fondement.auCorps.petitMax).toBe(false);
  });
});

describe('finir en version plus facile', () => {
  const depart = (faites) => { let n = 0; const id = () => 's' + (++n);
    let s = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'tractions', id, { series: 4 });
    s.exercices[0].series.slice(0, faites).forEach((q) => { q.reps = 3; q.validee_a = FIN; });
    return { s, id }; };
  const forme = (s) => s.exercices.map((x) => [x.exercise_slug, x.series.length]);
  test('deux séries dures restent, les autres passent sur la plus facile', () => {
    const { s, id } = depart(0);
    expect(forme(S.finirEnPlusFacile(s, 0, 'facile', id, 2))).toEqual([['tractions', 2], ['facile', 2]]);
  });
  test('une série faite ne bouge jamais', () => {
    const { s, id } = depart(3);
    expect(forme(S.finirEnPlusFacile(s, 0, 'facile', id, 2))).toEqual([['tractions', 3], ['facile', 1]]);
  });
  test('sans série dure gardée, elle prend la place des séries restantes', () => {
    const { s, id } = depart(0);
    expect(forme(S.finirEnPlusFacile(s, 0, 'facile', id, 0))).toEqual([['facile', 4]]);
  });
});

describe('le plan : tout historique, tout but, tout réglage, aucun invariant ne tombe', () => {
  const planDe = (c, o, marches, seances, faites, ecarts) => {
    let q = 0; const id = () => 's' + (++q);
    const se = S.ajouterExercice(S.creer({ id: 'S1', userId: 'u', idSerie: id }), 'tractions', id, { series: 3 });
    // La séance faite : la suite et le constat s'écrivent, avec leurs propres nombres.
    let suites = {};
    if (faites) {
      se.exercices[0].series.forEach((x, j) => { x.reps = faites[j]; x.rang = j + 1; x.validee_a = new Date(Date.parse(FIN) + j * 3e5).toISOString(); });
      const u = M.suiteDExercice(histoire(seances, ecarts), { seance: { id: 'S1', debut: FIN }, series: se.exercices[0].series }, undefined, new Date(Date.parse(FIN) + 36e5).toISOString(),
        Object.assign({ mesure: 'reps', equipement: 'poids_du_corps', intention: 'progresser' }, o));
      suites = { tractions: { consigne: u.apres.consigne, cranSuivant: u.cranSuivant, ecart: u.ecart } };
    }
    const fiche = { equipement: 'poids_du_corps', nom: 'Tractions', muscles_primaires: ['dos'], muscles_secondaires: [], muscles_stabilisateurs: [], mesure: 'reps', leste: 'tractions_lestees' };
    const e = { seance: { id: 'S1', debut: FIN, edition: false, exercices: se.exercices }, consignes: { tractions: c }, catalogue: { tractions: fiche },
      reglage: o.reglage, objectif: o.objectif, paris: [], suites, phase: 'maintien', debutant: o.protegee === true, lestReponse: null, volume: {}, reserve: { lancement: '2026-01-01', passes: {} },
      escalier: { cartes: [], compteurs: [], noms: {}, seriesRoutine: { tractions: 3 }, marches: marches || [], remplacants: {}, dessous: { tractions: { slug: 'tractions_assistees', nom: 'Tractions assistées' } } } };
    const p = T.planDeSeance(e);
    return { x: p.exercices[0], erreurs: T.verifierPlan(p, e).erreurs };
  };
  test('400 historiques tirés', () => {
    let g = 7; const h = (n) => { g = (g * 1103515245 + 12345) % 2147483648; return Math.floor(g / 65536) % n; };
    const rates = [], constats = []; let titres = 0;
    for (let i = 0; i < 400; i++) {
      const base = 1 + h(h(3) ? 14 : 32);
      const seances = Array.from({ length: 1 + h(4) }, () => { const r = Math.max(1, base + h(3) - 1); return [[r, h(2) ? h(4) : null], Math.max(1, r - h(3)), Math.max(1, r - h(5))].map((v) => (Array.isArray(v) && v[1] === null ? v[0] : v)); });
      const o = { objectif: ['muscle', 'force', 'les_deux', 'forme', 'calisthenie', null][h(6)], reglage: ['prudent', 'normal', 'franc'][h(3)], protegee: h(4) === 0, lestPossible: h(2) === 0, lestReponse: null, plusFacile: h(2) ? { le: null } : null };
      const ecarts = [0, h(5) ? 7 : 40, h(5) ? 7 : 100, 7];
      const c = consigne(seances, o, ecarts);
      const { x, erreurs } = planDe(c, o);
      const titre = /^(\d+) reps? ou plus$/.exec(esp(x.entete.jaune[0]));
      if (titre) { titres++; if (Number(titre[1]) !== x.lignes[0].vise) rates.push('titre ' + titre[1] + ', case ' + x.lignes[0].vise); }
      if (/^\d+ à \d+ reps/.test(esp(x.entete.jaune[0]))) rates.push('des bornes en titre');
      if (erreurs.length) rates.push(JSON.stringify([seances, o, ecarts]) + ' → ' + erreurs.slice(0, 2).join(' | '));
      const base2 = 1 + h(h(2) ? 6 : 20), fait = [base2, Math.max(1, base2 - h(3)), Math.max(1, base2 - h(5))];
      const fini = planDe(c, o, [], seances, fait, ecarts);
      if (fini.erreurs.length) rates.push(JSON.stringify([seances, fait, o, ecarts]) + ' fini → ' + fini.erreurs.slice(0, 2).join(' | '));
      if (fini.x.constat) constats.push(esp(fini.x.constat.verdict + ' ‖ ' + fini.x.constat.suite));
      const k = c.consigne.fondement.auCorps;
      if (k && c.consigne.ligne.vise !== null && (c.consigne.ligne.vise < 1 || c.consigne.ligne.vise > k.plafond)) rates.push('hors bornes ' + JSON.stringify(c.consigne.ligne));
      if (x.questionReserve && x.serieReserve !== 0) rates.push('la question n’est pas sur la première série');
    }
    if (process.env.VOIR) require('fs').writeFileSync(process.env.VOIR, constats.join('\n'));
    // La dernière fois est un repère : la séance se dit, elle ne se juge pas contre une cible.
    expect(titres).toBeGreaterThan(80);
    expect(constats.length).toBeGreaterThan(300);
    expect(constats.filter((t) => /cible|Pas encore|ta zone|: (Autant|Une version)/.test(t))).toEqual([]);
    expect(rates.slice(0, 6)).toEqual([]);
  });
  test('la carte du petit max : deux séries dures, puis la plus facile ; refusée, elle attend quatre séances', () => {
    const o = { objectif: 'muscle', reglage: 'normal', plusFacile: { le: null } };
    const c = consigne([[3, 2, 2], [3, 3, 2]], o);
    const { x, erreurs } = planDe(c, o);
    expect(x.escalier).toMatchObject({ marche: M.MARCHE_DESSOUS, petit: true, garde: 2, carte: { cible: 'tractions_assistees', oui: 'Essayer Tractions assistées', non: 'Pas maintenant' } });
    expect(esp(x.escalier.carte.phrase)).toBe('3 reps à ta première série.');
    expect(erreurs).toEqual([]);
    const refus = (jour) => [{ id: 'm', seance: 'S0', jour, exercice: 'tractions', marche: M.MARCHE_DESSOUS, reponse: 'refusee', compteur: 0, debut: jour }];
    expect(planDe(c, o, refus('2026-12-06')).x.escalier).toBeFalsy();
  });
});

describe('23/12/2026 — aucun nombre à demander : jamais « Poids du corps × » tout court', () => {
  // Protégée, 2 reps au mieux : la ligne n'a pas de visée. La décharge (planifiée ou proposée) garde cette ligne.
  const petite = () => corps([[2, 1, 0]], { protegee: true });
  const dit = (c) => {
    const e = M.enteteDeDisposition(c, Array.from({ length: c.n || 2 }, () => 'ligne'));
    return [M.phraseAllegee(c)].concat(e.jaune, M.libellesConsigne(c, FIN).jaune).map(esp);
  };
  test.each([['planifiée', true], ['proposée', false]])('en décharge %s, la même phrase que les autres jours', (nom, planifiee) => {
    const c = M.consigneAllegee(petite(), 3, planifiee, { semaine: 4, semaines: 4 });
    expect(c.ligne).toEqual({ charge: 0, vise: null });
    dit(c).forEach((t) => expect(t).toBe('Une version plus facile'));
    expect(esp(M.grisAllegee(c))).toMatch(/2 séries au lieu de 3/);
    expect(esp(JSON.stringify(M.libellesConsigne(c, FIN)))).not.toMatch(/× (?!\d)|null reps/);
  });
  test('avec un nombre, la décharge le dit toujours', () => {
    const c = M.consigneAllegee(corps([[7, 6, 5]]), 3, true, { semaine: 4, semaines: 4 });
    expect(esp(M.phraseAllegee(c))).toBe('Poids du corps × 5');
  });
});

describe('une négative (23/12/2026, specs/deltas/2026-12-23-combien-de-tractions.md)', () => {
  test('3 à 5 reps pour tous les buts, une zone choisie n’y change rien', () => {
    ['muscle', 'force', 'forme', 'calisthenie'].forEach((objectif) => ['traction_negative', 'dips_negatif'].forEach((slug) => {
      const c = corps([[5, 4, 4]], { objectif, slug, correction: 'series_longues' }).fondement.auCorps;
      expect([c.bas, c.haut, c.plafond]).toEqual([3, 5, 5]);
    }));
    expect(gris([], { slug: 'traction_negative' })).toMatch(/jusqu'à 5 reps/);
  });
});
