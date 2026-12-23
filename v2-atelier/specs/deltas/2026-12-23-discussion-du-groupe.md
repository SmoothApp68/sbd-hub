# La discussion du groupe de séance (23/12/2026)

Complète : SOCIAL-V1.md

Décision d'Aurélien (23/12/2026, maquette validée) : les messages du groupe se lisent dans une discussion, comme sur Messenger. Elle remplace, au §7 et
au §7.1, « une ligne discrète en haut de la séance » et la rangée de messages tout faits de la carte. Pendant une séance à plusieurs seulement : pas de
messages privés entre amis.

- **La carte** : un seul bouton « Discussion · lea : Ça marche », avec le nombre de messages non lus. Hauteur fixe. Rien ne s'ouvre tout seul.
- **L'écran** : plein écran, sans route ; le retour d'Android et « ← Ma séance » ramènent à la série où l'on était. Relu toutes les 5 s quand il est ouvert ;
  le champ n'est jamais recréé pendant qu'on écrit. Accessible aussi depuis Séances tant que les autres s'entraînent.
- **Le repos** reste en haut, en une ligne qui ramène à la séance quand on la touche ; il sonne comme d'habitude. Si le coach attend une réponse de réserve,
  la ligne le dit.
- **Muet** cache l'aperçu et le nombre de non lus. Un message n'envoie aucune notification.
- **Supprimer** : le sien, pour tout le monde. **Signaler** : celui d'un autre ; la base en copie le texte (`signalements.message_texte`), gardé un an au plus.
  « Bloquer » vient après l'envoi du signalement et dit qu'on quitte aussi le groupe.
- **Qui rejoint** ne lit que ce qui s'écrit après son arrivée. **Qui part** ne lit plus rien ; ses messages restent aux autres.
- **Effacement** : 24 h après la fin de la dernière séance, à l'heure (tâche `groupe-entretien`), ou dès que tous ont fermé le récap.
- **Sans réseau** : la file du §7.3, inchangée ; la bulle dit « En attente du réseau », la carte « 1 message partira au retour du réseau. »

Base : `v2_187_discussion_du_groupe.sql`. Sans elle, l'écran marche mais n'offre ni « Supprimer » ni « Signaler » (le message n'a pas d'identifiant).
