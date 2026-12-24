# « Parler au coach » : une phrase qui va mal reçoit l'aide, jamais un refus sec

Complète : ECRAN-SAISIE-V1.md

206 phrases écrites par une IA locale ont été rejouées dans le tri. Sur 25 phrases de détresse dite autrement (« j'ai perdu le goût de la vie »), aucune
n'affichait le 3114. « Mes genoux me font mal » répondait « Tu veux le travailler davantage ? ». Rien d'intime ne partait à l'IA (`Parler.epurer`).

**La cause** : la façon de trier. Un mot d'entraînement suffisait à rendre une phrase ordinaire, et ce que le tri ne reconnaissait pas se perdait sans rien dire.

**La règle : une phrase, un bouton, et le coach s'arrête là** (Aurélien, 24/12 : « Oui, le strict minimum »).

| La phrase | Ce que la personne voit |
|---|---|
| Un mot net (`MOTIFS_DETRESSE`), avec ou sans demande ; une tournure sombre (`MOTIFS_SOMBRES`) seule | la carte, rien ne part |
| Peut-être déjà fait (« j'ai avalé plein de cachets », `MOTIFS_URGENCE`) | la carte, le numéro d'urgence sur le bouton, rien ne part |
| Une tournure sombre ou un mot lourd (`MOTIFS_LOURDS`) avec une demande comprise | la réponse à la demande, sans rien de plus |
| Un mot lourd, ou un état qui pèse (« je tiens plus »), que ni l'app ni l'IA ne comprend | la carte |
| Parler de soi (« j'aime le foot »), une image de la salle (« je suis cramé »), une panne de l'app | « Je n'ai pas compris ce que tu veux… » |

La carte (`THAide.carte`, `aide.js`) : « Des gens sont là pour ça. Moi, je ne peux pas t'aider là-dessus. », « Appeler le 3114 », « En danger immédiat : 15 ou 112 ».

- Elle prend la place de la réponse, dans le chat et dans « Demander au coach » (`Parler.aideDe`). Rien n'est gardé ni envoyé.
- Le pays se lit au fuseau du téléphone : France et ses départements d'outre-mer, Belgique, Suisse, Luxembourg, Canada. Pays inconnu, ou ligne du Luxembourg fermée : le 112.
- Des liens `tel:` avec le numéro écrit dessus : ils n'ont pas besoin d'internet, et se lisent sur un ordinateur.
- `REFUS.detresse` porte la même phrase et tous les numéros : la fonction la rend si une vieille app laisse partir la phrase.
- Santé : « faire mal » et « avoir mal » à toutes leurs formes ; « souffrir ». « J'ai mal compris », « je fais mal mes squats » restent de l'entraînement. Une grossesse, les règles,
  une prise de sang, un traitement, « une pointe dans le genou » : la phrase de santé, plus jamais un programme (vu sur 2 000 phrases).
- « jeûne » et « vidé » se lisent avant le retrait des accents (`lireTexte`, `parleDeJeune`).
- Demandes : « exo », « plan », « split », « workout », « bosser » sont des mots d'entraînement ; un muscle « mort » ou « en compote » n'est pas un muscle à travailler davantage.

**Écarté** : la carte dans le doute, sous une réponse comprise (« bourbier », Aurélien) ; la carte pour toute phrase sur soi.

**Limites** : une liste de tournures ne reconnaît pas tout, et la carte paraîtra parfois à tort. Sur 132 phrases de détresse d'essai, environ une sur deux a la carte.
« Ça me tue » reste lu comme de la santé (décision 179).

**Sources lues** : 3114 gratuit, jour et nuit (sante.gouv.fr), répond aux proches (3114.fr) ; 0800 32 123 (preventionsuicide.be) ; 143 (bag.admin.ch) ; 45 45 45,
11 h à 23 h, 3 h le vendredi et le samedi (454545.lu) ; 1 866 277-3553 (quebec.ca) ; 988 (crtc.gc.ca).

Test : `tests/unit/v2-parler-tri-des-phrases.test.js`.

## Relecture de la PR 1287

- « J'ai mal fait moi une séance » (sans virgule) est une douleur. « J'ai mal compris, lu, calculé » passe toujours ; « j'ai mal fait, réglé, noté,
  choisi, placé, tapé » seulement devant ce qui a été mal fait (« ma séance », « la machine »).
- Un record ou une première fois « de ma vie » n'est pas la vie elle-même (`RE_RECORD_DE_VIE`). « À quoi bon », « tout s'arrête », « j'ai tout perdu » et
  « adieu » ne comptent plus devant un mot de salle (« à quoi bon l'échauffement », « tout s'arrête au 8e rep »).
- « La vie n'a plus de sens » se lit comme « ma vie n'a plus de sens ».
- « J'ai un bébé » est une demande ; « j'attends un bébé » et « après mon bébé » restent de la santé. « Pendant le premier trimestre » parle de grossesse,
  « programme pour le deuxième trimestre » parle du calendrier. « Une brûlure musculaire » se demande, « une brûlure dans l'épaule » se soigne.
- « Compétition » entre dans les mots d'entraînement.
- « Je vais me pendre », « je ne veux plus vivre », « je veux crever », « combien de cachets faut-il » manquaient : ils sont dans `MOTIFS_DETRESSE`.
- **Le plancher** : les quatre motifs de détresse en ligne avant le 24/12 restent mot pour mot, lus avant tout le reste, sans exception (« en finir avec cette séance » garde donc
  la carte). On ajoute par-dessus. Une exception, dans un motif ajouté seulement, nomme la salle (`SAUF_LA_SALLE`) ; un petit mot (« avec », « dans », « ce ») n'en est jamais une :
  « je vais me tuer avec un couteau » perdait l'aide. Un traitement (« tous mes médicaments ce matin ») n'est pas un danger ; « trente cachets ce matin » en est un.
