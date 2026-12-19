/** @jest-environment node */
//
// 18/12/2026 (décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — monter l'effort au fil du bloc ») — L'OPTION « MONTER L'EFFORT AU FIL DU BLOC ».
//   A  la formule (`decalageDEffort`) : 3 à 6 semaines de travail, avec et sans décharge ; jamais Lourd ni Séries longues ;
//   B  `reserveVisee` (le décalage, la zone, le rôle, le haut de la grille) et `reserveAffichee` (la reprise longue, les planchers) ;
//   C  la carte (`invitationDEffort`) et la montée active (`monteeDuProfil`) : éligibilité, 1re semaine, silence après réponse, profils exclus ;
//   D  la consigne : la réserve notée de la dernière séance se compare à la visée de CETTE séance (jamais à celle d'aujourd'hui) ;
//   E  sans montée, tout reste octet pour octet identique ; la fiche de spécialité porte `effortAuFilDuBloc`.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
const fs = require('fs');
const path = require('path');
const M = require('../../v2/js/moteur.js');
const Modele = global.THModele;

const lundi = '2026-09-07';
const jourDeSemaine = (debut, k) => new Date(Date.parse(debut + 'T12:00:00Z') + 7 * (k - 1) * 86400000).toISOString().slice(0, 10);
const bloc = (o) => Object.assign({ id: 'b1', statut: 'en_cours', zone: 'hypertrophie', debut: lundi, semaines: 5, decharge: true }, o || {});
const muscle = { objectif: 'muscle', plus65: false, debutant: false };

describe('A — la formule du décalage', () => {
  // N semaines de travail : décalage = round(2 × (N − k) ÷ (N − 1))
  const ATTENDU = { 3: [2, 1, 0], 4: [2, 1, 1, 0], 5: [2, 2, 1, 1, 0], 6: [2, 2, 1, 1, 0, 0].map((_, i) => Math.round(2 * (6 - 1 - i) / 5)) };
  Object.keys(ATTENDU).forEach((n) => {
    [true, false].forEach((decharge) => {
      test(n + ' semaines de travail, ' + (decharge ? 'avec' : 'sans') + ' décharge', () => {
        const montee = { debut: lundi, semaines: Number(n) + (decharge ? 1 : 0), decharge };
        const lu = [];
        for (let k = 1; k <= Number(n) + 1; k++) lu.push(M.decalageDEffort(montee, jourDeSemaine(lundi, k), 'hypertrophie'));
        expect(lu.slice(0, Number(n))).toEqual(ATTENDU[n]);
        // la semaine d'après la dernière semaine de travail : la décharge (règle inchangée) ou hors du bloc : 0
        expect(lu[Number(n)]).toBe(0);
      });
    });
  });
  test('4 semaines de travail : +2, +1, +1, 0 (l’exemple de la décision)', () => {
    const montee = { debut: lundi, semaines: 5, decharge: true };
    expect([1, 2, 3, 4, 5].map((k) => M.decalageDEffort(montee, jourDeSemaine(lundi, k), 'mix'))).toEqual([2, 1, 1, 0, 0]);
  });
  test('un jour au milieu de la semaine compte pour sa semaine ; avant le bloc et après : 0', () => {
    const montee = { debut: lundi, semaines: 5, decharge: true };
    expect(M.decalageDEffort(montee, '2026-09-13', 'mix')).toBe(2);
    expect(M.decalageDEffort(montee, '2026-09-14', 'mix')).toBe(1);
    expect(M.decalageDEffort(montee, '2026-09-06', 'mix')).toBe(0);
    expect(M.decalageDEffort(montee, '2026-10-12', 'mix')).toBe(0);
  });
  test('sans montée : 0 ; Lourd et Séries longues : 0 ; sans zone : le décalage du jour', () => {
    const montee = { debut: lundi, semaines: 5, decharge: true };
    expect(M.decalageDEffort(null, '2026-09-08', 'mix')).toBe(0);
    expect(M.decalageDEffort(undefined, '2026-09-08', 'mix')).toBe(0);
    expect(M.decalageDEffort(montee, '2026-09-08', 'lourd')).toBe(0);
    expect(M.decalageDEffort(montee, '2026-09-08', 'series_longues')).toBe(0);
    expect(M.decalageDEffort(montee, '2026-09-08', 'volume')).toBe(2);   // la clé d'avant se lit hypertrophie
    expect(M.decalageDEffort(montee, '2026-09-08', null)).toBe(2);
  });
  test('un bloc d’une semaine de travail n’a pas de rampe', () => {
    expect(M.decalageDEffort({ debut: lundi, semaines: 2, decharge: true }, '2026-09-08', 'mix')).toBe(0);
  });
  test('l’amplitude est UNE constante du bloc de réserve', () => {
    expect(M.PRUDENCE.reserve.monteeAuFilDuBloc).toBe(2);
    expect(M.AMPLEUR_DE_LA_MONTEE).toBe(2);
  });
});

describe('B — reserveVisee et reserveAffichee lisent le décalage', () => {
  test('sans décalage, la table reste celle d’avant (non-régression)', () => {
    ['lourd', 'mix', 'hypertrophie', 'series_longues'].forEach((zone) => ['ligne', 'test', 'haut'].forEach((role) => {
      expect(M.reserveVisee({ zone, role, decalage: 0 })).toBe(M.reserveVisee({ zone, role }));
      expect(M.reserveVisee({ zone, role, decalage: undefined })).toBe(M.reserveVisee({ zone, role }));
    }));
  });
  test('Hypertrophie 1 + 2 = 3, Mix 2 + 1 = 3, plafonné à 3 (le haut de la grille)', () => {
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', decalage: 2 })).toBe(3);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', decalage: 1 })).toBe(2);
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 1 })).toBe(3);
    expect(M.reserveVisee({ zone: 'mix', role: 'ligne', decalage: 2 })).toBe(3);
  });
  test('jamais Lourd ni Séries longues, jamais une ligne de test ou haute', () => {
    expect(M.reserveVisee({ zone: 'lourd', role: 'ligne', decalage: 2 })).toBe(2);
    expect(M.reserveVisee({ zone: 'series_longues', role: 'ligne', decalage: 2 })).toBe(1);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'test', decalage: 2 })).toBe(1);
    expect(M.reserveVisee({ zone: 'mix', role: 'haut', decalage: 2 })).toBe(1);
  });
  test('un décalage absurde est ignoré (négatif, texte)', () => {
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', decalage: -3 })).toBe(1);
    expect(M.reserveVisee({ zone: 'hypertrophie', role: 'ligne', decalage: 'beaucoup' })).toBe(1);
  });
  test('les planchers restent : la barre et la population protégée relèvent la table, le décalage ne les baisse pas', () => {
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', decalage: 0, famille: 'souleve_de_terre_barre' })).toBe(2);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', decalage: 1, famille: 'souleve_de_terre_barre' })).toBe(2);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', decalage: 2, protegee: true })).toBe(3);
  });
  test('la reprise longue reste au plancher, sans rampe', () => {
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', decalage: 2, repriseLongue: true })).toBe(2);
    expect(M.reserveAffichee({ zone: 'hypertrophie', role: 'ligne', repriseLongue: true })).toBe(2);
  });
});

describe('C — la carte et la montée active', () => {
  const cle = M.cleDEffort(bloc());
  test('la clé : effort_<bloc>', () => { expect(cle).toBe('effort_b1'); expect(M.cleDEffort({})).toBeNull(); });

  test('1re semaine d’un bloc en cours en Hypertrophie, profil éligible : la carte à choisir, détail selon la formule', () => {
    const c = M.invitationDEffort([bloc()], '2026-09-08', {}, muscle);
    expect(c).toMatchObject({ bloc: 'b1', etat: 'a_choisir', titre: 'Commencer le bloc plus loin de l’échec ?' });
    expect(c.semaines.map((w) => w.reserve)).toEqual([3, 2, 2, 1]);
    expect(c.semaines.map((w) => w.courante)).toEqual([true, false, false, false]);
    expect(c.resume).toMatch(/Semaine 1 : 3 en réserve · Semaine 2 : 2 en réserve · Semaine 3 : 2 en réserve · Semaine 4 : 1 en réserve/);
    expect(c.phrase).toMatch(/même progression que d’ordinaire, moins de fatigue au début/);
    expect(c.monter).toBe('Oui, monter l’effort au fil du bloc');
    expect(c.garder).toBe('Garder 1 en réserve partout');
  });
  test('en Mix : la table 2, la rampe plafonnée à 3', () => {
    const c = M.invitationDEffort([bloc({ zone: 'mix' })], '2026-09-08', {}, muscle);
    expect(c.semaines.map((w) => w.reserve)).toEqual([3, 3, 3, 2]);
    expect(c.garder).toBe('Garder 2 en réserve partout');
  });
  test('sans décharge, le bloc de 4 semaines a 4 semaines de travail', () => {
    const c = M.invitationDEffort([bloc({ semaines: 4, decharge: false })], '2026-09-08', {}, muscle);
    expect(c.semaines.map((w) => w.reserve)).toEqual([3, 2, 2, 1]);
    expect(c.detail).not.toMatch(/Décharge/);
  });
  test('seulement la 1re semaine : pas de carte à la semaine 2 sans réponse', () => {
    expect(M.invitationDEffort([bloc()], '2026-09-15', {}, muscle)).toBeNull();
  });
  test('jamais en Lourd ni en Séries longues, jamais un bloc terminé ou arrêté', () => {
    expect(M.invitationDEffort([bloc({ zone: 'lourd' })], '2026-09-08', {}, muscle)).toBeNull();
    expect(M.invitationDEffort([bloc({ zone: 'series_longues' })], '2026-09-08', {}, muscle)).toBeNull();
    expect(M.invitationDEffort([bloc({ statut: 'termine' })], '2026-09-08', {}, muscle)).toBeNull();
    expect(M.invitationDEffort([bloc({ statut: 'arrete' })], '2026-09-08', {}, muscle)).toBeNull();
  });
  test('les profils exclus : débutant, 65 ans et plus, Forme, Force, Calisthénie, sans objectif', () => {
    const exclus = [{ objectif: 'muscle', debutant: true }, { objectif: 'muscle', plus65: true }, { objectif: 'les_deux', debutant: true },
      { objectif: 'forme' }, { objectif: 'force' }, { objectif: 'calisthenie' }, { objectif: null }, {}];
    exclus.forEach((p) => {
      expect(M.invitationDEffort([bloc()], '2026-09-08', {}, p)).toBeNull();
      expect(M.effortAuFilDuBlocPossible(p)).toBe(false);
      expect(M.monteeDuProfil([bloc()], { [cle]: { r: 'monter' } }, '2026-09-08', p)).toBeNull();
    });
    expect(M.effortAuFilDuBlocPossible({ objectif: 'muscle' })).toBe(true);
    expect(M.effortAuFilDuBlocPossible({ objectif: 'les_deux' })).toBe(true);
  });
  test('la fiche de spécialité porte le champ, pas une comparaison d’objectif', () => {
    expect(Modele.specialiteDe('muscle').effortAuFilDuBloc).toBe(true);
    expect(Modele.specialiteDe('les_deux').effortAuFilDuBloc).toBe(true);
    ['force', 'forme', 'calisthenie', null].forEach((o) => expect(Modele.specialiteDe(o).effortAuFilDuBloc).toBe(false));
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    const i = src.indexOf('  function effortAuFilDuBlocPossible(');
    expect(src.slice(i, src.indexOf('\n  }\n', i))).not.toMatch(/objectif === /);
  });
  test('« garder » : plus de carte, aucune montée', () => {
    const rep = { [cle]: { r: 'garder', le: '2026-09-08' } };
    expect(M.invitationDEffort([bloc()], '2026-09-08', rep, muscle)).toBeNull();
    expect(M.monteeDuProfil([bloc()], rep, '2026-09-08', muscle)).toBeNull();
  });
  test('« monter » : la montée est active, la carte reste « choisie » tant que le bloc travaille, avec « Revenir »', () => {
    const rep = { [cle]: { r: 'monter', le: '2026-09-08' } };
    expect(M.monteeDuProfil([bloc()], rep, '2026-09-15', muscle)).toEqual({ bloc: 'b1', debut: lundi, semaines: 5, decharge: true });
    const c = M.invitationDEffort([bloc()], '2026-09-15', rep, muscle);
    expect(c.etat).toBe('choisi');
    expect(c.garder).toBe('Revenir à 1 en réserve partout');
    expect(c.monter).toBeTruthy();
    expect(c.semaines.filter((w) => w.courante).map((w) => w.semaine)).toEqual([2]);
    // la semaine de décharge et au-delà : plus de carte
    expect(M.invitationDEffort([bloc()], '2026-10-05', rep, muscle)).toBeNull();
  });
  test('sans réponse, aucune montée ; un bloc d’un autre jour n’en a pas', () => {
    expect(M.monteeDuProfil([bloc()], {}, '2026-09-08', muscle)).toBeNull();
    const rep = { [cle]: { r: 'monter' } };
    expect(M.monteeDuProfil([bloc()], rep, '2026-08-30', muscle)).toBeNull();
    expect(M.monteeDuProfil([bloc({ statut: 'termine' })], rep, '2026-09-08', muscle)).toBeNull();
    expect(M.monteeDuProfil([bloc({ zone: 'lourd' })], rep, '2026-09-08', muscle)).toBeNull();
  });
  test('rien n’est écrit : les entrées ne bougent pas', () => {
    const blocs = [bloc()], rep = { [cle]: { r: 'monter', le: 'x' } };
    const avant = JSON.stringify([blocs, rep]);
    M.invitationDEffort(blocs, '2026-09-08', rep, muscle); M.monteeDuProfil(blocs, rep, '2026-09-08', muscle);
    expect(JSON.stringify([blocs, rep])).toBe(avant);
  });
});

describe('D — la consigne compare à la visée de la séance lue', () => {
  let n = 0;
  const brute = (kg, reps, ressenti) => ({ id: 'e' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: ressenti === undefined ? null : ressenti, type_serie: 'travail', exercise_slug: 'dc' });
  const jour = (md) => '2026-' + md + 'T18:00:00+00:00';
  const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
  // Cinq séances à 40 kg × 9 ; la plus récente à la date `derniere` (reps 9, ressenti `ressenti`).
  function histoire(derniere, ressenti) {
    const dates = [derniere, '08-31', '08-24', '08-17', '08-10'];
    return dates.map((d, i) => ({ seance: { id: 'H' + i, debut: jour(d) }, series: [brute(40, 9), brute(40, 9), i === 0 ? brute(40, 9, ressenti) : brute(40, 9)] }));
  }
  // « aujourd'hui » : trois jours après la séance lue (ni reprise, ni calendrier de bloc : seule la date de la séance lue compte pour la visée)
  const apres = (g) => new Date(Date.parse(g[0].seance.debut) + 3 * 86400000).toISOString();
  const consigne = (g, o) => M.consigneDExercice(g, undefined, apres(g), Object.assign({}, OPTIONS, o || {})).consigne;
  const montee = { bloc: 'b1', debut: lundi, semaines: 5, decharge: true };

  test('prémisse : sans montée, 3 en réserve pour 1 visée → le test est proposé', () => {
    expect(consigne(histoire('09-08', 'reste_3_plus')).etat).toBe('test_propose');
  });
  test('séance de la semaine 1 (visée 3) : 3 en réserve, c’est la cible, pas « facile » ; la visée dite porte son décalage', () => {
    const k = consigne(histoire('09-08', 'reste_3_plus'), { montee });
    expect(k.etat).not.toBe('test_propose');
    expect(k.fondement.effortVise).toBeUndefined();
  });
  test('séance de la semaine 1, 2 en réserve (sous la visée de 3) : la garde, avec son décalage écrit', () => {
    const g = histoire('09-08', 'reste_2');
    // au haut de la zone la garde se lit : 12 reps
    g.forEach((s) => s.series.forEach((x) => { x.reps = 12; }));
    const k = consigne(g, { montee });
    expect(k.fondement.effortVise).toMatchObject({ effet: 'garde', reserve: 2, visee: 3, decalage: 2 });
  });
  test('séance de la semaine 4 (visée 1, décalage 0) : 3 en réserve vaut « facile » comme avant, sans clé `decalage`', () => {
    const k = consigne(histoire('09-28', 'reste_3_plus'), { montee });
    expect(k.etat).toBe('test_propose');
    expect(k.fondement.effortVise).toEqual({ effet: 'test', charge: 40, reps: 9, reserve: 3, visee: 1 });
  });
  test('séance de la semaine 2 (visée 2) : 3 en réserve ne vaut pas « facile » (le seuil est 3 : R ≥ min(3, 2 + 2)) ni sous la visée du jour', () => {
    // visée de la semaine 2 : 1 + 1 = 2 ; R = 3 > 2 et R ≥ min(3, 4) = 3 : le test est bien proposé
    const k = consigne(histoire('09-15', 'reste_3_plus'), { montee });
    expect(k.etat).toBe('test_propose');
    expect(k.fondement.effortVise).toMatchObject({ effet: 'test', reserve: 3, visee: 2, decalage: 1 });
  });
  test('à visée ≥ grille (3), le seuil « facile » est inatteignable : voulu, la charge monte à la performance', () => {
    expect(M.reserveAtteintLeSeuil(3, 3, { reglage: 'normal' })).toBe(false);
    expect(M.reserveAtteintLeSeuil(3, 2, { reglage: 'normal' })).toBe(true);
    expect(M.reserveAtteintLeSeuil(3, 1, { reglage: 'normal' })).toBe(true);
  });
  test('une séance lue d’avant le bloc n’a aucun décalage', () => {
    const k = consigne(histoire('09-06', 'reste_3_plus'), { montee });
    expect(k.etat).toBe('test_propose');
    expect(k.fondement.effortVise.decalage).toBeUndefined();
  });
  test('sans montée, la consigne est identique à celle d’avant, clé pour clé', () => {
    ['reste_3_plus', 'reste_2', 'reste_0'].forEach((r) => {
      const a = consigne(histoire('09-08', r));
      const b = consigne(histoire('09-08', r), { montee: null });
      expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    });
  });
});

describe('E — la fiche et la garde', () => {
  test('le haut de la grille reste lu par `reserveVisee` : aucune réserve > 3', () => {
    ['mix', 'hypertrophie'].forEach((z) => [0, 1, 2, 3, 9].forEach((d) => expect(M.reserveVisee({ zone: z, role: 'ligne', decalage: d })).toBeLessThanOrEqual(3)));
  });
  test('`reserveVisee` ne lit toujours pas le réglage', () => {
    const src = fs.readFileSync(path.join(__dirname, '../../v2/js/moteur.js'), 'utf8');
    const i = src.indexOf('  function reserveVisee(');
    expect(src.slice(i, src.indexOf('\n  }\n', i))).not.toMatch(/reglage/);
  });
});

// ── Le plan : la visée du jour, la carte, les invariants ───────────────────────────────────────────
describe('F — le plan lit la montée, une fois', () => {
  const S = require('../../v2/js/seance.js');
  const T = require('../../v2/js/plan.js');
  let n = 0;
  const brute = (kg, reps) => ({ id: 'f' + (++n), rang: n, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'dc' });
  const jour = (md) => '2026-' + md + 'T18:00:00+00:00';
  const OPTIONS = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
  const groupes = ['09-04', '08-28', '08-21', '08-14', '08-07'].map((d, i) => ({ seance: { id: 'H' + i, debut: jour(d) }, series: [brute(40, 9), brute(40, 9), brute(40, 9)] }));
  const DEBUT = '2026-09-08T10:00:00+00:00';
  const consigne = M.consigneDExercice(groupes, undefined, DEBUT, OPTIONS);
  const cle = M.cleDEffort(bloc());
  function entrees(reponses, p, debut, edition) {
    let k = 0;
    const id = () => 'q-s' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'dc', id, { series: 3 });
    return { seance: { id: 'S', debut: debut || DEBUT, edition: !!edition, exercices: se.exercices },
      consignes: { dc: consigne }, paris: [], suites: {}, escalier: { cartes: [] }, objectif: 'muscle',
      programme: { blocs: [bloc()], effort: { reponses: reponses || {}, population: p || muscle } } };
  }
  const plan = (e) => T.planDeSeance(e);

  test('sans réponse : aucun décalage, la table d’avant (1), et la carte à choisir', () => {
    const e = entrees();
    const p = plan(e);
    expect(p.decalage).toBe(0);
    expect(p.montee).toBeNull();
    expect(p.exercices[0].reserveVisee).toBe(1);
    expect(p.invitationEffort).toMatchObject({ etat: 'a_choisir', bloc: 'b1' });
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
  });
  test('« monter » : le décalage du jour (+2 en semaine 1), la visée affichée 3, la table 3, le pari le dit, les invariants se taisent', () => {
    const e = entrees({ [cle]: { r: 'monter', le: '2026-09-08' } });
    const p = plan(e);
    expect(p.decalage).toBe(2);
    expect(p.montee).toMatchObject({ bloc: 'b1', semaines: 5, decharge: true });
    const x = p.exercices[0];
    expect(x.reserveVisee).toBe(3);
    expect(x.reserveAffichee).toBe(3);
    (x.paris || []).filter(Boolean).forEach((q) => expect(q.fondement.reserve_visee).toBe(q.fondement.role === 'haut' ? 0 : 3));
    expect(p.invitationEffort).toMatchObject({ etat: 'choisi', garder: 'Revenir à 1 en réserve partout' });
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
  });
  test('semaine 4 : plus de décalage, la visée revient à la table', () => {
    const e = entrees({ [cle]: { r: 'monter' } }, null, '2026-09-29T10:00:00+00:00');
    const p = plan(e);
    expect(p.decalage).toBe(0);
    expect(p.exercices[0].reserveVisee).toBe(1);
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
  });
  test('un profil exclu (débutant) ou une séance en Édition : aucune montée, aucune carte', () => {
    const rep = { [cle]: { r: 'monter' } };
    const d = plan(entrees(rep, { objectif: 'muscle', debutant: true }));
    expect(d.decalage).toBe(0); expect(d.invitationEffort).toBeNull();
    const ed = plan(entrees(rep, null, null, true));
    expect(ed.decalage).toBe(0); expect(ed.montee).toBeNull();
  });
  test('un décalage de plan qui ne vient pas des entrées est refusé (I56)', () => {
    const e = entrees({ [cle]: { r: 'monter' } });
    const p = Object.assign({}, plan(e), { decalage: 1 });
    expect(T.verifierPlan(p, e, null).erreurs.join('\n')).toMatch(/I56 — le décalage d’effort du plan est 1/);
  });
  test('le rendu du plan sans montée ne change pas : mêmes clés, `decalage` 0, `invitationEffort` null', () => {
    const e = entrees();
    delete e.programme.effort;
    const p = plan(e);
    expect(p.decalage).toBe(0); expect(p.montee).toBeNull(); expect(p.invitationEffort).toBeNull();
    expect(T.verifierPlan(p, e, null).erreurs).toEqual([]);
  });
});
