/* ▦ Serviços: menu para abrir os outros apps da mesma conta (cada app continua separado). Fica no topo, ao lado da engrenagem. */
(function () {
  if (window.__appsmenu) return; window.__appsmenu = 1;
  var APPS = [
    ['achei-barato', '🛒', 'Achei Barato', 'Promoções e lista de compras'],
    ['leva-junto', '🚚', 'Leva Junto', 'Fretes, entregas e máquinas'],
    ['tasko', '🔧', 'Contratante&Trabalhador', 'Contratar e oferecer serviços'],
    ['prumo', '💰', 'Prumo', 'Dinheiro, MEI e dívidas'],
    ['arena', '🏟️', 'Arena', 'Esporte, peladas e eventos'],
    ['respiro', '🌳', 'Respiro', 'Passeios e natureza'],
    ['editais', '📄', 'Editais', 'Licitações e fomento']
  ];
  var seg = location.pathname.split('/').filter(Boolean), AQUI = (seg[0] || '').toLowerCase();
  if (AQUI === 'agora') return; /* o Ágora fica fora */
  function css() {
    if (document.getElementById('apps-css')) return;
    var s = document.createElement('style'); s.id = 'apps-css';
    s.textContent = '.apps-bt{flex:none;display:inline-grid;place-items:center;width:42px;min-width:42px;height:42px;border-radius:12px;border:1px solid rgba(0,0,0,.08);background:#fff;color:#1f2937;font-size:20px;line-height:1;cursor:pointer;padding:0;box-shadow:0 1px 4px rgba(0,0,0,.06)}'
      + '#appsv{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.5);display:flex;align-items:flex-end;justify-content:center}'
      + '#appsv .bx{background:#fff;color:#111827;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:20px 20px 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom));box-sizing:border-box;display:grid;gap:10px;font-family:system-ui,-apple-system,sans-serif}'
      + '#appsv .hd{display:flex;align-items:center;justify-content:space-between;gap:8px}#appsv .hd b{font-size:19px}'
      + '#appsv .fx{min-height:42px;border:0;border-radius:21px;padding:0 16px;background:#e5e7eb;font:700 15px system-ui;color:#111827;cursor:pointer}'
      + '#appsv .gr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}'
      + '#appsv a{display:grid;gap:4px;align-content:start;justify-items:center;text-align:center;text-decoration:none;color:#111827;border:1px solid #e5e7eb;border-radius:16px;padding:12px 6px;min-height:112px;background:#fafafa}'
      + '#appsv a i{font-style:normal;font-size:32px;line-height:1.1}#appsv a b{font-size:13.5px;line-height:1.2;overflow-wrap:anywhere}#appsv a small{font-size:11.5px;color:#6b7280;line-height:1.25}'
      + '#appsv a.aq{border:2px solid #0f766e;background:#ecfdf5}#appsv .nt{font-size:13px;color:#6b7280;margin:0}';
    document.head.appendChild(s);
  }
  function abre() {
    css(); var o = document.getElementById('appsv'); if (o) o.remove();
    o = document.createElement('div'); o.id = 'appsv'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Outros serviços');
    o.innerHTML = '<div class="bx"><div class="hd"><b>▦ Serviços</b><button type="button" class="fx" data-appsx="1">Fechar</button></div>'
      + '<p class="nt">Cada serviço é um app próprio. Com a mesma conta você entra em todos.</p>'
      + '<div class="gr">' + APPS.map(function (a) {
        return '<a href="/' + a[0] + '/"' + (a[0] === AQUI ? ' class="aq" aria-current="page"' : '') + '><i aria-hidden="true">' + a[1] + '</i><b>' + a[2] + '</b><small>' + (a[0] === AQUI ? 'Você está aqui' : a[3]) + '</small></a>';
      }).join('') + '</div></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function (e) {
      if (e.target === o || e.target.closest('[data-appsx]')) { o.remove(); return; }
      var a = e.target.closest('a'); if (a && a.classList.contains('aq')) { e.preventDefault(); o.remove(); }
    });
  }
  window.APPS_ABRIR = abre;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var o = document.getElementById('appsv'); if (o) o.remove(); } });
  /* acha o lugar no topo: antes da engrenagem; se não tiver, antes do botão da conta */
  function alvo() {
    var L = [].slice.call(document.querySelectorAll('button,a,[role="button"]')).filter(function (b) {
      var r = b.getBoundingClientRect(); return r.width > 0 && r.top >= -2 && r.top < 140 && r.height < 90;
    });
    var cfg = L.filter(function (b) { return /configura/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')) || /⚙/.test(b.textContent || '') || /gear|cfg/i.test((b.id || '') + ' ' + (typeof b.className === 'string' ? b.className : '')); })[0];
    if (cfg) return cfg;
    return L.filter(function (b) { return /conta|perfil|entrar|login/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')); })[0] || null;
  }
  function poe() {
    if (document.querySelector('.apps-bt')) return true;
    var t = alvo(); if (!t || !t.parentNode) return false;
    css(); var b = document.createElement('button'); b.type = 'button'; b.className = 'apps-bt'; b.setAttribute('aria-label', 'Outros serviços'); b.title = 'Outros serviços'; b.textContent = '▦';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); abre(); }, true);
    t.parentNode.insertBefore(b, t); return true;
  }
  var n = 0, iv = setInterval(function () { n++; if (poe() || n > 40) { if (n > 40) clearInterval(iv); } }, 500);
  /* se o topo for redesenhado, põe de novo */
  new MutationObserver(function () { if (!document.querySelector('.apps-bt')) poe(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
