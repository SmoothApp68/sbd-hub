# Le social quand il ne répond pas, et le lien d'invitation avant connexion (23/12/2026)

Complète : SOCIAL-V1.md

Maquette validée par Aurélien le 23/12 (écrans 2 et 3).

- **Une lecture qui échoue dit la vraie raison.** Sans réseau : « Il faut le réseau pour voir … ». Le serveur a répondu une erreur :
  « Le fil ne répond pas pour l'instant. Ce n'est pas ton réseau. » (`Social.phraseNeRepondPas`). Dans les deux cas, « Réessayer » relit
  l'écran par sa route.
- **Le dernier fil lu reste.** Il est gardé sur l'appareil (`social-fil`, avec le compte à qui il appartient, sans les adresses des photos,
  qui expirent). Une relecture ratée ne l'efface pas : une ligne dit pourquoi il n'est pas à jour. Il part avec le compte.
- **Au retour du réseau** (ou de l'app au premier plan), l'écran social en panne se relit seul. Une feuille ouverte ne bouge pas.
- **Un lien d'invitation ouvert sans session** : l'écran d'entrée dit « leo t'invite ». La base (v2_186) ne rend sans session que le pseudo,
  et seulement si le lien est encore bon ; un lien servi, retiré ou expiré ne dit rien.
