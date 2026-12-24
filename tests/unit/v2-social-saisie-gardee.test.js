/** @jest-environment jsdom */
'use strict';
// 23/12/2026 (relecture complète, REN2-1, REN2-2, REN2-10, APP1-3) — ce qu'on tape survit à un redessin ; un lien utilisé ne se dit pas mort ;
// « Bloquer » dit ce qu'il fait avant de le faire.
const fs = require('fs');
const path = require('path');
const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
const Social = require('../../v2/js/social.js');
['modele', 'semaine', 'palier', 'moteur', 'routines', 'rendu'].forEach((m) => { try { require('../../v2/js/' + m + '.js'); } catch (e) { /* ordre des modules */ } });
const R = () => window.THRendu;
const extraire = (nom) => { const i = app.search(new RegExp('  (async )?function ' + nom + '\\(')); return app.slice(i, app.indexOf('\n  }\n', i) + 5); };
let cible;
beforeEach(() => { document.body.innerHTML = '<div id="c"></div>'; cible = document.getElementById('c'); });

describe('ce qu’on tape survit à un redessin', () => {
  test('le mot d’un signalement reste écrit quand on choisit le motif', () => {
    R().rendreFeuilleSignalement(cible, { titre: 't', motifs: [], etat: 'choix', mot: 'il insiste', surMot() {} });
    expect(document.getElementById('signal-mot').value).toBe('il insiste');
  });
});

describe('un commentaire', () => {
  async function envoyer(commenter) {
    const vue = (o) => Object.assign({ etat: 'ok', titre: 't', commentaires: [], surFermer() {}, surEnvoyer() {} }, o);
    R().rendreCommentaires(cible, vue());
    document.getElementById('commentaire-texte').value = 'Belle séance';
    const c = { l: { session_id: 's' }, reponseA: null, erreur: null };
    await new Function('comm', 'Donnees', '$', 'Social', 'phraseDEchec', 'texteErreur', 'dessinerCommentaires', 'chargerCommentaires',
      extraire('envoyerCommentaire') + ' return envoyerCommentaire("Belle séance");')(
      c, { commenter }, (i) => document.getElementById(i), Social, (e, a) => 'Il faut le réseau pour ' + a + '.', String,
      () => R().rendreCommentaires(cible, vue({ erreur: c.erreur })), async () => R().rendreCommentaires(cible, vue()));
    return [document.getElementById('commentaire-texte').value, c.erreur];
  }
  const muet = jest.spyOn(console, 'warn').mockImplementation(() => {});
  afterAll(() => muet.mockRestore());
  test('parti : le champ se vide', async () => { expect(await envoyer(async () => {})).toEqual(['', null]); });
  test('sans réseau : le texte reste, et l’écran dit pourquoi', async () => {
    expect(await envoyer(async () => { throw new Error('Failed to fetch'); })).toEqual(['Belle séance', 'Il faut le réseau pour envoyer ton commentaire.']);
  });
  test('refusé par la base : ce n’est pas une panne de réseau', async () => {
    expect(await envoyer(async () => { throw new Error('lien refusé'); })).toEqual(['Belle séance', 'Pas de lien dans un commentaire.']);
  });
});

describe('la page d’invitation', () => {
  function monde(utiliser) {
    const appels = [];
    const m = new Function('Donnees', 'montrer', 'Routeur', 'ouvrirEcranSocial', 'erreurSociale', 'oublierInvitationEnAttente', 'sortirDeLInvitation', 'ecran',
      'var invitation = null; function dessinerInvitation() { ecran(vueInvitation()); }' + extraire('vueInvitation') + extraire('rendreInvitation') +
      'return { ouvrir: rendreInvitation, vue: vueInvitation };')(
      { invitationLire: async () => ({ pseudo: 'leo', valide: !appels.length }), invitationUtiliser: async (j, c) => { appels.push(c); return utiliser(); } },
      () => {}, {}, () => {}, () => 'erreur', () => {}, () => {}, (v) => R().rendreInvitation(cible, v));
    return { m, appels };
  }
  test('relue après usage (synchronisation, retour dans l’app) : elle dit toujours « Demande envoyée »', async () => {
    const { m } = monde(async () => 'demande');
    await m.ouvrir('j'); await m.vue().surMutuel(); await m.ouvrir('j');
    expect(cible.textContent).toContain('Demande envoyée');
    expect(cible.textContent).not.toContain('ne marche plus');
  });
  test('deux touchers : un seul envoi, les boutons attendent', async () => {
    let finir; const { m, appels } = monde(() => new Promise((ok) => { finir = ok; }));
    await m.ouvrir('j');
    const p = m.vue().surMutuel(); m.vue().surSuivre();
    expect(document.getElementById('social-invitation-mutuel').disabled).toBe(true);
    finir('accepte'); await p;
    expect(appels).toEqual(['mutuel']);
    expect(cible.textContent).toContain('Tu suis leo');
  });
  test('un autre lien se lit normalement', async () => {
    const { m } = monde(async () => 'demande');
    await m.ouvrir('j'); await m.vue().surMutuel(); await m.ouvrir('k');
    expect(cible.textContent).toContain('ne marche plus');
  });
  test('une synchronisation de fond ne la remplace pas', () => { expect(extraire('ecranTenu')).toMatch(/!vues\.invitation\.hidden && !!invitation && invitation\.etat === 'ok'/); });
});

test('« Bloquer » : le premier toucher dit ce qui s’efface, le second bloque', () => {
  const sur = jest.fn();
  R().rendreFeuilleSignalement(cible, { titre: 't', etat: 'envoye', message: 'm', texteBloquer: 'Bloquer leo', confirmerBloquer: 'Bloquer leo : confirmer', effetBloquer: Social.EFFET_DU_BLOCAGE, surBloquer: sur });
  expect(Array.from(cible.querySelectorAll('button')).map((x) => x.textContent)).toEqual(['Bloquer leo']);   // L41 : « Fermer » est celui de la feuille commune
  const b = document.getElementById('signal-bloquer');
  b.click();
  expect(sur).not.toHaveBeenCalled();
  expect(cible.textContent).toMatch(/commentaires.*sont effacés, même si tu débloques ensuite/);
  b.click();
  expect(sur).toHaveBeenCalledTimes(1);
  expect(app.match(/Social\.EFFET_DU_BLOCAGE\b/g)).toHaveLength(2);
});
