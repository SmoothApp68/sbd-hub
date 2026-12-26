// Les gestes du Profil, communs aux bancs : aller à un réglage comme une personne le ferait, par de vrais touchers.
//
// Le Profil a deux pages, « Mon coach » et « Mon programme » ; « Moi », « Mon compte » et « À propos » sont derrière la roue ⚙, en groupes repliés.
// Dans « Mon coach », le coach, le rythme et la phase sont une ligne chacun : la toucher ouvre leur feuille.
async function ouvrirGroupeDe(page, sel) {
  const etat = await page.evaluate((s) => {
    const n = document.querySelector(s), ouverte = !!document.querySelector('#vue-profil:not([hidden]) #profil-page:not([hidden])');
    return { ailleurs: !n, ouverte: ouverte, cache: !!n && !!n.closest('.p-gr') && n.closest('.p-gr').hidden };
  }, sel);
  if (etat.ouverte && (etat.ailleurs || etat.cache)) await page.click('#btn-retour-profil');
  const reglages = await page.evaluate((s) => !document.querySelector(s) && !!document.querySelector('#vue-profil:not([hidden]) #btn-reglages'), sel);
  if (reglages) await page.click('#btn-reglages');
  const nom = await page.evaluate((s) => { const n = document.querySelector(s); const g = n && n.closest('.p-gr');
    return g && g.querySelector('.p-gr-tete').getAttribute('aria-expanded') !== 'true' ? g.dataset.groupe : null; }, sel);
  if (nom) await page.click('.p-gr[data-groupe="' + nom + '"] .p-gr-tete');
}
async function cliquerDansGroupe(page, sel) { await ouvrirGroupeDe(page, sel); await page.click(sel); }

// `libelle` : « Le coach », « Mon rythme » ou « Ma phase ». La feuille reste ouverte : l'appelant y lit ce qu'il veut, puis `fermerReglage`.
async function ouvrirReglageDuCoach(page, libelle) {
  await page.waitForSelector('#profil-corps .p-gr[data-groupe="Mon coach"]', { state: 'attached', timeout: 10000 });
  await ouvrirGroupeDe(page, '#profil-corps .p-gr[data-groupe="Mon coach"] .p-ligne');
  await page.locator('#profil-corps .p-gr[data-groupe="Mon coach"] .p-ligne', { has: page.locator('.p-lib', { hasText: new RegExp('^' + libelle) }) }).click();
  await page.waitForSelector('#feuille-contenu .p-reglage', { timeout: 5000 });
}
async function fermerReglage(page) {
  await page.locator('#feuille-contenu .feuille-menu button', { hasText: 'Fermer' }).click();
  await page.waitForFunction(() => document.getElementById('feuille-seance').hidden, null, { timeout: 5000 });
}
async function choisirReglage(page, libelle, cle) {
  await ouvrirReglageDuCoach(page, libelle);
  await page.click('#feuille-contenu .p-seg button[data-cle="' + cle + '"]');
  await fermerReglage(page);
}

module.exports = { ouvrirGroupeDe, cliquerDansGroupe, ouvrirReglageDuCoach, fermerReglage, choisirReglage };
