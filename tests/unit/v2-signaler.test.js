/** @jest-environment node */
// 13/12/2026 — SIGNALER UN COMPTE (Google Play : signaler ET bloquer, dans l'app) et la recherche d'amis plafonnée (v2_160).
// La base ferme les tables ; l'app n'écrit que par la fonction `social_signaler`. Aucune séance n'est masquée, le signalé n'est
// jamais prévenu. Les motifs de l'app sont EXACTEMENT ceux que la base accepte.
const fs = require('fs');
const path = require('path');
global.self = global;
require('../../v2/js/modele.js');
const Social = require('../../v2/js/social.js');

const MOTIFS_BASE = ['contenu_choquant', 'harcelement', 'spam', 'autre'];   // CHECK de `signalements.motif` (v2_160)
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2/js', f), 'utf8');

describe('les motifs et les phrases', () => {
  test('les quatre motifs de la base, chacun avec son libellé, dans l’ordre de la maquette', () => {
    expect(Social.MOTIFS_SIGNALEMENT.map((m) => m.cle)).toEqual(MOTIFS_BASE);
    Social.MOTIFS_SIGNALEMENT.forEach((m) => expect(m.libelle.length).toBeGreaterThan(3));
  });
  test('le plafond du jour a sa phrase, toute autre erreur est une panne', () => {
    expect(Social.phraseDeRefusDeSignalement({ code: 'P0001', message: 'signalement_plafond' })).toBe(Social.PHRASES_SIGNALEMENT.plafond);
    expect(Social.phraseDeRefusDeSignalement({ message: 'fetch failed' })).toBe(Social.PHRASES_SIGNALEMENT.echec);
    expect(Social.phraseDeRefusDeSignalement(null)).toBe(Social.PHRASES_SIGNALEMENT.echec);
  });
  test('la recherche limitée se reconnaît à son message, rien d’autre', () => {
    expect(Social.rechercheLimitee({ message: 'recherche_limitee' })).toBe(true);
    expect(Social.rechercheLimitee({ message: 'fetch failed' })).toBe(false);
    expect(Social.rechercheLimitee(null)).toBe(false);
  });
  test('la phrase d’envoi dit qu’on peut bloquer, sans prévenir le signalé', () => {
    expect(Social.PHRASES_SIGNALEMENT.envoye).toMatch(/bloquer/);
    expect(Social.PHRASES_SIGNALEMENT.envoye).not.toMatch(/prévenu|masqu/);
  });
});

describe('Donnees.socialSignaler : une écriture par la fonction de la base', () => {
  function donnees(erreur) {
    const appels = [];
    global.THClient = { obtenir: () => ({ rpc: (nom, args) => { appels.push({ nom, args }); return Promise.resolve({ data: 'ok', error: erreur || null }); } }) };
    let D;
    jest.isolateModules(() => { D = require('../../v2/js/donnees.js'); });
    return { D, appels };
  }
  afterEach(() => { delete global.THClient; });
  test('appelle social_signaler avec le pseudo, le motif et le mot', async () => {
    const { D, appels } = donnees();
    expect(await D.socialSignaler('marco_sbd', 'harcelement', 'insultes')).toBe(true);
    expect(appels).toEqual([{ nom: 'social_signaler', args: { p_pseudo: 'marco_sbd', p_motif: 'harcelement', p_mot: 'insultes' } }]);
  });
  test('un mot vide part en null ; une erreur de la base remonte', async () => {
    const a = donnees();
    await a.D.socialSignaler('x', 'spam', '');
    expect(a.appels[0].args.p_mot).toBe(null);
    const b = donnees({ code: 'P0001', message: 'signalement_plafond' });
    await expect(b.D.socialSignaler('x', 'spam')).rejects.toMatchObject({ message: 'signalement_plafond' });
  });
});

describe('câblage de l’écran', () => {
  test('le menu du profil porte « Signaler » (jamais pour soi) à côté de « Bloquer »', () => {
    const app = lire('app.js');
    expect(app).toMatch(/if \(cercle !== Social\.MOI\) menu\.push\(\{ geste: 'signaler', texte: 'Signaler'/);
    expect(app).toMatch(/geste: 'bloquer', texte: 'Bloquer'/);
  });
  test('la recherche dit « doucement » au lieu d’une panne quand la base la limite', () => {
    expect(lire('app.js')).toMatch(/Social\.rechercheLimitee\(e\) \? Social\.PHRASES_SIGNALEMENT\.rechercheLimitee/);
  });
});
