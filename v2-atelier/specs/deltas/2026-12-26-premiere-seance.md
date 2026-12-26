# La première séance d'un débutant (26/12/2026)

Complète : ECRAN-SAISIE-V1.md (§3 bis.2), ECRAN-PROFIL-V1.md (« Entraînement régulier ») et MOTEUR-PROGRESSION-V2.md (§9.51 quater, I198).

Quatre choses vues en jouant la première séance d'un compte neuf sur un téléphone simulé. Aucune charge ni aucune décision du coach ne change.

1. **« Je commence » reste « Je commence ».** La ligne « Entraînement régulier » du Profil propose les mêmes réponses que l'inscription (`Questionnaire.DEPUIS`) et montre `depuisDe(profil)`. « Je commence » écrit `anciennete = moins_1_an` et `historique_declare = debutant` ; une autre réponse efface ce second champ. `depuisDe` ne rend « Je commence » que tant que la durée est encore « moins d'un an » et que la personne est coachée en débutant : sinon le questionnaire repris remettait un ancien débutant au départ.
2. **La machine qui pèse déjà sans disque** (presse inclinée) : la première proposition dit « Sans disque, pour commencer. ». Il manquait le cas `vide` dans `raisonDuCalage`, qui tombait sur « Sans ta réponse, je garde cette charge. » avant toute question.
3. **La case EFFORT** garde une seule écriture, le signe puis les mots du bouton : « −2 », « −3+ », et pour les fourchettes de la recherche de charge « −3 à 5 », « −6 à 9 », « −10+ » (au lieu de « −3-5 »). Le signe reste : la même colonne porte aussi le RPE (§3 bis.2).
4. **Un volume sous une tonne s'écrit en kilos entiers** (`Modele.tonnesTexte` : « 45 kg », jamais « 0 t »), partout où un volume se lit. Les compteurs en tonnes des films (`tonnesValeur`, `tonnesNombre`) restent en tonnes.
