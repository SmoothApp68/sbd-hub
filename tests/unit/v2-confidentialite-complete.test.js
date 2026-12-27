// 23/12/2026 (IAP-12) — la page Confidentialité dit TOUT ce qui est enregistré. Chaque table de la base est ici, avec les mots de la page qui la disent,
// ou la raison pour laquelle elle ne porte rien sur la personne. Une table neuve (lue par l'app ou créée par une migration) fait échouer ce test.
const fs = require('fs'), path = require('path');
const config = require('../../v2/js/config.js');
const M = require('../../v2/js/mentions.js');
const RACINE = path.join(__dirname, '../..');
const DITES = {
  profiles: 'Ton compte', sessions: 'tes séances', sets: 'leurs séries', routines: 'tes routines', routine_exercises: 'tes routines', routine_sets: 'tes routines',
  salles_perso: 'ta salle si tu la choisis', salles_ajoutees: 'les salles que tu ajoutes ou signales', salles_signalements: 'les salles que tu ajoutes ou signales',
  semaine_choix: 'tes routines', blocs: 'ce que le coach a prévu', predictions: 'ce que le coach a prévu', user_exercise_model: 'ce que le coach a prévu',
  zones_exercice: 'ce que le coach a prévu', modes_exercice: 'ce que le coach a prévu', alias_exercice: 'tes notes d’exercice', objectifs: 'tes objectifs', records: 'tes records', insolites: 'tes succès',
  scores_force: 'tes records', body_weight_log: 'tes pesées', body_measurements: 'tes mesures du corps', abonnements: 'tes relations dans le jeu', invitations: 'lien d’invitation',
  guildes: 'la guilde', guilde_membres: 'la guilde', guilde_invitations: 'la guilde', guilde_defis: 'la guilde', guilde_scores: 'la guilde',
  groupes: 'groupe de séance', groupe_membres: 'groupe de séance', groupe_invitations: 'groupe de séance', groupe_recaps: 'groupe de séance', groupe_messages: 'messages au groupe de séance',
  commentaires: 'commentaires', reactions_seance: 'réactions', signalements: 'signalements', blocages: 'blocages', seance_photos: 'photos, selfies et vidéos',
  assistant_questions: 'Tes questions sont gardées', assistant_quota: 'Le nombre de messages', erreurs_client: 'erreurs techniques', retours_testeurs: 'les retours que tu nous envoies',
  liste_attente: 'Sans compte, tu peux laisser ton adresse e-mail',
  widget_apercu: 'l’aperçu de la séance qui t’attend', push_abonnements: 'l’adresse d’envoi', notifs_reglages: 'les réglages de tes notifications', notifs_file: 'notifications'
};
const SANS_PERSONNE = {
  exercises: 'le catalogue', exercise_alias: 'le catalogue', notifs_types: 'les textes des notifications', push_config: 'un réglage du serveur', notifs_erreurs: 'des erreurs du serveur',
  limite_recherches: 'un compteur d’une minute contre les abus'
};
describe('IAP-12 — la page Confidentialité dit tout ce qui est enregistré', () => {
  const avant = config.PUSH_VAPID_PUBLIQUE;
  beforeAll(() => { config.PUSH_VAPID_PUBLIQUE = 'x'; });
  afterAll(() => { config.PUSH_VAPID_PUBLIQUE = avant; });
  const texte = () => M.page('confidentialite').blocs.map((b) => b.titre + ' ' + b.texte).join('\n');
  test.each(Object.entries(DITES))('%s : « %s »', (table, mots) => { expect(texte()).toContain(mots); });
  test('toute table lue par l’app ou créée par une migration est classée ici', () => {
    const vues = new Set();
    fs.readdirSync(path.join(RACINE, 'v2/js')).filter((f) => f.endsWith('.js')).forEach((f) => {
      const s = fs.readFileSync(path.join(RACINE, 'v2/js', f), 'utf8');
      // `storage.from('seances')` est un dossier de fichiers, pas une table : les photos et vidéos, dites avec `seance_photos`.
      for (const m of s.matchAll(/(storage\s*)?\.from\('([a-z_]+)'\)/g)) if (!m[1] && m[2] !== 'seances') vues.add(m[2]);
    });
    const dossier = path.join(RACINE, 'v2-atelier/migrations-proposees');
    fs.readdirSync(dossier).filter((f) => f.endsWith('.sql')).forEach((f) => {
      for (const m of fs.readFileSync(path.join(dossier, f), 'utf8').matchAll(/create table (?:if not exists )?(?:public\.)?([a-z_]+)\s*\(/gi)) vues.add(m[1].toLowerCase());
    });
    expect(vues.size).toBeGreaterThan(30);
    expect([...vues].filter((t) => !DITES[t] && !SANS_PERSONNE[t])).toEqual([]);
  });
  test('chaque service d’envoi accepté par le pont est nommé', () => {
    const pont = fs.readFileSync(path.join(RACINE, 'functions/api/push.js'), 'utf8');
    const hotes = /HOTES_PERMIS = '([^']+)'/.exec(pont)[1];
    const noms = { googleapis: 'Google', mozilla: 'Mozilla', apple: 'Apple', windows: 'Microsoft' };
    const vus = [...hotes.matchAll(/([a-z]+)\\\\\.com/g)].map((m) => m[1]);
    expect(vus.length).toBeGreaterThan(3);
    vus.forEach((h) => { expect(noms[h]).toBeDefined(); expect(texte()).toContain(noms[h]); });
  });
});
