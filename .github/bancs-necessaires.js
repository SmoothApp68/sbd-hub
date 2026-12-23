'use strict';
// Une PR qui ne change aucun fichier de l'app ni des bancs n'a pas besoin des bancs (CLAUDE.md §4 quater ; 23/12/2026).
// Lu par bancs-decision.js, que lance le job « passages » de bancs.yml. La liste est COURTE et EXPLICITE : tout fichier qui n'y est pas fait tourner tous les bancs,
// et une liste vide ou illisible aussi. `npm test` (job « unit ») tourne toujours : des tests lisent les specs et CLAUDE.md.
const DISPENSES = [
  { motif: /^(?!v2\/).*\.md$/, raison: 'du texte : specs, règles, notes (jamais dans v2/, le dossier publié)' },
  { motif: /^v2-atelier\/maquettes\//, raison: 'des maquettes, que ni l\'app ni les bancs ne lisent' },
  { motif: /^android\//, raison: 'l\'enveloppe Android : son propre workflow la construit (android.yml)' }
];
const dispense = (fichier) => DISPENSES.some((d) => d.motif.test(fichier));
function bancsNecessaires(fichiers) {
  const l = (fichiers || []).map((f) => String(f).trim()).filter(Boolean);
  return !l.length || !l.every(dispense);
}
/** Le commit de fusion de la PR contre sa base (HEAD^1). Un renommage compte pour ses DEUX noms ; illisible : [], donc tous les bancs. */
function fichiersDeLaPR() {
  try {
    return require('child_process').execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'],
      { encoding: 'utf8' }).split('\0').filter(Boolean);
  } catch (e) { console.error('Liste des fichiers illisible : tous les bancs tournent. ' + e.message); return []; }
}
module.exports = { DISPENSES, bancsNecessaires, fichiersDeLaPR };

if (require.main === module) {
  const fichiers = fichiersDeLaPR();
  const oui = bancsNecessaires(fichiers);
  console.error(oui ? 'Les bancs tournent (' + (fichiers.find((f) => !dispense(f)) || 'liste vide') + ').'
    : 'Aucun fichier de l\'app ni des bancs n\'a changé : ' + fichiers.join(', '));
  console.log(oui ? 'oui' : 'non');
}
