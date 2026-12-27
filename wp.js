/* 🖼️ Papel de parede para todos os apps: a pessoa escolhe uma foto para o fundo.
   A foto fica só no celular da pessoa (IndexedDB, que aguenta fotos grandes), uma por app;
   no localStorage fica só um bilhete pequeno, para não encher a memória e derrubar o login.
   O cartão de escolha aparece sozinho dentro da tela ou caixa de "Configurações". */
(function () {
  if (window.__wpCarregado) return; window.__wpCarregado = 1;
  var APP = (location.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || location.pathname.split('/').filter(Boolean)[0] || 'app').replace(/\W/g, '');
  var K = 'wp_' + APP;
  var PR = [['sol', '🌅 Pôr do sol', 'linear-gradient(160deg,#FDBA74,#FB7185 55%,#7C3AED)'], ['mar', '🌊 Mar', 'linear-gradient(160deg,#BAE6FD,#38BDF8 50%,#0E7490)'], ['mata', '🌿 Mata', 'linear-gradient(160deg,#D9F99D,#4ADE80 50%,#166534)'], ['noite', '🌙 Noite', 'linear-gradient(160deg,#1E3A8A,#312E81 55%,#0F172A)'], ['cerrado', '🌾 Cerrado', 'linear-gradient(160deg,#FEF3C7,#F59E0B 55%,#92400E)']];
  function g() { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (_) { return null; } }
  function sv(o) { try { if (o) { var c = {}; for (var x in o) if (x !== 'img') c[x] = o[x]; localStorage.setItem(K, JSON.stringify(c)); } else { localStorage.removeItem(K); idb('delete', K); IMG = null; } return true; } catch (_) { return false; } }
  /* guarda de fotos (IndexedDB) */
  var IMG = null, DBP = null;
  function abreDB() { if (DBP) return DBP; DBP = new Promise(function (ok) { try { var r = indexedDB.open('wpfotos', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); }; } catch (_) { ok(null); } }); return DBP; }
  function idb(op, k, v) { return abreDB().then(function (db) { if (!db) return null; return new Promise(function (ok) { try { var t = db.transaction('f', op === 'get' ? 'readonly' : 'readwrite'), st = t.objectStore('f'), r = op === 'get' ? st.get(k) : op === 'put' ? st.put(v, k) : st.delete(k); r.onsuccess = function () { ok(op === 'get' ? r.result : true); }; r.onerror = function () { ok(null); }; } catch (_) { ok(null); } }); }); }
  function svImg(d, meta) { return idb('put', K, d).then(function (okk) { if (!okk) return false; IMG = d; meta.foto = 1; delete meta.pr; return sv(meta); }); }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_) {}
  /* fotos antigas que estavam no localStorage passam para o IndexedDB e liberam espaço */
  (function migra() { try { var antigo = APP === 'tasko' && !localStorage.getItem(K) && localStorage.getItem('tk_wp'); if (antigo) { localStorage.setItem(K, antigo); localStorage.removeItem('tk_wp'); } var w = g(); if (w && w.img) { var d = w.img; idb('put', K, d).then(function (okk) { if (okk) { IMG = d; delete w.img; w.foto = 1; sv(w); } }); IMG = d; } } catch (_) {} })();
  function msg(t) { try { if (typeof toast === 'function') return toast(t); } catch (_) {} var d = document.createElement('div'); d.textContent = t; d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:90px;z-index:9999;background:#111827;color:#fff;padding:12px 14px;border-radius:14px;font:15px system-ui;text-align:center'; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2200); }

  var css = document.createElement('style');
  css.textContent = '#wpbg{position:fixed;inset:0;z-index:-1;background:center/cover no-repeat;pointer-events:none}#wpbg::after{content:"";position:absolute;inset:0;background:var(--wpc,#fff);opacity:var(--wpv,.55)}' +
    'html.wpctr body{color:#0d121b}html.wpctr .muted,html.wpctr .m,html.wpctr .mut,html.wpctr .small,html.wpctr .sm,html.wpctr small,html.wpctr .bxs{color:#2b3140!important}' +
    'html.wpctr main,html.wpctr #v,html.wpctr #app>.scr{text-shadow:0 0 2px rgba(255,255,255,.95),0 0 8px rgba(255,255,255,.7)}' +
    'html.wp,html.wp body{background-color:transparent!important;background-image:none!important}html.wp .wpT{background-color:transparent!important;background-image:none!important}' +
    
    '#wpcard{box-sizing:border-box;width:100%;flex-basis:100%;display:grid;gap:8px;text-align:left;margin:12px 0;padding:14px;border-radius:16px;background:rgba(255,255,255,.92);color:#1f2937;border:1px solid rgba(0,0,0,.08)}#wpcard .wpr{display:flex;flex-wrap:wrap;gap:8px}#wpcard button{font:inherit;font-size:14px;padding:8px 12px;border-radius:999px;border:1.5px solid rgba(0,0,0,.15);background:#fff;color:#1f2937;cursor:pointer;display:inline-flex;align-items:center;gap:6px}#wpcard button[aria-pressed=true]{border-color:#0f766e;box-shadow:0 0 0 2px rgba(15,118,110,.25)}#wpcard .m{color:#6b7280;font-size:13px}';
  (document.head || document.documentElement).appendChild(css);
  var bg = document.createElement('div'); bg.id = 'wpbg'; bg.setAttribute('aria-hidden', 'true');
  var corBase = null;

  function cor(el) { var c = getComputedStyle(el).backgroundColor; return c && c !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(c) ? c : null; }
  function limpa() { /* deixa transparentes os fundos grandes que têm a cor do app */
    if (!document.body) return; var W = innerWidth, H = innerHeight;
    var L = [document.body].concat(Array.prototype.slice.call(document.querySelectorAll('body > *, #app, main, #v, .wrap, #root, .app, .page, .scr, .screen')));
    L.forEach(function (e) { if (!e || e.id === 'wpbg' || e.classList.contains('wpT')) return; var st = getComputedStyle(e); if (st.position === 'fixed' && e !== document.body) return; var r = e.getBoundingClientRect(); if (r.width < W * .8 || (r.height < H * .4 && e !== document.body)) return; var c = cor(e); if (c && corBase && c === corBase) e.classList.add('wpT'); });
  }
  /* leitura automática: mede a foto e, se for clara ou cheia de detalhes, reforça o véu e escurece o texto */
  var AUTO = { k: '', v: 0 };
  function lin(c) { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
  function lumRGB(r, g2, b) { return .2126 * lin(r) + .7152 * lin(g2) + .0722 * lin(b); }
  function lumCor(c) { var m = String(c || '').match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? lumRGB(+m[0], +m[1], +m[2]) : 1; }
  function veuMin(L) {
    var Lb = lumCor(corBase); L.sort(function (a, b) { return a - b; }); var n = L.length, p10 = L[Math.floor(n * .1)], p90 = L[Math.floor(n * .9)], md = L.reduce(function (a, b) { return a + b; }, 0) / n;
    var dv = Math.sqrt(L.reduce(function (a, b) { return a + (b - md) * (b - md); }, 0) / n), v;
    if (Lb > .4) { var alvo = .5; v = p10 >= alvo ? .25 : (alvo - p10) / Math.max(.05, Lb - p10); }
    else { var alvo2 = .04; v = p90 <= alvo2 ? .25 : (p90 - alvo2) / Math.max(.05, p90 - Lb); }
    if (dv > .15) v += .1; return Math.max(.2, Math.min(.86, v)); }
  function mede(src, cb) { try { var im = new Image(); im.onload = function () { try { var c = document.createElement('canvas'); c.width = 40; c.height = 40; var x = c.getContext('2d'); x.drawImage(im, 0, 0, 40, 40); var d = x.getImageData(0, 0, 40, 40).data, L = []; for (var i = 0; i < d.length; i += 4) L.push(lumRGB(d[i], d[i + 1], d[i + 2])); cb(veuMin(L)); } catch (_) { cb(.55); } }; im.onerror = function () { cb(.55); }; im.src = src; } catch (_) { cb(.55); } }
  function veuEf(w) { var v = w && w.v != null ? +w.v : .55; return Math.max(v, AUTO.v || 0); }
  function poeVeu(w) { bg.style.setProperty('--wpv', String(veuEf(w))); }
  function autoDe(w) { var de = document.documentElement; var clara = lumCor(corBase) > .4; de.classList.toggle('wpctr', !!w && clara);
    var pr = w && w.pr; if (pr) { AUTO = { k: 'pr:' + pr, v: pr === 'noite' ? .72 : .5 }; poeVeu(w); return; }
    if (!IMG) return; var k = IMG.length + ':' + IMG.slice(-40); if (AUTO.k === k) { poeVeu(w); return; }
    AUTO = { k: k, v: .55 }; poeVeu(w); mede(IMG, function (v) { if (AUTO.k !== k) return; AUTO.v = v; poeVeu(g()); }); }
  function aplica() {
    var w = g(); var de = document.documentElement;
    if (!w) { de.classList.remove('wp'); de.classList.remove('wpctr'); AUTO = { k: '', v: 0 }; bg.remove(); document.querySelectorAll('.wpT').forEach(function (e) { e.classList.remove('wpT'); }); return; }
    if (!corBase) { de.classList.remove('wp'); corBase = cor(document.body) || cor(de) || 'rgb(255, 255, 255)'; }
    de.classList.add('wp'); if (!bg.isConnected && document.body) document.body.prepend(bg);
    var pr = w.pr && PR.filter(function (x) { return x[0] === w.pr; })[0];
    if (pr) bg.style.backgroundImage = pr[2];
    else if (IMG) bg.style.backgroundImage = 'url("' + IMG + '")';
    else if (w.foto || w.img) { if (w.img) IMG = w.img; else idb('get', K).then(function (d) { if (d) { IMG = d; bg.style.backgroundImage = 'url("' + d + '")'; autoDe(g()); } }); }
    bg.style.setProperty('--wpc', corBase); poeVeu(w); autoDe(w);
    limpa();
  }
  function fotoPerfil() { try { if (typeof fotoU === 'function' && fotoU()) return fotoU(); } catch (_) {} var i = document.querySelector('#pr-acc img, .pr-av img, header img[src^="data:"], header img[src^="http"]'); return i && i.src ? i.src : ''; }
  function cardHtml() {
    var w = g(), v = w && w.v != null ? w.v : .55, f = fotoPerfil();
    return '<b>🖼️ Papel de parede</b><span class="m">Escolha uma foto para o fundo do app: uma paisagem, a família, um lugar especial. A foto fica no seu celular, com uma cópia na sua conta para não se perder.</span>' +
      '<div class="wpr"><button type="button" data-wpf="1">📷 Escolher foto do celular</button>' + (f ? '<button type="button" data-wpu="1">👤 Usar a foto do perfil</button>' : '') + (w ? '<button type="button" data-wpx="1">✕ Voltar ao fundo normal</button>' : '') + '</div>' +
      '<span class="m">Ou uma das prontas:</span><div class="wpr">' + PR.map(function (p) { return '<button type="button" data-wpp="' + p[0] + '" aria-pressed="' + !!(w && w.pr === p[0]) + '"><span aria-hidden="true" style="width:18px;height:18px;border-radius:50%;background:' + p[2] + '"></span>' + p[1] + '</button>'; }).join('') + '</div>' +
      (w ? '<label for="wpv"><b>Véu sobre a foto</b> <span class="m">(mais foto ← → mais fácil de ler). Se a foto for clara ou cheia de detalhes, o app reforça sozinho para o texto continuar fácil de ler.</span></label><input id="wpv" type="range" min="0.15" max="0.85" step="0.05" value="' + v + '" style="width:100%">' : '') +
      '<input type="file" id="wpin" accept="image/*" hidden>';
  }
  function poeCard() { /* procura um título "Configurações" visível e põe o cartão no fim daquela tela ou caixa */
    var pb = document.querySelector('#pr-pop:not([hidden]) .pr-box');
    if (pb && !pb.querySelector('[data-wpopen]')) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'pr-b'; bt.setAttribute('data-wpopen', '1'); bt.textContent = '🖼️ Papel de parede'; var ul = pb.querySelector('[data-pp="fechar"]'); pb.insertBefore(bt, ul || null); }
    if (document.getElementById('wpcard')) return;
    var aq = document.querySelector('[data-wp-aqui]'); if (aq && aq.offsetParent !== null) { var c0 = document.createElement('div'); c0.id = 'wpcard'; c0.innerHTML = cardHtml(); aq.appendChild(c0); return; }
    var hs = document.querySelectorAll('h1,h2,h3,.shh,.ttl,.title');
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i], t = (h.textContent || '').replace(/[⚙️️]/g, '').trim();
      if (!/^Configura[çc][õo]es$/i.test(t) || !h.offsetParent) continue;
      if (h.closest('header,nav,button,a,#wpcard')) continue;
      var box = h.closest('[role=dialog],.sheet,.sh,.mdl,#pr-pop,.modal,.pop') || h.closest('main,#app,#v') || h.parentElement;
      if (!box) continue;
      var k = 0; while (box.parentElement && k++ < 4) { var cs = getComputedStyle(box); if (/flex/.test(cs.display) && !/column/.test(cs.flexDirection)) box = box.parentElement; else break; }
      var c = document.createElement('div'); c.id = 'wpcard'; c.innerHTML = cardHtml(); box.appendChild(c); return;
    }
  }
  function atualizaCard() { var c = document.getElementById('wpcard'); if (c) c.innerHTML = cardHtml(); }
  function comprime(src, cb) { var im = new Image(); im.onload = function () { var M = 1400, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var q = .78, d = c.toDataURL('image/jpeg', q); while (d.length > 900000 && q > .4) { q -= .12; d = c.toDataURL('image/jpeg', q); } cb(d); }; im.onerror = function () { cb(null); }; im.crossOrigin = 'anonymous'; im.src = src; }
  function pronto(t) { aplica(); atualizaCard(); msg(t); }

  window.addEventListener('click', function (e) {
    var o = e.target.closest && e.target.closest('[data-wpopen]');
    if (o) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); var ex = document.getElementById('wpcard'); if (ex) { ex.remove(); o.textContent = '🖼️ Papel de parede'; return; } var c = document.createElement('div'); c.id = 'wpcard'; c.innerHTML = cardHtml(); o.after(c); o.textContent = '🖼️ Papel de parede −'; return; }
    var b = e.target.closest && e.target.closest('#wpcard [data-wpf],#wpcard [data-wpu],#wpcard [data-wpx],#wpcard [data-wpp]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    var D = b.dataset, w = g() || {};
    if (D.wpf) { var i = document.getElementById('wpin'); if (i) { i.value = ''; i.click(); } return; }
    if (D.wpx) { sv(null); return pronto('Fundo normal de volta.'); }
    if (D.wpp) { IMG = null; idb('delete', K); if (!sv({ pr: D.wpp, v: w.v == null ? .45 : w.v })) return msg('Não consegui guardar.'); return pronto('Papel de parede trocado.'); }
    if (D.wpu) comprime(fotoPerfil(), function (d) { if (!d) return msg('Não consegui usar essa foto.'); svImg(d, { v: w.v == null ? .55 : w.v }).then(function (okk) { if (!okk) return msg('Não consegui guardar essa foto.'); pronto('Sua foto do perfil virou o papel de parede.'); }); });
  }, true);
  window.addEventListener('change', function (e) { if (e.target.id !== 'wpin') return; var f = e.target.files && e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { comprime(r.result, function (d) { var w = g() || {}; if (!d) return msg('Não consegui usar essa foto.'); svImg(d, { v: w.v == null ? .55 : w.v }).then(function (okk) { if (!okk) return msg('Não consegui guardar essa foto. Tente outra.'); pronto('Papel de parede trocado.'); }); }); }; r.readAsDataURL(f); }, true);
  window.addEventListener('input', function (e) { if (e.target.id !== 'wpv') return; var w = g(); if (!w) return; w.v = +e.target.value; sv(w); poeVeu(w); }, true);


  /* cópia na conta: se o celular apagar a memória, a foto volta sozinha */
  function uid() { try { return window.IA_NUVEM_UID || null; } catch (_) { return null; } }
  function ref() { try { var u = uid(); if (!u || !window.firebase || !firebase.firestore) return null; return firebase.firestore().collection('apps').doc('wp').collection('data').doc('users').collection(u).doc(APP); } catch (_) { return null; } }
  function pequena(d, cb) { try { var im = new Image(); im.onload = function () { var q = .72, M = 1280, sc = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var o = c.toDataURL('image/jpeg', q); while (o.length > 700000 && q > .35) { q -= .1; o = c.toDataURL('image/jpeg', q); } cb(o.length <= 700000 ? o : null); }; im.onerror = function () { cb(null); }; im.src = d; } catch (_) { cb(null); } }
  var NT = 0, RESTO = 0;
  function nuvem() { clearTimeout(NT); NT = setTimeout(function () { var r = ref(); if (!r) return; var w = g(); try { if (!w) return r.set({ off: 1, t: Date.now() }).catch(function () {}); if (w.pr) return r.set({ pr: w.pr, v: w.v == null ? .55 : w.v, t: Date.now() }).catch(function () {}); if (!IMG) return; pequena(IMG, function (d) { if (!d) return; r.set({ img: d, v: w.v == null ? .55 : w.v, t: Date.now() }).catch(function () {}); }); } catch (_) {} }, 1500); }
  var sv0 = sv; sv = function (o) { var x = sv0(o); if (!RESTO) nuvem(); return x; };
  function restaura(n) { var r = ref(); if (!r) { if ((n || 0) < 40) setTimeout(function () { restaura((n || 0) + 1); }, 1500); return; }
    r.get().then(function (d) { if (!d || !d.exists) { var w0 = g(); if (w0) nuvem(); return; } var c = d.data() || {}; if (c.off) return; var w = g();
      var falta = function () { RESTO = 1; try { if (c.pr) { sv({ pr: c.pr, v: c.v }); aplica(); } else if (c.img) { idb('put', K, c.img).then(function () { RESTO = 1; IMG = c.img; sv({ foto: 1, v: c.v == null ? .55 : c.v }); RESTO = 0; aplica(); }); } } finally { RESTO = 0; } };
      if (!w) return falta();
      if (w.foto && !IMG) idb('get', K).then(function (x) { if (x) { IMG = x; } else if (c.img) falta(); });
    }).catch(function () {}); }
  setTimeout(restaura, 1200);
  var tm = 0; function cuida() { clearTimeout(tm); tm = setTimeout(function () { var f = function () { poeCard(); if (g()) limpa(); }; if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 800 }); else f(); }, 250); }
  document.addEventListener('toggle', cuida, true);
  function inicia() { aplica(); poeCard(); window.addEventListener('click', function () { setTimeout(cuida, 300); }, true); setInterval(function () { if (!document.hidden) cuida(); }, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inicia); else inicia();
})();
