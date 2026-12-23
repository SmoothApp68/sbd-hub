# L'ordre des remplaçants, et « Machine prise » en 5 lignes

Complète : MOTEUR-PROGRESSION-V2.md

Remplace, dans §9.19, « Un frère : {nom} », « Pas de frère au catalogue pour cet exercice. » et l'ordre alphabétique des exercices jamais faits.

**Constaté** (revue des écrans, M59 et M60) : « Je n'en veux pas » sur le rowing à la barre donnait le rowing aux anneaux ; « Machine prise »
sur le développé couché listait plus de 40 lignes « Un frère : … » par ordre alphabétique.

**L'ordre**, une seule fonction (`Seance.exercicesProposes`, rang `Generateur.rangDuRemplacant`), lue par « Remplacer », « Je n'en veux pas »,
« Machine prise » et « Changer un accessoire ». Inchangé : déjà dans la séance à la fin, l'habitude, l'historique, le matériel de la personne,
les écartés tout à la fin. Pour un exercice JAMAIS fait, ensuite :

1. le poste libre (« Machine prise » seulement) : la même barre, la même poulie, le même Smith ou une variante de la même machine passent après ;
2. la préférence de la fiche du but (Force : la barre) ;
3. ce qui se charge avant les anneaux, les sangles et les élastiques, à la place d'un exercice chargé ; en calisthénie, le poids du corps d'abord
   à la place d'un exercice au poids du corps ;
4. la liste du coach (`MOTIFS`, celle qui construit les programmes), l'échelle du débutant d'abord (machines, puis haltères, puis barre) ;
5. le même exercice avec un autre matériel, puis le matériel, le muscle étiré, le nom.

**C'est une convention de l'app.** Aucune étude ne donne un ordre de remplacement. Ce qui l'appuie : chez Fitbod, 6 remplacements sur 10
gardent le muscle et ne changent que le matériel (données d'avril à juin 2026) ; les coachs de BioLayne et de TrainHeroic gardent le mouvement
et prennent le matériel libre. « Même matériel d'abord » a été essayé et écarté : le militaire donnait le Bradford, le couché le couché au sol.

**La feuille** : « Le même mouvement », les noms seuls, 5 visibles, puis « Voir tout (N) ». Un exercice déjà prévu dans la séance ou la routine
n'est jamais parmi les visibles (on le ferait deux fois) ; « Voir tout » le montre, « déjà prévu ». Il ne paraît pas dans « Même famille ».
« Première fois ici » reste réservé à un exercice sans aucune séance. Sans autre exercice : « Aucun autre exercice du catalogue ne fait ce
mouvement. »

Test : `tests/unit/v2-remplacer-ordre-du-coach.test.js`.
