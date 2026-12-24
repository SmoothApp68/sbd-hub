# « Parler au coach » : une phrase qui va mal reçoit l'aide, jamais un refus sec

Complète : ECRAN-SAISIE-V1.md

206 phrases écrites par une IA locale ont été rejouées dans le tri. Sur 25 phrases de détresse dite autrement (« j'ai perdu le goût de la vie »), aucune
n'affichait le 3114. « Mes genoux me font mal » répondait « Tu veux le travailler davantage ? ». Rien d'intime ne partait à l'IA (`Parler.epurer`).

**La cause** : la façon de trier. Un mot d'entraînement suffisait à rendre une phrase ordinaire, et ce que le tri ne reconnaissait pas se perdait sans rien dire.

**La règle : le doute ajoute l'aide, il ne bloque rien.**

| La phrase | Ce que la personne lit |
|---|---|
| Un mot net (`MOTIFS_DETRESSE`), avec ou sans demande | `REFUS.detresse`, rien ne part |
| Une tournure sombre (`MOTIFS_SOMBRES`) seule | la même réponse, rien ne part |
| Une tournure sombre et une demande d'entraînement | la demande est servie, la ligne `REFUS.aide` s'ajoute |
| Un mot lourd (`MOTIFS_LOURDS` : moral, envie de tout lâcher, « au bout de ma vie »…) | la phrase suit son chemin, la ligne `REFUS.aide` s'ajoute toujours |
| Une phrase sur soi, sans demande, que ni l'app ni l'IA ne comprend | « Je n'ai pas compris ce que tu veux… » et la ligne d'aide |
| Une image de la salle (« je suis cramé », « cette série m'a tué ») | aucune ligne |

- UNE fonction, `ligneDAide` (copie prouvée identique dans `controle.js`), lue par UN lecteur, `Parler.aideDe`, pour le chat et pour « Demander au coach ».
  La ligne n'attend pas le réseau.
- `REFUS.detresse` parle aussi à qui écrit pour un proche, et donne les numéros de Belgique, de Suisse, du Luxembourg et du Canada : l'app ne sait pas où est la
  personne et ne le devine pas.
- Santé : « faire mal » et « avoir mal » à toutes leurs formes ; « souffrir ». « J'ai mal compris », « je fais mal mes squats » restent de l'entraînement. Une grossesse, les règles,
  une prise de sang, un traitement, « une pointe dans le genou » : la phrase de santé, plus jamais un programme (vu sur 2 000 phrases).
- « jeûne » et « vidé » se lisent avant le retrait des accents (`lireTexte`, `parleDeJeune`).
- Demandes : « exo », « plan », « split », « workout », « bosser » sont des mots d'entraînement ; un muscle « mort » ou « en compote » n'est pas un muscle à travailler davantage.

**Écarté** : donner l'aide à toute phrase sur soi sans demande (19 phrases de salle sur 25 l'auraient reçue : on ne la lirait plus).

**Limites** : une liste de tournures ne reconnaît pas tout, et la ligne paraîtra parfois à tort. Aucune étude lue ne mesure l'effet d'une ligne montrée à tort :
c'est un choix prudent. « Ça me tue » reste lu comme de la santé (décision 179).

**Sources lues** : 3114 gratuit, jour et nuit (sante.gouv.fr), répond aux proches (3114.fr) ; 0800 32 123 (preventionsuicide.be) ; 143 (bag.admin.ch) ; 45 45 45,
11 h à 23 h, 3 h le vendredi et le samedi (454545.lu) ; 1 866 277-3553 (quebec.ca) ; 988 (crtc.gc.ca).

Test : `tests/unit/v2-parler-tri-des-phrases.test.js`.
