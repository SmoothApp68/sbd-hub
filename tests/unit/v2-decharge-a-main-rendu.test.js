// 17/12/2026 (T02 Q8 A) — « Décharger cette semaine » sur l'accueil : le lien discret, la feuille de confirmation, la ligne posée avec « Annuler ».
// Le rendu n'écrit aucune phrase : il pose celles que le moteur lui donne, et chaque geste appelle le sien.
process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/moteur.js');
require('../../v2/js/routines.js');
require('../../v2/js/seance.js');
require('../../v2/js/rendu.js');
const Rendu = window.THRendu;
const M = window.THMoteur;

const noeud = () => document.createElement('div');

describe('rendreDechargeAMain', () => {
  test('sans état : caché et vide', () => {
    const c = noeud();
    Rendu.rendreDechargeAMain(c, null);
    expect(c.hidden).toBe(true);
    expect(c.children.length).toBe(0);
  });

  test('proposer : un lien discret qui ouvre la feuille', () => {
    const c = noeud(); let ouvert = 0;
    Rendu.rendreDechargeAMain(c, { etat: 'proposer', lien: M.LIEN_DECHARGE_A_MAIN, surOuvrir: () => { ouvert++; } });
    expect(c.hidden).toBe(false);
    const b = c.querySelector('[data-choix="decharger"]');
    expect(b.textContent).toBe('Décharger cette semaine');
    b.click();
    expect(ouvert).toBe(1);
  });

  test('active : la phrase de la semaine allégée et « Annuler »', () => {
    const c = noeud(); let annule = 0;
    Rendu.rendreDechargeAMain(c, { etat: 'active', phrase: 'Décharge jusqu’au 9 nov. : moins de séries, avec de la marge.', annuler: M.ANNULER_DECHARGE_A_MAIN, surAnnuler: () => { annule++; } });
    expect(c.textContent).toContain('Décharge jusqu’au');
    c.querySelector('[data-choix="annuler-decharge"]').click();
    expect(annule).toBe(1);
  });

  test('la feuille : le titre, la phrase du moteur, « Garder ma semaine » et « Décharger cette semaine »', () => {
    const c = noeud(); const appels = [];
    Rendu.rendreFeuilleDecharge(c, { titre: M.TITRE_DECHARGE_A_MAIN, phrase: M.dechargeAMain([], [], '2026-11-03', [], { derniereFaiteLe: '2026-11-02T17:00:00.000Z' }).phrase, garder: M.GARDER_MA_SEMAINE,
      decharger: M.LIEN_DECHARGE_A_MAIN, surGarder: () => appels.push('garder'), surDecharger: () => appels.push('decharger') });
    expect(c.textContent).toContain('Décharger cette semaine ?');
    expect(c.textContent.replace(/[\u00a0\u202f]/g, ' ')).toContain('environ 60 % des séries');
    const boutons = c.querySelectorAll('button');
    expect(boutons.length).toBe(2);
    boutons[0].click(); boutons[1].click();
    expect(appels).toEqual(['garder', 'decharger']);
  });
});
