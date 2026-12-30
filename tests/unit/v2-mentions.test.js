// 212 — Mentions légales, Confidentialité, Santé : trois pages, contact caché tant qu'il vaut le marqueur,
// case « 18 ans » obligatoire à l'inscription, pages câblées depuis Profil › À propos et le pied de l'inscription.
const fs = require('fs');
const path = require('path');
const M = require('../../v2/js/mentions.js');
const Profil = require('../../v2/js/profil.js');
const lire = (f) => fs.readFileSync(path.join(__dirname, '../../v2', f), 'utf8');

describe('212 — pages légales', () => {
  test('quatre pages : mentions, confidentialité, santé, crédits (218)', () => {
    expect(M.pages().map((p) => p.cle)).toEqual(['mentions', 'confidentialite', 'sante', 'credits']);
  });
  test('la ligne contact s’affiche dès que le contact est renseigné, jamais le marqueur', () => {
    expect(M.CONTACT).not.toBe(M.A_COMPLETER);
    expect(M.contactAffichable()).toBe(true);
    const txt = JSON.stringify(M.pages());
    expect(txt).not.toMatch(/À COMPLÉTER/);
    expect(M.page('mentions').blocs.some((b) => b.titre === 'Contact' && b.texte === M.CONTACT)).toBe(true);
  });
  test('les mentions disent l’éditeur, Cloudflare et Supabase UE', () => {
    const t = JSON.stringify(M.page('mentions'));
    expect(t).toMatch(/Aurélien Broucke, à titre personnel/);
    expect(t).toMatch(/Cloudflare/);
    expect(t).toMatch(/Irlande, eu-west-1/);
  });
  test('la confidentialité cite droits, CNIL, aucune revente', () => {
    const t = JSON.stringify(M.page('confidentialite'));
    ['CNIL', 'Aucune revente', 'Exporter mes données', 'supprimer ton compte'].forEach((m) => expect(t).toContain(m));
    expect(t).not.toContain('J’ai mal');      // 13/12/2026 : la fonction est retirée, le texte ne la cite plus
  });
  test('la santé : avis médical, 18 ans', () => {
    const t = M.page('sante').blocs[0].texte;
    expect(t).toMatch(/pas un avis médical/);
    expect(t).toMatch(/18 ans et plus/);
  });
});

describe('250 — « Lire mes notes » n’est décrite qu’une fois ouverte', () => {
  const config = require('../../v2/js/config.js');
  const avant = config.NOTES_IA_OUVERTE;
  afterEach(() => { config.NOTES_IA_OUVERTE = avant; });
  test('interrupteur éteint : ni le bloc de l’IA, ni « Lire mes notes », ni son chemin de retrait ; la ligne « Où » reste exacte (Demander au coach)', () => {
    config.NOTES_IA_OUVERTE = false;
    const t = JSON.stringify(M.page('confidentialite'));
    expect(t).not.toMatch(/Lire mes notes|L’IA :/);
    expect(t).toMatch(/Dans l’Union européenne \(Irlande\), sauf les e-mails \(juste en dessous\) et les mots d’entraînement de ce que tu écris à « Demander au coach » et à « Parler au coach »/);
    expect(t).toMatch(/par Resend, aux États-Unis/);
  });
  test('ce que TrainBase garde se dit dans les deux états, avec les mots de l’accord, jamais « sans ton nom »', () => {
    const A = require('../../v2/js/assistant.js');
    [false, true].forEach((ouvert) => {
      config.NOTES_IA_OUVERTE = ouvert;
      const t = M.page('confidentialite').blocs.map((b) => b.texte).join(' ');
      expect(t).toContain(A.CONSERVATION.questions);
      expect(t).toContain(A.CONSERVATION.compteur);
      expect(t).not.toMatch(/sans ton nom/);
    });
    expect(A.TEXTES.accord.flat().join('')).toContain('Tes questions sont gardées 30 jours chez TrainBase, sans lien avec ton compte, pour améliorer les réponses.');
    expect(JSON.stringify(M.page('suppression'))).toContain('le compteur de tes messages au coach');
  });
  test('les annonces par e-mail sont dites avant d’être envoyées : pourquoi, par qui, et comment les arrêter', () => {
    const texte = (cle, titre) => M.page(cle).blocs.find((b) => b.titre === titre).texte;
    expect(texte('confidentialite', 'Pourquoi')).toMatch(/nouveauté de TrainBase \(voir « Tes e-mails »\)/);
    expect(texte('confidentialite', 'Tes e-mails')).toMatch(/boîte Gmail \(Google\).*hors de l’Union européenne.*Réponds « stop »/);
    expect(texte('mentions', 'Envoi des e-mails')).toMatch(/Gmail \(Google\) pour les annonces/);
  });
  test('interrupteur allumé : le bloc de l’IA (ce qui part, à qui, combien de temps, jamais pour entraîner, base) et le retrait', () => {
    config.NOTES_IA_OUVERTE = true;
    const blocs = M.page('confidentialite').blocs;
    const titres = blocs.map((b) => b.titre);
    expect(titres.slice(titres.indexOf('Où'), titres.indexOf('Où') + 7)).toEqual(['Où', 'Tes e-mails', 'L’IA : ce qui part', 'L’IA : à qui', 'L’IA : combien de temps', 'L’IA : jamais pour entraîner', 'L’IA : sur quelle base']);
    const t = JSON.stringify(blocs);
    expect(t).toMatch(/Mon coach \(Parler au coach, Lire mes notes\)/);
    expect(t).toMatch(/sous 30 jours, et jusqu’à 2 ans/);
  });
});

describe('212 — inscription', () => {
  const OK = { pseudo: 'joseph_r', email: 'j@x.fr', mdp: 'motdepasse123', pseudoPris: false, age18: true };
  test('la case bloque l’inscription', () => {
    expect(Profil.manquesInscription(OK)).toEqual({});
    expect(Object.keys(Profil.manquesInscription(Object.assign({}, OK, { age18: false })))).toEqual(['age18']);
    expect(Object.keys(Profil.manquesInscription(Object.assign({}, OK, { age18: undefined })))).toEqual(['age18']);
  });
  test('câblage : deux entrées, une case, la ligne sous le bouton', () => {
    const html = lire('index.html'), app = lire('js/app.js'), sw = lire('service-worker.js');
    expect(html).toContain('id="champ-age18"');
    expect(html).toContain('/js/mentions.js');
    expect(sw).toContain('./js/mentions.js');
    expect(app).toMatch(/titre: 'MENTIONS'/);
    expect(app).toMatch(/surMentions: ouvrirMentions/);
    expect(lire('js/rendu.js')).toContain('En créant ton compte, tu acceptes les conditions décrites dans ');
  });
});

describe('271 — les crédits du mouvement en 3D (Profil › À propos › Crédits)', () => {
  const t = JSON.stringify(M.page('credits'));
  test('Z-Anatomy : attribution, lien, licence CC BY-SA 4.0 et son lien, modifications, partage à l’identique', () => {
    ['Z-Anatomy', 'Gauthier Kervyn', 'https://www.z-anatomy.com', 'BodyParts3D', 'CC BY-SA 4.0',
      'https://creativecommons.org/licenses/by-sa/4.0/', 'Modifications faites pour TrainBase', 'sous la même licence'].forEach((m) => expect([m, t.indexOf(m) >= 0]).toEqual([m, true]));
  });
  test('three.js : MIT, son avis de copyright et le texte de la licence (le même que vendor/LICENSE-three.txt)', () => {
    expect(t).toMatch(/three\.js \(r128 et r160\)/);
    expect(t).toMatch(/© 2010-2023 three\.js authors/);
    const blocs = M.page('credits').blocs;
    expect(blocs.some((b) => b.texte === M.LICENCE_THREE)).toBe(true);
    const norm = (x) => x.replace(/\s+/g, ' ').trim();
    expect(norm(M.LICENCE_THREE)).toBe(norm(fs.readFileSync(path.join(__dirname, '../../v2/vendor/LICENSE-three.txt'), 'utf8')));
  });
  test('les crédits du bonhomme restent en tête', () => {
    expect(M.page('credits').blocs[0].titre).toBe('Silhouettes du bonhomme des muscles');
  });
});
