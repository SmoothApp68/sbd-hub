// LA CARTE D'AIDE (24/12/2026, deltas/2026-12-24-parler-tri-des-phrases.md) — une phrase, un bouton d'appel, le numéro d'urgence en petit. Rien d'autre.
//
// Module PUR : `carte(genre, fuseau, date)` rend ce que l'écran pose. `genre` vient de `Parler.aideDe` : 'aide', ou 'danger' (c'est peut-être déjà
// fait : les secours d'abord). Le pays se lit au fuseau du téléphone, jamais à sa position ; rien n'est demandé, gardé ni envoyé. Pays inconnu ou ligne
// fermée : le 112, jamais le numéro d'un autre pays.
(function (racine) {
  'use strict';

  var CANADA = ('Toronto Montreal Vancouver Edmonton Winnipeg Halifax St_Johns Regina Moncton Glace_Bay Goose_Bay Whitehorse Yellowknife Iqaluit Nipigon ' +
    'Thunder_Bay Rainy_River Rankin_Inlet Resolute Cambridge_Bay Pangnirtung Swift_Current Dawson Dawson_Creek Fort_Nelson Creston Inuvik Blanc-Sablon ' +
    'Atikokan Coral_Harbour').split(' ').map(function (v) { return 'America/' + v; });
  // Sources des numéros, lues le 24/12/2026 : sante.gouv.fr, preventionsuicide.be, bag.admin.ch, 454545.lu, crtc.gc.ca.
  var PAYS = [
    { fuseaux: ['Europe/Paris', 'America/Guadeloupe', 'America/Martinique', 'America/Cayenne', 'America/Marigot', 'America/St_Barthelemy', 'America/Miquelon',
      'Indian/Reunion', 'Indian/Mayotte'], ecoute: '3114', urgences: ['15', '112'] },
    { fuseaux: ['Europe/Brussels'], ecoute: '0800 32 123', urgences: ['112'] },
    { fuseaux: ['Europe/Zurich'], ecoute: '143', urgences: ['144', '112'] },
    // Fermée la nuit : de 11 h à 23 h, jusqu'à 3 h le vendredi et le samedi soir.
    { fuseaux: ['Europe/Luxembourg'], ecoute: '45 45 45', urgences: ['112'], ouvre: 11, ferme: 23, fermeTard: 3, soirsTard: [5, 6] },
    { fuseaux: CANADA, ecoute: '988', urgences: ['911'] }
  ];
  var PARTOUT = '112';

  function paysDe(fuseau) {
    return PAYS.filter(function (p) { return p.fuseaux.indexOf(fuseau) >= 0; })[0] || null;
  }
  function ligneOuverte(p, date) {
    if (p.ouvre === undefined) return true;
    var h = date.getHours();
    var soir = new Date(date.getTime() - p.fermeTard * 3600000).getDay();   // après minuit : la soirée de la veille
    var tard = p.soirsTard.indexOf(soir) >= 0;
    return h < p.fermeTard ? tard : h >= p.ouvre && (h < p.ferme || tard);
  }
  function numero(n) { return { texte: n, lien: 'tel:' + n.replace(/\s/g, '') }; }

  function carte(genre, fuseau, date) {
    var p = paysDe(fuseau);
    var vue = { phrase: racine.THAssistant.AIDE };
    var bouton = function (n) { vue.appel = numero(n); vue.appel.texte = 'Appeler le ' + n; };
    if (!p) {
      bouton(PARTOUT);
      vue.petit = { avant: 'Ou les urgences de ton pays.', numeros: [] };
    } else if (genre === 'danger') {
      bouton(p.urgences[0]);
      vue.petit = ligneOuverte(p, date) ? { avant: 'Pour parler à quelqu’un : ', numeros: [numero(p.ecoute)] } : null;
    } else if (!ligneOuverte(p, date)) {
      bouton(p.urgences[0]);
      vue.petit = { avant: 'À partir de ' + p.ouvre + ' h : ', numeros: [numero(p.ecoute)] };
    } else {
      bouton(p.ecoute);
      vue.petit = { avant: 'En danger immédiat : ', numeros: p.urgences.map(numero) };
    }
    return vue;
  }

  var api = { PAYS: PAYS, carte: carte };
  racine.THAide = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
