# Une notification n'attend plus la fin de la veille (27/12/2026)

Complète : SOCIAL-V1.md

**Constat.** En urgence `normal`, une notification peut attendre que le téléphone sorte de veille (Firebase, « Set and manage Android message priority »), et
au bout d'une heure de garde elle est jetée. Ce n'était PAS la cause de la notification jamais vue ce jour-là : la seconde est partie vers un téléphone en
main. Rejouée sur un téléphone simulé en veille forcée, même `high` a attendu la fin de la veille. Suite : `2026-12-27-essayer-une-notification.md`.

**Règle.** Le pont (`functions/api/push.js`) envoie tout en urgence `high`. Firebase la réserve aux messages que la personne voit, et peut la baisser si
rien ne s'affiche : c'est le cas de tous nos types, le service worker affiche toujours. Un futur envoi sans affichage ne devra pas passer par là.

**Ce qui ne change pas.** Les réglages, les heures calmes et le regroupement restent décidés par la base avant l'envoi. La garde reste d'une heure (une journée
pour le film) : plus longue, une notification du soir pourrait sonner la nuit, quand le téléphone retrouve le réseau.

Test : `tests/unit/v2-push.test.js`.
