# La dernière page du film, en pleine taille

Complète : BILANS-V1.md · deltas/2026-12-26-le-film-net-sur-telephone.md

**Le fait** (26/12/2026, téléphone d'Aurélien) : le film joue à 59 images par seconde en 476 × 1008, juste sous les 17 ms par image. Agrandir tout le film le ferait saccader. Mais les bords du
disque de la dernière page se voient en escalier, alors que cette page ne bouge plus.

**La règle** (`v2/annee/lecteur.js`, `affinerLaFin`) :

1. Le film arrêté, les boutons s'affichent, puis sa seule image se redessine une fois avec plus de points : ceux de l'écran, au plus ceux de l'image partagée (1080 × 1920), et seulement ce
   que l'appareil dessine en un quart de seconde d'après l'essai de vitesse. Un téléphone lent gagne donc moins, et ne se bloque pas.
2. Tout ce qui fait rebouger l'image (le doigt, « Revoir », l'écran qui tourne) passe par `tailleDuFilm` : la taille du film revient avant le dessin. Le doigt levé, la pleine taille revient.
3. Retailler vide la toile : chaque changement de taille est suivi d'un dessin avant que l'écran ne se rafraîchisse.
4. Mouvement réduit : rien ne change, l'image y est déjà à la finesse 2.

Le lien d'essai écrit aussi la taille de cette page (« fin 984 × 2106 »).

Tests : `tests/banc/film-annee.js`, téléphones simulés : un bon, un moyen ; le doigt, un simple toucher, « Revoir », et jamais une image vide.
