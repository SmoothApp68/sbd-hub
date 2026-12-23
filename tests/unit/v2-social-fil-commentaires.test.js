/**
 * v2_162 (19/12/2026) — le fil montre légende, photos, noms (jamais un compteur de réactions) et commentaires ; les commentaires
 * se lisent en page, réponses en retrait ; le texte est posé en texte brut (jamais de HTML).
 */
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/moteur.js');
require('../../v2/js/periode.js');
require('../../v2/js/seance.js');
require('../../v2/js/faits.js');
require('../../v2/js/routeur.js');
require('../../v2/js/semaine.js');
require('../../v2/js/routines.js');
require('../../v2/js/rendu.js');
const Rendu = () => window.THRendu;

const carte = (extra) => Object.assign({
  session_id: 's1', pseudo: 'lea', couleur: '#8fb98f', quand: 'hier', titre: 'Haut A', tonnes: '7,4 t', medailles: [], jaiReagi: false,
  surProfil() {}, surVoir() {}, surReagir() {}, surCommentaires() {}, legende: null, photos: [], reactionsNoms: [], nbCommentaires: 0, mienne: false
}, extra || {});
const fil = (c) => { const d = document.createElement('div'); Rendu().rendreFil(d, { etat: 'ok', cartes: [c] }); return d; };

describe('le fil v2_162', () => {
  test('la légende et les photos s’affichent ; la photo vient d’une adresse signée', () => {
    const d = fil(carte({ legende: 'Enfin le 100 !', photos: [{ url: 'https://x/y.webp', selfie: true }, { url: 'https://x/z.webp', selfie: false }] }));
    expect(d.querySelector('.s-legende').textContent).toBe('Enfin le 100 !');
    expect(d.querySelectorAll('.s-photo')).toHaveLength(2);
    expect(d.querySelector('.s-photos-n')).not.toBeNull();
    expect(d.querySelector('.s-photo').getAttribute('src')).toBe('https://x/y.webp');
  });
  test('sans légende ni photo : la carte d’avant', () => {
    const d = fil(carte());
    expect(d.querySelector('.s-legende')).toBeNull();
    expect(d.querySelector('.s-photos')).toBeNull();
  });
  test('« Force à toi » : des noms, jamais un nombre ; absent sur sa propre séance', () => {
    const d = fil(carte({ reactionsNoms: ['clara', 'lea'] }));
    expect(d.querySelector('.s-reagi-noms').textContent).toBe('clara, lea : force à toi');
    expect(d.querySelector('.s-reag').textContent).toBe('💪 Force à toi');
    expect(d.querySelector('.s-reagi-noms').textContent).not.toMatch(/\d/);
    expect(fil(carte({ mienne: true })).querySelector('.s-reag')).toBeNull();
    expect(fil(carte({ jaiReagi: true })).querySelector('.s-reag').textContent).toBe('💪 Force à toi ✓');
  });
  test('le bouton des commentaires dit leur nombre, ou invite à commenter', () => {
    expect(fil(carte({ nbCommentaires: 3 })).querySelector('.s-commenter').textContent).toBe('💬 3');
    expect(fil(carte()).querySelector('.s-commenter').textContent).toBe('💬 Commenter');
  });
});

describe('les commentaires en page', () => {
  const ligne = (id, extra) => Object.assign({ id, pseudo: 'lea', couleur: '#8fb98f', texte: 'Belle séance', quand: 'hier', supprime: false,
    surRepondre() {}, surSupprimer: null }, extra || {});
  const rendre = (vue) => {
    const d = document.createElement('div');
    Rendu().rendreCommentaires(d, Object.assign({ titre: 'lea · Haut A', etat: 'ok', commentaires: [], texteMax: 280, surFermer() {},
      surEnvoyer() { return Promise.resolve(); }, surAnnulerReponse() {} }, vue));
    return d;
  };
  test('les réponses sont en retrait, « @pseudo » est dit, un supprimé est dit supprimé', () => {
    const d = rendre({ commentaires: [ligne('c1', { reponses: [ligne('c2', { pseudo: 'jordan', repondA: 'lea', texte: 'Merci !' }), ligne('c3', { supprime: true })] })] });
    expect(d.querySelectorAll('.s-comm')).toHaveLength(3);
    expect(d.querySelectorAll('.s-comm-rep')).toHaveLength(2);
    expect(d.querySelector('.s-comm-at').textContent).toBe('@lea ');
    expect(d.textContent).toContain('commentaire supprimé');
  });
  test('le texte est du texte brut : aucun HTML interprété', () => {
    const d = rendre({ commentaires: [ligne('c1', { texte: '<img src=x onerror=alert(1)>' })] });
    expect(d.querySelector('.s-comm-texte img')).toBeNull();
    expect(d.querySelector('.s-comm-texte').textContent).toContain('<img');
  });
  test('le champ borne à 280 signes ; répondre le dit ; « Supprimer » seulement si permis', () => {
    const d = rendre({ commentaires: [ligne('c1', { surSupprimer() {} }), ligne('c2')], reponseA: 'lea' });
    expect(d.querySelector('textarea').maxLength).toBe(280);
    expect(d.querySelector('.s-comm-reponseA').textContent).toContain('En réponse à lea');
    expect(Array.from(d.querySelectorAll('.s-comm-lien')).filter((b) => b.textContent === 'Supprimer')).toHaveLength(1);
  });
  test('envoyer passe le texte rogné, un champ vide n’envoie rien', () => {
    const appels = [];
    const d = rendre({ surEnvoyer: (t) => { appels.push(t); return Promise.resolve(); } });
    const champ = d.querySelector('textarea');
    const envoyer = Array.from(d.querySelectorAll('button')).filter((b) => b.textContent === 'Envoyer')[0];
    envoyer.click();
    champ.value = '  Bravo  ';
    envoyer.click();
    expect(appels).toEqual(['Bravo']);
  });
});
