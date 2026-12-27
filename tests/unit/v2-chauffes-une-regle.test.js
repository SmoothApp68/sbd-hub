// 27/12/2026 — LES CHAUFFES : UNE RÈGLE, DEUX RÉGLAGES (oui d'Aurélien, 21 h 42 UTC). Les reps décident de la dernière chauffe, la charge du jour décide du nombre ; plus petite
// quand le muscle a déjà travaillé ; la case se remplit selon ce que pèse la chauffe.
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');
require('../../v2/js/semaine.js');
require('../../v2/js/generateur.js');
require('../../v2/js/bilan.js');
require('../../v2/js/profil.js');
require('../../v2/js/parcours.js');
require('../../v2/js/faits.js');

const nb = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const kilos = (e) => M.monteeDeChauffe(Object.assign({ equipement: 'barre' }, e)).marches.map((q) => q.charge).filter((c) => c !== null);
const der = (a) => a[a.length - 1];

describe('la dernière chauffe suit les reps, pour le coach comme pour une routine', () => {
  test.each([[3, 130], [5, 125], [6, 120], [8, 110], [10, 105]])('140 kg × %i : %i kg', (reps, attendu) => {
    expect(der(kilos({ reference: 140, reps }))).toBe(attendu);
    expect(der(kilos({ reference: 140, reps, origine: 'routine', n: 4 }))).toBe(attendu);
  });
  test('le saut entre la barre vide et la dernière : 60 × 5 passe par 35 ; à 8 reps, rien de plus', () => {
    expect(kilos({ reference: 60, reps: 5 })).toEqual([20, 35, 55]);
    expect(kilos({ reference: 60, reps: 8 })).toEqual([20, 50]);
  });
  test('machine lourde : trois chauffes au plus ; lest de plus de 40 kg à 5 reps et moins : une marche de plus', () => {
    expect(kilos({ equipement: 'machine', cran: 10, reference: 200, reps: 6 })).toEqual([100, 140, 170]);
    expect(M.monteeDeChauffe({ nature: 'lest', reference: 50, reps: 4 }).marches.map((q) => q.charge)).toEqual([0, 25, 40]);
    expect(M.monteeDeChauffe({ nature: 'lest', reference: 50, reps: 4, deja_sollicite: true }).marches.map((q) => q.charge)).toEqual([0, 25]);
  });
});

describe('« plus petite chauffe si même muscle »', () => {
  test('DISCRIMINANT — jamais plus lourde ni plus longue qu’à froid, à toute charge, toutes reps, tout matériel, routine comprise', () => {
    const fautes = [], egales = [];
    for (const equipement of ['barre', 'machine', 'haltere']) for (const sol of equipement === 'barre' ? [false, true] : [false]) {
      for (let reference = 20; reference <= 300; reference += 2.5) for (const reps of [1, 3, 5, 6, 8, 10, 15]) for (const n of [null, 1, 2, 3, 4]) {
        const e = { equipement, sol, reference, reps, cran: 5, origine: n === null ? 'coach' : 'routine', n };
        const froid = kilos(e), apres = kilos(Object.assign({ deja_sollicite: true, rangDuMuscle: 1 }, e));
        if (!apres.length || !froid.length) continue;
        const cas = [equipement, sol, reference, reps, n, froid.join(' '), apres.join(' ')].join('|');
        if (n === null && apres.length > froid.length || der(apres) > der(froid)) fautes.push(cas);
        else if (n === null && reference >= 100 && der(apres) === der(froid)) egales.push(cas);
      }
    }
    expect(fautes.slice(0, 8)).toEqual([]);
    expect(egales.slice(0, 8)).toEqual([]);
  });
  test('DISCRIMINANT — une seule chauffe des deux côtés : pas plus de reps non plus (82,5 × 8 à la barre, peu de temps : 55 × 3 à froid, 52,5 × 3 ensuite)', () => {
    const lignes = (e) => M.monteeDeChauffe(e).marches.filter((q) => q.charge !== null);
    const e = { equipement: 'barre', reference: 82.5, reps: 8, origine: 'routine', n: 4, peuDeTemps: true };
    expect(lignes(e).map((q) => [q.charge, q.reps])).toEqual([[55, 3]]);
    expect(lignes(Object.assign({ deja_sollicite: true }, e)).map((q) => [q.charge, q.reps])).toEqual([[52.5, 3]]);
    const fautes = [];
    for (const equipement of ['barre', 'machine', 'haltere']) for (let reference = 20; reference <= 300; reference += 2.5) for (const reps of [1, 3, 5, 6, 8, 10, 15])
      for (const [n, peuDeTemps] of [[null, true], [1, false], [1, true], [3, true]]) {
        const c = { equipement, reference, reps, cran: 5, origine: n === null ? 'coach' : 'routine', n, peuDeTemps };
        const froid = lignes(c), apres = lignes(Object.assign({ deja_sollicite: true, rangDuMuscle: 1, demande: true }, c));
        if (froid.length === 1 && apres.length === 1 && apres[0].reps > froid[0].reps) fautes.push([equipement, reference, reps, n, peuDeTemps, froid[0].charge, froid[0].reps, apres[0].charge, apres[0].reps].join('|'));
      }
    expect(fautes.slice(0, 8)).toEqual([]);
  });
  test('la barre lourde comprise : soulevé 165 × 3 après le squat, deux chauffes (à froid : quatre, jusqu’à 150)', () => {
    expect(kilos({ sol: true, reference: 165, reps: 3 })).toEqual([50, 90, 120, 150]);
    expect(kilos({ sol: true, reference: 165, reps: 3, deja_sollicite: true })).toEqual([100, 145]);
    expect(kilos({ reference: 82.5, reps: 8, deja_sollicite: true })).toEqual([52.5]);
  });
  const P = (x) => M.propositionDeChauffes(Object.assign({ equipement: 'poulie', cran: 5, reference: 100, reps: 9, premier: false, deja_sollicite: true, rangDuMuscle: 1 }, x));
  test('proposée au deuxième exercice, plus au troisième ; jamais à un débutant, avec peu de temps, ni sur une isolation', () => {
    expect(P({}).lignes).toEqual([[65, 5]]);
    expect(P({}).mode).toBe('proposer');
    expect(P({ rangDuMuscle: 2 }).mode).toBe('rien');
    expect(P({ debutant: true }).mode).toBe('rien');
    expect(P({ peuDeTemps: true }).mode).toBe('rien');
    expect(P({ isolation: true }).mode).toBe('rien');
  });
  test('un programme du coach ne s’allonge pas : à 9 reps et plus, rien au deuxième exercice', () => {
    expect(P({ duCoach: true }).mode).toBe('rien');
  });
});

describe('hors barre, après un autre exercice (tour de table du 27/12)', () => {
  const nombre = (reps, x) => kilos(Object.assign({ equipement: 'machine', cran: 5, reference: 200, reps }, x)).length;
  test('DISCRIMINANT — une dès 8 reps, deux à 6 et 7, trois en dessous ; au premier exercice et à la barre rien ne change', () => {
    expect([5, 6, 7, 8, 9].map((r) => nombre(r, { apresUnAutre: true }))).toEqual([3, 2, 2, 1, 1]);
    expect([5, 6, 7, 8, 9].map((r) => nombre(r))).toEqual([3, 3, 3, 3, 1]);
    expect(M.monteeDeChauffe({ equipement: 'poulie', cran: 7, reference: 79, reps: 8, apresUnAutre: true }).marches.map((q) => [q.charge, q.reps])).toEqual([[58, 5]]);
    expect(kilos({ reference: 140, reps: 4, apresUnAutre: true })).toEqual(kilos({ reference: 140, reps: 4 }));
  });
});

describe('une charge que la salle ne peut pas monter', () => {
  test('DISCRIMINANT — barre de 15 kg, plus petit disque de 5 : tout se compte depuis la barre (avant : 20 demandé pour 35)', () => {
    const salle = { disques_absents: [2.5, 1.25, 1, 0.5, 0.25], barre_kg: 15, disques: null };
    M.brancherDisquesDeLaSalle(() => salle); M.brancherBarreDeLaSalle(() => 15);
    try {
      const presents = M.disquesPresentsDe(salle);
      for (let reference = 25; reference <= 205; reference += 10) for (const reps of [3, 8, 10]) for (const deja_sollicite of [false, true]) {
        kilos({ reference, reps, deja_sollicite, rangDuMuscle: 1 }).forEach((c) => expect([reference, reps, c, M.decomposerCharge(c, 15, presents).ok]).toEqual([reference, reps, c, true]));
      }
    } finally { M.brancherDisquesDeLaSalle(null); M.brancherBarreDeLaSalle(null); }
  });
});

describe('dans la séance', () => {
  const COUCHE = { nom: 'Développé couché', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['pectoraux'], muscles_secondaires: ['triceps', 'deltoide_anterieur'], muscles_stabilisateurs: [] };
  let n = 0; const id = () => 'r' + (++n);
  const seance = (reps) => { let s = S.creer({ id: 'S1', userId: 'u', idSerie: id }); s = S.ajouterExercice(s, 'developpe_couche_barre', id, { series: 3 }); return S.insererChauffes(s, 0, reps.map((r) => [null, r]), id); };
  const plan = (s, charge, vise, extra) => {
    const consigne = { etat: 'progression', zone: 'force', palier: charge, niveau: vise, n: 3, ligne: { charge, vise }, haut: null, fondement: {} };
    const e = Object.assign({ seance: { id: 'S1', debut: '2026-10-20T10:00:00+00:00', edition: false, exercices: s.exercices, gestes: s.gestes || [] },
      consignes: { developpe_couche_barre: { consigne, libelles: M.libellesConsigne(consigne), pas: null } }, catalogue: { developpe_couche_barre: COUCHE }, reglage: null, paris: [], suites: {} }, extra || {});
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    return p.exercices[0];
  };
  const chauffes = (x) => x.lignes.filter((l) => l.type === 'echauffement');
  const faire = (s, k, kg, reps) => S.valider(S.modifierSerie(s, 0, k, { charge_kg: kg, reps }), 0, k, new Date('2026-10-20T10:05:00Z'));

  test('DISCRIMINANT — valider les chauffes l’une après l’autre ne change pas la dernière annoncée', () => {
    let s = seance([10, 5, 3, 1]);
    const prevu = chauffes(plan(s, 137.5, 3)).map((l) => l.chauffe.charge);
    expect(der(prevu)).toBe(125);
    [0, 1, 2].forEach((k) => { s = faire(s, k, prevu[k], 3); expect(der(chauffes(plan(s, 137.5, 3))).chauffe.charge).toBe(125); });
  });
  test('DISCRIMINANT — une chauffe que le coach laisse vide ne retient pas la recherche de charge', () => {
    const rouvert = { verdict: 'trop_legere', charge: 25, reps: 13, zone: 'hypertrophie', vise: 8 };
    const consigne = { etat: 'silence', raison: 'premiere_fois', fondement: { rouvert } };
    const lire = (s) => plan(s, null, null, { consignes: { developpe_couche_barre: { consigne, libelles: M.libellesConsigne(consigne), pas: null } } });
    let s = seance([10, 5, 3]);
    s = S.modifierSerie(s, 0, 3, { reps_visees: 8 });
    const vide = () => chauffes(lire(s)).filter((l) => l.chauffe && l.chauffe.trop_leger && !l.validee).length;
    expect(vide()).toBeGreaterThan(0);
    let k = 0;
    while (k < 3 && chauffes(lire(s))[k].chauffe.charge !== null) { s = faire(s, k, chauffes(lire(s))[k].chauffe.charge, 3); k++; }
    const x = lire(s);
    expect(x.calage.iSerie).toBe(3);
    expect(x.calage.suivante.charge).toBeGreaterThan(25);
  });
  test('la case se remplit selon ce que pèse la chauffe ; la 1re série est pleine ; une ligne faite ne porte plus rien', () => {
    let s = seance([10, 5, 3, 1]);
    const x = plan(s, 100, 5);
    expect(x.lignes.map((l) => T.partDeLaChauffe(x, l.iSerie))).toEqual(chauffes(x).map((l) => l.chauffe.charge).concat([100, null, null]));
    expect(T.partDeLaChauffe(x, 1, 60)).toBe(60);          // la charge tapée par la personne
    expect(T.partDeLaChauffe(x, 1, 130)).toBe(100);
    s = faire(s, 0, 20, 10);
    expect(T.partDeLaChauffe(plan(s, 100, 5), 0)).toBeNull();
  });
  test('« Chauffe adaptée à 140 kg. » seulement quand la charge tapée change la montée de la routine', () => {
    const s = seance([10, 5, 3, 1]);
    expect(plan(s, 137.5, 3).chauffesAdaptees).toBeNull();
    const x = plan(S.modifierSerie(s, 0, 4, { charge_kg: 140 }), 137.5, 3);
    expect(nb(x.chauffesAdaptees.texte)).toBe('Chauffe adaptée à 140 kg.');
    expect(der(chauffes(x)).chauffe.charge).toBe(130);
    expect(plan(S.modifierSerie(s, 0, 4, { charge_kg: 137.5 }), 137.5, 3).chauffesAdaptees).toBeNull();
  });
  test('DISCRIMINANT — une chauffe laissée vide (trop légère, peu de temps) n’est jamais préremplie avec la charge d’une autre ligne', () => {
    const court = plan(seance([10, 5, 3, 1]), 122.5, 3, { raccourci: { minutes: 30 } });
    const vides = chauffes(court).filter((l) => l.chauffe.peu_de_temps);
    expect(vides.length).toBe(2);
    vides.forEach((l) => expect(l.prerempli.charge_kg).toBeNull());
    const leger = plan(seance([10, 3, 1]), 27.5, 5);
    chauffes(leger).filter((l) => l.chauffe.charge === null).forEach((l) => expect(l.prerempli.charge_kg).toBeNull());
  });
});
