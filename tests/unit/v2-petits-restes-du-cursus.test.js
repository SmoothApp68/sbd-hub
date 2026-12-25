/**
 * 23/12/2026 — les petits restes du cursus (réponses d'Aurélien du 16/12) : MOTEUR, BILANS et JEU, « Delta du 23/12/2026 ».
 */
require('../../v2/js/routeur.js');
const Modele = require('../../v2/js/modele.js');
const Semaine = require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
require('../../v2/js/profil.js');
require('../../v2/js/bilan.js');
require('../../v2/js/seance.js');
require('../../v2/js/poids.js');
require('../../v2/js/parcours.js');
const Bilans = require('../../v2/js/bilans.js');
const Generateur = require('../../v2/js/generateur.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;

describe('Q35 — 65 ans et plus, une longue séance', () => {
  const dit = (plus65, dureeMin) => Generateur.phraseDesLonguesSeances65({ plus65, dureeMin });
  test('à partir de 75 min, un conseil ; en dessous, sans durée ou sans l’âge connu, rien', () => {
    expect(dit(true, 75)).toMatch(/^Moins de séries suffisent souvent/);
    expect(dit(true, 90)).toBe(dit(true, 75));
    [[true, 60], [true, null], [false, 90], [null, 90]].forEach((c) => expect(dit(c[0], c[1])).toBeNull());
  });
});

describe('Q28 — « Changer un accessoire » suit l’ordre de « Remplacer »', () => {
  const fiche = (nom, equipement, muscle) => ({ nom, equipement, mouvement: 'elevation', pattern: 'isolation_epaules', mesure: 'charge_reps',
    muscles_primaires: [muscle], muscles_secondaires: [], muscles_stabilisateurs: [] });
  const cat = { ref: fiche('Élévation (Poulie)', 'poulie', 'deltoide_lateral'), a: fiche('Élévation (Haltère)', 'haltere', 'deltoide_lateral'),
    b: fiche('Élévation (Machine)', 'machine', 'deltoide_lateral') };
  const vers = (faits) => Generateur.variationsDuBloc({ bloc: { id: 'b1', debut: '2026-11-02', semaines: 4, exercices: [] }, jour: '2026-11-04',
    catalogue: cat, profil: { materiel: 'salle_complete', anciennete: '3_a_5_ans' }, routines: [{ id: 'r', exercices: [{ exercise_slug: 'ref' }] }],
    faits: Object.assign({ ref: { semaines: 9, derniereHausse: null } }, faits), reponses: {}, carnet: false }).map((v) => v.vers);
  test('le plus récemment fait d’abord, quel que soit le nom', () => {
    expect(vers({ a: { faitDans12Mois: true, derniere: '2026-03-01' }, b: { faitDans12Mois: true, derniere: '2026-08-01' } })).toEqual(['b']);
    expect(vers({ a: { faitDans12Mois: true, derniere: '2026-08-01' }, b: { faitDans12Mois: true, derniere: '2026-03-01' } })).toEqual(['a']);
    expect(vers({ b: { faitDans12Mois: true, derniere: '2026-03-01' } })).toEqual(['b']);
  });
});

describe('Q56 — les minutes de cardio', () => {
  const VELO = { slug: 'velo', nom: 'Vélo', nature: 'cardio', mesure: 'duree', muscles_primaires: [], muscles_secondaires: [] };
  const SQUAT = { slug: 'squat_barre', nom: 'Squat (Barre)', equipement: 'barre', mesure: 'charge_reps', muscles_primaires: ['quadriceps'], muscles_secondaires: [] };
  test('UNE définition : une série de travail d’un exercice de cardio qui porte une durée', () => {
    const s = (o) => Object.assign({ type_serie: 'travail', duree_s: 600 }, o);
    expect(Semaine.secondesDeCardio(s(), VELO)).toBe(600);
    expect(Semaine.secondesDeCardio(s({ type_serie: 'echauffement' }), VELO)).toBe(0);
    expect(Semaine.secondesDeCardio(s({ duree_s: null }), VELO)).toBe(0);
    expect(Semaine.secondesDeCardio(s(), SQUAT)).toBe(0);
    expect(Semaine.secondesDeCardio(s(), undefined)).toBe(0);
  });
  const bilan = (cardio) => Bilans.bilanDeLaPeriode({ periode: Bilans.periodeDeLAnnee(2026), aujourdhui: '2026-12-31', exercices: [SQUAT, VELO], pesees: [], paris: [],
    seances: ['2025-11-03', '2026-03-02', '2026-04-06'].map((jour, i) => ({ id: 's' + i, jour, titre: null, series: [
      { id: 'a' + i, session_id: 's' + i, exercise_slug: 'squat_barre', charge_kg: 100, reps: 5, type_serie: 'travail', rang: 1 }]
      .concat(cardio ? [{ id: 'c' + i, session_id: 's' + i, exercise_slug: 'velo', duree_s: 1230, type_serie: 'travail', rang: 2 }] : []) })) });
  test('le bilan : les minutes de SA période, `null` sans cardio', () => {
    expect(bilan(true).cardio).toBe(41);   // 2 × 20 min 30 en 2026 ; la séance de 2025 ne compte pas
    expect(bilan(false).cardio).toBeNull();
    expect([bilan(true).cardioDeTete, bilan(false).cardioDeTete]).toMatchObject([{ slug: 'velo', nom: 'Vélo', seul: true }, null]);   // l'exercice que le film nomme
  });
});

describe('Q54 — le jeu se présente au premier récap', () => {
  const recap = { titre: 'A', debut: '2026-11-21T14:27:00Z', fin: '2026-11-21T15:39:00Z', duree_min: 72, series: 3, volume_kg: 1000, volume_texte: '1 t',
    exercices: 1, muscles: { premiers: [], autres: null }, cardio: [], records: [], pointDeDepart: null, note: null };
  const rendre = (jeuAllume) => {
    const c = document.createElement('div');
    Rendu.rendreRecap(c, { recap, jeu: null, jeuAllume, surFermer() {}, surVoir() {} });
    return c.querySelector('.recap-jeu-allume');
  };
  test('une ligne, « Garder » et « L’éteindre » ; rien quand l’app ne la pose pas', () => {
    expect(rendre(null)).toBeNull();
    const gestes = [];
    const b = rendre({ surGarder: () => gestes.push('garder'), surEteindre: () => gestes.push('eteindre') });
    expect(b.textContent).toMatch(/^Le jeu est allumé/);
    const boutons = Array.from(b.querySelectorAll('button'));
    expect(boutons.map((x) => x.textContent)).toEqual(['Garder', 'L’éteindre']);
    boutons.forEach((x) => x.click());
    expect(gestes).toEqual(['garder', 'eteindre']);
  });
  test('l’app la pose au premier récap seulement, et « L’éteindre » écrit l’interrupteur du Profil', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    expect(src).toMatch(/jeuAllume: r && r\.premiere && recap\.jeu && jeuVisible\(\) && !recap\.jeuGarde \?/);
    expect(src).toMatch(/surEteindre: function \(\) \{ recap\.jeu = null; ecrireProfil\(\{ jeu_actif: false \}\); rendreRecap\(\); \}/);
  });
});
