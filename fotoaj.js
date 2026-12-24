/* Ajustar a foto de perfil no círculo: arrastar para posicionar e aumentar/diminuir.
   Fica no menu da conta (👤). O ajuste vale em todos os apps deste site, neste aparelho. */
(function () {
  if (window.__fotoAj) return; window.__fotoAj = 1;
  var K = 'foto_aj';
  function aj() { try { var o = JSON.parse(localStorage.getItem(K) || 'null'); if (o && isFinite(o.x) && isFinite(o.y) && isFinite(o.z)) return o; } catch (_) {} return { x: 50, y: 50, z: 1 }; }
  function url() { try { return (window.IA_AUTH && IA_AUTH.foto && IA_AUTH.foto()) || ''; } catch (_) { return ''; } }
  function lg() { try { return !!(window.IA_AUTH && IA_AUTH.logado && IA_AUTH.logado()); } catch (_) { return false; } }
  /* aplica o ajuste em toda foto de perfil da pessoa na tela */
  function aplica() {
    var u = url(); if (!u) return; var a = aj();
    var I = document.querySelectorAll('img');
    for (var i = 0; i < I.length; i++) {
      var im = I[i]; if (im.closest('#fajov')) continue;
      if (im.src !== u && im.getAttribute('src') !== u) continue;
      var w = im.parentElement; if (w && getComputedStyle(w).overflow !== 'hidden') { w.style.overflow = 'hidden'; }
      var op = a.x + '% ' + a.y + '%', tf = a.z > 1.001 ? 'scale(' + a.z + ')' : ''; if (im.style.objectPosition === op && im.style.transform === tf && im.style.objectFit === 'cover') continue; im.style.objectFit = 'cover'; im.style.objectPosition = op; im.style.transformOrigin = op; im.style.transform = tf;
    }
    var B = document.querySelectorAll('[style*="background"]');
    for (var j = 0; j < B.length; j++) {
      var b = B[j]; if (b.closest('#fajov')) continue; var bg = b.style.backgroundImage || '';
      if (!bg || bg.indexOf(u) < 0) continue;
      var bs = (a.z * 100) + '%', bp = a.x + '% ' + a.y + '%'; if (b.style.backgroundSize === bs && b.style.backgroundPosition === bp) continue; b.style.backgroundSize = bs; b.style.backgroundPosition = bp;
    }
  }
  /* tela de ajuste */
  var T = null;
  function abre() {
    var u = url(); if (!u) { alert('Você ainda não tem foto de perfil. Coloque uma foto na sua conta e depois ajuste aqui.'); return; }
    T = aj(); var o = document.getElementById('fajov'); if (!o) { o = document.createElement('div'); o.id = 'fajov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Ajustar a foto'); document.body.appendChild(o); }
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.6);display:flex;align-items:center;justify-content:center;padding:16px;font:15px system-ui';
    o.innerHTML = '<div style="background:#fff;color:#111827;border-radius:24px;padding:18px;width:100%;max-width:380px;display:grid;gap:14px;justify-items:center;text-align:center">'
      + '<b style="font-size:19px">🖼️ Ajustar a foto no círculo</b>'
      + '<span style="color:#4b5563">Arraste a foto com o dedo para encaixar e use a barra para aumentar ou diminuir.</span>'
      + '<div id="fajc" style="width:220px;height:220px;border-radius:50%;overflow:hidden;border:4px solid #e5e7eb;touch-action:none;cursor:grab;background:#f3f4f6"><img id="faji" src="' + u.replace(/"/g, '&quot;') + '" alt="Sua foto" draggable="false" style="width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none"></div>'
      + '<label style="display:grid;gap:4px;width:100%;font-weight:600">Tamanho<input id="fajz" type="range" min="1" max="3" step="0.05" value="' + T.z + '" style="width:100%"></label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;width:100%"><button type="button" data-faj="0" style="border:1px solid #d1d5db;background:#fff;border-radius:12px;padding:12px 6px;font:600 14px system-ui">Desfazer</button><button type="button" data-faj="x" style="border:1px solid #d1d5db;background:#fff;border-radius:12px;padding:12px 6px;font:600 14px system-ui">Fechar</button><button type="button" data-faj="ok" style="border:0;background:#16a34a;color:#fff;border-radius:12px;padding:12px 6px;font:800 14px system-ui">Salvar</button></div>'
      + '<span style="color:#6b7280;font-size:12.5px">O ajuste vale neste aparelho, em todos os apps.</span></div>';
    mostra();
  }
  function mostra() { var im = document.getElementById('faji'); if (!im || !T) return; im.style.objectPosition = T.x + '% ' + T.y + '%'; im.style.transformOrigin = T.x + '% ' + T.y + '%'; im.style.transform = 'scale(' + T.z + ')'; }
  var D = null;
  document.addEventListener('pointerdown', function (e) { var c = e.target.closest && e.target.closest('#fajc'); if (!c || !T) return; D = { x: e.clientX, y: e.clientY, x0: T.x, y0: T.y, w: c.clientWidth }; try { c.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); }, true);
  document.addEventListener('pointermove', function (e) { if (!D || !T) return; var k = 100 / (D.w * T.z); T.x = Math.max(0, Math.min(100, D.x0 - (e.clientX - D.x) * k)); T.y = Math.max(0, Math.min(100, D.y0 - (e.clientY - D.y) * k)); mostra(); e.preventDefault(); }, { passive: false, capture: true });
  document.addEventListener('pointerup', function () { D = null; }, true);
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'fajz' && T) { T.z = Math.max(1, Math.min(3, +e.target.value || 1)); mostra(); } }, true);
  window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-faj],[data-fajopen]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (b.dataset.fajopen) { try { var pp = document.getElementById('pr-pop'); if (pp && pp.contains(b)) pp.hidden = true; } catch (_) {} return abre(); }
    var k = b.dataset.faj, o = document.getElementById('fajov');
    if (k === '0') { T = { x: 50, y: 50, z: 1 }; var z = document.getElementById('fajz'); if (z) z.value = 1; return mostra(); }
    if (k === 'ok' && T) { try { localStorage.setItem(K, JSON.stringify({ x: Math.round(T.x * 10) / 10, y: Math.round(T.y * 10) / 10, z: Math.round(T.z * 100) / 100 })); } catch (_) {} aplica(); }
    if (o) o.remove(); T = null;
  }, true);
  /* botão no menu da conta */
  function poe() {
    var pb = document.querySelector('#pr-pop:not([hidden]) .pr-box'); if (pb && lg() && url() && !pb.querySelector('[data-fajopen]')) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'pr-b'; bt.setAttribute('data-fajopen', '1'); bt.textContent = '🖼️ Ajustar minha foto'; var f = pb.querySelector('[data-pp="fechar"]'); pb.insertBefore(bt, f || null); }
    var pm = document.querySelector('.pr-menu:not([hidden]), #pr-menu:not([hidden])'); if (pm && lg() && url() && !pm.querySelector('[data-fajopen]')) { var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn ghost sm'; b2.setAttribute('data-fajopen', '1'); b2.textContent = '🖼️ Ajustar minha foto'; pm.appendChild(b2); }
    aplica();
  }
  var q = 0; function vai() { if (q) return; q = requestAnimationFrame(function () { q = 0; try { poe(); } catch (_) {} }); }
  function ini() { new MutationObserver(vai).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'style', 'hidden'] }); vai(); }
  if (document.body) ini(); else document.addEventListener('DOMContentLoaded', ini);
  window.FOTO_AJUSTE = abre;
})();
