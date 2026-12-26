// LA FICHE DES MACHINES (25/12/2026, v2-atelier/specs/deltas/2026-12-25-fiche-des-machines.md).
//
// Pour qui n'ose pas une machine parce qu'il ne sait pas quoi en faire : la régler, mettre la charge, s'installer. Module PUR (ni écran, ni réseau, ni calcul de charge) :
// les textes, et OÙ EN EST la fiche d'un exercice (`etat`). Une fiche dit ce que la personne doit sentir, jamais quel levier tirer : toutes les machines sont différentes.
// Les textes sont relus contre des guides de salles et d'universités (la liste est dans le delta) ; ce qui n'a pas de source y est dit.
(function (racine) {
  'use strict';

  // `texte` : la première série de la première fois. `toujours` : la même chose, relue à n'importe quelle séance.
  var CHARGES = {
    pile: { nom: 'À pile', texte: 'La tige dans le premier trou, en haut de la pile. Écris le chiffre de la plaque dans KG.',
      toujours: 'La tige sous la plaque de ta charge, et ce chiffre dans KG. La première fois : le premier trou, en haut de la pile.' },
    disques: { nom: 'À disques', texte: 'Un petit disque par tige. Écris le total dans KG.',
      toujours: 'Autant de chaque côté, et le total dans KG. La première fois : un petit disque par tige.' }
  };
  var AIDE = 'Les boutons et leviers de couleur servent à régler la machine.';

  // `charges` : les façons de charger de cette machine, la plus courante d'abord. `note` : ce qui se règle et se retient (absent : rien à noter).
  var FICHES = {
    chest_press_machine: { regle: 'Monte ou descends le siège : les poignées arrivent au milieu de la poitrine.', charges: ['pile', 'disques'],
      place: 'Dos contre le dossier, pieds à plat.', note: 'siège' },
    chest_press_incline_machine: { regle: 'Monte ou descends le siège : les poignées arrivent en haut de la poitrine.', charges: ['pile', 'disques'],
      place: 'Dos contre le dossier, pieds à plat.', note: 'siège' },
    presse_epaules_assis_machine: { regle: 'Monte ou descends le siège : les poignées arrivent à hauteur d’épaules.', charges: ['pile', 'disques'],
      place: 'Dos contre le dossier, pieds à plat.', note: 'siège' },
    tirage_poitrine_poulie: { regle: 'Descends le coussin : assis, il touche tes cuisses et te garde sur le siège.', charges: ['pile'],
      place: 'Debout, prends la barre un peu plus large que les épaules, puis assieds-toi avec elle.', note: 'coussin' },
    tirage_poitrine_machine: { regle: 'Descends le coussin : assis, il touche tes cuisses et te garde sur le siège.', charges: ['pile', 'disques'],
      place: 'Prends les poignées, puis assieds-toi face à la machine.', note: 'coussin' },
    rowing_poulie_assis: { regle: 'Accroche la petite poignée en V au câble. Le reste ne se règle pas, le plus souvent.', charges: ['pile'],
      place: 'Pieds sur les cale-pieds, genoux un peu pliés, dos droit.' },
    leg_curl_assis: { regle: 'Dossier : tes genoux arrivent au bord du siège. Rouleau du bas : juste au-dessus des talons.', charges: ['pile', 'disques'],
      place: 'Fesses au fond du siège, puis baisse le coussin du haut sur tes cuisses.', note: 'dossier, rouleau' },
    extension_jambes: { regle: 'Dossier : tes genoux arrivent au bord du siège. Rouleau : juste au-dessus des chevilles.', charges: ['pile', 'disques'],
      place: 'Fesses au fond du siège, pieds derrière le rouleau, mains sur les poignées.', note: 'dossier, rouleau' },
    hip_thrust_machine: { regle: 'Pose la ceinture ou le coussin sur tes hanches. Pieds largeur d’épaules.', charges: ['disques', 'pile'],
      place: 'Haut du dos contre l’appui. Monte un peu les hanches pour débloquer, et rebloque avant de te lever.', note: 'place des pieds' },
    extension_mollets_debout_machine: { regle: 'Descends les appuis : ils touchent tes épaules quand tes genoux sont un peu pliés.', charges: ['pile', 'disques'],
      place: 'L’avant des pieds au bord de la plateforme, talons dans le vide. Tends les genoux pour débloquer.', note: 'hauteur des appuis' },
    extension_mollets_assis: { regle: 'Coussin sur le bas des cuisses, près des genoux.', charges: ['disques', 'pile'],
      place: 'L’avant des pieds au bord de la plateforme, talons dans le vide. Le levier débloque ; remets-le à la fin.', note: 'coussin' },
    extension_des_triceps_au_dessus_de_la_tete_cable: { regle: 'Fais glisser la poulie à hauteur de ta tête. Accroche la corde.', charges: ['pile'],
      place: 'Dos à la poulie, corde derrière la tête, un grand pas en avant.', note: 'hauteur de la poulie' },
    extension_triceps_poulie_haute: { regle: 'Fais glisser la poulie au-dessus de ta tête. Accroche une barre courte.', charges: ['pile'],
      place: 'Face à la poulie, coudes le long du corps.', note: 'hauteur de la poulie' },
    tirage_vers_visage: { regle: 'Fais glisser la poulie juste au-dessus de ta tête. Accroche la corde.', charges: ['pile'],
      place: 'Face à la poulie, recule jusqu’à avoir les bras tendus.', note: 'hauteur de la poulie' },
    elevation_laterale_poulie: { regle: 'Fais glisser la poulie tout en bas. Accroche une poignée.', charges: ['pile'],
      place: 'De profil, la poignée dans la main la plus loin de la poulie.', note: 'hauteur de la poulie' },
    crunch_poulie: { regle: 'Fais glisser la poulie en haut. Accroche la corde.', charges: ['pile'],
      place: 'À genoux face à la poulie, mains contre la tête.', note: 'hauteur de la poulie' },
    presse_a_cuisses_horizontal: { regle: 'Avance ou recule le siège : au départ, genoux pliés à angle droit.', charges: ['pile'],
      place: 'Pieds au milieu, largeur de hanches, bas du dos collé.', note: 'siège' },
    presse_a_cuisses: { regle: 'Incline le dossier : ton bas du dos y reste collé quand tu descends.', charges: ['disques'],
      // Un plateau vide pèse 53 kg (Hammer Strength) à 75,7 kg (PureGym) : la première série d'un débutant se fait sans disque (`Modele.plateauDejaLourd`, un test tient les deux ensemble).
      vide: { texte: 'Aucun disque pour la première série : le plateau pèse déjà 50 à 75 kg. KG ne compte que tes disques, donc 0.',
        toujours: 'Autant de chaque côté, et le total des disques dans KG. Le plateau pèse déjà 50 à 75 kg : il ne se compte pas. La première fois, si tu débutes : aucun disque, donc 0.' },
      place: 'Pieds au milieu. Pousse, ouvre les poignées de sécurité. Referme-les avant de sortir.', note: 'dossier' }
  };

  // LES MODÈLES D'UNE MÊME MACHINE : au catalogue, ce sont des exercices différents (leurs charges ne se comparent pas). Le premier est celui que les salles conseillent d'abord.
  var FAMILLES = {
    presse: { question: 'Laquelle ressemble à la tienne ?', modeles: [
      { slug: 'presse_a_cuisses_horizontal', nom: 'Assise', detail: 'Tu pousses devant toi. La plus simple pour commencer.' },
      { slug: 'presse_a_cuisses', nom: 'Inclinée', detail: 'Le plateau monte en biais.' },
      { slug: 'presse_cuisses_verticale_machine', nom: 'Verticale', detail: 'Sur le dos, tu pousses vers le haut.' }
    ] }
  };

  // « PLACE TES PIEDS », à la presse. Ce que les mesures montrent, et rien de plus : 10 à 14 personnes entraînées, l'activité d'un muscle, pas sa croissance.
  var PIEDS = {
    titre: 'Place tes pieds',
    lignes: [
      { nom: 'Au milieu, largeur de hanches', texte: 'Le départ, quel que soit ton but.' },
      { nom: 'Plus haut', texte: 'Peut-être un peu plus de fessiers quand la charge est lourde.' },
      { nom: 'Plus bas', texte: 'Peut-être un peu plus l’avant de la cuisse. Les mesures ne sont pas d’accord. Garde les talons posés.' },
      { nom: 'Écartés, pointes ouvertes', texte: 'Pas de différence claire sur les cuisses. Prends l’écart où tu es à l’aise.' }
    ],
    source: 'De petites mesures, sur 10 à 14 personnes entraînées. Elles disent quel muscle travaille pendant la série, pas lequel grossit le plus.'
  };

  function possede(o, c) { return Object.prototype.hasOwnProperty.call(o, c); }
  function ficheDe(slug) { return possede(FICHES, slug) ? FICHES[slug] : null; }
  function familleDe(slug) {
    return Object.keys(FAMILLES).filter(function (f) { return FAMILLES[f].modeles.some(function (m) { return m.slug === slug; }); })[0] || null;
  }
  // `null` : cet exercice n'existe pas en plusieurs modèles.
  function choixDuModele(slug) {
    var f = familleDe(slug);
    return f ? { famille: f, question: FAMILLES[f].question, modeles: FAMILLES[f].modeles.map(function (m) { return Object.assign({ image: imageDe(m.slug) }, m); }) } : null;
  }
  function plusieursModeles(slugs, slug) {
    var f = familleDe(slug);
    return f !== null && slugs.filter(function (s) { return familleDe(s) === f; }).length > 1;
  }
  // « ÇA NE VA PAS AVEC CET EXERCICE » (delta `2026-12-26-ca-ne-va-pas.md`) : ce qu'un coach met à la place de cette machine à quelqu'un qui débute, le plus simple d'abord. Jamais une
  // variante de la même machine (absente, elle l'est aussi), jamais une barre. Aucun de libre : la liste « Changer d'exercice », comme avant.
  var A_LA_PLACE = {
    chest_press_machine: ['developpe_couche_haltere', 'pompes_genoux'],
    chest_press_incline_machine: ['developpe_couche_incline_haltere', 'chest_press_machine'],
    presse_epaules_assis_machine: ['developpe_militaire_assis_haltere'],
    tirage_poitrine_poulie: ['tirage_poitrine_machine', 'traction_assistee', 'rowing_haltere'],   // une salle sans ces machines : le dos, par un autre geste
    tirage_poitrine_machine: ['tirage_poitrine_poulie', 'traction_assistee', 'rowing_haltere'],
    rowing_poulie_assis: ['rowing_assis_machine', 'rowing_haltere'],
    leg_curl_assis: ['leg_curl_allonge_machine', 'souleve_de_terre_roumain_haltere'],
    extension_jambes: ['squat_goblet_haltere', 'squat_poids_du_corps', 'fente_arriere_haltere'],
    hip_thrust_machine: ['pont_fessier', 'hip_thrust_haltere'],
    extension_mollets_debout_machine: ['presse_mollets_machine', 'extension_mollets_debout_haltere'],
    extension_mollets_assis: ['extension_mollets_debout_machine', 'extension_mollets_debout_haltere'],
    extension_des_triceps_au_dessus_de_la_tete_cable: ['extension_triceps_haltere', 'extension_triceps_machine'],
    extension_triceps_poulie_haute: ['extension_triceps_machine', 'extension_triceps_haltere'],
    tirage_vers_visage: ['oiseau_machine', 'oiseau_haltere'],
    elevation_laterale_poulie: ['elevation_laterale_haltere', 'elevation_laterale_machine'],
    crunch_poulie: ['crunch_machine', 'crunch'],
    presse: ['squat_goblet_haltere', 'squat_poids_du_corps', 'fente_arriere_haltere']
  };
  // Le premier que `libre` accepte (au catalogue, avec son matériel, ni écarté ni déjà là), ou `null`.
  function aLaPlace(slug, libre) { return (A_LA_PLACE[familleDe(slug) || slug] || []).filter(libre)[0] || null; }
  // Cette machine et ses autres modèles : absente de la salle, ou pas à l'aise dessus, la question n'est plus celle du modèle.
  function memesMachines(slug) { var f = familleDe(slug); return f ? FAMILLES[f].modeles.map(function (m) { return m.slug; }) : [slug]; }
  var NE_VA_PAS = 'Ça ne va pas avec cet exercice';
  // Trois sorties, jamais « pourquoi ? » : la réponse n'est écrite nulle part. `carnet` : le coach se tait, la personne choisit elle-même.
  // `modele` : la machine existe en plusieurs modèles et le sien se change encore.
  function sorties(carnet, modele) {
    var autre = carnet ? 'Tu choisis un autre exercice.' : 'Le coach te propose un autre exercice.';
    return (modele ? [{ cle: 'modele', nom: 'Ce n’est pas ce modèle', detail: 'Tu choisis le tien parmi les images.' }] : []).concat([{ cle: 'prise', nom: 'Elle est prise', detail: 'Plus tard, ou un autre exercice pour aujourd’hui.' },
      { cle: 'absente', nom: 'Absente de ta salle', detail: autre },
      { cle: 'pas_a_l_aise', nom: 'Pas à l’aise dessus', detail: autre }]);
  }
  // La case « Remplacer aussi dans ton programme ». `seances` : [{ nom, vers }], ce que chacune recevrait (`vers` nul : rien à y mettre) ; `vers`, `nommer` : le remplaçant du jour et les noms.
  function motsDuProgramme(seances, vers, nommer) {
    var guillemets = function (l) { return racine.THModele.enumerer(l.map(function (x) { return '«\u00a0' + x.nom + '\u00a0»'; })); };
    var pareil = seances.filter(function (x) { return x.vers === vers; }), rien = seances.filter(function (x) { return !x.vers; });
    var phrases = pareil.length ? ['Dans ' + guillemets(pareil) + '.'] : [];
    seances.forEach(function (x) { if (x.vers && x.vers !== vers) phrases.push('Dans ' + guillemets([x]) + ', ce sera ' + nommer(x.vers) + '.'); });
    if (rien.length) phrases.push(guillemets(rien) + (rien.length > 1 ? ' ne changent pas.' : ' ne change pas.'));
    return phrases.concat('Et le coach ne te proposera plus cette machine.').join(' ');
  }
  function piedsDe(slug) { return familleDe(slug) === 'presse' ? PIEDS : null; }
  function imageDe(slug) { return '/widget/' + slug + '.webp'; }

  // Les étapes, dans l'ordre où elles se font : la charge se met avant de s'asseoir. `sansCharge` (« Juste un carnet ») : le coach ne dit rien de la charge.
  function etapesDe(slug, sansCharge, toujours) {
    var f = ficheDe(slug);
    if (!f) return [];
    var e = [{ cle: 'regle', titre: 'Règle-la', texte: f.regle }];
    if (!sansCharge) {
      e.push({ cle: 'charge', titre: 'Mets la charge', choix: f.charges.map(function (c) {
        return { cle: c, nom: CHARGES[c].nom, texte: (f.vide || CHARGES[c])[toujours ? 'toujours' : 'texte'] };
      }) });
    }
    e.push({ cle: 'place', titre: 'Installe-toi', texte: f.place });
    return e;
  }

  // OÙ EN EST LA FICHE d'un exercice de la séance. Une seule place, sous son nom ; son contenu suit le moment. `o` :
  //   slug, neuf (jamais fait), debutant, faites (séries validées aujourd'hui), courant (l'exercice qui attend), reglage (ce que la personne a noté), modele (sa réponse pour la famille),
  //   rechoisir (elle a demandé à revoir les modèles), plusieurs (la séance porte déjà deux modèles de cette machine : c'est voulu, on ne demande rien).
  // `null` : rien. 'reglage' : sa note. 'modele' : le choix. 'ouverte' : la fiche. 'noter' : la première série est faite. 'lien' : « Comment faire » seul.
  function etat(o) {
    var f = ficheDe(o.slug), famille = familleDe(o.slug);
    var guide = o.debutant === true && o.neuf === true;
    if (guide && o.courant === true && !(o.faites > 0) && famille !== null && o.plusieurs !== true && (o.rechoisir === true || o.modele !== o.slug)) return 'modele';
    if (o.reglage) return 'reglage';
    if (guide && f) {
      if (!(o.faites > 0)) return o.courant === true ? 'ouverte' : 'lien';
      if (f.note) return 'noter';
    }
    return o.neuf === true ? 'lien' : null;
  }

  // L'EXERCICE QUI ATTEND : le premier, dans l'ordre de la séance, qui a encore une série à faire et aucune de faite, s'il n'y a pas d'exercice commencé avant lui hors de son
  // superset. Une seule fiche ouverte à la fois. `exercices` : [{ faites, reste, groupe }].
  function exerciceQuiAttend(exercices) {
    var l = exercices || [], k = -1;
    for (var i = 0; i < l.length && k < 0; i++) if (l[i].reste > 0) k = i;
    if (k < 0) return -1;
    if (!(l[k].faites > 0)) return k;
    var g = l[k].groupe;
    if (g === null || g === undefined) return -1;
    for (var j = k + 1; j < l.length; j++) if (l[j].groupe === g && l[j].reste > 0 && !(l[j].faites > 0)) return j;
    return -1;
  }

  // Le réglage noté vit à côté de la note de l'exercice (`profiles.notes_exercices`), sous SA clé : ni l'une ni l'autre ne s'efface, et la note de la dernière fois reste visible.
  var REGLAGE_MAX = 60;
  function cleDuReglage(slug) { return slug + ':reglage'; }
  function reglageNote(notes, slug) {
    var n = notes && typeof notes === 'object' && !Array.isArray(notes) ? notes[cleDuReglage(slug)] : null;
    return n && typeof n.texte === 'string' && n.texte.trim() ? n.texte.trim() : null;
  }
  function reglageAEcrire(texte) {
    return String(texte === null || texte === undefined ? '' : texte).replace(/\s+/g, ' ').trim().slice(0, REGLAGE_MAX) || null;
  }
  function motsDuReglage(slug) {
    var f = ficheDe(slug);
    return { invite: 'Note ton réglage' + (f && f.note ? ' (' + f.note + ')' : ''), titre: 'Ton réglage',
      aide: 'Tel qu’il est écrit sur la machine, par exemple « cran 4 ». Tu le retrouves ici à chaque fois.' };
  }

  // La réponse « laquelle ressemble à la tienne ? », rangée avec les autres réponses aux cartes (`profiles.cartes_semaine`).
  function cleDuModele(slug) { var f = familleDe(slug); return f ? 'modele_' + f : null; }
  function modeleRepondu(reponses, slug) {
    var c = cleDuModele(slug), r = c && reponses && typeof reponses === 'object' ? reponses[c] : null;
    return r && typeof r.r === 'string' && familleDe(r.r) === familleDe(slug) ? r.r : null;
  }

  // « TA PREMIÈRE SÉANCE, COMMENT ÇA SE PASSE » (25/12/2026, delta 2026-12-25-ta-premiere-seance.md) : à lire chez soi, avant d'y aller. Ce que la personne va voir et faire, en une
  // ligne par exercice ; un exercice sans ligne ici se montre par son nom et son image. Ni masculin ni féminin, ni muscle, ni promesse.
  var GESTES = {
    presse_a_cuisses: 'Sur un siège, tu pousses un plateau avec les pieds.',   // sans dire où il est : le modèle n'est pas encore choisi
    presse_a_cuisses_horizontal: 'Sur un siège, tu pousses un plateau devant toi avec les pieds.',
    presse_cuisses_verticale_machine: 'Sur le dos, tu pousses un plateau vers le haut.',
    tirage_poitrine_poulie: 'Sur un siège, tu tires une barre vers toi.',
    tirage_poitrine_machine: 'Sur un siège, tu tires deux poignées vers toi.',
    rowing_poulie_assis: 'Tu tires une poignée vers le ventre.',
    chest_press_machine: 'Sur un siège, tu pousses deux poignées devant toi.',
    chest_press_incline_machine: 'Sur un siège, tu pousses deux poignées en biais, vers le haut.',
    presse_epaules_assis_machine: 'Sur un siège, tu pousses deux poignées au-dessus de ta tête.',
    leg_curl_assis: 'Sur un siège, tu plies les genoux contre un rouleau.',
    extension_jambes: 'Sur un siège, tu tends les genoux contre un rouleau.',
    hip_thrust_machine: 'Le dos contre un appui, tu montes les hanches.',
    extension_mollets_debout_machine: 'Debout, tu montes sur l’avant des pieds.',
    extension_mollets_assis: 'Sur un siège, tu montes sur l’avant des pieds.',
    extension_des_triceps_au_dessus_de_la_tete_cable: 'Dos à la poulie, tu tends les bras au-dessus de la tête.',
    extension_triceps_poulie_haute: 'Face à la poulie, tu tends les bras vers le bas.',
    tirage_vers_visage: 'Face à la poulie, tu tires une corde vers ton visage.',
    elevation_laterale_poulie: 'De profil à la poulie, tu montes le bras sur le côté.',
    crunch_poulie: 'À genoux devant une poulie, tu enroules le dos vers le sol.',
    souleve_de_terre_roumain_haltere: 'Deux haltères, tu te penches et tu remontes.',
    rowing_haltere: 'Une main en appui, tu tires un haltère vers la hanche.',
    squat_goblet_haltere: 'Un haltère contre la poitrine, tu plies les jambes et tu remontes.',
    squat_barre: 'Tu prends la barre sur son support, contre le haut du dos, puis tu plies les jambes et tu remontes.',
    developpe_couche_barre: 'La barre est sur son support, au-dessus du banc : tu la descends à ta poitrine et tu la repousses.',
    developpe_militaire_barre: 'Tu prends la barre sur son support, aux épaules, et tu la pousses au-dessus de ta tête.',
    planche: 'En appui sur les avant-bras, tu tiens le corps droit.',
    equilibre_une_jambe: 'Tu tiens sur une jambe, près d’un appui.',
    pompes_genoux: 'Des pompes, les genoux au sol.',
    pont_fessier: 'Sur le dos, tu montes les hanches.',
    rowing_inverse: 'Sous une barre basse, tu tires ta poitrine vers elle.',
    traction_negative: 'Tu pars du haut de la barre et tu descends lentement.',
    dips_negatif: 'Entre deux barres, tu pars du haut et tu descends lentement.',
    developpe_militaire_haltere: 'Debout, tu pousses deux haltères au-dessus de ta tête.',
    fente_arriere: 'Tu recules un pied, tu plies les jambes et tu reviens.',
    tractions_elastique: 'Un élastique te porte en partie : tu montes le menton au-dessus de la barre.',
    dips_torse_assiste: 'Une machine te porte en partie : entre deux barres, tu descends et tu remontes.',
    dips_torse_elastique: 'Entre deux barres, un élastique sous les genoux t’aide à remonter.',
    split_squat_bulgare_poids_du_corps: 'Un pied derrière toi sur un banc, tu plies la jambe de devant.',
    split_squat_bulgare: 'Un pied derrière toi sur un banc, un haltère dans chaque main, tu plies la jambe de devant.',
    developpe_couche_haltere: 'Sur un banc, tu pousses deux haltères au-dessus de ta poitrine.',
    developpe_couche_incline_haltere: 'Sur un banc au dossier relevé, tu pousses deux haltères vers le haut.',
    pompes_inclinees: 'Des pompes, les mains sur un appui haut.',
    extension_mollets_debout_haltere: 'Un haltère en main, l’avant des pieds au bord d’une marche, tu montes et tu descends les talons.',
    // Les remplaçants de « Ça ne va pas avec cet exercice ».
    developpe_militaire_assis_haltere: 'Sur un banc à dossier droit, tu pousses deux haltères au-dessus de ta tête.',
    traction_assistee: 'Une machine te porte en partie : tu montes le menton à hauteur des poignées.',
    rowing_assis_machine: 'Poitrine contre le coussin, tu tires deux poignées vers toi.',
    leg_curl_allonge_machine: 'Sur le ventre, tu ramènes les talons vers les fesses.',
    fente_arriere_haltere: 'Un haltère dans chaque main, tu recules un pied, tu plies les jambes et tu reviens.',
    squat_poids_du_corps: 'Sans rien porter, tu plies les jambes et tu remontes.',
    hip_thrust_haltere: 'Haut du dos sur un banc, un haltère sur les hanches, tu les montes.',
    presse_mollets_machine: 'L’avant des pieds au bord du plateau, jambes tendues, tu pousses avec la pointe.',
    extension_triceps_haltere: 'Un haltère tenu à deux mains au-dessus de la tête : tu plies les coudes, puis tu les tends.',
    extension_triceps_machine: 'Coudes sur le coussin, tu tends les bras.',
    oiseau_machine: 'Face au dossier, tu écartes les bras vers l’arrière.',
    oiseau_haltere: 'Le buste penché en avant, un haltère dans chaque main, tu écartes les bras.',
    elevation_laterale_haltere: 'Un haltère dans chaque main, tu montes les bras sur les côtés.',
    elevation_laterale_machine: 'Sur le siège, les coussins contre les bras, tu les montes sur les côtés.',
    crunch_machine: 'Sur le siège, tu enroules le dos vers l’avant.',
    crunch: 'Sur le dos, genoux pliés, tu décolles les épaules du sol.',
    l_sit_pieds_sol: 'Au sol, jambes tendues, tu pousses sur les mains pour décoller les fesses. Les talons restent posés.'
  };
  function gesteEnMots(slug) { return possede(GESTES, slug) ? GESTES[slug] : null; }
  var LIEN_PREMIERE = 'Ta première séance, comment ça se passe';
  // Au-delà de ce nombre d'exercices, on dit qu'on peut s'arrêter là : une convention, pas une règle prouvée. En dessous, on dit seulement que rien n'est perdu.
  var ASSEZ_POUR_UNE_PREMIERE = 4;
  // `o` : { debutant, enSalle, dejaVenu (au moins une séance dans l'historique), duree (la phrase de la carte, ou `null`), exercices: [{ slug, nom }] }. `null` : rien à montrer.
  function premiereSeance(o) {
    var ex = (o && o.exercices) || [];
    if (!ex.length || o.debutant !== true || o.enSalle !== true || o.dejaVenu !== false) return null;
    var machines = ex.some(function (e) { return ficheDe(e.slug) !== null; });
    return {
      lien: LIEN_PREMIERE, titre: 'Ta première séance', duree: o.duree ? o.duree + ', sans compter le vestiaire ni la marche.' : null,
      blocs: [
        { titre: 'Dans ton sac', texte: 'Tenue de sport, baskets propres, serviette, cadenas, gourde.' },
        { titre: 'En arrivant', texte: 'Vestiaire, puis 5 minutes de marche sur un tapis, le temps de repérer ' + (machines ? 'tes machines.' : 'les lieux.') }
      ],
      titreExercices: 'Tes exercices',
      exercices: ex.map(function (e) { return { slug: e.slug, nom: e.nom, image: imageDe(e.slug), geste: gesteEnMots(e.slug) }; }),
      fin: ex.length > ASSEZ_POUR_UNE_PREMIERE ? 'Tu peux t’arrêter après ' + racine.THModele.enLettres(ASSEZ_POUR_UNE_PREMIERE) + ' exercices : touche «\u00a0Terminer\u00a0», ce que tu as fait est gardé.' : 'Tu peux t’arrêter avant la fin : touche «\u00a0Terminer\u00a0», ce que tu as fait est gardé.'
    };
  }

  // 26/12/2026 — LA FIN D'UNE SÉANCE DE DÉBUTANT (specs/deltas/2026-12-26-la-suite-en-fin-de-seance.md) : ce qui revient dans la séance d'après, ou ce qu'elle a de neuf. Un fait et la suite.
  // Elle se tait d'elle-même : seulement tant que la séance d'après n'a jamais été faite. Rien n'y compte ce qui a été sauté ou remplacé : un exercice pas fait n'est jamais nommé.
  // `o` : { debutant, sansCoach (le coach se tait), suivante: { nom, dejaFaite, exercices: [{ slug, nom, neuf }] } ou `null`, faits: [les exercices faits aujourd'hui], notes: [ceux qui ont
  // un réglage noté] }. `null` : rien à dire.
  var REVIENNENT_DITS = 3;
  function phraseDeLaSuite(o) {
    var s = o && o.suivante;
    if (!s || !s.nom || !(s.exercices || []).length || s.dejaFaite || o.debutant !== true || o.sansCoach) return null;
    var M = racine.THModele, faits = o.faits || [], notes = o.notes || [];
    var reviennent = s.exercices.filter(function (e) { return faits.indexOf(e.slug) >= 0; })
      .filter(function (e, i, l) { return l.findIndex(function (x) { return x.nom === e.nom; }) === i; });
    if (!reviennent.length) {
      var neufs = s.exercices.filter(function (e) { return e.neuf; }).length, compte = M.enLettres(neufs);
      return 'Prochaine séance : ' + s.nom + '.' + (neufs ? ' ' + compte.charAt(0).toUpperCase() + compte.slice(1) + (neufs > 1 ? ' exercices nouveaux.' : ' exercice nouveau.') : '');
    }
    var dits = reviennent.slice(0, REVIENNENT_DITS).map(function (e) { return e.nom; }), autres = reviennent.length - dits.length;
    if (autres > 0) dits.push(M.enLettres(autres) + (autres > 1 ? ' autres' : ' autre'));
    return M.enumerer(dits) + (reviennent.length > 1 ? ' reviennent' : ' revient') + ' dans ' + s.nom + (reviennent.some(function (e) { return notes.indexOf(e.slug) >= 0; }) ? ', avec tes notes.' : '.');
  }

  var api = {
    phraseDeLaSuite: phraseDeLaSuite, premiereSeance: premiereSeance, GESTES: GESTES, ASSEZ_POUR_UNE_PREMIERE: ASSEZ_POUR_UNE_PREMIERE,
    AIDE: AIDE, REGLAGE_MAX: REGLAGE_MAX, FICHES: FICHES,
    aLaPlace: aLaPlace, memesMachines: memesMachines, sorties: sorties, motsDuProgramme: motsDuProgramme, gesteEnMots: gesteEnMots, NE_VA_PAS: NE_VA_PAS, A_LA_PLACE: A_LA_PLACE,
    ficheDe: ficheDe, choixDuModele: choixDuModele, plusieursModeles: plusieursModeles, piedsDe: piedsDe, imageDe: imageDe, etapesDe: etapesDe, etat: etat, exerciceQuiAttend: exerciceQuiAttend,
    cleDuReglage: cleDuReglage, reglageNote: reglageNote, reglageAEcrire: reglageAEcrire, motsDuReglage: motsDuReglage, cleDuModele: cleDuModele, modeleRepondu: modeleRepondu
  };
  racine.THFichesMachines = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
