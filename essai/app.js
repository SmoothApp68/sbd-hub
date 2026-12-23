(function () {
  var dire = function (q) { fetch('/dit', { method: 'POST', body: Date.now() + ' APP ' + q }).catch(function () {}); };
  window.addEventListener('error', function (e) { dire('ERREUR ' + e.message); }); window.addEventListener('unhandledrejection', function (e) { dire('ERREUR ' + (e.reason && e.reason.message)); });
  localStorage.setItem('th-v2-auth', JSON.stringify({ access_token: 'faux', refresh_token: 'faux', expires_at: 4102444800, token_type: 'bearer', user: { id: window.__U, email: 'essai@test' } }));
  var lire = function (s) { var n = document.querySelector(s); return n && n.getBoundingClientRect().height ? n.innerText.replace(/\s+/g, ' ').slice(0, 140) : '-'; };
  var bouton = function () { return Array.from(document.querySelectorAll('button')).filter(function (b) { return /^démarrer$/i.test(b.textContent.trim()) && b.getBoundingClientRect().height; })[0]; };
  var vu = Number(sessionStorage.getItem('vu') || 0), prete = false, importVu = '';
  setInterval(function () {
    if (!prete && bouton()) { prete = true; dire('prete ' + location.pathname + ' enveloppe=' + sessionStorage.getItem('th-v2-enveloppe') + ' permission=' + Notification.permission); }
    var i = lire('#import-hevy'); if (i !== '-' && i !== importVu) { importVu = i; dire('IMPORT ' + i); }
    fetch('/ordre').then(function (r) { return r.json(); }).then(function (o) {
      if (!o.n || o.n <= vu) return; vu = o.n; sessionStorage.setItem('vu', String(vu));
      if (o.quoi === 'demarrer') { bouton().click(); setTimeout(function () { dire('seance ' + document.querySelectorAll('#vue-seance .ligne-serie').length + ' lignes'); }, 2500); }
      if (o.quoi === 'valider') {
        var l = document.querySelectorAll('#vue-seance .ligne-serie')[o.s], c = l.querySelectorAll('input');
        [[c[0], '80'], [c[c.length - 1], '8']].forEach(function (x) { x[0].value = x[1]; x[0].dispatchEvent(new Event('input', { bubbles: true })); x[0].dispatchEvent(new Event('change', { bubbles: true })); });
        l.querySelector('.ok-serie').click(); setTimeout(function () { dire('barre du repos : ' + lire('#repos')); }, 1500);
      }
      if (o.quoi === 'lire') dire('barre du repos : ' + lire('#repos'));
    }).catch(function () {});
  }, 700);
})();
