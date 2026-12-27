# Une notification n'attend plus la fin de la veille (27/12/2026)

Complète : SOCIAL-V1.md

**Constat.** Une notification acceptée par Google n'a pas été vue sur le téléphone. Elle partait en urgence `normal`, avec une heure de garde.
D'après la documentation de Firebase (« Set and manage Android message priority »), une priorité normale peut attendre que le téléphone sorte de veille,
une priorité haute est livrée tout de suite. Une heure de veille suffit donc à jeter la notification sans que personne ne le sache. C'est la cause la
plus probable, pas une cause prouvée : le pont sait que Google a accepté, jamais que le téléphone a affiché.

**Règle.** Le pont (`functions/api/push.js`) envoie tout en urgence `high`. Firebase la réserve aux messages que la personne voit, et peut la baisser si
rien ne s'affiche : c'est le cas de tous nos types, le service worker affiche toujours. Un futur envoi sans affichage ne devra pas passer par là.

**Ce qui ne change pas.** Les réglages, les heures calmes et le regroupement restent décidés par la base avant l'envoi. La garde reste d'une heure (une journée
pour le film) : plus longue, une notification du soir pourrait sonner la nuit, quand le téléphone retrouve le réseau.

Test : `tests/unit/v2-push.test.js`.
