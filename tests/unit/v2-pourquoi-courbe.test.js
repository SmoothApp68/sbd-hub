// 26/12/2026 — LA FEUILLE « POURQUOI ? » (v2-atelier/specs/deltas/2026-12-27-pourquoi-courbe.md) : la question, sa raison, la courbe, la suite, le détail.
//
//   1. le calcul : la courbe ne montre que des séries faites ; un nombre promis est celui que le calcul tient, rejoué ici pour de vrai ;
//   2. les mots : chaque cas sans raison garde le paragraphe du calcul, sans courbe ; aucune phrase n'a de trou ;
//   3. l'écran : il pose, il n'écrit rien.
const { TextEncoder } = require('util');
if (typeof global.TextEncoder === 'undefined') global.TextEncoder = TextEncoder;
['modele', 'palier', 'profil', 'periode', 'poids', 'moteur'].forEach((f) => { require('../../v2/js/' + f + '.js'); });
const M = window.THMoteur, Mo = window.THModele;
const P = require('../../v2/js/pourquoi.js');
require('../../v2/js/rendu.js');
const R = window.THRendu;

const AVANT = '2026-12-18T10:00:00Z';
const jour = (n) => new Date(new Date(AVANT).getTime() - n * 86400000).toISOString();
const seance = (id, debut, l) => ({ seance: { id, debut, fin: debut, routine_id: null },
  series: l.map((x, i) => ({ id: id + '-' + i, session_id: id, exercise_slug: 'x', charge_kg: x[0], reps: x[1], type_serie: 'travail', rang: i + 1, ressenti: x[2] || null, validee_a: debut })) });
const OPTIONS = { reglage: 'normal', equipement: 'barre', charge: 'barre', mesure: 'charge_reps', zonePlan: 'hypertrophie' };
const jouer = (passe, options, plus) => {
  const o = Object.assign({}, OPTIONS, options || {}), groupes = passe.slice().sort((a, b) => (a.seance.debut < b.seance.debut ? 1 : -1));
  const c = M.consigneDExercice(groupes, undefined, AVANT, o);
  const lecture = M.lectureDuPourquoi(groupes, undefined, AVANT, o, c.consigne, { routine_id: null });
  const f = P.feuille(Object.assign({ slug: 'x', consigne: c.consigne, lecture, plan: { zone: 'hypertrophie', origine: 'routine' }, pourquoi: M.pourquoiConsigne(c.consigne, o.reglage, AVANT, { sansDonc: true }),
    exercice: null, reglage: o.reglage, debut: AVANT, fini: false, premierPari: null }, plus || {}));
  return { groupes, o, k: c.consigne, lecture, f };
};
const n = (t) => String(t).replace(/\u00a0/g, ' ');
const MONTE = () => [seance('a', jour(21), [[60, 9], [60, 9], [60, 9]]), seance('b', jour(14), [[60, 10], [60, 10], [60, 9]]), seance('c', jour(7), [[60, 10], [60, 10], [60, 10]])];

describe('1 — ce que le calcul lit', () => {
  test('la courbe : les séances faites, dans l’ordre, et rien qui n’ait été fait', () => {
    const { lecture, groupes, k } = jouer(MONTE());
    expect(lecture.passe.map((p) => [p.date, p.charge, p.reps])).toEqual([[jour(21), 60, 9], [jour(14), 60, 10], [jour(7), 60, 10]]);
    lecture.passe.forEach((p) => expect(groupes.find((g) => g.seance.debut === p.date).series.some((s) => s.charge_kg === p.charge && s.reps === p.reps)).toBe(true));
    expect([lecture.jour.charge, lecture.jour.vise]).toEqual([k.ligne.charge, k.ligne.vise]);
  });
  test('DISCRIMINANT — le nombre promis tient : ces reps faites, le calcul essaie plus lourd ; une de moins, non', () => {
    const { lecture, groupes, o } = jouer(MONTE());
    const seuil = lecture.seuil;
    expect(seuil).not.toBeNull();
    const apres = (r) => {
      const fait = seance('d', AVANT, [[60, r], [60, r], [60, r]]);
      const c = M.consigneDExercice([fait].concat(groupes), undefined, new Date(new Date(AVANT).getTime() + 7 * 86400000).toISOString(), o).consigne;
      return Math.max(...[c.ligne, c.haut].filter(Boolean).map((l) => l.charge));
    };
    expect(apres(seuil.reps)).toBe(seuil.vers);
    expect(apres(seuil.reps - 1)).toBe(60);
  });
  // 31/12/2026 — vu en ligne : la demande sautait de 10 à 12 et la feuille ne disait pas pourquoi (la phrase vivait dans le seul paragraphe du calcul, que la raison courte remplace).
  test('⚠️ deux reps d’un coup : la raison dit l’effort noté ; une seule rep, elle n’en dit rien', () => {
    const de = (r) => jouer([seance('a', jour(7), [[20, 10], [20, 10, r]])], { equipement: 'poulie', charge: 'poulie' });
    const facile = de('reste_3_plus'), une = de('reste_2');
    expect([facile.k.ligne.charge, facile.k.ligne.vise]).toEqual([20, 12]);
    expect(n(facile.f.raison)).toMatch(/On gagne d’abord des reps ici\. À 20 kg, il t’en restait 3 ou plus : deux reps de plus\.$/);
    expect(une.k.ligne.vise).toBe(11);
    expect(n(une.f.raison)).not.toMatch(/restait/);
  });
  test('lire ne change ni la consigne ni l’historique', () => {
    const passe = MONTE(), avant = JSON.stringify(passe);
    const a = JSON.stringify(jouer(passe).k);
    expect(JSON.stringify(jouer(passe).k)).toBe(a);
    expect(JSON.stringify(passe)).toBe(avant);
  });
  // 30/12/2026 — après UNE séance, le calcul rejoué supposait 7 jours d'écart : la suite se lisait comme une reprise, et disait « on refait pareil » là où la fin de séance dit « une rep de plus ».
  test('⚠️ une seule séance avant : la suite promise est celle que la vraie séance d’après donne', () => {
    [1, 2, 3].forEach((ecart) => {
      const { lecture, groupes, o, k, f } = jouer([seance('a', jour(ecart), [[5, 9, 'reste_3_plus'], [10, 9, 'reste_2'], [10, 9, 'reste_1']])], { equipement: 'poulie', debutant: true, protegee: true });
      expect([k.ligne.charge, k.ligne.vise]).toEqual([10, 10]);
      const vraie = M.consigneDExercice([seance('b', AVANT, [[10, 10], [10, 10], [10, 10]])].concat(groupes), undefined, jour(-ecart), o).consigne.ligne;
      expect([lecture.faite.charge, lecture.faite.vise]).toEqual([vraie.charge, vraie.vise]);
      expect(lecture.faite.vise).toBe(11);
      expect(n(f.suite)).not.toMatch(/on refait pareil/);
    });
  });
  test('au poids du corps : aucune lecture, la feuille garde le paragraphe du calcul', () => {
    expect(M.lectureDuPourquoi([], undefined, AVANT, OPTIONS, null, null)).toBeNull();
  });
});

describe('2 — les mots', () => {
  test('une tenue de force : sa durée est la question, sa raison celle du calcul, sans courbe ni détail', () => {
    const f = P.feuille({ slug: 'x', consigne: null, pourquoi: { etat: 'Je vise 30 s.' }, exercice: { tenir: { titre: '30 s par série', pourquoi: 'Je vise 30 s.' } } });
    expect([n(f.question), n(f.raison), f.courbe, f.detail]).toEqual(['Pourquoi 30 s par série ?', 'Je vise 30 s.', null, null]);
    expect(R.rendreFeuillePourquoi(document.createElement('div'), { nom: 'Gainage', pourquoi: f }).textContent).toContain('Je vise 30 s.');
  });
  test('des reps à gagner : la question, où tu en es, à combien le poids suivant ; puis « si tu fais tes reps »', () => {
    const { f, lecture } = jouer(MONTE());
    expect(n(f.question)).toBe('Pourquoi 60 kg × 11 ?');
    expect(n(f.raison)).toBe('Tu es à 10 reps. À ' + lecture.seuil.reps + (lecture.seuil.partout ? ' partout' : '') + ', j’essaie ' + (lecture.seuil.approchee ? '≈ ' : '') + n(Mo.charge(lecture.seuil.vers)) + '.');
    expect(n(f.suite)).toBe('Si tu fais tes reps : 12 la prochaine fois.');
    expect(f.courbe.points.map((p) => [p.quoi, n(p.repsDites)])).toEqual([['passe', '× 9'], ['passe', '× 10'], ['passe', '× 10'], ['jour', '× 11'], ['ensuite', '× 12']]);
    expect(f.courbe.points[0].jour).toBe('27\u00a0nov.');
    // Plus de reps, plus haut (y plus petit) ; la charge ne se redit qu'au changement et aujourd'hui.
    expect(f.courbe.points[3].y).toBeLessThan(f.courbe.points[2].y);
    expect(f.courbe.points.map((p) => p.dire !== null)).toEqual([true, false, false, true, false]);
  });
  test('bien trop peu de reps la dernière fois : moins lourd aujourd’hui, et la personne peut garder sa charge', () => {
    const { f, k } = jouer([seance('a', jour(14), [[60, 9], [60, 9], [60, 9]]), seance('b', jour(7), [[60, 5], [60, 4], [60, 4]])],
      { seancesSousConsigne: ['a', 'b'], zonesRecues: { a: ['hypertrophie'], b: ['hypertrophie'] } });
    expect(k.ligne.charge).toBeLessThan(60);
    expect(n(f.question)).toMatch(/^Pourquoi (≈ )?[\d,]+ kg, moins lourd \?$/);
    expect(n(f.raison)).toMatch(/^La dernière fois, .* à 60 kg, et je vise 9 à 12 : un peu trop lourd\. Je baisse pour que tu y sois\.$/);
    expect(n(f.suite)).toMatch(/Tu préfères garder 60 kg aujourd’hui \? Écris-le dans ta série\.$/);
  });
  test('sans raison écrite (consigne silencieuse) : le paragraphe du calcul, ni courbe ni suite', () => {
    const f = P.feuille({ slug: 'x', consigne: { etat: 'silence', n: 3 }, lecture: null, plan: null, pourquoi: { etat: 'Rien avant aujourd’hui.' }, exercice: null, reglage: 'normal', debut: AVANT, fini: false, premierPari: null });
    expect([f.raison, f.courbe, f.suite, f.detail]).toEqual(['Rien avant aujourd’hui.', null, null, null]);
  });
  test('DISCRIMINANT — jamais une feuille sans raison : chaque silence que le moteur sait rendre, puis des histoires de toutes sortes', () => {
    const source = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    const silences = Array.from(new Set(Array.from(source.matchAll(/etat: 'silence', raison: '([a-z_]+)'/g), (x) => x[1]))).sort();
    const fondements = { premiere_fois: [{}, { dejaFait: { date: jour(4), quoi: 'faite' } }, { dejaFait: { date: jour(4), quoi: 'decharge' } }, { dejaFait: { date: jour(4), quoi: 'zero' } }, { zeroRep: { charge: 20, series: 3 } },
      { rouvert: { verdict: 'trop_legere', charge: 20, reps: 15 } }], zero_plancher: [{ date: jour(4), zeroRep: { charge: 20, series: 3 } }], pas_de_palier: [{ date: jour(4), charges: [20, 30, 40] }],
      elastique_retire: [{ elastique: 'Rouge' }], zero_au_corps: [{ zeroAuCorps: { date: jour(4) } }] };
    expect(silences).toEqual(Object.keys(fondements).sort());   // un silence de plus s'ajoute ici avec sa raison
    const vides = [];
    silences.forEach((raison) => fondements[raison].forEach((fondement) => {
      const consigne = { etat: 'silence', raison, fondement };
      const f = P.feuille({ slug: 'x', consigne, lecture: null, plan: null, pourquoi: M.pourquoiConsigne(consigne, 'normal', AVANT, { sansDonc: true }), exercice: null, reglage: 'normal', debut: AVANT, fini: false, premierPari: null });
      if (!f.raison || /undefined|null|NaN/.test(f.raison)) vides.push([raison, f.raison]);
    }));
    const etats = new Set();
    const passes = [[[20, 8]], [[20, 0]], [[60, 6]], [[60, 10]], [[60, 13]], [[62.5, 5]], [[62.5, 0]], [[60, 10], [70, 3]], [[20, 8], [30, 8], [40, 8]]];
    const cadres = [[[60, 11, 4], {}], [[18, 11, 4], { zonePlan: null, reglage: 'franc' }], [[80, 70, 40], {}], [[200, 190, 120], { zonePlan: 'lourd' }]];
    cadres.forEach(([jours, options]) => passes.forEach((x) => passes.forEach((y) => passes.forEach((z, i) => {
      if (options.zonePlan === undefined && jours[0] === 80 && i % 2) return;
      const trois = (l) => l.length > 1 ? l : [l[0], l[0], l[0]];
      const j = jouer([seance('a', jour(jours[0]), trois(x)), seance('b', jour(jours[1]), trois(y)), seance('c', jour(jours[2]), trois(z))], options);
      etats.add(j.k.etat);
      if (!j.f.raison || /undefined|null|NaN/.test(j.f.raison)) vides.push([j.k.etat, j.k.raison, j.f.raison]);
    }))));
    expect(vides).toEqual([]);
    expect(Array.from(etats)).toEqual(expect.arrayContaining(['attend', 'nouvelle_zone', 'progression', 'reprise_longue', 'silence', 'tenue_apres_zero', 'test_propose', 'zero_rep']));
  });
  test('rien de plus léger que la charge ratée : la feuille le dit, avec le jour', () => {
    const { k, f } = jouer([seance('a', jour(11), [[20, 8], [20, 8], [20, 8]]), seance('b', jour(4), [[20, 0], [20, 0], [20, 0]])]);
    expect(k.raison).toBe('zero_plancher');
    expect(n(f.raison)).toBe('Aucune rep à 20 kg lundi, et je n’ai pas plus léger à te proposer. Note ce que tu fais, je repars de là.');
  });
  test('l’exercice fini ne promet plus rien', () => {
    const { f } = jouer(MONTE(), {}, { fini: true });
    expect(f.suite).toBeNull();
    expect(f.courbe.points.some((p) => p.quoi === 'ensuite')).toBe(false);
  });
  test('la décharge : ce qui baisse vraiment, et la charge d’avant qui revient', () => {
    const consigne = { etat: 'progression', zone: 'hypertrophie', n: 2, palier: 60, ligne: { charge: 60, vise: 8, k: 2 }, haut: null, fondement: {}, allegee: { base: 3, series: 2, avant: { charge: 60, vise: 10 } } };
    const f = P.feuille({ slug: 'x', consigne, lecture: { derniere: jour(7), passe: [{ date: jour(7), charge: 60, reps: 10 }], jour: { charge: 60, vise: 8, k: 2, toutes: true, approchee: false }, faite: null, ratee: null, seuil: null },
      plan: null, pourquoi: {}, exercice: null, reglage: 'normal', debut: AVANT, fini: false, premierPari: null });
    expect(n(f.question)).toBe('Pourquoi moins de séries ?');
    expect(n(f.raison)).toBe('C’est ta décharge : moins de séries, moins de reps, la même charge. Elle ne compte pas dans ta progression.');
    expect(n(f.suite)).toBe('La semaine d’après, tu repars de tes 60 kg × 10.');
  });
  test('le réglage : chaque réglage dit SA règle ; aucun trou nulle part', () => {
    const reponses = ['prudent', 'normal', 'franc'].map((reglage) => {
      const { f } = jouer(MONTE(), { reglage });
      const tout = [f.question, f.raison, f.suite, f.courbe.dite].concat(f.notes.map((x) => x.texte), ...f.detail.questions.map((q) => [q.question, q.reponse])).join(' ');
      expect(tout).not.toMatch(/undefined|null|NaN|\.\./);
      return n(f.detail.questions.find((q) => q.cle === 'reglage').reponse);
    });
    expect(new Set(reponses).size).toBe(3);
    reponses.forEach((r) => expect(r).toMatch(/Ça se change dans Profil\.$/));
  });
  test('la chauffe : le muscle et la dose de la carte, dite comme un repère', () => {
    const { f } = jouer(MONTE(), {}, { exercice: { proposition: { dites: ['20 kg × 10', '45 kg × 5'], muscle: 'quadriceps' } } });
    const q = f.detail.questions.find((x) => x.cle === 'chauffe');
    expect(n(q.reponse)).toBe('C’est ton premier exercice de la séance sur ce muscle (quadriceps) : échauffe-toi avec 20 kg × 10 et 45 kg × 5. C’est un repère de coach, pas une règle prouvée.');
    expect(f.detail.titre).toBe('9 à 12 reps, chauffe, réglage');
  });
});

describe('la courbe tient dans sa place', () => {
  test('trois séances le même jour : « Auj. » s’écrit une fois', () => {
    const h = (n) => new Date(new Date(AVANT).getTime() - n * 3600000).toISOString();
    const f = jouer([seance('a', h(3), [[60, 9], [60, 9], [60, 9]]), seance('b', h(2), [[60, 10], [60, 10], [60, 10]])]).f;
    expect(f.courbe.points.map((p) => p.jour)).toEqual(['Auj.', '', '', 'Ensuite']);
  });
  test('rien ne sort de l’image, un jour de la semaine s’abrège à l’écran et se dit en entier au lecteur d’écran', () => {
    const { f } = jouer([seance('a', jour(6), [[60, 9], [60, 9], [60, 9]]), seance('b', jour(3), [[60, 10], [60, 10], [60, 10]])]);
    expect(f.courbe.points.slice(0, 2).map((p) => p.jour)).toEqual(['Sam.', 'Mar.']);
    expect(f.courbe.dite).toMatch(/^Samedi.*Mardi/);
    f.courbe.points.forEach((p) => { expect(p.y - (p.dire ? 46 : 28)).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThan(f.courbe.hauteur - 20); });
  });
});

describe('3 — l’écran', () => {
  const rendre = (vue) => R.rendreFeuillePourquoi(document.createElement('div'), Object.assign({ nom: 'Squat', pourquoi: jouer(MONTE()).f, surProfil: () => {} }, vue || {}));
  test('la question, la raison, la courbe, la suite ; le détail fermé, les études fermées dedans', () => {
    const c = rendre();
    expect([...c.children].map((x) => x.getAttribute('class'))).toEqual(['feuille-sous', 'pq-question', 'pq-raison', 'pq-courbe', 'pq-suite', 'pq-plis']);
    const d = c.querySelector('.pq-plis > details');
    expect(d.open).toBe(false);
    expect(d.querySelector('summary').textContent).toContain('9 à 12 reps, réglage');
    expect(c.querySelectorAll('.pq-point-jour')).toHaveLength(1);
    expect(c.querySelector('svg').getAttribute('aria-label')).toMatch(/aujourd’hui/);
  });
  test('« Profil » est un lien, la phrase reste entière autour ; on arrive sur une partie : elle est ouverte', () => {
    let alle = 0;
    const c = rendre({ surProfil: () => { alle++; }, section: 'reglage' });
    const lien = c.querySelector('.lien-profil');
    lien.click();
    expect([lien.tagName, lien.textContent, alle]).toEqual(['BUTTON', 'Profil', 1]);
    expect(lien.parentNode.textContent).toMatch(/Ça se change dans Profil\.$/);
    expect(c.querySelector('.pq-plis > details').open).toBe(true);
  });
  test('sans rien à dire : une feuille vide, jamais une erreur', () => {
    expect(rendre({ pourquoi: null }).childNodes).toHaveLength(0);
  });
});
