# « 0 » en distance, un onglet touché pendant le rangement (23/12/2026)

Complète : ECRAN-SAISIE-V1.md

- **Une distance de 0 se refuse** (« Pas de 0 ici. »), à la sortie de la case ou au ✓ : pendant la frappe, « 0 » est le début de « 0,5 ». Avant, la
  case comptait pour vide et le ✓ enregistrait les chiffres gris de la dernière fois. Sur une série validée, la distance enregistrée ne
  bouge pas. 0 rep, 0 kg, 0 étage, 0 m de D+ et une pente à plat restent permis (`faits.refusDeBorne`, `BORNES_DES_COLONNES`).
- **Un onglet touché pendant « Réorganiser » ou « Ranger » ne perd plus l'ordre en silence** : le premier toucher le dit dans le pied, le
  second l'abandonne, comme le retour du téléphone (`ordreADire`, `ongletRetenu`).
- **Ranger ses routines montre la liste seule** : cartes du coach, « Parler au coach » et « Nouvelle routine » se cachent le temps du
  rangement. Chacune emmenait ailleurs avec un ordre pas encore enregistré.
