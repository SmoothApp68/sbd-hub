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
//   G  (REP-2) elle a tout refait sauf un exercice : la carte ne promet que pour lui ;
//   H  (24/12/2026) sans coupure, deux questions ajoutées après coup manquent : la carte, les deux écrans, ce qui s'écrit, « Annuler », « Plus tard » ;
//   I  (24/12/2026) la relance d'une question remise il y a plus de sept jours.
//   J  (27/12/2026) la question restée sans réponse se pose au départ de la séance, celle des figures ensuite ; la séance démarre toute seule ;
//   K  fermer la feuille ne démarre rien ; « Non » démarre comme d'habitude.
//   L  (27/12/2026) les derniers jours de décembre, « Ton film arrive » : sous la reprise, puis à qui n'a rien (ni séance, ni routine, ni but), « Importer », « Non ».
// Et, partout : aucun plan refusé par la garde du coach (`THPlan.creerGarde`, active sur 127.0.0.1), aucune erreur de page.
//
//   node tests/banc/reprise-ecran.js
//   CAPTURES=<dossier> node tests/banc/reprise-ecran.js
//   SEULEMENT=H node tests/banc/reprise-ecran.js     (un scénario ou plusieurs, par leur lettre)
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
const SEULEMENT = process.env.SEULEMENT || null;

// Le décor : la routine du banc des cibles (trois exercices à charge), plus une figure en secondes et les deux marches sous elle.
const figure = (slug, nom, rang, seuil) => fiche(slug, nom, 'poids_du_corps', ['grand_dorsal'],
  { mesure: 'temps', charge: 'aucune', nature: 'habilete', habilete: true, echelle: 'front_lever', echelle_rang: rang, echelle_seuil_s: seuil });
const DECOR = {
  profilTenu: true,
  exercices: [figure('front-lever-groupe', 'Front Lever Groupé', 1, 20), figure('front-lever-groupe-avance', 'Front Lever Groupé Avancé', 2, 12), figure('front-lever-une-jambe', 'Front Lever Une Jambe', 3, 10)],
  lignes: [{ slug: 'front-lever-une-jambe', series: 3, reps: null, repos: 120, duree: [10, 6, 6] }]
};
// Les deux questions de la reprise. Elles passent devant toutes les autres cartes de l'accueil (`THAccueil.CARTES`) : si l'une revient, c'est elle qu'on voit. Une fois répondues, une
// carte qui peut attendre a le droit de prendre la place le jour même ; exiger « aucune carte » n'était vert qu'en janvier, derrière le bilan de l'année, qui n'a pas de clé (02/01/2027).
const REPRISE = /^(reprise_douce|reprise_figures)$/;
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
    if (SEULEMENT && SEULEMENT.indexOf(nom.charAt(0)) < 0) return;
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
      // Une réponse se dit avant d'être sur le téléphone (écriture asynchrone, puis envoi). Quitter la page entre les deux annule l'écriture, et la question revenait : un rouge au hasard.
      // Son envoi parti, elle est sur le disque. `aussitot` : le scénario du disque lent, qui guette l'écriture lui-même.
      let attendues = 0;
      const reponsePartie = async () => { for (let t = 0; cartes.length < attendues && t < 15000; t += 50) await page.waitForTimeout(50); };
      const accueil = async (aussitot) => {
        if (!aussitot) await reponsePartie();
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
        await reponsePartie();
        attendues = cartes.length + 1;
        const avant = await page.evaluate(() => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return p ? p.textContent : null; });
        await page.locator('#coach-accueil .eq-actions button', { hasText: libelle }).first().click();
        await page.waitForFunction((a) => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return !!p && p.textContent !== a; }, avant, { timeout: 15000 }).catch(() => {});
        return page.evaluate(() => { const p = document.querySelector('#coach-accueil [data-coach-pose]'); return p ? p.textContent.replace(/\s+/g, ' ').trim() : null; });
      };
      const demarrer = async (enFeuille) => {
        await reponsePartie();
        await page.goto(base + '/saisie', { waitUntil: 'load' });
        await page.waitForSelector('button.demarrer', { timeout: 60000 });
        await page.evaluate(() => document.querySelector('button.demarrer').click());
        if (enFeuille) await enFeuille();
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
      // La même carte, posée dans une feuille au départ de la séance quand elle est restée sans réponse.
      const feuille = async (cle) => {
        await page.waitForSelector('#feuille-seance:not([hidden]) .reprise-depart[data-equilibre="' + cle + '"]', { timeout: 15000 }).catch(() => {});
        await page.waitForFunction(() => !document.body.classList.contains('ecran-arrive'), null, { timeout: 5000 }).catch(() => {});
        return page.evaluate(() => { const c = document.querySelector('#feuille-seance:not([hidden]) .reprise-depart');
          return { cle: c && c.getAttribute('data-equilibre'), boutons: c ? Array.from(c.querySelectorAll('.reponses button')).map((x) => x.textContent.trim()) : [],
            pleins: c ? c.querySelectorAll('.reponses .principal').length : 0, titre: c && c.querySelector('.feuille-t').textContent, texte: c && c.querySelector('.coach-fait').textContent, fermer: getComputedStyle(document.getElementById('btn-fermer-feuille')).display,
            vus: c ? Array.from(c.querySelectorAll('.reponses button')).every((x) => { const r = x.getBoundingClientRect(); return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight; }) : false,
            seance: document.querySelectorAll('#vue-seance .ligne-serie').length, large: document.documentElement.scrollWidth <= innerWidth }; });
      };
      const repondreFeuille = (libelle) => page.locator('#feuille-seance .reponses button', { hasText: libelle }).first().click();
      const photo = async (f) => { if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, f + '.png') }); };
      await jouer({ page, accueil, carte, repondre, demarrer, feuille, repondreFeuille, exo, photo, cartes });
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
      verifier(!!f && /Reprise : pas de max aujourd'hui\. Tes tenues : 6 s, d'après ton dernier max, 10 s\./.test(f.texte) && !/Essaie de faire mieux/.test(f.texte),
        'elle revient gardée : aucune tenue max le jour du retour', f && f.texte.slice(0, 260));
      verifier(!!f && JSON.stringify(f.champs) === JSON.stringify(['00:06', '00:06', '00:06']) && !f.reprendre, 'trois tenues de 6 s, plus de bouton', JSON.stringify(f && f.champs));
      await b.photo('A4-figure-reprise');
    });

    await scenario('B. Cinq semaines : « Garder ma figure »', 30, async (b) => {
      await b.accueil();
      await b.repondre(/^Oui$/);
      verifier(/^Noté : pas de max à ta première séance\./.test(await b.repondre(/^Garder ma figure$/) || ''), 'le choix se dit');
      await b.accueil();
      verifier(!REPRISE.test((await b.carte()).cle || ''), 'la question ne revient pas', JSON.stringify(await b.carte()));
      await b.demarrer();
      const f = await b.exo(FIGURE);
      verifier(!!f && (await b.exo(DESSOUS)) === null, 'la figure reste dans la séance');
      verifier(!!f && /Reprise : pas de max aujourd'hui\. Tes tenues : 6 s, d'après ton dernier max, 10 s\./.test(f.texte), '⚠️ sa phrase : pas de max aujourd’hui', f && f.texte.slice(0, 260));
      verifier(!!f && JSON.stringify(f.champs) === JSON.stringify(['00:06', '00:06', '00:06']) && !/\bmax\b(?! aujourd| de la)/.test(f.texte.replace(/pas de max aujourd'hui|ton dernier max/g, '')),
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
      verifier(!REPRISE.test((await b.carte()).cle || ''), '⚠️ pas de carte des figures après un « Non » aux charges', JSON.stringify(await b.carte()));
      await b.demarrer();
      const f = await b.exo(FIGURE);
      verifier(!!f && /Ton dernier max : 10 s\./.test(f.texte) && !/Reprise/.test(f.texte), 'la figure d’un jour ordinaire', f && f.texte.slice(0, 200));
    }, { profil: { cartes_semaine: {} } });   // « Ton film arrive » déjà répondue (`fauxSupabase`) : fin décembre, elle se pose même sous la note

    await scenario('J. La question restée sans réponse se pose au départ de la séance', 30, async (b) => {
      await b.page.setViewportSize({ width: 360, height: 760 });
      await b.accueil();
      await b.demarrer(async () => {
        let q = await b.feuille('reprise_douce');
        verifier(q.cle === 'reprise_douce' && q.seance === 0 && q.large, '⚠️ « Démarrer » sans avoir répondu : la question se pose, la séance attend', JSON.stringify(q));
        verifier(JSON.stringify(q.boutons) === JSON.stringify(['Oui, en douceur', 'Non, comme d’habitude', 'Ne pas démarrer']) && q.pleins === 1 && q.vus && q.fermer === 'none',
          '⚠️ trois réponses l’une sous l’autre, le « Oui » conseillé plein, toutes à l’écran sans défiler, un seul moyen de sortir', JSON.stringify(q));
        verifier(!/jusqu’où/.test(q.texte), 'debout dans la salle : le texte court', q.texte);
        await b.photo('J1-question-au-depart');
        await b.page.locator('#feuille-seance .reponses button', { hasText: /^Oui, en douceur$/ }).first().dblclick();
        q = await b.feuille('reprise_figures');
        verifier(q.cle === 'reprise_figures' && q.seance === 0, '⚠️ puis celle des figures, et un double toucher sur « Oui » n’y répond pas', JSON.stringify(q));
        verifier(q.titre === 'Front Lever Une Jambe' && q.pleins === 0 && q.vus && q.boutons.length === 4, 'son nom en titre, aucune réponse mise en avant', JSON.stringify(q));
        await b.repondreFeuille(/^Ne pas démarrer$/);
        await b.page.waitForTimeout(700);
        await b.page.evaluate(() => document.querySelector('button.demarrer').click());
        q = await b.feuille('reprise_figures');
        verifier(q.cle === 'reprise_figures' && q.seance === 0, '⚠️ « Ne pas démarrer » garde la réponse déjà donnée : seule la figure se redemande', JSON.stringify(q));
        await b.photo('J2-figures-au-depart');
        await b.repondreFeuille(/^Garder ma figure$/);
      });
      const couche = await b.exo('developpe-couche'), f = await b.exo(FIGURE);
      verifier(!!couche && /72/.test(couche.champs[0]), '⚠️ la séance démarre toute seule, plus légère (72 kg)', JSON.stringify(couche && couche.champs));
      verifier(!!f && /Reprise : pas de max aujourd'hui/.test(f.texte), 'la figure gardée, sans max', f && f.texte.slice(0, 200));
    });
    await scenario('K. Au départ : « Ne pas démarrer » ne démarre rien, « Non » démarre comme d’habitude', 30, async (b) => {
      await b.accueil();
      await b.demarrer(async () => {
        await b.feuille('reprise_douce');
        await b.page.locator('#feuille-seance button', { hasText: /^Ne pas démarrer$/ }).first().click();
        await b.page.waitForTimeout(700);
        const ferme = await b.page.evaluate(() => [document.getElementById('feuille-seance').hidden, document.querySelectorAll('#vue-seance .ligne-serie').length]);
        verifier(ferme[0] === true && ferme[1] === 0, '⚠️ fermer la feuille : aucune séance', JSON.stringify(ferme));
        await b.page.evaluate(() => document.querySelector('button.demarrer').click());
        const q = await b.feuille('reprise_douce');
        verifier(q.cle === 'reprise_douce', 'la question revient au départ suivant', JSON.stringify(q));
        await b.repondreFeuille(/^Non, comme d’habitude$/);
      });
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && /80/.test(couche.champs[0]), '⚠️ « Non » : la charge d’avant (80 kg), aucune question de plus', JSON.stringify(couche && [couche.champs, couche.texte.slice(0, 300)]));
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
      // La carte des figures attend toujours sa réponse : elle se pose au départ.
      await b.demarrer(async () => { await b.feuille('reprise_figures'); await b.repondreFeuille(/^Non, comme d’habitude$/); });
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && /72/.test(couche.champs[0]), 'les charges repartent plus léger (80 kg : 72 kg)', JSON.stringify(couche && couche.champs));
    }, { profil: (fin) => ({ cartes_semaine: { reprise_douce: { r: 'non', le: jourDe(fin - 150 * JOUR) } } }) });

    await scenario('F. Revenue depuis six jours, tout refait à ses charges : plus aucune carte', 37, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === null && c.pose === null, '⚠️ ni la carte des charges ni celle des figures : il ne reste rien à doser', JSON.stringify(c));
      await b.demarrer();
      const couche = await b.exo('developpe-couche');
      verifier(!!couche && couche.lignes === 3 && /82,5/.test(couche.champs[0]) && !/Reprise/.test(couche.texte), 'la séance d’un jour ordinaire : 80 kg × 8 refait, on essaie 82,5 kg', JSON.stringify(couche && [couche.champs, couche.texte.slice(0, 160)]));
    }, { retours: [{ jours: 31 }] });

    await scenario('G. Revenue, tout refait sauf le développé couché : la carte ne promet que pour lui', 37, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === 'reprise_douce' && /^Je pars plus léger qu’avant sur un exercice\. \S/.test(c.fait || ''),
        '⚠️ la carte dit le nombre et ne promet rien pour les exercices déjà refaits', c.fait);
      verifier(!/Aux exercices avec une charge|première séance/.test(c.fait || ''), 'ni « aux exercices avec une charge », ni « ta première séance »', c.fait);
      await b.photo('G1-carte-partielle');
      await b.repondre(/^Oui$/);
      await b.demarrer();
      const couche = await b.exo('developpe-couche'), militaire = await b.exo('developpe-militaire');
      verifier(!!couche && /72/.test(couche.champs[0]), '⚠️ le développé couché repart plus léger (72 kg)', JSON.stringify(couche && couche.champs));
      verifier(!!militaire && /40/.test(militaire.champs[0]), '⚠️ le développé militaire, déjà refait, garde sa charge (40 kg)', JSON.stringify(militaire && militaire.champs));
    }, { retours: [{ jours: 31, sans: ['developpe-couche'] }] });

    // Les bilans déjà annoncés : « Ton année est prête » passe devant les questions (une seule place), et la nuit du 1er janvier la carte attendrait son tour.
    const an = new Date(Date.now()).getFullYear(), ANNONCES = [an - 1, an].reduce((l, a) => l.concat(String(a), Array.from({ length: 12 }, (_, m) => a + '-' + String(m + 1).padStart(2, '0'))), []);
    await scenario('H. Deux questions ajoutées après coup : la carte, les deux écrans, « Annuler », « Plus tard »', 0, async (b) => {
      const ecran = () => b.page.evaluate(() => { const v = document.getElementById('vue-questionnaire'); if (!v || v.hidden) return null;
        const p = v.querySelector('.q-passer'), c = v.querySelector('.q-bas .principal');
        return { texte: v.innerText.replace(/\s+/g, ' ').trim(), passer: p ? p.textContent : null, bouton: c.textContent, actif: !c.disabled, large: document.documentElement.scrollWidth <= innerWidth }; });
      const dessin = () => b.page.evaluate(() => Array.from(document.querySelectorAll('#vue-liste svg path')).map((x) => x.getAttribute('d') || '').join('').length);
      const toucher = (t) => b.page.locator('#vue-questionnaire button', { hasText: t }).first().click();
      await b.accueil();
      let c = await b.carte();
      verifier(c.cle === 'questions' && c.fait === 'J’ai 2 questions de plus pour toi. Tes réponses changent tes dessins et ce que je te propose quand tu manques de temps.', '⚠️ la carte est posée', JSON.stringify(c));
      verifier(JSON.stringify((c.boutons || []).map((x) => x[0])) === JSON.stringify(['Répondre', 'Plus tard']), 'ses deux gestes', JSON.stringify(c.boutons));
      await b.photo('H1-carte');
      const dessinAvant = await dessin();
      verifier(dessinAvant > 0, 'la semaine a un dessin', String(dessinAvant));
      await b.page.locator('#coach-accueil .eq-actions button', { hasText: 'Répondre' }).click();
      let e = await ecran();
      verifier(!!e && /Question 1 sur 2/i.test(e.texte) && /Tu es un homme ou une femme/.test(e.texte) && /Je préfère ne pas le dire/.test(e.texte) && e.passer === null, '⚠️ la première question, avec « Je préfère ne pas le dire »', JSON.stringify(e));
      verifier(!!e && !e.actif && e.bouton === 'Continuer' && e.large, 'rien n’est coché d’avance : « Continuer » attend', JSON.stringify(e));
      await b.photo('H2-homme-ou-femme');
      await toucher(/^Femme/); await toucher(/^Continuer$/);
      e = await ecran();
      verifier(!!e && /Question 2 sur 2/i.test(e.texte) && e.bouton === 'Terminer' && !e.actif && /ne plus me la poser/.test(e.passer || ''), '⚠️ la seconde, qui se passe pour de bon', JSON.stringify(e));
      await b.photo('H3-enchainer');
      await b.page.locator('.q-passer').click();
      c = await b.carte();
      verifier(/^Noté\. Tout se change dans ton Profil\./.test(c.pose || '') && c.cle === null && (await ecran()) === null, '⚠️ retour à l’accueil, « Noté », plus de carte', JSON.stringify(c));
      verifier(dessinAvant !== await dessin(), '⚠️ le dessin de la semaine suit la réponse', String(dessinAvant));
      // L'envoi part par la file du profil, après le geste : on attend qu'il ait porté la dernière marque.
      for (let i = 0; i < 75 && !(b.cartes[b.cartes.length - 1] || {})['question:supersets']; i++) await b.page.waitForTimeout(200);
      const fin = b.cartes[b.cartes.length - 1] || {};
      verifier(!!(fin['question:sexe'] || {}).vu && !!(fin['question:supersets'] || {}).vu, 'chaque question garde sa marque', JSON.stringify(fin));
      await b.photo('H4-note');
      const annule = b.page.waitForResponse((r) => /\/profiles\b/.test(r.url()) && r.request().method() !== 'GET' && /"cartes_semaine":/.test(r.request().postData() || '') && !/question:/.test(r.request().postData()), { timeout: 15000 }).catch(() => null);
      await b.page.locator('#coach-accueil button', { hasText: 'Annuler' }).click();
      verifier(!!(await annule), '« Annuler » s’envoie : plus aucune marque');
      await b.page.waitForTimeout(300);
      c = await b.carte();
      verifier(c.cle === 'questions', '⚠️ « Annuler » rend tout : la carte est de retour', JSON.stringify(c));
      verifier(dessinAvant === await dessin(), '⚠️ et le dessin d’avant avec elle', String(await dessin()));
      // ⚠️ Un disque lent : la page n'apprend la fin d'une écriture que 250 ms plus tard. L'app rouverte aussitôt perdait le geste (la ligne et l'attente s'écrivaient en deux fois).
      // On rouvre dès que la PREMIÈRE écriture est sur le disque (`__ecrites`), jamais avant : le banc quittait la page 18 ms après le toucher, parfois avant la fin de
      // cette écriture, que le navigateur annule alors. Tout ce qui s'écrirait ensuite, en une seconde fois, est encore à venir : c'est ce qu'on cherche.
      await b.page.evaluate(() => {
        const ouvrir = IDBDatabase.prototype.transaction, fin = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
        IDBDatabase.prototype.transaction = function (m, mode) {
          const t = ouvrir.apply(this, arguments);
          if (mode === 'readwrite') t.addEventListener('complete', () => { window.__ecrites = (window.__ecrites || 0) + 1; });
          if (mode === 'readwrite') Object.defineProperty(t, 'oncomplete', { set(f) { fin.set.call(t, (e) => { setTimeout(() => { if (f) f.call(t, e); }, 250); }); }, get() { return fin.get.call(t); } });
          return t;
        };
      });
      verifier(/dans 7 jours/.test(await b.repondre(/^Plus tard$/) || ''), '« Plus tard » dit quand elle revient');
      await b.photo('H5-plus-tard');
      const ecrites = await b.page.waitForFunction(() => window.__ecrites, null, { timeout: 15000, polling: 5 }).then((h) => h.jsonValue(), () => 0);
      verifier(ecrites === 1, 'le geste est sur le disque, en une seule écriture', String(ecrites));
      await b.accueil(true);
      c = await b.carte();
      verifier(c.cle !== 'questions', 'l’app rouverte : la carte attend', JSON.stringify(c));
      // Une séance il y a trois minutes : la semaine affichée a un dessin quel que soit le jour où le banc tourne.
    }, { profil: { bilans_annonces: ANNONCES, sexe: 'non_precise', supersets: null, cartes_semaine: {}, questionnaire_fait_le: null }, retours: [{ jours: 2.998 }] });

    await scenario('I. « Plus tard » il y a plus de sept jours : la relance, une seule question', 0, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(c.cle === 'questions' && /^J’ai une question de plus pour toi\./.test(c.fait || ''), '⚠️ la carte revient, au singulier', JSON.stringify(c));
      verifier(/Tu la retrouves dans ton Profil\./.test(await b.repondre(/^Plus tard$/) || ''), 'un second « Plus tard » : elle ne reviendra plus, et le dit');
    }, { profil: (fin) => ({ bilans_annonces: ANNONCES, supersets: null, cartes_semaine: { 'question:supersets': { tard: jourDe(fin - 6 * JOUR), fois: 1 } } }) });

    // « Ton film arrive » (delta 2026-12-27-importer-avant-le-film.md) : l'horloge du navigateur au 28 décembre de l'année du banc.
    const noel = Math.round((new Date(new Date().getFullYear(), 11, 28, 10).getTime() - Date.now()) / JOUR);   // `Date` de Node vit déjà à l'heure du banc
    const FILM = /^Ton film arrive le 1er janvier\./;
    await scenario('L1. Fin décembre, un compte qui s’entraîne : importer, puis « Non »', noel, async (b) => {
      await b.accueil();
      // Selon le jour du banc, l'arrêt du décor fait paraître la reprise : elle passe devant, et la carte du film vient sous sa note.
      for (let i = 0, c = await b.carte(); i < 2 && c.cle && !/^film:/.test(c.cle); i++) { await b.repondre(/^Non, comme d’habitude$/); c = await b.carte(); }
      let c = await b.carte();
      verifier(/^film:/.test(c.cle || '') && FILM.test(c.fait || '') && /aura un trou/.test(await b.page.locator('#coach-accueil').innerText()), '⚠️ la carte du film est là, même sous une note', JSON.stringify(c));
      verifier(JSON.stringify((c.boutons || []).map((x) => x[0])) === JSON.stringify(['Importer', 'Non']), 'sans notification possible : « Importer » et « Non »', JSON.stringify(c.boutons));
      verifier(await b.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse à 380 px');
      await b.photo('L1-carte-du-film');
      await b.page.locator('#coach-accueil .eq-actions button', { hasText: /^Importer$/ }).click();
      await b.page.waitForFunction(() => /Hevy/.test((document.querySelector('#vue-import:not([hidden])') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
      verifier(await b.page.evaluate(() => /Hevy/.test((document.querySelector('#vue-import:not([hidden])') || {}).innerText || '')), '⚠️ « Importer » ouvre l’écran d’import', await b.page.evaluate(() => location.pathname));
      await b.photo('L2-import');
      await b.accueil();
      verifier(/^Noté\./.test(await b.repondre(/^Non$/) || ''), '« Non » se dit, avec « Annuler »');
      await b.accueil();
      verifier(!/^film:/.test((await b.carte()).cle || ''), '⚠️ après « Non », elle ne revient pas', JSON.stringify(await b.carte()));
    }, { film: true });
    for (const [nom, decor] of [
      ['aucune séance', { seances: 0 }], ['ni séance ni routine', { seances: 0, sansRoutine: true, lignes: [] }],
      ['ni séance, ni routine, ni but', { seances: 0, sansRoutine: true, lignes: [], profil: { objectif: null, questionnaire_fait_le: null, intention: null, anciennete: null, sexe: 'non_precise', date_naissance: null } }]
    ]) await scenario('L2. Fin décembre, ' + nom, noel, async (b) => {
      await b.accueil();
      const c = await b.carte();
      verifier(/^film:/.test(c.cle || '') && FILM.test(c.fait || ''), '⚠️ la carte du film se montre', JSON.stringify(c));
      await b.photo('L3-' + nom.replace(/[^a-z]+/gi, '-'));
    }, Object.assign({ film: true }, decor));
  } finally {
    await nav.close(); await new Promise((f) => serveur.close(f)); rendre && rendre();
  }
  console.log('\n' + total + ' contrôles · ' + (ko ? '❌ ' + ko + ' en échec' : '✅ tout passe'));
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
