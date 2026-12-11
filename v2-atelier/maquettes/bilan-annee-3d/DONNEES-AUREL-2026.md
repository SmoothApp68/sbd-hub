# Bilan 2026 d'aurel_br — vraies données (base lue le 11/12/2026 à 10 h 30, arrêtées au 11/12)
Séries de travail = type travail/test/recul/echec, hors_calcul exclu, date = sessions.debut.

1. Ouverture : « 2026 » à la craie, 1,5 s, puis enchaîne.
2. Tonnes : 2 595 t (charge × reps, charges > 0). Objet : aucun objet modélisé ne tient dans 4–10 exemplaires
   (Boeing 747 180 t → 14,4). TGV Duplex 380 t (≈ 7) est proposé mais pas modélisé. Montrer « ≈ 14 Boeing 747 »
   (« un Boeing 747 à vide ≈ 180 t ») avec autant d'avions que la scène peut en poser proprement.
   Pas de ligne « En 2025 » (proposition en attente : retirée).
3. Muscle (part des tonnes par famille, muscles primaires, tonnage partagé à parts égales entre primaires) :
   Jambes 57 % · Pectoraux 18 % · Dos 13 % · Épaules 6 % · Bras 5 % · Abdos 0 %
   (jambes = quadriceps 582 t, mollets 310, adducteurs 170, ischios 170, fessiers 134, abducteurs 98 ; presse à cuisses jusqu'à 306 kg).
   Écran : « Jambes 57 % de ce que tu as soulevé », « puis pectoraux 18 %, dos 13 % ».
4. Ce qui a le plus avancé : Développé militaire (barre) 47,5 → 57,5 kg × 8, +10 kg ; « 7 sept. 2025 → 15 oct. »
   (règle : ordre des priorités du profil = jambes [muscle, ignoré], tractions [pas de charge], développé militaire barre).
   Variante BARRE : barre chargée à 47,5 (20 + 2 × 13,75 → 10 + 2,5 + 1,25 de chaque côté), puis + 5 de chaque côté.
5. Charge (écran validé) : la règle des priorités donne TRACTIONS (≥ 10 séries) → variante poids du corps :
   « Ton meilleur enchaînement » / « 9 tractions » / « d'affilée, sur une série de travail » ; « En 2025 : 10 tractions »
   (baisse → le fait, sans mention dorée ; tableau à craie : rangée 2025 = 10 bâtons, 2026 = 9).
   Pour info : soulevé de terre 170 kg en 2026 (160 en 2025), squat 145 (140), couché 140 (140).
6. Médailles : 412 (séries de 2026 qui ont battu au moins un record, toutes familles, journal `records`).
   Mises en avant (ordre, en sautant tractions [écran charge] ET développé militaire [écran avancé]) :
   Développé couché (barre) « 115 kg × 8 » le 17 nov. ; Squat (barre) « 137,5 kg × 4 » le 8 déc. ;
   Soulevé de terre (barre) « 165 kg × 6 » le 13 nov.
7. Plaque : « 2026 » ; « 2 595 t » / « ≈ 14 Boeing 747 » ; « Tractions d'affilée » / « 9 » ; « 412 médailles » ; TRAINHUB en haut, « @aurel_br » en bas.

## Décisions d'Aurélien (11/12, 10 h 51) — remplacent les points 3, 5, 6 et 7 ci-dessus
- Muscle = part des SÉRIES DE TRAVAIL (plus les tonnes) : Jambes 36 % · Pectoraux 19 % · Dos 16 % · Épaules 12 % · Bras 11 % · Abdos 6 %.
  Texte : « Jambes » / « 36 % » / « de tes séries de travail » ; « puis pectoraux 19 %, dos 16 % ».
- Charge = si l'exercice prioritaire n'a pas progressé, on passe au suivant qui a progressé. Tractions (9 < 10), développé militaire
  (70 < 72,5), couché (140 = 140) n'ont pas progressé → SQUAT (barre) : « Ta charge la plus lourde » / « 145 kg » / « au squat, sur une
  série de travail » ; « En 2025 : 140 kg » puis doré « La plus lourde de ta vie. » Variante BARRE (barre chargée à 140 comme en 2025 :
  20 + 2 × 60 = 25+25+10 par côté, puis + 2,5 de chaque côté).
- Avancé inchangé (développé militaire 47,5 → 57,5 kg × 8).
- Médailles : 412 ; mises en avant (en sautant squat [charge] et développé militaire [avancé]) : Développé couché (barre) « 115 kg × 8 »
  le 17 nov. ; Soulevé de terre (barre) « 165 kg × 6 » le 13 nov. ; Développé incliné (haltères) « 88 kg × 10 » le 7 déc. · sur 12 mois.
- Plaque : « 2 595 t » / « ≈ 14 Boeing 747 » ; « Squat » / « 145 kg » ; « 412 médailles » ; @aurel_br.
- Ordre de la séquence : ouverture, tonnes, muscle, avancé, médailles, charge, plaque.

## Salle (profiles.ma_salle, 11/12)
Basic-Fit : disques_absents = [25, 15, 1, 0.5, 0.25] → disques disponibles 20, 10, 5, 2.5, 1.25 ; haltères pas 2, max 50 kg ; barre 20 kg.
La scène lit ce jeu de disques (DISQUES_SALLE) : squat 140 → 145 = 20+20+20 puis +2,5 ; développé militaire 47,5 → 57,5 = 10+2,5+1,25 → 10+5+2,5+1,25.
