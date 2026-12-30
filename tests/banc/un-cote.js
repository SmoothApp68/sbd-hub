#!/usr/bin/env node
// tests/banc/un-cote.js — 30/12/2026 : UN CÔTÉ APRÈS L'AUTRE (specs/deltas/2026-12-30-exercices-a-un-bras.md), joué dans la vraie app (`v2/`), navigateur réel, faux Supabase
// en mémoire : la question sur les anciennes séances et ses réponses, « Soit 32 kg × 10 par bras. », l'oubli de doubler, et la toute première série.
//
//   node tests/banc/un-cote.js
//   CAPTURES=<dossier> node tests/banc/un-cote.js      # + une capture par écran
'use strict';
// Le jour de la mise en ligne, toujours : la question ne porte que sur les séances d'avant `THUnCote.DEPUIS`, un historique daté d'aujourd'hui finirait par passer après.
process.env.BANC_HORLOGE = process.env.BANC_HORLOGE || '2026-12-30T11:00:00';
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
const verifier = (c, m, d) => { console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 700))); if (!c) ko++; };
const SLUG = 'tirage_poitrine_un_bras';
const DECOR = { profilTenu: true, routine: [{ slug: SLUG, series: 3, reps: 10, repos: 120, charge: 64 }],
  exercices: [fiche(SLUG, 'Tirage Poitrine Un Bras (Poulie)', 'poulie', ['grand_dorsal'], { mouvement: 'tirage_vertical' })] };

(async () => {
  const rendre = await Verrou.prendre();
  const serveur = creer({ racine: path.join(R, 'v2'), gzip: true });
  const base = 'http://127.0.0.1:' + await Verrou.ecouter(serveur, 0);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });

  async function ouvrir(nom, largeur, decor) {
    console.log('\n══ ' + nom + ', ' + largeur + ' px ══');
    const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    if (Horloge.DECALAGE) await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE));
    await ctx.addInitScript((u) => localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'cote@test' } })), U);
    await ctx.route(/supabase\.co/, fauxSupabase(Object.assign({}, DECOR, decor || {})));
    const page = await ctx.newPage(), erreurs = [], reponses = [];
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    page.on('request', (r) => { if (r.method() === 'GET' || !/\/profiles/.test(r.url())) return; const c = ([].concat(r.postDataJSON())[0] || {}).cartes_semaine; if (c && c.un_cote) reponses.push(c.un_cote); });
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.THCache && window.THCache.lireMeta('profil').then((p) => !!p), null, { timeout: 60000 });
    await page.goto(base + '/saisie', { waitUntil: 'load' });
    await page.locator('button.demarrer').first().click({ timeout: 60000 });
    await page.locator('#vue-seance .ligne-serie').first().waitFor({ timeout: 30000 });
    await calme(page);
    let n = 0;
    const bloc = page.locator('#vue-seance .bloc-seance').first();
    const o = {
      page, bloc, reponses,
      ecran: async (quoi) => {
        await calme(page);
        const e = await bloc.evaluate((b) => ({ texte: b.innerText, deborde: document.documentElement.scrollWidth > innerWidth,
          petits: Array.from(b.querySelectorAll('.proposition-exercice button, .question-serie button')).filter((x) => x.getBoundingClientRect().height < 43.9).map((x) => x.textContent) }));
        verifier(!e.deborde && !e.petits.length, quoi + ' : rien ne déborde, boutons de 44 px au moins', JSON.stringify([e.deborde, e.petits]));
        if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, largeur + '-' + nom.replace(/[^a-z0-9]+/gi, '-') + '-' + (++n) + '.png') });
        return sain(e.texte);
      },
      toucher: async (texte) => { await bloc.locator('button', { hasText: texte }).first().click(); await calme(page); },
      serie: async (charge, reps) => {
        // La première série de travail à faire : les chauffes portent un « C ».
        const lignes = bloc.locator('.ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') });
        const l = lignes.nth((await lignes.allInnerTexts()).findIndex((t) => /^\d/.test(t.trim())));
        await l.locator('input').first().fill(String(charge));
        if (reps) await l.locator('input').last().fill(String(reps));
        await l.locator('.ok-serie').click(); await calme(page);
      },
      fermer: async () => { verifier(!erreurs.length, 'aucune erreur de page ni alerte du coach', erreurs.join(' | ')); await ctx.close(); }
    };
    return o;
  }

  try {
    let a = await ouvrir('Les deux bras, puis un oubli', 360);
    let t = await a.ecran('la question');
    verifier(/64 kg × 10 : un bras, ou les deux \?/.test(t) && /Tes anciennes séances ne changent pas\./.test(t), 'la question montre une vraie série à elle', t);
    verifier(!/Soit /.test(t), 'tant qu’on ne sait pas, aucune moitié n’est dite', t);
    await a.toucher('Les deux bras');
    t = await a.ecran('la réponse');
    const vu = /(\d+(?:,\d+)?) kg × (\d+)/.exec(t), soit = /Soit (\d+(?:,\d+)?) kg × (\d+) par bras\./.exec(t);
    verifier(!!soit && !!vu && parseFloat(soit[1].replace(',', '.')) * 2 === parseFloat(vu[1].replace(',', '.')) && soit[2] === vu[2], 'sous la charge demandée, sa moitié par bras, aux mêmes reps', t);
    verifier(!/un bras, ou les deux/.test(t) && a.reponses.length === 1 && a.reponses[0].r === 'deux', 'la question ne revient pas, la réponse est rangée', JSON.stringify(a.reponses));
    await a.serie(32, 10);
    t = await a.ecran('l’oubli de doubler');
    verifier(/32 kg, c’est pour un seul bras \?/.test(t) && /tu avais noté 64 pour les deux\.|Je te demande /.test(t), '32 tapé pour 64 : la question le dit', t);
    await a.toucher('Oui, noter 64');
    const faite = await a.bloc.locator('.ligne-serie').first().evaluate((l) => ({ kg: l.querySelector('input').value, cochee: !!l.querySelector('.ok-serie.cochee') }));
    verifier(faite.kg === '64' && faite.cochee, '« Oui, noter 64 » : 64 écrit et la série validée, d’un seul geste', JSON.stringify(faite));
    await a.fermer();

    a = await ouvrir('Un seul bras', 390);
    await a.toucher('Un seul bras');
    t = await a.ecran('la réponse');
    verifier(!/Soit |les deux bras/.test(t) && /un seul bras/.test(t), 'rien n’est divisé, l’aide dit « un seul bras »', t);
    await a.serie(32, 10);
    t = await a.ecran('32 tapé');
    verifier(!/c’est pour un seul bras/.test(t), 'on ne lui demande pas si elle a oublié de doubler', t);
    await a.fermer();

    a = await ouvrir('J’ai changé en route', 390);
    await a.toucher('J’ai changé en route');
    t = await a.ecran('la date');
    verifier(/Depuis quand tu notes les deux ensemble \?/.test(t), 'la date est demandée', t);
    verifier(!a.reponses.length, 'rien n’est écrit avant la date', JSON.stringify(a.reponses));
    await a.toucher('Retour');
    await a.toucher('Passer');
    t = await a.ecran('« Passer »');
    verifier(!/ou les deux \?|Soit /.test(t) && a.reponses.length === 1 && a.reponses[0].r === 'sans', '« Passer » : la question s’en va, rien n’est supposé', t + JSON.stringify(a.reponses));
    await a.fermer();

    a = await ouvrir('J’ai changé en route, pas refait depuis', 360);
    await a.toucher('J’ai changé en route');
    const jour = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    await a.bloc.locator('input[type="date"]').fill(jour);
    await a.toucher('Valider');
    t = await a.ecran('la date donnée');
    verifier(a.reponses.length === 1 && a.reponses[0].r === 'periode' && a.reponses[0].avant === jour, 'la date est rangée', JSON.stringify(a.reponses));
    const gris = await a.bloc.locator('.ligne-serie input').evaluateAll((l) => l.map((x) => x.value || x.placeholder).filter((x) => /64/.test(x)));
    verifier(!gris.length, 'aucune case ne porte l’ancienne charge', JSON.stringify(gris));
    verifier(/les deux/.test(t) && !/un seul bras|Soit |ou les deux \?/.test(t) && !/64 kg × 11/.test(t), 'aucune charge tirée de l’ancienne façon de noter : on cherche, les deux ensemble', t);
    await a.serie(60, 10);
    t = await a.ecran('la première série de la recherche');
    verifier(/60 kg notés, soit 30 par bras\./.test(t) && !/un seul bras|sûr/.test(t), 'la recherche part de ce qui vient d’être noté, sans rien reprocher', t);
    await a.fermer();

    a = await ouvrir('La toute première fois', 360, { seances: 0 });
    t = await a.ecran('avant la série');
    verifier(!/ou les deux \?/.test(t) && /les deux/.test(t), 'aucune question sur un passé qui n’existe pas, l’aide dit de noter les deux', t);
    const passer = a.bloc.locator('button', { hasText: 'Je ne sais pas' });
    if (await passer.count()) { await passer.first().click(); await calme(a.page); }
    await a.serie(16, 10);
    t = await a.ecran('après la série');
    verifier(/16 kg notés, soit 8 par bras\./.test(t), 'la première série dit ce que l’app a compris', t);
    await a.fermer();
  } catch (e) { ko++; console.log('   ❌ le banc s’est arrêté : ' + (e && e.stack || e)); }
  await nav.close(); serveur.close(); if (rendre) await rendre();
  console.log('\n' + (ko ? '❌ ' + ko + ' contrôle(s) en échec' : '✅ un côté après l’autre : tout est vert'));
  process.exit(ko ? 1 : 0);
})();
