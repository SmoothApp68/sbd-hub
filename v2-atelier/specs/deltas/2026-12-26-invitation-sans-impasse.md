# L'écran de connexion d'un invité a son bouton « Créer un compte »

Complète : ECRAN-PROFIL-V1.md

**Le défaut** (26/12/2026, vu sur l'app Android avec un compte neuf). Une personne invitée qui rouvre l'app avant d'avoir fini arrive sur la connexion. Le bandeau y dit
« crée ton compte », mais le seul bouton qui y mène est tout en bas : à 360 × 640, il commence 10 px au-dessus du bord de l'écran. Elle croit être bloquée.

**La règle.** Un texte qui propose un geste porte son bouton. Sur la connexion, le bandeau de l'invitation valable a « Créer un compte » ; à l'inscription, il dit seulement que
l'invitation attend. Le bouton du bas ne change pas. Une invitation périmée ou absente n'a pas de bandeau, donc pas de bouton.

UN geste, `versLInscription` (`app.js`), lu par la page d'arrivée et par le bandeau. Test : `tests/banc/arrivee-ecran.js`, scénario « l'app installée rouverte ».
