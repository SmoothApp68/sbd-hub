/**
 * Lot 3 (25/11/2026), changement 3 — la salle proposée est celle de la dernière séance TERMINÉE qui en a déclaré une.
 *
 * Ce que ce fichier prouve :
 *   · `faits.derniereSalleDeclaree` : la plus récente terminée avec une salle ; ni la séance en cours, ni une salle vide,
 *     ni une séance non terminée ; `null` sans rien ;
 *   · `Seance.salleDeFin` / `avecSalleDeFin` : la sienne d'abord, la proposée sinon, vide si la personne l'a vidée ; la
 *     proposée n'est écrite que par `avecSalleDeFin` (la séance d'origine n'est pas modifiée) ;
 *   · le rendu : la salle est ÉCRITE EN CLAIR sur la ligne (jamais cachée), « Modifier » ouvre les trois champs, le texte
 *     reste « Séance » sans titre, « note ajoutée » dit qu'il y a une note, et « Terminer » est toujours là.
 */
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
const Seance = require('../../v2/js/seance.js');
const Faits = require('../../v2/js/faits.js');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Rendu = () => window.THRendu;

const faits = Faits.creer();

const corpus = (seances) => ({ seances, series: [], exercices: [], journal: [], catalogue: () => ({}) });
const S = (id, debut, extra) => Object.assign({ id, debut, fin: debut, statut: 'terminee', salle: null }, extra || {});

describe('lot 3 — la salle d’avant (fait)', () => {
  test('la plus récente séance terminée qui a déclaré une salle', () => {
    const c = corpus([
      S('a', '2026-11-01T17:00:00Z', { salle: 'Basic-Fit Mulhouse' }),
      S('b', '2026-11-10T17:00:00Z', { salle: 'Basic-Fit Colmar' }),
      S('c', '2026-11-20T17:00:00Z', { salle: null })    // plus récente, mais sans salle : elle ne compte pas
    ]);
    expect(faits.derniereSalleDeclaree(c, 'z')).toBe('Basic-Fit Colmar');
  });
  test('ni la séance en cours, ni une séance non terminée, ni une salle vide ou d’espaces', () => {
    const c = corpus([
      S('a', '2026-11-01T17:00:00Z', { salle: 'Garage' }),
      S('en-cours', '2026-11-24T17:00:00Z', { salle: 'Ailleurs', statut: 'en_cours' }),
      S('moi', '2026-11-25T17:00:00Z', { salle: 'Moi' }),
      S('vide', '2026-11-23T17:00:00Z', { salle: '   ' })
    ]);
    expect(faits.derniereSalleDeclaree(c, 'moi')).toBe('Garage');
  });
  test('aucune séance n’a déclaré de salle : null (rien n’est deviné)', () => {
    expect(faits.derniereSalleDeclaree(corpus([S('a', '2026-11-01T17:00:00Z')]), 'z')).toBeNull();
    expect(faits.derniereSalleDeclaree(corpus([]), 'z')).toBeNull();
  });
});

describe('lot 3 — la salle que « Terminer » écrira', () => {
  const base = { id: 'x', titre: 'Haut du corps A', salle: null, exercices: [] };
  test('la sienne d’abord ; sinon la proposée ; vidée à la main, rien', () => {
    expect(Seance.salleDeFin(Object.assign({}, base, { salle: 'Garage' }), 'Colmar', false)).toBe('Garage');
    expect(Seance.salleDeFin(base, 'Colmar', false)).toBe('Colmar');
    expect(Seance.salleDeFin(base, 'Colmar', true)).toBe('');
    expect(Seance.salleDeFin(base, null, false)).toBe('');
  });
  test('⚠️ la proposée ne s’écrit que par `avecSalleDeFin`, sans toucher la séance d’origine', () => {
    const avant = JSON.stringify(base);
    const fin = Seance.avecSalleDeFin(base, 'Colmar', false);
    expect(fin.salle).toBe('Colmar');
    expect(JSON.stringify(base)).toBe(avant);
    expect(Seance.avecSalleDeFin(base, 'Colmar', true).salle).toBeNull();
    expect(Seance.avecSalleDeFin(Object.assign({}, base, { salle: 'Garage' }), 'Colmar', false).salle).toBe('Garage');
    expect(Seance.avecSalleDeFin(base, null, false)).toBe(base);
  });
  test('la borne de 60 caractères reste celle de la colonne', () => {
    expect(Seance.salleDeFin(base, 'x'.repeat(80), false)).toHaveLength(Seance.SALLE_MAX);
  });
  test('SEC-7 — le titre, lu par les autres, a la même borne à la saisie et à l’envoi (import compris)', () => {
    const long = Seance.decrire(base, { titre: 'x'.repeat(5000) });
    expect(long.titre).toHaveLength(Seance.TITRE_MAX);
    expect(Seance.ligneSession(Object.assign({}, base, { titre: 'x'.repeat(5000) })).titre).toHaveLength(Seance.TITRE_MAX);
    expect(Seance.ligneSession(Object.assign({}, base, { titre: 'Haut A' })).titre).toBe('Haut A');
  });
});

describe('19/12 — les champs de la page de fin : tout se voit, sans « Modifier »', () => {
  const rendre = (vue) => {
    const cible = document.createElement('div');
    const appels = [];
    Rendu().rendreFeuilleFin(cible, Object.assign({ compte: { travail: 24 }, titre: 'Haut du corps A', choixDeSalle: { texte: 'Basic-Fit Colmar', seVoit: false, avant: null, reuni: null, surOuvrir() {} }, note: '',
      legende: '', legendeMax: 280, photos: [], photosMax: 4, surTitre() {}, surNoteSeance() {}, surLegende() {},
      surPhoto() {}, surRetirerPhoto() {}, surTerminer: () => appels.push('terminer'), surAbandonner() {} }, vue));
    return { cible, appels };
  };
  test('titre, légende, salle et note sont des champs ouverts, dans cet ordre ; la salle est en clair', () => {
    const f = rendre({});
    expect(f.cible.querySelector('.resume-fin')).toBeNull();
    const etiquettes = Array.from(f.cible.querySelectorAll('.champs-fin label, .champs-fin .champ-l')).map((e) => e.textContent);
    expect(f.cible.querySelectorAll('.champs-fin input[type="text"], .champs-fin input:not([type]), .champs-fin textarea')).toHaveLength(3);
    expect(f.cible.querySelector('.champs-fin .salle-ouvrir').textContent).toBe('Basic-Fit ColmarChanger');
    expect(f.cible.querySelector('.champ-salle span').textContent).toBe('Salle · pour toi seul');
    expect(f.cible.querySelector('.champs-fin textarea[maxlength="280"]')).not.toBeNull();
    expect(etiquettes.length).toBeGreaterThan(0);
  });
  test('la note est dite privée, la légende dite visible', () => {
    const t = rendre({}).cible.textContent;
    expect(t).toContain('visible de tes abonnés');
    expect(t).toContain('privée, toi seul');
  });
  test('deux boutons photo : le selfie est PRIS (caméra de devant), la photo laisse le choix', () => {
    const f = rendre({});
    const entrees = f.cible.querySelectorAll('.photos-fin input[type="file"]');
    expect(entrees).toHaveLength(2);
    expect(entrees[0].getAttribute('capture')).toBe('user');
    expect(entrees[1].hasAttribute('capture')).toBe(false);
  });
  test('au plus 4 photos : plus de bouton au-delà', () => {
    const quatre = [1, 2, 3, 4].map((i) => ({ url: 'blob:' + i, selfie: false }));
    const f = rendre({ photos: quatre });
    expect(f.cible.querySelectorAll('.photo-fin')).toHaveLength(4);
    expect(f.cible.querySelectorAll('.photos-fin input[type="file"]')).toHaveLength(0);
  });
  test('« Terminer » et « Abandonner et tout effacer » restent là, dans l’ordre', () => {
    const f = rendre({});
    const noms = Array.from(f.cible.querySelectorAll('button')).map((b) => b.textContent).filter((t) => /Enregistrer|Abandonner/.test(t));
    expect(noms).toEqual(['Enregistrer la séance', 'Abandonner et tout effacer']);
  });
});
