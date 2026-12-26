// LA PAGE D'ARRIVÉE (26/12/2026, deltas/2026-12-26-partage-et-arrivee.md) — ce que voit quelqu'un sans compte qui touche un lien partagé : ce qu'est
// l'app, puis, selon le lien, « Créer un compte » ou « on entre sur invitation ». Deux liens : le lien général (l'adresse de l'app) et l'invitation
// (`/i/<jeton>`, une personne, 7 jours).
//
// Module PUR, sauf `rendre` qui pose la vue reçue. UN prédicat, `peutCreer` : la page, la ligne « Créer un compte » de la connexion et l'adresse
// /inscription le lisent. Le serveur garde la même porte de son côté ; celle-ci évite seulement de proposer ce qu'il refuserait.
(function (racine) {
  'use strict';

  var PROMESSE = 'Ton carnet de musculation, avec un coach qui s’explique.';
  var LIGNES = ['Tu notes tes séances.', 'Le coach te propose la suite, et te dit pourquoi.', 'En fin d’année, ton année devient un film.'];
  // Sous le bouton de la liste d'attente (26/12/2026) : la voie qui marche déjà.
  var SUR_INVITATION = 'Tu connais quelqu’un qui l’a ? Demande-lui une invitation.';
  var LIEN_MORT = { titre: 'Cette invitation ne marche plus.', texte: 'Elle a déjà servi, ou elle a expiré. Demandes-en une autre à la personne qui te l’a envoyée.' };
  var PAS_LUE = { titre: 'L’invitation n’a pas pu être lue.', texte: 'Vérifie ta connexion, puis réessaie.' };
  var LECTURE = { titre: 'Je regarde ton invitation…', texte: '' };

  // `invitation` : null (aucune) · { etat: 'lecture' } · { etat: 'valide', pseudo } · { etat: 'morte' } · { etat: 'panne' }.
  function peutCreer(ouverte, invitation) { return ouverte === true || !!(invitation && invitation.etat === 'valide'); }

  function vue(ouverte, invitation) {
    var valide = !!(invitation && invitation.etat === 'valide');
    var v = { titre: valide && invitation.pseudo ? invitation.pseudo + ' t’invite sur TrainBase.' : PROMESSE, lignes: LIGNES, creer: peutCreer(ouverte, invitation), mot: null, sous: null, reessayer: false };
    if (v.creer) return v;
    var etat = invitation ? invitation.etat : null;
    v.mot = etat === 'morte' ? LIEN_MORT : etat === 'panne' ? PAS_LUE : etat === 'lecture' ? LECTURE : null;
    v.sous = etat ? null : SUR_INVITATION;   // sans invitation : la liste d'abord ; avec une invitation morte ou pas lue, son mot d'abord
    v.reessayer = etat === 'panne';
    return v;
  }

  // La page s'ouvre-t-elle à cette adresse, sans session ? Un lien d'invitation : toujours. L'accueil et l'adresse d'un profil : dans le navigateur
  // seulement (l'app installée, on sait déjà ce que c'est). Toute autre adresse vient de quelqu'un qui a un compte : la connexion, comme avant.
  function souvre(vueDemandee, o) {
    var R = racine.THRouteur;
    if (!o.active) return false;
    if (vueDemandee === R.INVITATION) return true;
    if (vueDemandee === R.INSCRIPTION) return !o.creer;
    return !o.installee && (vueDemandee === R.RACINE || vueDemandee === R.AMI);
  }

  // `gestes` : { surCreer, surConnexion, surReessayer, surListe }.
  function rendre(cible, v, gestes) {
    var doc = racine.document;
    var el = function (nom, classe, texte) { var n = doc.createElement(nom); if (classe) n.className = classe; if (texte) n.textContent = texte; return n; };
    var bouton = function (classe, texte, sur) { var b = el('button', classe, texte); b.type = 'button'; b.addEventListener('click', sur); return b; };
    while (cible.firstChild) cible.removeChild(cible.firstChild);
    var haut = el('div', 'arr-haut'), image = el('img', 'arr-image');
    image.src = '/arrivee/film.webp'; image.alt = ''; image.addEventListener('error', function () { image.hidden = true; });
    haut.appendChild(image);
    haut.appendChild(bouton('arr-connexion', 'Se connecter', gestes.surConnexion));
    cible.appendChild(haut);
    var marque = el('div', 'entree-marque', 'Train'); marque.appendChild(el('b', null, 'Base'));
    cible.appendChild(marque);
    cible.appendChild(el('h1', 'arr-titre', v.titre));
    var liste = el('ul', 'arr-lignes');
    v.lignes.forEach(function (l) { liste.appendChild(el('li', null, l)); });
    cible.appendChild(liste);
    if (v.creer) { cible.appendChild(bouton('principal', 'Créer un compte', gestes.surCreer)); return; }
    if (v.mot) {
      var mot = el('div', 'arr-mot'); mot.setAttribute('role', 'status');
      mot.appendChild(el('b', null, v.mot.titre));
      if (v.mot.texte) mot.appendChild(el('p', null, v.mot.texte));
      if (v.reessayer) mot.appendChild(bouton('arr-reessayer', 'Réessayer', gestes.surReessayer));
      cible.appendChild(mot);
    }
    if (v.mot === LECTURE) return;
    cible.appendChild(bouton(v.mot ? 'arr-liste' : 'principal arr-liste-seule', 'Rejoindre la liste', gestes.surListe));
    if (v.sous) cible.appendChild(el('p', 'arr-sous', v.sous));
  }

  var api = { vue: vue, peutCreer: peutCreer, souvre: souvre, rendre: rendre, PROMESSE: PROMESSE };
  racine.THArrivee = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
