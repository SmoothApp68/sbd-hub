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
  session_id: 's1', pseudo: 'leo', couleur: '#8fb98f', quand: 'hier', titre: 'Haut A', tonnes: '7,4 t', medailles: [], jaiReagi: false,
  surProfil() {}, surVoir() {}, surReagir() {}, surCommentaires() {}, legende: null, photos: [], reactionsNoms: [], nbCommentaires: 0, mienne: false
}, extra || {});
const fil = (c) => { const d = document.createElement('div'); Rendu().rendreFil(d, { etat: 'ok', cartes: [c] }); return d; };

describe('29/12/2026 — une séance sans charge n’annonce pas « 0 kg soulevées »', () => {
  test('⚠️ sans kilos : ni chiffre ni mot ; avec : comme avant ; les records restent', () => {
    expect(fil(carte({ tonnes: null })).textContent).not.toMatch(/soulevées|kg|null/);
    expect(fil(carte({ tonnes: null })).querySelector('.s-chiffres')).toBeNull();
    expect(fil(carte({})).querySelector('.s-tonnes').textContent).toBe('7,4 t');
  });
  test('l’app ne donne des kilos que s’il y en a', () => {
    const app = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
    const m = app.match(/function tonnesOuRien\(kg\) \{.*\}/)[0];
    const f = new Function('tonnesSociales', m + '; return tonnesOuRien;')((k) => k + ' kg');
    expect([f(0), f(null), f('0'), f(120)]).toEqual([null, null, null, '120 kg']);
  });
});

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
    const d = fil(carte({ reactionsNoms: ['clara', 'leo'] }));
    expect(d.querySelector('.s-reagi-noms').textContent).toBe('clara, leo : force à toi');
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
  const ligne = (id, extra) => Object.assign({ id, pseudo: 'leo', couleur: '#8fb98f', texte: 'Belle séance', quand: 'hier', supprime: false,
    surRepondre() {}, surSupprimer: null }, extra || {});
  const rendre = (vue) => {
    const d = document.createElement('div');
    Rendu().rendreCommentaires(d, Object.assign({ titre: 'leo · Haut A', etat: 'ok', commentaires: [], texteMax: 280, surFermer() {},
      surEnvoyer() { return Promise.resolve(); }, surAnnulerReponse() {} }, vue));
    return d;
  };
  test('les réponses sont en retrait, « @pseudo » est dit, un supprimé est dit supprimé', () => {
    const d = rendre({ commentaires: [ligne('c1', { reponses: [ligne('c2', { pseudo: 'joseph', repondA: 'leo', texte: 'Merci !' }), ligne('c3', { supprime: true })] })] });
    expect(d.querySelectorAll('.s-comm')).toHaveLength(3);
    expect(d.querySelectorAll('.s-comm-rep')).toHaveLength(2);
    expect(d.querySelector('.s-comm-at').textContent).toBe('@leo ');
    expect(d.textContent).toContain('commentaire supprimé');
  });
  test('le texte est du texte brut : aucun HTML interprété', () => {
    const d = rendre({ commentaires: [ligne('c1', { texte: '<img src=x onerror=alert(1)>' })] });
    expect(d.querySelector('.s-comm-texte img')).toBeNull();
    expect(d.querySelector('.s-comm-texte').textContent).toContain('<img');
  });
  test('le champ borne à 280 signes ; répondre le dit ; « Supprimer » seulement si permis', () => {
    const d = rendre({ commentaires: [ligne('c1', { surSupprimer() {} }), ligne('c2')], reponseA: 'leo' });
    expect(d.querySelector('textarea').maxLength).toBe(280);
    expect(d.querySelector('.s-comm-reponseA').textContent).toContain('En réponse à leo');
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

// 25/12/2026 — le fil sans personne : le geste qui le remplit est sous la phrase (`surTrouver`, décidé par l'app).
describe('le fil vide', () => {
  const vide = (vue) => { const d = document.createElement('div'); Rendu().rendreFil(d, Object.assign({ etat: 'ok', cartes: [] }, vue)); return d.querySelector('.s-trouver'); };
  test('« Trouver des amis » s’ouvre au toucher ; absent quand l’app ne le donne pas, ou tant que le fil n’est pas lu', () => {
    let touches = 0;
    const b = vide({ surTrouver: () => { touches += 1; } });
    b.click();
    expect([b.textContent, touches]).toEqual(['Trouver des amis', 1]);
    expect(vide({})).toBeNull();
    expect(vide({ etat: 'charge', surTrouver: () => {} })).toBeNull();
  });
});
