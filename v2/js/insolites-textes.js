// v2/js/insolites-textes.js — les succès insolites : les noms, les blagues, les devinettes et les dessins (delta du 24/12/2026).
//
// Validés mot pour mot par Aurélien (maquette « Succès insolites », 24/12/2026) : ils ne se changent pas en passant. QUAND on gagne est dans `insolites.js`, jamais ici.
// Les règles d'un texte : on rit de la situation, jamais de la personne ; sans masculin ni féminin ; `ailleurs` quand « la salle » serait faux (`Profil.enSalle`).
//   INSOLITES : { cle, famille (visible · secret · surprise), dessin, nom, condition, blague }, et pour un secret { devinette, indice }.
//   DESSINS : une liste `[balise, attributs]` posée par la fonction `svg()` de `rendu.js` (jamais du HTML), ou un texte court.
(function (racine) {
  'use strict';

  var INSOLITES = [
    // ── visibles ──
    { cle: 'passeport', famille: 'visible', dessin: 'passeport', nom: 'Passeport', condition: '3 exercices avec un pays ou une région dans le nom (bulgare, roumain, russe, nordique, turc…), en une ou plusieurs séances', blague: 'Trois visas, aucune valise.' },
    { cle: 'menagerie', famille: 'visible', dessin: 'patte', nom: 'Ménagerie', condition: '3 animaux différents dans le nom de tes exercices (ours, crabe, cobra, pigeon…), en une ou plusieurs séances', blague: 'Aucun animal n’a été maltraité pendant tes séries.' },
    { cle: 'revue_de_presse', famille: 'visible', dessin: 'journal', nom: 'Revue de presse', condition: '3 exercices avec «\u00a0presse\u00a0» dans le nom, en une ou plusieurs séances', blague: 'Trois presses. L’actualité n’a plus de secret pour toi.' },
    { cle: 'tapis_volant', famille: 'visible', dessin: 'tapis', nom: 'Tapis volant', condition: '5\u00a0km sur tapis, en tout', blague: 'Cinq kilomètres, et pas un mètre de parcouru.' },
    { cle: 'galere', famille: 'visible', dessin: 'barque', nom: 'Galère', condition: 'Ramer sur un rameur', blague: 'Tu as ramé. La mer n’est toujours pas venue.' },
    { cle: 'ascenseur', famille: 'visible', dessin: 'ascenseur', nom: 'Ascenseur en panne', condition: 'Monter des étages sur l’escalier de cardio', blague: 'L’ascenseur marchait, pourtant.' },
    { cle: 'quatre_barres', famille: 'visible', dessin: 'reseau', nom: 'Quatre barres', condition: 'Squat, développé couché, soulevé de terre et militaire à la barre, pas forcément le même jour', blague: 'Quatre barres. Le réseau est excellent.' },
    { cle: 'legende_urbaine', famille: 'visible', dessin: 'pantalon', nom: 'Légende urbaine', condition: 'Une séance rien que pour les jambes', blague: 'La séance jambes existe. Il y a des témoins.' },
    { cle: 'mains_poches', famille: 'visible', dessin: 'poche', nom: 'Les mains dans les poches', condition: 'Une séance entière sans matériel ni charge, 3 exercices ou plus', blague: 'Rien à ranger après.' },
    { cle: 'chaise', famille: 'visible', dessin: 'chaise', nom: 'Chaise non fournie', condition: 'Tenir la chaise contre un mur', blague: 'Le mur, lui, était livré avec.' },
    { cle: 'corde_a_ton_arc', famille: 'visible', dessin: 'arc', nom: 'Plus d’une corde à ton arc', condition: '2 exercices avec «\u00a0corde\u00a0» dans le nom, en une ou plusieurs séances', blague: 'Deux cordes. Il ne manque plus que l’arc.' },
    { cle: 'ding_dong', famille: 'visible', dessin: 'cloche', nom: 'Ding dong', condition: 'Un exercice avec une kettlebell', blague: 'Une cloche de plusieurs kilos, et pas un son.' },
    { cle: 'un_seul_voyage', famille: 'visible', dessin: 'sacs', nom: 'Un seul voyage', condition: 'La marche du fermier', blague: 'Toutes les courses d’un coup, sans faire deux voyages.' },
    { cle: 'decollage', famille: 'visible', dessin: 'fusee', nom: 'Décollage', condition: 'Une traction, avec ou sans aide', blague: 'La gravité a perdu un point.' },
    { cle: 'longue_minute', famille: 'visible', dessin: 'sablier', nom: 'La plus longue minute', condition: '60 secondes de gainage dans une séance, même en plusieurs fois', blague: 'En gainage, une minute en dure quinze.' },
    { cle: 'indecision', famille: 'visible', dessin: 'hautbas', nom: 'Indécision', condition: 'Des burpees', blague: 'Debout, au sol, debout, au sol. Tu as fini par choisir debout.' },
    { cle: 'haltere_ego', famille: 'visible', dessin: 'duo', nom: 'Haltère ego', condition: 'Une séance à plusieurs, dans le même groupe', blague: 'Deux fois plus de monde, trois fois plus de discussion.' },
    { cle: 'ca_roule', famille: 'visible', dessin: 'poulie', nom: 'Ça roule, ma poulie', condition: '3 exercices à la poulie dans la même séance', blague: 'Trois exercices qui ne tenaient qu’à un fil.' },
    { cle: 'vite_fait', famille: 'visible', dessin: 'chrono', nom: 'Vite fait, bien fait', condition: '3 exercices ou plus, dans une séance de 10 à 30 minutes', blague: 'Trente minutes à tout casser. Douche non comprise.' },
    { cle: 'table_de_cinq', famille: 'visible', dessin: '5×5', nom: 'Table de cinq', condition: '5\u00a0séries de 5 à la même charge', blague: 'Cinq fois cinq, vingt-cinq. Et on disait que les maths ne serviraient à rien.' },
    { cle: 'ciel_ouvert', famille: 'visible', dessin: 'plein', nom: 'À ciel ouvert', condition: 'Marche, course ou vélo dehors', blague: 'Plafond très haut, entrée gratuite, ouvert le dimanche.' },
    { cle: 'double_vie', famille: 'visible', dessin: 'portes', nom: 'Double vie', condition: 'T’entraîner dans une autre salle, puis revenir à la tienne, en notant les deux', blague: 'On ne dira rien à la première.' },
    { cle: 'cent_pompes', famille: 'visible', dessin: 'pompe', nom: 'Cent pompes', condition: '100 pompes, en tout', blague: 'Cent pompes, et aucune à ta pointure.' },
    { cle: 'squat_legal', famille: 'visible', dessin: 'cle', nom: 'Squat légal', condition: '100\u00a0séries de squat, en tout', blague: 'À ce niveau d’occupation, on te doit les clés.' },
    { cle: 'boomerang', famille: 'visible', dessin: 'boomerang', nom: 'Boomerang', condition: 'Un exercice à l’élastique', blague: 'Tu tires dessus, et ça revient.' },
    // ── à deviner ──
    { cle: 'bof', famille: 'secret', dessin: 'epaules', nom: 'Bof', devinette: 'Quand on ne sait pas quoi répondre.', indice: 'Un mouvement d’épaules.', condition: 'Des shrugs', blague: 'On t’a donné des kilos. Tu as haussé les épaules.' },
    { cle: 'bricolage', famille: 'secret', dessin: 'marteau', nom: 'Bricolage', devinette: 'Il en faut un pour planter un clou.', indice: 'Un curl qui porte un nom d’outil.', condition: 'Des curls marteau', blague: 'Des dizaines de coups de marteau. Toujours pas d’étagère.' },
    { cle: 'heures_sup', famille: 'secret', dessin: 'heuresup', nom: 'Heures sup', devinette: 'Tout est fini, mais personne ne l’a prévenu.', indice: 'Il compte les minutes.', condition: 'Oublier d’arrêter la séance, et accepter que l’app la termine à ta dernière série', blague: 'Tu as arrêté. Le chrono, lui, a fait des heures sup.' },
    { cle: 'bonjour_bonsoir', famille: 'secret', dessin: 'soir', nom: 'Bonjour, bonsoir', devinette: 'Question de politesse.', indice: 'En anglais, et pas à la bonne heure.', condition: 'Un good morning après 18\u00a0h', blague: 'Un good morning, à l’heure où on dit bonsoir.' },
    { cle: 'comme_un_lundi', famille: 'secret', dessin: 'lundi', nom: 'Comme un lundi', devinette: 'Ce jour-là, tout le monde fait pareil.', indice: 'Le début de la semaine, et le haut du corps.', condition: 'Des pectoraux un lundi', blague: 'Des pectoraux un lundi. Comme la moitié de la planète.' },
    { cle: 'salle_attente', famille: 'secret', dessin: 'telephone', nom: 'Salle d’attente', devinette: 'Prends un ticket, il y a du monde devant.', indice: 'Quelqu’un est assis à ta place.', condition: 'Repousser ou remplacer un exercice avec «\u00a0Machine prise\u00a0»', blague: 'La machine était prise. Par quelqu’un au téléphone, forcément.' },
    { cle: 'trois_sept', famille: 'secret', dessin: 'sept', nom: 'Trois sept', devinette: 'Le jackpot, sans machine à sous.', indice: 'Trois séries qui se ressemblent.', condition: 'Trois séries de 7 d’affilée', blague: '7, 7, 7. La machine n’a rendu aucune pièce.' },
    { cle: 'introuvables', famille: 'secret', dessin: 'disques', nom: 'Introuvables', devinette: 'Toujours par deux, jamais à leur place.', indice: 'Les plus petits de la famille, un de chaque côté de la barre.', condition: 'Une charge à la barre qui demande les disques de 1,25\u00a0kg', blague: 'Les disques de 1,25\u00a0kg existent. Tu les as trouvés.' },
    { cle: 'leve_tot', famille: 'secret', dessin: 'matin', nom: 'Lève-tôt', devinette: 'Les pigeons dormaient encore.', indice: 'Regarde l’heure, côté matin.', condition: 'Une séance commencée entre 4\u00a0h et 7\u00a0h', blague: 'Avant 7\u00a0h. Même le réveil n’a rien compris.' },
    { cle: 'couche_tard', famille: 'secret', dessin: 'lune', nom: 'Couche-tard', devinette: 'Demain est presque là.', indice: 'Les voisins ont déjà éteint.', condition: 'Une séance commencée entre 22\u00a0h et 4\u00a0h', blague: '22\u00a0h passées. Ton oreiller commençait à s’inquiéter.' },
    // ── surprises du calendrier ──
    { cle: 'fete_du_travail', famille: 'surprise', dessin: 'muguet', nom: 'Fête du Travail', condition: 'Une séance un 1er mai', blague: 'Le 1er mai, et quand même des séries de travail.' },
    { cle: 'faire_le_pont', famille: 'surprise', dessin: 'pont', nom: 'Faire le pont', condition: 'Un pont fessier en mai', blague: 'Tu as fait le pont. Sans poser un seul jour.' },
    { cle: 'chat_noir', famille: 'surprise', dessin: 'chat', nom: 'Chat noir', condition: 'Une séance un vendredi 13', blague: 'Vendredi 13. Un chat noir a compté tes reps.' },
    { cle: 'bonne_resolution', famille: 'surprise', dessin: 'liste', nom: 'Bonne résolution', condition: 'Une séance un 1er janvier', blague: 'La résolution n’a pas eu le temps de refroidir.' },
    { cle: 'souffler', famille: 'surprise', dessin: 'gateau', nom: 'Souffler n’est pas jouer', condition: 'Une séance le jour de ton anniversaire', blague: 'Joyeux anniversaire. Tu as soufflé, mais entre les séries.' },
    { cle: 'hors_saison', famille: 'surprise', dessin: 'pull', nom: 'Hors saison', condition: 'Un pull-over en juillet ou en août', blague: 'Un pull-over en plein été. Quelque part, une grand-mère est rassurée.' },
    { cle: 'double_file', famille: 'surprise', dessin: 'luge', nom: 'Double file', condition: 'Une séance un 24 ou un 25 décembre', blague: 'Une séance à Noël. Le traîneau était garé en double file.' }
  ];

  // Au compteur : une marche d'heures, son nom, sa blague en salle, et ailleurs quand elle change.
  var COMPTEUR = [
    { cle: 'compteur_1', heures: 1, nom: 'Première heure', salle: 'Une heure. Le plus dur, c’était de trouver le vestiaire.', ailleurs: 'Une heure. Le plus dur, c’était de quitter le canapé.' },
    { cle: 'compteur_5', heures: 5, nom: 'Meuble en kit', salle: 'Cinq heures. Le temps de monter une armoire en kit, notice comprise.' },
    { cle: 'compteur_12', heures: 12, nom: 'Tour du cadran', salle: 'Douze heures à la salle. Pour info, la porte d’entrée fait aussi sortie.', ailleurs: 'Douze heures à t’entraîner. Le canapé se pose des questions.' },
    { cle: 'compteur_24', heures: 24, nom: 'Nuit comprise', salle: 'Vingt-quatre heures, nuit comprise. Mises bout à bout, on précise.' },
    { cle: 'compteur_35', heures: 35, nom: 'Semaine de travail', salle: 'Trente-cinq heures. Non payées, par contre.' },
    { cle: 'compteur_100', heures: 100, nom: 'Partie des meubles', salle: 'Cent heures. À la salle, tu fais partie des meubles.', ailleurs: 'Cent heures. Tu fais partie du décor.' },
    { cle: 'compteur_168', heures: 168, nom: 'Du lundi au dimanche', salle: '168 heures\u00a0: une semaine entière sans fermer l’œil. Sur le papier.' },
    { cle: 'compteur_365', heures: 365, nom: 'Quinze jours de vacances', salle: '365 heures\u00a0: quinze jours pleins. On cherche encore la plage.' },
    { cle: 'compteur_730', heures: 730, nom: 'Un mois sur place', salle: '730 heures\u00a0: un mois entier. Le loyer, c’est l’abonnement.', ailleurs: '730 heures\u00a0: un mois entier. Toujours pas de loyer à payer.' },
    { cle: 'compteur_1000', heures: 1000, nom: 'Mille heures', salle: 'Mille heures. À ce stade, les haltères te tutoient.', ailleurs: 'Mille heures. À ce stade, le sol te tutoie.' },
    { cle: 'compteur_1607', heures: 1607, nom: 'Année de travail', salle: '1\u00a0607 heures\u00a0: une année à temps plein. Toujours pas de fiche de paie.' }
  ];
  // Une carte qui ne se gagne pas : ni clé, ni règle.
  var IMPOSSIBLE = { dessin: 'sortie', nom: 'Douze heures d’affilée', salle: 'Ne se gagne pas\u00a0: il faut bien sortir de la salle à un moment.', ailleurs: 'Ne se gagne pas\u00a0: il y a une vie après la dernière série.' };

  // Les titres à porter. Ceux des médailles ont leur nom et leur phrase dans `Modele.DITS_DES_TYPES`, lue aussi par « Tes médailles » et le film de l'année : jamais recopiés.
  var TITRES = {
    titre_couteau: { nom: 'Couteau suisse', phrase: 'De quoi tout faire, cure-dent compris.' },
    titre_insolites_5: { nom: 'Drôle d’oiseau', phrase: 'On commence à te repérer.' },
    titre_insolites_10: { nom: 'Phénomène', phrase: 'Ta réputation s’échauffe avant toi.' },
    titre_insolites_15: { nom: 'Hors catégorie', phrase: 'Le règlement n’avait pas prévu ça.' }
  };
  // `{ titre_lourde: { nom, phrase }, … }` : tous les titres à porter. Ceux du niveau vivent dans `rendu.js`.
  function titres() {
    var dits = racine.THModele.DITS_DES_TYPES, r = {};
    Object.keys(dits).forEach(function (k) { r['titre_' + k] = { nom: dits[k].titre, phrase: dits[k].phrase }; });
    return Object.assign(r, TITRES);
  }

  var DESSINS = {
    passeport: [['rect', { x: '5', y: '3', width: '14', height: '18', rx: '2' }], ['circle', { cx: '12', cy: '10', r: '3.6' }], ['path', { d: 'M8.4 10h7.2M12 6.4c-1.7 2-1.7 5.2 0 7.2M12 6.4c1.7 2 1.7 5.2 0 7.2M9 17.3h6' }]],
    patte: [['circle', { cx: '6.3', cy: '10', r: '1.7' }], ['circle', { cx: '10', cy: '6.2', r: '1.8' }], ['circle', { cx: '14.5', cy: '6.2', r: '1.8' }], ['circle', { cx: '18', cy: '10', r: '1.7' }], ['path', { d: 'M12.2 11c-3 0-5.4 2.9-5.4 5.2 0 1.9 1.7 2.6 3.1 2.2 1.5-.5 3-.5 4.5 0 1.5.4 3.2-.3 3.2-2.2 0-2.3-2.4-5.2-5.4-5.2z' }]],
    journal: [['rect', { x: '3.5', y: '4.5', width: '17', height: '15', rx: '1.5' }], ['path', { d: 'M7 8.5h5.5v4H7zM15.5 8.5H17M15.5 12.5H17M7 16h10' }]],
    tapis: [['path', { d: 'M2.5 11.5c3.2-3 6.3 2 9.5-1s6.3 1 9.5-1v4.5c-3.2 2-6.3-2-9.5 1s-6.3-2-9.5 1zM5 19.5h5M13 21h5' }]],
    barque: [['path', { d: 'M2.5 12.5h19c-1 3.7-4.2 5.5-9.5 5.5s-8.5-1.8-9.5-5.5zM8.5 12.5l8-8.5M15 2.8l3 2.8M3 21.5c2-1.2 3.5 1 6 0s4 1 6 0 4 1 6 0' }]],
    ascenseur: [['rect', { x: '4.5', y: '2.5', width: '15', height: '19', rx: '1' }], ['path', { d: 'M12 2.5v19M8.2 14.5V9M6.7 10.5L8.2 9l1.5 1.5M15.8 9v5.5M14.3 13l1.5 1.5 1.5-1.5' }]],
    reseau: [['path', { d: 'M5 20v-4M9.7 20v-7.5M14.4 20V8.5M19 20V4', 'stroke-width': '3' }]],
    pantalon: [['path', { d: 'M7 2.8h10l2 18.4h-5L12 10.5l-2 10.7H5zM6.7 6.5h10.6' }]],
    poche: [['path', { d: 'M4.5 4h15v9a7.5 7.5 0 0 1-15 0zM4.5 8.5h15M8.5 4v4.5M15.5 4v4.5' }]],
    chaise: [['path', { d: 'M7.5 3v10.5h9V21M7.5 13.5V21', 'stroke-dasharray': '2.2 2.6' }]],
    arc: [['path', { d: 'M7 2.5c8.5 3 8.5 16 0 19M7 2.5v19M3.5 12H21M17.8 8.8L21 12l-3.2 3.2' }]],
    cloche: [['path', { d: 'M8.3 10.3C6.5 7 8.3 3.3 12 3.3s5.5 3.7 3.7 7' }], ['circle', { cx: '12', cy: '15', r: '6.2' }]],
    sacs: [['path', { d: 'M2.5 9.5h8.3V20H2.5zM4.5 9.5V7.7a2.1 2.1 0 0 1 4.2 0v1.8M13.2 9.5h8.3V20h-8.3zM15.2 9.5V7.7a2.1 2.1 0 0 1 4.2 0v1.8' }]],
    fusee: [['path', { d: 'M12 2.3c3.7 3 4.7 7.2 3.5 12.2h-7C7.3 9.5 8.3 5.3 12 2.3zM8.3 11l-3.3 4v3.5l3.6-2.5M15.7 11l3.3 4v3.5L15.4 16M10.4 18l1.6 3.5 1.6-3.5' }], ['circle', { cx: '12', cy: '8.8', r: '1.6' }]],
    sablier: [['path', { d: 'M6 2.8h12M6 21.2h12M7.5 2.8c0 5 4.5 6.2 4.5 9.2s-4.5 4.2-4.5 9.2M16.5 2.8c0 5-4.5 6.2-4.5 9.2s4.5 4.2 4.5 9.2M10 18.8h4' }]],
    hautbas: [['path', { d: 'M8 19.5v-15M4.3 8.2L8 4.5l3.7 3.7M16 4.5v15M12.3 15.8l3.7 3.7 3.7-3.7' }]],
    duo: [['circle', { cx: '8', cy: '8', r: '3' }], ['circle', { cx: '16.2', cy: '8', r: '3' }], ['path', { d: 'M2.3 19.5c0-4 2.5-6 5.7-6 1.7 0 3.1.6 4.1 1.6 1-1 2.4-1.6 4.1-1.6 3.2 0 5.5 2 5.5 6' }]],
    poulie: [['circle', { cx: '11', cy: '7.5', r: '5' }], ['circle', { cx: '11', cy: '7.5', r: '1.3' }], ['path', { d: 'M6 7.5V21M16 7.5V15M13.5 15h5v5.5h-5z' }]],
    chrono: [['circle', { cx: '12', cy: '14', r: '7.3' }], ['path', { d: 'M9.8 2.8h4.4M12 2.8v3.9M13 10.3l-2.6 3.9h3.3l-2.6 3.7' }]],
    '5×5': '5×5',
    plein: [['circle', { cx: '16.5', cy: '6.5', r: '2.9' }], ['path', { d: 'M2.3 19.5l6.2-9.2 4.3 6.2 2.7-3.3 6.2 6.3z' }]],
    portes: [['path', { d: 'M3.5 4h7.3v16.5H3.5zM13.2 4h7.3v16.5h-7.3zM8.3 12.5v.1M15.7 12.5v.1' }]],
    pompe: [['path', { d: 'M2.8 7.5V17h18.4v-1.7c0-2.2-1.8-2.7-3.8-3.2-2.6-.7-4.2-2.1-5.2-4.6-2 1.5-6 1.8-9.4 0zM2.8 14h18.4M12.3 9.7l2-1.1M14 11.6l1.9-1.2' }]],
    cle: [['circle', { cx: '7.5', cy: '12', r: '4.3' }], ['path', { d: 'M11.8 12h9.7M17.5 12v3.7M21 12v2.7' }]],
    boomerang: [['path', { d: 'M3.5 20.3C3.5 10 10 3.5 20.3 3.5c1.6 0 1.6 3.2 0 3.5C12.3 8.3 8.3 12.3 7 20.3c-.3 1.6-3.5 1.6-3.5 0z' }]],
    epaules: [['circle', { cx: '12', cy: '5.8', r: '2.9' }], ['path', { d: 'M12 10.5v6M12 11.5c-3.2 0-4.3 1-5 3.3L3.3 11M12 11.5c3.2 0 4.3 1 5 3.3l3.7-3.8M9 21.3l3-4.8 3 4.8' }]],
    marteau: [['path', { d: 'M4.5 4.2h9.3c2.9 0 5 1.4 5.7 4.3h-5.3v1.8H4.5zM8.5 10.3V21h3V10.3' }]],
    heuresup: [['circle', { cx: '10.5', cy: '13.5', r: '7.2' }], ['path', { d: 'M10.5 9v4.5l3 2M19 2.8v5.4M16.3 5.5h5.4' }]],
    soir: [['path', { d: 'M2.5 18.5h19M6 18.5a6 6 0 0 1 12 0M12 9V5.5M5.7 12L3.5 9.8M18.3 12l2.2-2.2M8 21.5h8' }]],
    lundi: [['rect', { x: '3.8', y: '4.8', width: '16.4', height: '16', rx: '2' }], ['path', { d: 'M3.8 9.5h16.4M8 2.8v4M16 2.8v4M10.3 12.5v5h3.9' }]],
    telephone: [['rect', { x: '6.8', y: '2.3', width: '10.4', height: '19.4', rx: '2.2' }], ['path', { d: 'M10.8 18.7h2.4M10 7h4M10 10h4M10 13h2.2' }]],
    sept: '777',
    disques: [['circle', { cx: '8', cy: '13', r: '5.3' }], ['circle', { cx: '8', cy: '13', r: '1.2' }], ['circle', { cx: '17.7', cy: '13', r: '3.6' }], ['circle', { cx: '17.7', cy: '13', r: '.9' }]],
    matin: [['path', { d: 'M2.5 19h19M7 19a5 5 0 0 1 10 0M12 10.5v-7M9 6.3l3-2.8 3 2.8' }]],
    lune: [['path', { d: 'M19 14.7A8.2 8.2 0 1 1 9.7 4a6.7 6.7 0 0 0 9.3 10.7zM15 3.8h4.5l-4.5 5h4.5' }]],
    muguet: [['path', { d: 'M6 21.5C6.5 12 10 5.5 18.5 3M8 14.5c2.8 0 4.3 1 4.3 3.2M10 10.3c2.8 0 4.3 1 4.3 3.2M13 6.7c2.8 0 4.3 1 4.3 3.2' }], ['circle', { cx: '12.3', cy: '18.9', r: '1.3' }], ['circle', { cx: '14.3', cy: '14.7', r: '1.3' }], ['circle', { cx: '17.3', cy: '11.1', r: '1.3' }]],
    pont: [['path', { d: 'M2 16.5h20M5.5 20V6.5M18.5 20V6.5M5.5 6.5c3 7 10 7 13 0M2 11.5c1.8-1 3-2.7 3.5-5M22 11.5c-1.8-1-3-2.7-3.5-5M9 16.5v-6M15 16.5v-6M12 16.5v-4.7' }]],
    chat: [['path', { d: 'M4.8 3.5l4 3.3h6.4l4-3.3V13a7.2 7.2 0 0 1-14.4 0zM9.3 11.8v.1M14.7 11.8v.1M10.3 15.7l1.7 1 1.7-1M2 13.5h2.8M19.2 13.5H22' }]],
    liste: [['rect', { x: '4.8', y: '3.5', width: '14.4', height: '17.5', rx: '1.5' }], ['path', { d: 'M8 9l1.3 1.3 2.2-2.5M14 9.2h2.3M8 15l1.3 1.3 2.2-2.5M14 15.2h2.3' }]],
    gateau: [['path', { d: 'M3.8 13h16.4v7.5H3.8zM3.8 16.5c2 1.6 3.4-1 5.4 0s3.5 1.2 5.5 0 3.5 1 5.5 0M12 13V8.7M12 3c1.7 2 1.7 3.6 0 3.9-1.7-.3-1.7-1.9 0-3.9z' }]],
    pull: [['path', { d: 'M8 3.8l4 2 4-2 5.3 4.5-2.5 4L17 11v10H7V11l-1.8 1.3-2.5-4z' }]],
    luge: [['path', { d: 'M2.5 18.5h14.7a4 4 0 0 0 4-4.2M6 18.5V14M14.5 18.5V14M3.5 14h14M5 14l1-5.5h7.5l2.5 5.5' }]],
    sortie: [['path', { d: 'M4.5 3h9.5v18H4.5zM10.8 12v.1M16.3 12H22M19 9l3 3-3 3' }]]
  };

  // Le texte d'un gain, insolite ou marche d'heures : `{ cle, nom, dessin, blague, condition, marche }`.
  function de(cle, enSalle) {
    var x = INSOLITES.filter(function (t) { return t.cle === cle; })[0];
    if (x) return { cle: cle, nom: x.nom, dessin: DESSINS[x.dessin], blague: x.blague, condition: x.condition, marche: false };
    var m = COMPTEUR.filter(function (t) { return t.cle === cle; })[0];
    return m ? { cle: cle, nom: m.nom, dessin: m.heures < 1000 ? m.heures + '\u00a0h' : String(m.heures), blague: enSalle ? m.salle : m.ailleurs || m.salle, condition: null, marche: true } : null;
  }

  var api = { INSOLITES: INSOLITES, COMPTEUR: COMPTEUR, IMPOSSIBLE: IMPOSSIBLE, TITRES: TITRES, DESSINS: DESSINS, titres: titres, de: de };
  racine.THInsolitesTextes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
