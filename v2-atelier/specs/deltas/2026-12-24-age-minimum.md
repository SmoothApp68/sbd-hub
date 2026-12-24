# L'âge minimum : une seule source

Complète : QUESTIONNAIRE-COACH-V2.md · ECRAN-PROFIL-V1.md

L'app est réservée aux 18 ans et plus (décidé le 13/12/2026), mais le Profil et le questionnaire acceptaient une date de naissance dès 10 ans.

- `Profil.AGE_MINIMUM` est le seul nombre ; `Profil.PHRASE_AGE_MINIMUM` la seule phrase, lue par la page Santé et par la saisie. La case de
  l'inscription est du HTML : un test compare.
- UNE fonction dit pourquoi une date est refusée, `Profil.refusDeNaissance` ; le Profil et le questionnaire la lisent.
- Elle ne juge que ce qu'on SAISIT. Une date déjà enregistrée de moins de 18 ans se lit comme avant : le compte n'est ni bloqué, ni
  prévenu, ni modifié ; la feuille du Profil accepte la même date et permet de la retirer ; le questionnaire ne la réécrit pas.

Test : `tests/unit/v2-age-minimum.test.js`.
