// tests/unit/v2-social-activite-invitation.test.js — Activité, lien d'invitation, routes (social B, 20/12/2026).
const Social = require('../../v2/js/social.js');
const R = require('../../v2/js/routeur.js');

const JETON = '0123456789abcdef0123456789abcdef';

describe('Activité — les lignes', () => {
  const brut = [
    { genre: 'demande', user_id: 'a', pseudo: 'alizee', quand: '2026-12-20T08:00:00Z', non_lu: true },
    { genre: 'demande_lien', user_id: 'b', pseudo: 'leo', quand: '2026-12-20T07:00:00Z', non_lu: true },
    { genre: 'commentaire', user_id: 'c', pseudo: 'joseph', session_id: 's1', titre: 'Haut A', texte: 'Belle séance', non_lu: false },
    { genre: 'reaction', user_id: 'd', pseudo: 'melanie', session_id: 's1', titre: 'Haut A' },
    { genre: 'reponse', user_id: 'e', pseudo: 'zoe', session_id: 's1', texte: 'Merci' },
    { genre: 'abonne', user_id: 'f', pseudo: 'max' },
    { genre: 'inconnu', user_id: 'g', pseudo: 'x' },
    { genre: 'abonne', user_id: 'h' },
  ];
  const r = Social.lignesDActivite(brut);
  test('un genre inconnu ou sans pseudo est écarté', () => {
    expect(r.lignes.map(l => l.pseudo)).toEqual(['alizee', 'leo', 'joseph', 'melanie', 'zoe', 'max']);
  });
  test('seules les demandes portent Accepter/Refuser', () => {
    expect(r.lignes.map(l => l.demande)).toEqual([true, true, false, false, false, false]);
  });
  test('les phrases sont celles de la maquette', () => {
    expect(r.lignes[0].phrase).toBe('veut te suivre');
    expect(r.lignes[1].phrase).toBe('s’est inscrit avec ton lien et veut te suivre');
    expect(r.lignes[2].phrase).toContain('a commenté ta séance Haut A');
    expect(r.lignes[2].phrase).toContain('Belle séance');
    expect(r.lignes[3].phrase).toContain('Force à toi');
    expect(r.lignes[4].phrase).toContain('a répondu à ton commentaire');
    expect(r.lignes[5].phrase).toBe('te suit maintenant');
  });
  test('le nombre de non lues = le point de la cloche, jamais un compte d’absences', () => {
    expect(r.nonLues).toBe(2);
    expect(Social.lignesDActivite(null)).toEqual({ lignes: [], nonLues: 0 });
  });
});

describe('Lien d’invitation et routes', () => {
  test('le lien porte le jeton, sans double barre', () => {
    expect(Social.lienDeLInvitation('https://sbd-hub.pages.dev/', JETON)).toBe('https://sbd-hub.pages.dev/i/' + JETON);
  });
  test('/i/<jeton> ouvre l’invitation ; un jeton mal formé retombe sur le fil', () => {
    const ok = R.analyser('/i/' + JETON);
    expect(ok.vue).toBe(R.INVITATION);
    expect(ok.params.jeton).toBe(JETON);
    expect(R.analyser('/i/zzz').vue).not.toBe(R.INVITATION);
  });
  test('l’Activité a sa route', () => {
    expect(R.analyser('/jeu/activite').vue).toBe(R.ACTIVITE);
  });
});

// 20/12/2026 — le lien d'invitation d'un compte NEUF : l'entrée posait le questionnaire (ou « Première synchronisation… ») sans passer
// par `rendreRoute`, où la page d'invitation était servie : le jeton restait en attente, jamais présenté (constaté sur une vraie personne).
describe('Invitation à l’entrée — une seule porte, avant le questionnaire', () => {
  const fs = require('fs'), path = require('path');
  const app = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
  const corps = (nom) => { const i = app.indexOf('function ' + nom + '('); return app.slice(i, app.indexOf('\n  }\n', i)); };
  test('l’entrée sert l’invitation en attente AVANT le questionnaire', () => {
    const e = corps('entrerVraiment');
    expect(e.indexOf('invitationEnAttente()')).toBeGreaterThan(-1);
    expect(e.indexOf('invitationEnAttente()')).toBeLessThan(e.indexOf('ouvrirQuestionnaireSiDu()'));
  });
  test('plus de seconde porte dans rendreRoute (pas de doublon)', () => {
    expect(corps('rendreRoute')).not.toMatch(/invitationEnAttente\(\)/);
  });
  // 23/12/2026 (revue des écrans, F13) — app fermée et pas de compte connecté : le démarrage allait à la connexion sans garder le jeton,
  // le lien reçu ne menait donc nulle part. `garderLInvitation` est jouée telle qu'elle est écrite dans app.js.
  test('lien ouvert sans session : le jeton est gardé, et relu après la connexion', () => {
    const range = {};
    const racine = { localStorage: { setItem: (k, v) => { range[k] = v; }, getItem: (k) => range[k] || null } };
    const fn = (nom) => 'function ' + nom + corps(nom).slice(('function ' + nom).length) + '\n}';
    const cle = app.match(/var CLE_INVITATION_EN_ATTENTE = '[^']+';/)[0];
    const f = new Function('racine', 'Routeur', cle + fn('invitationEnAttente') + fn('garderLInvitation') +
      'return { garder: garderLInvitation, lire: invitationEnAttente };')(racine, R);
    f.garder(R.analyser('/jeu/fil'));
    expect(f.lire()).toBe(null);
    f.garder(R.analyser('/i/' + JETON));
    expect(f.lire()).toBe(JETON);
  });
  test('les deux portes vers la connexion gardent le jeton AVANT de corriger l’adresse', () => {
    const d = corps('demarrerApp'), sansSession = d.slice(d.indexOf('Routeur.analyser(racine.location.pathname)'));
    expect(sansSession.indexOf('garderLInvitation(entree)')).toBeGreaterThan(-1);
    expect(sansSession.indexOf('garderLInvitation(entree)')).toBeLessThan(sansSession.indexOf('allerA('));
    expect(corps('rendreRoute')).toMatch(/garderLInvitation\(route\);[\s\S]{0,200}allerA\(Routeur\.CONNEXION/);
  });
  test('le questionnaire ne prend pas l’écran tant que la page d’invitation est ouverte, et la sortie le rend', () => {
    expect(corps('ouvrirQuestionnaireSiDu')).toMatch(/ecranCourant === 'invitation' && invitation/);
    const s = corps('sortirDeLInvitation');
    expect(s.indexOf('invitation = null')).toBeLessThan(s.indexOf('ouvrirQuestionnaireSiDu()'));
  });
});

// 21/12/2026 — social C : Découvrir et le choix de l'invité (Mutuel / Seulement suivre / Plus tard).
describe('Découvrir et choix de l’invité', () => {
  const fs = require('fs'), path = require('path');
  const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
  test('la demande « mutuelle » se lit et porte Accepter/Refuser', () => {
    const r = Social.lignesDActivite([{ genre: 'demande_lien_mutuel', user_id: 'b', pseudo: 'leo', non_lu: true }]);
    expect(r.lignes).toHaveLength(1);
    expect(r.lignes[0].demande).toBe(true);
    expect(r.lignes[0].phrase).toBe('s\u2019est inscrit avec ton lien, veut te suivre et que tu le suives');
  });
  test('Découvrir a sa route, sous le social', () => {
    expect(R.analyser('/jeu/decouvrir').vue).toBe(R.DECOUVRIR);
    expect(R.SOUS_SOCIAL[R.DECOUVRIR]).toBe(true);
  });
  test('la page d’invitation offre Mutuel, Seulement suivre, Plus tard', () => {
    const rendu = lire('v2/js/rendu.js');
    ['social-invitation-mutuel', 'social-invitation-suivre', 'social-invitation-plus-tard'].forEach(id => expect(rendu).toContain(id));
  });
  test('le choix part à la base ; seuls « mutuel » et « suivre » existent', () => {
    const d = lire('v2/js/donnees.js');
    expect(d).toMatch(/p_choix: choix === 'mutuel' \? 'mutuel' : 'suivre'/);
  });
  test('la migration v2_166 existe et couvre les cinq objets', () => {
    const sql = lire('v2-atelier/migrations-proposees/v2_166_social_decouvrir_et_choix_invitation.sql');
    ['suivre_en_retour', 'abonnements_apres_accord', 'invitation_utiliser', 'social_activite', 'social_decouvrir'].forEach(n => expect(sql).toContain(n));
  });
  test('Découvrir ne lit aucun champ de performance', () => {
    const sql = lire('v2-atelier/migrations-proposees/v2_166_social_decouvrir_et_choix_invitation.sql');
    const i = sql.indexOf('FUNCTION social_decouvrir');
    expect(sql.slice(i)).not.toMatch(/tonnage|volume|record|niveau|serie_jeu|poids/i);
  });
});

// 23/12/2026 — social D : Confidentialité (ce qu'un inconnu voit dans Découvrir) et le niveau retiré aux inconnus.
describe('Confidentialité — l’aperçu pour les inconnus', () => {
  const fs = require('fs'), path = require('path');
  const Profil = require('../../v2/js/profil.js');
  const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
  test('le défaut est le résumé ; une clé inconnue se lit résumé', () => {
    expect(Profil.apercuInconnusDe({})).toBe('resume');
    expect(Profil.apercuInconnusDe({ apercu_inconnus: 'tout' })).toBe('resume');
    expect(Profil.apercuInconnusDe({ apercu_inconnus: 'charge' })).toBe('charge');
  });
  test('seules les trois clés du CHECK partent à la base', () => {
    expect(Profil.APERCUS_INCONNUS.map(a => a.cle)).toEqual(['resume', 'exercices', 'charge']);
    expect(Profil.champsEcrits({ apercu_inconnus: 'exercices' }).apercu_inconnus).toBe('exercices');
    expect(Profil.champsEcrits({ apercu_inconnus: 'tout' })).not.toHaveProperty('apercu_inconnus');
  });
  test('la colonne est facultative côté app et la migration porte le même CHECK', () => {
    expect(lire('v2/js/donnees.js')).toMatch(/COLONNES_FACULTATIVES = \[[^\]]*'apercu_inconnus'/);
    const sql = lire('v2-atelier/migrations-proposees/v2_167_social_confidentialite_apercu.sql');
    expect(sql).toContain("CHECK (apercu_inconnus IN ('resume', 'exercices', 'charge'))");
  });
  test('un inconnu ne voit plus le niveau : profil et recherche', () => {
    const sql = lire('v2-atelier/migrations-proposees/v2_167_social_confidentialite_apercu.sql');
    expect(sql.match(/a\.statut = 'accepte'/g).length).toBeGreaterThanOrEqual(3);
  });
  test('Découvrir : une carte par personne, la charge seulement au niveau « charge », jamais le nombre de séries', () => {
    const sql = lire('v2-atelier/migrations-proposees/v2_167_social_confidentialite_apercu.sql');
    const i = sql.indexOf('CREATE FUNCTION public.social_decouvrir');
    const corps = sql.slice(i, sql.indexOf('DO $c$'));
    expect(corps).toContain('DISTINCT ON (s.user_id)');
    expect(corps).toContain("p.apercu_inconnus = 'charge'");
    expect(corps).not.toMatch(/count\(\*\)|nb_series|tonnage|rpe|ressenti/i);
  });
});

// 23/12/2026 — social E : « Signaler » un commentaire (Google Play : le contenu des utilisateurs se signale dans l'app).
describe('Signaler un commentaire', () => {
  const fs = require('fs'), path = require('path');
  const lire = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
  test('le client n’envoie que l’identifiant du commentaire : le texte est copié par le serveur', () => {
    const app = lire('v2/js/app.js');
    expect(app).toMatch(/Donnees\.socialSignalerCommentaire\(com\.id, etat\.choisi, etat\.mot\)/);
    expect(lire('v2/js/donnees.js')).toMatch(/rpc\('social_signaler_commentaire', \{ p_commentaire: id, p_motif: motif, p_mot: mot \|\| null \}\)/);
    expect(Social.motDeSignalementDeCommentaire).toBeUndefined();
  });
  test('seul le commentaire d’un autre se signale ; la feuille est celle du compte (une seule)', () => {
    const app = lire('v2/js/app.js');
    expect(app).toMatch(/surSignaler: x\.mien \? null : function/);
    expect((app.match(/function ouvrirFeuilleSignalement\(/g) || []).length).toBe(1);
    expect(lire('v2/js/rendu.js')).toMatch(/c\.surSignaler\) pied\.appendChild\(boutonSocial\('Signaler'/);
  });
});
