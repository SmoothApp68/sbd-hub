# La liste d'attente demande l'objectif (30/12/2026)

Complète : ECRAN-PROFIL-V1.md

Aurélien veut plusieurs testeurs de chaque profil, et rien ne disait pourquoi la personne s'entraîne. Une question de plus, donc six avec le téléphone, toutes obligatoires (son choix, 30/12).

| « Ton objectif principal ? » | Clé, celle de l'app |
|---|---|
| Prendre du muscle | muscle |
| Gagner en force | force |
| Les deux | les_deux |
| Être en forme | forme |
| Poids du corps, figures | calisthenie |

- Les mots sont ceux de quelqu'un qui arrive d'Instagram, pas ceux du questionnaire. Une seule réponse, on change d'avis en touchant une autre.
- « Où tu notes tes séances ? » RESTE : elle dit d'avance qui peut essayer l'import de Hevy ou Strong. Facultative est écarté : un vide ne se lit pas.
- L'objectif n'est ni du poids ni de la santé : « Être en forme », jamais « santé ».
- Base (v2_213, posée le 30/12 avant le code) : une colonne `objectif`, vide pour qui vient d'une page restée en cache ; `/api/liste` n'envoie alors pas `p_objectif`, et la base prend l'ancienne fonction. Celle-ci partira avec un prochain lot.
- Le vide sous l'e-mail (40 px au lieu de 16) tenait la place d'un message absent : une note vide ne prend plus de place, le message pousse le reste.
- La page Confidentialité (publique et dans l'app) liste l'objectif.
