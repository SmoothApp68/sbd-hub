// LA SIGNATURE : le logo et le nom de l'app. En GRAND sur le dernier écran de chaque film, à l'écran comme dans la vidéo ; en petit sur les images et les vidéos PARTAGÉES seulement (le
// lecteur la pose), sauf là où la grande est déjà. Le bas d'une story est caché par les boutons d'Instagram : la signature et les petits textes restent au-dessus (delta 2026-12-26-partage-et-arrivee).
var Signature = (function () {
  var AMBRE = '#ffb83d', PHRASE = 'Le coach qui s’explique.', dessin = null;
  var S = { partage: false, force: 0, boutons: 0 };
  function borne(x) { return Math.max(0, Math.min(1, x)); }
  // le symbole de la marque (trainbase-symbole-ambre.svg) : quatre colonnes, ajourées autour d'une barre
  function logo() {
    if (dessin) return dessin; dessin = document.createElement('canvas'); dessin.width = dessin.height = 400; var g = dessin.getContext('2d');
    function trace(p) { g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.closePath(); }
    g.scale(4, 4); g.fillStyle = '#f2a33a'; [[19.5, 40, 37, 76, 79], [35.6, 34, 37, 78, 75], [51.7, 27, 24, 76, 80], [67.8, 20, 23, 78, 74]].forEach(function (c) { trace([[c[0], c[1]], [c[0] + 10.5, c[2]], [c[0] + 10.5, c[3]], [c[0], c[4]]]); g.fill(); });
    g.translate(50.5, 52); g.rotate(-33 * Math.PI / 180); trace([[-36, -3.6], [36, -3.6], [36, 3.6], [-36, 3.6]]);
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2.8; g.fill(); g.stroke(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#f1ece4'; g.fill(); return dessin;
  }
  // le logo et « Trainbase » sur une ligne, centrés ; `s` : la taille du nom, `y` : son milieu
  function marque(g, W, y, s) {
    g.font = '600 ' + s + 'px Barlow'; g.textAlign = 'left'; g.textBaseline = 'middle'; var a = g.measureText('Train').width, b = g.measureText('base').width, l = s * 1.34, x = (W - l - a - b) / 2;
    g.drawImage(logo(), x - s * .16, y - l * .52, l, l); x += l; g.fillStyle = '#fff'; g.fillText('Train', x, y); g.fillStyle = AMBRE; g.fillText('base', x + a, y);
  }
  // les petits textes du bas (`y` : leur place en pixels), remontés dans ce qu'on partage, sur un fond qui les garde lisibles
  S.bas = function (y, H) { return S.partage && y > H * .8 ? y - H * .18 : y; };
  function voile(g, W, H, haut, force) { var d = g.createLinearGradient(0, H * haut, 0, H); [0, .04, .16, .36, .64, .84, .96, 1].forEach(function (k, i) { d.addColorStop(i / 7 * .55, 'rgba(6,5,6,' + force * k + ')'); }); d.addColorStop(1, 'rgba(6,5,6,' + force + ')'); g.fillStyle = d; g.fillRect(0, H * haut, W, H * (1 - haut)); }
  S.fond = function (g, W, H, a) { if (S.partage && a > 0) voile(g, W, H, .56, .5 * a); };
  // à l'écran, elle remonte juste assez pour que « Partager » et « Revoir » ne couvrent pas la phrase (`boutons` : la part du bas qu'ils prennent, dite par le lecteur).
  // la grande signature arrive à l'heure `a` ; sa force entre dans la clé de l'image d'un film (rien ne se redessine pour rien)
  S.arrive = function (t, a) { var x = borne((t - a) / .7), f = Math.round(x * x * (3 - 2 * x) * 100) / 100; S.force = Math.max(S.force, f); return f; };
  S.grande = function (g, W, H, f) {
    if (!f) return; var u = Math.min(W / 1080, H / 1920), y = S.partage ? H * .79 : Math.min(H * .79, H * (1 - S.boutons) - 150 * u); g.save(); g.globalAlpha = f; voile(g, W, H, .58, .86);
    marque(g, W, y, 148 * u); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '500 ' + 50 * u + 'px Barlow'; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText(PHRASE, W / 2, y + 150 * u); g.restore();
  };
  // la petite, par-dessus l'image finie
  S.petite = function (g, W, H) {
    if (S.force >= 1) return; var u = Math.min(W / 1080, H / 1920); g.save(); g.globalAlpha = 1 - S.force; voile(g, W, H, .64, .42);
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 18 * u; marque(g, W, H * .795, 66 * u); g.restore();
  };
  return S;
})();
