#!/usr/bin/env node
// tests/banc/reprise-ecran.js — « ON REPART EN DOUCEUR ? » À L'ÉCRAN (23/12/2026) : la vraie app, un faux Supabase, un historique qui s'arrête.
//
// Les cartes de reprise ne se jouaient dans aucun banc : c'est en lançant l'app qu'on a vu la carte ne pas se poser à l'ouverture (PR 1216). Ici, l'historique du
// décor s'arrête il y a 3 jours et l'horloge du NAVIGATEUR est avancée : la dernière séance a plus de quatre semaines, ou plus de douze.
//
//   A  cinq semaines : la carte des charges à l'ouverture, « Oui », et la carte des figures tout de suite sous « Noté… » (deux boutons de même poids, une note,
//      aucun « Conseillé ») ; l'app rouverte aussitôt, la réponse encore en route : la carte est toujours là ; la marche d'en dessous à la place de la figure,
//      « Reprendre ma figure » ;
//   B  cinq semaines : « Garder ma figure », aucune tenue max ;
//   C  plus de douze semaines : moins de séries, la marche d'en dessous proposée ;
//   D  « Non, comme d'habitude » aux charges : aucune carte des figures, la séance d'un jour ordinaire.
//   E  (24/12/2026, REP-3) une SECONDE coupure : la réponse d'une coupure d'avant est dans le profil (l'ancienne forme) ; la question se repose, la réponse se range
//      sous sa coupure, l'ancienne reste telle quelle ;
//   F  (REP-2) elle est revenue et a tout refait : plus aucune carte ;
//   G  (REP-2) elle a tout refait sauf un exercice : la carte ne promet que pour lui.
// Et, partout : aucun plan refusé par la garde du coach (`THPlan.creerGarde`, active sur 127.0.0.1), aucune erreur de page.
//
//   node tests/banc/reprise-ecran.js
//   CAPTURES=<dossier> node tests/banc/reprise-ecran.js
'use strict';
const path = require('path');
const fs = require('fs');
const R = path.join(__dirname, '../..');
const { chromium } = require(path.join(R, 'node_modules/playwright-core'));
const Garde = require(path.join(R, 'tests/banc/garde-reseau.js'));
const { creer } = require(path.join(R, 'v2-atelier/banc/serveur-pages.js'));
const Verrou = require(path.join(R, 'tests/banc/verrou.js'));
const Horloge = require(path.join(R, 'tests/banc/horloge.js'));
const { U, fauxSupabase, fiche } = require(path.join(R, 'tests/banc/cibles-44-48.js'));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const CAPTURES = process.env.CAPTURES || null;
if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
let ko = 0, total = 0;
const verifier = (c, m, d) => { total++; console.log((c ? '   ✅ ' : '   ❌ ') + m + (c || d === undefined ? '' : '  → ' + d)); if (!c) ko++; };
const JOUR = 86400000;

// Le décor : la routine du banc des cibles (trois exercices à charge), plus une figure en secondes et les deux marches sous elle.
const figure = (slug, nom, rang, seuil) => fiche(slug, nom, 'poids_du_corps', ['grand_dorsal'],
  { mesure: 'temps', charge: 'aucune', nature: 'habilete', habilete: true, echelle: 'front_lever', echelle_rang: rang, echelle_seuil_s: seuil });
const DECOR = {
  profilTenu: true,
  exercices: [figure('front-lever-groupe', 'Front Lever Groupé', 1, 20), figure('front-lever-groupe-avance', 'Front Lever Groupé Avancé', 2, 12), figure('front-lever-une-jambe', 'Front Lever Une Jambe', 3, 10)],
  lignes: [{ slug: 'front-lever-une-jambe', series: 3, reps: null, repos: 120, duree: [10, 6, 6] }]
};
const FIGURE = 'front-lever-une-jambe', DESSOUS = 'front-lever-groupe-avance';

(async () => {
  const rendre = await Verrou.prendre('reprise');
  const serveur = creer({ racine: path.join(R, 'v2') });
  const port = await Verrou.ecouter(serveur);
  const nav = await Garde.lancer(chromium, { executablePath: CHROME, args: ['--no-sandbox'] });
  const base = 'http://127.0.0.1:' + port;
  // Un scénario : un compte neuf (contexte et fausse base neufs), l'horloge du navigateur avancée de `jours`.
  // `decor` : ce qui s'ajoute au décor pour ce scénario (`profil`, `retours` : `fauxSupabase`).
  const scenario = async (nom, jours, jouer, decor) => {
    console.log('\n══ ' + nom + ' ══');
    const errs = [], garde = [];
    const ctx = await nav.newContext({ viewport: { width: 380, height: 820 }, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
    try {
      // L'heure du banc (tests/banc/horloge.js), avancée de `jours` dans le navigateur seulement : l'historique du décor, daté par Node, a alors l'âge voulu.
      await ctx.addInitScript(Horloge.scriptNavigateur(Horloge.DECALAGE + jours * JOUR));
      await ctx.addInitScript((u) => {
        const J = JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: u, email: 'reprise@test' } });
        localStorage.setItem('th-v2-auth', J);
        const vr = Storage.prototype.removeItem; Storage.prototype.removeItem = function (c) { if (c === 'th-v2-auth') return; return vr.call(this, c); };
        const vs = Storage.prototype.setItem; Storage.prototype.setItem = function (c, v) { return vs.call(this, c, c === 'th-v2-auth' ? J : v); };
      }, U);
      await ctx.route(/supabase\.co/, fauxSupabase(Object.assign({}, DECOR, decor || {})));
      const page = await ctx.newPage();
      // Ce que l'app écrit dans `cartes_semaine` (la file du profil), dans l'ordre.
      const cartes = [];
      page.on('request', (q) => { if (!/\/profiles\b/.test(q.url()) || (q.method() !== 'PATCH' && q.method() !== 'POST')) return;
        let b = null; try { b = q.postDataJSON(); } catch (e) { b = null; }
        const l = Array.isArray(b) ? b[0] : b; if (l && l.cartes_semaine) cartes.push(l.cartes_semaine); });
      page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
      page.on('console', (m) => { if (m.type() === 'error' && /garde du coach/.test(m.text())) garde.push(m.text().slice(0, 400)); });
      const accueil = async () => {
        await page.goto(base + '/', { waitUntil: 'load' });
        await page.waitForSelector('#vue-liste:not([hidden])', { timeout: 60000 });
        // La carte attend les séances, le profil et les routines : on lui laisse le temps de se poser, sans l'exiger (un scénario vérifie son absence).
        await page.waitForFunction(() => { const c = document.getElementById('coach-accueil'); return !!c && !c.hidden && !!c.querySelector('.coach-accueil'); }, null, { timeout: 15000 }).catch(() => {});
      };
      const carte = () => page.evaluate(() => {
        const n = document.getElementById('coach-accueil'), c = n && !n.hidden ? n.querySelector('.coach-accueil') : null;
        const p = n && !n.hidden ? n.querySelector('[data-coach-pose]') : null, pose = p ? p.textContent.replace(/\s+/g, ' ').trim() : null;
        if (!c) return { cle: null, pose: pose };
        const t = (s) => { const x = c.querySelector(s); return x ? x.textContent.replace(/\s+/g, ' ').trim() : null; };
        return { cle: c.getAttribute('data-equilibre'), pose: pose, tete: t('.avis-nom'), fait: t('.coach-fait'), note: t('[data-note-sans-reco]'), conseille: /Conseillé/.test(c.textContent),
          boutons: Array.from(c.querySelectorAll('.eq-actions button')).map((b) => [b.textContent.trim(), b.className]) };
      });
      const repondre = async (libelle) => {
        const avant = await page.evaluate(() => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return p ? p.textContent : null; });
        await page.locator('#coach-accueil .eq-actions button', { hasText: libelle }).first().click();
        await page.waitForFunction((a) => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return !!p && p.textContent !== a; }, avant, { timeout: 15000 }).catch(() => {});
        return page.evaluate(() => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return p ? p.textContent.replace(/\s+/g, ' ').trim() : null; });
      };
      const demarrer = async () => {
        await page.goto(base + '/saisie', { waitUntil: 'load' });
        await page.waitForSelector('button.demarrer', { timeout: 60000 });
        await page.evaluate(() => document.querySelector('button.demarrer').click());
        await page.waitForFunction(() => document.querySelectorAll('#vue-seance .ligne-serie').length > 0, null, { timeout: 30000 });
        await page.waitForTimeout(800);   // la reprise se pose à la création, juste après les lignes
      };
      // Un exercice de la séance à l'écran : son texte, le nombre de lignes, ce que portent ses champs (fantôme ou valeur).
      const exo = (slug) => page.evaluate((s) => {
        const l = document.querySelector('#vue-seance .legende-exo[data-exo="' + s + '"]'), b = l ? l.closest('.bloc-seance') : null;
        if (!b) return null;
        return { texte: b.innerText.replace(/\s+/g, ' ').trim(), lignes: b.querySelectorAll('.ligne-serie').length,
          champs: Array.from(b.querySelectorAll('.ligne-serie')).map((x) => Array.from(x.querySelectorAll('input')).map((i) => i.value || i.placeholder || '').join(' ')),
          reprendre: !!b.querySelector('[data-reprendre-figure]') };
      }, slug);
      const photo = async (f) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, f + '.png') }); };
      await jouer({ page, accueil, carte, repondre, demarrer, exo, photo, cartes });
      verifier(garde.length === 0, 'aucun plan refusé par la garde du coach', garde.join(' | '));
      verifier(errs.length === 0, 'aucune erreur de page', errs.join(' | '));
    } catch (e) {
      verifier(false, '[exception] ' + nom, String(e && e.stack || e).slice(0, 600));
    } finally { await ctx.close(); }
  };

  try {
    await scenario('A. Cinq semaines : les charges, puis les figures ; la marche d’en dessous, « Reprendre ma figure »', 30, async (b) => {
      await b.accueil();
      let c = await b.carte();
      verifier(c.cle === 'reprise_douce' && c.tete === 'On repart en douceur ?', '⚠️ à l’ouverture de l’app, la carte des charges est posée', JSON.stringify(c));
      verifier(JSON.stringify((c.boutons || []).map((x) => x[0])) === JSON.stringify(['Oui', 'Non, comme d’habitude']), 'ses deux gestes', JSON.stringify(c.boutons));
      verifier(!/moins de séries/.test(c.fait || ''), 'sous douze semaines, elle ne parle pas de séries', c.fait);
      await b.photo('A1-carte-des-charges');
      verifier(/^Noté : on repart en douceur\./.test(await b.repondre(/^Oui$/) || ''), '« Oui » se dit, avec « Annuler »');
      c = await b.carte();
      verifier(c.cle === 'reprise_figures' && /^Noté : on repart en douceur\./.test(c.pose || ''), '⚠️ la carte des figures vient tout de suite, sous « Noté… », sans rouvrir l’app', JSON.stringify(c));
      await b.photo('A1b-figures-sous-la-note');
      // L'app rouverte aussitôt : la réponse attend peut-être encore son envoi. La carte se repose quand même (`chargerProfil`, le chemin de l'envoi en attente).
      await b.accueil();
      c = await b.carte();
      verifier(c.cle === 'reprise_figures' && c.pose === null, '⚠️ l’app rouverte aussitôt après « Oui » : la carte des figures est là', JSON.stringify(c));
      verifier(/^Front Lever Une Jambe : tu gardes ta figure avec des tenues de 6 s, sans chercher ton max, ou tu reprends par la marche d’en dessous pour une séance : Front Lever Groupé Avancé\./.test(c.fait || ''),
        'elle dit les deux façons, la durée du calcul et le nom de la marche d’en dessous', c.fait);
      verifier(JSON.stringify(c.boutons) === JSON.stringify([['Garder ma figure', 'oui'], ['Front Lever Groupé Avancé', 'oui'], ['Non, comme d’habitude', 'discret']]),
        '⚠️ deux boutons de même poids, puis « Non, comme d’habitude »', JSON.stringify(c.boutons));
      verifier(!!c.note && c.conseille === false, 'une note à la place de la reco : aucun « Conseillé »', JSON.stringify([c.note, c.conseille]));
      verifier(!/absen|coupure|pause|semaines?|mois|%/i.test((c.fait || '') + (c.note || '')), 'ni durée, ni pourcentage, ni absence');
      await b.photo('A2-carte-des-figures');
      verifier(/^Noté : la marche d’en dessous à ta première séance\./.test(await b.repondre(/^Front Lever Groupé Avancé$/) || ''), 'le choix se dit, avec « Annuler »');
      verifier((await b.carte()).cle === null, 'la note seule : plus aucune question');
      await b.demarrer();
      let d = await b.exo(DESSOUS), f = await b.exo(FIGURE);
      verifier(!!d && f === null, '⚠️ à la création de la séance, la marche d’en dessous tient la place de la figure', JSON.stringify([!!d, !!f]));
      verifier(!!d && /Reprise : la marche d'en dessous à la place de Front Lever Une Jambe, pour cette séance\. Jusqu'à 12 s, pas plus\./.test(d.texte), 'sa phrase dit le plafond du jour', d && d.texte.slice(0, 260));
      verifier(!!d && d.lignes === 3 && /^00:12$/.test(d.champs[0]) && d.champs[1] === '', 'trois lignes ; le champ de la première porte le seuil (0:12), les suivantes attendent', JSON.stringify(d && d.champs));
      verifier(!!d && d.reprendre, '« Reprendre ma figure » est là');
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && couche.lignes === 3 && /72/.test(couche.champs[0]), 'les charges repartent plus léger (80 kg : 72 kg), trois séries comme d’habitude', JSON.stringify(couche && couche.champs));
      await b.photo('A3-seance-marche-d-en-dessous');
      await b.page.evaluate(() => document.querySelector('#vue-seance [data-reprendre-figure]').click());
      await b.page.waitForFunction((s) => !!document.querySelector('#vue-seance .legende-exo[data-exo="' + s + '"]'), FIGURE, { timeout: 15000 }).catch(() => {});
      d = await b.exo(DESSOUS); f = await b.exo(FIGURE);
      verifier(d === null && !!f, '⚠️ « Reprendre ma figure » : la figure revient à sa place', JSON.stringify([!!d, !!f]));
      verifier(!!f && /Reprise : pas de max aujourd'hui\. Tes tenues : 6 s, d'après ton max de la dernière fois, 10 s\./.test(f.texte) && !/Essaie de faire mieux/.test(f.texte),
        'elle revient gardée : aucune tenue max le jour du retour', f && f.texte.slice(0, 260));
      verifier(!!f && JSON.stringify(f.champs) === JSON.stringify(['00:06', '00:06', '00:06']) && !f.reprendre, 'trois tenues de 6 s, plus de bouton', JSON.stringify(f && f.champs));
      await b.photo('A4-figure-reprise');
    });

    await scenario('B. Cinq semaines : « Garder ma figure »', 30, async (b) => {
      await b.accueil();
      await b.repondre(/^Oui$/);
      verifier(/^Noté : pas de max à ta première séance\./.test(await b.repondre(/^Garder ma figure$/) || ''), 'le choix se dit');
      await b.accueil();
      verifier((await b.carte()).cle === null, 'la question ne revient pas', JSON.stringify(await b.carte()));
      await b.demarrer();
      const f = await b.exo(FIGURE);
      verifier(!!f && (await b.exo(DESSOUS)) === null, 'la figure reste dans la séance');
      verifier(!!f && /Reprise : pas de max aujourd'hui\. Tes tenues : 6 s, d'après ton max de la dernière fois, 10 s\./.test(f.texte), '⚠️ sa phrase : pas de max aujourd’hui', f && f.texte.slice(0, 260));
      verifier(!!f && JSON.stringify(f.champs) === JSON.stringify(['00:06', '00:06', '00:06']) && !/\bmax\b(?! aujourd| de la)/.test(f.texte.replace(/pas de max aujourd'hui|ton max de la dernière fois/g, '')),
        '⚠️ trois tenues de 6 s, aucune ligne « max »', JSON.stringify(f && [f.champs, f.texte.slice(0, 300)]));
      await b.photo('B1-figure-gardee');
    });

    await scenario('C. Plus de douze semaines : moins de séries, la marche d’en dessous proposée', 100, async (b) => {
      await b.accueil();
      let c = await b.carte();
      verifier(c.cle === 'reprise_douce' && /Ta première séance compte aussi moins de séries\./.test(c.fait || ''), '⚠️ la carte des charges annonce moins de séries', c.fait);
      await b.repondre(/^Oui$/);
      c = await b.carte();
      verifier(c.cle === 'reprise_figures' && /je te propose la marche d’en dessous à la place, pour ta première séance : Front Lever Groupé Avancé\. Si tu la tiens 12 s, je te repropose ta figure la fois d’après\./.test(c.fait || ''),
        '⚠️ la carte des figures propose la marche d’en dessous, et dit ce qui ramène la figure', c.fait);
      verifier(JSON.stringify((c.boutons || []).map((x) => x[0])) === JSON.stringify(['Oui', 'Non, comme d’habitude']) && !!c.note && c.conseille === false, '« Oui » ou « Non, comme d’habitude », une note, aucun « Conseillé »', JSON.stringify(c));
      await b.photo('C1-carte-des-figures');
      await b.repondre(/^Oui$/);
      await b.demarrer();
      const couche = await b.exo('developpe-couche'), d = await b.exo(DESSOUS);
      verifier(!!couche && couche.lignes === 2, '⚠️ une barre à 3 séries en garde 2 à la séance où elle revient', couche && String(couche.lignes));
      verifier(!!d && (await b.exo(FIGURE)) === null && d.lignes === 3, 'la marche d’en dessous tient la place de la figure (ses tenues ne baissent pas : limite dite)', d && String(d.lignes));
      await b.photo('C2-seance');
    });

    await scenario('D. « Non, comme d’habitude » aux charges : aucune carte des figures', 30, async (b) => {
      await b.accueil();
      verifier(/^Noté : on repart comme d’habitude\./.test(await b.repondre(/^Non, comme d’habitude$/) || ''), '« Non » se dit');
      verifier((await b.carte()).cle === null, 'sous la note, aucune carte');
      await b.accueil();
      verifier((await b.carte()).cle === null, '⚠️ pas de carte des figures après un « Non » aux charges', JSON.stringify(await b.carte()));
      await b.demarrer();
      const f = await b.exo(FIGURE);
      verifier(!!f && /Ton max la dernière fois : 10 s\./.test(f.texte) && !/Reprise/.test(f.texte), 'la figure d’un jour ordinaire', f && f.texte.slice(0, 200));
    });

    // Le jour civil d'un instant, à Paris (le fuseau du navigateur du banc).
    const jourDe = (t) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date(t));
    await scenario('E. Une seconde coupure : la question se repose, la réponse se range sous SA coupure', 30, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === 'reprise_douce' && c.tete === 'On repart en douceur ?', '⚠️ une réponse à une coupure d’avant ne vaut pas pour celle-ci : la carte est posée', JSON.stringify(c));
      // L'envoi part par la file du profil, après le geste : on attend la requête elle-même.
      const envoi = b.page.waitForRequest((q) => /\/profiles\b/.test(q.url()) && q.method() !== 'GET' && /reprises_douces/.test(q.postData() || ''), { timeout: 15000 }).catch(() => null);
      verifier(/^Noté : on repart en douceur\./.test(await b.repondre(/^Oui$/) || ''), '« Oui » se dit');
      await envoi;
      const ecrit = b.cartes.filter((x) => x.reprises_douces)[0] || null;
      const cles = ecrit ? Object.keys(ecrit.reprises_douces) : [];
      verifier(!!ecrit && cles.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(cles[0]) && ecrit.reprises_douces[cles[0]].r === 'oui',
        '⚠️ la réponse s’écrit sous sa coupure (le dernier jour d’avant)', JSON.stringify(ecrit && ecrit.reprises_douces));
      verifier(!!ecrit && !!ecrit.reprise_douce && ecrit.reprise_douce.r === 'non', '⚠️ la réponse de la coupure d’avant reste telle quelle (jamais réécrite)', JSON.stringify(ecrit && ecrit.reprise_douce));
      await b.accueil();
      verifier((await b.carte()).cle !== 'reprise_douce', 'la question ne revient pas pour cette coupure', JSON.stringify(await b.carte()));
      await b.demarrer();
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && /72/.test(couche.champs[0]), 'les charges repartent plus léger (80 kg : 72 kg)', JSON.stringify(couche && couche.champs));
    }, { profil: (fin) => ({ cartes_semaine: { reprise_douce: { r: 'non', le: jourDe(fin - 150 * JOUR) } } }) });

    await scenario('F. Revenue depuis six jours, tout refait à ses charges : plus aucune carte', 37, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === null && c.pose === null, '⚠️ ni la carte des charges ni celle des figures : il ne reste rien à doser', JSON.stringify(c));
      await b.demarrer();
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && couche.lignes === 3 && /80/.test(couche.champs[0]) && !/Reprise/.test(couche.texte), 'la séance d’un jour ordinaire, à 80 kg', JSON.stringify(couche && [couche.champs, couche.texte.slice(0, 160)]));
    }, { retours: [{ jours: 31 }] });

    await scenario('G. Revenue, tout refait sauf le développé couché : la carte ne promet que pour lui', 37, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === 'reprise_douce' && /^Je pars plus léger qu’avant sur un exercice\. Quand tes reps passent, la charge remonte à la séance suivante\./.test(c.fait || ''),
        '⚠️ la carte dit le nombre et ne promet rien pour les exercices déjà refaits', c.fait);
      verifier(!/Aux exercices avec une charge|première séance/.test(c.fait || ''), 'ni « aux exercices avec une charge », ni « ta première séance »', c.fait);
      await b.photo('G1-carte-partielle');
      await b.repondre(/^Oui$/);
      await b.demarrer();
      const couche = await b.exo('developpe-couche'), militaire = await b.exo('developpe-militaire');
      verifier(!!couche && /72/.test(couche.champs[0]), '⚠️ le développé couché repart plus léger (72 kg)', JSON.stringify(couche && couche.champs));
      verifier(!!militaire && /40/.test(militaire.champs[0]), '⚠️ le développé militaire, déjà refait, garde sa charge (40 kg)', JSON.stringify(militaire && militaire.champs));
    }, { retours: [{ jours: 31, sans: ['developpe-couche'] }] });
  } finally {
    await nav.close(); await new Promise((f) => serveur.close(f)); rendre && rendre();
  }
  console.log('\n' + total + ' contrôles · ' + (ko ? '❌ ' + ko + ' en échec' : '✅ tout passe'));
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
