// LES OBJETS EN FONTE ET EN ACIER, communs aux écrans : disque, matière gravée, fonte moulée, acier tourné (vraies proportions : 1 unité = 10 cm)
var Objets = (function () {
  // kg : [rayon, épaisseur]
  var TAILLE = { 25: [2.25, .5], 20: [2.25, .44], 15: [2.0, .4], 10: [1.62, .36], 5: [1.25, .32], 2.5: [1.0, .26], 1.25: [.8, .2], 1: [.75, .18], .5: [.65, .15], .25: [.56, .12] };
  var TROU = .262, moule = {}, corps = {}, relief = {};
  var acier = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: .2 });
  function nombre(x) { return String(x).replace('.', ','); }
  function texteCourbe(g, s, r, a0, haut) { g.save(); g.rotate(a0); var tot = 0, l = s.split('').map(function (c) { var w = g.measureText(c).width + 6; tot += w; return w; }), a = -tot / 2 / r * (haut ? 1 : -1);
    s.split('').forEach(function (c, i) { var d = l[i] / r * (haut ? 1 : -1); g.save(); g.rotate(a + d / 2); g.translate(0, haut ? -r : r); g.fillText(c, 0, 0); g.restore(); a += d; }); g.restore(); }
  // une face dessinée à la main (couleur et relief) : le disque final s'en sert
  function matiere(face, couleur) {
    var c = document.createElement('canvas'), r = document.createElement('canvas'); c.width = c.height = r.width = r.height = 1024; var g = c.getContext('2d'), k = r.getContext('2d');
    g.fillStyle = couleur || '#15171b'; g.fillRect(0, 0, 1024, 1024); k.fillStyle = '#7a7a7a'; k.fillRect(0, 0, 1024, 1024);
    for (var i = 0; i < 9000; i++) { var x = (i * 7919) % 1024, y = (i * 104729 % 999983) % 1024; k.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; k.fillRect(x, y, 5, 5); }
    [g, k].forEach(function (z, j) { z.translate(512, 512); z.textAlign = 'center'; z.textBaseline = 'middle'; z.fillStyle = z.strokeStyle = j ? '#fff' : '#e9a83c'; face(z, j); });
    var m = new THREE.CanvasTexture(c), b = new THREE.CanvasTexture(r); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = b.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: m, bumpMap: b, bumpScale: 2.2, metalness: .45, roughness: .46 });
  }
  // normales : lisses autour de l'axe, vives d'un anneau à l'autre
  function lisser(g) { g.computeVertexNormals(); var p = g.attributes.position, n = g.attributes.normal; for (var i = 0; i < p.count; i++) { var x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, r = Math.hypot(n.getX(i), n.getZ(i)); var s = (n.getX(i) * x + n.getZ(i) * z) < 0 ? -1 : 1; n.setXYZ(i, s * x / l * r, n.getY(i), s * z / l * r); } }
  function tourner(profil, seg) { var g = new THREE.LatheGeometry(profil.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg).toNonIndexed(); lisser(g); return g; }

  // ── le disque ──   les rayons qui comptent : le moyeu d'acier, le creux où sont les lettres, la jante
  function cotes(r) { var t = TROU, w = r - t; return { trou: t, moyeu: t + .03 + w * .13, creux: t + .06 + w * .2, jante: r * .80 }; }
  function corpsDeDisque(r, e, seg) {
    var h = e / 2, c = cotes(r), p;
    if (seg && seg < 36) p = [[c.trou, h], [c.moyeu, h], [c.creux, h * .5], [c.jante, h * .5], [r * .87, h], [r * .97, h], [r, h * .6]];
    else p = [[c.trou, h * .84], [c.trou + .022, h], [c.moyeu - .012, h], [c.moyeu + .006, h * .9], [c.creux - .014, h * .56], [c.creux, h * .5], [c.jante, h * .5], [c.jante + .014 * r, h * .55], [r * .855, h * .92], [r * .868, h], [r * .962, h], [r * .984, h * .94], [r * .996, h * .8], [r, h * .6]];
    var bas = p.slice().reverse().map(function (x) { return [x[0], -x[1]]; }), tout = p.concat(bas); tout.push(p[0]);
    return tourner(tout.reverse(), seg || 60);   // du bas vers le haut : c'est ce sens qui met la peau dehors
  }
  // les lettres moulées d'un poids, en un seul canal
  function lettres(kg, r) {
    if (relief[kg]) return relief[kg];
    var c = document.createElement('canvas'), k = cotes(r), m = (k.creux + k.jante) / 2 / r * 512, l = (k.jante - k.creux) / r * 512; c.width = c.height = 1024;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var ecrit = function (s, haut, corps, arc) { g.font = '800 ' + corps + 'px "Barlow Condensed"'; var w = g.measureText(s).width + 6 * s.length, max = arc * m; if (w > max) g.font = '800 ' + corps * max / w + 'px "Barlow Condensed"'; texteCourbe(g, s, m, 0, haut); };
    ecrit('TRAINBASE', true, l * .56, 2.3); ecrit(nombre(kg) + ' KG', false, l * .76, 1.7);
    var t = relief[kg] = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.anisotropy = 4; return t;
  }
  var BRUIT = null;
  function bruit() {   // le grain de la fonte : un bruit doux qui se répète sans couture
    if (BRUIT) return BRUIT; var n = 128, d = new Uint8Array(n * n), v = new Float32Array(n * n), g = 7, i, x, y;
    [[8, .5], [16, .28], [32, .16], [64, .1]].forEach(function (o) { var q = o[0], s = n / q, h = new Float32Array(q * q); for (i = 0; i < q * q; i++) { g = (g * 16807) % 2147483647; h[i] = g / 2147483647; }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var a = x / s | 0, b = y / s | 0, u = x / s - a, w = y / s - b, a2 = (a + 1) % q, b2 = (b + 1) % q; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
        v[y * n + x] += o[1] * ((h[b * q + a] * (1 - u) + h[b * q + a2] * u) * (1 - w) + (h[b2 * q + a] * (1 - u) + h[b2 * q + a2] * u) * w); } });
    for (i = 0; i < n * n; i++) d[i] = v[i] / 1.04 * 255;
    BRUIT = new THREE.DataTexture(d, n, n, THREE.RedFormat); BRUIT.wrapS = BRUIT.wrapT = THREE.RepeatWrapping; BRUIT.magFilter = THREE.LinearFilter; BRUIT.minFilter = THREE.LinearMipmapLinearFilter; BRUIT.generateMipmaps = true; BRUIT.unpackAlignment = 1; BRUIT.needsUpdate = true; return BRUIT;
  }
  // le repère du disque ou de la barre, passé au pixel (le même code sert aux copies d'un même objet)
  var REPERE = 'varying vec3 vL,vA,vU,vV;', POSER = 'vL=position;mat3 mi=mat3(1.);\n#ifdef USE_INSTANCING\nmi=mat3(instanceMatrix);\n#endif\nvA=normalMatrix*(mi*vec3(0.,1.,0.));vU=normalMatrix*(mi*vec3(1.,0.,0.));vV=normalMatrix*(mi*vec3(0.,0.,1.));';
  // LA FONTE MOULÉE : grain, lettres en relief, moyeu tourné, arêtes usées ; peinte (ocre) pour le disque gagné
  function fonteMoulee(kg, peinte) {
    var cle = kg + (peinte ? 'p' : ''); if (moule[cle]) return moule[cle];
    var t = TAILLE[kg] || TAILLE[5], c = cotes(t[0]), m = new THREE.MeshStandardMaterial({ color: 0x404248, metalness: .5, roughness: .5 });
    var un = m.un = { uGr: { value: lettres(kg, t[0]) }, uBr: { value: bruit() }, uR: { value: new THREE.Vector4(t[0], c.moyeu, c.creux, c.jante) }, uPe: { value: new THREE.Vector4(.80, .36, .05, peinte ? 1 : 0) } };
    m.onBeforeCompile = function (s) {
      Object.keys(un).forEach(function (k) { s.uniforms[k] = un[k]; });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + REPERE).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + POSER);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGr,uBr;uniform vec4 uR,uPe;' + REPERE)
        .replace('#include <color_fragment>', [
          'float ry=length(vL.xz),fl=max(fwidth(ry),.0015),cote=vL.y>=0.?1.:-1.;vec2 dr=vL.xz/max(ry,1e-3);',
          'vec2 gu=vec2(vL.x*cote,-vL.z)/uR.x*.5+.5,bu=ry>uR.x*.985?vec2(atan(vL.x,vL.z)*uR.x*.33,vL.y*.5):vL.xz*.33+cote*.21;',
          'float n1=texture2D(uBr,bu).r,n2=texture2D(uBr,bu*4.3).r,gr=0.,gx=0.,gz=0.,px=2.2/1024.;',
          'float champ=smoothstep(uR.z-fl,uR.z+fl,ry)*(1.-smoothstep(uR.w-fl,uR.w+fl,ry));',
          'if(champ>.5){gr=texture2D(uGr,gu).r;gx=texture2D(uGr,gu+vec2(px,0.)).r-texture2D(uGr,gu-vec2(px,0.)).r;gz=texture2D(uGr,gu+vec2(0.,px)).r-texture2D(uGr,gu-vec2(0.,px)).r;}',
          'float acierM=1.-smoothstep(uR.y-fl,uR.y+fl,ry);',
          // les coins du creux restent sombres, les arêtes usées laissent voir le métal
          'float coin=smoothstep(.10,.0,abs(ry-uR.z))+smoothstep(.12,.0,abs(ry-uR.w-.02));',
          'float usure=smoothstep(uR.x*.955,uR.x*.985,ry)*smoothstep(.42,.62,n1*.6+n2*.4)*(ry>uR.x*.992?.3:1.);',
          'float bande=uPe.a*smoothstep(uR.x*.866-fl,uR.x*.866+fl,ry)*(1.-usure*.75);',
          'vec3 fonte=diffuseColor.rgb*(.72+.5*n1)*(1.-.32*champ)*(1.-.5*min(coin,1.));',
          'fonte=mix(fonte,mix(vec3(.40,.375,.335),uPe.rgb*.9,uPe.a)*(.75+.4*n2),gr*(1.-.35*smoothstep(.55,.7,n2)));',
          'fonte=mix(fonte,uPe.rgb*(.62+.3*n1),bande);fonte=mix(fonte,vec3(.42,.42,.43),usure*.6);',
          'diffuseColor.rgb=mix(fonte,vec3(.34,.35,.37)*(.8+.4*n1),acierM);'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(.43+.26*n1+.10*champ-.12*gr-.10*usure,.1,1.),.40+.12*n2,acierM);roughnessFactor=mix(roughnessFactor,.34+.2*n1,bande);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(mix(metalness,.85,usure),1.,acierM);metalnessFactor=mix(metalnessFactor,.12,max(bande,gr*.5));')
        .replace('#include <normal_fragment_maps>', [
          'float pres=1.-smoothstep(.02,.09,fl);vec2 bg=vec2(texture2D(uBr,bu*4.3+vec2(.012,0.)).r-n2,texture2D(uBr,bu*4.3+vec2(0.,.012)).r-n2);',
          'vec3 T=normalize(vU),B=normalize(vV);normal=normalize(normal-(T*gx*cote-B*gz)*1.15*(1.-smoothstep(.01,.05,fl))+(T*bg.x+B*bg.y)*.55*pres*(1.-acierM)*(1.-bande*.7));',
          // le moyeu garde les traits du tour
          'normal=normalize(normal+normalize(T*dr.x+B*dr.y)*sin(ry*420.)*.05*acierM*pres);'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'fonte'; }; moule[cle] = m; return m;
  }
  function corpsDe(kg, leger) { var k = kg + (leger ? 'l' : ''), t = TAILLE[kg] || TAILLE[5]; return corps[k] || (corps[k] = corpsDeDisque(t[0], t[1], leger ? 28 : t[0] < 1.1 ? 44 : 60)); }
  function disque(kg, peinte) {
    var t = TAILLE[kg] || TAILLE[5], o = new THREE.Group(), m = new THREE.Mesh(corpsDe(kg), fonteMoulee(kg, peinte)); m.rotation.z = -Math.PI / 2; o.add(m); o.ep = t[1]; o.r = t[0]; return o;
  }

  // ── la barre olympique ──   d'un seul tenant : corps moleté, épaulements, manchons à gorges, embouts vissés
  var MANCHON = 6.84, BOUT = 11;
  function profilDeBarre(leger) {
    var d = [[6.5, .14], [6.5, .2], [6.54, .35], [6.57, .385], [6.8, .385], [MANCHON, .36], [MANCHON, .25], [8.9, .25], [10.54, .25], [10.55, .232], [10.61, .232], [10.62, .25], [10.92, .25], [10.98, .23], [BOUT, .21], [10.985, .198], [10.94, .192], [10.94, .105], [10.975, .098], [10.975, .0001]];
    if (leger) d = [[6.5, .14], [6.5, .385], [6.84, .385], [6.84, .25], [BOUT, .25], [BOUT, .0001]];
    var fut = [], i; for (i = -4; i <= 4; i++) fut.push([i * 1.3, .14]);
    return d.slice().reverse().map(function (p) { return [-p[0], p[1]]; }).concat(fut, d);
  }
  function corpsDeBarre(leger) { return tourner(profilDeBarre(leger).map(function (p) { return [p[1], p[0]]; }), leger ? 12 : 28).rotateZ(-Math.PI / 2); }
  function acierTourne(flexion) {
    var m = new THREE.MeshStandardMaterial({ color: 0xa0a4ab, metalness: 1, roughness: .3 }); m.un = { uFl: flexion, uBr: { value: bruit() } };
    var plie = 'uniform vec2 uFl;', PLI = 'transformed.y+=uFl.x*(uFl.y*uFl.y-position.x*position.x)/81.;';
    m.onBeforeCompile = function (s) {
      s.uniforms.uFl = m.un.uFl; s.uniforms.uBr = m.un.uBr;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + plie + 'varying vec3 vL,vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vA=normalMatrix*vec3(1.,0.,0.);' + PLI);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBr;varying vec3 vL,vA;')
        .replace('#include <color_fragment>', [
          'float ax=abs(vL.x),rr=length(vL.yz),an=atan(vL.z,vL.y),fx=max(fwidth(vL.x),fwidth(vL.y)+fwidth(vL.z)),fut=1.-step(6.499,ax),bout=step(10.93,ax)*(1.-step(.212,rr));',
          // le moletage : de l'épaulement vers le milieu, un anneau lisse à 40 cm, un moletage doux au centre
          'float mol=fut*max(smoothstep(1.9,1.94,ax)*(1.-smoothstep(6.2,6.24,ax))*(1.-smoothstep(3.98,4.0,ax)*(1.-smoothstep(4.1,4.12,ax))),.6*(1.-smoothstep(.58,.62,ax)));',
          'float man=smoothstep(6.86,6.88,ax)*(1.-smoothstep(10.50,10.52,ax));',
          'float A=vL.x*120.+an*17.,B=vL.x*120.-an*17.;',
          'float net=1.-smoothstep(.010,.034,fx),losange=(.5+.5*cos(A))*(.5+.5*cos(B));',
          'float brosse=texture2D(uBr,vec2(vL.x*2.7,an*.06)).r,trait=texture2D(uBr,vec2(vL.x*11.,an*.02+.4)).r;',
          'float gorge=.5+.5*cos(vL.x/.21*6.2832),creuse=man*smoothstep(.90,.985,gorge);',
          'diffuseColor.rgb*=mix(1.,.40+.75*losange,mol*net);diffuseColor.rgb*=mix(1.,.66,mol*(1.-net));diffuseColor.rgb*=(.82+.3*brosse)*(1.-.45*creuse*(1.-smoothstep(.03,.08,fx)));',
          // l'embout : une vis à six pans, noyée dans le manchon
          'vec2 hx=abs(vL.yz);float six=max(hx.x*.866+hx.y*.5,hx.y);if(bout>.5)diffuseColor.rgb*=rr<.1?(six<.055?.05:.8):.42;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.29+.16*brosse,.52,mol)+.1*bout;')
        .replace('#include <normal_fragment_maps>', [
          'vec3 X=normalize(vA),O=cross(normal,X);O/=max(length(O),1e-3);if(bout<.5){',
          'normal=normalize(normal+mol*net*.62*(X*(sin(A)+sin(B))+O*(sin(A)-sin(B)))*.5+X*((trait-.5)*.30*(1.-smoothstep(.02,.07,fx))+man*(1.-smoothstep(.03,.08,fx))*smoothstep(.82,.95,gorge)*sin(vL.x/.21*6.2832)*.5));}'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'acier'; }; return m;
  }
  // plusieurs pièces en une seule (un seul dessin) ; chaque pièce : [géométrie, couleur]
  function fondre(L) {
    var p = [], n = [], c = [], k = new THREE.Color(); L.forEach(function (x) { var g = x[0].index ? x[0].toNonIndexed() : x[0], a = g.attributes.position.array, b = g.attributes.normal.array, i; k.set(x[1] === undefined ? 0xffffff : x[1]); for (i = 0; i < a.length; i++) { p.push(a[i]); n.push(b[i]); } for (i = 0; i < a.length / 3; i++) c.push(k.r, k.g, k.b); });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
  }
  function boite(l, h, p, x, y, z) { return new THREE.BoxGeometry(l, h, p).translate(x, y, z); }
  // le collier de serrage : une bague d'aluminium noir et son levier
  function collier() {
    var g = tourner([[.256, -.2], [.42, -.2], [.45, -.17], [.45, -.06], [.43, -.045], [.43, .045], [.45, .06], [.45, .17], [.42, .2], [.256, .2], [.256, -.2]], 32).rotateZ(-Math.PI / 2);
    return fondre([[g, 0x4a4d53], [boite(.3, .16, .34, 0, .5, 0), 0x3a3c41], [boite(.17, .07, .62, 0, .565, .22), 0xd98a1e]]);
  }
  function tube(r, l, m, x) { var c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 36), m); c.rotation.z = Math.PI / 2; c.position.x = x; return c; }
  // DEUX CALES sous une barre qu'on recharge : un pied, un montant, une gorge. `h` : du sol à l'axe de la barre ; elles se posent contre les bagues, sous le lisse.
  function cales(h) {
    var L = [], noir = 0x2a2b2f, jaune = 0xd98a1e; [1, -1].forEach(function (c) { var x = c * 5.5; L.push([boite(1.1, .16, 2.6, x, -h + .08, 0), noir], [boite(.6, h - .5, .7, x, -h / 2 - .22, 0), noir], [boite(.6, .34, .2, x, -.13, .34), jaune], [boite(.6, .34, .2, x, -.13, -.34), jaune], [boite(.6, .12, .88, x, -.3, 0), jaune]); });
    return fondre(L);
  }
  function ombres(o) { o.traverse(function (m) { if (m.isMesh && !m.material.isMeshBasicMaterial) m.castShadow = m.receiveShadow = true; }); return o; }
  return { TAILLE: TAILLE, MANCHON: MANCHON, BOUT: BOUT, acier: acier, nombre: nombre, texteCourbe: texteCourbe, matiere: matiere, corpsDeDisque: corpsDeDisque, corpsDe: corpsDe, lisser: lisser, tourner: tourner, disque: disque, fonteMoulee: fonteMoulee,
    corpsDeBarre: corpsDeBarre, acierTourne: acierTourne, collier: collier, fondre: fondre, boite: boite, cales: cales, bruit: bruit, tube: tube, ombres: ombres };
})();
