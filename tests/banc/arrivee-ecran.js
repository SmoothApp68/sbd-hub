#!/usr/bin/env node
// tests/banc/arrivee-ecran.js — CELUI QUI TOUCHE UN LIEN PARTAGÉ (26/12/2026) : la vraie app, sans session, avec les réglages du dépôt (`entreeReelle`).
//
//   A  le lien général : la page dit ce qu'est l'app et « on entre sur invitation » ; elle reste après l'annonce du SDK et au rechargement ; « Se connecter »,
//      puis « On entre sur invitation » y ramène ; /inscription tapée à la main aussi ;
//   B  une invitation bonne : qui invite, « Créer un compte », et le compte part avec la clé ;
//   C  une invitation déjà servie : aucun compte à créer ;  D  la base ne répond pas : « Réessayer » ;
//   E  l'app installée, et l'adresse d'un écran de l'app : la connexion, comme avant.
//
//   node tests/banc/arrivee-ecran.js       (CAPTURES=<dossier> : les écrans)
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
const JETON = '0123456789abcdef0123456789abcdef';
let ko = 0, total = 0;
const verifier = (c, m, d) => { total++; console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };

(async () => {
  const rendre = await Verrou.prendre('arrivee');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const scenario = async (nom, o, jouer) => {
    console.log('\n══ ' + nom + ' ══');
    const errs = [], inscrits = [];
    const b = { base: o.reponse, inscrits, liste: [], refus: null };
    const ctx = await nav.newContext({ entreeReelle: true, viewport: { width: 380, height: 780 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    try {
      if (o.installee) await ctx.addInitScript(() => { const v = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode: standalone/.test(q) ? Object.assign({}, { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {} }) : v(q); });
      await ctx.route(/supabase\.co/, (route) => {
        const r = route.request(), u = r.url(), corps = r.postData();
        const dire = (statut, x) => route.fulfill({ status: statut, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(x) });
        if (r.method() === 'OPTIONS') return dire(200, {});
        if (/rpc\/invitation_lire/.test(u)) return b.base ? dire(200, b.base) : dire(500, { message: 'panne' });
        if (/auth\/v1\/signup/.test(u)) { inscrits.push(JSON.parse(corps)); return dire(200, { id: 'u-neuf', email: 'neuf@exemple.fr', confirmation_sent_at: '2026-12-26T06:00:00Z' }); }
        if (/rpc\/liste_attente_/.test(u)) { b.liste.push({ f: u.split('/rpc/')[1], args: JSON.parse(corps) }); return b.refus ? dire(400, { code: 'P0001', message: b.refus }) : dire(200, null); }
        return dire(200, []);
      });
      const page = b.page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e)));
      b.dit = () => page.evaluate(() => { const a = document.getElementById('arrivee'); return a.hidden ? 'CONNEXION ' + document.querySelector('#btn-bascule-entree').textContent : a.innerText; });
      b.attendre = async (motif, quoi) => { const t0 = Date.now(); let d = ''; while (Date.now() - t0 < 15000) { d = await b.dit().catch((e) => String(e)); if (motif.test(d)) break; await page.waitForTimeout(100); } verifier(motif.test(d), quoi, d.replace(/\n/g, ' | ')); return d; };
      b.photo = (n) => CAPTURES ? page.screenshot({ path: path.join(CAPTURES, n + '.png') }) : null;
      await page.goto(base + o.adresse, { waitUntil: 'load' });
      await jouer(b, page);
      verifier(!errs.length, 'aucune erreur de page', errs.join(' ; '));
    } finally { await ctx.close(); }
  };

  await scenario('A — le lien général', { adresse: '/' }, async (b, page) => {
    const d = await b.attendre(/Rejoindre la liste/i, 'la page dit ce qu’est l’app, et propose la liste d’attente');
    verifier(/Ton carnet de musculation/.test(d) && !/Créer un compte/i.test(d), 'aucun compte à créer', d);
    await page.waitForTimeout(1200);
    verifier(!/^CONNEXION/.test(await b.dit()), 'elle reste après l’annonce « pas de session » du SDK');
    const mesures = await page.evaluate(() => ({ large: document.documentElement.scrollWidth <= innerWidth, bas: document.querySelector('.arr-sous').getBoundingClientRect().bottom <= innerHeight, image: document.querySelector('.arr-image').naturalWidth > 0 }));
    verifier(mesures.large && mesures.bas && mesures.image, 'l’image est là, rien ne déborde, l’invitation se lit sans défiler', JSON.stringify(mesures));
    await b.photo('general');
    await page.reload({ waitUntil: 'load' });
    await b.attendre(/Rejoindre la liste/i, 'rechargée, la même page');
    await page.click('.arr-connexion');
    await b.attendre(/^CONNEXION On entre sur invitation/, '« Se connecter » : le formulaire, sans « Créer un compte »');
    await page.goBack();
    await b.attendre(/Rejoindre la liste/i, 'le retour du téléphone revient à la page');
    await page.click('.arr-connexion'); await page.click('#btn-bascule-entree');
    await b.attendre(/Rejoindre la liste/i, '« On entre sur invitation » ramène à la page');
    await page.goto(base + '/inscription', { waitUntil: 'load' });
    await b.attendre(/Rejoindre la liste/i, '/inscription tapée à la main : la page aussi');
  });
  await scenario('A bis — la liste d’attente', { adresse: '/' }, async (b, page) => {
    await b.attendre(/Rejoindre la liste/i, 'le bouton');
    await page.click('.arr-liste-seule');
    await b.attendre(/Liste d’attente/, 'le formulaire');
    verifier(await page.evaluate(() => !document.querySelector('#la-majeur').checked && !document.querySelector('#arrivee .q-puce.on')), 'rien n’est coché d’avance');
    await page.click('#arrivee .principal');
    await b.attendre(/Choisis ton téléphone[\s\S]*Écris ton e-mail[\s\S]*coche la case/, 'ce qui manque se dit sous son champ');
    verifier(b.liste.length === 0, 'rien n’est parti');
    await page.click('[data-telephone="android"]');
    await b.attendre(/Gmail, celle du Play Store/, 'Android : l’adresse du Play Store');
    await page.fill('#la-email', 'Neuf@Exemple.fr');
    await b.attendre(/Vérifie que c’est bien l’adresse/, 'hors Gmail : on prévient sans bloquer');
    await page.click('[data-depuis="moins_1_an"]'); await page.click('[data-frequence="3"]'); await page.click('[data-outil="papier"]'); await page.check('#la-majeur');
    const mesures = await page.evaluate(() => ({ large: document.documentElement.scrollWidth <= innerWidth, petites: Array.from(document.querySelectorAll('#arrivee button, #arrivee .la-case, #la-email')).filter((x) => x.getBoundingClientRect().height < 44).map((x) => x.textContent) }));
    verifier(mesures.large && !mesures.petites.length, 'rien ne déborde, tout se touche au pouce', JSON.stringify(mesures));
    await b.photo('liste');
    b.refus = 'liste_pleine';
    await page.click('#arrivee .principal');
    await b.attendre(/La liste est complète/, 'un refus se dit sous le bouton');
    verifier(await page.inputValue('#la-email') === 'Neuf@Exemple.fr', 'rien ne s’efface');
    b.refus = null;
    await page.click('#arrivee .principal');
    await b.attendre(/Tu es sur la liste[\s\S]*neuf@exemple\.fr/, 'l’écran d’après, avec l’adresse');
    const envoi = b.liste[b.liste.length - 1];
    verifier(envoi.f === 'liste_attente_inscrire' && envoi.args.p_email === 'neuf@exemple.fr' && envoi.args.p_telephone === 'android' && envoi.args.p_depuis === 'moins_1_an' && envoi.args.p_frequence === '3' && envoi.args.p_outil === 'papier' && envoi.args.p_majeur === true && envoi.args.p_piege === '', 'ce qui part', JSON.stringify(envoi));
    await b.photo('liste-merci');
    await page.click('.la-corriger'); await page.fill('#la-email', 'pas-envoyee@gmail.com'); await page.click('#arrivee .la-retour');
    await b.attendre(/Tu es sur la liste[\s\S]*neuf@exemple\.fr/, '« Retour » de la correction : l’adresse envoyée reste');
    await page.click('.la-corriger'); await page.fill('#la-email', 'autre@gmail.com'); await page.click('#arrivee .principal');
    await b.attendre(/Tu es sur la liste[\s\S]*autre@gmail\.com/, 'corrigée');
    verifier(b.liste[b.liste.length - 1].args.p_cle === envoi.args.p_cle, 'sous la même clé');
    await page.click('.la-retirer');
    await b.attendre(/C’est retiré/, 'retirée');
    verifier(b.liste[b.liste.length - 1].f === 'liste_attente_retirer' && b.liste[b.liste.length - 1].args.p_cle === envoi.args.p_cle, 'le retrait part avec la clé');
    await page.click('#arrivee .principal');
    await b.attendre(/Rejoindre la liste/i, 'retour à la page');
  });
  await scenario('B — une invitation', { adresse: '/i/' + JETON, reponse: [{ pseudo: 'nage', valide: true }] }, async (b, page) => {
    await b.attendre(/nage t’invite sur TrainBase[\s\S]*Créer un compte/i, 'qui invite, et « Créer un compte »');
    await b.photo('invitation');
    await page.click('#arrivee .principal');
    await b.attendre(/^CONNEXION Se connecter/, 'le formulaire d’inscription');
    await page.fill('#champ-pseudo', 'barre_42'); await page.fill('#champ-email', 'neuf@exemple.fr'); await page.fill('#champ-mdp', 'motdepasse-1A'); await page.check('#champ-age18');
    await page.click('#btn-connexion');
    for (let i = 0; i < 100 && !b.inscrits.length; i++) await page.waitForTimeout(100);
    verifier(b.inscrits.length === 1 && b.inscrits[0].data.invitation === JETON && b.inscrits[0].data.pseudo === 'barre_42', 'le compte part avec son invitation', JSON.stringify(b.inscrits.map((x) => x.data)));
  });
  // Un petit téléphone, l'app installée rouverte à son adresse : l'écran de connexion, le bouton du bas hors de vue. Le bandeau porte le sien.
  await scenario('B — l’app installée rouverte avant d’avoir fini', { adresse: '/i/' + JETON, installee: true, reponse: [{ pseudo: 'nage', valide: true }] }, async (b, page) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await b.attendre(/Créer un compte/i, 'l’invitation est lue');
    await page.goto(new URL('/', page.url()).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#btn-invite-creer', { state: 'visible' });
    verifier(/^nage t’invite/.test(await page.textContent('#entree-invitation .s-t')), 'la connexion dit qui invite');
    const vu = await page.locator('#btn-invite-creer').boundingBox();
    verifier(!!vu && vu.height >= 44 && vu.y + vu.height <= 640, '« Créer un compte » se voit sans défiler', JSON.stringify(vu));
    await b.photo('invitation-connexion');
    await page.click('#btn-invite-creer');
    await page.waitForSelector('#champ-pseudo', { state: 'visible' });
    verifier(await page.evaluate(() => !document.querySelector('#btn-invite-creer') && !/crée ton compte/.test(document.querySelector('#entree-invitation').textContent)), 'au formulaire d’inscription, le bandeau ne le propose plus');
  });
  await scenario('C — une invitation déjà servie', { adresse: '/i/' + JETON, reponse: [] }, async (b, page) => {
    const d = await b.attendre(/ne marche plus/, 'elle le dit');
    verifier(!/Créer un compte/i.test(d), 'aucun compte à créer');
    verifier(/ne marche plus[\s\S]*Rejoindre la liste/i.test(d), 'son mot d’abord, la liste ensuite', d);
    await page.click('.arr-connexion'); await page.waitForTimeout(800);
    await b.attendre(/^CONNEXION On entre sur invitation/, 'la connexion non plus n’en propose pas');
    await page.goto(base + '/', { waitUntil: 'load' });
    await b.attendre(/Rejoindre la liste/i, 'plus tard, par le lien général : elle ne compte plus');
  });
  await scenario('D — la base ne répond pas', { adresse: '/i/' + JETON, reponse: null }, async (b, page) => {
    await b.attendre(/n’a pas pu être lue[\s\S]*Réessayer/, 'elle propose de réessayer');
    b.base = [{ pseudo: 'nage', valide: true }];
    await page.click('.arr-reessayer');
    await b.attendre(/nage t’invite/, '« Réessayer » lit l’invitation');
  });
  await scenario('E — l’app installée', { adresse: '/', installee: true }, async (b) => { await b.attendre(/^CONNEXION/, 'la connexion, comme avant'); });
  await scenario('E — l’adresse d’un écran de l’app', { adresse: '/profil' }, async (b) => { await b.attendre(/^CONNEXION/, 'la connexion, comme avant'); });

  await nav.close(); serveur.close(); rendre();
  console.log('\n' + (total - ko) + ' / ' + total + ' contrôles verts');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
