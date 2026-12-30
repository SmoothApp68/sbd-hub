// v2/js/auth.js — connexion, inscription, mot de passe.
//
// Trois champs à l'inscription — pseudo, e-mail, mot de passe — et rien d'autre
// (ECRAN-PROFIL-V1 §3.1). Le profil se remplit APRÈS, à son rythme : « chaque
// question posée avant la première séance est un obstacle ».
//
// Hors périmètre, et écarté avec ses raisons (§3.3) : Google, Apple, magic link
// — cinq utilisateurs connus, tous avec un mot de passe, donc une dépendance
// pour zéro besoin. Comptes anonymes : toujours hors périmètre.

(function (racine) {
  'use strict';

  function client() { return racine.THClient.obtenir(); }

  // ── SONDE SYNCHRONE — ce que le jeton persisté dit, SANS aucun réseau ─────
  //
  // `getSession()` du SDK lit bien le stockage, mais si l'access token est
  // périmé il tente un RAFRAÎCHISSEMENT réseau avant de répondre. Hors réseau,
  // ce rafraîchissement ne répond pas : `demarrer()` l'attendait, et l'écran
  // restait NOIR alors que toutes les données étaient sur l'appareil.
  //
  // Reproduit au banc, serveur arrêté pour de bon : la coquille est servie par
  // le service worker — scripts chargés, CSS appliqué — et AUCUNE section n'est
  // affichée. Le service worker n'était pas en cause.
  //
  // C'est exactement la leçon du v1 (CLAUDE.md §9, garde D-B) : la décision
  // d'afficher vient d'une sonde SYNCHRONE sur le jeton en localStorage, jamais
  // d'un appel réseau. Un `getSession` qui ne répond pas ne doit rien décider.
  function sessionPersistee() {
    try {
      var brut = racine.localStorage.getItem(racine.THClient.CLE_AUTH);
      if (!brut) return null;
      var j = JSON.parse(brut);
      // Selon les versions, supabase-js écrit la session à plat ou sous
      // `currentSession`. On accepte les deux plutôt que de parier sur une.
      var sess = (j && j.currentSession) || j;
      var u = sess && sess.user;
      // SANS IDENTIFIANT, PAS DE SESSION. `garantirProprietaire` vide le cache
      // quand le `userId` ne correspond pas — et un `userId` indéfini ne
      // correspond à rien. Rendre une session sans id effacerait les données
      // qu'on cherche justement à afficher.
      if (!u || !u.id) return null;
      return { user: { id: u.id, email: u.email || null }, persistee: true };
    } catch (e) {
      // localStorage indisponible (mode privé, stockage bloqué) : on ne sait
      // pas, donc on n'affirme pas.
      return null;
    }
  }
  // 29/12/2026 — À QUEL COMPTE EST LE TÉLÉPHONE ? L'identifiant ; `null` : la clé n'y est plus, quelqu'un a quitté ; `undefined` : illisible, on ne sait pas.
  function estCleDeSession(cle) { return cle === racine.THClient.CLE_AUTH; }
  function compteDuTelephone() {
    try { if (racine.localStorage.getItem(racine.THClient.CLE_AUTH) === null) return null; }
    catch (e) { return undefined; }
    var s = sessionPersistee();
    return s ? s.user.id : undefined;
  }

  // ── 138 — « IPHONE, HORS DE L'APP » (ECRAN-PROFIL §3.5, audit iPhone I-03 et I-05) ──────────────────────
  //
  // Une seule fonction décide si l'app dit comment l'installer : un appareil Apple tactile, dans un navigateur
  // (Safari, le navigateur interne de Gmail…), pas dans l'app installée. Safari efface les données d'un site non
  // installé qu'on n'ouvre pas pendant 7 jours, et un lien d'e-mail n'ouvre jamais l'app installée.
  //
  // PURE : `nav` (`navigator`) et `matchMedia` sont injectés, rien n'est lu sur `window`.
  //   · Apple tactile : `iPhone|iPad|iPod` dans l'agent, OU `MacIntel` avec plus d'un point de contact (un iPad récent
  //     se présente comme un Mac ; un Mac sans écran tactile n'en a pas).
  //   · installée : `navigator.standalone === true` (Safari) OU `display-mode: standalone` (le manifeste).
  // Android et ordinateur : toujours faux.
  function estAppleTactile(nav) {
    return !!nav && (/iPhone|iPad|iPod/.test(String(nav.userAgent || '')) || (nav.platform === 'MacIntel' && Number(nav.maxTouchPoints) > 1));
  }
  function iphoneHorsApp(nav, matchMedia) {
    if (!estAppleTactile(nav)) return false;
    if (nav.standalone === true) return false;
    try { if (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) return false; }
    catch (e) { /* la requête n'existe pas : on ne sait pas, on ne dit pas « installée » */ }
    return true;
  }

  // Les phrases de ECRAN-PROFIL §3.5, au mot près : UN SEUL ENDROIT (les six écrans les lisent ici).
  var PHRASES_IPHONE = {
    connexion: { quoi: 'Sur iPhone, installe TrainBase d’abord.', sujet: 'Puis ouvre-le depuis ton écran d’accueil et connecte-toi là.' },
    // 29/12/2026 — une invitation bonne : elle est gardée ici, dans le navigateur, et l'app installée ne la voit pas. Le compte d'abord.
    invite: { quoi: 'Sur iPhone, commence ici.', sujet: 'Crée ton compte ou connecte-toi sur cette page. Ensuite, ouvre Programme : tu y verras comment mettre TrainBase sur ton écran d’accueil. Tu t’y connecteras une fois de plus, avec le même e-mail.' },
    feuille: {
      titre: 'Installer TrainBase sur ton iPhone',
      // F23 (24/12/2026) — Partager change de place selon la version : à l'écran (jusqu'à iOS 18, et dans deux des trois dispositions d'iOS 26),
      // derrière « ••• » à droite de l'adresse (iOS 26), derrière les trois traits à gauche (iOS 27). La phrase vaut pour les trois.
      etapes: ['Ouvre le menu à côté de l’adresse, puis touche Partager. Si Partager est déjà à l’écran, touche-le.',
        'Fais défiler, déplie la liste s’il le faut, puis touche « Sur l’écran d’accueil ».',
        'Touche « Ajouter », puis ouvre TrainBase depuis son icône et connecte-toi.'],
      sept: 'Dans Safari, l’iPhone efface les données d’un site qu’on n’ouvre pas pendant 7 jours. Installé, TrainBase garde tes séances.'
    },
    saisie: { quoi: 'Tu utilises TrainBase dans Safari.', sujet: 'Installé, il garde tes séances : Safari efface un site qu’on n’ouvre pas pendant 7 jours.' },
    motDePasse: { quoi: 'Ton mot de passe est changé.', sujet: 'Ouvre TrainBase depuis ton écran d’accueil et connecte-toi avec le nouveau.' },
    ligne: 'Installer sur l’écran d’accueil'
  };

  async function sessionCourante() {
    var r = await client().auth.getSession();
    return (r && r.data && r.data.session) || null;
  }

  // ── L'inscription ────────────────────────────────────────────────────────
  //
  // ⚠️ CE QUI REVIENT DÉPEND D'UN RÉGLAGE DE PROJET, PAS DU CODE. Si la
  // confirmation d'e-mail est exigée, `signUp` rend un `user` SANS session et
  // il faut passer par la boîte mail ; sinon il rend les deux et on entre tout
  // de suite. On rend donc les deux et l'appelant décide — plutôt que de parier
  // sur un réglage qu'on ne contrôle pas d'ici.
  //
  // La spec tranche par ailleurs que la confirmation NE DOIT PAS BLOQUER la
  // première séance (§3.3) : si ce réglage est un jour activé, c'est là qu'il
  // faudra revenir, pas dans l'écran.
  //
  // 59-4 — `retour` : l'adresse où ramène le lien de confirmation, s'il y en a
  // un. Construite par l'appelant depuis l'origine de la page, comme pour la
  // réinitialisation — jamais en dur. Sans elle, le lien ramenait à l'« adresse
  // du site » réglée sur le projet, qui peut viser une app qui n'existe plus.
  //
  // 60-3b — `pseudo` : LE PSEUDO VOYAGE AVEC LE COMPTE. La confirmation d'e-mail est activée sur
  // le projet : le lien s'ouvre souvent dans une AUTRE page, où la mémoire de l'inscription
  // (`pseudoAInscrire`, `app.js`) n'existe plus. Le pseudo est donc déposé dans les données du
  // compte (`options.data.pseudo` → `user_metadata.pseudo`), d'où la création de la ligne de
  // profil le reprend (ECRAN-PROFIL §3.1). L'appelant le donne DÉJÀ NORMALISÉ
  // (`Profil.normaliserPseudo`, une seule fonction) ; vide, il n'est pas déposé. `emailRedirectTo`
  // est inchangé.
  //
  // 247 — `captchaToken` : le jeton Turnstile, quand le captcha est actif ; sans jeton (clé de site vide), AUCUNE
  // option vide n'est envoyée : l'appel est identique à celui d'avant.
  async function inscrire(email, motDePasse, retour, pseudo, captchaToken, invitation) {
    var options = {};
    if (retour) options.emailRedirectTo = retour;
    if (typeof pseudo === 'string' && pseudo) options.data = { pseudo: pseudo };
    // 26/12/2026 — le jeton de l'invitation part avec le compte : le serveur le lit avant de créer (`avant_creation_de_compte`).
    if (invitation) options.data = Object.assign({}, options.data, { invitation: invitation });
    if (captchaToken) options.captchaToken = captchaToken;
    var r = await client().auth.signUp({ email: email, password: motDePasse,
      options: options.emailRedirectTo || options.data || options.captchaToken ? options : undefined });
    if (r.error) throw r.error;
    return { session: (r.data && r.data.session) || null, user: (r.data && r.data.user) || null };
  }

  // Le lien de réinitialisation ramène sur l'app avec une session de
  // récupération ouverte : c'est le profil, et sa ligne « Mot de passe », qui
  // terminent le geste. Pas d'écran de plus pour une étape qu'un écran existant
  // sait déjà faire.
  async function reinitialiser(email, retour, captchaToken) {
    var options = {};
    if (retour) options.redirectTo = retour;
    if (captchaToken) options.captchaToken = captchaToken;   // 247
    var r = await client().auth.resetPasswordForEmail(email, retour || captchaToken ? options : undefined);
    if (r && r.error) throw r.error;
  }

  // Promis à l'inscription : « Tu le changeras depuis ton profil. »
  async function changerMotDePasse(motDePasse) {
    var r = await client().auth.updateUser({ password: motDePasse });
    if (r.error) throw r.error;
  }

  async function connecter(email, motDePasse, captchaToken) {
    var identifiants = { email: email, password: motDePasse };
    if (captchaToken) identifiants.options = { captchaToken: captchaToken };   // 247
    var r = await client().auth.signInWithPassword(identifiants);
    if (r.error) throw r.error;
    return r.data.session;
  }

  // ⚠️ LE JETON PART MÊME HORS LIGNE (59-2). `signOut()` révoque la session
  // côté serveur PUIS l'efface localement — mais si le serveur ne répond pas
  // (hors ligne, coupure), le SDK rend l'erreur SANS rien effacer, et cela
  // vaut aussi pour `signOut({ scope: 'local' })` (supabase-js 2.105.1 :
  // `_signOut` rend l'erreur réseau avant `_removeSession`). Le jeton restait
  // alors dans le stockage, et l'app se rouvrait connectée.
  //
  // On efface donc la session LOCALE nous-mêmes quand le serveur n'a pas pu :
  // le rafraîchissement automatique s'arrête (sinon il réécrirait le jeton),
  // puis les clés du jeton partent. Le SDK relit la session dans le stockage à
  // chaque appel (`__loadSession`) : sans la clé, il n'y a plus de session.
  // L'erreur est rendue (`{ local: true, erreur }`), jamais levée : quitter
  // n'échoue pas.
  async function oublierSessionLocale() {
    try { await client().auth.stopAutoRefresh(); } catch (e) { /* déjà arrêté */ }
    try {
      var cle = racine.THClient.CLE_AUTH;
      [cle, cle + '-code-verifier', cle + '-user'].forEach(function (k) { racine.localStorage.removeItem(k); });
    } catch (e) { /* stockage fermé : rien à retirer */ }
  }

  // 23/12/2026 — LA PORTÉE : « Quitter » ferme la session de CET appareil (`local`) ; sans la préciser, le SDK révoque
  // TOUTES les sessions du compte (`global`) et quitter sur le téléphone déconnectait aussi l'autre appareil (constaté
  // sur le compte du relecteur de Google : deux fenêtres, une déconnexion). Seule la suppression du compte demande
  // `global` : le compte n'existe plus.
  async function deconnecter(options) {
    var r;
    var portee = options && options.portee === 'global' ? 'global' : 'local';
    try { r = await client().auth.signOut({ scope: portee }); }
    catch (e) { r = { error: e }; }
    if (r && r.error) {
      await oublierSessionLocale();
      return { local: true, erreur: r.error };
    }
    return { local: false, erreur: null };
  }

  // Rejoue l'état d'authentification à chaque changement (connexion, refresh,
  // déconnexion), y compris au retour d'arrière-plan sur Android.
  // 70 — l'ÉVÉNEMENT passe avec la session : `PASSWORD_RECOVERY` (arrivé par un
  // lien de récupération) ouvre la feuille du mot de passe, et rien d'autre ne
  // le dit.
  function surChangement(rappel) {
    client().auth.onAuthStateChange(function (evenement, session) { rappel(session || null, evenement || null); });
  }

  // 70 — L'INSCRIPTION DIT TOUJOURS LA MÊME CHOSE. Avec la confirmation d'e-mail,
  // `signUp` rend un utilisateur sans session pour une adresse neuve ; pour une
  // adresse DÉJÀ inscrite, Supabase se tait exprès (un utilisateur masqué, ou
  // rien) et n'envoie aucun mail. Les deux réponses ne se distinguent donc
  // jamais ici : sans session, une seule phrase, qui dit quoi faire dans les deux
  // cas sans révéler qui est inscrit. Avec une session, on entre : pas de phrase.
  //
  // 16/11/2026 — LE CODE REMPLACE LE LIEN (ECRAN-PROFIL §5.6) : le mail porte un code à usage unique, saisi dans l'app
  // (l'aperçu d'un client mail consomme un lien ; un lien n'ouvre jamais l'app installée). La phrase dit où entrer le code.
  var PHRASE_INSCRIPTION = 'Si l\'adresse est nouvelle, un code vient de partir : entre-le ici. ' +
    'Si tu as déjà un compte avec cette adresse, aucun mail ne part : utilise « Mot de passe oublié ? ».';
  function phraseInscription(r) {
    return r && r.session ? null : PHRASE_INSCRIPTION;
  }

  // ── 16/11/2026 — LE CODE PAR E-MAIL (ECRAN-PROFIL §5.6) ───────────────────────────────────────────────
  //
  // Réinitialisation ET confirmation d'inscription : `verifyOtp` (récupération : `recovery`, qui émet
  // `PASSWORD_RECOVERY` — le MÊME chemin que le lien ; inscription : `email`, qui émet `SIGNED_IN`). La longueur du
  // code est un réglage Supabase (6 par défaut) : de 6 à 10 chiffres sont acceptés ; espaces et tirets collés s'ignorent.
  var CODE_MIN = 6, CODE_MAX = 10;
  var DELAI_RENVOI_S = 60;
  var PHRASE_CODE_ENVOYE = 'Si un compte existe pour cette adresse, un code vient de partir.';
  var PHRASE_CODE_FAUX = 'Ce code ne marche pas ou a expiré. Vérifie-le, ou demande-en un autre.';
  var PHRASE_CODE_TROP = 'Attends une minute avant de redemander un code.';

  function nettoyerCode(texte) {
    return String(texte == null ? '' : texte).replace(/\D/g, '').slice(0, CODE_MAX);
  }
  function codePret(texte) {
    var n = nettoyerCode(texte).length;
    return n >= CODE_MIN && n <= CODE_MAX;
  }

  async function verifierCode(email, code, genre) {
    var r = await client().auth.verifyOtp({ email: email, token: nettoyerCode(code),
      type: genre === 'recuperation' ? 'recovery' : 'email' });
    if (r.error) throw r.error;
    return { session: (r.data && r.data.session) || null, user: (r.data && r.data.user) || null };
  }

  // Récupération : le même envoi que « Mot de passe oublié ? ». Inscription : `resend` (aucun nouveau compte).
  async function renvoyerCode(email, genre, captchaToken, retour) {
    if (genre === 'recuperation') return reinitialiser(email, retour, captchaToken);
    var r = await client().auth.resend({ type: 'signup', email: email,
      options: captchaToken ? { captchaToken: captchaToken } : undefined });
    if (r && r.error) throw r.error;
  }

  // Le décompte du renvoi : secondes restantes (entier, 0 = permis), et le libellé du bouton.
  function secondesAvantRenvoi(envoyeA, maintenant) {
    return Math.max(0, Math.ceil((envoyeA + DELAI_RENVOI_S * 1000 - maintenant) / 1000));
  }
  function libelleRenvoi(secondes) {
    return secondes > 0 ? 'Renvoyer le code (dans ' + secondes + ' s)' : 'Renvoyer le code';
  }

  // 26/12/2026 — la limite d'e-mails par HEURE, pour toute l'app, n'est pas le délai d'une minute entre deux demandes d'une
  // même personne. Supabase donne le même code aux deux (`over_email_send_rate_limit`) : seul le message les distingue.
  var PHRASE_TROP_D_EMAILS = 'Trop d’e-mails sont partis en même temps. Réessaie dans une heure.';
  function estLimiteDEmails(e) {
    return !!e && /email rate limit exceeded/i.test(String(e.message || e));
  }

  // La phrase d'une erreur de code, ou null (réseau, inconnue : l'appelant dit alors `texteErreur`, la phrase hors ligne
  // existante). Trop de demandes (429) → l'attente ; un code refusé ou périmé (400-422, `otp_expired`) → la phrase du code.
  function phraseDeCode(e) {
    if (!e) return null;
    var m = String(e.message || e), st = e.status;
    if (racine.THModele.estErreurReseau(m) || e.name === 'AuthRetryableFetchError' || st === 0) return null;
    if (estLimiteDEmails(e)) return PHRASE_TROP_D_EMAILS;
    if (st === 429 || /rate.?limit|too many|after \d+ seconds/i.test(m + ' ' + (e.code || ''))) return PHRASE_CODE_TROP;
    if (e.code === 'captcha_failed' || /captcha/i.test(m)) return null;
    if (st === 400 || st === 401 || st === 403 || st === 404 || st === 422 || /otp|token|expired|invalid/i.test(m + ' ' + (e.code || ''))) return PHRASE_CODE_FAUX;
    return null;
  }


  // ── 27/11/2026 — LE PREMIER CONTACT RÉPARÉ : l'écran du code survit au rechargement, les refus parlent français ──
  //
  // L'adresse en attente de confirmation (et rien d'autre : ni mot de passe, ni code, ni jeton) se garde dans la mémoire
  // LOCALE de l'appareil, quelques minutes. Pur : l'écran lit et écrit le stockage, ces deux fonctions codent et décodent.
  var CLE_CODE_ATTENTE = 'th-v2-code-attente';          // `th-v2…` : « Quitter » l'efface avec le reste
  var DUREE_ATTENTE_CODE_MS = 30 * 60 * 1000;           // la vie de la MÉMOIRE, pas celle du code (réglage Supabase, inconnu d'ici)

  function coderAttenteDeCode(etat, maintenant) {
    return JSON.stringify({ e: String(etat.email), g: etat.genre === 'recuperation' ? 'recuperation' : 'inscription',
      a: Number(etat.envoyeA) || 0, le: maintenant });
  }
  function lireAttenteDeCode(texte, maintenant) {
    var o;
    try { o = JSON.parse(texte); } catch (e) { return null; }
    if (!o || typeof o.e !== 'string' || !o.e || typeof o.le !== 'number') return null;
    if (maintenant - o.le > DUREE_ATTENTE_CODE_MS || maintenant < o.le) return null;
    return { email: o.e, genre: o.g === 'recuperation' ? 'recuperation' : 'inscription', envoyeA: Number(o.a) || 0 };
  }

  var PHRASE_NON_CONFIRME = 'Ton adresse n’est pas encore confirmée.';
  var PHRASE_TROP_DE_DEMANDES = 'Trop de demandes. Réessaie dans une minute.';

  function estNonConfirme(e) {
    if (!e) return false;
    return e.code === 'email_not_confirmed' || /email not confirmed/i.test(String(e.message || ''));
  }

  // La phrase française d'un refus de l'authentification, ou null (l'appelant garde alors son texte : réseau, captcha, inconnu).
  function phraseDErreur(e) {
    if (!e) return null;
    var m = String(e.message || e), code = e.code || '', st = e.status, tout = m + ' ' + code;
    if (estNonConfirme(e)) return PHRASE_NON_CONFIRME;
    if (/captcha/i.test(tout)) return null;
    if (estLimiteDEmails(e)) return PHRASE_TROP_D_EMAILS;
    if (st === 429 || /rate.?limit|too many|only request this after|after \d+ seconds/i.test(tout)) return PHRASE_TROP_DE_DEMANDES;
    if (/same_password|different from the old/i.test(tout)) return 'Choisis un mot de passe différent de l’ancien.';
    if (/weak_password|password should be|password is too|least \d+ characters/i.test(tout)) return 'Ce mot de passe est trop court ou trop simple. Choisis-en un autre.';
    if (/email_address_invalid|unable to validate email|invalid format/i.test(tout)) return 'Cette adresse e-mail ne semble pas valide.';
    if (/invitation_requise/i.test(tout)) return 'On entre sur invitation, et celle-ci ne marche plus. Demandes-en une autre.';
    if (/signup_disabled|signups? not allowed|signups? (are )?disabled/i.test(tout)) return 'Les inscriptions sont fermées pour le moment.';
    if (/\bhook/i.test(tout)) return 'Ton compte n’a pas pu se créer. Réessaie dans quelques minutes.';   // le contrôle d'invitation du serveur en panne (v2_196)
    if (/error sending|sending (confirmation|recovery|magic)|unexpected_failure/i.test(tout)) return 'L’e-mail n’a pas pu partir. Réessaie dans quelques minutes.';
    if (/session_not_found|session missing|jwt expired|refresh_token_not_found|invalid refresh token/i.test(tout)) return 'Ta session a expiré. Connecte-toi de nouveau.';
    return null;
  }


  // ── 247 — LE CAPTCHA (Cloudflare Turnstile) : une notion de l'authentification ───────────────────────
  //
  // Dans `auth.js` et pas dans un fichier à lui : un nouveau `js/*.js` entrerait dans `SHELL` du service worker
  // (et la PR exigerait les vérifications de CLAUDE.md §4 bis sur téléphone). Pur de toute logique d'écran :
  // l'écran monte le widget, demande le jeton, le réinitialise ; il ne décide rien.
  //
  // ⚠️ ORDRE DE MISE EN SERVICE. Une fois la protection activée chez Supabase, les TROIS appels (connexion,
  // inscription, réinitialisation) exigent un jeton. La clé de site (`THConfig.TURNSTILE_SITE_KEY`) est VIDE tant
  // que l'app n'est pas prête : `actif()` est faux, aucun script n'est chargé, aucun widget n'est monté, et les
  // appels sont IDENTIQUES à ceux d'avant.
  //
  // Le script de Cloudflare se charge à l'OUVERTURE de l'écran d'entrée seulement (`monter`), jamais au démarrage
  // de l'app (garde-fou de vitesse 231), jamais pour une personne connectée. Il n'est pas dans `SHELL` : le
  // service worker ne traite que sa propre origine (`url.origin !== self.location.origin` → return).
  //
  // Aucun `await` sans issue : le chargement du script et l'attente du jeton ont chacun leur plafond (10 s) et
  // leur phrase.
  var URL_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  var DELAI_SCRIPT_MS = 10000;
  var DELAI_JETON_MS = 10000;
  var PHRASE_CAPTCHA_SCRIPT = 'La vérification anti-robot n\'a pas pu se charger. Vérifie ta connexion, puis réessaie.';
  var PHRASE_CAPTCHA_EXPIREE = 'La vérification a expiré. Réessaie.';
  // 16/11/2026 — le REFUS de Supabase (`captcha_failed`, « no captcha_token found » : une app restée sur une ancienne version
  // n'envoie aucun jeton). Le texte brut anglais se lisait « mauvais mot de passe » ; recharger l'app est le geste qui répare.
  var PHRASE_CAPTCHA_ECHEC = 'La vérification anti-robot a échoué. Recharge l\'app, puis réessaie.';

  function fabriquerCaptcha() {
    var chargement = null;      // la promesse du chargement du script, tant qu'il est en vol
    var idWidget = null;        // l'identifiant rendu par `turnstile.render`
    var monteDans = null;       // le conteneur du widget monté
    var jetonCourant = null;
    var echec = null;
    var attentes = [];

    function cle() {
      var c = racine.THConfig && racine.THConfig.TURNSTILE_SITE_KEY;
      return typeof c === 'string' ? c.trim() : '';
    }
    function actif() { return cle() !== ''; }
    function erreur(code) {
      var e = new Error(code === 'script' ? PHRASE_CAPTCHA_SCRIPT : PHRASE_CAPTCHA_EXPIREE);
      e.captcha = code;
      return e;
    }
    function moteurPret() { return !!(racine.turnstile && typeof racine.turnstile.render === 'function'); }

    // Charge le script UNE fois (jamais deux balises en vol) ; un échec (hors ligne, bloqué, plafond) retire la
    // balise pour que « Réessayer » puisse recommencer.
    function charger() {
      if (!actif()) return Promise.resolve(false);
      if (moteurPret()) return Promise.resolve(true);
      if (chargement) return chargement;
      chargement = new Promise(function (ok, ko) {
        var doc = racine.document;
        if (!doc || !doc.createElement) { chargement = null; ko(erreur('script')); return; }
        var balise = doc.createElement('script');
        var fini = false;
        var minuteur = racine.setTimeout(function () { fin(false); }, DELAI_SCRIPT_MS);
        function fin(bon) {
          if (fini) return;
          fini = true;
          racine.clearTimeout(minuteur);
          if (bon) { chargement = null; ok(true); return; }
          chargement = null;
          if (balise.parentNode) balise.parentNode.removeChild(balise);
          ko(erreur('script'));
        }
        balise.src = URL_TURNSTILE;
        balise.async = true;
        balise.defer = true;
        balise.onload = function () { fin(moteurPret()); };
        balise.onerror = function () { fin(false); };
        (doc.head || doc.documentElement).appendChild(balise);
      });
      return chargement;
    }

    function servir() {
      var liste = attentes;
      attentes = [];
      liste.forEach(function (a) {
        racine.clearTimeout(a.minuteur);
        if (jetonCourant) a.ok(jetonCourant); else a.ko(echec || erreur('refus'));
      });
    }

    // Monte le widget dès l'ouverture de l'écran : le jeton est en général prêt quand la personne touche le bouton.
    // « interaction-only » : invisible dans le cas courant, ne se montre que s'il faut un geste.
    function monter(conteneur) {
      return charger().then(function (charge) {
        if (!charge || !conteneur) return null;
        if (idWidget !== null && monteDans === conteneur) return idWidget;   // déjà monté : le jeton en cours reste valable
        demonter();
        monteDans = conteneur;
        idWidget = racine.turnstile.render(conteneur, {
          sitekey: cle(),
          appearance: 'interaction-only',
          theme: 'dark',
          language: 'fr',
          callback: function (jeton) { jetonCourant = jeton; echec = null; servir(); },
          'error-callback': function () { jetonCourant = null; echec = erreur('refus'); servir(); },
          'expired-callback': function () { jetonCourant = null; }
        });
        return idWidget;
      });
    }

    // Le jeton, ou une erreur dite : jamais une attente sans fin.
    function jeton() {
      if (!actif()) return Promise.resolve(null);
      if (jetonCourant) return Promise.resolve(jetonCourant);
      if (echec) return Promise.reject(echec);
      if (idWidget === null && !chargement) return Promise.reject(erreur('script'));
      return new Promise(function (ok, ko) {
        var a = { ok: ok, ko: ko };
        a.minuteur = racine.setTimeout(function () {
          attentes = attentes.filter(function (x) { return x !== a; });
          ko(erreur(idWidget === null ? 'script' : 'delai'));
        }, DELAI_JETON_MS);
        attentes.push(a);
      });
    }

    // Un jeton ne sert qu'UNE fois : après CHAQUE tentative, réussie ou non. Sans jeton ni refus, le contrôle est encore en cours
    // (réseau lent, case pas cochée) : le relancer le ferait repartir de zéro à chaque essai, sans jamais finir.
    function reinitialiser() {
      if (!jetonCourant && !echec) return;
      jetonCourant = null;
      echec = null;
      if (idWidget !== null && moteurPret() && typeof racine.turnstile.reset === 'function') {
        try { racine.turnstile.reset(idWidget); } catch (e) { /* widget déjà retiré */ }
      }
    }

    function demonter() {
      if (idWidget !== null && moteurPret() && typeof racine.turnstile.remove === 'function') {
        try { racine.turnstile.remove(idWidget); } catch (e) { /* déjà retiré */ }
      }
      idWidget = null;
      monteDans = null;
      jetonCourant = null;
      echec = null;
    }

    // La phrase d'une erreur de captcha, ou null si l'erreur n'en est pas une. Le refus de Supabase
    // (`captcha verification process failed`) vaut « expiré » : un jeton refusé ou trop vieux.
    function phrase(e) {
      if (!e) return null;
      if (e.captcha === 'script') return PHRASE_CAPTCHA_SCRIPT;
      if (e.captcha) return PHRASE_CAPTCHA_EXPIREE;
      if (estRefus(e)) return PHRASE_CAPTCHA_ECHEC;
      return null;
    }
    // Le refus du serveur (pas une erreur née dans le widget) : l'écran propose « Recharger ».
    function estRefus(e) {
      return !!e && !e.captcha && (e.code === 'captcha_failed' || /captcha/i.test(String(e.message || '')));
    }
    function estScript(e) { return !!e && e.captcha === 'script'; }

    return { actif: actif, charger: charger, monter: monter, jeton: jeton, reinitialiser: reinitialiser,
             demonter: demonter, phrase: phrase, estScript: estScript, estRefus: estRefus };
  }
  var captcha = fabriquerCaptcha();

  // 16/11/2026 — LE RECHARGEMENT SUR L'ÉCRAN D'ENTRÉE. Une nouvelle version qui prend le contrôle (`controllerchange`) ne recharge
  // jamais seule, SAUF sur la connexion / l'inscription / le code, personne connectée, rien saisi ni focalisé : là, l'ancienne
  // version n'enverrait pas le jeton du captcha. Pur : l'état est passé en argument. Au plus un rechargement par minute.
  var DELAI_RECHARGEMENT_ENTREE = 60 * 1000;
  function rechargerSurEntree(etat) {
    if (!etat || !etat.entreeVisible || etat.connecte || etat.saisie || etat.focus) return false;
    var d = Number(etat.dernier);
    if (d && etat.maintenant - d >= 0 && etat.maintenant - d < DELAI_RECHARGEMENT_ENTREE) return false;
    return true;
  }

  racine.THAuth = {
    captcha: captcha,
    rechargerSurEntree: rechargerSurEntree,
    DELAI_RECHARGEMENT_ENTREE: DELAI_RECHARGEMENT_ENTREE,
    sessionPersistee: sessionPersistee,
    sessionCourante: sessionCourante,
    connecter: connecter,
    inscrire: inscrire,
    reinitialiser: reinitialiser,
    changerMotDePasse: changerMotDePasse,
    deconnecter: deconnecter,
    compteDuTelephone: compteDuTelephone, estCleDeSession: estCleDeSession,
    surChangement: surChangement,
    estAppleTactile: estAppleTactile,
    iphoneHorsApp: iphoneHorsApp,
    PHRASES_IPHONE: PHRASES_IPHONE,
    phraseInscription: phraseInscription,
    verifierCode: verifierCode,
    renvoyerCode: renvoyerCode,
    nettoyerCode: nettoyerCode,
    codePret: codePret,
    secondesAvantRenvoi: secondesAvantRenvoi,
    libelleRenvoi: libelleRenvoi,
    phraseDeCode: phraseDeCode,
    phraseDErreur: phraseDErreur,
    estNonConfirme: estNonConfirme,
    coderAttenteDeCode: coderAttenteDeCode,
    lireAttenteDeCode: lireAttenteDeCode,
    CLE_CODE_ATTENTE: CLE_CODE_ATTENTE,
    DUREE_ATTENTE_CODE_MS: DUREE_ATTENTE_CODE_MS,
    PHRASE_NON_CONFIRME: PHRASE_NON_CONFIRME,
    PHRASE_TROP_DE_DEMANDES: PHRASE_TROP_DE_DEMANDES,
    DELAI_RENVOI_S: DELAI_RENVOI_S,
    PHRASE_CODE_ENVOYE: PHRASE_CODE_ENVOYE,
    PHRASE_CODE_FAUX: PHRASE_CODE_FAUX,
    PHRASE_CODE_TROP: PHRASE_CODE_TROP,
    PHRASE_TROP_D_EMAILS: PHRASE_TROP_D_EMAILS
  };
})(typeof self !== 'undefined' ? self : globalThis);
