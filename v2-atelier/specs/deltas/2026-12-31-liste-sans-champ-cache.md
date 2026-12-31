# La liste d'attente n'a plus de champ caché (31/12/2026)

Complète : ECRAN-PROFIL-V1.md

**Ce qui s'est passé.** Essai d'Aurélien depuis le navigateur d'Instagram, le 31/12 : « Tu es sur la liste », et rien en base. Le formulaire avait un champ caché, qu'une personne ne remplit jamais et qu'un
robot remplit. Le téléphone l'a rempli tout seul. La base jette alors l'inscription en silence, et l'écran annonce une réussite.

**La preuve.** Le journal garde la taille de l'envoi : 328 octets, quand les réponses possibles avec ce champ vide en font 288 à 311. Ce qu'il contenait n'est pas connu.

**La règle.**
- Aucun champ caché dans un formulaire : on ne sait pas ce qu'un téléphone y écrit. Le tri des robots se fait par Cloudflare (`2026-12-30-liste-attente-anti-robot.md`), qui le dit quand il refuse.
- `/api/liste` envoie toujours `p_piege` vide, même si une page restée en cache le remplit : quelqu'un qui a passé l'anti-robot n'est jamais jeté en silence.
- « Tu es sur la liste » est alors toujours vrai : la base réussit seulement si cette adresse a sa ligne, neuve ou déjà là. Une adresse inscrite depuis un autre écran répond comme une neuve, sans être modifiée (v2_200, inchangé).

La base ne change pas : la branche du piège y reste, plus rien ne l'atteint par l'app. Elle partira avec le prochain lot.
