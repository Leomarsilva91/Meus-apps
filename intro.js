/* Apresentação animada do app (abre na primeira vez e pode ser aberta de novo pelo rodapé).
   Cada app define window.IA_INTRO = {app, nome, cor, fundo, tinta, slides:[{ic, t, x}]} antes de carregar este arquivo. */
(function () {
  var C = window.IA_INTRO;
  if (!C || !C.slides || !C.slides.length) return;
  var KEY = 'intro_' + C.app + '_v1', S = C.slides, i = 0, paused = false, root = null;
  var reduce = false;
  try { reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  paused = reduce;
  var snd = false, sayTok = 0, hasTTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window, vz = null;
  var LRX = new RegExp('^' + String(C.lang || 'pt-BR').replace('-', '[-_]'), 'i');
  function pickVoice() { if (!hasTTS) return; var L = speechSynthesis.getVoices() || [], k; for (k = 0; k < L.length; k++) if (LRX.test(L[k].lang) && /google|luciana|francisca|natural|online/i.test(L[k].name)) return (vz = L[k]); for (k = 0; k < L.length; k++) if (LRX.test(L[k].lang)) return (vz = L[k]); for (k = 0; k < L.length; k++) if (/^pt/i.test(L[k].lang)) return (vz = L[k]); return (vz = null); }
  if (hasTTS) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
  function say(txt, onend) { if (!hasTTS) return; var tok = ++sayTok; try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(txt); u.lang = C.lang || 'pt-BR'; if (vz || pickVoice()) u.voice = vz; u.rate = 1.04; u.pitch = 1.15; u.onend = function () { if (tok === sayTok && onend) onend(); }; speechSynthesis.speak(u); } catch (e) {} }
  function hush() { sayTok++; try { if (hasTTS) speechSynthesis.cancel(); } catch (e) {} }
  function seen() { try { return localStorage.getItem(KEY) === '1' || (+localStorage.getItem(KEY + '_n') || 0) >= 3; } catch (e) { return false; } }
  var nunca = false;
  function mark() { try { if (nunca) localStorage.setItem(KEY, '1'); else localStorage.setItem(KEY + '_n', String((+localStorage.getItem(KEY + '_n') || 0) + 1)); } catch (e) {} }
  /* voz gravada pelo dono do app (uma gravação por parte) */
  var VUID = window.IA_VOZ_UID || 'W7EsZCUVZAe8S60lhnTJ3sWoPMU2', VOZ = {}, EU = '', DBW = null, aud = null, rec = null, recK = -1, recT = null;
  function temVoz() { for (var k in VOZ) if (VOZ[k]) return true; return false; }
  function souDono() { return !!EU && EU === VUID; }
  async function carregaVoz() { try { var cl = window.claude; if (!cl || !cl.use) return; try { var u = await cl.use('user'); if (u) EU = await u.id(); } catch (e) {} var R = null; try { R = await cl.use('dbany'); } catch (e) {} if (!R) return; var sn = await R.collection('iavoz-' + C.app).doc(VUID).get(); if (sn && sn.exists) VOZ = (sn.data() || {}).s || {}; if (souDono()) paused = true; if (root) draw(); } catch (e) {} }
  async function salvaVoz() { var cl = window.claude; if (!DBW) DBW = await cl.use('db'); await DBW.collection('iavoz-' + C.app).doc(EU).set({ s: VOZ, at: Date.now() }); }
  function stopAud() { try { if (aud) { aud.onended = null; aud.pause(); } } catch (e) {} aud = null; }
  function tocaVoz(k, onend) { stopAud(); if (!VOZ[k]) return false; try { aud = new Audio(VOZ[k]); aud.onended = function () { if (onend) onend(); }; var p = aud.play(); if (p && p.catch) p.catch(function () {}); return true; } catch (e) { return false; } }
  async function grava(k) { if (rec) { try { rec.stop(); } catch (e) {} return; }
    try { var st = await navigator.mediaDevices.getUserMedia({ audio: true }); var mt = (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) ? 'audio/webm;codecs=opus' : ''; var ch = [];
      rec = new MediaRecorder(st, mt ? { mimeType: mt, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }); recK = k; rec.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
      rec.onstop = function () { clearTimeout(recT); st.getTracks().forEach(function (t) { t.stop(); }); var b = new Blob(ch, { type: rec.mimeType || 'audio/webm' }); rec = null; recK = -1; var fr = new FileReader(); fr.onload = async function () { VOZ[k] = fr.result; draw(); try { await salvaVoz(); flash('✓ Gravação salva'); } catch (e) { flash('Não salvou. Confira a internet e se está na sua conta.'); } }; fr.readAsDataURL(b); };
      rec.start(); recT = setTimeout(function () { try { rec && rec.stop(); } catch (e) {} }, 25000); hush(); stopAud(); draw(); } catch (e) { rec = null; recK = -1; flash('Libere o microfone para gravar.'); } }
  function flash(t) { var f = root && root.querySelector('.iafl'); if (f) { f.textContent = t; setTimeout(function () { if (f) f.textContent = ''; }, 3500); } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function addCss() {
    if (document.getElementById('ia-intro-css')) return;
    var st = document.createElement('style'); st.id = 'ia-intro-css';
    st.textContent =
      '#ia-intro{position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;padding:16px;background:rgba(10,14,24,.72);font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}' +
      '#ia-intro .iac{position:relative;width:min(440px,100%);max-height:calc(100dvh - 24px);overflow:auto;border-radius:24px;background:' + (C.fundo || '#fff') + ';color:' + (C.tinta || '#111') + ';padding:16px 18px 18px;display:grid;gap:12px;box-shadow:0 20px 60px rgba(0,0,0,.4)}' +
      '#ia-intro .iab{height:5px;border-radius:3px;background:rgba(127,127,127,.25);overflow:hidden}' +
      '#ia-intro .iab i{display:block;height:100%;width:0;background:' + (C.cor || '#2457d6') + ';animation:iaw 4.5s linear forwards}' +
      '#ia-intro.pz .iab i{animation-play-state:paused}' +
      '@keyframes iaw{to{width:100%}}' +
      '@keyframes iaup{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
      '@keyframes iabo{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}' +
      '#ia-intro .iah{display:flex;justify-content:space-between;align-items:center;gap:8px}' +
      '#ia-intro .iah b{font-size:14px;opacity:.75}' +
      '#ia-intro .iask{min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid rgba(127,127,127,.5);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}' +
      '#ia-intro .iast{display:grid;gap:10px;text-align:center;justify-items:center;padding:6px 0;animation:iaup .45s ease both}' +
      '#ia-intro .iaic{font-size:68px;line-height:1;animation:iabo 2.4s ease-in-out infinite}' +
      '#ia-intro h2{margin:0;font-size:24px;line-height:1.15}' +
      '#ia-intro p{margin:0;font-size:16.5px}' +
      '#ia-intro .iad{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}' +
      '#ia-intro .iad button{width:24px;height:24px;border-radius:50%;border:0;background:rgba(127,127,127,.35);cursor:pointer;padding:0}' +
      '#ia-intro .iad button[aria-current=true]{background:' + (C.cor || '#2457d6') + '}' +
      '#ia-intro .iar{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}' +
      '#ia-intro .iar button{min-height:48px;border-radius:14px;border:1.5px solid rgba(127,127,127,.5);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}' +
      '#ia-intro .iar button.pr{background:' + (C.cor || '#2457d6') + ';border-color:' + (C.cor || '#2457d6') + ';color:#fff}' +
      '#ia-intro .iar button:disabled{opacity:.4;cursor:default}' +
      '#ia-intro details{border-top:1px solid rgba(127,127,127,.35);padding-top:6px}' +
      '#ia-intro summary{cursor:pointer;font-weight:700;min-height:40px;display:flex;align-items:center;justify-content:space-between;list-style:none}' +
      '#ia-intro summary::-webkit-details-marker{display:none}' +
      '#ia-intro summary::after{content:"+";font-weight:800;font-size:1.3em;padding:0 6px}' +
      '#ia-intro details[open]>summary::after{content:"\\2212"}' +
      '#ia-intro .iat{display:grid;gap:10px;padding:4px 0 2px;font-size:15px}' +
      '#ia-intro .iat p{font-size:15px}' +
      '@media (prefers-reduced-motion:reduce){#ia-intro *{animation:none!important}}';
    document.head.appendChild(st);
  }
  function draw() {
    var s = S[i], last = i === S.length - 1;
    root.className = (paused || recK >= 0) ? 'pz' : '';
    root.innerHTML =
      '<div class="iac" role="dialog" aria-modal="true" aria-label="Como funciona o ' + esc(C.nome) + '">' +
      '<div class="iah"><b>' + esc(C.nome) + ' · ' + (i + 1) + ' de ' + S.length + '</b><span style="display:flex;gap:6px">' + ((hasTTS || temVoz()) ? '<button type="button" class="iask" data-ia="snd" aria-pressed="' + snd + '">' + (snd ? '🔊 Som ligado' : '🔈 Ouvir') + '</button>' : '') + '<button type="button" class="iask" data-ia="skip" aria-label="Pular a apresentação">Pular</button></span></div>' +
      (reduce || snd ? '' : '<div class="iab" aria-hidden="true"><i></i></div>') +
      '<div class="iast" aria-live="polite"><span class="iaic" aria-hidden="true">' + s.ic + '</span><h2>' + esc(s.t) + '</h2><p>' + esc(s.x) + '</p></div>' +
      '<div class="iad" role="group" aria-label="Escolher parte">' + S.map(function (_, k) { return '<button type="button" data-ia-go="' + k + '" aria-label="Parte ' + (k + 1) + '"' + (k === i ? ' aria-current="true"' : '') + '></button>'; }).join('') + '</div>' +
      '<div class="iar"><button type="button" data-ia="prev"' + (i === 0 ? ' disabled' : '') + '>Anterior</button>' +
      '<button type="button" data-ia="pause">' + (paused ? 'Continuar' : 'Pausar') + '</button>' +
      '<button type="button" class="pr" data-ia="' + (last ? 'skip' : 'next') + '">' + (last ? 'Começar' : 'Próximo') + '</button></div>' +
      '<details><summary>Ler tudo em texto</summary><div class="iat">' + S.map(function (z) { return '<p><b>' + esc(z.t) + '.</b> ' + esc(z.x) + '</p>'; }).join('') + '</div></details>' +
      (souDono() ? '<div style="display:grid;gap:6px;border:1.5px dashed rgba(127,127,127,.6);border-radius:14px;padding:10px"><b style="font-size:14px">🎙️ Sua voz nesta parte (só você vê)</b><span style="font-size:13px;opacity:.8">Leia em voz alta: “' + esc(s.fala || s.x) + '”</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><button type="button" class="iask" data-ia="rec" style="' + (recK === i ? 'background:#C0392B;color:#fff;border-color:#C0392B' : '') + '">' + (recK === i ? '⏹️ Parar e salvar' : (VOZ[i] ? '🎙️ Gravar de novo' : '🎙️ Gravar')) + '</button>' + (VOZ[i] ? '<button type="button" class="iask" data-ia="ouvir">▶️ Ouvir a minha</button>' : '<span style="font-size:12px;align-self:center;opacity:.7">Ainda sem gravação (usa a voz do celular)</span>') + '</div>' + (VOZ[i] ? '<button type="button" class="iask" data-ia="apaga" style="justify-self:start">🗑️ Apagar esta gravação</button>' : '') + '<span class="iafl" style="font-size:13px;font-weight:700" aria-live="polite"></span></div>' : '') +
      '<label style="display:flex;gap:8px;align-items:center;font-size:14px;cursor:pointer;min-height:40px"><input type="checkbox" data-ia="nunca"' + (nunca ? ' checked' : '') + ' style="width:22px;height:22px"> Não mostrar mais esta apresentação</label></div>';
    var bar = root.querySelector('.iab i');
    if (bar) bar.addEventListener('animationend', function () { if (!paused && recK < 0) { if (i < S.length - 1) { i++; draw(); } } });
    var f = root.querySelector('.pr'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    var nx = function () { if (root && snd && !paused && i < S.length - 1) { i++; draw(); } };
    if (snd && !paused && recK < 0) { if (!tocaVoz(i, nx)) say(s.fala || s.x, nx); else hush(); } else { hush(); if (recK < 0) stopAud(); }
  }
  function close() { mark(); hush(); stopAud(); try { if (rec) rec.stop(); } catch (e) {} if (root) { root.remove(); root = null; } document.body.style.overflow = ''; document.removeEventListener('keydown', key); }
  function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && i < S.length - 1) { i++; draw(); } else if (e.key === 'ArrowLeft' && i > 0) { i--; draw(); } }
  function open() {
    if (root) return; addCss(); i = 0; paused = reduce;
    root = document.createElement('div'); root.id = 'ia-intro'; document.body.appendChild(root); document.body.style.overflow = 'hidden';
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return;
      var a = b.getAttribute('data-ia'), g = b.getAttribute('data-ia-go');
      if (g != null) { i = +g; draw(); return; }
      if (a === 'skip') close(); else if (a === 'next') { if (i < S.length - 1) { i++; draw(); } } else if (a === 'prev') { if (i > 0) { i--; draw(); } } else if (a === 'pause') { paused = !paused; draw(); } else if (a === 'snd') { snd = !snd; draw(); } else if (a === 'rec') { grava(i); } else if (a === 'ouvir') { hush(); tocaVoz(i); } else if (a === 'apaga') { if (confirm('Apagar a gravação desta parte?')) { delete VOZ[i]; stopAud(); draw(); salvaVoz().then(function () { flash('Apagada.'); }).catch(function () { flash('Não salvou.'); }); } }
    });
    root.addEventListener('change', function (e) { if (e.target && e.target.getAttribute('data-ia') === 'nunca') nunca = !!e.target.checked; });
    document.addEventListener('keydown', key);
    carregaVoz();
    if (C.video) { root.innerHTML = '<div class="iac" role="dialog" aria-modal="true" aria-label="Vídeo: como funciona o ' + esc(C.nome) + '"><div class="iah"><b>' + esc(C.nome) + '</b><button type="button" class="iask" data-ia="skip">Pular</button></div><video src="' + esc(C.video) + '" controls autoplay playsinline style="width:100%;border-radius:16px;background:#000"></video><details><summary>Ler tudo em texto</summary><div class="iat">' + S.map(function (z) { return '<p><b>' + esc(z.t) + '.</b> ' + esc(z.x) + '</p>'; }).join('') + '</div></details></div>'; return; }
    draw();
  }
  window.IA_INTRO_OPEN = open;
  function link() {
    if (document.getElementById('ia-introlink')) return true;
    var f = document.getElementById('ia-admlink');
    if (!f) { if (!link.n) link.n = 0; if (++link.n < 12) return false; f = document.createElement('div'); f.id = 'ia-admlink'; f.style.cssText = 'text-align:center;padding:18px 12px 90px;font:13px system-ui,sans-serif'; document.body.appendChild(f); }
    var a = document.createElement('a'); a.id = 'ia-introlink'; a.href = '#'; a.textContent = 'Como o ' + C.nome + ' funciona'; a.style.cssText = 'color:inherit;font-weight:700;display:inline-block;padding:10px 6px';
    a.onclick = function (e) { e.preventDefault(); open(); };
    f.insertBefore(document.createElement('br'), f.firstChild); f.insertBefore(a, f.firstChild); return true;
  }
  var tries = setInterval(function () { if (link()) clearInterval(tries); }, 500);
  addEventListener('load', function () { setTimeout(function () { if (!seen()) open(); }, 700); });
})();
