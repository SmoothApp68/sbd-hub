// 163 (09/12/2026) — LE SEUL ÉCART, avec SEC-08, au fichier de cas de 60-6 reçu de Claude.ai (octets épinglés, `v2-generateur-reference.test.js`) :
// une priorité de zone donne +1 série par SÉANCE qui travaille la zone, au plus +2 par SEMAINE (avant : +1 par place, sans plafond).
// Trois programmes du fichier ont une zone prioritaire sur plus de places que ce plafond : les lignes ci-dessous perdent leur série de plus
// (clés : le programme, puis la routine → les motifs qui passent d'une série de moins), la ligne « pourquoi » du volume de la zone en suit le compte.
// Le fichier ne change pas ; l'écart s'écrit ici, avec sa date. Les autres programmes du fichier, dont les priorités tiennent dans le plafond, sont intacts.
const ECART = {
  lea_4j_muscle_prio_jambes: { zone: 'Jambes', 'Bas A': ['quad_iso', 'leg_curl', 'mollets'], 'Bas B': ['hip_thrust', 'leg_curl', 'mollets'] },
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
const ecartDuProgramme = (c, attendu) => attendu.map((rt) => ecart163(c.id, rt));

module.exports = { ecart163, ecartDuProgramme };
