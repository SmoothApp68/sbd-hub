// v2/js/salles.js — l'annuaire des salles (SOCIAL-V1, delta du 24/12/2026) : quelle salle un texte désigne, et la liste où la choisir.
//
// Ni écran, ni base, ni position lue ici (elle est donnée, le temps d'un tri) ; un seul accès, à un fichier du site : la liste officielle (`lireLaListe`).
// `sessions.salle` reste le TEXTE de la personne. Ce qu'il désigne vit à côté, une ligne par texte (`salles_perso`, v2_193) :
//   { texte, lien, reference, libelle, depuis, modifie_le }
//   lien : `salle` (une salle de l'annuaire) · `chez_moi` · `autre` (« Non, deux salles différentes ») · `aucun` (défait).
//   depuis : posé par le CHOIX d'une salle, jamais par « C'est la même » : un ami ne voit que les séances d'après.
// Rien ici ne touche une charge : « Ma salle » du Profil (crans, barres, haltères) est une autre notion.
(function (racine) {
  'use strict';
  var LIEN = { SALLE: 'salle', CHEZ_MOI: 'chez_moi', AUTRE: 'autre', AUCUN: 'aucun' };
  var TEXTE_CHEZ_MOI = 'Chez moi';
  var NOM_MAX = 40, LIBELLE_MAX = 60;   // `salles_ajoutees` ; `sessions.salle`
  var MONTREES = 30, AUTOUR = 12;

  // Le texte replié, au caractère près comme la base (`salle_pliee`, `sessions.salle_norme`) : deux écritures d'un même nom n'en font qu'un.
  var ACCENTS = { 'à': 'a', 'â': 'a', 'ä': 'a', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'î': 'i', 'ï': 'i', 'ô': 'o', 'ö': 'o', 'ù': 'u', 'û': 'u', 'ü': 'u', 'ç': 'c' };
  function cleDe(texte) {
    return String(texte || '').replace(/[-'\u2019]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[àâäéèêëîïôöùûüç]/g, function (c) { return ACCENTS[c]; });
  }
  // Les mots d'une recherche : sans accent ni ponctuation, « St » comme « Saint ».
  function mots(texte) {
    return String(texte || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ')
      .replace(/\bst(e?)\b/g, 'saint$1').trim().split(' ').filter(Boolean);
  }
  // Une adresse n'entre pas dans l'annuaire : ce peut être chez quelqu'un. La base refuse les mêmes (`salle_est_une_adresse`).
  var VOIE = /(^|[^a-z0-9])\d+ ?(bis|ter)?,? ?(rue|avenue|av|bd|boulevard|chemin|impasse|allee|place|route|quai|cours)(?![a-z0-9])/;
  function estUneAdresse(texte) { return VOIE.test(cleDe(texte)) || /(^|\D)\d{5}(?!\d)/.test(String(texte || '')); }

  function ligneDe(texte, lignes) {
    var cle = cleDe(texte);
    if (!cle) return null;
    return (lignes || []).filter(function (l) { return l && cleDe(l.texte) === cle; })[0] || null;
  }
  // LA salle que désigne un texte, la même pour tous les lecteurs : celle de l'annuaire, « chez moi », sinon le texte replié.
  function identite(texte, lignes) {
    var l = ligneDe(texte, lignes);
    if (l && l.lien === LIEN.SALLE) return 'salle:' + l.reference;
    if (l && l.lien === LIEN.CHEZ_MOI) return 'chez-moi';
    var cle = cleDe(texte);
    return cle ? 'texte:' + cle : null;
  }
  // Le nom à proposer pour un texte d'avant : celui de l'annuaire quand il y est rattaché.
  function nomDe(texte, lignes) {
    var l = ligneDe(texte, lignes);
    return l && l.lien === LIEN.SALLE ? l.libelle : texte;
  }
  // Un ami mutuel verra-t-il cette salle ? (la règle de `social_salles`)
  function seVoit(texte, lignes) {
    var l = ligneDe(texte, lignes);
    return !!l && !!l.depuis && (l.lien === LIEN.SALLE || l.lien === LIEN.CHEZ_MOI);
  }

  // Ce que l'écran dit d'un texte noté tel quel : le même nom qu'une salle déjà choisie désigne cette salle, et se voit donc comme elle.
  function quiVoit(texte, lignes) { return seVoit(texte, lignes) ? 'Visible de tes amis mutuels' : 'Pour toi seul'; }

  // Choisir une salle à la fin d'une séance. `depuis` ne recule jamais au-delà d'un premier choix, et ne vient jamais d'une séance d'avant.
  function choix(salle, lignes, debut, maintenant) {
    var texte = salle.chezMoi ? TEXTE_CHEZ_MOI : salle.libelle;
    var l = ligneDe(texte, lignes), deja = l && l.depuis && (l.lien === LIEN.SALLE || l.lien === LIEN.CHEZ_MOI) ? l.depuis : null;
    return { texte: texte, lien: salle.chezMoi ? LIEN.CHEZ_MOI : LIEN.SALLE, reference: salle.chezMoi ? null : salle.reference, libelle: salle.chezMoi ? null : salle.libelle,
      depuis: deja || debut, modifie_le: maintenant };
  }
  // « C'est la même salle » / « Non » / « Annuler », pour un texte d'avant : jamais de `depuis`.
  function rattachement(texte, courant, oui, lignes, maintenant) {
    var l = oui ? ligneDe(courant, lignes) : null;
    return { texte: texte, lien: l ? LIEN.SALLE : oui === false ? LIEN.AUTRE : LIEN.AUCUN, reference: l ? l.reference : null, libelle: l ? l.libelle : null,
      depuis: null, modifie_le: maintenant };
  }
  function poser(lignes, ligne) {
    var cle = cleDe(ligne.texte);
    return (lignes || []).filter(function (l) { return cleDe(l.texte) !== cle; }).concat([ligne]);
  }
  // Mes lignes et celles du serveur : la plus récente gagne ; `aPoser`, ce que l'appareil a de plus récent (hors ligne, ou base pas encore prête).
  function fondre(locales, serveur) {
    var par = {}, aPoser = [];
    (serveur || []).forEach(function (l) { par[cleDe(l.texte)] = l; });
    (locales || []).forEach(function (l) {
      var s = par[cleDe(l.texte)];
      if (s && Date.parse(s.modifie_le) >= Date.parse(l.modifie_le)) return;
      par[cleDe(l.texte)] = l;
      aPoser.push(l);
    });
    return { lignes: Object.keys(par).map(function (k) { return par[k]; }), aPoser: aPoser };
  }

  // « C'est la même salle ? » : le texte libre le plus récent d'avant qui partage un vrai mot avec la salle du jour, sans réponse donnée. Un nom sans
  // aucun mot commun ne se demande pas (« Garage » et « Basic-Fit »).
  function texteARattacher(seances, courant, lignes, saufId) {
    var l = ligneDe(courant, lignes);
    if (!l || l.lien !== LIEN.SALLE) return null;
    var du = {}, meilleur = null;
    mots(l.libelle).forEach(function (m) { if (m.length > 2) du[m] = true; });
    (seances || []).forEach(function (s) {
      if (!s || s.id === saufId || !s.salle || !cleDe(s.salle) || cleDe(s.salle) === cleDe(courant)) return;
      var a = ligneDe(s.salle, lignes);
      if ((a && a.lien !== LIEN.AUCUN) || !mots(s.salle).some(function (m) { return du[m]; })) return;
      if (!meilleur || Date.parse(s.debut) > Date.parse(meilleur.debut)) meilleur = s;
    });
    return meilleur ? String(meilleur.salle).trim() : null;
  }

  // La liste où choisir : le recensement (`v2/salles/france.json`), puis les salles ajoutées qu'il n'a pas encore (« à confirmer »).
  function annuaire(officielles, ajoutees) {
    var vues = {};
    var liste = (officielles || []).map(function (s) {
      var x = { reference: s[0], nom: s[1], ville: s[2], lat: s[3], lon: s[4], libelle: s[1] + ', ' + s[2] };
      vues[mots(x.libelle).join(' ')] = true;
      return x;
    });
    (ajoutees || []).forEach(function (a) {
      var libelle = a.nom + ', ' + a.ville;
      if (vues[mots(libelle).join(' ')]) return;
      liste.push({ reference: 'A:' + a.id, id: a.id, nom: a.nom, ville: a.ville, libelle: libelle, aConfirmer: true, mienne: !!a.mienne });
    });
    liste.forEach(function (x) { x.cherche = mots(x.libelle).join(' '); });
    return liste;
  }
  // La liste officielle : un fichier de l'app, demandé quand on ouvre le choix, gardé ensuite par le service worker (elle se relit hors ligne).
  function lireLaListe() {
    return racine.fetch('/salles/france.json').then(function (r) { if (!r.ok) throw new Error('la liste des salles : ' + r.status); return r.json(); });
  }
  // La distance à vol d'oiseau, en km : assez juste pour trier et dire « 3 km ».
  function distance(a, b) {
    var r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r;
    return Math.sqrt(x * x + y * y) * 6371;
  }
  function kmTexte(km) { return km < 1 ? 'moins de 1 km' : Math.round(km) + ' km'; }
  function parDistance(liste, pres) {
    return liste.filter(function (s) { return s.lat !== undefined; }).map(function (s) { return { s: s, km: distance(pres, s) }; }).sort(function (a, b) { return a.km - b.km; });
  }
  // `pres` : la position donnée une fois, ou ma dernière salle ; seule la position se dit en kilomètres.
  function chercher(liste, texte, pres) {
    var q = mots(texte);
    if (!q.length) return { salles: [], reste: 0 };
    var trouvees = liste.filter(function (s) { return q.every(function (m) { return s.cherche.indexOf(m) >= 0; }); });
    var km = pres ? function (s) { return s.lat === undefined ? 1e6 : distance(pres, s); } : null;
    trouvees = trouvees.map(function (s, i) { return { s: s, km: km ? km(s) : i }; }).sort(function (a, b) { return a.km - b.km; }).map(function (x) { return x.s; });
    return { salles: trouvees.slice(0, MONTREES), reste: Math.max(0, trouvees.length - MONTREES) };
  }
  function autour(liste, position) { return parDistance(liste, position).slice(0, AUTOUR); }

  // Ce qui empêche d'ajouter une salle, en une phrase ; `null` si rien.
  function refusDAjout(nom, ville) {
    var n = String(nom || '').trim(), v = String(ville || '').trim();
    if (n.length < 2) return 'Il manque le nom de la salle.';
    if (v.length < 2) return 'Il manque la ville.';
    if (estUneAdresse(n + ' | ' + v)) return 'Pas d’adresse ici : le nom et la ville suffisent.';
    if ((n + ', ' + v).length > LIBELLE_MAX) return 'C’est trop long : raccourcis le nom.';
    return null;
  }
  // Le refus de la base, en une phrase.
  function phraseDuRefus(e) {
    var t = String((e && e.message) || '');
    if (/adresse/.test(t)) return 'Pas d’adresse ici : le nom et la ville suffisent.';
    if (/trop d/.test(t)) return 'Tu as déjà ajouté plusieurs salles. Réessaie demain.';
    if (/signalement/.test(t)) return 'Cette salle a été retirée après un signalement.';
    return null;
  }
  // Ce qu'un ami mutuel lit sur une séance (`social_salles`).
  function pourUnAmi(ligne, pseudo) { return !ligne ? null : ligne.chez_moi ? 'Home gym de ' + pseudo : ligne.libelle || null; }

  var MOTIFS = [
    { cle: 'chez_quelqu_un', texte: 'C’est chez quelqu’un' }, { cle: 'n_existe_pas', texte: 'Elle n’existe pas' },
    { cle: 'contenu_choquant', texte: 'Le nom est choquant' }, { cle: 'autre', texte: 'Autre raison' }
  ];

  var api = { LIEN: LIEN, TEXTE_CHEZ_MOI: TEXTE_CHEZ_MOI, NOM_MAX: NOM_MAX, LIBELLE_MAX: LIBELLE_MAX, MOTIFS: MOTIFS,
    cleDe: cleDe, estUneAdresse: estUneAdresse, ligneDe: ligneDe, identite: identite, nomDe: nomDe, seVoit: seVoit, quiVoit: quiVoit, choix: choix, rattachement: rattachement,
    poser: poser, fondre: fondre, texteARattacher: texteARattacher, annuaire: annuaire, lireLaListe: lireLaListe, chercher: chercher, autour: autour, kmTexte: kmTexte,
    refusDAjout: refusDAjout, phraseDuRefus: phraseDuRefus, pourUnAmi: pourUnAmi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THSalles = api;
})(typeof self !== 'undefined' ? self : globalThis);
