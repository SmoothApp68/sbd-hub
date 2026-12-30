# Schéma réel — état au 7 décembre 2026

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l SCHEMA-REEL.md v2-atelier/specs/deltas/*.md`.

**Régénéré le 07/12/2026 depuis la base, dernière migration `v2_blocs_arrete_a` ; prochaine : `v2_152`.**
Projet Supabase `swwygywahfdenyzotrce` (eu-west-1). Le relevé est celui de Claude.ai (`list_tables` détaillé, schéma
`public` : tables, colonnes, types, défauts, nullabilité, clés, contraintes CHECK, clés étrangères, commentaires) ;
Claude Code l'a mis en forme sans accéder à la base.

**Ce que ce relevé ne porte pas** : les index, les règles RLS, les déclencheurs, les fonctions, l'action des clés
étrangères (`ON DELETE …`) et les contraintes UNIQUE à plusieurs colonnes. Pour eux, les relevés précédents
(« Historique », en bas) restent la meilleure source écrite ; en cas de doute, **la base fait foi, pas ce fichier**.
Il est régénéré, pas rédigé.

> ⚠️ Ce document remplace `SCHEMA-V2_2.md` depuis le 21/09/2026. La section « Les tables au 07/12/2026 » fait foi
> pour les colonnes ; les sections d'historique gardent leur date et ne sont plus mises à jour.

## Numérotation des migrations (décidée le 08/12/2026)

- La numérotation **reprend à `v2_152`**, puis un nom : `v2_152_<nom>`, `v2_153_<nom>`… Le dernier numéro posé est
  `v2_151_muscles_developpe` (12/11/2026) ; les cinq migrations qui l'ont suivie (16 au 21/11) n'ont pas de numéro et
  le gardent (on ne renomme pas une migration appliquée).
- **Les migrations restent à Claude.ai** (CLAUDE.md §2) : le dépôt les propose, ne les lance jamais. Une PR qui en a
  besoin le dit dans sa description, avec le nom attendu.
- Avant de prendre un numéro : relire `claude/ETAT-DU-PROJET.md` et les PR ouvertes ; un numéro réservé par une PR non
  fusionnée est pris.

## Volumétrie (07/12/2026, comptes de `list_tables`)

1 420 séances · 31 244 séries · 870 exercices · 961 alias (`exercise_alias`) · 1 237 prédictions · 3 883 records ·
14 profils · 48 routines · 328 exercices de routine · 863 séries programmées · 62 zones corrigées · 5 blocs ·
124 pesées · 5 objectifs. Archive v1 : `sbd_profiles` 4, `workout_sessions` **0** (voir « Écarts »).

## Depuis `v2_129` — ce qui est appliqué en base (constaté le 07/12/2026)

| Migration | Ce qu'elle a laissé en base |
|---|---|
| `v2_131`, `v2_132`, `v2_135`, `v2_136` | Voir l'historique plus bas (blocs du 22/10 et du 05/11) |
| `v2_133` | **`sets.unilateral` n'existe plus** (retrait décidé le 05/11/2026) |
| `v2_137` | `profiles.notes_ia_accord_a` et `notes_ia_question_a` (timestamptz NULL) sont en base |
| *(266, `V2-137-SEMAINE-CHOIX-ANNULE.sql`)* | `semaine_choix.choix` accepte **`annule`** (`decaler` · `repartir` · `garder` · `ajouter` · `non` · `annule`) |
| `v2_128` (le bloc Hypertrophie, 221) | `blocs.zone` accepte **`hypertrophie`** (`lourd` · `mix` · `hypertrophie`) ; **`blocs.grosse_serie`** boolean NOT NULL DEFAULT false (« Garder une grosse série lourde » ; le fichier proposé pose aussi `blocs_grosse_serie_ok`, contrainte de table hors de ce relevé) |
| `v2_140` (268) | **`sets.pente_pct`** numeric NULL (0 à 40) ; `exercises.champs_series` accepte `pente_pct` (⊂ `{denivele_m, etages, pente_pct}`) |
| `v2_143` (272) | `profiles.debutant_fin` et `profiles.anciennete_choisie_le` |
| `v2_144` (social 3) | Une fonction, `social_structure_seance` (citée par le code ; les fonctions sont hors de ce relevé) |
| … jusqu'à **`v2_151_muscles_developpe`** (12/11/2026) | Dernière migration numérotée. Le détail des numéros non cités ici vit dans `claude/ETAT-DU-PROJET.md` et les PR ; ce relevé ne décrit que l'état |
| `v2_sets_sans_coach` (16/11) | **`sets.sans_coach`** boolean NOT NULL DEFAULT false (MOTEUR §9.41 ter, I202 et I203) |
| `routine_exercises_chauffes_du_coach` (20/11) | **`routine_exercises.chauffes_du_coach`** boolean NULL, sans défaut (MOTEUR §9.15, I244 à I250, PR #725) |
| `routine_sets_au_max_retire` (20/11) | « Au max » retiré des routines (MOTEUR §9.30, I251). ⚠️ **La colonne `routine_sets.au_max` est toujours là** (NOT NULL DEFAULT false) : voir « Écarts » |
| `v2_serie_de_mesure` (21/11) | **`sets.serie_de_mesure`** boolean NOT NULL DEFAULT false (MOTEUR §9.32, I253) |
| `v2_blocs_arrete_a` (21/11) | **`blocs.arrete_a`** timestamptz NULL (MOTEUR §9.22, I267) — **la dernière appliquée** |

**Sans migration** : #780 (27/11/2026) écrit une clé de plus dans le jsonb **`semaine_choix.detail`** : `ajouts[].de`,
le nom court de la routine d'où vient l'exercice ajouté (« vient de Haut A »). Ce n'est pas une colonne ; aucune
contrainte ne lit `detail`.

## Écarts entre le code et la base (07/12/2026)

Les listes de colonnes du code (`COLONNES_SET`, `COLONNES_SESSION` de `seance.js` ; `COLONNES_ROUTINE`,
`COLONNES_ROUTINE_EXO`, `COLONNES_ROUTINE_SET`, `COLONNES_ZONE`, `COLONNES_MODE`, `COLONNES_PREDICTION`,
`COLONNES_BLOC`, `COLONNES_RECORD`, `COLONNES_SEMAINE_CHOIX`, `COLONNES_OBJECTIF`, `COLONNES_PROFIL` de `donnees.js` ;
`COLONNES_GUILDE` de `social.js`), facultatives comprises, ont été comparées au relevé.

- **Aucune colonne lue ou écrite par l'app ne manque en base.**
- **Toutes les colonnes « facultatives » sont en base** : `sets.pente_pct`, `sans_coach`, `serie_de_mesure` ;
  `routine_exercises.chauffes_du_coach` ; `blocs.arrete_a` ; les onze de `COLONNES_FACULTATIVES` du profil. Les filets
  (« colonne absente → la requête repart sans elle ») ne servent plus qu'aux bases d'essai ; les commentaires du code
  qui disent « tant que la migration n'est pas passée » sont périmés. Noté, non corrigé.
- **`routine_sets.au_max`** existe encore malgré le nom de la migration `routine_sets_au_max_retire` (la valeur, pas la
  colonne, semble retirée : à confirmer par Claude.ai). L'app ne la lit ni ne l'écrit depuis le 20/11/2026.
- **`sets.au_max_reserve`** existe encore (CHECK 0 à 3) ; l'app ne la lit ni ne l'écrit depuis le 21/11/2026 (C6 :
  suppression à Claude.ai quand plus aucune version installée ne l'écrit).
- **Commentaires en base absents** sur les colonnes récentes : `sets.pente_pct`, `sans_coach`, `serie_de_mesure`,
  `blocs.grosse_serie`, `arrete_a`. **Commentaire périmé** : `predictions.valeur_observee` dit encore « seul champ que
  l'on a le droit de renseigner après coup » (ils sont trois depuis `v2_046` ; le commentaire de la table, lui, est
  juste). À reprendre dans une prochaine migration qui touche ces tables.
- **`workout_sessions` : 0 ligne** au relevé, alors que son commentaire dit « 891 séances d'origine, conservée comme
  filet de comparaison ». Compte à confirmer par Claude.ai (statistique pas à jour, ou table vidée).
- Colonnes en base absentes des listes du code ci-dessus : `sets.poids_corps_kg`, `tempo_*`, `elastique_norme` (générée) ; `sessions.fc_moyenne`, `fc_max`, `calories`, `visibilite` (lue par les
  fonctions sociales) ; dans `profiles`, les colonnes v1 (`visibility_*`, `friend_code`, `mode_entrainement`, `unites`,
  `niveau_declare`, `jours_vises`, `onboarding_completed`, `consent_*`, `is_menstrual_active`, `xp_high_water_mark`,
  `titre_actif`, `ornement_actif`, `last_login`…), `zone_force_reponse*` (réservée, 60-2a) et `activites_habituelles`
  (réservée, `v2_129`).

---

## Les tables au 07/12/2026 (fait foi)

Une section par table v2, dans l'ordre du relevé. « NULL : oui » = la colonne accepte NULL. Les colonnes **GÉNÉRÉES**
ne s'écrivent jamais. Les clés étrangères listées sont celles du relevé, sans leur action (`ON DELETE`) : voir
l'historique pour les cascades connues. Un commentaire en base qui cite les données d'un compte est abrégé
(le dépôt est public).

### Tables v1 archivées

`sbd_profiles` (4 lignes) et `workout_sessions` (0 ligne au relevé) : **ARCHIVE v1 — FIGÉE, ne plus écrire** (commentaire
en base) ; lecture seule de ses lignes depuis `v2_064`. Non détaillées ici.

### `profiles` — 14 lignes · RLS active

> v2 — un profil par compte auth. Le username sert d'identifiant lisible. RLS strictement propriétaire.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL |  |  |  |
| `username` | text | oui |  |  |  |
| `friend_code` (unique) | text | oui |  |  |  |
| `updated_at` | timestamptz | oui | now() |  |  |
| `bio` | text | oui | '' |  |  |
| `visibility_bio` | text | NOT NULL | 'private' | visibility_bio = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `visibility_prs` | text | NOT NULL | 'private' | visibility_prs = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `visibility_programme` | text | NOT NULL | 'private' | visibility_programme = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `visibility_seances` | text | NOT NULL | 'private' | visibility_seances = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `visibility_stats` | text | NOT NULL | 'private' | visibility_stats = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `onboarding_completed` | bool | oui | false |  |  |
| `deleted_at` | timestamptz | oui |  |  |  |
| `is_admin` | bool | oui | false |  |  |
| `tier` | text | NOT NULL | 'member' | tier = ANY (ARRAY['member', 'premium']) |  |
| `tier_awarded_at` | timestamptz | oui |  |  |  |
| `last_login` | timestamptz | oui |  |  |  |
| `visibility_feed` | text | NOT NULL | 'private' | visibility_feed = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `is_menstrual_active` | bool | oui | false |  |  |
| `consent_health` | bool | oui | false |  |  |
| `consent_menstrual` | bool | oui | false |  |  |
| `sexe` | text | NOT NULL | 'non_precise' | sexe = ANY (ARRAY['homme', 'femme', 'non_precise']) |  |
| `taille_cm` | int4 | oui |  | taille_cm IS NULL OR taille_cm >= 100 AND taille_cm <= 250 |  |
| `date_naissance` | date | oui |  |  |  |
| `entrainement_depuis` | date | oui |  |  |  |
| `mode_entrainement` | text | NOT NULL | 'musculation' | mode_entrainement = ANY (ARRAY['bien_etre', 'musculation', 'powerbuilding', 'powerlifting', 'calisthenics']) |  |
| `unites` | text | NOT NULL | 'kg' | unites = ANY (ARRAY['kg', 'lb']) |  |
| `xp_high_water_mark` | int4 | NOT NULL | 0 | xp_high_water_mark >= 0 |  |
| `titre_actif` | text | oui |  |  |  |
| `ornement_actif` | text | oui |  |  |  |
| `anciennete` | text | oui |  | anciennete IS NULL OR (anciennete = ANY (ARRAY['moins_1_an', '1_a_3_ans', '3_a_5_ans', 'plus_5_ans'])) | Fourchette, pas une date : « depuis quand régulièrement ». On peut s'entraîner depuis 5 ans et rester débutant. |
| `intention` | text | NOT NULL | 'progresser' | intention = ANY (ARRAY['progresser', 'entretien']) | progresser \| entretien. En entretien, la double progression n'a rien à dire : le moteur se tait sur la charge et garde repos, structure et suivi. |
| `materiel` | text | oui |  | materiel IS NULL OR (materiel = ANY (ARRAY['salle_complete', 'salle_basique', 'maison_equipee', 'maison_minimal', 'poids_du_corps'])) |  |
| `niveau_declare` | text | oui |  | niveau_declare IS NULL OR (niveau_declare = ANY (ARRAY['debutant', 'intermediaire', 'avance', 'expert'])) | Déclaré par l'utilisateur. Le niveau MESURÉ est calculé sur les charges réelles et ne se stocke pas — la v1 stockait les deux (level / _realLevel) sans jamais montrer l'écart. |
| `seances_par_semaine` | int4 | oui |  |  |  |
| `jours_vises` | text[] | oui |  |  |  |
| `duree_seance_min` | int4 | oui |  |  |  |
| `rythme_progression` | text | NOT NULL | 'normal' | rythme_progression = ANY (ARRAY['prudent', 'normal', 'franc']) | Réglage de rythme du moteur (chantier 48) : prudent \| normal \| franc. Ne joue qu'en intention = progresser ; en entretien, le moteur se tait sur la charge. Prudent = plus lent (confirmation), pas plus sûr (banc M11). Nommée rythme_progression car « rythme » désigne déjà les séances par semaine (profiles_rythme_borne, v2_043). |
| `phase` | text | oui |  | phase IS NULL OR (phase = ANY (ARRAY['prise_de_masse', 'maintien', 'seche'])) | Phase nutritionnelle déclarée (QUESTIONNAIRE-COACH-V1 §3.2) : prise_de_masse, maintien, seche ; NULL = maintien (« je ne sais pas »). |
| `phase_depuis` | timestamptz | oui |  |  | Date de la dernière déclaration de phase (redemandée environ toutes les 6 semaines). |
| `lest_reponse` | text | oui |  | lest_reponse IS NULL OR (lest_reponse = ANY (ARRAY['oui', 'non'])) | Réponse à la carte du lest (MOTEUR §9.17, 03/10/2026) : oui (j'ai du lest), non (pas de lest), NULL = pas encore posée. |
| `lest_reponse_le` | timestamptz | oui |  |  | Date de la réponse à la carte du lest. |
| `objectif` | text | oui |  | objectif = ANY (ARRAY['force', 'muscle', 'les_deux', 'forme', 'calisthenie']) | Questionnaire (v2_065) : force, muscle, les_deux, forme ; vide = non répondu. |
| `objectif_depuis` | timestamptz | oui |  |  |  |
| `priorites` | text[] | oui |  | priorites IS NULL OR cardinality(priorites) <= 3 | Questionnaire (v2_065) : jusqu'à 3 slugs d'exercice ou groupes du radar (ZONE_DE). |
| `temps_reponse` | text | oui |  | temps_reponse = ANY (ARRAY['max', 'marge', 'moins', 'varie']) | Questionnaire (v2_065) : ce que la personne veut faire de son temps habituel. |
| `historique_declare` | text | oui |  | historique_declare = ANY (ARRAY['import', 'non_note', 'debutant']) | Questionnaire (v2_065) : import, non_note, debutant. |
| `programme_choix` | text | oui |  | programme_choix = ANY (ARRAY['deduit', 'moi', 'construis']) | Questionnaire (v2_065) : deduit, moi, construis. |
| `zones_a_menager` | text[] | oui |  | zones_a_menager IS NULL OR zones_a_menager <@ ARRAY['epaule', 'dos', 'genou', 'coude', 'hanche'] | Questionnaire (v2_065), construis-le-moi seulement : zones à ménager ; jamais un diagnostic. |
| `zone_force_reponse` | text | oui |  | zone_force_reponse = ANY (ARRAY['oui', 'non']) | Carte « zone de force », une fois (v2_065) ; modifiable dans Profil. |
| `zone_force_reponse_le` | timestamptz | oui |  |  |  |
| `phase_confirmee_le` | timestamptz | oui |  |  | Dernière confirmation de la phase (rappel à 6 semaines, v2_065). |
| `questionnaire_fait_le` | timestamptz | oui |  |  | Questionnaire rempli (v2_065) ; vide = à proposer à la connexion. |
| `exercices_ecartes` | text[] | oui |  | exercices_ecartes IS NULL OR cardinality(exercices_ecartes) <= 200 |  |
| `programme_construit_dossier` | text | oui |  | programme_construit_dossier IS NULL OR programme_construit_dossier = btrim(programme_construit_dossier) AND char_length(programme_construit_dossier) >= 1 AND char_length(programme_construit_dossier) <= 40 |  |
| `programme_construit_le` | timestamptz | oui |  |  |  |
| `carte_cycles_le` | timestamptz | oui |  |  |  |
| `format_semaine` | text | oui |  | format_semaine IS NULL OR format_semaine ~ '^[a-z0-9_]{1,40}$' | Format de la semaine choisi (v2_191) : une clé des formats du programme ; NULL = le format conseillé. |
| `jeu_actif` | bool | NOT NULL | true |  | Jeu V1 (JEU-V1.md) : l'interrupteur « Activer le jeu ». Éteint, le jeu disparaît sans rien perdre : tout se recalcule. |
| `compte_prive` | bool | NOT NULL | true |  |  |
| `jeu_niveau` | int4 | oui |  |  |  |
| `jeu_titre` | text | oui |  |  |  |
| `ma_salle` | jsonb | oui |  | (ma_salle IS NULL OR NOT ma_salle ? 'elastiques' OR CASE WHEN jsonb_typeof(ma_salle -> 'elastiques') = 'array' THEN jsonb_array_length(ma_salle -> 'elastiques') <= 10 AND NOT jsonb_path_exists(ma_salle, '$."elastiques"[*]?(@.type() != "object")'::jsonpath) AND NOT jsonb_path_exists(ma_salle, 'strict $."elastiques"[*].keyvalue()?(@."key" != "nom" && @."key" != "kg")'::jsonpath) AND NOT jsonb_path_exists(ma_salle, '$."elastiques"[*]?(!(@."nom".type() == "string" && @."nom" like_regex "^[^ ](.{0,28}[^ ])?$"))'::jsonpath) AND NOT jsonb_path_exists(ma_salle, '$."elastiques"[*]?((exists (@."kg") && @."kg".type() != "null") && (((@."kg".type() != "number" \|\| @."kg" < 0.5) \|\| @."kg" > 100) \|\| @."kg" % 0.5 != 0))'::jsonpath) ELSE false END) AND (ma_salle IS NULL OR NOT ma_salle ? 'elastiques_par_nom' OR jsonb_typeof(ma_salle -> 'elastiques_par_nom') = 'boolean') | Ma salle (MOTEUR §10 bis, v2_088, v2_095) : barres fixes EZ et droites (kg), haltères { max, pas } ou 1 à 3 tranches [{ jusqua, pas }] (par haltère). NULL = non renseignée : rien ne change. |
| `bilans_annonces` | text[] | NOT NULL | '{}'[] | cardinality(bilans_annonces) <= 200 |  |
| `marche_reponses` | jsonb | oui |  | marche_reponses IS NULL OR jsonb_typeof(marche_reponses) = 'object' AND NOT jsonb_path_exists(marche_reponses, '$.*?((((@.type() != "object" \|\| !(@."r" == "oui" \|\| @."r" == "non")) \|\| !(exists (@."le"))) \|\| @."le".type() != "string") \|\| (exists (@."aide") && @."aide".type() != "number") && @."aide".type() != "string")'::jsonpath) | Carte « marche suivante » (v2_099) : par exercice de départ (slug), {r: oui\|non, le: date ISO, aide?: la charge d'aide ou l'élastique au moment de la réponse}. |
| `completer_refus` | text[] | oui |  | completer_refus IS NULL OR cardinality(completer_refus) = 0 OR cardinality(completer_refus) <= 200 AND array_to_string(completer_refus, ',') ~ '^[a-z0-9_]{1,80}:(denivele_m\|etages\|distance_m)(,[a-z0-9_]{1,80}:(denivele_m\|etages\|distance_m))*$' | « Je ne sais plus » de la carte « Ce qui manque à tes séances » (v2_101) : « slug:colonne », un groupe fermé pour de bon. |
| `assistant_accord_a` | timestamptz | oui |  |  |  |
| `cartes_semaine` | jsonb | NOT NULL | '{}' | jsonb_typeof(cartes_semaine) = 'object' | v2_118 (188) : réponses aux cartes de la semaine, {cle_carte: {r: oui\|non, le: date, refus: n}}. Le silence se calcule depuis le réglage (rythme_progression). |
| `zones_raides` | text[] | oui |  | zones_raides IS NULL OR zones_raides <@ ARRAY['chevilles', 'hanches', 'ischios', 'quadriceps', 'epaules', 'haut_du_dos'] | 194-1 : zones déclarées raides (mobilité). NULL = pas répondu ; {} = aucune. Lue par le bloc de fin de séance. |
| `depart_calisthenie` | jsonb | oui |  |  | 195 : les quatre chiffres de départ (tractions, pompes, dips : entiers ou null = je ne sais pas ; pistol : booléen ou null), avec leur date. Lu par le générateur et le bilan. |
| `winter_arc` | jsonb | oui |  |  | 12/12/2026 (v2_159, Claude.ai) : le contrat Winter Arc `{ debut: 'AAAA-MM-JJ', mouvements: [slugs], phrase }` ; NULL = pas de défi. Écrite par la file du profil ; le départ et l'arrivée se relisent dans les séances, rien n'est stocké pour le résultat. |
| `volume_programme` | text | oui |  | volume_programme IS NULL OR volume_programme = ANY (ARRAY['leger', 'standard', 'charge']) | 13/12/2026 (v2_profiles_volume_programme, Claude.ai) : « Comment veux-tu travailler tes muscles ? » (Tranquille · Un bon rythme · À fond), le réglage de volume de `THCibles` pour le but Muscle sans historique. NULL = pas répondu : la construction lit « standard ». Écrite par le questionnaire et « Refaire mon programme » (`preparerChamps`). |
| `isolations_en_plus` | jsonb | oui |  | isolations_en_plus IS NULL OR (jsonb_typeof(isolations_en_plus) = 'array' AND isolations_en_plus <@ '["abdos","avant_bras","trapezes","arriere"]') | 23/12/2026 (v2_171 puis v2_172, appliquées par Claude Code sur la carte d'Aurélien) : « Des exercices en plus ? » (Muscle, Les deux ; facultatif), la LISTE choisie, seule source. NULL = pas répondu ; `[]` = aucun ; sinon les clés de `Modele.ISOLATIONS_EN_PLUS`. Écrite par le questionnaire (`preparerChamps`). |
| `supersets` | jsonb | oui |  | supersets IS NULL OR (jsonb_typeof(supersets) = 'object' AND (supersets - 'choix' - 'refus') = '{}' AND coalesce(supersets->>'choix' IN ('oui','non'), false) AND (NOT (supersets ? 'refus') OR (jsonb_typeof(supersets->'refus') = 'array' AND jsonb_array_length(supersets->'refus') <= 40))) | 23/12/2026 (v2_173, appliquée par Claude Code sur la carte d'Aurélien) : « Enchaîner des exercices ? » (Force, Muscle, Les deux ; jamais le débutant), UNE source : `{ choix: 'oui' \| 'non', refus: [[slugA, slugB, raison?]] }`, NULL = pas répondu. Les paires séparées se retiennent par leurs DEUX slugs (jamais le nom de la séance) ; raison facultative `pas_envie` ou `trop_loin` ; 40 paires au plus. Facultative (`COLONNES_FACULTATIVES`). |
| `reglages_exercices` | jsonb | oui |  | `profiles_reglages_exercices_ok` : objet, au plus 20 000 octets ; chaque clé un slug `^[a-z0-9_]{1,80}$` ; chaque valeur un objet aux seules clés `cables` (1 ou 2), `halteres` (`paire` ou `un`), `pas` (nombre 0,1 à 50), `appoints` (tableau de 0 à 6 nombres 0,1 à 10) | 15/12/2026 (v2_164, appliquée avec l'accord d'Aurélien) : le matériel dit exercice par exercice `{ slug: { cables, halteres, pas, appoints } }` ; NULL = rien de déclaré, rien ne change. Facultative côté app (`COLONNES_FACULTATIVES`). Retour arrière : DROP CONSTRAINT puis DROP COLUMN (le DROP reste à Aurélien). |
| `objectifs_entretien` | text[] | oui |  |  |  |
| `activites_habituelles` | jsonb | oui |  | activites_habituelles IS NULL OR jsonb_typeof(activites_habituelles) = 'array' AND jsonb_array_length(activites_habituelles) <= 10 |  |
| `notes_exercices` | jsonb | NOT NULL | '{}' |  | v2_131 — par slug : { texte, a } (« ta note pour cet exercice ») ou { masquee: <id de la série dont la note est retirée>, a }. Écrit par la file (poserProfil). |
| `notes_ia_accord_a` | timestamptz | oui |  |  | L9 : accord à « Lire mes notes » (preuve, art. 7.1) ; NULL = pas d'accord ou retiré |
| `notes_ia_question_a` | timestamptz | oui |  |  | L9 : la question de l'accord a été posée (Oui ou Non merci) ; elle ne revient jamais |
| `coach_parler_accord_a` | timestamptz | oui |  |  | « Parler au coach » (11/12/2026) : l'accord (preuve) ; NULL = pas d'accord. **À APPLIQUER** par Claude.ai (migration à nommer) ; colonne FACULTATIVE côté app (`COLONNES_FACULTATIVES`). Lue par la fonction `demander-coach` (mode `comprendre`). |
| `debutant_fin` | date | oui |  |  | Niveau (v2_143) : date de sortie precoce du statut debutant, posee une fois (verrou) ; null = regle du temps seule. |
| `anciennete_choisie_le` | date | oui |  |  | Niveau (v2_143) : date du dernier choix explicite de l anciennete (Annuler, profil, import « J ai commence avant ») ; suspend le calcul automatique 6 mois. |

Clé primaire : `id`.
Clés étrangères : `id` → `auth.users(id)`.

### `exercises` — 870 lignes · RLS active

> Catalogue TrainHub v2, revision 4. Donnee de reference partagee, non specifique a un utilisateur.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `slug` | text | NOT NULL |  |  |  |
| `nom` | text | NOT NULL |  |  |  |
| `famille` | text | NOT NULL |  |  |  |
| `charge` | text | NOT NULL |  | charge = ANY (ARRAY['aucune', 'absolue', 'machine', 'assistance', 'ajoutee', 'elastique']) |  |
| `mesure` | text | NOT NULL |  | mesure = ANY (ARRAY['charge_reps', 'reps', 'temps', 'distance_temps', 'charge_distance', 'charge_temps']) |  |
| `parent` | text | oui |  |  | Slug du mouvement parent. Une variante est une facon de faire le meme mouvement : equipement, assistance, lest, prise. |
| `muscles_primaires` | text[] | NOT NULL | '{}'[] |  |  |
| `muscles_secondaires` | text[] | NOT NULL | '{}'[] |  |  |
| `muscles_source` | text | oui |  |  |  |
| `coef_pdc` | numeric | oui |  |  | Regle du suspendu : 1.0 = suspendu (100 pourcent du poids de corps date), 0.0 = appui au sol (zero), null = sans objet. |
| `coef_pdc_source` | text | oui |  |  |  |
| `compte_tonnage` | bool | NOT NULL | false |  |  |
| `masse_depart_kg` | numeric | NOT NULL | 0 |  |  |
| `masse_depart_reglable` | bool | NOT NULL | false |  |  |
| `repli_reps` | text | oui |  |  |  |
| `repli_mesure` | bool | NOT NULL | false |  |  |
| `actif` | bool | NOT NULL | true |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `proprietaire` | uuid | oui |  |  |  |
| `media_url` | text | oui |  |  |  |
| `equipement` | text | oui |  | equipement IS NULL OR (equipement = ANY (ARRAY['aucun', 'barre', 'haltere', 'poulie', 'machine', 'machine_smith', 'disque', 'kettlebell', 'elastique'])) | Equipement du mouvement. Source dans equipement_source : nom = derive du libelle, manuel = arbitre par le proprietaire du catalogue. |
| `equipement_source` | text | oui |  | equipement_source IS NULL OR (equipement_source = ANY (ARRAY['nom', 'manuel'])) |  |
| `mouvement` | text | oui |  |  | Le mouvement (MOTEUR §13, exercices frères, 02/10/2026) : deux exercices sont frères s'ils ont le même mouvement (même geste, matériel ou angle différent). NULL = sans frère. Plus fin que famille (affichage, repli de calcul §13.3). |
| `muscles_stabilisateurs` | text[] | NOT NULL | '{}'[] |  | Poids ¼ (POIDS-DES-MUSCLES, 10/10/2026) : le muscle tient la position ou change peu de longueur. Principal 1, secondaire ½. |
| `habilete` | bool | NOT NULL | false |  | Une habileté (muscle-up, poirier…) : se travaille pour la technique, jamais pour combler un volume (générateur v2, G4 ; 10/10/2026). |
| `schema_mouvement` | text | oui |  |  |  |
| `nature` | text | NOT NULL | 'force' | nature = ANY (ARRAY['force', 'habilete', 'mobilite', 'cardio']) | v2_096 (lancée le 17/10/2026 sous le nom v2_091) : ce que le coach fait de l'exercice. force = le moteur ; habilete = figure, saut, lancer (= colonne habilete) ; mobilite = mobilité et étirements, le coach note sans prescrire ; cardio = sortie. |
| `description` | text | oui |  | description IS NULL OR char_length(btrim(description)) >= 20 AND char_length(btrim(description)) <= 1500 AND array_length(string_to_array(description, E'\n'), 1) >= 3 AND array_length(string_to_array(description, E'\n'), 1) <= 6 AND POSITION((E'\n\n') IN (description)) = 0 | v2_096, v2_097 (lancées le 17/10/2026 sous les noms v2_091, v2_092) : comment faire l'exercice, étape par étape (3 à 6 lignes, une étape par ligne, au tu, VOIX-DU-COACH) ; l'app numérote les lignes. |
| `description_source` | text | oui |  | description_source IS NULL OR (description_source = ANY (ARRAY['claude', 'manuel'])) | v2_096 (lancée le 17/10/2026 sous le nom v2_091) : claude (rédigée par Claude.ai, à relire) ou manuel. |
| `hors_salle` | bool | NOT NULL | false |  | Ne se fait pas à la salle : la recherche ne le met jamais en avant, sauf déjà fait ou cherché par son nom (décision du 17/10/2026, v2_098). |
| `echelle` | text | oui |  |  | Échelle des variantes (chantier B, v2_099) : le nom de l'échelle ; NULL = hors échelle. |
| `echelle_rang` | int2 | oui |  |  | Rang dans l'échelle, 1 = la plus facile ; un rang peut être partagé (élastique et machine d'aide). |
| `barre_charge_fixe` | bool | NOT NULL | false |  | Vrai : exercice à la barre fait avec une barre fixe (Ma salle arrondit à ses barres) ; faux : une barre qu'on charge (audit 03 #14, v2_099). |
| `champs_series` | text[] | NOT NULL | '{}'[] | champs_series <@ ARRAY['denivele_m', 'etages', 'pente_pct'] | Colonnes de sets en plus de la mesure, au cas par cas (v2_101, 21/10/2026) : denivele_m, etages. Facultatives. |
| `type_elastique` | text | oui |  |  | La liste de Ma salle qui va avec l'exercice (v2_102) : grand (ma_salle.elastiques) ou mini (ma_salle.mini_bandes). NULL hors élastique. |
| `echelle_seuil_s` | int2 | oui |  |  | Chantier C (v2_108) : la tenue de travail, en secondes, qui ouvre la marche suivante de l'échelle ; vide au sommet et pour les échelles en reps. |
| `echelle_voie` | text | oui |  | NULL ou `tirer`, `pousser` ; seulement avec `echelle` | v2_183 (23/12/2026) : la colonne d'une marche dans une échelle à deux colonnes ; vide sur le tronc commun et partout ailleurs. |
| `accent_allonge` | bool | NOT NULL | false |  | 196 : l'exercice charge le muscle en position étirée (Maeo 2021, Pedrosa 2022, Kassiano 2023, Wolf 2023-2025). Préféré à égalité par le générateur et l'échange ; jamais imposé. |

Clé primaire : `slug`.
Clés étrangères : `proprietaire` → `auth.users(id)` · `parent` → `exercises(slug)`.

### `exercise_alias` — 961 lignes · RLS active

> Pont ancien nom -> slug v2. Permet de rebrancher les 891 seances v1 sur le catalogue revision 4 sans toucher aux tables v1.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `alias` | text | NOT NULL |  |  |  |
| `slug` | text | NOT NULL |  |  |  |
| `source` | text | NOT NULL | 'v1' |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `alias`.
Clés étrangères : `slug` → `exercises(slug)`.

### `sessions` — 1420 lignes · RLS active

> v2 — Etage 1 : observé, jamais recalculé. Aucune grandeur dérivée (tonnage, volume, durée) n'est stockée ici. Remplace workout_sessions (v1).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `debut` | timestamptz | NOT NULL |  |  |  |
| `fin` | timestamptz | oui |  |  |  |
| `titre` | text | oui |  |  |  |
| `note` | text | oui |  |  |  |
| `source` | text | NOT NULL | 'app' |  |  |
| `source_ref` | text | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `statut` | text | NOT NULL | 'terminee' | statut = ANY (ARRAY['en_cours', 'terminee']) |  |
| `visibilite` | text | NOT NULL | 'mutuels' | visibilite = ANY (ARRAY['private', 'mutuels', 'public']) |  |
| `routine_id` | uuid | oui |  |  | Routine dont la séance est issue. NULL = séance vide. Ex-program_day_id, jamais alimentée. |
| `fc_moyenne` | int4 | oui |  |  |  |
| `fc_max` | int4 | oui |  |  |  |
| `calories` | int4 | oui |  | calories IS NULL OR calories >= 0 AND calories <= 5000 |  |
| `salle` | text | oui |  | salle IS NULL OR length(salle) >= 1 AND length(salle) <= 60 |  |
| `salle_norme` | text | oui | **GÉNÉRÉE** : `NULLIF(translate(lower(btrim(regexp_replace(translate(salle, '-''’', '   '), '\s+', ' ', 'g'))), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '')` — jamais écrite |  |  |
| `gestes` | jsonb | NOT NULL | '[]' | jsonb_typeof(gestes) = 'array' | v2_118 (188) : gestes de la séance, [{geste, slug, vers?, n?, …}]. Les cinq d'origine expliquent un écart (raccourci\|pause\|machine_prise\|remplacement\|ajout_serie\|retrait) ; la liste a grandi depuis (gestes du coach, chauffes, notes, marche, reprise : `reprise_series`, `reprise_figure`, tenue max…) et ne se recopie pas ici : elle se lit dans `v2/js/seance.js` (`GESTES`, un geste inconnu ne s'écrit pas). Faits seulement, jamais un compteur d'assiduité. |
| `prevu` | jsonb | oui |  | prevu IS NULL OR jsonb_typeof(prevu) = 'array' | v2_180 : ce que la routine prévoyait au démarrage, [{slug, n}] séries de musculation. NULL : séance vide, importée ou d'avant le 23/12/2026. |

Clé primaire : `id`.
Clés étrangères : `user_id` → `auth.users(id)` · `routine_id` → `routines(id)`.

### `sets` — 31244 lignes · RLS active

> Etage 1 : observe, jamais recalcule. Une ligne = une serie validee.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `session_id` | uuid | NOT NULL |  |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `charge_kg` | numeric | oui |  |  | Charge totale saisie, masse de depart incluse. Pour une charge d'assistance, valeur negative. |
| `reps` | int4 | oui |  |  |  |
| `duree_s` | int4 | oui |  | duree_s IS NULL OR duree_s >= 1 AND duree_s <= 86399 |  |
| `distance_m` | numeric | oui |  | distance_m IS NULL OR distance_m > 0 AND distance_m <= 1000000 |  |
| `type_serie` | text | NOT NULL | 'travail' | type_serie = ANY (ARRAY['echauffement', 'travail', 'degressive', 'echec', 'test', 'recul']) |  |
| `validee_a` | timestamptz | oui |  |  | Horodatage de VALIDATION de la série, jamais de son insertion. NULL tant que non validée. Aucun DEFAULT, volontairement : la base doit rendre impossible une chronologie inventée par pré-création de lignes. |
| `rang` | int4 | NOT NULL |  | rang >= 1 |  |
| `groupe_superset` | int4 | oui |  |  | Numero de groupe du superset. Sans lui, impossible de distinguer un repos court d'un enchainement programme. |
| `poids_corps_kg` | numeric | oui |  |  | Poids de corps fige a la saisie. Regle du suspendu : le tonnage ne doit jamais bouger retroactivement. |
| `ressenti` | text | oui |  | ressenti IS NULL OR (ressenti = ANY (ARRAY['reste_3_plus', 'reste_2', 'reste_1', 'reste_0', 'reste_3_5', 'reste_6_9', 'reste_10_plus'])) | Reps restantes estimees en fin de serie, en trois bandes. reste_3_plus = loin de l echec, information faible : au dela de trois reps personne n estime correctement (Steele 2017). reste_1_2 = proche de l echec, bande ou l instrument fonctionne. reste_0 = aucune rep de plus. NULL autorise et attendu : une reponse devinee pollue plus qu un vide, car le vide se detecte et pas la devinette. Ancien format facile/moyen/difficile abandonne le 29/08/2026, zero ligne concernee. Voir REFERENTIEL-BORNES-V1 section 3. |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `source` | text | NOT NULL | 'app' | source = ANY (ARRAY['app', 'hevy', 'import', 'collage']) |  |
| `rpe` | numeric | oui |  | rpe IS NULL OR rpe > 0 AND rpe <= 10 | RPE tel que note par le pratiquant, demi-points compris. Valeur observee, jamais recalculee. Les trois bandes de ressenti s en deduisent au calcul selon la regle 22.7 : moins de 8 = reste_3_plus, 8 a 9.5 = reste_1_2, 10 = reste_0. On stocke le nombre et pas la bande, parce que la bande se retrouve depuis le nombre et l inverse est faux. |
| `note` | text | oui |  |  | Note attachee a l'exercice par l'utilisateur au moment de la seance (colonne exercise_notes de Hevy). Hevy la repete a l'identique sur chaque serie du meme exercice dans la seance ; on conserve cette repetition telle quelle, dedupliquer serait deja interpreter. ATTENTION : cette note porte parfois la seule information qui rend la serie interpretable — exemple réel d'un compte (un rack pull noté sur un squat sumo), détail retiré du dépôt public. Le moteur ne doit jamais comparer deux series sans avoir verifie leurs notes. |
| `modifie_a` | timestamptz | oui |  |  | Date de la derniere modification de la ligne apres sa creation. NULL = jamais retouchee. Distingue une observation validee barre en main d une valeur corrigee apres coup. validee_a ne bouge pas. |
| `elastique` | text | oui |  | elastique IS NULL OR length(elastique) >= 1 AND length(elastique) <= 40 | Identite de l'elastique telle que saisie (ex. "verte", "noir 32mm"). Observe : jamais reecrit. |
| `elastique_norme` | text | oui | **GÉNÉRÉE** : `NULLIF(translate(lower(btrim(regexp_replace(elastique, '\s+', ' ', 'g'))), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '')` — jamais écrite |  | Forme normalisee de elastique. Sert UNIQUEMENT a la comparabilite entre series, jamais a l'affichage. |
| `tempo_descente` | int2 | oui |  |  | Tempo, phase excentrique, en secondes. NULL si aucun tempo saisi. |
| `tempo_pause` | int2 | oui |  |  | Tempo, pause en position basse, en secondes. |
| `tempo_montee` | int2 | oui |  |  | Tempo, phase concentrique, en secondes. Le triplet sert UNIQUEMENT a      l'egalite stricte entre series, jamais a estimer une difficulte. |
| `repos_s` | int4 | oui |  | repos_s IS NULL OR repos_s >= 0 AND repos_s <= 3600 | Repos RÉEL avant cette série, en secondes. Mesuré par le chronomètre à partir de la VALIDATION de la série précédente — le temps d'exécution n'y entre donc pas. Corrigeable à la main. NULL sur les 28 103 séries importées : l'export Hevy ne porte pas le repos. |
| `douleur` | bool | NOT NULL | false |  | MOTEUR §9.20 (05/10/2026) : la série a été faite après « J'ai mal » sur cet exercice ; la séance-exercice devient neutre (déclarée). Aucune localisation, aucune description, aucun diagnostic. |
| `occurrence` | uuid | oui |  |  | MOTEUR §9.13 bis / §9.19 (05/10/2026) : l'identifiant de l'occurrence de l'exercice dans la séance (séances saisies dans l'app) ; NULL pour les séances importées ou anciennes (regroupement par voisinage). |
| `denivele_m` | int4 | oui |  | denivele_m IS NULL OR denivele_m >= 1 AND denivele_m <= 10000 | Dénivelé positif en mètres (v2_101), facultatif ; seulement sur les exercices dont champs_series le porte. |
| `etages` | int4 | oui |  | etages IS NULL OR etages >= 1 AND etages <= 2000 | Étages montés, tels que la machine les affiche (v2_101), facultatif. |
| `hors_calcul` | bool | NOT NULL | false |  | 185 : série gardée au journal mais exclue des records, des crans et du moteur (saisie confirmée « ne compte pas »). |
| `au_max_reserve` | int2 | oui |  | au_max_reserve IS NULL OR au_max_reserve >= 0 AND au_max_reserve <= 3 | 193-6 : NULL = pas une série « Au max » ; 0 = jusqu'à l'échec ; 1 à 3 = en gardant N reps (réserve DEMANDÉE, écrite à la validation depuis la ligne du plan). |
| `pente_pct` | numeric | oui |  | pente_pct IS NULL OR pente_pct >= 0 AND pente_pct <= 40 |  |
| `sans_coach` | bool | NOT NULL | false |  |  |
| `serie_de_mesure` | bool | NOT NULL | false |  |  |

Clé primaire : `id`.
Clés étrangères : `session_id` → `sessions(id)` · `exercise_slug` → `exercises(slug)` · `user_id` → `auth.users(id)`.

### `body_weight_log` — 124 lignes · RLS active

> Etage 1 : observe. Une pesee par jour et par utilisateur. Sert a figer sets.poids_corps_kg a la saisie.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `date` | date | NOT NULL |  |  |  |
| `poids_kg` | numeric | NOT NULL |  | poids_kg > 20 AND poids_kg < 400 |  |
| `source` | text | NOT NULL | 'app' |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `masse_grasse_pct` | numeric | oui |  | masse_grasse_pct IS NULL OR masse_grasse_pct > 3 AND masse_grasse_pct < 70 | Masse grasse en pourcentage, mesuree par impedance sur la meme balance que le poids. BRUIT MESURE : ecart-type 1,055 point d'un jour a l'autre sur 47 paires de jours consecutifs, ce qui donne 1,07 kg de bruit sur la masse maigre deduite. Le coach ne commente jamais cette valeur sur moins d'un trimestre : en dessous il ne lit que du bruit. |

Clé primaire : `id`.
Clés étrangères : `user_id` → `auth.users(id)`.

### `predictions` — 1237 lignes · RLS active

> Etage 3 : affirme, immuable. Permet de mesurer le taux d'erreur module par module au lieu de le deviner a l'ecran. Verrou v2_046 : seules valeur_observee, observee_a et set_observe se renseignent apres coup. Les suppressions restent possibles (suppression de compte).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `module` | text | NOT NULL |  |  |  |
| `module_version` | text | NOT NULL |  |  |  |
| `emise_a` | timestamptz | NOT NULL | now() |  |  |
| `exercise_slug` | text | oui |  |  |  |
| `grandeur` | text | NOT NULL |  |  |  |
| `horizon_jours` | int4 | oui |  |  |  |
| `valeur_predite` | numeric | NOT NULL |  |  |  |
| `borne_basse` | numeric | oui |  |  |  |
| `borne_haute` | numeric | oui |  |  |  |
| `fondement` | jsonb | oui |  |  | Entrees ayant servi au calcul. Permet de rejouer une prediction et de comprendre pourquoi elle etait fausse. |
| `valeur_observee` | numeric | oui |  |  | Seul champ que l'on a le droit de renseigner apres coup. Le reste est fige a l'emission. |
| `observee_a` | timestamptz | oui |  |  |  |
| `set_observe` | uuid | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `session_id` | uuid | oui | **GÉNÉRÉE** : `((fondement ->> 'seance'))::uuid` — jamais écrite |  |  |

Clé primaire : `id`.
Clés étrangères : `user_id` → `auth.users(id)` · `exercise_slug` → `exercises(slug)` · `set_observe` → `sets(id)` · `session_id` → `sessions(id)`.

### `user_exercise_model` — 59 lignes · RLS active

> Etage 2 : deduit, recalculable, append-only. Une ligne = un etat du modele a une date. On n'ecrase jamais.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `calcule_a` | timestamptz | NOT NULL | now() |  |  |
| `algo_version` | text | NOT NULL |  |  |  |
| `n_series` | int4 | NOT NULL |  | n_series >= 0 | Nombre de series ayant nourri le modele. Sert au seuil de detection : en dessous, on ne conclut pas. |
| `fenetre_debut` | date | oui |  |  |  |
| `fenetre_fin` | date | oui |  |  |  |
| `parametres` | jsonb | NOT NULL |  |  |  |
| `bruit_estime` | numeric | oui |  |  | Taille du bruit de la mesure. Referentiel §2.2 : aucune decision sous ce seuil. |
| `confiance` | text | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `id`.
Clés étrangères : `exercise_slug` → `exercises(slug)` · `user_id` → `auth.users(id)`.

### `routines` — 48 lignes · RLS active

> Bibliothèque de structures de séance. Porte la structure, jamais les charges (ECRAN-SAISIE-V1 §1).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `nom` | text | NOT NULL |  | char_length(nom) >= 1 AND char_length(nom) <= 60 |  |
| `note` | text | oui |  |  |  |
| `archivee_a` | timestamptz | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `modifiee_a` | timestamptz | NOT NULL | now() |  |  |
| `rang` | int4 | oui |  | rang IS NULL OR rang >= 0 |  |
| `dossier` | text | oui |  | dossier IS NULL OR dossier = btrim(dossier) AND char_length(dossier) >= 1 AND char_length(dossier) <= 40 | ECRAN-SAISIE §7 duodecies.3 (amendé le 05/10/2026, chantier 52) : une simple étiquette de rangement, sans ordre ni cycle ; NULL = « Sans dossier ». |
| `jours` | int2[] | oui |  | jours IS NULL OR cardinality(jours) >= 1 AND cardinality(jours) <= 7 AND jours <@ ARRAY[1, 2, 3, 4, 5, 6, 7] |  |

Clé primaire : `id`.
Clés étrangères : `user_id` → `auth.users(id)`.

### `routine_exercises` — 328 lignes · RLS active

> Lignes d'une routine. rang = ordre d'affichage. groupe_superset : même mécanisme que sets.groupe_superset.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `routine_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `rang` | int4 | NOT NULL |  | rang >= 0 |  |
| `groupe_superset` | int4 | oui |  | groupe_superset IS NULL OR groupe_superset >= 0 |  |
| `note` | text | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `repos_cible_s` | int4 | oui |  | repos_cible_s IS NULL OR repos_cible_s >= 5 AND repos_cible_s <= 1800 | Repos PRESCRIT pour cet exercice, en secondes. 5 à 1800. NULL = non prescrit. La routine porte la structure, jamais les charges (ECRAN-SAISIE-V1 §1). |
| `zone` | text | oui |  | zone IS NULL OR (zone = ANY (ARRAY['lourd', 'mix', 'hypertrophie', 'volume', 'series_longues'])) | v2_122 (193-3) : zone fixée par la routine pour ce jour (rang « plan » de MOTEUR §9.1). NULL = Automatique : le coach lit la zone dans les séances, comme avant. |
| `chauffes_du_coach` | bool | oui |  |  | Chauffes : true = le coach choisit le nombre de chauffes (programme construit par le coach) ; NULL/false = la routine fixe le nombre. PR #725, MOTEUR §9.15 (20/11/2026). |

Clé primaire : `id`.
Clés étrangères : `routine_id` → `routines(id)` · `exercise_slug` → `exercises(slug)`.

### `routine_sets` — 863 lignes · RLS active

> v2 — une ligne par série PROGRAMMÉE. Miroir de `sets` pour les routines : même forme, donc même rendu. Permet de programmer échauffements et dégressives, ce que routine_exercises.series (un entier) ne pouvait pas. Les charges cibles sont facultatives : le moteur les propose en séance.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `routine_exercise_id` | uuid | NOT NULL |  |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `rang` | int4 | NOT NULL |  | rang >= 1 |  |
| `type_serie` | text | NOT NULL | 'travail' | type_serie = ANY (ARRAY['travail', 'echauffement', 'degressive', 'echec', 'recul']) |  |
| `reps_visees` | int4 | oui |  | reps_visees IS NULL OR reps_visees >= 1 AND reps_visees <= 100 |  |
| `charge_cible_kg` | numeric | oui |  |  | Facultative. Le moteur propose la charge en séance ; celle-ci ne sert que faute de mieux. |
| `duree_cible_s` | int4 | oui |  | duree_cible_s IS NULL OR duree_cible_s >= 1 AND duree_cible_s <= 35999 |  |
| `distance_cible_m` | numeric | oui |  | distance_cible_m IS NULL OR distance_cible_m >= 0 AND distance_cible_m <= 100000 |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `au_max` | bool | NOT NULL | false |  | 193-6 : la dernière série de travail ou de recul de la ligne est « Au max » (reps visées suivies de +). |

Clé primaire : `id`.
Clés étrangères : `user_id` → `profiles(id)` · `routine_exercise_id` → `routine_exercises(id)`.

### `zones_exercice` — 62 lignes · RLS active

> Étage 1 : déclaré par l'utilisateur, append-only. Une ligne = une correction datée de la zone d'un exercice, valable pour toutes ses routines. Zone courante = la dernière ligne par (user_id, exercise_slug) ; zone vide = retour à la déduction. La zone déduite (médiane des 8 dernières séances) ne se stocke jamais. Priorité : plan d'un programme > cette correction > déduction. Toute fusion de catalogue doit aussi réécrire exercise_slug ici.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `zone` | text | oui |  | zone IS NULL OR (zone = ANY (ARRAY['lourd', 'mix', 'hypertrophie', 'volume', 'series_longues'])) | lourd 3-5 \| mix 6-8 \| hypertrophie 8-10 \| volume 10-12 \| series_longues 15-20 (noms validés le 19/09/2026). Vide = revenir à la zone déduite. |
| `corrigee_a` | timestamptz | NOT NULL | now() |  | Heure de la correction côté appareil (saisie hors ligne possible) ; created_at = arrivée en base. |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `origine` | text | NOT NULL | 'personne' | origine = ANY (ARRAY['personne', 'bloc']) | MOTEUR §9.1.1 amendé (05/10/2026) : qui a déclaré la zone — la personne, ou un bloc à son début ; la déclaration la plus récente l'emporte. |
| `bloc_id` | uuid | oui |  |  |  |

Clé primaire : `id`.
Clés étrangères : `bloc_id` → `blocs(id)` · `user_id` → `profiles(id)` · `exercise_slug` → `exercises(slug)`.

### `modes_exercice` — 0 ligne · RLS active

> Mode par exercice (MOTEUR §9.17, 03/10/2026) : réglage explicite (jamais déduit, CADRAGE 15/09), une ligne par changement, la dernière fait foi ; le profil reste l'interrupteur général. Patron de zones_exercice.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `mode` | text | NOT NULL |  | mode = ANY (ARRAY['progresser', 'entretien']) |  |
| `choisi_a` | timestamptz | NOT NULL | now() |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `id`.
Clés étrangères : `exercise_slug` → `exercises(slug)` · `user_id` → `profiles(id)`.

### `blocs` — 5 lignes · RLS active

> MOTEUR §9.22 (05/10/2026, chantier 53) : un bloc d'un programme ; le programme = les blocs d'un même dossier (routines.dossier, une étiquette, inchangée), chaînés par precedent. Zone Lourd ou Mix pour les barres (§19 amendé), 3 à 6 semaines, décharge planifiée la dernière semaine.

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `dossier` | text | NOT NULL |  | dossier = btrim(dossier) AND char_length(dossier) >= 1 AND char_length(dossier) <= 40 |  |
| `zone` | text | NOT NULL |  | zone = ANY (ARRAY['lourd', 'mix', 'hypertrophie']) |  |
| `debut` | date | NOT NULL |  |  |  |
| `semaines` | int4 | NOT NULL |  | semaines >= 3 AND semaines <= 6 |  |
| `decharge` | bool | NOT NULL | true |  |  |
| `exercices` | text[] | NOT NULL |  | cardinality(exercices) >= 1 |  |
| `statut` | text | NOT NULL | 'en_cours' | statut = ANY (ARRAY['en_cours', 'termine', 'arrete']) |  |
| `precedent` | uuid | oui |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `modifie_a` | timestamptz | NOT NULL | now() |  |  |
| `grosse_serie` | bool | NOT NULL | false |  |  |
| `arrete_a` | timestamptz | oui |  |  |  |

Clé primaire : `id`.
Clés étrangères : `precedent` → `blocs(id)` · `user_id` → `profiles(id)`.

### `records` — 3883 lignes · RLS active

> Journal des records (MOTEUR §9.23), écrit à « Terminer » et rempli une fois pour l'historique ; immuable ; disparaît avec sa série (v2_061).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `set_id` | uuid | NOT NULL |  |  |  |
| `session_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `type` | text | NOT NULL |  | type = ANY (ARRAY['charge_a_reps', 'reps_a_charge', 'charge_max', 'cap', 'un_rm_estime', 'volume_seance', 'duree_s', 'distance_m', 'allure', 'marche', 'denivele_m', 'etages']) |  |
| `valeur` | numeric | NOT NULL |  |  |  |
| `reps` | int4 | oui |  |  |  |
| `ancien` | numeric | oui |  |  |  |
| `ancien_le` | timestamptz | oui |  |  |  |
| `sur_douze_mois` | bool | NOT NULL | false |  |  |
| `battu_le` | timestamptz | NOT NULL |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |
| `charge` | numeric | oui |  |  | Charge du record « reps à charge » (type reps_a_charge), 0 au poids du corps ; vide sinon (v2_062). |
| `unite` | text | oui |  | unite = ANY (ARRAY['kg', 'reps', 's_km', 's_100m', 's_500m']) | Unité du record de volume (type volume_seance) : kg, ou reps au poids du corps ; vide sinon (v2_062). |
| `palier_m` | int4 | oui |  |  | v2_109 : pour un record d'allure, la distance minimum (m) de la catégorie (« sur 5 km ou plus » = 5000). |

Clé primaire : `id`.
Clés étrangères : `user_id` → `profiles(id)` · `exercise_slug` → `exercises(slug)` · `set_id` → `sets(id)` · `session_id` → `sessions(id)`.

### `alias_exercice` — 0 ligne · RLS active

> v2_076 (69) : un nom d'exercice importé (Hevy) rattaché par la personne à un exercice du catalogue ; relu au prochain import. Supprimé avec le profil (cascade).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `user_id` | uuid | NOT NULL | auth.uid() |  |  |
| `alias` | text | NOT NULL |  | btrim(alias) <> '' AND length(alias) <= 120 |  |
| `alias_norme` | text | oui | **GÉNÉRÉE** : `translate(lower(btrim(alias)), 'àâäéèêëîïôöùûüçœ', 'aaaeeeeiioouuuco')` — jamais écrite |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `created_at` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `id`.
Clés étrangères : `exercise_slug` → `exercises(slug)` · `user_id` → `profiles(id)`.

### `abonnements` — 14 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `suiveur` | uuid | NOT NULL |  |  |  |
| `suivi` | uuid | NOT NULL |  |  |  |
| `statut` | text | NOT NULL | 'demande' | statut = ANY (ARRAY['demande', 'accepte']) |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |
| `accepte_le` | timestamptz | oui |  |  |  |

Clé primaire : `suiveur`, `suivi`.
Clés étrangères : `suiveur` → `auth.users(id)` · `suivi` → `auth.users(id)`.

### `blocages` — 0 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `bloqueur` | uuid | NOT NULL |  |  |  |
| `bloque` | uuid | NOT NULL |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `bloqueur`, `bloque`.
Clés étrangères : `bloque` → `auth.users(id)` · `bloqueur` → `auth.users(id)`.

### `reactions_seance` — 0 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `session_id` | uuid | NOT NULL |  |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `session_id`, `user_id`.
Clés étrangères : `session_id` → `sessions(id)` · `user_id` → `auth.users(id)`.

### `scores_force` — 47 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `score` | numeric | NOT NULL |  | score > 0 AND score < 2000 | Score DOTS calculé sur l'appareil sur un poids flouté (pesée + décalage secret, arrondie à la dizaine : social.js poidsFloute). |
| `charge_kg` | numeric | oui |  | charge_kg IS NULL | Vide depuis v2_091 (audit du 16/10/2026) : score + charge redonnaient le poids de corps. Gardée pour la signature de social_scores_force. |
| `maj_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `user_id`, `exercise_slug`.
Clés étrangères : `user_id` → `auth.users(id)` · `exercise_slug` → `exercises(slug)`.

### `guildes` — 1 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `nom` | text | NOT NULL |  | nom = btrim(nom) AND char_length(nom) >= 3 AND char_length(nom) <= 24 |  |
| `nom_cle` | text | oui | **GÉNÉRÉE** : `translate(lower(btrim(nom)), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy')` — jamais écrite |  |  |
| `blason` | text | NOT NULL | 'bouclier' | blason = 'bouclier' |  |
| `couleur` | text | NOT NULL |  | couleur = ANY (ARRAY['#b39ad1', '#8fb08a', '#6fa3d8', '#d9b45a', '#d98f6f', '#7fc4c0', '#c98fb4', '#a3a9b3']) |  |
| `admin` | uuid | oui |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `id`.
Clés étrangères : `admin` → `auth.users(id)`.

### `guilde_membres` — 3 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `guilde_id` | uuid | NOT NULL |  |  |  |
| `rang` | text | NOT NULL | 'Novice' | rang = ANY (ARRAY['Squatteur', 'Bencheur', 'Terreur', 'Pousseur', 'Tireur', 'Chargeur', 'Gymbro', 'Motiveur', 'Novice']) |  |
| `entre_le` | timestamptz | NOT NULL | clock_timestamp() |  |  |

Clé primaire : `user_id`.
Clés étrangères : `user_id` → `auth.users(id)` · `guilde_id` → `guildes(id)`.

### `guilde_invitations` — 0 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `guilde_id` | uuid | NOT NULL |  |  |  |
| `invite` | uuid | NOT NULL |  |  |  |
| `invitant` | uuid | NOT NULL |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `guilde_id`, `invite`.
Clés étrangères : `invitant` → `auth.users(id)` · `invite` → `auth.users(id)` · `guilde_id` → `guildes(id)`.

### `guilde_defis` — 1 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `guilde_id` | uuid | NOT NULL |  |  |  |
| `semaine` | date | NOT NULL |  | EXTRACT(isodow FROM semaine) = 1 |  |
| `type` | text | NOT NULL |  | type = ANY (ARRAY['series', 'seances', 'records', 'variete']) |  |
| `n` | int4 | oui |  |  |  |
| `choisi_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `guilde_id`, `semaine`.
Clés étrangères : `guilde_id` → `guildes(id)`.

### `guilde_scores` — 3 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `semaine` | date | NOT NULL |  | EXTRACT(isodow FROM semaine) = 1 |  |
| `seances` | int4 | NOT NULL |  | seances >= 0 AND seances <= 100 |  |
| `prevues` | int4 | NOT NULL |  | prevues >= 0 AND prevues <= 14 |  |
| `records_semaine` | int4 | NOT NULL |  | records_semaine >= 0 AND records_semaine <= 1000 |  |
| `mois` | date | NOT NULL |  | EXTRACT(day FROM mois) = 1 |  |
| `exercices` | int4 | NOT NULL |  | exercices >= 0 AND exercices <= 500 |  |
| `exercices_record` | int4 | NOT NULL |  | exercices_record >= 0 AND exercices_record <= 500 |  |
| `maj_le` | timestamptz | NOT NULL | now() |  |  |
| `series_semaine` | int4 | NOT NULL | 0 | series_semaine >= 0 AND series_semaine <= 2000 |  |
| `series_moyenne` | numeric | NOT NULL | 0 | series_moyenne >= 0 AND series_moyenne <= 2000 |  |

Clé primaire : `user_id`.
Clés étrangères : `user_id` → `auth.users(id)`.

### `groupes` — 1 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `createur` | uuid | oui |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |
| `fini_le` | timestamptz | oui |  |  |  |

Clé primaire : `id`.
Clés étrangères : `createur` → `auth.users(id)`.

### `groupe_membres` — 2 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `groupe_id` | uuid | NOT NULL |  |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `session_id` | uuid | NOT NULL |  |  |  |
| `exercices` | text[] | NOT NULL | '{}'[] | cardinality(exercices) <= 60 |  |
| `xp` | int4 | oui |  | xp >= 0 AND xp <= 100000 |  |
| `entre_le` | timestamptz | NOT NULL | clock_timestamp() |  |  |
| `ferme` | bool | NOT NULL | false |  |  |

Clé primaire : `groupe_id`, `user_id`.
Clés étrangères : `user_id` → `auth.users(id)` · `groupe_id` → `groupes(id)`.

### `groupe_invitations` — 0 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `groupe_id` | uuid | NOT NULL |  |  |  |
| `invite` | uuid | NOT NULL |  |  |  |
| `invitant` | uuid | NOT NULL |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `groupe_id`, `invite`.
Clés étrangères : `groupe_id` → `groupes(id)` · `invitant` → `auth.users(id)` · `invite` → `auth.users(id)`.

### `groupe_messages` — 0 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `groupe_id` | uuid | NOT NULL |  |  |  |
| `user_id` | uuid | NOT NULL |  |  |  |
| `texte` | text | NOT NULL |  | texte = btrim(texte) AND char_length(texte) >= 1 AND char_length(texte) <= 140 |  |
| `cree_le` | timestamptz | NOT NULL | clock_timestamp() |  |  |

Clé primaire : `id`.
Clés étrangères : `groupe_id` → `groupes(id)` · `user_id` → `auth.users(id)`.

### `groupe_recaps` — 34 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `groupe_id` | uuid | NOT NULL |  |  |  |
| `session_id` | uuid | NOT NULL |  |  |  |
| `le` | timestamptz | NOT NULL |  |  |  |
| `recap` | jsonb | NOT NULL |  |  |  |
| `fige_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `user_id`, `groupe_id`.
Clés étrangères : `user_id` → `auth.users(id)`.

### `semaine_choix` — 4 lignes · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `semaine` | date | NOT NULL |  | EXTRACT(isodow FROM semaine) = 1 |  |
| `routine_id` | uuid | NOT NULL |  |  |  |
| `choix` | text | NOT NULL |  | choix = ANY (ARRAY['decaler', 'repartir', 'garder', 'ajouter', 'non', 'annule']) |  |
| `detail` | jsonb | oui |  |  |  |
| `cree_le` | timestamptz | NOT NULL | now() |  |  |

Clé primaire : `user_id`, `semaine`, `routine_id`.
Clés étrangères : `user_id` → `auth.users(id)` · `routine_id` → `routines(id)`.

### `objectifs` — 5 lignes · RLS active

> L'objectif posé par la personne sur un exercice (charge × reps), un par exercice, à l'essai (MOTEUR §9.25). Le pari de date vit dans predictions (module objectif, grandeur jours).

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `exercise_slug` | text | NOT NULL |  |  |  |
| `charge_kg` | numeric | NOT NULL |  | charge_kg > 0 AND charge_kg <= 1000 |  |
| `reps` | int4 | NOT NULL |  | reps >= 1 AND reps <= 100 |  |
| `pose_le` | timestamptz | NOT NULL |  |  |  |
| `depart_kg` | numeric | oui |  | depart_kg IS NULL OR depart_kg >= 0 |  |
| `projection` | text | NOT NULL |  | projection = ANY (ARRAY['date', 'pas_encore', 'plus_d_un_an', 'carnet']) |  |
| `echeance` | date | oui |  |  |  |
| `pari_id` | uuid | oui |  |  |  |

Clé primaire : `user_id`, `exercise_slug`.
Clés étrangères : `user_id` → `auth.users(id)` · `exercise_slug` → `exercises(slug)` · `pari_id` → `predictions(id)`.

### `assistant_questions` — 1 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `id` | uuid | NOT NULL | gen_random_uuid() |  |  |
| `cree_a` | timestamptz | NOT NULL | now() |  |  |
| `exercise_slug` | text | oui |  |  |  |
| `etat` | text | oui |  |  |  |
| `question` | text | NOT NULL |  | length(question) >= 1 AND length(question) <= 500 |  |
| `reponse` | text | oui |  | reponse IS NULL OR length(reponse) <= 2000 |  |
| `contexte` | jsonb | NOT NULL |  |  |  |
| `bloquee` | bool | NOT NULL | false |  |  |
| `raison` | text | oui |  | raison IS NULL OR (raison = ANY (ARRAY['nombre_absent', 'sante', 'erreur_modele', 'vide'])) |  |
| `modele` | text | oui |  |  |  |

Clé primaire : `id`.

### `assistant_quota` — 1 ligne · RLS active

| Colonne | Type | NULL | Défaut | Contrainte (CHECK) | Commentaire en base |
|---|---|---|---|---|---|
| `user_id` | uuid | NOT NULL |  |  |  |
| `jour` | date | NOT NULL |  |  |  |
| `n` | int2 | NOT NULL | 0 | n >= 0 AND n <= 100 |  |

Clé primaire : `user_id`, `jour`.
Clés étrangères : `user_id` → `auth.users(id)`.

---

## Pièges à connaître avant d'écrire du code

**`validee_a` n'a plus de valeur par défaut** (`v2_039`). C'est délibéré.

> `rang` = **ordre d'affichage**. `validee_a` = **chronologie réelle**.
> `validee_a` s'écrit **à la validation de la série, jamais à son insertion**.

Le `DEFAULT now()` a été retiré parce qu'il rendait la règle impossible à tenir : si l'app
pré-crée les lignes vides d'une routine au démarrage d'une séance, chaque ligne aurait reçu
l'horodatage de la création. La chronologie serait fausse dès le premier jour, les tests
passeraient, et le moteur travaillerait sur une histoire inventée.

**`validee_a` est NULL sur les 28 688 séries importées.** Ne construis rien qui le suppose
renseigné.

**Deux colonnes sont générées** et ne doivent jamais être écrites :
`sessions.salle_norme` et `sets.elastique_norme` — repliage minuscules, accents, espaces,
traits d'union et apostrophes.

**`sets.groupe_superset`** porte le regroupement en blocs : **9 484 séries** y sont
rattachées, tous les blocs valides.

> ✅ **Corrigé par `v2_041`** (12/09/2026). 13 blocs ne contenaient qu'un seul exercice — un
> groupe de superset décrit une alternance, avec un seul exercice il ne décrit rien. 49 séries
> sur 12 séances et 3 comptes sont repassées en bloc simple. **Plus aucun orphelin.**

**`sets_validee_si_saisie` interdit d'insérer une série non validée** quand `source = 'app'`.
Pré-créer les lignes vides d'une routine au démarrage d'une séance est donc **mécaniquement
impossible** — la base garantit ce qu'une convention ne pouvait que demander.

**`sessions.statut` vaut `'terminee'` PAR DÉFAUT**, et accepte `'en_cours'`. Une séance créée
au démarrage sans statut explicite serait donc immédiatement réputée terminée, et polluerait
l'historique et le moteur. **Écrire `en_cours` explicitement.**

**`sets.ressenti`** accepte `reste_3_plus`, `reste_2`, `reste_1`, `reste_0`, et depuis v2_168 (23/12/2026) `reste_3_5`, `reste_6_9`, `reste_10_plus` — du RIR, plus
simple à donner qu'un RPE chiffré. **Aucun écran ne l'utilise encore**, alors que `sets.rpe`
n'est renseigné que sur **288 séries** (1 %). `ressenti` : **6 séries**, toutes saisies
dans l'app.

**Les identifiants sont des `uuid` avec `gen_random_uuid()` en défaut.** L'app peut donc les
**fabriquer côté client**, ce qui rend la synchronisation **idempotente** : la même ligne
envoyée deux fois écrase la même ligne. C'est ce qui rend l'écriture hors ligne faisable sans
résolution de conflit.

**Les étiquettes A1/B1/C1 ne sont jamais stockées** — elles se recalculent à l'affichage.
Même chose pour la dégressive, le rest-pause, le numéro de tour et la période
d'entraînement. Doctrine : une étiquette qui se déduit ne se stocke jamais.

---

## RLS

**Toutes les tables l'ont actif.** Motif unique depuis `v2_064` : rôle `authenticated`, `auth.uid()` enveloppé dans
un `SELECT` (évite la réévaluation par ligne). Détail : « Règles d'accès (état au 07/10) » plus haut.

> ✅ **Point de l'advisor du 19/09 réglé côté `public`** par `v2_064` (les 5 règles v2 et les 9 règles v1 signalées).
> Restent signalées dans le schéma `archive` (tables v1, 52 règles) : hors API de l'app, sans objet pour la v2.

`routine_exercises` n'a pas de `user_id` : sa propriété est héritée de `routines` via un
`EXISTS`, avec le même `WITH CHECK` — c'est lui qui empêche de rattacher une ligne à la
routine d'autrui. `routine_sets`, elle, **porte son `user_id`** : le client doit donc le
renseigner à l'écriture (il n'a pas de défaut).

> **Le cloisonnement est le travail du RLS, pas du client.** Ne filtre pas sur `user_id`
> côté application : ça masquerait un RLS défaillant au lieu de le révéler.


---

## Règle de travail

**Claude.ai fait tout le Supabase** : lectures via MCP ; **toute écriture** (données, migrations, RLS) par un script
`DO $do$ … $do$` à deux passages (`essai := true` puis `false`) qu'Aurélien lance dans l'éditeur SQL — les écritures
par l'outil de Claude.ai sont annulées d'office depuis le 06/10. Une migration s'inscrit elle-même dans
`supabase_migrations.schema_migrations`. **Lecture du schéma autorisée** pour Claude Code, afin de ne jamais coder sur
des noms non vérifiés. **Écriture, migration et RLS : jamais.** Aucun test du dépôt ne parle à la vraie base (garde
réseau des bancs, #380).

**Numérotation** : voir « Numérotation des migrations » en tête. Au 07/12/2026, la dernière appliquée est `v2_blocs_arrete_a` ; **la prochaine est `v2_152`** (puis un nom). Avant de la prendre : lire `claude/ETAT-DU-PROJET.md` et la liste des PR ouvertes (`list_migrations` ne voit pas les migrations lancées dans l’éditeur depuis v2_078).

---

# Historique des relevés (avant le 07/12/2026)

> Les blocs ci-dessous gardent leur date et ne sont plus mis à jour. Pour les colonnes, **« Les tables au 07/12/2026 »
> fait foi** : une mention « À APPLIQUER », « facultative » ou « non appliquée » ci-dessous est dépassée quand la
> colonne figure dans le relevé. Ils restent la meilleure source écrite pour ce que `list_tables` ne montre pas
> (index, RLS, déclencheurs, fonctions, cascades).

## L'en-tête du relevé du 24/10/2026

Dernière migration appliquée alors : **`v2_125`** (la calisthénie, 195) ; avant elle **`v2_124`** (`zones_raides`) puis **`v2_123`** (la dernière série « Au max », 193-6 ; `v2_122` : l'ondulation, 193-3) ; avant elles **`v2_120`** (la série de recul, 193-1) ; avant elle **`v2_119`** (`profiles.ma_salle`). `v2_106` n'a jamais été lancée (décision du 22/10 : le volume reste un record) : le numéro reste vide.

**Volumétrie (24/10, 2 h 30)** : 1 288 séances · 29 673 séries · 860 exercices (848 actifs) · 961 alias
(`exercise_alias`) · 361 prédictions · 3 647 records · 9 profils · 36 règles d'accès.

## Le 05/11/2026 — `v2_132`, `v2_135`, `v2_136` (appliquées par Claude.ai)

| Migration | Ce qu'elle fait |
|---|---|
| `v2_132` (05/11) | Un exercice ajouté au catalogue : **`rowing_convergent_un_bras_machine`** (« Rowing Convergent Un Bras (Machine) »), parent `tirage_machine_convergente`. |
| `v2_135` (05/11) | Clé étrangère **`objectifs_pari_id_fkey`** : `objectifs.pari_id` → `predictions.id`, `ON DELETE SET NULL`, et l'index **`objectifs_pari_id_idx`**. |
| `v2_136` (05/11) | `EXECUTE` retiré à `PUBLIC`, `anon` et `authenticated` sur `social_bloque`, `social_suit`, `social_mutuel`, `guilde_de`, `guilde_commune` et `guilde_semaine_lancee` : des fonctions internes, appelées seulement par d'autres fonctions `SECURITY DEFINER` ; aucune règle RLS ni vue ne les cite (vérifié). |

**Le parc de fonctions** : 79 fonctions `SECURITY DEFINER`, `search_path` fixé pour toutes ; seule `pseudo_libre` est ouverte à `anon` (voulu).
Pas encore appliquées, donc pas décrites ici : le retrait de `sets.unilateral` (`v2_133`) et les échelles (`v2_134`).

## Le 31/10/2026 — `v2_125` (la calisthénie, 195)

**`v2_125_calisthenie`** (appliquée par Claude.ai avant la PR) : `profiles_objectif_ok` accepte une cinquième valeur, **`calisthenie`** ; **`profiles.depart_calisthenie jsonb NULL`** (`{tractions, pompes, dips, pistol, le}` ; NULL = « je ne sais pas » ; écrite par la file du profil) ; deux exercices ajoutés, **`pompes_pike`** et **`pompes_pike_surelevees`** (`push_v`, `pousser_vertical`, `nature = force`, `mouvement` NULL : pas de « frère » du développé militaire) ; quatre échelles posées (15 marches, la clé est le slug du rang 1, nom affiché de la carte) : `squat_poids_du_corps` (squat PDC, squat bulgare PDC, pistol, pistol lesté), `pont_fessier` (pont, une jambe, soulevé une jambe, nordique assisté élastique, nordique), `rowing_inverse` (rowing inversé, pieds surélevés), `pompes_pike` (pike, pike surélevées, équilibre mur, équilibre libre). **Aucun changement de `nature`** : pistol, pistol lesté et les deux pompes en équilibre restent des habiletés ; le code les propose seulement en objectif `calisthenie` (`Modele.marcheSuivante`, option `objectif`).

## Le 31/10/2026 — `v2_123` (la dernière série « Au max », 193-6)

**`v2_123`** (appliquée par Claude.ai avant la PR) : **`routine_sets.au_max boolean NOT NULL DEFAULT false`** (la ligne de routine est marquée « Au max » ; au plus une par exercice, la dernière série de travail ou de recul) et **`sets.au_max_reserve smallint NULL`** avec la contrainte `sets_au_max_reserve_ok` (`au_max_reserve IS NULL OR au_max_reserve BETWEEN 0 AND 3`). `au_max_reserve` est la réserve **DEMANDÉE** à cette série : 0 = jusqu'à l'échec, 1 à 3 = « en gardant N reps » ; NULL = pas une série « Au max ». C'est une intention écrite à la validation depuis la ligne du plan (comme `repos_s`), jamais une mesure ; la réserve **faite** reste `rpe`/`reserve_reps`. Aucun nouveau type de série : « Au max » est un drapeau, la série reste `travail` ou `recul` (jamais un `echec` écrit automatiquement). Lues par `COLONNES_SET` (`seance.js`) et `COLONNES_ROUTINE_SET` (`donnees.js`). RLS inchangé. Le refus ou l'accord d'une proposition vit dans `profiles.cartes_semaine.au_max` (jsonb existant, pas de SQL). **Plus lues depuis le 20/11/2026** (« Au max » disparaît, MOTEUR §9.30, I251) : `routine_sets.au_max` n'est plus ni lue ni écrite ; `sets.au_max_reserve` ne sert plus qu'à la série de la semaine de test en mode « série » (jusqu'à la PR 3), NULL pour toute autre ; `cartes_semaine.au_max` n'est plus lue ni écrite. Les colonnes restent tant qu'une version installée d'avant les écrit ou les sélectionne ; Claude.ai : UPDATE `routine_sets.au_max = false`, puis suppression.

## Le 31/10/2026 — `v2_122` (l'ondulation, 193-3)

**`v2_122_routine_exercises_zone`** (appliquée par Claude.ai avant la PR) : `routine_exercises.zone text NULL` et la contrainte
`routine_exercises_zone_ok` (`zone IS NULL OR zone IN ('lourd','mix','hypertrophie','volume','series_longues')`). NULL =
« Automatique » : le coach lit la zone dans les séances, comme avant. Un choix **explicite** (l'éditeur de routine, plus tard le
générateur), jamais déduit de `routine_sets.reps_visees`. RLS inchangé (la propriété s'hérite de `routines`). Lue par
`COLONNES_ROUTINE_EXO` (`donnees.js`), écrite par `routines.js` (`CHAMPS_EXERCICE`, `normaliserExercice`) et la file (op `plan`).

## Depuis le 22/10 — migrations `v2_101` à `v2_109` (régénéré depuis la base par Claude.ai le 24/10/2026)

> v2_101 à v2_105 et v2_107 lancées par Aurélien dans l'éditeur SQL le 23/10 au matin ; v2_108 et v2_109 lancées par
> Claude.ai le 23/10 à 16 h 30 (essai `__ESSAI__ = true` puis réel). Toutes essayées d'abord sur une réplique locale
> (Postgres 16) et vérifiées en lecture. Absentes de `list_migrations`.

| Migration | Ce qu'elle fait |
|---|---|
| `v2_101` (mesures) | **`exercises.champs_series`** (text[] NOT NULL, défaut `{}` ; `exercises_champs_series_ok` : ⊂ `{denivele_m, etages}`) — les colonnes de `sets` en plus de la mesure : `{denivele_m}` sur Randonnée, Trail, Ski de randonnée, VTT, Cyclisme ; `{etages}` sur Escaliers ; **`sets.denivele_m`** (integer, 1 à 10 000, facultatif, jamais 0) et **`sets.etages`** (integer, 1 à 2 000) ; Vélo d'appartement, Spinning, Rameur passent en `distance_temps` ; **`profiles.completer_refus`** (text[], « slug:colonne », les « Je ne sais plus » de « Ce qui manque à tes séances ») ; `social_detail_seance` et `groupe_direct` rendent aussi `denivele_m`, `etages`, `elastique` (DROP + CREATE, droits : `authenticated`, `service_role`) |
| `v2_102` (élastiques) | `exercises.charge` accepte **`'elastique'`** (l'élastique fait résistance ; `exercises_charge_elastique_ok` : `equipement = 'elastique'` et `mesure = 'reps'`) ; **`exercises.type_elastique`** (`grand` \| `mini`, `exercises_type_elastique_ok` : obligatoire sur un exercice à l'élastique qui aide ou résiste, `mini` seulement en résistance) ; Leg Curl Nordique Assisté (Élastique) devient une aide ; `ma_salle.mini_bandes` (`[{nom}]`, 10 au plus, sans kg). `sets.elastique` et `sets.elastique_norme` existaient déjà (v2_034) |
| `v2_103` (index) | **`sets_exercise_slug_idx`** sur `sets(exercise_slug)` (les lectures par exercice qui ne partent pas de `user_id`). Notés, non faits : FK `objectifs.pari_id` (l'ordre d'envoi de la file d'abord), FK `groupe_recaps.groupe_id` (abandonnée : la cascade effacerait des récaps figés, D7) |
| `v2_104` (mois sociaux) | Quatre fonctions sociales bornent leurs périodes en heure de Paris (une séance à 0 h 30 le 1ᵉʳ tombait dans le mois d'avant) |
| `v2_105` (bio sociale) | `social_profil` rend une colonne de plus, **`bio`** (en dernier, espaces de bord retirés) — la bio a un lecteur (137) |
| ~~`v2_106`~~ | **jamais lancée** (récap sans volume : abandonné le 22/10) |
| `v2_107` (blocage groupe) | `groupe_etat` ne rend plus un membre lié par un blocage (`social_bloque`) ; `groupe_invitations_recues` cache une invitation vers un groupe où un membre a un blocage avec moi (`groupe_bloque_avec`) ; le déclencheur `groupe_apres_blocage` retire aussi les invitations d'un tiers (142) |
| `v2_108` (figures) | **`exercises.echelle_seuil_s`** (smallint, 1 à 600 ; `exercises_echelle_seuil_ok` : seulement sur un exercice d'échelle) — la tenue qui ouvre la marche suivante ; vide au sommet et pour les échelles en reps ; nouvel exercice **`back_lever_groupe_avance`** ; six échelles de figures : `front_lever` (5 marches), `back_lever` (4), `planche_street` (5), `l_sit` (4), `poirier` (2), `drapeau` (2) — 61 exercices en échelle, 19 seuils (149) |
| `v2_109` (records hors des barres) | `records.type` accepte **`allure`**, **`marche`**, **`denivele_m`**, **`etages`** ; `records.unite` accepte **`s_km`**, **`s_100m`**, **`s_500m`** ; colonne **`records.palier_m`** (integer ; `records_allure_ok` : obligatoire et > 0 pour `allure`, vide sinon ; `allure` : `valeur` > 0 en secondes par unité, **plus bas = mieux**) ; `guilde_semaine` (colonne `medailles`) compte aussi `volume_seance` et les quatre nouveaux types (153) |
| `v2_110` (bornes durée et distance) | `sets_duree_borne` : `duree_s` NULL ou 1 à 86 399 ; `sets_distance_borne` : `distance_m` NULL ou > 0 et ≤ 1 000 000. Un filet plus large que l'app (9:59:59, 300 km depuis le 05/11/2026), l'import Hevy ne bornant pas. Lancée par Claude.ai le 24/10/2026 (essai puis vrai) |
| `v2_111` (barre chargée, 159) | `profiles.ma_salle` accepte deux clés booléennes, **`barre_ez_chargee`** et **`barre_droite_chargee`** (absentes = non) ; contraintes `profiles_ma_salle_ok` (liste des clés) et `profiles_ma_salle_chargees_ok` (type) |
| `v2_112` (assistant IA, 160) | **`assistant_questions`** (id, cree_a, exercise_slug, etat, question ≤ 500, reponse ≤ 2000, contexte jsonb, bloquee, `raison` ∈ nombre_absent · sante · erreur_modele · vide, modele — **aucun `user_id`** : les questions se gardent 30 jours sans lien avec le compte) ; **`assistant_quota`** (user_id, jour, n) ; **`profiles.assistant_accord_a`** (timestamptz, écrite par l'app, facultative en lecture/écriture) ; RPC **`assistant_prendre_question(p_user, p_max) → int`** (le reste, −1 au quota ; jour en heure de Paris ; `service_role` seulement). RLS active sur les deux tables, **aucune règle** : seule la fonction y accède. **Écart : la fonction SQL ne purge pas** — la purge (questions de plus de 30 jours, quota de plus de 2 jours) est faite par la fonction Edge `demander-coach` (24/10/2026, décision d'Aurélien) |
| `v2_137` (notes lues par l'IA, 250 — **À APPLIQUER** par Claude.ai, non appliquée à la date de la PR) | **`profiles.notes_ia_accord_a`** (timestamptz NULL, l'accord à « Lire mes notes » ; NULL = pas d'accord ou retiré) · **`profiles.notes_ia_question_a`** (timestamptz NULL, la question de l'accord a été posée ; elle ne revient jamais). L'app les traite en colonnes facultatives (lecture et écriture). Fonction Edge `lire-notes` : n'écrit rien ; quota partagé avec `assistant_prendre_question` |
| *(à nommer par Claude.ai)* (« Parler au coach », 11/12/2026, ECRAN-SAISIE §3.10 quinquies — **À APPLIQUER** par Claude.ai, non appliquée à la date de la PR) | **`profiles.coach_parler_accord_a`** (timestamptz NULL ; l'accord à « Parler au coach » ; NULL = pas d'accord). Aucune autre table : le mode `comprendre` ne garde rien. |
| *(à nommer par Claude.ai)* (l'arrêt d'un bloc, 21/11/2026, MOTEUR §9.22, I267 — **À APPLIQUER** par Claude.ai, non appliquée à la date de la PR) | **`blocs.arrete_a`** (timestamptz NULL ; l'instant de l'arrêt d'un bloc `arrete`, écrit par `terminerBloc`). Déclencheur **`blocs_date_arret`** (`BEFORE INSERT OR UPDATE`, fonction `public.blocs_date_arret()`, `search_path = ''`) : un bloc qui passe à `arrete` sans date prend `OLD.arrete_a`, sinon `NEW.modifie_a` (les versions d'avant) ; `EXECUTE` retiré à PUBLIC, anon et authenticated (comme `v2_100`). Reprise : `arrete_a = modifie_a` des blocs déjà arrêtés, sauf si un renommage l'a poussée après la ligne d'arrêt du bloc (alors la ligne d'arrêt). RLS inchangé. L'app la traite en colonne FACULTATIVE (`donnees.js`, `COLONNES_BLOC_FACULTATIVES`) ; sans elle, `Moteur.arretDuBloc` relit `modifie_a` |
| *(à nommer par Claude.ai)* (la série de mesure, 21/11/2026, MOTEUR §9.32, I253 — **À APPLIQUER** par Claude.ai AVANT la vérification sur la prévisualisation, non appliquée à la date de la PR) | **`sets.serie_de_mesure`** (boolean NOT NULL DEFAULT false ; `true` = la série de mesure de la semaine de mesure en mode « série », posée par « Ajouter ces lignes » seulement ; ni index unique ni contrainte : deux appareils hors ligne peuvent en poser deux, l'app lit la première). Reprise : `true` pour les séries `travail`, qui comptent, portant `au_max_reserve` et observées par un pari `predictions.module = 'test'` (`set_observe`). Déclencheur `sets_efface_observation_type` : **À APPLIQUER** `BEFORE UPDATE OF type_serie, serie_de_mesure` (une série qui perd sa marque perd l'observation de ses paris ; ne dire « étendu » qu'une fois passé). Reprise idempotente, à rejouer une semaine après le déploiement. RLS inchangé. L'app la traite en colonne FACULTATIVE (`donnees.js`, `COLONNES_SERIE_FACULTATIVES`). `au_max_reserve` n'est plus ni lue ni écrite par l'app (la colonne reste, C6) |
| *(à nommer par Claude.ai)* (« une seule montée », 20/11/2026 — **À APPLIQUER** par Claude.ai, non appliquée à la date de la PR) | **`routine_exercises.chauffes_du_coach`** (boolean NULL, sans défaut ou `DEFAULT NULL` ; `true` = le coach choisit les chauffes de cet exercice, un programme qu'il a construit ; NULL ou `false` = le nombre de lignes d'échauffement de la routine fait foi, 0 compris). Aucune contrainte, aucun index, RLS inchangé (hérité de `routines`). L'app la traite en colonne FACULTATIVE (`donnees.js`, `COLONNES_ROUTINE_EXO_FACULTATIVES` : lecture et écriture rejouées sans elle si la base dit qu'elle n'existe pas). Aucune ligne existante à remplir : les programmes déjà écrits restent « carte de chauffes » |
| `v2_114` (groupe seul, 177, 28/10/2026) | **`groupe_liberer`** : quelqu'un qui est SEUL dans son groupe peut en partir (créer ou rejoindre un autre) même séance en cours ; son groupe vide se fige et disparaît. Avec un autre membre actif, `groupe_deja_dans_un` reste. Appliquée par Claude.ai ; aucune table ni colonne ajoutée |
| `v2_116` (saisie vérifiée, 185, 29/10/2026) | **`sets.hors_calcul`** boolean NOT NULL DEFAULT false : « série gardée au journal, mais exclue des records, des crans et du moteur ». Posée par la réponse « Non, ne compte pas » à la question de vraisemblance (ECRAN-SAISIE, « La question de vraisemblance ») ; lue ET écrite par l'app (`COLONNES_SET`, `lignes()`, toujours envoyée, `false` compris). Appliquée par Claude.ai avant la PR 185 |
| `v2_117` (cran et dépassement, 186, 29/10/2026) | **`sets_type_serie_ok`** accepte un cinquième type, **`test`** (`travail` · `echauffement` · `degressive` · `echec` · `test`) : la « Série de test » du menu ⋯ de la série. Aucune colonne nouvelle ; `routine_sets.type_serie` ne change pas. |
| `v2_118` (ta semaine et tes équilibres, 188-1, 29/10/2026) | **`sessions.gestes`** jsonb NOT NULL DEFAULT `'[]'` (CHECK tableau) : `[{geste, slug, vers?, n?, retires?}]`, `geste` ∈ `raccourci` · `machine_prise` · `remplacement` · `ajout_serie` · `retrait` · `serie_comptee` (245), écrit par l'app à l'enregistrement de la séance (`COLONNES_SEANCE`, toujours envoyé). **`profiles.cartes_semaine`** jsonb NOT NULL DEFAULT `'{}'` (CHECK objet) : `{cle: {r: 'oui'\|'non', le: 'AAAA-MM-JJ', refus: n}}`, colonne FACULTATIVE à la lecture (`COLONNES_FACULTATIVES`), écrite par la file du profil. Appliquée par Claude.ai avant la PR 188-1 |
| `v2_124` (la mobilité, 194-1, 31/10/2026) | **`profiles.zones_raides`** text[] NULL, CHECK sur chevilles · hanches · ischios · quadriceps · epaules · haut_du_dos ; `NULL` = pas répondu, `{}` = aucune. Lue et écrite par l'app (colonne facultative), jamais par une règle autre que `Moteur.blocDeMobilite`. |
| `v2_119` (Ma salle : le plus petit disque et la barre de traction, 190, 30/10/2026) | `profiles.ma_salle` accepte deux clés de plus (liste blanche de `profiles_ma_salle_ok` élargie ; contrainte séparée `profiles_ma_salle_equipement_ok`) : **`plus_petit_disque`** — le plus petit disque de la salle, en kg **par côté**, de 0,25 à 5 au pas de 0,25, `null` ou absent = inconnu ; **`barre_traction`** — booléen, absent = inconnu. L'app lit le disque pour le cran de la barre (2 × le disque, `THMoteur.pasDeLaBarre`) et la barre de traction pour le générateur, les échanges et les marches d'échelle (`THProfil.demandeUneBarreDeTraction`). « Je ne sais pas » écrit `null` / retire la clé (jamais `false`, jamais 0). Appliquée par Claude.ai avant la PR 190 |
| `v2_120` (la série de recul, 193-1, 30/10/2026) | **`sets_type_serie_ok`** et **`routine_sets_type_ok`** acceptent un sixième type, **`recul`** (`travail` · `echauffement` · `degressive` · `echec` · `test` · `recul` pour `sets` ; `routine_sets` n'accepte pas `test`). Une série plus légère que la grosse série du jour, au repos normal : déclarée par la personne (routine, menu ⋯), jamais déduite ; une série de travail pour le volume et les records, jamais le palier. Aucune colonne nouvelle. |
| `v2_129` (225, appliquée le 04/11/2026) | **`profiles.objectifs_entretien`** text[] NULL (`profiles_objectifs_entretien_ok` : ⊂ force, muscle, calisthenie, forme ; 3 au plus ; jamais le principal ; « les_deux » exclut force et muscle) · **`profiles.activites_habituelles`** jsonb NULL (tableau, 10 au plus ; réservée, lue par rien) · quinze sports ajoutés à `exercises` au besoin (football, basketball, handball, rugby, volleyball, tennis, badminton, padel, squash, tennis_de_table, boxe, arts_martiaux, danse, kayak, roller : `hors_salle`, `nature = cardio`, aucun muscle, gabarit lu sur `boxe` et `course`) ; fichier `v2-atelier/migrations-proposees/v2_129_objectifs_activites.sql`. Le code lit les colonnes sans planter tant qu'elles n'existent pas (`COLONNES_FACULTATIVES`) |
| `v2_131` (la note de la dernière fois, 242, appliquée le 04/11/2026) | **`profiles.notes_exercices`** jsonb NOT NULL DEFAULT `'{}'` : `{ slug: { texte, a } }` (la note de l'exercice modifiée par la personne, épinglée) ou `{ slug: { masquee: <id de la série>, a } }` (« Ne plus afficher » : désigne la série dont la note ne se montre plus). Lue et écrite par la file (`poserProfil`), colonne facultative (`COLONNES_FACULTATIVES`), jamais lue par le coach. · **`sets.unilateral`** boolean NOT NULL DEFAULT false : posée par v2_131, **inutilisée, à retirer** (décision du 05/11/2026 : un exercice fait d'un côté est sa variante du catalogue) ; l'app ne la lit ni ne l'écrit. |
| `v2_126` (le muscle étiré, 196, 31/10/2026) | **`exercises.accent_allonge`** boolean NOT NULL DEFAULT false : l'exercice charge le muscle étiré (23 exercices marqués). Lu par `donnees.js` (`tousLesExercices`, `false` si la colonne manque), le générateur et l'échange d'exercice (préférence à égalité). Aucune autre colonne : le rest-pause n'est pas stocké (dégressives à charge égale, lues par `Modele.restPauseDe`). Appliquée par Claude.ai avant la PR 196 |

**Reste noté** : 79 fonctions SECURITY DEFINER, `search_path` fixé pour toutes ; seule `pseudo_libre` est ouverte à `anon` (voulu) ; pas de FK
`groupe_recaps.groupe_id` (abandonnée ; `objectifs.pari_id` posée par v2_135) ; « Leaked password protection » (tableau
de bord) ; les six colonnes `profiles.visibility_*` du v1 ; **on ne renomme jamais une donnée de l'app depuis la base**
(23/10, « Recompo » : l'app ne relit pas une routine ou un dossier modifiés côté serveur).

## Depuis le 21/10 — migrations `v2_098` à `v2_100` (régénéré depuis la base par Claude.ai le 21/10/2026)

> Lancées dans l'éditeur SQL par Aurélien, après un essai à blanc sur une réplique locale (l'outil de Claude.ai refuse
> le DDL), puis vérifiées en lecture. Absentes de `list_migrations`.

| Migration | Ce qu'elle fait |
|---|---|
| `v2_098` (catalogue complet) | Préalable `V2-098-AVANT-SUPPRESSIONS` (DELETE de 6 records du compte A sur `oiseau_penche_haltere` et de 7 alias faux ou illisibles). 480 → **859 exercices** (379 ajoutés, chacun avec sa description `claude`), 174 renommages selon « Mouvement Variante (Matériel) » (les slugs ne changent pas ; l'ancien nom devient un alias source `app`), **961 alias** (9 déplacés, 640 ajoutés ; aucun nom ni alias porté par deux exercices, ponctuation ignorée) ; colonne **`exercises.hors_salle`** (boolean NOT NULL, défaut false ; 27 exercices : natation, course, rando, vélo, ski, sports collectifs, escalade, boxe…) ; `schema_mouvement` posé sur 10 gainages (abdos ; Gainage Copenhague : adducteurs) ; fusions : les séries de `gainage` → `planche` (nom « Gainage ») et de `oiseau_penche_haltere` → `oiseau_haltere` ; 7 exercices `actif = false` (les deux fusionnés et 5 jamais utilisés) ; Pilates en `mobilite` |
| `v2_099` (échelle) | **`exercises.echelle`** (text, `^[a-z_]{1,40}$`) et **`echelle_rang`** (smallint 1-20 ; contrainte `exercises_echelle_ok` : les deux vides ensemble ; index partiel `exercises_echelle_idx`) — 36 exercices, 6 échelles (tractions, tractions_supination, dips_torse, dips_triceps, pompes, muscle_up) ; **`exercises.barre_charge_fixe`** (boolean NOT NULL, défaut false ; `exercises_barre_charge_fixe_ok` : seulement si `equipement = 'barre'` ; 21 exercices) — à ne pas confondre avec `barre_fixe` du générateur (la barre de traction) ; `profiles_ma_salle_ok` accepte deux clés de plus, **`elastiques`** (liste de 10 au plus, du plus fort au plus léger, `{nom, kg?}`, contrainte séparée `profiles_ma_salle_elastiques_ok`) et **`elastiques_par_nom`** (boolean) ; **`profiles.marche_reponses`** (jsonb, par exercice de départ `{r: oui|non, le, aide?}`, `profiles_marche_reponses_ok`) |
| `v2_100` (sécurité) | `EXECUTE` retiré à PUBLIC, anon et authenticated sur les fonctions de déclencheur `abonnements_avant_ajout`, `abonnements_avant_modif`, `blocages_apres_ajout` (un déclencheur se déclenche sans ce droit) ; les 7 règles de `abonnements`, `blocages`, `reactions_seance` passent de `public` à **`authenticated`** ; `reactions_ajout` et `reactions_guilde` fusionnées en une règle d'ajout : `user_id = auth.uid() AND (social_peut_reagir(session_id) OR guilde_peut_reagir(session_id))` |

**Reste noté** : 79 fonctions SECURITY DEFINER, `search_path` fixé pour toutes ; seule `pseudo_libre` est ouverte à `anon`
(voulu : le pseudo se vérifie avant le compte) ; pas de clé étrangère `groupe_recaps.groupe_id` (abandonnée ; `objectifs.pari_id` posée par v2_135) ; pas d'index sur `sets.exercise_slug` ; « Leaked password protection » (tableau de bord).

## Depuis le 17/10 — migrations `v2_091` à `v2_097` (régénéré depuis la base par Claude.ai le 17/10/2026, 13 h)

> Toutes lancées dans l'éditeur SQL (absentes de `list_migrations`) et vérifiées en lecture par Claude.ai.
> ⚠️ Numérotation : le catalogue (v2_096, v2_097) avait d'abord été lancé sous les noms v2_091 et v2_092 ; renuméroté
> le 17/10 (seuls les commentaires des colonnes changent). Les v2_091 à v2_095 ci-dessous sont celles de l'audit.


| Migration | Ce qu'elle fait |
|---|---|
| `v2_091_scores_sans_charge` | `scores_force` vidée ; `charge_kg` facultative et contrainte `scores_force_sans_charge CHECK (charge_kg IS NULL)` ; `social_scores_force` (même signature) ne rend plus la charge d'autrui ; nouvelle `social_meilleures_charges(p_slug)` → `(user_id, charge_max)` (mutuels, séances non privées, 12 mois) |
| `v2_092_comptes_supprimes` | `guildes.admin` et `groupes.createur` nullables, clés étrangères `guildes_admin_fkey` / `groupes_createur_fkey` vers `auth.users` ON DELETE SET NULL ; transmission de la guilde au plus ancien membre ; déclencheur `profiles_apres_suppression_recaps` (le récap figé garde les chiffres, `{ pseudo: null, ancien: true }`) ; `groupe_recap_de` rend `user_id` (jamais rendu à l'app : `groupe_recap_public`) |
| `v2_093_doctrine` | D1 : `groupe_recap_de` ignore `un_rm_estime` ; D3 : `guilde_defis` accepte `series` (défaut, sans nombre), `guilde_scores.series_semaine` (int) et `series_moyenne` (numeric(7,2)), `guilde_semaine` rend `series_faites` et `series_cible` |
| `v2_094_guilde_prive_bloque` | D5 : `guilde_voit_seances(a, b)` ; le fil et les records de guilde ne montrent une séance que d'un compte public ou suivi ; blocage dans la guilde (« un membre », invitation refusée `guilde_bloque`) |
| `v2_095_ma_salle_tranches` | `profiles_ma_salle_ok` réécrite : haltères en `{max, pas}` ou en liste de 1 à 3 tranches `[{jusqua, pas}]` |
| `v2_096` (catalogue) | 338 → **480 exercices**, 328 alias ; colonnes `exercises.nature` (text NOT NULL : `force` 377 · `habilete` 47 · `mobilite` 30 · `cardio` 26 ; `exercises_nature_ok`, `exercises_nature_habilete : habilete = (nature = 'habilete')`), `description` (text), `description_source` (`claude` à relire · `manuel` ; `exercises_description_tracable` : les deux vides ensemble) ; 5 doublons `actif = false`, cités nulle part |
| `v2_097` (descriptions) | une description par exercice, 3 à 6 étapes, une par ligne, au tu, sans numéro ; `exercises_description_ok` : 20 à 1 500 caractères, 3 à 6 lignes, aucune ligne vide |

**Règles d'accès** : aucune modifiée par v2_091 à v2_097 (37 règles au 17/10). Toutes les fonctions ajoutées sont
SECURITY DEFINER, `search_path` figé, fermées à `anon`.

**Noté au 17/10 (corrigé le 21/10 par `v2_100`)** : `EXECUTE` ouvert à `anon` sur `abonnements_avant_ajout`, `blocages_apres_ajout`,
`abonnements_avant_modif` ; règles de `abonnements`, `blocages`, `reactions_seance` sur le rôle `public` ; deux règles
d'ajout permissives sur `reactions_seance` ; pas de clé étrangère `groupe_recaps.groupe_id` ni `objectifs.pari_id` ; pas
d'index sur `sets.exercise_slug`. Une migration de sécurité est décidée (17/10).

## Depuis le 12/10 — migrations `v2_078` à `v2_090` (régénéré depuis la base par Claude.ai le 17/10/2026)

> Lancées dans l'éditeur SQL de Supabase (par Aurélien ou Claude.ai après essai à blanc) : elles **n'apparaissent pas**
> dans `list_migrations`, qui s'arrête à `v2_077`. La base fait foi. Dernière appliquée : **`v2_090`**. Les suivantes : voir le bloc du 17/10 ci-dessus.

| Migration | Ce qu'elle fait |
|---|---|
| `v2_078_social_abonnements` | Tables `abonnements` (suiveur, suivi, statut, cree_le, accepte_le ; 4 règles), `blocages` (bloqueur, bloque, cree_le ; 1 règle), `reactions_seance` (session_id, user_id, cree_le ; 4 règles) ; `profiles.compte_prive` (boolean NOT NULL, défaut true), `jeu_niveau` (int), `jeu_titre` (text), `bio` (text, défaut '') ; `sessions.visibilite` (text NOT NULL, défaut 'mutuels') ; fonctions `social_*` (SECURITY DEFINER) |
| `v2_079_social_etage2` | Table `scores_force` (user_id, exercise_slug, score, charge_kg NOT NULL, maj_le ; 1 règle) ; `social_scores_force`, `social_periode`, `social_calendrier`, `social_series_exercice`, `social_exercices_ami` |
| `v2_080_guilde` | Tables `guildes` (id, nom, nom_cle, blason, couleur, admin, cree_le), `guilde_membres` (user_id, guilde_id, rang, entre_le), `guilde_invitations`, `guilde_defis` (guilde_id, semaine, type, n, choisi_le), `guilde_scores` (user_id, semaine, seances, prevues, records_semaine, mois, exercices, exercices_record, maj_le ; 1 règle) ; fonctions `guilde_*` |
| `v2_081_guilde_defi_fige` | Le défi de la semaine est figé dès la première séance de la semaine (`guilde_semaine_lancee`) |
| `v2_082_groupe` | Tables `groupes` (id, createur, cree_le), `groupe_membres` (groupe_id, user_id, session_id, exercices text[], xp, entre_le, ferme), `groupe_invitations`, `groupe_messages` (id, groupe_id, user_id, texte, cree_le), `groupe_recaps` (user_id, groupe_id, session_id, le, recap jsonb, fige_le) ; fonctions `groupe_*` |
| `v2_083_guilde_defi_nouvelle_guilde` | Une guilde créée en cours de semaine peut choisir son défi |
| `v2_084_routines_jours` | `routines.jours` (smallint[], 1 = lundi … 7), rempli pour les noms « <Jour> — … » |
| `v2_085_semaine_choix` | Table `semaine_choix` (user_id, semaine, routine_id, choix in decaler/repartir/garder/ajouter/non, detail jsonb, cree_le ; clé user_id+semaine+routine_id ; règle propriétaire) |
| `v2_086_bilans_annonces` | `profiles.bilans_annonces` (text[] NOT NULL, défaut '{}', au plus 200) |
| `v2_087_groupe_fin` | `groupes.fini_le` ; `groupe_fin_de_seance`, `groupe_fini_le`, `groupe_recap_json`, `groupe_figer`, `groupe_entretien`, `groupe_liberer`, `groupe_envoyer(p_texte, p_groupe, p_id)` |
| `v2_088_ma_salle` | `profiles.ma_salle` (jsonb, NULL = non déclarée ; contrainte `profiles_ma_salle_ok`) |
| `v2_089_objectifs` | Table `objectifs` (user_id, exercise_slug, charge_kg, reps, pose_le, depart_kg, projection, echeance, pari_id ; clé user_id+exercise_slug ; règle propriétaire `objectifs_miens`) |
| `v2_090_fin_seances_hevy` | **Données** : heure de fin de 7 séances Hevy du compte A (19/09 → 02/10), perdues par les rattrapages manuels d'avant l'import de l'app |

**Règles d'accès.** Les tables de la guilde et du groupe n'ont **aucune règle** : elles ne se lisent et ne s'écrivent
que par des fonctions SECURITY DEFINER (`search_path` figé, fermées à anon). `abonnements`, `blocages`,
`reactions_seance`, `scores_force`, `guilde_scores`, `semaine_choix`, `objectifs` ont leurs règles propriétaire.

**Suppression de compte.** Toutes ces tables cascadent depuis `auth.users` ou `profiles`, **sauf** `guildes.admin` et
`groupes.createur` (aucune clé étrangère au 17/10 ; corrigé par `v2_092`, proposée).

**Volumétrie (17/10)** : `scores_force` 27 lignes (un seul compte) ; les autres tables sociales se comptent en
dizaines au plus.

> ⚠️ **Ce document remplace `SCHEMA-V2_2.md`**, qui décrivait un état antérieur aux
> routines et n'a plus valeur de référence. En cas de doute, la base fait foi — pas ce
> fichier. Il est régénéré, pas rédigé.

> **Régénéré le 07/10/2026 depuis la base** (Claude.ai). Cette version reprend celle du 21/09 (`v2_047`) et
> ajoute, juste en dessous, **tout ce qui a changé de `v2_048` à `v2_065`** : colonnes, tables nouvelles, contraintes,
> règles d'accès, volumétrie. Les sections par table plus bas datent du 21/09 ; quand elles divergent du bloc
> « Depuis le 21/09 », **c'est ce bloc qui fait foi**.

**Volumétrie régénérée le 07/10/2026 :** **1 261 séances · 29 063 séries** · 237 exercices (232 actifs, **100 avec un
mouvement**) · 117 pesées · **5 profils pour 5 comptes de connexion** · **10 routines (5 rangées dans le dossier
« Sèche ») · 78 exercices de routine · 269 séries programmées** · **103 prédictions** · **17 zones corrigées** (0 posée
par un bloc) · **0 mode par exercice** · **0 bloc** · **0 record** (le journal se remplit à la première ouverture de
l'app après #377) · 0 série marquée douleur. Archive v1 : `workout_sessions` 891, `sbd_profiles` 4.

**Séances par source :** hevy 1 249 · app 12.
**Séances saisies dans l'app avec `routine_id` :** elle est remplie quand la séance part d'une routine.

## Depuis le 21/09 — migrations `v2_048` à `v2_065`

| Migration | Date | Ce qu'elle fait |
|---|---|---|
| `v2_048_sets_type_efface_observation` | 28/09 | Déclencheur `sets_efface_observation_type` : une série de travail qui change de type perd l'observation de ses paris, comme une série supprimée (MOTEUR §9.11, delta 49-17) |
| `v2_049_sets_type_efface_observation_sans_echec` | 29/09 | Variante : « échec » restait une série de travail (delta 49-18) — **annulée par `v2_050`** |
| `v2_050_sets_type_efface_observation_echec` | 29/09 | Une série de travail qui devient échauffement, dégressive **ou échec** perd l'observation de ses paris (delta 49-19) |
| `v2_051_profil_phase` | 30/09 | `profiles.phase` (`prise_de_masse` / `maintien` / `seche`, NULL = maintien) et `phase_depuis` |
| `v2_052_predictions_observation_escalier` | 01/10 | `predictions_observation_coherente` : une observation sans `set_observe` est permise pour `module = 'escalier'` |
| `v2_053_exercises_mouvement` | 03/10 | `exercises.mouvement` (text, NULL = sans frère) : 100 exercices, 22 mouvements (MOTEUR §13.6) |
| `v2_054_poids_du_corps` | 04/10 | `profiles.lest_reponse` (`oui` / `non` / NULL) et `lest_reponse_le` ; **table `modes_exercice`** (MOTEUR §9.17) |
| `v2_055_lest_pompes_et_regle_modes` | 04/10 | `pompes_lestees.parent = 'pompes'` ; la règle de `modes_exercice` réservée à `authenticated` |
| `v2_056_sets_douleur_occurrence` | 05/10 | `sets.douleur` (boolean NOT NULL, défaut false) et `sets.occurrence` (uuid, NULL pour les séances importées ou anciennes) (MOTEUR §9.20, §9.19) |
| `v2_057_routines_dossier` | 05/10 | `routines.dossier` (text, NULL = hors dossier ; CHECK `routines_dossier_ok` : sans espace autour, 1 à 40 caractères) (ECRAN-SAISIE, Organiser) |
| `v2_058_blocs_programmes` | 05/10 | **Table `blocs`** ; `zones_exercice.origine` (`personne` / `bloc`) et `zones_exercice.bloc_id` ; `predictions_observation_coherente` accepte aussi `module = 'programme'` (MOTEUR §9.22, §9.1.2, §19.2) |
| `v2_059_routine_exercises_retrait_series_reps` | 06/10 | **Retire `routine_exercises.series` et `reps_visees`** et leurs contraintes : redondantes depuis `routine_sets` (`v2_042`), lues par aucun code v2 (relevé 54-0) |
| `v2_060_profils_verrou_admin` | 07/10 | **Sécurité** : le déclencheur `protect_privileged_profile_columns` protège aussi la **création** d'un profil (hors admin : `is_admin = false`, `tier = 'member'`, `tier_awarded_at` vide ; déclencheur `trg_protect_privileged_profile_columns_insert`) ; la règle `profiles_delete` est **retirée** (un profil ne s'efface plus que par `delete_user_complete_data`) |
| `v2_061_journal_records` | 07/10 | **Table `records`** (journal des records, MOTEUR §9.23) : `user_id` → `profiles`, `set_id` → `sets`, `session_id` → `sessions` (cascade), `exercise_slug`, `type` (8 types), `valeur`, `reps`, `ancien`, `ancien_le`, `sur_douze_mois`, `battu_le` ; **unique (`set_id`, `type`)** ; RLS `records_lecture` (SELECT) et `records_ajout` (INSERT), `user_id = (select auth.uid())` ; déclencheur `records_immuable` (refuse UPDATE) ; déclencheur `sets_efface_records` sur `sets` (type, charge, reps, durée ou distance corrigés → records de la série effacés) |
| `v2_062_records_charge_unite` | 07/10 | `records.charge` (numeric, pour `reps_a_charge` : la charge, 0 au poids du corps) et `records.unite` (text, `kg` ou `reps`, pour `volume_seance`) |
| `v2_063_supprimer_compte` | 07/10 | **`delete_user_complete_data(target_user_id)` réécrite** (SECURITY DEFINER, `search_path = ''`, garde inchangée : soi-même ou un admin). Avant, elle échouait **toujours** (elle effaçait `backup_ws_nomenclature_20260709`, supprimée le 15/09). Elle efface désormais `records`, `predictions`, `user_exercise_model`, `sets`, `sessions`, `routines` (exercices et séries de routine en cascade), `zones_exercice`, `modes_exercice`, `blocs`, `body_weight_log`, l'archive v1 (schéma `archive`, commentaires anonymisés, journaux d'erreur détachés), `workout_sessions`, `sbd_profiles`, `profiles`, les exercices personnels (`exercises.proprietaire`), **puis le compte de connexion `auth.users`** |
| `v2_064_verrous_acces` | 07/10 | **Sécurité, règles d'accès** (décision d'Aurélien) : voir « Règles d'accès » ci-dessous |
| `v2_065_questionnaire` | 07/10 | **Questionnaire du coach** (QUESTIONNAIRE-COACH-V2) : onze colonnes sur `profiles`, toutes NULL tant que la personne n'a pas répondu — `objectif` (`force` · `muscle` · `les_deux` · `forme`) et `objectif_depuis` ; `priorites` (text[], au plus 3 ; `{}` = « Pas de priorité », NULL = pas répondu) ; `temps_reponse` (`max` · `marge` · `moins` · `varie`) ; `historique_declare` (`import` · `non_note` · `debutant`) ; `phase_confirmee_le` ; `questionnaire_fait_le` (timestamptz, **vide = jamais rempli** : c'est lui qui décide d'ouvrir le questionnaire, pas `onboarding_completed`) ; et quatre colonnes réservées à 60-2b et 60-3, **ni écrites ni lues avant elles** : `programme_choix`, `zones_a_menager` (text[]), `zone_force_reponse` et `zone_force_reponse_le`. Appliquée et vérifiée par Claude.ai le 07/10. *(Ligne ajoutée par Claude Code d'après les faits du prompt 60-2a : les types de `objectif_depuis`, `phase_confirmee_le`, `programme_choix` et `zone_force_reponse*` sont déduits de leurs noms, et les contraintes de `programme_choix` et de `zone_force_reponse` ne sont pas relevées ici — la prochaine régénération par Claude.ai fait foi.)* |

**Données corrigées hors migration** (avec répétition à blanc) : 4 séries de `muscle_up_assiste` passées en négatif ;
la séance Hevy du 02/10 importée (27 séries) et rattachée à « Vendredi — Bas B (Soulevé) » ; **07/10 : 862 comptes de
connexion anonymes et 625 lignes `sbd_profiles` « Test User » effacés** (créés le 06/10 par la suite Playwright v1 lancée
contre la vraie base ; aucune donnée v2 ; suite archivée par #380).

### Authentification (réglages du tableau de bord, 07/10)

- **Connexions anonymes coupées.**
- **Site URL** `https://sbd-hub.pages.dev` (était l'ancienne adresse GitHub Pages) ; **Redirect URLs**
  `https://sbd-hub.pages.dev/**` et `https://*.sbd-hub.pages.dev/**` (prévisualisations des PR).
- Protection contre les mots de passe compromis : offre payante seulement, désactivée. Captcha : désactivé (demande une
  PR côté app ; à faire avant toute ouverture au-delà des amis).

### Colonnes ajoutées

| Table | Colonnes |
|---|---|
| `sets` | **clé étrangère `sets_session_id_fkey` : `session_id` → `sessions(id)` ON DELETE CASCADE** (constatée le 21/11/2026 ; aucune série n'existe sans sa séance, et `sets.user_id <> sessions.user_id` compte 0 ligne ; le déclencheur `sets_modifie_a` est `BEFORE UPDATE`) · `unilateral` boolean NOT NULL = false (`v2_131`, inutilisée, à retirer — décision du 05/11/2026) · **`hors_calcul` boolean NOT NULL = false** (`v2_116`, 185) · `douleur` boolean NOT NULL = false · `occurrence` uuid (déjà présentes et non décrites plus bas : `source` text NOT NULL = 'app', `repos_s`, `elastique`, `elastique_norme`, `tempo_descente`, `tempo_pause`, `tempo_montee`, `modifie_a`, `note`, `rpe`) |
| `profiles` | `notes_exercices` jsonb NOT NULL = '{}' (`v2_131`, 242) · `zones_raides` text[] (`v2_124`) · `phase` text (CHECK) · `phase_depuis` timestamptz · `lest_reponse` text (CHECK `oui`/`non`) · `lest_reponse_le` timestamptz · **`v2_065`** : `objectif` · `objectif_depuis` · `priorites` text[] · `temps_reponse` · `historique_declare` · `programme_choix` (CHECK `deduit` · `moi` · `construis` — relevé au schéma par Claude Code le 08/10/2026, 60-3) · `zones_a_menager` text[] · `zone_force_reponse` · `zone_force_reponse_le` · `phase_confirmee_le` · `questionnaire_fait_le` timestamptz |
| `exercises` | `mouvement` text |
| `routines` | `dossier` text (CHECK `routines_dossier_ok`) |
| `zones_exercice` | `origine` text NOT NULL = 'personne' (CHECK `personne`/`bloc`) · `bloc_id` uuid → `blocs(id)` ON DELETE SET NULL |

### Table nouvelle : `records` — 0 ligne · créée par `v2_061`, complétée par `v2_062`

`id` uuid PK = gen_random_uuid() · `user_id` uuid NOT NULL → `profiles(id)` ON DELETE CASCADE · `set_id` uuid NOT NULL
→ `sets(id)` ON DELETE CASCADE · `session_id` uuid NOT NULL → `sessions(id)` ON DELETE CASCADE · `exercise_slug` text
NOT NULL → `exercises(slug)` · `type` text NOT NULL CHECK (`charge_a_reps`, `reps_a_charge`, `charge_max`, `cap`,
`un_rm_estime`, `volume_seance`, `duree_s`, `distance_m`) · `valeur` numeric NOT NULL · `reps` integer · `ancien`
numeric · `ancien_le` timestamptz · `sur_douze_mois` boolean NOT NULL = false · `battu_le` timestamptz NOT NULL ·
`charge` numeric · `unite` text CHECK (`kg`/`reps`) · `created_at` timestamptz NOT NULL = now().
Contrainte `records_un_par_serie_et_type` UNIQUE (`set_id`, `type`) : un envoi répété ne crée pas de doublon.
Index `records_user_battu_idx (user_id, battu_le)`, `records_user_exercice_idx (user_id, exercise_slug)`.
**Immuable** : déclencheur `records_immuable` (BEFORE UPDATE, refuse). **Effacé avec sa série** : suppression (cascade)
ou correction (déclencheur `sets_efface_records`, AFTER UPDATE OF `type_serie`, `charge_kg`, `reps`, `duree_s`,
`distance_m` ; l'app réécrit ensuite les records de la séance). Écrit à « Terminer » par la file d'envoi ; l'historique
est rempli une fois par l'app (58-2).

### Table nouvelle : `modes_exercice` — 0 ligne · créée par `v2_054`

`id` uuid PK = gen_random_uuid() · `user_id` uuid NOT NULL → `profiles(id)` ON DELETE CASCADE · `exercise_slug` text
NOT NULL → `exercises(slug)` · `mode` text NOT NULL CHECK (`progresser` / `entretien`) · `choisi_a` timestamptz NOT NULL
= now() · `created_at` timestamptz NOT NULL = now(). Index `modes_exercice_courant_idx (user_id, exercise_slug,
choisi_a DESC)`. **Patron de `zones_exercice`** : une ligne par changement, la dernière fait foi. RLS :
`modes_exercice_owner` [authenticated, ALL] `user_id = (select auth.uid())`.

### Table nouvelle : `blocs` — 0 ligne · créée par `v2_058`

`id` uuid PK = gen_random_uuid() · `user_id` uuid NOT NULL → `profiles(id)` ON DELETE CASCADE · `dossier` text NOT NULL
(CHECK `blocs_dossier_ok` : sans espace autour, 1 à 40 caractères) · `zone` text NOT NULL CHECK (`lourd` / `mix`) ·
`debut` date NOT NULL · `semaines` integer NOT NULL CHECK 3..6 · `decharge` boolean NOT NULL = true · `exercices` text[]
NOT NULL (au moins 1) · `statut` text NOT NULL = 'en_cours' CHECK (`en_cours` / `termine` / `arrete`) · `precedent` uuid
→ `blocs(id)` ON DELETE SET NULL · `created_at`, `modifie_a` timestamptz NOT NULL = now().
**À APPLIQUER (21/11/2026, I267)** : `arrete_a` timestamptz NULL — l'instant de l'arrêt (`terminerBloc`), lu par `Moteur.arretDuBloc` ; `modifie_a` reste l'horloge de fusion (un renommage du dossier la pousse), jamais une date d'arrêt.
Index unique partiel **`blocs_un_en_cours (user_id, dossier) WHERE statut = 'en_cours'`** : un seul bloc en cours par
dossier. RLS : `blocs_owner` [authenticated, ALL] `user_id = (select auth.uid())`.
**Une zone posée par un bloc** s'écrit dans `zones_exercice` avec `origine = 'bloc'` et `bloc_id` : c'est toujours la
même table, la déclaration la plus récente l'emporte (MOTEUR §9.1.2). Supprimer un bloc ne supprime pas ses zones
(le lien passe à NULL).

### Notes de ménage (06/10)

- **L'alias abîmé de `developpe_couche_decline_barre` est volontaire — ne pas le supprimer.** Le texte
  « Développé Couch�� Décliné (Barre) » est celui de l'export Hevy, abîmé à la source ; l'alias (`hevy_corrompu`)
  permet de le reconnaître à l'import.
- ~~`routine_exercises.series` et `reps_visees`~~ : **retirées le 06/10 par `v2_059`**.

### Règles d'accès (état au 07/10, après `v2_064`)

**Toutes les règles de `public` sont en `authenticated` et écrites en `(select auth.uid())`.** Aucune règle `public` ne
reste ; aucune règle de suppression sur `profiles`.

| Table | Règles |
|---|---|
| `sets`, `sessions`, `routines`, `routine_sets`, `predictions`, `zones_exercice`, `modes_exercice`, `blocs`, `body_weight_log`, `user_exercise_model` | une règle `FOR ALL`, propriétaire |
| `routine_exercises` | `FOR ALL`, propriété héritée de `routines` par un `EXISTS` |
| `profiles` | `profiles_lecture` (SELECT), `profiles_creation` (INSERT), `profiles_modif` (UPDATE) : `id = (select auth.uid())` ; colonnes `is_admin`, `tier`, `tier_awarded_at` protégées à la création et à la modification par `protect_privileged_profile_columns` |
| `records` | `records_lecture` (SELECT), `records_ajout` (INSERT) ; ni modification ni suppression |
| `exercises` | lecture du catalogue (`proprietaire IS NULL`) et de ses exercices ; création, modification, suppression de **ses** exercices seulement. **Plus lisible sans connexion.** Le catalogue partagé n'est modifiable par personne |
| `exercise_alias` | lecture par les comptes connectés |
| `sbd_profiles`, `workout_sessions` (v1) | **lecture seule de ses lignes** (`sbd_profiles_lecture`, `workout_sessions_lecture`) ; `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE` retirés à `anon` et `authenticated` ; la règle « amis » v1 est retirée |

**Fonctions** :
- `pseudo_libre(nom)` (SECURITY DEFINER) : appelable **sans connexion**, voulu (l'inscription vérifie le pseudo avant
  de créer le compte) ; elle ne dit que « libre » ou « pris ».
- `delete_user_complete_data(uuid)` (SECURITY DEFINER) : comptes connectés ; sa garde n'accepte que soi-même ou un admin.
- `derniere_perf(text[])` : comptes connectés seulement (SECURITY INVOKER, le RLS s'applique).
- Les fonctions de déclencheur (`sets_efface_records`, `records_immuable`, `predictions_refuse_modification`,
  `sets_efface_observation`, `sets_efface_observation_type`, `sets_marque_modification`,
  `protect_privileged_profile_columns`) ne sont **plus appelables par l'API** ; les déclencheurs fonctionnent toujours.

## Depuis le 07/10 — migrations `v2_066` à `v2_077`

> Relevé par Claude.ai depuis la base le 12/10/2026.

| Migration | Ce qu'elle change |
|---|---|
| `v2_066` | `profiles` : `exercices_ecartes` (text[]) · `programme_construit_dossier` · `programme_construit_le` (timestamptz) · `carte_cycles_le` (timestamptz). Catalogue : rowing et tirage à l'élastique. |
| `v2_067` | `abdominaux` ajouté en muscle secondaire sur 36 exercices. |
| `v2_068` | `profiles.jeu_actif` boolean, défaut `true`. |
| `v2_069` | `exercises.muscles_stabilisateurs` text[] ; 176 secondaires y passent, 8 passent en primaires. |
| `v2_070` | Catalogue : exercices au poids du corps et de renforcement. |
| `v2_071` | `exercises.habilete` boolean (14 exercices à `true`). |
| `v2_072` | Rowings divergents (un bras, deux bras) ; leurs séries réattribuées. |
| `v2_073` | Frères (`mouvement`) posés sur le catalogue. |
| `v2_074` | `exercises.schema_mouvement`. |
| `v2_075`, `v2_076` | Voir le bloc du 11/10 ci-dessous. |
| `v2_077` | Données : 3 séances Hevy remises en `source = 'hevy'`. |

**Volumétrie au 12/10** : `sessions` 1 279 (14 app, 1 265 hevy) · `sets` 29 464 · `exercises` 338 (333 actifs ;
203 avec `mouvement`, 271 avec `schema_mouvement`, 14 en habileté) · `pesees` 121 · `profiles` 8 · `routines` 32 ·
`routine_exercises` 217 · `routine_sets` 561 · `predictions` 196 · `records` 3 608 · `blocs` 2 · `zones_exercice` 27 ·
`modes_exercice` 0 · `alias_exercice` 0. Les volumétries datées du 07/10 plus bas sont dépassées.

## Le 11/10/2026 — `v2_075` et `v2_076` (chantier 69)

> Bloc ajouté à la main par Claude.ai, depuis la base. `v2_066` à `v2_074` : voir le bloc précédent.

- **`v2_075_heures_import_hevy`** (données) : les 1 221 séances de l'import CSV d'août (`source_ref` de forme
  `hevy:AAAA-MM-JJTHH:MM:SS`) portaient l'heure locale de Hevy écrite comme heure universelle. `debut` et `fin` relus
  depuis `source_ref` en heure de Paris ; 22 `sets.validee_a` décalés de même ; journal des records : `battu_le`
  (3 376) et `ancien_le` (3 362) ramenés aux nouveaux débuts, `created_at = now()` sur les 3 527 lignes touchées pour
  que les téléphones les relisent (garde `records_immuable` levée le temps de la transaction, rétablie et vérifiée).
  **Toute séance a désormais `debut` en heure universelle vraie.**
- **`v2_076_alias_exercice`** : table **`alias_exercice`** — le nom d'un exercice importé, rattaché par la personne.

| Colonne | Contrainte |
|---|---|
| `id` | uuid, PK, `gen_random_uuid()` |
| `user_id` | NOT NULL, défaut `auth.uid()`, → `profiles(id)` ON DELETE CASCADE |
| `alias` | text NOT NULL, non vide, ≤ 120 |
| `alias_norme` | **GÉNÉRÉE** : `translate(lower(btrim(alias)), 'àâäéèêëîïôöùûüçœ', 'aaaeeeeiioouuuco')` — lue, jamais envoyée |
| `exercise_slug` | text NOT NULL → `exercises(slug)` ON DELETE CASCADE |
| `created_at` | NOT NULL, défaut `now()` |

  Unicité `alias_exercice_unique` (`user_id`, `alias_norme`). RLS : `alias_exercice_owner`, FOR ALL, `authenticated`,
  `user_id = (select auth.uid())` ; aucun droit pour `anon`. Supprimée avec le profil (cascade).
  La même migration ajoute **7 noms communs** à `exercise_alias` (`source 'hevy'`) : Dips Assis (Machine), Dips
  Pectoraux, Dips Pectoraux (Assisté), Dips sur Banc, Développé Épaules Assis (Machine), Squat à la ceinture
  (machine), Touchers d'Épaules (Gainage). `exercise_alias` : lecture seule pour tous (`exercise_alias_read_all`),
  clé primaire `alias` (le nom tel quel, **pas** normalisé).


---

## Ménage de la base — 15/09/2026

**La base fait 13 Mo sur les 500 du forfait gratuit.** Aucune série orpheline, aucune ligne de
routine orpheline. Ce qui a été fait :

- **`backup_ws_nomenclature_20260709` supprimée** — 881 séances, toutes présentes dans
  `workout_sessions` qui en a 891. **Sous-ensemble strict : elle ne protégeait rien.**
  (Elle restait citée par `delete_user_complete_data`, qui échouait donc toujours : corrigé par `v2_063`.)
- **Compte `alex` supprimé** — 0 séance, 0 série, 0 routine. 5 profils pour 5 comptes auth.
- **Routine de test « Test 1 » supprimée.**
- **Les 12 tables portent désormais un commentaire.** Les v1 sont marquées
  `ARCHIVE — FIGÉE, ne plus écrire` avec leur date de dernière écriture (22/07/2026) ; les v2
  disent ce qu'elles remplacent. Depuis `v2_064`, la base l'impose : les tables v1 sont en lecture seule.

> **Conservé délibérément** : `workout_sessions` (891 séances) et `sbd_profiles`, 3,6 Mo.
> Elles ne disent **pas** la même chose que la v2 — 891 séances d'origine contre 1 234 après
> découpage. C'est l'archive et le filet de comparaison.

**Import du 15/09** : 13 séances et 301 séries du 31/08 au 15/09, depuis l'export Hevy. Elles
portent `source = 'hevy'` — **ce sont les dernières couvertes par le filet de l'export.**

**5 routines créées** pour le compte A, construites sur les séances d'août-septembre : lundi
quads, mardi pecs-dos, jeudi épaules-bras, vendredi ischios, samedi haut du corps. Plus
« Test superset » conservée pour les essais.

---

## Migrations du 17 et 18/09/2026

**`v2_043_profil_et_ordre_routines`** — sept colonnes de profil (`anciennete` en fourchette,
`intention`, `materiel`, `niveau_declare`, `seances_par_semaine`, `jours_vises`,
`duree_seance_min`) et **`routines.rang`** avec `routines_user_rang_uniq` sur les
non-archivées, initialisé sur l'ordre alphabétique.

**`v2_044_pseudo_unique`** puis **`v2_045_pseudo_libre_param_nom`** — trou trouvé au
chantier 46 : **deux comptes pouvaient prendre le même pseudo**, et rien ne le signalait.
`idx_profiles_username` n'était pas unique, et le RLS empêchait le client de savoir — un
select rendait « zéro ligne » pour un pseudo pris comme pour un libre.

- `profiles_username_uniq` : index unique sur `lower(username)`, hors comptes supprimés ;
- `pseudo_libre(nom text)` en **SECURITY DEFINER** — la seule façon pour un client de savoir,
  sans lui ouvrir la table.

> ⚠️ **L'argument s'appelle `nom`, et ne doit jamais être renommé.** PostgREST résout une RPC
> par le nom de l'argument : `p_pseudo` rendait un `PGRST202` permanent et l'app restait
> silencieuse. Le contrat est fixé par `donnees.js:464` et deux tests.

## Migration du 19/09/2026

**`v2_046_moteur_rythme_zones_verrou`** — chantier 48 (MOTEUR §9.1.2, §9.8, §9.11) :

- **`profiles.rythme_progression`** : `text not null default 'normal'`, contrainte `in ('prudent', 'normal', 'franc')` ; les 5 profils en `normal`. L'intention reste dans `profiles.intention` (`v2_043`).
- **`zones_exercice`** (nouvelle, étage 1 — déclaré, append-only) : `id`, `user_id` (→ `profiles`), `exercise_slug` (→ `exercises.slug`), `zone` (`lourd`, `mix`, `hypertrophie`, `volume`, `series_longues`, ou vide = retour à la déduction), `corrigee_a`, `created_at`. Zone courante = dernière ligne par (`user_id`, `exercise_slug`), index `zones_exercice_courante_idx`. RLS `zones_exercice_owner`, avec `(select auth.uid())`.
- **Verrou d'immuabilité sur `predictions`** : trigger `predictions_immuable` (`BEFORE UPDATE`, fonction `predictions_refuse_modification`), qui refuse toute modification sauf `valeur_observee`, `observee_a`, `set_observe`. Il compare la ligne entière moins ces colonnes : **toute colonne ajoutée plus tard est verrouillée par défaut**. Refus en `check_violation`. Autotesté, trace effacée. *Précisé le 21/09 :* depuis `v2_047`, la colonne calculée `session_id` est aussi exclue de la comparaison — voir ci-dessous ; cela ne desserre rien, puisque `fondement`, sa source, reste comparé.

Vérifié après application : 5 profils en `normal`, 0 prédiction, séries intactes.

## Migration du 21/09/2026

**`v2_047_predictions_integrite`** — fin du chantier 48 (MOTEUR §9.11). Trou trouvé en base
après la vérification de 48c-2 : deux séances de test supprimées avaient laissé **24
prédictions orphelines**, dont 8 « comptées sans série » — la clé de `set_observe`, en
`ON DELETE SET NULL`, ne vidait que le lien et laissait les reps. Trois règles, aucun
changement d'app :

- **Une séance supprimée emporte ses prédictions.** Colonne **`predictions.session_id`**,
  `uuid` **GÉNÉRÉE** (`(fondement ->> 'seance')::uuid`) — ne jamais l'écrire. Clé
  `predictions_session_fk` → `sessions(id)` **ON DELETE CASCADE**, index
  `predictions_session_idx`.
  > ⚠️ **La cascade ne tient que si le fondement porte la clé `seance`.** Une prédiction écrite
  > sans elle a `session_id` vide et **survit à la suppression de sa séance**.
- **Une série supprimée emporte toute son observation.** Trigger **`sets_efface_observation`**
  (`BEFORE DELETE ON sets`) : remet `set_observe`, `valeur_observee` et `observee_a` à NULL sur
  les prédictions qui la désignent — sauf celles dont la séance est déjà supprimée, que la
  cascade emporte.
- **Une observation comptée sans série est impossible.** Contrainte
  **`predictions_observation_coherente`** : `valeur_observee` NULL ou `set_observe` renseigné,
  et `valeur_observee` NULL **si et seulement si** `observee_a` NULL (assouplie pour `escalier`
  par `v2_052` et pour `programme` par `v2_058`).

**La répétition à blanc (9 tests) a trouvé deux pièges avant d'écrire.** PostgreSQL calcule
une colonne générée **après** les déclencheurs `BEFORE` : `predictions_immuable` voyait
`session_id` vide dans `NEW`, et aurait refusé **toutes** les observations — d'où son exclusion
de la comparaison. Et l'ordre des cascades à la suppression d'une séance : les séries partent
avec elle, et `sets_efface_observation` ne doit pas écrire sur une prédiction que la cascade
emporte déjà.

---

## `predictions` — 103 lignes au 07/10 · créée par `v2_006`, verrouillée par `v2_046`, intègre depuis `v2_047`

**Étage 3 : ce que le moteur affirme.** Une ligne par série de travail proposée (MOTEUR §9.11).

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid NOT NULL | défaut `gen_random_uuid()`, mais **fabriqué par l'app** (identifiant déterminé, voir MOTEUR §9.11) |
| `user_id` | uuid NOT NULL | → `auth.users`, CASCADE |
| `module`, `module_version` | text NOT NULL | qui a prédit, et dans quelle version |
| `emise_a` | timestamptz NOT NULL | défaut `now()` |
| `exercise_slug` | text | → `exercises(slug)` |
| `grandeur` | text NOT NULL | `reps` pour la consigne |
| `horizon_jours` | integer | |
| `valeur_predite` | numeric NOT NULL | **le pari** |
| `borne_basse`, `borne_haute` | numeric | `predictions_bornes_ordonnees` |
| `fondement` | jsonb | les entrées du calcul ; **porte la clé `seance`** |
| `valeur_observee`, `observee_a`, `set_observe` | | **les seules modifiables après coup** ; `set_observe` → `sets(id)` `ON DELETE SET NULL` |
| `created_at` | timestamptz NOT NULL | arrivée en base |
| `session_id` | uuid | **GÉNÉRÉE** depuis `fondement ->> 'seance'` (`v2_047`) |

Index : `predictions_en_attente_idx` (non observées), `predictions_user_module_idx`,
`predictions_session_idx`. RLS `predictions_owner`, avec `(select auth.uid())`.

> ⚠️ **Commentaire périmé en base** : `predictions.valeur_observee` se dit encore « seul champ
> que l'on a le droit de renseigner après coup ». Depuis `v2_046`, ils sont trois. À corriger
> dans la prochaine migration qui touche la table — la base fait foi pour les colonnes, pas
> pour ses commentaires.

## `zones_exercice` — 17 lignes au 07/10 · créée par `v2_046`

**Étage 1 : déclaré, ajout seulement.** Une ligne = une correction datée de la zone d'un
exercice ; la dernière par (`user_id`, `exercise_slug`) fait foi, une zone vide rend la main
à la déduction. **Pas d'unicité** : c'est voulu.

## `routine_sets` — 269 lignes au 07/10 · créée par `v2_042` le 15/09/2026

**Miroir de `sets` pour les routines.** Une ligne par série programmée. La symétrie est le
point : l'éditeur de routine et l'écran de séance lisent la même forme, donc le même code de
rendu (`CADRAGE-V2` §2 undecies).

| Colonne | Contrainte |
|---|---|
| `routine_exercise_id` | NOT NULL → `routine_exercises`, **ON DELETE CASCADE** |
| `user_id` | **NOT NULL → `profiles(id)`, sans défaut** — ⚠️ contrairement à `routine_exercises`, qui n'en a pas |
| `rang` | NOT NULL, **≥ 1** — ⚠️ pas ≥ 0 comme `routine_exercises.rang` |
| `type_serie` | défaut `'travail'` · `travail` \| `echauffement` \| `degressive` \| `echec` \| **`recul`** (`v2_120`, 193-1) ; pas `test` |
| `au_max` | `boolean` NOT NULL défaut `false` — **`v2_123`** (193-6) : la ligne « Au max » de l'exercice (au plus une, la dernière série de travail ou de recul) | **Plus lue ni écrite depuis le 20/11/2026** (MOTEUR §9.30, I251) ; colonne gardée pour les versions d'avant.
| `reps_visees` | NULL ou 1–100 |
| `charge_cible_kg` | `numeric` NULL — **une charge de départ, lue seulement la première fois** (MOTEUR §9.21), jamais une charge observée |
| `duree_cible_s` | NULL ou 1–35999 |
| `distance_cible_m` | NULL ou 0–100000 |
| `created_at` | NOT NULL, défaut `now()` |

`routine_sets_rang_unique` (`routine_exercise_id`, `rang`) est **DIFFÉRABLE, initialement
différée** — contrairement à l'unicité de `routine_exercises`. C'est ce qui permet de remplacer
les lignes d'un exercice en bloc (DELETE puis INSERT), ou de réordonner par des positions en
collision, plutôt que de les renuméroter en place.

---

## `sessions` — 1 261 lignes au 07/10

| Colonne | Type | Notes |
|---|---|---|
| `id` | uuid NOT NULL | `gen_random_uuid()` |
| `user_id` | uuid NOT NULL | → `auth.users`, CASCADE |
| `debut` | timestamptz NOT NULL | **attention au fuseau** pour tout regroupement par jour ou semaine |
| `fin` | timestamptz | une séance sans fin finit 3 h au plus après son début (MOTEUR §12.2 bis) |
| `titre`, `note` | text | texte utilisateur — **jamais interpolé dans du HTML** |
| `source` | text NOT NULL | `'app'` ou `'hevy'` |
| `source_ref` | text | référence d'import |
| `statut` | text NOT NULL | `'terminee'` par défaut, ou `'en_cours'` |
| `visibilite` | text NOT NULL | défaut `'mutuels'` depuis `v2_078` (le bloc « Depuis le 12/10 » fait foi) ; lue par les fonctions sociales (`visibilite <> 'private'`) |
| `routine_id` | uuid | → `routines(id)`, `ON DELETE SET NULL` ; remplie quand la séance part d'une routine |
| `fc_moyenne`, `fc_max`, `calories` | integer | **0 renseignée** — aucune source |
| `salle` | text | 1–60 caractères, non vide ; rare |
| `salle_norme` | text | **GÉNÉRÉE** |

## `sets` — 29 063 lignes au 07/10

| Colonne | Type | Notes |
|---|---|---|
| `id`, `session_id`, `user_id` | uuid NOT NULL | `user_id` → `auth.users`, CASCADE |
| `exercise_slug` | text NOT NULL | → `exercises(slug)` |
| `charge_kg` | numeric | négatif = aide (assistance) |
| `reps` | integer | |
| `duree_s` | integer | gainages, cardio, randos |
| `distance_m` | numeric | randos |
| `type_serie` | text NOT NULL | `travail` · `echauffement` · `degressive` · `echec` · **`test`** (`v2_117`, 186 : la CHECK `sets_type_serie_ok` l'accepte ; une série de test est un max tenté, déclaré par la personne — un record possible, jamais une charge de travail) |
| `validee_a` | timestamptz | **aucun défaut** — voir ci-dessus |
| `rang` | integer NOT NULL | ordre d'affichage |
| `groupe_superset` | integer | bloc |
| `poids_corps_kg` | numeric | |
| `ressenti` | text | très rare |
| `rpe` | numeric(3,1) | **288 renseignées** environ |
| `note` | text | texte utilisateur |
| `modifie_a` | timestamptz | |
| `elastique` | text | |
| `elastique_norme` | text | **GÉNÉRÉE** |
| `tempo_descente`, `tempo_pause`, `tempo_montee` | smallint | |
| `au_max_reserve` | smallint | **`v2_123`** (193-6) — réserve DEMANDÉE à cette série : 0 (jusqu'à l'échec) à 3 (en gardant 3 reps) ; NULL = pas « Au max ». Écrite à la validation depuis la ligne du plan | **Depuis le 20/11/2026** (MOTEUR §9.30, I251) : seulement la série de la semaine de test en mode « série », NULL sinon. **Depuis le 21/11/2026** (I253) : plus ni lue ni écrite par l'app (la série de mesure a sa marque, `serie_de_mesure`) ; les versions installées d'avant l'écrivent encore ; à supprimer (C6).
| `repos_s` | integer | **`v2_040`** — repos RÉEL avant cette série, 0 à 3600 s, mesuré à partir de la validation de la série précédente. NULL sur les séries importées : l'export Hevy ne porte pas le repos |
| `douleur`, `occurrence` | | voir « Colonnes ajoutées » |
| `serie_de_mesure` | boolean | **À APPLIQUER** (21/11/2026, MOTEUR §9.32, I253) — NOT NULL, défaut `false`. `true` : la série de mesure de la semaine de mesure (mode « série »), posée par « Ajouter ces lignes » seulement ; lue par `Modele.estSerieDeMesure` (avec le type `travail`) ; facultative dans l'app tant que la migration n'est pas passée |
| `hors_calcul` | boolean | **`v2_116`** (185) — NOT NULL, défaut `false`. `true` : la série reste au journal et au détail de la séance, et n'entre ni dans les records, ni dans le palier, le niveau et les crans voisins, ni dans les paris et le jeu. **245 (D-S3)** : la marque se RETIRE — changer la charge ou les reps d'une série marquée la remet à `false` ; le menu ⋯ offre « Compter cette série » (geste `serie_comptee`). **D-S2** : `hors_calcul` est un champ de `CHAMPS_DU_RECORD` (une bascule retire les lignes du journal des records, comme un changement de charge ; le déclencheur `sets_efface_records` côté base est à Claude.ai) |
| `unilateral` | boolean | **`v2_131`** (242) — NOT NULL, défaut `false`. **Posée, inutilisée, à retirer** (décision du 05/11/2026) : l'app ne la lit ni ne l'écrit |

## `exercises` — 237 lignes

| Colonne | Type | Notes |
|---|---|---|
| `slug` | text NOT NULL | clé |
| `nom` | text NOT NULL | libellé affiché |
| `famille` | text NOT NULL | **niveau de repli** quand l'exercice seul est trop rare |
| `charge`, `mesure` | text NOT NULL | nature de la charge et de la mesure |
| `parent` | text | variante d'un exercice |
| `mouvement` | text | les frères (MOTEUR §13.6), `v2_053` |
| `muscles_primaires` | text[] NOT NULL | **pondération 1** dans le volume |
| `muscles_secondaires` | text[] NOT NULL | **pondération 0,5** |
| `muscles_stabilisateurs` | text[] NOT NULL DEFAULT `'{}'` | compte **0** au volume, ¼ pour le jeu et l'affichage des abdominaux (`v2_069`, REGLE-VOLUME §1 bis ; MOTEUR, delta du 13/12/2026) |
| `coef_pdc`, `masse_depart_kg`, `masse_depart_reglable` | | poids de corps et masse machine |
| `compte_tonnage` | boolean NOT NULL | `false` par défaut |

> **245 (D-C1, 05/11/2026) — les fonctions sociales comptent les séries par `serie_de_travail(type, reps, hors_calcul)`**, le miroir en base d'`estTravail` (`THModele.estTravail` : ni chauffe, ni dégressive, ni tentative à 0 rep, ni série « Non, ne compte pas »). Le filtre `coalesce(type_serie,'travail') = 'travail'` de `migrations-proposees/v2_082_groupe.sql` est périmé : la base fait foi (le fichier le dit en commentaire).
| `equipement` | text | signature de parc, pas de lieu |
| `actif` | boolean NOT NULL | |
| `proprietaire` | uuid | NULL = catalogue partagé ; sinon exercice personnel, effacé avec le compte |

## `routines` / `routine_exercises` — 10 et 78 lignes (07/10)

**La routine porte la structure, jamais les charges.** Les charges viennent du moteur.

`routines` : `user_id`, `nom` (1–60 car., unique par utilisateur parmi les non archivées),
`note`, `archivee_a`, **`rang`** (`v2_043`), **`dossier`** (`v2_057`).

> ⚠️ **L'archivage est abandonné** (`ECRAN-SAISIE-V1` §7 duodecies.1) : la suppression le
> remplace depuis le chantier 41. `archivee_a` reste en base mais **n'est plus écrite**.

`routine_exercises` : `routine_id`, `exercise_slug`, `rang` (unique par routine, ≥ 0),
**`zone`** (`v2_122`, 193-3 : NULL ou l'une des cinq clés de zone — la zone que la routine fixe à cet exercice ce jour-là),
`groupe_superset` (même mécanisme que `sets`), **`repos_cible_s`** (`v2_040` — repos
**prescrit**, 5 à 1800 s, **NULL = désactivé**).

> **`series` et `reps_visees` ont été retirées de `routine_exercises` le 06/10/2026 (`v2_059`).** `routine_sets`
> porte une ligne par série : c'est la seule source de la structure d'une routine (`CADRAGE-V2` §2 undecies).

## Autres tables

`profiles` (5) · `body_weight_log` (117) · `exercise_alias` (255) ·
`user_exercise_model` (59, un seul calcul du 23/08, **append-only par doctrine**) ·
`records`, `blocs`, `modes_exercice` : voir leurs sections · `sbd_profiles` (4) et `workout_sessions` (891)
(**archive v1, en lecture seule depuis `v2_064`**).

`body_weight_log` (246) : `UNIQUE (user_id, date)` (`body_weight_log_une_par_jour`), `CHECK 20 < poids_kg < 400`, `source` texte libre (`app`, `import_hevy`, …). **`masse_grasse_pct` est facultative** : depuis le 17/12/2026 (carnet corporel, étape 1) la feuille de pesée la saisit et la liste des pesées l'affiche, sans commentaire du coach ; l'import des mesures de Hevy ne lit toujours que le poids. Deux écrivains seulement : `enregistrerPesee` (la pesée saisie, un upsert qui fusionne) et `ajouterPesees` (l'import, un ajout seul, `ignoreDuplicates`).

## Delta du 18/12/2026 — le ménage de la base (v2_166, décision d'Aurélien)

Appliqué le 18/12/2026 sur accord d'Aurélien (carte, puis exécution dans l'éditeur SQL), après copie des données dans le schéma fermé `sauvegarde_20261218` (aucun accès API, RLS sans règle ; **purge prévue le 18/01/2027**, `DROP SCHEMA sauvegarde_20261218 CASCADE` sur une carte). Les lignes plus haut décrivent la base AVANT ce ménage.

- **Tables supprimées (6)** : `public.workout_sessions` (891 séances v1), `public.sbd_profiles` (4), `archive.leaderboard_snapshots` (69), `archive.bug_reports` (1), `archive.muscle_badges` (0), `archive.waitlist` (0). Aucune ne servait à `v2/` ; leurs règles RLS, index et clés sont partis avec elles. `delete_user_complete_data` ne cite plus les deux tables v1 (le reste de la fonction est inchangé).
- **Colonnes de `profiles` supprimées (7)** : `consent_health`, `consent_menstrual`, `is_menstrual_active` (0 vrai sur 14), `mode_entrainement`, `unites`, `niveau_declare`, `jours_vises` (leurs contraintes `profiles_mode_ok`, `profiles_unites_ok`, `profiles_niveau_ok` avec elles). Aucune donnée de santé ne reste en base.
- **Gardées exprès** : `modes_exercice` (vide, mais lue et écrite par `donnees.js`, `attente.js`, le moteur et le plan : le plan du 12/12 la disait « jamais écrite », c'est faux), `profiles.friend_code` et `visibility_*` (lues par la vue `public_profiles`), `sessions.fc_moyenne/fc_max/calories`, `activites_habituelles`, `titre_actif`, `ornement_actif`, `last_login`, `entrainement_depuis`.
- **Retour arrière** : `sauvegarde_20261218` (données), structure relevée dans `migrations/menage-base-v2_166/3-retour-arriere-ddl.md` du dossier du projet, texte de l'ancienne fonction dans `sauvegarde_20261218.fonction_delete_user`.
- Les tests et bancs qui citent encore `mode_entrainement`, `niveau_declare`, `jours_vises` ou `unites` dans leurs DONNÉES de test ne lisent pas la base : ils ne cassent pas, et se nettoient avec la passe « code mort » d'avant la sortie.

## Delta du 23/12/2026 — une routine s'écrit en une fois (v2_182, accord d'Aurélien)

- **`routine_etat`** rend la routine et sa VERSION, l'empreinte de ses exercices et de leurs séries (calculée, aucune colonne en plus). L'app la renvoie en écrivant : si la routine a changé entre-temps, rien n'est écrit et l'état courant revient.
- **`routine_enregistrer`** : champs, exercices, supersets et séries dans UNE transaction. **`routines_ranger`** range la bibliothèque. Les trois s'exécutent avec les droits de l'appelant (les règles d'accès des tables s'appliquent).
- L'app n'écrit plus `routine_sets` directement, ni `routine_exercises` (sauf une réponse du chantier 26 encore dans la file d'un téléphone, `majExercice`). Restent en écriture directe sur `routines` : le nom du dossier et la suppression.
