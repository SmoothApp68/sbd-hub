// LA LISTE D'ATTENTE (26/12/2026, deltas/2026-12-26-liste-attente.md) — sur la page d'arrivée, tant que l'inscription est fermée : qui veut
// entrer laisse son adresse et six réponses, pour que les testeurs se choisissent. Aucun compte, aucune session, aucun e-mail envoyé.
//
// Le module dessine et tient la saisie EN MÉMOIRE ; le réseau passe par les gestes reçus. `cle`, tiré à l'ouverture, est la seule clé qui
// permet de corriger ou de retirer l'inscription depuis cet écran (la base ne rend jamais une ligne).
(function (racine) {
  'use strict';

  var TELEPHONES = [{ cle: 'android', libelle: 'Android' }, { cle: 'iphone', libelle: 'iPhone' }];
  var FREQUENCES = [{ cle: '1', libelle: '1' }, { cle: '2', libelle: '2' }, { cle: '3', libelle: '3' }, { cle: '4_et_plus', libelle: '4 et plus' }];
  var OUTILS = [{ cle: 'aucun', libelle: 'Nulle part' }, { cle: 'papier', libelle: 'Papier ou notes' }, { cle: 'hevy_strong', libelle: 'Hevy ou Strong' }, { cle: 'autre', libelle: 'Autre appli' }];
  // Les clés sont celles de l'app (`Profil.OBJECTIFS`), pour comparer ; les mots sont ceux de quelqu'un qui arrive d'Instagram (30/12, delta 2026-12-30-liste-attente-objectif).
  var OBJECTIFS = [{ cle: 'muscle', libelle: 'Prendre du muscle' }, { cle: 'force', libelle: 'Gagner en force' }, { cle: 'les_deux', libelle: 'Les deux' }, { cle: 'forme', libelle: 'Être en forme' }, { cle: 'calisthenie', libelle: 'Poids du corps, figures' }];
  var USAGE = 'Ton e-mail et tes réponses servent seulement à choisir les testeurs, à t’inviter et à te prévenir à l’ouverture à tous. Effacés après ce message, au plus tard dans 12 mois.';

  function libelleEmail(telephone) { return telephone === 'android' ? 'Ton adresse Gmail, celle du Play Store' : 'Ton e-mail'; }

  // Ce qui se dit sous le champ sans rien bloquer : une adresse hors Gmail peut servir au Play Store, l'iPhone passe après.
  function noteEmail(telephone, email) {
    if (telephone === 'iphone') return 'Sur iPhone, l’app s’ouvre dans Safari. Les premières places vont à Android.';
    var e = String(email || '').trim().toLowerCase();
    if (telephone === 'android' && racine.THProfil.emailComplet(e) && !/@(gmail|googlemail)\.com$/.test(e)) return 'Vérifie que c’est bien l’adresse de ton Play Store.';
    return '';
  }

  // Ce qui manque, champ par champ, dans l'ordre de l'écran.
  function manques(r) {
    var m = {}, email = String(r.email || '').trim();
    if (!r.telephone) m.telephone = 'Choisis ton téléphone.';
    if (!racine.THProfil.emailComplet(email)) m.email = email ? 'Cette adresse n’est pas complète.' : 'Écris ton e-mail.';
    if (!r.objectif) m.objectif = 'Choisis une réponse.';
    if (!r.depuis) m.depuis = 'Choisis une réponse.';
    if (!r.frequence) m.frequence = 'Choisis une réponse.';
    if (!r.outil) m.outil = 'Choisis une réponse.';
    if (r.majeur !== true) m.majeur = 'La liste est réservée aux 18 ans et plus : coche la case.';
    return m;
  }

  function phraseDErreur(e) {
    var message = String((e && e.message) || e || '');
    if (e && e.captcha === 'script') return 'La vérification anti-robot ne s’est pas chargée. Réessaie, ou ouvre trainbase.dev dans Chrome ou Safari.';
    if (e && e.captcha === 'delai') return 'La vérification anti-robot n’est pas finie. Si une case s’affiche au-dessus du bouton, coche-la. Sinon, attends un peu et réessaie.';
    if ((e && e.captcha) || message === 'robot') return 'La vérification anti-robot n’a pas abouti. Tes réponses restent à l’écran : réessaie, ou ouvre trainbase.dev dans Chrome ou Safari.';
    if (/liste_trop_vite/.test(message)) return 'Beaucoup de monde en ce moment. Tes réponses restent à l’écran : réessaie dans une heure.';
    if (/liste_pleine/.test(message)) return 'La liste est complète pour le moment. Tes réponses restent à l’écran : réessaie dans quelques jours.';
    if ((racine.navigator && racine.navigator.onLine === false) || /fetch|network|load failed/i.test(message)) return 'Pas de réseau. Tes réponses restent à l’écran : réessaie.';
    return 'L’envoi n’a pas marché. Tes réponses restent à l’écran : réessaie.';
  }

  // `gestes` : { verifier(zone) : l'anti-robot se prépare dans `zone`, inscrire(cle, reponses, zone) → promesse, retirer(cle) → promesse, retour() }.
  function ouvrir(cible, gestes) {
    var doc = racine.document, cle = racine.crypto.randomUUID();
    var r = { telephone: null, email: '', objectif: null, depuis: null, frequence: null, outil: null, majeur: false, piege: '' };
    var el = function (nom, classe, texte) { var n = doc.createElement(nom); if (classe) n.className = classe; if (texte) n.textContent = texte; return n; };
    var bouton = function (classe, texte, sur) { var b = el('button', classe, texte); b.type = 'button'; if (sur) b.addEventListener('click', sur); return b; };
    var vider = function () { while (cible.firstChild) cible.removeChild(cible.firstChild); };
    var entete = function (titre) {
      var marque = el('div', 'entree-marque', 'Train'); marque.appendChild(el('b', null, 'Base'));
      cible.appendChild(marque);
      cible.appendChild(el('h1', 'arr-titre', titre));
    };
    var erreurs = {};
    var erreur = function (cle) { var n = erreurs[cle] = el('em', 'entree-err'); n.setAttribute('data-erreur', cle); return n; };
    var montrerManques = function (m) { Object.keys(erreurs).forEach(function (cle) { erreurs[cle].textContent = m[cle] || ''; }); };

    function question(cle, titre, options, apres) {
      var bloc = el('div', 'la-bloc'), puces = el('div', 'q-puces');
      bloc.setAttribute('role', 'group'); bloc.setAttribute('aria-label', titre);
      bloc.appendChild(el('b', null, titre));
      options.forEach(function (o) {
        var b = bouton('q-puce', o.libelle, function () {
          r[cle] = o.cle;
          Array.prototype.forEach.call(puces.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
          erreurs[cle].textContent = '';
          if (apres) apres();
        });
        b.setAttribute('data-' + cle, o.cle); b.setAttribute('aria-pressed', 'false');
        puces.appendChild(b);
      });
      bloc.appendChild(puces); bloc.appendChild(erreur(cle));
      return bloc;
    }

    function champEmail() {
      var bloc = el('label', 'entree-champ la-bloc'), nom = el('span'), champ = el('input'), note = el('em', 'entree-aide');
      champ.type = 'email'; champ.id = 'la-email'; champ.autocomplete = 'email'; champ.inputMode = 'email'; champ.value = r.email;
      var redire = function () { nom.textContent = libelleEmail(r.telephone); note.textContent = noteEmail(r.telephone, r.email); };
      champ.addEventListener('input', function () { r.email = champ.value; erreurs.email.textContent = ''; redire(); });
      bloc.appendChild(nom); bloc.appendChild(champ); bloc.appendChild(note); bloc.appendChild(erreur('email'));
      redire();
      return { bloc: bloc, redire: redire };
    }

    // Un envoi : le bouton attend, l'écran ne s'efface jamais sur une erreur.
    function envoyer(b, dit, action, puis) {
      var texte = b.textContent;
      b.disabled = true; b.textContent = 'Envoi…'; dit.textContent = '';
      action().then(puis, function (e) { b.disabled = false; b.textContent = texte; dit.textContent = phraseDErreur(e); });
    }
    var envoyee = '';   // l'adresse que la base a reçue : un « Retour » depuis la correction ne garde pas ce qui n'est pas parti
    // L'anti-robot : une zone vide au-dessus du bouton, qui ne se montre que s'il faut un geste.
    var zone = null;
    var poserLaZone = function () { zone = el('div', 'entree-captcha'); cible.appendChild(zone); gestes.verifier(zone); };
    var inscrire = function () {
      var email = r.email.trim().toLowerCase();
      return gestes.inscrire(cle, Object.assign({}, r, { email: email }), zone).then(function () { envoyee = email; });
    };

    function formulaire() {
      vider(); erreurs = {};
      cible.appendChild(bouton('la-lien la-retour', '‹ Retour', gestes.retour));
      entete('Liste d’attente');
      cible.appendChild(el('p', 'la-intro', 'On cherche des testeurs : tes réponses nous aident à les choisir. Et dans tous les cas, on t’écrit dès que l’app ouvre à tout le monde.'));
      var email = champEmail();
      cible.appendChild(question('telephone', 'Ton téléphone', TELEPHONES, email.redire));
      cible.appendChild(email.bloc);
      cible.appendChild(question('objectif', 'Ton objectif principal ?', OBJECTIFS));
      cible.appendChild(question('depuis', 'Depuis quand tu t’entraînes ?', racine.THQuestionnaire.DEPUIS));
      cible.appendChild(question('frequence', 'Combien de fois par semaine ?', FREQUENCES));
      cible.appendChild(question('outil', 'Où tu notes tes séances ?', OUTILS));
      var ligne = el('label', 'la-case'), coche = el('input');
      coche.type = 'checkbox'; coche.id = 'la-majeur';
      coche.addEventListener('change', function () { r.majeur = coche.checked; erreurs.majeur.textContent = ''; });
      ligne.appendChild(coche); ligne.appendChild(doc.createTextNode('J’ai 18 ans ou plus'));
      cible.appendChild(ligne); cible.appendChild(erreur('majeur'));
      // Le piège des robots : hors de l'écran et hors du clavier, une personne ne le remplit jamais.
      var piege = el('input', 'la-piege'); piege.tabIndex = -1; piege.autocomplete = 'off'; piege.name = 'site'; piege.setAttribute('aria-hidden', 'true');
      piege.addEventListener('input', function () { r.piege = piege.value; });
      cible.appendChild(piege);
      var usage = el('p', 'la-usage', USAGE + ' ');
      var lien = el('a', null, 'Confidentialité'); lien.href = '/confidentialite';
      usage.appendChild(lien); cible.appendChild(usage);
      var dit = el('div', 'entree-err la-dit'); dit.setAttribute('role', 'status');
      var ok = bouton('principal', 'Rejoindre la liste', function () {
        var m = manques(r);
        montrerManques(m);
        if (Object.keys(m).length) {
          var premier = cible.querySelector('[data-erreur="' + Object.keys(m)[0] + '"]');
          if (premier && premier.parentNode.scrollIntoView) premier.parentNode.scrollIntoView({ block: 'center' });
          return;
        }
        envoyer(ok, dit, inscrire, merci);
      });
      poserLaZone();
      cible.appendChild(ok); cible.appendChild(dit);
      if (racine.scrollTo) racine.scrollTo(0, 0);
    }

    function merci() {
      vider(); erreurs = {};
      entete('Tu es sur la liste.');
      var carte = el('div', 'arr-mot');
      carte.appendChild(el('p', null, 'On t’écrira à'));
      carte.appendChild(el('b', 'la-adresse', envoyee));
      carte.appendChild(bouton('la-lien la-corriger', 'La corriger', corriger));
      cible.appendChild(carte);
      cible.appendChild(el('p', 'la-intro', 'Surveille tes mails, indésirables compris : on t’écrit si on te choisit, et quand l’app ouvre à tout le monde.'));
      cible.appendChild(bouton('principal', 'Retour', gestes.retour));
      var dit = el('div', 'entree-err la-dit'); dit.setAttribute('role', 'status');
      var oter = bouton('la-lien la-retirer', 'Me retirer de la liste', function () {
        envoyer(oter, dit, function () { return gestes.retirer(cle); }, retire);
      });
      cible.appendChild(oter); cible.appendChild(dit);
      if (racine.scrollTo) racine.scrollTo(0, 0);
    }

    // La correction ne rouvre que l'adresse ; le reste part tel quel, sous le même cle.
    function corriger() {
      vider(); erreurs = {};
      cible.appendChild(bouton('la-lien la-retour', '‹ Retour', function () { r.email = envoyee; merci(); }));
      entete('Ton adresse');
      var email = champEmail();
      cible.appendChild(email.bloc);
      var dit = el('div', 'entree-err la-dit'); dit.setAttribute('role', 'status');
      var ok = bouton('principal', 'Enregistrer', function () {
        var m = manques(r);
        montrerManques(m);
        if (!m.email) envoyer(ok, dit, inscrire, merci);
      });
      poserLaZone();
      cible.appendChild(ok); cible.appendChild(dit);
    }

    function retire() {
      vider(); erreurs = {};
      entete('C’est retiré.');
      // Une inscription faite depuis un autre écran, avec la même adresse, ne s'efface pas d'ici : le dire.
      cible.appendChild(el('p', 'la-intro', 'Ce que tu as envoyé ici est effacé. Si cette adresse était déjà sur la liste avant, elle y reste : pour la retirer, écris à l’adresse de contact des mentions légales.'));
      cible.appendChild(bouton('principal', 'Retour', gestes.retour));
    }

    formulaire();
  }

  var api = { ouvrir: ouvrir, manques: manques, noteEmail: noteEmail, libelleEmail: libelleEmail, phraseDErreur: phraseDErreur, TELEPHONES: TELEPHONES, OBJECTIFS: OBJECTIFS, FREQUENCES: FREQUENCES, OUTILS: OUTILS };
  racine.THListeAttente = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
