/** @jest-environment jsdom */
'use strict';
// 24/12/2026 — RIEN DE CE QUE LA PERSONNE A ÉCRIT NE DISPARAÎT EN SILENCE (v2-atelier/specs/deltas/2026-12-24-rien-d-ecrit-ne-disparait.md).
// Un brouillon par routine ; une feuille qui porte une saisie le dit avant de se fermer.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const APP = fs.readFileSync(path.join(__dirname, '../../v2/js/app.js'), 'utf8');
['modele', 'semaine', 'bilan', 'profil', 'palier', 'moteur', 'seance', 'periode', 'faits', 'routines', 'rendu'].forEach((m) => require('../../v2/js/' + m + '.js'));
const Routines = window.THRoutines, Rendu = window.THRendu;
const extraire = (nom) => { const i = APP.search(new RegExp('  (async )?function ' + nom + '\\(')); if (i < 0) throw new Error(nom); 
  const l = APP.slice(i, APP.indexOf('\n', i)); return /\}\s*$/.test(l) ? l : APP.slice(i, APP.indexOf('\n  }\n', i) + 5); };

const br = (id, nom, plus) => Object.assign({ id, nom, exercices: [{ exercise_slug: 'squat-barre', note: null, series: [{}] }] }, plus);

describe('un brouillon par routine', () => {
  // Les vraies fonctions de l'éditeur, sur un disque de papier.
  function editeur(disque) {
    const ctx = { Routines, Date, console, texteErreur: String, document: null, disque: disque || null,
      $: () => null, Rendu: { message() {} } };
    ctx.Cache = { ecrireBrouillon: async (cle, v) => { ctx.disque = v === null ? null : JSON.parse(JSON.stringify(v)); }, lireBrouillon: async () => ctx.disque };
    vm.createContext(ctx);
    vm.runInContext("var CLE_BROUILLON = 'routine'; var brouillon = null, brouillonLocal = null;" +
      ['sauverBrouillon', 'oublierBrouillon', 'chargerBrouillonLocal'].map(extraire).join('\n'), ctx);
    return ctx;
  }
  const noms = (ctx) => Routines.brouillonsASignaler(ctx.disque).map((b) => b.nom);

  test('modifier la routine Y ne touche pas à ce qui attend sur X', async () => {
    const e = editeur();
    e.brouillon = br('X', 'Push'); e.brouillon.exercices[0].note = 'dos droit'; await e.sauverBrouillon();
    e.brouillon = br('Y', 'Legs'); await e.sauverBrouillon(); await e.sauverBrouillon();
    expect(noms(e)).toEqual(['Legs', 'Push']);
    // l'app tuée puis rouverte
    const f = editeur(e.disque); await f.chargerBrouillonLocal();
    expect(Routines.brouillonReprenable(f.brouillonLocal, 'X').exercices[0].note).toBe('dos droit');
  });
  test('enregistrer, supprimer ou abandonner Y n’efface que Y ; le dernier parti, le disque est vide', async () => {
    const e = editeur();
    const x = br('X', 'Push'), y = br('Y', 'Legs');
    e.brouillon = x; await e.sauverBrouillon();
    e.brouillon = y; await e.sauverBrouillon();
    await e.oublierBrouillon(y);
    expect(noms(e)).toEqual(['Push']);
    await e.oublierBrouillon(x);
    expect(e.disque).toBeNull();
    ['enregistrerBrouillon', 'supprimerCourante', 'demanderAbandonBrouillon'].forEach((f) => {
      expect(extraire(f)).toMatch(/oublierBrouillon\((b|brouillon|b\.brouillon)\)/);
    });
  });
  test('une création garde sa place quand son premier envoi lui donne un identifiant', async () => {
    const e = editeur();
    e.brouillon = br('X', 'Push'); await e.sauverBrouillon();
    e.brouillon = br(null, 'Neuve'); await e.sauverBrouillon();
    e.brouillon.idNeuf = 'N'; await e.sauverBrouillon();
    expect(noms(e)).toEqual(['Neuve', 'Push']);
    expect(Routines.brouillonReprenable(e.disque, null).nom).toBe('Neuve');
    expect(Routines.brouillonReprenable(e.disque, 'N').nom).toBe('Neuve');
  });
  test('une création jamais envoyée et une routine supprimée ailleurs : chaque « Reprendre » rend le sien', () => {
    const neuve = br(null, 'Neuve'), disparue = br(null, 'Push', { idNeuf: 'X' });
    [[disparue, neuve], [neuve, disparue]].forEach((ordre) => {
      const local = { brouillons: ordre.map((brouillon) => ({ modifie_a: '2026-12-24T04:00:00.000Z', nom: brouillon.nom, brouillon })) };
      const rendus = Routines.brouillonsASignaler(local).map((b) => [b.nom, Routines.brouillonReprenable(local, b.id).nom]);
      expect(rendus).toEqual(ordre.map((b) => [b.nom, b.nom]));
    });
  });
  test('le brouillon écrit par la version d’avant (une seule case) se lit, puis se range avec les autres', async () => {
    const e = editeur({ modifie_a: '2026-12-23T09:00:00.000Z', nom: 'Push', brouillon: br('X', 'Push') });
    await e.chargerBrouillonLocal();
    expect(noms(e)).toEqual(['Push']);
    e.brouillon = br('Y', 'Legs'); await e.sauverBrouillon();
    expect(noms(e)).toEqual(['Legs', 'Push']);
  });
  test('la carte et la fiche de la routine disent que ses modifications attendent', () => {
    const c = document.createElement('div');
    const r = { id: 'X', nom: 'Push', exercices: [], rang: 0 };
    const surChoix = () => {};
    Rendu.rendreListeRoutines(c, [r, { id: 'Y', nom: 'Legs', exercices: [], rang: 1 }], { catalogue: [], surChoix, pasEnregistree: (x) => x.id === 'X' });
    expect(Array.from(c.querySelectorAll('.routine')).map((n) => !!n.querySelector('.routine-attente'))).toEqual([true, false]);
    Rendu.rendreFicheRoutine(c, { nom: 'Push', apercu: Routines.apercu([], []), lignes: [], enPlus: [], pasEnregistree: true });
    expect(c.textContent).toContain('Tes modifications ne sont pas enregistrées. « Modifier » les retrouve.');
  });
});

describe('une feuille ne jette pas une saisie en silence', () => {
  function ouvrir(contenu) {
    document.body.innerHTML = '<div id="v" hidden><div class="fen"><div id="c">' + contenu + '</div><button class="fermer">Fermer</button></div></div>';
    const v = document.getElementById('v');
    const ctx = { Rendu, Array, ajouterGarde() {}, retirerGarde() {} };
    vm.createContext(ctx);
    vm.runInContext('var voileOuvert = null, apresVoile = null, cranDuVoile = null, gardeOverlay = null, voileFerme = 0, DELAI_NOUVEAU_TOUCHER_MS = 400; function attendreUnNouveauToucher() {}' +
      APP.match(/ {2}var saisieDuVoile = [^\n]*\n/)[0] +
      ['poserCran', 'reculerDansLeVoile', 'oublierLaSaisieDuVoile', 'noterLaSaisieDuVoile', 'retenirLaSaisie', 'ouvrirVoile', 'fermerVoile'].map(extraire).join('\n'), ctx);
    ctx.ouvrirVoile(v);
    const taper = (t) => { const n = v.querySelector('input, textarea'); n.value = t; n.dispatchEvent(new Event('input', { bubbles: true })); };
    return { ctx, v, taper, dite: () => !!v.querySelector('.voile-alerte') };
  }
  test('le premier « Fermer » (ou retour) garde la feuille et le dit, le second ferme', () => {
    const f = ouvrir('<input type="text">');
    f.taper('181'); f.ctx.reculerDansLeVoile();
    expect([f.v.hidden, f.dite(), f.v.querySelector('input').value]).toEqual([false, true, '181']);
    f.taper('182'); expect(f.dite()).toBe(false);            // on a repris la frappe : la phrase part, et se redira
    f.ctx.reculerDansLeVoile(); expect(f.v.hidden).toBe(false);
    f.ctx.reculerDansLeVoile(); expect([f.v.hidden, f.dite()]).toEqual([true, false]);
  });
  test('rien de saisi, un champ vidé, une recherche, un champ gardé à chaque lettre : elle ferme tout de suite', () => {
    [['<input type="text" value="80">', null], ['<input type="text">', ''], ['<input type="search">', 'squat'], ['<textarea data-garde></textarea>', 'dos droit']].forEach(([html, t]) => {
      const f = ouvrir(html);
      if (t !== null) f.taper(t);
      f.ctx.reculerDansLeVoile();
      expect(f.v.hidden).toBe(true);
    });
  });
  test('« Valider » et « Annuler » (`fermerVoile`) ferment sans question, et la feuille suivante repart de zéro', () => {
    const f = ouvrir('<input type="text">');
    f.taper('181'); f.ctx.fermerVoile(); expect(f.v.hidden).toBe(true);
    f.ctx.ouvrirVoile(f.v); f.ctx.reculerDansLeVoile(); expect(f.v.hidden).toBe(true);
  });
  test('un réglage touché sans texte (« Ma salle ») compte aussi', () => {
    const f = ouvrir('<button>＋</button>');
    f.ctx.noterLaSaisieDuVoile(); f.ctx.reculerDansLeVoile();
    expect([f.v.hidden, f.dite()]).toEqual([false, true]);
    expect(extraire('ouvrirSalleProfil')).toMatch(/noterLaSaisieDuVoile\(\); redessiner\(\)/);
  });
  test('un cran : la saisie se dit d’abord, puis on remonte', () => {
    const f = ouvrir('<input type="text">'); let cran = 0;
    f.ctx.poserCran(() => { cran++; });
    f.taper('x'); f.ctx.reculerDansLeVoile(); expect(cran).toBe(0);
    f.ctx.reculerDansLeVoile(); expect([cran, f.v.hidden]).toEqual([1, false]);
  });
  test('la fin de séance : chaque case s’écrit à chaque lettre, aucune n’est dite perdue', () => {
    const c = document.createElement('div'), ecrit = [];
    const note = (cle) => (v) => ecrit.push([cle, v]);
    Rendu.rendreFeuilleFin(c, { compte: { travail: 1 }, titre: '', legende: '', salle: '', note: '',
      manque: { phrase: 'Il manque la distance.', serie: 'Rameur, série 1', valeur: null, unite: 'km', champ: 'distance_m', max: 300, surSaisie: note('manque') },
      surTitre: note('titre'), surLegende: note('legende'), surNoteSeance: note('note'),
      surTerminer() {}, surAbandonner() {} });
    const champs = Array.from(c.querySelectorAll('input, textarea')).filter((n) => n.type !== 'file');
    champs.forEach((n) => { n.value = '5'; n.dispatchEvent(new Event('input', { bubbles: true })); });
    expect(ecrit).toEqual([['manque', '5'], ['titre', '5'], ['legende', '5'], ['note', '5']]);
    expect(Rendu.saisieAPerdre(c)).toBe(false);
  });
  test('toucher à côté de la feuille passe par la même question ; la note d’une routine se garde à chaque lettre', () => {
    expect(APP).toContain("$('feuille-seance').addEventListener('click', function (e) { if (e.target === this && !retenirLaSaisie()) fermerVoile(); });");
    expect(extraire('ouvrirNoteExoRoutine')).toMatch(/surNote: function \(v\) \{ e\.note = v; apresEditeur\(\{ rendre: false \}\); \}/);
    const c = document.createElement('div');
    Rendu.rendreFeuilleNote(c, { exercice: 'Squat', note: '', surNote() {}, surFermer() {} });
    expect(Rendu.champAPerdre(c.querySelector('textarea'))).toBe(false);
  });
});
