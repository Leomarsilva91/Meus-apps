/* Anúncios compartilhados entre os apps (Contratante&Trabalhador, Prumo, Achei Barato, Respiro).
   O anunciante escolhe em quais outros apps quer aparecer. Quando o administrador
   abre o app onde o anúncio foi aprovado, uma cópia simples vai para apps/geral/ads,
   e os outros apps mostram essa cópia nos anúncios flutuantes. */
(function () {
  var APPS = {
    'tasko': ['Contratante&Trabalhador', 'serviços e reformas'],
    'prumo': ['Prumo', 'finanças, MEI e metas'],
    'achei-barato': ['Achei Barato', 'promoções e compras'],
    'respiro': ['Respiro', 'natureza e passeios']
  };
  var L = [], on = 0, got = 0, busy = 0;
  function hj() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function E(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dt(x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : ''; }
  function wa(x) { var n = String(x || '').replace(/\D/g, ''); if (n.length < 10) return ''; return (n.length <= 11 ? '55' + n : n).slice(0, 15); }
  function ln(x) { x = String(x || '').trim(); return /^https:\/\/[^\s<>"]+\.[^\s<>"]+$/i.test(x) ? x.slice(0, 200) : ''; }
  /* apps com banco próprio leem os anúncios no banco principal (onde todos os apps os publicam) por uma segunda ligação */
  var FSP = null, APPP = null, AVISO = 0;
  /* administrador num app com banco próprio: para publicar anúncios nos outros apps, a conta dele precisa estar ligada também ao banco principal (uma vez só) */
  function admLigado() { try { var u = APPP && APPP.auth().currentUser; return !!(u && !u.isAnonymous); } catch (_) { return false; } }
  function pedeLigar() {
    if (AVISO || document.getElementById('xad-lig')) return; AVISO = 1;
    var d = document.createElement('div'); d.id = 'xad-lig'; d.setAttribute('role', 'dialog');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 84px);z-index:2147482500;background:#fff;color:#111;border-radius:16px;padding:14px;box-shadow:0 8px 28px rgba(0,0,0,.28);display:grid;gap:8px;font:15px system-ui,sans-serif;max-width:520px;margin:0 auto';
    d.innerHTML = '<b>📢 Anúncios nos outros apps</b><span style="font-size:14px">Este app agora tem banco próprio. Para os anúncios aprovados aqui aparecerem também nos outros apps, ligue a sua conta de administrador ao banco principal. É só uma vez.</span><div style="display:flex;gap:8px"><button type="button" data-xl="1" style="flex:1;min-height:46px;border:0;border-radius:12px;background:#0B6B4C;color:#fff;font:inherit;font-weight:700">Ligar com o Google</button><button type="button" data-xl="0" style="flex:1;min-height:46px;border:1.5px solid #bbb;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:700">Agora não</button></div>';
    d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-xl]'); if (!b) return; if (b.getAttribute('data-xl') === '0') { d.remove(); return; }
      b.disabled = true; b.textContent = 'Abrindo o Google…';
      var pv = new firebase.auth.GoogleAuthProvider(); pv.setCustomParameters({ prompt: 'select_account' });
      APPP.auth().signInWithPopup(pv).then(function () { d.remove(); AVISO = 0; got = 0; on = 0; FSP = null; start(); }).catch(function (er) { b.disabled = false; b.textContent = 'Ligar com o Google'; var c = String(er && er.code || ''); if (!/cancel|closed/.test(c)) alert('Não consegui ligar agora (' + (c || 'erro') + ').'); });
    });
    document.body.appendChild(d);
  }
  function sep() { var c = window.FB_CFG_PRINCIPAL; return !!(c && window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.projectId !== c.projectId); }
  function fsx() {
    if (!sep()) return Promise.resolve(firebase.firestore());
    if (FSP) return FSP;
    var a; try { a = firebase.app('principal'); } catch (_) { a = firebase.initializeApp(window.FB_CFG_PRINCIPAL, 'principal'); } APPP = a;
    FSP = new Promise(function (ok) { var au = a.auth(), off = au.onAuthStateChanged(function (u) { if (u) { off(); ok(a.firestore()); return; } au.signInAnonymously().catch(function () { off(); ok(a.firestore()); }); }); });
    return FSP;
  }
  var COL = null;
  function col() { return COL || firebase.firestore().collection('apps/geral/ads'); }
  function start() {
    if (on || !window.firebase || !firebase.firestore || !window.IA_NUVEM_UID) return;
    on = 1;
    try {
      fsx().then(function (fs) { COL = fs.collection('apps/geral/ads'); col().onSnapshot(function (sn) { L = sn.docs.map(function (d) { var x = d.data() || {}; x.id = d.id; return x; }); got = 1; },
        function () { setTimeout(function () { on = 0; }, 60000); }); }).catch(function () { setTimeout(function () { on = 0; }, 60000); });
    } catch (_) { setTimeout(function () { on = 0; }, 60000); }
  }
  setInterval(start, 1500);

  function norm(app, a) {
    var xa = (Array.isArray(a.xa) ? a.xa : Object.keys(APPS)).filter(function (k) { return APPS[k] && k !== app; });
    return { k: app, sid: String(a.sid || '').slice(0, 60), tt: String(a.tt || '').slice(0, 60), loja: String(a.loja || '').slice(0, 60),
      cid: String(a.cid || '').slice(0, 40), tx: String(a.tx || '').slice(0, 200), pr: String(a.pr || '').slice(0, 40),
      wa: wa(a.wa), tel: String(a.tel || '').replace(/\D/g, '').slice(0, 13), ln: ln(a.ln), from: dt(a.from), to: dt(a.to), xa: xa };
  }
  function sig(x) { return JSON.stringify([x.k, x.sid, x.tt, x.loja, x.cid, x.tx, x.pr, x.wa, x.tel || '', x.ln, x.from, x.to, (x.xa || []).slice().sort()]); }

  var X = {
    APPS: APPS,
    /* anúncios de outros apps que escolheram aparecer neste */
    list: function (app) {
      var t = hj();
      return L.filter(function (a) { return a.k !== app && Array.isArray(a.xa) && a.xa.indexOf(app) >= 0 && a.tt && (!a.from || a.from <= t) && a.to && a.to >= t && (a.wa || a.ln || (a.tel && a.tel.length >= 8)); })
        .map(function (a) { var y = {}; for (var k in a) y[k] = a[k]; y._x = 1; return y; });
    },
    url: function (a) { return a.wa ? 'https://wa.me/' + a.wa + '?text=' + encodeURIComponent('Olá! Vi seu anúncio: ' + (a.tt || '')) : (ln(a.ln) || '#'); },
    card: function (a) {
      
      return '<div style="display:grid;gap:6px;padding:14px;border-radius:14px;background:var(--card,var(--surface,#fff));border:1.5px solid var(--line,#ddd);color:inherit">' +
        '<div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;align-items:center"><span style="font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:#fff3d6;color:#7a4a00">Patrocinado</span></div>' +
        '<b style="font-size:17px;line-height:1.25">' + E(a.tt) + '</b>' +
        '<span style="font-size:13.5px;opacity:.75">' + E(a.loja) + (a.cid ? ' · ' + E(a.cid) : '') + '</span>' +
        (a.pr ? '<b style="font-size:16px">' + E(a.pr) + '</b>' : '') +
        (a.tx ? '<span style="font-size:14.5px">' + E(a.tx) + '</span>' : '') +
        X.btns(a) + '</div>';
    },
    /* botões do anúncio: site e WhatsApp, os dois quando houver */
    btns: function (a) {
      var B = 'display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;font-weight:700;text-decoration:none;margin-top:4px;padding:0 12px';
      var h = '', l = ln(a.ln);
      if (l) h += '<a href="' + E(l) + '" target="_blank" rel="noopener noreferrer" data-xadgo="ln" style="' + B + ';background:var(--acc,var(--pri,#0B6B4C));color:#fff">🌐 Abrir o site da empresa</a>';
      if (a.wa) h += '<a href="' + E('https://wa.me/' + a.wa + '?text=' + encodeURIComponent('Olá! Vi seu anúncio: ' + (a.tt || ''))) + '" target="_blank" rel="noopener noreferrer" data-xadgo="wa" style="' + B + ';background:' + (l ? 'transparent;border:1.5px solid #25D366;color:inherit' : '#1f9d55;color:#fff') + '">💬 Chamar no WhatsApp</a>';
      if (a.tel && a.tel.length >= 8) h += '<a href="tel:' + E(a.tel) + '" data-xadgo="tel" style="' + B + ';background:transparent;border:1.5px solid var(--line,#ccc);color:inherit">📞 Ligar</a>';
      return h;
    },
    /* abre o anúncio completo numa janela que sobe de baixo */
    open: function (a) {
      if (!a) return;
      var o = document.getElementById('xad-sh'); if (o) o.remove();
      o = document.createElement('div'); o.id = 'xad-sh'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Anúncio');
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
      o.innerHTML = '<div style="width:100%;max-width:520px;max-height:88vh;overflow:auto;box-sizing:border-box;border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));background:var(--card,var(--surface,#fff));color:var(--ink,var(--fg,#111))">' +
        X.card(a).replace('padding:14px;border-radius:14px;', 'padding:0;border:0!important;border-radius:0;') +
        '<button type="button" data-xadx="1" style="width:100%;min-height:44px;margin-top:10px;border-radius:12px;border:1.5px solid var(--line,#ccc);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer">Fechar</button></div>';
      o.addEventListener('click', function (e) { if (e.target === o || (e.target.closest && e.target.closest('[data-xadx]'))) { e.preventDefault(); o.remove(); } });
      document.body.appendChild(o);
      try { var f = o.querySelector('[data-xadx]'); f && f.focus(); } catch (_) {}
    },
    /* envolve a configuração dos anúncios flutuantes (FADS) para incluir os dos outros apps */
    wrap: function (app, C) {
      var D = {}; for (var k in C) D[k] = C[k];
      D.list = function () { var a = []; try { a = C.list() || []; } catch (_) {} return C.xin ? a : a.concat(X.list(app)); };
      D.id = function (a) { return a._x ? 'x' + a.id : C.id(a); };
      D.card = function (a) { return a._x ? X.card(a) : C.card(a); };
      D.href = function (a) { return a._x ? { url: E(X.url(a)), attr: 'target="_blank" rel="noopener noreferrer"' } : C.href(a); };
      D.t = function (a) { return a._x ? E(a.tt) : C.t(a); };
      D.s = function (a) { return a._x ? E(a.loja) : C.s(a); };
      return D;
    },
    /* campo do formulário do anúncio */
    pick: function (app, sel) {
      var all = !Array.isArray(sel);
      return '<fieldset data-xaf="1" style="border:1.5px solid var(--line,#ccc);border-radius:12px;padding:10px 12px;display:grid;gap:8px;margin:0;min-width:0">' +
        '<legend style="font-weight:700;font-size:14.5px;padding:0 4px">Aparecer também nos outros apps</legend>' +
        Object.keys(APPS).filter(function (k) { return k !== app; }).map(function (k) {
          var c = all || sel.indexOf(k) >= 0;
          return '<label style="display:flex;gap:10px;align-items:center;font-size:14.5px;font-weight:600"><input type="checkbox" data-xa="1" value="' + k + '"' + (c ? ' checked' : '') + ' style="width:22px;height:22px;flex:none;margin:0"><span>' + APPS[k][0] + ' <span style="font-weight:400;opacity:.75">· ' + APPS[k][1] + '</span></span></label>';
        }).join('') +
        '<span style="font-size:13px;opacity:.75">Desmarque os apps em que não quer aparecer. O anúncio entra nos outros depois de aprovado aqui.</span></fieldset>';
    },
    read: function () {
      var r = [];
      Array.prototype.forEach.call(document.querySelectorAll('input[data-xa]'), function (i) { if (i.checked && APPS[i.value] && r.indexOf(i.value) < 0) r.push(i.value); });
      return r;
    },
    /* só o administrador grava: publica os anúncios aprovados deste app que escolheram outros apps e apaga os que saíram do ar */
    sync: function (app, items) {
      if (!got || busy || !window.firebase) return;
      if (sep() && !admLigado()) { var t0 = hj(), tem = (items || []).some(function (a) { var x = norm(app, a); return x.sid && x.tt && x.to >= t0 && x.xa.length; }); if (tem) pedeLigar(); return; }
      var t = hj(), want = {}, cur = {}, ops = [];
      (items || []).forEach(function (a) { var x = norm(app, a); if (x.sid && x.tt && x.to >= t && x.xa.length && (x.wa || x.ln || x.tel.length >= 8)) want[app + '_' + x.sid.replace(/[^\w-]/g, '')] = x; });
      L.forEach(function (a) { if (a.k === app) cur[a.id] = a; });
      Object.keys(want).forEach(function (id) { if (!cur[id] || sig(cur[id]) !== sig(want[id])) ops.push(col().doc(id).set(want[id])); });
      Object.keys(cur).forEach(function (id) { if (!want[id]) ops.push(col().doc(id).delete()); });
      if (!ops.length) return;
      busy = 1;
      Promise.all(ops).catch(function () {}).then(function () { busy = 0; });
    }
  };
  window.XADS = X;
})();
