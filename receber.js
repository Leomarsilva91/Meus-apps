/* receber.js: quando a pessoa toca em "Compartilhar" em outro app (Instagram, navegador, WhatsApp, Google Maps…)
   e escolhe um dos nossos apps instalados, ele abre com ?compartilhar=1&title=…&text=…&url=… (foto ou PDF chega pelo sw.js, guardado no cache 'rc-share' e avisado com &arq=1)
   Este arquivo lê isso e mostra "O que fazer com isto?" com as opções que cada app define em window.RECEBER_OPCOES. */
(function () {
  if (window.__receber) return; window.__receber = 1;
  var K = 'rc_share_' + location.pathname, R = null;
  try {
    var q = new URLSearchParams(location.search);
    if (q.has('compartilhar')) {
      var tx = String(q.get('text') || ''), u = String(q.get('url') || '') || (tx.match(/https?:\/\/\S+/) || [''])[0];
      var t = String(q.get('title') || '').trim(), x = tx.replace(u, '').replace(/https?:\/\/\S+/g, '').trim();
      if (!t) { t = x.split('\n')[0].slice(0, 120); x = x.slice(t.length).trim(); }
      R = { u: u.slice(0, 500), t: t.slice(0, 120), x: x.slice(0, 600), arq: q.has('arq') ? 1 : 0 };
      sessionStorage.setItem(K, JSON.stringify(R));
      history.replaceState(history.state, '', location.pathname);
    } else R = JSON.parse(sessionStorage.getItem(K) || 'null');
  } catch (_) {}
  var CK = location.pathname + '__rcfile';

  function es(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dom(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return ''; } }
  function espera(sel, fn, ms) { var t0 = Date.now(); ms = ms || 5000; (function p() { var e = document.querySelector(sel); if (e) return fn(e); if (Date.now() - t0 < ms) setTimeout(p, 120); })(); }
  function poe(el, v) { if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
  function aviso(m) { try { (window.toast || function (t) { alert(t); })(m); } catch (_) {} }
  function fim() { try { sessionStorage.removeItem(K); } catch (_) {} try { caches.open('rc-share').then(function (c) { c.delete(CK); }); } catch (_) {} var o = document.getElementById('rcsh'); if (o) o.remove(); }
  window.RECEBER = { dado: R, espera: espera, poe: poe, aviso: aviso, fim: fim, ehMapa: function (u) { return /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|waze\.com|openstreetmap/.test(u || ''); } };
  if (!R || !(R.u || R.t || R.x || R.arq)) return;

  function mostra() {
    var so = R.file && !(R.t || R.x || R.u), ev = R.file && /^video\//.test(R.file.type || ''), O = (window.RECEBER_OPCOES || []).filter(function (op) { if (ev) return !!op.vid; return R.file ? (so ? op.arq : true) : !op.so; });
    if (!O.length || document.getElementById('rcsh')) return;
    var o = document.createElement('div'); o.id = 'rcsh'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Conteúdo compartilhado');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147480500;background:rgba(15,18,30,.5);display:flex;align-items:flex-end;justify-content:center';
    o.innerHTML = '<div style="background:#fff;color:#1a1f2b;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));display:grid;gap:10px;max-height:85vh;overflow:auto;font:16px/1.45 system-ui,sans-serif">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:19px">📰 O que fazer com isto?</b><button type="button" data-rcx="1" style="min-height:44px;padding:0 16px;border-radius:12px;border:1px solid #d1d5db;background:#fff;font:700 15px system-ui;cursor:pointer">Fechar</button></div>'
      + (R.file && /^video\//.test(R.file.type || '') ? '<span style="background:#F1F5F9;border-radius:14px;padding:10px 12px">🎬 Vídeo: ' + es(R.file.name || 'vídeo') + ' (' + Math.max(1, Math.round(R.file.size / 1048576)) + ' MB)' + (R.file.size > 20 * 1048576 ? '<br><b style="color:#B3261E">Grande demais: o limite é 20 MB (uns 30 segundos).</b>' : '') + '</span>' : '') + (R.img ? '<img src="' + R.img + '" alt="Foto compartilhada" style="max-width:100%;max-height:30vh;object-fit:contain;border-radius:14px;justify-self:center">' : R.file && !/^video\//.test(R.file.type || '') ? '<span style="background:#F1F5F9;border-radius:14px;padding:10px 12px">📄 ' + es(R.file.name || 'Arquivo') + '</span>' : '') + (R.t || R.x || R.u ? '<div style="background:#F1F5F9;border-radius:14px;padding:10px 12px;display:grid;gap:4px">' : '<div hidden>') + (R.t ? '<b>' + es(R.t) + '</b>' : '') + (R.x ? '<span style="font-size:14px">' + es(R.x.slice(0, 200)) + '</span>' : '') + (R.u ? '<span style="font-size:13px;color:#64748b">🔗 ' + es(dom(R.u) || R.u.slice(0, 60)) + '</span>' : '') + '</div>'
      + O.map(function (op, i) { return '<button type="button" data-rco="' + i + '" style="min-height:52px;border-radius:14px;border:' + (i ? '1px solid #cbd5e1;background:#fff;color:#1a1f2b' : '0;background:#0F7B4F;color:#fff') + ';font:800 16px system-ui;cursor:pointer;padding:0 14px">' + es(op.t) + '</button>'; }).join('')
      + '</div>';
    o.addEventListener('click', function (e) {
      if (e.target === o) return fim();
      var b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation();
      if (b.dataset.rcx) return fim();
      var op = O[+b.dataset.rco]; if (!op) return;
      o.remove(); try { op.f(R); } catch (_) {} fim();
    });
    document.body.appendChild(o);
  }
  function reduzImg(b) { return new Promise(function (ok) { var u = URL.createObjectURL(b), im = new Image(); im.onload = function () { var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 1000 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); var q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 300000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); } ok(d); }; im.onerror = function () { URL.revokeObjectURL(u); ok(''); }; im.src = u; }); }
  var pronto = !R.arq;
  if (R.arq) { try { caches.open('rc-share').then(function (c) { return c.match(CK); }).then(function (r) { if (!r) return null; var nm = ''; try { nm = decodeURIComponent(r.headers.get('x-nome') || ''); } catch (_) {} return r.blob().then(function (b) { R.file = new File([b], nm || 'compartilhado', { type: b.type || r.headers.get('content-type') || '' }); return /^image\//.test(R.file.type) ? reduzImg(b).then(function (d) { R.img = d; }) : null; }); }).catch(function () {}).then(function () { if (!R.file) R.arq = 0; pronto = true; }); } catch (_) { pronto = true; R.arq = 0; } }
  function tenta(n) { if (!pronto && n < 80) return setTimeout(function () { tenta(n + 1); }, 150); if (!(R.u || R.t || R.x || R.file)) return fim(); if (window.RECEBER_OPCOES && document.body) return setTimeout(mostra, 700); if (n < 60) setTimeout(function () { tenta(n + 1); }, 250); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { tenta(0); }); else tenta(0);
})();
