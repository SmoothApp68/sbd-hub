# « Parler au coach » : « plus » ne part jamais sans le mot qui lui donne son sens

Complète : ECRAN-SAISIE-V1.md (§3.10 quinquies, « Parler au coach »).

**Le défaut** (relecture de la nuit, MED-3) : « j'ai plus envie de tractions » partait « j ai plus de tractions », la demande contraire. Le vocabulaire connaissait « plus », pas « envie ».

- **Les mots** : aimer, préférer, ne plus supporter, et ce qui se compare avec « plus » entrent dans `MOTS_DE_DEMANDE`. « Me gave », « me saoule » deviennent « me deplait » ;
  « je me gave » (l'assiette) reste sur le téléphone.
- **La règle** (`plusSansSonMot`) : si le mot juste avant ou juste après « plus » est inconnu, la phrase ne part pas. L'app demande, sans IA : « Tu en veux davantage, ou tu n'en veux
  plus ? Redis-le-moi avec « ajoute » ou « enlève ». » (`Parler.repliLocal`). « Le plus … », « de plus » et « plus gros » se lisent sans ce mot. Ni « encore plus », « toujours plus », « aussi plus », « bien plus », « un peu plus », « beaucoup plus » (CEC-1), qui disent toujours davantage.
- **Hors de cette règle** : « Demander au coach », où la question porte sur une consigne et n'écrit rien ; ses mots en plus viennent du même vocabulaire.
- **Limite** : la réponse du vrai modèle n'a pas été essayée. Une tournure rare avec « plus » fait redire une phrase qui aurait été comprise : c'est le côté sûr.

**« Demander au coach », des mots courants en plus** (NEC-4) : « prendre », « place »… restent dans la question. « Le même poids », « ce poids » partent « charge » : le mot « poids »
ne part toujours jamais, et « mon poids » reste la personne.

Tests : `tests/unit/v2-parler-sens-garde.test.js`, `tests/unit/v2-demander-epure.test.js`.
