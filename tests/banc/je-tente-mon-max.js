#!/usr/bin/env node
// tests/banc/je-tente-mon-max.js — 27/12/2026 : « JE TENTE MON MAX » (specs/deltas/2026-12-27-je-tente-mon-max.md), joué dans la vraie app (`v2/`), navigateur réel, faux Supabase
// en mémoire : le menu « ⋯ », la charge visée, la montée, les trois essais, les séries d'après ; puis « Revenir à mes séries prévues » et la série de mesure d'un débutant.
//
//   node tests/banc/je-tente-mon-max.js
//   CAPTURES=<dossier> node tests/banc/je-tente-mon-max.js      # + une capture par écran
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require('./garde-reseau.js');
const Verrou = require('./verrou.js');
const Horloge = require('./horloge.js');
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const { U, fauxSupabase, fiche, calme } = require('./cibles-44-48.js');
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });

let ko = 0;
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const DECOR = { routine: [{ slug: 'souleve_de_terre_barre', series: 3, reps: 5, repos: 180, charge: 150 }, { slug: 'squat_barre', series: 3, reps: 5, repos: 180, charge: 120 }],
  catalogue: [fiche('souleve_de_terre_barre', 'Soulevé de terre (Barre)', 'barre', ['ischio_jambiers'], { mouvement: 'charniere' }), fiche('squat_barre', 'Squat (Barre)', 'barre', ['quadriceps'], { mouvement: 'squat' })],
  profil: { anciennete: '3_5_ans', objectif: 'les_deux' } };

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(largeur, decor) {
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'max@test' } })), U);
    await ctx.route(/supabase\.co/, fauxSupabase(Object.assign({}, DECOR, decor || {})));
    const page = await ctx.newPage(), erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache && window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button.demarrer').first().click({ timeout: 60000 });
    await page.locator('#vue-seance .ligne-serie').first().waitFor({ timeout: 30000 });
    await calme(page);
    const bloc = page.locator('#vue-seance .bloc-seance').first();
    let n = 0;
    const o = {
      page, bloc,
      lire: () => page.evaluate(() => {
        const b = document.querySelector('#vue-seance .bloc-seance'), c = b.querySelector('.proposition-max'), t = (s) => { const x = c && c.querySelector(s); return x ? x.textContent : ''; };
        const h = b.querySelector('.consigne-heros'), g = b.querySelector('.consigne-dit');
        return { titre: h ? h.getAttribute('aria-label') : (b.querySelector('.consigne') || {}).textContent, detail: g ? g.textContent : '', cote: t('.pc-detail'), puce: !!b.querySelector('.a-puce-intention, .puce-zone, .lien-pourquoi') || /null/.test(b.innerText),
          boutons: c ? Array.from(c.querySelectorAll('button')).map((x) => x.textContent) : [], petits: c ? Array.from(c.querySelectorAll('button')).filter((x) => x.getBoundingClientRect().height < 44).length : 0,
          lignes: Array.from(b.querySelectorAll('.ligne-serie')).map((l) => Array.from(l.querySelectorAll('input')).map((i) => i.value || '(' + i.placeholder + ')').join('×')), deborde: document.documentElement.scrollWidth > innerWidth };
      }),
      photo: async (nom) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + (++n) + '-' + nom.replace(/[^a-z0-9]+/gi, '-') + '.png') }); },
      ecran: async (nom, titre, detail) => {
        await calme(page);
        const e = await o.lire();
        verifier(titre instanceof RegExp ? titre.test(sain(e.titre)) : sain(e.titre) === titre, '[' + largeur + '] ' + nom + ' : ' + titre, sain(e.titre) + ' ¦ ' + sain(e.detail) + ' ¦ ' + e.boutons.map(sain).join('|') + ' ¦ ' + e.lignes.map(sain).join(' '));
        if (detail) verifier(detail.test(sain(e.detail)), '[' + largeur + '] ' + nom + ' : ' + detail, sain(e.detail));
        verifier(!e.deborde && !e.petits, '[' + largeur + '] ' + nom + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify([e.deborde, e.petits]));
        verifier(!e.puce, '[' + largeur + '] ' + nom + ' : ni fourchette du jour, ni « Pourquoi », ni « null »');
        await o.photo(nom);
        return e;
      },
      menu: async () => { await bloc.locator('[aria-label*="ctions"], .menu-exo, .plus-exo').first().click(); await calme(page); },
      feuille: async (texte) => { await page.locator('#feuille-contenu button', { hasText: texte }).first().click(); await calme(page); },
      bouton: async (texte) => { await bloc.locator('.proposition-max button', { hasText: texte }).first().click(); await calme(page); },
      // Valider toutes les lignes pas faites (la montée, puis l'essai), et répondre à la question d'effort de l'essai.
      tout: async (reponse, reps) => {
        for (;;) {
          const l = bloc.locator('.ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') });
          const reste = await l.count();
          if (!reste) return;
          if (reste === 1 && reps !== undefined) await l.first().locator('input').last().fill(String(reps));
          await l.first().locator('.ok-serie').click();
          await calme(page);
          if (reste === 1) { if (reponse) { await page.locator('button[data-ressenti="' + reponse + '"]').first().click(); await calme(page); } return; }
        }
      },
      fermer: async () => { verifier(!erreurs.length, '[' + largeur + '] aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); }
    };
    return o;
  }

  try {
    for (const largeur of [360, 390]) {
      console.log('\n══ Un max au soulevé, ' + largeur + ' px ══');
      let o = await ouvrir(largeur);
      await o.menu(); await o.photo('menu');
      await o.feuille('Je tente mon max');
      const f = sain(await o.page.locator('#feuille-contenu').innerText());
      verifier(/Tu vises combien/.test(f) && /Ta barre la plus lourde : 150 kg × 5/.test(f), 'la feuille demande la charge, avec la barre la plus lourde', f);
      verifier((await o.page.locator('#feuille-contenu input').inputValue()) === '', 'la case est vide');
      await o.photo('feuille');
      await o.page.locator('#feuille-contenu input').fill('250');
      await o.feuille('Voir la montée');
      const loin = sain(await o.page.locator('#feuille-contenu').innerText());
      verifier(/Tu vises 250 kg \?/.test(loin) && /Garder 250 kg/.test(loin), 'une charge loin au-dessus se confirme', loin);
      await o.photo('confirmer');
      await o.feuille('Changer la charge');
      await o.page.locator('#feuille-contenu input').fill('172,5');
      await o.feuille('Voir la montée');
      const e1 = await o.ecran('la montée', 'Tu vises 172,5 kg', /^Garde la barre contre toi, monte franchement\.$/);
      verifier(/^Mises de côté : .*3 séries\.$/.test(sain(e1.cote)), 'les séries prévues sont dites de côté', e1.cote);
      await o.tout('reste_2');
      verifier(/cible 5:00/.test(sain(await o.page.locator('body').innerText())), 'le repos avant l’essai suivant est de 5 min');
      await o.ecran('l’essai 2 est posé seul', /^Essai 2 : /, /on monte\. Repos : \d min\.$/);
      await o.tout('reste_1');
      await o.ecran('l’essai 3 est le but', 'Essai 3 : 172,5 kg × 1', /c’est ton but/);
      await o.tout('reste_0');
      const fin = await o.ecran('la fin', 'Ton max mesuré : 172,5 kg');
      verifier(fin.boutons.length === 1 && /^Faire mes 2 séries : /.test(sain(fin.boutons[0])), 'les séries d’après se proposent', fin.boutons.join('|'));
      await o.bouton('Faire mes 2 séries');
      const apres = await o.lire();
      verifier(apres.lignes.length === fin.lignes.length + 2, 'deux séries de plus', apres.lignes.join(' '));
      await o.photo('series-d-apres');
      await o.tout(null);
      await o.fermer();

      o = await ouvrir(largeur);
      const avant = (await o.lire()).lignes;
      await o.menu(); await o.feuille('Je tente mon max');
      await o.page.locator('#feuille-contenu input').fill('172.5');
      await o.feuille('Voir la montée');
      await o.bouton('Revenir à mes séries prévues');
      const retour = await o.lire();
      verifier(retour.lignes.join() === avant.join() && !retour.boutons.length, '« Revenir à mes séries prévues » rend les mêmes lignes', retour.lignes.join(' ') + ' / ' + avant.join(' '));
      await o.menu(); await o.feuille('Je tente mon max');
      await o.page.locator('#feuille-contenu input').fill('172.5');
      await o.feuille('Voir la montée');
      await o.tout('reste_2');
      await o.tout(null, 0);
      await o.page.locator('#vue-seance button', { hasText: 'Oui, manquée' }).first().click();
      await o.ecran('un essai raté', /^Pas encore /, /^Ton dernier essai réussi : /);
      await o.fermer();

      o = await ouvrir(largeur, { profil: { anciennete: 'moins_1_an', objectif: 'muscle' } });
      await o.menu(); await o.feuille('Je tente mon max');
      const d = sain(await o.page.locator('#feuille-contenu').innerText());
      verifier(/Faire une série de mesure/i.test(d) && /Plutôt viser mon max/.test(d), 'un débutant : la série de mesure d’abord, son max possible', d);
      await o.photo('feuille-debutant');
      await o.feuille('Faire une série de mesure');
      await o.ecran('la série de mesure', 'On mesure ta force');
      await o.fermer();
    }
  } finally { await nav.close(); serveur.close(); rendre(); }
  console.log(ko ? '\n❌ ' + ko + ' échec(s)' : '\n✅ « Je tente mon max » tient');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('ERREUR DU BANC :', e && e.stack || e); process.exit(1); });
