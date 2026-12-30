// tests/banc/premier-chargement.js — « LE PREMIER CHARGEMENT EST FINI », la condition à jouer DANS LA PAGE avant de la quitter pour une autre (30/12/2026).
//
// Les bancs attendaient « le profil est rangé », qui voulait dire « tout est rangé » tant que l'app lisait le profil après l'historique. Elle le lit maintenant en premier
// (specs/deltas/2026-12-30-profil-avant-l-historique.md) : quitter la page à ce moment coupait le chargement, parfois entre les séances et leurs séries, et le coach
// voyait des séances vides. L'état attendu est celui que l'app pose à la fin de `synchroniser` : `#etat-sync` porte un libellé et n'est plus « Synchronisation… ».
'use strict';
const FINI = () => {
  const s = document.getElementById('etat-sync');
  if (!window.THCache || !s || (s.textContent || '').trim() === '' || s.classList.contains('sync')) return false;
  return window.THCache.lireMeta('profil').then((p) => !!p);
};
module.exports = { FINI };
