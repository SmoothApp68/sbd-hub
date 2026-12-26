// Les gestes de l'éditeur de routine, communs aux bancs. Un exercice y est une ligne fermée ; la toucher l'ouvre, un seul à la fois (un superset entier).
// L'ORDRE DU DOM EST L'ORDRE DES EXERCICES, ouverts ou fermés : `i` est donc le rang de l'exercice dans la routine.
const TOUS = '#exos-routine .prog-exo, #exos-routine .legende-exo';

const exosDeLEditeur = (page) => page.evaluate((sel) => Array.from(document.querySelectorAll(sel)).map((x) => {
  const ferme = x.classList.contains('prog-exo'), bloc = x.closest(ferme ? '.prog-bloc' : '.bloc-seance'), groupe = bloc.classList.contains('superset');
  return { ferme: ferme, groupe: groupe, nom: (x.querySelector(ferme ? '.prog-nom' : '.nom-exo') || {}).textContent || '',
    lettre: !groupe ? '' : ferme ? 'ABCDEF'[Array.from(bloc.querySelectorAll('.prog-exo')).indexOf(x)] : (x.querySelector('.lettre-exo') || {}).textContent || '' };
}), TOUS);
const nomsDeLEditeur = async (page) => (await exosDeLEditeur(page)).map((x) => x.nom.replace(/\s+/g, ' ').trim());

// Ouvre l'exercice `i` s'il est fermé, et rend son rang DANS le bloc ouvert (0, sauf dans un superset).
async function ouvrirExo(page, i) {
  const x = (await exosDeLEditeur(page))[i];
  if (!x) throw new Error('éditeur : pas d’exercice ' + i);
  if (x.ferme) {
    await page.locator(TOUS).nth(i).click();
    await page.waitForFunction(([sel, k]) => { const n = document.querySelectorAll(sel)[k]; return !!n && n.classList.contains('legende-exo'); }, [TOUS, i], { timeout: 5000 });
  }
  return (await exosDeLEditeur(page)).slice(0, i).filter((y) => !y.ferme).length;
}
// Touche, dans l'exercice `i` ouvert, son bouton `sel` : « .menu-pts », « .repos-cible », « .zone-routine ».
async function toucherDansExo(page, i, sel) {
  const k = await ouvrirExo(page, i);
  await page.evaluate(([s, r]) => { document.querySelectorAll('#exos-routine ' + s)[r].click(); }, [sel, k]);
}
// « Dupliquer », « Supprimer la routine » : le « ⋯ » du haut.
async function menuDeLaRoutine(page, entree) {
  await page.click('#btn-menu-routine');
  await page.click('#feuille-contenu ' + entree);
}

module.exports = { exosDeLEditeur, nomsDeLEditeur, ouvrirExo, toucherDansExo, menuDeLaRoutine };
