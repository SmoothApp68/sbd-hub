# Une seule chauffe hors barre, à 9 reps et plus

Complète : MOTEUR-PROGRESSION-V2.md §9.15 · §9.41

**Le constat (23/12/2026).** Le nombre de chauffes venait des kilos, une marche par tranche de 40 kg, jamais de la difficulté. Une presse à 200 kg × 10
recevait quatre chauffes (65 × 6, 95 × 6, 120 × 3, 150 × 3), environ 9 minutes : plus qu'un squat à 100 kg × 5.

**La règle (oui d'Aurélien, 23/12/2026 ; remplace, pour ce cas seulement, ses règles du 04/11 et du 20/11).** Quand le coach choisit le nombre, un exercice hors
barre (machine, Smith, poulie, haltères) visé à 9 reps ou plus reçoit UNE chauffe : 70 % au plus de la charge du jour, au cran du dessous.

| Cas | Avant | Maintenant |
|---|---|---|
| Presse 200 kg × 10 | 65 · 95 · 120 · 150 | 140 × 3 |
| Machine 100 kg × 12 | 50 · 75 | 70 × 3 |
| Haltères 30 kg × 10 | 14 · 22 | 20 × 3 |
| Presse 200 kg × 8 | quatre chauffes, la dernière à 160 | inchangé |
| Squat 135 kg × 10, toute barre | 20 · 70 · 100 | inchangé |
| Des lignes de chauffe posées par la personne | son nombre | inchangé |

- **Pour tout le monde** : le programme du coach, la carte proposée, l'objectif Forme et « + Chauffe » lisent la même fonction (`Moteur.monteeDeChauffe`, I185).
- **En vouloir plus** : « + Chauffe » en ajoute une à mi-chemin de la charge de travail (200 kg : 140, puis 170). Des lignes écrites dans la routine gardent leur nombre.
- **Une charge jamais faite, ou bien plus lourde que d'habitude** : la chauffe suit la charge du jour (250 kg tapés au lieu de 200 : 175). Pas de marche de plus : aucun essai
  ne teste ce saut, et ici la chauffe reste sous la charge habituelle. Pendant la recherche de charge, elle suit la charge de départ.
- **Un muscle déjà échauffé** : toujours rien hors barre. **Reps inconnues** : la montée d'avant, on ne devine pas (pendant la recherche de charge, elles sont connues : celles que la ligne montre).
- **« C'est mon maximum » (Q40)** : même chauffe. Le « Pourquoi » ne dit plus « Ton temps est compté » d'une chauffe que tout le monde a ; il le dit encore à la barre.
- **Le « Pourquoi »** d'une chauffe seule : « Tes séries visent 10 reps : une seule chauffe, à 140 kg, 70 % de 200 kg. « + Chauffe » en ajoute une. »

**Ce que la science montre, et ce qu'elle ne montre pas.** Enes 2025 (texte entier) : 29 pratiquants entraînés, presse et couché guidé, quatre séries de 10 à l'échec ; 0, 1 (75 %)
ou 2 chauffes (55 puis 75 %), aucune différence nette de performance. L'essai ne dit rien de la barre libre, du lourd ni des débutants. **Pour les haltères, la poulie et les
débutants, c'est donc une convention [K]**, comme la part de 70 % et la frontière de 9 reps (celle de `Modele.COUPURES_DE_REPS`). Les coachs lus sont partagés entre « le premier
exercice seulement » et « chaque gros mouvement » ; aucun ne demande quatre marches à la machine. L'app ne dit pas que la chauffe protège, ni qu'une seule est « la bonne ».

**Mesuré** (programmes construits, but Muscle, 60 min) : 6,2 chauffes par séance avant, 4,3 maintenant, environ 4 minutes de moins. Détail : cours M13 §3 et §6.

**I323** : hors barre à 9 reps et plus, la proposition et la demande ont une chauffe chargée au plus. I245 (« la dernière selon la zone ») ne juge pas cette chauffe, I248 la borne.

Test : `tests/unit/v2-une-chauffe-hors-barre.test.js`.
