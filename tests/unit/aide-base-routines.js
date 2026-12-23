// UNE BASE DE PAPIER POUR LES ROUTINES : l'écrivain que `routines.js` attend (`donnees.js`), branché sur le faux commun aux tests et aux bancs
// (`tests/banc/faux-routines.js`, même contrat que `v2_182`). Ce qu'elle refuse, la vraie base le refuse.
'use strict';
const Routines = require('../../v2/js/routines.js');
const Faux = require('../banc/faux-routines.js');

const reseau = () => new Error('Failed to fetch');

// `options.liste` : les routines déjà en base. `options.avant(n)` / `options.apres(n)` : vrai coupe la n-ième écriture (0, 1…) avant qu'elle
// n'arrive, ou après (elle est passée, la réponse se perd). `options.pendant` : une fois, ce qu'un autre appareil écrit juste avant la nôtre.
function baseDeRoutines(options) {
  const o = options || {};
  const base = {
    liste: (o.liste || []).map((r) => Object.assign({ archivee_a: null, dossier: null, rang: null, routine_exercises: [] }, r)),
    lectures: 0,
    ecritures: [],                                  // chaque écriture demandée : { id, champs, exercices, version, creer }
    reussies: [],                                   // celles qui sont arrivées, avec la routine qu'elles ont laissée
    routine: (id) => base.liste.find((r) => r.id === id),
    exercices: (id) => Routines.exercicesDeLaBase(base.routine(id)),
    appeler(fonction, args) {
      const r = Faux.appeler(fonction, args, base.liste, { moi: 'u-1' });
      base.liste = r.liste;
      if (r.statut !== 200) throw Object.assign(new Error(r.corps.message), r.corps);
      return r.corps;
    }
  };
  base.ecrivain = {
    etatDeRoutine: async (id) => { base.lectures++; return base.appeler('routine_etat', { p_id: id }); },
    enregistrerRoutine: async (id, champs, exercices, version, creer) => {
      const n = base.ecritures.length;
      base.ecritures.push(JSON.parse(JSON.stringify({ id, champs, exercices, version, creer })));
      if (o.pendant) { const f = o.pendant; o.pendant = null; f(base); }
      if (o.avant && o.avant(n)) throw reseau();
      const r = base.appeler('routine_enregistrer', { p_id: id, p_champs: champs, p_exercices: exercices, p_version: version, p_creer: creer });
      if (r.etat && !r.conflit) base.reussies.push(JSON.parse(JSON.stringify(r.etat.routine)));
      if (o.apres && o.apres(n)) throw reseau();
      return r;
    },
    rangerRoutines: async (ids) => base.appeler('routines_ranger', { p_ids: ids })
  };
  return base;
}

// Une routine qui porte `avant`, un geste qui veut `voulues`. Rend `ecrit` (les exercices partis, `null` si rien n'est parti) et `apres`
// (les exercices que la base porte ensuite).
async function reporter(avant, voulues) {
  const base = baseDeRoutines();
  await Routines.ecrire({ id: 'r', champs: { nom: 'R' }, voulues: avant, creer: true }, base.ecrivain);
  base.ecritures.length = 0;
  await Routines.ecrire({ id: 'r', etapes: [avant], voulues }, base.ecrivain);
  return { ecrit: base.ecritures.length ? base.ecritures[0].exercices : null, apres: base.exercices('r') };
}

module.exports = { baseDeRoutines, reporter };
