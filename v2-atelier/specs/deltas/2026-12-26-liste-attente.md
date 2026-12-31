# La liste d'attente des futurs testeurs (26/12/2026)

Complète : ECRAN-PROFIL-V1.md

Tant que l'inscription est fermée, la page d'arrivée propose « Rejoindre la liste ». Aurélien choisit les testeurs d'après les réponses.

| Lien ouvert | Ce que la page montre |
|---|---|
| Lien général, sans invitation | « Rejoindre la liste » (bouton principal), puis « Demande-lui une invitation » |
| Invitation morte ou pas lue | son mot d'abord, la liste en second |
| Invitation valable, ou inscription ouverte | « Créer un compte », pas de liste |

- Demandé : téléphone, e-mail, objectif (30/12, `2026-12-30-liste-attente-objectif.md`), ancienneté (les choix du questionnaire), séances par semaine, outil de notes, 18 ans ou plus (jamais coché d'avance). Rien sur le poids ni la santé.
- La promesse, la même partout (27/12, oui d'Aurélien) : un message si la personne est invitée, un à l'ouverture à tous ; les textes : formulaire, écran « Tu es sur la liste », Confidentialité (app et page publique).
- Aucun e-mail de confirmation : le quota d'envoi est celui des codes d'inscription. L'adresse se relit et se corrige à l'écran.
- Une adresse déjà inscrite donne le même écran qu'une neuve.
- La base (v2_200) : table fermée à tous, deux fonctions, et seules les valeurs proposées à l'écran. Une adresse ne change que depuis l'écran qui l'a inscrite (sa clé) : sinon rien ne bouge et l'écran est le même. Clé perdue : par l'adresse de contact.
- Robots : 500 inscriptions par heure, 5000 au total, avec une phrase différente pour chaque borne et la saisie gardée à l'écran. Le champ piège est RETIRÉ (31/12, `2026-12-31-liste-sans-champ-cache.md`) ; le test anti-robot de Cloudflare le remplace (`2026-12-30-liste-attente-anti-robot.md`).
- En cas d'abus : le test anti-robot de Cloudflare (gratuit) se branche par une fonction serveur qui vérifie le jeton puis appelle la base, l'appel direct sans compte étant alors retiré. Il demande une clé secrète posée par Aurélien.
- Effacement : une tâche quotidienne de la base efface ce qui a plus de 12 mois ; à l'ouverture à tous, chaque adresse reçoit le message promis, puis la liste entière se vide à la main.
