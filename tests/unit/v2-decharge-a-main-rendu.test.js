// 17/12/2026 (T02 Q8 A) — la semaine plus légère décidée à la main : la feuille de confirmation, la ligne posée sur l'accueil avec « Annuler ».
// 27/12/2026 — le geste est dans le « ⋯ » de la carte du jour, plus sur l'accueil.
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

  test('active : la phrase de la semaine allégée et « Annuler »', () => {
    const c = noeud(); let annule = 0;
    Rendu.rendreDechargeAMain(c, { phrase: 'Décharge jusqu’au 9 nov. : moins de séries, avec de la marge.', annuler: M.ANNULER_DECHARGE_A_MAIN, surAnnuler: () => { annule++; } });
    expect(c.textContent).toContain('Décharge jusqu’au');
    c.querySelector('[data-choix="annuler-decharge"]').click();
    expect(annule).toBe(1);
  });

  test('la feuille : le titre, la phrase du moteur, « Garder ma semaine » et « Semaine plus légère »', () => {
    const c = noeud(); const appels = [];
    Rendu.rendreFeuilleDecharge(c, { titre: M.TITRE_DECHARGE_A_MAIN, phrase: M.dechargeAMain([], [], '2026-11-03', [], { derniereFaiteLe: '2026-11-02T17:00:00.000Z' }).phrase, garder: M.GARDER_MA_SEMAINE,
      decharger: M.OUI_DECHARGE_A_MAIN, surGarder: () => appels.push('garder'), surDecharger: () => appels.push('decharger') });
    expect(c.textContent).toContain('Faire une semaine plus légère ?');
    expect(c.textContent.replace(/[\u00a0\u202f]/g, ' ')).toContain('Une décharge, jusqu’au 9 nov. : environ 60 % des séries.');
    const boutons = c.querySelectorAll('button');
    expect(Array.from(boutons).map((b) => b.textContent)).toEqual(['Garder ma semaine', 'Semaine plus légère']);
    boutons[0].click(); boutons[1].click();
    expect(appels).toEqual(['garder', 'decharger']);
  });
});

describe('le geste dans le « ⋯ » de la carte du jour (27/12/2026)', () => {
  const APP = require('fs').readFileSync(require('path').join(__dirname, '../../v2/js/app.js'), 'utf8');
  const ouvrir = (routine, etat) => {
    const src = APP.match(/^  function entreeDecharge\(\)[\s\S]*?^  }/m)[0] + '\n' + APP.match(/^  function ouvrirMenuAujourdhui\(routine\)[\s\S]*?^  }/m)[0];
    let vue = null; const faits = [];
    new Function('Rendu', 'Moteur', '$', 'etatDechargeAMain', 'tempsDeLaRoutine', 'fermerVoile', 'ouvrirVoile', 'ouvrirLaDecharge', 'routine',
      src + '\nouvrirMenuAujourdhui(routine);')({ rendreFeuilleDeGestes: (c, v) => { vue = v; } }, M, () => null, () => etat, () => null,
      () => faits.push('ferme'), () => {}, () => faits.push('feuille'), routine);
    return { libelles: vue.entrees.map((e) => e.libelle), derniere: vue.entrees[vue.entrees.length - 1], faits };
  };

  test('proposée : la dernière entrée ouvre la feuille ; active ou sans objet : absente', () => {
    const r = ouvrir({ id: 'r' }, { etat: 'proposer' });
    expect(r.libelles).toEqual(['Autre routine', 'Séance libre', 'Faire une semaine plus légère']);
    r.derniere.surClic();
    expect(r.faits).toEqual(['ferme', 'feuille']);
    expect(ouvrir({ id: 'r' }, { etat: 'active' }).libelles).toEqual(['Autre routine', 'Séance libre']);
    expect(ouvrir({ id: 'r' }, null).libelles).toEqual(['Autre routine', 'Séance libre']);
    expect(ouvrir(null, { etat: 'proposer' }).libelles).toEqual(['Faire une semaine plus légère']);
  });

  test('sans routine à suivre, la carte n’a un « ⋯ » que s’il a quelque chose à offrir', () => {
    const c = noeud(), base = { sansRoutine: true, surSeanceLibre: () => {}, surAutre: () => {} };
    Rendu.rendreProchaineSeance(c, base);
    expect(c.querySelector('.prochaine-menu')).toBeNull();
    let n = 0;
    Rendu.rendreProchaineSeance(c, Object.assign({ surMenu: () => { n++; } }, base));
    c.querySelector('.prochaine-menu').click();
    expect(n).toBe(1);
  });
});
