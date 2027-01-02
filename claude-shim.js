// Faz os apps funcionarem fora do Claude: usa o servidor de IA no lugar de claude.use('sample').
(function () {
  if (window.claude || !window.IA_URL) return;
  var URL_IA = window.IA_URL;
  function paraB64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { var s = String(r.result); ok({ tipo: blob.type || 'image/jpeg', dados: s.slice(s.indexOf(',') + 1) }); };
      r.onerror = no; r.readAsDataURL(blob);
    });
  }
  function erro(code, msg) { var e = new Error(msg || code); e.code = code; return e; }
  async function chamar(input, opts, json) {
    opts = opts || {};
    if (!logado()) { if (!gastaVisita()) { entrar('Você usou as 3 consultas da IA de hoje como visitante. Entre para usar mais.'); throw erro('guest_limit', 'Limite de visitante atingido. Entre para continuar.'); } }
    var texto = typeof input === 'string' ? input : (input || []).map(function (m) { return (m.role === 'user' ? 'Usuário: ' : 'Assistente: ') + m.content; }).join('\n');
    if (json) texto += '\n\nResponda somente com JSON válido, sem markdown e sem texto fora do JSON.';
    var imagens = [];
    try { imagens = await Promise.all((opts.images || []).slice(0, 3).map(paraB64)); } catch (_) { throw erro('images_unavailable'); }
    var res;
    try {
      res = await fetch(URL_IA, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: texto, imagens: imagens, max: opts.max || (json ? 1500 : 500), busca: opts.busca === true, app: appNome() }) });
    } catch (_) { throw erro('network_error', 'Sem conexão com o servidor de IA.'); }
    if (res.status === 429) { var jl = {}; try { jl = await res.json(); } catch (_) {} throw erro(jl.erro === 'limite_busca' ? 'search_limit' : 'rate_limited', jl.erro === 'limite_busca' ? 'Você já usou as análises completas de hoje.' : 'Limite de usos da IA atingido por hoje.'); }
    if (!res.ok) { var j = {}; try { j = await res.json(); } catch (_) {} throw erro('ia_' + (j.erro || res.status) + (j.status ? '_' + j.status : ''), 'A IA não respondeu agora.'); }
    var jr = await res.json(); if (opts.busca === true) chamar.links = jr.links || [];
    return jr.texto || '';
  }
  function extrair(t) {
    t = String(t).replace(/```(?:json)?/gi, '').trim();
    var a = t.search(/[\[{]/), z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
    if (a < 0 || z < a) throw erro('invalid_json');
    try { return JSON.parse(t.slice(a, z + 1)); } catch (_) {}
    var r = consertar(t.slice(a));
    if (r !== undefined) return r;
    throw erro('invalid_json');
  }
  /* resposta cortada no meio (lista longa): aproveita os itens que vieram inteiros */
  function consertar(t) {
    for (var i = t.length; i > 0; i--) {
      var c = t.charAt(i - 1);
      if (c !== '}' && c !== ']') continue;
      var cur = t.slice(0, i), pilha = [], dentro = false, esc = false;
      for (var k = 0; k < cur.length; k++) {
        var x = cur.charAt(k);
        if (dentro) { if (esc) esc = false; else if (x === '\\') esc = true; else if (x === '"') dentro = false; continue; }
        if (x === '"') dentro = true; else if (x === '{') pilha.push('}'); else if (x === '[') pilha.push(']');
        else if (x === '}' || x === ']') pilha.pop();
      }
      if (dentro) continue;
      try { return JSON.parse(cur + pilha.reverse().join('')); } catch (_) {}
    }
    return undefined;
  }
  var sample = async function (input, opts) { chamar.links = []; var tx = await chamar(input, opts, false); return { text: tx, truncated: false, links: (opts && opts.busca === true) ? (chamar.links || []) : [] }; };
  sample.json = async function (input, opts) { return extrair(await chamar(input, opts, true)); };
  sample.limits = async function () { return { images: { maxCount: 3 } }; };

  /* ---- modo administrador deste aparelho (não é segurança de servidor) ---- */
  var K = 'ia_admin', KP = 'ia_pin', KI = 'ia_uid';
  function ls(op, k, v) { try { return op === 'g' ? localStorage.getItem(k) : op === 's' ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) { return null; } }
  function isAdm() { return ls('g', K) === '1'; }
  /* administrador pela conta: e-mail confirmado que está na lista central (coleção admin_emails) ou é administrador principal */
  var SUPERS = ['leomargoncalvesdasilva@gmail.com', 'leomargoncalves@mpf.mp.br', 'leomargoncalves25@gmail.com', 'leomargoncalves25@yahoo.com'], ADMM = null;
  async function admMail() {
    try {
      await fbIni(); if (!window.firebase || !firebase.auth) return false;
      var cu = firebase.auth().currentUser; if (!cu || cu.isAnonymous || !cu.emailVerified || !cu.email) return false;
      var e = String(cu.email).toLowerCase(); if (ADMM && ADMM.u === cu.uid) return ADMM.v;
      var v = SUPERS.indexOf(e) >= 0;
      if (!v) { try { var d = await firebase.firestore().collection('admin_emails').doc(e).get(); v = !!d.exists; } catch (_) { v = false; } }
      ADMM = { u: cu.uid, v: v }; return v;
    } catch (_) { return false; }
  }
  function uid() { var u = ls('g', KI); if (!u) { u = 'l' + Math.random().toString(36).slice(2, 10); ls('s', KI, u); } return u; }
  /* ---- conta deste aparelho (versão de teste; o login de verdade vem no lançamento) ---- */
  /* conta só vale se for de verdade (Google ou e-mail e senha); a antiga conta "só neste aparelho" não entra mais */
  /* apps com banco próprio (outro projeto do Firebase): a conta de cada banco é separada, então o login também vale só para ele */
  var PROJ = (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.projectId) || '', PSEP = !!PROJ && PROJ !== (window.FIREBASE_PRINCIPAL || 'mus-apps'), KPJ = 'ia_g_' + PROJ;
  function logado() { if (window.IA_LOGIN_PROPRIO) return true; return ls('g', 'ia_conta') === '1' && ls('g', 'ia_google') === '1' && (!PSEP || ls('g', KPJ) === '1'); }
  function hoje() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function gastaVisita() { var v = (ls('g', 'ia_gq') || '').split('|'), n = v[0] === hoje() ? +v[1] || 0 : 0; if (n >= 3) return false; ls('s', 'ia_gq', hoje() + '|' + (n + 1)); return true; }
  function entrar(msg) {
    if (document.getElementById('ia-entrar')) return;
    var d = document.createElement('div'); d.id = 'ia-entrar';
    d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;font:16px system-ui,sans-serif';
    d.innerHTML = '<form style="background:#fff;color:#111;border-radius:16px;padding:18px;max-width:360px;width:100%;display:grid;gap:10px;max-height:90vh;overflow:auto"><b style="font-size:18px">Entrar</b><span class="m" style="font-size:14px;color:#444"></span><label style="display:flex;gap:8px;align-items:flex-start;font-size:14px;font-weight:600"><input id="ia-18" type="checkbox" style="width:22px;height:22px;flex:none;margin-top:1px"><span>Tenho 18 anos ou mais (necessário para criar conta)</span></label><button type="button" id="ia-g" style="min-height:52px;border:1.5px solid #bbb;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Entrar com Google</button><span style="font-size:13px;color:#2e6b4f">Recomendado: seus dados ficam guardados na sua conta Google e voltam mesmo se o celular apagar tudo ou se você trocar de aparelho.</span><span style="font-size:13px;color:#777;text-align:center">— ou, com e-mail e senha —</span><label style="display:grid;gap:4px;font-weight:600;font-size:14px">E-mail<input id="ia-se" type="email" maxlength="80" autocomplete="email" style="font:inherit;border:1.5px solid #bbb;border-radius:10px;padding:10px"></label><label style="display:grid;gap:4px;font-weight:600;font-size:14px">Senha (mínimo 6 caracteres)<input id="ia-ss" type="password" maxlength="60" autocomplete="current-password" style="font:inherit;border:1.5px solid #bbb;border-radius:10px;padding:10px"></label><div style="display:flex;gap:8px"><button type="button" id="ia-sen" style="flex:1;min-height:46px;border:0;border-radius:12px;background:#2e6b4f;color:#fff;font:inherit;font-weight:700">Entrar</button><button type="button" id="ia-scr" style="flex:1;min-height:46px;border:1.5px solid #2e6b4f;border-radius:12px;background:#fff;color:#2e6b4f;font:inherit;font-weight:700">Criar conta</button></div><button type="button" id="ia-sx" style="min-height:40px;border:0;background:none;color:#2e6b4f;font:inherit;font-weight:700;text-decoration:underline">Esqueci a senha</button><span style="font-size:13px;color:#777;text-align:center">— ou, só neste aparelho —</span><label style="display:grid;gap:4px;font-weight:600;font-size:14px">Apelido (aparece para os outros)<input id="ia-ap" maxlength="20" autocomplete="nickname" style="font:inherit;border:1.5px solid #bbb;border-radius:10px;padding:10px"></label><label style="display:grid;gap:4px;font-weight:600;font-size:14px">E-mail (para a equipe responder você)<input id="ia-em" type="email" maxlength="80" autocomplete="email" style="font:inherit;border:1.5px solid #bbb;border-radius:10px;padding:10px"></label><span style="font-size:13px;color:#555">Assim, a conta fica só neste aparelho: se o celular apagar os dados, ela some.</span><span class="e" style="color:#b3261e;font-size:13px;min-height:1px"></span><button style="min-height:46px;border:0;border-radius:12px;background:#222;color:#fff;font:inherit;font-weight:700">Entrar</button><button type="button" data-fechar="1" style="min-height:46px;border:1.5px solid #bbb;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:700">Fechar</button></form>';
    d.querySelector('.m').textContent = msg || 'Entre para salvar seus dados e participar.';
    document.body.appendChild(d);
    var f = d.querySelector('form'), ap = f.querySelector('#ia-ap'), em = f.querySelector('#ia-em'), e = f.querySelector('.e');
    f.querySelector('#ia-18').checked = ls('g', 'ia_18') === '1'; ap.value = ls('g', 'ia_nome') || ''; em.value = ls('g', 'ia_email') || '';
    /* todos os apps: só conta de verdade (Google ou e-mail e senha); some a conta "só neste aparelho" */
    if (window.IA_SO_EMAIL !== 0) { [ap.closest('label'), em.closest('label'), f.querySelector('button:not([type])')].forEach(function (x) { if (x) x.style.display = 'none'; }); Array.prototype.forEach.call(f.querySelectorAll('span'), function (x) { if (/neste aparelho/.test(x.textContent)) x.style.display = 'none'; }); f.querySelector('#ia-se').focus(); } else ap.focus();
    f.querySelector('[data-fechar]').onclick = function () { d.remove(); };
    f.querySelector('#ia-g').onclick = function () { if (!f.querySelector('#ia-18').checked) { e.textContent = 'Marque que você tem 18 anos ou mais para continuar.'; return; } ls('s', 'ia_18', '1'); var b = this; var apv = String(ap.value || '').replace(/[<>]/g, '').trim(); if (apv) ls('s', 'ia_nome', apv.slice(0, 20)); b.disabled = true; b.lastChild.textContent = 'Abrindo o Google…'; e.textContent = ''; if (b.__tentou) google.redir = true; b.__tentou = 1; clearTimeout(b.__t); b.__t = setTimeout(function () { if (!document.body.contains(b) || !b.disabled) return; b.disabled = false; b.lastChild.textContent = 'Tentar de novo com Google'; e.style.color = '#b3261e'; e.textContent = 'O Google não abriu ou não voltou para o app. Toque de novo para entrar pela página do Google. Se ainda não der, entre com e-mail e senha logo abaixo.'; }, 20000); google().catch(function (er) { clearTimeout(b.__t); b.disabled = false; b.lastChild.textContent = 'Entrar com Google'; var c = String(er && er.code || ''); e.textContent = /unauthorized-domain/.test(c) ? 'O endereço do app ainda não foi autorizado no Firebase (Authentication › Configurações › Domínios autorizados).' : /operation-not-allowed/.test(c) ? 'O login com Google ainda não foi ligado no Firebase (Authentication › Sign-in method › Google).' : /popup-closed|cancelled/.test(c) ? 'Login cancelado.' : 'Não consegui entrar com o Google agora (' + (c || 'erro') + ').'; }); };
    var se = f.querySelector('#ia-se'), ss = f.querySelector('#ia-ss'), msgSenha = function (er) { var c = String(er && er.code || ''); return /operation-not-allowed/.test(c) ? 'O login por e-mail e senha ainda não foi ligado no Firebase (Authentication › Sign-in method › E-mail/senha).' : /invalid-email/.test(c) ? 'Esse e-mail não parece certo.' : /email-already-in-use/.test(c) ? 'Esse e-mail já tem conta. Toque em Entrar ou em Esqueci a senha.' : /weak-password/.test(c) ? 'Senha fraca: use ao menos 8 caracteres, com letras e números.' : /user-not-found|wrong-password|invalid-credential|invalid-login/.test(c) ? 'E-mail ou senha incorretos. Se esqueceu, toque em Esqueci a senha.' : /too-many-requests/.test(c) ? 'Muitas tentativas. Espere alguns minutos e tente de novo.' : /network/.test(c) ? 'Sem internet agora. Tente de novo.' : 'Não consegui entrar agora (' + (c || 'erro') + ').'; },
      porSenha = function (criar) {
        var m = se.value.trim(), p = ss.value; e.textContent = '';
        if (criar && !f.querySelector('#ia-18').checked) { e.textContent = 'Marque que você tem 18 anos ou mais para criar a conta.'; return; }
        if (criar) ls('s', 'ia_18', '1');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { e.textContent = 'Digite um e-mail válido.'; return; }
        if (p.length < 6) { e.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
        var bs = f.querySelectorAll('#ia-sen,#ia-scr'); bs.forEach(function (x) { x.disabled = true; });
        fbIni().then(function () {
          if (!window.firebase || !firebase.auth) throw { code: 'sem-firebase' };
          var au = firebase.auth(), cu = au.currentUser;
          if (criar) {
            var cred = firebase.auth.EmailAuthProvider.credential(m, p);
            return (cu && cu.isAnonymous ? cu.linkWithCredential(cred) : au.createUserWithEmailAndPassword(m, p)).then(function (r) { return r.user || au.currentUser; });
          }
          return au.signInWithEmailAndPassword(m, p).then(function (r) { return r.user; });
        }).then(function (u) { if (u && !u.isAnonymous) { if (!ls('g', 'ia_nome')) ls('s', 'ia_nome', m.split('@')[0].slice(0, 20)); gOk(u); location.reload(); } })
          .catch(function (er) { bs.forEach(function (x) { x.disabled = false; }); e.textContent = msgSenha(er); });
      };
    f.querySelector('#ia-sen').onclick = function () { porSenha(false); };
    f.querySelector('#ia-scr').onclick = function () { porSenha(true); };
    ss.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); porSenha(false); } };
    f.querySelector('#ia-sx').onclick = function () {
      var m = se.value.trim(); e.textContent = '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { e.textContent = 'Digite seu e-mail no campo acima e toque de novo.'; return; }
      fbIni().then(function () { if (!window.firebase || !firebase.auth) throw { code: 'sem-firebase' }; return firebase.auth().sendPasswordResetEmail(m); })
        .then(function () { e.style.color = '#2e6b4f'; e.textContent = 'Se esse e-mail tiver conta, enviamos o link para criar uma nova senha. Olhe também o spam.'; })
        .catch(function (er) { e.style.color = '#b3261e'; e.textContent = msgSenha(er); });
    };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      if (window.IA_SO_EMAIL !== 0) { porSenha(false); return; }
      var a = ap.value.trim(), m = em.value.trim();
      if (a.length < 2 || /https?:|www\.|\d{8}/i.test(a)) { e.textContent = 'Escolha um apelido de 2 a 20 letras, sem telefone nem link.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { e.textContent = 'Digite um e-mail válido.'; return; }
      ls('s', 'ia_nome', a); ls('s', 'ia_email', m); ls('s', 'ia_conta', '1'); uid(); location.reload();
    };
  }
  function sair() { ls('r', 'ia_gch'); ls('s', 'ia_nochain_' + PROJ, '1'); if (PSEP) { ls('r', KPJ); try { if (window.firebase && firebase.auth) return firebase.auth().signOut().then(function () { location.reload(); }, function () { location.reload(); }); } catch (_) {} return location.reload(); } ls('s', 'ia_conta', '0'); ls('r', 'ia_foto'); if (ls('g', 'ia_google') === '1') { ls('r', 'ia_google'); try { if (window.firebase && firebase.auth) return firebase.auth().signOut().then(function () { location.reload(); }, function () { location.reload(); }); } catch (_) {} } location.reload(); }
  function gOk(u) { if (!u) return; ls('r', 'ia_nochain_' + PROJ); var nm = String(u.displayName || '').trim().split(/\s+/)[0] || String(u.email || '').split('@')[0].replace(/[^A-Za-zÀ-ÿ]/g, '') || ''; if (!ls('g', 'ia_nome') && nm) ls('s', 'ia_nome', nm.slice(0, 20)); if (u.email) ls('s', 'ia_email', u.email); ls('s', 'ia_conta', '1'); ls('s', 'ia_google', '1'); if (PSEP) ls('s', KPJ, '1'); }
  function google() {
    return fbIni().then(function () {
      if (!window.firebase || !firebase.auth) throw { code: 'sem-firebase' };
      var au = firebase.auth(), pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
      var cu = au.currentUser, troca = function (er) { if (er && er.code === 'auth/credential-already-in-use' && er.credential) return au.signInWithCredential(er.credential); throw er; };
      if (google.redir) { ls('s', 'ia_gredir', '1'); return cu && cu.isAnonymous ? cu.linkWithRedirect(pv) : au.signInWithRedirect(pv); }
      var p = cu && cu.isAnonymous ? cu.linkWithPopup(pv).catch(troca) : au.signInWithPopup(pv);
      return p.catch(function (er) { var c = String(er && er.code || ''); if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(c)) { ls('s', 'ia_gredir', '1'); return cu && cu.isAnonymous ? cu.linkWithRedirect(pv) : au.signInWithRedirect(pv); } throw er; })
        .then(function (r) { var u = (r && r.user) || au.currentUser; if (u && !u.isAnonymous) { guardaCh(r, u); gOk(u); location.reload(); } });
    });
  }
  window.IA_GOOGLE = google;
  /* ---- login em cadeia: entrou com o Google num serviço, entra sozinho nos outros (cada serviço continua com o seu banco) ---- */
  function guardaCh(r, u) { try { var c = r && r.credential; ls('r', 'ia_nochain_' + PROJ); if (!c || !u || !u.email || !(c.accessToken || c.idToken)) return; ls('s', 'ia_gch', JSON.stringify({ a: c.accessToken || '', i: c.idToken || '', e: String(u.email).toLowerCase(), t: Date.now() })); } catch (_) {} }
  function chLe() { try { var o = JSON.parse(ls('g', 'ia_gch') || 'null'); if (o && Date.now() - o.t < 55 * 60000 && (o.a || o.i)) return o; } catch (_) {} return null; }
  function chCreds(o) { var G = firebase.auth.GoogleAuthProvider, L = []; if (o.a) L.push(G.credential(null, o.a)); if (o.i) L.push(G.credential(o.i, o.a || null)); return L; }
  window.IA_GCH_SALVA = guardaCh; window.IA_GCH = chLe; window.IA_GCH_CREDS = function () { var o = chLe(); return o && window.firebase && firebase.auth ? chCreds(o) : []; };
  function faixa() {
    if (document.getElementById('ia-fxch') || Date.now() - (+ls('g', 'ia_fx_' + PROJ) || 0) < 3 * 864e5) return;
    var d = document.createElement('div'); d.id = 'ia-fxch'; d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 86px);z-index:2147482500;max-width:520px;margin:0 auto;background:#0f172a;color:#fff;border-radius:16px;padding:12px 14px;display:grid;gap:8px;font:15px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)';
    d.innerHTML = '<span>🔑 Você já entrou na sua conta nos outros serviços' + (ls('g', 'ia_email') ? ' (' + esc3(ls('g', 'ia_email')) + ')' : '') + '. Toque para entrar aqui também, com a mesma conta.</span><div style="display:flex;gap:8px"><button type="button" data-a="1" style="flex:1;min-height:44px;border:0;border-radius:12px;background:#fff;color:#0f172a;font:inherit;font-weight:800">Entrar aqui também</button><button type="button" data-a="0" style="min-height:44px;border:1px solid rgba(255,255,255,.4);border-radius:12px;background:none;color:#fff;font:inherit;font-weight:700;padding:0 14px">Agora não</button></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.a === '0') ls('s', 'ia_fx_' + PROJ, String(Date.now())); d.remove(); if (b.dataset.a === '1') entrar('Entre com a mesma conta que você usa nos outros serviços (Google ou e-mail e senha).'); });
    document.body.appendChild(d);
  }
  async function cadeia() {
    if (window.IA_LOGIN_PROPRIO) return; /* o Contratante&Trabalhador faz do jeito dele */
    try {
      await fbIni(); if (!window.firebase || !firebase.auth || ls('g', 'ia_nochain_' + PROJ) === '1') return;
      var au = firebase.auth(), cu = au.currentUser; if (cu && !cu.isAnonymous) return;
      var o = chLe();
      if (o) {
        var L = chCreds(o);
        for (var i = 0; i < L.length; i++) {
          try {
            var r; cu = au.currentUser;
            if (cu && cu.isAnonymous) { try { r = await cu.linkWithCredential(L[i]); } catch (er) { if (er && er.code === 'auth/credential-already-in-use') r = await au.signInWithCredential(er.credential || L[i]); else throw er; } }
            else r = await au.signInWithCredential(L[i]);
            var u = (r && r.user) || au.currentUser; if (u && !u.isAnonymous) { gOk(u); location.reload(); return; }
          } catch (_) {}
        }
      }
      if (ls('g', 'ia_google') === '1') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', faixa); else setTimeout(faixa, 1200); }
    } catch (_) {}
  }
  function chip() {
    if (window.IA_LOGIN_PROPRIO || window.IA_SEM_CHIP || document.getElementById('ia-chip')) return;
    var b = document.createElement('button'); b.id = 'ia-chip'; b.type = 'button';
    b.style.cssText = 'position:fixed;z-index:39;right:max(10px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 60px);min-height:36px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(127,127,127,.55);background:rgba(255,255,255,.94);color:#111;font:700 13px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.15);cursor:pointer';
    var lg = logado(); b.textContent = lg ? '👤 ' + (ls('g', 'ia_nome') || 'Conta') + ' · Sair' : '👤 Entrar';
    b.setAttribute('aria-label', lg ? 'Sair da conta e voltar a visitante' : 'Entrar na conta');
    b.onclick = function () { logado() ? sair() : entrar(); };
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chip); else chip();
  /* ---- código deste aparelho no Firebase, para cadastrar na coleção "admins" (só aparece no modo administrador) ---- */
  function chipUid() {
    var ft = document.getElementById('ia-admlink'); if (!isAdm() || !ft || document.getElementById('ia-uidchip')) return;
    fbUid().then(function (u) {
      if (!u || document.getElementById('ia-uidchip')) return;
      var b = document.createElement('button'); b.id = 'ia-uidchip'; b.type = 'button';
      b.style.cssText = 'display:inline-block;margin-top:14px;min-height:38px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(127,127,127,.55);background:rgba(255,248,230,.96);color:#111;font:700 12.5px system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.15);cursor:pointer';
      b.textContent = '🔑 Código do admin';
      b.onclick = function () {
        var d = document.createElement('div');
        d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;font:16px system-ui,sans-serif';
        d.innerHTML = '<div style="background:#fff;color:#111;border-radius:16px;padding:18px;max-width:380px;width:100%;display:grid;gap:10px"><b style="font-size:18px">Código deste aparelho</b><span style="font-size:14px;color:#444">Cadastre este código no Firebase, na coleção <b>admins</b>, para este aparelho poder salvar como administrador em todos os apps.</span><input readonly style="font:600 15px ui-monospace,monospace;padding:10px;border:1.5px solid #bbb;border-radius:10px;width:100%"><div style="display:flex;gap:8px"><button type="button" style="flex:1;min-height:46px;border:0;border-radius:12px;background:#222;color:#fff;font:inherit;font-weight:700">Copiar código</button><button type="button" style="flex:1;min-height:46px;border:1.5px solid #bbb;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:700">Fechar</button></div></div>';
        var i = d.querySelector('input'), bs = d.querySelectorAll('button'); i.value = u;
        bs[0].onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { bs[0].textContent = 'Copiado ✓'; }).catch(function () { i.select(); bs[0].textContent = 'Selecione e copie'; }); };
        bs[1].onclick = function () { d.remove(); };
        var st = document.createElement('div'); st.style.cssText = 'font-size:14.5px;font-weight:700;padding:8px 10px;border-radius:10px;background:#f1f1f1'; st.textContent = 'Conferindo no Firebase…';
        i.parentNode.insertBefore(st, i.nextSibling);
        var kb = document.createElement('div'); kb.style.cssText = 'display:grid;gap:6px;border-top:1px solid #ddd;padding-top:10px';
        kb.innerHTML = '<span style="font-size:14px;color:#444">Trocou o código? Digite a <b>chave do administrador</b> e este aparelho se cadastra sozinho, sem precisar ir ao Firebase.</span><input type="password" autocomplete="off" placeholder="Chave do administrador" style="font:inherit;padding:10px;border:1.5px solid #bbb;border-radius:10px;width:100%"><button type="button" style="min-height:44px;border:0;border-radius:12px;background:#0f766e;color:#fff;font:inherit;font-weight:700">Cadastrar este aparelho</button>';
        st.parentNode.insertBefore(kb, st.nextSibling);
        kb.querySelector('button').onclick = function () { var kv = kb.querySelector('input').value.trim(); if (!kv) { kb.querySelector('input').focus(); return; } var bt = kb.querySelector('button'); bt.textContent = 'Cadastrando…';
          firebase.firestore().collection('admins').doc(u).set({ k: kv, at: new Date().toISOString() }).then(function () { bt.textContent = 'Cadastrado ✓'; st.style.background = '#e3f4e6'; st.textContent = '✔ Este aparelho agora é administrador em todos os apps.'; }).catch(function (er) { bt.textContent = 'Cadastrar este aparelho'; st.style.background = '#fde8e6'; st.textContent = /permission/.test(String(er && er.code || '')) ? '✖ Chave errada, ou a chave ainda não foi criada no Firebase (coleção admkey, documento main, campo k).' : '⚠ Sem internet agora. Tente de novo.'; }); };
        try {
          firebase.firestore().collection('apps/' + appNome() + '/fb').limit(1).get().then(function () {
            st.style.background = '#e3f4e6'; st.textContent = '✔ Este aparelho já está cadastrado como administrador.';
          }).catch(function (er) {
            var c = String(er && er.code || '');
            st.style.background = '#fde8e6';
            st.textContent = /permission/.test(c) ? '✖ Ainda não reconhecido. No Firebase, a coleção tem que ser "admins" (tudo minúsculo) e o ID do documento tem que ser este código colado com "Copiar código", sem digitar.' : '⚠ Não consegui conferir agora (' + c + '). Veja a internet e tente de novo.';
          });
        } catch (_) { st.textContent = '⚠ Não consegui conferir agora.'; }
        document.body.appendChild(d);
      };
      var w = document.createElement('div'); w.appendChild(b); ft.appendChild(w);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chipUid); else chipUid();
  setInterval(chipUid, 3000);
  function stl() {
    if (document.getElementById('ia-authcss')) return;
    var st = document.createElement('style'); st.id = 'ia-authcss';
    st.textContent = '[data-iaauth]{color:#C2410C!important;background:rgba(234,88,12,.12)!important;border-color:rgba(234,88,12,.55)!important}[data-iaauth] svg{color:#EA580C!important;fill:none!important;stroke:currentColor!important}[data-iaauth] span{color:#C2410C!important;font-weight:800}';
    document.head.appendChild(st);
  }
  stl();
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-iaauth]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (!logado()) return entrar(); if (confirm('Você está na sua conta. Quer sair dela neste aparelho?')) sair(); }, true);
  /* ---- foto de perfil: reduz para 192x192 (fica leve) e guarda na conta, só o dono vê ---- */
  function fotoOk(f) { return typeof f === 'string' && f.length < 90000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(f); }
  function reduzFoto(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type || '')) return no(new Error('tipo'));
      var r = new FileReader();
      r.onload = function () { var im = new Image(); im.onload = function () { var z = 192, c = document.createElement('canvas'); c.width = c.height = z; var s = Math.min(im.width, im.height); c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, z, z); var q = .82, d = c.toDataURL('image/jpeg', q); while (d.length > 85000 && q > .4) { q -= .12; d = c.toDataURL('image/jpeg', q); } ok(d); }; im.onerror = no; im.src = r.result; };
      r.onerror = no; r.readAsDataURL(file);
    });
  }
  window.IA_FOTO = { reduz: reduzFoto, ok: fotoOk };
  function perfilRef() { if (!window.firebase || !firebase.auth || !firebase.firestore) return null; var u = firebase.auth().currentUser; if (!u || u.isAnonymous) return null; return firebase.firestore().doc('apps/geral/data/users/' + u.uid + '/perfil'); }
  function avisaPerfil() { try { window.dispatchEvent(new Event('ia-perfil')); } catch (_) {} }
  /* foto mostrada para quem negocia com a pessoa (compra compartilhada, Leva Junto): só se ela deixar marcado */
  var pubOn = function () { return ls('g', 'ia_fotopub') !== '0'; }, PUBC = {}, PUBP = {};
  function pubRef(u) { return firebase.firestore().doc('apps/geral/pfpub/' + u); }
  function gravaPub() { try { var u = firebase.auth().currentUser; if (!u || u.isAnonymous) return; var f = ls('g', 'ia_foto'); if (pubOn() && fotoOk(f)) { PUBC[u.uid] = f; pubRef(u.uid).set({ f: f, at: Date.now() }).catch(function () {}); } else { PUBC[u.uid] = ''; pubRef(u.uid).delete().catch(function () {}); } } catch (_) {} }
  function gravaPerfil() { fbIni().then(function () { gravaPub(); var r = perfilRef(); if (r) return r.set({ f: ls('g', 'ia_foto') || '', nome: ls('g', 'ia_nome') || '', at: Date.now() }); }).catch(function () {}); }
  function fotoPub(uid) {
    if (!uid) return Promise.resolve(''); if (PUBC[uid] !== undefined) return Promise.resolve(PUBC[uid]); if (PUBP[uid]) return PUBP[uid];
    PUBP[uid] = fbIni().then(function () { if (!window.firebase || !firebase.firestore || !firebase.auth().currentUser) return null; return pubRef(uid).get(); }).then(function (d) { var f = d && d.exists ? (d.data() || {}).f : ''; PUBC[uid] = fotoOk(f) ? f : ''; if (PUBC[uid]) { clearTimeout(fotoPub.t); fotoPub.t = setTimeout(function () { try { window.dispatchEvent(new Event('ia-fotopub')); } catch (_) {} }, 120); } return PUBC[uid]; }).catch(function () { setTimeout(function () { delete PUBP[uid]; }, 60000); return ''; });
    return PUBP[uid];
  }
  /* bolinha com a foto de outra pessoa (pelo código da conta); sem foto, a primeira letra do nome */
  function avUid(uid, nome, z) { z = z || 32; var me = null; try { me = firebase.auth().currentUser; } catch (_) {} var f = me && me.uid === uid ? (fotoOk(ls('g', 'ia_foto')) && pubOn() ? ls('g', 'ia_foto') : '') : PUBC[uid]; if (f === undefined) { fotoPub(uid); f = ''; } var n = String(nome || '?').trim(); return f ? '<span role="img" aria-label="Foto de ' + esc3(n) + '" style="flex:none;display:inline-block;width:' + z + 'px;height:' + z + 'px;border-radius:50%;background:#ddd url(' + f + ') center/cover;vertical-align:middle"></span>' : '<span aria-hidden="true" style="flex:none;display:inline-grid;place-items:center;width:' + z + 'px;height:' + z + 'px;border-radius:50%;background:#2e6b4f;color:#fff;font:700 ' + Math.round(z * .45) + 'px system-ui,sans-serif;vertical-align:middle">' + esc3(n.charAt(0).toUpperCase()) + '</span>'; }
  function lePerfil() { if (!logado()) return; fbIni().then(function () { var r = perfilRef(); return r ? r.get() : null; }).then(function (d) { if (!d || !d.exists) return; var o = d.data() || {}, mud = false; if (fotoOk(o.f) && o.f !== ls('g', 'ia_foto')) { ls('s', 'ia_foto', o.f); mud = true; } if (o.f === '' && ls('g', 'ia_foto')) { ls('r', 'ia_foto'); mud = true; } if (o.nome && typeof o.nome === 'string' && o.nome !== ls('g', 'ia_nome')) { ls('s', 'ia_nome', o.nome.slice(0, 30)); mud = true; } if (mud) avisaPerfil(); if (fotoOk(ls('g', 'ia_foto')) && pubOn()) gravaPub(); }).catch(function () {}); }
  setTimeout(lePerfil, 1500);
  function esc3(x) { return String(x || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function bola(tam) { var f = ls('g', 'ia_foto'), n = (ls('g', 'ia_nome') || ls('g', 'ia_email') || '?').trim(); return fotoOk(f) ? '<span style="display:block;width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;background:#ddd url(' + f + ') center/cover"></span>' : '<span style="display:grid;place-items:center;width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;background:#2e6b4f;color:#fff;font:700 ' + Math.round(tam * .45) + 'px system-ui,sans-serif">' + esc3(n.charAt(0).toUpperCase()) + '</span>'; }
  /* tela de perfil igual para todos os apps; opts.botoes = [{t:'texto', a:'atributos extras'}] */
  function perfil(opts) {
    opts = opts || {}; if (!logado()) return entrar(); var old = document.getElementById('ia-perfil'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'ia-perfil';
    d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;font:16px system-ui,sans-serif';
    var B = 'min-height:48px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;';
    function monta() {
      var f = ls('g', 'ia_foto');
      d.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Minha conta" style="background:#fff;color:#111;border-radius:18px;padding:18px;max-width:380px;width:100%;max-height:90vh;overflow:auto;display:grid;gap:10px"><b style="font-size:18px">Minha conta</b><div style="display:grid;justify-items:center;gap:8px">' + bola(96) + '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><label style="' + B + 'display:inline-flex;align-items:center;padding:0 14px;border:1.5px solid #2e6b4f;color:#2e6b4f;background:#fff">📷 ' + (fotoOk(f) ? 'Trocar foto' : 'Colocar foto') + '<input type="file" accept="image/*" id="ia-pf-arq" style="position:absolute;left:-9999px"></label>' + (fotoOk(f) ? '<button type="button" id="ia-pf-tira" style="' + B + 'padding:0 14px;border:1.5px solid #bbb;background:#fff;color:#111">Tirar foto</button>' : '') + '</div><span id="ia-pf-msg" style="font-size:13px;color:#2e6b4f;min-height:1px"></span></div><label style="display:flex;gap:8px;align-items:flex-start;font-size:14px"><input type="checkbox" id="ia-pf-pub"' + (pubOn() ? ' checked' : '') + ' style="width:22px;height:22px;flex:none;margin-top:1px"><span>Mostrar minha foto para as pessoas com quem eu negociar (compra compartilhada, Leva Junto). Isso passa mais confiança.</span></label><label style="display:grid;gap:4px;font-weight:600;font-size:14px">Como quer ser chamado<input id="ia-pf-nome" maxlength="30" value="' + esc3(ls('g', 'ia_nome') || '') + '" style="font:inherit;border:1.5px solid #bbb;border-radius:10px;padding:10px"></label><button type="button" id="ia-pf-salva" style="' + B + 'border:0;background:#2e6b4f;color:#fff">Salvar nome</button>' + (ls('g', 'ia_email') ? '<span style="font-size:13px;color:#555;word-break:break-all">' + esc3(ls('g', 'ia_email')) + ' · só você vê</span>' : '') + '<span style="font-size:13px;color:#2e6b4f">✓ Seus dados ficam salvos na sua conta</span>' + (opts.botoes || []).map(function (b) { return '<button type="button" data-ia-pf-fecha="1" ' + (b.a || '') + ' style="' + B + 'border:1.5px solid #bbb;background:#fff;color:#111">' + esc3(b.t) + '</button>'; }).join('') + '<button type="button" id="ia-pf-sair" style="' + B + 'border:1.5px solid #b3261e;background:#fff;color:#b3261e">Sair da conta</button><button type="button" data-ia-pf-fecha="1" style="' + B + 'border:0;background:#222;color:#fff">Fechar</button></div>';
      var msg = d.querySelector('#ia-pf-msg');
      d.querySelector('#ia-pf-arq').onchange = function () { var fl = this.files && this.files[0]; if (!fl) return; msg.textContent = 'Preparando a foto…'; reduzFoto(fl).then(function (x) { ls('s', 'ia_foto', x); gravaPerfil(); avisaPerfil(); monta(); d.querySelector('#ia-pf-msg').textContent = 'Foto salva ✓'; }).catch(function () { msg.style.color = '#b3261e'; msg.textContent = 'Não consegui usar essa imagem. Tente outra foto.'; }); };
      d.querySelector('#ia-pf-pub').onchange = function () { ls('s', 'ia_fotopub', this.checked ? '1' : '0'); gravaPerfil(); avisaPerfil(); };
      var t = d.querySelector('#ia-pf-tira'); if (t) t.onclick = function () { ls('r', 'ia_foto'); gravaPerfil(); avisaPerfil(); monta(); };
      d.querySelector('#ia-pf-salva').onclick = function () { var v = d.querySelector('#ia-pf-nome').value.replace(/[<>]/g, '').trim(); if (v.length < 2) { msg.style.color = '#b3261e'; msg.textContent = 'Escreva pelo menos 2 letras.'; return; } ls('s', 'ia_nome', v.slice(0, 30)); gravaPerfil(); avisaPerfil(); monta(); d.querySelector('#ia-pf-msg').textContent = 'Nome salvo ✓'; };
      d.querySelector('#ia-pf-sair').onclick = function () { if (confirm('Sair da sua conta neste aparelho?')) sair(); };
      Array.prototype.forEach.call(d.querySelectorAll('[data-ia-pf-fecha]'), function (b) { b.addEventListener('click', function () { setTimeout(function () { d.remove(); }, 0); }); });
    }
    d.addEventListener('click', function (e) { if (e.target === d) d.remove(); });
    monta(); document.body.appendChild(d);
  }
  function setFoto(f) { if (fotoOk(f)) ls('s', 'ia_foto', f); else ls('r', 'ia_foto'); gravaPerfil(); avisaPerfil(); }
  window.IA_AUTH = { logado: logado, entrar: entrar, sair: sair, perfil: perfil, bola: bola, setFoto: setFoto, avUid: avUid, fotoPub: fotoPub, foto: function () { var f = ls('g', 'ia_foto'); return fotoOk(f) ? f : ''; }, nome: function () { return ls('g', 'ia_nome') || ''; }, email: function () { return ls('g', 'ia_email') || ''; } };
  var user = {
    isOwner: async function () { return isAdm() || await admMail(); },
    canEdit: async function () { return isAdm() || await admMail(); },
    can: async function () { return (isAdm() || await admMail()) ? true : null; },
    id: async function () { if (!logado()) return null; var f = await fbUid(); return f || uid(); },
    me: async function () { if (!logado()) return { id: null }; var f = await fbUid(); return { id: f || uid() }; },
    profiles: async function () { return {}; }
  };
  async function sha(t) {
    var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ia|' + t));
    return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
  }
  function modal(msg, pedeDois, ok) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:16px;font:16px system-ui,sans-serif';
    d.innerHTML = '<form style="background:#fff;color:#111;border-radius:16px;padding:18px;max-width:340px;width:100%;display:grid;gap:10px"><b>Modo administrador</b><span style="font-size:14px;color:#444"></span>' + (pedeDois ? '<input type="email" autocomplete="off" placeholder="Seu e-mail" maxlength="80" style="font-size:18px;padding:10px;border:1px solid #bbb;border-radius:10px">' : '') + '<input type="password" inputmode="numeric" autocomplete="off" placeholder="PIN (4 a 8 números)" maxlength="8" style="font-size:18px;padding:10px;border:1px solid #bbb;border-radius:10px">' + (pedeDois ? '<input type="password" inputmode="numeric" autocomplete="off" placeholder="Repita o PIN" maxlength="8" style="font-size:18px;padding:10px;border:1px solid #bbb;border-radius:10px">' : '') + '<span class="e" style="font-size:13px;color:#b00020"></span><div style="display:flex;gap:8px"><button type="submit" style="flex:1;padding:12px;border:0;border-radius:10px;background:#111;color:#fff;font-size:16px">Entrar</button><button type="button" style="flex:1;padding:12px;border:1px solid #bbb;border-radius:10px;background:#fff;font-size:16px">Cancelar</button></div></form>';
    d.querySelector('span').textContent = msg;
    document.body.appendChild(d);
    var f = d.querySelector('form'), ins = f.querySelectorAll('input'), e = f.querySelector('.e');
    var em = pedeDois ? ins[0] : null, p1 = pedeDois ? ins[1] : ins[0], p2 = pedeDois ? ins[2] : null;
    ins[0].focus();
    f.querySelector('button[type=button]').onclick = function () { d.remove(); history.replaceState(null, '', location.pathname + location.search); };
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { e.textContent = 'Digite um e-mail válido.'; return; }
      if (!/^\d{4,8}$/.test(p1.value)) { e.textContent = 'Use de 4 a 8 números.'; return; }
      if (p2 && p2.value !== p1.value) { e.textContent = 'Os dois PINs não são iguais.'; return; }
      var h = await sha(p1.value);
      if (em) ls('s', 'ia_email', em.value.trim().toLowerCase());
      if (await ok(h)) { d.remove(); location.hash = ''; location.reload(); } else e.textContent = 'PIN incorreto.';
    };
  }
  function abrirAdmin() {
    if (isAdm()) { if (confirm('Sair do modo administrador neste aparelho?')) { ls('r', K); location.reload(); } return; }
    var h0 = ls('g', KP);
    if (!h0) modal('Cadastro de administrador. Vale só neste aparelho e enxerga só os dados dele.', true, async function (h) { ls('s', KP, h); ls('s', K, '1'); return true; });
    else modal('Digite o PIN deste aparelho.', false, async function (h) { if (h === h0) { ls('s', K, '1'); return true; } return false; });
  }
  addEventListener('hashchange', function () { if (location.hash === '#admin') abrirAdmin(); });
  addEventListener('DOMContentLoaded', function () { if (location.hash === '#admin') setTimeout(abrirAdmin, 300); });
  function rodape() {
    if (document.getElementById('ia-admlink')) return;
    var a = document.createElement('div'); a.id = 'ia-admlink';
    a.style.cssText = 'text-align:center;padding:18px 12px 90px;font:13px system-ui,sans-serif';
    var _ad=false;try{if(/adm/.test(location.hash))localStorage.setItem('ia_admhint','1');_ad=isAdm()||localStorage.getItem('ia_admhint')==='1'}catch(_){_ad=isAdm()}
    a.innerHTML = '<a href="' + new URL('../termos.html', location.href).href + '" style="color:inherit;opacity:.75">Termos de uso e privacidade</a>' + (logado() ? '<br><br><a href="#sair" id="ia-sair" style="color:inherit;opacity:.6">Sair da conta (voltar a visitante)</a>' : '') + (_ad ? '<br><br><a href="#admin" style="color:inherit;opacity:.6">' + (isAdm() ? 'Administrador (ativo): sair' : 'Sou administrador') + '</a><br><br><a href="#memoria" data-lsmem="1" style="color:inherit;opacity:.6">Memória do app neste aparelho</a>' : '');
    var q = a.querySelector('#ia-sair'); if (q) q.onclick = function (ev) { ev.preventDefault(); sair(); };
    document.body.appendChild(a);
  }
  addEventListener('load', function () { setTimeout(rodape, 800); });
  var taps = [];
  addEventListener('pointerdown', function (e) {
    if (e.clientX > 64 || e.clientY < innerHeight - 64) return;
    var n = Date.now(); taps = taps.filter(function (t) { return n - t < 4000; }); taps.push(n);
    if (taps.length >= 7) { taps = []; abrirAdmin(); }
  }, true);

  /* ---- banco de dados na nuvem (Firebase), para compartilhar metas, comunidade, bate-papo e pontos entre aparelhos ---- */
  var FBV = '10.12.5', FBP = null, FBU = null;
  function appNome() { var s = location.pathname.split('/').filter(Boolean); if (s.length && s[s.length - 1].indexOf('.') >= 0) s.pop(); return (s.pop() || 'app').toLowerCase().replace(/[^a-z0-9-]/g, ''); }
  function js(src) { return new Promise(function (ok, no) { var e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); }); }
  function fbIni() {
    if (FBP) return FBP;
    var cfg = window.FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId) { window.IA_SEM_NUVEM = true; FBP = Promise.resolve(null); return FBP; }
    var b = 'https://www.gstatic.com/firebasejs/' + FBV + '/';
    FBP = js(b + 'firebase-app-compat.js').then(function () { return Promise.all([js(b + 'firebase-auth-compat.js'), js(b + 'firebase-firestore-compat.js')]); }).then(function () {
      if (!firebase.apps.length) firebase.initializeApp(cfg);
      var au = firebase.auth();
      if (ls('g', 'ia_gredir') === '1') { ls('r', 'ia_gredir'); au.getRedirectResult().then(function (r) { if (r && r.user && !r.user.isAnonymous) { guardaCh(r, r.user); gOk(r.user); location.reload(); } }).catch(function (er) { if (er && er.code === 'auth/credential-already-in-use' && er.credential) au.signInWithCredential(er.credential).then(function (r) { gOk(r.user); location.reload(); }); }); }
      return (au.setPersistence ? au.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function () {}) : Promise.resolve()).then(function () { return new Promise(function (ok) { var first = true, off = au.onAuthStateChanged(function (u) { if (u) { off(); ok(u); return; } if (first) { first = false; au.signInAnonymously().catch(function () { off(); ok(null); }); } }); }); });
    }).then(function (u) {
      if (!u) { window.IA_SEM_NUVEM = true; return null; }
      FBU = u.uid; window.IA_NUVEM_UID = u.uid; if (PSEP && u.isAnonymous && ls('g', KPJ) === '1') ls('r', KPJ); if (PSEP && !u.isAnonymous && ls('g', 'ia_google') === '1' && ls('g', KPJ) !== '1') ls('s', KPJ, '1');if (!u.isAnonymous && !ls('g', 'ia_nome')) { var nn = String(u.displayName || '').trim().split(/\s+/)[0] || String(u.email || '').split('@')[0].replace(/[^A-Za-zÀ-ÿ]/g, ''); if (nn) ls('s', 'ia_nome', nn.slice(0, 20)); }
      var fs = firebase.firestore(), pre = 'apps/' + appNome() + '/';
      return { collection: function (p) { return fs.collection(pre + p); }, doc: function (p) { return fs.doc(pre + p); } };
    }).catch(function () { window.IA_SEM_NUVEM = true; return null; });
    return FBP;
  }
  async function fbUid() { await fbIni(); return FBU; }
  async function fbDb() { if (!logado()) return null; return fbIni(); }
  if (window.FIREBASE_CONFIG) { fbIni(); setTimeout(cadeia, 600); } else window.IA_SEM_NUVEM = true;

  /* ---- vídeos (Cloudflare R2 pelo worker). Só aparece se o R2 estiver ligado. ---- */
  var VB = String(URL_IA).replace(/\/$/, ''), vidOk = null;
  function assetsOn() {
    if (vidOk) return vidOk;
    vidOk = fetch(VB + '/vid/ok').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { return !!(j && j.ok); }).catch(function () { vidOk = null; return false; });
    return vidOk;
  }
  var assets = {
    upload: async function (f) {
      var tp = String(f.type || 'video/mp4').toLowerCase(); if (tp === 'video/x-m4v') tp = 'video/mp4';
      var r = await fetch(VB + '/vid/up?app=' + encodeURIComponent(appNome()), { method: 'PUT', headers: { 'Content-Type': tp }, body: f });
      var j = null; try { j = await r.json(); } catch (_) {}
      if (!r.ok || !j || !j.id) { var e = new Error((j && j.erro) || ('http ' + r.status)); e.code = j && j.erro; throw e; }
      return { id: j.id, url: j.url };
    },
    delete: async function (id) {
      var p = String(id || '').split('~'); if (p.length !== 2) { var e0 = new Error('not_found'); e0.code = 'not_found'; throw e0; }
      var r = await fetch(VB + '/vid/' + p[0] + '?tk=' + encodeURIComponent(p[1]), { method: 'DELETE' });
      if (r.status === 404) { var e1 = new Error('not_found'); e1.code = 'not_found'; throw e1; }
      if (!r.ok) throw new Error('http ' + r.status);
      return true;
    }
  };
  /* ---- downloads: salva o arquivo no aparelho (Downloads) ---- */
  var MIME = { pdf: 'application/pdf', csv: 'text/csv;charset=utf-8', json: 'application/json', vcf: 'text/vcard', txt: 'text/plain;charset=utf-8', png: 'image/png', jpg: 'image/jpeg' };
  var downloads = {
    save: async function (o) {
      o = o || {}; var fn = String(o.filename || 'arquivo').replace(/[\\/:*?"<>|]+/g, '-'), ext = (fn.split('.').pop() || '').toLowerCase(), d = o.data;
      var blob = d instanceof Blob ? d : new Blob([d instanceof Uint8Array || d instanceof ArrayBuffer ? d : String(d == null ? '' : d)], { type: MIME[ext] || 'application/octet-stream' });
      var u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = fn; a.rel = 'noopener'; a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 60000);
      return true;
    }
  };
  window.claude = { use: async function (n) { if (n === 'downloads') return downloads; if (n === 'assets') return (await assetsOn()) ? assets : null; return n === 'sample' ? sample : n === 'user' ? user : n === 'db' ? fbDb() : n === 'dbany' ? fbIni() : null; } };
})();

/* Notificações com o ícone do próprio app */
(function(){try{var ic=new URL('icon2-192.png',location.href).href;function fx(o){o=o||{};if(!o.icon)o.icon=ic;if(!o.image&&o.icon==='icon2-192.png')o.icon=ic;return o}
  var N=window.Notification;if(N&&!N.__ic){var W=function(t,o){return new N(t,fx(o))};W.prototype=N.prototype;Object.defineProperty(W,'permission',{get:function(){return N.permission}});W.requestPermission=function(){return N.requestPermission.apply(N,arguments)};W.__ic=1;window.Notification=W}
  if(window.ServiceWorkerRegistration&&!ServiceWorkerRegistration.prototype.__ic){var sn=ServiceWorkerRegistration.prototype.showNotification;ServiceWorkerRegistration.prototype.showNotification=function(t,o){return sn.call(this,t,fx(o))};ServiceWorkerRegistration.prototype.__ic=1}}catch(e){}})();

/* Campos de texto: não perder o que está sendo digitado quando a tela se atualiza sozinha */
(function(){var lastAct=0;
  document.addEventListener('click',function(){lastAct=Date.now()},true);
  document.addEventListener('submit',function(){lastAct=Date.now()},true);
  document.addEventListener('keydown',function(e){if(e.key==='Enter'&&!(e.target&&e.target.tagName==='TEXTAREA'))lastAct=Date.now()},true);
  function sel(a){if(a.id)return '#'+CSS.escape(a.id);var at=[].slice.call(a.attributes).filter(function(x){return /^data-|^name$/.test(x.name)});if(!at.length)return null;return a.tagName.toLowerCase()+at.map(function(x){return '['+x.name+'="'+CSS.escape(x.value)+'"]'}).join('')}
  function txt(a){return a&&(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&/^(text|search|email|tel|url|number|password|)$/.test(a.type||'')))}
  function wrap(){var r=window.render;if(typeof r!=='function'||r.__keep)return;var w=function(){var a=document.activeElement,s=null,v,ss,se,y=window.scrollY;
      if(txt(a)&&Date.now()-lastAct>400){s=sel(a);v=a.value;try{ss=a.selectionStart;se=a.selectionEnd}catch(e){}}
      var out=r.apply(this,arguments);
      if(s){try{var n=document.querySelector(s);if(n&&n!==a&&txt(n)){var ch=n.value!==v;if(ch)n.value=v;n.focus({preventScroll:true});try{n.setSelectionRange(ss,se)}catch(e){}window.scrollTo(0,y);if(ch)n.dispatchEvent(new Event('input',{bubbles:true}))}}catch(e){}}
      return out};w.__keep=1;window.render=w}
  if(document.readyState==='complete')setTimeout(wrap,0);else window.addEventListener('load',function(){setTimeout(wrap,0)});
  setTimeout(wrap,4000);
})();

/* iPhone: campos com letra de 16px para o Safari não dar zoom e "estourar" a tela ao digitar */
(function(){try{if(!/iP(hone|ad|od)/.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return;var st=document.createElement('style');st.textContent='input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:16px!important}html,body{max-width:100%;overflow-x:hidden}';(document.head||document.documentElement).appendChild(st)}catch(e){}})();

/* Atualização automática: quando sai versão nova, o app recarrega sozinho (sem precisar fechar e abrir várias vezes) */
(function(){try{if(!('serviceWorker' in navigator))return;var sw=navigator.serviceWorker,had=!!sw.controller,done=false;
  sw.getRegistration().then(function(reg){if(!reg)return;var up=function(){try{reg.update()}catch(e){}};up();document.addEventListener('visibilitychange',function(){if(!document.hidden)up()});setInterval(up,10*60*1000)}).catch(function(){});
  sw.addEventListener('controllerchange',function(){if(!had){had=true;return}if(done)return;done=true;var go=function(){var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value){setTimeout(go,4000);return}location.reload()};go()});
}catch(e){}})();

/* Enquanto a pessoa digita, as atualizações que chegam em segundo plano esperam (o teclado do celular não perde o campo) */
(function(){var last=0,evt=false,pend=false,tm=null;
  var clk=false,ct=null;['click','change','submit'].forEach(function(t){document.addEventListener(t,function(){clk=true;clearTimeout(ct);ct=setTimeout(function(){clk=false},0)},true)});
  document.addEventListener('keydown',function(e){if(e.key==='Enter'){clk=true;clearTimeout(ct);ct=setTimeout(function(){clk=false},0)}},true);
  ['input','keyup','compositionend'].forEach(function(t){document.addEventListener(t,function(){evt=true;clearTimeout(tm);tm=setTimeout(function(){evt=false},0)},true)});
  function typing(){var a=document.activeElement;return !!(a&&(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range|file|color)$/.test(a.type||''))))}
  function flush(){if(pend&&!typing()){pend=false;try{window.render()}catch(e){}}}
  function wrap(){var r=window.render;if(typeof r!=='function'||r.__tg)return;var w=function(){if(typing()&&!evt&&!clk){pend=true;return}return r.apply(this,arguments)};w.__tg=1;w.__keep=r.__keep;window.render=w}
  document.addEventListener('focusout',function(){setTimeout(flush,250)},true);setInterval(flush,1500);
  if(document.readyState==='complete')setTimeout(wrap,0);else window.addEventListener('load',function(){setTimeout(wrap,0)});setTimeout(wrap,4500);
})();

/* Rascunho dos campos: se a tela for redesenhada, o que foi digitado volta para o campo (até salvar) */
(function(){var D={};function ok(t){return t&&t.id&&(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range|file|color|password|hidden)$/.test(t.type||'')))}
  document.addEventListener('input',function(e){var t=e.target;if(ok(t))D[t.id]=t.value},true);
  function clr(root){if(!root)return;[].forEach.call(root.querySelectorAll('input[id],textarea[id]'),function(x){delete D[x.id]})}
  document.addEventListener('submit',function(e){clr(e.target)},true);
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;var f=b.closest('form')||b.closest('.box')||b.closest('.card');if(f&&f.querySelector('input[id],textarea[id]'))setTimeout(function(){clr(f)},0);if(/enviar|mandar|salvar|publicar|responder|comentar/i.test(b.textContent||'')||/send|save|post|reply/i.test(b.getAttribute('data-act')||'')){var a=b.parentElement,i=0;while(a&&i<6&&!a.querySelector('input[id],textarea[id]')){a=a.parentElement;i++}if(a&&a!==document.body)clr(a)}},true);
  function wrap(){var r=window.render;if(typeof r!=='function'||r.__dr)return;var w=function(){var x=r.apply(this,arguments);try{for(var k in D){var el=document.getElementById(k);if(el&&el!==document.activeElement&&el.value===''&&D[k])el.value=D[k]}}catch(e){}return x};w.__dr=1;w.__tg=r.__tg;w.__keep=r.__keep;window.render=w}
  if(document.readyState==='complete')setTimeout(wrap,10);else window.addEventListener('load',function(){setTimeout(wrap,10)});setTimeout(wrap,5000);
})();

/* Memória do aparelho: avisa quando enche (aí os dados novos não ficam salvos) e mostra o que ocupa */
(function(){
  var NOMES=[[/^ms_|^_t$/,'Contratante&Trabalhador'],[/^prumo|^pr_|^dm_|^pt_/,'Prumo'],[/^ab_|^stx|^achei/,'Achei Barato'],[/^rs_/,'Respiro'],[/^ia_|^fb_|^firebase/,'Conta']];
  var ESS=/^(prumo_proto_v1|ms_users|ms_requests|ms_proposals|ms_msgs|rs_s|ab_lists|ia_conta|ia_nome|ia_email)$/;
  function app(k){for(var i=0;i<NOMES.length;i++)if(NOMES[i][0].test(k))return NOMES[i][1];return 'Outro'}
  function tam(){var L=[],t=0;try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i),v=localStorage.getItem(k)||'',n=k.length+v.length;t+=n;L.push({k:k,n:n,img:/data:(image|application\/pdf)/.test(v.slice(0,300))||v.indexOf('data:image')>=0})}}catch(e){}L.sort(function(a,b){return b.n-a.n});return {L:L,t:t}}
  function kb(n){return n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB'}
  function esc(x){return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function painel(){var o=document.getElementById('lsmem');if(o)o.remove();var r=tam(),lim=5*1048576,pc=Math.min(100,Math.round(r.t/lim*100));o=document.createElement('div');o.id='lsmem';
    o.style.cssText='position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;font:15px system-ui,sans-serif';
    o.innerHTML='<div style="background:#fff;color:#1b2420;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px;display:grid;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:18px">Memória dos apps neste aparelho</b><button data-lsx="1" style="min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid #ccc;background:#fff;font:inherit;font-weight:700">Fechar</button></div>'+
    '<div style="height:12px;border-radius:9px;background:#e6ebe8;overflow:hidden"><i style="display:block;height:100%;width:'+pc+'%;background:'+(pc>85?'#c0392b':'#1f7a5c')+'"></i></div><span style="font-size:14px;color:#5d6a64">Usado: <b>'+kb(r.t)+'</b> de uns 5 MB ('+pc+'%). Os quatro apps dividem este espaço. '+(pc>85?'<b style="color:#c0392b">Está quase cheio: o que você lançar pode não ficar salvo.</b>':'Tem espaço sobrando.')+'</span>'+
    '<span style="font-size:14px">'+(window.__lsPers?'🔒 Protegido: o navegador não apaga estes dados sozinho.':'⚠️ Não protegido: o navegador ou o celular podem apagar estes dados quando “limpam” a memória. Instalar o app na tela inicial ajuda.')+'</span>'+'<span style="font-size:13px;color:#5d6a64">Os itens com 📎 são fotos ou arquivos. Apagar um deles libera bastante espaço. Itens marcados como dados principais não devem ser apagados.</span>'+
    r.L.slice(0,25).map(function(x){var es=ESS.test(x.k);return '<div style="display:flex;align-items:center;gap:8px;border-top:1px solid #e6ebe8;padding-top:8px"><span style="flex:1;min-width:0;font-size:14px"><b>'+app(x.k)+'</b> · '+(x.img?'📎 ':'')+esc(x.k.slice(0,40))+'<br><span style="color:#5d6a64">'+kb(x.n)+(es?' · dados principais':'')+'</span></span>'+(es?'':'<button data-lsdel="'+esc(x.k)+'" style="min-height:40px;padding:0 12px;border-radius:999px;border:1.5px solid #c0392b;color:#c0392b;background:#fff;font:inherit;font-weight:700">Apagar</button>')+'</div>'}).join('')+'</div>';
    document.body.appendChild(o)}
  function aviso(){if(document.getElementById('lsfull'))return;var b=document.createElement('div');b.id='lsfull';b.setAttribute('role','alert');
    b.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:2147482999;background:#c0392b;color:#fff;border-radius:14px;padding:12px 14px;font:600 15px system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center';
    b.innerHTML='<span style="flex:1">⚠️ A memória dos apps neste aparelho está cheia. O que você lançou agora pode não ficar salvo.</span><button data-lsmem="1" style="min-height:40px;padding:0 12px;border-radius:999px;border:0;background:#fff;color:#c0392b;font:inherit;font-weight:800">Liberar espaço</button><button data-lsxf="1" aria-label="Fechar aviso" style="min-height:40px;min-width:40px;border-radius:999px;border:0;background:rgba(255,255,255,.2);color:#fff;font:inherit">✕</button>';
    (document.body||document.documentElement).appendChild(b)}
  try{var P=Storage.prototype,orig=P.setItem;if(!orig.__ls){var w=function(k,v){try{return orig.call(this,k,v)}catch(e){if(e&&(/quota/i.test(e.name||'')||e.code===22||e.code===1014)){window.__lsFull=Date.now();try{if(document.body)aviso();else addEventListener('DOMContentLoaded',aviso)}catch(_){}}throw e}};w.__ls=1;P.setItem=w}}catch(e){}
  document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-lsmem],[data-lsx],[data-lsdel],[data-lsxf]');if(!t)return;e.preventDefault();e.stopPropagation();
    if(t.hasAttribute('data-lsmem')){var f=document.getElementById('lsfull');if(f)f.remove();painel();return}
    if(t.hasAttribute('data-lsxf')){var g=document.getElementById('lsfull');if(g)g.remove();return}
    if(t.hasAttribute('data-lsx')){var o=document.getElementById('lsmem');if(o)o.remove();return}
    var k=t.getAttribute('data-lsdel');if(k&&confirm('Apagar “'+k+'” deste aparelho? Se for foto ou arquivo, ele some daqui.')){try{localStorage.removeItem(k)}catch(_){}painel()}},true);
})();

/* Pede ao navegador para não apagar os dados dos apps sozinho (limpeza automática quando falta espaço) */
(function(){try{if(navigator.storage&&navigator.storage.persist){navigator.storage.persisted().then(function(p){window.__lsPers=p;if(!p)navigator.storage.persist().then(function(ok){window.__lsPers=ok}).catch(function(){})}).catch(function(){})}}catch(e){}})();

document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-iagoogle]');if(!t)return;e.preventDefault();e.stopPropagation();if(!window.IA_GOOGLE)return;t.textContent='Abrindo o Google…';IA_GOOGLE().catch(function(er){var c=String(er&&er.code||'');t.textContent='🔐 Entrar com Google para não perder seus dados';alert(/unauthorized-domain/.test(c)?'O endereço do app ainda não foi autorizado no Firebase (Authentication › Configurações › Domínios autorizados).':/operation-not-allowed/.test(c)?'O login com Google ainda não foi ligado no Firebase (Authentication › Sign-in method › Google).':/popup-closed|cancelled/.test(c)?'Login cancelado.':'Não consegui entrar com o Google agora ('+(c||'erro')+').')})},true);
