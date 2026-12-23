'use strict';
// Ce passage du workflow Bancs joue-t-il les bancs ? Lu par le job « passages » de bancs.yml (23/12/2026).
// Un envoi suivi aussitôt de « prête » lance DEUX passages sur le même commit, dans un ordre que GitHub ne garantit pas. Pour la règle de
// `main`, GitHub ne lit que le passage le plus RÉCENT du workflow : la PR 1166 est restée bloquée avec sa coche `banc-seance` verte, parce
// que le passage le plus récent était celui du brouillon, annulé. D'où deux règles :
//   · l'état « brouillon » se lit MAINTENANT sur GitHub, jamais dans l'évènement (il date de l'envoi) ;
//   · pour un même commit, seul le passage le plus récent joue ; les autres le disent et s'arrêtent.
// Une PR posée sur une autre branche que `main` joue toujours : sa liste de fichiers ne montre que SON écart avec cette branche, et la rediriger
// vers `main` ne relance rien. Dispensée comme « texte seul », elle gardait sa coche verte et portait jusqu'à `main` le code d'en dessous, sans banc.
// Une lecture impossible fait échouer le job : la coche manque, rien ne se fusionne.
const { bancsNecessaires, fichiersDeLaPR } = require('./bancs-necessaires.js');

/** @returns {'oui'|'non'|'brouillon'|'remplace'} */
function decider({ evenement, plusRecent, brouillon, surMain, fichiers }) {
  if (evenement !== 'pull_request') return 'oui';   // le bouton « Run workflow » joue toujours
  if (plusRecent) return 'remplace';
  if (brouillon) return 'brouillon';                // avant la liste des fichiers : un brouillon ne se dit jamais vérifié
  if (surMain !== true) return 'oui';               // la dispense « texte seul » ne vaut que face à `main`
  return bancsNecessaires(fichiers) ? 'oui' : 'non';
}
const unPlusRecent = (passages, numero) => passages.some((p) => p.run_number > numero);
module.exports = { decider, unPlusRecent };

if (require.main === module) {
  const { EVENEMENT, PR, TETE, NUMERO, BASE, PRINCIPALE, GITHUB_REPOSITORY } = process.env;
  const lire = (chemin) => JSON.parse(require('child_process').execFileSync('gh', ['api', `repos/${GITHUB_REPOSITORY}/${chemin}`],
    { encoding: 'utf8', maxBuffer: 1 << 26 }));
  const surPR = EVENEMENT === 'pull_request';
  const reponse = decider({
    evenement: EVENEMENT,
    plusRecent: surPR && unPlusRecent(lire(`actions/workflows/bancs.yml/runs?event=pull_request&head_sha=${TETE}&per_page=100`).workflow_runs, Number(NUMERO)),
    brouillon: surPR && lire(`pulls/${PR}`).draft === true,
    surMain: !!BASE && BASE === PRINCIPALE,   // la base de l'ÉVÈNEMENT : celle du commit de fusion dont on lit les fichiers
    fichiers: surPR ? fichiersDeLaPR() : []
  });
  console.error('Bancs : ' + reponse);
  console.log(reponse);
}
