// supabase/functions/demander-coach/controle.js — les contrôles de « Demander au coach » (160).
//
// PUR, SANS DENO : importé par la fonction (`index.ts`, effet de bord, le résultat se lit sur `globalThis.THControle`)
// et par Jest (`require`). Rien ici ne parle au réseau, à la base ni à l'horloge.
//
// L'IA EXPLIQUE une décision du moteur, elle n'en prend jamais. Ces contrôles tiennent ce qu'elle n'a pas le droit de faire :
//   · un NOMBRE absent du contexte (ni dans ce que l'app a envoyé, ni dans la question) → la réponse n'est pas montrée ;
//   · plus de 3 phrases → on garde les 3 premières ; un mot de louange → la phrase qui le porte est retirée ;
//   · une douleur ou une blessure → aucun appel au modèle (`estSante`) ;
//   · un contexte qui sort de la liste blanche (une clé inattendue, une date) → refusé.

(function (racine) {
  'use strict';

  var MAX_PHRASES = 3;
  var MAX_QUESTION = 500;
  // Le plafond du jour, UN pour les trois usages : ils partagent le compteur (`assistant_prendre_question`). Le téléphone lit le même nombre
  // (`THAssistant.MAX_PAR_JOUR`, parité testée).
  var MAX_PAR_JOUR = 20;
  // L'accès à l'IA, UNE garde pour les deux fonctions : la ligne `{ tier }` de `profiles`. Tout ce qui n'est pas « premium » est refusé.
  function accesOuvert(ligne) { return !!ligne && ligne.tier === 'premium'; }
  // Les mots refusés : la phrase qui les porte est retirée (le coach dit un fait, jamais un bravo).
  var MOTS_REFUSES = ['bravo', 'félicit', 'génial'];

  // ── Les nombres ─────────────────────────────────────────────────────────
  // « 130,4 » = « 130.4 » ; « 12 » = « 12.0 » ; « 1 000 » (espace, insécable ou fine) = 1000. Rend des nombres.
  function nombresDe(texte, sansGroupes) {
    var s = String(texte === null || texte === undefined ? '' : texte);
    var out = [];
    var re = sansGroupes ? /\d+(?:[.,]\d+)?/g : /\d{1,3}(?:[\u00a0\u202f ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?/g;
    var m;
    while ((m = re.exec(s)) !== null) {
      var v = Number(m[0].replace(/[\u00a0\u202f ]/g, '').replace(',', '.'));
      if (isFinite(v)) out.push(v);
    }
    return out;
  }

  // ── Les phrases ─────────────────────────────────────────────────────────
  // On coupe après . ! ? … suivis d'une espace puis d'une majuscule, d'un guillemet ou d'un chiffre : « 130.4 » reste entier.
  function phrasesDe(texte) {
    var s = String(texte || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    return s.split(/(?<=[.!?\u2026])\s+(?=[A-Z\u00c0-\u00d6\u00d8-\u00de\u00ab"\u201c(\d])/).map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function contientMotRefuse(phrase) {
    var b = String(phrase).toLowerCase();
    return MOTS_REFUSES.some(function (m) { return b.indexOf(m) >= 0; });
  }

  // controlerReponse(reponse, contexteTexte, question) → { ok, raison, texte }
  //   · `raison` : 'nombre_absent' | 'vide' | null ; `texte` : la réponse à montrer (3 phrases au plus, sans mot refusé).
  function controlerReponse(reponse, contexteTexte, question) {
    var phrases = phrasesDe(reponse).filter(function (p) { return !contientMotRefuse(p); });
    if (!phrases.length) return { ok: false, raison: 'vide', texte: '' };
    var texte = phrases.slice(0, MAX_PHRASES).join(' ');
    // Le contexte se lit aussi SANS regrouper les milliers : « 20 130,4 » (deux séries côte à côte) n'est pas 20 130,4.
    var connus = nombresDe(contexteTexte).concat(nombresDe(contexteTexte, true), nombresDe(question), nombresDe(question, true));
    var absent = nombresDe(texte).some(function (n) { return connus.indexOf(n) < 0; });
    if (absent) return { ok: false, raison: 'nombre_absent', texte: '' };
    return { ok: true, raison: null, texte: texte };
  }

  // ── La santé ────────────────────────────────────────────────────────────
  // ⚠️ LA MÊME LISTE EST DANS LE TÉLÉPHONE (`v2/js/assistant.js`, `MOTIFS_SANTE`) : `tests/unit/v2-assistant-controle.test.js`
  // prouve qu'elles sont identiques. Une douleur ne part JAMAIS chez le modèle. À écrire avec soin : « je m'y prends mal »
  // ne déclenche pas, « mal au genou » oui.
  // ── La santé : une douleur ne part JAMAIS (166, D4) ─────────────────────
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
    return String(texte || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2019\u2018`\u00b4]/g, "'").replace(/\s+/g, ' ');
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
  var RE_DE_SOI = /\b(?:je|j|me|m)\b/;   // pas « moi » : « raconte-moi une blague » ne parle pas de soi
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

  // ── Le contexte reçu : liste blanche, longueurs bornées, aucune date ─────
  var CHAMPS_TEXTE = { exercice: 120, consigne: 240, coach: 300, zone: 300, palier: 300, etat: 600, compteur: 300,
                       frere: 300, chauffes: 300, reglage: 300, etat_cle: 40 };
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
  var REGEX_DATE = MOTIFS_DATE.map(function (m) { return new RegExp(m, 'i'); });
  function contientDate(texte) {
    var t = String(texte === null || texte === undefined ? '' : texte).replace(/[  ]/g, ' ');
    return REGEX_DATE.some(function (re) { return re.test(t); });
  }
  function sansDate(texte) {
    var t = String(texte === null || texte === undefined ? '' : texte);
    t = t.replace(/[  ]/g, ' ');
    // « Hier, tu as fait… » en tête de phrase : la phrase garde sa majuscule.
    t = t.replace(/(^|[.!?]\s+)(?:avant-)?hier,?\s+(\S)/gi, function (m, a, c) { return a + c.toUpperCase(); });
    MOTIFS_DATE.forEach(function (m) { t = t.replace(new RegExp('\\s*' + m, 'gi'), ''); });
    return t.replace(/ +([,.:;])/g, '$1').replace(/([.!?]),/g, '$1').replace(/ {2,}/g, ' ').trim();
  }

  // Le filtre de la fonction (166, D7) : le MÊME que l'app, quel que soit le format, sur la question et sur le contexte.
  var MAX_CORPS = 16384;   // octets : le plus grand contexte permis tient en moins de 12 Ko
  function corpsTropGros(longueur, max) {
    var n = Number(longueur);
    return longueur !== null && longueur !== undefined && longueur !== '' && isFinite(n) && n > (max || MAX_CORPS);
  }
  function nettoyerQuestion(q) { return sansDate(q); }
  function nettoyerValeur(v) {
    if (typeof v === 'string') return sansDate(v);
    if (Array.isArray(v)) return v.map(nettoyerValeur);
    if (v && typeof v === 'object') {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = nettoyerValeur(v[k]); });
      return o;
    }
    return v;
  }
  function nettoyerContexte(c) { return nettoyerValeur(c); }
  function texteBorne(v, max) { return typeof v === 'string' && v.length <= max; }

  // verifierContexte(c) → { ok, raison } : `raison` dit la première clé fautive.
  function verifierContexte(c) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return { ok: false, raison: 'contexte' };
    var cles = Object.keys(c);
    for (var i = 0; i < cles.length; i++) {
      var k = cles[i], v = c[k];
      if (Object.prototype.hasOwnProperty.call(CHAMPS_TEXTE, k)) {
        if (v === null) continue;
        if (!texteBorne(v, CHAMPS_TEXTE[k])) return { ok: false, raison: k };
      } else if (k === 'lignes' || k === 'derniere') {
        if (!Array.isArray(v) || v.length > 12) return { ok: false, raison: k };
        for (var j = 0; j < v.length; j++) {
          var l = v[j];
          if (!l || typeof l !== 'object' || Object.keys(l).some(function (x) { return x !== 'texte' && x !== 'role'; }) ||
              !texteBorne(l.texte, 120) || !(l.role === null || l.role === undefined || texteBorne(l.role, 200))) return { ok: false, raison: k };
        }
      } else if (k === 'crans') {
        if (!v || typeof v !== 'object' || Object.keys(v).some(function (x) { return x !== 'genre' && x !== 'charges'; }) ||
            (v.genre !== 'plan' && v.genre !== 'salle' && v.genre !== 'faites') || !Array.isArray(v.charges) || v.charges.length > 24 ||
            !v.charges.every(function (x) { return texteBorne(x, 20); })) return { ok: false, raison: k };
      } else if (k === 'seances') {
        if (!Array.isArray(v) || v.length > 3 || !v.every(function (s) {
          return Array.isArray(s) && s.length <= 12 && s.every(function (x) { return texteBorne(x, 40); });
        })) return { ok: false, raison: k };
      } else {
        return { ok: false, raison: k };   // une clé inattendue : refusée
      }
    }
    if (contientDate(JSON.stringify(c))) return { ok: false, raison: 'date' };
    return { ok: true, raison: null };
  }

  // ── « Parler au coach » : le mode `comprendre` (11/12/2026) ──────────────
  // La personne écrit une phrase ; le modèle la range dans UNE intention et UNE clé prise dans les listes que l'APP envoie (les listes
  // du Profil, jamais recopiées ici). Il n'écrit rien, ne calcule rien. Tout ce qu'il rend est revérifié ici : une clé absente des listes
  // envoyées, une intention inconnue, un nombre absent de la phrase → `hors_liste`.
  var INTENTIONS = ['priorites', 'duree', 'seances', 'objectif', 'materiel', 'raides', 'programme', 'ecarter', 'objectif_charge', 'pourquoi', 'competence', 'hors_liste'];
  // Les listes que chaque intention lit ; une intention absente de cette table n'a pas de clé.
  var LISTES_DE_L_INTENTION = {
    priorites: ['exercices_prioritaires', 'muscles_prioritaires'], duree: ['durees'], objectif: ['objectifs'], materiel: ['materiels'],
    raides: ['zones_raides'], ecarter: ['exercices_faits'], objectif_charge: ['exercices_faits'], pourquoi: ['exercices_faits'], competence: ['figures']
  };
  var NOMS_DES_LISTES = ['exercices_prioritaires', 'muscles_prioritaires', 'durees', 'objectifs', 'materiels', 'zones_raides', 'exercices_faits', 'figures'];
  var MAX_LISTE = 80;
  var RE_CLE = /^[a-z0-9_]{1,80}$/;
  var JOURS_MIN = 2, JOURS_MAX = 6;

  // verifierListes(l) → { ok, raison, listes } : liste blanche de noms, chaque liste ≤ 80 éléments, chaque clé `^[a-z0-9_]{1,80}$`.
  // Une liste absente vaut vide ; `listes` rend des tableaux de textes.
  function verifierListes(l) {
    if (!l || typeof l !== 'object' || Array.isArray(l)) return { ok: false, raison: 'listes', listes: null };
    var noms = Object.keys(l), sortie = {};
    for (var i = 0; i < noms.length; i++) {
      var nom = noms[i], v = l[nom];
      if (NOMS_DES_LISTES.indexOf(nom) < 0) return { ok: false, raison: nom, listes: null };
      if (!Array.isArray(v) || v.length > MAX_LISTE) return { ok: false, raison: nom, listes: null };
      var propres = [];
      for (var j = 0; j < v.length; j++) {
        var c = typeof v[j] === 'number' ? String(v[j]) : v[j];
        if (typeof c !== 'string' || !RE_CLE.test(c)) return { ok: false, raison: nom, listes: null };
        if (propres.indexOf(c) < 0) propres.push(c);
      }
      sortie[nom] = propres;
    }
    NOMS_DES_LISTES.forEach(function (n) { if (!sortie[n]) sortie[n] = []; });
    return { ok: true, raison: null, listes: sortie };
  }

  // Les clés qu'une intention accepte : l'union de ses listes.
  function clesDeLIntention(intention, listes) {
    var noms = LISTES_DE_L_INTENTION[intention], sortie = [];
    (noms || []).forEach(function (n) {
      ((listes && listes[n]) || []).forEach(function (c) { if (sortie.indexOf(c) < 0) sortie.push(c); });
    });
    return sortie;
  }

  // Le schéma de l'outil forcé `comprendre` : ses `enum` sortent des listes reçues (une intention dont la liste est vide n'est pas offerte).
  function schemaComprendre(listes) {
    var intentions = INTENTIONS.filter(function (i) { return !LISTES_DE_L_INTENTION[i] || clesDeLIntention(i, listes).length > 0; });
    var toutes = [];
    NOMS_DES_LISTES.forEach(function (n) { ((listes && listes[n]) || []).forEach(function (c) { if (toutes.indexOf(c) < 0) toutes.push(c); }); });
    var proprietes = {
      intention: { type: 'string', enum: intentions, description: 'UNE intention de la liste.' },
      jours: { type: 'integer', minimum: JOURS_MIN, maximum: JOURS_MAX, description: 'Seulement si la personne dit un nombre de séances par semaine (seances, programme).' }
    };
    if (toutes.length) proprietes.cle = { type: 'string', enum: toutes, description: 'La clé de la liste de l\'intention choisie.' };
    return { type: 'object', additionalProperties: false, required: ['intention'], properties: proprietes };
  }

  // verifierComprehension(sortie, listes, phrase) → { intention, cle?, jours? } ou { intention: 'hors_liste' }.
  // La sortie du modèle est revérifiée ENTIÈREMENT : intention connue, clé ∈ la liste de CETTE intention (celle que l'app a envoyée),
  // jours entier 2 à 6, présent mot pour mot dans la phrase (`nombresDe`). Dans le doute : hors_liste.
  // Aucune charge (23/12/2026) : le téléphone n'envoie plus de poids, la personne le tape dans la feuille.
  function verifierComprehension(sortie, listes, phrase) {
    var HORS = { intention: 'hors_liste' };
    if (!sortie || typeof sortie !== 'object' || Array.isArray(sortie)) return HORS;
    var intention = sortie.intention;
    if (typeof intention !== 'string' || INTENTIONS.indexOf(intention) < 0 || intention === 'hors_liste') return HORS;
    var rendu = { intention: intention };
    if (LISTES_DE_L_INTENTION[intention]) {
      var cle = sortie.cle;
      if (typeof cle !== 'string' || clesDeLIntention(intention, listes).indexOf(cle) < 0) return HORS;
      rendu.cle = cle;
    }
    var connus = nombresDe(phrase).concat(nombresDe(phrase, true));
    var dit = function (v) { return connus.indexOf(v) >= 0; };
    var avecJours = intention === 'seances' || intention === 'programme';
    if (avecJours && sortie.jours !== undefined && sortie.jours !== null) {
      var j = sortie.jours;
      if (typeof j !== 'number' || Math.floor(j) !== j || j < JOURS_MIN || j > JOURS_MAX || !dit(j)) return HORS;
      rendu.jours = j;
    }
    if (intention === 'seances' && rendu.jours === undefined) return HORS;
    return rendu;
  }

  // ── CORS ────────────────────────────────────────────────────────────────
  function origineAutorisee(origine) {
    var o = String(origine || '');
    return o === 'https://trainbase.dev' || o === 'https://sbd-hub.pages.dev' || /^https:\/\/[a-z0-9-]+\.sbd-hub\.pages\.dev$/.test(o) ||
      /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(o);
  }

  var api = {
    nombresDe: nombresDe, phrasesDe: phrasesDe, controlerReponse: controlerReponse, estSante: estSante, sujetSensible: sujetSensible, AIDE: AIDE, MOTIFS_SOMBRES: MOTIFS_SOMBRES, MOTIFS_DOUBLE_SENS: MOTIFS_DOUBLE_SENS, refusLocal: refusLocal, REFUS: REFUS, MOTIFS_DETRESSE: MOTIFS_DETRESSE, MOTIFS_URGENCE: MOTIFS_URGENCE, MOTIFS_QUALIFIE: MOTIFS_QUALIFIE, MOTS_ENTRAINEMENT: MOTS_ENTRAINEMENT,
    verifierContexte: verifierContexte, origineAutorisee: origineAutorisee, normaliser: normaliser,
    MOTIFS_SANTE: MOTIFS_SANTE, MOTIFS_ALIMENTATION: MOTIFS_ALIMENTATION, MOTIFS_GABARIT: MOTIFS_GABARIT, MOTS_DU_POIDS_DE_SALLE: MOTS_DU_POIDS_DE_SALLE, CLAQUES_DE_SALLE: CLAQUES_DE_SALLE, PARTIES_CORPS: PARTIES_CORPS, SYMPTOMES: SYMPTOMES, MOTS_DE_SEANCE: MOTS_DE_SEANCE, NOMS_EXERCICES: NOMS_EXERCICES, MOTIFS_DATE: MOTIFS_DATE, sansDate: sansDate, contientDate: contientDate,
    INTENTIONS: INTENTIONS, LISTES_DE_L_INTENTION: LISTES_DE_L_INTENTION, NOMS_DES_LISTES: NOMS_DES_LISTES, MAX_LISTE: MAX_LISTE,
    verifierListes: verifierListes, clesDeLIntention: clesDeLIntention, schemaComprendre: schemaComprendre, verifierComprehension: verifierComprehension,
    nettoyerQuestion: nettoyerQuestion, nettoyerContexte: nettoyerContexte, corpsTropGros: corpsTropGros, MAX_CORPS: MAX_CORPS, MAX_QUESTION: MAX_QUESTION, MAX_PAR_JOUR: MAX_PAR_JOUR, accesOuvert: accesOuvert, MAX_PHRASES: MAX_PHRASES
  };
  racine.THControle = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
