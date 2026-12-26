//
// 173 (refonte « Vivant », lot 4) — le Profil rangé par fréquence : quatre groupes dans l'ordre (Mon coach, Mon programme, Moi,
// Mon compte), puis, en bas comme avant, mes exercices et mes données. Mêmes lignes qu'avant (liste comparée), « Objectif » devenu
// « But d’entraînement ». Environnement jsdom ; l'écran est rejoué par l'aide `profilEcran`, le rendu est le vrai.
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/rendu.js');
const { profilEcran } = require('./aide-profil-ecran.js');

const PROFIL = {
  id: 'u1', intention: 'progresser', rythme_progression: 'franc', questionnaire_fait_le: '2026-10-07T10:00:00.000Z',
  zones_a_menager: ['dos'], exercices_ecartes: ['x'], username: 'aurel', bio: 'b', taille_cm: 180, objectif: 'muscle'
};

// Les lignes du Profil AVANT 173 (liste relevée sur l'écran de main, dans l'ordre de l'écran), « Objectif » devenu « But d’entraînement » ; 190 : + « Ma salle ».
const LIGNES_D_AVANT = [
  'Matériel', 'Ma salle', 'Exercices écartés', 'Exporter mes données', 'Refaire mon programme', 'Zones raides',   // 190 : « Ma salle » toujours là
  'But d’entraînement', 'Objectifs en entretien', 'Ma priorité', 'Entraînement régulier', 'Importer depuis Hevy ou Strong', 'Widget d’accueil',
  'Poids', 'Taille', 'Date de naissance', 'Sexe', 'Séances par semaine', 'Durée d’une séance', 'Mon temps',
  'Jalons', 'Faits seulement',   // 273
  'Garder l’écran allumé en séance',   // 26/11/2026
  'Tester l’alerte de repos',   // 16/12/2026
  'Pseudo', 'Bio', 'E-mail de connexion', 'Mot de passe', 'Activer le jeu',
  'À propos de mon coach',   // 29/11/2026 (« Les paris en coulisse »)
  'Comment mon coach décide',   // 23/12/2026 (Q7, maquette validée)
  'Les mots du coach',   // 201
  'Mentions légales', 'Confidentialité', 'Santé',   // 212
  'Crédits',   // 218 : le crédit et la licence des silhouettes
  'Écrire à l’équipe'   // 18/12/2026 : le canal des retours de la bêta (Profil › À propos)
];

function rendu() {
  const e = profilEcran(PROFIL);
  const cible = document.createElement('div');
  window.THRendu.rendreProfil(cible, e.vue);
  return { e, cible };
}

describe('« Écrire à l’équipe » en tête du Profil, pendant la bêta', () => {
  test('bêta : la ligne est en tête et ouvre la feuille ; hors bêta, seule la porte de À propos reste', () => {
    const e = profilEcran(PROFIL, { beta: true });
    expect(e.vue.ecrire.libelle).toBe('Écrire à l’équipe');
    e.vue.ecrire.surChoix();
    expect(e.retoursOuverts.length).toBe(1);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, e.vue);
    expect(cible.querySelector('.p-ecrire .p-lib').firstChild.textContent).toBe('Écrire à l’équipe');
    expect(profilEcran(PROFIL, { beta: false }).vue.ecrire).toBeNull();
  });
});

describe('le Profil rangé par fréquence (173)', () => {
  test('cinq groupes, dans l\'ordre', () => {
    const { cible } = rendu();
    // 213 — cinq groupes repliés ; leurs sections, dans l'ordre, sont dans le corps de chacun.
    const groupes = Array.from(cible.querySelectorAll('.p-gr')).map((n) => n.dataset.groupe);
    expect(groupes).toEqual(['Mon coach', 'Mon programme', 'Moi', 'Mon compte', 'À propos']);
    const sections = (g) => Array.from(cible.querySelectorAll('.p-gr[data-groupe="' + g + '"] .p-sect')).map((n) => n.textContent);
    expect(sections('Mon coach')).toEqual(['POURQUOI', 'MON RYTHME', 'MA PHASE', 'MON BUT', 'MA SEMAINE']);
    // Navigation PR 2 : « Tous mes exercices » n'est plus une ligne d'ici (la tuile « Exercices » ouvre le même écran).
    expect(sections('Mon programme')).toEqual(['CE QUE JE FAIS']);
    expect(sections('Moi')).toEqual(['MON POIDS', 'MON PROFIL', 'MA SALLE', 'MON CORPS', 'DEPUIS QUAND', 'JALONS']);
    expect(sections('Mon compte')).toEqual(['L’APP', 'AFFICHAGE', 'MES DONNÉES', 'LE JEU']);
    expect(sections('À propos')).toEqual(['ÉCRIRE À L’ÉQUIPE', 'LES MOTS DU COACH', 'MENTIONS']);
    // 213 — tout est fermé à l'arrivée, et chaque groupe a son résumé.
    expect(cible.querySelectorAll('.p-gr-tete[aria-expanded="true"]').length).toBe(0);
    expect(Array.from(cible.querySelectorAll('.p-gr-corps')).every((c) => c.hidden)).toBe(true);
    expect(Array.from(cible.querySelectorAll('.p-gr-resume')).length).toBe(5);
  });

  test('toutes les lignes d\'avant sont là (liste comparée), rien de plus', () => {
    const { cible } = rendu();
    const lignes = Array.from(cible.querySelectorAll('.p-ligne .p-lib')).map((n) => n.firstChild.textContent);
    expect(lignes.slice().sort()).toEqual(LIGNES_D_AVANT.slice().sort());
  });

  test('le but d\'entraînement ouvre la même feuille qu\'avant', () => {
    const { e } = rendu();
    const ligne = e.section('MON BUT').lignes[0];
    expect(ligne.libelle).toBe('But d’entraînement');
    ligne.surChoix();
    expect(e.ouverts).toEqual(['objectif']);
  });
});

describe('213 — les groupes se déplient un à un', () => {
  test('un seul groupe ouvert à la fois, et l\'appelant en est prévenu', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    const dits = [];
    window.THRendu.rendreProfil(cible, Object.assign({}, e.vue, { surGroupe: (n) => dits.push(n) }));
    const tete = (g) => cible.querySelector('.p-gr[data-groupe="' + g + '"] .p-gr-tete');
    tete('Mon coach').click();
    tete('Moi').click();
    expect(cible.querySelectorAll('.p-gr-tete[aria-expanded="true"]').length).toBe(1);
    expect(tete('Moi').getAttribute('aria-expanded')).toBe('true');
    tete('Moi').click();
    expect(cible.querySelectorAll('.p-gr-tete[aria-expanded="true"]').length).toBe(0);
    expect(dits).toEqual(['Mon coach', 'Moi', null]);
  });

  test('`ouvert` rouvre le groupe d\'où l\'on vient ; la carte « À compléter » ouvre le groupe et la feuille', () => {
    const e = profilEcran(PROFIL);
    const cible = document.createElement('div');
    window.THRendu.rendreProfil(cible, Object.assign({}, e.vue, { ouvert: 'Moi' }));
    expect(cible.querySelector('.p-gr[data-groupe="Moi"] .p-gr-corps').hidden).toBe(false);
    const titre = cible.querySelector('.p-ac-titre');
    expect(titre.textContent).toMatch(/^À compléter \(\d+\)$/);
    const libelles = Array.from(cible.querySelectorAll('.p-ac-ligne .p-lib')).map((n) => n.textContent);
    expect(libelles).not.toContain('Bio');
    expect(libelles).not.toContain('Pseudo');
  });
});
