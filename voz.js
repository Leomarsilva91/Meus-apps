/* Falar com o app: botão de microfone flutuante. Usa o reconhecimento de voz do próprio navegador (grátis, sem IA).
   Cada app define window.VOZ_ACAO(texto) -> mensagem (string) ou false se não entendeu; window.VOZ_DICAS = ['exemplo', ...]. */
(function () {
  if (window.__voz) return; window.__voz = 1;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var css = document.createElement('style');
  css.textContent = '#vozb{position:fixed;right:14px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:60;width:58px;height:58px;border-radius:50%;border:0;background:rgba(15,118,110,.92);color:#fff;font-size:26px;box-shadow:0 6px 18px rgba(0,0,0,.25);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}#vozb:active{transform:scale(.95)}#vozb.on{background:#DC2626;animation:vozp 1.2s infinite}@keyframes vozp{0%{box-shadow:0 0 0 0 rgba(220,38,38,.5)}100%{box-shadow:0 0 0 18px rgba(220,38,38,0)}}' +
    '#vozp{position:fixed;left:10px;right:10px;bottom:calc(164px + env(safe-area-inset-bottom));z-index:61;max-width:520px;margin:0 auto;background:#fff;color:#1f2937;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.25);padding:14px;display:grid;gap:8px;font:16px/1.4 system-ui,sans-serif;max-height:60vh;overflow:auto}#vozp b{font-size:17px}#vozp .vt{font-size:18px;font-weight:700;min-height:26px}#vozp .vm{font-size:14px;color:#4b5563}#vozp .vr{display:flex;gap:8px;flex-wrap:wrap}#vozp button{min-height:44px;border-radius:12px;border:1px solid #d1d5db;background:#fff;padding:0 14px;font:600 15px system-ui,sans-serif;color:#111}#vozp button.pri{background:#0F766E;color:#fff;border-color:#0F766E}#vozp input{min-height:44px;border:1.5px solid #d1d5db;border-radius:12px;padding:0 12px;font:16px system-ui,sans-serif;flex:1;min-width:0}#vozp .vd{display:flex;flex-wrap:wrap;gap:6px}#vozp .vd span{font-size:13px;background:#F3F4F6;border-radius:999px;padding:4px 10px}@media (prefers-color-scheme:dark){#vozp{background:#1f2937;color:#f9fafb}#vozp button{background:#374151;color:#f9fafb;border-color:#4b5563}#vozp input{background:#111827;color:#f9fafb;border-color:#4b5563}#vozp .vm{color:#d1d5db}#vozp .vd span{background:#374151}}';
  document.head.appendChild(css);
  var b = document.createElement('button'); b.id = 'vozb'; b.type = 'button'; b.setAttribute('aria-label', 'Falar com o app'); b.title = 'Falar com o app'; b.textContent = '🎤';
  var p = null, rec = null, ouvindo = false;
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fecha() { try { rec && rec.abort(); } catch (_) {} ouvindo = false; b.classList.remove('on'); if (p) { p.remove(); p = null; } }
  function painel(html) { if (!p) { p = document.createElement('div'); p.id = 'vozp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Falar com o app'); document.body.appendChild(p); } p.innerHTML = html; }
  function dicas() { var d = window.VOZ_DICAS || []; return d.length ? '<span class="vm">Você pode dizer, por exemplo:</span><div class="vd">' + d.map(function (x) { return '<span>“' + esc(x) + '”</span>'; }).join('') + '</div>' : ''; }
  function rodape(extra) { return '<div class="vr">' + (extra || '') + '<button type="button" data-vz="fechar">Fechar</button></div>'; }
  function escrever(msg) {
    painel('<b>✍️ Escreva o que você quer</b>' + (msg ? '<span class="vm">' + esc(msg) + '</span>' : '') + '<div class="vr" style="flex-wrap:nowrap"><input id="vozi" placeholder="Ex.: procurar academia" autocomplete="off"><button type="button" class="pri" data-vz="ok">Ir</button></div>' + dicas() + rodape());
    setTimeout(function () { var i = document.getElementById('vozi'); if (i) i.focus(); }, 50);
  }
  function executa(t) {
    t = String(t || '').trim(); if (!t) return;
    var r = false; try { r = window.VOZ_ACAO ? window.VOZ_ACAO(t) : false; } catch (e) { r = false; }
    if (r === false) { try { r = window.VOZ_GERAL(t); } catch (e) { r = false; } }
    if (r && typeof r.then === 'function') { painel('<b>🎤 Você disse:</b><span class="vt">' + esc(t) + '</span><span class="vm">Fazendo…</span>' + rodape()); r.then(function (m) { mostra(t, m); }, function () { mostra(t, false); }); return; }
    mostra(t, r);
  }
  function mostra(t, r) {
    if (r === true) { fecha(); return; }
    if (r) painel('<b>🎤 Você disse:</b><span class="vt">' + esc(t) + '</span><span class="vm">✅ ' + esc(r) + '</span>' + rodape('<button type="button" class="pri" data-vz="falar">🎤 Falar de novo</button>'));
    if (r && String(r).length < 70) { var pp = p; setTimeout(function () { if (p === pp && !ouvindo) fecha(); }, 2200); }
    if (!r) painel('<b>🎤 Você disse:</b><span class="vt">' + esc(t) + '</span><span class="vm">Não entendi o que fazer com isso. Tente de outro jeito.</span>' + dicas() + rodape('<button type="button" class="pri" data-vz="falar">🎤 Falar de novo</button><button type="button" data-vz="esc">✍️ Escrever</button>'));
  }
  var destino = null;
  /* outros pedaços do app podem pedir para ouvir uma vez e receber o texto */
  var ultTit = null; window.VOZ_OUVIR = function (cb, titulo) { destino = cb; ultTit = titulo; ouvir(titulo, cb); };
  function ouvir(titulo, cbArg) {
    var meuCb = cbArg || null; destino = meuCb;
    if (!SR) { escrever('Este navegador não tem o reconhecimento de voz. No celular, use o Chrome.'); return; }
    try { rec && rec.abort(); } catch (_) {}
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    var fim = '';
    painel('<b>🎤 ' + (titulo ? esc(titulo) : 'Pode falar…') + '</b><span class="vt" id="vozt"></span>' + dicas() + rodape('<button type="button" data-vz="esc">✍️ Escrever</button>'));
    rec.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; fim = s; var el = document.getElementById('vozt'); if (el) el.textContent = s; };
    rec.onerror = function (e) { if (this !== rec) return; ouvindo = false; b.classList.remove('on'); if (e.error === 'not-allowed' || e.error === 'service-not-allowed') escrever('O microfone está bloqueado para este site. Para liberar: no Chrome, toque nos 3 pontinhos › Configurações › Configurações do site › Microfone › prumo91.com.br › Permitir. Se já estiver permitido, libere no celular: Configurações › Apps › Chrome › Permissões › Microfone › Permitir. Enquanto isso, toque no campo abaixo e use o 🎤 do próprio teclado para falar.'); else if (e.error === 'no-speech') painel('<b>Não ouvi nada</b><span class="vm">Toque em Falar e diga o que você quer.</span>' + dicas() + rodape('<button type="button" class="pri" data-vz="falar">🎤 Falar</button><button type="button" data-vz="esc">✍️ Escrever</button>')); };
    rec.onend = function () { if (this !== rec) return; ouvindo = false; b.classList.remove('on'); var cb = meuCb; if (fim) { if (cb) { var r = cb(fim); mostra(fim, r === undefined ? true : r); } else executa(fim); } };
    try { rec.start(); ouvindo = true; b.classList.add('on'); } catch (_) { escrever(''); }
  }
  window.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('#vozb')) return; e.stopPropagation(); e.preventDefault(); if (b.__arr) { b.__arr = 0; return; } if (ouvindo) { try { rec.stop(); } catch (_) {} return; } destino = null; ultTit = null; ouvir(); }, true);
  window.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('[data-vz]'); if (!x) return; e.stopPropagation(); var a = x.dataset.vz; if (a === 'fechar') fecha(); else if (a === 'falar') ouvir(ultTit, destino); else if (a === 'esc') { try { rec && rec.abort(); } catch (_) {} escrever(''); } else if (a === 'ok') { var i = document.getElementById('vozi'); executa(i && i.value); } }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'vozi') { e.preventDefault(); executa(e.target.value); } if (e.key === 'Escape' && p) fecha(); });
  function poe() { if (document.body && !document.getElementById('vozb')) { document.body.appendChild(b); posMic(); } }
  /* microfone arrastável: segura e arrasta para onde quiser; ele gruda no lado mais perto e fica guardado */
  function posMic() { try { var p = JSON.parse(localStorage.getItem('voz_pos') || 'null'); if (!p) return; var h = window.innerHeight, sz = 58, y = Math.max(70, Math.min(h - sz - 70, p.y * h)); b.style.bottom = 'auto'; b.style.top = y + 'px'; if (p.l) { b.style.left = '10px'; b.style.right = 'auto'; } else { b.style.right = '10px'; b.style.left = 'auto'; } } catch (_) {} }
  (function () { var st = null, mv = false;
    b.style.touchAction = 'none';
    b.addEventListener('pointerdown', function (e) { var r = b.getBoundingClientRect(); st = { x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, id: e.pointerId }; mv = false; });
    window.addEventListener('pointermove', function (e) { if (!st || e.pointerId !== st.id) return; var dx = e.clientX - st.x, dy = e.clientY - st.y; if (!mv && Math.hypot(dx, dy) < 10) return; if (!mv) { mv = true; try { b.setPointerCapture(st.id); } catch (_) {} b.style.transition = 'none'; b.style.opacity = '.85'; } e.preventDefault(); var w = window.innerWidth, h = window.innerHeight, sz = b.offsetWidth || 58; b.style.left = Math.max(4, Math.min(w - sz - 4, e.clientX - st.ox)) + 'px'; b.style.top = Math.max(60, Math.min(h - sz - 10, e.clientY - st.oy)) + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto'; }, { passive: false });
    function fim(e) { if (!st) return; var foi = mv; st = null; mv = false; if (!foi) return; b.__arr = 1; setTimeout(function () { b.__arr = 0; }, 400); b.style.opacity = ''; b.style.transition = 'left .2s, right .2s'; var r = b.getBoundingClientRect(), w = window.innerWidth, l = r.left + r.width / 2 < w / 2; try { localStorage.setItem('voz_pos', JSON.stringify({ l: l ? 1 : 0, y: r.top / window.innerHeight })); } catch (_) {} posMic(); try { if (!localStorage.getItem('voz_dica')) localStorage.setItem('voz_dica', '1'); } catch (_) {} }
    window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
    window.addEventListener('resize', posMic);
    /* sai sozinho de cima de botões de caixinhas e barras que ficam paradas na tela (ex.: Fechar, Voltar de uma janela) */
    var desv = 0, anc = null;
    function clicavelFixo(x, y) { try { var L = document.elementsFromPoint(x, y); for (var i = 0; i < L.length; i++) { var el = L[i]; if (el === b || b.contains(el) || (el.closest && el.closest('#vozp,#vozf'))) continue; var c = el.closest && el.closest('button,a[href],input,select,textarea,summary,[role=button]'); if (!c) continue; for (var n = c; n && n !== document.body; n = n.parentElement) { var ps = getComputedStyle(n).position; if (ps === 'fixed' || ps === 'sticky') return true; } } } catch (_) {} return false; }
    function livre(top, r) { var cx = r.left + r.width / 2; return !clicavelFixo(cx, top + r.height / 2) && !clicavelFixo(cx, top + 8) && !clicavelFixo(cx, top + r.height - 8) && !clicavelFixo(r.left + 8, top + r.height / 2) && !clicavelFixo(r.right - 8, top + r.height / 2); }
    function desvia() { try { if (st || !b.isConnected || b.classList.contains('on') || document.getElementById('vozp') || document.body.classList.contains('voz-dit')) return; var r = b.getBoundingClientRect(); if (!r.width) return; var h = window.innerHeight;
      if (desv === 0) anc = r.top; if (anc == null) return;
      var op = [0, -75, -150, 75, -225, 150, -300, -375, 225, -450];
      for (var i = 0; i < op.length; i++) { var t = anc + op[i]; if (op[i] && (t < 64 || t > h - r.height - 8)) continue; if (livre(t, r)) { if (op[i] === desv) return; if (op[i] === 0) { desv = 0; b.style.top = desvia.o ? desvia.o[0] : ''; b.style.bottom = desvia.o ? desvia.o[1] : ''; desvia.o = null; return; } if (!desv) desvia.o = [b.style.top, b.style.bottom]; desv = op[i]; b.style.transition = 'top .25s'; b.style.bottom = 'auto'; b.style.top = t + 'px'; return; } }
    } catch (_) {} }
    setInterval(desvia, 700); window.addEventListener('scroll', function () { clearTimeout(desvia.t); desvia.t = setTimeout(desvia, 200); }, { passive: true });
    window.addEventListener('pointerup', function () { if (b.__arr) { desv = 0; anc = null; desvia.o = null; } });
    /* dica uma vez só */
    setTimeout(function () { try { if (localStorage.getItem('voz_dica') || !document.getElementById('vozb')) return; localStorage.setItem('voz_dica', '1'); var t = document.createElement('div'); t.textContent = 'Dica: segure e arraste o 🎤 para onde ficar melhor.'; t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(170px + env(safe-area-inset-bottom));z-index:61;background:rgba(20,30,25,.92);color:#fff;padding:10px 14px;border-radius:12px;font:600 14px system-ui,sans-serif;max-width:86vw;text-align:center'; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000); } catch (_) {} }, 4000);
  })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poe); else poe();


  /* ditado: em qualquer caixa de texto, um 🎤 pequeno escreve o que a pessoa falar */
  (function () {
    var cs = document.createElement('style');
    cs.textContent = '#vozf{position:fixed;z-index:62;width:30px;height:30px;padding:0;border-radius:50%;border:0;background:rgba(15,118,110,.13);color:#0F766E;font-size:15px;line-height:1;box-shadow:none;display:none;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}#vozf::after{content:"";position:absolute;inset:-8px}#vozf.on{background:#DC2626;animation:vozp 1.2s infinite}body.voz-dit #vozb{display:none!important}';
    document.head.appendChild(cs);
    var f = document.createElement('button'); f.id = 'vozf'; f.type = 'button'; f.setAttribute('aria-label', 'Falar para escrever aqui'); f.title = 'Falar para escrever aqui'; f.textContent = '🎤';
    var cala = null, alvo = null, rd = null, base = '', ini = 0, fim = 0, ouv = false, skip = 0, lastLen = 0, lastFinal = true, lista = false, feitos = 0, querendo = false, ocioso = 0;
    /* campo com data-voz-lista: cada frase falada vira um item (window.VOZ_LISTA), o campo se limpa e o microfone continua ouvindo */
    function limpaCampo(t) { if (!alvo) return; var proto = alvo.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; var set = Object.getOwnPropertyDescriptor(proto, 'value').set; set.call(alvo, t || ''); }
    function ok(el) { if (!el || el.closest('#vozp')) return false; if (el.tagName === 'TEXTAREA') return !el.readOnly && !el.disabled; if (el.tagName !== 'INPUT') return false; var t = (el.type || 'text').toLowerCase(); if (/decimal|numeric|tel/.test(el.inputMode || '')) return false; return (t === 'text' || t === 'search') && !el.readOnly && !el.disabled && !/senha|password|cpf|cnpj|cart|card|cvv|email|e-mail|telefone|phone|valor|pre[cç]o|r\$/i.test((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.autocomplete || '') + ' ' + (el.inputMode || '')); }
    function pos() { if (!alvo) return; var r = alvo.getBoundingClientRect(), vv = window.visualViewport, vt = vv ? vv.offsetTop : 0, vb = vt + (vv ? vv.height : innerHeight); if (r.bottom < vt + 10 || r.top > vb - 10) { f.style.display = 'none'; return; } var gr = alvo.tagName === 'TEXTAREA' && r.height >= 76, top = gr ? r.bottom - 38 : r.top + (r.height - 30) / 2; top = Math.max(vt + 4, Math.min(top, vb - 36)); f.style.top = top + 'px'; f.style.left = Math.max(4, Math.min(r.right - 38, innerWidth - 36)) + 'px'; f.style.display = 'grid'; }
    /* o microfone fica dentro do campo, no canto direito, para não cobrir botões como Fechar; o campo ganha uma folga para o texto não passar por baixo dele */
    function folga(el, on) { try { if (!el || !el.style) return; if (on) { if (el.dataset.vozPad != null) return; var gr = el.tagName === 'TEXTAREA' && el.getBoundingClientRect().height >= 76; el.dataset.vozPad = gr ? 'b:' + el.style.paddingBottom : 'r:' + el.style.paddingRight; if (gr) el.style.paddingBottom = '40px'; else el.style.paddingRight = '40px'; } else { var v = el.dataset.vozPad; if (v == null) return; if (v.charAt(0) === 'b') el.style.paddingBottom = v.slice(2); else el.style.paddingRight = v.slice(2); delete el.dataset.vozPad; } } catch (_) {} }
    function solta() { setTimeout(function () { if (ouv) return; var a = document.activeElement; if (a !== alvo) { f.style.display = 'none'; folga(alvo, false); alvo = null; document.body.classList.remove('voz-dit'); } }, 200); }
    document.addEventListener('focusin', function (e) { if (!SR) return; var el = e.target; if (el === f) return; if (!ok(el)) { if (!ouv) { f.style.display = 'none'; folga(alvo, false); alvo = null; document.body.classList.remove('voz-dit'); } return; } if (alvo && alvo !== el) folga(alvo, false); alvo = el; folga(el, true); document.body.classList.add('voz-dit'); if (!f.parentNode) document.body.appendChild(f); pos(); });
    document.addEventListener('focusout', solta);
    window.addEventListener('scroll', pos, true); window.addEventListener('resize', pos); if (window.visualViewport) { window.visualViewport.addEventListener('resize', pos); window.visualViewport.addEventListener('scroll', pos); } setInterval(function () { if (alvo && document.activeElement === alvo) pos(); }, 600);
    f.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    function poe(txt) { if (!alvo) return; var v = base.slice(0, ini), d = base.slice(fim), sp = v && !/\s$/.test(v) ? ' ' : '', t2 = sp + txt; var proto = alvo.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; var set = Object.getOwnPropertyDescriptor(proto, 'value').set; var max = alvo.maxLength > 0 ? alvo.maxLength : 1e6; set.call(alvo, (v + t2 + d).slice(0, max)); try { var c = Math.min((v + t2).length, max); alvo.setSelectionRange(c, c); } catch (_) {} alvo.dispatchEvent(new Event('input', { bubbles: true })); }
    /* se a pessoa apagar ou digitar com o microfone ligado, o que ela falou antes não volta */
    document.addEventListener('input', function (e) { if (!ouv || !alvo || e.target !== alvo || !e.isTrusted) return; base = alvo.value || ''; ini = fim = (alvo.selectionStart != null ? alvo.selectionStart : base.length); skip = Math.max(0, lastLen - (lastFinal ? 0 : 1)); }, true);
    window.addEventListener('click', function (ev) {
      if (!ev.target.closest || !ev.target.closest('#vozf')) return; ev.stopPropagation(); ev.preventDefault();
      if (!alvo) return; if (ouv) { querendo = false; try { rd.stop(); } catch (_) {} return; }
      base = alvo.value || ''; ini = alvo.selectionStart != null ? alvo.selectionStart : base.length; fim = alvo.selectionEnd != null ? alvo.selectionEnd : base.length;
      skip = 0; lastLen = 0; lastFinal = true;
      lista = alvo.hasAttribute('data-voz-lista') && typeof window.VOZ_LISTA === 'function'; feitos = 0; querendo = lista; ocioso = 0;
      rd = new SR(); rd.lang = 'pt-BR'; rd.interimResults = true; rd.continuous = true; var r0 = rd;
      /* parou de falar um pouquinho: desliga sozinho (2 s depois da última palavra, ou 8 s se nada for dito) */
      var silencio = function (ms) { clearTimeout(cala); if (lista) return; cala = setTimeout(function () { if (ouv && rd === r0) { try { rd.stop(); } catch (_) {} } }, ms); }; silencio(8000);
      rd.onresult = function (e) { silencio(2000); if (lista) { var n = e.results.length; for (var i = feitos; i < n; i++) { if (e.results[i].isFinal) { var tx = String(e.results[i][0].transcript || '').trim(); feitos = i + 1; ocioso = 0; if (tx) { try { window.VOZ_LISTA(alvo, tx); } catch (_) {} if (alvo && !alvo.isConnected && alvo.id) { var nv = document.getElementById(alvo.id); if (nv) alvo = nv; } } } } var it = ''; for (var j = feitos; j < n; j++) it += e.results[j][0].transcript; limpaCampo(it.trim()); return; } lastLen = e.results.length; lastFinal = !!(lastLen && e.results[lastLen - 1].isFinal); var s2 = ''; for (var i = skip; i < e.results.length; i++) s2 += e.results[i][0].transcript; s2 = s2.trim(); if (s2) poe(s2.charAt(0).toUpperCase() + s2.slice(1)); };
      rd.onerror = function (e) { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') querendo = false; if (e.error === 'not-allowed' || e.error === 'service-not-allowed') painel('<b>Microfone bloqueado</b><span class="vm">Libere em Configurações do celular › Apps › Chrome › Permissões › Microfone › Permitir.</span>'+rodape()); };
      rd.onend = function () { clearTimeout(cala); if (lista && querendo && alvo && alvo.isConnected !== false && !document.hidden && ocioso < 3) { ocioso++; feitos = 0; try { rd.start(); return; } catch (_) {} } if (lista) limpaCampo(''); ouv = false; f.classList.remove('on'); if (alvo) { alvo.dispatchEvent(new Event('change', { bubbles: true })); try { alvo.focus(); } catch (_) {} } };
      try { rd.start(); ouv = true; f.classList.add('on'); } catch (_) {}
    }, true);
  })();
  /* ajuda geral para qualquer app: tocar no botão falado ou escrever na busca da tela */
  window.VOZ_GERAL = function (t) {
    var raw = String(t || '').trim(), low = raw.toLowerCase();
    var bt = window.VOZ_BOTAO(raw); if (bt && !/^(procurar|buscar|pesquisar|procura|busca)\b/.test(low)) { bt.click(); return 'Abrindo “' + (bt.getAttribute('aria-label') || bt.textContent || '').trim().slice(0, 40) + '”.'; }
    var q = raw.replace(/^(procurar|procura|buscar|busca|pesquisar|pesquisa|achar|acha|quero|preciso de|preciso|estou procurando|tem)\s+(um |uma |uns |umas |o |a |por |de )?/i, '').trim();
    var ins = Array.prototype.slice.call(document.querySelectorAll('input[type=search],input[placeholder]')).filter(function (i) { return i.offsetParent && !i.closest('#vozp') && /busc|procur|pesquis|search|o que|quem|servi/i.test((i.placeholder || '') + ' ' + (i.getAttribute('aria-label') || '') + ' ' + i.type); });
    var bq = q && q !== raw ? window.VOZ_BOTAO(q) : null; if (bq) { bq.click(); return 'Abrindo “' + (bq.getAttribute('aria-label') || bq.textContent || '').trim().slice(0, 40) + '”.'; }
    if (!ins.length && q && q !== raw) ins = Array.prototype.slice.call(document.querySelectorAll('input[type=text],input:not([type])')).filter(function (i) { return i.offsetParent && !i.closest('#vozp'); });
    if (ins.length && q) { var i = ins[0], set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, q); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); try { i.scrollIntoView({ block: 'center' }); } catch (_) {} return 'Procurando “' + q + '”.'; }
    if (bt) { bt.click(); return 'Abrindo “' + (bt.getAttribute('aria-label') || bt.textContent || '').trim().slice(0, 40) + '”.'; }
    return false;
  };
  /* ajuda comum: achar e tocar num botão pelo nome falado */
  window.VOZ_BOTAO = function (t) {
    var nz = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
    var q = nz(t).replace(/^(abrir|abre|ir para|ir pra|ir no|ir na|vai para|vai pra|tocar em|clicar em|mostrar|ver|quero ver|botao|o botao)\s+/, '').trim(); if (q.length < 3) return null;
    var best = null, bs = 0;
    document.querySelectorAll('button,a,summary,[role=button]').forEach(function (el) {
      if (el.id === 'vozb' || el.closest('#vozp') || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
      var tx = nz(el.getAttribute('aria-label') || el.textContent || el.title); if (!tx || tx.length > 80) return;
      var sc = tx === q ? 100 : tx.indexOf(q) === 0 ? 80 : tx.indexOf(q) >= 0 ? 60 : q.split(' ').filter(function (w) { return w.length > 2 && tx.indexOf(w) >= 0; }).length * 15;
      if (sc > bs) { bs = sc; best = el; }
    });
    return bs >= 30 ? best : null;
  };
})();
