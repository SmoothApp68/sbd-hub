// v2/js/medaille.js — UNE MÉDAILLE EN MAIN (26/12/2026, delta `2026-12-26-medaille-en-main.md`).
//
// Une médaille de Records, gravée : devant, la série ; derrière, l'exercice, la date, et ce qui tenait avant. Le module GRAVE (deux canevas) et
// tient la scène ; il ne calcule rien : les mots lui arrivent tout faits (`app.js`).
//
//   · la médaille À PLAT s'affiche tout de suite, avec ou sans réseau ; la toucher montre l'autre côté ;
//   · la médaille en 3D prend sa place quand elle est prête. Elle vit dans un document à part (`iframe.srcdoc`, comme les écrans de « Ton
//     année ») : three r160 y est seul, le r128 de `mouvement.js` n'est pas touché, et fermer la fenêtre rend toute la mémoire.
//     Rien ne se dessine quand elle est immobile (`medaille-scene.js`).
//   · une 3D qui ne vient pas (hors ligne, vieux téléphone) ne se dit pas : la médaille à plat reste.
(function (racine) {
  'use strict';
  var doc = racine.document;
  var TAILLE = 1024, RAYON_DU_TEXTE = 345;
  var SCRIPTS = ['/vendor/three-r160.min.js', '/js/bilan-rendu.js', '/js/medaille-scene.js'];
  var OR = { fond: '#E3B75A', haut: '#5A3B0B', creux: '#C79A40' }, RELIEF = { fond: '#555', haut: '#fff', creux: '#333' };

  // Une ligne de texte : { t, y, h } — le texte, sa hauteur sur le disque (0 = le milieu), sa taille voulue.
  // DEVANT : « 142,5 kg » puis « × 5 » ; « 31 » puis « reps » ; une mesure d'un seul tenant sur une ligne.
  function devant(mesure) {
    var m = String(mesure), p = /^(.+?)\s(×\s.+)$/.exec(m) || /^(.+?)\s·\s(.+)$/.exec(m) || /^(\S+)\s(reps?)$/.exec(m);
    return p ? [{ t: p[1], y: -55, h: 230 }, { t: p[2], y: 155, h: 200 }] : [{ t: m, y: 0, h: 240 }];
  }
  // DERRIÈRE : le nom (une ou deux lignes), la date, et « Avant » quand on le connaît.
  function derriere(nom, date, avant) {
    var bas = avant ? 0 : 75;
    var l = nom.length > 1 ? [{ t: nom[0], y: bas - 205, h: 120 }, { t: nom[1], y: bas - 105, h: 120 }] : [{ t: nom[0], y: bas - 150, h: 170 }];
    l.push({ t: date, y: bas + 25, h: 112 });
    if (avant) l.push({ t: 'Avant', y: 140, h: 72 }, { t: avant, y: 220, h: 84 });
    return l;
  }
  // Une ligne se réduit jusqu'à tenir dans la largeur du disque à sa hauteur.
  function graverUne(lignes, c) {
    var cv = doc.createElement('canvas');
    cv.width = cv.height = TAILLE;
    var g = cv.getContext('2d');
    if (!g) return cv;
    g.fillStyle = c.fond;
    g.fillRect(0, 0, TAILLE, TAILLE);
    g.translate(TAILLE / 2, TAILLE / 2);
    g.strokeStyle = c.creux;
    g.lineWidth = 2;
    for (var i = 0; i < 180; i++) {
      g.save();
      g.rotate(i * Math.PI / 90);
      g.beginPath();
      g.moveTo(0, -395);
      g.lineTo(0, -445);
      g.stroke();
      g.restore();
    }
    g.strokeStyle = g.fillStyle = c.haut;
    [[470, 10], [378, 5]].forEach(function (r) {
      g.lineWidth = r[1];
      g.beginPath();
      g.arc(0, 0, r[0], 0, 2 * Math.PI);
      g.stroke();
    });
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lignes.forEach(function (l) {
      var h = l.h;
      var tient = function () {
        g.font = '800 ' + h + 'px "Barlow Condensed", sans-serif';
        var bord = Math.abs(l.y) + h * 0.38;
        return g.measureText(l.t).width <= 2 * Math.sqrt(Math.max(0, RAYON_DU_TEXTE * RAYON_DU_TEXTE - bord * bord));
      };
      while (!tient() && h > 40) h -= 4;
      g.fillText(l.t, 0, l.y);
    });
    return cv;
  }
  function graver(lignes) { return { couleur: graverUne(lignes, OR), relief: graverUne(lignes, RELIEF) }; }

  function documentDeLaScene() {
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' +
      SCRIPTS.map(function (s) { return '<script src="' + s + '"><\/script>'; }).join('') + '</body></html>';
  }

  // POSER une médaille dans `hote`. `faces` : [devant, derrière], chacune une liste de lignes. Rend { retourner, fermer }.
  function poser(hote, faces) {
    var fini = false, arriere = false, scene = null, gravees = null, plate = doc.createElement('div');
    plate.className = 'medaille-plate';
    hote.appendChild(plate);
    function montrerAPlat() {
      if (!gravees) return;
      while (plate.firstChild) plate.removeChild(plate.firstChild);
      plate.appendChild(gravees[arriere ? 1 : 0].couleur);
    }
    function retourner() {
      if (fini) return;
      if (scene) return scene.tourner();
      arriere = !arriere;
      montrerAPlat();
    }
    plate.addEventListener('click', retourner);
    function graverLesFaces() {
      if (fini || gravees) return;
      gravees = faces.map(graver);
      montrerAPlat();
      var cadre = doc.createElement('iframe');
      cadre.className = 'medaille-3d';
      cadre.title = 'La médaille';
      cadre.setAttribute('aria-hidden', 'true');
      cadre.tabIndex = -1;
      cadre.srcdoc = documentDeLaScene();
      cadre.addEventListener('load', function () {
        if (fini) return;
        var S = cadre.contentWindow && cadre.contentWindow.THMedailleScene, s = null;
        try { s = S ? S.creer(gravees, arriere) : null; } catch (e) { s = null; }
        if (!s) { if (cadre.parentNode) cadre.parentNode.removeChild(cadre); return; }
        scene = s;
        hote.classList.add('en-3d');
      });
      hote.appendChild(cadre);
    }
    // La police des chiffres d'abord : gravée trop tôt, la médaille garderait celle du téléphone. Jamais d'attente sans issue.
    var police = doc.fonts && doc.fonts.load ? doc.fonts.load('800 40px "Barlow Condensed"') : null;
    if (police) { police.then(graverLesFaces, graverLesFaces); racine.setTimeout(graverLesFaces, 1000); } else graverLesFaces();
    return { retourner: retourner, fermer: function () { fini = true; if (scene) scene.arreter(); scene = null; while (hote.firstChild) hote.removeChild(hote.firstChild); } };
  }

  var api = { devant: devant, derriere: derriere, documentDeLaScene: documentDeLaScene, poser: poser };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  racine.THMedaille = api;
})(typeof window !== 'undefined' ? window : this);
