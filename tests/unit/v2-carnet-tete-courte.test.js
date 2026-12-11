// Carnet (11/12/2026) — LA TÊTE D'EXERCICE PLUS COURTE (maquette « Tête d'exercice : avant, après », écran 5, validée par Aurélien).
//   1. « Pourquoi ? » monte sur la ligne du chiffre du jour ; la ligne grise reste dessous, mot pour mot.
//   2. La bande « Jeudi : 85 kg × 8, 9 » porte le repos et remplace la ligne des titres KG / REPS (exercice seul).
//   3. La phrase des chauffes (« Chauffes calées sur … ») passe au « Pourquoi », section « La chauffe » (comme le recul, 200-7).
const fs = require('fs');
const path = require('path');

require('../../v2/js/modele.js');
require('../../v2/js/moteur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/bilan.js');
require('../../v2/js/rendu.js');
const Modele = require('../../v2/js/modele.js');
const Seance = require('../../v2/js/seance.js');
const { progTravail } = require('./aide-routine-programmee.js');

const Rendu = () => window.THRendu;
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');
const CATALOGUE = [{ slug: 'dc', nom: 'Développé Couché (Barre)', mesure: 'charge_reps', charge: 'externe', muscles_primaires: ['pectoraux'], muscles_secondaires: [] }];
const INDEX = Modele.indexerExercices(CATALOGUE);
let graine = 0;
const uuid = () => 'set-' + (++graine);
const seance = () => Seance.creer({ id: 'S', userId: 'u', idSerie: uuid,
  routine: { id: 'r', exercices: [{ id: 're0', exercise_slug: 'dc', series: progTravail(3), reps_visees: null, repos_cible_s: 180, groupe_superset: null }] } });
const W = (c, r) => ({ charge_kg: c, reps: r, type_serie: 'travail', validee_a: '2026-12-10T19:00:00Z' });
function rendre(s, extra) {
  const cible = document.createElement('div');
  Rendu().rendreBlocsSeance(cible, s, Object.assign({
    blocs: Modele.blocsDeSeance(s, CATALOGUE), tourAtteint: (g) => Seance.tourAtteint(s, g), exercice: (slug) => INDEX[slug],
    precedent: () => null, fantome: (i, j) => Seance.fantome(s, i, j, null),
    surChamp: () => {}, surValider: () => {}, surNumero: () => {}, surEffort: () => {}, surAjoutSerie: () => {}, surSupprimerSerie: () => {},
    surMenuBloc: () => {}, surMenuExercice: () => {}, surNote: () => {}, surRepos: () => {}, surPourquoi: () => {},
    libelles: () => ({ jaune: ['85 kg × 9'], gris: 'Jeudi : 85 kg × 8, 9. Une rep de plus.' })
  }, extra || {}));
  return cible;
}

describe('1 — « Pourquoi ? » sur la ligne du chiffre', () => {
  test('DISCRIMINANT — le lien partage la ligne du chiffre ; la ligne grise suit, seule', () => {
    const c = rendre(seance());
    const lien = c.querySelector('.lien-pourquoi');
    const rang = lien.closest('.ligne-heros');
    expect(rang).not.toBeNull();
    expect(rang.querySelector('.consigne-heros')).not.toBeNull();
    const gris = rang.nextElementSibling;
    expect(gris.classList.contains('consigne-dit')).toBe(true);
    expect(gris.textContent).toBe('Jeudi : 85 kg × 8, 9. Une rep de plus.');
    expect(c.querySelectorAll('.lien-pourquoi')).toHaveLength(1);
  });
  test('sans « Pourquoi » possible, la ligne grise reste affichée', () => {
    const c = rendre(seance(), { surPourquoi: undefined });
    expect(c.querySelector('.lien-pourquoi')).toBeNull();
    expect(c.textContent).toContain('Une rep de plus.');
  });
});

describe('2 — la bande porte le repos et remplace KG / REPS', () => {
  const prec = () => ({ seance: { id: 'P', debut: new Date().toISOString() }, series: [W(85, 8), W(85, 8), W(85, 8)] });
  test('DISCRIMINANT — avec une bande : le repos est dedans, aucune ligne de titres', () => {
    const c = rendre(seance(), { precedent: prec });
    const bande = c.querySelector('.bande');
    expect(bande.classList.contains('bande-repos')).toBe(true);
    expect(bande.querySelector('.repos-entete').textContent).toBe('⏱ 3:00');
    expect(c.querySelector('.cols-seance')).toBeNull();
  });
  test('témoin : sans séance d’avant, la ligne des titres et son repos restent', () => {
    const c = rendre(seance());
    expect(c.querySelector('.bande')).toBeNull();
    expect(c.querySelector('.cols-seance .repos-entete')).not.toBeNull();
  });
});

describe('3 — la phrase des chauffes passe au « Pourquoi »', () => {
  test('le plan la porte (`pourquoi.chauffesPhrase`), l’écran ne la pose plus sur la ligne, la feuille l’ouvre', () => {
    expect(lire('plan.js')).toMatch(/if \(pourquoi && autour\.chauffes && autour\.chauffes\.phrase\) pourquoi\.chauffesPhrase = autour\.chauffes\.phrase;/);
    expect(lire('app.js')).toMatch(/x\.chauffes\.phrase && !\(x\.pourquoi && x\.pourquoi\.chauffesPhrase\) && x\.chauffes\.iSerie === iSerie/);
    expect(lire('rendu.js')).toMatch(/if \(p\.chauffesPhrase\) cible\.appendChild\(el\('p', 'pq-p pq-chauffes-phrase', p\.chauffesPhrase\)\);/);
  });
});
