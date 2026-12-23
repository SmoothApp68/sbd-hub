// 163 (09/12/2026) — LE SEUL ÉCART, avec SEC-08, au fichier de cas de 60-6 reçu de Claude.ai (octets épinglés, `v2-generateur-reference.test.js`) :
// une priorité de zone donne +1 série par SÉANCE qui travaille la zone, au plus +2 par SEMAINE (avant : +1 par place, sans plafond).
// Trois programmes du fichier ont une zone prioritaire sur plus de places que ce plafond : les lignes ci-dessous perdent leur série de plus
// (clés : le programme, puis la routine → les motifs qui passent d'une série de moins), la ligne « pourquoi » du volume de la zone en suit le compte.
// Le fichier ne change pas ; l'écart s'écrit ici, avec sa date. Les autres programmes du fichier, dont les priorités tiennent dans le plafond, sont intacts.
const ECART = {
  profil_b_4j_muscle_prio_jambes: { zone: 'Jambes', 'Bas A': ['quad_iso', 'leg_curl', 'mollets'], 'Bas B': ['hip_thrust', 'leg_curl', 'mollets'] },
  hanche_3j_masse_prio_poitrine: { zone: 'Poitrine', 'Corps entier C': ['ecarte'] },
  trois_jours_force_prio_jambes: { zone: 'Jambes', 'Corps entier B': ['mollets'], 'Corps entier C': ['hip_thrust', 'quad_iso'] }
};

// `routine` : { nom, pourquoi, exercices: [[slug, motif, role, series, …]] } du fichier de cas ; rend sa version après 163.
function ecart163(id, routine) {
  const e = ECART[id];
  const motifs = e && e[routine.nom];
  if (!motifs) return routine;
  let retirees = 0;
  const exercices = routine.exercices.map((x) => {
    if (motifs.indexOf(x[1]) === -1) return x;
    retirees += 1;
    return x.slice(0, 3).concat([x[3] - 1], x.slice(4));
  });
  const pourquoi = routine.pourquoi.replace(new RegExp(e.zone + ' (\\d+)'), (m, n) => e.zone + ' ' + (Number(n) - retirees));
  return Object.assign({}, routine, { exercices, pourquoi });
}
// 17/12/2026 (décision d'Aurélien : une seule table de HUIT groupes, `Semaine.ZONES`) — LE TROISIÈME ÉCART : la ligne « pourquoi » porte les noms des
// huit groupes (« Quadriceps 3 · Fessiers et ischios 3 … »), et une priorité « jambes » écrite avant les groupes se lit comme ses trois groupes
// (`Profil.prioritesDe`) : chacun a ses +2 par semaine (une série de plus à quelques places). Rejoué avec l'ancien code (main du 17/12) : tous les
// autres champs des 32 programmes sont identiques. Le fichier de cas ne change pas ; l'écart est dans `fixtures/ecart-8-groupes-60-6.json`.
const HUIT = require('./fixtures/ecart-8-groupes-60-6.json');
function ecart8groupes(id, routines) {
  const e = HUIT[id];
  if (!e) return routines;
  return routines.map((rt, i) => Object.assign({}, rt, { pourquoi: e[i].pourquoi,
    exercices: rt.exercices.map((x, j) => x.slice(0, 3).concat([e[i].series[j]], x.slice(4))) }));
}
const ecartDuProgramme = (c, attendu) => ecart8groupes(c.id, attendu.map((rt) => ecart163(c.id, rt)));

// Une priorité « jambes » du fichier de cas (écrite avant les huit groupes) se lit comme ses groupes d'aujourd'hui, comme `Profil.prioritesDe` le fait en production.
const LEGS = ['quadriceps', 'fessiers_ischios', 'mollets'];
const entree8 = (e) => (e && Array.isArray(e.priorites)
  ? Object.assign({}, e, { priorites: [].concat.apply([], e.priorites.map((x) => (x === 'jambes' ? LEGS : [x]))) }) : e);

// 18/12/2026 — LA ZONE À MÉNAGER N'EXISTE PLUS (retirée du produit le 11/12, du générateur le 18/12) : les lignes n'ont plus de champ `menage`, et les cas des
// fichiers épinglés dont l'entrée porte une zone (`menager` non vide : un champ que plus rien ne lit) ne sont plus rejoués — ils décrivaient un programme
// qu'aucun profil ne peut plus demander. Les fichiers ne changent pas (octets épinglés) ; l'écart s'écrit ici. `sansColonne(i)` retire la colonne `menage`
// (rang `i` du format du fichier : 6 pour les 8 champs de 60-6, 11 pour les 14 de 193-2) d'une ligne, d'une routine ou d'une liste de routines.
const aUneZone = (c) => Array.isArray(c && c.entree && c.entree.menager) && c.entree.menager.length > 0;
const sansColonne = (i) => {
  const ligne = (x) => x.slice(0, i).concat(x.slice(i + 1));
  return (routines) => routines.map((rt) => Object.assign({}, rt, { exercices: rt.exercices.map(ligne) }));
};

// 23/12/2026 — LE TIRAGE VERTICAL : la poulie passe avant les tractions quand l'historique n'en montre aucune (le générateur ne sait pas si la
// personne en fait une). Le fichier de cas ne change pas (octets épinglés) : sur la SEULE place du tirage vertical, le slug et la colonne
// « barre fixe » (rang `iBarreFixe`) ne sont plus comparés au fichier ; la règle elle-même est testée dans `v2-generateur.test.js`.
const VERTICAL = ['tractions', 'tirage_poitrine_poulie', 'tirage_poitrine_machine'];
const verticalNeutre = (iBarreFixe) => (routines) => routines.map((rt) => Object.assign({}, rt, { exercices: rt.exercices.map((x) => (
  x[1] === 'tirage_vertical' && VERTICAL.indexOf(x[0]) !== -1 ? x.map((v, i) => (i === 0 ? 'vertical' : i === iBarreFixe ? false : v)) : x)) }));

module.exports = { verticalNeutre, ecart163, ecartDuProgramme, ecart8groupes, entree8, aUneZone, sansColonne };
