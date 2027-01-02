/* H Herax: menu para abrir os outros apps da mesma conta (cada app continua separado). Fica no topo, ao lado da engrenagem. */
(function () {
  if (window.__appsmenu) return; window.__appsmenu = 1;
  var APPS = [
    ['achei-barato', '🛒', 'Achei Barato', 'Promoções e lista de compras'],
    ['leva-junto', '🚚', 'Leva Junto', 'Fretes, entregas e máquinas'],
    ['tasko', '🔧', 'Contratante&Trabalhador', 'Contratar e oferecer serviços'],
    ['prumo', '💰', 'Contas', 'Dinheiro, MEI e dívidas'],
    ['arena', '🏟️', 'Arena & Arquibancada', 'Esporte, peladas e eventos'],
    ['respiro', '🌳', 'Respiro', 'Passeios e natureza'],
    ['editais', '📄', 'Edital Fácil', 'Licitações e fomento']
  ];
  var seg = location.pathname.split('/').filter(Boolean), AQUI = (seg[0] || '').toLowerCase();
  if (AQUI === 'agora') return; /* o Ágora fica fora */
  function css() {
    if (document.getElementById('apps-css')) return;
    var s = document.createElement('style'); s.id = 'apps-css';
    s.textContent = '.apps-bt{flex:none;display:inline-grid;place-items:center;width:42px;min-width:42px;height:42px;border-radius:12px;border:1px solid rgba(0,0,0,.08);background:#fff;color:#1f2937;font-size:20px;line-height:1;cursor:pointer;padding:0;box-shadow:0 1px 4px rgba(0,0,0,.06);overflow:hidden}.apps-bt img{width:30px;height:30px;border-radius:8px;display:block}.apps-ap1 .apps-bt img,.apps-ap2 .apps-bt img{width:26px!important;height:26px!important}'
      + '.apps-ap1{gap:4px!important;column-gap:4px!important}.apps-ap1 .apps-bt{width:34px;min-width:34px;height:38px;font-size:17px}.apps-ap1 button,.apps-ap1 a{padding-left:7px!important;padding-right:7px!important;margin-left:0!important;margin-right:0!important}.apps-ap1 *{gap:4px}.apps-ap2{padding-left:6px!important;padding-right:6px!important}.apps-ap2 button,.apps-ap2 a{font-size:.86em!important;width:auto!important;min-width:36px!important;flex-shrink:1!important}.apps-ap2 .apps-bt{width:34px!important}.apps-ap2 img{max-width:30px!important;max-height:30px!important}'
      + '#mk-brand .mkg{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font:800 11.5px/1 system-ui,sans-serif;letter-spacing:2px;color:#fff;opacity:.88;padding:3px 8px 3px 6px;margin:0 0 4px -2px;border-radius:99px;background:rgba(255,255,255,.16);position:relative;z-index:1}'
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
    o.innerHTML = '<div class="bx"><div class="hd"><b>▦ Herax · todos os serviços</b><button type="button" class="fx" data-appsx="1">Fechar</button></div>'
      + '<a href="/" style="display:flex;align-items:center;gap:10px;min-height:0;padding:10px 12px;border-radius:14px;justify-items:start;text-align:left;background:#0b1b34;color:#fff;border:0"><img src="/herax-192.png" alt="" style="width:34px;height:34px;border-radius:9px"><span style="display:grid;gap:2px"><b style="font-size:15px;color:#fff">Tela inicial do Herax</b><small style="color:#cbd5e1">Todos os serviços e a sua conta</small></span></a>'
      + '<p class="nt">Cada serviço tem o seu app. Com a mesma conta Herax você entra em todos.</p>'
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
  function inicio() { location.href = '/'; }
  /* nome geral em cima do nome do serviço, na faixa da marca */
  function marca() {
    var t = document.querySelector('#mk-brand .mkt'); if (!t || t.querySelector('.mkg')) return;
    css(); var g = document.createElement('button'); g.type = 'button'; g.className = 'mkg'; g.setAttribute('aria-label', 'Herax: ir para a tela inicial com todos os serviços'); g.innerHTML = '<img src="/herax-192.png" alt="" aria-hidden="true" style="width:15px;height:15px;border-radius:4px"> HERAX';
    g.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); inicio(); }, true);
    t.insertBefore(g, t.firstChild);
  }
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
    css(); var b = document.createElement('button'); b.type = 'button'; b.className = 'apps-bt'; b.setAttribute('aria-label', 'Herax: tela inicial com todos os serviços'); b.title = 'Herax: todos os serviços'; b.innerHTML = '<img src="/herax-192.png" alt="">';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); inicio(); }, true);
    t.parentNode.insertBefore(b, t); setTimeout(ajusta, 50); setTimeout(ajusta, 1500); return true;
  }
  /* topo apertado (tela pequena ou letra grande no celular): aperta os botões para nada sair da tela */
  function barra(b) { var x = b.parentNode; while (x && x !== document.body) { if (x.getBoundingClientRect().width >= innerWidth * 0.85) return x; x = x.parentNode; } return b.parentNode; }
  function estoura(bar) { var W = document.documentElement.clientWidth || innerWidth; if (bar.scrollWidth > bar.clientWidth + 2) return true; return [].slice.call(bar.querySelectorAll('button,a')).some(function (e) { var r = e.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1); }); }
  function ajusta() {
    var b = document.querySelector('.apps-bt'); if (!b) return; var bar = barra(b);
    bar.classList.remove('apps-ap1', 'apps-ap2'); if (!estoura(bar)) return;
    bar.classList.add('apps-ap1'); if (estoura(bar)) bar.classList.add('apps-ap2');
  }
  addEventListener('resize', function () { clearTimeout(ajusta.t); ajusta.t = setTimeout(ajusta, 150); });
  var n = 0, iv = setInterval(function () { n++; if (poe() || n > 40) { if (n > 40) clearInterval(iv); } }, 500);
  /* se o topo for redesenhado, põe de novo */
  new MutationObserver(function () { if (!document.querySelector('.apps-bt')) poe(); marca(); }).observe(document.documentElement, { childList: true, subtree: true });
})();
