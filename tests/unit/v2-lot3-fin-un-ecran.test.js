/**
 * Lot 3 (25/11/2026), changement 1 — UN SEUL ÉCRAN DE FIN (la décision 71 du 11/10/2026 est rouverte).
 *
 * Ce que ce fichier prouve :
 *   · l'écran de fin porte le récap COURT (quatre chiffres, records, ce que le coach avait visé) AVANT « Terminer », puis la
 *     champs titre/légende/photos/salle/note, la question de routine seulement s'il y a un écart, « Terminer » (collé au bas), « Abandonner » ;
 *   · une séance vide garde sa feuille (137) : aucun récap ; sans `recap`, la feuille est celle d'avant ;
 *   · « Terminer » ouvre le toast « Séance enregistrée · Voir le récap », et le récap complet s'ouvre depuis lui, pas avant ;
 *   · le récap de l'écran de fin ne s'écrit nulle part (aucune pose dans la file, aucun cache), et le journal des records n'est
 *     écrit que par `terminerSeance` (58-2).
 */
const fs = require('fs');
const path = require('path');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/modele.js');
require('../../v2/js/routines.js');
require('../../v2/js/moteur.js');
require('../../v2/js/rendu.js');
const Rendu = () => window.THRendu;
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');

const RECAP = {
  titre: 'Haut du corps A', debut: '2026-11-21T14:27:00Z', fin: '2026-11-21T15:39:00Z', duree_min: 72, series: 24,
  volume_kg: 13400, volume_texte: '13,4 t', exercices: 7, phraseVolume: '13,4 t soulevées : à peu près un ATR 72 à vide.',
  muscles: { premiers: [{ libelle: 'Pectoraux', series: 8 }], autres: null }, cardio: [],
  records: [{ nom: 'Développé couché', mesure: '100 kg × 5', phrase: ['Record à 5 reps : 100 kg.', 'Avant : 97,5 kg, le 3 nov.'] }],
  pointDeDepart: null,
  note: null
};
const rendre = (vue) => {
  const cible = document.createElement('div');
  const appels = [];
  Rendu().rendreFeuilleFin(cible, Object.assign({ compte: { travail: 24 }, titre: 'Haut du corps A', salle: 'Basic-Fit Colmar', note: '',
    legende: '', legendeMax: 280, photos: [], photosMax: 4, recap: RECAP, jeu: null, surTitre() {}, surNoteSeance() {},
    surLegende() {}, surPhoto() {}, surRetirerPhoto() {},
    surTerminer: () => appels.push('terminer'), surAbandonner: () => appels.push('abandonner') }, vue));
  return { cible, appels };
};
const classes = (c) => Array.from(c.children).map((n) => n.className.split(' ')[0]);

describe('lot 3 — l\'écran de fin porte le récap court avant « Terminer »', () => {
  test('l\'ordre : titre, chiffres, records, « Détail », champs, « Terminer », « Abandonner »', () => {
    const { cible } = rendre({});
    const c = classes(cible);
    const ordre = ['feuille-t', 'recap-tuiles', 'recap-groupe', 'recap-rec', 'recap-plus', 'recap-detail',
      'champs-fin', 'fin-pied', 'discret'];
    expect(c).toEqual(ordre);
    expect(cible.querySelectorAll('.recap-tuile')).toHaveLength(4);
    expect(cible.querySelector('.recap-pari')).toBeNull();
  });
  test('« Terminer » est dans le pied collé ; c\'est le seul bouton principal ; « Abandonner et tout effacer » reste à part', () => {
    const { cible, appels } = rendre({});
    expect(cible.querySelectorAll('.principal')).toHaveLength(1);
    const b = cible.querySelector('.fin-pied .principal');
    expect(b.textContent).toBe('Enregistrer la séance');
    b.click();
    Array.from(cible.querySelectorAll('button')).filter((x) => x.textContent === 'Abandonner et tout effacer')[0].click();
    expect(appels).toEqual(['terminer', 'abandonner']);
    expect(cible.querySelector('.fin-pied').textContent).toBe('Enregistrer la séance');
  });
  test('rien de l\'après : ni « Fermer », ni « Voir la séance », ni « Partager » avant d\'avoir terminé', () => {
    const { cible } = rendre({});
    expect(cible.querySelectorAll('.recap-fermer, .recap-voir, .recap-partager')).toHaveLength(0);
    const boutons = Array.from(cible.querySelectorAll('button')).map((b) => b.textContent);
    expect(boutons[0]).toBe(cible.querySelector('.recap-plus').textContent);
    expect(boutons.slice(-2)).toEqual(['Enregistrer la séance', 'Abandonner et tout effacer']);
    expect(boutons).not.toContain('Modifier');
  });
  test('la question de routine : seulement avec un écart, sous le récap et avant les champs (27/12/2026) ; avec une version à garder, elle lui laisse la place', () => {
    expect(rendre({}).cible.querySelector('.question-routine')).toBeNull();
    const { cible } = rendre({ routine: 'Haut du corps A', ecarts: [{ type: 'note' }], majRoutine: false, surMajRoutine() {} });
    const c = classes(cible);
    expect(c.indexOf('recap-detail')).toBeLessThan(c.indexOf('question-routine'));
    expect(c.indexOf('question-routine')).toBeLessThan(c.indexOf('champs-fin'));
    const f = { titre: 'A à la place de B ?', note: '8 reps', choisi: 'non', surChoix() {}, choix: [{ cle: 'non', texte: 'Juste aujourd’hui', conseil: null }] };
    const deux = Array.from(rendre({ routine: 'Haut du corps A', ecarts: [{ type: 'note' }], majRoutine: false, surMajRoutine() {}, finsMarche: [f] }).cible.children)
      .map((n) => n.className).filter((x) => /question|champs/.test(x));
    expect(deux).toEqual(['question-routine question-marche', 'champs-fin', 'question-routine']);
  });
  test('le conseil du coach et l’écart de la personne le même jour : deux questions, chacune ses mots ; « Garder ma routine » choisi d’avance (Aurélien, 27/12/2026)', () => {
    const f = Object.assign({ choisi: 'non', surChoix() {} }, window.THMoteur.questionDeVersion({ nom: 'Tractions Lestées', nomDepart: 'Tractions', fait: '5, 5 et 4 reps', genre: 'lest', seances: ['Haut A', 'Haut B'] }));
    const { cible } = rendre({ routine: 'Haut A', ecarts: [{ type: 'ajoute', nom: 'Curl Marteau' }], majRoutine: false, surMajRoutine() {}, finsMarche: [f] });
    const [coach, ecart] = Array.from(cible.querySelectorAll('.question-routine')), dit = (n) => n.textContent.replace(/\u00a0/g, ' ');
    expect(dit(coach)).toMatch(/^Tractions Lestées à la place de Tractions \?.*Un jour lourd, un jour avec plus de reps\..*conseillé/);
    expect(dit(ecart)).toMatch(/^Tu as fait autrement que « Haut A » :.*Curl Marteau/);
    expect(dit(ecart)).not.toMatch(/conseil/);
    expect(Array.from(ecart.querySelectorAll('button')).map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([['Garder ma routine', 'true'], ['Modifier ma routine', 'false']]);
  });
  test('sans `recap` : la feuille d\'avant ; vide (137) : aucun récap, aucun pied', () => {
    expect(rendre({ recap: null }).cible.querySelector('.recap-tuiles')).toBeNull();
    const v = rendre({ vide: true, remplies: 0 });
    expect(v.cible.querySelector('.recap-tuiles, .fin-pied, .champs-fin')).toBeNull();
    expect(Array.from(v.cible.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Continuer la séance', 'Abandonner']);
  });
});

describe('lot 3 — le parcours dans app.js (lu au source)', () => {
  const corps = (nom) => {
    const i = APP.indexOf('function ' + nom + '(');
    expect(i).toBeGreaterThan(0);
    const j = APP.indexOf('\n  }\n', i);
    return APP.slice(i, j);
  };
  test('« Terminer » ne rouvre plus le récap : il revient à la semaine et montre le toast ; `ouvrirRecap` n\'a qu\'un appelant', () => {
    const t = corps('terminerSeance');
    expect(t).not.toMatch(/ouvrirRecap\(/);
    expect(t).not.toMatch(/lancerNotesIA\(/);
    expect(t).toMatch(/montrerToastRecap\(finie, jeuDuRecap, gardee, gains\)/);
    expect(t).toMatch(/allerA\(Routeur\.RACINE/);
    expect(APP.split('ouvrirRecap(').length - 1).toBe(2);      // la déclaration et `voirLeRecap`
    expect(corps('voirLeRecap')).toMatch(/ouvrirRecap\(t\.seance, t\.jeu, t\.gains\)[\s\S]*lancerNotesIA\(t\.seance\)/);
  });
  test('le toast dit « Séance enregistrée » et « Voir le récap », et s\'efface en quittant la semaine', () => {
    // Pas gardée : la phrase de l'échec d'abord, jamais une carte. Gardée, avec un gain et le jeu allumé : « Une carte t'attend. » (24/12/2026, succès insolites).
    expect(corps('rendreToastRecap').replace(/\s+/g, ' ')).toContain("texte: !toastRecap.gardee ? PHRASE_SAUVEGARDE_IMPOSSIBLE : enMemoire ? 'Séance enregistrée. ' + enMemoire : toastRecap.gains.length && jeuVisible() ? " +
      "'Séance enregistrée. Une carte t’attend.' : 'Séance enregistrée', libelle: 'Voir le récap'");
    expect(APP).toMatch(/if \(nom !== 'liste' && toastRecap\) cacherToastRecap\(\)/);
  });
  test('⚠️ le récap de l\'écran de fin n\'écrit rien ; le journal des records n\'est écrit que par `terminerSeance` (58-2)', () => {
    const r = corps('recapDeFin');
    expect(r).not.toMatch(/poser|ecrire|Attente|Cache\.|sauverSeance|adopterLocalement/);
    expect(APP.split('ecrireJournalDeSeance(seance').length - 1).toBe(1);
    expect(corps('terminerSeance')).toMatch(/await ecrireJournalDeSeance\(seance, null\)/);
    expect(corps('rendreFeuilleFin')).not.toMatch(/ecrireJournalDeSeance|poserJournal/);
  });
  test('la salle proposée ne s\'écrit qu\'à « Terminer »', () => {
    expect(corps('rendreFeuilleFin')).not.toMatch(/avecSalleDeFin/);
    expect(corps('terminerSeance')).toMatch(/Seance\.avecSalleDeFin\(seance, salleFin\.proposee, salleFin\.effacee\)/);
  });
});
