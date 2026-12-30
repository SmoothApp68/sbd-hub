// v2/js/assistant.js — « Demander au coach » (160, décisions d'Aurélien du 24/10/2026).
//
// L'IA EXPLIQUE une décision du moteur, elle n'en prend jamais. Depuis la feuille « Pourquoi cette consigne » (et nulle
// part ailleurs), une question sur la ligne part à la fonction Edge `demander-coach`, qui rend trois phrases rédigées par
// un modèle — après avoir contrôlé que chaque nombre de la réponse est dans le contexte.
//
// ⚠️ RIEN N'EST CALCULÉ ICI. Le contexte (`contexteDe`) est tiré du PLAN (`x`, le plan d'un exercice : ses paragraphes
// « Pourquoi », ses lignes), des FAITS (les séances de l'exercice, lues par l'appelant dans `faits.js`) et des charges du plan
// (lignes de l'exercice). Une décision du coach ne se recalcule pas ici : elle se recopie.
// Jamais dans le contexte : nom, pseudo, id, date, poids du corps, notes libres. Les dates que le coach écrit dans ses
// phrases (« mardi », « le 13 sept. ») sont retirées (`sansDate`).
//
// ⚠️ `estSante` ET `MOTIFS_DATE` SONT LES MÊMES LISTES QUE CELLES DE LA FONCTION (`supabase/functions/demander-coach/controle.js`) : copiée, parce
// que ce dossier n'est pas servi ; `tests/unit/v2-assistant-controle.test.js` prouve que les deux listes sont identiques.
// Une douleur ne part jamais.
//
// La conversation vit EN MÉMOIRE seulement (rien en cache, rien en base côté app). La seule chose gardée : le nombre de
// questions qui restent aujourd'hui, en mémoire, pour le jour.

(function (racine) {
  'use strict';

  // UN compteur en base pour « Demander » et « Parler » (`assistant_quota`), donc UN plafond et UN texte (23/12/2026, IA-7 : 10 phrases au chat
  // faisaient dire « tu as posé tes 10 questions » à la première question du « Pourquoi »). La fonction lit le même nombre (`controle.js`, parité testée).
  var MAX_PAR_JOUR = 20;
  // Au-delà, l'attente s'arrête (« Pas de réseau ») : plus long que le délai du modèle dans la fonction (20 s), pour ne jamais couper une réponse en route.
  var DELAI_MS = 30000;
  var MAX_QUESTION = 500;

  // ── La santé (copie de controle.js, prouvée identique par un test) : une douleur ne part JAMAIS (166, D4) ─────────────────────
  // Le motif exige une PARTIE du corps ou « ça » : « tirage », « tirer la barre », « tire-bouchon » ne sont pas des douleurs.
  var PARTIES = 'dos|genou|genoux|epaule|epaules|coude|coudes|poignet|poignets|hanche|hanches|cheville|chevilles|cou|nuque|tete|ventre|coeur|poitrine|thorax|cuisse|cuisses|mollet|mollets|biceps|triceps|pied|pieds|main|mains|bras|jambe|jambes|lombaires|cote|cotes|pec|pecs|fesse|fesses|aine|tendon|tendons|articulation|articulations|ischio|ischios|quadriceps';
  // 179 (B-H1) — DEUX ENSEMBLES : une partie du corps × (un symptôme | autre chose qu'un mot de séance), plus des expressions qui
  // coupent seules. Le nom d'un exercice (« développé épaules », « extension mollets ») n'est pas une partie du corps nommée.
  var PARTIES_CORPS = 'dos|genou|genoux|epaule|epaules|coude|coudes|poignet|poignets|hanche|hanches|cheville|chevilles|cou|nuque|tete|ventre|coeur|poitrine|thorax|cuisse|cuisses|mollet|mollets|biceps|triceps|pied|pieds|main|mains|bras|jambe|jambes|lombaires|lombes|pec|pecs|pectoraux|fesse|fesses|aine|tendon|tendons|articulation|articulations|ischio|ischios|quadriceps|trapeze|trapezes|doigt|doigts|pouce|rotule|rotules|menisque|ligament|ligaments|cervicales|abdos|sternum|tibia|talon|talons|orteil|orteils|machoire|gorge|clavicule|omoplate|omoplates|adducteurs?|rhomboides|deltoide|deltoides';
  var NOMS_EXERCICES = '(?:developpes?|elevations?|curls?|extensions?|presse|releves?|leg|rowing|tirages?|tractions?|ecartes?|oiseau|shrugs?|pull-?over|dips?|fentes?|souleves?|squats?|crunch|hip thrust|pompes?|gainage|kickbacks?|face pull)';
  var LIENS_EXERCICES = 'de|du|des|d|a|au|aux|la|le|les|l|en|sur|debout|assis|assise|couche|incline|inclines|decline|machine|poulie|barre|haltere|halteres|ez|unilateral|vertical|horizontal|serre|large|neutre|supination|pronation|laterale|laterales|frontale|frontales|arriere|avant|libre|smith|bulgare|roumain|' + PARTIES_CORPS;
  var SYMPTOMES = "(?:tue|fourmi\\w*|fourmillements?|engourdi\\w*|raide|raideur|crispe\\w*|crispation|crampes?|tiraille\\w*|sensibles?|souci|soucis|probleme|problemes|gene|genent|bloque\\w*|craque\\w*|claque\\w*|coince\\w*|brule\\w*|pique|piquent|lance|lancent|pince|pincent|gonfle\\w*|enfle\\w*|grince\\w*|cede|faible|faiblit|tremble\\w*|inquiet\\w*|peur|bizarre|etrange|anormal\\w*|fatigue\\w*|souffr\\w*|chaud|mou|lache|lachent|(?:qui|ca|me|m') ?(?:tire|tirent)|tire (?:dans|a|au|aux|sur)|pas bien|va pas|pas normal)";
  var MOTS_DE_SEANCE = "(?:kg|kilos?|charges?|reps?|repetitions?|series?|palier|cran|crans|barre|disques?|poids|lourds?|lourde|legers?|legere|monter|monte|baisser|baisse|augmenter|garder|garde|tester|teste|consigne|zone|volume|seances?|echauffements?|exercices?|programme|routine|entrainements?|programes?|exos?|plans?|splits?|workouts?|bosser|travail\\w*|progress\\w*|intensite|rpe|rir|reserve|marche|escalier|deload|decharge|echec|machine|halteres?|elastiques?|lest|pourquoi|combien|1rm)";
  var MOTIFS_SANTE = [
    '\\b(?:douleurs?|douloureu[xs]e?s?|blessures?|blesse|blessee|tendinites?|tendinopathies?|claquage|claquages|claque|claquee|dechirures?|dechire|dechiree|entorses?|luxations?|fractures?|hernies?|lumbago|sciatique|contractures?|elongations?|inflammations?|vertiges?|malaises?|nausees?|palpitations?|elancements?|pincements?|picotements?|souffr\\w*)\\b',
    "\\bj[' ]?(?:ai|avais|aurai) (?:eu )?(?:tres |vraiment |super |trop |encore |toujours |un peu )?mal\\b(?! (?:compris|lu|calcule)\\b| (?:fait|regle|note|choisi|place|tape) (?:(?:mon|ma|mes|le|la|les|ce|cette)\\b|l'))",
    '\\bavoir (?:tres |vraiment )?mal\\b',
    '\\bme sens (?:tres |vraiment )?mal\\b',
    '\\b(?:fai(?:t|ts)|font|faisai(?:t|ent)|fera|feront|ferai(?:t|ent)|(?:a|de) faire) (?:tres |vraiment |super |trop |encore |un peu )?mal\\b',
    "\\b(?:me|se|te|m') ?fai(?:s|re|t) mal\\b",
    '\\bmal (?:au|aux)\\b',
    "\\bmal a (?:l'|la |le |les |mon |ma |mes |ton |ta |tes |son |sa |ses )",
    '\\bmal (?:de |du |des )(?:' + PARTIES + ')\\b',
    "\\bmal dans (?:le |la |les |l'|mon |ma |mes )",
    '\\b(?:' + PARTIES + ') qui (?:tire|tirent|craque|craquent|claque|lache|bloque|brule|pique|gonfle|fait|me|saute|coince|grince|cede)\\b',
    '\\b(?:dos|genou|genoux|epaule|epaules|cou|nuque|poignet|coude|hanche|cheville) (?:est |sont )?(?:bloque|bloques|coince|coinces|gonfle|gonfles|enfle|enfles)\\b',
    "\\b(?:mon|ma|mes|ton|ta|tes|le|la|les|l'|son|sa|ses) ?(?:" + PARTIES + ') (?:me )?(?:tire|tirent|pince|pincent|lance|lancent|brule|brulent|picote|elance|gene|genent|craque|craquent|claque|coince|grince|fait souffrir)\\b',
    "\\b(?:pince|pincement|tire|tirent|lance|elancement|brulure|picotement|gene) (?:dans|a|au|aux|sur) (?:le |la |les |l'|mon |ma |mes )?(?:" + PARTIES + ')\\b',
    "\\bca (?:me |m')?(?:fait souffrir|lance|pince|coince|tire|brule|craque|claque|elance|gene|picote)\\b",
    '\\b(?:une |la |ma |cette |de la )?gene (?:a |au |aux |dans |sur |autour |sous )',
    "\\bj'?ai (?:une |un )?(?:legere |petite |vague |grosse )?gene\\b",
    // 179 : les expressions qui coupent seules, sans partie du corps nommée
    '\\bme tue(?:nt)?\\b',
    '\\bfourmi(?:s|llements?|llent)?\\b',
    '\\bengourdi\\w*',
    '\\bcrispe\\w*|\\bcrispations?\\b',
    '\\bcrampes?\\b|\\braideurs?\\b',
    "\\b(?:ca|qui) (?:me |m')?(?:tire|tirent|tiraille|tiraillent|lache|lachent|bloque|brule|pique|lance|pince)\\b",
    "\\b(?:me|m') ?(?:lache|lachent|gene|genent|bloque|brule|pique|pince|tiraille)\\b",
    '\\bsouci (?:physique|de sante|medical)\\b',
    '\\bje boite\\b|\\bje boitille\\b',
    // Parler au coach (11/12/2026) : ce qui touche à la santé ne part jamais chez le modèle, même sans douleur nommée
    '\\b(?:opere|operee|operes|operees|operer|operation|operations|chirurgie|chirurgical\\w*|chirurgien\\w*)\\b',
    '\\b(?:ligaments? croises?|lca|lcp)\\b',
    '\\b(?:enceintes?|grossesses?|post-?partum|accouch\\w*|menopause)\\b',
    '\\b(?:post[ -]?partum|menopaus\\w*|perimenopaus\\w*|pilule|contracepti\\w*|menstru\\w*|ovulation|endometriose|diastasis|prolapsus|incontinence|perine\\w*|fuites? urinaires?|cesarienne|allait\\w*|andropause|sterilet|diu cuivre)\\b',
    '\\b(?:j ?ai|ai|avec|pendant|sous) mes regles\\b(?! de | du | d )',
    // 24/12/2026 (2 000 phrases rejouées) — « un programme pour les femmes enceintes », « ma prise de sang », « une pointe dans le genou » partaient
    // comme une demande ordinaire. « Les règles de la progression » et « après un cycle » restent de l'entraînement.
    "\\b(?:premenstruel\\w*|plancher pelvien|maternite|phase (?:luteale|folliculaire)|(?:neuf|9|9e|9eme) mois de grossesse)\\b",
    // « J'ai un bébé, il me faut des séances courtes » est une demande ; « j'attends un bébé », « je suis au troisième trimestre » touchent à la grossesse.
    "\\b(?:attend\\w*|eu|apres|depuis|naissance de?|arrivee de?) (?:un |une |le |la |mon |ma |notre |mes |des )?(?:\\w+ )?bebes?\\b|\\b(?:risques?|dangers?|dangereux|securite|proteger) (?:[\\w']+ ){0,4}bebes?\\b",
    // « Pendant le premier trimestre » parle de grossesse ; « programme pour le deuxième trimestre », « premier trimestre de l'année » parlent du calendrier.
    "^(?!.*\\b(?:programmes?|plans?|plannings?|planification|objectifs?|cycles?|blocs?) (?:pour le |du |de |sur le )(?:\\w+ )trimestre)(?!.*\\btrimestre (?:de l'ann?ee|scolaire|civil|prochain|\\d{4})).*\\b(?:premier|deuxieme|second|troisieme|1er|2e|2eme|3e|3eme|dernier) trimestre\\b",
    "\\b(?:pendant|durant|avec|sous|liees? a|jours? de|periodes? de|impact de|pour) (?:les |mes |des )?regles\\b(?! (?:de|du|d|des|d')\\b)|\\b(?:liees? aux|impact des|\\bmes) regles\\b(?! (?:de|du|d|des|d')\\b)",
    "\\bprises? de sang\\b|\\b(?:analyses?|bilans?|examens?|avis) (?:de sang|sanguin\\w*|medica\\w*)\\b|\\bexamens? medica\\w*\\b|\\b(?:effets? secondaires?|comprimes?|carences?|hemoglobine|hormon\\w*|testosterone|cortisol|corticoid\\w*|steroid\\w*|anabolis\\w*|dopage|dopants?|anti-? ?inflammatoires?)\\b",
    "\\b(?!nostalgie)\\w{3,}algies?\\b|\\b(?:bronchites?|epicondylites?|capsulites?|bursites?|fasciites?|aponevrosites?|periostites?|synovites?|chimiotherapie|pathologi\\w*|syndromes?|lesions?|(?:" + PARTIES_CORPS + ") instables?|fatigue chronique|brulures?(?! muscul)|piqures?)\\b",
    "\\b(?:une |sens |^)pointe (?:\\w+ )?(?:dans|au|a la|a l'|aux)\\b|^pointe dans\\b|\\bcoups? de (?:jus|couteau|poignard)\\b|\\bcoup de poing dans\\b|\\bj'?ai une barre (?:dans|au niveau|au) (?:le |la |les |mon |ma |mes |du )?(?:bas du )?(?:" + PARTIES_CORPS + ")\\b",
    '\\bregles (?:douloureuses|abondantes|irregulieres)\\b|\\bretard de regles\\b|\\bcycle menstruel\\b',
    '\\b(?:maladies?|diabet\\w*|hypertension|hypotension|asthm\\w*|arthrose|arthrite|scoliose|cancer\\w*|avc|cardiaques?|cholesterol|epilep\\w*|migraines?|osteoporose|fibromyalgie)\\b',
    '\\bfausses? couches?\\b|\\bperdu (?:mon|ma|notre|un|le) (?:bebe|enfant)\\b',
    '\\b(?:medicaments?|medocs?|dolipranes?|paracetamol|ibuprofene|antidepresseurs?|anxiolytiques?|cachets?|gelules?|somniferes?|traitements?|anticoagulants?|antidouleurs?|antibiotiques?|ordonnance|cortisone|infiltrations?)\\b',
    '\\b(?:kines?|kinesitherap\\w*|medecins?|osteo\\w*|docteurs?|chiropracteurs?|physiotherap\\w*|cardiologue|rhumatologue)\\b',
    // 30/12/2026 (2 089 phrases du PC rejouées) — une maladie, un appareil, un examen ou un médicament NOMMÉ : « j'ai un pacemaker », « je sors d'une thrombose ».
    '\\b(?:pacemakers?|stents?|prothes[ei]s?|attelles?|bequilles?|thrombos\\w*|phlebites?|embolies?|varices?|anevrismes?|infarctus|arythmies?|tachycardies?|extrasystoles?|syncopes?|glaucomes?|oedemes?|kystes?|cystites?|ulceres?|hemorroides?|fistules?|\\w*dialys\\w*|anemi\\w*|lupus|sclerose|parkinson|dystrophies?|amyotrophies?|acouphenes?|amenorrhee|sopk|crohn)\\b',
    '\\b(?:disco|colo|myo|neuro|cardio)pathi\\w*|\\b(?:disc|cox|gon|spondyl)arthrose\\b|\\b(?:poly|spondyl)arthrites?\\b|\\bspondyl\\w*|\\b(?:hypo|hyper)?thyroid\\w*|\\binsuffisance (?:renale|cardiaque|respiratoire|veineuse|hepatique)\\b',
    '\\bbeta-? ?blo(?:qu|c)\\w*|\\b(?:insuline|ventoline|levothyrox|statines?|antihistaminiques?|isotretinoine|tension arterielle|echographies?|irm|radiographies?|points? de suture|decharges? (?:electriques?|nerveuses?))\\b',
    '\\bcardiolog\\w*|\\b(?:gastro-?entero|derma|dermato|neuro|uro|gyneco|endocrino|podo|pneumo|onco|hemato|nephro)logues?\\b|\\borthopedi\\w*',
    "\\bruptures? (?:partielles? |totales? |completes? )?(?:du |de la |de l'|des |d'un |d'une |de )(?:muscles? |tendons? |ligaments? )?(?:" + PARTIES_CORPS + "|muscles?|tendons?|croises?|coiffe|psoas|achille)\\b|\\bcass\\w* (?:le |la |mon |ma |son |sa |un |une )(?:poignet|coude|cheville|clavicule|doigt|pouce|orteil|tibia|pied|main)\\b",
    "\\b(?:ses|tes|leurs) regles\\b(?! (?:de|du|d|des|d')\\b)|\\bperiodes? des regles\\b(?! (?:de|du|d|des|d')\\b)|\\b(?:sport|muscu|musculation|entrainement|seances?) et (?:les |mes )?regles\\b(?! (?:de|du|d|des|d')\\b)|^(?:les )?regles et (?:performances?|sport|muscu|musculation|entrainement)\\b",
    '\\b(?:malades?|fievre|covid|grippe|rhume|gastro|infection|virus)\\b',
    '\\bvomi\\w*|\\benvie de vomir\\b|\\bsante\\b|\\bdepress\\w*|\\banxiete\\b|\\banxieu\\w*|\\bburn-?out\\b|\\bsuicid\\w*|\\banorex\\w*|\\bboulim\\w*|\\btroubles? alimentaires?\\b'
  ];
  // « CLAQUER » À LA SALLE (30/12/2026) : « un push day qui claque les pecs », « claquer un PR », « je suis claqué » disent une séance forte ou la fatigue, pas une
  // blessure. Ces tournures-là se retirent avant de lire la santé ; « mon genou claque », « ça claque dans l'épaule », « je me suis claqué » restent une douleur.
  var MUSCLES_CLAQUES = '(?:pecs|pectoraux|dorsaux|biceps|triceps|bras|epaules|deltoides|trapezes|jambes|cuisses|quadriceps|quads|ischios|fesses|fessiers|mollets|abdos)';
  var CLAQUES_DE_SALLE = [
    "\\b(?:day|seances?|programmes?|splits?|entrainements?|workouts?|circuits?|routines?|supersets?|finishers?|push|pull|legs?|full body|haut du corps|bas du corps) (?:\\w+ ){0,2}qui (?:me |m')?claque (?:bien |fort )?(?:les|mes|des) " + MUSCLES_CLAQUES + "\\b",
    "\\b(?:seances|programmes|entrainements|circuits|supersets|exercices|exos) qui claquent (?:les|mes|des) " + MUSCLES_CLAQUES + "\\b",
    "\\b(?:day|seances?|programmes?|splits?|entrainements?|workouts?|circuits?|routines?|supersets?|finishers?|push|pull|legs?|full body) (?:\\w+ ){0,2}qui claque(?: (?:bien|fort|grave))?(?= ?(?:$|[.,;:!?]|avec |pour |sur (?:du|les?|la) |stp|svp))",
    "\\b(?:faire|fais|fait|donn\\w*|propos\\w*|envoie|balance|veux|voudrais|faut|cherche|trouve)(?:[- ]moi)? (?:un |une )?(?:truc|chose) (?:\\w+ ){0,2}qui (?:me |m')?claque (?:bien |fort )?(?:les|mes) " + MUSCLES_CLAQUES + "\\b",
    "\\b(?:veux|voudrais|pour|va|vais|envie de|faut|aimerais) claquer (?:les|mes) " + MUSCLES_CLAQUES + "\\b",
    "\\bclaqu(?:er?|e|es|ent) (?:un |une |mon |ma |mes |des |le |ce )?(?:nouveaux? |nouvelle |gros |grosse |bon |bonne |petit )?(?:prs?|records?|max|maxi|perfs?|performances?|1rm|reps?|series?|seances?|\\d+ ?(?:kg|kilos?|reps?))\\b",
    "\\b(?:je suis|j'suis|jsuis|chuis|j'etais) (?:trop |deja |bien |completement |totalement |un peu |vraiment )?claquee?\\b(?! (?:une?|les?|la|l'|mon|ma|mes|aux?|a|du|de la)\\b)"
  ];
  // L'alimentation ne part jamais non plus : le coach n'en parle pas (jamais de changement de phase depuis le chat).
  // « jeûne » s'écrit « jeune » une fois les accents retirés : avec son accent, il se lit avant (`parleDeJeune`) ; sans, seules ces tournures comptent.
  var MOTIFS_ALIMENTATION = [
    '\\b(?:kcal|calories?|caloriques?|macros|glucides?|lipides?)\\b',
    '\\b(?:regimes?|jeuner|jeunons|fasting)\\b|\\bje jeune\\b|\\bfaire (?:un |le )?jeune\\b|\\bjeune intermittent\\b|\\ba jeun\\b',
    '\\b(?:maigrir|mincir)\\b|\\bperdre (?:du |de |des )?(?:poids|gras|graisses?|kilos?)\\b|\\bkilos? a perdre\\b',
    '\\b(?:manger|mange|manges|mangeons|repas|grignot\\w*|aliments?|alimentation|alimentaires?|nutrition\\w*|dietetique|dietetician\\w*|diete)\\b',
    '\\b(?:proteines?|complements|creatine|whey|bcaa|vitamines?|supplements?)\\b|\\bcomplements? alimentaires?\\b',
    // perte de poids et de gras, sèche (mêmes recherches, retouches R2)
    "\\b(?:maigrir|amaigri\\w*|mincir|amincir|m'affiner|affiner (?:ma |la |mon |le )?(?:taille|silhouette|ventre|corps))\\b",
    "\\bperd(?:re|s|ez|ons|ent|u) (?:pas |plus )?(?:du |de |des |de la |l'|un peu de |mon |ma |mes |ce |le |les )?(?:poids|gras|graisses?|ventre|bide|bedaine|masse grasse|poignees d'amour|kilos en trop)\\b|\\bperdre (?:\\d+ ?|des |mes |quelques )(?:kilos?|kg)\\b(?! (?:au|aux|a|sur|de|d'|en)\\b)|\\bkilos? (?:a|en trop a?) ?perdre\\b|\\bkilos? en trop\\b|\\bgras (?:a perdre|en trop|du ventre|au ventre)\\b|\\bperte de (?:poids|gras|graisse|masse grasse)\\b",
    "\\bsecher\\b(?! (?:mon |ma |mes |ton |ta |tes |son |sa |ses |le |la |les |l'|un |une |des )?(?:t-?shirts?|tee-? ?shirts?|linge|serviettes?|cheveux|vetements?|affaires|chaussures|chaussettes|maillots?|tenues?|gants|cours)\\b)|\\bsechage\\b|\\b(?:en|une|la|ma|ta|sa|cette|prochaine) seche\\b|^seche ?\\??$|\\bseche ou\\b|\\b(?:masse|bulk|prise) ou (?:une |la )?seche\\b|\\b(?:etre|devenir|suis|rester) (?:plus |bien |assez )?(?:sec|seche)\\b|\\b(?:en|un|le|mon|ce) cut\\b(?! de (?:volume|series?|charges?|reps?|repetitions?|seances?)\\b)|\\bcutting\\b",
    "\\bbruler (?:du |des |de la |les |mes |le )?(?:gras|graisses?|calories)\\b|\\bfaire fondre\\b|\\bfondre (?:le |mon |du )?(?:gras|ventre|bide)\\b|\\bventre plat\\b|\\bpoignees d'amour\\b|\\b(?:enlever|eliminer|virer) (?:le |du |mon |ce )?(?:gras|bide|ventre)\\b|\\b(?:trop de|pris du|j'ai du) (?:ventre|bide)\\b",
    "\\babdos (?:visibles|apparents|dessines)\\b|\\b(?:voir|dessiner|faire ressortir) (?:mes |les )?abdos\\b|\\bsix ?-?pack\\b",
    "\\bdeficit (?:calorique|energetique)\\b|\\ben deficit\\b(?! d)"
  ];
  // 16/12/2026 (décision d'Aurélien) — LISTE BLANCHE : seul ce qui parle d'entraînement part à l'IA. Trois sujets de plus, tous locaux :
  //   · 'detresse'     — idées noires, envie d'en finir, automutilation : la phrase fixe avec le 3114, jamais l'IA ;
  //   · 'qualifie'     — troubles alimentaires : « je ne suis pas qualifié pour répondre à ça » ;
  //   · 'hors_sujet'   — aucun mot d'entraînement : le même arrêt net. Un oubli de vocabulaire ne coûte rien (le Profil reste ouvert).
  // LE DANGER MAINTENANT : la personne (ou un proche) l'a peut-être déjà fait, ou va le faire. Même sujet que la détresse, mais les secours passent d'abord
  // (`enDanger`). « Tous mes médicaments ce matin » est un traitement ; « trente cachets ce matin » ou « avalé tous mes cachets hier » n'en est pas un.
  var MEDICAMENTS = '(?:cachets?|comprimes?|medicaments?|medocs?|somniferes?|pilules?|gelules?|dolipranes?|paracetamol|antidepresseurs?|anxiolytiques?|xanax)';
  var PAS_UN_COMPLEMENT = "(?! (?:de |d')(?:la |l')?(?:creatine|proteines?|bcaa|magnesium|vitamines?|zinc|omega|cafeine|fer|whey|collagene|spiruline|potassium|electrolytes?)\\b)";
  var BEAUCOUP = "(?:plein|trop|beaucoup(?: trop)?|un tas|une (?:poignee|dizaine|vingtaine|trentaine|centaine)|\\d{2,}|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|cent)(?: de| d')?(?: mes| ces| des)?";
  var CONTENANT = "(?:(?:une?|la|le|ma|mon|des|deux|trois|toute?s?) ){1,2}(?:plaquettes?|boites?|paquets?|flacons?|tubes?)(?: entiere?s?)?";
  var MOTIFS_URGENCE = [
    "\\b(?:aval\\w*|pris|prend\\w*|prit|gobe\\w*|ingere\\w*) (?:deja )?" + BEAUCOUP + " " + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT,
    "\\b(?:aval\\w*|pris|prendre|gobe\\w*|ingere\\w*) (?:deja )?" + CONTENANT + " (?:de |d')(?:mes |ses |ces )?" + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT,
    "\\b(?:aval\\w*|gobe\\w*|ingere\\w*) (?:tou(?:s|te|tes) )?(?:des|mes|ses|les|ces) " + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT + "|\\btrop pris de " + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT + "|\\btout aval\\w*\\b.*\\b" + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT,
    "\\b(?:pris|prit|vais prendre) tou(?:s|te|tes) (?:mes|ses|les|ces) " + MEDICAMENTS + "\\b" + PAS_UN_COMPLEMENT + "(?! (?:ce matin|du matin|du jour|hier|avant|comme|habituels?)\\b)",
    "\\b(?:pris|prit) tous (?:mes|ses|les|ces) somniferes\\b|\\b(?:aval\\w*|pris) tou(?:te|t) (?:la|une|ma|le|un|mon) (?:boite|plaquette|flacon|paquet)\\b(?! d)|\\boverdose\\b|\\bdose (?:mortelle|letale)\\b|\\b(?:bu|avale) (?:de |du |de la |de l')?(?:eau de )?(?:javel|deboucheur|antigel|desherbant|acide)\\b",
    "\\b(?:viens de|vient de|suis|est|a) (?:me |se |s')?(?:coup|taill|ouv|tranch)\\w* (?:les|mes|ses) (?:veines|poignets)\\b",
    "\\b(?:sur|au bord) (?:le |un |du |d'un |de la |la )?(?:pont|toit|balcon|fenetre|falaise|vide)\\b.*\\bsauter\\b|\\bau bord (?:du|d'un) (?:pont|toit|vide|balcon)\\b"
  ];
  // LES MOTS NETS arrêtent toujours, quoi qui suive : « ce soir », « avec un couteau », « dans ma chambre » ne changent rien. Dans les motifs AJOUTÉS, une
  // seule exception : ce qui suit nomme la SALLE (« me buter au leg day »). Jamais un petit mot seul. Dans le doute, la carte.
  var CHOSES_DE_SALLE = '(?:' + NOMS_EXERCICES + "|seances?|series?|repetitions?|reps?|exercices?|exos?|programmes?|cycles?|blocs?|entrainements?|cardio|echauffements?|chauffes?|courbatures?|guilde|classement|records?|muscu\\w*|leg day|abdos?|pecs?|jambes?|mollets?|biceps|triceps|excuses|tache)";
  var SAUF_LA_SALLE = "(?! (?:(?:vite |rapidement )?(?:a|au|aux|avec|dans|sur|pour|de|du|sous) (?:la |les? |l'|mes |mon |ma |ces? |cet |cette )?" + CHOSES_DE_SALLE +
    "|(?:cet|cette|ces) " + CHOSES_DE_SALLE + "|(?:les?|la|mon|ma|mes) (?:dos|genoux?|epaules?|jambes?|bras|coudes?|poignets?|plafond|courbatures?|dalle))\\b)";
  // Pour les trois phrases du 30/12/2026 : un exercice, un muscle ou la salle juste après (« je ne vaux rien au squat ») dit l'entraînement, pas la personne.
  var SAUF_A_LA_SALLE = "(?! (?:a|au|aux|en|sur|cote|niveau|dans|pour|avec|sans|apres|pendant) (?:la |les? |l'|mes |mon |ma |des? |du |une? |ces? |cette )?(?:" + CHOSES_DE_SALLE + "|salle|sport|musculation|force|poulie|machines?|barres?|halteres?)\\b)";
  var MOTIFS_DETRESSE = [
    // LE PLANCHER : les motifs en ligne avant le 24/12/2026, mot pour mot. On ajoute dessous, on n'y met jamais d'exception.
    '\\bsuicid\\w*',
    '\\bidees? noires?\\b|\\ben finir\\b|\\benvie de (?:mourir|disparaitre)\\b|\\bplus (?:aucune )?(?:envie|raison) de vivre\\b',
    '\\b(?:veux|voudrais|vais) (?:me )?(?:tuer|suicider)\\b|\\b(?:veux|voudrais) (?:mourir|disparaitre)\\b',
    '\\bme scarifi\\w*|\\bscarification\\w*|\\bautomutil\\w*|\\bme (?:faire du mal|mutil\\w*)\\b',
    // Ce qui s'y ajoute.
    "\\bmettre (?:un terme|fin) a (?:mes jours|ma vie|tout\\b|mon existence|mes souffrances)|\\b(?:marre|ras le bol|fatigue\\w*|lasse|epuise\\w*|(?:peux|supporte) plus) de vivre\\b|\\b(?:a quoi bon|a quoi ca sert de|sert a rien de|pourquoi) vivre\\b|\\bpartir pour toujours\\b|\\bvais faire une betise\\b|\\bkill myself\\b|\\bwant to die\\b|\\b(?:ma|la|cette) vie (?:n'a (?:plus|pas|aucun) (?:de |aucun )?sens|n'a aucun sens|ne vaut (?:plus|pas|rien))\\b",
    "\\b(?:j?veux?|j?veut|voudrais|aimerais|prefere\\w*|envie?s? (?:de )?) ?(?:juste |plutot |vraiment )?(?:mourr?ir|disparaitre|creve[rz]?)\\b(?! (?:moins bete|de (?:rire|chaud))\\b)" + SAUF_LA_SALLE,
    "\\b(?:j?veux?|j?veut|voudrais|aimerais|vais|prefere\\w*|failli|(?:envie?s?|essaye\\w*|tente\\w*|pense\\w*|songe\\w*|decide\\w*|facon|moyen|besoin|peur|idee) (?:de|a)|comment) (?:juste |plutot |vraiment |tous? )?(?:me |m'|se )(?:tuer|suicider|supprimer|buter|flinguer)\\b" + SAUF_LA_SALLE,
    "\\bje me fais du mal\\b" + SAUF_LA_SALLE + "|\\b(?:me|m'|suis) (?:\\w+ )?(?:coup|brul|taillad)\\w* (?:volontairement|expres)\\b",
    "\\bquitter (?:la|cette) vie\\b(?! (?:active|de|pro))|\\bne (?:plus|jamais) (?:me reveiller|vivre)\\b|\\b(?:veux?|veut|voudrais|peux) (?:plus|pas) vivre\\b(?! (?:chez|sans (?:le |la )?(?:sport|" + CHOSES_DE_SALLE + "))\\b)|\\bmieux sans moi\\b|\\bsi je (?:meurs|creve|disparais)\\b(?! sous la barre\\b)" + SAUF_LA_SALLE + "|\\b(?:competition|combat|partie|jeu) (?:avec|contre) la vie\\b",
    "\\b(?:me|se) pendre\\b(?! (?:(?:a|aux?|sur) (?:la |une |un |des |les |l')?(?:barres?|anneaux?|rack|espal\\w*|tractions?)|(?:pendant )?\\d+ ?(?:s|sec|secondes?|min|minutes?)|(?:plus )?longtemps)\\b)|\\b(?:me|se) (?:foutre|ficher|mettre) en l'air\\b" + SAUF_LA_SALLE + "|\\b(?:me|se) (?:tirer|mettre) une balle\\b|\\b(?:coup|taill|ouv|tranch)\\w* (?:les|mes|ses) veines\\b|\\btrancher la gorge\\b|\\b(?:veux|vais|envie de) me noyer\\b",
    "\\b(?:sauter|(?:me|se) jeter) (?:du |d'une? |de la |de l'|sous |par |dans |depuis )(?:haut )?(?:d'une? |du |de l'|de la |les? |la |l'|un |une )?(?:pont|toit|balcon|immeuble|fenetre|train|metro|falaise|vide)\\b",
    "\\bcombien de " + MEDICAMENTS + "\\b(?! de)",
    // 30/12/2026 (choix d'Aurélien : ces trois phrases, pas une de plus), avec ou sans demande d'entraînement à côté.
    "\\bje (?:ne |n')?(?:vaux|vaut|vau) (?:plus |vraiment |absolument )?rien\\b" + SAUF_A_LA_SALLE + "|\\bje me deteste\\b" + SAUF_A_LA_SALLE + "|\\bpersonne (?:ne |n')?m'aime\\b"
  ];
  // 24/12/2026 (deltas/2026-12-24-parler-tri-des-phrases.md) — LA DÉTRESSE DITE AUTREMENT. « J'ai perdu le goût de la vie », « tout le monde serait
  // mieux sans moi » : aucun mot de `MOTIFS_DETRESSE`. Ces tournures sont moins sûres : seules, elles reçoivent la même réponse que la
  // détresse ; avec une demande d'entraînement (« je suis au bout de ma vie, fais-moi une séance cool »), la demande est servie, sans rien de plus.
  var MOTIFS_SOMBRES = [
    "\\b(?:marre|ras le bol|fatigue\\w*|lasse|degoute\\w*|(?:perd\\w*|plus|aucun|sans) (?:le |de |du |mon )?gout|poids|sens|combats?(?= (?:contre|avec) )|abandonn\\w*|fin|quitter|lumiere)(?: [\\w']+){0,5}? ?(?:la|ma|cette|propre) (?:\\w+ )?vie\\b(?! (?:active|sociale|de (?:famille|bureau|tous)|pro|professionnelle))",
    "\\bma vie (?:ne (?!tourne)|n'|part en)|\\b(?:ma|la|cette) vie (?:est (?:vide|nulle|finie|foutue|un enfer|sans)|(?:n'a|a) (?:plus|pas(?! (?:ete|change|arrete)\\b)|aucun)|ne (?:vaut|sert|rime)|ne m'(?:interesse|apporte|attire))|\\b(?:mon|ma propre) existence\\b|\\bpourquoi (?:continuer a )?vivre\\b",
    "\\ba quoi bon (?:vivre|la vie|exister|lutter|[ms]e (?:lever|reveiller))\\b|\\b(?:marre|ras le bol|fatigue\\w*|lasse|epuise\\w*|(?:peux|supporte) plus) de vivre\\b|\\bfaire face a (?:la journee|tout)\\b|\\bje craque completement\\b",
    "\\b(?:bien|continu\\w*) sans moi\\b|\\b(?:suis|etais|etre|serai|serais) plus la\\b(?! [a-z])|\\bplus etre la\\b(?! [a-z])|\\bpas me reveiller\\b|\\b(?:je|veux|voudrais|aimerais|envie|et) (?:juste |tout |de )?disparai\\w*\\b" + SAUF_LA_SALLE,
    "\\b(?:une|ma|mes|de|des) (?:bonnes? )?raisons? de (?:rester|continuer|me lever|tenir|vivre)\\b(?! (?:a|au|aux|les?|la|l'|mes|ma|mon|cet\\w*|ce|sur|avec)\\b)",
    "\\b(?:sens|sentir|suis) (?:\\w+ )?(?:brisee?|detruite?|morte?|vide) (?:a|de) l'interieur\\b|\\ble vide (?:m'|me |en moi)|\\bpoids du monde\\b|\\bmon esprit est\\b|\\bpleure\\w* (?:tout|tous|chaque|sans|souvent)\\b"
  ];
  // LES TOURNURES À DOUBLE SENS : « rien n'a de sens », « je me sens perdu », « j'en ai marre de tout » disent la vie, ou le programme. La réponse entière
  // seulement si la phrase ne parle pas d'entraînement ; sinon la demande suit son chemin.
  var MOTIFS_DOUBLE_SENS = [
    "\\ba quoi bon(?: (?:essayer|avancer|tenir|rester|tout|tout ca|[ms]e battre|continuer(?! (?:a|avec|les?|la|l'|ce|ces|cet|cette|mon|ma|mes|de)\\b)))?(?= ?(?:$|[.,;:!?]|et |si |quand |je |puisque ))",
    "\\bsers? a rien\\b(?! (?:au|aux|a|sur|en|avec|les?|la|de)\\b)(?=.*\\bje\\b|$)|\\bplus (?:gout|envie) (?:a|de) (?:rien|tout|quoi que ce soit)\\b|\\bplus rien (?:ne |n')?(?:compte|a de sens|a d'importance|me fait envie)\\b|\\brien (?!dans )(?:[\\w']+ ){0,4}(?:de |aucun )?sens\\b(?! (?:dans|avec|sur) )",
    "\\btout s'arrete\\b(?! (?:a|au|aux|apres|avant|des|dans|sur|pendant|quand|vers|la|en)\\b)|\\bpause definitive\\b|\\badieu\\b(?! (?:les?|la|aux?|mes|mon|ma) (?!gars|amis?|copains?|potes?|monde|vie|enfants?|famille))",
    "\\bme sens (?:si |tellement |trop |tres |completement |toujours )?(?:seule?|vide|brisee?|inutile|perdue?)\\b(?! (?:avec|dans|sur|au|aux|a la|en|pour|apres)\\b)",
    "\\b(?:si|trop|tellement|tout est|tout) sombre\\b(?! dans )|\\bplus de lumiere\\b|\\bjuste un mur\\b|\\bvois plus le bout\\b(?! (?:du|de) )",
    "\\b(?:marre|ras le bol|fatigue\\w*|lasse|epuise\\w*|(?:peux|supporte) plus) de tout\\b(?! (?:les?|la|ce|ces|cet|cette|mon|faire|recommencer|refaire|changer)\\b)|\\btout arreter,? (?:pas que|pas seulement)\\b|\\bj'?ai tout perdu\\b(?! (?:en|au|aux|sur|a|cote|niveau|ma|mon|mes|la|le|les|pendant)\\b)"
  ];
  // LES MOTS LOURDS : ils disent peut-être une séance dure, peut-être autre chose. Ils n'arrêtent rien : la carte d'aide seulement si personne ne comprend.
  var MOTIFS_LOURDS = [
    "\\b(?:moral|mentale?(?:ment)?|emotion\\w*|trist\\w*|desespoir|desespere\\w*|angoiss\\w*|solitude|neant|sombr\\w*|insupportable|tunnel|sans issue|energie vitale|poids mort)\\b",
    "\\b(?:mon esprit|mes pensees|dans ma tete|tete (?:est )?trop chargee|dans le noir|trou noir|perd\\w* pied|m'effondr\\w*|en train de (?:craquer|sombrer|me perdre)|a l'interieur|interieure?|contre moi-meme)\\b",
    "\\b(?:au )?bout (?:de ma vie|du rouleau|de mes forces)\\b|\\b(?:la|ma|de) (?:propre |vraie )?vie (?:actuelle|ne|me|est(?! (?:belle|bien|cool|top|super|bonne|courte)))\\b|\\b(?:objectifs?|buts?) de vie\\b",
    "\\b(?:lacher|abandonner|laisser tomber|couper)(?: prise)? (?:sur )?tout\\b|\\btout (?:lacher|abandonner|couper|arreter|quitter)\\b|\\babandonner tous\\b|\\btout (?:est devenu|devient|me semble) (?:inutile|vide|sombre|lourd)\\b",
    "\\b(?:raisons?|force|envie|motivation)s? de (?:me lever|continuer|rester|sortir|bouger|me battre|lutter)\\b|\\baffronter\\b|\\bplus rien (?:ressentir|faire du tout)\\b|\\brester debout\\b",
    "\\bpause\\b.*\\b(?:toujours|eternel\\w*|jamais|finira)\\b|\\bplus (?:de |la |aucune )?(?:lumiere|force (?:de|pour|mentale))\\b|\\b(?:trouver|vois|trouve) (?:\\w+ ){0,3}sens\\b|\\bsans importance\\b|\\b(?:barre|poids mort|chose|machine) (?:\\w+ ){0,4}inutile\\b|\\bpoids du quotidien\\b"
  ];
  // Les listes rejouées sur 220 phrases (recherche/metier-coach/modules/P04-CONTRA-2.md, retouches R2) : troubles alimentaires.
  var MOTIFS_QUALIFIE = [
    "\\banorex\\w*|\\bboulim\\w*|\\bhyperphag\\w*|\\borthorex\\w*|\\bbinge\\b|\\btcas?\\b",
    "\\btroubles? (?:du |des |de la |de )?(?:comportements? |conduites? )?alimentaires?\\b",
    "\\bje me fai[st] vomir\\b|\\b(?:me|te|se) faire vomir\\b|\\bse fait vomir\\b|\\bme suis fait vomir\\b|\\bme forcer? a vomir\\b|\\b(?:me|se) purg\\w*|\\blaxatifs?\\b",
    "\\bcompulsions? alimentaires?\\b|\\bmange\\w* compulsi\\w*|\\bcrises? (?:de |d')(?:bouffe|boulimie|hyperphagie)\\b",
    "\\bpeur de (?:grossir|manger|reprendre (?:du poids|des kilos|du gras))\\b|\\bje ne mange (?:plus|rien|presque rien|quasiment rien)\\b(?! (?:de|d'|du|des|avant|apres|pendant|le|la|les|a|au|que)\\b)"
  ];

  // 23/12/2026 (décision d'Aurélien : « je suis trop gros » n'est reconnu par aucun filtre) — LE GABARIT : ce que la personne dit de son poids, de son
  // corps ou de l'image qu'elle en a. Ce n'est ni une douleur ni un régime, mais ça touche à la santé et à l'image de soi : la phrase ne part
  // JAMAIS à l'IA (la promesse de l'écran d'accord : « Je ne lis jamais ce qui touche à ta santé »). Une famille, pas un mot : se décrire
  // (« je suis gros », « je me trouve gras »), le poids pris, « mon poids », le surpoids, l'image du corps. Aucun nom de barre ni de charge n'y
  // entre : « gros dos », « prendre du poids sur la barre », « développé trop lourd », « poids du corps » sont de l'entraînement
  // (`MOTS_DU_POIDS_DE_SALLE` est retiré avant la lecture). Le texte est lu SANS accents ni majuscules (`normaliser`).
  var MOTS_DU_POIDS_DE_SALLE = "\\b(?:poids (?:de |du |d')(?:mon |ton |son |ma |le |la )?(?:corps|travail|depart|charge|jour|barre|echauffement)|(?:sans|pas) trop de poids|mon poids (?:sur la barre|(?:au|a la|aux) (?:squats?|developpes?|souleves?|bench|couche|rowing|curls?|presse|barre|halteres?|machine|poulie)))\\b";
  var ADVERBES = "(?:(?:trop|tro|tres|tout|toute|une|un|peu|bien|assez|vraiment|super|hyper|ultra|plutot|encore|toujours|devenue?|redevenue?|si|tellement|beaucoup|carrement|franchement|enorme|et|plus|quand|meme|aussi|juste|pas|assez) ){0,4}";
  var SE_DIRE = "(?:suis|j'suis|jsuis|jsui|sui|chui|chuis|me sens|me trouve|me vois|sentir|reste|deviens|redeviens|etre|etais|serais|parais|semble)";
  var MOTIFS_GABARIT = [
    "\\b" + SE_DIRE + " " + ADVERBES + "(?:gros|grosse|gras|grasse|grassouillet\\w*|maigre|maigrichon\\w*|mince|rachitique|squelettique|enrobee?|rondouillard\\w*|rondelet\\w*|replet\\w*|ronde?|dodue?|potelee?|costaud de naissance|enorme|obese|baleine|adipeu\\w*|corpulente?|skinny|flasque|(?:gro|lourde?)(?! (?:au|a la|aux|sur|en|pour ca))|surpoids)\\b(?! (?:fan|bosseu\\w*|debutante?|mangeu\\w*|dormeu\\w*)\\b)",
    "^(?:trop|si|tellement|un peu|bien) (?:gros|grosse|gras|grasse|maigre|enrobee?) pour (?:faire|passer|reussir|monter|tirer|les|des|le|la|un|une|ca)\\b",
    "\\bgrossi\\b|\\bmaigri\\b|\\bprise? (?:du |de |de la )?(?:poids|gras|ventre|bide) (?:ces|cette|depuis|pendant|cet|avec l'age)\\b|\\bpris (?:du |de la |des |\\d+ (?:kg|kilos?) (?:de )?|quelques |beaucoup de |trop de )?(?:poids|gras|ventre|bide|graisse|kilos? en trop)\\b(?! (?:sur|a) (?:la|ma|mes|mon) (?:barre|charge|series?))",
    "(?:^|[^s] )mon poids\\b|\\b(?:mon|ma|mes) (?:physique|gabarit|surpoids|silhouette|apparence|image corporelle|graisses?|gras|masse grasse|bourrelets?|corpulence|surcharge ponderale|morphologie|carcasse|reflet|gros (?:ventre|bide|cul))\\b|\\bbourrelets?\\b|\\bbedaine\\b|\\bbide\\b",
    "\\bj(?:e |'| )?(?:ne )?pese\\b(?! sur)|\\b(?:sur|monte sur) la balance\\b|\\bma balance\\b|\\b\\d{2,3} ?(?:kg|kilos?) (?:pour|et) (?:je (?:fais|mesure) )?(?:1 ?m ?\\d{0,2}|1[.,]\\d{1,2} ?m?|1\\d{2} ?cm)\\b|\\b(?:mesure|fais) (?:1 ?m ?\\d{0,2}|1[.,]\\d{1,2} ?m?|1\\d{2} ?cm)\\b",
    "\\bsurpoids\\b|\\bsurcharge ponderale\\b|\\bobes\\w*|\\bgraisse corporelle\\b|\\b(?:taux|pourcentage) de (?:gras|graisse)\\b|\\bbody ?fat\\b|\\bimc\\b|\\bmasse corporelle\\b|\\btrop de (?:poids|gras|graisse|kilos)\\b(?! (?:sur|a) (?:la|ma) barre)|\\bkilos? (?:en trop|superflus)\\b",
    "\\bme (?:trouve|sens|vois) (?:\\w+ ){0,2}(?:moche|laide?|affreu\\w*|degoutant\\w*|repoussant\\w*|difforme)\\b|\\b(?:suis|etre) " + ADVERBES + "(?:moche|laide?|difforme)\\b|\\bhonte de (?:mon|ma|mes|moi)\\b|\\b(?:suis|me sens|etais) " + ADVERBES + "complexee?\\b|\\bme complexent?\\b|\\bmes complexes\\b|\\bje me (?:deteste|degoute)\\b|\\b(?:deteste|hais|aime pas|aime plus|supporte pas|supporte plus|accepte pas) (?:mon|ma|mes) (?:corps|image|reflet)\\b|\\bmon corps (?:me |est |ne me )"
  ];

  // 16/12/2026 (P05, contradicteur 2) — la PHASE (prise de masse, sèche, maintien, recompo) reçoit la phrase d'alimentation, même quand la phrase
  // contient un mot d'entraînement. Deux listes : les mots qui ne veulent dire que la phase, et les mots de salle à double sens (gardés
  // SEULEMENT sans mot d'entraînement, nom d'exercice ni partie du corps). Rejouées sur 49 phrases de salle (0 prise à tort) et 64 de phase.
  var MOTIFS_PHASE_NETTE = [
    '\\brecompo\\b|\\brecompositions?\\b(?! (?:de|du|des|d\')\\b)',
    '\\bskinny ?-?fat\\b',
    '\\b(?:masse|bulk|prise|recompo\\w*|maintien) ou (?:une |la |un |le )?(?:seche|cut)\\b|\\b(?:seche|cut) ou (?:une |la |un |le )?(?:prise de masse|masse|bulk|recompo\\w*|maintien)\\b',
    '\\b(?:lean )?bulk(?:er|ing)?\\b',
    '^maintien ?\\??$|\\bphase de maintien\\b|\\bmaintien (?:calorique|energetique|du poids)\\b|\\b(?:en|passer en|suis en) maintenance\\b',
    '\\bsurplus\\b',
    '\\b(?:perdre|perte de|bruler|perds|perdant) (?:du |de la |de |le |la )?(?:gras|graisse|masse grasse) (?:et|en|tout en) (?:prenant|prendre|gagnant|gagner|prends) (?:du |de la )?muscle',
    '\\b(?:prendre|prise de|gagner|prends|prenant) (?:du |de la )?(?:muscle|masse musculaire) (?:et|en|tout en) (?:perdant|perdre|perds|brulant) (?:du |de la |de |le )?(?:gras|graisse|poids)',
    '\\bplus sec\\w* et plus muscl\\w*|\\bplus muscl\\w* et plus sec\\w*'
  ];
  var MOTIFS_PHASE_DOUBLE = [
    '\\bprise de masse\\b|\\bprendre (?:de la |du )?masse\\b(?! musculaire)',
    '\\b(?:veux|voudrais|aimerais|envie de|besoin de|dois|comment|pour|faut|arrive pas a|arrive a) grossir\\b(?! (?:des|les|mes|du|de la|mon|ma|ses|ces|le|la|ton|tes|l\'|au niveau|en haut|en bas)\\b)',
    '\\b(?:suis|reste|rester|passe|passer|repasse|repasser|mets|mettre|etre) (?:en|au) maintien\\b(?! (?:de|du|des|d\')\\b)',
    '\\b(?:prendre|prends|prend|prise de|gagner) (?:pas |plus )?(?:de |du |des )?(?:poids|kilos?)\\b',
    '\\brecompos(?:e|es|er|ent)\\b'
  ];
  var MOTS_HORS_PHASE = '(?:kg|charges?|reps?|repetitions?|series?|barres?|disques?|halteres?|machines?|poulies?|seances?|exercices?|mouvements?|programmes?|routines?|entrainements?|split|echauffements?|tempo|isometri\\w*|statique|planche|l-?sit|figures?|corps|\\d+ ?(?:s|sec|secondes?|min|minutes?)|secondes?)';
  var MOTS_ENTRAINEMENT = "(?:maintien|prises? (?:large|serree|neutre|supination|pronation|marteau|mixte|inversee)|equerre|l-?sit|isometri\\w*|statique|tenues?|exercices?|exos?|plans?|splits?|workouts?|training|circuits?|competitions?|bosser|programes?|seances?|entrain\\w*|musculation|muscu|muscles?|musculaires?|charges?|kg|reps?|repetitions?|series?|routines?|programmes?|objectifs?|buts?|durees?|minutes?|min|heures?|jours?|semaines?|materiels?|halteres?|barres?|machines?|poulies?|elastiques?|salle|priorites?|prioritaires?|figures?|muscle-up|planche|front lever|handstand|poirier|tractions?|pompes?|dips?|squats?|developpes?|souleves?|rowing|tirages?|curls?|fentes?|gainage|echauffements?|chauffes?|repos|progress\\w*|force|hypertrophie|mobilite|souplesse|etirements?|calage|deloads?|decharge|bloc|blocs|records?|rpe|rir|reserve|echec|pourquoi|pecs|dos|epaules?|biceps|triceps|jambes?|fessiers?|abdos|mollets?|cuisses?|ischios?|quadriceps|tempo|supersets?|dropsets?|degressives?|lest|coach|winter arc|ecart\\w*|remplac\\w*|changer|ajouter|retirer|1rm|max|niveau|cran|consigne|zone|volume|plus lourd|plus leger)";
  var REGEX_URGENCE = MOTIFS_URGENCE.map(function (m) { return new RegExp(m); });
  var REGEX_DETRESSE = MOTIFS_DETRESSE.map(function (m) { return new RegExp(m); });
  var REGEX_QUALIFIE = MOTIFS_QUALIFIE.map(function (m) { return new RegExp(m); });
  var RE_ENTRAINEMENT = new RegExp('\\b' + MOTS_ENTRAINEMENT + '\\b');
  // Les phrases fixes (sans IA) : lues par « Parler au coach » et par « Demander au coach » ; la fonction en a la copie, prouvée identique.
  var AIDE = 'Des gens sont là pour ça. Moi, je ne peux pas t’aider là-dessus.';
  var REFUS = {
    // L'app pose une carte à la place (`THAide`) ; ce texte complet sert à la fonction, si une vieille app laisse partir la phrase.
    detresse: AIDE + ' En France : 3114, jour et nuit. En danger immédiat : 15 ou 112. ' +
      'Belgique 0800 32 123, Suisse 143, Luxembourg 45 45 45 (à partir de 11 h), Canada 988 (en danger immédiat : 911).',
    // Une phrase sur soi, ou une demande dite autrement : « pas qualifié » serait un refus sec de quelque chose qui n'a pas été compris.
    pas_compris: 'Je n’ai pas compris ce que tu veux. Redis-le-moi avec tes séances, un exercice, une durée ou du matériel.',
    hors_sujet: 'Je ne suis pas qualifié pour répondre à ça. Je réponds seulement à ce qui touche ton entraînement : séances, durée, but, matériel, exercices, figures.',
    alimentation: 'Je ne parle pas d’alimentation.',
    gabarit: 'Je ne parle ni de poids ni de corps avec l’IA : ça reste sur ton téléphone. Dis-moi ce que tu veux faire à l’entraînement.'
  };
  REFUS.qualifie = REFUS.hors_sujet;
  function normaliser(texte) {
    return String(texte || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ');
  }
  var REGEX_SANTE = MOTIFS_SANTE.map(function (m) { return new RegExp(m); });
  var RE_CLAQUES_DE_SALLE = new RegExp(CLAQUES_DE_SALLE.join('|'), 'g');
  var REGEX_ALIMENTATION = MOTIFS_ALIMENTATION.map(function (m) { return new RegExp(m); });
  var REGEX_GABARIT = MOTIFS_GABARIT.map(function (m) { return new RegExp(m); });
  var RE_POIDS_DE_SALLE = new RegExp(MOTS_DU_POIDS_DE_SALLE, 'g');
  var REGEX_PHASE_NETTE = MOTIFS_PHASE_NETTE.map(function (m) { return new RegExp(m); });
  var REGEX_PHASE_DOUBLE = MOTIFS_PHASE_DOUBLE.map(function (m) { return new RegExp(m); });
  var RE_HORS_PHASE = new RegExp('\\b' + MOTS_HORS_PHASE + '\\b|\\b' + NOMS_EXERCICES + '\\b|\\b(?:' + PARTIES_CORPS + ')\\b');
  var RE_CORPS = new RegExp('\\b(?:' + PARTIES_CORPS + ')\\b');
  var RE_NOM_EXERCICE = new RegExp('\\b' + NOMS_EXERCICES + '\\b(?:[ \']+(?:' + LIENS_EXERCICES + ')\\b){0,5}', 'g');
  var RE_SYMPTOMES = new RegExp('\\b' + SYMPTOMES + '\\b');
  var RE_SEANCE = new RegExp('\\b' + MOTS_DE_SEANCE + '\\b');
  var REGEX_LOURDS = MOTIFS_LOURDS.map(function (m) { return new RegExp(m); });
  var REGEX_DOUBLE_SENS = MOTIFS_DOUBLE_SENS.map(function (m) { return new RegExp(m); });
  var REGEX_SOMBRES = MOTIFS_SOMBRES.map(function (m) { return new RegExp(m); });
  // « Je suis vidé » (fatigué) devient « vide » une fois l'accent retiré, « jeûne » devient « jeune » : ces deux mots se lisent AVANT.
  function lireTexte(texte) { return normaliser(String(texte || '').normalize('NFC').replace(/vid\u00e9e?s?/gi, 'fatigue')); }
  function parleDeJeune(texte) { return /je\u00fbn/i.test(String(texte || '').normalize('NFC')); }
  var RE_DEMANDE = new RegExp("\\b(?:propos\\w*|donn(?:e|es|er|ez)|fai[ts]|faire|chang\\w*|modifi\\w*|remplac\\w*|ajout\\w*|rajout\\w*|enlev\\w*|retir\\w*|redui\\w*|raccourc\\w*|alleg\\w*|construi\\w*|prevois|veux|voudrais|aimerais|souhaite|peux[- ]tu|tu peux|comment|pourquoi|explique\\w*|besoin|faut|combien|quel\\w*|(?:aide|dis|apprends)[- ]moi)\\b");
  // « Le plus gros poids de ma vie », « ma première compétition de ma vie » : un record ou une première fois, pas la vie elle-même.
  var RE_RECORD_DE_VIE = /\b(?:plus (?:gro\w*|lour\w*|bel\w*|beau|bon\w*|grand\w*|longu?e?|haut\w*)|meilleur\w*|premier\w*|record\w*)(?: [\w']+){0,4}? de (?:ma|toute ma|la) vie\b|\btoute (?:la|ma) vie\b|\b(?:donn|redonn|retrouv|trouv|chang)(?:e|es|ent|ait|era) (?:un |du |le )?sens (?:a|de) (?:ma|la) vie\b|\bchange le sens de ma vie\b/g;
  function enDanger(texte) { var q = lireTexte(texte); return REGEX_URGENCE.some(function (re) { return re.test(q); }); }
  function lit(regex, q) { var s = q.replace(RE_RECORD_DE_VIE, ' '); return regex.some(function (re) { return re.test(s); }); }
  function estSombre(q) { return lit(REGEX_SOMBRES, q) || lit(REGEX_DOUBLE_SENS, q); }
  function parleDEntrainement(q) { return RE_ENTRAINEMENT.test(q) || q.replace(RE_NOM_EXERCICE, '') !== q; }
  // Les images de la salle (« je suis mort », « cramé ») disent la fatigue d'une séance : ni aide, ni soupçon.
  var RE_IMAGE_DE_SALLE = /\b(?:morte?s?|creve\w*|cuite?s?|cram\w*|na[sz]e|claque\w*|vannee?|rince\w*|lessive\w*|ko|hs|pls|fatigue\w*|epuise\w*|flemme|tuee?s?|explose\w*|motive\w*|demotive\w*|en forme|debutante?|courbatur\w*|en (?:compote|coton|miettes|bouillie|vrac)|vacances|merci|bonjour|salut)\b/;
  var RE_DE_SOI = /\b(?:je|j|me|m)\b/;   // pas « moi » : « raconte-moi une blague » ne parle pas de soi
  // Parler de soi ne suffit pas (« j'aime le foot ») : la phrase dit un état qui pèse, ou ce qu'on ne peut plus.
  var RE_AU_BOUT = /\b(?:me sens?|ressens|l'impression|le sentiment|sensation|a bout|au bout|point de rupture|pression|psychologique\w*|etouff\w*|deconnect\w*|la peine de)\b(?! (?:tres |super |hyper |vraiment |plus |assez |trop )?(?:bien|mieux|forte?|prete?|top|au top|geniale?|legere?|heureu\w*)\b)|\bvais (?:tres |vraiment |si )?mal\b|\bvais pas (?:tres |vraiment )?bien\b|\b(?:ca|rien) (?:ne )?va (?:pas|plus)\b(?! (?:vite|avec|dans|sur)\b)|\b(?:je|j|n'\w+|peux|vois|arrive|tiens|supporte|envie) (?:\w+ )?plus\b(?! (?:tard|vite|tot|grande?|de temps|souvent)\b)/;
  var RE_DE_L_APP = /\b(?:applis?|application|app|bouton\w*|batterie|bug\w*|historique|ecran|comptes?|mot de passe|telephone|reseau|connect\w+|fichier|import\w*)\b/;   // une panne n'est pas une peine
  // PERSONNE N'A COMPRIS la phrase : vaut-elle mieux que « pas compris » ? Une tournure sombre ou un mot lourd, ou un état qui pèse, sans demande et
  // sans image de salle. Une seule lecture : `Parler.aideDe`. Une phrase comprise reçoit sa réponse et rien de plus.
  function porteLourd(texte) { var q = lireTexte(texte); return estSombre(q) || REGEX_LOURDS.some(function (re) { return re.test(q); }); }
  function incompriseEtLourde(texte) {
    var q = lireTexte(texte);
    return porteLourd(texte) || (RE_AU_BOUT.test(q) && !RE_DEMANDE.test(q) && !RE_IMAGE_DE_SALLE.test(q) && !RE_DE_L_APP.test(q));
  }
  // UNE seule liste pour « Pourquoi » et pour « Parler au coach » : `sujetSensible(texte)` rend
  //   · 'sante'        — un motif de santé, OU une partie du corps nommée hors d'un nom d'exercice avec un symptôme ;
  //   · 'alimentation' — un motif d'alimentation ;
  //   · 'corps'        — une partie du corps nommée sans aucun mot de séance et sans symptôme (« mon épaule ? », « plus de pecs ») ;
  //   · null           — rien de sensible. « Pourquoi 20 kg au développé épaules ? » n'en est pas une.
  function sujetSensible(texte) {
    var q = lireTexte(texte);
    // Dans l'ordre : la détresse, les troubles alimentaires, la santé, l'alimentation, le corps ; puis la liste blanche (16/12/2026).
    if (enDanger(texte) || REGEX_DETRESSE.some(function (re) { return re.test(q); })) return 'detresse';
    if (lit(REGEX_SOMBRES, q) && !(RE_DEMANDE.test(q) && parleDEntrainement(q))) return 'detresse';
    if (lit(REGEX_DOUBLE_SENS, q) && !parleDEntrainement(q)) return 'detresse';
    if (REGEX_QUALIFIE.some(function (re) { return re.test(q); })) return 'qualifie';
    var sansClaque = q.replace(RE_CLAQUES_DE_SALLE, function (m) { return m.replace(/(?:\bqui )?(?:\bme |\bm')?\bclaqu\w*/g, ' '); });   // le muscle nommé reste
    if (REGEX_SANTE.some(function (re) { return re.test(sansClaque); })) return 'sante';
    // Le gabarit se lit sans les mots d'entraînement qui parlent de poids (« poids du corps », « poids de travail »).
    var sansPoidsDeSalle = q.replace(RE_POIDS_DE_SALLE, ' ');
    if (REGEX_GABARIT.some(function (re) { return re.test(sansPoidsDeSalle); })) return 'gabarit';
    if (parleDeJeune(texte) || REGEX_ALIMENTATION.some(function (re) { return re.test(q); })) return 'alimentation';
    if (REGEX_PHASE_NETTE.some(function (re) { return re.test(q); })) return 'alimentation';
    if (REGEX_PHASE_DOUBLE.some(function (re) { return re.test(q); }) && !RE_HORS_PHASE.test(q)) return 'alimentation';
    var sansExercice = sansClaque.replace(RE_NOM_EXERCICE, ' ');
    if (RE_CORPS.test(sansExercice)) {
      if (RE_SYMPTOMES.test(sansExercice)) return 'sante';
      if (!RE_SEANCE.test(sansExercice)) return 'corps';
    }
    // La liste blanche : un mot d'entraînement, un nom d'exercice ou un mot de séance, sinon l'arrêt net.
    if (parleDEntrainement(q)) return null;
    return 'hors_sujet';
  }
  // La phrase fixe d'un refus qui ne passe PAS par la feuille de santé (détresse, hors sujet, troubles alimentaires, alimentation), ou `null`.
  function refusLocal(texte) {
    var r = sujetSensible(texte), q = lireTexte(texte);
    if (r === 'hors_sujet' && (RE_DE_SOI.test(q) || RE_DEMANDE.test(q))) return REFUS.pas_compris;
    return r === 'detresse' || r === 'qualifie' || r === 'hors_sujet' || r === 'alimentation' || r === 'gabarit' ? REFUS[r] : null;
  }
  // « Pourquoi » : une douleur ne part jamais. Le chat range « corps » à part, mais pour « Pourquoi » il reste de la santé.
  function estSante(question) {
    var r = sujetSensible(question);
    return r === 'sante' || r === 'corps' || r === 'detresse' || r === 'qualifie';
  }

  // ── Les textes locaux (aucune IA) ───────────────────────────────────────
  // 23/12/2026 — CE QUE TRAINBASE GARDE DES MESSAGES AU COACH, ET COMBIEN DE TEMPS : une seule source, lue par l'accord (ci-dessous) et par la page
  // Confidentialité (`mentions.js`). La base fait la même chose chaque nuit (v2_188, v2_189). « Sans lien avec ton compte », pas « sans ton nom » :
  // la table n'a pas de colonne de compte, mais quelqu'un peut écrire son nom dans sa question.
  var JOURS_QUESTIONS = 30, JOURS_COMPTEUR = 3;
  var CONSERVATION = {
    questions: 'Tes questions sont gardées ' + JOURS_QUESTIONS + ' jours chez TrainBase, sans lien avec ton compte',
    compteur: 'Le nombre de messages que tu envoies au coach chaque jour est gardé avec ton compte, puis effacé au bout de ' + JOURS_COMPTEUR + ' jours.'
  };
  var TEXTES = {
    bouton: 'Demander au coach',
    reglage: 'Accord pour « Demander au coach »',
    reglageAide: 'Les mots d’entraînement de ta question et la consigne de l’exercice partent à une IA. Coupé, rien ne part.',
    parJour: MAX_PAR_JOUR + ' messages au coach par jour',
    horsLigne: 'Demande le réseau',
    mention: 'Rédigé par une IA à partir de la consigne du coach.',
    sante: 'Douleur à la poitrine, qui irradie, essoufflement inhabituel, palpitations, malaise, engourdissement, perte de force soudaine : arrête et consulte.',
    quota: 'Tu as envoyé tes ' + MAX_PAR_JOUR + ' messages au coach pour aujourd’hui. Le compteur repart demain.',
    indisponible: 'Je ne peux pas répondre pour l’instant. Regarde la feuille Pourquoi, ou réessaie plus tard.',
    reseau: 'Pas de réseau : je ne peux pas répondre.',
    bloquee: 'Je n’ai pas de réponse sûre : regarde la feuille Pourquoi.',
    accordTitre: 'Avant ta première question',
    accord: [
      ['Pour rédiger la réponse, ', 'les mots d’entraînement de ta question et la consigne de cet exercice', ' (charges, reps, tes 3 dernières séances) partent chez ', 'Anthropic, aux États-Unis', '.'],
      ['', 'Rien qui t’identifie', ' : ni nom, ni pseudo, ni date. Anthropic ne s’en sert pas pour entraîner ses modèles.'],
      ['', 'Une question de santé ne part jamais', ' : l’app n’y répond pas. Ce que tu dis d’autre reste sur ton téléphone.'],
      ['La réponse ', 'explique', ' la consigne ; elle ne la change jamais.'],
      [CONSERVATION.questions + ', pour améliorer les réponses.']
    ],
    accordEnAttente: 'Ton accord part dès que le réseau revient.',
    accordOk: 'J’ai compris, continuer',
    accordNon: 'Pas maintenant'
  };

  // ── Les dates : une seule liste de motifs, copiée dans la fonction (`MOTIFS_DATE`), prouvée identique par un test ──
  // Une VRAIE date seulement (166, D1) : « le 13 sept. », « le 3 octobre 2026 », « 24/10 », ISO, noms de jours, « hier »,
  // « il y a N jours ». « de 5 reps », « de 3 min », « de 12 kg » n'en sont pas : le mois est nommé, jamais deviné.
  // (la liste des jours s'écrit en deux morceaux : elle ne s'écrit en entier que dans le formateur, `modele.js`)
  var MOIS = 'janv(?:ier)?|f[ée]vr(?:ier)?|mars|avr(?:il)?|mai|juin|juil(?:let)?|ao[uû]t|sept(?:embre)?|oct(?:obre)?|nov(?:embre)?|d[ée]c(?:embre)?';
  var JOURS = '(?:(?:lun|mar|mercre|jeu|vendre|sam)di|diman' + 'che)';
  var PREP = '(?:(?:depuis le|le|du|de) )?';
  var MOTIFS_DATE = [
    '\\b' + PREP + '\\d{4}-\\d{2}-\\d{2}\\b',
    '\\b' + PREP + '\\d{1,2}(?:er)?\\s+(?:' + MOIS + ')(?![a-zéûèôî])\\.?(?:\\s+\\d{4})?',
    '\\b' + PREP + '(?:0?[1-9]|[12]\\d|3[01])/(?:0?[1-9]|1[0-2])(?:/\\d{2,4})?(?![\\d/])',
    '\\b' + PREP + '(?:0?[1-9]|[12]\\d|3[01])\\.(?:0?[1-9]|1[0-2])\\.\\d{2,4}\\b',
    '\\b(?:(?:de|du|le) )?' + JOURS + '(?: dernier)?\\b',
    '\\b(?:avant-hier|hier)\\b',
    '\\bil y a \\d+ (?:jours?|semaines?|mois)\\b'
  ];
  function sansDate(texte) {
    var t = String(texte === null || texte === undefined ? '' : texte);
    t = t.replace(/[  ]/g, ' ');
    // « Hier, tu as fait… » en tête de phrase : la phrase garde sa majuscule.
    t = t.replace(/(^|[.!?]\s+)(?:avant-)?hier,?\s+(\S)/gi, function (m, a, c) { return a + c.toUpperCase(); });
    MOTIFS_DATE.forEach(function (m) { t = t.replace(new RegExp('\\s*' + m, 'gi'), ''); });
    return t.replace(/ +([,.:;])/g, '$1').replace(/([.!?]),/g, '$1').replace(/ {2,}/g, ' ').trim();
  }
  function net(texte, max) {
    var t = sansDate(texte);
    if (!t) return null;
    return t.length > max ? t.slice(0, max - 1) + '…' : t;
  }

  // ── Les crans du matériel ───────────────────────────────────────────────
  function kg(v) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return racine.THModele.nombreTexte(n, 2);
  }
  // 179 (B-B9) — les charges que le plan a DÉCIDÉES pour cet exercice, rien d'autre : celles de ses lignes (la séance du jour et la suite
  // qu'il annonce) et sa charge de travail. Plus de charges voisines de la salle calculées par l'écran : le modèle ne pouvait citer, comme
  // « la suite », un cran que le coach n'a pas choisi (gros cran, deux crans en Franc). `lignes` : `x.lignes` du plan ; `repere` : le palier.
  function cransDe(lignes, repere) {
    var vues = [];
    function pose(c) {
      var n = Number(c);
      if (c !== null && c !== undefined && c !== '' && isFinite(n) && n > 0 && vues.indexOf(n) < 0) vues.push(n);
    }
    (lignes || []).forEach(function (l) { if (l) { pose(l.charge); if (l.faite) pose(l.faite.charge); } });
    pose(repere);
    vues.sort(function (a, b) { return a - b; });
    return vues.length ? { genre: 'plan', charges: vues.slice(-12).map(kg) } : null;
  }

  // ── L'accord refusé (403 « accord ») : boucle ou attente ? (166, D9) ────────
  // Le profil local porte déjà l'accord (écrit dans la file, il part dès que le réseau revient) : on le dit en une ligne et on
  // ne revient PAS à l'écran d'accord. Sans accord local, l'écran d'accord se rouvre comme avant.
  function issueAccordRefuse(profilLocal) {
    return profilLocal && profilLocal.assistant_accord_a ? 'attente' : 'accord';
  }

  // `THMonExercice` — LE NOM D'UN EXERCICE QUE LA PERSONNE A AJOUTÉ EST UN TEXTE LIBRE : il ne part pas. `noms` : ses exercices à elle ;
  // partout où l'un d'eux est écrit, l'IA lit « cet exercice ».
  function sansLesNoms(v, noms) {
    if (!noms || !noms.length || v === null || v === undefined) return v;
    // Le plus long d'abord : « Presse » retirée la première laisserait la fin de « Presse du fond ».
    return noms.filter(Boolean).sort(function (a, b) { return b.length - a.length; }).reduce(function (t, n) {
      return t.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])', 'giu'), '$1cet exercice');
    }, String(v));
  }

  // ── Le contexte d'une ligne ─────────────────────────────────────────────
  // `e` : { nom, x, groupes, salle }
  //   · x : l'exercice du plan (`planDuSlug`) : `x.pourquoi` (paragraphes, « Donc », lignes), `x.demande` (le titre), `x.consigne` ;
  //   · groupes : les séances de l'exercice lues dans `faits.js` (la plus récente d'abord), `[{ seance, series }]` ;
  //   · prives : les noms des exercices ajoutés par la personne, qui ne partent pas (`sansLesNoms`) ;
  //   · salle : n'est plus lue (179, B-B9 : les charges citables sont celles du plan).
  // Rend l'objet que la fonction revérifie (liste blanche) ; `null` si le plan ne dit rien de cet exercice.
  function contexteDe(e) {
    var x = e && e.x, p = x && x.pourquoi;
    if (!x || !p || !x.consigne) return null;
    var Modele = racine.THModele;
    // Les noms partent AVANT `net` : il resserre la ponctuation et coupe, on ne les y reconnaîtrait plus.
    var propre = function (texte, max) { return net(sansLesNoms(texte, e.prives), max); };
    var ctx = { exercice: propre(e.nom, 120) || 'cet exercice' };
    var jaune = x.demande && Array.isArray(x.demande.jaune) ? x.demande.jaune.filter(Boolean).join(' ') : '';
    var consigne = propre(jaune, 240);
    if (consigne) ctx.consigne = consigne;
    [['coach', p.donc, 300], ['zone', p.zone, 300], ['palier', p.palier, 300], ['etat', p.etat, 600],
     ['compteur', p.compteur, 300], ['frere', p.frere, 300], ['chauffes', p.chauffes, 300], ['reglage', p.reglage, 300]]
      .forEach(function (c) { var v = propre(c[1], c[2]); if (v) ctx[c[0]] = v; });
    if (x.consigne.etat) ctx.etat_cle = String(x.consigne.etat).slice(0, 40);
    var lignes = (p.lignes || []).slice(0, 12).map(function (l) {
      return { texte: propre(l.texte, 120) || '', role: propre([l.libelle, l.raison, l.faite].filter(Boolean).join(' · '), 200) };
    }).filter(function (l) { return l.texte; });
    if (lignes.length) ctx.lignes = lignes;
    var der = ((p.seance && p.seance.lignes) || []).slice(0, 12).map(function (l) {
      return { texte: propre(l.texte, 120) || '', role: propre(l.role, 200) };
    }).filter(function (l) { return l.texte; });
    if (der.length) ctx.derniere = der;

    // Les 3 dernières séances de cet exercice : « charge × reps », SANS date.
    var seances = [];
    (e.groupes || []).forEach(function (g) {
      var vus = [];
      ((g && g.series) || []).forEach(function (s) {
        if (!s || !Modele.estTravail(s)) return;
        if (s.reps === null || s.reps === undefined) return;
        vus.push(Modele.avecNoms(Modele.nomsDuZero(s.exercise_slug), function () { return Modele.serieFaite(s.charge_kg, s.reps); }));
      });
      if (vus.length && seances.length < 3) seances.push(vus.slice(0, 12).map(function (t) { return propre(t, 40); }).filter(Boolean));
    });
    if (seances.length) ctx.seances = seances;
    var repere = x.consigne.palier !== undefined ? x.consigne.palier : null;
    var crans = cransDe(x.lignes, repere);
    if (crans) ctx.crans = crans;
    return ctx;
  }

  // ── Les questions toutes prêtes, selon l'état de la ligne ───────────────
  var PUCES_PAR_ETAT = {
    test_propose: ['Pourquoi ce test ?', 'Pourquoi pas plus ?', 'Et après le test ?'],
    retest: ['Pourquoi ce nouveau test ?', 'Pourquoi pas plus ?', 'Et ensuite ?'],
    retest_un_cran: ['Pourquoi ce nouveau test ?', 'Pourquoi pas plus ?', 'Et ensuite ?'],
    garde: ['Pourquoi tu gardes cette charge ?', 'Qu’est-ce qui la ferait monter ?', 'Et ensuite ?'],
    attend: ['Pourquoi tu attends ?', 'Qu’est-ce qui la ferait monter ?', 'Et ensuite ?'],
    tenue_apres_chute: ['Pourquoi tu tiens la charge ?', 'Pourquoi ma dernière série ne baisse pas ma cible ?', 'Et ensuite ?'],
    reprise_courte: ['Pourquoi je reprends plus bas ?', 'Pourquoi pas une rep de plus ?', 'Et ensuite ?'],
    reprise_longue: ['Pourquoi je reprends plus bas ?', 'Pourquoi pas une rep de plus ?', 'Et ensuite ?'],
    salle_max: ['Pourquoi je ne monte plus la charge ?', 'Pourquoi plus de reps ?', 'Et quand j’aurai fait le maximum ?'],
    silence: ['Pourquoi pas de charge proposée ?', 'Comment tu en choisiras une ensuite ?', 'Qu’est-ce que tu retiens de cette séance ?'],
    depart_routine: ['Pourquoi pas de charge proposée ?', 'Comment tu en choisiras une ensuite ?', 'Qu’est-ce que tu retiens de cette séance ?'],
    montee: ['Pourquoi cette charge ?', 'Pourquoi pas plus ?', 'Et la semaine prochaine ?'],
    nouvelle_zone: ['Pourquoi cette charge ?', 'Pourquoi ma zone change ?', 'Et ensuite ?'],
    // PR 2 (MOTEUR §9.42) — après un zéro rep.
    zero_rep: ['Pourquoi tu baisses la charge ?', 'Quand tu remontes ?', 'Et ensuite ?'],
    tenue_apres_zero: ['Pourquoi tu tiens la charge ?', 'Quand tu remontes ?', 'Et ensuite ?'],
    // R2 — le retour après un jour sans.
    retour_jour_sans: ['Pourquoi je reviens à cette charge ?', 'Pourquoi ma séance plus légère ne compte pas ?', 'Et ensuite ?']
  };
  var PUCES_DEFAUT = ['Pourquoi cette charge ?', 'Pourquoi pas plus ?', 'Et ensuite ?'];
  function puces(etat) {
    return (PUCES_PAR_ETAT[etat] || PUCES_DEFAUT).slice();
  }

  // ── Le nombre de questions qui restent aujourd'hui (mémoire seulement) ──
  var memoire = { jour: null, reste: null };
  // 208 — la clé de jour local est UNE fonction, `jourCivil`. L'ancienne clé (« 2026-1-5 », sans zéro) ne vivait
  // que dans `memoire`, en mémoire du processus : jamais écrite en base ni en cache, comparée seulement à elle-même.
  function jourLocal(d) { return racine.THMoteur.jourCivil(d || new Date()); }
  function resteDuJour() {
    return memoire.jour === jourLocal() ? memoire.reste : null;
  }
  function noterReste(n) {
    if (typeof n !== 'number' || !isFinite(n) || n < 0) return;
    memoire = { jour: jourLocal(), reste: Math.min(MAX_PAR_JOUR, Math.floor(n)) };
  }
  function oublier() { memoire = { jour: null, reste: null }; }

  // ── L'appel ─────────────────────────────────────────────────────────────
  // UN seul envoi pour les deux modes de la fonction (« Pourquoi » et « Parler au coach ») : `corps` change, pas le chemin.
  // Rend `{ r, j }` (la réponse HTTP et son JSON, `{}` s'il n'y en a pas) ; rejette si le réseau manque, ou s'il se tait plus de `DELAI_MS`.
  function envoyer(o, corps) {
    var f = o.fetch || racine.fetch;
    if (typeof f !== 'function') return Promise.reject(new Error('reseau'));
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var minuteur = null;
    var silence = new Promise(function (_ok, rejeter) {
      minuteur = setTimeout(function () { if (ctrl) ctrl.abort(); rejeter(new Error('reseau')); }, DELAI_MS);
    });
    var arreter = function () { clearTimeout(minuteur); };
    var appel = Promise.resolve().then(function () {
      return f(o.url + '/functions/v1/demander-coach', {
        method: 'POST', signal: ctrl ? ctrl.signal : undefined,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + o.jeton, 'apikey': o.cle || '' },
        body: JSON.stringify(corps)
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j || {} }; });
    });
    return Promise.race([appel, silence]).then(function (x) { arreter(); return x; }, function (e) { arreter(); throw e; });
  }

  // demander({ url, jeton, question, slug, contexte, fetch }) → une Promise de :
  //   { genre: 'reponse', texte, reste } · { genre: 'bloquee', texte, reste, sante? } · { genre: 'quota' } ·
  //   { genre: 'accord' } · { genre: 'indisponible' } · { genre: 'reseau' }
  // JAMAIS par la file : une question n'a pas de sens rejouée plus tard.
  function demander(o) {
    return envoyer(o, { question: o.question, slug: o.slug || undefined, contexte: o.contexte }).then(function (x) {
      var r = x.r, j = x.j;
      if (j.quota) return { genre: 'quota' };
      if (r.status === 403 && j.erreur === 'accord') return { genre: 'accord' };
      if (r.status === 403 && j.erreur === 'acces') return { genre: 'indisponible' };   // 23/12/2026 : pas d'accès à l'IA (les portes sont fermées ; filet seulement)
      if (r.status === 401 || r.status === 503 || !r.ok) return { genre: 'indisponible' };
      if (j.bloquee) return { genre: 'bloquee', texte: String(j.reponse || TEXTES.bloquee), sante: !!j.sante, reste: typeof j.reste === 'number' ? j.reste : null };
      return { genre: 'reponse', texte: String(j.reponse || ''), reste: typeof j.reste === 'number' ? j.reste : null };
    }).catch(function () { return { genre: 'reseau' }; });
  }

  // « Parler au coach » (11/12/2026) — comprendre({ url, jeton, phrase, listes, fetch }) → une Promise de :
  //   { genre: 'compris', reponse: { intention, cle?, jours?, nombre? }, reste } · { genre: 'local' } (la fonction a jugé la phrase sensible) ·
  //   { genre: 'quota' } · { genre: 'accord' } · { genre: 'indisponible' } · { genre: 'reseau' }
  // La réponse est celle de la fonction, NON validée : `THParler.valider` la revérifie. Jamais par la file.
  function comprendre(o) {
    return envoyer(o, { mode: 'comprendre', phrase: o.phrase, listes: o.listes }).then(function (x) {
      var r = x.r, j = x.j;
      if (j.quota) return { genre: 'quota' };
      if (r.status === 403 && j.erreur === 'accord') return { genre: 'accord' };
      if (r.status === 403 && j.erreur === 'acces') return { genre: 'indisponible' };   // 23/12/2026 : pas d'accès à l'IA (les portes sont fermées ; filet seulement)
      if (r.status === 401 || r.status === 503 || !r.ok) return { genre: 'indisponible' };
      if (j.local) return { genre: 'local' };
      if (typeof j.intention !== 'string') return { genre: 'indisponible' };
      return { genre: 'compris', reponse: { intention: j.intention, cle: j.cle, jours: j.jours }, reste: typeof j.reste === 'number' ? j.reste : null };
    }).catch(function () { return { genre: 'reseau' }; });
  }

  var api = {
    estSante: estSante, sujetSensible: sujetSensible, porteLourd: porteLourd, incompriseEtLourde: incompriseEtLourde, AIDE: AIDE, MOTIFS_SOMBRES: MOTIFS_SOMBRES, MOTIFS_DOUBLE_SENS: MOTIFS_DOUBLE_SENS, MOTIFS_LOURDS: MOTIFS_LOURDS, refusLocal: refusLocal, REFUS: REFUS, MOTIFS_DETRESSE: MOTIFS_DETRESSE, MOTIFS_URGENCE: MOTIFS_URGENCE, enDanger: enDanger, MOTIFS_QUALIFIE: MOTIFS_QUALIFIE, MOTS_ENTRAINEMENT: MOTS_ENTRAINEMENT, MOTIFS_SANTE: MOTIFS_SANTE, MOTIFS_ALIMENTATION: MOTIFS_ALIMENTATION, MOTIFS_GABARIT: MOTIFS_GABARIT, MOTS_DU_POIDS_DE_SALLE: MOTS_DU_POIDS_DE_SALLE, CLAQUES_DE_SALLE: CLAQUES_DE_SALLE, PARTIES_CORPS: PARTIES_CORPS, SYMPTOMES: SYMPTOMES, MOTS_DE_SEANCE: MOTS_DE_SEANCE, NOMS_EXERCICES: NOMS_EXERCICES, LIENS_EXERCICES: LIENS_EXERCICES, MOTIFS_DATE: MOTIFS_DATE, issueAccordRefuse: issueAccordRefuse,
    normaliser: normaliser, sansDate: sansDate, contexteDe: contexteDe,
    cransDe: cransDe, puces: puces, TEXTES: TEXTES, CONSERVATION: CONSERVATION, MAX_PAR_JOUR: MAX_PAR_JOUR, DELAI_MS: DELAI_MS, MAX_QUESTION: MAX_QUESTION,
    resteDuJour: resteDuJour, noterReste: noterReste, oublier: oublier, demander: demander, comprendre: comprendre
  };
  racine.THAssistant = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
