# L'annuaire des salles

Complète : SOCIAL-V1.md

Décidé par Aurélien le 24/12/2026 (« Oui, comme sur la maquette », salle montrée aux amis mutuels). Base : v2_193.

## À quoi ça sert
« Basic fit », « Basic-Fit Issenheim » et « basic fit issenheim » sont la même salle. La personne la choisit dans une liste, et ses amis mutuels peuvent la lire.

## La liste
- Recensement des équipements sportifs (Data ES, ministère des Sports, Licence Ouverte 2.0), servi par l'app : `v2/salles/france.json`, fait par `v2-atelier/outils/`. La source et la date sont écrites sous la liste et dans la page des données.
- Une salle absente s'ajoute (nom et ville, jamais d'adresse) : tout le monde la voit tout de suite, avec « à confirmer ». Personne ne lit qui l'a ajoutée.
- Un signalement « chez quelqu'un » la cache aussitôt pour tous. C'est voulu : cacher une vraie salle se répare, montrer un domicile non. La rendre : `UPDATE salles_ajoutees SET cachee_le = NULL WHERE id = …`.

## Le choix, à la fin d'une séance
- `sessions.salle` reste le texte de la personne. Ce qu'il désigne vit dans `salles_perso`, une ligne par texte. Une seule lecture : `THSalles.identite`.
- « Chez moi » n'a ni adresse ni ville. Un ami lit « Home gym de X ».
- « C'est la même salle ? » se demande pour un texte d'avant qui partage un vrai mot avec la salle choisie. Rien ne se rattache tout seul.
- « Noter « X » » garde le texte libre, pour soi seul, sans réseau. Exception dite à l'écran : un texte qui porte le nom d'une salle déjà choisie (« chez moi ») désigne cette salle, donc « Visible de tes amis mutuels ». « Ne rien mettre » reste possible.
- Aucune charge n'en dépend. « Ma salle » du Profil (crans, barres, haltères) est une autre notion.

## Qui voit quoi
| | Moi | Ami mutuel | Abonné simple, inconnu |
|---|---|---|---|
| Salle choisie, séance partagée d'après le choix | oui | oui | non |
| Séance d'avant le choix, même rattachée | oui | non | non |
| Texte noté pour soi | oui | non | non |
| Séance masquée | oui | non | non |

## La position
Demandée une fois, seulement si la personne touche « Autour de moi ». Elle trie la liste sur le téléphone ; elle n'est ni gardée ni envoyée. Refusée, la recherche par nom suffit.
