// Essai sur émulateur (branche jamais fusionnée) : le site en ligne, ouvert dans Chrome sur un Android simulé, avec une fausse base. Aucun compte réel.
'use strict';
const path = require('path'), fs = require('fs'), R = path.join(__dirname, '..');
const { chromium, _android } = require(path.join(R, 'node_modules/playwright-core'));
const { FINI } = require(path.join(R, 'tests/banc/premier-chargement.js'));
const { U, fauxSupabase, fiche, calme } = require(path.join(R, 'tests/banc/cibles-44-48.js'));
const S = process.env.SORTIE || '/tmp/sortie', LOCAL = process.env.LOCAL; fs.mkdirSync(S, { recursive: true });
const SITE = process.env.SITE || 'https://sbd-hub.pages.dev';
const REEL = process.env.TOUCHER === 'reel';
let ko = 0; const log = [];
const sain = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
const dire = (t) => { console.log(t); log.push(t); };
const verifier = (c, m, d) => { dire((c ? 'OK   ' : 'FAUX ') + m + (d === undefined ? '' : '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)))); if (!c) ko++; };
const { catalogue: reference } = require(path.join(R, 'tests/unit/helpers-programmes-de-reference.js'));
const brut = JSON.parse(fs.readFileSync(path.join(R, 'tests/unit/fixtures/catalogue-fiches-2026-12-11.json'), 'utf8'));
const NOMS = new Map((Array.isArray(brut) ? brut : Object.values(brut)).filter(Boolean).map((x) => [x.slug, x.nom]));
const CATALOGUE = Object.entries(reference()).map(([slug, f]) => { const x = fiche(slug, NOMS.get(slug) || slug, f.equipement, f.muscles_primaires, { muscles_secondaires: f.muscles_secondaires }); if (f.mouvement) x.mouvement = f.mouvement; return x; });
const HALT = fiche('developpe-couche-halteres', 'Développé couché (Haltères)', 'haltere', ['pectoraux'], { mouvement: 'poussee_horizontale' });

(async () => {
  let dev = null, nav = null;
  if (LOCAL) nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  else { [dev] = await _android.devices(); dire('Appareil : ' + dev.model() + ', Android ' + sain(String(await dev.shell('getprop ro.build.version.release'))) + ', ' + sain(String(await dev.shell('dumpsys package com.android.chrome | grep -m1 versionName')))); }
  const ouvrir = async (nom, decor, ou) => {
    const opt = { hasTouch: !REEL, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' };
    if (dev) { await dev.shell('pm clear com.android.chrome'); await dev.shell('pm grant com.android.chrome android.permission.POST_NOTIFICATIONS'); }
    const ctx = dev ? await dev.launchBrowser(opt) : await nav.newContext(Object.assign({ viewport: { width: 412, height: 800 }, hasTouch: true }, opt));
    await ctx.addInitScript((u) => { const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'essais@test' } });
      try { localStorage.setItem('th-v2-auth', J); } catch (e) { return; }
      const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c !== 'th-v2-auth') return vr.call(this, c); };
      const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); }; }, U);
    await ctx.route(/supabase\.co/, fauxSupabase(decor));
    const page = ctx.pages()[0] || await ctx.newPage(), erreurs = []; page.setDefaultTimeout(LOCAL ? 8000 : 60000);
    page.on('pageerror', (e) => erreurs.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (/\bI\d{1,3} — |invariant/i.test(m.text())) erreurs.push(m.text().slice(0, 300)); });
    let n = 0, mesure = null;
    await ctx.addInitScript(() => { window.__t = []; ['touchstart', 'touchcancel', 'click'].forEach((k) => document.addEventListener(k, (e) => { window.__t.push(k + ' ' + Math.round(performance.now()) + ' ' + String(e.target.textContent || e.target.className).trim().slice(0, 30)); }, true)); });
    // Un vrai toucher d'Android (`input tap`), pas un événement fabriqué dans la page.
    const tap = async (l) => {
      await l.scrollIntoViewIfNeeded(); await l.click({ trial: true }); await page.waitForTimeout(dev ? 700 : 100);
      if (!REEL) return l.tap();
      const b = await l.boundingBox(), v = await page.evaluate(() => ({ d: devicePixelRatio, h: innerHeight }));
      if (!mesure) { let m = null; for (let k = 0; k < 5 && !m; k++) { await dev.shell('uiautomator dump /sdcard/x.xml'); m = /class="android.webkit.WebView"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(String(await dev.shell('cat /sdcard/x.xml'))); }
        if (!m) throw new Error('page introuvable à l\u2019écran'); mesure = { bas: Number(m[4]), haut: Number(m[2]) }; mesure.h = v.h; dire('     page à l\u2019écran : ' + m.slice(1).join(',') + ' · ' + JSON.stringify(v)); }
      const haut = mesure.haut - (v.h - mesure.h) * v.d;
      await dev.shell('input tap ' + Math.round((b.x + b.width / 2) * v.d) + ' ' + Math.round(haut + (b.y + b.height / 2) * v.d)); await page.waitForTimeout(500);
    };
    const o = { tap, touches: () => page.evaluate(() => window.__t.slice(-9)).then((t) => dire('     touchers : ' + t.join(' | '))), page, photo: async (q) => { await calme(page).catch(() => {}); await page.waitForTimeout(500); const f = path.join(S, nom + '-' + (++n) + '-' + q + '.png'); if (dev) await dev.screenshot({ path: f }); else await page.screenshot({ path: f }); },
      clavier: async () => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.waitForTimeout(700); },
      tete: () => page.evaluate(() => { const b = document.querySelector('#vue-seance .bloc-seance'), h = b.querySelector('.consigne-heros'), t = (s) => { const x = b.querySelector(s); return x ? x.textContent : ''; };
        return { titre: h ? h.getAttribute('aria-label') : t('.consigne'), dit: t('.consigne-dit'), deborde: document.documentElement.scrollWidth > innerWidth }; }),
      serie: async (kg, reps, rep) => { const l = page.locator('#vue-seance .ligne-serie').filter({ has: page.locator('.ok-serie:not(.cochee)') }).first();
        if (kg) await l.locator('input').first().fill(kg); if (reps) await l.locator('input').last().fill(reps); await o.clavier(); await tap(l.locator('.ok-serie')); await calme(page);
        if (rep) { await tap(page.locator('button[data-ressenti="' + rep + '"]').first()); await calme(page); await o.touches(); } },
      fermer: async () => { verifier(!erreurs.length, nom + ' : aucune erreur de page', erreurs); await ctx.close(); } };
    await page.goto(SITE + '/', { waitUntil: 'load' });
    if (ou !== 'accueil') { await page.waitForFunction(FINI, null, { timeout: 60000 }); await page.goto(SITE + '/saisie', { waitUntil: 'load' }); await tap(page.locator('button.demarrer').first()); await page.locator('#vue-seance .ligne-serie').first().waitFor(); await calme(page); }
    return o;
  };
  const joue = async (nom, f) => { if (process.env.SEUL && !nom.startsWith(process.env.SEUL)) return; dire('\n== ' + nom); try { await f(); } catch (e) { verifier(false, nom + ' va au bout', String(e).slice(0, 600)); if (dev) await dev.screenshot({ path: path.join(S, nom + '-PANNE.png') }).catch(() => {}); } };
  const pause = { anciennete: '3_a_5_ans', objectif: 'muscle', cartes_semaine: { en_ce_moment: { r: 'non', le: '2020-01-01' } } };
  const retour = (slug) => ({ seances: 0, routine: [{ slug, series: 3, reps: 10, repos: 120 }], exercices: [HALT], profil: pause });

  await joue('1-retour', async () => {
    let o = await ouvrir('1-retour-halteres', retour('developpe-couche-halteres')); await o.photo('depart');
    await o.serie('20', '10', 'reste_6_9'); let t = await o.tete(); await o.photo('apres-6-a-9');
    verifier(/20 kg/.test(sain(t.titre)) && /Pour ton retour, je garde cette charge/.test(sain(t.dit)) && !t.deborde, 'haltères 20 kg × 10, 6 à 9 en réserve : la charge se garde', t); await o.fermer();
    o = await ouvrir('1-retour-barre', retour('developpe-couche'));
    await o.serie('70', '10', 'reste_6_9'); t = await o.tete(); await o.photo('apres-6-a-9');
    verifier(/75 kg/.test(sain(t.titre)) && !t.deborde, 'barre 70 kg × 10, 6 à 9 en réserve : 75 kg', t); await o.fermer();
  });
  await joue('2-pourquoi', async () => {
    const o = await ouvrir('2-pourquoi', { profil: { objectif: 'muscle' } }); await o.photo('seance');
    await o.tap(o.page.locator('#vue-seance .bloc-seance').first().locator('.lien-pourquoi').first()); await o.page.waitForTimeout(1200);
    const txt = await o.page.evaluate(() => { const f = Array.from(document.querySelectorAll('[role="dialog"], [id^="feuille"]')).filter((x) => !x.hidden && x.offsetHeight > 0)[0]; return f ? f.innerText : ''; });
    await o.photo('feuille'); verifier(sain(txt).length > 40 && !/undefined|NaN|null/.test(txt), 'séance normale : la feuille « Pourquoi ? » s’ouvre', sain(txt).slice(0, 700));
    await o.page.goBack().catch(() => {}); await o.page.waitForTimeout(800);
    await o.serie(null, null, null); const t = await o.tete(); await o.photo('une-serie-faite'); verifier(!!sain(t.titre) && !t.deborde, 'une série validée, la séance continue', t); await o.fermer();
  });
  await joue('3-apercu', async () => {
    const o = await ouvrir('3-apercu', { seances: 0, profilTenu: true, sansRoutine: true, catalogue: CATALOGUE, profil: { questionnaire_fait_le: null, sexe: 'non_precise', date_naissance: null, anciennete: null, objectif: null, supersets: 'oui', intention: 'progresser', cartes_semaine: { inscription: { ou: 'essentiel' } } } }, 'accueil');
    const p = o.page, q = '#questionnaire-corps ';
    const passe = async (ecran, cles) => { await p.locator('.q-corps[data-ecran="' + ecran + '"]').first().waitFor(); await p.waitForTimeout(600); for (const c of cles) await o.tap(p.locator(q + '[data-cle="' + c + '"]').first());
      if (ecran === 'toi') { const d = p.locator(q + '.q-date input'); await d.nth(0).fill('3'); await d.nth(1).fill('7'); await d.nth(2).fill('1990'); await o.clavier(); } await o.touches(); await o.tap(p.locator(q + '.q-continuer')); };
    await passe('but', ['muscle']); await passe('toi', ['homme']); await passe('anciennete', [process.env.ANC || '1_a_3_ans']);
    let vu = null;
    for (let k = 0; k < 14; k++) { await p.waitForTimeout(900);
      if (await p.evaluate(() => { const f = document.getElementById('feuille-seance'); return !!f && !f.hidden && !!f.querySelector('.ap-routine'); })) break;
      const e = await p.evaluate(() => { const c = document.querySelector('.q-corps'); return c ? { e: c.dataset.ecran, c: Array.from(c.querySelectorAll('[data-cle]')).map((x) => x.dataset.cle), b: !(document.querySelector('.q-continuer') || {}).disabled } : null; });
      dire('     écran ' + JSON.stringify(e)); if (!e || vu === e.e + k) continue;
      if (e.e === 'salle') await passe('salle', ['salle_complete']); else if (e.e === 'temps') await passe('temps', [process.env.J || '4', process.env.MIN || '60', 'oui']); else if (e.b) await o.tap(p.locator(q + '.q-continuer')); else if (e.c.length) await o.tap(p.locator(q + '[data-cle="' + e.c[0] + '"]').first()); }
    const F = '#feuille-seance ', etat = () => p.evaluate(() => { const r = document.querySelector('#feuille-seance').innerText.replace(/\s+/g, ' '); return { superset: (r.match(/Superset/g) || []).length, separer: (r.match(/Les séparer/g) || []).length, separes: (r.match(/Séparés/g) || []).length, remettre: (r.match(/Remettre/g) || []).length, deborde: document.documentElement.scrollWidth > innerWidth }; });
    const toucher = async (t) => { const b = p.locator(F + 'button', { hasText: t }).first(); await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); const y = (await b.boundingBox()).y; await o.tap(b); await p.waitForTimeout(1200); return y; };
    await p.locator(F + '.ap-routine').first().waitFor(); await o.photo('haut'); const a = await etat(); verifier(a.separer > 0, 'l’aperçu montre des supersets, chacun avec « Les séparer »', a);
    const b0 = p.locator(F + 'button', { hasText: 'Les séparer' }).first(); await b0.scrollIntoViewIfNeeded(); await o.photo('superset');
    const y = await toucher('Les séparer'); await o.photo('separes'); const b = await etat(); const y2 = (await p.locator(F + 'button', { hasText: 'Remettre' }).first().boundingBox()).y;
    verifier(b.separer === a.separer - 1 && b.separes === 1 && b.remettre === 1 && !b.deborde, '« Les séparer » : la paire est séparée, « Remettre » à la place', b); dire('     bouton à ' + Math.round(y) + ' puis ' + Math.round(y2) + ' px');
    await toucher('Remettre'); await o.photo('remis'); const c = await etat(); verifier(JSON.stringify(c) === JSON.stringify(a), '« Remettre » : tout revient comme avant', c); await o.fermer();
  });
  dire('\n' + (ko ? ko + ' FAUX' : 'TOUT EST BON')); fs.writeFileSync(path.join(S, 'resultat.txt'), log.join('\n'));
  if (nav) await nav.close(); if (dev) await dev.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
