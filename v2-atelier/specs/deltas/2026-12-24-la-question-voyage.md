# La question voyage avec la correction, et la fenêtre ne promet que ce qui est gardé

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md

Suite de `2026-12-24-ce-qui-attend-encore.md` (relecture C47).

1. **La question posée sur une correction se garde avec elle** (`seance.questions` dans le brouillon, `questionsDesCorrections`). Relue, elle
   attend sa réponse telle quelle ; retapée, elle se refait. Avant : après « Quitter », la séance rouverte avant l'historique du compte n'avait
   plus de meilleur auquel comparer 180 kg, donc plus de question, et 180 s'écrivait seul.
2. **Une correction relue sans question ne se règle pas tant que l'historique du compte n'est pas lu** (`premiereLecture`). « Terminer » la
   règle quand même : la saisie ne dépend jamais du réseau, comme un ✓ à ce moment-là.
3. **`garderLaPageDeFin` rend ce que le téléphone a refusé d'écrire.** La fenêtre de « Quitter » ne le compte plus parmi ce qu'elle garde et le
   dit : « Pas assez de place ici pour 1 photo : elle ne sera pas gardée. » Une vidéo trop lourde n'emporte plus les photos avec elle.

Tests : `tests/unit/v2-une-porte-pour-quitter.test.js` (C47-1, C47-2).
