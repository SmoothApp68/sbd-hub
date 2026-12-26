/** @jest-environment node */
//
// 26/12/2026 (specs/deltas/2026-12-26-le-passe-dit-vrai.md) — ce que le coach dit des séances d'avant est relu sur l'histoire complète de l'exercice.

['modele', 'palier', 'profil', 'periode', 'generateur'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');

const sain = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const jour = (n) => new Date(Date.UTC(2026, 2, 2 + n * 3, 17)).toISOString();   // séance 0 : lundi 2 mars
// `s` : { kg: [[charge, reps, ressenti]], zone, vise } ; `vise` : la séance est une recherche de charge qui demandait ces reps.
function groupes(liste) {
  return liste.map((s, i) => ({
    seance: { id: 'S' + i, debut: jour(i), routine_id: 'R', gestes: s.vise ? [{ geste: 'calage_question', slug: 'x', vise: s.vise }] : [] },
    series: s.kg.map(([kg, reps, r], k) => ({ id: i + '-' + k, session_id: 'S' + i, exercise_slug: 'x', rang: k + 1, type_serie: 'travail', charge_kg: kg, reps, ressenti: r || null, validee_a: jour(i) }))
  }));
}
function lire(liste, o, pause) {
  const zone = (o && o.zonePlan) || 'mix', g = groupes(liste);
  const recues = {};
  liste.forEach((s, i) => { recues['S' + i] = [s.zone || zone]; });
  return M.consigneDExercice(g, {}, pause ? new Date(Date.parse(jour(liste.length - 1)) + pause * 86400000).toISOString() : jour(liste.length), Object.assign({ slug: 'x', mesure: 'charge_reps', equipement: 'barre', reglage: 'normal', intention: 'progresser', edition: false, objectif: 'les_deux',
    debutant: false, anciennete: '1_3_ans', seancesSousConsigne: g.map((x) => x.seance.id), zonePlan: zone, zonesDeRoutine: { R: zone }, zonesRecues: recues }, o || {}));
}
// La feuille « Pourquoi », la zone venue des séances (aucune choisie).
const pourquoi = (r) => sain(M.pourquoiConsigne(Object.assign({}, r.consigne, { fondement: Object.assign({}, r.consigne.fondement, { correction: null }) }), 'normal', jour(9)).zone);

describe('« Tu restes à » : une recherche a demandé les reps de sa recherche', () => {
  test('⚠️ DISCRIMINANT — 7 demandées et faites : la suivante demande une rep de plus, pas « tu restes à 8 »', () => {
    const r = lire([{ kg: [[20, 7, 'reste_2'], [20, 7, 'reste_2']], vise: 7 }]);
    expect(r.consigne.ligne).toMatchObject({ charge: 20, vise: 8 });
    expect(r.consigne.fondement.cibleAvant).toBe(7);
    expect(sain(r.libelles.gris)).toBe('Lundi : 20 kg × 7, 7. Une rep de plus : 20 kg × 8.');
  });
  test('TÉMOIN — une séance ordinaire garde la visée de sa consigne', () => {
    const r = lire([{ kg: [[20, 7], [20, 7]] }, { kg: [[20, 7], [20, 7]] }]);
    expect(r.consigne.fondement.cibleAvant).toBe(8);
    expect(sain(r.libelles.gris)).toMatch(/Tu restes à 20 kg × 8\.$/);
  });
});

describe('« d’habitude » se compte dans toutes les séances de l’exercice', () => {
  const lourd = { kg: [[100, 4], [100, 4]], zone: 'lourd' }, mix = { kg: [[80, 7], [80, 7]], zone: 'mix' };
  test('⚠️ DISCRIMINANT — deux séances Mix, trois Lourd entre et après : 2 de tes 5 dernières (l’annonce de fin de séance, elle, est gardée par `constat-48b6b.json`)', () => {
    const r = lire([mix, lourd, mix, lourd, lourd]);
    expect(r.consigne.fondement.habitude).toMatchObject({ valeur: 7, seances: 2, sur: 5 });
    expect(pourquoi(r)).toMatch(/Sur 2 de tes 5 dernières séances, tu fais 7 reps d'habitude/);
  });
  test('⚠️ DISCRIMINANT — une seule séance lue n’est pas une habitude : son jour, ses reps', () => {
    const r = lire([mix, lourd, lourd]);
    expect(pourquoi(r)).toMatch(/Ta séance du 2 mars était à 7 reps\./);
    expect(pourquoi(r)).not.toMatch(/habitude|dernière séance/);
  });
  test('la copie de la consigne garde ce qu’elle porte sans le montrer', () => {
    const r = lire([{ kg: [[140, 2], [140, 2]] }, { kg: [[140, 2], [140, 2]] }, { kg: [[140, 2], [140, 2]] }], { zonePlan: null });
    expect(Object.getOwnPropertyDescriptor(r.consigne, '_lues')).toBeTruthy();
  });
});

describe('la routine change de zone : la charge d’avant n’est pas en doute', () => {
  test('⚠️ DISCRIMINANT — 40 kg × 12 en Hypertrophie, puis Mix : la phrase dit la zone', () => {
    const r = lire([0, 1, 2].map(() => ({ kg: [[40, 12, 'reste_1'], [40, 12, 'reste_1']], zone: 'hypertrophie' })));
    expect(r.consigne.fondement.rouvert).toMatchObject({ charge: 40, zone: 'mix', zoneAvant: 'hypertrophie' });
    expect(sain(r.libelles.gris)).toBe('Nouvelle zone : Mix. Je pars de tes 40 kg × 12, et je cherche ta charge.');
    const cal = M.calagePremiereFois({ equipement: 'barre', salle: null, mesure: 'charge_reps', reps: 7, debutant: false, habituelle: null, prochain: 'travail', chauffes: 0, depart: r.consigne.fondement.rouvert, series: [] });
    expect(cal.suivante).toMatchObject({ charge: 40, zoneChange: true });
    expect(sain(M.libellesCalage(cal).raison || JSON.stringify(M.libellesCalage(cal)))).toMatch(/Ta zone change : je pars de 40 kg\. Dis-moi combien de reps de plus après ta série\./);
  });
});

describe('« Première fois ici » : seulement un exercice jamais fait', () => {
  test('TÉMOIN — jamais fait', () => { expect(sain(lire([]).libelles.gris)).toMatch(/^Première fois ici/); });
  test('⚠️ DISCRIMINANT — trois charges différentes le premier jour : la recherche repart de la plus lourde qui a tenu, sous celle qui a raté', () => {
    const r = lire([{ kg: [[75, 6], [77.5, 4], [85, 2]] }], { zonePlan: 'lourd' });
    expect(r.consigne).toMatchObject({ etat: 'silence', raison: 'premiere_fois', fondement: { rouvert: { charge: 77.5, reps: 4, echec: 85, zone: 'lourd' } } });
    expect(sain(r.libelles.gris)).toBe('77,5 kg × 4 la dernière fois : je ne sais pas encore si c’est ta charge.');
  });
  describe('la pause passe avant : quatre semaines, puis un an', () => {
    const facile = [{ kg: [[60, 6, 'reste_3_5'], [65, 7, 'reste_3_5'], [72.5, 6, 'reste_3_5']] }];
    const premiere = (r) => M.calagePremiereFois({ equipement: 'barre', salle: null, mesure: 'charge_reps', reps: 7, debutant: false, habituelle: null, prochain: 'travail', chauffes: 0, depart: r.consigne.fondement.rouvert, series: [] }).suivante.charge;
    test('TÉMOIN — la semaine d’après : trop léger, la recherche monte', () => {
      expect(premiere(lire(facile, null, 7))).toBeGreaterThan(72.5);
    });
    test('⚠️ DISCRIMINANT — après 28 jours : la charge déjà faite, jamais plus ; 65 ans et plus et débutant compris', () => {
      [null, { plus65: true }, { debutant: true, protegee: true, anciennete: 'moins_1_an' }].forEach((o) => [29, 60, 200].forEach((j) => {
        const r = lire(facile, o, j);
        expect(premiere(r)).toBe(72.5);
      }));
    });
    test('⚠️ DISCRIMINANT — plus d’un an : la charge d’avant ne sert plus de départ', () => {
      const r = lire(facile, null, 400);
      expect(r.consigne.fondement.rouvert).toBeUndefined();
      expect(sain(r.libelles.gris)).toMatch(/^Déjà fait /);
    });
    test('⚠️ DISCRIMINANT — une charge restée à 0 rep ce jour-là borne encore 25 jours après', () => {
      const r = lire([{ kg: [[40, 9, 'reste_6_9'], [42.5, 8, 'reste_6_9'], [45, 0]] }], null, 25);
      expect(r.consigne.fondement.rouvert).toMatchObject({ charge: 42.5, echec: 45 });
      expect(premiere(r)).toBe(42.5);
    });
  });
  test('⚠️ DISCRIMINANT — tout à 0 rep : aucune charge ne bouge, la phrase dit le fait', () => {
    const r = lire([{ kg: [[20, 0], [20, 0]] }]);
    expect(r.consigne.fondement.rouvert).toBeUndefined();
    expect(sain(r.libelles.gris)).toBe('Lundi, aucune rep n\'est passée : ce que tu notes aujourd\'hui servira de départ.');
  });
  test('⚠️ DISCRIMINANT — sans zone connue : le coach dit le jour, jamais « Première fois »', () => {
    const r = lire([{ kg: [[22.5, 4], [25, 0], [27.5, 0]] }], { zonePlan: null });
    expect(sain(r.libelles.gris)).toMatch(/^Déjà fait (lundi|le 2 mars) : ce que tu notes aujourd'hui servira de départ\.$/);
  });
  test('⚠️ DISCRIMINANT — une décharge ne sert pas de repère : aucune charge, la phrase la nomme', () => {
    const r = lire([{ kg: [[20, 10], [22.5, 10]] }], { periodesAllegees: [{ debut: '2026-03-02', fin: '2026-03-04' }] });
    expect(r.consigne.fondement.rouvert).toBeUndefined();
    expect(sain(r.libelles.gris)).toBe('Lundi, c\'était ta décharge : ce que tu notes aujourd\'hui servira de départ.');
  });
});
