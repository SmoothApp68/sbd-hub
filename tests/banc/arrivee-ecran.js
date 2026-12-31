#!/usr/bin/env node
// tests/banc/arrivee-ecran.js — CELUI QUI TOUCHE UN LIEN PARTAGÉ (26/12/2026) : la vraie app, sans session, avec les réglages du dépôt (`entreeReelle`).
//
//   A  le lien général : la page dit ce qu'est l'app et « on entre sur invitation » ; elle reste après l'annonce du SDK et au rechargement ; « Se connecter »,
//      puis « On entre sur invitation » y ramène ; /inscription tapée à la main aussi ;
//      A ter : « Rejoindre la liste » entier à l'écran sans descendre, sur six tailles, texte agrandi compris (30/12/2026) ;
//   B  une invitation bonne : qui invite, « Créer un compte », et le compte part avec la clé ;
//   C  une invitation déjà servie : aucun compte à créer ;  D  la base ne répond pas : « Réessayer » ;
//   E  l'app installée, et l'adresse d'un écran de l'app : la connexion, comme avant ;
//   G  sur iPhone (29/12/2026) : invitée, le compte d'abord et l'app ensuite ; sans invitation bonne, l'app d'abord ; Android, rien ;
//   F  la première ouverture (29/12/2026, `ouverture.js`), app.js retardé, l'écran relevé À CHAQUE IMAGE : la page ou l'attente avant l'app, la même page
//      après, le bouton touché trop tôt, et JAMAIS la barre d'onglets sans un écran prêt.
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
    const ctx = await nav.newContext({ entreeReelle: true, viewport: { width: 380, height: 780 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris', userAgent: o.agent });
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
      // La porte de la liste (`functions/api/liste.js`) et l'anti-robot : un faux Cloudflare, dont chaque jeton ne sert qu'une fois.
      await ctx.route(/\/api\/liste$/, (route) => {
        const args = JSON.parse(route.request().postData()), erreur = b.refus || (!args.preuve || b.liste.some((x) => x.args.preuve === args.preuve) ? 'robot' : null);
        b.liste.push({ f: 'api/liste', args });
        return route.fulfill(erreur ? { status: 429, contentType: 'application/json', body: JSON.stringify({ erreur }) } : { status: 204 });
      });
      if (o.antiRobot) {
        b.cloudflare = 'ok';
        await ctx.route(/\/js\/config\.js(\?.*)?$/, (route) => route.fulfill({ status: 200, contentType: 'application/javascript',
          body: fs.readFileSync(path.join(R, 'v2/js/config.js'), 'utf8').replace(/TURNSTILE_SITE_KEY\s*:\s*'[^']*'/, "TURNSTILE_SITE_KEY: 'cle-de-banc'") }));
        await ctx.route(/challenges\.cloudflare\.com/, (route) => (b.cloudflare === 'ok' ? route.fulfill({ status: 200, contentType: 'application/javascript', body: `(function () {
          var n = 0, o; function donner() { o.callback('jeton-' + (++n)); }
          window.turnstile = { render: function (c, opts) { o = opts; setTimeout(donner, 0); return 'w'; }, reset: function () { setTimeout(donner, 0); }, remove: function () {} };
        })();` }) : route.abort('failed')));
      }
      if (o.session) await ctx.addInitScript(() => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 9e5, expires_at: Math.floor(Date.now() / 1000) + 9e5, user: { id: '00000000-0000-4000-8000-000000000001', email: 'essai@exemple.fr' } })));
      if (o.retard) await ctx.route(/\/js\/app\.js/, async (route) => { await new Promise((r) => setTimeout(r, o.retard)); await route.continue(); });
      // Chaque image dessinée : ce qui se voit. Une suite d'images pareilles ne compte qu'une fois.
      if (o.retard) await ctx.addInitScript(() => {
        window.__vu = [];
        const voit = (e) => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().height > 0;
        const lire = () => {
          const $ = (x) => document.getElementById(x);
          const ecrans = Array.from(document.querySelectorAll('main.tel > section')).filter((x) => x.id !== 'ouverture' && voit(x)).map((x) => x.id);
          const e = [voit($('onglets')) ? 'BARRE' : '', voit($('ouverture')) ? 'attente:' + $('ouverture-titre').textContent : '', voit($('arrivee')) ? 'arrivee' : ecrans.join('+'), window.THApp ? 'app' : ''].filter(Boolean).join(' | ');
          if (window.__vu[window.__vu.length - 1] !== e) window.__vu.push(e);
          requestAnimationFrame(lire);
        };
        requestAnimationFrame(lire);
      });
      const page = b.page = await ctx.newPage();
      page.on('pageerror', (e) => errs.push(String(e)));
      b.dit = () => page.evaluate(() => { const a = document.getElementById('arrivee'); return a.hidden ? 'CONNEXION ' + document.querySelector('#btn-bascule-entree').textContent : a.innerText; });
      b.attendre = async (motif, quoi) => { const t0 = Date.now(); let d = ''; while (Date.now() - t0 < 15000) { d = await b.dit().catch((e) => String(e)); if (motif.test(d)) break; await page.waitForTimeout(100); } verifier(motif.test(d), quoi, d.replace(/\n/g, ' | ')); return d; };
      b.photo = (n) => CAPTURES ? page.screenshot({ path: path.join(CAPTURES, n + '.png') }) : null;
      await page.goto(base + o.adresse, { waitUntil: o.retard ? 'commit' : 'load' });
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
  // 30/12/2026 — le bouton entier à l'écran sans descendre, petit écran et texte agrandi compris ; et rien ne défile dans le vide.
  await scenario('A ter — le bouton se voit sans descendre', { adresse: '/' }, async (b, page) => {
    await b.attendre(/Rejoindre la liste/i, 'la page');
    const lire = () => page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect(), i = r('.arr-image'), c = r('.arr-connexion');
      const lignes = r('.arr-lignes').bottom + scrollY, plein = document.documentElement.scrollHeight;
      return { bouton: Math.round((document.querySelector('.arr-liste-seule') || document.querySelector('.arr-liste')).getBoundingClientRect().bottom), haut: innerHeight, vide: Math.round(plein - Math.max(innerHeight, lignes)), libre: i.right <= c.left || i.top >= c.bottom, image: Math.round(i.height) };
    });
    const TAILLES = [[360, 510], [360, 640], [360, 670], [390, 670], [360, 800], [390, 844]];
    for (const [width, height] of TAILLES) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(60);
      const m = await lire();
      verifier(m.bouton <= m.haut && m.vide <= 24 && m.libre, width + ' × ' + height + ' : le bouton entier, l’image libre, aucun vide à défiler', JSON.stringify(m));
      await b.photo('bouton-' + width + 'x' + height);
    }
    const grossir = () => page.evaluate(() => Array.from(document.querySelectorAll('#arrivee *')).map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]).forEach((x) => { x[0].style.fontSize = x[1] * 1.3 + 'px'; }));
    const grand = async (quoi) => { for (const [width, height] of TAILLES) { await page.setViewportSize({ width, height }); await page.waitForTimeout(60); const m = await lire(); verifier(m.bouton <= m.haut, width + ' × ' + height + ', ' + quoi + ' : le bouton entier', JSON.stringify(m)); } };
    await grossir(); await grand('texte agrandi');
    await page.evaluate(() => { const A = window.THArrivee; A.rendre(document.getElementById('arrivee'), A.vue(false, { etat: 'morte' }), {}); });
    await grand('invitation déjà servie');
    await grossir(); await grand('invitation déjà servie, texte agrandi');
  });
  await scenario('A bis — la liste d’attente', { adresse: '/', antiRobot: true }, async (b, page) => {
    b.cloudflare = 'coupé';
    await b.attendre(/Rejoindre la liste/i, 'le bouton');
    await page.click('.arr-liste-seule');
    await b.attendre(/Liste d’attente/, 'le formulaire');
    verifier(await page.evaluate(() => !document.querySelector('#la-majeur').checked && !document.querySelector('#arrivee .q-puce.on')), 'rien n’est coché d’avance');
    await page.click('#arrivee .principal');
    await b.attendre(/Choisis ton téléphone[\s\S]*Écris ton e-mail[\s\S]*coche la case/, 'ce qui manque se dit sous son champ');
    verifier(b.liste.length === 0, 'rien n’est parti');
    await page.click('[data-telephone="android"]');
    await b.attendre(/Gmail, celle du Play Store/, 'Android : l’adresse du Play Store');
    // 31/12/2026 : dans Instagram, le téléphone remplit TOUS les champs qu'il trouve, cachés compris.
    await page.evaluate(() => document.querySelectorAll('#arrivee input:not([type=checkbox])').forEach((c) => { c.value = 'Neuf@Exemple.fr'; c.dispatchEvent(new Event('input', { bubbles: true })); }));
    await b.attendre(/Vérifie que c’est bien l’adresse/, 'hors Gmail : on prévient sans bloquer');
    await page.click('[data-objectif="force"]'); await page.click('[data-objectif="calisthenie"]');
    verifier(await page.evaluate(() => Array.from(document.querySelectorAll('[data-objectif].on')).map((x) => x.dataset.objectif).join()) === 'calisthenie', 'une seule réponse, et on change d’avis en touchant une autre pastille');
    await page.click('[data-depuis="moins_1_an"]'); await page.click('[data-frequence="3"]'); await page.click('[data-outil="papier"]'); await page.check('#la-majeur');
    const mesures = await page.evaluate(() => ({ large: document.documentElement.scrollWidth <= innerWidth, petites: Array.from(document.querySelectorAll('#arrivee button, #arrivee .la-case, #la-email')).filter((x) => x.getBoundingClientRect().height < 44).map((x) => x.textContent) }));
    verifier(mesures.large && !mesures.petites.length, 'rien ne déborde, tout se touche au pouce', JSON.stringify(mesures));
    await b.photo('liste');
    await page.click('#arrivee .principal');
    await b.attendre(/ne s’est pas chargée[\s\S]*Chrome ou Safari/, 'l’anti-robot coupé se dit sous le bouton');
    verifier(b.liste.length === 0 && await page.inputValue('#la-email') === 'Neuf@Exemple.fr', 'rien n’est parti, rien ne s’efface');
    b.cloudflare = 'ok';
    b.refus = 'liste_pleine';
    await page.click('#arrivee .principal');
    await b.attendre(/La liste est complète/, 'un refus se dit sous le bouton');
    verifier(await page.inputValue('#la-email') === 'Neuf@Exemple.fr', 'rien ne s’efface');
    b.refus = null;
    await page.click('#arrivee .principal');
    await b.attendre(/Tu es sur la liste[\s\S]*neuf@exemple\.fr/, 'l’écran d’après, avec l’adresse');
    const envoi = b.liste[b.liste.length - 1];
    verifier(envoi.f === 'api/liste' && /^jeton-/.test(envoi.args.preuve) && envoi.args.email === 'neuf@exemple.fr' && envoi.args.telephone === 'android' && envoi.args.objectif === 'calisthenie' && envoi.args.depuis === 'moins_1_an' && envoi.args.frequence === '3' && envoi.args.outil === 'papier' && envoi.args.majeur === true && !envoi.args.piege, 'ce qui part', JSON.stringify(envoi));
    await b.photo('liste-merci');
    await page.click('.la-corriger'); await page.fill('#la-email', 'pas-envoyee@gmail.com'); await page.click('#arrivee .la-retour');
    await b.attendre(/Tu es sur la liste[\s\S]*neuf@exemple\.fr/, '« Retour » de la correction : l’adresse envoyée reste');
    await page.click('.la-corriger'); await page.fill('#la-email', 'autre@gmail.com'); await page.click('#arrivee .principal');
    await b.attendre(/Tu es sur la liste[\s\S]*autre@gmail\.com/, 'corrigée');
    verifier(b.liste[b.liste.length - 1].args.cle === envoi.args.cle, 'sous la même clé');
    await page.click('.la-retirer');
    await b.attendre(/C’est retiré/, 'retirée');
    verifier(b.liste[b.liste.length - 1].f === 'liste_attente_retirer' && b.liste[b.liste.length - 1].args.p_cle === envoi.args.cle, 'le retrait part avec la clé');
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
  // 29/12/2026 — SUR IPHONE, L'INVITATION DÉCIDE DE L'ORDRE : elle reste dans le navigateur, le compte se crée donc avant d'installer.
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const encart = (page) => page.evaluate(() => { const n = document.querySelector('#encart-installer'); return n.hidden ? null : { texte: n.innerText.replace(/\s+/g, ' ').trim(), boutons: n.querySelectorAll('button').length }; });
  const dAbord = (e) => !!e && /^Sur iPhone, installe TrainBase d’abord/.test(e.texte) && e.boutons === 1;
  const ici = (e) => !!e && /^Sur iPhone, commence ici\./.test(e.texte) && /une fois de plus/.test(e.texte) && e.boutons === 0;
  await scenario('G — iPhone, une invitation', { adresse: '/i/' + JETON, agent: IPHONE, reponse: [{ pseudo: 'nage', valide: true }] }, async (b, page) => {
    await b.attendre(/Créer un compte/i, 'l’invitation est lue');
    await page.click('#arrivee .principal');
    await b.attendre(/^CONNEXION Se connecter/, 'le formulaire d’inscription');
    let e = await encart(page);
    verifier(ici(e), 'inscription : le compte ici, l’app ensuite, une connexion de plus, sans bouton', JSON.stringify(e));
    await page.locator('#encart-installer').scrollIntoViewIfNeeded(); await b.photo('iphone-invite');
    await page.click('#btn-bascule-entree');
    await b.attendre(/^CONNEXION Créer un compte/, 'la connexion');
    e = await encart(page);
    verifier(ici(e), 'connexion : le même ordre', JSON.stringify(e));
    // Rouvert ailleurs dans l'app, l'invitation pas encore relue : jamais l'ancien ordre, même un instant.
    await page.addInitScript(() => { window.__encarts = []; const lire = () => { const n = document.querySelector('#encart-installer'), t = n && !n.hidden ? n.innerText : ''; if (t && window.__encarts.indexOf(t) < 0) window.__encarts.push(t); requestAnimationFrame(lire); }; requestAnimationFrame(lire); });
    await page.goto(new URL('/connexion', page.url()).href, { waitUntil: 'load' });
    await page.waitForSelector('#btn-invite-creer', { state: 'visible' }); await page.waitForTimeout(200);
    const vus = await page.evaluate(() => window.__encarts);
    verifier(vus.length === 1 && /commence ici/.test(vus[0]), 'pendant la lecture, rien ; puis le bon ordre', JSON.stringify(vus));
  });
  await scenario('G — iPhone, une invitation déjà servie', { adresse: '/i/' + JETON, agent: IPHONE, reponse: [] }, async (b, page) => {
    await b.attendre(/Rejoindre la liste/i, 'aucun compte à créer');
    await page.click('.arr-connexion'); await b.attendre(/^CONNEXION/, 'la connexion');
    await b.page.waitForSelector('#encart-installer:not([hidden])');
    const e = await encart(page);
    verifier(dAbord(e), 'installer d’abord, comme avant', JSON.stringify(e));
  });
  await scenario('G — iPhone, sans invitation', { adresse: '/', agent: IPHONE }, async (b, page) => {
    await b.attendre(/Rejoindre la liste/i, 'la page');
    await page.click('.arr-connexion'); await b.attendre(/^CONNEXION/, 'la connexion');
    const e = await encart(page);
    verifier(dAbord(e), 'installer d’abord, comme avant', JSON.stringify(e));
  });
  await scenario('G — Android, une invitation', { adresse: '/i/' + JETON, agent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36', reponse: [{ pseudo: 'nage', valide: true }] }, async (b, page) => {
    await b.attendre(/Créer un compte/i, 'l’invitation est lue');
    await page.click('#arrivee .principal'); await b.attendre(/^CONNEXION Se connecter/, 'le formulaire d’inscription');
    verifier(await encart(page) === null, 'aucun encart');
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

  const jamaisSeule = async (page) => {
    const vu = await page.evaluate(() => window.__vu);
    const seule = vu.filter((e) => /BARRE/.test(e) && (/attente|arrivee|vue-connexion/.test(e) || !/vue-/.test(e)));
    verifier(!seule.length, 'à aucune image la barre d’onglets sans un écran de l’app', JSON.stringify(vu));
    return vu;
  };
  await scenario('F — première ouverture, un visiteur', { adresse: '/', retard: 5000 }, async (b, page) => {
    await b.attendre(/Rejoindre la liste/i, 'la page se lit');
    verifier(await page.evaluate(() => { window.__h1 = document.querySelector('.arr-titre'); window.__img = document.querySelector('.arr-image'); return !window.THApp; }), 'avant que l’app soit là');
    await b.photo('avant-l-app');
    await page.click('.arr-connexion');
    await page.click('.arr-liste-seule');
    verifier(await page.evaluate(() => document.querySelector('.arr-connexion').textContent === 'Se connecter' && document.querySelector('.arr-liste-seule').textContent === 'Un instant…'), 'deux boutons touchés : le dernier seul attend');
    const haut = await page.evaluate(() => document.querySelector('.arr-liste-seule').getBoundingClientRect().top);
    await b.attendre(/L’app se charge, la suite s’ouvre toute seule/, 'au bout de trois secondes, la barre');
    verifier(await page.evaluate(() => document.querySelector('.arr-liste-seule').getBoundingClientRect().top) === haut, 'le bouton n’a pas bougé');
    await b.photo('bouton-trop-tot');
    await b.attendre(/Liste d’attente/, 'le formulaire s’ouvre tout seul');
    await page.click('#arrivee .la-retour');
    const d = await b.attendre(/Rejoindre la liste[\s\S]*Demande-lui une invitation/i, '« Retour » : la page, ses vrais mots');
    verifier(!/Un instant/i.test(d), 'plus rien n’attend', d);
    await jamaisSeule(page);
  });
  await scenario('F — la même page avant et après l’app', { adresse: '/', retard: 1500 }, async (b, page) => {
    await page.setViewportSize({ width: 380, height: 420 });
    await b.attendre(/Rejoindre la liste/i, 'la page se lit');
    await page.evaluate(() => { window.__h1 = document.querySelector('.arr-titre'); window.__img = document.querySelector('.arr-image'); scrollTo(0, 90); });
    await page.waitForFunction(() => 'THApp' in window, null, { polling: 100 }).catch(() => {});
    await page.waitForTimeout(2500);
    const e = await page.evaluate(() => ({ app: !!window.THApp, h1: window.__h1 === document.querySelector('.arr-titre') && window.__h1.isConnected, img: window.__img.isConnected, y: scrollY }));
    verifier(e.app && e.h1 && e.img && e.y === 90, 'même titre, même image, même position : rien ne clignote ni ne saute', JSON.stringify(e));
    const vu = await jamaisSeule(page);
    verifier(!vu.some((x) => /attente/.test(x)), 'pas d’écran d’attente ici', JSON.stringify(vu));
  });
  await scenario('F — une invitation', { adresse: '/i/' + JETON, retard: 1500, reponse: [{ pseudo: 'nage', valide: true }] }, async (b, page) => {
    await page.waitForSelector('#ouverture', { state: 'visible' });
    verifier(/L’app se charge/.test(await page.textContent('#ouverture')), 'l’attente se dit');
    await b.photo('attente');
    await b.attendre(/nage t’invite/, 'puis qui invite');
    const vu = await jamaisSeule(page);
    verifier(vu.some((x) => /Je regarde ton invitation/.test(x)) && !vu.some((x) => /attente.*arrivee/.test(x)), 'la lecture se dit sur le même écran', JSON.stringify(vu));
  });
  await scenario('F — un compte connu, téléphone neuf', { adresse: '/', retard: 1500, session: true }, async (b, page) => {
    await page.waitForSelector('#ouverture', { state: 'visible' });
    verifier(/L’app se charge/.test(await page.textContent('#ouverture')), 'l’attente se dit');
    await page.waitForSelector('#onglets', { state: 'visible' });
    await page.waitForTimeout(500);
    const vu = await jamaisSeule(page);
    verifier(!(await page.isVisible('#ouverture')), 'l’écran de l’app, puis plus d’attente', JSON.stringify(vu));
  });
  await scenario('F — l’app installée, sans compte', { adresse: '/', retard: 1500, installee: true }, async (b, page) => {
    await page.waitForSelector('#ouverture', { state: 'visible' });
    await b.attendre(/^CONNEXION/, 'l’attente, puis la connexion');
    await jamaisSeule(page);
  });

  await nav.close(); serveur.close(); rendre();
  console.log('\n' + (total - ko) + ' / ' + total + ' contrôles verts');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
