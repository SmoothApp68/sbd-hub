#!/usr/bin/env node
// tests/banc/film-annee.js — LE FILM DE L'ANNÉE (24/12/2026), joué dans un navigateur réel, sans carte graphique : la machine la plus lente qui soit.
//
//   · `essai` : le film se charge en entier (scènes, statue, polices, sons), chaque chapitre dessine une image, l'image et la vidéo se fabriquent et partent
//     par l'app ; aucune erreur de page, aucun refus de la CSP de l'app ;
//   · `1` (tout le monde) : cette machine est trop lente, donc l'app joue SEULE les écrans d'avant ;
//   · une scène qui ne se charge pas : même secours ; un réseau qui pend : « Fermer » reste là ;
//   · des personnes inventées très différentes (`fixtures/film-personnes.js`) : à chacune son film et ses chapitres, aucun texte ne sort de l'image ;
//   · une année qu'aucun film ne sait dire : les écrans, sans charger une seule scène ;
//   · le lien d'essai, dans la vraie app (faux Supabase) : il s'ouvre avant la synchronisation, qui attend sa fermeture ;
//   · le film du Winter Arc de personnes inventées (`fixtures/winter-personnes.js`), et sans 3D il se ferme en le disant ;
//   · la fin du film est la fin (« Partager », « Revoir »), même avec un Winter Arc ; « Fermer » ferme tout.
//
//   node tests/banc/film-annee.js            CAPTURES=<dossier> : une image par chapitre
'use strict';
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js'), Verrou = require('./verrou.js'), F = require('./fixtures/film-annee.js'), PERSONNES = require('./fixtures/film-personnes.js'), WINTER = require('./fixtures/winter-personnes.js');
const { U, fauxSupabase } = require('./cibles-44-48.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0;
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
// La politique de sécurité de l'app, la vraie : un style ou un script en ligne serait refusé ici comme en ligne.
const CSP = /<meta http-equiv="Content-Security-Policy"[\s\S]*?">/.exec(fs.readFileSync(path.join(R, 'v2/index.html'), 'utf8'))[0];
const PAGE = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">' + CSP + '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"></head><body>' +
  '<div id="annee" class="annee" role="dialog" hidden></div>' + ['modele', 'periode', 'silhouettes', 'annee'].map((f) => '<script src="/js/' + f + '.js"></script>').join('') + '</body></html>';

(async () => {
  await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2') }), port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: fs.existsSync(CHROME) ? CHROME : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ouvrir = async (vue, casse, muet, essai, lecteur) => {   // `essai` : donné, `vue` est `faits.filmDeWinterArc`
    const ctx = await nav.newContext({ viewport: { width: 240, height: 520 }, deviceScaleFactor: lecteur ? lecteur.points || 2 : 1, serviceWorkers: 'block', hasTouch: true, acceptDownloads: true });
    // ce que l'œil voit pendant la préparation : la toile du film, tant que la barre d'avance est là. Elle a clignoté sur un vrai téléphone (25/12/2026)
    await ctx.addInitScript(() => { window.TOILE = { images: 0, vues: 0 }; (function voir() { const c = document.getElementById('c'), a = document.getElementById('avance'); if (c && a && window.LecteurDuFilm && !a.hidden) { window.TOILE.images++; if (getComputedStyle(c).visibility !== 'hidden') window.TOILE.vues++; } setTimeout(voir, 4); })(); });
    const page = await ctx.newPage(), erreurs = [], lus = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) erreurs.push(m.text()); });
    page.on('request', (q) => { if (/\/annee\/|annee-film/.test(q.url())) lus.push(q.url().replace(/.*\//, '')); });
    await page.route('**/film-banc', (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
    if (casse) await page.route('**/annee/' + casse, (r) => r.abort());
    if (lecteur) await page.route('**/annee/lecteur.js', lecteur);
    if (muet) await page.route(muet, () => {});   // le réseau pend : ni réponse, ni échec
    await page.goto('http://localhost:' + port + '/film-banc');
    if (essai !== undefined) await page.evaluate(([w, e]) => { window.FERME = 0; window.ET = window.THAnnee.ouvrirLeWinterArc(document.getElementById('annee'), { faits: w, essai: e, surSortie: () => { window.FERME++; }, surRepli: (r) => { window.REPLI = r; } }); }, [vue, essai]);
    else await page.evaluate((v) => { window.FERME = 0; v.surFermer = () => { window.FERME++; }; window.PARTIS = []; v.liens = { general: 'https://app.test', inviter: () => Promise.resolve('https://app.test/i/JETON'), partie: () => window.PARTIS.push('partie'), copier: () => { window.PARTIS.push('copier'); return Promise.resolve(); } }; window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), v); }, vue);
    return { ctx, page, erreurs, lus, film: () => page.frames().find((f) => f !== page.mainFrame() && f.url() === 'about:srcdoc') };
  };
  const enEcrans = (page, delai) => page.waitForFunction(() => window.ET.interne && window.ET.interne.etat && document.getElementById('annee').dataset.ecran !== 'film', null, { timeout: delai }).then(() => true, () => false);
  try {
    console.log('\n══ LE FILM ENTIER');
    let b = await ouvrir(F.vue({ film: 'essai', winterArc: F.WINTER }, { tete: Object.assign({}, F.bilan().tete, { nonComptees: 408 }) }));
    const pret = await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 }).then(() => true, () => false);
    verifier(pret && !b.erreurs.length, 'il se charge et se dit prêt, sans erreur ni refus de sécurité', b.erreurs.join(' | ') || await b.page.evaluate(() => document.getElementById('annee').dataset.repli));
    const f = b.film(), toile = await f.evaluate(() => Object.assign({ prete: getComputedStyle(document.getElementById('c')).visibility }, window.TOILE));
    verifier(toile.images > 3 && !toile.vues && toile.prete === 'visible', 'l’essai de vitesse ne se voit pas : la toile ne se montre qu’avec la première image du film', JSON.stringify(toile));
    // aussitôt prêt, avant tout autre geste : au premier instant où le bouton du son s'ouvre, la musique est déjà fabriquée
    verifier(await f.evaluate(async () => { const pause = (ms) => new Promise((r) => setTimeout(r, ms)); while (document.getElementById('go').disabled) await pause(20); return Promise.race([Son.fabriquer().then(() => true), pause(50).then(() => false)]); }), 'le bouton du son ne s’ouvre qu’une fois la musique prête');
    const vues = await f.evaluate(() => { const c = document.getElementById('c'); Film.taille(180, 390); return Film.CHAPITRES.map((x) => { Film.dessiner(x.photo); return { cle: x.cle, url: c.toDataURL('image/jpeg', .8) }; }); });
    verifier(vues.map((v) => v.cle).join(' ') === 'ouverture tonnes muscle avance medailles charge plaque', 'les sept chapitres des écrans d’avant, sous le même nom', vues.map((v) => v.cle).join(' '));
    verifier(vues.every((v) => v.url.length > 6000) && new Set(vues.map((v) => v.url)).size === 7, 'chaque chapitre dessine son image', vues.map((v) => v.url.length).join(' '));
    // la signature : en grand sur le dernier écran ; en petit sur ce qui se partage, jamais les deux
    const signe = await f.evaluate(() => { const ecrire = CanvasRenderingContext2D.prototype.fillText; let n = 0; CanvasRenderingContext2D.prototype.fillText = function (x) { if (x === 'Train') n++; return ecrire.apply(this, arguments); }; Film.taille(180, 320);
      const noms = (faire) => Film.CHAPITRES.map((x) => { n = 0; Film.dessiner(1); n = 0; faire(x.photo); return n; }).join(''), ecran = noms((t) => Film.dessiner(t)); Signature.partage = true; const partage = noms((t) => LecteurDuFilm.signer(t)); Signature.partage = false; CanvasRenderingContext2D.prototype.fillText = ecrire; return ecran + ' ' + partage; });
    verifier(signe === '0000001 1111111', 'l’app signe le dernier écran en grand, et chaque image partagée une seule fois', signe);
    if (CAPTURES) vues.forEach((v) => fs.writeFileSync(path.join(CAPTURES, v.cle + '.jpg'), Buffer.from(v.url.split(',')[1], 'base64')));
    const debutDuSon = await f.evaluate(async () => { const p = await Son.fabriquer(), d = p.getChannelData(0), n = p.sampleRate / 2; let s = 0; for (let i = 0; i < n; i++) s += d[i] * d[i]; return Math.round(10 * Math.log10(s / n)); });
    verifier(debutDuSon > -32, 'la musique s’entend dès la première demi-seconde', debutDuSon + ' dB');
    // un téléphone met du temps à ouvrir le son : l'image l'attend
    await f.evaluate(() => { const r = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { return new Promise((ok) => setTimeout(ok, 700)).then(() => r.call(this)); }; });
    await f.click('#go');
    verifier(await f.waitForFunction(() => LecteurDuFilm.etat().entree !== null, null, { timeout: 60000 }).then(() => f.evaluate(() => LecteurDuFilm.etat().entree === 0), () => false), 'l’image et la musique partent ensemble', await f.evaluate(() => LecteurDuFilm.etat().entree));
    await b.page.waitForTimeout(600);
    verifier(await f.evaluate(() => LecteurDuFilm.etat().joue), 'un toucher le lance');
    await f.evaluate(() => { document.getElementById('zone').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
    verifier(await f.waitForFunction(() => { const n = document.getElementById('note'); return !n.hidden && /^408 séries/.test(n.textContent) && LecteurDuFilm.etat().t > 5.8; }, null, { timeout: 30000 }).then(() => true, () => false), 'l’écran des tonnes dit les séries qui n’y sont pas');
    if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, 'note.png') });
    await f.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })); });
    await f.click('#bpart'); await f.click('#pimage'); await f.waitForSelector('#envois:not([hidden]) #envoyer', { timeout: 60000 });
    if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, 'envois.png') });
    verifier(await f.evaluate(() => [...document.querySelectorAll('#envois button')].map((x) => x.textContent).join('|')) === 'Envoyer à un ami|Publier en story|Copier le lien', 'prêt : à un ami, en story, ou le lien seul');
    await f.click('#copier');
    verifier(await f.waitForFunction(() => document.getElementById('copier').textContent === 'Lien copié', null, { timeout: 5000 }).then(() => true, () => false) && await b.page.evaluate(() => window.PARTIS.join()) === 'copier', '« Copier le lien » copie le lien général');
    // un téléphone qui sait partager : ce qui part avec le fichier, selon le bouton
    await b.page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true }); Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.PARTIS.push(d.text); return Promise.resolve(); } }); });
    await f.click('#envoyer'); await b.page.waitForFunction(() => window.PARTIS.length >= 3, null, { timeout: 5000 }).catch(() => {});
    await f.click('#publier'); await b.page.waitForFunction(() => window.PARTIS.length >= 4, null, { timeout: 5000 }).catch(() => {});
    const partis = await b.page.evaluate(() => window.PARTIS.slice(1).join(' ~ '));
    verifier(partis === 'Mon année 2026. Je t’invite sur TrainBase :\nhttps://app.test/i/JETON ~ partie ~ Mon année 2026.\nhttps://app.test', 'à un ami part l’invitation, en story le lien général', partis);
    await b.page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }); });
    const [recu] = await Promise.all([b.page.waitForEvent('download', { timeout: 20000 }), f.click('#envoyer')]);
    verifier(recu.suggestedFilename() === 'trainbase-annee-2026-ouverture.png' && await f.waitForFunction(() => /Enregistré/.test(document.getElementById('fdit').textContent), null, { timeout: 5000 }).then(() => true, () => false), 'l’image part par l’app, et le film le dit', recu.suggestedFilename());
    const clip = await f.evaluate(async () => { Film.taille(144, 256); const x = await LecteurDuFilm.video(1, 1.5, 5e5, () => {}); return { nom: x.nom, octets: x.data.size }; }).catch((e) => ({ nom: String(e), octets: 0 }));
    verifier(clip.octets > 2000 && /\.(mp4|webm)$/.test(clip.nom), 'la vidéo se fabrique, son compris', JSON.stringify(clip));
    await f.click('#ferme');
    verifier(await f.evaluate(() => [...document.querySelectorAll('#fin button')].map((x) => x.textContent).join('|')) === 'Partager|Revoir', 'la fin du film est la fin : « Partager » et « Revoir », rien après');
    await b.page.evaluate(() => window.ET.fermer());
    verifier(await b.page.evaluate(() => document.getElementById('annee').hidden && window.FERME === 1), 'fermer ferme tout, une fois');
    verifier(!b.erreurs.length, 'toujours aucune erreur', b.erreurs.join(' | '));
    await b.ctx.close();

    console.log('\n══ À CHACUN SON FILM');
    const vus = new Set(['avion']);
    for (const [i, p] of PERSONNES.entries()) {
      // le film des charges seul vient d'être joué, avec ses avions : on ne le rejoue que pour un objet pas encore vu ; les autres années n'ont pas de film
      const objet = p.film === 'charges' && p.vue.bilan.tonnes.objet.cle; if (!p.film || (objet && !p.scenes.includes('montee') && vus.has(objet))) continue; vus.add(objet);
      b = await ouvrir(Object.assign({}, p.vue, { film: 'essai' }));
      const ok = await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 }).then(() => true, () => false);
      const r = ok && await b.film().evaluate(() => {
        const c = document.getElementById('c'), dehors = [], mots = [], croises = []; let ecrits = 0, boites = []; Film.taille(180, 320);
        const ecrire = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (x, X, Y) { const m = this.getTransform(), w = this.measureText(x).width * m.a, X1 = X * m.a + m.e, g = this.textAlign === 'center' ? X1 - w / 2 : this.textAlign === 'right' ? X1 - w : X1; ecrits++; mots.push(x); if (g < 0 || g + w > this.canvas.width) dehors.push(x);
          if (this.globalAlpha > .2) { const b = this.measureText(x), h = Y * m.d + m.f, z = { x, g, d: g + w, h: h - b.actualBoundingBoxAscent * m.d, b: h + b.actualBoundingBoxDescent * m.d }; boites.forEach((o) => { if (o.x !== x && z.g < o.d && z.d > o.g && z.h < o.b && z.b > o.h) croises.push(o.x + ' × ' + x); }); boites.push(z); }
          return ecrire.apply(this, arguments); };
        // la page cardio pose ses notes d'après la personne : jamais deux textes l'un sur l'autre, à aucun moment (le même mot qui change de taille se fond en lui-même)
        const cardio = Film.CHAPITRES.find((x) => x.cle === 'escale'); if (cardio) for (let t = cardio.de + .1; t < cardio.a; t += .25) { boites = []; Film.dessiner(t); } const croisesDuCardio = croises.slice();
        const vues = Film.CHAPITRES.map((x) => { Film.dessiner(x.photo); return { cle: x.cle, url: c.toDataURL('image/jpeg', .8) }; });
        const rec = Film.CHAPITRES.find((x) => x.cle === 'records'); let compte = null; if (rec) { Film.dessiner(rec.de); mots.length = 0; Film.dessiner(rec.photo); compte = mots.slice(); }
        CanvasRenderingContext2D.prototype.fillText = ecrire; return { vues, dehors, croises: croisesDuCardio, compte, nan: mots.some((x) => /NaN|undefined/.test(x)), ecrits, suivis: Film.CHAPITRES.every((x, k, l) => !!x.nom && x.a > x.de && (!k || Math.abs(l[k - 1].a - x.de) < 1e-6)) };
      });
      verifier(ok && !b.erreurs.length && r.vues.map((v) => v.cle).join(' ') === p.scenes && r.suivis, p.cas + ' : ' + p.scenes, b.erreurs.join(' | ') || (r ? r.vues.map((v) => v.cle).join(' ') : 'pas prêt'));
      if (ok) verifier(r.vues.every((v) => v.url.length > 4000) && new Set(r.vues.map((v) => v.url)).size === r.vues.length && !r.dehors.length && r.ecrits > 6, '   chaque scène dessine, aucun texte coupé', r.dehors.join(' | ') || r.vues.map((v) => v.url.length).join(' '));
      if (ok && p.scenes.includes('escale')) verifier(!r.croises.length, '   sa page cardio : jamais deux textes l’un sur l’autre', [...new Set(r.croises)].slice(0, 4).join(' | '));
      if (ok && r.compte) verifier(r.compte.includes(String(p.vue.medaillesAnnee.total)) && !r.nan, '   ses records : le compte est fini sur la photo de la scène', r.compte.join(' | '));
      // la montée posée au milieu : la musique dure autant que l'image, sans trou aux deux coutures
      if (ok && p.scenes.includes('montee')) {
        const m = await b.film().evaluate(async () => { const s = await Son.fabriquer(), d = s.getChannelData(0), n = s.sampleRate / 4 | 0; let bas = 0; for (let k = 0; k < (Film.DUREE - 1) * 4; k++) { let e = 0; for (let i = 0; i < n; i++) e += d[k * n + i] ** 2; bas = Math.min(bas, 10 * Math.log10(e / n)); } return { ecart: Math.abs(s.duration - Film.DUREE), bas: Math.round(bas) }; });
        verifier(m.ecart < .1 && m.bas > -55, '   sa musique couvre tout le film, sans silence', JSON.stringify(m));
      }
      if (ok && CAPTURES) r.vues.forEach((v, k) => fs.writeFileSync(path.join(CAPTURES, 'personne-' + i + '-' + k + '-' + v.cle + '.jpg'), Buffer.from(v.url.split(',')[1], 'base64')));
      await b.ctx.close();
    }

    console.log('\n══ LE WINTER ARC, À CHACUN LE SIEN');
    for (const [i, p] of WINTER.PERSONNES.entries()) {
      b = await ouvrir(WINTER.filmDe(p), null, null, true);
      const ok = await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 }).then(() => true, () => false);
      const r = ok && await b.film().evaluate(async () => {
        const c = document.getElementById('c'), dehors = [], mots = []; Film.taille(180, 390);
        const ecrire = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (x, X) { const w = this.measureText(x).width, g = this.textAlign === 'center' ? X - w / 2 : this.textAlign === 'right' ? X - w : X; mots.push(x); if (g < 0 || g + w > this.canvas.width) dehors.push(x); return ecrire.apply(this, arguments); };
        const vues = Film.CHAPITRES.map((x) => { Film.dessiner(x.photo); return { cle: x.cle, url: c.toDataURL('image/jpeg', .85) }; }); CanvasRenderingContext2D.prototype.fillText = ecrire;
        const s = await Son.fabriquer(), d = s.getChannelData(0), n = s.sampleRate / 2 | 0; let bas = 0, haut = 0; for (let k = 0; k < (Film.DUREE - 1.5) * 2; k++) { let e = 0; for (let j = 0; j < n; j++) e += d[k * n + j] * d[k * n + j]; bas = Math.min(bas, 10 * Math.log10(e / n + 1e-12)); } for (let j = 0; j < d.length; j++) haut = Math.max(haut, Math.abs(d[j]));
        return { vues, dehors, nan: mots.some((x) => /NaN|undefined|null/.test(x)), duree: Film.DUREE, ecart: Math.abs(s.duration - Film.DUREE), bas: Math.round(bas), haut: +haut.toFixed(2) };
      });
      verifier(ok && !b.erreurs.length && r.vues.length === p.faits.mouvements.length + 2 && new Set(r.vues.map((v) => v.url)).size === r.vues.length && !r.dehors.length && !r.nan, p.nom + ' : une scène par mouvement, aucun texte coupé', b.erreurs.join(' | ') || (r ? r.dehors.join(' | ') + ' ' + r.vues.map((v) => v.cle).join(' ') : await b.page.evaluate(() => window.REPLI)));
      if (ok) verifier(r.ecart < .1 && r.bas > -55 && r.haut <= 1, '   sa musique dure autant que lui (' + Math.round(r.duree) + ' s), sans trou ni son coupé', JSON.stringify([r.ecart, r.bas, r.haut]));
      if (ok && CAPTURES) r.vues.forEach((v, k) => fs.writeFileSync(path.join(CAPTURES, 'winter-' + i + '-' + k + '-' + v.cle + '.jpg'), Buffer.from(v.url.split(',')[1], 'base64')));
      if (ok && !i) { const n = await b.film().evaluate(async () => { Film.taille(144, 256); const x = await LecteurDuFilm.video(1, 1.5, 5e5, () => {}); return { nom: x.nom, octets: x.data.size }; }).catch((e) => ({ nom: String(e), octets: 0 })); verifier(n.octets > 2000 && /^trainbase-winter-arc-2026-/.test(n.nom), '   sa vidéo se fabrique, à son nom', JSON.stringify(n)); }
      await b.page.evaluate(() => window.ET.fermer()); verifier(await b.page.evaluate(() => document.getElementById('annee').hidden && window.FERME === 1), '   fermer ferme tout, une fois'); await b.ctx.close();
    }
    b = await ouvrir(WINTER.filmDe(WINTER.PERSONNES[0]), 'hiver.js', null, false);
    verifier(await b.page.waitForFunction(() => window.REPLI && window.FERME === 1 && document.getElementById('annee').hidden, null, { timeout: 60000 }).then(() => true, () => false), 'un fichier du film qui manque : il se ferme, et la carte le saura');
    await b.ctx.close();

    console.log('\n══ TA SILHOUETTE, QUAND RIEN N’EST DIT');
    b = await ouvrir(F.vue({ film: 'essai' }));
    await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 });
    verifier(await b.film().evaluate(() => !document.getElementById('silhouette')), 'déjà dite : on ne la demande pas');
    await b.page.evaluate(() => window.ET.fermer());
    await b.page.evaluate((v) => { delete document.getElementById('annee').dataset.film; window.CHOIX = []; v.surFermer = () => {}; v.surSilhouette = (x) => window.CHOIX.push(x); window.ET = window.THAnnee.ouvrir(document.getElementById('annee'), v); }, F.vue({ film: 'essai' }));
    await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 });
    const deux = b.film();
    verifier(await deux.isVisible('#silhouette') && await deux.isVisible('#gomuet'), 'jamais dite : le départ la propose, et « Lancer » reste possible sans répondre');
    if (CAPTURES) await b.page.screenshot({ path: path.join(CAPTURES, 'silhouette.png') });
    await b.page.evaluate(() => { delete document.getElementById('annee').dataset.film; }); b.lus.length = 0;
    await deux.click('#femme');
    verifier(await b.page.waitForFunction(() => document.getElementById('annee').dataset.film, null, { timeout: 100000 }).then(() => true, () => false) && b.lus.includes('statue-femme.js') && await b.page.evaluate(() => window.CHOIX.join() === 'femme') && await b.film().evaluate(() => !document.getElementById('silhouette')), '« Femme » : le choix est gardé, le film repart avec sa statue et ne redemande pas', b.lus.join(' '));
    verifier(!b.erreurs.length, 'aucune erreur', b.erreurs.join(' | '));
    await b.ctx.close();

    // DES TÉLÉPHONES SIMULÉS (26/12/2026) : une image coûte `cout` ms à la finesse 2 (selon ses pixels), et la carte graphique qu'on attend met `reveil` ms de plus à se réveiller. Un vrai
    // téléphone jouait le film à 59 images par seconde, mais l'essai, qui attendait après chaque image, le disait trop lent.
    console.log('\n══ L’ESSAI DE VITESSE, SUR DES TÉLÉPHONES SIMULÉS');
    const simule = async (cout, reveil, points, suite) => {
      const joue = await ouvrir(F.vue({ film: '1' }), null, null, undefined, Object.assign((r) => r.fetch().then(async (x) => r.fulfill({ response: x, body: '(' + ((c, v) => {
        const creer = Film.creer; let h = 0, file = 0; performance.now = () => h;
        Film.creer = (toile, etape) => creer(toile, etape).then(() => { const large = toile.getBoundingClientRect().width * 2; Film.K.R.getContext().readPixels = () => { h += v + file; file = 0; };
          Film.dessiner = () => { file += c * (window.ALLEGE ? .8 : 1) * Math.pow(Film.L()[0] / large, 2); }; const a = Film.alleger; Film.alleger = () => { window.ALLEGE = true; a(); }; });
      }).toString() + ')(' + cout + ',' + reveil + ');' + await x.text() })), { points: points }));
      const pret = await joue.page.waitForFunction(() => document.getElementById('annee').dataset.film || document.getElementById('annee').dataset.repli, null, { timeout: 100000 }).then(() => joue.page.evaluate(() => document.getElementById('annee').dataset.repli || ''), () => 'rien');
      const e = pret ? { repli: pret } : await joue.film().evaluate(() => LecteurDuFilm.etat()); if (suite) e.fin = await suite(joue.page, joue.film()); await joue.ctx.close(); return e;
    };
    const honor = await simule(14, 32), moyen = await simule(110, 32), endormi = await simule(130, 90), lent = await simule(700, 32), dits = JSON.stringify([honor, moyen, endormi, lent]);
    verifier(honor.echelle >= 1.3 && !honor.leger, 'un bon téléphone que l’attente endort : le film, en image nette, disques entiers', dits);
    verifier(moyen.echelle >= .9 && moyen.leger && moyen.ms <= 42, 'un téléphone moyen : le film, image réduite et disques allégés', dits);
    verifier(!endormi.repli && endormi.ms <= 42, 'un téléphone moyen dont la carte graphique est longue à se réveiller : le film aussi, le réveil ne compte pas', dits);
    verifier(lent.repli === 'lent', 'un téléphone trop lent même au plus bas : les écrans d’avant', dits);

    // LA DERNIÈRE PAGE EN PLEINE TAILLE (26/12/2026) : le film arrêté redessine sa seule image avec tous les points que l'écran et l'appareil permettent ; dès qu'elle rebouge, la taille du film revient.
    const aLaFin = async (page, f) => {
      const L = () => f.evaluate(() => Film.L()[0]), grande = (n) => f.waitForFunction((x) => Film.L()[0] > x, n, { timeout: 8000 }).then(L, () => 0), petite = await L(), out = { petite };
      await f.click('#gomuet'); await f.evaluate(() => { for (let k = 1; k < Film.CHAPITRES.length; k++) document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
      await f.waitForSelector('#fin:not([hidden])', { timeout: 60000 }); out.grande = await grande(petite); out.film = await f.evaluate(() => LecteurDuFilm.etat().echelle * 240);
      await f.evaluate(() => { window.VIDEES = 0; const t = Film.taille, d = Film.dessiner; let vide = false; Film.taille = (w, h) => { const l = Film.L().join(); t(w, h); if (Film.L().join() !== l) vide = true; }; Film.dessiner = (x) => { vide = false; d(x); }; (function voir() { requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { if (vide) window.VIDEES++; voir(); }; c.port2.postMessage(0); }); })(); });
      await page.mouse.move(120, 260); await page.mouse.down(); await page.mouse.move(150, 260, { steps: 4 }); await f.waitForFunction((x) => Film.L()[0] < x, out.grande, { timeout: 8000 }).catch(() => {}); out.tournee = await L(); await page.mouse.up(); out.lachee = await grande(out.tournee);
      await page.mouse.click(120, 260); await page.waitForTimeout(200); out.touchee = await L();
      await f.click('#revoir'); await page.waitForTimeout(200); out.revue = await L(); out.vides = await f.evaluate(() => window.VIDEES); return out;
    };
    const finMoyen = (await simule(200, 32, 3, aLaFin)).fin, finBon = (await simule(14, 32, 3, aLaFin)).fin, fins = JSON.stringify([finMoyen, finBon]), juste = (x) => x.lachee === x.grande && x.touchee === x.grande && x.tournee < x.grande && x.revue < x.grande && !x.vides;
    verifier(finBon.grande === 720, 'un bon téléphone : la dernière page prend tous les points de l’écran', fins);
    verifier(finMoyen.grande > finMoyen.petite * 1.5 && finMoyen.grande < 720, 'un téléphone moyen : elle est plus nette aussi, sans dépasser ce qu’il dessine en un quart de seconde', fins);
    verifier(juste(finBon) && juste(finMoyen), 'le doigt ou « Revoir » : la taille du film revient, puis la pleine taille quand le doigt se lève, jamais une image vide', fins);

    console.log('\n══ LE SECOURS : LES ÉCRANS D’AVANT');
    b = await ouvrir(F.vue({ film: '1' })); const h0 = Date.now();
    verifier(await enEcrans(b.page, 120000) && await b.page.evaluate(() => document.getElementById('annee').dataset.repli) === 'lent', 'un appareil trop lent : l’app y passe seule, avant la première image', await b.page.evaluate(() => document.getElementById('annee').dataset.repli));
    console.log('      (' + Math.round((Date.now() - h0) / 100) / 10 + ' s, chargement compris)');
    await b.ctx.close();
    b = await ouvrir(F.vue({ film: '1' }), 'ecran-plaque.js');
    verifier(await enEcrans(b.page, 60000) && /ecran-plaque/.test(await b.page.evaluate(() => document.getElementById('annee').dataset.repli)), 'un fichier du film qui manque : pareil');
    await b.ctx.close();
    const croix = async () => { await b.page.click('#annee .fermer', { timeout: 5000 }); return b.page.evaluate(() => document.getElementById('annee').hidden && window.FERME === 1); };
    b = await ouvrir(F.vue({ film: '1' }), null, '**/annee/film.css');
    await b.page.waitForSelector('#annee iframe.film', { state: 'attached' });
    verifier(await croix().catch(() => false), 'le réseau pend pendant le film : « × » est là, et ferme');
    await b.ctx.close();
    b = await ouvrir(F.vue({ film: '1' }), 'ecran-plaque.js', '**/js/bilan3d.js');
    await b.page.waitForFunction(() => document.getElementById('annee').dataset.repli, null, { timeout: 60000 });
    verifier(await croix().catch(() => false), 'il pend encore au retour vers les écrans : « × » aussi');
    await b.ctx.close();
    b = await ouvrir(F.vue({ film: '1' }, { zones: F.ZONES.slice(0, 1) }));
    verifier(await enEcrans(b.page, 20000) && b.lus.join() === 'annee-film.js', 'une année sans film : les écrans, et aucune scène chargée', b.lus.join(' '));
    await b.ctx.close();
    b = await ouvrir(F.vue({ film: null }));
    verifier(await enEcrans(b.page, 20000) && !b.lus.length, 'le film fermé : les écrans, et pas un octet du film', b.lus.join(' '));
    await b.ctx.close();

    console.log('\n══ LE LIEN D’ESSAI, DANS LA VRAIE APP');
    const ctx = await nav.newContext({ viewport: { width: 360, height: 800 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block' });
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'film@test' } })), U);
    const faux = fauxSupabase();
    let synchros = 0;   // `HEAD sets` : la synchronisation compte les séries de la base avant de les lire
    await ctx.route(/supabase\.co/, (r) => { if (r.request().method() === 'HEAD' && /\/sets(\?|$)/.test(r.request().url())) synchros++; return faux(r); });
    const app = await ctx.newPage(), ouvert = () => app.evaluate(() => !document.getElementById('annee').hidden);
    await app.goto('http://127.0.0.1:' + port + '/');
    await app.waitForFunction(() => Promise.all([window.THCache.lireMeta('profil'), window.THCache.compterMagasin('series')]).then((x) => !!x[0] && x[1] > 0), null, { timeout: 60000 });
    await app.waitForTimeout(1000);   // l'entrée finit d'écrire : le téléphone d'une personne qui a déjà ouvert l'app
    synchros = 0;
    await app.goto('http://127.0.0.1:' + port + '/?garde=0&bilan=2026&film=essai');
    verifier(await app.waitForFunction(() => !document.getElementById('annee').hidden, null, { timeout: 20000 }).then(() => true, () => false), 'il ouvre « Ton année » sans la garde du coach');
    await app.waitForTimeout(1500);
    verifier(synchros === 0 && await ouvert(), 'la synchronisation attend sa fermeture', synchros);
    await app.locator('#annee .fermer').first().click();
    for (let i = 0; i < 50 && !synchros; i++) await app.waitForTimeout(200);
    await app.waitForTimeout(2500);
    verifier(synchros > 0 && !(await ouvert()), 'fermé, la synchronisation part, et il ne revient pas', synchros);
    await ctx.close();
  } catch (e) { verifier(false, 'exception', e && e.stack); }
  await nav.close(); serveur.close();
  console.log('\n' + (ko ? '❌ ' + ko + ' contrôle(s) en échec' : '✅ le film de l’année : tout est vert') + '\n');
  process.exit(ko ? 1 : 0);
})();
