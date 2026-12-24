# Rien de ce que la personne a écrit ne disparaît en silence

Complète : ECRAN-SAISIE-V1.md (§7 octodecies), ECRAN-PROFIL-V1.md (les feuilles du Profil).

**Le constat** (vu une fois en ligne : une note et une charge écrites dans l'éditeur, puis « Retour »). Rejoué sur l'app réelle : « Retour » et le retour
d'Android gardent le brouillon sur le téléphone, comme prévu. Trois choses le faisaient disparaître, ou croire perdu :

1. le téléphone n'avait qu'UNE case : modifier, enregistrer ou supprimer une autre routine effaçait le brouillon sans un mot ;
2. le rappel « Routine en cours d'édition » passait en dernier, caché derrière « N autres à faire › » ; la carte et la fiche de la routine montraient
   l'ancienne version sans le dire ;
3. les feuilles (taille, objectif, pesée, mensurations, nom d'une copie, commentaire, « Ma salle »…) jetaient la saisie sur « Fermer », sur le retour
   du téléphone et au toucher à côté.

## La règle

- **Un brouillon par routine.** Le disque porte `{ brouillons: [entrée, …] }`, le plus récent d'abord (`Routines.garderLeBrouillon`,
  `retirerLeBrouillon`, `brouillonReprenable`, `brouillonsASignaler`). Ce qu'une version d'avant a écrit se lit comme une liste d'une entrée. Enregistrer,
  supprimer et abandonner n'effacent que le leur. Un brouillon dont la routine a disparu de la liste s'ouvre quand même. La note d'un exercice de
  la routine va sur le disque à chaque lettre, comme une charge.
- **Il se voit.** Une carte « À faire » par brouillon, en tête de la liste ; « Modifiée, pas enregistrée » sur la carte de la routine ; dans sa
  fiche : « Tes modifications ne sont pas enregistrées. « Modifier » les retrouve. »
- **Une feuille prévient.** « Fermer », le retour du téléphone et le toucher à côté passent par `retenirLaSaisie` : si quelque chose a été saisi, le premier
  garde la feuille et dit « Ce que tu viens de saisir n'est pas gardé. Ferme encore une fois pour l'abandonner. », le second ferme (le motif de
  « Réorganiser »). « Annuler » et « Valider » sont des réponses : aucune question. Une recherche, un champ vide et un champ gardé à chaque lettre
  (`data-garde`) ne comptent pas.

**Vu, sans rien changer** : le questionnaire, « Parler au coach », l'import, le message à l'équipe, la note et la fin d'une séance, la correction d'une séance
gardent déjà la saisie.

Tests : `tests/unit/v2-rien-d-ecrit-ne-disparait.test.js`, banc `routines-ecran.js`.
