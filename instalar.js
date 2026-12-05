/* Cor das barras do celular (hora/bateria em cima e botões embaixo): acompanha o fundo do app, claro ou escuro. */
(function () {
  try {
    var p = location.pathname;
    function bar() {
      var c;
      if (/\/agora\//.test(p)) c = '#2A2C86';
      else c = (getComputedStyle(document.documentElement).getPropertyValue(/\/tasko\//.test(p) ? '--head' : '--bg') || '').trim();
      if (!c || (c.charAt(0) !== '#' && c.indexOf('rgb') !== 0)) return;
      var ms = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 1; i < ms.length; i++) ms[i].remove();
      var m = ms[0];
      if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
      m.content = c;
    }
    bar();
    if (window.matchMedia) { var q = matchMedia('(prefers-color-scheme: dark)'); (q.addEventListener ? q.addEventListener('change', bar) : q.addListener(bar)); }
    new MutationObserver(bar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  } catch (e) {}
})();
/* Convite discreto para instalar o app na tela inicial (abre em tela cheia, sem a barra do navegador).
   Só aparece no celular, a partir da 2ª visita, e some por 30 dias se a pessoa tocar em Fechar. */
(function () {
  try {
    var sa = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (sa) return;
    var touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!touch || Math.min(screen.width, screen.height) > 820) return;
    var K = 'inst_' + location.pathname.replace(/[^a-z0-9]/gi, '');
    var st; try { st = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { st = {}; }
    st.n = (st.n || 0) + 1;
    try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {}
    if (st.n < 2 || (st.x && Date.now() - st.x < 30 * 864e5)) return;
    var ev = null, ios = /iphone|ipad|ipod/i.test(navigator.userAgent), shown = false;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; });
    window.addEventListener('appinstalled', function () { var b = document.getElementById('inst-b'); if (b) b.remove(); });
    function show() {
      if (shown || document.getElementById('inst-b')) return; shown = true;
      var d = document.createElement('div'); d.id = 'inst-b'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Instalar o app');
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:90;max-width:520px;margin:0 auto;background:var(--card,#fff);color:var(--ink,#14213D);border:1.5px solid var(--line,#ccc);border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.22);font:15px/1.4 system-ui,sans-serif;display:grid;gap:8px';
      var t = ios ? 'Para usar em tela cheia: toque em <b>Compartilhar</b> (o quadrado com a seta) e depois em <b>Adicionar à Tela de Início</b>.'
        : ev ? 'Instale o app na tela inicial: abre em tela cheia, sem a barra do navegador.'
        : 'Para usar em tela cheia: abra o menu do navegador (⋮) e toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.';
      d.innerHTML = '<div>' + t + '</div><div style="display:flex;gap:8px;justify-content:flex-end">' + (ev ? '<button id="inst-i" type="button" style="min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--pri,#14213D);color:var(--on-pri,#fff);font:700 15px system-ui,sans-serif">Instalar</button>' : '') + '<button id="inst-x" type="button" style="min-height:44px;padding:0 16px;border-radius:12px;border:1.5px solid var(--line,#ccc);background:transparent;color:inherit;font:700 15px system-ui,sans-serif">Fechar</button></div>';
      document.body.appendChild(d);
      document.getElementById('inst-x').onclick = function () { st.x = Date.now(); try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} d.remove(); };
      var bi = document.getElementById('inst-i');
      if (bi) bi.onclick = function () { try { ev.prompt(); ev.userChoice.then(function () { d.remove(); }); } catch (e) { d.remove(); } };
    }
    setTimeout(show, 6000);
  } catch (e) {}
})();
